// From her waist down: ripped black jeans, flares, three kinds of tights, bare
// legs, socks, and chunky pink trainers on stepped soles. Her other shoes are in
// shoes.mjs.
import { felt } from '../lib/felt.mjs';
import { lerp, rng, smooth } from '../lib/curves.mjs';
import { define, fall, n, pt, star, starPath } from '../lib/svg.mjs';
import { stepped } from '../lib/pixels.mjs';
import { SKIN } from './skin.mjs';

define('denimFelt', felt('denimFelt', { blur: 8, lift: 5, shadow: '#0c0812', shadowAlpha: 0.6, shine: '#cdbfe0', shineAlpha: 0.2, rim: 0.3, seed: 8, grain: 0.75, dark: 0.03, grainInk: [0.05, 0.03, 0.08] }));
define('shoeFelt', felt('shoeFelt', { blur: 5, lift: 3.4, shadow: '#a92a5c', rim: 0.2, seed: 9 }));
define('sockFelt', felt('sockFelt', { blur: 4, lift: 3, shadow: '#b27f97', shadowAlpha: 0.4, shineAlpha: 0.4, rim: 0.2, seed: 9, lite: 0.04, dark: 0.03 }));
define('denim', fall('denim', 420, 592, '0 .5 1', ['#5d5368', '#4a4156', '#3b3347']));
define('shoe', fall('shoe', 580, 612, '0 1', ['#ffb7d0', '#f98bb3']));
define('tightsFelt', felt('tightsFelt', { blur: 8, lift: 5, shadow: '#1d1226', shadowAlpha: 0.55, shine: '#d9c4ea', shineAlpha: 0.26, rim: 0.28, seed: 32, grain: 0.75, dark: 0.03, grainInk: [0.08, 0.05, 0.12] }));
define('tights', fall('tights', 440, 570, '0 1', ['#6d5779', '#574463']));
define('tightsRibs', '<pattern id="tightsRibs" patternUnits="userSpaceOnUse" width="5.4" height="6"><path d="M1 0 V6" stroke="#3f2f4a" stroke-width="1.1" opacity=".5"/><path d="M3.4 0 V6" stroke="#a48fb5" stroke-width=".9" opacity=".35"/></pattern>');
define('duskFelt', felt('duskFelt', { blur: 8, lift: 5, shadow: '#0d1233', shadowAlpha: 0.55, shine: '#c8d4ff', shineAlpha: 0.3, rim: 0.28, seed: 32, grain: 0.75, dark: 0.03, grainInk: [0.06, 0.08, 0.2] }));
define('dusk', fall('dusk', 440, 570, '0 1', ['#3c4a94', '#2c3673']));
define('net', '<pattern id="net" patternUnits="userSpaceOnUse" width="10" height="13"><path d="M0 0 L10 13 M10 0 L0 13" stroke="#2b2130" stroke-width="1.25" opacity=".85"/></pattern>');
define('blueFelt', felt('blueFelt', { blur: 8, lift: 5, shadow: '#1d3f73', shadowAlpha: 0.5, shine: '#eef7ff', shineAlpha: 0.4, rim: 0.26, seed: 36, grain: 0.75, dark: 0.03, grainInk: [0.12, 0.24, 0.44] }));
define('blueDenim', fall('blueDenim', 400, 602, '0 .5 1', ['#8db9e6', '#76a5da', '#95c0ea']));

