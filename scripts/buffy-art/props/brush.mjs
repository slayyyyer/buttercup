// A paintbrush, from the end of its handle to the tip of its bristles.
import { felt } from '../lib/felt.mjs';
import { define, n, pt } from '../lib/svg.mjs';

define('toolFelt', felt('toolFelt', { blur: 2.4, lift: 1.6, shadow: '#7a2348', shadowAlpha: 0.35, shineAlpha: 0.3, rim: 0.14, seed: 6, lite: 0.03, dark: 0.03, margin: 0.4 }));

const WOOD = ['#ffd9a0', '#e0a25a'];
const PINK = ['#ff8ab8', '#ec3f86'];
export function brush([x0, y0], [x1, y1], { handle = WOOD, paint = PINK, size = 1.15 } = {}) {
  const turn = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
  const len = Math.hypot(x1 - x0, y1 - y0) / size;
  const at = (back) => n(len - back);
  return `<g transform="translate(${pt([x0, y0])}) rotate(${n(turn)}) scale(${size})"><g filter="url(#toolFelt)">
<path d="M0 0 C6 -4 ${n(len * 0.3)} -5.4 ${at(38)} -4 L${at(38)} 4 C${n(len * 0.3)} 5.4 6 4 0 0 Z" fill="${handle[1]}"/>
<path d="M4 -1 C10 -3.6 ${n(len * 0.3)} -4.2 ${at(38)} -3 L${at(38)} -0.6 C${n(len * 0.3)} -1.4 12 -1 4 -1 Z" fill="${handle[0]}"/>
<path d="M${at(39)} -5 L${at(24)} -7 L${at(24)} 7 L${at(39)} 5 Z" fill="#f2c14e"/><path d="M${at(39)} -4 L${at(24)} -5.8 L${at(24)} -2.4 L${at(39)} -1.6 Z" fill="#fff0b8"/><path d="M${at(34)} -5.7 V5.7 M${at(29)} -6.4 V6.4" stroke="#c98a1e" stroke-width="1.3"/>
<path d="M${at(25)} -7 C${at(16)} -11 ${at(7)} -7 ${n(len)} 0 C${at(7)} 7 ${at(16)} 11 ${at(25)} 7 Z" fill="#f7e3cf"/>
<path d="M${at(18)} -9.2 C${at(11)} -9.6 ${at(5)} -5 ${n(len)} 0 C${at(5)} 5 ${at(11)} 9.6 ${at(18)} 9.2 Q${at(14)} 4.6 ${at(18)} 0 Q${at(14)} -4.6 ${at(18)} -9.2 Z" fill="${paint[1]}"/>
<path d="M${at(14)} -6.6 C${at(9)} -6 ${at(6)} -3.4 ${at(3)} -0.8 C${at(8)} -2 ${at(11)} -2.6 ${at(14)} -2.8 Z" fill="${paint[0]}"/>
</g></g>`;
}
