// The website's scenery: the picture on her easel, big enough to stand in. Its
// hills, clouds, buttercups and moon are felt, with the stepped rim her hair has,
// and so are the palette and the picture frames further down the page.
import { createRequire } from 'node:module';

import { lerp, rng, smooth, tube, tubePath } from './lib/curves.mjs';
import { felt } from './lib/felt.mjs';
import { stepped } from './lib/pixels.mjs';
import { define, doc, fade, heartPath, n, stops } from './lib/svg.mjs';
import { brush } from './props/brush.mjs';
import { blob } from './props/palette.mjs';

const { CATALOG } = createRequire(import.meta.url)('../../overlay/catalog.cjs');

const TURN = Math.PI * 2;
const CELL = 8;
const ring = ([x, y, r], from = 0, to = TURN, count = 40) =>
  Array.from({ length: count + 1 }, (_, k) => lerp(from, to, k / count)).map((a) => [x + r * Math.cos(a), y + r * Math.sin(a)]);
const thing = (id, shadow, more = {}) => define(id, felt(id, { blur: 7, lift: 5, shadow, shadowAlpha: 0.42, rim: 0.22, seed: 11, margin: 0.12, ...more }));

// A stepped shape in felt, with a darker line just inside its edge.
let clips = 0;
function rimmed(d, { fill, line, filter, width = 2 }) {
  const id = `rim${(clips += 1)}`;
  return `<g filter="url(#${filter})"><path d="${d}" fill="${fill}"/></g><clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="none" stroke="${line}" stroke-width="${width * 2}" stroke-linejoin="round" clip-path="url(#${id})"/>`;
}

