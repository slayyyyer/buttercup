import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { startInstalled } from './helpers/installed-copy.js';
import { defaultPrefs } from '../src/prefs.js';

const SYSTEMS = {
  Windows: { platform: 'win32' },
  'a Mac': { platform: 'darwin', signed: true },
  GNOME: { platform: 'linux', desktop: 'GNOME' },
  KDE: { platform: 'linux', desktop: 'KDE' },
};

/** Starts her in a home of her own, with the switch where `floating` says. */
async function start(t, options, floating) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'buttercup-floating-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  if (floating !== undefined) {
    fs.writeFileSync(path.join(home, 'preferences.json'), JSON.stringify({ ...defaultPrefs(), desktop: { floating } }));
  }
  const copy = await startInstalled({ home, ...options });
  return { home, copy, her: copy.her };
}

async function setInSettings(copy, floating) {
  const { prefs } = structuredClone({ prefs: (await copy.settings()).prefs });
  await copy.settingsAction('save', { prefs: { ...prefs, desktop: { floating } } });
}

for (const [system, options] of Object.entries(SYSTEMS)) {
  test(`on ${system} she floats over your windows until you switch that off`, async (t) => {
    const { home, copy, her } = await start(t, options);
    for (const mode of ['full', 'compact']) {
      copy.setMode(mode);
      her.leave();
      assert.deepEqual([her.floats, her.front], [true, true], `${mode}: as she always has`);

      await setInSettings(copy, false);
      assert.equal(her.floats, false, `${mode}: at once`);
      her.leave();
      assert.equal(her.front, false, `${mode}: and the next window covers her`);

      await setInSettings(copy, true);
      assert.deepEqual([her.floats, her.front], [true, true], `${mode}: and back`);
    }

    await setInSettings(copy, false);
    const restarted = await startInstalled({ home, ...options });
    assert.equal(restarted.her.floats, false, 'she remembers it');
  });

  test(`on ${system} the settings cover her as soon as you switch it off there`, async (t) => {
    const { copy, her } = await start(t, options);
    await copy.openSettings();
    assert.equal(her.front, true);
    await setInSettings(copy, false);
    assert.equal(her.front, false);
  });

  test(`on ${system} she comes forward for an agent that waits for you, and steps back afterwards`, async (t) => {
    const { copy, her } = await start(t, options, false);
    her.leave();
    await copy.hears('working');
    assert.equal(her.front, false);

    await copy.hears('needs-you');
    assert.deepEqual([her.floats, her.front, her.focused], [true, true, false], 'without taking the focus from you');
    await copy.hears('working');
    assert.deepEqual([her.floats, her.front, her.visible], [false, false, true]);
  });

  test(`on ${system} you can call her back from behind your windows`, async (t) => {
    const { copy, her } = await start(t, options, false);
    const ways = {
      'a click on her tray icon': () => copy.clickTray(),
      'its menu': () => copy.entry('Bring Buttercup to the front').click(),
      'starting her again': () => copy.startAgain(),
      'her own start': () => her.emit('ready-to-show'),
    };
    for (const [way, use] of Object.entries(ways)) {
      her.leave();
      use();
      assert.deepEqual([her.visible, her.front, her.floats, her.focused], [true, true, false, false], way);
    }
  });
}

test('her menu has the switch too, and open settings hear of it', async (t) => {
  const { copy, her } = await start(t, SYSTEMS.Windows);
  await copy.openSettings();
  const entry = () => copy.entry('Float over other windows');
  assert.equal(entry()?.checked, true);

  entry().click();
  assert.deepEqual([her.floats, entry().checked], [false, false]);
  assert.equal(copy.settingsPushes.at(-1)?.prefs.desktop.floating, false);
  entry().click();
  assert.deepEqual([her.floats, entry().checked], [true, true]);
});

test('while you are using her she does not step back', async (t) => {
  const { copy, her } = await start(t, SYSTEMS.Windows, false);
  await copy.hears('needs-you');
  her.focus();
  await copy.hears('working');
  assert.deepEqual([her.floats, her.front], [false, true]);
  her.leave();
  assert.equal(her.front, false, 'the window you go to next covers her');
});

test('hidden she stays hidden, whoever waits for you', async (t) => {
  const { copy, her } = await start(t, SYSTEMS.Windows, false);
  copy.entry('Hide Buttercup').click();
  await copy.hears('needs-you');
  assert.equal(her.visible, false);
  await copy.hears('working');
  assert.equal(her.visible, false);

  assert.equal(copy.entry('Bring Buttercup to the front'), undefined);
  copy.clickTray();
  assert.deepEqual([her.visible, her.front], [true, true]);
});

test('a snooze keeps her from coming forward until it is over', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const { copy, her } = await start(t, SYSTEMS.Windows, false);
  her.leave();
  copy.snooze(900_000);
  await copy.hears('needs-you');
  assert.equal(her.front, false);

  t.mock.timers.tick(900_000);
  await copy.hears(null);
  assert.equal(her.front, true, 'without any news');
});

test('she does not wait in front for an agent that nobody hears of any more', async (t) => {
  const { copy, her } = await start(t, SYSTEMS.Windows, false);
  await copy.hears('needs-you');
  for (let missed = 0; missed < 4; missed += 1) await copy.hears(null);
  assert.equal(her.floats, false);
});

const WAYLAND = { ...SYSTEMS.GNOME, env: { XDG_SESSION_TYPE: 'wayland' } };

test('under Wayland only the desktop can keep a window in front, so the switch is locked', async (t) => {
  const isLocked = async (options) => {
    const { copy } = await start(t, options);
    const { floatingLocked } = await copy.settings();
    assert.equal(copy.entry('Float over other windows').enabled, !floatingLocked);
    return floatingLocked;
  };
  assert.equal(await isLocked(WAYLAND), true);
  assert.equal(await isLocked({ ...WAYLAND, switches: { 'ozone-platform': 'x11' } }), false, 'unless she runs on X11 there');
  for (const options of Object.values(SYSTEMS)) assert.equal(await isLocked(options), false);
});

test('a switch that you left off elsewhere changes nothing under Wayland', async (t) => {
  const { copy, her } = await start(t, WAYLAND, false);
  assert.equal(copy.entry('Bring Buttercup to the front'), undefined);
  copy.clickTray();
  assert.equal(her.visible, false, 'her tray icon hides and shows her');
});

test('while she floats, her tray icon hides and shows her', async (t) => {
  const { copy, her } = await start(t, SYSTEMS.Windows);
  assert.equal(copy.entry('Bring Buttercup to the front'), undefined, 'she is there already');
  copy.clickTray();
  assert.equal(her.visible, false);

  // Other programs can take a window down from there, and she hears nothing of it.
  her.floats = her.front = false;
  copy.clickTray();
  assert.deepEqual([her.visible, her.floats, her.front], [true, true, true]);
});

test('on Windows a full-screen window does not push her behind the others for good', async (t) => {
  const { copy, her } = await start(t, { ...SYSTEMS.Windows, fullScreen: true });
  assert.equal(her.floats, true, 'started while it is there');
  her.focus();
  assert.equal(her.floats, true, 'clicked while it is there');

  copy.fullScreen = false;
  her.focus();
  assert.deepEqual([her.floats, her.level], [true, 'floating'], 'and she is behind the taskbar again');
});
