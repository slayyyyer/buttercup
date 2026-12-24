import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

import { RUNNING, startInstalled } from './helpers/installed-copy.js';
import { defaultPrefs } from '../src/prefs.js';

const require = createRequire(import.meta.url);
const electron = require('electron');
const { isSignedByDeveloper } = require('../overlay/mac-signature.cjs');

const NEWER = '5.1.0';

function throwawayHome(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'buttercup-updates-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  return home;
}

const messages = (copy) => copy.dialogs.map(({ message }) => message);

/* ---------------- copies that update themselves ---------------- */

const APPIMAGE = { APPIMAGE: '/home/you/Buttercup-5.0.0-linux-x86_64.AppImage' };
const UPDATE_THEMSELVES = {
  'a copy on Windows': { platform: 'win32' },
  'a Linux AppImage': { platform: 'linux', env: APPIMAGE },
  'a signed copy on a Mac': { platform: 'darwin', signed: true },
};

for (const [which, options] of Object.entries(UPDATE_THEMSELVES)) {
  test(`${which} downloads a new version, and asks before it installs it`, async (t) => {
    const copy = await startInstalled({ home: throwawayHome(t), latest: NEWER, ...options });
    await copy.firstCheck();
    assert.equal(copy.updater.downloading, NEWER);
    assert.deepEqual([...copy.toasts, ...messages(copy)], [], 'nothing to say before it is there');
    assert.equal(copy.updateEntry().label, 'Check for updates…');

    copy.press = 'Restart and install';
    await copy.updater.finishDownload();
    assert.deepEqual(messages(copy), [`Buttercup ${NEWER} is ready to install.`]);
    assert.equal(copy.updater.installed, NEWER);
    assert.equal(copy.updateEntry().label, 'Restart to update…');
  });

  test(`${which} does not ask again about a version you put off`, async (t) => {
    const home = throwawayHome(t);
    const start = async () => {
      const copy = await startInstalled({ home, latest: NEWER, ...options });
      await copy.firstCheck();
      await copy.updater.finishDownload();
      return copy;
    };
    assert.equal((await start()).dialogs.length, 1);
    const again = await start();
    assert.equal(again.dialogs.length, 0);

    again.press = 'Restart and install';
    await again.updateEntry().click();
    assert.equal(again.updater.installed, NEWER, 'but its tray entry still installs it');
  });
}

test('a Linux copy outside an AppImage does not look for updates', async (t) => {
  const copy = await startInstalled({ home: throwawayHome(t), platform: 'linux', latest: NEWER });
  await copy.firstCheck();
  assert.deepEqual(messages(copy), []);
  await copy.updateEntry().click();
  assert.deepEqual(messages(copy), ['Updates are available in the AppImage build.']);
  assert.equal(copy.updater.downloading, null);
});

/* ---------------- unsigned copies on a Mac ---------------- */

const UNSIGNED = { platform: 'darwin', signed: false };
const COMMAND = 'brew update && brew upgrade --cask buttercup';
const RELEASE_PAGE = 'https://github.com/slayyyyer/buttercup/releases/latest';

test('an unsigned copy on a Mac downloads nothing, and mentions a new version once', async (t) => {
  const home = throwawayHome(t);
  const start = async (latest) => {
    const copy = await startInstalled({ home, latest, ...UNSIGNED });
    await copy.firstCheck();
    assert.equal(copy.updater.downloading, null, 'macOS would refuse it');
    assert.deepEqual(messages(copy), [], 'and she does not interrupt you');
    assert.equal(copy.updateEntry().label, `Get Buttercup ${latest}…`);
    return copy.toasts;
  };

  const toasts = await start(NEWER);
  assert.equal(toasts.length, 1);
  assert.match(toasts[0], /^Buttercup 5\.1\.0 is out\. .*Settings → Updates/);
  assert.deepEqual(await start(NEWER), [], 'only the tray entry is there the next time');
  assert.equal((await start('5.2.0')).length, 1, 'the version after it is news again');
});

test('a mention that you could not see does not count', async (t) => {
  const home = throwawayHome(t);
  const start = async (visible) => {
    const copy = await startInstalled({ home, latest: NEWER, ...UNSIGNED });
    copy.her.visible = visible;
    await copy.firstCheck();
    return copy.toasts;
  };
  assert.deepEqual(await start(false), []);
  assert.equal((await start(true)).length, 1);
});

test('she comes forward to mention it when your windows can cover her', async (t) => {
  const home = throwawayHome(t);
  fs.writeFileSync(path.join(home, 'preferences.json'), JSON.stringify({ ...defaultPrefs(), desktop: { floating: false } }));
  const copy = await startInstalled({ home, latest: NEWER, ...UNSIGNED });
  copy.her.leave();
  await copy.firstCheck();
  assert.deepEqual([copy.toasts.length, copy.her.front, copy.her.focused], [1, true, false]);
});

