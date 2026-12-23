// Her hair in one thick braid over her right shoulder, and a strand that got
// away by her other ear. It gives back, behind and front, as in hair.mjs.
import { felt } from '../lib/felt.mjs';
import { lerp, sample, smooth, strands, thin } from '../lib/curves.mjs';
import { define } from '../lib/svg.mjs';
import { stepped } from '../lib/pixels.mjs';
import { HAIR, dark, dense, drawLock, fill, loop, portion, rimArt } from './hair.mjs';

define('bowFelt', felt('bowFelt', { blur: 3.4, lift: 2.6, shadow: '#6d1238', shadowAlpha: 0.5, shineAlpha: 0.5, rim: 0.24, seed: 41, lite: 0.05, dark: 0.04, margin: 0.3 }));

// What is swept off her face on her right and on her left, by its inner and its
// outer edge.
const RIGHT = [
  dense([[300, 92], [268, 99], [234, 114], [204, 142], [184, 178], [175, 214], [170, 244], [160, 272]]),
  dense([[288, 34], [226, 32], [168, 58], [134, 112], [127, 168], [128, 212], [136, 248], [154, 274]]),
];
const LEFT = [
  dense([[298, 92], [317, 104], [330, 126], [337, 152], [342, 178], [350, 200], [362, 216]]),
  dense([[288, 34], [337, 38], [372, 70], [388, 118], [391, 160], [386, 196], [370, 222]]),
];
// What is gathered behind her neck, towards the braid.
const NAPE = [
  dense([[382, 150], [374, 214], [332, 262], [262, 282], [180, 280]]),
  dense([[330, 150], [330, 200], [306, 238], [258, 252], [180, 250]]),
];
const LOOSE = [
  dense([[352, 206], [357, 236], [350, 266], [357, 294], [352, 320], [361, 342]]),
  dense([[361, 208], [370, 238], [364, 266], [370, 294], [363, 322], [361, 342]]),
];

// A braid along a line: lobes in turn from its left and its right, each under
// the next. `widths` are half of its own, where it starts and where it ends.
const REACH = 0.92;
export function plait(line, { count, widths, seed }) {
  const at = (t) => line[Math.max(0, Math.min(line.length - 1, Math.round(t * (line.length - 1))))];
  // A point `side` away from the line, at a share of its length.
  const off = (t, side) => {
    const [p, a, b] = [at(t), at(t - 0.04), at(t + 0.04)];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] - (side * (b[1] - a[1])) / L, p[1] + (side * (b[0] - a[0])) / L];
  };
  return Array.from({ length: count }, (_, k) => {
    const side = k % 2 ? 1 : -1;
    const step = REACH / count;
    const t = k * step;
    const w = lerp(...widths, k / (count - 1));
    const [start, end] = [off(t - step * 0.4, side * w * 0.35), off(t + step * 2.1, -side * w * 0.45)];
    const outer = dense([start, off(t + step * 0.35, side * w * 1.02), off(t + step * 1.2, side * w * 0.86), end]);
    const inner = dense([start, off(t + step * 0.3, -side * w * 0.2), off(t + step, -side * w * 0.42), end]);
    return { edges: side < 0 ? [outer, inner] : [inner, outer], seed: seed + k * 2, fill: k % 2 ? 'hairFill' : 'hairFillB' };
  });
}
// Hers, from behind her ear to the bow.
const LINE = sample([[156, 238], [152, 280], [160, 322], [176, 360], [186, 396]], 20);
const lobes = plait(LINE, { count: 9, widths: [23, 13], seed: 171 });
// Its end, below the bow.
const TUFT = [
  dense([[180, 396], [170, 416], [172, 438], [184, 452]]),
  dense([[194, 396], [202, 416], [200, 438], [184, 452]]),
];

const [X, Y] = [186, 397];
const wing = (s) => `<path d="M${X} ${Y} C${X + s * 10} ${Y - 18} ${X + s * 32} ${Y - 18} ${X + s * 31} ${Y - 2} C${X + s * 30} ${Y + 12} ${X + s * 12} ${Y + 10} ${X} ${Y} Z" fill="#e2506f"/>`;
const end = (s) => `<path d="M${X} ${Y + 2} C${X + s * 6} ${Y + 14} ${X + s * 9} ${Y + 26} ${X + s * 21} ${Y + 38} L${X + s * 12} ${Y + 38} L${X + s * 7} ${Y + 45} C${X + s} ${Y + 30} ${X - s} ${Y + 16} ${X} ${Y + 2} Z" fill="#b42a50"/>`;
const fold = (s) => `M${X + s * 9} ${Y - 1} Q${X + s * 17} ${Y - 7} ${X + s * 23} ${Y - 6}`;
const bow = `<g filter="url(#bowFelt)">${end(-1)}${end(1)}${wing(-1)}${wing(1)}<rect x="${X - 6.5}" y="${Y - 7}" width="13" height="13" rx="5" fill="#e2506f"/></g><path d="${fold(-1)} ${fold(1)}" fill="none" stroke="#7d1638" stroke-width="1.8" stroke-linecap="round" opacity=".55"/>`;

// `tie` is what holds its end, and `woven` what is in it, if anything.
export function braid({ tie = bow, woven = '' } = {}) {
  const cap = sample([[256, 60], [330, 66], [370, 118], [376, 186], [358, 240], [318, 276], [256, 288], [184, 284], [142, 252], [132, 200], [140, 120], [182, 66]], 4, true);
  const rim = stepped([cap, loop(...RIGHT), loop(...LEFT)], { cell: 9, grow: 7.5, fill: 8 });
  const looseRim = stepped([loop(...LOOSE.map((edge) => edge.slice(3)))], { cell: 4.5, grow: 2.6, round: 1.4 });
  const braidRim = stepped([...lobes.map(({ edges }) => loop(...edges)), loop(...TUFT)], { cell: 4.5, grow: 2.8, round: 1.4, fill: 12 });
  const swept = [[RIGHT, 0.66, 1, 151, 'hairFillB'], [LEFT, 0.64, 1, 161, 'hairFillB'], [RIGHT, 0.3, 0.72, 153, 'hairFill'], [LEFT, 0.3, 0.7, 163, 'hairFillB'], [RIGHT, 0, 0.36, 155, 'hairFill'], [LEFT, 0, 0.36, 165, 'hairFill']]
    .map(([side, from, to, seed, ink]) => drawLock(...portion(side, from, to), { seed, fill: ink, count: 14, shadow: 0.36 }));
  return {
    back: `${rimArt('braidBackRim', rim)}<g filter="url(#hairFelt)"><path d="${smooth(thin(cap, 2), { closed: true })}" fill="url(#backFill)"/></g>
<g filter="url(#hairFelt)">${strands(...NAPE, { count: 16, seed: 195, inks: [HAIR.deep, dark[0]], width: [1.2, 3], opacity: [0.35, 0.65] })}${strands(...NAPE, { count: 9, seed: 196, inks: [fill[3], fill[2]], width: [0.9, 2.2], opacity: [0.35, 0.7] })}</g>`,
    behind: '',
    front: `${rimArt('looseRim', looseRim, rim)}${drawLock(...LOOSE, { seed: 191, count: 7, shadow: 0 })}
${rimArt('braidRim', braidRim)}${lobes.map(({ edges, ...look }) => drawLock(...edges, { ...look, count: 8 })).join('')}${drawLock(...TUFT, { seed: 199, count: 9, shadow: 0 })}
${swept.join('')}
${woven}${tie}`,
  };
}
