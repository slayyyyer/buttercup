// Garden day: sage overalls over a yellow gingham shirt with its sleeves
// rolled up, daisies in the pocket and round her bun, and yellow rubber boots.
import { felt } from '../lib/felt.mjs';
import { band, ribbon, tubePath } from '../lib/curves.mjs';
import { define, fall, heartPath } from '../lib/svg.mjs';
import { across, bare, onArm, shortSleeve, upTo } from '../parts/arms.mjs';
import { daisy } from '../parts/flowers.mjs';
import { rubberBoots } from '../parts/shoes.mjs';
import { neck } from '../parts/skin.mjs';
import { brush } from '../props/brush.mjs';

const SEAM = '#2f5a3c';
define('sageFelt', felt('sageFelt', { blur: 9, lift: 6, shadow: SEAM, shadowAlpha: 0.48, shine: '#f6ffe6', rim: 0.24, seed: 61, grain: 0.72, grainInk: [0.18, 0.34, 0.2] }));
define('sage', fall('sage', 366, 556, '0 1', ['#a9cf9c', '#83b180']));
define('corduroy', '<pattern id="corduroy" patternUnits="userSpaceOnUse" width="4.6" height="8"><path d="M1 0 V8" stroke="#5b8b60" stroke-width="1" opacity=".38"/><path d="M2.6 0 V8" stroke="#e6f6d6" stroke-width=".9" opacity=".34"/></pattern>');
define('shirtFelt', felt('shirtFelt', { blur: 8, lift: 5.5, shadow: '#b08a5c', shineAlpha: 0.45, rim: 0.2, seed: 62, grain: 0.75, lite: 0.03, dark: 0.03, grainInk: [0.6, 0.48, 0.34] }));
define('shirt', fall('shirt', 340, 420, '0 1', ['#fffdf5', '#fdf0d6']));
define('gingham', '<pattern id="gingham" patternUnits="userSpaceOnUse" width="11" height="11"><path d="M2.75 0 V11" stroke="#f3b93e" stroke-width="5.5" opacity=".42"/><path d="M0 2.75 H11" stroke="#f3b93e" stroke-width="5.5" opacity=".42"/></pattern>');

const gingham = (d) => `<g filter="url(#shirtFelt)"><path d="${d}" fill="url(#shirt)"/></g><path d="${d}" fill="url(#gingham)"/>`;
const sage = (d) => `<g filter="url(#sageFelt)"><path d="${d}" fill="url(#sage)"/></g><path d="${d}" fill="url(#corduroy)"/>`;
const sewn = (d, ink = '#f3f7dc') => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="1.7" stroke-dasharray="3.6 2.8" stroke-linecap="round" opacity=".95"/>`;
const folds = (d) => `<path d="${d}" fill="none" stroke="${SEAM}" stroke-width="2.8" stroke-linecap="round" opacity=".34" filter="url(#soft1)"/>`;

const shirt = 'M214 342 L256 378 L298 342 C314 346 324 356 327 371 L320 402 L314 432 L198 432 L192 402 L185 371 C188 356 198 346 214 342 Z';
define('shirtShape', `<clipPath id="shirtShape"><path d="${shirt}"/></clipPath>`);
const collar = 'M216 339 L254 373 L238 389 Q214 372 206 350 Z M296 339 L258 373 L274 389 Q298 372 306 350 Z';
const bib = 'M217 380 Q256 374 295 380 L305 430 L207 430 Z';
const straps = 'M206 334 C206 354 214 370 225 388 M306 334 C306 354 298 370 287 388';
const pocket = 'M235 396 Q256 400 277 396 L275.5 416 Q275 423 268 423 L244 423 Q237 423 236.5 416 Z';
const waistband = 'M204 423 Q256 431 308 423 L310 435 Q256 443 202 435 Z';
const button = (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="#f3c553" stroke="#a5711a" stroke-width="1"/><circle cx="${x - 1.4}" cy="${y - 1.6}" r="1.5" fill="#fff6d0"/>`;
// Baggy, and tucked into her boots.
const trousers = 'M202 404 L310 404 C322 438 328 482 325 514 Q323 538 313 550 L266 550 C269 524 264 500 256 474 C248 500 243 524 246 550 L199 550 Q189 538 187 514 C184 482 190 438 202 404 Z';
const patch = `<g transform="rotate(-7 292 490)">${gingham('M277 475 H307 V505 H277 Z')}${sewn('M279.4 477.4 H304.6 V502.6 H279.4 Z', '#5f9164')}<path d="${heartPath(292, 490, 13, 12)}" fill="#ff8a5c"/></g>`;

export default {
  hair: 'up',
  styling: { tucked: brush([338, 96], [170, -22], { paint: ['#ffe07a', '#f2b233'], handle: ['#b9e2ae', '#6fae72'], size: 1.05 }), strand: 0 },
  inHair: () => [[197, 58, 0.98, -18], [222, 76, 0.86, 10], [246, 83, 1.06, -6], [272, 82, 0.86, 20], [296, 73, 1.02, 4], [318, 55, 0.88, 24]]
    .map(([x, y, size, turn]) => daisy([x, y], size, turn)).join(''),
  paints: 'hummingbird',
  gems: ['#ffcf3f', '#9be2a4', '#fff6c8'],
  bare: true,
  narrow: true,
  legs: () => `${sage(trousers)}${folds('M256 424 L256 472 M214 500 Q222 506 220 520 M206 520 Q214 528 226 526 M300 500 Q290 508 292 520 M306 524 Q298 530 286 527')}
${sewn('M205 418 C196 454 193 490 196 520 M307 418 C316 454 319 490 316 520 M210 414 Q212 434 198 444 M302 414 Q300 434 314 444')}
${patch}${rubberBoots()}`,
  torso: () => `${neck()}${gingham(shirt)}<path d="M256 378 L256 392" stroke="#c99a4c" stroke-width="1.6" opacity=".6"/>
${gingham(collar)}
<g clip-path="url(#shirtShape)"><path d="${straps}" fill="none" stroke="#54855a" stroke-width="15"/><path d="${straps}" fill="none" stroke="#9cc791" stroke-width="12"/>${sewn(straps)}</g>
${sage(bib)}${sewn('M222.6 385 Q256 379.4 289.4 385 M222 387 L212.6 425 M290 387 L299.4 425')}
${daisy([247, 391], 0.86, -12)}${daisy([266, 393], 0.7, 14)}${sage(pocket)}${sewn('M238 401.4 Q256 405.4 274 401.4')}
${sage(waistband)}${button(226, 388)}${button(286, 388)}`,
  // Rolled up over her elbow, and a daisy on a string round her wrist.
  sleeve(arm) {
    const hers = bare(arm);
    const rolled = `${gingham(ribbon(...band(arm, 0.28, 0.39, 1.8)))}<path d="${across(arm, 0.335, [0.02, 0.98], 0)}" fill="none" stroke="#b98a3c" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>`;
    return `${shortSleeve(arm, `${gingham(tubePath(upTo(arm, 0.37)))}${rolled}`)}<path d="${across(hers, 0.87, [0, 1], 0.03)}" fill="none" stroke="#6fae72" stroke-width="2.6" stroke-linecap="round"/>${daisy(onArm(hers, 0.885, 0.5), 0.46)}`;
  },
};
