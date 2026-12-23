// Snow day: a big cream sweater with hearts and snowflakes knitted round it, a
// berry tartan skirt, plum tights and shearling boots, with her hair in a braid.
import { felt } from '../lib/felt.mjs';
import { band, ribbon, tubePath } from '../lib/curves.mjs';
import { define, fall, n } from '../lib/svg.mjs';
import { pixels } from '../lib/pixels.mjs';
import { creases, cuffOf, longer } from '../parts/arms.mjs';
import { tights } from '../parts/legs.mjs';
import { shearlings } from '../parts/shoes.mjs';
import { neck } from '../parts/skin.mjs';

const RIB = '#b58f7e';
define('creamFelt', felt('creamFelt', { blur: 9, lift: 6, shadow: '#a9705c', shadowAlpha: 0.42, shineAlpha: 0.5, rim: 0.2, seed: 51, grainInk: [0.62, 0.42, 0.34] }));
define('cream', fall('cream', 336, 466, '0 1', ['#fffaf1', '#f7e6d6']));
define('stitches', '<pattern id="stitches" patternUnits="userSpaceOnUse" width="8" height="7"><path d="M0.6 0.6 L4 5.6 L7.4 0.6" fill="none" stroke="#d3b29f" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/></pattern>');
define('tartanFelt', felt('tartanFelt', { blur: 7, shadow: '#5a0f2a', shadowAlpha: 0.5, shineAlpha: 0.34, rim: 0.26, seed: 52, lite: 0.04 }));
define('tartan', '<pattern id="tartan" patternUnits="userSpaceOnUse" width="26" height="24" x="3" y="4"><rect width="26" height="24" fill="#cf3f5e"/><path d="M6.5 0 V24" stroke="#6f1f45" stroke-width="9" opacity=".5"/><path d="M0 7 H26" stroke="#6f1f45" stroke-width="8" opacity=".5"/><path d="M19.5 0 V24 M0 18.5 H26" stroke="#ffe7c4" stroke-width="1.6" opacity=".9"/><path d="M6.5 0 V24 M0 7 H26" stroke="#f3b64a" stroke-width="1.1" opacity=".85"/></pattern>');

// The stitches go over whatever is knitted in, once more and fainter.
const cream = (d) => `<g filter="url(#creamFelt)"><path d="${d}" fill="url(#cream)"/></g>`;
const knit = (d, pattern) => `${cream(d)}<path d="${d}" fill="url(#stitches)"/>${pattern}<path d="${d}" fill="url(#stitches)" opacity=".5"/>`;
const folds = (d) => `<path d="${d}" fill="none" stroke="${RIB}" stroke-width="2.8" stroke-linecap="round" opacity=".4" filter="url(#soft1)"/>`;
const ribs = (d) => `<path d="${d}" fill="none" stroke="${RIB}" stroke-width="1.5" stroke-linecap="round" opacity=".5"/>`;

const body = 'M206 342 Q256 362 306 342 C320 346 330 356 334 373 L338 440 Q339 455 326 459 L186 459 Q173 455 174 440 L178 373 C182 356 192 346 206 342 Z';
define('sweaterShape', `<clipPath id="sweaterShape"><path d="${body}"/></clipPath>`);
const hem = 'M182 449 Q256 461 330 449 L327 469 Q256 480 185 469 Z';
const hemRibs = Array.from({ length: 25 }, (_, k) => `M${n(189 + k * 5.6)} ${n(453 + 8 * Math.sin((k / 24) * Math.PI))} v14`).join(' ');
const collar = 'M222 324 Q256 338 290 324 C300 330 303 350 296 358 Q256 378 216 358 C209 350 212 330 222 324 Z';
const collarRibs = Array.from({ length: 13 }, (_, k) => {
  const x = 219 + (74 * k) / 12;
  const [out, sag] = [x - 256, Math.sin((k / 12) * Math.PI)];
  return `M${n(x - out * 0.06)} ${n(330 + 7 * sag)} Q${n(x + out * 0.05)} ${n(344 + 8 * sag)} ${n(x)} ${n(355 + 11 * sag)}`;
}).join(' ');

// A heart and a snowflake, over and over, with a heart in the middle of her.
const CELL = 4.3;
const REPEAT = ['.BB.BB.....I....', 'BBBBBBB..I.I.I..', 'BBBBBBB...III...', '.BBBBB..IIIIIII.', '..BBB.....III...', '...B.....I.I.I..', '...........I....'];
const dots = ['G...G...G...G...', '................'];
const fairIsle = pixels([...dots, ...REPEAT, ...dots.toReversed()].map((row) => row.repeat(4)), { B: '#dd4a6b', I: '#6fb1e6', G: '#eeb04a' }, 256 - CELL * (2 * 16 + 3.5), 383, CELL);

const skirt = 'M196 452 L316 452 C322 470 331 488 336 503 Q256 517 176 503 C181 488 190 470 196 452 Z';
const pleats = Array.from({ length: 7 }, (_, k) => {
  const x = 200 + k * 18.6;
  return `M${n(x)} 468 L${n(x + (x - 256) * 0.27)} 502`;
}).join(' ');

export default {
  hair: 'braid',
  paints: 'snowflake',
  gems: ['#7cc8ff', '#ffffff', '#c6b2ff'],
  legs: () => `${tights()}${shearlings()}`,
  torso: () => `${neck()}<g filter="url(#tartanFelt)"><path d="${skirt}" fill="url(#tartan)"/></g><path d="${pleats}" fill="none" stroke="#4d0f2b" stroke-width="2.4" stroke-linecap="round" opacity=".45"/><path d="${pleats}" transform="translate(2.4 0)" fill="none" stroke="#ff9aae" stroke-width="1.1" stroke-linecap="round" opacity=".5"/>
${knit(body, `<g clip-path="url(#sweaterShape)" opacity=".94">${fairIsle}</g>`)}
${folds('M196 402 Q202 424 198 444 M316 402 Q310 424 314 444')}
${cream(hem)}${ribs(hemRibs)}
${cream(collar)}${ribs(collarRibs)}`,
  // The cuffs come down over her wrists.
  sleeve(arm) {
    const cuff = cuffOf(longer(arm, 7));
    const stripe = (from, to, ink) => `<path d="${ribbon(...band(arm, from, to, -0.4))}" fill="${ink}" opacity=".92"/>`;
    return `${knit(tubePath(arm), `${stripe(0.66, 0.7, '#6fb1e6')}${stripe(0.72, 0.79, '#dd4a6b')}`)}${folds(creases(arm))}${cream(ribbon(...cuff.edges))}${ribs(cuff.ribs)}`;
  },
};
