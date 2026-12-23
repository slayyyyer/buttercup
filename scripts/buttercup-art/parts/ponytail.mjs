// Her hair in a high ponytail with curtain bangs, tied with a spotted scarf,
// and gold hoops in her ears. It gives back, behind and front, as in hair.mjs.
import { felt } from '../lib/felt.mjs';
import { tube } from '../lib/curves.mjs';
import { define } from '../lib/svg.mjs';
import { stepped } from '../lib/pixels.mjs';
import { combed, dense, drawLock, ears, loop, portion, rimArt } from './hair.mjs';

define('scarfFelt', felt('scarfFelt', { blur: 3.4, lift: 2.6, shadow: '#6d1238', shadowAlpha: 0.5, shineAlpha: 0.5, rim: 0.24, seed: 41, lite: 0.05, dark: 0.04, margin: 0.3 }));

const hoop = (x, side) => [['#b67a1c', 4.2], ['#f8d468', 2.8]]
  .map(([ink, width]) => `<circle cx="${x + side * 3}" cy="232" r="11" fill="none" stroke="${ink}" stroke-width="${width}"/>`).join('');

// Her bangs on one side of the parting: each lock by its outer and its inner
// edge. The other side mirrors them. `inks` fills them, one by one.
const BANGS = [
  [[[264, 84], [230, 88], [198, 106], [172, 136], [157, 172], [153, 206], [164, 232]], [[258, 104], [240, 111], [217, 126], [197, 148], [183, 174], [175, 204], [168, 232]], 141],
  [[[262, 92], [238, 98], [212, 114], [191, 140], [177, 168], [172, 194]], [[257, 108], [246, 115], [230, 126], [211, 143], [194, 164], [176, 196]], 143],
];
export const bangs = (mirror, inks = []) => BANGS.map(([outer, inner, seed], k) => {
  const edge = (pts) => dense(mirror ? pts.map(([x, y]) => [512 - x, y]) : pts);
  return drawLock(edge(outer), edge(inner), { seed: seed + (mirror ? 10 : 0), fill: inks[k], count: 10, shadow: 0.34 });
}).join('');

// Two ends of the scarf, its band round the foot of the ponytail, and its knot.
const SPOTS = [[264, 56, 2.3], [274, 46, 2.3], [312, 31, 2.3], [318, 38, 2], [252, 78, 2], [270, 72, 2], [316, 76, 2], [291, 53, 2], [300, 46, 2]];
const scarf = `<g filter="url(#scarfFelt)"><path d="M289 50 C276 62 256 68 232 70 L238 78 L229 86 C258 88 282 76 296 58 Z" fill="#eda62c"/><path d="M296 54 C300 70 312 84 330 92 L331 82 L343 80 C324 72 312 60 305 46 Z" fill="#eda62c"/><path d="M254 55 C266 38 296 22 320 22 C326 26 328 36 324 42 C302 44 280 54 266 68 C259 66 254 61 254 55 Z" fill="#ffd04a"/><path d="M284 44 C288 36 302 34 306 42 C309 52 302 62 293 62 C284 62 281 52 284 44 Z" fill="#ffe28a"/></g>
<g fill="#fffaf0">${SPOTS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g><path d="M281 41 Q277 48 280 58 M307 38 Q311 44 309 52" fill="none" stroke="#9a6412" stroke-width="1.7" stroke-linecap="round" opacity=".55"/>`;

export function ponytail() {
  const hairline = dense([[172, 208], [173, 176], [184, 145], [208, 121], [236, 110], [256, 107], [276, 110], [304, 121], [328, 145], [339, 176], [340, 208]]);
  const crown = dense([[158, 208], [144, 160], [153, 108], [184, 66], [222, 47], [258, 41], [292, 45], [328, 64], [359, 108], [368, 160], [354, 208]]);
  // Up out of the scarf, over, and down beside her in a soft wave.
  const tail = tube([[288, 44], [308, 2], [350, -26], [396, -6], [424, 48], [430, 112], [420, 176], [424, 238], [444, 296], [446, 352], [420, 392]], [13, 25, 34, 40, 42, 42, 40, 38, 33, 22, 0.6]);
  const wavy = (edge, phase) => edge.map(([x, y], i) => {
    const t = i / (edge.length - 1);
    return [x + 13 * Math.max(0, t - 0.3) * Math.sin(phase + t * 11), y];
  });
  const edges = [wavy(tail.A, 0.4), wavy(tail.B, 0.7)];
  const locks = [[0.6, 1, 131, 'hairFillB'], [0, 0.42, 133, 'hairFillB'], [0.3, 0.72, 135, 'hairFill']]
    .map(([from, to, seed, ink]) => drawLock(...portion(edges, from, to), { seed, fill: ink, count: 16, shadow: 0.36 }));
  const rim = stepped([[...crown, [330, 200], [182, 200]], loop(...edges.map((edge) => edge.slice(0, -2)))], { cell: 9, grow: 7, fill: 8 });
  return {
    back: `${rimArt('ponytailRim', rim)}${locks.join('')}${ears(hoop)}`,
    behind: '',
    front: `${combed(hairline, crown, 290, (u) => [290 + (u - 0.5) * 54, 46 + Math.abs(u - 0.6) * 10])}
${bangs(false)}${bangs(true)}
${scarf}`,
  };
}
