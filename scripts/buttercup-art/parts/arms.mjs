// Her arms and hands. An arm is a tube from her shoulder, round her elbow, to
// her wrist; what she wears says how its sleeve looks. "Right" and "left" are
// hers, so her right arm is at the left of the picture.
import { band, mix, smooth, thin, tube } from '../lib/curves.mjs';
import { n } from '../lib/svg.mjs';
import { SKIN } from './skin.mjs';

// An arm in front of her clothes starts a little further out, so its shoulder
// sits on the seam and not on her collar.
const SHOULDER = { right: [214, 362], left: [298, 362] };
const IN_FRONT = { right: [205, 366], left: [307, 366] };
// Half its width at the shoulder, on to the elbow, and down to the wrist.
const HALF = [18, 20, 21, 20, 18, 15];

export function arm(side, elbow, wrist, { front = false, half = HALF } = {}) {
  const from = (front ? IN_FRONT : SHOULDER)[side];
  const line = [from, mix(from, elbow, 0.5), mix(from, elbow, 0.86), mix(elbow, wrist, 0.16), mix(elbow, wrist, 0.55), wrist];
  return along(line, half, { from, elbow, wrist, joint: [...mix(line[2], line[3], 0.5), 20.5] });
}
// The same, along a line of its own. A tight bend needs many points, or the
// curve through them overshoots at the elbow.
export const along = (line, half, joints) => ({ ...tube(line, half, 12), ...joints });
// A hand's middle, just past the cuff, and the turn that lines it up with the
// forearm.
export function handOf({ elbow, wrist }, reach = 14) {
  const [dx, dy] = [wrist[0] - elbow[0], wrist[1] - elbow[1]];
  const L = Math.hypot(dx, dy);
  return { at: [wrist[0] + (dx * reach) / L, wrist[1] + (dy * reach) / L], turn: n((Math.atan2(dy, dx) * 180) / Math.PI + 90) };
}

// Two soft folds in the crook of an arm, fanning out across the elbow.
export function creases({ from, elbow, wrist }) {
  const unit = ([x, y]) => { const L = Math.hypot(x, y) || 1; return [x / L, y / L]; };
  const [u, w] = [from, wrist].map((p) => unit([p[0] - elbow[0], p[1] - elbow[1]]));
  const [ix, iy] = unit([u[0] + w[0], u[1] + w[1]]);
  const at = (deep, wide) => [elbow[0] + ix * deep - iy * wide, elbow[1] + iy * deep + ix * wide];
  return [-1, 1].map((side) => {
    const [a, b, c] = [at(13, side * 3), at(5, side * 5.5), at(-3, side * 11)];
    return `M${n(a[0])} ${n(a[1])} Q${n(b[0])} ${n(b[1])} ${n(c[0])} ${n(c[1])}`;
  }).join(' ');
}
// The cuff at the end of a sleeve: its two edges, and the ribs that run along it.
export function cuffOf(sleeve) {
  const edges = band(sleeve, 0.82, 1, 1.5);
  const ribs = Array.from({ length: 6 }, (_, k) => smooth(thin(edges[0].map((p, i) => mix(p, edges[1][i], (k + 1) / 7)), 3))).join(' ');
  return { edges, ribs };
}

// ---------------------------------------------------------------- hands
// Each is drawn round the middle of its palm with the wrist below it, then
// turned and set down. A mirrored one is the other hand.
const place = ([x, y], turn, mirror) => `translate(${n(x)} ${n(y)}) rotate(${turn})${mirror ? ' scale(-1 1)' : ''}`;
const hand = (at, turn, mirror, art) => `<g filter="url(#handFelt)"><g transform="${place(at, turn, mirror)}">${art}</g></g>`;
const skin = 'fill="url(#skinHand)"';
const nail = (x, y, rx, ry) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${rx}" ry="${ry}" fill="${SKIN.nail}"/>`;

// Closed round something: the palm goes behind it, the fingers in front.
export function grip(at, turn, { mirror = false } = {}) {
  const finger = (y, w) => `<rect x="-13" y="${y}" width="${w}" height="8.6" rx="4.3" ${skin}/>${nail(w - 17, y + 4.2, 2.7, 2.3)}`;
  return {
    palm: hand(at, turn, mirror, `<rect x="-15" y="-15" width="28" height="31" rx="13" ${skin}/>`),
    fingers: hand(at, turn, mirror, `${finger(-13.5, 24)}${finger(-5.4, 25.5)}${finger(2.8, 24)}`),
  };
}

// A finger: a capsule from its knuckle, leaning by `lean`.
const finger = (x, y, lean, length, width = 8.6, painted = true) =>
  `<g transform="translate(${x} ${y}) rotate(${lean})"><rect x="${-width / 2}" y="${-length}" width="${width}" height="${length + 6}" rx="${width / 2}" ${skin}/>${painted ? nail(0, 4.6 - length, 2.5, 3) : ''}</g>`;
const crease = (d) => `<path d="${d}" fill="none" stroke="${SKIN.crease}" stroke-width="1.5" stroke-linecap="round" opacity=".75"/>`;

// Open, palm towards you, fingers spread: a wave.
export const openHand = (at, turn, { mirror = false } = {}) => hand(at, turn, mirror, `${finger(-12, 3, -58, 17, 9, false)}
${finger(-9.6, -8, -22, 17, 8.6, false)}${finger(-3.6, -11, -7, 21, 8.6, false)}${finger(3.6, -11, 7, 20, 8.6, false)}${finger(9.8, -8, 21, 16, 8.2, false)}
<rect x="-14.5" y="-14" width="29" height="31" rx="12.5" ${skin}/>${crease('M-7 -1 Q0 4 8 -2 M-8 5 Q-3 9 -2 13')}`);

// Laid flat with the fingers together, their backs towards you: on her cheek,
// or round something she hugs.
export const flatHand = (at, turn, { mirror = false } = {}) => hand(at, turn, mirror, `${finger(-12.5, 6, -42, 15, 8.6)}
${finger(-9.8, -8, -5, 15)}${finger(-3.4, -10, -2, 18.5)}${finger(3.2, -10, 2, 17.5)}${finger(9.4, -8, 6, 13, 8)}
<rect x="-14" y="-13" width="28" height="29" rx="11.5" ${skin}/>${crease('M-6.6 -9 L-7 -19 M-0.2 -11 L-0.1 -23 M6.2 -10 L6.9 -20')}`);

// A fist with one finger up: a tap on the glass, or a thought.
export const pointing = (at, turn, { mirror = false } = {}) => hand(at, turn, mirror, `${finger(-6.5, -7, -3, 24, 9.4)}
<rect x="-14" y="-12" width="28" height="29" rx="11.5" ${skin}/><rect x="-2" y="-14.5" width="16" height="9" rx="4.5" ${skin}/><rect x="-3" y="-6.6" width="18" height="9" rx="4.5" ${skin}/><rect x="-2" y="1.2" width="16.5" height="8.6" rx="4.3" ${skin}/>
<g transform="translate(-9 8) rotate(58)"><rect x="-4.4" y="-15" width="8.8" height="20" rx="4.4" ${skin}/>${nail(0, -10.6, 2.6, 2.9)}</g>`);
