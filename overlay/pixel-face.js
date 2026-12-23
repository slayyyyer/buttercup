/* global globalThis, module, document */
/**
 * Her face, as pixel art on her skin.
 *
 * cells() paints one frame of it, one colour per cell, without a canvas, so
 * tests and tools can read it. draw() scales that up crisp (nearest neighbour,
 * then one smooth resample to the face box) and keeps it per picture, so a
 * frame costs one image draw.
 *
 * Her features are drawn in blocks of 2x2 cells: the finer grid lets a brow sit
 * half a block higher and her eyes move by half a block. The left eye and brow
 * are painted and mirrored; only a gaze, a glance and thinking's mouth break
 * the symmetry.
 */
(function pixelFace(root) {
  'use strict';

  const COLS = 78;
  const ROWS = 54;
  const BLOCK = 2;

  // Each picture is rows of characters, one a block. A character's colour is
  // here; any other character leaves its block alone.
  const INKS = {
    // Her lashes and liner, the lower lashes, and the whites of her eyes.
    K: '#2a1220', k: '#7a4552', W: '#fffaf5', w: '#f6dfe0',
    // Her iris, dark rim to light, her pupil and its light.
    N: '#2c4a6d', D: '#3f668f', B: '#6f9cc6', L: '#a9d0ec', l: '#d6edfa', P: '#1a1530', H: '#ffffff',
    // Eyeshadow, unless what she wears brings its own.
    S: '#f38fb0', s: '#f9b9cb',
    // Her lips, unless what she wears brings its own color, and the inside of
    // her mouth.
    R: '#cf3f68', p: '#f0708f', m: '#7a1f3c', t: '#ff8fb8', T: '#ffffff',
    // Brows, nose, cheeks.
    O: '#b06a45', o: '#c98a62', n: '#eda18c', C: '#f58cab', c: '#ff6f9f',
    // Hearts in her eyes, and stars.
    a: '#ff7fae', b: '#ff4f8b', d: '#d8336f', y: '#ffd34f',
    // Switched off.
    x: '#b98f88',
  };

  function blank() {
    const pixels = new Array(COLS * ROWS).fill(null);
    const put = (i, j, color) => {
      if (color && i >= 0 && i < COLS && j >= 0 && j < ROWS) pixels[j * COLS + i] = color;
    };
    return { cols: COLS, rows: ROWS, pixels, put };
  }

  // Paints a picture with its corner at a cell. `both` paints its mirror too.
  function stamp(face, picture, left, top, inks, { both = false, dx = 0, dy = 0, only = null } = {}) {
    picture.forEach((line, row) => {
      for (let column = 0; column < line.length; column += 1) {
        const color = inks[line[column]];
        if (!color) continue;
        for (let k = 0; k < BLOCK * BLOCK; k += 1) {
          const i = left + column * BLOCK + (k % BLOCK);
          const j = top + row * BLOCK + Math.floor(k / BLOCK);
          if (!only || only(i + dx - left, j + dy - top)) face.put(i + dx, j + dy, color);
          // The mirror moves the same way as the eye it mirrors.
          if (both && (!only || only(i - dx - left, j + dy - top))) face.put(COLS - 1 - i + dx, j + dy, color);
        }
      }
    });
  }

  // ---------------------------------------------------------------- eyes
  // Where the left eye's 13x13 block picture starts, and her brow's.
  const EYE = { left: 4, top: 12 };
  const BROW = { left: 10, top: 3 };

  // The open eye: a tall, round one with a liner wing and lashes at its outer
  // corner. The lids and the whites stay put, and the iris moves behind them.
  const LIDS = [
    '....sSSSSSs..',
    'K..SKKKKKKKs.',
    'KK.KKKKKKKKK.',
    '.KKKK......KK',
    '..KK........K',
    '.K.K.........',
    '.............',
    '.............',
    '.............',
    '.............',
    '...w........w',
    '.............',
    '.....k....k..',
  ];
  const WHITES = [
    '.............',
    '.............',
    '.............',
    '.....WWWWWW..',
    '....WWWWWWWW.',
    '....WWWWWWWWW',
    '...WWWWWWWWWW',
    '...WWWWWWWWWW',
    '...WWWWWWWWWW',
    '...WWWWWWWWWW',
    '...WWWWWWWWWW',
    '....wwwwwwww.',
    '......wwww...',
  ];
  const IRIS = [
    '.............',
    '.............',
    '.............',
    '.....NNNNNN..',
    '.....NDDDDN..',
    '.....DHDPPDB.',
    '....DHHHPPPB.',
    '....DDHPPPPB.',
    '....BDPPPPPB.',
    '....BBPPPPBL.',
    '....LBBPPBHL.',
    '....LlLBBLlL.',
    '.............',
  ];
  // Wide with surprise: her irises fill with stars.
  const STARRY = [
    '.............',
    '.............',
    '.............',
    '.....NNNNNN..',
    '.....NDHDDN..',
    '.....DDHDDDB.',
    '....DHHHHHDB.',
    '....DDHHHDDB.',
    '....BHDDDHDB.',
    '....BBDDDDHL.',
    '....LBBDDHHH.',
    '....LlLBBLHL.',
    '.............',
  ];
  // Whether a cell of the eye's picture is in the opening between her lids.
  const inOpening = (i, j) => {
    const row = WHITES[Math.floor(j / BLOCK)];
    const block = row?.[Math.floor(i / BLOCK)];
    return i >= 0 && j < 12 * BLOCK && (block === 'W' || block === 'w');
  };
  function openEyes(face, inks, { gx = 0, gy = 0, iris = IRIS } = {}) {
    stamp(face, WHITES, EYE.left, EYE.top, inks, { both: true });
    stamp(face, iris, EYE.left, EYE.top, inks, { both: true, dx: gx, dy: gy, only: inOpening });
    stamp(face, LIDS, EYE.left, EYE.top, inks, { both: true });
  }
  const shut = (picture, top) => (face, inks) => stamp(face, picture, EYE.left, EYE.top + top * BLOCK, inks, { both: true });

  const EYES = {
    open: openEyes,
    wide: openEyes,
    // Thinking: she glances up and to the side, wherever the cursor is.
    glancing: (face, inks) => openEyes(face, inks, { gx: 2, gy: -2 }),
    sparkling: (face, inks) => openEyes(face, inks, { iris: STARRY }),
    // Half shut, bored of waiting: the lid comes down over the iris.
    lidded: (face, inks, look) => {
      openEyes(face, inks, look);
      stamp(face, [
        '....sssssss..',
        '....sSSSSSs..',
        '...sSSSSSSSs.',
        '...SSSSSSSSS.',
        '...SSSSSSSSSS',
        'K..SSSSSSSSSS',
        'KK.KKKKKKKKKK',
        '.KKK........K',
      ], EYE.left, EYE.top, inks, { both: true });
    },
    closed: shut([
      '....sSSSSSs..',
      '...sSSSSSSSs.',
      'K..KSSSSSSSK.',
      '.KKKKSSSSSKK.',
      '..K.KKKKKKK..',
      '.K..K.K.K....',
    ], 5),
    // Fast asleep: the same, a little lower and softer.
    sleeping: shut([
      '....ssssss...',
      '...sSSSSSSs..',
      'K..KSSSSSSSK.',
      '.KKKKSSSSSKK.',
      '..K.KKKKKKK..',
      '.K..K.K.K....',
    ], 6),
    arches: shut([
      '.....SSSS....',
      '....KKKKKK...',
      '...KKKKKKKK..',
      'K.KKK....KKK.',
      '.KKK......KK.',
      'KKK........K.',
    ], 4),
    squeezed: shut([
      '..KK.........',
      '..KKKK.......',
      '....KKKK.....',
      '......KKKK...',
      '........KKK..',
      '......KKKK...',
      '....KKKK.....',
      '..KKKK.......',
      '..KK.........',
    ], 2),
    spiral: shut([
      '.....KKKKK...',
      '...KK.....K..',
      '..K..KKK...K.',
      '..K.K...K..K.',
      '..K.K.K.K..K.',
      '..K.K.KKK..K.',
      '..K..K....K..',
      '...K..KKKK...',
      '....KK.......',
    ], 3),
    hearts: shut([
      '...aaa.aaa...',
      '..aHHaaaaaa..',
      '..aHaaaaaab..',
      '..aaaaaaaab..',
      '..aaaaaaabb..',
      '...aaaaabb...',
      '....aabbb....',
      '.....bbd.....',
      '......d......',
    ], 2),
    off: shut([
      '...xxxxxxxx..',
      '.xxx.........',
    ], 8),
  };

  // Brows: at rest, up, drawn together with worry, or down with effort.
  const BROWS = {
    soft: [['...OOOOO.', '.OOO...oO', 'oO.......'], 0],
    raised: [['...OOOOO.', '.OOO...oO', 'oO.......'], -2],
    worried: [['......OOO', '...OOOO..', 'oOOO.....'], -1],
    effort: [['.OOO.....', 'oOOOOOO..', '.....OOOO'], 3],
  };

  // ---------------------------------------------------------------- mouths
  // Centred under her nose, from this cell down.
  const MOUTH_TOP = 44;
  const MOUTHS = {
    smile: ['R.......R', '.RR...RR.', '..RRRRR..', '...ppp...'],
    grin: ['RRRRRRRRRRR', '.RTTTTTTTR.', '.RmmmmmmmR.', '..RmtttmR..', '...RRRRR...'],
    call: ['.RRR.', 'RmmmR', 'RmmmR', 'RtttR', '.RRR.'],
    oh: ['.RRR.', 'RmmmR', 'RtttR', '.RRR.'],
    snore: ['.RR.', 'RmmR', '.RR.'],
    wobble: ['.RR...RR.', 'R..RRR..R', '....p....'],
    pout: ['.RR.RR.', 'RRRRRRR', '.RRRRR.', '..ppp..'],
    hmm: ['......RR.', '.RRRRRR..', '..ppp....'],
    flat: ['RRRRRRR', '.ppppp.'],
    off: ['.xxxxx.'],
  };

  // Which brows, eyes, mouth and cheeks a frame gets.
  function features({ state, pose, blink, hobby, now, stateSince }) {
    const helloAge = state === 'hello' ? Math.max(0, now - stateSince) : -1;
    const surprised = helloAge >= 0 && helloAge < 180;
    const smitten = helloAge >= 180 && helloAge < 760;
    // She reads with her eyes open, and enjoys every other hobby with them shut.
    const happy = state === 'done' || state === 'hello' || state === 'wave' || pose === 'celebrate' || Boolean(hobby && pose !== 'reading');
    const flustered = pose === 'flustered' || state === 'error';

    let eyes = state === 'needs-you' ? 'wide' : state === 'thinking' ? 'glancing' : 'open';
    if (flustered) eyes = 'spiral';
    else if (pose === 'squish') eyes = 'squeezed';
    else if (state === 'offline') eyes = 'off';
    else if (state === 'sleepy') eyes = 'sleeping';
    else if (pose === 'waiting') eyes = 'lidded';
    else if (surprised) eyes = 'sparkling';
    else if (smitten) eyes = 'hearts';
    else if (happy) eyes = 'arches';
    else if (blink) eyes = 'closed';

    let mouth = 'smile';
    if (flustered) mouth = 'wobble';
    else if (pose === 'squish') mouth = 'pout';
    else if (pose === 'waiting') mouth = 'flat';
    else if (state === 'offline') mouth = 'off';
    else if (state === 'needs-you') mouth = 'call';
    else if (surprised) mouth = 'oh';
    else if (happy) mouth = 'grin';
    else if (state === 'thinking') mouth = 'hmm';
    else if (state === 'sleepy') mouth = 'snore';

    let brows = 'soft';
    if (flustered) brows = 'worried';
    else if (pose === 'squish') brows = 'effort';
    else if (state === 'needs-you' || state === 'thinking' || surprised) brows = 'raised';

    let cheeks = 'C';
    if (state === 'offline') cheeks = null;
    else if (surprised || smitten) cheeks = 'c';

    return { eyes, mouth, brows, cheeks };
  }

  // How far her eyes move, in cells: up to a block to either side or up, and
  // half a block down, where her lower lids are close.
  const steps = (value, least, most) => Math.max(least, Math.min(most, Math.round((Number(value) || 0) * BLOCK)));
  // The eyes that follow the gaze; every other painter ignores it.
  const FOLLOWS_GAZE = new Set(['open', 'wide', 'lidded']);

  // All that one frame's picture depends on. `key` is the same for two frames
  // exactly when their pictures are.
  function picture({ state = 'idle', pose = null, blink = false, gaze = { x: 0, y: 0 }, hobby = null, now = 0, stateSince = 0, shadow = null, lips = null } = {}) {
    const parts = features({ state, pose, blink, hobby, now, stateSince });
    const follows = FOLLOWS_GAZE.has(parts.eyes);
    const gx = follows ? steps(gaze?.x, -2, 2) : 0;
    const gy = follows ? steps(gaze?.y, -2, 1) : 0;
    const key = `${parts.eyes}|${gx},${gy}|${parts.brows}|${parts.mouth}|${parts.cheeks}|${shadow || ''}|${lips || ''}`;
    return { parts, gx, gy, shadow, lips, key };
  }

  function paint({ parts, gx, gy, shadow, lips }) {
    const face = blank();
    const inks = { ...INKS, ...(shadow && { S: shadow[0], s: shadow[1] }), ...(lips && { R: lips[0], p: lips[1] }) };
    EYES[parts.eyes](face, inks, { gx, gy });
    const [brow, lift] = BROWS[parts.brows];
    stamp(face, brow, BROW.left, BROW.top + lift, inks, { both: true });
    if (parts.cheeks) {
      const dash = `${parts.cheeks}.${parts.cheeks}.${parts.cheeks}`;
      stamp(face, [dash, dash], 7, 40, inks, { both: true });
    }
    stamp(face, ['nn'], COLS / 2 - BLOCK, 39, inks);
    const mouth = MOUTHS[parts.mouth];
    stamp(face, mouth, COLS / 2 - mouth[0].length, MOUTH_TOP, inks);
    return { cols: COLS, rows: ROWS, pixels: face.pixels };
  }

  function cells(options) {
    return paint(picture(options));
  }

  const SCALE = 4;
  // Enough for her eyes to follow the cursor all the way round, and for the
  // expressions between.
  const LIMIT = 32;
  const bitmaps = new Map();

  // The crisp face (nearest neighbour), built once per picture and kept in a
  // small LRU. A frame whose picture is kept paints no cells.
  function bitmapFor(frame) {
    const hit = bitmaps.get(frame.key);
    if (hit) {
      bitmaps.delete(frame.key);
      bitmaps.set(frame.key, hit);
      return hit;
    }
    const face = paint(frame);
    const crisp = document.createElement('canvas');
    crisp.width = COLS * SCALE;
    crisp.height = ROWS * SCALE;
    const g = crisp.getContext('2d');
    face.pixels.forEach((color, index) => {
      if (!color) return;
      g.fillStyle = color;
      g.fillRect((index % COLS) * SCALE, Math.floor(index / COLS) * SCALE, SCALE, SCALE);
    });
    bitmaps.set(frame.key, crisp);
    while (bitmaps.size > LIMIT) bitmaps.delete(bitmaps.keys().next().value);
    return crisp;
  }

  // `gazeX` and `gazeY` run from -1 to 1: how far she looks each way.
  function draw(ctx, { x, y, width, height, gazeX = 0, gazeY = 0, ...look }) {
    const crisp = bitmapFor(picture({ ...look, gaze: { x: gazeX, y: gazeY } }));
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(crisp, x - width / 2, y - height / 2, width, height);
    ctx.restore();
  }

  // One entry per expression she has, as cells() options. Each means the same
  // through draw(): `pose` is the pose override, and a gaze is where the cursor is.
  const expression = (options) => ({
    state: 'idle',
    pose: null,
    blink: false,
    gaze: { x: 0, y: 0 },
    hobby: null,
    now: 1000,
    stateSince: 0,
    ...options,
  });
  const EXPRESSIONS = {
    idle: expression({ pose: 'idle' }),
    blink: expression({ pose: 'idle', blink: true }),
    'gaze-left': expression({ pose: 'idle', gaze: { x: -1, y: 0 } }),
    'gaze-right': expression({ pose: 'idle', gaze: { x: 1, y: 0 } }),
    'gaze-up': expression({ pose: 'idle', gaze: { x: 0, y: -1 } }),
    happy: expression({ state: 'done' }),
    'hello-surprised': expression({ state: 'hello', now: 100 }),
    'hello-hearts': expression({ state: 'hello', now: 400 }),
    sleepy: expression({ state: 'sleepy' }),
    offline: expression({ state: 'offline' }),
    error: expression({ state: 'error' }),
    squish: expression({ state: 'working', pose: 'squish' }),
    waiting: expression({ state: 'working', pose: 'waiting' }),
    'needs-you': expression({ state: 'needs-you' }),
    thinking: expression({ state: 'thinking' }),
    working: expression({ state: 'working' }),
  };

  const api = { cells, draw, EXPRESSIONS, COLS, ROWS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ButtercupPixelFace = api;
})(globalThis);
