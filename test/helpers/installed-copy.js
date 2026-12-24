import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const MAIN = fileURLToPath(new URL('../../overlay/main.cjs', import.meta.url));
const load = createRequire(MAIN);

/** The version that an installed copy runs in these tests. */
export const RUNNING = '5.0.0';

// Takes any call: it answers the ones it knows, and does nothing on the others.
const standIn = (answers = {}) =>
  new Proxy(answers, {
    // Not a promise, so an `await` gets the stand-in itself.
    get: (known, name) => (name in known || name === 'then' ? known[name] : () => {}),
  });

const settled = () => new Promise((resolve) => setImmediate(resolve));

/**
 * electron-updater as she uses it. The events come in the order of its
 * AppUpdater.js, and it downloads what it finds only with `autoDownload`.
 * `latest` is the newest release, or the error that looking for it ends in.
 */
class Updater extends EventEmitter {
  autoDownload = true;
  downloading = null;
  installed = null;

  constructor(latest) {
    super();
    this.latest = latest;
  }

  async checkForUpdates() {
    await settled();
    const { latest } = this;
    if (latest instanceof Error) {
      this.emit('error', latest);
      throw latest;
    }
    if (latest === RUNNING) {
      this.emit('update-not-available', { version: latest });
      return;
    }
    this.emit('update-available', { version: latest });
    if (this.autoDownload) this.downloading = latest;
  }

  async finishDownload() {
    this.emit('update-downloaded', { version: this.downloading });
    await settled();
  }

  quitAndInstall() {
    this.installed = this.downloading;
  }
}

/**
 * Her window among the others. Electron's calls do here what they do for real:
 * as measured on Windows, and as the source of Electron, GNOME and KDE says for
 * the rest.
 */
class HerWindow extends EventEmitter {
  visible = true;
  focused = false;
  /** In front of every other window, also the one you go to next. */
  floats = false;
  /** In front of the window you are in, for as long as you stay there. */
  front = true;
  /** Screenshots and recordings show her. */
  inScreenshots = true;

  constructor(system, copy) {
    super();
    this.system = system;
    this.copy = copy;
  }

  isVisible() {
    return this.visible;
  }

  isFocused() {
    return this.focused;
  }

  isAlwaysOnTop() {
    return this.floats;
  }

  /** You go to another window. It covers her, unless she floats. */
  leave() {
    this.focused = false;
    this.front = this.floats;
  }

  setAlwaysOnTop(on, level) {
    if (on && !this.floats) this.wasInFront = this.front;
    // When she no longer floats she is still the first of the rest, but KDE puts
    // her back where she was.
    if (on) this.front = true;
    else if (this.floats && this.system === 'KDE') this.front = this.wasInFront;
    this.floats = on;
    this.level = level;
    this.goBehindTaskbar();
  }

  // On Windows Electron puts a floating window right behind the taskbar, here and
  // whenever it gets the focus. The taskbar makes way for a window that fills the
  // screen, and what is behind it is then no longer on top either.
  goBehindTaskbar() {
    if (this.system !== 'Windows' || this.level !== 'floating' || !this.floats) return;
    this.floats = this.front = !this.copy.fullScreen;
  }

  setContentProtection(on) {
    this.inScreenshots = !on;
  }

  focus() {
    if (!this.visible) return;
    this.focused = this.front = true;
    this.goBehindTaskbar();
    this.emit('focus');
  }

  blur() {
    // On Windows this hands the focus on, so it only works while she has it. KDE
    // lowers her among her own windows only.
    if (this.system === 'Windows' ? this.focused : this.system !== 'KDE') this.leave();
  }

  show() {
    this.visible = true;
    this.emit('show');
    this.focus();
  }

  showInactive() {
    this.visible = true;
    if (this.system === 'a Mac') this.front = true;
    this.emit('show');
  }

  hide() {
    this.visible = this.focused = false;
    this.emit('hide');
  }