test('the tray entry of an unsigned copy says how to get the new version', async (t) => {
  const copy = await startInstalled({ home: throwawayHome(t), latest: NEWER, ...UNSIGNED });
  await copy.firstCheck();
  const press = async (button) => {
    copy.press = button;
    await copy.updateEntry().click();
  };

  await press('Later');
  const { message, detail } = copy.dialogs[0];
  assert.equal(message, `Buttercup ${NEWER} is out.`);
  assert.ok(detail.includes(COMMAND) && detail.includes(RUNNING), detail);
  assert.deepEqual([...copy.copied, ...copy.opened], []);
  await press('Copy command');
  assert.deepEqual(copy.copied, [COMMAND]);
  await press('Open release page');
  assert.deepEqual(copy.opened, [RELEASE_PAGE]);
  assert.equal(copy.updater.installed, null);
});

test('an unsigned copy answers every time you ask for updates', async (t) => {
  const home = throwawayHome(t);
  const start = (latest) => startInstalled({ home, latest, ...UNSIGNED });
  const ask = async (latest, visible = true) => {
    const copy = await start(latest);
    copy.her.visible = visible;
    await copy.updateEntry().click();
    return messages(copy);
  };
  assert.deepEqual(await ask(RUNNING), ['Buttercup is up to date.']);
  assert.deepEqual(await ask(NEWER), [`Buttercup ${NEWER} is out.`]);
  assert.deepEqual(await ask(NEWER, false), [`Buttercup ${NEWER} is out.`], 'again, and while she is hidden');

  const copy = await start(NEWER);
  await copy.firstCheck();
  assert.deepEqual(copy.toasts, [], 'and an answer counts as a mention');
});

test('Settings hears what an unsigned copy found, and how to get it', async (t) => {
  const copy = await startInstalled({ home: throwawayHome(t), latest: NEWER, ...UNSIGNED });
  const byHand = { command: COMMAND, page: RELEASE_PAGE };
  const before = (await copy.settings()).update;
  assert.deepEqual([before.newer, before.byHand], [null, byHand]);

  await copy.openSettings();
  await copy.firstCheck();
  assert.equal(copy.settingsPushes.at(-1)?.update.newer, NEWER, 'also while it is open');
  assert.equal((await copy.settings()).update.newer, NEWER);
  assert.equal((await copy.settingsAction('check-update')).newer, NEWER);
});

for (const [which, options] of Object.entries(UPDATE_THEMSELVES)) {
  test(`Settings leaves updates to ${which}`, async (t) => {
    const copy = await startInstalled({ home: throwawayHome(t), latest: NEWER, ...options });
    await copy.firstCheck();
    const { newer, byHand } = (await copy.settings()).update;
    assert.deepEqual([newer, byHand], [null, null]);
  });
}

/* ---------------- telling a signed copy from an unsigned one ---------------- */

const EXECUTABLE = '/Applications/Buttercup.app/Contents/MacOS/Buttercup';

// What `codesign -dv` says about a copy with a Developer ID, about one that has
// only the signature that the linker gives every program for Apple silicon, and
// about one for Intel, which has none. It says it on stderr.
const DEVELOPER_ID = `Executable=${EXECUTABLE}
Identifier=com.slayyyyer.buttercup
Format=app bundle with Mach-O thin (arm64)
CodeDirectory v=20500 size=503 flags=0x10000(runtime) hashes=4+7 location=embedded
Signature size=9046
Timestamp=22 Dec 2026 at 14:17:14
Info.plist entries=33
TeamIdentifier=A1B2C3D4E5
Runtime Version=26.0.0
Sealed Resources version=2 rules=13 files=12
Internal requirements count=1 size=180
`;
const LINKER = `Executable=${EXECUTABLE}
Identifier=Electron
Format=app bundle with Mach-O thin (arm64)
CodeDirectory v=20400 size=392 flags=0x20002(adhoc,linker-signed) hashes=9+0 location=embedded
Signature=adhoc
Info.plist=not bound
TeamIdentifier=not set
Sealed Resources=none
Internal requirements=none
`;
const NONE = `${EXECUTABLE}: code object is not signed at all\n`;

test('only a signature with a developer in it counts as signed', async () => {
  const asked = [];
  const codesign = (output, error = null) => (file, args, _options, done) => {
    asked.push([file, ...args]);
    done(error, '', output);
  };
  assert.equal(await isSignedByDeveloper(EXECUTABLE, codesign(DEVELOPER_ID)), true);
  assert.equal(await isSignedByDeveloper(EXECUTABLE, codesign(LINKER)), false);
  assert.equal(await isSignedByDeveloper(EXECUTABLE, codesign(NONE, new Error('exit code 1'))), false);
  assert.deepEqual(new Set(asked.map(String)), new Set([`/usr/bin/codesign,-dv,${EXECUTABLE}`]));
});

test('macOS itself tells a signed program from an unsigned one', { skip: process.platform !== 'darwin' && 'needs a Mac' }, async () => {
  // Buttercup's builds carry the signature that Electron comes with.
  assert.equal(await isSignedByDeveloper(electron), false);
  // Node from nodejs.org is signed, Homebrew's is not: codesign names the certificate.
  const { stderr } = spawnSync('/usr/bin/codesign', ['-dvv', process.execPath], { encoding: 'utf8' });
  assert.equal(await isSignedByDeveloper(process.execPath), /^Authority=Developer ID Application/m.test(stderr));
});
