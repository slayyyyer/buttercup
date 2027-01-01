import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { STATES, VERSION, buttercupDir, readConfig } from './config.js';
import { startDaemon } from './daemon.js';
import { normalizeState } from './machine.js';
import { applyIdleDecay, levelFromXp, loadState } from './state.js';
import * as client from './client.js';
import FORMER from './former-name.cjs';
import { generateHatch } from './hatch.js';
import { runAgentHook } from './hook.js';
import { loadPrefs } from './prefs.js';
import {
  CLAUDE_HOOKS,
  CODEX_HOOKS,
  CURSOR_HOOKS,
  GEMINI_HOOKS,
  installClaude,
  installCodex,
  installCursor,
  installFreebuff,
  installGemini,
  uninstallClaude,
  uninstallCodex,
  uninstallCursor,
  uninstallFreebuff,
  uninstallGemini,
} from './install.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

const HELP = `buttercup ${VERSION} — a small companion for your coding agents

Usage:
  buttercup daemon                          run the daemon in the foreground
  buttercup event <state> [options]         send a state change
      --msg "text"                          speech bubble text
      --source claude|gemini|cursor|codex|… who sent it (shown in the bubble)
      --session <id>                        stable identity for concurrent agents
      --cwd <dir>                           project folder the activity card can open
  buttercup hello                           say hi to Buttercup
  buttercup celebrate [message]             celebrate a verified test or build pass
  buttercup dismiss <session>               clear one concurrent agent session
  buttercup status [--json]                 state, mood, XP, daemon health
  buttercup overlay [--dev] [--onboarding]  show the always-on-top companion window
  buttercup hatch "<prompt>"                generate a custom sprite with OpenAI Images
  buttercup install claude [--global]       wire Claude Code hooks + /buttercup command
  buttercup install gemini [--global]       wire Gemini CLI lifecycle hooks
  buttercup install cursor [--global]       wire Cursor lifecycle hooks
  buttercup install codex [--global]        wire Codex lifecycle hooks
  buttercup install freebuff                add best-effort event instructions to AGENTS.md
  buttercup uninstall claude [--global]     remove Claude hooks + /buttercup command
  buttercup uninstall gemini [--global]     remove Gemini CLI hooks
  buttercup uninstall cursor [--global]     remove Cursor hooks
  buttercup uninstall codex [--global]      remove Codex hooks
  buttercup uninstall freebuff              remove them from AGENTS.md
  buttercup help | buttercup version

States: ${STATES.join(', ')}
Overlay: drag to move, click to say hi, right-click for the menu.
Docs: README.md
`;

function print(text = '') {
  process.stdout.write(`${text}\n`);
}

function fail(text) {
  process.stderr.write(`${text}\n`);
}

function parseArgs(argv) {
  const args = [];
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--') {
      args.push(...argv.slice(i + 1));
      break;
    }
    if (token.startsWith('--')) {
      const eq = token.indexOf('=');
      if (eq > -1) {
        flags[token.slice(2, eq)] = token.slice(eq + 1);
      } else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) {
        flags[token.slice(2)] = argv[i + 1];
        i += 1;
      } else {
        flags[token.slice(2)] = true;
      }
    } else {
      args.push(token);
    }
  }
  return { args, flags };
}

function ago(ms) {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  return `${Math.round(minutes / 60)}h`;
}

function offlineSnapshot() {
  const stored = loadState();
  if (stored) applyIdleDecay(stored, Date.now());
  return {
    online: false,
    version: VERSION,
    companion: stored?.companion ?? null,
    xp: stored?.xp ?? 0,
    level: levelFromXp(stored?.xp ?? 0),
    mood: Math.round(stored?.mood ?? 70),
    current: { state: 'idle', message: null, source: null, since: null, seq: 0, sessionId: null },
    sessions: [],
    reaction: null,
  };
}

// She goes by the name in her settings, whatever her stored state calls her.
const named = (snapshot) => ({ ...snapshot, companion: { ...snapshot.companion, name: loadPrefs().companion.name } });

