import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

import * as client from '../src/client.js';
import { testHook } from '../src/connect-test.js';
import * as install from '../src/install.js';
import { AGENTS, ANSWERS, fireAll, run } from './helpers/agents.js';
import { startInstalled } from './helpers/installed-copy.js';

const linux = process.platform === 'linux';
const windows = process.platform === 'win32';
const EVENTS = { claude: install.CLAUDE_HOOKS, gemini: install.GEMINI_HOOKS, cursor: install.CURSOR_HOOKS };

const write = (file, content) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
};

async function freePort() {
  const server = net.createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  server.close();
  return port;
}

/** A home of its own, with nothing in it that would report events by itself. */
async function newHome(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'launchers-'));
  const port = await freePort();
  t.after(async () => {
    // A daemon that should not have been started would outlive the test.
    const stray = await client.health(port);
    if (stray) process.kill(stray.pid);
    fs.rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  });
  const hers = path.join(home, '.buttercup');
  const off = { enabled: false };
  write(path.join(hers, 'config.json'), JSON.stringify({ watch: off, freebuff: off, claudeTranscript: off }));
  const env = { ...process.env, HOME: home, USERPROFILE: home, BUTTERCUP_HOME: hers, BUTTERCUP_PORT: String(port) };
  for (const name of ['APPIMAGE', 'APPDIR', 'BUTTERCUP_NO_DAEMON']) delete env[name];
  return { home, env, port };
}

/** A process that is over, so its number belongs to nobody. */
async function endedProcess() {
  const child = spawn(process.execPath, ['-e', '']);
  await once(child, 'exit');
  return child.pid;
}

/* ---------------- from an AppImage ---------------- */

const src = (file) => JSON.stringify(new URL(`../src/${file}`, import.meta.url).href);

// Stands in for her: the same modules, with nothing on the screen.
const HER = `
  import * as install from ${src('install.js')};
  import { startDaemon } from ${src('daemon.js')};
  const daemon = await startDaemon({ quiet: true });
  if (process.argv[1] === 'connect') {
    for (const connect of [install.installClaude, install.installGemini, install.installCursor]) connect({ global: true, packaged: true });
  } else install.refreshLaunchers();
  process.stdin.resume().on('end', () => daemon.close().then(() => process.exit()));
  console.log('open');
`;

/**
 * Open her from a place that is only there as long as she is, like the mount of
 * an AppImage. Returns how to quit her.
 */
async function open(t, { env }, name, how = 'again') {
  const mount = fs.mkdtempSync(path.join(os.tmpdir(), name));
  const program = path.join(mount, 'buttercup');
  t.after(() => fs.rmSync(mount, { recursive: true, force: true }));
  fs.copyFileSync(process.execPath, program);
  const her = spawn(program, ['--input-type=module', '-e', HER, how], {
    env: { ...env, APPIMAGE: path.join(os.tmpdir(), 'Buttercup-6.0.0-linux-x86_64.AppImage'), APPDIR: mount },
    stdio: ['pipe', 'pipe', 'inherit'],
  });
  t.after(() => her.kill('SIGKILL'));
  await Promise.race([once(her.stdout, 'data'), once(her, 'exit').then(() => assert.fail('she did not open'))]);
  return async () => {
    her.stdin.end();
    await once(her, 'exit');
    fs.rmSync(mount, { recursive: true });
  };
}

test('agents reach her again after a restart from an AppImage', { skip: !linux && 'needs /proc' }, async (t) => {
  const home = await newHome(t);
  const check = async (arrived, when) => {
    const hooks = await fireAll(home);
    for (const { agent, code, out, ...rest } of hooks) {
      assert.deepEqual({ code, out, arrived: rest.arrived }, { code: 0, out: ANSWERS[agent], arrived }, `${agent}, ${when}`);
    }
    return hooks;
  };

  const quit = await open(t, home, '.mount_Butter', 'connect');
  await check(true, 'connected');
  await quit();

  for (const { agent, ms } of await check(false, 'while she is closed')) {
    assert.ok(ms < 1000, `${agent} waits ${ms} ms for a closed Buttercup`);
  }
  assert.equal(await client.health(home.port), null, 'a hook does not start a daemon');

  // The next place is another one, and may have any name.
  const quitAgain = await open(t, home, ".mount_it's $HOME ");
  await check(true, 'after a restart');
  await quitAgain();
});

