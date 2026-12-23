import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import * as client from '../src/client.js';
import { readConfig } from '../src/config.js';
import { createDaemon } from '../src/daemon.js';
import FORMER from '../src/former-name.cjs';
import { hasButtercupHooks, installClaude, installFreebuff, reconnectAgents, uninstallClaude, uninstallFreebuff } from '../src/install.js';
import { defaultPrefs, loadPrefs } from '../src/prefs.js';
import { createState } from '../src/state.js';

// This file is about the folders in somebody's home, so it never sees the real
// one: every test gets a home of its own, and so does every program it starts.
delete process.env.BUTTERCUP_HOME;
delete process.env.BUFFY_HOME;
const useHome = (home) => (process.env.HOME = process.env.USERPROFILE = home);
useHome(path.join(os.tmpdir(), 'former-name-has-no-home'));

const DAY = 24 * 60 * 60 * 1000;
const windows = process.platform === 'win32';
const cmd = windows ? '.cmd' : '';
const SETTINGS = { claude: '.claude/settings.json', gemini: '.gemini/settings.json', cursor: '.cursor/hooks.json' };
const QUIET = { watch: { enabled: false }, freebuff: { enabled: false }, claudeTranscript: { enabled: false } };

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const write = (file, content) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof content === 'string' ? content : JSON.stringify(content, null, 2));
  return file;
};

function newHome(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'former-name-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
  useHome(home);
  const inHome = (file) => path.join(home, file);
  return { home, inHome, before: inHome('.buffy'), after: inHome('.buttercup') };
}

const MINE = 'echo mine';
const formerHook = (before, agent, event) => {
  const file = path.join(before, 'bin', `buffy-hook${agent === 'claude' ? '' : `-${agent}`}${cmd}`).replace(/\\/g, '/');
  return agent === 'cursor' && windows ? `& "${file}" ${event}` : `"${file}" ${event}`;
};

/** A home in which 5.0.0 was in use: her folder, and three connected agents. */
function usedBefore(t) {
  const folders = newHome(t);
  const { inHome, before } = folders;
  const inBefore = (file) => path.join(before, file);

  const prefs = defaultPrefs();
  Object.assign(prefs.companion, { characterId: 'buffy', pronouns: 'they/them' });
  prefs.characters = { buffy: { ...prefs.characters.buttercup, look: { outfit: 'cherry-dress', theme: 'mint' }, favorites: ['builtin-cherry-picking'] } };
  prefs.shortcuts.summon = 'Alt+Space';
  write(inBefore('preferences.json'), prefs);

  const state = createState();
  state.xp = 450;
  state.companion.sprite = { type: 'image', id: 'hatch-1', file: write(inBefore('sprites/hatch-1.png'), 'a dragon') };
  write(inBefore('state.json'), state);

  write(inBefore('config.json'), { port: 4600, skippedUpdateVersion: '5.9.0' });
  write(inBefore('window.json'), { full: { x: 1, y: 2 }, scale: 1.25 });
  write(inBefore('runtime.json'), { pid: 1, port: 4600, controlToken: 'secret' });
  for (const name of ['hook', 'hook-cursor', 'cli']) write(inBefore(`bin/buffy-${name}${cmd}`), 'starts a program that is gone');

  const group = (command) => ({ hooks: [{ type: 'command', command, timeout: 10 }] });
  const hook = (agent, event) => formerHook(before, agent, event);
  write(inHome(SETTINGS.claude), { model: 'opus', hooks: { Stop: [group(MINE), group(hook('claude', 'Stop'))], PreToolUse: [group(hook('claude', 'PreToolUse'))] } });
  write(inHome(SETTINGS.gemini), { theme: 'dark', hooks: { AfterAgent: [group(hook('gemini', 'AfterAgent'))] } });
  write(inHome(SETTINGS.cursor), { version: 1, hooks: { stop: [{ command: MINE }, { command: hook('cursor', 'stop') }] } });
  write(inHome('.claude/commands/buffy.md'), '---\n---\n<!-- buffy-managed -->\n');
  return folders;
}

const commandsIn = (file) => Object.values(readJson(file).hooks).flat().flatMap((entry) => (entry.hooks ?? [entry]).map(({ command }) => command));
const stillFormer = (file) => commandsIn(file).filter((command) => /buffy-hook|buffy\.js/.test(command));

/* ---------------- her folder ---------------- */

