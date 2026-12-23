// Starry night: a dress with a night sky painted round its skirt, in short
// brush strokes, star tights, gold boots, and her hair in two buns with stars.
import { felt } from '../lib/felt.mjs';
import { band, smooth, tubePath } from '../lib/curves.mjs';
import { define, fall, n, star, starPath } from '../lib/svg.mjs';
import { across, bare, beads, puffed, shortSleeve } from '../parts/arms.mjs';
import { starTights } from '../parts/legs.mjs';
import { goldBoots } from '../parts/shoes.mjs';
import { neck } from '../parts/skin.mjs';

define('skyFelt', felt('skyFelt', { blur: 9, lift: 6, shadow: '#0b1036', shadowAlpha: 0.55, shine: '#cfdcff', shineAlpha: 0.36, rim: 0.28, seed: 81, grain: 0.75, lite: 0.05, dark: 0.03, grainInk: [0.05, 0.07, 0.2] }));
define('velvetBlue', fall('velvetBlue', 340, 430, '0 1', ['#4256b4', '#2c3a88']));
define('skySkirt', fall('skySkirt', 420, 516, '0 .5 1', ['#2f4199', '#3a62c4', '#5b8fe0']));
define('tulleBlue', fall('tulleBlue', 420, 526, '0 1', ['#6f94e6', '#b3cdf8']));
define('pinFelt', felt('pinFelt', { blur: 2, lift: 1.6, shadow: '#7a4a08', shadowAlpha: 0.5, shine: '#fffbe0', shineAlpha: 0.7, rim: 0.2, seed: 82, lite: 0.05, dark: 0.03, margin: 0.4 }));

const neckline = 'M219 342 Q222 362 238 363 Q250 363 256 375 Q262 363 274 363 Q290 362 293 342';
const bodice = `${neckline} C313 345 323 354 326 369 C326 384 316 394 309 404 Q303 414 304 426 Q256 436 208 426 Q209 414 203 404 C196 394 186 384 186 369 C189 354 199 345 219 342 Z`;
const skirt = 'M209 420 L303 420 C318 446 340 474 353 502 Q342 516 327 508 Q312 501 298 512 Q284 521 270 512 Q256 504 242 512 Q228 521 214 512 Q200 501 185 508 Q170 516 159 502 C172 474 194 446 209 420 Z';
define('skyShape', `<clipPath id="skyShape"><path d="${skirt}"/></clipPath>`);
const under = 'M206 432 L306 432 C326 462 346 486 358 508 Q346 526 330 518 Q314 511 300 522 Q285 531 270 522 Q256 514 242 522 Q227 531 212 522 Q198 511 182 518 Q166 526 154 508 C166 486 186 462 206 432 Z';

// Short strokes of paint along a line, one color after another.
const stroke = (d, ink, width, dashes, start = 0) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${width}" stroke-dasharray="${dashes}" stroke-dashoffset="${start}" stroke-linecap="round"/>`;
const BLUES = ['#8fbcf5', '#22358c', '#bfdcfc', '#4a7ad8', '#1d2c78', '#74a8ee'];
const wind = Array.from({ length: 13 }, (_, k) => {
  const y = 424 + k * 7;
  return stroke(`M150 ${n(y + 10)} C190 ${n(y - 9)} 214 ${n(y + 15)} 250 ${n(y + 3)} S318 ${n(y - 9)} 362 ${n(y + 9)}`, BLUES[k % 6], 3.8, `${11 + (k % 3) * 4} 6.4`, k * 5);
}).join('');
const whirl = (x, y, inks, step = 5) => inks.map((ink, k) => `<circle cx="${x}" cy="${y}" r="${n(2.4 + k * step)}" fill="${k ? 'none' : ink}" stroke="${ink}" stroke-width="3.7" stroke-dasharray="${k ? `${6 + k} 4.6` : ''}" stroke-dashoffset="${k * 4}" stroke-linecap="round"/>`).join('');
// Strokes that wind out from a middle, one beside the other.
const curl = (x, y, far, turn, inks) => inks.map((ink, k) => {
  const start = turn + (k * 2 * Math.PI) / inks.length;
  const points = Array.from({ length: 34 }, (_, i) => {
    const t = i / 33;
    const [angle, r] = [start + t * 5.4, 1.6 + far * t ** 0.86];
    return [x + r * Math.cos(angle), y + r * 0.86 * Math.sin(angle)];
  });
  return stroke(smooth(points), ink, 3.7, '10 5.4', k * 3);
}).join('');
// Hills, and a village with its lights on.
const house = (x, y, w, h, ink = '#1b2766') => `<path d="M${x} ${y} V${y - h} L${x + w / 2} ${y - h - w * 0.55} L${x + w} ${y - h} V${y} Z" fill="${ink}" stroke="#101a4c" stroke-width=".8"/><rect x="${n(x + w / 2 - 1.9)}" y="${n(y - h * 0.72)}" width="3.8" height="4.4" rx=".6" fill="#ffd95e"/>`;
const village = `<path d="M150 498 Q180 480 208 492 Q236 502 262 490 Q292 478 318 491 Q340 500 362 486 V530 H150 Z" fill="#25347f"/><path d="M150 506 Q196 494 236 503 Q282 510 362 496 V530 H150 Z" fill="#1b2766"/>
${house(216, 503, 11, 8)}${house(229, 505, 10, 7, '#223080')}${house(252, 505, 11, 9)}${house(276, 503, 11, 7, '#223080')}<path d="M242 505 V491 L245.4 476 L248.8 491 V505 Z" fill="#1b2766" stroke="#101a4c" stroke-width=".8"/><rect x="243.7" y="494" width="3.4" height="4.6" rx=".6" fill="#ffd95e"/>`;
const lit = (x, y, size = 1) => `<g transform="translate(${x} ${y}) scale(${size})">${whirl(0, 0, ['#fff7cf', '#ffd95e', '#f6b93b'], 4.6)}</g>`;
const moon = `<circle cx="308" cy="468" r="17" fill="#f6b93b" opacity=".5"/>${whirl(308, 468, ['#ffe99a', '#f6c24a', '#ffe99a'], 7)}<circle cx="308" cy="468" r="10.6" fill="#f3b640"/><path d="M306 458.6 a9.6 9.6 0 1 0 8.8 13.8 a8 8 0 0 1 -8.8 -13.8 Z" fill="#fffbe0"/>`;
const pins = [[137, 72, 13, -0.3], [382, 66, 14, 0.25], [196, 74, 8, 0.2], [318, 70, 8.6, -0.15], [330, 100, 5.4, 0.3]];

