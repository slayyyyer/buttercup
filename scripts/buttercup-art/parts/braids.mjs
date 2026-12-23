// Her hair in two braids over her shoulders, parted in the middle, with curtain
// bangs and streaks of pink. It gives back, behind and front, as in hair.mjs.
import { sample, smooth, thin } from '../lib/curves.mjs';
import { define, fall } from '../lib/svg.mjs';
import { stepped } from '../lib/pixels.mjs';
import { plait } from './braid.mjs';
import { dense, drawLock, loop, portion, rimArt } from './hair.mjs';
import { bangs } from './ponytail.mjs';

define('pinkLock', fall('pinkLock', 34, 430, '0 .5 1', ['#ff9cc6', '#ff69ad', '#ff8cc4']));

// On her right: what is swept off her face, by its inner and its outer edge, the
// line of the braid, and its end. Her left mirrors them.
const SWEPT = [
  dense([[256, 98], [232, 105], [206, 124], [188, 150], [178, 182], [172, 214], [166, 246], [158, 272]]),
  dense([[256, 36], [206, 40], [160, 68], [133, 112], [127, 168], [128, 212], [136, 248], [154, 274]]),
];
const LINE = sample([[156, 240], [152, 282], [157, 322], [168, 358], [177, 388]], 20);
const TUFT = [
  dense([[170, 390], [159, 410], [159, 432], [171, 450]]),
  dense([[185, 388], [194, 408], [189, 432], [171, 450]]),
];
const mirrored = (pts) => pts.map(([x, y]) => [512 - x, y]);
const flipped = ([a, b]) => [mirrored(b), mirrored(a)];

// One of them. `tie` draws what holds it, by its middle and its side.
function side(left, tie) {
  const [swept, tuft] = left ? [flipped(SWEPT), flipped(TUFT)] : [SWEPT, TUFT];
  const lobes = plait(left ? mirrored(LINE) : LINE, { count: 8, widths: [25, 15], seed: left ? 271 : 171 });
  const rim = stepped([...lobes.map(({ edges }) => loop(...edges)), loop(...tuft)], { cell: 4.5, grow: 2.8, round: 1.4, fill: 12 });
  // Shares of the swept hair count from her face out.
  const part = (from, to) => portion(swept, ...(left ? [1 - to, 1 - from] : [from, to]));
  const locks = [[0.66, 1, 151, 'hairFillB'], [0.3, 0.72, 153, 'hairFill'], [0, 0.36, 155, 'hairFill']]
    .map(([from, to, seed, fill]) => drawLock(...part(from, to), { seed: seed + (left ? 10 : 0), fill, count: 14, shadow: 0.36 }));
  return `${rimArt(left ? 'leftBraid' : 'rightBraid', rim)}${lobes.map(({ edges, fill, seed }, k) => drawLock(...edges, { seed, fill: k % 3 === 1 ? 'pinkLock' : fill, count: 8 })).join('')}${drawLock(...tuft, { seed: 199, fill: 'pinkLock', count: 9, shadow: 0 })}
${locks.join('')}${drawLock(...part(0.14, 0.3), { seed: 157, fill: 'pinkLock', count: 6, shadow: 0 })}${tie([left ? 512 - 178 : 178, 388], left ? 1 : -1)}`;
}

export function braids({ tie }) {
  const cap = sample([[256, 60], [330, 66], [372, 118], [380, 190], [370, 250], [318, 276], [256, 284], [194, 276], [142, 250], [132, 190], [140, 118], [182, 66]], 4, true);
  const rim = stepped([cap, loop(...SWEPT), loop(...flipped(SWEPT))], { cell: 9, grow: 7.5, fill: 8 });
  return {
    back: `${rimArt('braidsRim', rim)}<g filter="url(#hairFelt)"><path d="${smooth(thin(cap, 2), { closed: true })}" fill="url(#backFill)"/></g>`,
    behind: '',
    front: `${side(false, tie)}${side(true, tie)}${bangs(false, ['hairFill', 'pinkLock'])}${bangs(true, ['pinkLock'])}`,
  };
}
