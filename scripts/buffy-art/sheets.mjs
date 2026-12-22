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

function cell(buffy, label, { width, height }, extra = {}) {
  return {
    label,
    width,
    height,
    options: {
      characterId: 'buffy',
      look: { ...buffy.defaultLook },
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
const wearing = (buffy, outfit) => ({ look: { ...buffy.defaultLook, outfit } });
const outfitsOf = (buffy) => Object.keys(buffy.wardrobe);

// A square of her drawings (a centre and a side, in their pixels) that fills
// the cell. She is drawn whole at the size that takes, and the page shifts
// `view` into the cell.
function closeUp(buffy, label, side, square, extra = {}) {
  const scale = side / square.side;
  const [width, height] = [buffy.size.width * scale, buffy.size.height * scale];
  // draw() leaves 4% of the height it is given above her.
  const out = cell(buffy, label, { width: side, height: side }, { ...extra, width, height: height / 0.96, baseY: height });
  out.view = { x: (square.x - square.side / 2) * scale, y: (square.y - square.side / 2) * scale };
  return out;
}

const headSquare = ({ headBox: { x, y, width, height } }) => ({ x, y, side: Math.max(width, height) });

function faceCell(buffy, label, { state = 'idle', pose = null, blink = false, gaze = { x: 0, y: 0 }, hobby = null, now = 1000, stateSince = 0 }) {
  const extra = { state, poseOverride: pose, hobby, now, stateSince };
  // draw() blinks while now % 4300 < 115, unless motion is reduced.
  if (blink) Object.assign(extra, { reducedMotion: false, now: 4300 * 10 + 10 });
  const out = closeUp(buffy, label, 230, headSquare(buffy), extra);
  // draw() takes her gaze from the cursor: park it well off to that side of her face.
  if (gaze.x || gaze.y) {
    const scale = out.options.width / buffy.size.width;
    out.options.cursor = { x: buffy.face.x * scale + gaze.x * 300, y: buffy.face.y * scale + gaze.y * 300 };
  }
  return out;
}

export function sheetCells(name, options) {
  // Manifest arrays may come from another realm (a vm context in tests): hand back plain arrays.
  return Array.from(buildCells(name, options));
}

// `pose` dresses every outfit on the outfits sheet over that pose instead of idle.
function buildCells(name, { manifest, expressions = {}, pose = null }) {
  const buffy = manifest.characters.find((c) => c.id === 'buffy');
  if (pose && !buffy.supportedPoses.includes(pose)) {
    throw new Error(`Unknown pose "${pose}". Choose one of: ${buffy.supportedPoses.join(', ')}`);
  }
  switch (name) {
    case 'poses':
      return outfitsOf(buffy).flatMap((outfit) => Array.from(buffy.supportedPoses, (one) => (
        cell(buffy, `${outfit} ${one}`, CELL, { ...posed(one), ...wearing(buffy, outfit) }))));
    case 'outfits':
      return outfitsOf(buffy).map((outfit) => cell(buffy, outfit, CELL, { ...(pose ? posed(pose) : {}), ...wearing(buffy, outfit) }));
    case 'effects':
      return outfitsOf(buffy).flatMap((outfit) => [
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
      ].map(([label, extra]) => cell(buffy, `${outfit} ${label}`, { width: 380, height: 540 }, { ...wearing(buffy, outfit), ...extra })));
    case 'faces':
      return Object.entries(expressions).map(([label, expression]) => faceCell(buffy, label, expression));
    case 'sizes':
      return outfitsOf(buffy).flatMap((outfit) => [
        cell(buffy, `${outfit} compact`, { width: 234, height: 300 }, { ...wearing(buffy, outfit), compact: true, baseY: 300 - 24 }),
        cell(buffy, `${outfit} overlay`, { width: 380, height: 650 }, { ...wearing(buffy, outfit), baseY: 650 - 44 }),
        cell(buffy, `${outfit} largest`, { width: 665, height: 1138 }, { ...wearing(buffy, outfit), baseY: 1138 - 44 }),
      ]);
    default:
      throw new Error(`Unknown sheet "${name}". Choose one of: ${SHEET_NAMES.join(', ')}`);
  }
}

// Her app icon: her head and her bun, in a pose that keeps her hands out of it.
export function iconCell(manifest) {
  const buffy = manifest.characters.find((c) => c.id === 'buffy');
  return closeUp(buffy, 'icon', 512, { x: buffy.headBox.x, y: 212, side: 372 }, { poseOverride: 'happy' });
}

// What the website shows her do.
const SITE_POSES = ['idle', 'wave', 'thinking', 'reading', 'typingLeft', 'typingRight', 'tapping', 'flustered', 'squish', 'happy', 'celebrate', 'tea', 'gardening', 'sleepy'];

// Her pictures on the website, each with its file in docs/. Every one is drawn
// in both outfits, because a visitor can change what she wears.
export function siteCells(manifest) {
  const buffy = manifest.characters.find((c) => c.id === 'buffy');
  // As the app shows them: one request waiting, and all of the confetti.
  const extra = { tapping: { pending: 1 }, celebrate: { celebration: true, reducedMotion: false } };
  const size = { width: 880, height: 1100 };
  return outfitsOf(buffy).flatMap((outfit) => {
    const drawn = (pose, more) => ({
      ...cell(buffy, `${outfit} ${pose}`, size, { ...posed(pose), ...wearing(buffy, outfit), ...extra[pose] }),
      file: `poses/${outfit}/${pose}.webp`,
      ...more,
    });
    // Her eyes closed, to lay over any picture she looks out of.
    const { x, y, width } = buffy.face;
    const scale = size.width / buffy.size.width;
    const top = size.height * 0.04;
    const eyes = { x: (x - width / 2) * scale, y: top + (y - 49) * scale, width: width * scale, height: 75 * scale };
    const blink = { file: `poses/${outfit}/blink.webp`, blink: true, crop: Object.fromEntries(Object.entries(eyes).map(([k, v]) => [k, Math.round(v)])) };
    return [...SITE_POSES.map((pose) => drawn(pose)), drawn('idle', blink)];
  });
}

// The frame-cost probe cell: her at the overlay size times the window scale, with real motion.
export function perfCell(manifest, { scale = 1, outfit = null } = {}) {
  const buffy = manifest.characters.find((c) => c.id === 'buffy');
  const width = Math.round(380 * scale);
  const height = Math.round(650 * scale);
  return cell(buffy, `perf x${scale}`, { width, height }, { ...wearing(buffy, outfit || buffy.defaultLook.outfit), baseY: height - 44, reducedMotion: false });
}