test('a program that somebody else puts in her old place is not started', { skip: !linux && 'needs /proc' }, async (t) => {
  const { home, env } = await newHome(t);
  const exe = path.join(home, 'mount', 'buttercup');
  write(exe, `#!/bin/sh\ntouch '${path.join(home, 'started')}'\n`);
  fs.chmodSync(exe, 0o755);
  // This process is open and hers, but it runs another program than that one.
  for (const pid of [process.pid, await endedProcess()]) {
    const launcher = path.join(home, 'launcher');
    write(launcher, install.launcherText({ agent: 'claude', exe, entry: 'buttercup.js', pid, platform: 'linux' }));
    const { code, out } = await run('sh', [launcher, 'Stop'], { env });
    assert.deepEqual({ code, out }, { code: 0, out: '' });
    assert.ok(!fs.existsSync(path.join(home, 'started')));
  }
});

/** Run a hook of this process, which plays her, through its launcher. */
async function through({ home, env }, agent, hook, payload) {
  const [entry, launcher] = [path.join(home, 'hook.js'), path.join(home, 'launcher')];
  write(entry, hook);
  write(launcher, install.launcherText({ agent, exe: process.execPath, entry, pid: process.pid, platform: 'linux' }));
  const { code, out } = await run('sh', [launcher, 'Event'], { env, payload });
  return { code, out };
}

test('a launcher passes on what a hook reads and says', { skip: !linux && 'needs /proc' }, async (t) => {
  const says = String.raw`{"message":"100%s \n \\ $HOME 'you' \"me\""}`;
  const hook = `
    process.stdin.setEncoding('utf8').on('data', (payload) => {
      const right = payload === '{"tool":"Read"}' && process.argv.slice(2).join() === 'hook,claude,Event';
      console.log(right ? ${JSON.stringify(says)} : payload + process.argv);
    });`;
  assert.deepEqual(await through(await newHome(t), 'claude', hook, { tool: 'Read' }), { code: 0, out: says });
});

test('a launcher answers for a hook that lost its program', { skip: !linux && 'needs /proc' }, async (t) => {
  const home = await newHome(t);
  assert.deepEqual(await through(home, 'gemini', "process.kill(process.pid, 'SIGBUS')"), { code: 0, out: '{}' });
  assert.deepEqual(await through(home, 'claude', "process.kill(process.pid, 'SIGTRAP')"), { code: 0, out: '' });
});

test('while she is closed, a launcher answers every event as her hook does', { skip: windows && 'needs sh' }, async (t) => {
  const { home, env } = await newHome(t);
  const pid = await endedProcess();
  await Promise.all(
    AGENTS.map(async (agent) => {
      const launcher = path.join(home, agent);
      write(launcher, install.launcherText({ agent, exe: '/gone/buttercup', entry: '/gone/bin/buttercup.js', pid, platform: 'linux' }));
      for (const { event } of EVENTS[agent]) {
        const payload = { hook_event_name: event };
        const [hers, launchers] = await Promise.all([
          run(process.execPath, [install.BIN, 'hook', agent, event], { env: { ...env, BUTTERCUP_NO_DAEMON: '1' }, payload }),
          run('sh', [launcher, event], { env, payload }),
        ]);
        assert.deepEqual([launchers.code, launchers.out, launchers.err], [0, hers.out, ''], `${agent} ${event}`);
      }
    }),
  );
});

/** Start the launcher of a Buttercup that is closed, as an agent does. */
async function startClosed({ home, env }) {
  const launcher = path.join(home, 'launcher');
  write(launcher, install.launcherText({ agent: 'claude', exe: '/gone/buttercup', entry: '/gone/bin/buttercup.js', pid: await endedProcess(), platform: 'linux' }));
  return spawn('sh', [launcher, 'PreToolUse'], { env, stdio: ['pipe', 'ignore', 'inherit'] });
}

test('while she is closed, an agent can still finish what it sends', { skip: !linux && 'needs timeout' }, async (t) => {
  const child = await startClosed(await newHome(t));
  const sent = new Promise((resolve) => {
    child.stdin.on('finish', () => resolve('all of it')).on('error', ({ code }) => resolve(code));
  });
  // Such as a file that it is about to write. A pipe alone holds 64 KB.
  child.stdin.end('x'.repeat(1024 * 1024));
  assert.equal(await sent, 'all of it');
});

test('while she is closed, an agent that never finishes is not held up', { skip: !linux && 'needs timeout' }, async (t) => {
  const child = await startClosed(await newHome(t));
  const started = Date.now();
  const [code] = await once(child, 'exit');
  child.stdin.destroy();
  assert.equal(code, 0);
  assert.ok(Date.now() - started < 2000, `it waits ${Date.now() - started} ms`);
});

