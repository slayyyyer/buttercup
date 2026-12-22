const { execFile } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

/**
 * Up to 5.0.0 she was Buttercup only on the screen. Her folder, the command, the
 * hooks in your agents' settings and the program itself were still called
 * `buffy`, the name she started out with.
 *
 * This is the one place that still knows that name. It brings what such a copy
 * has to the new one, recognizes what it left in the settings of other programs,
 * and clears it away once nothing can need it any more.
 */
const ID = 'buffy';
const NAME = 'Buffy';
const APP_ID = 'com.slayyyyer.buffy';
const COMMAND_FILE = 'buffy.md';
const COMMAND_MARKER = 'buffy-managed';

const WEEK = 7 * 24 * 60 * 60 * 1000;
// An old copy that is just closing can still write to its folder.
const CLOSING = 5 * 60 * 1000;
const NOTE = 'MOVED.txt';
const UNFINISHED = '.moving-in';
// Only the old copy itself can use these.
const LEFT_BEHIND = new Set(['bin', 'runtime.json', NOTE]);

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/**
 * Her old folder, or null when there is none, or when you chose a folder
 * yourself. Other programs have used the name too, so it has to look like hers.
 */
function formerHome(env = process.env) {
  if (env.BUTTERCUP_HOME || env.BUFFY_HOME) return null;
  const folder = path.join(os.homedir(), '.buffy');
  return ['preferences.json', 'state.json'].some((file) => readJson(path.join(folder, file))?.companion) ? folder : null;
}

/** Copy a folder, and say whether everything in it could be copied. */
function copyFolder(from, to, leave = new Set()) {
  let complete = true;
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (leave.has(entry.name) || entry.name.endsWith('.tmp')) continue;
    const [source, target] = [path.join(from, entry.name), path.join(to, entry.name)];
    try {
      if (!entry.isDirectory()) fs.copyFileSync(source, target);
      else if (!copyFolder(source, target)) complete = false;
    } catch (error) {
      console.error(`buttercup: could not copy ${source}: ${error.message}`);
      complete = false;
    }
  }
  return complete;
}

/** A sprite of your own is remembered by its whole path, and counts only inside her folder. */
function repointSprite(from, to) {
  const file = path.join(to, 'state.json');
  const state = readJson(file);
  const sprite = state?.companion?.sprite;
  if (typeof sprite?.file !== 'string') return;
  const inside = path.relative(from, sprite.file);
  if (inside.startsWith('..') || path.isAbsolute(inside)) return;
  sprite.file = path.join(to, inside);
  fs.writeFileSync(file, `${JSON.stringify(state, null, 2)}\n`);
}

const note = (to) => `Buttercup used to be called Buffy, and this was her folder. Everything in it was
copied to ${to}.

Agents that were open at that moment still look for her in here, so the app waits
a week before it deletes this folder. You can delete it yourself at any time.
`;

/**
 * Bring her old folder to the new place, the first time she starts under her new
 * name. Has to run before anything reads or makes the new folder. Everything is
 * copied: `clearOut` takes the old folder away later.
 */
function moveHome(env = process.env) {
  const to = path.join(os.homedir(), '.buttercup');
  const unfinished = path.join(to, UNFINISHED);
  if (fs.existsSync(to) && !fs.existsSync(unfinished)) return false;
  const from = formerHome(env);
  if (!from) return false;
  try {
    fs.mkdirSync(to, { recursive: true });
    // Until this file is gone, the next start does it all again.
    fs.writeFileSync(unfinished, '');
    const complete = copyFolder(from, to, LEFT_BEHIND);
    repointSprite(from, to);
    // Without the note the old folder stays for good.
    if (complete) fs.writeFileSync(path.join(from, NOTE), note(to));
    fs.rmSync(unfinished);
    return true;
  } catch (error) {
    console.error(`buttercup: could not move ${from} to ${to}: ${error.message}`);
    return false;
  }
}

/**
 * Whether a hook in an agent's settings is one of hers from those days: her
 * launcher, or the command line of a checkout.
 */
function isHook(command, agent) {
  if (typeof command !== 'string') return false;
  const launcher = `/buffy-hook${agent === 'claude' ? '' : `-${agent}`}`;
  return new RegExp(`${launcher}(\\.cmd)?(?![\\w-])|/bin/buffy\\.js"?\\s+hook\\s+${agent}\\b`).test(command.replace(/\\/g, '/'));
}

