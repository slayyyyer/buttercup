import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

import { startInstalled } from './helpers/installed-copy.js';

const require = createRequire(import.meta.url);
const { DEFAULTS, normalizeOverlaySettings } = require('../overlay/settings.cjs');

test('overlay settings default to hobbies on and a two-minute sleep', () => {
  assert.equal(DEFAULTS.idleHobbies, true);
  assert.equal(DEFAULTS.sleepAfterMs, 120000);
  assert.equal(normalizeOverlaySettings(undefined).idleHobbies, true);
  assert.equal(normalizeOverlaySettings(undefined).sleepAfterMs, 120000);
});

test('sleep is clamped and the hobbies switch is explicit', () => {
  assert.equal(normalizeOverlaySettings({ sleepAfterMs: 1000 }).sleepAfterMs, 30000);
  assert.equal(normalizeOverlaySettings({ sleepAfterMs: 999999 }).sleepAfterMs, 600000);
  assert.equal(normalizeOverlaySettings({ sleepAfterMs: 'nope' }).sleepAfterMs, 120000);
  assert.equal(normalizeOverlaySettings({ idleHobbies: false }).idleHobbies, false);
  assert.equal(normalizeOverlaySettings({ idleHobbies: true }).idleHobbies, true);
});

function throwawayHome(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'buttercup-settings-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  return home;
}

for (const [system, options] of Object.entries({
  Windows: { platform: 'win32' },
  'a Mac': { platform: 'darwin', signed: true },
})) {
  test(`on ${system} she stays out of screenshots until you switch that off`, async (t) => {
    const home = throwawayHome(t);
    // This ends before she is shown, so what it leaves holds from the first moment.
    const start = () => startInstalled({ home, ...options });
    let copy = await start();
    assert.equal(copy.her.inScreenshots, false, 'as she comes');

    for (const hideFromCapture of [false, true]) {
      const { prefs } = await copy.settings();
      await copy.settingsAction('save', { prefs: { ...prefs, privacy: { hideFromCapture } } });
      assert.equal(copy.her.inScreenshots, !hideFromCapture, `hideFromCapture ${hideFromCapture}: at once`);
      copy = await start();
      assert.equal(copy.her.inScreenshots, !hideFromCapture, `hideFromCapture ${hideFromCapture}: and after a restart`);
    }
  });
}

test('open settings hear of a size you choose in her menu', async (t) => {
  const copy = await startInstalled({ home: throwawayHome(t), platform: 'win32' });
  await copy.openSettings();
  const size = (name) => copy.entry('Size').submenu.find(({ label }) => label.startsWith(name));
  size('Large').click();
  assert.equal(size('Large').checked, true);
  assert.equal(copy.settingsPushes.at(-1)?.scale, 1.25);
});
