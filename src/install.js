import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buttercupFile, ensureButtercupDir } from './config.js';
import FORMER from './former-name.cjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const BIN = path.resolve(HERE, '..', 'bin', 'buttercup.js');
const BIN_POSIX = BIN.replace(/\\/g, '/');
const MARKER = 'buttercup-managed';
const COMMAND_NAME = 'buttercup';
const FREEBUFF_START = '<!-- buttercup:start -->';
const FREEBUFF_END = '<!-- buttercup:end -->';
// A block that was added under her old name is replaced and removed just the same.
const FREEBUFF_BLOCK = new RegExp(`<!-- (${COMMAND_NAME}|${FORMER.ID}):start -->[\\s\\S]*?<!-- \\1:end -->`);

/**
 * Claude Code hooks we install. PermissionRequest is the explicit permission
 * signal; Notification still carries idle prompts and elicitation questions.
 * Every entry is idempotent and owned by Buttercup only when the command points at
 * Buttercup's stable launcher or development CLI.
 */
export const CLAUDE_HOOKS = [
  { event: 'SessionStart' },
  { event: 'UserPromptSubmit' },
  { event: 'PreToolUse' },
  // PermissionRequest can wait briefly for an opt-in decision from Buttercup.
  { event: 'PermissionRequest', timeout: 20 },
  { event: 'PostToolUse' },
  { event: 'PostToolUseFailure' },
  {
    event: 'Notification',
    matcher: 'permission_prompt|idle_prompt|agent_needs_input|elicitation_dialog',
  },
  { event: 'PreCompact' },
  { event: 'PostCompact' },
  { event: 'SubagentStop' },
  { event: 'Stop' },
  { event: 'SessionEnd' },
];

/** Gemini CLI lifecycle events that map cleanly onto Buttercup's state model. */
export const GEMINI_HOOKS = [
  { event: 'SessionStart' },
  { event: 'BeforeAgent' },
  { event: 'BeforeTool' },
  { event: 'AfterTool' },
  { event: 'AfterAgent' },
  { event: 'Notification' },
  { event: 'PreCompress' },
  { event: 'SessionEnd' },
];

/**
 * Cursor hooks are observational. Buttercup deliberately does not install
 * preToolUse: it is a permission hook, and a status companion must not
 * auto-approve tool calls.
 */
export const CURSOR_HOOKS = [
  { event: 'sessionStart' },
  { event: 'sessionEnd' },
  { event: 'beforeSubmitPrompt' },
  { event: 'postToolUse' },
  { event: 'postToolUseFailure' },
  { event: 'afterFileEdit' },
  { event: 'afterShellExecution' },
  { event: 'preCompact' },
  { event: 'subagentStop' },
  { event: 'stop' },
];

/** Codex lifecycle hooks are observational; async keeps Buttercup out of the turn. */
export const CODEX_HOOKS = [
  { event: 'SessionStart' },
  { event: 'UserPromptSubmit' },
  { event: 'PreToolUse' },
  { event: 'PermissionRequest' },
  { event: 'PostToolUse' },
  { event: 'PreCompact' },
  { event: 'PostCompact' },
  { event: 'SubagentStart' },
  { event: 'SubagentStop' },
  { event: 'Stop' },
  { event: 'Interrupt' },
  { event: 'SessionEnd' },
];

function quote(value) {
  return `"${String(value).replace(/\\/g, '/')}"`;
}

export function cliPrefix() {
  return `${quote(process.execPath)} ${quote(BIN)}`;
}

export function launcherPath(env = process.env) {
  return agentLauncherPath('claude', env);
}

export function agentLauncherPath(agent = 'claude', env = process.env) {
  const suffixes = { claude: '', gemini: '-gemini', cursor: '-cursor', codex: '-codex' };
  const suffix = suffixes[agent] ?? `-${agent}`;
  const name = `buttercup-hook${suffix}${process.platform === 'win32' ? '.cmd' : ''}`;
  return buttercupFile(path.join('bin', name), env);
}

export function commandLauncherPath(env = process.env) {
  return buttercupFile(path.join('bin', process.platform === 'win32' ? 'buttercup-cli.cmd' : 'buttercup-cli'), env);
}

function packagedHookEntry() {
  const unpacked = process.resourcesPath
    ? path.join(process.resourcesPath, 'app.asar.unpacked', 'bin', 'buttercup.js')
    : null;
  if (unpacked && fs.existsSync(unpacked)) return unpacked;
  return BIN;
}

/**
 * Whether she runs from an AppImage. That is mounted in another place at every
 * start, and only for as long as she is open.
 */
function runsFromAppImage(env) {
  if (!env.APPIMAGE || !env.APPDIR) return false;
  try {
    // An AppImage that started her, Cursor for one, leaves its own names here.
    return !path.relative(fs.realpathSync(env.APPDIR), process.execPath).startsWith('..');
  } catch {
    return false;
  }
}

/** The copy that is running. Only an AppImage needs to be open to be started. */
function thisCopy(env) {
  return {
    exe: process.execPath,
    entry: packagedHookEntry(),
    pid: runsFromAppImage(env) ? process.pid : null,
  };
}