/**
 * Quit the old copy if it is still running. It answers on the same port, so she
 * would talk to it instead of starting her own daemon, and there would be two of
 * her on the screen. `health` is what the daemon on the port says about itself.
 */
async function quitFormer(health, env = process.env) {
  if (health?.service !== ID) return false;
  // Your own folder has to name the same process, not just whoever answered.
  const folder = formerHome(env);
  const { pid } = (folder && readJson(path.join(folder, 'runtime.json'))) || {};
  if (!Number.isInteger(pid) || pid !== health.pid) return false;
  const deadline = Date.now() + 5000;
  try {
    process.kill(pid);
    while (Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      process.kill(pid, 0);
    }
    return false;
  } catch (error) {
    return error.code === 'ESRCH';
  }
}

/**
 * Keep launching at login: that was registered for the old program. macOS does
 * not say whether it was on, so there it has to be switched on again.
 */
async function takeOverLaunchAtLogin({ app, enable, platform = process.platform, run = execFile }) {
  if (platform === 'linux') {
    const file = path.join(app.getPath('appData'), 'autostart', 'buffy.desktop');
    if (!fs.existsSync(file)) return;
    enable();
    fs.rmSync(file);
  }
  if (platform === 'win32') {
    const query = (key) =>
      new Promise((resolve) => {
        const full = `HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\${key}`;
        run('reg', ['query', full, '/v', APP_ID], { windowsHide: true }, (error, stdout) => resolve(error ? '' : stdout));
      });
    if (!(await query('Run'))) return;
    // Windows can switch it off by itself, and notes that with an odd first byte.
    const switchedOff = /REG_BINARY\s+[0-9a-f][13579bdf]/i.test(await query('Explorer\\StartupApproved\\Run'));
    if (!switchedOff) enable();
    app.setLoginItemSettings({ openAtLogin: false, name: APP_ID });
  }
}

/** The last time anything in a folder changed, apart from what `leave` names. */
function lastChange(folder, leave = new Set()) {
  return fs
    .readdirSync(folder, { withFileTypes: true })
    .filter((entry) => !leave.has(entry.name))
    .map((entry) => path.join(folder, entry.name))
    .reduce((last, file) => {
      const stat = fs.statSync(file);
      return Math.max(last, stat.isDirectory() ? lastChange(file) : stat.mtimeMs);
    }, 0);
}

/**
 * A week after the move, delete what the old copy left behind: its folder, the
 * profile of its windows, and the installers it downloaded. If something changed
 * in the folder since the move, somebody still uses it, and it all stays. The
 * launchers don't count: `reconnectAgents` in install.js writes them.
 */
function clearOut({ appData, env = process.env, platform = process.platform, now = Date.now() }) {
  const folder = formerHome(env);
  if (!folder || !fs.existsSync(path.join(folder, NOTE))) return false;
  const moved = fs.statSync(path.join(folder, NOTE)).mtimeMs;
  if (now - moved < WEEK || lastChange(folder, new Set(['bin'])) - moved > CLOSING) return false;

  const home = os.homedir();
  const remove = (...parts) => fs.rmSync(path.join(...parts), { recursive: true, force: true });
  const caches = {
    win32: env.LOCALAPPDATA || path.join(home, 'AppData', 'Local'),
    darwin: path.join(home, 'Library', 'Caches'),
  };
  remove(caches[platform] || env.XDG_CACHE_HOME || path.join(home, '.cache'), `${ID}-updater`);
  // Every window profile has this file, so another program's folder stays.
  if (fs.existsSync(path.join(appData, ID, 'Local State'))) remove(appData, ID);
  if (platform === 'darwin') {
    for (const kind of ['Caches', 'HTTPStorages', 'Preferences', 'Saved Application State']) {
      const place = path.join(home, 'Library', kind);
      const named = fs.existsSync(place) ? fs.readdirSync(place) : [];
      for (const name of named) if (name === APP_ID || name.startsWith(`${APP_ID}.`)) remove(place, name);
    }
  }
  remove(folder);
  return true;
}

module.exports = {
  ID,
  NAME,
  COMMAND_FILE,
  COMMAND_MARKER,
  NOTE,
  UNFINISHED,
  formerHome,
  moveHome,
  isHook,
  quitFormer,
  takeOverLaunchAtLogin,
  clearOut,
};
