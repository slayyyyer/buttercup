import fs from 'node:fs';
import vm from 'node:vm';

import { loadClassic } from './classic.js';
import { recordingContext } from './recording-context.js';

const read = (name) => fs.readFileSync(new URL(`../../overlay/${name}`, import.meta.url), 'utf8');

export const { BUTTERCUP_MANIFEST: manifest } = loadClassic(new URL('../../overlay/characters/manifest.js', import.meta.url));
export const [buttercup] = manifest.characters;

// What the overlay hands draw() for its window at window scale 1, full and compact.
export const FULL = { characterId: 'buttercup', width: 380, height: 650, baseY: 606 };
export const COMPACT = { characterId: 'buttercup', width: 234, height: 300, baseY: 276, compact: true };
// Where her frame is in that full window, and its size.
export const FRAME = { x: 0, y: 131, width: 380, height: 475 };

/**
 * Her renderer as the pages load it, on stand-ins for what a browser gives it.
 * Her drawings load by themselves a moment later, but for the `failing` ones;
 * `filled(src)` says which part of one has anything on it (see recording-context.js).
 * With `cache` her layers are kept as bitmaps, on canvases listed in `created`.
 * Her face only records what it was asked for, unless a test brings another.
 * Any other option is a global of the page.
 */
export function loadCharacters({ failing = new Set(), filled = () => undefined, cache = false, clock = null, ...globals } = {}) {
  const requested = [];
  const warnings = [];
  const created = [];
  class FakeImage {
    set src(value) {
      this.path = value;
      this.filled = filled(value);
      requested.push(value);
      setTimeout(() => (failing.has(value) ? this.onerror() : this.onload()), 0);
    }
    get src() {
      return this.path;
    }
  }
  const sandbox = {
    console: { ...console, warn: (...args) => warnings.push(args.join(' ')) },
    Image: FakeImage,
    BUTTERCUP_MANIFEST: manifest,
    ButtercupPixelFace: { draw: (ctx, options) => ctx.face(options) },
    setTimeout,
    ...globals,
  };
  // The layer cache ages its bitmaps on performance.now(); a test can move it.
  if (clock) sandbox.performance = { now: () => clock.time };
  if (cache) {
    sandbox.document = {
      createElement: () => {
        const { ctx, calls } = recordingContext();
        const canvas = { width: 0, height: 0, calls, getContext: () => ctx };
        created.push(canvas);
        return canvas;
      },
    };
  }
  const context = vm.createContext(sandbox);
  let layers = null;
  if (cache) {
    vm.runInContext(read('layer-cache.js'), context);
    // Keep hold of the cache her renderer makes, so a test can count it.
    const { createLayerCache } = context.ButtercupLayerCache;
    context.ButtercupLayerCache.createLayerCache = (options) => (layers = createLayerCache(options));
  }
  vm.runInContext(read('character-system.js'), context);
  return { characters: context.ButtercupCharacters, requested, warnings, created, layers };
}

// Draws one frame of her, and gives back what it asked of the canvas.
export function paint(characters, options = {}, { scale = 1 } = {}) {
  const { ctx, calls } = recordingContext({ scale });
  characters.draw(ctx, { ...FULL, now: 1000, ...options });
  return calls;
}

// The file a layer shows. A cached one is a canvas cut from the canvas the
// file was drawn on.
const fileOf = (picture) => (picture.calls ? fileOf(picture.calls.find(({ name }) => name === 'drawImage').args[0]) : picture.src);
export const layerName = (picture) => fileOf(picture).replace(/^characters\/buttercup\/|\.svg$/g, '');

// The layers a frame drew, by name and in order, her face among them.
export function layersDrawn(calls) {
  return calls
    .filter(({ name }) => name === 'drawImage' || name === 'face')
    .map(({ name, args }) => (name === 'face' ? 'face' : layerName(args[0])));
}

// What a frame asked of her face.
export const faceDrawn = (calls) => calls.findLast(({ name }) => name === 'face').args[0];
