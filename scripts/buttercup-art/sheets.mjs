// Pure description of each review sheet: which cells to draw and with what options.
// No Electron and no DOM here, so tests can run it in Node.

export const SHEET_NAMES = ['poses', 'outfits', 'effects', 'faces', 'sizes'];

// What draws her in each pose, as the app asks for it.
const POSE_STATE = {
  typingLeft: { state: 'working', category: 'editing' },
  typingRight: { state: 'working', category: 'editing' },
  happy: { state: 'done' },
  wave: { state: 'wave' },
  sleepy: { state: 'sleepy' },
  reading: { state: 'working', category: 'reading' },
  tea: { hobby: { id: 'tea' } },
  gardening: { hobby: { id: 'gardening' } },
  flustered: { state: 'error' },
  tapping: { state: 'needs-you' },
  squish: { state: 'working', category: 'compacting' },
  waiting: { state: 'working', category: 'editing' },
  thinking: { state: 'thinking' },
  celebrate: { state: 'done' },
};

const CELL = { width: 260, height: 325 };

function cell(buttercup, label, { width, height }, extra = {}) {
  return {
    label,
    width,
    height,
    options: {
      characterId: 'buttercup',
      look: { ...buttercup.defaultLook },
      state: 'idle',
      category: 'thinking',
      hobby: null,
      now: 1000,
      width,
      height,
      baseY: height - 8,
      compact: false,
      cursor: null,
      reducedMotion: true,
      thoughtBubbles: 'off',
      pending: 0,
      celebration: false,
      stateSince: 0,
      ...extra,
    },
  };
}

const posed = (pose) => ({ ...POSE_STATE[pose], poseOverride: pose });
const wearing = (buttercup, outfit) => ({ look: { ...buttercup.defaultLook, outfit } });
const outfitsOf = (buttercup) => Object.keys(buttercup.wardrobe);

// A square of her drawings (a centre and a side, in their pixels) that fills
// the cell. She is drawn whole at the size that takes, and the page shifts
// `view` into the cell.
function closeUp(buttercup, label, side, square, extra = {}) {
  const scale = side / square.side;
  const [width, height] = [buttercup.size.width * scale, buttercup.size.height * scale];
  // draw() leaves 4% of the height it is given above her.
  const out = cell(buttercup, label, { width: side, height: side }, { ...extra, width, height: height / 0.96, baseY: height });
  out.view = { x: (square.x - square.side / 2) * scale, y: (square.y - square.side / 2) * scale };
  return out;
}

const headSquare = ({ headBox: { x, y, width, height } }) => ({ x, y, side: Math.max(width, height) });

function faceCell(buttercup, label, { state = 'idle', pose = null, blink = false, gaze = { x: 0, y: 0 }, hobby = null, now = 1000, stateSince = 0 }) {
  const extra = { state, poseOverride: pose, hobby, now, stateSince };
  // draw() blinks while now % 4300 < 115, unless motion is reduced.
  if (blink) Object.assign(extra, { reducedMotion: false, now: 4300 * 10 + 10 });
  const out = closeUp(buttercup, label, 230, headSquare(buttercup), extra);
  // draw() takes her gaze from the cursor: park it well off to that side of her face.
  if (gaze.x || gaze.y) {
    const scale = out.options.width / buttercup.size.width;
    out.options.cursor = { x: buttercup.face.x * scale + gaze.x * 300, y: buttercup.face.y * scale + gaze.y * 300 };
  }
  return out;
}

export function sheetCells(name, options) {
  // Manifest arrays may come from another realm (a vm context in tests): hand back plain arrays.
  return Array.from(buildCells(name, options));
}

