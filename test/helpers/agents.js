import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { text } from 'node:stream/consumers';

import { getState } from '../../src/client.js';
import { testHook } from '../../src/connect-test.js';

export const AGENTS = ['claude', 'gemini', 'cursor'];
const SETTINGS = { claude: '.claude/settings.json', gemini: '.gemini/settings.json', cursor: '.cursor/hooks.json' };

/** What each of them has to read from the hook that `fire` calls. */
export const ANSWERS = { claude: '', gemini: '{}', cursor: '{"continue":true}' };

export async function run(command, args, { payload = {}, ...options }) {
  const started = Date.now();
  const child = spawn(command, args, options);
  child.stdin.on('error', () => {
    /* it may never read its input */
  });
  child.stdin.end(JSON.stringify(payload));
  const [out, err, [code, signal]] = await Promise.all([text(child.stdout), text(child.stderr), once(child, 'close')]);
  return { code: signal ?? code, out: out.trim(), err: err.trim(), ms: Date.now() - started };
}

let fired = 0;

/** What an agent does: it runs the command from its settings in a shell, and waits for it. */
export async function fire(agent, { home, env, port }) {
  const nonce = `agents-${process.pid}-${(fired += 1)}`;
  const { event, payload } = testHook(agent, nonce);
  const { hooks } = JSON.parse(fs.readFileSync(path.join(home, SETTINGS[agent]), 'utf8'));
  const [entry] = hooks[event];
  const { command } = entry.hooks?.[0] ?? entry;
  const result = await run(command, [], { env, payload, shell: true });
  const state = await getState(port).catch(() => null);
  return { agent, ...result, arrived: Boolean(state) && JSON.stringify(state).includes(nonce) };
}

export const fireAll = (home) => Promise.all(AGENTS.map((agent) => fire(agent, home)));
