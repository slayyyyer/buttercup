// The things she picks up: a sketchbook, a mug, a cushion, a tube of paint, and
// her watering can and potted sprout. Each is drawn round its own middle.
import { felt } from '../lib/felt.mjs';
import { define, fade, heartPath, n, stops } from '../lib/svg.mjs';
import { painted } from './painting.mjs';

const at = ([x, y], size = 1, turn = 0) => `transform="translate(${x} ${y})${turn ? ` rotate(${turn})` : ''}${size === 1 ? '' : ` scale(${size})`}"`;
const thing = (id, shadow, more = {}) => define(id, felt(id, { blur: 5, lift: 3.6, shadow, shadowAlpha: 0.45, rim: 0.24, seed: 7, margin: 0.15, ...more }));
const across = (id, x0, x1, offsets, colors) => define(id, `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x0}" y1="0" x2="${x1}" y2="0">${stops(offsets, colors)}</linearGradient>`);

// ---------------------------------------------------------------- the sketchbook
thing('coverFelt', '#553393', { blur: 4, lift: 3 });
thing('pagesFelt', '#c08c78', { blur: 5, lift: 3, shadowAlpha: 0.4, lite: 0.03, dark: 0.03 });
define('cover', fade('cover', '0 1', ['#cfb8f5', '#a27fd8']));
across('pages', -70, 70, '0 .3 .48 .5 .52 .7 1', ['#fffaf0', '#fff6e8', '#f2d6cd', '#dfaeb0', '#f2d6cd', '#fff6e8', '#fffaf0']);
// Open towards her, with a picture on the page at the right.
export const sketchbook = (place, what) => `<g ${at(place)}>
<g filter="url(#coverFelt)"><path d="M0 -31 C-14 -42 -46 -45 -72 -39 Q-77 -38 -77 -33 L-79 27 Q-79 33 -73 32 C-44 28 -14 32 0 43 C14 32 44 28 73 32 Q79 33 79 27 L77 -33 Q77 -38 72 -39 C46 -45 14 -42 0 -31 Z" fill="url(#cover)"/></g>
<g filter="url(#pagesFelt)"><path d="M0 -29 C-13 -39 -42 -41 -66 -36 Q-70 -35 -70 -31 L-71 21 Q-71 25 -67 24 C-42 20 -13 25 0 35 C13 25 42 20 67 24 Q71 25 71 21 L70 -31 Q70 -35 66 -36 C42 -41 13 -39 0 -29 Z" fill="url(#pages)"/></g>
<path d="M-56 -22 Q-34 -25 -14 -18 M-57 -9 Q-34 -12 -14 -5 M-57 4 Q-36 1 -22 5" fill="none" stroke="#ae8edb" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="8 6"/>
${painted(what, [37, -7], 3.6)}</g>`;

// ---------------------------------------------------------------- the mug
thing('mugFelt', '#8f2350', { blur: 6, lift: 4.5 });
thing('steamFelt', '#c8487f', { blur: 2.2, lift: 1.8, shineAlpha: 0.9, rim: 0.3, margin: 0.5, line: 0 });
define('mugPink', fade('mugPink', '0 1', ['#ff9cc0', '#ec5f94']));
export const mug = (place) => `<g ${at(place)}>
<g filter="url(#mugFelt)"><path d="M-27 -22 L27 -22 L25 20 Q24 28 15 28 L-15 28 Q-24 28 -25 20 Z" fill="url(#mugPink)"/><ellipse cy="-22" rx="27" ry="7.5" fill="#fff3f8"/></g>
<ellipse cy="-21.4" rx="22.5" ry="5" fill="#b5652f"/><ellipse cx="-5" cy="-22.4" rx="13" ry="2.4" fill="#e8a35f"/>
<path d="${heartPath(0, 4, 20, 18)}" fill="#fff1f6"/></g>`;
export const steam = ([x, y]) => `<g transform="translate(${x} ${y})" filter="url(#steamFelt)" fill="none" stroke="#f7c4d8" stroke-width="6" stroke-linecap="round"><path d="M-9 0 C-20 -8 4 -15 -8 -24"/><path d="M8 -2 C-3 -11 20 -18 8 -29"/></g>`;

