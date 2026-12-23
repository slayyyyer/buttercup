// Fairy tale: butterfly wings, a dress of petals laced up with ribbon, ballet
// slippers with ribbons round her calves, and flowers all down her braid.
import { felt } from '../lib/felt.mjs';
import { sample, tubePath } from '../lib/curves.mjs';
import { define, fall, n } from '../lib/svg.mjs';
import { stepped } from '../lib/pixels.mjs';
import { across, bare, lengthwise, onArm, puffed, shortSleeve } from '../parts/arms.mjs';
import { daisy, rose } from '../parts/flowers.mjs';
import { bareLegs } from '../parts/legs.mjs';
import { balletSlippers } from '../parts/shoes.mjs';
import { neck } from '../parts/skin.mjs';

define('bloomFelt', felt('bloomFelt', { blur: 6, lift: 4.4, shadow: '#9a4fa8', shadowAlpha: 0.42, shine: '#fff8ff', shineAlpha: 0.6, rim: 0.2, seed: 86, lite: 0.04, dark: 0.03, grainInk: [0.5, 0.24, 0.5] }));
define('petalPink', fall('petalPink', 420, 514, '0 .55 1', ['#fbd0ea', '#f7a9d6', '#c792ee']));
define('petalLilac', fall('petalLilac', 420, 520, '0 1', ['#d6b3f5', '#a98be6']));
define('leafBodice', fall('leafBodice', 346, 432, '0 1', ['#bfe6b9', '#86c492']));
define('mossyFelt', felt('mossyFelt', { blur: 8, lift: 5.4, shadow: '#2f6a48', shadowAlpha: 0.46, shine: '#fbfff0', shineAlpha: 0.5, rim: 0.24, seed: 87, lite: 0.04, dark: 0.03, grainInk: [0.2, 0.4, 0.26] }));
define('wingFelt', felt('wingFelt', { blur: 9, lift: 5, shadow: '#7b5fd0', shadowAlpha: 0.36, shine: '#ffffff', shineAlpha: 0.6, rim: 0.2, seed: 88, lite: 0.07, dark: 0.02 }));
define('wingTop', '<linearGradient id="wingTop" gradientUnits="userSpaceOnUse" x1="250" y1="400" x2="30" y2="262"><stop offset="0" stop-color="#fff0fb"/><stop offset=".45" stop-color="#ffc6e6"/><stop offset=".78" stop-color="#cbb0fb"/><stop offset="1" stop-color="#9fd8fb"/></linearGradient>');
define('wingLow', '<linearGradient id="wingLow" gradientUnits="userSpaceOnUse" x1="250" y1="410" x2="90" y2="550"><stop offset="0" stop-color="#fff0fb"/><stop offset=".5" stop-color="#d4c0fd"/><stop offset="1" stop-color="#a5e6ee"/></linearGradient>');

