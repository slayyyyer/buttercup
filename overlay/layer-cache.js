/* global globalThis, module, performance */
/**
 * Bitmaps for character layers.
 *
 * A layer is drawn once into a canvas of device pixels, and the part of it that
 * has anything on it is what every later frame draws. That keeps costly SVG
 * filters out of the frame loop, and most of each layer is empty. The cache is
 * an LRU: a hit is moved to the
 * back, entries unused for more than `maxIdleMs` are dropped from the front,
 * and the front is dropped again once there are more than `limit`.
 *
 * Age is counted in running time: while the cache is paused (the overlay is
 * hidden and draws nothing) no entry gets older.
 */
(function layerCache(root) {
  'use strict';

  const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  // The part of a canvas that has anything on it, with a clear pixel round it
  // so that its edges stay soft wherever it is drawn.
  function contentBox(ctx, width, height) {
    const pixels = new Uint32Array(ctx.getImageData(0, 0, width, height).data.buffer);
    let [left, top, right, bottom] = [width, height, 0, 0];
    for (let y = 0; y < height; y += 1) {
      const row = y * width;
      let first = 0;
      while (first < width && !pixels[row + first]) first += 1;
      if (first === width) continue;
      let last = width - 1;
      while (!pixels[row + last]) last -= 1;
      left = Math.min(left, first);
      right = Math.max(right, last + 1);
      top = Math.min(top, y);
      bottom = y + 1;
    }
    if (!bottom) return { x: 0, y: 0, width: 1, height: 1 };
    const x = Math.max(0, left - 1);
    const y = Math.max(0, top - 1);
    return { x, y, width: Math.min(width, right + 1) - x, height: Math.min(height, bottom + 1) - y };
  }

  function createLayerCache({ createCanvas, limit = 16, maxIdleMs = Infinity, now = clock }) {
    const bitmaps = new Map();
    const idOf = ({ key, width, height }) => `${key}|${width}|${height}`;

    let pausedAt = null;
    let skipped = 0;
    const runningTime = () => (pausedAt ?? now()) - skipped;

    function pause() {
      if (pausedAt === null) pausedAt = now();
    }

    function resume() {
      if (pausedAt === null) return;
      skipped += now() - pausedAt;
      pausedAt = null;
    }

    // Drop the entries unused for more than maxIdleMs (the front of the map).
    function sweep(time = runningTime()) {
      for (const [id, entry] of bitmaps) {
        if (time - entry.used <= maxIdleMs) break;
        bitmaps.delete(id);
      }
    }

    // Whether the layer is cached and fresh, so bitmap() would not build it.
    // Asking does not count as a use.
    function has(spec) {
      const entry = bitmaps.get(idOf(spec));
      return Boolean(entry) && runningTime() - entry.used <= maxIdleMs;
    }

    // The layer's canvas, and where in the whole layer its top left corner is.
    function bitmap(image, spec) {
      const { width, height } = spec;
      const time = runningTime();
      sweep(time);
      const id = idOf(spec);
      const hit = bitmaps.get(id);
      if (hit) {
        bitmaps.delete(id);
        hit.used = time;
        bitmaps.set(id, hit);
        return hit;
      }
      const whole = createCanvas(width, height);
      const ctx = whole.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(image, 0, 0, width, height);
      const box = contentBox(ctx, width, height);
      const canvas = createCanvas(box.width, box.height);
      canvas.getContext('2d').drawImage(whole, -box.x, -box.y);
      const entry = { canvas, x: box.x, y: box.y, used: time };
      bitmaps.set(id, entry);
      while (bitmaps.size > limit) bitmaps.delete(bitmaps.keys().next().value);
      return entry;
    }

    // Keep only the given layers.
    function trim(specs) {
      const keep = new Set(specs.map(idOf));
      for (const id of [...bitmaps.keys()]) {
        if (!keep.has(id)) bitmaps.delete(id);
      }
    }

    return { bitmap, has, sweep, trim, pause, resume, size: () => bitmaps.size, clear: () => bitmaps.clear() };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { createLayerCache };
  else root.ButtercupLayerCache = { createLayerCache };
})(globalThis);