// ---------------------------------------------------------------- the cushion she sleeps against
thing('cushionFelt', '#c0386f', { blur: 10, lift: 7, margin: 0.12 });
define('cushion', fade('cushion', '0 1', ['#ffb9d2', '#f77fab']));
export const cushion = (place) => `<g ${at(place)}><g filter="url(#cushionFelt)"><path d="${heartPath(0, 0, 142, 122)}" fill="url(#cushion)"/></g>
<path d="${heartPath(0, -1, 124, 105)}" fill="none" stroke="#fff0f6" stroke-width="2.6" stroke-dasharray="7 6" stroke-linecap="round" opacity=".9"/></g>`;

// ---------------------------------------------------------------- the tube of paint, squeezed
thing('tubeFelt', '#6b5a86', { blur: 4.5, lift: 3.4 });
thing('paintFelt', '#b3215c', { blur: 3.4, lift: 2.6, shineAlpha: 0.7 });
across('metal', -24, 24, '0 .3 .6 1', ['#e9e4f3', '#ffffff', '#d8d1e8', '#b9b0d0']);
export const paintTube = (place) => `<g ${at(place)}>
<g filter="url(#paintFelt)"><path d="M-9 -46 C-20 -48 -22 -61 -11 -63 C-14 -74 3 -80 7 -71 C18 -73 22 -60 13 -55 C16 -48 9 -44 0 -44 Z" fill="#ff5f9e"/></g><path d="M-10 -58 Q-6 -67 3 -67" fill="none" stroke="#ffc3da" stroke-width="3.4" stroke-linecap="round"/>
<g filter="url(#tubeFelt)"><rect x="-9.5" y="-47" width="19" height="13" rx="3" fill="#d9477f"/><path d="M-19 -35 L19 -35 C22 -22 12 -12 12 -2 C12 10 25 18 27 42 L-27 42 C-25 18 -12 10 -12 -2 C-12 -12 -22 -22 -19 -35 Z" fill="url(#metal)"/><path d="M-28 38 L28 38 L28 49 L-28 49 Z" fill="#c4bbda"/></g>
<path d="M-24 42 V46 M-16 42 V46 M-8 42 V46 M0 42 V46 M8 42 V46 M16 42 V46 M24 42 V46" stroke="#8d82ab" stroke-width="1.6"/><path d="M-19.6 24 C-17 17 -13 11 -12.2 3 L12.2 3 C13 11 17 17 19.6 24 Z" fill="#ff7fb2" opacity=".85"/></g>`;

// ---------------------------------------------------------------- the garden
thing('potFelt', '#7d2f18', { blur: 5.5, lift: 4 });
thing('leafFelt', '#25703a', { blur: 4, lift: 3.2, dark: 0.03 });
thing('petalFelt', '#a82458', { blur: 2.2, lift: 1.8, margin: 0.25 });
thing('canFelt', '#2a6a9f', { blur: 6, lift: 4.5 });
thing('goldFelt', '#a5711a', { blur: 2.6, lift: 2, margin: 0.25 });
thing('waterFelt', '#3b8cc4', { blur: 2.4, lift: 2, margin: 0.25 });
define('potRim', fade('potRim', '0 1', ['#f6b48f', '#e08a62']));
define('potBody', fade('potBody', '0 1', ['#e5946c', '#c5653f']));
define('leaf', fade('leaf', '0 1', ['#b6e88f', '#62b85c']));
define('canBlue', fade('canBlue', '0 1', ['#c6ecff', '#79c4ee']));
define('gold', `<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">${stops('0 .45 1', ['#fff2b8', '#f6cd57', '#d4951f'])}</linearGradient>`);
define('water', fade('water', '0 1', ['#e4f7ff', '#8fd4f6']));