function printStatus(snapshot, config) {
  const { name, sprite } = snapshot.companion;
  const custom = sprite?.type === 'image' || sprite?.type === 'sheet';
  print(`${name} · ${custom ? 'custom sprite' : 'the little painter'} · Lv ${snapshot.level} · ${snapshot.xp} xp`);
  const source = snapshot.current?.source;
  const since = snapshot.current?.since ? `, ${ago(Date.now() - snapshot.current.since)} ago` : '';
  print(`state   ${snapshot.current?.state ?? 'idle'}${source ? ` (${source}${since})` : ''}`);
  print(`mood    ${snapshot.mood}/100`);
  if (snapshot.current?.message) print(`message ${snapshot.current.message}`);
  const sessions = Array.isArray(snapshot.sessions) ? snapshot.sessions : [];
  if (sessions.length > 1) {
    const summary = sessions.map((session) => `${session.source || session.id}: ${session.state}`).join(' · ');
    print(`agents  ${sessions.length} active (${summary})`);
  }
  print(
    snapshot.online
      ? `daemon  online at 127.0.0.1:${config.port}${snapshot.pid ? ` (pid ${snapshot.pid})` : ''}`
      : `daemon  offline — run \`buttercup overlay\` or \`buttercup daemon\``,
  );
  if (snapshot.watch?.enabled) {
    print(`watch   ${snapshot.watch.directory} (quiet ${snapshot.watch.quietMs}ms, git ${snapshot.watch.git ? 'on' : 'off'})`);
  } else if (snapshot.watch?.reason) {
    print(`watch   off (${snapshot.watch.reason})`);
  }
}

async function statusCommand(flags, config) {
  let snapshot = null;
  try {
    snapshot = await client.getState(config.port);
  } catch {
    /* genuinely offline; fall back to the persisted companion */
  }
  if (!snapshot) snapshot = offlineSnapshot();
  const payload = { ...named(snapshot), daemonPort: config.port };
  if (flags.json) {
    print(JSON.stringify(payload, null, 2));
    return 0;
  }
  printStatus(payload, config);
  return 0;
}

async function eventCommand(rest, flags, config) {
  const raw = rest.join(' ').trim();
  if (!raw) {
    fail(`buttercup: event needs a state. States: ${STATES.join(', ')}`);
    return 2;
  }
  let state;
  try {
    state = normalizeState(raw);
  } catch (error) {
    fail(`buttercup: ${error.message}`);
    return 2;
  }
  const message = typeof flags.msg === 'string' ? flags.msg : null;
  const source = (typeof flags.source === 'string' ? flags.source : process.env.BUTTERCUP_SOURCE || 'cli').slice(0, 40);
  const sessionId = (typeof flags.session === 'string' ? flags.session : process.env.BUTTERCUP_SESSION || '')
    .trim()
    .slice(0, 96);
  const cwd = (typeof flags.cwd === 'string' ? flags.cwd : process.cwd()).slice(0, 512);
  try {
    await client.ensureDaemon({ port: config.port });
    await client.postEvent(config.port, {
      state,
      message,
      source,
      ...(sessionId ? { sessionId } : {}),
      ...(cwd ? { cwd } : {}),
    });
  } catch (error) {
    fail(`buttercup: ${error.message}`);
    return 1;
  }
  return 0;
}

async function helloCommand(config) {
  try {
    await client.ensureDaemon({ port: config.port });
    const snapshot = named(await client.sendHello(config.port));
    print(`${snapshot.companion.name} seems pleased. (mood ${snapshot.mood}/100 · ${snapshot.xp} xp)`);
    return 0;
  } catch (error) {
    fail(`buttercup: ${error.message}`);
    return 1;
  }
}

async function celebrateCommand(rest, config) {
  const message = rest.join(' ').trim();
  try {
    await client.ensureDaemon({ port: config.port });
    const snapshot = named(await client.sendCelebration(config.port, message));
    print(`${snapshot.companion.name} celebrates${message ? `: ${message}` : '.'} (mood ${snapshot.mood}/100 · ${snapshot.xp} xp)`);
    return 0;
  } catch (error) {
    fail(`buttercup: ${error.message}`);
    return 1;
  }
}

async function dismissCommand(rest, config) {
  const sessionId = rest.join(' ').trim();
  if (!sessionId) {
    fail('buttercup: dismiss needs a session id. Run `buttercup status --json` to list active sessions.');
    return 2;
  }
  try {
    await client.ensureDaemon({ port: config.port });
    const snapshot = await client.dismissSession(config.port, sessionId);
    const active = Array.isArray(snapshot.sessions) ? snapshot.sessions.length : 0;
    print(`Dismissed ${sessionId}. ${active ? `${active} session${active === 1 ? '' : 's'} still active.` : 'All sessions are clear.'}`);
    return 0;
  } catch (error) {
    fail(`buttercup: ${error.message}`);
    return 1;
  }
}

