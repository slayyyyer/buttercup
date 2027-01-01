// Love letter: a soft rose cardigan over a little heart-print dress, with a
// tiny bow in her bun, warm socks and ballet slippers.
import { felt } from '../lib/felt.mjs';
import { ribbon, tubePath } from '../lib/curves.mjs';
import { define, fall, heartPath } from '../lib/svg.mjs';
import { creases, cuffOf, longer } from '../parts/arms.mjs';
import { bareLegs, socks } from '../parts/legs.mjs';
import { balletSlippers } from '../parts/shoes.mjs';
import { neck } from '../parts/skin.mjs';

define('letterFelt', felt('letterFelt', { blur: 8, lift: 5.4, shadow: '#9b5366', shadowAlpha: 0.44, shineAlpha: 0.5, rim: 0.22, seed: 111, grain: 0.74, lite: 0.04, dark: 0.03, grainInk: [0.55, 0.25, 0.34] }));
define('letterDress', fall('letterDress', 348, 520, '0 .52 1', ['#fff8ef', '#ffebdf', '#f6d7d9']));
define('letterKnit', fall('letterKnit', 340, 462, '0 .55 1', ['#ed9caf', '#d87992', '#bd5c79']));
define('letterHearts', '<pattern id="letterHearts" patternUnits="userSpaceOnUse" width="28" height="27"><path d="M7 9 C7 5 12 4 14 8 C16 4 21 5 21 9 C21 13 14 18 14 18 C14 18 7 13 7 9 Z" fill="#e9879b" opacity=".68"/><circle cx="4" cy="22" r="1.2" fill="#e4ba79"/><circle cx="25" cy="4" r="1" fill="#e4ba79"/></pattern>');

const neckline = 'M212 342 Q236 352 256 372 Q276 352 300 342';
const bodice = `${neckline} C316 346 326 359 328 376 L318 427 Q256 439 194 427 L184 376 C186 359 196 346 212 342 Z`;
const skirt = 'M196 420 L316 420 C327 445 336 480 342 507 Q256 524 170 507 C176 480 185 445 196 420 Z';
const cardigan = (side) => {
  const x = (v) => 256 + side * v;
  return `M${x(42)} 346 C${x(61)} 348 ${x(71)} 365 ${x(70)} 385 L${x(64)} 428 Q256 436 ${x(8)} 430 L${x(7)} 405 C${x(18)} 387 ${x(30)} 365 ${x(42)} 346 Z`;
};
const folds = (d) => `<path d="${d}" fill="none" stroke="#9e526d" stroke-width="2.5" stroke-linecap="round" opacity=".35" filter="url(#soft1)"/>`;

export default {
  hair: 'up',
  inHair: () => `<g transform="translate(318 67) rotate(-12)"><path d="M0 0 C-16 -13 -27 -3 -20 6 C-15 12 -5 8 0 3 C5 8 15 12 20 6 C27 -3 16 -13 0 0 Z" fill="#e9789b" stroke="#a74462" stroke-width="1.6"/><circle r="3.1" fill="#ffd879" stroke="#c18a30" stroke-width=".8"/></g>`,
  paints: 'heart',
  gems: ['#ffd4dd', '#f08aa9', '#fff1bf'],
  legs: () => `${bareLegs()}${socks()}${balletSlippers()}`,
  torso: () => `${neck()}<g filter="url(#letterFelt)"><path d="${skirt}" fill="url(#letterDress)"/><path d="${skirt}" fill="url(#letterHearts)"/><path d="${bodice}" fill="url(#letterDress)"/></g>
${folds('M210 438 Q224 448 240 444 M302 438 Q288 448 272 444 M220 462 Q216 480 212 496 M282 456 Q284 478 286 496 M302 461 Q308 480 312 495')}
<path d="M190 478 Q256 492 322 478 M176 505 Q256 522 336 505" fill="none" stroke="#fff7ef" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>
<g filter="url(#letterFelt)"><path d="${cardigan(-1)}" fill="url(#letterKnit)"/><path d="${cardigan(1)}" fill="url(#letterKnit)"/></g>
<path d="M250 389 L247 427 M262 389 L265 427" fill="none" stroke="#f5c2c9" stroke-width="1.2" opacity=".7"/>
<g fill="#fff5ec" stroke="#b75e77" stroke-width="1"><circle cx="256" cy="398" r="3.5"/><circle cx="256" cy="415" r="3.5"/></g>
<path d="${heartPath(291, 405, 14, 12)}" fill="#f8d4d9" stroke="#a84f69" stroke-width="1.2"/><path d="M287 404 Q291 400 295 404" fill="none" stroke="#fff8f2" stroke-width="1.5" stroke-linecap="round"/>
<path d="M230 340 Q238 355 256 358 Q274 355 282 340" fill="none" stroke="#e6b352" stroke-width="1.8"/><path d="${heartPath(256, 363, 10, 9)}" fill="#ee8da2" stroke="#b65f75" stroke-width=".8"/>`,
  sleeve(arm) {
    const cuff = cuffOf(longer(arm, 8));
    return `<g filter="url(#letterFelt)"><path d="${tubePath(arm)}" fill="url(#letterKnit)"/></g>${folds(creases(arm))}<path d="${ribbon(...cuff.edges)}" fill="#ffe9e8" stroke="#bd7185" stroke-width="1.3"/><path d="${cuff.ribs}" fill="none" stroke="#d99aaa" stroke-width="1.1" opacity=".7"/>`;
  },
};
