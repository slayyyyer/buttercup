import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { COMPACT, FRAME, FULL, buttercup, faceDrawn, layersDrawn, loadCharacters, paint } from './helpers/characters.js';
import { recordingContext } from './helpers/recording-context.js';

const STUDIO = { outfit: 'studio', theme: 'plum' };
const CHERRY = { outfit: 'cherry-dress', theme: 'rose' };
const MIDNIGHT = { outfit: 'midnight-rose', theme: 'midnight' };
const OUTFITS = Object.keys(buttercup.wardrobe);
// Every pose she can be drawn in: a stretch borrows the celebration's arms.
const POSES = Object.keys(buttercup.wardrobe.studio.posesFront);

// Her renderer with everything she is drawn from in a look loaded.
async function ready(look = STUDIO, options = {}) {
  const page = loadCharacters(options);
  await page.characters.preload('buttercup', look);
  return page;
}

test('she is drawn from the back to the front, her face under her hair and her hands over it', async () => {
  const { characters } = await ready();
  assert.deepEqual(layersDrawn(paint(characters, { look: STUDIO, poseOverride: 'wave' })), [
    'studio/base', 'studio/poses/wave', 'studio/body', 'head', 'face', 'studio/hair', 'studio/poses/wave-front',
  ]);
});

test('a pose with nothing behind her clothes has only its front', async () => {
  const { characters } = await ready();
  assert.deepEqual(layersDrawn(paint(characters, { look: STUDIO, poseOverride: 'reading' })), [
    'studio/base', 'studio/body', 'head', 'face', 'studio/hair', 'studio/poses/reading-front',
  ]);
});

test('every pose in every outfit is drawn from files that are there', async () => {
  for (const outfit of OUTFITS) {
    const { characters, requested } = await ready({ outfit });
    for (const file of requested) assert.ok(fs.existsSync(new URL(`../overlay/${file}`, import.meta.url)), `${file} is missing`);
    for (const pose of POSES) {
      const layers = layersDrawn(paint(characters, { look: { outfit }, poseOverride: pose }));
      const art = pose === 'stretch' ? 'celebrate' : pose;
      assert.equal(layers.at(-1), `${outfit}/poses/${art}-front`, `${outfit} ${pose}`);
      assert.ok(layers.every((layer) => ['face', 'head'].includes(layer) || layer.startsWith(`${outfit}/`)), `${outfit} ${pose}`);
    }
  }
});

test('a look that names no outfit of hers is drawn in her default one', async () => {
  const { characters } = await ready();
  const usual = layersDrawn(paint(characters, { look: STUDIO, poseOverride: 'idle' }));
  for (const outfit of ['blue-princess', undefined, null, 'constructor', '__proto__']) {
    assert.deepEqual(layersDrawn(paint(characters, { look: { outfit }, poseOverride: 'idle' })), usual, String(outfit));
  }
  assert.deepEqual(layersDrawn(paint(characters, { look: undefined, poseOverride: 'idle' })), usual, 'no look at all');
});

test('until all she is drawn from has loaded she is three dots, and each drawing is asked for once', async () => {
  const { characters, requested } = loadCharacters();
  assert.equal(characters.isSettled(), false, 'nothing was asked for yet');
  const dots = paint(characters, { look: CHERRY });
  assert.deepEqual(layersDrawn(dots), []);
  assert.equal(dots.filter(({ name }) => name === 'arc').length, 3);
  assert.equal(characters.isSettled(), false);
  paint(characters, { look: CHERRY });
  await characters.preload('buttercup', CHERRY);
  assert.equal(characters.isSettled(), true);
  assert.equal(new Set(requested).size, requested.length);
  assert.ok(!requested.some((file) => file.includes('studio')), 'the other outfit waits until she wears it');
  assert.ok(layersDrawn(paint(characters, { look: CHERRY })).includes('cherry-dress/body'));
});

test('one pose of an outfit can be loaded alone, and is all it takes to draw her in it', async () => {
  const { characters, requested } = loadCharacters();
  await characters.preload('buttercup', CHERRY, 'idle');
  const idle = ['cherry-dress/base', 'cherry-dress/poses/idle', 'cherry-dress/body', 'head', 'cherry-dress/hair', 'cherry-dress/poses/idle-front'];
  assert.deepEqual(requested, idle.map((file) => `characters/buttercup/${file}.svg`));
  assert.deepEqual(layersDrawn(paint(characters, { look: CHERRY, poseOverride: 'idle' })).filter((layer) => layer !== 'face'), idle);
  assert.equal(requested.length, idle.length, 'nothing more is asked for');
});