const shQuote = (value) => `'${String(value).replaceAll("'", "'\\''")}'`;

/** What an agent reads from a hook with nothing to say, as hook.js writes it. */
const QUIET = {
  claude: ["answer=''"],
  gemini: ["answer='{}'"],
  cursor: [
    'case "$1" in',
    `  beforeSubmitPrompt) answer='{"continue":true}' ;;`,
    "  *) answer='{}' ;;",
    'esac',
  ],
  codex: [
    'case "$1" in',
    `  Stop|SubagentStop) answer='{"continue":true}' ;;`,
    "  *) answer='' ;;",
    'esac',
  ],
};

/**
 * A launcher is what an agent calls, or the `/buttercup` command if there is no
 * `agent`. It runs the packaged Electron binary in Node mode, so it works when no
 * system Node is installed. Its own path never changes between versions.
 *
 * With a `pid` she runs from an AppImage. Then her program is gone as soon as that
 * process is, and the launcher has to answer for her: an agent waits for its hooks,
 * and must not see one fail.
 */
export function launcherText({ agent = null, exe, entry, pid = null, platform = process.platform }) {
  const args = agent ? ` hook ${agent}` : '';
  if (platform === 'win32') {
    return [
      '@echo off',
      'rem buttercup-hook-managed',
      'set "ELECTRON_RUN_AS_NODE=1"',
      `"${exe}" "${entry}"${args} %*`,
      '',
    ].join('\r\n');
  }
  if (!pid) {
    return [
      '#!/bin/sh',
      '# buttercup-hook-managed',
      `ELECTRON_RUN_AS_NODE=1 exec "${exe}" "${entry}"${args} "$@"`,
      '',
    ].join('\n');
  }
  const start = `"$program" ${shQuote(entry)}${args} "$@"`;
  return [
    '#!/bin/sh',
    '# buttercup-hook-managed',
    '# She runs from an AppImage, so her program is only there while she is open.',
    '# She writes this file again at every start.',
    `program=${shQuote(exe)}`,
    'export ELECTRON_RUN_AS_NODE=1 BUTTERCUP_NO_DAEMON=1',
    ...(agent ? QUIET[agent] : []),
    '# Once she is gone, anybody can put another program in that place.',
    `if [ /proc/${pid}/exe -ef "$program" ]; then`,
    ...(agent
      ? [
          '  # If she quits right now, this ends in a crash. Dumping it would take seconds.',
          '  ulimit -c 0',
          `  hers=$(${start}) && answer=$hers`,
          'else',
          '  # Read what the agent sends, as her hook would, so that it can finish.',
          '  [ -t 0 ] || timeout 1 cat >/dev/null 2>&1',
          'fi',
          `[ -z "$answer" ] || printf '%s\\n' "$answer"`,
          'exit 0',
        ]
      : [
          `  exec ${start}`,
          'fi',
          "echo 'Buttercup is not open. Open the app, then try again.' >&2",
          'exit 1',
        ]),
    '',
  ].join('\n');
}

function writeLauncher(file, agent, env) {
  const text = launcherText({ agent, ...thisCopy(env) });
  try {
    if (process.platform === 'win32') {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, text);
    } else {
      // An agent may be starting it right now, so it is replaced in one go.
      writeAtomic(file, text, 0o755);
    }
    return file;
  } catch {
    return null;
  }
}

export function ensureLauncher({ env = process.env, packaged = false, agent = 'claude' } = {}) {
  if (!packaged) return null;
  return writeLauncher(agentLauncherPath(agent, env), agent, env);
}

/** The packaged `/buttercup` command uses the same stable Node-mode launcher. */
export function ensureCommandLauncher({ env = process.env, packaged = false } = {}) {
  if (!packaged) return null;
  return writeLauncher(commandLauncherPath(env), null, env);
}

const launcherFile = (agent, env) => (agent ? agentLauncherPath(agent, env) : commandLauncherPath(env));

/** Whether a launcher starts the copy that is running, and not one that is gone. */
export function startsThisCopy(agent, env = process.env) {
  try {
    return fs.readFileSync(launcherFile(agent, env), 'utf8') === launcherText({ agent, ...thisCopy(env) });
  } catch {
    return false;
  }
}

/** Make the launchers that are there start the copy that is running. */
export function refreshLaunchers({ env = process.env } = {}) {
  for (const agent of ['claude', 'gemini', 'cursor', 'codex', null]) {
    const file = launcherFile(agent, env);
    if (fs.existsSync(file) && !startsThisCopy(agent, env)) writeLauncher(file, agent, env);
  }
}

export function hookCommand(
  event,
  { env = process.env, packaged = false, launcher = null, agent = 'claude' } = {},
) {
  const stable = launcher || (packaged ? ensureLauncher({ env, packaged, agent }) : null);
  const command = stable
    ? `${quote(stable)} ${event}`
    : `${cliPrefix()} hook ${agent} ${event}`;
  // Cursor runs command hooks through PowerShell on Windows. A quoted path at
  // the start of a PowerShell command needs the call operator.
  return agent === 'cursor' && process.platform === 'win32' ? `& ${command}` : command;
}

