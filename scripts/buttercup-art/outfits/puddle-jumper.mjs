// Puddle jumper: a sky-blue raincoat with sunny yellow toggles and boots, a
// striped lining, and a raindrop clip in her hair.
import { felt } from '../lib/felt.mjs';
import { ribbon, tubePath } from '../lib/curves.mjs';
import { define, fall, heartPath } from '../lib/svg.mjs';
import { creases, cuffOf, longer } from '../parts/arms.mjs';
import { tights } from '../parts/legs.mjs';
import { rubberBoots } from '../parts/shoes.mjs';
import { neck } from '../parts/skin.mjs';

define('puddleFelt', felt('puddleFelt', { blur: 8, lift: 5.6, shadow: '#2f6178', shadowAlpha: 0.46, shine: '#ecffff', shineAlpha: 0.55, rim: 0.24, seed: 112, grain: 0.74, lite: 0.04, dark: 0.03, grainInk: [0.12, 0.3, 0.42] }));
define('puddleBlue', fall('puddleBlue', 340, 520, '0 .55 1', ['#a9e2f3', '#72c7e0', '#53a9cc']));
define('puddleLining', fall('puddleLining', 360, 480, '0 1', ['#fff2b7', '#f7d66f']));
define('puddleStripe', '<pattern id="puddleStripe" patternUnits="userSpaceOnUse" width="16" height="16" patternTransform="rotate(28)"><path d="M0 4 H16 M0 12 H16" stroke="#fff5cf" stroke-width="4" opacity=".8"/></pattern>');

const coat = 'M213 342 Q256 364 299 342 C320 346 332 360 336 382 L346 492 Q256 519 166 492 L176 382 C180 360 192 346 213 342 Z';
const collar = 'M215 342 L256 372 L241 390 Q218 372 204 350 Z M297 342 L256 372 L271 390 Q294 372 308 350 Z';
const seam = 'M256 372 L256 499';
const pockets = ['M190 431 Q209 426 226 434 L222 460 Q206 467 187 459 Z', 'M286 434 Q303 426 322 431 L325 459 Q306 467 290 460 Z'];
const folds = (d) => `<path d="${d}" fill="none" stroke="#387f9b" stroke-width="2.5" stroke-linecap="round" opacity=".34" filter="url(#soft1)"/>`;

export default {
  hair: 'down',
  styling: { id: 'rain-wind', wind: 13 },
  inHair: () => `<g transform="translate(355 142) rotate(16)"><path d="M0 1 C-10 -6 -10 -16 -4 -20 C0 -23 4 -20 4 -16 C10 -14 12 -6 8 1 Z" fill="#f3cf59" stroke="#bd8d2d" stroke-width="1.2"/><path d="M0 0 L-2 17" stroke="#ae7c29" stroke-width="2" stroke-linecap="round"/><path d="M-12 2 Q0 8 12 2" fill="none" stroke="#fff5cc" stroke-width="1.2" stroke-linecap="round"/></g>`,
  paints: 'rainbow',
  gems: ['#b8e9f6', '#f8d566', '#c5b5f3'],
  legs: () => `${tights()}${rubberBoots()}`,
  torso: () => `${neck()}<g filter="url(#puddleFelt)"><path d="${coat}" fill="url(#puddleBlue)"/><path d="${coat}" fill="url(#puddleStripe)" opacity=".38"/></g>
${folds('M190 399 Q202 413 196 431 M322 399 Q310 413 316 431 M212 476 Q230 486 242 480 M300 476 Q282 486 270 480')}
<path d="M256 372 L256 499" fill="none" stroke="#438eac" stroke-width="3.2" stroke-linecap="round"/>
<path d="M256 372 L256 499" fill="none" stroke="#e3f7f8" stroke-width="1.2" stroke-dasharray="2 3"/>
<path d="${collar}" fill="url(#puddleLining)" stroke="#d6ae48" stroke-width="1.1" stroke-linejoin="round"/><path d="${collar}" fill="url(#puddleStripe)" opacity=".6"/>
${pockets.map((d) => `<g filter="url(#puddleFelt)"><path d="${d}" fill="#8ed5e8" stroke="#438eac" stroke-width="1.5" stroke-linejoin="round"/></g>`).join('')}
<path d="M190 431 Q208 436 225 431 M288 431 Q305 436 322 431" fill="none" stroke="#e5f7f7" stroke-width="1.6" stroke-dasharray="2 2"/>
<path d="M175 480 Q256 496 337 480 M168 491 Q256 516 344 491" fill="none" stroke="#ffec9a" stroke-width="3.2" stroke-linecap="round"/>
${[386, 409, 432].map((y) => `<g><circle cx="256" cy="${y}" r="5.4" fill="#f3cf59" stroke="#aa7c26" stroke-width="1"/><path d="M253 ${y} Q256 ${y - 3} 259 ${y}" fill="none" stroke="#fff4bc" stroke-width="1.2" stroke-linecap="round"/></g>`).join('')}
<path d="${heartPath(304, 448, 18, 15)}" fill="#fff4c8" stroke="#d9ae42" stroke-width="1.2"/><path d="M296 449 Q304 442 312 449" fill="none" stroke="#75bfd7" stroke-width="1.5" stroke-linecap="round"/>`,
  sleeve(arm) {
    const cuff = cuffOf(longer(arm, 9));
    return `<g filter="url(#puddleFelt)"><path d="${tubePath(arm)}" fill="url(#puddleBlue)"/></g>${folds(creases(arm))}<path d="${ribbon(...cuff.edges)}" fill="url(#puddleLining)" stroke="#438eac" stroke-width="1.2"/><path d="${cuff.ribs}" fill="none" stroke="#fff3c0" stroke-width="1.2" opacity=".8"/>`;
  },
};