test('a drawing that cannot be loaded is named in the log, and leaves her as dots', async () => {
  const { characters, warnings } = await ready(STUDIO, { failing: new Set(['characters/buttercup/studio/hair.svg']) });
  assert.equal(characters.isSettled(), true, 'nothing is left to wait for');
  assert.deepEqual(layersDrawn(paint(characters, { look: STUDIO })), []);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /buttercup\/studio\/hair\.svg/);
});

test('she fills the width of the window, and compact leaves room above her for its pill', async () => {
  const { characters } = await ready();
  const box = (options) => {
    const [, ...rest] = paint(characters, { look: STUDIO, reducedMotion: true, ...options }).find(({ name }) => name === 'drawImage').args;
    return rest;
  };
  assert.deepEqual(box({}), [0, 0, FRAME.width, FRAME.height]);
  const [, , width, height] = box(COMPACT);
  assert.equal(height, 264);
  assert.ok(width <= COMPACT.width);
  assert.equal(width / height, buttercup.size.width / buttercup.size.height);
});

// ---------------------------------------------------------------- her face
test('her face is painted where the manifest puts it, in the eyeshadow and lip color of what she wears', async () => {
  const scale = FRAME.height / buttercup.size.height;
  const { studio, 'midnight-rose': midnight } = buttercup.wardrobe;
  for (const [look, shadow, lips] of [[STUDIO, studio.shadow, null], [CHERRY, null, null], [MIDNIGHT, midnight?.shadow, midnight?.lips]]) {
    const { characters } = await ready(look);
    const face = faceDrawn(paint(characters, { look }));
    const { x, y, width, height } = buttercup.face;
    assert.deepEqual([face.x, face.y, face.width, face.height], [x * scale, y * scale, width * scale, height * scale]);
    assert.equal(face.shadow, shadow, look.outfit);
    assert.equal(face.lips, lips, look.outfit);
  }
});

test('she watches the cursor, and what her hands are busy with instead while they are', async () => {
  const { characters } = await ready();
  const middle = { x: buttercup.face.x * (FRAME.width / buttercup.size.width), y: FRAME.y + buttercup.face.y * (FRAME.height / buttercup.size.height) };
  const looks = (dx, dy, options) => {
    const { gazeX, gazeY } = faceDrawn(paint(characters, { look: STUDIO, cursor: { x: middle.x + dx, y: middle.y + dy }, ...options }));
    return [gazeX, gazeY].map((value) => Math.round(value * 100) / 100 + 0);
  };
  assert.deepEqual(looks(0, 0), [0, 0]);
  assert.deepEqual(looks(-900, 0), [-1, 0]);
  assert.deepEqual(looks(0, 900), [0, 1]);
  assert.deepEqual(looks(60, 0), [0.5, 0], 'a cursor close by moves her eyes less');
  assert.deepEqual(looks(900, 0, { state: 'working', category: 'editing' }), [-1, 0.2], 'painting, she looks at her canvas');
  assert.deepEqual(looks(900, 0, { state: 'working', category: 'reading' }), [0, 1], 'and at her sketchbook as she reads it');
  const glances = [0, 377, 1131].map((now) => looks(900, 0, { state: 'needs-you', now })[0]);
  assert.deepEqual(glances, [0, 1, -1], 'asking for you, she looks round');
});

test('she blinks for a moment every few seconds, unless her eyes are shut or fixed on you', async () => {
  const { characters } = await ready();
  const blinks = (options) => faceDrawn(paint(characters, { look: STUDIO, now: 4300 * 3 + 50, ...options })).blink;
  assert.equal(blinks({}), true);
  assert.equal(blinks({ now: 4300 * 3 + 200 }), false);
  assert.equal(blinks({ state: 'working', category: 'editing' }), true);
  for (const state of ['needs-you', 'error', 'sleepy', 'done', 'hello', 'wave', 'offline']) assert.equal(blinks({ state }), false, state);
  assert.equal(blinks({ reducedMotion: true }), false);
});

