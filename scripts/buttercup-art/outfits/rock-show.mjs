// Rock show: a black leather jacket over a tee with a lightning bolt through a
// heart, a pink tulle skirt, fishnets and lace-up boots, with pink in her two
// braids.
import { felt } from '../lib/felt.mjs';
import { ribbon, tubePath } from '../lib/curves.mjs';
import { define, fall, heartPath, n, star } from '../lib/svg.mjs';
import { across, creases, cuffOf, longer } from '../parts/arms.mjs';
import { fishnets } from '../parts/legs.mjs';
import { combatBoots } from '../parts/shoes.mjs';
import { neck } from '../parts/skin.mjs';

define('hideFelt', felt('hideFelt', { blur: 8, lift: 5.6, shadow: '#07040b', shadowAlpha: 0.66, shine: '#efe4ff', shineAlpha: 0.5, rim: 0.3, seed: 98, grain: 0.7, lite: 0.05, dark: 0.03, grainInk: [0.04, 0.03, 0.07] }));
define('hide', fall('hide', 340, 466, '0 .5 1', ['#5a5066', '#423a4e', '#352e40']));
define('bandFelt', felt('bandFelt', { blur: 8, lift: 5, shadow: '#8d6a86', shadowAlpha: 0.4, shineAlpha: 0.4, rim: 0.18, seed: 99, grain: 0.75, lite: 0.03, dark: 0.03, grainInk: [0.5, 0.4, 0.5] }));
define('tulleFelt', felt('tulleFelt', { blur: 6, lift: 4.6, shadow: '#b03a7c', shadowAlpha: 0.42, shineAlpha: 0.6, rim: 0.2, seed: 100, lite: 0.07, dark: 0.03, grainInk: [0.6, 0.2, 0.45] }));
define('tulleTop', fall('tulleTop', 440, 512, '0 1', ['#ff8cc4', '#ffb4da']));
define('tulleLow', fall('tulleLow', 440, 524, '0 1', ['#f565aa', '#ff96cb']));
define('metalFelt', felt('metalFelt', { blur: 1.6, lift: 1.2, shadow: '#3a3650', shadowAlpha: 0.5, rim: 0.2, seed: 101, lite: 0.03, dark: 0.03, margin: 0.4 }));

const hide = (d) => `<g filter="url(#hideFelt)"><path d="${d}" fill="url(#hide)"/></g>`;
// Leather shows its folds by the light on them.
const shine = (d, width = 2.6) => `<path d="${d}" fill="none" stroke="#0c0812" stroke-width="${width}" stroke-linecap="round" opacity=".5" filter="url(#soft1)"/><path d="${d}" fill="none" stroke="#d9c9f2" stroke-width="${n(width * 0.7)}" stroke-linecap="round" opacity=".55" transform="translate(-2 -1.4)" filter="url(#soft1)"/>`;
const zip = (d) => `<path d="${d}" fill="none" stroke="#6f6a86" stroke-width="4.4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#eef0fa" stroke-width="3.2" stroke-dasharray="1.8 1.6"/>`;
const stud = ([x, y]) => `<circle cx="${x}" cy="${y}" r="2.7" fill="#dfe3f0" stroke="#5c5870" stroke-width=".9"/><circle cx="${x - 0.8}" cy="${y - 0.9}" r=".9" fill="#fff"/>`;

// Layers of a skirt that stands out, each with a ruffled hem.
const layer = (y, half, dips) => {
  const step = (half * 2) / dips;
  const ruffles = Array.from({ length: dips }, (_, k) => `Q${n(256 + half - step * (k + 0.5))} ${n(y + 13 + 6 * Math.sin((Math.PI * (k + 0.5)) / dips))} ${n(256 + half - step * (k + 1))} ${n(y + 6 * Math.sin((Math.PI * (k + 1)) / dips))}`).join(' ');
  return `M208 440 L304 440 C322 458 338 476 ${256 + half} ${y} ${ruffles} C174 476 190 458 208 440 Z`;
};
const gathers = Array.from({ length: 15 }, (_, k) => {
  const x = 212 + k * 6.3;
  return `M${n(x)} 446 Q${n(x + (x - 256) * 0.44)} 472 ${n(x + (x - 256) * 0.86)} 500`;
}).join(' ');