// A sprout in its pot, round the middle of the pot's rim.
export const sprout = (place, size) => {
  const petals = Array.from({ length: 5 }, (_, k) => {
    const turn = ((72 * k - 90) * Math.PI) / 180;
    return `<circle cx="${n(6.2 * Math.cos(turn))}" cy="${n(6.2 * Math.sin(turn))}" r="5.2"/>`;
  }).join('');
  return `<g ${at(place, size)}>
<g filter="url(#potFelt)"><path d="M-27 6 L27 6 L21 41 Q20 48 12 48 L-12 48 Q-20 48 -21 41 Z" fill="url(#potBody)"/><rect x="-32" y="-7" width="64" height="17" rx="8" fill="url(#potRim)"/></g>
<path d="${heartPath(-2, 29, 17, 15)}" fill="#fff0e4" opacity=".92"/><ellipse cy="-4.5" rx="25" ry="3.6" fill="#6d3a2a"/>
<g filter="url(#leafFelt)"><path d="M-0.5 -5 C-0.7 -18.2 2.6 -30.4 0 -44" fill="none" stroke="#5aa653" stroke-width="6.5" stroke-linecap="round"/><path d="M-1 -13 C-8 -14 -33 -13 -33 -32 C-33 -38 -29 -39 -25 -38 C-10 -36 -1 -28 -1 -13 Z M1 -13 C6 -16 32 -18 30 -38 C29 -44 25 -44 21 -42 C8 -36 1 -27 1 -13 Z" fill="url(#leaf)"/></g>
<path d="M-26 -32 Q-14 -27 -6 -18 M23 -36 Q13 -29 6 -20" fill="none" stroke="#d8f7bd" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>
<g filter="url(#petalFelt)" transform="translate(0 -47)"><g fill="#f0639a">${petals}</g><circle r="4.2" fill="#f8cf58"/></g></g>`;
};
const drop = ([x, y, r]) => `<path d="M${n(x)} ${n(y - 1.7 * r)} C${n(x + 0.5 * r)} ${n(y - 0.9 * r)} ${n(x + r)} ${n(y - 0.4 * r)} ${n(x + r)} ${n(y + 0.15 * r)} A${r} ${r} 0 0 1 ${n(x - r)} ${n(y + 0.15 * r)} C${n(x - r)} ${n(y - 0.4 * r)} ${n(x - 0.5 * r)} ${n(y - 0.9 * r)} ${n(x)} ${n(y - 1.7 * r)} Z"/>`;
// The can, tipped, and the drops that fall from it.
export const wateringCan = (place, turn, size) => `<g ${at(place, size, turn)}>
<g filter="url(#canFelt)"><path d="M-25 -20 C-60 -28 -64 26 -30 22 M-18 -25 C-16 -48 16 -48 18 -25" fill="none" stroke="#69b4e0" stroke-width="9" stroke-linecap="round"/><path d="M26 20 C44 14 50 -6 66 -23 L57 -30 C46 -14 40 -4 26 0 Z" fill="url(#canBlue)"/><path d="M-27 -22 Q-27 -26 -22 -26 L22 -26 Q27 -26 27 -22 L32 16 Q33 28 22 28 L-22 28 Q-33 28 -32 16 Z" fill="url(#canBlue)"/></g>
<ellipse cy="-24" rx="23" ry="4.2" fill="#3f86b9"/>
${['M-26.5 -19 Q0 -13 26.5 -19', 'M-31 20 Q0 27 31 20'].map((d) => `<path d="${d}" fill="none" stroke="#a5711a" stroke-width="4.4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#f6cd57" stroke-width="3" stroke-linecap="round"/>`).join('')}
<path d="${heartPath(1, 3, 24, 21)}" fill="#f0739f"/>
<g filter="url(#goldFelt)"><path d="M74 -20 Q78 -25 72 -29 L58 -38 Q52 -41 49 -36 Q48 -33 51 -30 L67 -19 Q71 -16 74 -20 Z" fill="url(#gold)"/></g></g>`;
export const drops = (list) => `<g filter="url(#waterFelt)" fill="url(#water)">${list.map(drop).join('')}</g>`;