export function claudePaths({ cwd = process.cwd(), global = false } = {}) {
  const base = global ? path.join(os.homedir(), '.claude') : path.join(cwd, '.claude');
  return {
    settings: path.join(base, 'settings.json'),
    command: path.join(base, 'commands', `${COMMAND_NAME}.md`),
  };
}

export function geminiPaths({ cwd = process.cwd(), global = false } = {}) {
  const base = global ? path.join(os.homedir(), '.gemini') : path.join(cwd, '.gemini');
  return { settings: path.join(base, 'settings.json') };
}

export function cursorPaths({ cwd = process.cwd(), global = false } = {}) {
  const base = global ? path.join(os.homedir(), '.cursor') : path.join(cwd, '.cursor');
  return { settings: path.join(base, 'hooks.json') };
}

export function codexPaths({ cwd = process.cwd(), global = false, env = process.env } = {}) {
  const base = global
    ? path.resolve(env.CODEX_HOME || path.join(os.homedir(), '.codex'))
    : path.join(cwd, '.codex');
  return { settings: path.join(base, 'hooks.json'), config: path.join(base, 'config.toml') };
}

export function codexHooksDisabled(configPath) {
  let text;
  try {
    text = fs.readFileSync(configPath, 'utf8');
  } catch {
    return false;
  }
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === '[features]');
  if (start < 0) return false;
  for (const line of lines.slice(start + 1)) {
    if (/^\s*\[/.test(line)) return false;
    if (/^\s*hooks\s*=\s*false\s*(?:#.*)?$/i.test(line)) return true;
  }
  return false;
}

function readSettings(file) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return { text: '', data: {} };
    throw error;
  }
  if (!text.trim()) return { text, data: {} };
  try {
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('not an object');
    return { text, data };
  } catch {
    throw new Error(`${file} is not a valid JSON object; refusing to modify it`);
  }
}

function commandOwnsAgent(command, agent, env) {
  if (typeof command !== 'string') return false;
  const normalized = command.replace(/\\/g, '/');
  const stable = agentLauncherPath(agent, env).replace(/\\/g, '/');
  if (normalized.includes(stable) || FORMER.isHook(command, agent)) return true;
  return normalized.includes(BIN_POSIX) && new RegExp(`hook\\s+${agent}\\b`).test(command);
}

function isButtercupHook(entry, env, agent = 'claude') {
  const hooks = Array.isArray(entry?.hooks) ? entry.hooks : [];
  return hooks.some((hook) => commandOwnsAgent(hook?.command, agent, env));
}

/** Remove just Buttercup's command from a Codex matcher group, preserving peers. */
function withoutButtercupHandler(entry, agent, env) {
  if (Array.isArray(entry?.hooks)) {
    const kept = entry.hooks.filter((hook) => !commandOwnsAgent(hook?.command, agent, env));
    if (!kept.length) return null;
    return kept.length === entry.hooks.length ? entry : { ...entry, hooks: kept };
  }
  return commandOwnsAgent(entry?.command, agent, env) ? null : entry;
}

function buttercupHandlerCount(entry, agent, env) {
  if (Array.isArray(entry?.hooks)) {
    return entry.hooks.filter((hook) => commandOwnsAgent(hook?.command, agent, env)).length;
  }
  return commandOwnsAgent(entry?.command, agent, env) ? 1 : 0;
}

function isButtercupCursorEntry(entry, env) {
  return commandOwnsAgent(entry?.command, 'cursor', env);
}

/** The commands of all hooks in an agent's settings. Cursor lists them without a group around them. */
function hookCommands(data) {
  const hooks = data?.hooks && typeof data.hooks === 'object' && !Array.isArray(data.hooks) ? data.hooks : {};
  return Object.values(hooks)
    .filter(Array.isArray)
    .flat()
    .flatMap((entry) => [entry, ...(Array.isArray(entry?.hooks) ? entry.hooks : [])])
    .map((hook) => hook?.command);
}

/** Whether a settings object already contains Buttercup's hooks for one agent. */
export function hasButtercupHooks(agent, data, env = process.env) {
  return hookCommands(data).some((command) => commandOwnsAgent(command, agent, env));
}

function stamp(now) {
  return new Date(now).toISOString().replace(/[:.]/g, '-');
}

function backup(file, now) {
  let target = `${file}.buttercup-backup-${stamp(now)}`;
  let index = 1;
  while (fs.existsSync(target)) {
    target = `${file}.buttercup-backup-${stamp(now)}-${index}`;
    index += 1;
  }
  fs.copyFileSync(file, target);
  return target;
}

function writeAtomic(file, text, mode) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  try {
    fs.writeFileSync(temp, text, mode ? { mode } : undefined);
    try {
      fs.renameSync(temp, file);
    } catch (error) {
      if (process.platform !== 'win32') throw error;
      fs.rmSync(file, { force: true });
      fs.renameSync(temp, file);
    }
    if (mode) fs.chmodSync(file, mode);
  } finally {
    fs.rmSync(temp, { force: true });
  }
}

function writeFile(file, text) {
  writeAtomic(file, text);
}

function manifestPath(env) {
  return buttercupFile('installs.json', env);
}