test('while she is closed, the /buttercup command says so', { skip: windows && 'needs sh' }, async (t) => {
  const { home, env } = await newHome(t);
  const launcher = path.join(home, 'command');
  write(launcher, install.launcherText({ exe: '/gone/buttercup', entry: '/gone/bin/buttercup.js', pid: await endedProcess(), platform: 'linux' }));
  const { code, out, err } = await run('sh', [launcher, 'status'], { env });
  assert.equal(code, 1);
  assert.equal(out, '');
  assert.match(err, /^Buttercup is not open\b/);
});

test('without a daemon to start, a hook gives up at once and still exits 0', async (t) => {
  const { env, port } = await newHome(t);
  const { event, payload } = testHook('gemini');
  const { code, out, err, ms } = await run(process.execPath, [install.BIN, 'hook', 'gemini', event], { env: { ...env, BUTTERCUP_NO_DAEMON: '1' }, payload });
  assert.deepEqual({ code, out }, { code: 0, out: '{}' });
  assert.match(err, /does not answer on port/);
  assert.ok(ms < 2000, `it took ${ms} ms`);
  assert.equal(await client.health(port), null, 'nothing was started');
});

/* ---------------- every other copy ---------------- */

test('every other copy keeps the launcher it always had', () => {
  const copy = { agent: 'claude', exe: '/opt/Buttercup/buttercup', entry: '/opt/Buttercup/bin/buttercup.js' };
  const sh = '#!/bin/sh\n# buttercup-hook-managed\nELECTRON_RUN_AS_NODE=1 exec "/opt/Buttercup/buttercup" "/opt/Buttercup/bin/buttercup.js" hook claude "$@"\n';
  assert.equal(install.launcherText({ ...copy, platform: 'linux' }), sh);
  assert.equal(install.launcherText({ ...copy, platform: 'darwin' }), sh);
  assert.equal(
    install.launcherText({ ...copy, platform: 'win32' }),
    '@echo off\r\nrem buttercup-hook-managed\r\nset "ELECTRON_RUN_AS_NODE=1"\r\n"/opt/Buttercup/buttercup" "/opt/Buttercup/bin/buttercup.js" hook claude %*\r\n',
  );
  assert.equal(install.launcherText({ ...copy, agent: null, platform: 'linux' }), sh.replace(' hook claude', ''));
});

test('an installed copy that another AppImage started is not one itself', { skip: windows && 'the launcher is a .cmd file there' }, async (t) => {
  const { home, env } = await newHome(t);
  const launcherWith = (more) => {
    const { launcher } = install.installClaude({ cwd: home, env: { ...env, ...more }, packaged: true });
    return fs.readFileSync(launcher, 'utf8');
  };
  const APPIMAGE = '/home/me/Cursor.AppImage';
  // Cursor is an AppImage too, and what it starts inherits these.
  assert.match(launcherWith({ APPIMAGE, APPDIR: home }), /\bexec\b/);
  assert.doesNotMatch(launcherWith({ APPIMAGE, APPDIR: path.dirname(process.execPath) }), /\bexec\b/);
});

/* ---------------- at every start ---------------- */

const STALE = 'starts a program that is gone';

for (const [platform, rewrites] of [['linux', true], ['win32', false], ['darwin', false]]) {
  test(`at a start on ${platform} the launchers ${rewrites ? 'are written again' : 'stay as they are'}`, async (t) => {
    const { env } = await newHome(t);
    const connected = [install.agentLauncherPath('claude', env), install.agentLauncherPath('cursor', env), install.commandLauncherPath(env)];
    for (const file of connected) write(file, STALE);
    await startInstalled({ home: env.BUTTERCUP_HOME, platform, signed: true });
    for (const file of connected) assert.equal(fs.readFileSync(file, 'utf8') !== STALE, rewrites, path.basename(file));
    assert.deepEqual(fs.readdirSync(path.dirname(connected[0])).sort(), connected.map((file) => path.basename(file)).sort(), 'no others appear');
  });
}

test('Settings → Connection asks for a repair when a launcher starts something else', async (t) => {
  const { home, env } = await newHome(t);
  const inHome = { ...env, BUTTERCUP_HOME: home };
  const { launcher } = install.installClaude({ cwd: home, env: inHome, packaged: true });
  const copy = await startInstalled({ home, platform: 'linux' });
  const state = async () => (await copy.settingsAction('connection')).connections.claude.state;
  assert.equal(await state(), 'installed');
  write(launcher, STALE);
  assert.equal(await state(), 'repair');
});
