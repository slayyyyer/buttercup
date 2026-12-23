// Mermaid: a pearly shell of a top, a long skirt of shimmering scales that
// ends in a fin, pearls, a starfish in her hair, and sea green in its ends.
import { felt } from '../lib/felt.mjs';
import { sample, tubePath } from '../lib/curves.mjs';
import { define, fall, n, starPath } from '../lib/svg.mjs';
import { across, bare, beads, lengthwise, puffed, shortSleeve } from '../parts/arms.mjs';
import { HAIR } from '../parts/hair.mjs';
import { neck } from '../parts/skin.mjs';

define('scaleFelt', felt('scaleFelt', { blur: 10, lift: 6.5, shadow: '#0f4a6b', shadowAlpha: 0.5, shine: '#f0ffff', shineAlpha: 0.55, rim: 0.26, seed: 89, grain: 0.8, lite: 0.06, dark: 0.02, grainInk: [0.06, 0.3, 0.4] }));
define('seaSkirt', fall('seaSkirt', 404, 606, '0 .35 .7 1', ['#6fe0cf', '#3fbdc9', '#5b9be8', '#a58af0']));
define('finFill', fall('finFill', 552, 626, '0 .6 1', ['#8fd0f5', '#c3a9fb', '#ffc2e6']));
define('scales', '<pattern id="scales" patternUnits="userSpaceOnUse" width="17" height="17"><g fill="#fff" fill-opacity=".1" stroke-linecap="round"><path d="M0 0 A8.5 9.4 0 0 0 17 0" stroke="#0f5a7a" stroke-opacity=".5" stroke-width="1.5"/><path d="M-8.5 8.5 A8.5 9.4 0 0 0 8.5 8.5 M8.5 8.5 A8.5 9.4 0 0 0 25.5 8.5" stroke="#0f5a7a" stroke-opacity=".5" stroke-width="1.5"/></g><path d="M3 3.6 A6.4 6.6 0 0 0 8 7 M11.5 12 A6.4 6.6 0 0 0 16.5 15.4 M-5.5 12 A6.4 6.6 0 0 0 -.5 15.4" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".75"/></pattern>');
define('pearlFelt', felt('pearlFelt', { blur: 8, lift: 5.4, shadow: '#a8609c', shadowAlpha: 0.42, shine: '#ffffff', shineAlpha: 0.7, rim: 0.22, seed: 90, lite: 0.05, dark: 0.02, grainInk: [0.55, 0.3, 0.5] }));
define('shellTop', fall('shellTop', 344, 432, '0 .5 1', ['#fff3f4', '#ffcfe0', '#d9b0f2']));
define('coralFelt', felt('coralFelt', { blur: 2.8, lift: 2.2, shadow: '#a03a2a', shadowAlpha: 0.5, shineAlpha: 0.6, rim: 0.22, seed: 95, lite: 0.06, dark: 0.04, margin: 0.3 }));
define('rimSea', fall('rimSea', 0, 440, '0 .5 1', [HAIR.rim[0], '#a8794f', '#2f9296']));
define('backSea', fall('backSea', 40, 440, '0 .45 1', ['#bf7146', '#8f6a48', '#23919f']));
define('hairSea', '<linearGradient id="hairSea" gradientUnits="userSpaceOnUse" x1="0" y1="226" x2="0" y2="420"><stop offset="0" stop-color="#8ff0dc" stop-opacity="0"/><stop offset=".3" stop-color="#7debd9" stop-opacity=".42"/><stop offset=".6" stop-color="#48d9d6" stop-opacity=".8"/><stop offset="1" stop-color="#39bfe6" stop-opacity=".92"/></linearGradient>');

const pearl = (x, y, r) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="#fff7fb" stroke="#b98fb4" stroke-width=".9"/><circle cx="${n(x + r * 0.2)}" cy="${n(y + r * 0.26)}" r="${n(r * 0.62)}" fill="#f0d3ea" opacity=".6"/><circle cx="${n(x - r * 0.34)}" cy="${n(y - r * 0.36)}" r="${n(r * 0.3)}" fill="#fff"/>`;
const string = (points, count, r) => {
  const line = sample(points, 30);
  return Array.from({ length: count }, (_, k) => pearl(...line[Math.round((k * (line.length - 1)) / (count - 1))], typeof r === 'function' ? r(k / (count - 1)) : r)).join('');
};
// Round arms, and little bumps down each of them.
const starfish = (x, y, size, turn) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})"><circle cy="4" r="20" fill="#6e2c12" opacity=".45" filter="url(#soft4)"/><g filter="url(#coralFelt)"><path d="${starPath(0, 0, 25, { inner: 0.48 })}" fill="#ff8f70" stroke="#ff8f70" stroke-width="9" stroke-linejoin="round"/></g>${Array.from({ length: 5 }, (_, k) => `<g transform="rotate(${72 * k})">${[[5, 2.4], [11.5, 2.1], [17.5, 1.8], [23, 1.4]].map(([d, r]) => `<circle cy="${-d}" r="${r}" fill="#ffe0cc"/>`).join('')}</g>`).join('')}<circle r="2.6" fill="#ffe0cc"/></g>`;

