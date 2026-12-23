import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import electronPath from 'electron';

import { buttercup } from './helpers/characters.js';
import { OUTFITS, POSES, drawAll } from '../scripts/buttercup-art/draw.mjs';
import { tube, tubePath } from '../scripts/buttercup-art/lib/curves.mjs';

const ART = fileURLToPath(new URL('../overlay/characters/buttercup', import.meta.url));
const drawings = drawAll();

test('the art script draws every file of hers, and there are no others', () => {
  const files = fs.readdirSync(ART, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(ART, path.join(entry.parentPath, entry.name)).replaceAll('\\', '/'));
  assert.deepEqual(files.sort(), [...drawings.keys()].sort());
  for (const [file, text] of drawings) {
    const stored = fs.readFileSync(path.join(ART, file), 'utf8').replaceAll('\r\n', '\n');
    assert.ok(stored === text, `${file} is not what the art script draws: run npm run art:buttercup`);
  }
});

test('the art script draws the same every time', () => {
  for (const [file, text] of drawAll()) assert.ok(text === drawings.get(file), file);
});

test('the app uses every drawing, and asks for none that is not drawn', () => {
  const named = [buttercup.head, ...Object.values(buttercup.wardrobe).flatMap(({ base, body, hair, poses, posesFront }) => (
    [base, body, hair, ...Object.values(poses), ...Object.values(posesFront)]))];
  assert.deepEqual([...new Set(named)].sort(), [...drawings.keys()].map((file) => `buttercup/${file}`).sort());
  assert.deepEqual(Object.keys(OUTFITS), Object.keys(buttercup.wardrobe));
  assert.deepEqual([...POSES].sort(), [...buttercup.supportedPoses].sort());
});

test('every drawing is the size the manifest says, and brings all it needs', () => {
  const { width, height } = buttercup.size;
  for (const [file, svg] of drawings) {
    assert.match(svg, new RegExp(`^<svg [^>]*viewBox="-?\\d+ -?\\d+ ${width} ${height}" width="${width}" height="${height}">`), file);
    const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(new Set(ids).size, ids.length, `${file} uses an id twice`);
    for (const [, id] of svg.matchAll(/(?:url\(|href=")#([^)"]+)/g)) assert.ok(ids.includes(id), `${file} has no "${id}"`);
    assert.doesNotMatch(svg, /<(?:script|image|foreignObject|style)\b|href="[^#]|NaN|undefined/, file);
  }
});

test('the felt leaves her outline sharp', () => {
  // Only the dye of her sweatshirt is warped, inside the outline it is clipped to.
  for (const [file, svg] of drawings) {
    const felts = [...svg.matchAll(/<filter id="(\w+Felt)"[\s\S]*?<\/filter>/g)];
    assert.ok(felts.length > 0, `${file} has no felt`);
    for (const [filter, id] of felts) assert.ok(!filter.includes('feDisplacementMap'), `${id} in ${file}`);
  }
});

test('the round joint of a bent arm fills it, whichever way it bends', () => {
  // A joint wound against the outline of its arm would cut a hole in the elbow.
  const clockwise = (points) => points.reduce((sum, [x, y], i) => {
    const [x2, y2] = points[(i + 1) % points.length];
    return sum + x * y2 - x2 * y;
  }, 0) > 0;
  for (const elbow of [[150, 400], [360, 400], [250, 330]]) {
    for (const wrist of [[180, 330], [330, 330], [250, 470]]) {
      const sleeve = { ...tube([[250, 360], elbow, wrist], [18, 20, 15], 12), joint: [...elbow, 20] };
      const [, sweep] = tubePath(sleeve).match(/a20 20 0 1 ([01]) 40 0/);
      assert.equal(sweep === '1', clockwise([...sleeve.A, ...sleeve.B.toReversed()]), `${elbow} to ${wrist}`);
    }
  }
});

test('no drawing is cut off at its edge, or empty', async (t) => {
  if (process.platform === 'linux' && !process.env.DISPLAY) return t.skip('Electron needs a display to draw them.');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'buttercup-art-'));
  try {
    const script = fileURLToPath(new URL('../scripts/buttercup-art/edges.cjs', import.meta.url));
    const { stdout } = await promisify(execFile)(electronPath, [script, ART, `--user-data-dir=${profile}`], { timeout: 60_000, windowsHide: true });
    assert.deepEqual(JSON.parse(stdout.trim().split('\n').at(-1)), { drawings: drawings.size, wrong: [] });
  } finally {
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
});
