/**
 * End-to-end check of the agents' connections on Linux, with the real AppImage.
 *
 * An AppImage is mounted in another place at every start, and only while she is
 * open. Up to 6.1.0 that broke every connection at the first restart. This one
 * connects Claude Code, Gemini CLI and Cursor in her settings window, calls their
 * hooks the way they do, and asserts that
 *   1. the events reach her,
 *   2. while she is closed, a hook answers at once, exits 0, and starts nothing,
 *   3. the events reach her again after an update, which renames the AppImage,
 *   4. no hook fails or hangs if she quits or crashes while an agent is busy,
 *   5. connections that 6.1.0 left broken work again at the next start,
 *   6. a hook still answers once the AppImage is deleted.
 *
 * Run with `node scripts/check-appimage.js [file]`, by default on the AppImage in
 * `dist/`. It needs FUSE 2 and a display, so it is not part of `node --test`.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { health } from '../src/client.js';
import { AGENTS, ANSWERS, fire, fireAll, run } from '../test/helpers/agents.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const original = process.argv[2] || fs.readdirSync(DIST).filter((name) => name.endsWith('.AppImage')).map((name) => path.join(DIST, name))[0];
if (process.platform !== 'linux' || !original) {
  console.error('check-appimage: needs Linux, and an AppImage from `npm run dist:linux`');
  process.exit(1);
}

function assert(label, condition, detail) {
  if (condition) {
    console.log(`ok     ${label}`);
    return;
  }
  console.error(`FAILED ${label}${detail === undefined ? '' : `: ${JSON.stringify(detail)}`}`);
  process.exitCode = 1;
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitFor(check, timeoutMs, label) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const value = await check();
      if (value) return value;
    } catch (error) {
      lastError = error;
    }
    await sleep(100);
  }
  throw new Error(`timed out waiting for ${label}${lastError ? `: ${lastError.message}` : ''}`);
}

/* ---------------- a computer of her own ---------------- */

const work = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'check-appimage-')));
const home = path.join(work, 'home');
const bin = path.join(home, '.buttercup', 'bin');
const port = await freePort();
const env = { ...process.env, HOME: home, BUTTERCUP_HOME: path.dirname(bin), BUTTERCUP_PORT: String(port) };
for (const name of ['XDG_CONFIG_HOME', 'XDG_CACHE_HOME', 'XDG_DATA_HOME', 'APPIMAGE', 'APPDIR']) delete env[name];
fs.mkdirSync(home);
const here = { home, env, port };

let appImage = path.join(work, 'Buttercup-1.0.0-linux-x86_64.AppImage');
fs.copyFileSync(original, appImage);
fs.chmodSync(appImage, 0o755);

/** Every process that runs her program, a daemon or a hook of hers included. */
function hers() {
  return fs.readdirSync('/proc').filter((pid) => {
    try {
      return /^\d+$/.test(pid) && path.basename(fs.readlinkSync(`/proc/${pid}/exe`)).startsWith('buttercup');
    } catch {
      return false;
    }
  });
}

/* ---------------- her windows, and her main process ---------------- */

async function evaluate(debuggingPort, match, expression) {
  const target = await waitFor(
    async () => (await (await fetch(`http://127.0.0.1:${debuggingPort}/json/list`)).json()).find(({ url }) => String(url).includes(match)),
    20_000,
    match || 'her main process',
  );
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  try {
    return await new Promise((resolve, reject) => {
      setTimeout(() => reject(new Error('no answer to a debugging call')), 20_000).unref();
      socket.addEventListener('error', () => reject(new Error('the debugging socket failed')));
      socket.addEventListener('open', () => {
        const params = { expression, awaitPromise: true, returnByValue: true, includeCommandLineAPI: true };
        socket.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params }));
      });
      socket.addEventListener('message', (event) => {
        const { id, error, result } = JSON.parse(event.data);
        if (id !== 1) return;
        if (error || result.exceptionDetails) reject(new Error(JSON.stringify(error || result.exceptionDetails)));
        else resolve(result.result.value);
      });
    });
  } finally {
    socket.close();
  }
}

let current = null;

async function open() {
  const windows = await freePort();
  const main = await freePort();
  const log = path.join(work, 'app.log');
  const file = fs.openSync(log, 'w');
  const child = spawn(appImage, [`--user-data-dir=${path.join(work, 'profile')}`, `--remote-debugging-port=${windows}`, '--remote-allow-origins=*', `--inspect=${main}`], {
    cwd: work,
    env,
    stdio: ['ignore', file, file],
  });
  fs.closeSync(file);
  current = child;
  const gone = new Promise((resolve) => child.once('exit', resolve));
  let pid = null;
  try {
    ({ pid } = await waitFor(() => health(port), 40_000, 'her daemon'));
    // Her launchers are written right after her daemon starts.
    await evaluate(windows, 'overlay/index.html', "window.buttercup.openSettings('connection').then(() => true)");
  } catch (error) {
    console.error(fs.readFileSync(log, 'utf8').slice(-3000));
    throw error;
  }
  const ended = (label) => Promise.race([gone.then(() => true), sleep(10_000).then(() => { throw new Error(`she did not ${label} within 10 s`); })]);
  return {
    connection: (operation, agent) =>
      evaluate(windows, 'settings.html', `window.buttercupSettings.action('connection', { operation: '${operation}', agent: '${agent}' })`),
    // What "Quit Buttercup" in her menu calls.
    quit: async () => {
      await evaluate(main, '', "(({ app }) => void setTimeout(() => app.quit(), 20))(require('electron'))");
      await ended('quit');
    },
    kill: async () => {
      process.kill(pid, 'SIGKILL');
      await ended('end');
    },
  };
}

