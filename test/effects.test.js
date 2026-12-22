import test from 'node:test';
import assert from 'node:assert/strict';

import { COMPACT, FRAME, FULL, buttercup, loadCharacters, paint } from './helpers/characters.js';
import { loadClassic } from './helpers/classic.js';
import { recordingContext } from './helpers/recording-context.js';

const { characters } = loadCharacters();
const { effectPlacements, drawStateEffects } = characters;
await Promise.all(Object.keys(buttercup.wardrobe).map((outfit) => characters.preload('buttercup', { outfit })));

// Her manifest's boxes in a frame `k` times as big as at window scale 1.
function placedAt(k) {
  const scale = (k * FRAME.height) / buttercup.size.height;
  const box = ({ x, y, width = 0, height = 0 }) => ({ cx: x * scale, cy: y * scale, width: width * scale, height: height * scale });
  return effectPlacements(
    { x: 0, y: 0, width: k * FRAME.width, height: k * FRAME.height },
    { head: box(buttercup.headBox), tap: box(buttercup.tap), paint: box(buttercup.paint) },
  );
}

const through = ({ a, b, c, d, e, f }, [x, y]) => ({ x: a * x + c * y + e, y: b * x + d * y + f });

// Points all along what was painted, where they landed on the canvas.
function points(calls) {
  const round = (cx, cy, rx, ry) => Array.from({ length: 24 }, (_, i) => {
    const angle = (i / 24) * Math.PI * 2;
    return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry];
  });
  let at = [0, 0];
  const read = {
    moveTo: (x, y) => [(at = [x, y])],
    lineTo: (x, y) => [(at = [x, y])],
    arcTo: (x1, y1, x2, y2) => [[x1, y1], [x2, y2]],
    arc: (x, y, r) => round(x, y, r, r),
    ellipse: (x, y, rx, ry) => round(x, y, rx, ry),
    fillRect: (x, y, w, h) => [[x, y], [x + w, y], [x, y + h], [x + w, y + h]],
    bezierCurveTo: (x1, y1, x2, y2, x, y) => {
      const from = at;
      at = [x, y];
      return Array.from({ length: 12 }, (_, i) => {
        const [t, u] = [(i + 1) / 12, 1 - (i + 1) / 12];
        return [0, 1].map((k) => u ** 3 * from[k] + 3 * u * u * t * [x1, y1][k] + 3 * u * t * t * [x2, y2][k] + t ** 3 * [x, y][k]);
      });
    },
  };
  return calls.flatMap(({ name, args, at: matrix }) => (read[name]?.(...args) ?? []).map((point) => through(matrix, point)));
}

// Everything that can go on around her, as draw() asks for it.
const MOODS = {
  error: { state: 'error', pose: 'flustered' },
  done: { state: 'done', pose: 'happy' },
  celebration: { state: 'done', pose: 'celebrate', celebration: true },
  wave: { state: 'wave', pose: 'wave' },
  'needs you': { state: 'needs-you', pose: 'tapping', pending: 2 },
  compacting: { state: 'working', pose: 'squish' },
  waiting: { state: 'working', pose: 'waiting' },
};
// Every effect goes round in a second or so: these moments show it all the way.
const TIMES = Array.from({ length: 120 }, (_, i) => i * 47);

function effectsAt(mood, now, reducedMotion = false) {
  const { ctx, calls } = recordingContext();
  drawStateEffects(ctx, placedAt(1), { pending: 0, ...mood, now, reducedMotion });
  return points(calls);
}

test('no effect ever covers her face', () => {
  const scale = FRAME.height / buttercup.size.height;
  const face = Object.fromEntries(Object.entries(buttercup.face).map(([key, value]) => [key, value * scale]));
  for (const [name, mood] of Object.entries(MOODS)) {
    // The paint she squeezes hops up past her chin, and no further than her mouth.
    const bottom = name === 'compacting' ? face.y + face.height * 0.2 : face.y + face.height / 2;
    for (const reducedMotion of [false, true]) {
      for (const now of TIMES) {
        const drawn = effectsAt(mood, now, reducedMotion);
        assert.ok(drawn.length > 0, `${name} draws something`);
        const over = drawn.find(({ x, y }) => Math.abs(x - face.x) < face.width / 2 && y > face.y - face.height / 2 && y < bottom);
        assert.equal(over, undefined, `${name} at ${now} ms`);
      }
    }
  }
});

test('no effect is cut off by the side of her window', () => {
  for (const [name, mood] of Object.entries(MOODS)) {
    for (const now of TIMES) {
      const off = effectsAt(mood, now).find(({ x, y }) => x < 0 || x > FRAME.width || y < -FRAME.y);
      assert.equal(off, undefined, `${name} at ${now} ms`);
    }
  }
});

