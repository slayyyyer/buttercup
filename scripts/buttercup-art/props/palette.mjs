// Her heart-shaped palette: the board, and the thumb that comes up through it.
import { lerp, rng, smooth } from '../lib/curves.mjs';
import { define, heartPath, n, stops } from '../lib/svg.mjs';
import { SKIN } from '../parts/skin.mjs';

define('paletteWood', `<linearGradient id="paletteWood" gradientUnits="userSpaceOnUse" x1="-40" y1="-50" x2="30" y2="54">${stops('0 .5 1', ['#fbe0b8', '#efc48e', '#dda468'])}</linearGradient>`);

const PAINTS = [
  [-34, -31, 10.5, '#ff5f9e', '#ff9cc4', 3], [-9, -27, 8.5, '#ff8a5c', '#ffb996', 5], [16, -33, 9.5, '#ffd34f', '#ffeb9e', 7],
  [40, -26, 10, '#6fd6a4', '#b4f0d0', 9], [41, -2, 9, '#5fbdf2', '#b3e2ff', 11], [24, 18, 9.5, '#a884ec', '#d4c0ff', 13],
];
export function blob(x, y, r, deep, light, seed) {
  const q = rng(seed);
  const pts = Array.from({ length: 9 }, (_, k) => {
    const a = (k / 9) * Math.PI * 2;
    const rr = r * lerp(0.86, 1.16, q());
    return [x + rr * Math.cos(a), y + rr * 0.86 * Math.sin(a)];
  });
  const d = smooth(pts, { closed: true });
  return `<path d="${d}" fill="#7a4a2a" opacity=".3" transform="translate(1 2.4)"/><path d="${d}" fill="${deep}"/><path d="M${n(x - r * 0.55)} ${n(y - r * 0.1)} Q${n(x - r * 0.4)} ${n(y - r * 0.6)} ${n(x + r * 0.2)} ${n(y - r * 0.55)}" fill="none" stroke="${light}" stroke-width="${n(r * 0.34)}" stroke-linecap="round"/><circle cx="${n(x - r * 0.3)}" cy="${n(y - r * 0.38)}" r="${n(r * 0.15)}" fill="#fff"/>`;
}

export function palette([x, y], turn, size = 1) {
  const at = `translate(${x} ${y}) rotate(${turn}) scale(${size})`;
  const hole = 'M-34 6 a10.5 8.5 -20 1 0 20 -7 a10.5 8.5 -20 1 0 -20 7 Z';
  return `<g filter="url(#woodFelt)"><g transform="${at}"><path d="${heartPath(0, 0, 122, 108)} ${hole}" fill="url(#paletteWood)" fill-rule="evenodd"/></g></g>
<g transform="${at}"><g fill="none" stroke="#b9793f" stroke-width="1.3" opacity=".32" stroke-linecap="round"><path d="M-52 -26 Q-20 -40 2 -26 T54 -28"/><path d="M-50 -10 Q-44 -12 -40 -10 M-6 2 Q18 -10 52 -8"/><path d="M-36 18 Q-8 10 10 18 T38 14"/><path d="M-22 32 Q-2 26 20 32"/></g>
<path d="M-54 -26 Q-50 -48 -28 -50" fill="none" stroke="#fff3df" stroke-width="4" stroke-linecap="round" opacity=".55"/>
${PAINTS.map((paint) => blob(...paint)).join('')}</g>
<g filter="url(#handFelt)"><g transform="${at}"><path d="M-20 14 C-30 14 -32 2 -29 -5 C-27 -12 -17 -12 -16 -4 C-15 3 -13 13 -20 14 Z" fill="url(#skinHand)"/><ellipse cx="-22.5" cy="-6" rx="3.6" ry="3.2" fill="${SKIN.nail}"/></g></g>`;
}
