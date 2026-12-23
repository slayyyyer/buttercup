// Her arms and hands. An arm is a tube from her shoulder, round her elbow, to
// her wrist; what she wears says how its sleeve looks. "Right" and "left" are
// hers, so her right arm is at the left of the picture.
import { band, mix, smooth, thin, tube, tubePath } from '../lib/curves.mjs';
import { n, pt } from '../lib/svg.mjs';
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

// The start of an arm, up to a share of its length, for a sleeve that ends
// there. Its elbow is halfway, and belongs to a sleeve that goes past it.
export function upTo(arm, share) {
  const end = Math.round((arm.A.length - 1) * share) + 1;
  return { ...arm, A: arm.A.slice(0, end), B: arm.B.slice(0, end), joint: share > 0.5 ? arm.joint : null };
}
// A puffed sleeve: the same, standing off her arm by up to `grow` on the way.
export function puffed(arm, share, grow) {
  const { A, B } = upTo(arm, share);
  const off = (P, Q) => P.map(([x, y], i) => {
    const by = grow * Math.sin(Math.PI * (0.08 + 0.92 * (i / (P.length - 1)))) ** 0.6;
    const L = Math.hypot(x - Q[i][0], y - Q[i][1]) || 1;
    return [x + ((x - Q[i][0]) * by) / L, y + ((y - Q[i][1]) * by) / L];
  });
  return { A: off(A, B), B: off(B, A) };
}
// An arm that goes on past her wrist, so that no gap shows before her hand.
export function longer(arm, by) {
  const { elbow, wrist } = arm;
  const L = Math.hypot(wrist[0] - elbow[0], wrist[1] - elbow[1]);
  const [A, B] = [arm.A, arm.B].map((edge) => [...edge.slice(0, -1), edge.at(-1).map((v, k) => v + (by * (wrist[k] - elbow[k])) / L)]);
  return { ...arm, A, B };
}
// Her arm itself: a little slimmer than a sleeve round it, and into her hand.
const SLIMMER = 3.4;
export function bare(arm) {
  const [A, B] = band(longer(arm, 12), 0, 1, -SLIMMER);
  return { ...arm, A, B, joint: arm.joint && [arm.joint[0], arm.joint[1], arm.joint[2] - SLIMMER] };
}
export const skinned = (d) => `<g filter="url(#handFelt)"><path d="${d}" fill="url(#skinBody)"/></g>`;

// Whether her forearm is folded back over her upper arm, less than 40° from it.
const folded = ({ from, elbow, wrist }) => {
  const [up, down] = [from, wrist].map(([x, y]) => Math.atan2(y - elbow[1], x - elbow[0]));
  return Math.cos(up - down) > Math.cos((40 * Math.PI) / 180);
};
// Her bare arm in a short sleeve. A forearm that is folded back passes in front
// of the sleeve, so the two halves of that arm are drawn one by one.
export function shortSleeve(arm, sleeve) {
  const hers = bare(arm);
  if (!folded(arm)) return `${skinned(tubePath(hers))}${sleeve}`;
  const { joint } = hers;
  const forearm = Math.round((arm.A.length - 1) * 0.6);
  return `${skinned(tubePath({ ...upTo(hers, 0.4), joint }))}${sleeve}${skinned(tubePath({ ...hers, A: hers.A.slice(forearm), B: hers.B.slice(forearm) }))}`;
}

// A point on an arm, by a share of its length and a share of its width.
export function onArm(arm, along, over) {
  const i = Math.round((arm.A.length - 1) * along);
  return mix(arm.A[i], arm.B[i], over);
}
// A line across an arm, from one share of its width to another, that sags a
// little towards her hand: a cord round it, or a fold in its sleeve.
export const across = (arm, along, [from, to], sag = 0.05) =>
  `M${pt(onArm(arm, along, from))} Q${pt(onArm(arm, along + sag, (from + to) / 2))} ${pt(onArm(arm, along, to))}`;

// Lines along an arm, from one share of its length to another, each at its own
// share of the width: folds in a puffed sleeve, or the veins of a petal.
export const lengthwise = (arm, [from, to], shares) =>
  shares.map((over) => smooth([from, (from + to) / 2, to].map((along) => onArm(arm, along, over)))).join(' ');