  minimize() {
    assert.equal(this.system, 'Windows', 'she has no place to go to when she is minimized');
    this.visible = this.focused = this.front = false;
  }

  moveTop() {
    assert.notEqual(this.system, 'a Mac', 'it does not raise a window over those of the program you are in');
    if (this.system !== 'Windows') this.front = true;
  }
}

/**
 * Start the real overlay/main.cjs as an installed copy, on stand-ins for
 * Electron, the updater and the daemon. `platform` and `signed` say which copy
 * it is, and `home` is the throwaway folder it keeps its files in: start a
 * second one there to see what the first one remembered. `desktop` is the one a
 * Linux copy runs on, `switches` are on her command line, and `fullScreen` says
 * that another window fills the screen.
 */
export async function startInstalled({
  home,
  platform,
  signed,
  env = {},
  latest = RUNNING,
  desktop = 'GNOME',
  switches = {},
  fullScreen = false,
}) {
  // The modules in src/ read the real environment, so that names the folder too.
  process.env.BUTTERCUP_HOME = home;

  const execPath = platform === 'darwin' ? '/Applications/Buttercup.app/Contents/MacOS/Buttercup' : '/opt/buttercup/buttercup';
  const updater = new Updater(latest);
  const handlers = new Map();
  const timers = [];
  const repeats = [];
  const app = new EventEmitter();
  const tray = new EventEmitter();
  const copy = {
    updater,
    toasts: [],
    dialogs: [],
    opened: [],
    copied: [],
    settingsPushes: [],
    fullScreen,
    inSettings: false,
    /** The button to press in the next dialogs. Without one they are cancelled. */
    press: null,
    menu: [],
    entry: (label) => copy.menu.find((entry) => entry.label === label),
    updateEntry: () => copy.menu.find(({ label }) => /update|^Get /i.test(label)),
    clickTray: () => tray.emit('click'),
    /** Somebody starts her while she is running. */
    startAgain: () => app.emit('second-instance', {}, []),
    /**
     * She asks the daemon again, as she does every 2.2 seconds, and an agent is in
     * this `state`. Without one the daemon does not answer.
     */
    hears: async (state) => {
      news = state && { current: { state } };
      for (const { run, ms } of repeats) if (ms === 2200) run();
      for (let round = 0; round < 3; round += 1) await settled();
    },
    /** The check that she makes by herself, a while after the start. */
    firstCheck: async () => {
      await timers.find(({ ms }) => ms === 20_000).run();
      await settled();
    },
    /** You open the settings, and are in that window from then on. */
    openSettings: async () => {
      await handlers.get('ui:settings')({}, 'updates');
      copy.her.leave();
      copy.inSettings = true;
    },
    settings: () => handlers.get('settings:get')(),
    settingsAction: async (type, change) => {
      const result = await handlers.get('settings:action')({}, { type, ...change });
      await settled();
      return result;
    },
    setMode: (mode) => handlers.get('ui:mode')({}, mode),
    snooze: (ms) => handlers.get('alerts:snooze')({}, ms),
  };
  copy.her = new HerWindow({ win32: 'Windows', darwin: 'a Mac', linux: desktop }[platform], copy);

  let started;
  let news = null;
  const display = { id: 1, workArea: { x: 0, y: 0, width: 1920, height: 1040 } };
  const image = { isEmpty: () => false, resize: () => image };
  const itself = {
    'Buttercup': copy.her,
    'Buttercup settings': {
      isFocused: () => copy.inSettings,
      moveTop: () => (copy.her.front = copy.her.floats),
    },
  };
  const received = {
    'Buttercup': (channel, message) => channel === 'toast' && copy.toasts.push(message),
    'Buttercup settings': (channel, message) => channel === 'settings:state' && copy.settingsPushes.push(message),
  };
  const standIns = {
    electron: {
      app: standIn(Object.assign(app, {
        isPackaged: true,
        commandLine: { getSwitchValue: (name) => switches[name] ?? '' },
        getVersion: () => RUNNING,
        getLoginItemSettings: () => ({ openAtLogin: false }),
        getPath: () => home,
        requestSingleInstanceLock: () => true,
        whenReady: () => ({ then: (start) => (started = start()) }),
      })),
      BrowserWindow: function BrowserWindow({ title }) {
        return standIn(Object.assign(itself[title], {
          isDestroyed: () => false,
          getBounds: () => ({ x: 0, y: 0, width: 400, height: 560 }),
          getPosition: () => [0, 0],
          webContents: standIn({ send: received[title] }),
        }));
      },
      Menu: { buildFromTemplate: (template) => template },
      Tray: function Tray() {
        return standIn(Object.assign(tray, { setContextMenu: (menu) => (copy.menu = menu) }));
      },
      ipcMain: standIn({ handle: (channel, answer) => handlers.set(channel, answer) }),
      screen: {
        getPrimaryDisplay: () => display,
        getAllDisplays: () => [display],
        getDisplayMatching: () => display,
        getDisplayNearestPoint: () => display,
        getCursorScreenPoint: () => ({ x: 0, y: 0 }),
      },
      nativeImage: { createFromPath: () => image },
      dialog: {
        showMessageBox: async (options) => {
          copy.dialogs.push(options);
          const { buttons = ['OK'], cancelId = 0 } = options;
          const response = copy.press === null ? cancelId : buttons.indexOf(copy.press);
          assert.notEqual(response, -1, `there is no button ${copy.press} among ${buttons.join(', ')}`);
          return { response };
        },
        showErrorBox: (title, text) => assert.fail(`${title}: ${text}`),
      },
      shell: standIn({ openExternal: async (url) => copy.opened.push(url) }),
      clipboard: { writeText: (text) => copy.copied.push(text) },
      globalShortcut: standIn({ register: () => true }),
      Notification: { isSupported: () => false },
    },
    'electron-updater': { autoUpdater: updater },
    // A daemon that is up, and has nothing to tell until `hears` says so.
    'node:http': {
      get: ({ path: route }, answer) => {
        const request = new EventEmitter();
        const reply = { '/health': { ok: true }, '/state': news }[route];
        setImmediate(() => {
          if (reply) answer(Readable.from([Buffer.from(JSON.stringify(reply))]));
          else if (route === '/state') request.emit('error', new Error('nobody is listening'));
        });
        return standIn(request);
      },
    },
    'node:os': { ...os, homedir: () => home },
    './mac-signature.cjs': {
      isSignedByDeveloper: async (executable) => {
        assert.equal(platform, 'darwin', 'only macOS asks for a signature');
        assert.equal(executable, execPath);
        return signed;
      },
    },
  };
  const globals = {
    require: (name) => standIns[name] ?? load(name),
    // An installed copy has src/ unpacked beside its archive. Here it is this checkout's.
    importModule: (url) => import(new URL(`../../${url.split('/app.asar.unpacked/')[1]}`, import.meta.url)),
    __dirname: path.dirname(MAIN),
    process: {
      platform,
      execPath,
      argv: [execPath],
      env: { BUTTERCUP_HOME: home, ...env },
      pid: process.pid,
      resourcesPath: path.join(home, 'resources'),
    },
    // Nothing runs by itself later on, and nothing keeps the tests waiting.
    setTimeout: (run, ms) => {
      timers.push({ run, ms });
      return { unref() {} };
    },
    setInterval: (run, ms) => {
      repeats.push({ run, ms });
      return { unref() {} };
    },
    console: standIn(),
  };
  const source = fs.readFileSync(MAIN, 'utf8').replaceAll('import(', 'importModule(');
  vm.compileFunction(source, Object.keys(globals), { filename: MAIN })(...Object.values(globals));
  await started;
  return copy;
}