function readManifest(env) {
  try {
    const raw = JSON.parse(fs.readFileSync(manifestPath(env), 'utf8'));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function recordInstall(entry, env) {
  try {
    const entries = readManifest(env).filter((item) => !(item.kind === entry.kind && item.scope === entry.scope));
    entries.push(entry);
    ensureButtercupDir(env);
    writeAtomic(manifestPath(env), `${JSON.stringify(entries, null, 2)}\n`);
  } catch {
    /* bookkeeping only */
  }
}

function forgetInstall(kind, scope, env) {
  try {
    const entries = readManifest(env).filter((item) => !(item.kind === kind && item.scope === scope));
    ensureButtercupDir(env);
    writeAtomic(manifestPath(env), `${JSON.stringify(entries, null, 2)}\n`);
  } catch {
    /* bookkeeping only */
  }
}

export function claudeCommandMarkdown(prefix = cliPrefix()) {
  return [
    '---',
    'description: Check in with Buttercup, say hi to her, or hatch a new sprite',
    'argument-hint: [status|hello|hatch <prompt>]',
    '---',
    '',
    `<!-- ${MARKER} -->`,
    'Run the CLI with this exact prefix:',
    '',
    '```',
    prefix,
    '```',
    '',
    'The text after the command name is: `$ARGUMENTS`',
    '',
    `- empty or \`status\` → \`${prefix} status\``,
    `- \`hello\` → \`${prefix} hello\``,
    `- \`hatch <prompt>\` or any other text → \`${prefix} hatch "<prompt>"\``,
    '',
    'Relay the output to the user. Add at most one short sentence; do not do anything else.',
    '',
  ].join('\n');
}

/** Claude's command for her had her old name too. One you wrote yourself stays. */
function removeFormerCommand(command) {
  const file = path.join(path.dirname(command), FORMER.COMMAND_FILE);
  if (!fs.existsSync(file) || !fs.readFileSync(file, 'utf8').includes(FORMER.COMMAND_MARKER)) return false;
  fs.rmSync(file);
  return true;
}

/**
 * Merge Buttercup hooks into Claude Code settings without touching anything else.
 * Existing hooks for the same events are kept; our own entries are replaced so
 * repeated installs stay idempotent. Writes are atomic, and a failure while
 * writing the command file rolls the settings file back to its prior bytes.
 */
export function installClaude({
  cwd = process.cwd(),
  global = false,
  env = process.env,
  now = Date.now(),
  packaged = false,
} = {}) {
  const paths = claudePaths({ cwd, global });
  const scope = global ? 'user' : 'project';
  const result = {
    scope,
    settingsPath: paths.settings,
    commandPath: paths.command,
    backups: [],
    changed: [],
    notes: [],
    hooks: CLAUDE_HOOKS.map((hook) => hook.event),
    launcher: null,
    commandLauncher: null,
    skipped: false,
  };

  const { text, data } = readSettings(paths.settings);
  if (data.disableAllHooks === true) {
    result.skipped = true;
    result.notes.push('Claude Code has disableAllHooks enabled. Buttercup left the settings untouched; enable hooks in Claude Code first.');
    return result;
  }

  const launcher = packaged ? ensureLauncher({ env, packaged }) : null;
  result.launcher = launcher;
  if (packaged && !launcher) {
    result.notes.push('The stable hook launcher could not be created; hooks may not run until this is fixed.');
  }

  const settings = { ...data };
  const existingHooks =
    settings.hooks && typeof settings.hooks === 'object' && !Array.isArray(settings.hooks) ? settings.hooks : {};
  const hooks = { ...existingHooks };

  for (const { event, matcher, timeout = 10 } of CLAUDE_HOOKS) {
    const current = Array.isArray(hooks[event]) ? hooks[event] : [];
    const kept = current.filter((entry) => !isButtercupHook(entry, env));
    const entry = {
      hooks: [{ type: 'command', command: hookCommand(event, { env, packaged, launcher }), timeout }],
    };
    if (matcher) entry.matcher = matcher;
    hooks[event] = [...kept, entry];
  }
  settings.hooks = hooks;

  const nextSettings = `${JSON.stringify(settings, null, 2)}\n`;
  if (nextSettings !== text) {
    if (text.trim()) result.backups.push(backup(paths.settings, now));
    writeFile(paths.settings, nextSettings);
    result.changed.push(paths.settings);
  }

  const commandPrefix = packaged
    ? ensureCommandLauncher({ env, packaged }) || cliPrefix()
    : cliPrefix();
  if (packaged) result.commandLauncher = commandLauncherPath(env);
  const commandText = claudeCommandMarkdown(commandPrefix);
  let previousCommand = '';
  try {
    previousCommand = fs.readFileSync(paths.command, 'utf8');
  } catch {
    /* new command file */
  }
  if (previousCommand !== commandText) {
    try {
      if (previousCommand.trim()) result.backups.push(backup(paths.command, now));
      writeFile(paths.command, commandText);
      result.changed.push(paths.command);
    } catch (error) {
      if (result.changed.includes(paths.settings)) {
        if (text) writeFile(paths.settings, text);
        else fs.rmSync(paths.settings, { force: true });
      }
      throw new Error(`could not write ${paths.command}: ${error.message}; Claude settings were restored`);
    }
  }
  removeFormerCommand(paths.command);

  recordInstall(
    {
      kind: 'claude',
      scope,
      settings: paths.settings,
      command: paths.command,
      launcher,
      backups: result.backups,
      installedAt: new Date(now).toISOString(),
    },
    env,
  );

  if (global) result.notes.push('user scope applies to every Claude Code project on this machine');
  if (launcher) result.notes.push(`stable launcher: ${launcher}`);  result.notes.push('Hooks run silently and never block Claude Code; if Buttercup is unavailable the hook exits 0.');
  return result;
}

export function uninstallClaude({ cwd = process.cwd(), global = false, env = process.env } = {}) {
  const paths = claudePaths({ cwd, global });
  const scope = global ? 'user' : 'project';
  const result = {
    scope,
    settingsPath: paths.settings,
    commandPath: paths.command,
    removedHooks: 0,
    removedCommand: false,
    changed: [],
    notes: [],
  };

  if (fs.existsSync(paths.settings)) {
    const { text, data } = readSettings(paths.settings);
    if (data.hooks && typeof data.hooks === 'object' && !Array.isArray(data.hooks)) {
      const hooks = { ...data.hooks };
      for (const event of Object.keys(hooks)) {
        const list = Array.isArray(hooks[event]) ? hooks[event] : [];
        const kept = list.filter((entry) => !isButtercupHook(entry, env));
        result.removedHooks += list.length - kept.length;
        if (kept.length) hooks[event] = kept;
        else delete hooks[event];
      }
      data.hooks = hooks;
      if (!Object.keys(hooks).length) delete data.hooks;

      const nextSettings = `${JSON.stringify(data, null, 2)}\n`;
      if (nextSettings !== text) {
        writeFile(paths.settings, nextSettings);
        result.changed.push(paths.settings);
      }
    }
  }

  if (fs.existsSync(paths.command)) {
    const text = fs.readFileSync(paths.command, 'utf8');
    if (text.includes(MARKER)) {
      fs.rmSync(paths.command);
      result.removedCommand = true;
      result.changed.push(paths.command);
    } else {
      result.notes.push(`left ${paths.command} alone because it is not buttercup-managed`);
    }
  }
  if (removeFormerCommand(paths.command)) result.removedCommand = true;

  forgetInstall('claude', scope, env);
  return result;
}

/**
 * Merge Buttercup's hook groups into Gemini CLI settings. Gemini keeps hooks in
 * the same settings.json as the rest of its configuration, so every unrelated
 * key and existing hook group is preserved.
 */
export function installGemini({
  cwd = process.cwd(),
  global = false,
  env = process.env,
  now = Date.now(),
  packaged = false,
} = {}) {
  const paths = geminiPaths({ cwd, global });
  const scope = global ? 'user' : 'project';
  const result = {
    agent: 'gemini',
    scope,
    settingsPath: paths.settings,
    backups: [],
    changed: [],
    notes: [],
    hooks: GEMINI_HOOKS.map((hook) => hook.event),
    launcher: null,
    skipped: false,
  };

  const { text, data } = readSettings(paths.settings);
  if (data.hooksConfig?.enabled === false) {
    result.skipped = true;
    result.notes.push('Gemini CLI hooks are disabled. Buttercup left the settings untouched; enable hooks in Gemini CLI first.');
    return result;
  }

  const launcher = packaged ? ensureLauncher({ env, packaged, agent: 'gemini' }) : null;
  result.launcher = launcher;
  if (packaged && !launcher) {
    result.notes.push('The stable Gemini launcher could not be created; hooks may not run until this is fixed.');
  }

  const settings = { ...data };
  const existingHooks =
    settings.hooks && typeof settings.hooks === 'object' && !Array.isArray(settings.hooks) ? settings.hooks : {};
  const hooks = { ...existingHooks };

  for (const { event } of GEMINI_HOOKS) {
    const current = Array.isArray(hooks[event]) ? hooks[event] : [];
    const kept = current.filter((entry) => !isButtercupHook(entry, env, 'gemini'));
    hooks[event] = [
      ...kept,
      {
        hooks: [
          {
            name: 'buttercup',
            type: 'command',
            command: hookCommand(event, { env, packaged, launcher, agent: 'gemini' }),
            timeout: 10_000,
            description: 'Mirror this Gemini CLI session in Buttercup',
          },
        ],
      },
    ];
  }
  settings.hooks = hooks;

  const nextSettings = `${JSON.stringify(settings, null, 2)}\n`;
  if (nextSettings !== text) {
    if (text.trim()) result.backups.push(backup(paths.settings, now));
    writeFile(paths.settings, nextSettings);
    result.changed.push(paths.settings);
  }

  recordInstall(
    {
      kind: 'gemini',
      scope,
      settings: paths.settings,
      launcher,
      backups: result.backups,
      installedAt: new Date(now).toISOString(),
    },
    env,
  );

  if (global) result.notes.push('user scope applies to every Gemini CLI project on this machine');
  if (launcher) result.notes.push(`stable launcher: ${launcher}`);
  result.notes.push('Gemini hooks write an empty JSON object and never block the agent.');
  return result;
}

export function uninstallGemini({ cwd = process.cwd(), global = false, env = process.env } = {}) {
  const paths = geminiPaths({ cwd, global });
  const scope = global ? 'user' : 'project';
  const result = {
    agent: 'gemini',
    scope,
    settingsPath: paths.settings,
    removedHooks: 0,
    changed: [],
    notes: [],
  };

  if (fs.existsSync(paths.settings)) {
    const { text, data } = readSettings(paths.settings);
    if (data.hooks && typeof data.hooks === 'object' && !Array.isArray(data.hooks)) {
      const hooks = { ...data.hooks };
      for (const event of Object.keys(hooks)) {
        const list = Array.isArray(hooks[event]) ? hooks[event] : [];
        const kept = list.filter((entry) => !isButtercupHook(entry, env, 'gemini'));
        result.removedHooks += list.length - kept.length;
        if (kept.length) hooks[event] = kept;
        else delete hooks[event];
      }
      data.hooks = hooks;
      if (!Object.keys(hooks).length) delete data.hooks;

      const nextSettings = `${JSON.stringify(data, null, 2)}\n`;
      if (nextSettings !== text) {
        writeFile(paths.settings, nextSettings);
        result.changed.push(paths.settings);
      }
    }
  }

  forgetInstall('gemini', scope, env);
  return result;
}

/** Merge Buttercup's observational hooks into Cursor's hooks.json. */
export function installCursor({
  cwd = process.cwd(),
  global = false,
  env = process.env,
  now = Date.now(),
  packaged = false,
} = {}) {
  const paths = cursorPaths({ cwd, global });
  const scope = global ? 'user' : 'project';
  const result = {
    agent: 'cursor',
    scope,
    settingsPath: paths.settings,
    backups: [],
    changed: [],
    notes: [],
    hooks: CURSOR_HOOKS.map((hook) => hook.event),
    launcher: null,
    skipped: false,
  };

  const { text, data } = readSettings(paths.settings);
  const launcher = packaged ? ensureLauncher({ env, packaged, agent: 'cursor' }) : null;
  result.launcher = launcher;
  if (packaged && !launcher) {
    result.notes.push('The stable Cursor launcher could not be created; hooks may not run until this is fixed.');
  }

  const settings = { ...data };
  settings.version = Number.isInteger(data.version) && data.version > 0 ? data.version : 1;
  const existingHooks =
    settings.hooks && typeof settings.hooks === 'object' && !Array.isArray(settings.hooks) ? settings.hooks : {};
  const hooks = { ...existingHooks };

  for (const { event } of CURSOR_HOOKS) {
    const current = Array.isArray(hooks[event]) ? hooks[event] : [];
    const kept = current.filter((entry) => !isButtercupCursorEntry(entry, env));
    hooks[event] = [
      ...kept,
      {
        command: hookCommand(event, { env, packaged, launcher, agent: 'cursor' }),
        timeout: 10,
      },
    ];
  }
  settings.hooks = hooks;

  const nextSettings = `${JSON.stringify(settings, null, 2)}\n`;
  if (nextSettings !== text) {
    if (text.trim()) result.backups.push(backup(paths.settings, now));
    writeFile(paths.settings, nextSettings);
    result.changed.push(paths.settings);
  }

  recordInstall(
    {
      kind: 'cursor',
      scope,
      settings: paths.settings,
      launcher,
      backups: result.backups,
      installedAt: new Date(now).toISOString(),
    },
    env,
  );

  if (global) result.notes.push('user scope applies to every Cursor workspace on this machine');
  if (launcher) result.notes.push(`stable launcher: ${launcher}`);
  result.notes.push('Buttercup does not install Cursor preToolUse, so it never approves or blocks a tool call.');
  return result;
}

export function uninstallCursor({ cwd = process.cwd(), global = false, env = process.env } = {}) {
  const paths = cursorPaths({ cwd, global });
  const scope = global ? 'user' : 'project';
  const result = {
    agent: 'cursor',
    scope,
    settingsPath: paths.settings,
    removedHooks: 0,
    changed: [],
    notes: [],
  };

  if (fs.existsSync(paths.settings)) {
    const { text, data } = readSettings(paths.settings);
    if (data.hooks && typeof data.hooks === 'object' && !Array.isArray(data.hooks)) {
      const hooks = { ...data.hooks };
      for (const event of Object.keys(hooks)) {
        const list = Array.isArray(hooks[event]) ? hooks[event] : [];
        const kept = list.filter((entry) => !isButtercupCursorEntry(entry, env));
        result.removedHooks += list.length - kept.length;
        if (kept.length) hooks[event] = kept;
        else delete hooks[event];
      }
      data.hooks = hooks;
      if (!Object.keys(hooks).length) delete data.hooks;

      const nextSettings = `${JSON.stringify(data, null, 2)}\n`;
      if (nextSettings !== text) {
        writeFile(paths.settings, nextSettings);
        result.changed.push(paths.settings);
      }
    }
  }

  forgetInstall('cursor', scope, env);
  return result;
}

/** Merge observational command hooks into Codex's hooks.json. */
export function installCodex({
  cwd = process.cwd(),
  global = false,
  env = process.env,
  now = Date.now(),
  packaged = false,
} = {}) {
  const paths = codexPaths({ cwd, global, env });
  const scope = global ? 'user' : 'project';
  const result = {
    agent: 'codex',
    scope,
    settingsPath: paths.settings,
    backups: [],
    changed: [],
    notes: [],
    hooks: CODEX_HOOKS.map((hook) => hook.event),
    launcher: null,
    skipped: false,
  };

  if (codexHooksDisabled(paths.config)) {
    result.skipped = true;
    result.notes.push('Codex hooks are disabled by [features].hooks = false in config.toml. Buttercup left hooks.json untouched.');
    return result;
  }
  const { text, data } = readSettings(paths.settings);
  const launcher = packaged ? ensureLauncher({ env, packaged, agent: 'codex' }) : null;
  result.launcher = launcher;
  if (packaged && !launcher) {
    result.notes.push('The stable Codex launcher could not be created; hooks may not run until this is fixed.');
  }

  const settings = { ...data };
  const existingHooks =
    settings.hooks && typeof settings.hooks === 'object' && !Array.isArray(settings.hooks) ? settings.hooks : {};
  const hooks = { ...existingHooks };

  for (const { event } of CODEX_HOOKS) {
    const current = Array.isArray(hooks[event]) ? hooks[event] : [];
    const kept = current.map((entry) => withoutButtercupHandler(entry, 'codex', env)).filter(Boolean);
    const sessionEnd = event === 'SessionEnd';
    const command = hookCommand(event, { env, packaged, launcher, agent: 'codex' });
    hooks[event] = [
      ...kept,
      {
        hooks: [
          {
            type: 'command',
            command,
            ...(process.platform === 'win32' ? { commandWindows: `& ${command}` } : {}),
            timeout: sessionEnd || event === 'Interrupt' ? 3 : 10,
            ...(!sessionEnd ? { async: true } : {}),
          },
        ],
      },
    ];
  }
  settings.hooks = hooks;

  const nextSettings = `${JSON.stringify(settings, null, 2)}\n`;
  if (nextSettings !== text) {
    if (text.trim()) result.backups.push(backup(paths.settings, now));
    writeFile(paths.settings, nextSettings);
    result.changed.push(paths.settings);
  }

  recordInstall(
    {
      kind: 'codex',
      scope,
      settings: paths.settings,
      launcher,
      backups: result.backups,
      installedAt: new Date(now).toISOString(),
    },
    env,
  );

  if (global) result.notes.push('user scope applies to every Codex project using this CODEX_HOME');
  if (launcher) result.notes.push(`stable launcher: ${launcher}`);
  result.notes.push('Codex requires you to review and trust new hook definitions with /hooks before they run.');
  result.notes.push('Buttercup only observes permission requests; Codex still asks you to approve them.');
  if (fs.existsSync(paths.config)) {
    result.notes.push('Codex also has config.toml at this scope; inline [hooks] entries are merged and may cause a startup warning.');
  }
  return result;
}

export function uninstallCodex({ cwd = process.cwd(), global = false, env = process.env } = {}) {
  const paths = codexPaths({ cwd, global, env });
  const scope = global ? 'user' : 'project';
  const result = {
    agent: 'codex',
    scope,
    settingsPath: paths.settings,
    removedHooks: 0,
    changed: [],
    notes: [],
  };

  if (fs.existsSync(paths.settings)) {
    const { text, data } = readSettings(paths.settings);
    if (data.hooks && typeof data.hooks === 'object' && !Array.isArray(data.hooks)) {
      const hooks = { ...data.hooks };
      for (const event of Object.keys(hooks)) {
        const list = Array.isArray(hooks[event]) ? hooks[event] : [];
        result.removedHooks += list.reduce((count, entry) => count + buttercupHandlerCount(entry, 'codex', env), 0);
        const kept = list.map((entry) => withoutButtercupHandler(entry, 'codex', env)).filter(Boolean);
        if (kept.length) hooks[event] = kept;
        else delete hooks[event];
      }
      data.hooks = hooks;
      if (!Object.keys(hooks).length) delete data.hooks;

      const nextSettings = `${JSON.stringify(data, null, 2)}\n`;
      if (nextSettings !== text) {
        writeFile(paths.settings, nextSettings);
        result.changed.push(paths.settings);
      }
    }
  }

  forgetInstall('codex', scope, env);
  return result;
}

/**
 * Connect the agents again that an installed copy had connected under her old
 * name, for every project on this machine. An agent that was open during the
 * update keeps calling the old launchers, so those start this copy from now on.
 * Returns the agents that are still connected the old way.
 */
export function reconnectAgents({ env = process.env } = {}) {
  const folder = FORMER.formerHome(env);
  if (!folder) return [];
  const suffix = process.platform === 'win32' ? '.cmd' : '';
  const launchers = { hook: 'claude', 'hook-gemini': 'gemini', 'hook-cursor': 'cursor', 'hook-codex': 'codex', cli: null };
  for (const [name, agent] of Object.entries(launchers)) {
    const file = path.join(folder, 'bin', `${FORMER.ID}-${name}${suffix}`);
    if (fs.existsSync(file)) writeLauncher(file, agent, env);
  }

  const left = [];
  const agents = {
    claude: [claudePaths, installClaude],
    gemini: [geminiPaths, installGemini],
    cursor: [cursorPaths, installCursor],
    codex: [codexPaths, installCodex],
  };
  for (const [agent, [paths, install]] of Object.entries(agents)) {
    const { settings } = paths({ global: true, env });
    const connected = () => hookCommands(readSettings(settings).data).some((command) => FORMER.isHook(command, agent));
    try {
      if (connected()) install({ global: true, env, packaged: true });
      if (connected()) left.push(agent);
    } catch (error) {
      console.error(`buttercup: could not connect ${agent} again: ${error.message}`);
      left.push(agent);
    }
  }
  return left;
}

export function freebuffPaths({ cwd = process.cwd() } = {}) {
  return { agents: path.join(cwd, 'AGENTS.md') };
}

/** Instructions appended to AGENTS.md; Freebuff reads that file as knowledge. */
export function freebuffInstructions() {
  const prefix = cliPrefix();
  return [
    FREEBUFF_START,
    '## Buttercup companion',
    '',
    'A small desktop companion named Buttercup mirrors this session. These event commands are silent, return immediately, and are required at the checkpoints below. Run each one with the shell tool.',
    '',
    `- **As your first action, before planning:** \`${prefix} event thinking --source freebuff\``,
    `- **Before each file edit or project-changing tool call:** \`${prefix} event working --source freebuff --msg "what you are doing"\``,
    `- **Only after a test or build command exited 0 and you saw the passing result:** \`${prefix} celebrate "tests passed"\``,
    `- **Before you stop because you need the user's approval or input:** \`${prefix} event needs-you --source freebuff --msg "what you need"\``,
    `- **Before you stop after completing the task:** \`${prefix} event done --source freebuff\``,
    '',
    'End every turn with exactly one of `needs-you` or `done`. Do not skip `done` because the task was small. The repo watcher detects file edits, but it cannot report your reasoning, questions, or completion; these commands are the only way Buttercup learns those states.',
    '',
    'If one of these commands fails, continue the task and do not wait for it. Never mention Buttercup in your replies.',
    FREEBUFF_END,
  ].join('\n');
}

function upsertManagedBlock(file, block, now) {
  let existing = '';
  try {
    existing = fs.readFileSync(file, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  const trimmed = existing.replace(/\s+$/, '');
  const next = FREEBUFF_BLOCK.test(existing)
    ? existing.replace(FREEBUFF_BLOCK, () => block)
    : trimmed
      ? `${trimmed}\n\n${block}\n`
      : `${block}\n`;

  if (next === existing) return { changed: false, backups: [] };

  const backups = [];
  if (existing.trim()) backups.push(backup(file, now));
  writeFile(file, next);
  return { changed: true, backups };
}

function removeManagedBlock(file) {
  if (!fs.existsSync(file)) return { changed: false, removed: false, removedFile: false };

  const existing = fs.readFileSync(file, 'utf8');
  if (!FREEBUFF_BLOCK.test(existing)) return { changed: false, removed: false, removedFile: false };

  const next = existing.replace(FREEBUFF_BLOCK, '').replace(/\s+$/, '');
  if (!next.trim()) {
    fs.rmSync(file);
    return { changed: true, removed: true, removedFile: true };
  }

  writeFile(file, `${next}\n`);
  return { changed: true, removed: true, removedFile: false };
}

/** Add buttercup's instructions to a project's AGENTS.md without clobbering it. */
export function installFreebuff({ cwd = process.cwd(), env = process.env, now = Date.now() } = {}) {
  const paths = freebuffPaths({ cwd });
  const update = upsertManagedBlock(paths.agents, freebuffInstructions(), now);
  const result = {
    scope: 'project',
    agentsPath: paths.agents,
    backups: update.backups,
    changed: update.changed ? [paths.agents] : [],
    notes: ['Freebuff reads AGENTS.md as a knowledge file; its events are best-effort. The repo watcher is the dependable signal.'],
  };

  recordInstall(
    {
      kind: 'freebuff',
      scope: 'project',
      agents: paths.agents,
      backups: update.backups,
      installedAt: new Date(now).toISOString(),
    },
    env,
  );

  return result;
}

/** Remove only the marked buttercup block; user content stays untouched. */
export function uninstallFreebuff({ cwd = process.cwd(), env = process.env } = {}) {
  const paths = freebuffPaths({ cwd });
  const removal = removeManagedBlock(paths.agents);
  const result = {
    scope: 'project',
    agentsPath: paths.agents,
    removed: removal.removed,
    removedFile: removal.removedFile,
    changed: removal.changed ? [paths.agents] : [],
    notes: [],
  };

  if (!removal.removed) result.notes.push('AGENTS.md has no buttercup block');
  forgetInstall('freebuff', 'project', env);
  return result;
}
