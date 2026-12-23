import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';

import { buttercup } from './helpers/characters.js';
import { loadClassic } from './helpers/classic.js';
import { recordingContext } from './helpers/recording-context.js';

const SOURCE = new URL('../overlay/pixel-face.js', import.meta.url);
const { cells, EXPRESSIONS, COLS, ROWS } = loadClassic(SOURCE).ButtercupPixelFace;

// The inks her irises and pupils are painted in, and the whites of her eyes.
const IRIS = new Set(['#2c4a6d', '#3f668f', '#6f9cc6', '#a9d0ec', '#d6edfa', '#1a1530']);
const WHITES = new Set(['#fffaf5', '#f6dfe0']);
const PUPIL = '#1a1530';
const LASHES = '#2a1220';

const at = (face, col, row) => face.pixels[row * COLS + col];
// Where a face is painted in some of its inks, as [column, row] cells.
function painted(face, inks) {
  return face.pixels.flatMap((color, index) => (inks.has(color) ? [[index % COLS, Math.floor(index / COLS)]] : []));
}
// The middle of her pupils, in cells.
function pupils(face) {
  const found = painted(face, new Set([PUPIL]));
  return [0, 1].map((k) => found.reduce((sum, cell) => sum + cell[k], 0) / found.length);
}
const features = (face) => [...face.pixels].join();

test('her face is a grid of crisp cells that fits its box in square ones', () => {
  const face = cells(EXPRESSIONS.idle);
  assert.deepEqual([face.cols, face.rows, face.pixels.length], [COLS, ROWS, COLS * ROWS]);
  const [across, down] = [buttercup.face.width / COLS, buttercup.face.height / ROWS];
  assert.ok(Math.abs(across / down - 1) < 0.01, `a cell is ${across} by ${down}`);
});

test('both sides of her face match, but where she glances aside', () => {
  const lopsided = new Set(['gaze-left', 'gaze-right', 'thinking']);
  // The light in her eyes comes from one side, so her irises are not mirrored.
  const iris = new Set([...IRIS, '#ffffff']);
  for (const [name, options] of Object.entries(EXPRESSIONS)) {
    if (lopsided.has(name)) continue;
    const face = cells(options);
    const same = (a, b) => a === b || (iris.has(a) && iris.has(b));
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS / 2; col += 1) {
        assert.ok(same(at(face, col, row), at(face, COLS - 1 - col, row)), `${name} at ${col}, ${row}`);
      }
    }
  }
});

test('every expression looks different, but working, which is her face at rest', () => {
  const { working, ...others } = EXPRESSIONS;
  assert.equal(features(cells(working)), features(cells(EXPRESSIONS.idle)));
  const looks = new Set(Object.values(others).map((options) => features(cells(options))));
  assert.equal(looks.size, Object.keys(others).length);
});

test('her eyes follow the gaze, half a block at a time and never out of her lids', () => {
  const look = (x, y) => cells({ ...EXPRESSIONS.idle, gaze: { x, y } });
  const ahead = pupils(look(0, 0));
  const moved = (x, y) => pupils(look(x, y)).map((value, k) => Math.round((value - ahead[k]) * 10) / 10 + 0);
  assert.deepEqual(moved(0.2, 0), [0, 0], 'a small gaze moves nothing');
  assert.deepEqual(moved(0.5, 0), [1, 0]);
  assert.deepEqual(moved(1, 0), [2, 0]);
  assert.deepEqual(moved(-1, 0), [-2, 0]);
  assert.deepEqual(moved(0, -1), [0, -2]);
  assert.equal(features(look(9, 0)), features(look(1, 0)), 'and no further');
  assert.equal(features(look(-9, 9)), features(look(-1, 1)));
  // Wherever she looks, each cell of her eyes is iris, white, light or lash:
  // the irises move behind lids that stay where they are.
  const eye = (face) => new Set(painted(face, new Set([...IRIS, ...WHITES, '#ffffff'])).map(String));
  const open = eye(look(0, 0));
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) assert.deepEqual(eye(look(x, y)), open, `looking ${x}, ${y}`);
});

test('a blink closes her eyes, and a sleeper keeps them shut', () => {
  for (const name of ['blink', 'sleepy', 'happy', 'offline', 'squish', 'error', 'hello-hearts']) {
    assert.equal(painted(cells(EXPRESSIONS[name]), IRIS).length, 0, name);
  }
  assert.ok(painted(cells(EXPRESSIONS.blink), new Set([LASHES])).length > 0, 'her lashes stay');
  assert.equal(features(cells({ ...EXPRESSIONS.sleepy, blink: true })), features(cells(EXPRESSIONS.sleepy)));
});

test('thinking, she glances up and aside wherever the cursor is', () => {
  const [ahead, glance] = [pupils(cells(EXPRESSIONS.idle)), pupils(cells(EXPRESSIONS.thinking))];
  assert.ok(glance[0] > ahead[0] && glance[1] < ahead[1]);
  assert.equal(features(cells({ ...EXPRESSIONS.thinking, gaze: { x: -1, y: 1 } })), features(cells(EXPRESSIONS.thinking)));
});

test('a hello goes from surprise to hearts to a smile', () => {
  const hello = (age) => features(cells({ ...EXPRESSIONS['hello-surprised'], stateSince: 5000, now: 5000 + age }));
  const [surprised, smitten, happy] = ['hello-surprised', 'hello-hearts', 'happy'].map((name) => features(cells(EXPRESSIONS[name])));
  assert.deepEqual([0, 179, 180, 759, 760, 1000].map(hello), [surprised, surprised, smitten, smitten, happy, happy]);
});