// A tear in the denim, with its threads across it.
function rip(x, y, w, h, seed) {
  const r = rng(seed);
  const edge = (side) => Array.from({ length: 7 }, (_, k) => [x - side * (w / 2 - (w * k) / 6), y - (k % 6 ? (side * h) / 2 : 0) + (r() - 0.5) * 2.4]);
  const count = Math.max(2, Math.round(h / 3.6));
  const threads = Array.from({ length: count }, (_, k) => {
    const ty = y - h / 2 + ((k + 0.7) * h) / count;
    return `M${n(x - w * 0.42)} ${n(ty)} Q${n(x)} ${n(ty + (r() - 0.3) * 4)} ${n(x + w * 0.42)} ${n(ty + (r() - 0.5) * 2)}`;
  });
  return `<path d="${smooth([...edge(1), ...edge(-1)], { closed: true })}" fill="#f6c6b4" stroke="#1d1724" stroke-width="1.2"/><path d="${threads.join(' ')}" fill="none" stroke="#efe6ee" stroke-width="1.15" opacity=".9"/>`;
}
function splat(x, y, r, color, seed) {
  const q = rng(seed);
  const drops = Array.from({ length: 4 }, () => {
    const a = q() * 6.28;
    const d = r * lerp(1.3, 2.3, q());
    return `<circle cx="${n(x + d * Math.cos(a))}" cy="${n(y + d * Math.sin(a))}" r="${n(r * lerp(0.2, 0.42, q()))}" fill="${color}"/>`;
  });
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>${drops.join('')}`;
}
const fringe = Array.from({ length: 11 }, (_, k) => `M${198 + k * 4} 572 l${(k % 3) - 1} ${4 + ((k * 7) % 4)} M${274 + k * 4} 572 l${(k % 3) - 1} ${4 + ((k * 5) % 4)}`).join(' ');
export const jeans = () => `<g filter="url(#denimFelt)"><path d="M196 420 L316 420 C322 470 317 532 316 574 L272 574 C270 546 263 508 256 474 C249 508 242 546 240 574 L196 574 C195 532 190 470 196 420 Z" fill="url(#denim)"/>
<path d="M256 430 L256 474" stroke="#17121d" stroke-width="2" opacity=".7"/><path d="M205 434 Q212 448 198 456 M307 434 Q300 448 314 456" fill="none" stroke="#17121d" stroke-width="1.8" opacity=".6"/></g>
<path d="M202 436 Q198 510 201 571 M310 436 Q314 510 311 571" fill="none" stroke="#8d7f9b" stroke-width="1.1" stroke-dasharray="2.6 2" opacity=".7"/>
<path d="${fringe}" stroke="#4b4254" stroke-width="1.5" stroke-linecap="round"/>
${rip(220, 494, 29, 8, 3)}${rip(217, 527, 28, 15, 5)}${rip(293, 488, 27, 13, 7)}${rip(295, 538, 28, 8, 9)}
${splat(238, 462, 3.6, '#ff6fa8', 1)}${splat(279, 516, 3.2, '#7fd3ff', 2)}${splat(211, 556, 2.8, '#ffd95e', 4)}${splat(302, 560, 3, '#c5a3ff', 6)}`;

// Light blue ones, wide at the hem, with a star sewn on each leg.
const FLARES = 'M202 404 L310 404 C318 434 320 462 316 494 C317 534 331 566 341 597 Q305 607 267 599 C270 566 264 522 256 478 C248 522 242 566 245 599 Q207 607 171 597 C181 566 195 534 196 494 C192 462 194 434 202 404 Z';
export const flares = () => `<g filter="url(#blueFelt)"><path d="${FLARES}" fill="url(#blueDenim)"/></g>
<path d="M256 420 L256 478" stroke="#3a669f" stroke-width="2" opacity=".7"/><path d="M212 432 Q216 448 200 454 M300 432 Q296 448 312 454" fill="none" stroke="#3a669f" stroke-width="1.8" opacity=".6"/>
<path d="M205 420 C197 460 201 492 201 500 C199 536 188 566 178 594 M307 420 C315 460 311 492 311 500 C313 536 324 566 334 594 M173 591 Q208 601 244.6 593 M339 591 Q304 601 267.4 593" fill="none" stroke="#f3c97a" stroke-width="1.5" stroke-dasharray="3 2.4" opacity=".9"/>
${star(294, 548, 13, { turn: 0.2, width: 1.35 })}${star(217, 520, 9, { turn: -0.25, ink: '#ff7fa8', edge: '#b83a68', width: 1.35 })}
<path d="M226 470 Q232 505 224 540 M283 474 Q279 508 284 526" fill="none" stroke="#4d7ab0" stroke-width="2.6" stroke-linecap="round" opacity=".4" filter="url(#soft1)"/>`;

const LEGS = 'M206 440 L252 440 C253 496 245 530 237 568 L200 568 C196 536 198 490 206 440 Z M306 440 L260 440 C259 496 267 530 275 568 L312 568 C316 536 314 490 306 440 Z';
export const tights = () => `<g filter="url(#tightsFelt)"><path d="${LEGS}" fill="url(#tights)"/></g><path d="${LEGS}" fill="url(#tightsRibs)"/>`;
// Night blue, with gold stars.
define('legsShape', `<clipPath id="legsShape"><path d="${LEGS}"/></clipPath>`);
const STARS = [[218, 497, 4], [236, 512, 3], [212, 527, 3], [229, 541, 4.2], [210, 556, 3], [240, 490, 2.4], [276, 500, 3], [297, 492, 4], [283, 524, 4.2], [303, 520, 3], [291, 548, 3], [279, 557, 2.4], [306, 546, 3]];
export const starTights = () => `<g filter="url(#duskFelt)"><path d="${LEGS}" fill="url(#dusk)"/></g><g clip-path="url(#legsShape)">${STARS
  .map(([x, y, r], k) => `<path d="${starPath(x, y, r, { turn: k * 0.4 })}" fill="${k % 3 ? '#ffd766' : '#fff2c0'}"/>`).join('')}</g>`;
export const bareLegs = () => `<g filter="url(#skinFelt)"><path d="${LEGS}" fill="url(#skinBody)"/></g>
<path d="M211 527 Q220 532 230 527 M282 527 Q292 532 301 527" fill="none" stroke="${SKIN.crease}" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>`;
export const fishnets = () => `${bareLegs()}<path d="${LEGS}" fill="#2b2130" opacity=".12"/><path d="${LEGS}" fill="url(#net)"/><path d="${LEGS}" fill="none" stroke="#2b2130" stroke-width="1.2" opacity=".6"/>`;

// White ribbed socks, turned over at the top.
export const socks = () => [218, 294].map((cx) => {
  const ribs = (spread, y0, y1) => Array.from({ length: 9 }, (_, k) => `M${n(cx + (k - 4) * spread)} ${y0} L${n(cx + (k - 4) * 4.7)} ${y1}`).join(' ');
  return `<g filter="url(#sockFelt)"><path d="M${cx - 20} 552 L${cx + 20} 552 L${cx + 22} 594 L${cx - 22} 594 Z" fill="#fffafc"/></g><path d="${ribs(4.4, 565, 590)}" stroke="#dcc3d0" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>
<g filter="url(#sockFelt)"><rect x="${cx - 22}" y="546" width="44" height="17" rx="6" fill="#fff"/></g><path d="${ribs(4.6, 549.5, 560.5)}" stroke="#e2cbd7" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>`;
}).join('');

function trainer(cx, side) {
  const m = (x) => cx + side * x;
  const sole = stepped([[[m(-41), 607], [m(38), 607], [m(38), 625], [m(-41), 625]]], { cell: 4.5, ox: cx, oy: 607, round: 1.4 });
  const steps = [[-41, 611.5], [-27.5, 611.5], [-27.5, 616], [-9.5, 616], [-9.5, 611.5], [13, 611.5], [13, 616], [38, 616]].map(([x, y]) => pt([m(x), y])).join(' L');
  const upper = `M${m(-15)} 582 C${m(-20)} 592 ${m(-38)} 594 ${m(-39)} 611 L${m(37)} 611 C${m(37)} 598 ${m(28)} 592 ${m(19)} 582 Z`;
  return `<g transform="translate(${cx} 625) scale(1.1) translate(${-cx} -625)"><g filter="url(#shoeFelt)">
<path d="${upper}" fill="url(#shoe)"/>
<path d="M${m(-39)} 611 C${m(-38)} 598 ${m(-28)} 595 ${m(-20)} 595 C${m(-13)} 597 ${m(-10)} 604 ${m(-10)} 611 Z" fill="#ffd3e2"/>
<path d="M${m(12)} 585 C${m(20)} 594 ${m(23)} 602 ${m(24)} 611 L${m(37)} 611 C${m(37)} 598 ${m(28)} 592 ${m(19)} 582 Z" fill="#f0719f"/>
<path d="M${m(-13)} 583 L${m(12)} 583 L${m(5)} 606 Q${m(-3)} 610 ${m(-9)} 604 Z" fill="#ffe3ec"/></g>
<path d="M${m(-12)} 588 L${m(8)} 591 M${m(-11)} 594 L${m(7)} 596.5 M${m(-10)} 600 L${m(5)} 602 M${m(-10)} 591 L${m(8)} 587" fill="none" stroke="#fff" stroke-width="2.7" stroke-linecap="round"/>
<path d="M${m(-3)} 588 C${m(-14)} 579 ${m(-20)} 584 ${m(-15)} 588 C${m(-11)} 591 ${m(-6)} 590 ${m(-3)} 588 C${m(6)} 578 ${m(13)} 582 ${m(9)} 587 C${m(6)} 590 ${m(1)} 590 ${m(-3)} 588" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
<g filter="url(#shoeFelt)"><path d="${sole}" fill="#ff8db4"/></g><path d="M${steps}" fill="none" stroke="#ffe6ef" stroke-width="2.2" stroke-linejoin="round"/></g>`;
}
export const trainers = () => `${trainer(212, 1)}${trainer(300, -1)}`;