const skirt = 'M206 404 L306 404 C322 438 328 478 319 518 C313 544 321 564 334 582 Q296 596 256 590 Q216 596 178 582 C191 564 199 544 193 518 C184 478 190 438 206 404 Z';
const fin = 'M194 558 C182 578 158 590 134 616 Q154 630 176 621 Q194 614 209 623 Q228 632 243 621 Q256 612 269 621 Q284 632 303 623 Q318 614 336 621 Q358 630 378 616 C354 590 330 578 318 558 Q256 578 194 558 Z';
const rays = Array.from({ length: 13 }, (_, k) => {
  const t = k / 12;
  const [x0, x1] = [200 + 112 * t, 146 + 220 * t];
  return `M${n(x0)} ${n(568 + 7 * Math.sin(Math.PI * t))} Q${n((x0 + x1) / 2)} ${n(592 + 4 * Math.sin(Math.PI * t))} ${n(x1)} ${n(613 + 2 * Math.sin(Math.PI * t))}`;
}).join(' ');

const shell = 'M206 374 Q201 356 217 354 Q222 342 238 348 Q256 336 274 348 Q290 342 295 354 Q311 356 306 374 C310 392 303 406 303 428 Q256 440 209 428 C209 406 202 392 206 374 Z';
// Two layers of a ruffle round each shoulder, scalloped at its edge.
const ruffle = (s) => {
  const x = (v) => n(256 + s * v);
  const frill = (grow, ink) => `<path d="M${x(40)} 350 C${x(56)} ${342 - grow} ${x(76)} ${348 - grow} ${x(82 + grow)} 366 Q${x(84 + grow)} ${380 + grow} ${x(74)} ${381 + grow} Q${x(70)} ${388 + grow} ${x(62)} ${384 + grow} Q${x(56)} ${391 + grow} ${x(48)} ${385 + grow} C${x(46)} 374 ${x(44)} 362 ${x(40)} 350 Z" fill="${ink}"/>`;
  return `<g filter="url(#pearlFelt)">${frill(7, '#8fe0dc')}</g><g filter="url(#pearlFelt)">${frill(0, '#d6f7f2')}</g><path d="M${x(50)} 354 Q${x(56)} 366 ${x(57)} 380 M${x(61)} 352 Q${x(69)} 364 ${x(70)} 377" fill="none" stroke="#5fc4c4" stroke-width="1.8" stroke-linecap="round" opacity=".6"/>`;
};
const ribs = [[217, 356], [238, 350], [256, 342], [274, 350], [295, 356]].map(([x, y]) => `M${n(256 + (x - 256) * 0.42)} 430 Q${n(256 + (x - 256) * 0.86)} 396 ${x} ${y + 4}`).join(' ');

export default {
  hair: 'down',
  styling: { id: 'sea', wind: 30, inks: { rim: 'rimSea', back: 'backSea', ends: 'hairSea' } },
  inHair: () => `${string([[300, 60], [328, 72], [352, 96], [366, 124]], 7, (t) => 3.6 + t * 1.6)}${starfish(363, 152, 0.92, 14)}${string([[362, 184], [368, 210], [366, 238]], 4, (t) => 5 - t * 1.6)}`,
  paints: 'whale',
  gems: ['#5fd9d2', '#ffc2e6', '#fff6fb'],
  bare: true,
  narrow: true,
  legs: () => `<g filter="url(#scaleFelt)"><path d="${fin}" fill="url(#finFill)"/></g><path d="${rays}" fill="none" stroke="#8a6fd6" stroke-width="2.2" stroke-linecap="round" opacity=".42"/><path d="${rays}" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".75" transform="translate(-1.6 0)"/>
<g filter="url(#scaleFelt)"><path d="${skirt}" fill="url(#seaSkirt)"/></g><path d="${skirt}" fill="url(#scales)"/>${string([[180, 581], [216, 592], [256, 588], [296, 592], [332, 581]], 19, 3.4)}`,
  torso: () => `${neck()}${ruffle(-1)}${ruffle(1)}<g filter="url(#pearlFelt)"><path d="${shell}" fill="url(#shellTop)"/></g><path d="${ribs}" fill="none" stroke="#b978b8" stroke-width="2.6" stroke-linecap="round" opacity=".5"/><path d="${ribs}" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".85" transform="translate(-2.2 0)"/>
${string([[208, 428], [232, 434], [256, 436], [280, 434], [304, 428]], 14, 4)}${string([[226, 344], [238, 358], [256, 364], [274, 358], [286, 344]], 11, (t) => 3.1 + 2.4 * Math.sin(Math.PI * t))}`,
  // A sheer ruffle off her shoulder, and two strings of pearls round her wrist.
  sleeve(arm) {
    const puff = puffed(arm, 0.28, 8);
    const hers = bare(arm);
    const pearls = [0.8, 0.88].map((at, k) => beads(hers, at, 6).map(([x, y]) => pearl(x, y, k ? 3.2 : 2.7)).join('')).join('');
    return `${shortSleeve(arm, `<g filter="url(#pearlFelt)"><path d="${tubePath(puff)}" fill="#bfeee9"/></g><path d="${lengthwise(puff, [0.3, 0.86], [0.32, 0.66])}" fill="none" stroke="#5fc4c4" stroke-width="1.8" stroke-linecap="round" opacity=".6"/><path d="${across(arm, 0.28, [-0.04, 1.04], 0.02)}" fill="none" stroke="#7fd3d0" stroke-width="5.6" stroke-linecap="round"/><path d="${across(arm, 0.28, [-0.04, 1.04], 0.02)}" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`)}${pearls}`;
  },
};