// ---------------------------------------------------------------- the hills
// One stretch of a hill that joins on to itself, `WIDE` across. Its ridge is a
// few waves (height, how many, where it starts), and it goes on past the view on
// three sides, so only the ridge has a rim.
const WIDE = 1600;
const HILLS = {
  far: { height: 232, top: 92, waves: [[34, 1, 0.4], [16, 3, 1.9]], seed: 5, tufts: 30, specks: 0, inks: { rim: '#8fcb97', line: '#79b985', from: '#d3f0cc', to: '#b5e0b0', blade: '#a3d5a2' } },
  near: { height: 268, top: 84, waves: [[30, 1, 3.5], [13, 2, 0.6], [6, 5, 2.2]], seed: 8, tufts: 46, specks: 34, inks: { rim: '#4c9b5d', line: '#377d48', from: '#a9e09c', to: '#7cc97c', blade: '#63b76b' } },
  night: { height: 268, top: 84, waves: [[30, 1, 1.2], [13, 2, 2.6], [6, 5, 0.2]], seed: 13, tufts: 46, specks: 20, inks: { rim: '#1f3a4a', line: '#142a38', from: '#3f6a68', to: '#2c4e56', blade: '#27464f', petal: '#c9b8f2', eye: '#f6d77a' } },
};
thing('hillFelt', '#2f7a4a', { blur: 12, lift: 9, shadowAlpha: 0.3, shineAlpha: 0.5, rim: 0.1, line: 0, margin: 0.02, lite: 0.06, dark: 0.05, grainInk: [0.2, 0.42, 0.2] });
export function hill(name) {
  const { height, top, waves, seed, tufts, specks, inks } = HILLS[name];
  const ridge = (x) => top + waves.reduce((sum, [high, count, start]) => sum + high * Math.sin((x / WIDE) * count * TURN + start), 0);
  const under = (drop) => {
    const pts = [];
    for (let x = -20 * CELL; x <= WIDE + 20 * CELL; x += CELL) pts.push([x, ridge(x) + drop]);
    return [...pts, [WIDE + 20 * CELL, height + 90], [-20 * CELL, height + 90]];
  };
  const r = rng(seed);
  const square = (x, y, w, h, ink) => `<rect x="${n(x)}" y="${n(y)}" width="${w}" height="${h}" fill="${ink}"/>`;
  const snap = (v) => Math.round(v / CELL) * CELL;
  // Grass that stands up from the ridge, and blades and little flowers below it.
  let grass = '';
  for (let k = 0; k < tufts; k += 1) {
    const x = snap(((k + r()) / tufts) * (WIDE - 8 * CELL)) + 2 * CELL;
    const y = ridge(x + CELL);
    const blades = [[-1.5, 1], [0, 2], [1.5, 1.5], [3, 0.8]].slice(r() > 0.5 ? 0 : 1);
    for (const [dx, high] of blades) {
      const up = Math.round((high + r()) * 2) * (CELL / 2);
      const lean = dx < 0 ? -CELL / 2 : dx > 1 ? CELL / 2 : 0;
      grass += square(x + dx * CELL, y - up, CELL / 2, up + 2 * CELL, inks.line) + (lean && up > CELL ? square(x + dx * CELL + lean, y - up - CELL / 2, CELL / 2, CELL, inks.line) : '');
    }
  }
  let marks = '';
  for (let k = 0; k < tufts * 2; k += 1) {
    const x = snap(r() * (WIDE - 6 * CELL)) + 2 * CELL;
    const y = snap(lerp(ridge(x) + 40, height - 12, r()));
    marks += square(x, y, CELL / 2, CELL, inks.blade) + square(x + CELL / 2, y + CELL / 2, CELL / 2, CELL, inks.blade) + square(x + CELL, y - CELL / 4, CELL / 2, CELL, inks.blade);
  }
  for (let k = 0; k < specks; k += 1) {
    const x = snap(((k + r()) / specks) * (WIDE - 6 * CELL)) + 2 * CELL;
    const y = snap(lerp(ridge(x) + 34, height - 20, r()));
    const petal = inks.petal ?? ['#ffd34f', '#ffffff', '#ffb3cf'][Math.floor(r() * 3)];
    const eye = inks.eye ?? (petal === '#ffd34f' ? '#f0a93a' : '#ffd34f');
    const s = CELL / 2;
    marks += square(x, y - s, s, s, petal) + square(x - s, y, s, s, petal) + square(x + s, y, s, s, petal) + square(x, y + s, s, s, petal) + square(x, y, s, s, eye);
  }
  define(`${name}Fill`, `<linearGradient id="${name}Fill" gradientUnits="userSpaceOnUse" x1="0" y1="${top - 30}" x2="0" y2="${height}">${stops('0 1', [inks.from, inks.to])}</linearGradient>`);
  const back = stepped([under(0)], { cell: CELL, round: 1 });
  const front = stepped([under(2 * CELL)], { cell: CELL, round: 1 });
  return {
    svg: doc(`<g shape-rendering="crispEdges">${grass}</g>${rimmed(back, { fill: inks.rim, line: inks.line, filter: 'hillFelt' })}<g filter="url(#hillFelt)"><path d="${front}" fill="url(#${name}Fill)"/></g><g shape-rendering="crispEdges">${marks}</g>`, { x: 0, y: 0, width: WIDE, height }),
    width: WIDE,
    height,
  };
}

// ---------------------------------------------------------------- the clouds
thing('cloudRim', '#7f9ad0', { blur: 6, lift: 5, shadowAlpha: 0.34, line: 0 });
thing('cloudFelt', '#8fa6da', { blur: 13, lift: 10, shadowAlpha: 0.4, shineAlpha: 0.9, line: 0, dark: 0.02, grainInk: [0.56, 0.6, 0.8] });
define('cloudFill', fade('cloudFill', '0 .6 1', ['#ffffff', '#fbf8ff', '#e9ecff']));
const CLOUDS = {
  big: [[92, 134, 50], [158, 132, 54], [162, 92, 62], [246, 82, 58], [318, 126, 56], [386, 144, 40], [236, 136, 62]],
  small: [[70, 86, 36], [122, 62, 44], [184, 74, 40], [232, 94, 28], [140, 92, 40]],
};
export function cloud(name) {
  const puffs = CLOUDS[name];
  const [width, height] = [Math.max(...puffs.map(([x, , r]) => x + r)) + 34, Math.max(...puffs.map(([, y, r]) => y + r)) + 26];
  const floor = Math.min(...puffs.filter(([, y, r]) => y + r > height - 70).map(([, y, r]) => y + r)) - 2;
  // Flat underneath, as clouds in a painting are.
  const flat = (points) => points.map(([x, y]) => [x, Math.min(y, floor)]);
  const rim = stepped(puffs.map((p) => flat(ring(p))), { cell: CELL, grow: 7, round: 1 });
  const body = puffs.map(([x, y, r]) => `<path d="${smooth(flat(ring([x, y, r - 3], 0, TURN, 24)).slice(0, -1), { closed: true })}"/>`).join('');
  return { svg: doc(`${rimmed(rim, { fill: '#cfdcf7', line: '#a7bde8', filter: 'cloudRim' })}<g filter="url(#cloudFelt)" fill="url(#cloudFill)">${body}</g>`, { x: 0, y: 0, width, height }), width, height };
}