test('everything she had is in her new folder, and she uses it', (t) => {
  const { before, after } = usedBefore(t);
  assert.equal(FORMER.moveHome(), true);

  const prefs = loadPrefs();
  assert.equal(prefs.companion.characterId, 'buttercup');
  assert.equal(prefs.companion.pronouns, 'they/them');
  assert.equal(prefs.shortcuts.summon, 'Alt+Space');
  assert.deepEqual(Object.keys(prefs.characters), ['buttercup']);
  assert.deepEqual(prefs.characters.buttercup.look, { outfit: 'cherry-dress', theme: 'mint' });
  assert.deepEqual(prefs.characters.buttercup.favorites, ['builtin-cherry-picking']);
  assert.equal(readConfig().port, 4600);
  assert.deepEqual(readJson(path.join(after, 'window.json')), readJson(path.join(before, 'window.json')));
  assert.deepEqual(fs.readdirSync(after).sort(), ['config.json', 'preferences.json', 'sprites', 'state.json', 'window.json'], 'without what only the old copy could use');
});

test('a sprite of your own comes along, and her level too', async (t) => {
  usedBefore(t);
  FORMER.moveHome();
  const daemon = createDaemon({ config: { ...readConfig(), ...QUIET } });
  const port = await daemon.listen(0);
  t.after(() => daemon.close());
  const picture = await fetch(`http://127.0.0.1:${port}/sprite`);
  assert.equal(picture.status, 200);
  assert.equal(await picture.text(), 'a dragon');
  assert.equal(daemon.store.xp, 450);
});

test('her old folder is only copied, and says where everything went', (t) => {
  const { before, after } = usedBefore(t);
  const saved = fs.readFileSync(path.join(before, 'state.json'), 'utf8');
  FORMER.moveHome();
  assert.equal(fs.readFileSync(path.join(before, 'state.json'), 'utf8'), saved);
  assert.ok(fs.readFileSync(path.join(before, FORMER.NOTE), 'utf8').includes(after));
});

test('a folder she already uses is never replaced', (t) => {
  const { after } = usedBefore(t);
  write(path.join(after, 'config.json'), { port: 4700 });
  assert.equal(FORMER.moveHome(), false);
  assert.deepEqual(fs.readdirSync(after), ['config.json']);
  assert.equal(readConfig().port, 4700);
});

test('a move that was interrupted starts over', (t) => {
  const { after } = usedBefore(t);
  write(path.join(after, FORMER.UNFINISHED), '');
  write(path.join(after, 'preferences.json'), '{"half": ');
  assert.equal(FORMER.moveHome(), true);
  assert.equal(loadPrefs().shortcuts.summon, 'Alt+Space');
  assert.equal(FORMER.moveHome(), false, 'and only once');
});

test('a folder you chose yourself is left alone, and so is the old one then', (t) => {
  const { home, after } = usedBefore(t);
  for (const name of ['BUTTERCUP_HOME', 'BUFFY_HOME']) {
    const env = { [name]: path.join(home, 'mine') };
    assert.equal(FORMER.moveHome(env), false);
    assert.equal(FORMER.formerHome(env), null);
    assert.deepEqual(reconnectAgents({ env }), []);
  }
  assert.ok(!fs.existsSync(after));
  assert.equal(stillFormer(path.join(home, SETTINGS.claude)).length, 2);
});

test('somebody else’s .buffy is not hers', (t) => {
  const { home, before } = newHome(t);
  assert.equal(FORMER.moveHome(), false, 'there is none');
  write(before, 'the settings of a mail checker');
  assert.equal(FORMER.moveHome(), false, 'it is a file');
  fs.rmSync(before);
  write(path.join(before, 'state.json'), { mailboxes: 3 });
  assert.equal(FORMER.moveHome(), false, 'it is the folder of another program');
  assert.deepEqual(fs.readdirSync(home), ['.buffy']);
});

test('the command brings everything along as well', async (t) => {
  const { after } = usedBefore(t);
  const cli = spawn(process.execPath, [fileURLToPath(new URL('../bin/buttercup.js', import.meta.url)), 'status', '--json'], { env: { ...process.env, BUTTERCUP_PORT: '1' } });
  let said = '';
  cli.stdout.on('data', (chunk) => (said += chunk));
  await once(cli, 'close');
  assert.equal(JSON.parse(said).xp, 450);
  assert.ok(fs.existsSync(path.join(after, 'preferences.json')));
});

/* ---------------- the agents ---------------- */