// ---------------------------------------------------------------- motion
// The poses and moods a frame can show, as the renderer asks for them.
const MOODS = [
  {},
  { hobby: { id: 'coffee' } },
  { hobby: { id: 'stretch' } },
  { state: 'thinking' },
  { state: 'working', category: 'editing' },
  { state: 'working', category: 'compacting' },
  { state: 'working', category: 'editing', waiting: true },
  { state: 'needs-you', pending: 2 },
  { state: 'error' },
  { state: 'done' },
  { state: 'done', celebration: true },
  { state: 'wave' },
  { state: 'sleepy' },
  { state: 'offline' },
];

test('with motion reduced, nothing about her moves, whatever she is doing', async () => {
  const { characters } = await ready();
  // Her face is asked for with the time, which it needs for a hello alone.
  const frame = (options, now) => JSON.stringify(paint(characters, { look: STUDIO, ...options, now })
    .map(({ name, args, at }) => [name, at, name === 'face' ? { ...args[0], now: 0 } : args]));
  for (const mood of MOODS) {
    const still = [1000, 1290, 8000].map((now) => frame({ ...mood, reducedMotion: true }, now));
    assert.equal(new Set(still).size, 1, `${JSON.stringify(mood)} moves`);
    assert.notEqual(frame(mood, 1290), frame(mood, 1000), `${JSON.stringify(mood)} never moves`);
  }
});

test('while she works her brush dabs at two spots in turn', async () => {
  const { characters } = await ready();
  const hand = (now) => layersDrawn(paint(characters, { look: STUDIO, state: 'working', category: 'editing', now })).at(-1);
  assert.deepEqual([0, 259, 260, 520].map(hand), ['Left', 'Left', 'Right', 'Left'].map((side) => `studio/poses/typing${side}-front`));
});

// ---------------------------------------------------------------- bitmaps
const cached = (look, options) => ready(look, { cache: true, ...options });
const WAVE = { ...FULL, look: STUDIO, poseOverride: 'wave' };
const IDLE = { ...FULL, look: STUDIO, poseOverride: 'idle' };
// A bitmap takes two canvases: the whole layer, and the part of it that is kept.
const built = ({ created }) => created.length / 2;

test('her layers are kept as bitmaps of device pixels', async () => {
  const page = await cached();
  paint(page.characters, IDLE, { scale: 2 });
  assert.equal(built(page), 6);
  for (const { width, height } of page.created) assert.deepEqual([width, height], [760, 950]);
});

test('only the part of a layer with something on it is kept, and it is drawn back in its place', async () => {
  const page = await cached(STUDIO, { filled: (src) => (src.endsWith('/body.svg') ? [0.25, 0.5, 0.75, 0.7] : undefined) });
  const body = paint(page.characters, IDLE, { scale: 2 }).filter(({ name }) => name === 'drawImage')[2];
  const [canvas, ...box] = body.args;
  // A clear device pixel stays round it, so that its edges are as soft as they were.
  assert.deepEqual([canvas.width, canvas.height], [382, 192]);
  assert.deepEqual(box, [0.25 * 380 - 0.5, 0.5 * 475 - 0.5, 0.5 * 380 + 1, 0.2 * 475 + 1]);
});

// Her bitmaps are sized from the page's transform, read before her own sway,
// breath and bob scale and turn her: read after them, every frame would build
// every layer again.
test('frames reuse her bitmaps while she breathes, bobs and sways', async () => {
  const page = await cached();
  const { ctx } = recordingContext({ scale: 2 });
  const frame = (options) => page.characters.draw(ctx, { ...IDLE, ...options });
  frame({ now: 0 });
  const first = built(page);
  for (const state of ['idle', 'hello', 'needs-you', 'error']) {
    for (let now = 37; now < 3000; now += 211) frame({ now, state });
  }
  assert.equal(built(page), first, 'a frame built a layer again');
  assert.deepEqual(ctx.getTransform(), { a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 }, 'a frame left its transform behind');
});

const turn = () => new Promise((resolve) => setImmediate(resolve));