export default {
  hair: 'buns',
  styling: { earring: (x, side) => `<path d="M${x + side * 2} 218 V228" stroke="#e0a637" stroke-width="1.6"/>${star(x + side * 2, 235, 8, { turn: side * 0.12 })}` },
  inHair: () => `<g filter="url(#pinFelt)">${pins.map(([x, y, r, turn]) => `<path d="${starPath(x, y, r, { turn, inner: 0.5 })}" fill="#ffd34f" stroke="#c98a1e" stroke-width="1.2" stroke-linejoin="round"/>`).join('')}</g>`,
  paints: 'comet',
  gems: ['#ffd34f', '#8fc4ff', '#fff3c4'],
  bare: true,
  narrow: true,
  legs: () => `${starTights()}${goldBoots()}`,
  torso: () => `${neck()}<g filter="url(#skyFelt)" opacity=".82"><path d="${under}" fill="url(#tulleBlue)"/></g>
<g filter="url(#skyFelt)"><path d="${skirt}" fill="url(#skySkirt)"/><g clip-path="url(#skyShape)">${wind}<ellipse cx="240" cy="466" rx="27" ry="23" fill="#3a66c9"/><circle cx="276" cy="482" r="13" fill="#3a66c9"/>${curl(276, 482, 12, 2.4, ['#bfdcfc', '#22358c', '#74a8ee'])}${curl(240, 466, 25, 0.4, ['#dcecff', '#22358c', '#8fbcf5', '#4a7ad8'])}${lit(272, 442, 0.78)}${lit(206, 448, 0.66)}${lit(194, 476, 0.9)}${lit(334, 488, 0.6)}${moon}${village}</g></g>
<g filter="url(#skyFelt)"><path d="${bodice}" fill="url(#velvetBlue)"/></g>${[[216, 384, 3.2], [240, 394, 2.6], [270, 386, 3.2], [292, 398, 2.6], [222, 410, 2.6], [257, 412, 2.8], [302, 372, 2.4], [200, 366, 2.4]].map(([x, y, r], k) => `<path d="${starPath(x, y, r, { turn: k * 0.5 })}" fill="${k % 2 ? '#fff2c0' : '#ffd766'}"/>`).join('')}
<path d="${neckline}" fill="none" stroke="#f2bd4a" stroke-width="3.4" stroke-linecap="round"/><path d="${neckline}" fill="none" stroke="#fff3c4" stroke-width="1.1" stroke-linecap="round" transform="translate(0 -.8)"/>
<path d="M207 422 Q256 433 305 422" fill="none" stroke="#f2bd4a" stroke-width="5.6" stroke-linecap="round"/><path d="M208 420.6 Q256 431.6 304 420.6" fill="none" stroke="#fff3c4" stroke-width="1.4" stroke-linecap="round"/>
<path d="M232 336 Q240 348 256 353 Q272 348 280 336" fill="none" stroke="#e0a637" stroke-width="1.6"/>${star(256, 358, 6.4)}`,
  // A little puff of the same blue, and gold stars round her wrist.
  sleeve(arm) {
    const puff = puffed(arm, 0.29, 7);
    const hers = bare(arm);
    const sleeve = `<g filter="url(#skyFelt)"><path d="${tubePath(puff)}" fill="url(#velvetBlue)"/></g><path d="${across(arm, 0.285, [-0.05, 1.05], 0.02)}" fill="none" stroke="#c98a1e" stroke-width="6.4" stroke-linecap="round"/><path d="${across(arm, 0.285, [-0.05, 1.05], 0.02)}" fill="none" stroke="#f7cb58" stroke-width="4.6" stroke-linecap="round"/>${[[0.1, 0.3], [0.17, 0.66], [0.23, 0.32]].map(([at, over], k) => {
      const [a, b] = band(puff, at / 0.29, 1, 0);
      return `<path d="${starPath(a[0][0] + (b[0][0] - a[0][0]) * over, a[0][1] + (b[0][1] - a[0][1]) * over, 3, { turn: k })}" fill="#ffe08a"/>`;
    }).join('')}`;
    const chain = beads(hers, 0.86, 5);
    return `${shortSleeve(arm, sleeve)}<path d="M${chain.map((p) => p.join(' ')).join(' L')}" fill="none" stroke="#e0a637" stroke-width="1.6"/>${chain.slice(1, 4).map(([x, y], k) => star(x, y, k === 1 ? 5.4 : 3.8)).join('')}`;
  },
};
