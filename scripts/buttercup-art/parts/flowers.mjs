// Flowers she wears: a felt rose, and felt daisies.
import { felt } from '../lib/felt.mjs';
import { define, n } from '../lib/svg.mjs';

define('roseFelt', felt('roseFelt', { blur: 2.6, lift: 2, shadow: '#b3124f', shadowAlpha: 0.42, shine: '#ffe6ea', shineAlpha: 0.5, rim: 0.2, seed: 21, lite: 0.04, dark: 0.03, margin: 0.25 }));
define('roseLeafFelt', felt('roseLeafFelt', { blur: 2.4, lift: 1.8, shadow: '#1f5a35', shadowAlpha: 0.5, rim: 0.24, seed: 23, lite: 0.04, dark: 0.03, margin: 0.25, line: 0.8 }));
define('daisyFelt', felt('daisyFelt', { blur: 1.8, lift: 1.4, shadow: '#a98a6a', shadowAlpha: 0.45, shineAlpha: 0.5, rim: 0.2, seed: 24, lite: 0.03, dark: 0.03, margin: 0.25 }));

// A ring of petals, each `r` long and `w` to either side, with a small `tip`.
const petal = (r, w, tip) => `M0 2 C${n(-w)} ${n(-r * 0.15)} ${n(-w)} ${n(-r * 0.8)} ${n(-w * 0.34)} ${n(-r * 0.95)} Q${n(-w * 0.08)} ${n(-r)} 0 ${n(-r - tip)} Q${n(w * 0.08)} ${n(-r)} ${n(w * 0.34)} ${n(-r * 0.95)} C${n(w)} ${n(-r * 0.8)} ${n(w)} ${n(-r * 0.15)} 0 2 Z`;
const petals = (count, turn, shape, fills) => `<g filter="url(#roseFelt)">${Array.from({ length: count }, (_, k) => `<path transform="rotate(${n(turn + (360 * k) / count)})" d="${petal(...shape)}" fill="${fills[k % fills.length]}" stroke="#a5184b" stroke-opacity=".5" stroke-width="1"/>`).join('')}</g>`;

// A rose, turned by `turn`, with a leaf at each angle in `leaves`.
export const rose = ([x, y], size, { turn = 0, leaves = [] } = {}) => `<g transform="translate(${x} ${y}) scale(${size})"><circle cy="4" r="22" fill="#6e2c12" opacity=".5" filter="url(#soft4)"/>
<g filter="url(#roseLeafFelt)">${leaves.map((at) => `<path transform="rotate(${at})" d="M0 -8 C-11 -14 -9 -29 0 -34 C9 -29 11 -14 0 -8 Z" fill="#6fb572"/>`).join('')}</g><g transform="rotate(${turn})">
${petals(6, 0, [21, 15, 4.6], ['#ff2f78', '#ff4a8a', '#ff3a80'])}
${petals(5, 26, [15.6, 12, 3.2], ['#ff6696', '#ff7aa4', '#ff5c90'])}
${petals(4, 10, [10, 8.6, 1.4], ['#ffa0b4', '#ff8aa6'])}
<path d="M1.2 -0.6 C2.6 -3.4 -3.2 -4.4 -3.8 -0.4 C-4.2 3.6 3.2 4.6 4.8 0.6 C5.8 -3.4 2 -6.8 -2 -6.4" fill="none" stroke="#bf2154" stroke-width="1.5" stroke-linecap="round"/></g></g>`;

export const daisy = ([x, y], size, turn = 0) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${turn}) scale(${size})"><circle cy="2.4" r="11.5" fill="#5e2a12" opacity=".34" filter="url(#soft1)"/><g filter="url(#daisyFelt)">${Array.from({ length: 9 }, (_, k) => `<ellipse transform="rotate(${40 * k})" cy="-8.6" rx="3.9" ry="6.4" fill="${k % 2 ? '#fffdf6' : '#fff6e9'}" stroke="#d9c3a4" stroke-opacity=".7" stroke-width=".7"/>`).join('')}</g><g filter="url(#daisyFelt)"><circle r="5" fill="#ffc93f"/></g><circle cx="-1.4" cy="-1.6" r="1.4" fill="#fff0b0"/></g>`;