// Runs a warm-up whose idle slots the test hands out one at a time, and counts
// the slots it used.
async function slotsUsed(warming, slots) {
  let done = false;
  warming.then(() => {
    done = true;
  });
  let used = 0;
  for (let step = 0; step < 100 && !done; step += 1) {
    const slot = slots.shift();
    if (slot) {
      used += 1;
      slot();
    }
    await turn();
  }
  return { done, used };
}

// A warm-up builds, and a trim keeps, the layers it lists for a frame, so the
// frame must ask the cache for those and no others. Painting alternates between
// two poses, and the list holds both, so its frames draw both.
test('in every pose, compact and full, frames ask the cache for the layers a warm-up lists', async () => {
  for (const outfit of OUTFITS) {
    const page = await cached({ outfit });
    const asked = new Set();
    const { bitmap } = page.layers;
    page.layers.bitmap = (image, spec) => {
      asked.add(`${spec.key} ${spec.width}x${spec.height}`);
      return bitmap(image, spec);
    };
    const askedBy = async (run) => {
      asked.clear();
      await run();
      return [...asked].sort();
    };
    const { ctx } = recordingContext();
    for (const pose of POSES) {
      const frames = pose.startsWith('typing') ? ['typingLeft', 'typingRight'] : [pose];
      for (const size of [FULL, COMPACT]) {
        const options = { ...size, look: { outfit }, poseOverride: pose };
        const listed = await askedBy(() => page.characters.warm(ctx, options));
        const drawn = await askedBy(() => frames.forEach((one) => page.characters.draw(ctx, { ...options, poseOverride: one })));
        assert.deepEqual(drawn, listed, `${outfit} ${pose}${size.compact ? ', compact' : ''}`);
      }
    }
  }
});

test('warming builds what a look needs without drawing it, so the next frame builds nothing', async () => {
  const page = await cached();
  const { ctx, calls } = recordingContext();
  await page.characters.warm(ctx, WAVE);
  assert.equal(built(page), 6);
  assert.equal(calls.length, 0);
  page.characters.draw(ctx, WAVE);
  assert.equal(built(page), 6);
});

test('a new look is warmed while frames keep drawing the old one, and neither is then built again', async () => {
  const idleQueue = [];
  const page = await cached(STUDIO, { setTimeout: (fn) => idleQueue.push(fn) });
  const { ctx } = recordingContext();
  const painting = { ...FULL, look: CHERRY, state: 'working', category: 'editing' };
  page.characters.draw(ctx, IDLE);
  let done = false;
  page.characters.warm(ctx, painting).then(() => {
    done = true;
  });
  while (!done) {
    page.characters.draw(ctx, IDLE);
    idleQueue.shift()?.();
    await turn();
  }
  const both = built(page);
  page.characters.draw(ctx, IDLE);
  for (const now of [0, 300]) page.characters.draw(ctx, { ...painting, now });
  assert.equal(built(page), both);
});

test('warming finishes when idle callbacks come only on their timeout', async () => {
  // A frame loop that fills every frame leaves no idle time, so an idle
  // callback then runs only when its timeout runs out.
  const timeouts = [];
  const requestIdleCallback = (fn, options) => {
    if (options?.timeout === undefined) return;
    timeouts.push(options.timeout);
    setTimeout(fn, 0);
  };
  const page = await cached(STUDIO, { requestIdleCallback });
  const { ctx } = recordingContext();
  const settled = page.characters.warm(ctx, WAVE).then(() => 'settled');
  assert.equal(await Promise.race([settled, new Promise((resolve) => setTimeout(resolve, 1000, 'still pending'))]), 'settled');
  assert.equal(built(page), 6);
  assert.deepEqual([...new Set(timeouts)], [100]);
});

test('warming waits for an idle slot only for a layer the cache does not hold', async () => {
  const slots = [];
  const page = await cached(STUDIO, { requestIdleCallback: (fn) => slots.push(fn) });
  const { ctx } = recordingContext();
  page.characters.draw(ctx, WAVE);
  assert.deepEqual(await slotsUsed(page.characters.warm(ctx, WAVE), slots), { done: true, used: 0 }, 'a look already drawn');
  const mint = { ...WAVE, look: { ...STUDIO, theme: 'mint' } };
  assert.deepEqual(await slotsUsed(page.characters.warm(ctx, mint), slots), { done: true, used: 0 }, 'a theme changes none of her layers');
  assert.deepEqual(await slotsUsed(page.characters.warm(ctx, IDLE), slots), { done: true, used: 2 }, 'another pose changes her arms');
  assert.equal(built(page), 8);
});