// A line across an arm as `count` points, for beads on a string round it.
export function beads(arm, along, count) {
  const [i, SAG] = [Math.round((arm.A.length - 1) * along), 2.6];
  const [p, q, ahead] = [arm.A[i], arm.B[i], arm.A[Math.min(i + 3, arm.A.length - 1)]];
  const [dx, dy] = [ahead[0] - p[0], ahead[1] - p[1]];
  const L = Math.hypot(dx, dy) || 1;
  return Array.from({ length: count }, (_, k) => {
    const [x, y] = mix(p, q, k / (count - 1));
    const sag = SAG * Math.sin((Math.PI * k) / (count - 1));
    return [n(x + (dx * sag) / L), n(y + (dy * sag) / L)];
  });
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
// turned and set down. A mirrored one is the other hand. A `glove` has a piece
// for each way she holds her hand (see lace.mjs), and lies over it.
const place = ([x, y], turn, mirror) => `translate(${n(x)} ${n(y)}) rotate(${turn})${mirror ? ' scale(-1 1)' : ''}`;
const hand = (at, turn, mirror, art, glove) => {
  const set = (drawing) => `<g transform="${place(at, turn, mirror)}">${drawing}</g>`;
  return `<g filter="url(#handFelt)">${set(art)}</g>${glove ? set(glove) : ''}`;
};
const skin = 'fill="url(#skinHand)"';
const nail = (x, y, rx, ry) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${rx}" ry="${ry}" fill="${SKIN.nail}"/>`;

// Closed round something: the palm goes behind it, the fingers in front.
export function grip(at, turn, { mirror = false, glove = null } = {}) {
  const finger = (y, w) => `<rect x="-13" y="${y}" width="${w}" height="8.6" rx="4.3" ${skin}/>${nail(w - 17, y + 4.2, 2.7, 2.3)}`;
  return {
    palm: hand(at, turn, mirror, `<rect x="-15" y="-15" width="28" height="31" rx="13" ${skin}/>`, glove?.palm),
    fingers: hand(at, turn, mirror, `${finger(-13.5, 24)}${finger(-5.4, 25.5)}${finger(2.8, 24)}`, glove?.fingers),
  };
}

// A finger: a capsule from its knuckle, leaning by `lean`.
const finger = (x, y, lean, length, width = 8.6, painted = true) =>
  `<g transform="translate(${x} ${y}) rotate(${lean})"><rect x="${-width / 2}" y="${-length}" width="${width}" height="${length + 6}" rx="${width / 2}" ${skin}/>${painted ? nail(0, 4.6 - length, 2.5, 3) : ''}</g>`;
const crease = (d) => `<path d="${d}" fill="none" stroke="${SKIN.crease}" stroke-width="1.5" stroke-linecap="round" opacity=".75"/>`;

// Open, palm towards you, fingers spread: a wave.
export const openHand = (at, turn, { mirror = false, glove = null } = {}) => hand(at, turn, mirror, `${finger(-12, 3, -58, 17, 9, false)}
${finger(-9.6, -8, -22, 17, 8.6, false)}${finger(-3.6, -11, -7, 21, 8.6, false)}${finger(3.6, -11, 7, 20, 8.6, false)}${finger(9.8, -8, 21, 16, 8.2, false)}
<rect x="-14.5" y="-14" width="29" height="31" rx="12.5" ${skin}/>${crease('M-7 -1 Q0 4 8 -2 M-8 5 Q-3 9 -2 13')}`, glove?.open);

// Laid flat with the fingers together, their backs towards you: on her cheek,
// or round something she hugs.
export const flatHand = (at, turn, { mirror = false, glove = null } = {}) => hand(at, turn, mirror, `${finger(-12.5, 6, -42, 15, 8.6)}
${finger(-9.8, -8, -5, 15)}${finger(-3.4, -10, -2, 18.5)}${finger(3.2, -10, 2, 17.5)}${finger(9.4, -8, 6, 13, 8)}
<rect x="-14" y="-13" width="28" height="29" rx="11.5" ${skin}/>${crease('M-6.6 -9 L-7 -19 M-0.2 -11 L-0.1 -23 M6.2 -10 L6.9 -20')}`, glove?.flat);

// A fist with one finger up: a tap on the glass, or a thought.
export const pointing = (at, turn, { mirror = false, glove = null } = {}) => hand(at, turn, mirror, `${finger(-6.5, -7, -3, 24, 9.4)}
<rect x="-14" y="-12" width="28" height="29" rx="11.5" ${skin}/><rect x="-2" y="-14.5" width="16" height="9" rx="4.5" ${skin}/><rect x="-3" y="-6.6" width="18" height="9" rx="4.5" ${skin}/><rect x="-2" y="1.2" width="16.5" height="8.6" rx="4.3" ${skin}/>
<g transform="translate(-9 8) rotate(58)"><rect x="-4.4" y="-15" width="8.8" height="20" rx="4.4" ${skin}/>${nail(0, -10.6, 2.6, 2.9)}</g>`, glove?.point);