const TOP = sample([[250, 398], [214, 334], [150, 276], [84, 252], [32, 262], [14, 306], [30, 356], [78, 396], [150, 416], [212, 414]], 6, true);
const LOW = sample([[250, 408], [196, 420], [130, 436], [88, 474], [80, 522], [108, 560], [152, 556], [200, 506], [236, 452]], 6, true);
const flat = (points) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join(' L')} Z`;
define('wingClip', `<clipPath id="wingClip"><path d="${flat(TOP)} ${flat(LOW)}"/></clipPath>`);
const veins = 'M248 402 C200 350 130 296 52 284 M248 402 C190 362 110 330 30 324 M248 402 C190 380 120 366 60 370 M248 412 C196 436 140 462 104 500 M248 412 C204 446 166 490 134 546 M248 412 C190 424 130 440 96 470';
const wing = `<g filter="url(#wingFelt)"><path d="${stepped([TOP, LOW], { cell: 9, grow: 5.5, round: 1.4 })}" fill="#9a7be0"/></g>
<g filter="url(#wingFelt)"><path d="${flat(LOW)}" fill="url(#wingLow)"/><path d="${flat(TOP)}" fill="url(#wingTop)"/></g>
<path d="${veins}" fill="none" stroke="#a98bea" stroke-width="2.2" stroke-linecap="round" opacity=".6"/><path d="${veins}" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".8" transform="translate(0 -1.8)"/>
${[[48, 300, 9, '#fff6c9'], [66, 332, 6, '#ffd3ec'], [92, 284, 6.6, '#fff'], [70, 366, 5, '#fff6c9'], [112, 498, 8, '#fff6c9'], [140, 520, 5.4, '#fff'], [106, 534, 5, '#ffd3ec'], [118, 312, 4, '#fff']].map(([x, y, r, ink]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}" opacity=".92"/>`).join('')}`;

// A petal of the skirt, from her waist to its tip.
const petal = ([top, tip, low, half], ink) => `<path d="M${top} 420 C${n(top + (tip - top) * 0.3 - half * 0.7)} 440 ${tip - half * 1.15} ${low - 34} ${tip} ${low} C${tip + half * 1.15} ${low - 34} ${n(top + (tip - top) * 0.3 + half * 0.7)} 440 ${top} 420 Z" fill="url(#${ink})"/>`;
const vein = ([top, tip, low]) => `M${n(top + (tip - top) * 0.3)} 440 Q${n(top + (tip - top) * 0.7)} ${low - 40} ${tip} ${low - 12}`;
const BACK = [[222, 182, 512, 22], [236, 214, 518, 24], [256, 256, 520, 24], [276, 298, 518, 24], [290, 330, 512, 22]];
const FRONT = [[214, 166, 498, 23], [230, 198, 507, 25], [247, 236, 511, 26], [265, 276, 511, 26], [282, 314, 507, 25], [298, 346, 498, 23]];
const skirt = `<g filter="url(#bloomFelt)">${BACK.map((p) => petal(p, 'petalLilac')).join('')}</g>${[0, 5, 1, 4, 2, 3].map((k) => `<g filter="url(#bloomFelt)">${petal(FRONT[k], 'petalPink')}</g>`).join('')}<path d="${FRONT.map(vein).join(' ')}" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" opacity=".6"/>`;

const neckline = 'M210 352 Q234 344 256 362 Q278 344 302 352';
const bodice = `${neckline} C310 366 309 386 305 400 Q302 414 303 428 Q256 440 209 428 Q210 414 207 400 C203 386 202 366 210 352 Z`;
const lacing = 'M246 376 L266 388 M266 376 L246 388 M245 389 L267 401 M267 389 L245 401 M245 402 L267 414 M267 402 L245 414';
const leaves = [[212, -34], [226, -16], [241, -6], [256, 0], [271, 6], [286, 16], [300, 34]].map(([x, turn], k) => `<path transform="translate(${x} ${n(424 + 3 * Math.sin((k / 6) * Math.PI))}) rotate(${-turn})" d="M0 -3 C-10 4 -9 16 0 25 C9 16 10 4 0 -3 Z" fill="${k % 2 ? '#8fcb98' : '#6fb584'}"/>`).join('');

// Two petals over each shoulder.
const shoulder = (s) => {
  const x = (v) => n(256 + s * v);
  return `<g filter="url(#bloomFelt)"><path d="M${x(40)} 352 C${x(60)} 338 ${x(88)} 350 ${x(92)} 384 C${x(76)} 396 ${x(52)} 388 ${x(44)} 372 Z" fill="#c9a5f2"/></g><g filter="url(#bloomFelt)"><path d="M${x(40)} 350 C${x(56)} 340 ${x(78)} 346 ${x(84)} 370 C${x(72)} 386 ${x(52)} 384 ${x(45)} 370 Z" fill="#fbbfe0"/></g><path d="M${x(46)} 355 Q${x(62)} 356 ${x(74)} 370" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>`;
};

const butterfly = (x, y, size, turn) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})"><g filter="url(#bloomFelt)"><path d="M0 0 C-8 -20 -30 -26 -31 -10 C-31 2 -14 6 0 2 C14 6 31 2 31 -10 C30 -26 8 -20 0 0 Z" fill="#b99bf5"/><path d="M0 1 C-12 2 -24 8 -20 19 C-15 28 -3 16 0 4 C3 16 15 28 20 19 C24 8 12 2 0 1 Z" fill="#ff9fd0"/></g><path d="M-9 -8 Q-18 -16 -25 -10 M9 -8 Q18 -16 25 -10" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/><path d="M0 -8 V13" stroke="#5a3a7a" stroke-width="3.6" stroke-linecap="round"/><path d="M0 -8 Q-3 -16 -8 -18 M0 -8 Q3 -16 8 -18" stroke="#5a3a7a" stroke-width="1.5" fill="none" stroke-linecap="round"/></g>`;
const woven = `${daisy([170, 246], 0.86, 10)}${rose([139, 272], 0.44, { turn: 12, leaves: [200, 120] })}${daisy([173, 296], 0.7, -14)}${rose([148, 324], 0.4, { turn: -20, leaves: [240, -60] })}${daisy([184, 344], 0.72, 24)}${rose([168, 372], 0.38, { turn: 30, leaves: [230, 100] })}`;

export default {
  hair: 'braid',
  styling: { tie: daisy([186, 399], 1.02, 8), woven },
  inHair: () => butterfly(360, 140, 0.98, 16),
  paints: 'butterfly',
  gems: ['#c79bff', '#ffb3dc', '#a8ecd9'],
  bare: true,
  narrow: true,
  wings: () => `${wing}<g transform="matrix(-1 0 0 1 512 0)">${wing}</g>`,
  legs: () => `${bareLegs()}${balletSlippers()}`,
  torso: () => `${neck()}${skirt}${shoulder(-1)}${shoulder(1)}<g filter="url(#mossyFelt)"><path d="${bodice}" fill="url(#leafBodice)"/></g>
<path d="M239 372 Q242 398 238 428 M273 372 Q270 398 274 428" fill="none" stroke="#4f9468" stroke-width="1.7" opacity=".6"/><path d="${lacing}" fill="none" stroke="#c65f96" stroke-width="4" stroke-linecap="round"/><path d="${lacing}" fill="none" stroke="#ffd3e6" stroke-width="2.6" stroke-linecap="round"/>
<g filter="url(#roseLeafFelt)">${leaves}</g>
<path d="${neckline}" fill="none" stroke="#fff" stroke-width="4.6" stroke-linecap="round"/><path d="${neckline}" fill="none" stroke="#f3a6cf" stroke-width="1.4" stroke-dasharray="2.4 2.6" stroke-linecap="round"/>${rose([256, 366], 0.4, { leaves: [120, 240] })}`,
  // A petal over each shoulder, and a vine round her wrist.
  sleeve(arm) {
    const puff = puffed(arm, 0.3, 8);
    const hers = bare(arm);
    const vine = across(hers, 0.84, [0, 1], 0.04);
    const [x, y] = onArm(hers, 0.87, 0.5);
    return `${shortSleeve(arm, `<g filter="url(#bloomFelt)"><path d="${tubePath(puff)}" fill="#f8b6dc"/></g><path d="${lengthwise(puff, [0.2, 0.82], [0.28, 0.5, 0.72])}" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".6"/>`)}<path d="${vine}" fill="none" stroke="#6fb584" stroke-width="2.8" stroke-linecap="round"/>${rose([x, y], 0.3, { leaves: [90, 270] })}`;
  },
};
