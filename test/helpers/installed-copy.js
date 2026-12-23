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
 * Start the real overlay/main.cjs as an installed copy, on stand-ins for
 * Electron, the updater and the daemon. `platform` and `signed` say which copy
 * it is, and `home` is the throwaway folder it keeps its files in: start a
 * second one there to see what the first one remembered.
 */
export async function startInstalled({ home, platform, signed, env = {}, latest = RUNNING }) {
  // The modules in src/ read the real environment, so that names the folder too.
  process.env.BUTTERCUP_HOME = home;

  const execPath = platform === 'darwin' ? '/Applications/Buttercup.app/Contents/MacOS/Buttercup' : '/opt/buttercup/buttercup';
  const updater = new Updater(latest);
  const handlers = new Map();
  const timers = [];
  const copy = {
    updater,
    toasts: [],
    dialogs: [],
    opened: [],
    copied: [],
    settingsPushes: [],
    visible: true,
    /** The button to press in the next dialogs. Without one they are cancelled. */
    press: null,
    menu: [],
    updateEntry: () => copy.menu.find(({ label }) => /update|^Get /i.test(label)),
    /** The check that she makes by herself, a while after the start. */
    firstCheck: async () => {
      await timers.find(({ ms }) => ms === 20_000).run();
      await settled();
    },
    openSettings: () => handlers.get('ui:settings')({}, 'updates'),
    settings: () => handlers.get('settings:get')(),
    settingsAction: async (type) => {
      const result = await handlers.get('settings:action')({}, { type });
      await settled();
      return result;
    },
  };

  let started;
  const display = { id: 1, workArea: { x: 0, y: 0, width: 1920, height: 1040 } };
  const image = { isEmpty: () => false, resize: () => image };
  const received = {
    'Buttercup': (channel, message) => channel === 'toast' && copy.toasts.push(message),
    'Buttercup settings': (channel, message) => channel === 'settings:state' && copy.settingsPushes.push(message),
  };
  const standIns = {
    electron: {
      app: standIn({
        isPackaged: true,
        getVersion: () => RUNNING,
        getLoginItemSettings: () => ({ openAtLogin: false }),
        getPath: () => home,
        requestSingleInstanceLock: () => true,
        whenReady: () => ({ then: (start) => (started = start()) }),
      }),
      BrowserWindow: function BrowserWindow({ title }) {
        return standIn({
          isDestroyed: () => false,
          isVisible: () => copy.visible,
          getBounds: () => ({ x: 0, y: 0, width: 400, height: 560 }),
          getPosition: () => [0, 0],
          webContents: standIn({ send: received[title] }),
        });
      },
      Menu: { buildFromTemplate: (template) => template },
      Tray: function Tray() {
        return standIn({ setContextMenu: (menu) => (copy.menu = menu) });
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
    // A daemon that is up, and has nothing to tell.
    'node:http': {
      get: ({ path: route }, answer) => {
        if (route === '/health') setImmediate(() => answer(Readable.from([Buffer.from('{"ok":true}')])));
        return standIn();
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
    setInterval: () => ({ unref() {} }),
    console: standIn(),
  };
  const source = fs.readFileSync(MAIN, 'utf8').replaceAll('import(', 'importModule(');
  vm.compileFunction(source, Object.keys(globals), { filename: MAIN })(...Object.values(globals));
  await started;
  return copy;
}