const tee = 'M214 343 Q256 382 298 343 C312 348 318 360 318 372 L310 446 L202 446 L194 372 C194 360 200 348 214 343 Z';
const bolt = 'M263 380 L244 405 L255 405 L247 427 L270 399 L258.6 399 L267 380 Z';
const panel = 'M212 340 C197 346 187 356 184 372 L177 452 Q177 463 188 464 L217 462 C214 432 217 396 233 356 C228 346 220 340 212 340 Z';
const opening = 'M233 356 C217 396 214 432 217 462';
const lapel = 'M212 338 C222 340 232 348 236 360 L226 402 L200 382 L208 371 L196 361 C200 349 205 342 212 338 Z';
const jacket = (mirror) => `<g${mirror ? ' transform="matrix(-1 0 0 1 512 0)"' : ''}>${hide(panel)}${zip(opening)}${shine('M192 400 Q189 424 192 446')}${zip('M190 428 L208 420')}${hide(lapel)}<path d="M212 341 C221 343 230 350 233 360 L224 398 L203 382 L211 371 L199 361" fill="none" stroke="#a899c0" stroke-width="1.4" stroke-dasharray="3 2.6" stroke-linecap="round" opacity=".8"/>${[[206, 379], [228, 384]].map(stud).join('')}</g>`;

const elastic = ([x, y], side) => `<g filter="url(#punkFelt)"><rect x="${x - 11}" y="${y - 6}" width="22" height="12" rx="5.6" fill="#352d40" transform="rotate(${-side * 8} ${x} ${y})"/></g>${star(x, y, 7.4, { turn: side * 0.2, ink: '#eef0fa', edge: '#5c5870' })}`;

export default {
  hair: 'braids',
  styling: { tie: elastic },
  paints: 'cassette',
  gems: ['#ff69ad', '#ffd34f', '#dfe3f0'],
  legs: () => `${fishnets()}${combatBoots()}`,
  torso: () => `${neck()}<g filter="url(#tulleFelt)" opacity=".92"><path d="${layer(508, 86, 9)}" fill="url(#tulleLow)"/></g><g filter="url(#tulleFelt)" opacity=".94"><path d="${layer(493, 80, 8)}" fill="url(#tulleTop)"/></g>
<path d="${gathers}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".5"/><path d="${gathers}" fill="none" stroke="#c93f8c" stroke-width="1.4" stroke-linecap="round" opacity=".4" transform="translate(2.4 0)"/>
<g filter="url(#bandFelt)"><path d="${tee}" fill="#fffafd"/></g><path d="M214 343 Q256 382 298 343" fill="none" stroke="#352d40" stroke-width="5"/>
<path d="${heartPath(256, 404, 47, 44)}" fill="#ff4f98"/><path d="M239 394 Q240 387 247 387" fill="none" stroke="#ffc2de" stroke-width="3.4" stroke-linecap="round"/><path d="${bolt}" fill="#ffd93f" stroke="#352d40" stroke-width="2.4" stroke-linejoin="round"/>
<g filter="url(#hideFelt)"><path d="M204 440 Q256 450 308 440 L309 452 Q256 462 203 452 Z" fill="#352d40"/></g>${[[226, 449], [240, 451], [272, 451], [286, 449]].map(stud).join('')}<rect x="247" y="444" width="18" height="14" rx="3" fill="#dfe3f0" stroke="#5c5870" stroke-width="1.2"/><rect x="251.4" y="448" width="9.2" height="6" rx="1.4" fill="#352d40"/>
${jacket(false)}${jacket(true)}${star(300, 412, 9, { turn: 0.2, ink: '#ff69ad', edge: '#fff' })}<path d="${heartPath(211, 408, 13, 12)}" fill="#ffd93f" stroke="#fff" stroke-width="1.2"/>`,
  // Leather, with a zip at her wrist and a pink lining.
  sleeve(arm) {
    const long = longer(arm, 8);
    const { edges } = cuffOf(long);
    return `${hide(tubePath(arm))}${shine(creases(arm))}${shine([across(arm, 0.3, [0.1, 0.6]), across(arm, 0.62, [0.4, 0.92])].join(' '), 2)}${hide(ribbon(...edges))}${zip(across(arm, 0.8, [0.02, 0.98], 0.03))}<path d="${across(long, 1, [-0.05, 1.05], 0)}" fill="none" stroke="#ff69ad" stroke-width="5"/>`;
  },
};
