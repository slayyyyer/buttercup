import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import electronPath from 'electron';

import { buttercup, loadCharacters } from './helpers/characters.js';
import { OUTFITS, POSES, drawAll } from '../scripts/buttercup-art/draw.mjs';
import { tube, tubePath } from '../scripts/buttercup-art/lib/curves.mjs';
import { stepped } from '../scripts/buttercup-art/lib/pixels.mjs';
import { VIEW } from '../scripts/buttercup-art/lib/svg.mjs';
import poses from '../scripts/buttercup-art/poses.mjs';

const ART = fileURLToPath(new URL('../overlay/characters/buttercup', import.meta.url));
const drawings = drawAll();

test('the art script draws every file of hers, and there are no others', () => {
  const files = fs.readdirSync(ART, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(ART, path.join(entry.parentPath, entry.name)).replaceAll('\\', '/'));
  assert.deepEqual(files.filter((file) => file.endsWith('.svg')).sort(), [...drawings.keys()].sort());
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
    const felts = [...svg.matchAll(/<filter id="([\w-]+Felt)"[\s\S]*?<\/filter>/g)];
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

test('a stepped outline closes the small gaps inside it, and leaves the large ones open', () => {
  const box = (x, y, width, height) => [[x, y], [x + width, y], [x + width, y + height], [x, y + height]];
  const frame = (x, gap) => [box(x, 0, gap + 20, 10), box(x, gap + 10, gap + 20, 10), box(x, 0, 10, gap + 20), box(x + gap + 10, 0, 10, gap + 20)];
  // Round a gap of one cell, and round one of three by three.
  const shapes = [...frame(0, 10), ...frame(100, 30)];
  const outlines = (fill) => stepped(shapes, { cell: 10, fill }).match(/M/g).length;
  assert.equal(outlines(0), 4, 'two frames and their gaps');
  assert.equal(outlines(1), 3);
  assert.equal(outlines(8), 3);
  assert.equal(outlines(9), 2);
});

// Runs one of the art's Electron scripts and gives what it prints last.
async function measure(script, input) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'buttercup-art-'));
  try {
    const file = path.join(profile, 'input.json');
    if (typeof input !== 'string') fs.writeFileSync(file, JSON.stringify(input));
    const argv = [fileURLToPath(new URL(`../scripts/buttercup-art/${script}`, import.meta.url)), typeof input === 'string' ? input : file, `--user-data-dir=${profile}`];
    const { stdout } = await promisify(execFile)(electronPath, argv, { timeout: 120_000, windowsHide: true });
    return JSON.parse(stdout.trim().split('\n').at(-1));
  } finally {
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
const noDisplay = process.platform === 'linux' && !process.env.DISPLAY && 'Electron needs a display to draw them.';

test('no drawing is cut off at its edge, or empty', { skip: noDisplay }, async () => {
  assert.deepEqual(await measure('edges.cjs', ART), { drawings: drawings.size, wrong: [] });
});

// Her arms in a pose: a point some way past the wrist, on the canvas, for each.
function armsIn(outfit, pose) {
  const arms = [];
  poses[pose]({ ...OUTFITS[outfit], sleeve: ({ elbow, wrist }, side) => {
    const length = Math.hypot(wrist[0] - elbow[0], wrist[1] - elbow[1]);
    const past = (way) => [wrist[0] + (way * (wrist[0] - elbow[0])) / length, wrist[1] + (way * (wrist[1] - elbow[1])) / length - 22];
    arms.push({ side, past });
    return '';
  } });
  return arms;
}

test('her hair does not hide the wrist of the hand that paints', { skip: noDisplay }, async () => {
  const jobs = [];
  for (const outfit of Object.keys(OUTFITS)) {
    for (const pose of ['idle', 'typingLeft', 'typingRight', 'celebrate']) {
      const { past } = armsIn(outfit, pose).find(({ side }) => side === 'right');
      jobs.push({ name: `${outfit} ${pose}`, svgs: [drawings.get(`${outfit}/hair.svg`)], points: [-12, -8, -4, 0, 4, 8].map(past) });
    }
  }
  const found = await measure('alpha.cjs', jobs);
  assert.deepEqual(jobs.filter((_, i) => found[i].some((alpha) => alpha > 0)).map(({ name }) => name), []);
});

test('the clock and the rain cloud beside her head keep clear of her hair', { skip: noDisplay }, async () => {
  const { x: cx, y: cy, width, height } = buttercup.headBox;
  const { k, clock, cloud } = loadCharacters().characters.effectPlacements({ x: 0, y: 0, ...buttercup.size }, { head: { cx, cy, width, height } });
  // Points round each of them, a little outside its edge.
  const round = ({ x, y }, rx, ry) => Array.from({ length: 24 }, (_, i) => {
    const angle = (i / 12) * Math.PI;
    return [x + rx * k * Math.cos(angle) + VIEW.x, y + ry * k * Math.sin(angle) + VIEW.y];
  });
  const points = [...round(clock, 18, 18), ...round(cloud, 23, 16)];
  const outfits = Object.keys(OUTFITS);
  const found = await measure('alpha.cjs', outfits.map((outfit) => ({ svgs: ['base', 'hair'].map((part) => drawings.get(`${outfit}/${part}.svg`)), points })));
  assert.deepEqual(outfits.filter((_, i) => found[i].some((alpha) => alpha > 0)), []);
});

test('the pill of the compact window hides no more of her hair than the tip of a bun', { skip: noDisplay }, async () => {
  // There she is 264 px tall and starts 12 px down, and the pill, as wide as 88 px
  // when a turn is finished, ends 34 px down. 3 px of a bun may go behind it.
  const scale = buttercup.size.height / 264;
  const y = (34 - 3 - 12) * scale + VIEW.y;
  const points = [];
  for (let x = -44; x <= 44; x += 2) points.push([256 + x * scale, y]);
  // A ponytail goes up past the pill, beside it.
  const outfits = Object.keys(OUTFITS).filter((outfit) => OUTFITS[outfit].hair !== 'ponytail');
  const found = await measure('alpha.cjs', outfits.map((outfit) => ({ svgs: ['base', 'hair'].map((part) => drawings.get(`${outfit}/${part}.svg`)), points })));
  assert.deepEqual(outfits.filter((_, i) => found[i].some((alpha) => alpha > 0)), []);
});

test('wings show on both sides of her, past her hair and her arms', { skip: noDisplay }, async () => {
  const winged = Object.keys(OUTFITS).filter((outfit) => OUTFITS[outfit].wings);
  assert.ok(winged.length > 0);
  const points = [[60, 320], [452, 320], [110, 510], [402, 510]];
  const found = await measure('alpha.cjs', winged.map((outfit) => ({ svgs: [drawings.get(`${outfit}/base.svg`)], points })));
  assert.deepEqual(winged.filter((_, i) => found[i].some((alpha) => alpha < 250)), []);
});

test('her clothes have no gap in front, where what is behind her would show', { skip: noDisplay }, async () => {
  // From her collar down to her waist.
  const points = [];
  for (let x = 222; x <= 290; x += 4) for (let y = 330; y <= 396; y += 3) points.push([x, y]);
  const outfits = Object.keys(OUTFITS);
  const found = await measure('alpha.cjs', outfits.map((outfit) => ({ svgs: [drawings.get(`${outfit}/body.svg`)], points })));
  assert.deepEqual(outfits.filter((_, i) => found[i].some((alpha) => alpha < 250)), []);
});

test('her hands join her arms, with no gap at the wrist', { skip: noDisplay }, async () => {
  // The first two outfits show a little of one between her hand and her cuff.
  const jobs = Object.keys(OUTFITS).slice(2).flatMap((outfit) => Object.keys(poses).map((pose) => ({
    name: `${outfit} ${pose}`,
    // A hand behind her clothes is not drawn.
    svgs: [`poses/${pose}.svg`, 'body.svg', `poses/${pose}-front.svg`].map((file) => drawings.get(`${outfit}/${file}`)).filter(Boolean),
    points: armsIn(outfit, pose).flatMap(({ past }) => [-6, -4, -2, 0, 2, 4, 6, 8, 10].map(past)),
  })));
  const found = await measure('alpha.cjs', jobs);
  assert.deepEqual(jobs.filter((_, i) => found[i].some((alpha) => alpha < 250)).map(({ name }) => name), []);
});