test('she keeps her eyes on her sketchbook, and enjoys every other hobby with them shut', () => {
  const eyes = (id, pose) => painted(cells({ ...EXPRESSIONS.idle, pose, hobby: { id } }), IRIS).length > 0;
  assert.equal(eyes('reading', 'reading'), true);
  for (const [id, pose] of [['coffee', 'tea'], ['stretch', 'stretch'], ['gardening', 'gardening']]) assert.equal(eyes(id, pose), false, id);
});

test("she wears an outfit's own eyeshadow, open or shut, and her everyday pink with the rest", () => {
  const everyday = new Set(['#f38fb0', '#f9b9cb']);
  const blue = ['#7cc4f2', '#bfe4fb'];
  for (const name of ['idle', 'blink', 'sleepy', 'waiting', 'happy']) {
    assert.ok(painted(cells(EXPRESSIONS[name]), everyday).length > 0, name);
    const worn = cells({ ...EXPRESSIONS[name], shadow: blue });
    assert.equal(painted(worn, everyday).length, 0, name);
    assert.equal(painted(worn, new Set(blue)).length, painted(cells(EXPRESSIONS[name]), everyday).length, name);
  }
});

test("she wears an outfit's own lip color in every expression, and her everyday one with the rest", () => {
  const everyday = new Set(['#cf3f68', '#f0708f']);
  const berry = ['#b3265f', '#dd5f95'];
  for (const [name, options] of Object.entries(EXPRESSIONS)) {
    const lips = painted(cells(options), everyday);
    assert.equal(lips.length > 0, name !== 'offline', name);
    const worn = cells({ ...options, lips: berry });
    assert.equal(painted(worn, everyday).length, 0, name);
    assert.deepEqual(painted(worn, new Set(berry)), lips, name);
  }
});

// Her face on recorded canvases, and the vm it runs in.
function recordedFace() {
  const made = [];
  const document = {
    createElement: () => {
      const { ctx, calls } = recordingContext();
      const canvas = { width: 0, height: 0, calls, getContext: () => ctx };
      made.push(canvas);
      return canvas;
    },
  };
  const context = loadClassic(SOURCE, { document });
  return { draw: context.ButtercupPixelFace.draw, made, context };
}
const BOX = { x: 276, y: 280, width: 156, height: 108 };
const RESTING = { ...BOX, state: 'idle', pose: 'idle', blink: false, gazeX: 0, gazeY: 0, hobby: null, now: 0, stateSince: 0 };

test('her face is drawn into its box, from a picture kept as long as she uses it', () => {
  const { draw, made } = recordedFace();
  const { ctx, calls } = recordingContext();
  draw(ctx, RESTING);
  assert.equal(made.length, 1);
  assert.deepEqual(calls.find(({ name }) => name === 'drawImage').args, [made[0], 198, 226, 156, 108]);
  draw(ctx, { ...RESTING, now: 2000 });
  draw(ctx, { ...RESTING, gazeX: 0.2 });
  assert.equal(made.length, 1);
  draw(ctx, { ...RESTING, gazeX: 0.5 });
  draw(ctx, { ...RESTING, gazeX: 0.6 });
  assert.equal(made.length, 2, 'her eyes moved once');
  // The cursor going all the way round her, and back.
  const round = Array.from({ length: 64 }, (_, i) => ({ ...RESTING, gazeX: Math.cos(i / 10), gazeY: Math.sin(i / 10) }));
  round.forEach((face) => draw(ctx, face));
  const all = made.length;
  round.forEach((face) => draw(ctx, face));
  draw(ctx, RESTING);
  assert.equal(made.length, all, 'every picture of it was kept');
});

test('a frame whose face is kept paints none of its cells', () => {
  const { draw, context } = recordedFace();
  let grids = 0;
  const arrays = vm.runInContext('Array.prototype', context);
  const { fill } = arrays;
  arrays.fill = function countedFill(...args) {
    if (this.length === COLS * ROWS) grids += 1;
    return fill.apply(this, args);
  };
  const { ctx } = recordingContext();
  draw(ctx, RESTING);
  assert.equal(grids, 1);
  draw(ctx, { ...RESTING, now: 2000 });
  assert.equal(grids, 1);
});

test('every frame draws the face cells() paints for it, whatever was drawn before', () => {
  const { draw } = recordedFace();
  const { ctx, calls } = recordingContext();
  const frames = [];
  for (const [state, pose] of [['idle', 'idle'], ['working', null], ['thinking', null], ['needs-you', 'tapping'], ['working', 'waiting'], ['error', null], ['done', null]]) {
    for (const [gazeX, gazeY] of [[0, 0], [1, 0], [-0.5, 1], [0, -1]]) {
      for (const blink of [false, true]) {
        for (const shadow of [null, ['#7cc4f2', '#bfe4fb']]) {
          for (const lips of [null, ['#b3265f', '#dd5f95']]) frames.push({ state, pose, gazeX, gazeY, blink, shadow, lips });
        }
      }
    }
  }
  for (const now of [50, 300, 900]) frames.push({ state: 'hello', pose: null, now });
  frames.push({ hobby: { id: 'tea' }, pose: 'tea' }, {});
  for (const frame of frames) {
    const options = { ...RESTING, ...frame };
    draw(ctx, options);
    const { args: [crisp] } = calls.findLast(({ name }) => name === 'drawImage');
    const size = crisp.width / COLS;
    const shown = new Array(COLS * ROWS).fill(null);
    let ink = null;
    for (const { name, args } of crisp.calls) {
      if (name === 'set:fillStyle') [ink] = args;
      else if (name === 'fillRect') shown[(args[1] / size) * COLS + args[0] / size] = ink;
    }
    const { gazeX, gazeY, ...look } = options;
    assert.deepEqual(shown, [...cells({ ...look, gaze: { x: gazeX, y: gazeY } }).pixels], JSON.stringify(frame));
  }
});