// `pose` dresses every outfit on the outfits sheet over that pose instead of idle.
function buildCells(name, { manifest, expressions = {}, pose = null }) {
  const buttercup = manifest.characters.find((c) => c.id === 'buttercup');
  if (pose && !buttercup.supportedPoses.includes(pose)) {
    throw new Error(`Unknown pose "${pose}". Choose one of: ${buttercup.supportedPoses.join(', ')}`);
  }
  switch (name) {
    case 'poses':
      return outfitsOf(buttercup).flatMap((outfit) => Array.from(buttercup.supportedPoses, (one) => (
        cell(buttercup, `${outfit} ${one}`, CELL, { ...posed(one), ...wearing(buttercup, outfit) }))));
    case 'outfits':
      return outfitsOf(buttercup).map((outfit) => cell(buttercup, outfit, CELL, { ...(pose ? posed(pose) : {}), ...wearing(buttercup, outfit) }));
    case 'effects':
      return outfitsOf(buttercup).flatMap((outfit) => [
        ['needs you', posed('tapping')],
        ['3 pending', { pending: 3 }],
        ['error', posed('flustered')],
        ['done', posed('happy')],
        ['wave', posed('wave')],
        ['compacting', posed('squish')],
        ['waiting', posed('waiting')],
        ['celebrate', { ...posed('celebrate'), celebration: true, reducedMotion: false }],
        ['thought bubble', { ...posed('thinking'), thoughtBubbles: 'words' }],
        ['offline', { state: 'offline' }],
      ].map(([label, extra]) => cell(buttercup, `${outfit} ${label}`, { width: 380, height: 540 }, { ...wearing(buttercup, outfit), ...extra })));
    case 'faces':
      return Object.entries(expressions).map(([label, expression]) => faceCell(buttercup, label, expression));
    case 'sizes':
      return outfitsOf(buttercup).flatMap((outfit) => [
        cell(buttercup, `${outfit} compact`, { width: 234, height: 300 }, { ...wearing(buttercup, outfit), compact: true, baseY: 300 - 24 }),
        cell(buttercup, `${outfit} overlay`, { width: 380, height: 650 }, { ...wearing(buttercup, outfit), baseY: 650 - 44 }),
        cell(buttercup, `${outfit} largest`, { width: 665, height: 1138 }, { ...wearing(buttercup, outfit), baseY: 1138 - 44 }),
      ]);
    default:
      throw new Error(`Unknown sheet "${name}". Choose one of: ${SHEET_NAMES.join(', ')}`);
  }
}

// Her app icon: her head and her bun, in a pose that keeps her hands out of it.
export function iconCell(manifest) {
  const buttercup = manifest.characters.find((c) => c.id === 'buttercup');
  return closeUp(buttercup, 'icon', 512, { x: buttercup.headBox.x, y: 212, side: 372 }, { poseOverride: 'happy' });
}

// What the website shows her do.
const SITE_POSES = ['idle', 'wave', 'thinking', 'reading', 'typingLeft', 'typingRight', 'tapping', 'flustered', 'squish', 'happy', 'celebrate', 'tea', 'gardening', 'sleepy'];

// Her pictures on the website, each with its file in docs/. Every one is drawn
// in all of her outfits, because a visitor can change what she wears.
export function siteCells(manifest) {
  const buttercup = manifest.characters.find((c) => c.id === 'buttercup');
  // As the app shows them: one request waiting, and all of the confetti.
  const extra = { tapping: { pending: 1 }, celebrate: { celebration: true, reducedMotion: false } };
  const size = { width: 880, height: 1100 };
  return outfitsOf(buttercup).flatMap((outfit) => {
    const drawn = (pose, more) => ({
      ...cell(buttercup, `${outfit} ${pose}`, size, { ...posed(pose), ...wearing(buttercup, outfit), ...extra[pose] }),
      file: `poses/${outfit}/${pose}.webp`,
      ...more,
    });
    // Her eyes closed, to lay over any picture she looks out of.
    const { x, y, width } = buttercup.face;
    const scale = size.width / buttercup.size.width;
    const top = size.height * 0.04;
    const eyes = { x: (x - width / 2) * scale, y: top + (y - 49) * scale, width: width * scale, height: 75 * scale };
    const blink = { file: `poses/${outfit}/blink.webp`, blink: true, crop: Object.fromEntries(Object.entries(eyes).map(([k, v]) => [k, Math.round(v)])) };
    return [...SITE_POSES.map((pose) => drawn(pose)), drawn('idle', blink)];
  });
}

// The frame-cost probe cell: her at the overlay size times the window scale, with real motion.
export function perfCell(manifest, { scale = 1, outfit = null } = {}) {
  const buttercup = manifest.characters.find((c) => c.id === 'buttercup');
  const width = Math.round(380 * scale);
  const height = Math.round(650 * scale);
  return cell(buttercup, `perf x${scale}`, { width, height }, { ...wearing(buttercup, outfit || buttercup.defaultLook.outfit), baseY: height - 44, reducedMotion: false });
}