/* ---------------- what the agents see ---------------- */

async function hooks(arrived, when) {
  for (const { agent, code, out, ms, ...rest } of await fireAll(here)) {
    const right = code === 0 && out === ANSWERS[agent] && rest.arrived === arrived && (arrived || ms < 1000);
    assert(`${agent}, ${when}: exit 0 in ${ms} ms, and the event ${arrived ? 'reaches her' : 'is let go'}`, right, { code, out, ...rest });
  }
}

/** A hook every 40 ms while she goes away in the given manner. */
async function busy(leave, when) {
  const running = [];
  const from = Date.now();
  let left = null;
  while (Date.now() - from < 2000) {
    running.push(fire('gemini', here));
    if (!left && Date.now() - from > 800) left = leave();
    await sleep(40);
  }
  await left;
  const results = await Promise.all(running);
  const wrong = results.filter(({ code, out }) => code !== 0 || out !== ANSWERS.gemini);
  const slowest = Math.max(...results.map(({ ms }) => ms));
  assert(`${when}: all ${results.length} hooks exit 0 with an answer`, wrong.length === 0, wrong.slice(0, 3));
  assert(`${when}: the slowest one took ${slowest} ms`, slowest < 4000);
  assert(`${when}: some reached her first`, results.some(({ arrived }) => arrived));
  assert(`${when}: nothing of hers keeps running`, !(await health(port)) && hers().length === 0, hers());
}

/* ---------------- the check ---------------- */

const from = Date.now();
try {
  let she = await open();
  for (const agent of AGENTS) {
    const { ok, connection } = await she.connection('install', agent);
    assert(`${agent} is connected under Settings → Connection`, ok, connection);
  }
  await hooks(true, 'connected just now');

  await busy(she.quit, 'she quits while an agent is busy');
  await hooks(false, 'closed');
  assert('a hook starts nothing while she is closed', !(await health(port)) && hers().length === 0, hers());
  const command = await run(path.join(bin, 'buttercup-cli'), ['status'], { env });
  assert('the /buttercup command says that she is closed', command.code === 1 && /not open/.test(command.err), command);

  // The updater puts the new version next to the old one, and deletes that.
  const updated = path.join(work, 'Buttercup-1.1.0-linux-x86_64.AppImage');
  fs.renameSync(appImage, updated);
  appImage = updated;
  she = await open();
  await hooks(true, 'after an update');
  for (const agent of AGENTS) {
    const { ok, connection, error } = await she.connection('test', agent);
    assert(`${agent}: the test under Settings → Connection passes, and says "${connection?.state}"`, ok && connection.state === 'connected', error);
  }

  await busy(she.kill, 'she crashes while an agent is busy');

  // What 6.1.0 wrote, in a mount that is gone.
  for (const [name, args] of [['buttercup-hook', ' hook claude'], ['buttercup-hook-gemini', ' hook gemini'], ['buttercup-hook-cursor', ' hook cursor'], ['buttercup-cli', '']]) {
    const mount = '/tmp/.mount_ButterGone00';
    fs.writeFileSync(path.join(bin, name), `#!/bin/sh\n# buttercup-hook-managed\nELECTRON_RUN_AS_NODE=1 exec "${mount}/buttercup" "${mount}/resources/app.asar.unpacked/bin/buttercup.js"${args} "$@"\n`);
  }
  const broken = await fireAll(here);
  assert('the connections are broken the way 6.1.0 leaves them', broken.every(({ code }) => code === 127), broken);
  she = await open();
  await hooks(true, 'repaired by the next start');
  const status = await run(path.join(bin, 'buttercup-cli'), ['status'], { env });
  assert('the /buttercup command works again too', status.code === 0 && status.out !== '', status);
  await she.quit();

  fs.rmSync(appImage);
  await hooks(false, 'the AppImage is deleted');
} catch (error) {
  assert(error.message, false);
} finally {
  // Only what this check started: the app, and a daemon or hook of its own.
  if (current && current.exitCode === null && current.signalCode === null) current.kill('SIGKILL');
  const stray = await health(port);
  if (stray) process.kill(stray.pid, 'SIGKILL');
  await sleep(500);
  fs.rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  console.log(`check-appimage: ${process.exitCode ? 'FAILED' : 'passed'} in ${Math.round((Date.now() - from) / 1000)} s`);
  process.exit();
}