async function overlayCommand(flags, config) {
  try {
    await client.ensureDaemon({ port: config.port });
  } catch (error) {
    fail(`buttercup: ${error.message}`);
    return 1;
  }

  let electronPath;
  try {
    ({ default: electronPath } = await import('electron'));
  } catch {
    fail('buttercup: Electron is not installed. Run `npm install` in this project first.');
    return 1;
  }

  const args = [ROOT];
  if (flags.dev) args.push('--dev');
  if (flags.onboarding) args.push('--onboarding');
  if (typeof flags.shot === 'string') args.push('--shot', path.resolve(flags.shot));
  if (flags['shot-exit']) args.push('--shot-exit');

  const child = spawn(electronPath, args, {
    detached: true,
    stdio: 'ignore',
    cwd: ROOT,
    env: { ...process.env, BUTTERCUP_PORT: String(config.port) },
  });
  child.unref();
  print('buttercup overlay starting… (drag to move, click to wave, right-click for menu)');
  return 0;
}

async function daemonCommand(config) {
  const daemon = await startDaemon({ config });
  print(`buttercup daemon listening on http://127.0.0.1:${daemon.port}`);
  print(`state: ${path.join(buttercupDir(), 'state.json')}`);
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      daemon.close().finally(() => process.exit(0));
    });
  }
  await new Promise(() => {});
  return 0;
}

async function hatchCommand(prompt, config) {
  if (!prompt) {
    fail('buttercup: hatch needs a prompt. Try: buttercup hatch "a tiny green dragon"');
    return 2;
  }

  const model = config.hatch?.model || 'gpt-image-1';
  print(`Hatching "${prompt}" with ${model}… (this can take up to a minute)`);
  try {
    const { sprite, file } = await generateHatch({ prompt, config });
    const online = await client.health(config.port);
    if (online) {
      try {
        await client.sendSprite(config.port, sprite);
      } catch {
        /* the next overlay launch will read the saved state instead */
      }
    }
    print(`Hatched! ${file}`);
    print(online ? 'The overlay has the new sprite.' : 'Run `buttercup overlay` to meet the new sprite.');
    return 0;
  } catch (error) {
    if (error.code === 'MISSING_API_KEY') {
      fail('buttercup: hatch needs OPENAI_API_KEY.');
      fail('  PowerShell:  $env:OPENAI_API_KEY = "sk-..."');
      fail('  bash:        export OPENAI_API_KEY="sk-..."');
      fail('Then run the same hatch command again.');
      return 2;
    }
    fail(`buttercup: ${error.message}`);
    return 1;
  }
}

const HOOK_AGENTS = {
  claude: { label: 'Claude Code', hooks: CLAUDE_HOOKS, install: installClaude },
  gemini: { label: 'Gemini CLI', hooks: GEMINI_HOOKS, install: installGemini },
  cursor: { label: 'Cursor', hooks: CURSOR_HOOKS, install: installCursor },
  codex: { label: 'Codex', hooks: CODEX_HOOKS, install: installCodex },
};

function installCommand(agent, flags) {
  if (agent === 'freebuff') {
    if (flags.global) {
      fail('buttercup: Freebuff reads AGENTS.md from the project root; --global is not supported.');
      return 2;
    }
    try {
      const result = installFreebuff();
      print('buttercup installed for Freebuff (project scope)');
      print(`  instructions ${result.agentsPath}`);
      if (result.backups.length) print(`  backups      ${result.backups.join(', ')}`);
      print('The watcher is the dependable signal; AGENTS.md events are best-effort.');
      return 0;
    } catch (error) {
      fail(`buttercup: ${error.message}`);
      return 1;
    }
  }
  const selected = HOOK_AGENTS[agent];
  if (!selected) {
    fail('buttercup: install supports "claude", "gemini", "cursor", "codex", or "freebuff".');
    return 2;
  }
  try {
    const result = selected.install({ global: Boolean(flags.global) });
    if (result.skipped) {
      print(`No changes for ${selected.label}: ${result.notes[0]}`);
      return 0;
    }
    print(`buttercup installed for ${selected.label} (${result.scope} scope)`);
    print(`  hooks    ${selected.hooks.map((hook) => hook.event).join(', ')}`);
    print(`  settings ${result.settingsPath}`);
    if (result.commandPath) print(`  command  ${result.commandPath}`);
    if (result.launcher) print(`  launcher ${result.launcher}`);
    if (result.backups.length) print(`  backups  ${result.backups.join(', ')}`);
    for (const note of result.notes) print(`  note     ${note}`);
    print(
      agent === 'claude'
        ? 'Start the overlay with `buttercup overlay`, then use /buttercup in Claude Code.'
        : `Start the overlay with \`buttercup overlay\`, then open ${selected.label}.`,
    );
    return 0;
  } catch (error) {
    fail(`buttercup: ${error.message}`);
    return 1;
  }
}

