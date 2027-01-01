// Tea garden: a little rose gingham pinafore over a cream blouse, with a
// scalloped apron, tiny daisies and matching flowers tucked into her braid.
import { felt } from '../lib/felt.mjs';
import { band, ribbon, tubePath } from '../lib/curves.mjs';
import { define, fall, n } from '../lib/svg.mjs';
import { across, bare, creases, onArm, puffed, shortSleeve } from '../parts/arms.mjs';
import { daisy } from '../parts/flowers.mjs';
import { bareLegs, socks } from '../parts/legs.mjs';
import { balletSlippers } from '../parts/shoes.mjs';
import { neck } from '../parts/skin.mjs';

define('teaFelt', felt('teaFelt', { blur: 8, lift: 5.5, shadow: '#914e62', shadowAlpha: 0.42, shineAlpha: 0.5, rim: 0.22, seed: 113, grain: 0.76, lite: 0.04, dark: 0.03, grainInk: [0.5, 0.26, 0.34] }));
define('teaCream', fall('teaCream', 340, 520, '0 .55 1', ['#fffdf4', '#f5e9d5', '#e8cfb9']));
define('teaRose', fall('teaRose', 364, 518, '0 .52 1', ['#f39aad', '#df718d', '#bf506f']));
define('teaGingham', '<pattern id="teaGingham" patternUnits="userSpaceOnUse" width="18" height="18"><path d="M4.5 0 V18 M13.5 0 V18 M0 4.5 H18 M0 13.5 H18" stroke="#bd4167" stroke-width="7" opacity=".42"/><path d="M0 9 H18 M9 0 V18" stroke="#fff8ef" stroke-width="1.3" opacity=".9"/></pattern>');

const neckline = 'M212 342 Q236 353 256 373 Q276 353 300 342';
const blouse = `${neckline} C316 346 326 359 328 376 L316 427 Q256 437 196 427 L184 376 C186 359 196 346 212 342 Z`;
const skirt = 'M196 418 L316 418 C329 445 337 480 343 505 Q256 523 169 505 C175 480 183 445 196 418 Z';
const apron = 'M224 365 Q256 356 288 365 L298 425 Q256 435 214 425 Z';
const apronSkirt = 'M232 416 L280 416 C290 443 297 477 302 495 Q256 510 210 495 C215 477 222 443 232 416 Z';
const bibPocket = 'M240 393 Q256 389 272 393 L270 410 Q256 414 242 410 Z';
const folds = (d) => `<path d="${d}" fill="none" stroke="#8f5261" stroke-width="2.4" stroke-linecap="round" opacity=".31" filter="url(#soft1)"/>`;

export default {
  hair: 'braid',
  inHair: () => `${daisy([367, 149], 0.66, 16)}${daisy([378, 167], 0.4, -9)}`,
  paints: 'flower',
  gems: ['#f5c653', '#f1a5b8', '#9ed89c'],
  legs: () => `${bareLegs()}${socks()}${balletSlippers()}`,
  torso: () => `${neck()}<g filter="url(#teaFelt)"><path d="${skirt}" fill="url(#teaRose)"/><path d="${skirt}" fill="url(#teaGingham)"/><path d="${blouse}" fill="url(#teaCream)"/><path d="${apronSkirt}" fill="#fff5e8"/><path d="${apron}" fill="#fff5e8"/></g>
${folds('M207 438 Q220 450 236 445 M305 438 Q292 450 276 445 M220 457 Q215 480 210 496 M282 455 Q285 479 287 497 M302 458 Q308 482 313 497')}
<path d="M177 500 Q256 518 335 500 M174 505 Q256 523 338 505" fill="none" stroke="#f8d8d3" stroke-width="2.2" stroke-linecap="round"/>
<path d="M218 424 Q256 434 294 424" fill="none" stroke="#c9657d" stroke-width="4.4" stroke-linecap="round"/><path d="M218 423 Q256 433 294 423" fill="none" stroke="#ffe5df" stroke-width="1.4"/>
<path d="${bibPocket}" fill="#f5d8d2" stroke="#cb8290" stroke-width="1.2" stroke-linejoin="round"/><path d="M242 393 Q256 397 270 393" fill="none" stroke="#fff9f0" stroke-width="1.4" stroke-dasharray="2 2"/>
${daisy([256, 402], 0.34, 8)}
<path d="M230 340 Q239 354 256 359 Q273 354 282 340" fill="none" stroke="#cf8791" stroke-width="1.7"/><path d="M232 343 Q240 357 256 362 Q272 357 280 343" fill="none" stroke="#fff9ef" stroke-width="1.8" stroke-linecap="round"/>`,
  sleeve(arm) {
    const puff = puffed(arm, 0.33, 8);
    const hers = bare(arm);
    const cuff = ribbon(...band(arm, 0.31, 0.38, 1.1));
    const bracelet = across(hers, 0.84, [0.05, 0.95], 0.03);
    const [x, y] = onArm(hers, 0.85, 0.5);
    return `${shortSleeve(arm, `<g filter="url(#teaFelt)"><path d="${tubePath(puff)}" fill="url(#teaCream)"/></g>${folds(creases(arm))}<path d="${cuff}" fill="#fff8ed" stroke="#cfb997" stroke-width="1"/>`)}<path d="${bracelet}" fill="none" stroke="#d18498" stroke-width="2.4" stroke-linecap="round"/>${daisy([x, y], 0.27, 0)}`;
  },
};
