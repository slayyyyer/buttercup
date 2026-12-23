// Pajama party: lilac satin pajamas with moons and stars on them, bunny
// slippers, and half of her hair twisted up in a satin scrunchie.
import { felt } from '../lib/felt.mjs';
import { ribbon, tubePath } from '../lib/curves.mjs';
import { define, fall, heartPath, n, starPath } from '../lib/svg.mjs';
import { creases, cuffOf, longer } from '../parts/arms.mjs';
import { knot } from '../parts/hair.mjs';
import { bunnies } from '../parts/shoes.mjs';
import { neck } from '../parts/skin.mjs';

const SEAM = '#6f5cc0';
define('satinFelt', felt('satinFelt', { blur: 9, lift: 6, shadow: '#5d49b0', shadowAlpha: 0.46, shine: '#ffffff', shineAlpha: 0.72, rim: 0.22, seed: 96, grain: 0.8, lite: 0.03, dark: 0.02, grainInk: [0.4, 0.34, 0.66] }));
define('satin', fall('satin', 340, 600, '0 .4 1', ['#d3cbff', '#bdb1f7', '#c9c0fc']));
define('dreams', `<pattern id="dreams" patternUnits="userSpaceOnUse" width="38" height="40" patternTransform="rotate(-8)"><path d="M10 5 a7 7 0 1 0 6.6 9.6 a5.6 5.6 0 0 1 -6.6 -9.6 Z" fill="#fff0a8"/><path d="${starPath(29, 28, 5.4, { turn: 0.2 })}" fill="#fff"/><path d="${starPath(30, 7, 2.8)}" fill="#ffd0ea"/><path d="${starPath(9, 31, 3, { turn: 0.4 })}" fill="#fff0a8"/></pattern>`);
define('silkFelt', felt('silkFelt', { blur: 3.2, lift: 2.6, shadow: '#5d49b0', shadowAlpha: 0.5, shine: '#ffffff', shineAlpha: 0.7, rim: 0.24, seed: 97, lite: 0.03, dark: 0.03, margin: 0.3 }));

const satin = (d) => `<g filter="url(#satinFelt)"><path d="${d}" fill="url(#satin)"/></g><path d="${d}" fill="url(#dreams)" opacity=".92"/>`;
const piping = (d, width = 2.8) => `<path d="${d}" fill="none" stroke="${SEAM}" stroke-width="${n(width + 1.4)}" stroke-linecap="round" stroke-linejoin="round" opacity=".5"/><path d="${d}" fill="none" stroke="#fff" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const folds = (d) => `<path d="${d}" fill="none" stroke="${SEAM}" stroke-width="3" stroke-linecap="round" opacity=".34" filter="url(#soft1)"/><path d="${d}" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".5" transform="translate(-3.4 -1)" filter="url(#soft1)"/>`;

// Long enough to hide the cuff of a hand on her hip.
const shirt = 'M212 342 L256 376 L300 342 C316 346 326 356 329 371 L337 470 Q296 480 256 477 Q216 480 175 470 L183 371 C186 356 196 346 212 342 Z';
const trousers = 'M200 420 L312 420 C322 462 327 520 329 588 Q299 597 268 589 C267 548 262 514 256 486 C250 514 245 548 244 589 Q213 597 183 588 C185 520 190 462 200 420 Z';
const hems = 'M185 576 Q214 585 244 577 M268 577 Q298 585 327 576';
const lapel = (s) => `M${256 + s * 44} 340 L${256 + s * 50} 356 L${256 + s * 34} 372 L${256 + s * 42} 379 L256 402 L${256 + s * 2} 386 Z`;
const pocket = 'M277 402 L307 400 L308 424 Q308 429 303 430 L284 431 Q279 431 278.6 426 Z';
const button = (y) => `<circle cx="256" cy="${y}" r="4.2" fill="#fff" stroke="${SEAM}" stroke-width="1"/><circle cx="254.7" cy="${y}" r=".8" fill="${SEAM}"/><circle cx="257.3" cy="${y}" r=".8" fill="${SEAM}"/>`;

// A knot of hair on top, with a scrunchie round its foot. It is small enough
// for the pill of the compact window to fit above it.
const top = knot([284, 7], [0.7, 0.72], 14);
// Its two ruffled edges, from her right to her left, and the folds between them.
const edge = (y, sag, deep, count, out) => Array.from({ length: count * 2 + 1 }, (_, k) => {
  const t = k / (count * 2);
  return [284 - 45 - out + (90 + out * 2) * t, y + sag * Math.sin(Math.PI * t) + (k % 2 ? deep : 0)];
});
const [high, low] = [edge(21, 11, -6, 7, 0), edge(41, 15, 6.5, 8, 2)];
const gathers = Array.from({ length: 13 }, (_, k) => {
  const t = (k + 1) / 14;
  const sag = Math.sin(Math.PI * t);
  return `M${n(243 + 82 * t)} ${n(24 + 12 * sag)} Q${n(242 + 84 * t + (k % 2 ? 2 : -2))} ${n(34 + 13 * sag)} ${n(240 + 88 * t)} ${n(42 + 15 * sag)}`;
}).join(' ');
const scrunchie = `<path d="${ribbon(high, low)}" fill="#6e2c12" opacity=".4" transform="translate(0 5)" filter="url(#soft4)"/><g filter="url(#silkFelt)"><path d="${ribbon(high, low)}" fill="#b9abf7"/></g><path d="${gathers}" fill="none" stroke="${SEAM}" stroke-width="1.7" stroke-linecap="round" opacity=".55"/><path d="${gathers}" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" opacity=".6" transform="translate(-2.4 0)"/>`;

export default {
  hair: 'down',
  styling: { id: 'half', topping: top },
  inHair: () => scrunchie,
  paints: 'moon',
  gems: ['#b9adff', '#ffe58a', '#ffc4e4'],
  legs: () => `${bunnies()}${satin(trousers)}${folds('M256 440 L256 486 M216 520 Q212 548 216 566 M298 516 Q302 546 297 566')}${piping(hems)}`,
  torso: () => `${neck()}${satin(shirt)}
${folds('M200 404 Q208 430 203 456 M316 452 Q307 459 309 468 M224 448 Q238 460 246 458')}
${piping('M256 402 L256 476', 2.4)}${piping('M177 464 Q216 474 256 471 Q296 474 335 464', 2.4)}
<g filter="url(#silkFelt)"><path d="${lapel(-1)}" fill="#cfc6ff"/><path d="${lapel(1)}" fill="#cfc6ff"/></g>${piping('M206 356 L222 372 L214 379 L256 402 L298 379 L290 372 L306 356', 2.2)}
<g filter="url(#silkFelt)"><path d="${pocket}" fill="#cfc6ff"/></g>${piping('M278 406 L306.6 404', 2)}<path d="${heartPath(292.6, 419, 13, 12)}" fill="#ff86bd"/>
${button(415)}${button(437)}${button(459)}`,
  sleeve(arm) {
    const { edges } = cuffOf(longer(arm, 8));
    const line = edges.map((edge) => edge[0]);
    return `${satin(tubePath(arm))}${folds(creases(arm))}<g filter="url(#silkFelt)"><path d="${ribbon(...edges)}" fill="#cfc6ff"/></g>${piping(`M${line[0].map(n).join(' ')} L${line[1].map(n).join(' ')}`, 2.4)}`;
  },
};