function uninstallCommand(agent, flags) {
  if (agent === 'freebuff') {
    if (flags.global) {
      fail('buttercup: Freebuff reads AGENTS.md from the project root; --global is not supported.');
      return 2;
    }
    try {
      const result = uninstallFreebuff();
      if (!result.removed) {
        print('AGENTS.md has no buttercup block.');
      } else {
        print('buttercup removed from Freebuff (project scope)');
        print(`  instructions ${result.removedFile ? 'file removed' : 'block removed'}`);
      }
      for (const note of result.notes) print(`  note  ${note}`);
      return 0;
    } catch (error) {
      fail(`buttercup: ${error.message}`);
      return 1;
    }
  }
  if (agent === 'gemini' || agent === 'cursor' || agent === 'codex') {
    try {
      const label = agent === 'gemini' ? 'Gemini CLI' : agent === 'cursor' ? 'Cursor' : 'Codex';
      const uninstall = agent === 'gemini' ? uninstallGemini : agent === 'cursor' ? uninstallCursor : uninstallCodex;
      const result = uninstall({
        global: Boolean(flags.global),
      });
      if (!result.removedHooks) {
        print(`Nothing to remove for ${label} (${result.scope} scope).`);
      } else {
        print(`buttercup removed from ${label} (${result.scope} scope)`);
        print(`  hooks removed  ${result.removedHooks}`);
      }
      for (const note of result.notes) print(`  note  ${note}`);
      return 0;
    } catch (error) {
      fail(`buttercup: ${error.message}`);
      return 1;
    }
  }
  if (agent !== 'claude') {
    fail('buttercup: uninstall supports "claude", "gemini", "cursor", "codex", or "freebuff".');
    return 2;
  }
  try {
    const result = uninstallClaude({ global: Boolean(flags.global) });
    if (!result.removedHooks && !result.removedCommand) {
      print(`Nothing to remove for Claude Code (${result.scope} scope).`);
    } else {
      print(`buttercup removed from Claude Code (${result.scope} scope)`);
      print(`  hooks removed  ${result.removedHooks}`);
      print(`  command        ${result.removedCommand ? 'removed' : 'left in place'}`);
    }
    for (const note of result.notes) print(`  note  ${note}`);
    return 0;
  } catch (error) {
    fail(`buttercup: ${error.message}`);
    return 1;
  }
}

export async function main(argv = process.argv.slice(2)) {
  FORMER.moveHome();
  const { args, flags } = parseArgs(argv);
  const config = readConfig();
  const command = args[0] || 'help';

  if (flags.version) {
    print(VERSION);
    return 0;
  }

  if (flags.help || command === 'help' || command === '-h') {
    print(HELP);
    return 0;
  }

  switch (command) {
    case 'daemon':
      return daemonCommand(config);
    case 'event':
      return eventCommand(args.slice(1), flags, config);
    case 'hello':
      return helloCommand(config);
    case 'celebrate':
      return celebrateCommand(args.slice(1), config);
    case 'dismiss':
      return dismissCommand(args.slice(1), config);
    case 'status':
      return statusCommand(flags, config);
    case 'overlay':
      return overlayCommand(flags, config);
    case 'hatch':
      return hatchCommand(args.slice(1).join(' ').trim(), config);
    case 'hook': {
      const rest = args.slice(1);
      const agent = ['claude', 'gemini', 'cursor', 'codex'].includes(rest[0]) ? rest[0] : 'claude';
      return runAgentHook(agent, agent === rest[0] ? rest[1] : rest[0]);
    }
    case 'install':
      return installCommand(args[1], flags);
    case 'uninstall':
      return uninstallCommand(args[1], flags);
    case 'version':
    case '--version':
    case '-v':
      print(VERSION);
      return 0;
    default:
      fail(`buttercup: unknown command "${command}"`);
      print(HELP);
      return 2;
  }
}
