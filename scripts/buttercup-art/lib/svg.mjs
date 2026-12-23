// The text of a drawing: numbers, paths, small shapes, and the SVG document
// around them. Each drawing is loaded as an image on its own, so each carries
// the filters and gradients it uses, and only those.

export const n = (v) => Number(v.toFixed(2));
// One decimal is a tenth of a unit, finer than a device pixel at her largest
// size; long curves use it, or her hair alone would be a megabyte.
const n1 = (v) => Number(v.toFixed(1));
export const pt = ([x, y]) => `${n1(x)} ${n1(y)}`;

// What a drawing shows: her figure is drawn round x = 256 with her soles on
// y = 625, and the view leaves room round it for her easel, a waving hand and
// the bun. overlay/characters/manifest.js gives the app this size, and every
// box there is measured from the view's corner.
export const VIEW = { x: -20, y: -50, width: 552, height: 690 };

// ---------------------------------------------------------------- definitions
// Filters, gradients, patterns and clips by id. A part registers its own once,
// and doc() puts in the ones a drawing refers to, and the ones those refer to.
const DEFS = new Map();
export function define(id, markup) {
  if (!markup.includes(`id="${id}"`)) throw new Error(`the definition of "${id}" does not carry its id`);
  if (DEFS.has(id) && DEFS.get(id) !== markup) throw new Error(`"${id}" is defined twice`);
  DEFS.set(id, markup);
  return id;
}
const refs = (text) => [...text.matchAll(/url\(#([\w-]+)\)/g)].map((m) => m[1]);

export function doc(body, view = VIEW) {
  const own = new Set([...body.matchAll(/ id="([\w-]+)"/g)].map((m) => m[1]));
  const used = new Set();
  const visit = (text) => {
    for (const id of refs(text)) {
      if (own.has(id) || used.has(id)) continue;
      if (!DEFS.has(id)) throw new Error(`nothing defines "${id}"`);
      used.add(id);
      visit(DEFS.get(id));
    }
  };
  visit(body);
  const defs = [...DEFS].filter(([id]) => used.has(id)).map(([, markup]) => markup).join('\n');
  const { x, y, width, height } = view;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${width} ${height}" width="${width}" height="${height}">${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>\n`;
}

// ---------------------------------------------------------------- gradients
// A gradient's stops: the offsets as written ('0 .55 1') and a colour for each.
export const stops = (offsets, colors) =>
  offsets.split(' ').map((offset, i) => `<stop offset="${offset}" stop-color="${colors[i]}"/>`).join('');
// Top to bottom, between two heights on the canvas.
export const fall = (id, y0, y1, offsets, colors) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y0}" x2="0" y2="${y1}">${stops(offsets, colors)}</linearGradient>`;
// Top to bottom over the shape's own box.
export const fade = (id, offsets, colors) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(offsets, colors)}</linearGradient>`;
export const blur = (id, s) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${s}"/></filter>`;

// ---------------------------------------------------------------- small shapes
// A closed path through the points, each corner rounded by up to r.
export function roundPoly(pts, r) {
  let d = '';
  const N = pts.length;
  for (let i = 0; i < N; i += 1) {
    const p0 = pts[(i + N - 1) % N];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % N];
    const l1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
    const l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
    const rr = Math.min(r, l1 / 2, l2 / 2);
    const a = [p1[0] + ((p0[0] - p1[0]) * rr) / l1, p1[1] + ((p0[1] - p1[1]) * rr) / l1];
    const b = [p1[0] + ((p2[0] - p1[0]) * rr) / l2, p1[1] + ((p2[1] - p1[1]) * rr) / l2];
    d += `${i ? 'L' : 'M'}${pt(a)} Q${pt(p1)} ${pt(b)} `;
  }
  return `${d}Z`;
}

// A star with its first tip up, or turned by `turn` (in radians). Between its
// tips it is `inner` as wide.
export function starPath(cx, cy, r, { turn = 0, inner = 0.46 } = {}) {
  const points = Array.from({ length: 10 }, (_, k) => {
    const [angle, far] = [(k * Math.PI) / 5 + turn, k % 2 ? r * inner : r];
    return `${n(cx + far * Math.sin(angle))} ${n(cy - far * Math.cos(angle))}`;
  });
  return `M${points.join(' L')} Z`;
}
// The same with a line round it, in gold unless it is given.
export const star = (cx, cy, r, { turn = 0, ink = '#ffd34f', edge = '#c98a1e', width = Math.max(0.8, r * 0.13) } = {}) =>
  `<path d="${starPath(cx, cy, r, { turn })}" fill="${ink}" stroke="${edge}" stroke-width="${n(width)}" stroke-linejoin="round"/>`;

export function heartPath(cx, cy, w, h) {
  const x = (u) => n(cx + u * w);
  const y = (v) => n(cy + v * h);
  return `M${x(0)} ${y(0.5)} C${x(-0.12)} ${y(0.37)} ${x(-0.5)} ${y(0.12)} ${x(-0.5)} ${y(-0.17)} C${x(-0.5)} ${y(-0.42)} ${x(-0.29)} ${y(-0.54)} ${x(-0.14)} ${y(-0.5)} C${x(-0.06)} ${y(-0.48)} ${x(0)} ${y(-0.41)} ${x(0)} ${y(-0.32)} C${x(0)} ${y(-0.41)} ${x(0.06)} ${y(-0.48)} ${x(0.14)} ${y(-0.5)} C${x(0.29)} ${y(-0.54)} ${x(0.5)} ${y(-0.42)} ${x(0.5)} ${y(-0.17)} C${x(0.5)} ${y(0.12)} ${x(0.12)} ${y(0.37)} ${x(0)} ${y(0.5)} Z`;
}