test('connected agents stay connected, and your own hooks and settings stay as they are', (t) => {
  const { inHome } = usedBefore(t);
  FORMER.moveHome();
  assert.deepEqual(reconnectAgents(), []);
  for (const [agent, file] of Object.entries(SETTINGS)) {
    assert.deepEqual(stillFormer(inHome(file)), [], agent);
    assert.ok(hasButtercupHooks(agent, readJson(inHome(file))), agent);
  }
  assert.equal(readJson(inHome(SETTINGS.claude)).model, 'opus');
  assert.equal(readJson(inHome(SETTINGS.gemini)).theme, 'dark');
  for (const agent of ['claude', 'cursor']) assert.equal(commandsIn(inHome(SETTINGS[agent])).filter((command) => command === MINE).length, 1, agent);
  assert.deepEqual(fs.readdirSync(inHome('.claude/commands')), ['buttercup.md']);

  const settled = fs.readFileSync(inHome(SETTINGS.claude), 'utf8');
  reconnectAgents();
  assert.equal(fs.readFileSync(inHome(SETTINGS.claude), 'utf8'), settled, 'and the next start changes nothing');
});

test('an agent that was not connected is not connected now', (t) => {
  const { inHome } = usedBefore(t);
  write(inHome(SETTINGS.gemini), { theme: 'dark' });
  fs.rmSync(inHome('.cursor'), { recursive: true });
  FORMER.moveHome();
  assert.deepEqual(reconnectAgents(), []);
  assert.deepEqual(readJson(inHome(SETTINGS.gemini)), { theme: 'dark' });
  assert.ok(!fs.existsSync(inHome('.cursor')));
});

test('an agent whose settings cannot be changed is reported, and holds up nobody else', (t) => {
  const { inHome } = usedBefore(t);
  FORMER.moveHome();
  write(inHome(SETTINGS.gemini), { ...readJson(inHome(SETTINGS.gemini)), hooksConfig: { enabled: false } });
  write(inHome(SETTINGS.claude), '{ "hooks": broken');
  t.mock.method(console, 'error', () => {});
  assert.deepEqual(reconnectAgents(), ['claude', 'gemini']);
  assert.equal(fs.readFileSync(inHome(SETTINGS.claude), 'utf8'), '{ "hooks": broken');
  assert.deepEqual(stillFormer(inHome(SETTINGS.cursor)), []);
});

test('an agent that was open during the update still reaches her', async (t) => {
  const { before } = usedBefore(t);
  FORMER.moveHome();
  reconnectAgents();
  assert.deepEqual(fs.readdirSync(path.join(before, 'bin')).sort(), [`buffy-cli${cmd}`, `buffy-hook${cmd}`, `buffy-hook-cursor${cmd}`].sort(), 'only the launchers it had');

  const daemon = createDaemon({ config: { ...readConfig(), ...QUIET } });
  const port = await daemon.listen(0);
  t.after(() => daemon.close());
  const hook = spawn(formerHook(before, 'claude', 'UserPromptSubmit'), { shell: true, env: { ...process.env, BUTTERCUP_PORT: String(port) } });
  hook.stdin.end(JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: 'open', prompt: 'hello' }));
  const [code] = await once(hook, 'close');
  assert.equal(code, 0);
  assert.equal((await client.getState(port)).current.state, 'thinking');
});

test('connecting again and disconnecting both know the old hooks', (t) => {
  for (const change of [installClaude, uninstallClaude]) {
    const { inHome, before } = usedBefore(t);
    // A checkout calls its own command file instead of a launcher.
    const settings = readJson(inHome(SETTINGS.claude));
    settings.hooks.SessionEnd = [{ hooks: [{ type: 'command', command: `"node" "${before}/checkout/bin/buffy.js" hook claude SessionEnd` }] }];
    write(inHome(SETTINGS.claude), settings);
    change({ global: true });
    assert.deepEqual(stillFormer(inHome(SETTINGS.claude)), []);
    assert.ok(commandsIn(inHome(SETTINGS.claude)).includes(MINE));
    assert.ok(!fs.existsSync(inHome('.claude/commands/buffy.md')));
  }
});

test('a command file you wrote yourself is not hers to delete', (t) => {
  const { inHome } = usedBefore(t);
  const file = write(inHome('.claude/commands/buffy.md'), 'Find me a vampire slayer.');
  FORMER.moveHome();
  reconnectAgents();
  assert.equal(fs.readFileSync(file, 'utf8'), 'Find me a vampire slayer.');
});