test('a warm-up a newer one replaced builds nothing more', async () => {
  const slots = [];
  const page = await cached(STUDIO, { requestIdleCallback: (fn) => slots.push(fn) });
  const { ctx } = recordingContext();
  const replaced = new AbortController();
  let done = false;
  page.characters.warm(ctx, WAVE, { signal: replaced.signal }).then(() => {
    done = true;
  });
  await turn();
  for (let step = 0; step < 2; step += 1) {
    slots.shift()();
    await turn();
  }
  assert.equal(built(page), 2);
  replaced.abort();
  for (let step = 0; step < 20 && !done; step += 1) {
    slots.shift()?.();
    await turn();
  }
  assert.equal(done, true, 'the replaced warm-up ends');
  assert.equal(built(page), 2, 'and builds nothing after it was replaced');
});

test('a patient warm-up waits for real idle time only, and an abort lets go of its wait', async () => {
  const asked = [];
  const cancelled = [];
  const page = await cached(STUDIO, {
    requestIdleCallback: (fn, options) => asked.push({ fn, options }),
    cancelIdleCallback: (id) => cancelled.push(id),
  });
  const { ctx } = recordingContext();
  const job = new AbortController();
  let done = false;
  page.characters.warm(ctx, WAVE, { signal: job.signal, patient: true }).then(() => {
    done = true;
  });
  await turn();
  assert.equal(asked.length, 1);
  assert.equal(asked[0].options?.timeout, undefined, 'no timeout: it waits for idle time however long that takes');
  job.abort();
  await turn();
  assert.equal(done, true, 'an abort ends the wait');
  assert.deepEqual(cancelled, [1], 'and cancels the idle callback it was waiting on');
  assert.equal(built(page), 0);
});

test('warming passes over a drawing that failed to load, and builds every other', async () => {
  const page = await cached(STUDIO, { failing: new Set(['characters/buttercup/studio/body.svg']) });
  const { ctx } = recordingContext();
  await page.characters.warm(ctx, WAVE);
  assert.equal(built(page), 5);
});

test('her bitmaps age out once nothing draws them, and do not age while she is hidden', async () => {
  const clock = { time: 0 };
  const page = await cached(STUDIO, { clock });
  const { ctx } = recordingContext();
  page.characters.draw(ctx, WAVE);
  page.characters.pauseAging();
  clock.time = 120_000;
  page.characters.resumeAging();
  page.characters.draw(ctx, WAVE);
  assert.equal(built(page), 6, 'two minutes hidden cost her nothing');
  // A sprite of your own in her place draws none of her layers.
  clock.time += 31_000;
  page.characters.draw(ctx, { ...WAVE, customImage: { naturalWidth: 64, naturalHeight: 80 } });
  assert.equal(page.layers.size(), 0);
});

test('trimming keeps what the given frames draw, and lets everything else go', async () => {
  const page = await cached();
  const { ctx } = recordingContext();
  page.characters.draw(ctx, WAVE);
  page.characters.draw(ctx, IDLE);
  assert.equal(built(page), 8);
  page.characters.trim(ctx, [IDLE]);
  assert.equal(page.layers.size(), 6);
  page.characters.draw(ctx, IDLE);
  assert.equal(built(page), 8, 'what the frame draws is kept');
  page.characters.draw(ctx, WAVE);
  assert.equal(built(page), 10, 'her waving arms were let go');
});

// ---------------------------------------------------------------- a sprite of your own
test('a sprite of your own stands in her place, at its own proportions', () => {
  const { characters, requested } = loadCharacters();
  const sprite = { naturalWidth: 100, naturalHeight: 100, src: 'sprite' };
  const [picture, x, , width, height] = paint(characters, { look: STUDIO, customImage: sprite, reducedMotion: true })
    .find(({ name }) => name === 'drawImage').args;
  assert.equal(picture, sprite);
  assert.deepEqual([x, width, height], [0, 380, 380]);
  assert.deepEqual(requested, [], 'none of her drawings is asked for');
});