test('confetti falls past both sides of her, from above her head to below her chin', () => {
  const drawn = TIMES.flatMap((now) => effectsAt(MOODS.celebration, now));
  const scale = FRAME.height / buttercup.size.height;
  const head = { left: (buttercup.headBox.x - buttercup.headBox.width / 2) * scale, right: (buttercup.headBox.x + buttercup.headBox.width / 2) * scale };
  const chin = (buttercup.face.y + buttercup.face.height / 2) * scale;
  for (const side of [drawn.filter(({ x }) => x < head.left), drawn.filter(({ x }) => x > head.right)]) {
    assert.ok(side.some(({ y }) => y < 0.1 * FRAME.height) && side.some(({ y }) => y > chin));
  }
});

test('the effects grow and shrink with her', () => {
  const numbers = (value) => (typeof value === 'number' ? [value] : Object.values(value ?? {}).flatMap(numbers));
  const signedOff = numbers(placedAt(1));
  for (const k of [0.62, 1.75]) {
    numbers(placedAt(k)).forEach((value, i) => assert.ok(Math.abs(value - k * signedOff[i]) < 1e-9, `${value} is not ${k} times ${signedOff[i]}`));
  }
});

// The needs-you ring is stroked in her attention pink; nothing else is.
const isRing = ({ name, args }) => name === 'set:strokeStyle' && String(args[0]).startsWith('rgba(255, 126, 178');

test('the needs-you ring goes round her head, behind her', () => {
  const calls = paint(characters, { look: { outfit: 'studio' }, state: 'needs-you', pending: 1 });
  const ring = calls.findIndex(isRing);
  assert.ok(ring >= 0 && ring < calls.findIndex(({ name }) => name === 'drawImage'));
  const { ring: { cx, cy, rx, ry } } = placedAt(1);
  const { x, y, width, height } = buttercup.headBox;
  const scale = FRAME.height / buttercup.size.height;
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const edge = [(x + (dx * width) / 2) * scale, (y + (dy * height) / 2) * scale];
    assert.ok(((edge[0] - cx) / rx) ** 2 + ((edge[1] - cy) / ry) ** 2 < 1, 'the ring has her head inside it');
  }
});

test('compact shows the needs-you ring and its badge whole, and no other effect', () => {
  const look = { outfit: 'studio' };
  for (const now of TIMES) {
    const calls = paint(characters, { ...COMPACT, look, state: 'needs-you', pending: 1, now });
    const after = calls.slice(calls.findIndex(({ name }) => name === 'ellipse') + 1); // past her shadow on the ground
    const ring = points(after.filter(({ name }) => name === 'ellipse'));
    const badge = points(after.filter(({ name }) => name === 'arc'));
    assert.ok(ring.length && badge.length, `the ring and the badge are drawn at ${now} ms`);
    for (const { x, y } of [...ring, ...badge]) {
      assert.ok(x >= 0 && x <= COMPACT.width && y >= 0 && y <= COMPACT.height, `at ${now} ms it reaches ${x.toFixed(1)}, ${y.toFixed(1)}`);
    }
  }
  const quiet = (options) => points(paint(characters, { ...COMPACT, look, now: 0, ...options })).length;
  for (const state of ['error', 'done', 'wave']) assert.equal(quiet({ state }), quiet({}), state);
});

test('her thought bubble has a picture of its own for each thing she does', () => {
  const { HOBBIES } = loadClassic(new URL('../overlay/hobbies.js', import.meta.url)).ButtercupHobbies;
  const thought = (options) => paint(characters, { look: { outfit: 'studio' }, ...options }).find(({ name }) => name === 'fillText')?.args[0];
  const moods = [{ state: 'thinking' }, { state: 'working' }, { state: 'done' }, { state: 'sleepy' }, ...HOBBIES.map((hobby) => ({ hobby }))];
  const pictures = moods.map((mood) => thought({ ...mood, thoughtBubbles: 'emoji' }));
  assert.equal(new Set(pictures).size, moods.length);
  assert.ok(pictures.every(Boolean));
  assert.equal(thought({ hobby: HOBBIES[0], thoughtBubbles: 'words' }), HOBBIES[0].id);
  assert.equal(thought({ hobby: HOBBIES[0], thoughtBubbles: 'off' }), undefined);
  assert.equal(thought({}), undefined, 'she has nothing on her mind as she stands there');
  for (const state of ['error', 'offline']) assert.equal(thought({ state, thoughtBubbles: 'words' }), undefined, state);
});

test('a sprite of your own gets the effects round where its head most likely is', () => {
  const sprite = { naturalWidth: 128, naturalHeight: 160, src: 'sprite' };
  const drawn = (options) => paint(characters, { ...FULL, look: { outfit: 'studio' }, customImage: sprite, ...options });
  const quiet = drawn({}).length;
  for (const mood of [{ state: 'error' }, { state: 'done' }, { state: 'wave' }, { state: 'needs-you' }, { pending: 2 }, { celebration: true }]) {
    assert.ok(drawn(mood).length > quiet, JSON.stringify(mood));
  }
  const waiting = drawn({ state: 'needs-you' });
  assert.ok(waiting.findIndex(isRing) < waiting.findIndex(({ name }) => name === 'drawImage'), 'the ring is behind it');
});