test('her instructions in an AGENTS.md are replaced and removed under the old name too', (t) => {
  const { home } = newHome(t);
  const file = path.join(home, 'AGENTS.md');
  const block = '<!-- buffy:start -->\n## buffy companion\nRun buffy event.\n<!-- buffy:end -->';
  write(file, `# Mine\n\n${block}\n\nMore of mine.\n`);
  installFreebuff({ cwd: home });
  const text = fs.readFileSync(file, 'utf8');
  assert.match(text, /^# Mine\n\n<!-- buttercup:start -->[\s\S]*<!-- buttercup:end -->\n\nMore of mine\.\n$/);
  assert.ok(!text.includes('Run buffy event'));

  write(file, `# Mine\n\n${block}\n`);
  assert.equal(uninstallFreebuff({ cwd: home }).removed, true);
  assert.equal(fs.readFileSync(file, 'utf8'), '# Mine\n');
});

/* ---------------- a copy that still runs ---------------- */

/** A program that answers like the daemon of 5.0.0, and says so in her old folder. */
async function startFormer(t, before, { service = 'buffy', recorded = true } = {}) {
  const program = `const s = require('node:http').createServer((_, r) => r.end(JSON.stringify({ ok: true, service: '${service}', pid: process.pid })));
    s.listen(0, '127.0.0.1', () => console.log(s.address().port));`;
  const child = spawn(process.execPath, ['-e', program]);
  t.after(() => child.kill());
  const [said] = await once(child.stdout, 'data');
  const port = Number(said);
  write(path.join(before, 'runtime.json'), { pid: recorded ? child.pid : child.pid + 1, port });
  return { child, port };
}

test('an old copy that still runs makes room for her', async (t) => {
  const { before } = usedBefore(t);
  const { child, port } = await startFormer(t, before);
  assert.equal(await FORMER.quitFormer(await client.health(port)), true);
  assert.ok(child.exitCode !== null || child.signalCode !== null || (await once(child, 'exit')));
  assert.equal(await client.health(port), null);
});

test('no other program is ever told to quit', async (t) => {
  const { home, before } = usedBefore(t);
  const cases = [
    [{ service: 'buttercup' }, process.env, 'she herself'],
    [{ recorded: false }, process.env, 'one that her old folder does not know'],
    [{}, { ...process.env, BUTTERCUP_HOME: home }, 'when you chose a folder yourself, for a test for example'],
  ];
  for (const [options, env, which] of cases) {
    const { child, port } = await startFormer(t, before, options);
    assert.equal(await FORMER.quitFormer(await client.health(port), env), false, which);
    assert.ok(await client.health(port), which);
    child.kill();
  }
  assert.equal(await FORMER.quitFormer(null), false);
});

/* ---------------- launch at login ---------------- */

/** The registry of a Windows PC, with only what `reg query` is asked about. */
function windowsPc({ run = null, approved = null }) {
  const removed = [];
  let enabled = false;
  const answers = { 'CurrentVersion\\Run': run, 'StartupApproved\\Run': approved };
  return {
    removed,
    isEnabled: () => enabled,
    options: {
      platform: 'win32',
      app: { setLoginItemSettings: (settings) => removed.push(settings) },
      enable: () => (enabled = true),
      run: (file, args, _options, done) => {
        assert.deepEqual([file, args[0], ...args.slice(2)], ['reg', 'query', '/v', 'com.slayyyyer.buffy']);
        const answer = Object.entries(answers).find(([key]) => args[1].endsWith(key))[1];
        done(answer ? null : new Error('exit code 1'), answer && `\r\n${args[1]}\r\n    com.slayyyyer.buffy    ${answer}\r\n\r\n`);
      },
    },
  };
}

const PROGRAM = 'REG_SZ    "C:\\Users\\you\\AppData\\Local\\Programs\\Buffy\\Buffy.exe"';

test('on Windows she keeps launching at login, unless that was off', async () => {
  const cases = [
    [{ run: PROGRAM }, true, 'it was on'],
    [{ run: PROGRAM, approved: 'REG_BINARY    020000000000000000000000' }, true, 'it was switched off and on again'],
    [{ run: PROGRAM, approved: 'REG_BINARY    0300000050A1B2C3D4E5DB01' }, false, 'it was switched off in the Task Manager'],
    [{}, false, 'it was off'],
  ];
  for (const [registry, on, which] of cases) {
    const pc = windowsPc(registry);
    await FORMER.takeOverLaunchAtLogin(pc.options);
    assert.equal(pc.isEnabled(), on, which);
    assert.deepEqual(pc.removed, registry.run ? [{ openAtLogin: false, name: 'com.slayyyyer.buffy' }] : [], which);
  }
});

test('on Linux she keeps launching at login too', async (t) => {
  const { inHome } = newHome(t);
  const file = write(inHome('.config/autostart/buffy.desktop'), '[Desktop Entry]\n');
  let enabled = 0;
  const options = { platform: 'linux', app: { getPath: () => inHome('.config') }, enable: () => (enabled += 1) };
  await FORMER.takeOverLaunchAtLogin(options);
  assert.ok(!fs.existsSync(file));
  await FORMER.takeOverLaunchAtLogin(options);
  assert.equal(enabled, 1);
});

/* ---------------- what the old copy leaves behind ---------------- */

/** The files the old program itself kept outside her folder, by platform. */
function leftovers({ inHome }, platform) {
  const caches = { win32: 'AppData/Local', darwin: 'Library/Caches', linux: '.cache' }[platform];
  const appData = inHome({ win32: 'AppData/Roaming', darwin: 'Library/Application Support', linux: '.config' }[platform]);
  const hers = [write(inHome(`${caches}/buffy-updater/installer.exe`), 'big'), write(path.join(appData, 'buffy/Local State'), '{}')];
  const others = [write(inHome(`${caches}/buffyish/file`), ''), write(path.join(appData, 'other/Local State'), '{}')];
  if (platform === 'darwin') {
    hers.push(write(inHome('Library/Preferences/com.slayyyyer.buffy.plist'), ''), write(inHome('Library/Saved Application State/com.slayyyyer.buffy.savedState/x'), ''));
    others.push(write(inHome('Library/Preferences/com.slayyyyer.buffyish.plist'), ''));
  }
  const env = { ...process.env };
  delete env.LOCALAPPDATA;
  delete env.XDG_CACHE_HOME;
  return { hers, others, options: { appData, env, platform } };
}

for (const platform of ['win32', 'darwin', 'linux']) {
  test(`a week later nothing of the old copy is left on ${platform}`, (t) => {
    const folders = usedBefore(t);
    const { hers, others, options } = leftovers(folders, platform);
    FORMER.moveHome();
    const there = () => [folders.before, ...hers].filter((file) => fs.existsSync(file)).length;

    // The old copy was still closing, and she was started every day since.
    const stamp = (file, time) => fs.utimesSync(path.join(folders.before, file), new Date(time), new Date(time));
    stamp('state.json', Date.now() + 2000);
    reconnectAgents();
    for (const name of fs.readdirSync(path.join(folders.before, 'bin'))) stamp(`bin/${name}`, Date.now() + 6 * DAY);

    assert.equal(FORMER.clearOut({ ...options, now: Date.now() + 6 * DAY }), false);
    assert.equal(there(), 1 + hers.length, 'not before');
    assert.equal(FORMER.clearOut({ ...options, now: Date.now() + 8 * DAY }), true);
    assert.equal(there(), 0);
    assert.ok(others.every((file) => fs.existsSync(file)), 'other programs keep their files');
    assert.ok(fs.existsSync(path.join(folders.after, 'preferences.json')));
  });
}

test('her old folder stays if somebody still uses it, or if not everything could be copied', (t) => {
  const later = Date.now() + 30 * DAY;
  for (const file of ['window.json', 'sprites/mine.png']) {
    const used = usedBefore(t);
    FORMER.moveHome();
    const hour = new Date(Date.now() + 60 * 60 * 1000);
    fs.utimesSync(write(path.join(used.before, file), 'changed an hour later'), hour, hour);
    assert.equal(FORMER.clearOut({ ...leftovers(used, 'linux').options, now: later }), false, file);
    assert.ok(fs.existsSync(path.join(used.before, file)));
  }

  const locked = usedBefore(t);
  t.mock.method(console, 'error', () => {});
  const copy = fs.copyFileSync;
  t.mock.method(fs, 'copyFileSync', (from, to) => {
    if (from.endsWith('window.json')) throw new Error('locked');
    copy(from, to);
  });
  assert.equal(FORMER.moveHome(), true);
  assert.equal(loadPrefs().shortcuts.summon, 'Alt+Space', 'the rest is there');
  assert.equal(FORMER.clearOut({ ...leftovers(locked, 'linux').options, now: later }), false);
  assert.ok(fs.existsSync(path.join(locked.before, 'window.json')));
});

test('a folder with her old name that is not a window profile stays', (t) => {
  const folders = usedBefore(t);
  const { options } = leftovers(folders, 'linux');
  fs.rmSync(path.join(options.appData, 'buffy/Local State'));
  const file = write(path.join(options.appData, 'buffy/mailboxes'), '');
  FORMER.moveHome();
  assert.equal(FORMER.clearOut({ ...options, now: Date.now() + 8 * DAY }), true);
  assert.ok(fs.existsSync(file));
});
