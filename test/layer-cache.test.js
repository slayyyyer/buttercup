import test from 'node:test';
import assert from 'node:assert/strict';

import { loadClassic } from './helpers/classic.js';
import { recordingContext } from './helpers/recording-context.js';

const { createLayerCache } = loadClassic(new URL('../overlay/layer-cache.js', import.meta.url)).ButtercupLayerCache;

// A cache on a clock the test moves, and the canvases it made: two a layer,
// the whole layer and the part of it that is kept.
function setup(options = {}) {
  const clock = { time: 0 };
  const canvases = [];
  const cache = createLayerCache({
    createCanvas: (width, height) => {
      const { ctx, calls } = recordingContext();
      const canvas = { width, height, calls, getContext: () => ctx };
      canvases.push(canvas);
      return canvas;
    },
    now: () => clock.time,
    ...options,
  });
  return { cache, clock, canvases, built: () => canvases.length / 2 };
}

const image = { name: 'layer' };
const spec = { key: 'a', width: 100, height: 80 };
const drawn = (canvas) => canvas.calls.filter(({ name }) => name === 'drawImage').map(({ args }) => args);

test('a layer is drawn once at the size asked for, and reused', () => {
  const { cache, canvases, built } = setup();
  const first = cache.bitmap(image, spec);
  assert.equal(cache.bitmap(image, { ...spec }), first);
  assert.equal(built(), 1);
  assert.deepEqual(drawn(canvases[0]), [[image, 0, 0, 100, 80]]);
  assert.deepEqual([first.x, first.y, first.canvas.width, first.canvas.height], [0, 0, 100, 80]);
});

test('only the part with something on it is kept, with a clear pixel round it and where it was', () => {
  const { cache, canvases } = setup();
  // Filled from 20 to 50 across, and from 40 to 60 down.
  const { canvas, x, y } = cache.bitmap({ filled: [0.2, 0.5, 0.5, 0.75] }, spec);
  assert.deepEqual([x, y, canvas.width, canvas.height], [19, 39, 32, 22]);
  assert.deepEqual(drawn(canvas), [[canvases[0], -19, -39]]);
});

test('a part that touches the edge of its layer is not cut, nor given room outside it', () => {
  const { cache } = setup();
  const corner = cache.bitmap({ filled: [0, 0, 0.1, 0.1] }, { ...spec, key: 'corner' });
  assert.deepEqual([corner.x, corner.y, corner.canvas.width, corner.canvas.height], [0, 0, 11, 9]);
  const opposite = cache.bitmap({ filled: [0.9, 0.9, 1, 1] }, { ...spec, key: 'opposite' });
  assert.deepEqual([opposite.x, opposite.y, opposite.canvas.width, opposite.canvas.height], [89, 71, 11, 9]);
});

test('a layer with nothing on it costs one pixel', () => {
  const { cache } = setup();
  const { canvas } = cache.bitmap({ filled: [0, 0, 0, 0] }, spec);
  assert.deepEqual([canvas.width, canvas.height], [1, 1]);
});

test('another size is another bitmap', () => {
  const { cache, built } = setup();
  const one = cache.bitmap(image, spec);
  assert.notEqual(cache.bitmap(image, { ...spec, width: 200 }), one);
  assert.notEqual(cache.bitmap(image, { ...spec, height: 160 }), one);
  assert.equal(built(), 3);
});

test('the oldest bitmap is dropped past the limit, and a use keeps one fresh', () => {
  const { cache, built } = setup({ limit: 2 });
  const a = cache.bitmap(image, { ...spec, key: 'a' });
  cache.bitmap(image, { ...spec, key: 'b' });
  cache.bitmap(image, { ...spec, key: 'a' });
  cache.bitmap(image, { ...spec, key: 'c' });
  assert.equal(cache.size(), 2);
  assert.equal(cache.bitmap(image, { ...spec, key: 'a' }), a);
  assert.equal(built(), 3);
  cache.bitmap(image, { ...spec, key: 'b' });
  assert.equal(built(), 4);
});

test('bitmaps unused for maxIdleMs are dropped', () => {
  const { cache, clock, built } = setup({ maxIdleMs: 1000 });
  cache.bitmap(image, { ...spec, key: 'old' });
  clock.time = 800;
  cache.bitmap(image, { ...spec, key: 'fresh' });
  clock.time = 1500;
  cache.bitmap(image, { ...spec, key: 'fresh' });
  assert.equal(cache.size(), 1);
  assert.equal(built(), 2);
  cache.bitmap(image, { ...spec, key: 'old' });
  assert.equal(built(), 3);
});

test('has() tells whether a layer is cached, without building or refreshing it', () => {
  const { cache, clock, built } = setup({ maxIdleMs: 1000 });
  assert.equal(cache.has(spec), false);
  cache.bitmap(image, spec);
  assert.equal(cache.has({ ...spec, width: 200 }), false, 'another size is another layer');
  clock.time = 900;
  assert.equal(cache.has({ ...spec }), true);
  clock.time = 1500;
  assert.equal(cache.has(spec), false, 'a layer past maxIdleMs is as good as gone');
  assert.equal(built(), 1);
});

test('time spent paused does not age a bitmap', () => {
  const { cache, clock, built } = setup({ maxIdleMs: 1000 });
  cache.bitmap(image, spec);
  clock.time = 800;
  cache.pause();
  clock.time = 60_000;
  assert.equal(cache.has(spec), true, 'nothing ages while paused');
  cache.resume();
  clock.time = 60_100;
  assert.equal(cache.has(spec), true, 'it has been in use for 900 ms of running time');
  cache.bitmap(image, spec);
  assert.equal(built(), 1);
  clock.time = 61_200;
  assert.equal(cache.has(spec), false, 'it ages again once resumed');
});

test('a sweep drops aged bitmaps without anything being drawn', () => {
  const { cache, clock } = setup({ maxIdleMs: 1000 });
  cache.bitmap(image, { ...spec, key: 'old' });
  clock.time = 600;
  cache.bitmap(image, { ...spec, key: 'fresh' });
  clock.time = 1500;
  cache.sweep();
  assert.equal(cache.size(), 1);
  assert.equal(cache.has({ ...spec, key: 'fresh' }), true);
});

test('trim keeps only the layers it is given', () => {
  const { cache, built } = setup();
  for (const key of ['a', 'b', 'c']) cache.bitmap(image, { ...spec, key });
  cache.trim([{ ...spec, key: 'b' }, { ...spec, key: 'z' }]);
  assert.equal(cache.size(), 1);
  cache.bitmap(image, { ...spec, key: 'b' });
  assert.equal(built(), 3, 'a kept layer is not built again');
});

test('clear empties the cache', () => {
  const { cache } = setup();
  cache.bitmap(image, spec);
  cache.clear();
  assert.equal(cache.size(), 0);
});
