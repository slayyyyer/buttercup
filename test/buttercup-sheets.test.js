import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import electronPath from 'electron';

import { buttercup, manifest } from './helpers/characters.js';
import { SHEET_NAMES, iconCell, sheetCells } from '../scripts/buttercup-art/sheets.mjs';

const catalog = createRequire(import.meta.url)('../overlay/catalog.cjs');
const RUNNER = fileURLToPath(new URL('../scripts/buttercup-art/sheet.cjs', import.meta.url));

const OUTFITS = Object.keys(buttercup.wardrobe);
const cellsOf = (name, options) => sheetCells(name, { manifest, ...options });
const labels = (cells) => cells.map(({ label }) => label);

test('the poses sheet shows every pose in every outfit', () => {
  const cells = cellsOf('poses');
  assert.deepEqual(labels(cells), OUTFITS.flatMap((outfit) => buttercup.supportedPoses.map((pose) => `${outfit} ${pose}`)));
  for (const { label, options } of cells) assert.equal(label, `${options.look.outfit} ${options.poseOverride}`);
});

test('the outfits sheet shows every outfit, over one pose when asked', () => {
  for (const { options } of cellsOf('outfits')) assert.deepEqual([options.state, options.poseOverride], ['idle', undefined]);
  // As the poses sheet draws waiting: working on an edit.
  const waiting = cellsOf('outfits', { pose: 'waiting' });
  assert.deepEqual(labels(waiting), OUTFITS);
  for (const { label, options } of waiting) {
    assert.deepEqual([options.look.outfit, options.state, options.category, options.poseOverride], [label, 'working', 'editing', 'waiting']);
  }
  const [{ options: tea }] = cellsOf('outfits', { pose: 'tea' });
  assert.deepEqual([tea.state, tea.hobby, tea.poseOverride], ['idle', { id: 'tea' }, 'tea']);
  assert.throws(() => cellsOf('outfits', { pose: 'cartwheel' }), /cartwheel/);
});

test('the sheet runner stops with a message when --pose has no pose after it', async (t) => {
  if (process.platform === 'linux' && !process.env.DISPLAY) {
    return t.skip('Electron needs a display to run the sheet runner.');
  }

  // A trailing --pose was once ignored, and the idle sheet drawn over outfits.png.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'buttercup-sheet-'));
  try {
    for (const tail of [['--pose'], ['--pose', '--scale', '2']]) {
      const out = path.join(dir, 'outfits.png');
      const argv = [RUNNER, '--sheet', 'outfits', '--out', out, ...tail];
      // A hung runner is killed after a minute, so it fails the test rather than hanging the suite.
      const run = await promisify(execFile)(electronPath, argv, { timeout: 60_000 }).then(() => ({ code: 0, stderr: '' }), (error) => error);
      assert.ok(!run.killed, `${tail.join(' ')}: the runner hung`);
      assert.equal(run.code, 1, `${tail.join(' ')}: the runner did not fail`);
      assert.match(run.stderr, /--pose needs a pose name/, tail.join(' '));
      assert.ok(!fs.existsSync(out), `${tail.join(' ')}: the runner drew a sheet`);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('every sheet dresses her in a look she can wear, and shows every outfit where outfits differ', () => {
  for (const name of SHEET_NAMES) {
    const cells = cellsOf(name, { expressions: { calm: {} } });
    assert.ok(cells.length > 0, name);
    for (const { label, options } of cells) assert.equal(catalog.isLookAvailable(options.look, 'buttercup'), true, `${name}/${label}`);
    const worn = new Set(cells.map(({ options }) => options.look.outfit));
    assert.equal(worn.size, name === 'faces' ? 1 : OUTFITS.length, name);
  }
});

test('the faces sheet draws one cell per expression, as her frames would ask for it', () => {
  const cells = cellsOf('faces', {
    expressions: {
      calm: { state: 'idle', pose: 'idle', blink: false, gaze: { x: 0, y: 0 } },
      blinking: { state: 'idle', blink: true, gaze: { x: 1, y: 0 } },
    },
  });
  assert.deepEqual(labels(cells), ['calm', 'blinking']);
  const [calm, blinking] = cells.map(({ options }) => options);
  assert.equal(calm.poseOverride, 'idle');
  // She blinks for the first moment of every 4.3 s, unless motion is reduced.
  assert.equal(blinking.reducedMotion, false);
  assert.ok(blinking.now % 4300 < 115);
  assert.ok(blinking.cursor.x > buttercup.face.x * (blinking.width / buttercup.size.width), 'a cursor to the right of her face');
});

test('the faces sheet and her icon are close-ups with her whole head in a square', () => {
  const { x, y, width, height } = buttercup.headBox;
  const [face] = cellsOf('faces', { expressions: { calm: {} } });
  const icon = iconCell(manifest);
  assert.equal(icon.width, 512);
  for (const cell of [face, icon]) {
    assert.equal(cell.width, cell.height, cell.label);
    // The cell shows this square of her drawings.
    const scale = cell.options.width / buttercup.size.width;
    const [left, top, side] = [cell.view.x / scale, cell.view.y / scale, cell.width / scale];
    assert.ok(left <= x - width / 2 && left + side >= x + width / 2, cell.label);
    assert.ok(top <= y - height / 2 && top + side >= y + height / 2, cell.label);
    assert.ok(Math.abs(left + side / 2 - x) < 1e-9, `${cell.label} has her in the middle`);
  }
});

test('the sizes sheet draws her at the sizes of the compact, the normal and the largest window', () => {
  const sizes = cellsOf('sizes').map(({ width, height, options }) => `${options.look.outfit} ${width}x${height}${options.compact ? ' compact' : ''}`);
  assert.deepEqual(sizes, OUTFITS.flatMap((outfit) => [`${outfit} 234x300 compact`, `${outfit} 380x650`, `${outfit} 665x1138`]));
});
