// Cherry dress: a white sundress printed with cherries under a blush cardigan,
// a gold heart on a chain, white socks and pink trainers, with her hair down.
import { felt } from '../lib/felt.mjs';
import { ribbon, tubePath } from '../lib/curves.mjs';
import { define, fall, heartPath } from '../lib/svg.mjs';
import { creases, cuffOf } from '../parts/arms.mjs';
import { bareLegs, socks, trainers } from '../parts/legs.mjs';
import { neck } from '../parts/skin.mjs';

const KNIT = '#c9808f';
define('cottonFelt', felt('cottonFelt', { blur: 9, lift: 6, shadow: '#b98a9c', shineAlpha: 0.4, rim: 0.2, seed: 15, grain: 0.75, lite: 0.03, dark: 0.03, grainInk: [0.6, 0.45, 0.5] }));
define('woolFelt', felt('woolFelt', { blur: 8, lift: 5.5, shadow: '#b8596c', shineAlpha: 0.45, seed: 16, grainInk: [0.65, 0.28, 0.34] }));
define('wool', fall('wool', 340, 464, '0 1', ['#fcdcdc', '#f6bfc6']));
define('cotton', fall('cotton', 352, 506, '0 .5 1', ['#fffdfb', '#fff7f4', '#fbe9ea']));

const folds = (d, color = KNIT, width = 2.6, opacity = 0.34) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" opacity="${opacity}" filter="url(#soft1)"/>`;
const wool = (d) => `<g filter="url(#woolFelt)"><path d="${d}" fill="url(#wool)"/></g>`;
const cherries = (x, y, turn = 0, size = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})"><path d="M-4.6 2 Q-2 -6 3 -9 M5 3 Q5.4 -4 3 -9" stroke="#4f9a5a" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M3 -9 Q9 -13.5 13.5 -8 Q8 -4.6 3 -9 Z" fill="#74c47a"/><circle cx="-4.9" cy="5" r="4.7" fill="#e5354f"/><circle cx="5.1" cy="6.4" r="4.7" fill="#cf2444"/><circle cx="-6.3" cy="3.4" r="1.35" fill="#ffd0d6"/><circle cx="3.6" cy="4.8" r="1.35" fill="#ffd0d6"/></g>`;

const neckline = 'M216 362 Q236 351 256 362 Q276 351 296 362';
const scallops = ' q-7 9 -14.2 0'.repeat(11);
const skirt = `M212 416 L300 416 C314 444 328 480 334 506${scallops} C184 480 198 444 212 416 Z`;
const panel = 'M212 342 C198 347 188 356 185 372 L178 450 Q178 460 188 460 L212 460 C212 426 218 390 236 350 C230 343 220 340 212 342 Z';
const placket = 'M236 350 C218 390 212 426 212 460';
const cardigan = (mirror) => `<g${mirror ? ' transform="matrix(-1 0 0 1 512 0)"' : ''}>${wool(panel)}<path d="${placket}" fill="none" stroke="#f7c6cd" stroke-width="7" stroke-linecap="round"/><path d="${placket}" fill="none" stroke="#d9929f" stroke-width="6.4" stroke-dasharray="1 3" opacity=".5"/>${folds('M192 392 Q190 420 188 440')}</g>`;

export default {
  hair: 'down',
  paints: 'flower',
  gems: ['#ff4f7e', '#ffb0c8', '#ff8fb4'],
  legs: () => `${bareLegs()}${socks()}${trainers()}`,
  torso: () => `${neck()}<g filter="url(#cottonFelt)"><path d="${skirt}" fill="url(#cotton)"/><path d="${neckline} L300 420 L212 420 Z" fill="url(#cotton)"/></g>
${folds('M228 428 Q218 462 210 490 M246 428 Q243 464 240 494 M268 428 Q272 464 276 494 M286 428 Q296 462 304 490', '#c79aaa', 3, 0.32)}
${[[256, 398, 0, 0.92], [230, 384, -14, 0.8], [283, 385, 12, 0.8], [222, 446, -10], [257, 452, 8], [292, 445, -6], [203, 487, 10], [238, 491, -12], [274, 492, 10], [310, 486, -8]].map((at) => cherries(...at)).join('')}
<path d="${neckline}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="${neckline}" fill="none" stroke="#f0b9c6" stroke-width="1.4" stroke-dasharray="2.4 2.4" stroke-linecap="round"/>
<path d="M212 419 Q256 427 300 419" fill="none" stroke="#f58fae" stroke-width="6"/><path d="M212 417.4 Q256 425.4 300 417.4" fill="none" stroke="#ffc6d6" stroke-width="1.6"/>
<path d="M256 364 C248 356 241 358 243 364 C244 369 251 368 256 364 C261 368 268 369 269 364 C271 358 264 356 256 364 M255 365 L249 377 M257 365 L262 377" fill="none" stroke="#f0789c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
${cardigan(false)}${cardigan(true)}
<g fill="#fff7f9" stroke="#e3a3b0" stroke-width=".9"><circle cx="296" cy="398" r="2.9"/><circle cx="300" cy="422" r="2.9"/><circle cx="302" cy="446" r="2.9"/></g>
<path d="M232 334 Q240 350 256 353 Q272 350 280 334" fill="none" stroke="#e2ab45" stroke-width="1.7"/><path d="${heartPath(256, 357, 11, 10)}" fill="#f0bb4a" stroke="#c98a1e" stroke-width=".8"/><circle cx="253.6" cy="355" r="1.2" fill="#fff6d8"/>`,
  sleeve(arm) {
    const cuff = cuffOf(arm);
    return `${wool(tubePath(arm))}${folds(creases(arm))}${wool(ribbon(...cuff.edges))}<path d="${cuff.ribs}" fill="none" stroke="#cf8494" stroke-width="1.2" opacity=".5"/>`;
  },
};