// ---------------------------------------------------------------- the buttercups
thing('goldRim', '#8a4a10', { blur: 4, lift: 3, line: 0 });
thing('petalGold', '#c9781a', { blur: 6, lift: 4.6, shineAlpha: 0.75, dark: 0.03, grainInk: [0.7, 0.4, 0.1] });
thing('stemFelt', '#2a7038', { blur: 3.4, lift: 2.6, margin: 0.3 });
define('petalFill', fade('petalFill', '0 .5 1', ['#fff0a0', '#ffd84f', '#fbb930']));
define('petalBack', fade('petalBack', '0 1', ['#ffd24a', '#ee9f22']));
define('leafGreen', fade('leafGreen', '0 1', ['#b9ea8e', '#5fb65f']));
const PETAL = 'M0 2 C-27 -8 -36 -46 -17 -56 C-9 -60 -2 -56 0 -50 C2 -56 9 -60 17 -56 C36 -46 27 -8 0 2 Z';
const leaf = (x, y, turn, size) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})"><path d="M0 0 C-6 -10 -26 -12 -34 -30 C-26 -28 -22 -30 -20 -34 C-20 -48 -8 -56 0 -70 C8 -56 20 -48 20 -34 C22 -30 26 -28 34 -30 C26 -12 6 -10 0 0 Z" fill="url(#leafGreen)"/></g>`;
const FLOWERS = {
  // Open, from the front: `bloom` its middle, `turn` how it leans.
  open: { width: 190, height: 330, bloom: [98, 88], turn: -8, stem: [[98, 96], [92, 170], [100, 250], [96, 326]], leaves: [[95, 250, -58, 0.86], [98, 232, 52, 0.94], [96, 306, -34, 0.62]] },
  small: { width: 150, height: 236, bloom: [72, 70], turn: 14, size: 0.78, stem: [[72, 76], [80, 130], [74, 180], [78, 232]], leaves: [[78, 188, 56, 0.72], [76, 200, -52, 0.66]] },
  // From the side, the cup it is named for.
  cup: { width: 160, height: 300, bloom: [84, 84], turn: 8, side: true, stem: [[84, 100], [74, 160], [84, 230], [78, 296]], leaves: [[80, 236, -54, 0.78], [79, 222, 50, 0.84]] },
};
export function buttercup(name) {
  const { width, height, bloom: [x, y], turn, size = 1, side, stem, leaves } = FLOWERS[name];
  const limb = tube(stem, [4.6, 4.8, 5.2, 5.6], 8);
  const green = `<g filter="url(#stemFelt)"><path d="${tubePath(limb)}" fill="url(#leafGreen)"/>${leaves.map((one) => leaf(...one)).join('')}</g>`;
  const place = `translate(${x} ${y}) rotate(${turn}) scale(${size})`;
  const turned = (points) => {
    const [c, s] = [Math.cos((turn * TURN) / 360), Math.sin((turn * TURN) / 360)];
    return points.map(([px, py]) => [x + size * (px * c - py * s), y + size * (px * s + py * c)]);
  };
  const shine = 'M-15 -44 C-22 -36 -21 -26 -17 -18';
  let art;
  let shapes;
  if (side) {
    const wing = (flip) => `<g transform="scale(${flip} 1)"><path d="M0 34 C-34 34 -58 2 -52 -34 C-50 -46 -38 -46 -32 -36 C-22 -20 -8 6 0 34 Z" fill="url(#petalBack)"/></g>`;
    art = `<g filter="url(#petalGold)"><path d="M0 30 C-30 8 -30 -34 -14 -44 C-6 -48 6 -48 14 -44 C30 -34 30 8 0 30 Z" fill="url(#petalBack)"/></g><g filter="url(#petalGold)">${wing(1)}${wing(-1)}</g><g filter="url(#petalGold)"><path d="M0 36 C-32 32 -40 -4 -25 -24 C-17 -34 -6 -32 0 -24 C6 -32 17 -34 25 -24 C40 -4 32 32 0 36 Z" fill="url(#petalFill)"/></g><path d="M-20 -14 C-25 -4 -23 8 -17 16" fill="none" stroke="#fffbe0" stroke-width="5" stroke-linecap="round" opacity=".9"/><g filter="url(#stemFelt)"><path d="M-22 26 C-12 40 12 40 22 26 C14 50 -14 50 -22 26 Z" fill="url(#leafGreen)"/></g>`;
    shapes = [[-34, -14, 21], [34, -14, 21], [0, 4, 35], [0, -22, 24]].map((one) => turned(ring(one)));
  } else {
    const petals = (every, fill) => every.map((k) => `<g filter="url(#petalGold)"><g transform="rotate(${72 * k})"><path d="${PETAL}" fill="url(#${fill})"/></g></g><path transform="rotate(${72 * k})" d="${shine}" fill="none" stroke="#fffbe0" stroke-width="4.6" stroke-linecap="round" opacity=".85"/>`).join('');
    const dots = ring([0, 0, 15], 0, TURN, 11).slice(0, -1).map(([dx, dy]) => `<circle cx="${n(dx)}" cy="${n(dy)}" r="4"/>`).join('');
    art = `${petals([1, 3, 0, 2, 4], 'petalFill')}<g filter="url(#goldRim)"><g fill="#f0a02c">${dots}</g><circle r="10" fill="#d9d35a"/></g>`;
    shapes = Array.from({ length: 5 }, (_, k) => {
      const a = ((72 * k - 90) * TURN) / 360;
      return turned(ring([33 * Math.cos(a), 33 * Math.sin(a), 24]));
    }).concat([turned(ring([0, 0, 20]))]);
  }
  const rim = stepped(shapes, { cell: 6, grow: 4 * size, round: 1 });
  return { svg: doc(`${green}${rimmed(rim, { fill: '#c57a1c', line: '#8f5310', filter: 'goldRim' })}<g transform="${place}">${art}</g>`, { x: 0, y: 0, width, height }), width, height };
}

// ---------------------------------------------------------------- the moon
thing('moonFelt', '#b98524', { blur: 12, lift: 9, shineAlpha: 0.7, dark: 0.03, line: 0 });
define('moonFill', fade('moonFill', '0 1', ['#fff6cf', '#f8d777']));
export function moon() {
  const horns = 0.62;
  const outer = ring([110, 110, 82], horns, TURN - horns - 0.5, 60);
  const [a, b] = [outer.at(-1), outer[0]];
  const middle = [146, 92];
  const reach = Math.hypot(a[0] - middle[0], a[1] - middle[1]);
  const angle = ([x, y]) => Math.atan2(y - middle[1], x - middle[0]);
  const inner = ring([...middle, reach], angle(a) + TURN, angle(b), 50);
  const shape = [...outer, ...inner];
  const rim = stepped([shape], { cell: CELL, grow: 6, round: 1 });
  return { svg: doc(`${rimmed(rim, { fill: '#d9a441', line: '#a87620', filter: 'goldRim' })}<g filter="url(#moonFelt)"><path d="M${shape.map(([x, y]) => `${n(x)} ${n(y)}`).join(' L')} Z" fill="url(#moonFill)"/></g>`, { x: 0, y: 0, width: 220, height: 220 }), width: 220, height: 220 };
}

// ---------------------------------------------------------------- her palette
// The board without its paints: those are the buttons that lie on it, one for
// each theme, in the two colours the app shows it with. A brush stands in the one
// you pick.
thing('boardFelt', '#7a3f16', { blur: 14, lift: 11, shadowAlpha: 0.36, shineAlpha: 0.6, line: 0, grainInk: [0.5, 0.26, 0.1] });
define('boardWood', fade('boardWood', '0 .5 1', ['#fbe0b8', '#efc48e', '#dda468']));
function board() {
  const [width, height, scale] = [600, 540, 4.4];
  const at = `translate(300 268) scale(${scale})`;
  const heart = heartPath(0, 0, 122, 108);
  const hole = 'M-36 4 a11 9 -20 1 0 21 -7 a11 9 -20 1 0 -21 7 Z';
  return { svg: doc(`<g filter="url(#boardFelt)"><path transform="${at}" d="${heart} ${hole}" fill="url(#boardWood)" fill-rule="evenodd" stroke="none"/></g><g transform="${at}" fill="none" stroke="#b9793f" stroke-width="1" opacity=".34" stroke-linecap="round"><path d="M-52 -26 Q-20 -40 2 -26 T54 -28 M-50 -10 Q-44 -12 -40 -10 M-6 2 Q18 -10 52 -8 M-36 18 Q-8 10 10 18 T38 14 M-22 32 Q-2 26 20 32"/></g><path transform="${at}" d="${heart}" fill="none" stroke="#a9682f" stroke-width="1"/>`, { x: 0, y: 0, width, height }), width, height };
}
const brightness = (hex) => [0, 2, 4].reduce((sum, i) => sum + parseInt(hex.slice(1 + i, 3 + i), 16), 0);
const inks = ({ swatch }) => [...swatch].sort((a, b) => brightness(a) - brightness(b));
function dab(theme, k) {
  const [deep, light] = inks(theme);
  return { svg: doc(blob(60, 58, 42, deep, light, 3 + 2 * k), { x: 0, y: 0, width: 120, height: 116 }), width: 120, height: 116 };
}

function dipped(theme) {
  const [deep, light] = inks(theme);
  return { svg: doc(brush([84, 8], [22, 232], { paint: [light, deep], size: 2.2 }), { x: 0, y: 0, width: 110, height: 240 }), width: 110, height: 240 };
}

// ---------------------------------------------------------------- a frame
// For the screenshots: a felt frame, cut into nine by the page and stretched.
thing('frameFelt', '#7a3f16', { blur: 7, lift: 6, shadowAlpha: 0.4, shineAlpha: 0.7, line: 0.5, margin: 0.03, grainInk: [0.5, 0.26, 0.1] });
define('frameWood', fade('frameWood', '0 1', ['#f3cb95', '#d99c5e']));
function frame() {
  const [side, thick] = [320, 40];
  // A square with two steps cut from each corner, or with none.
  const square = (inset, step = 0) => {
    const [a, b] = [inset, side - inset];
    const corner = (x, y, dx, dy) => (step ? [[0, 2], [1, 2], [1, 1], [2, 1], [2, 0]] : [[0, 0]]).map(([i, j]) => [x + dx * i * step, y + dy * j * step]);
    const around = [corner(a, a, 1, 1), corner(b, a, -1, 1).reverse(), corner(b, b, -1, -1), corner(a, b, 1, -1).reverse()];
    return `M${around.flat().map((p) => p.join(' ')).join(' L')} Z`;
  };
  const wood = (outside, inside, fill) => `<g filter="url(#frameFelt)"><path d="${outside} ${inside}" fill="${fill}" fill-rule="evenodd"/></g>`;
  return {
    svg: doc(`${wood(square(0, 8), square(thick), '#a5662f')}${wood(square(8, 8), square(thick - 8), 'url(#frameWood)')}<path d="${square(1.5, 8)}" fill="none" stroke="#7b4519" stroke-width="3"/><path d="${square(thick - 1.5)}" fill="none" stroke="#7b4519" stroke-width="3"/>`, { x: 0, y: 0, width: side, height: side }),
    width: side,
    height: side,
  };
}

// Every piece, by its name.
export const scenery = () => ({
  'hill-far': hill('far'),
  'hill-near': hill('near'),
  'hill-night': hill('night'),
  'cloud-big': cloud('big'),
  'cloud-small': cloud('small'),
  'buttercup-open': buttercup('open'),
  'buttercup-small': buttercup('small'),
  'buttercup-cup': buttercup('cup'),
  moon: moon(),
  palette: board(),
  frame: frame(),
  ...Object.fromEntries(CATALOG.slots.find(({ id }) => id === 'theme').items.flatMap((theme, k) => [[`paint-${theme.id}`, dab(theme, k)], [`brush-${theme.id}`, dipped(theme)]])),
});
