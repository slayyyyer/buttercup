// Midnight rose: a little black dress with its sleeves pushed up, black lace
// gloves, a rose in her hair, a raw crystal on a cord, a coral bracelet and red
// cowboy boots, with her hair down in the wind and pink light in its ends.
import { felt } from '../lib/felt.mjs';
import { band, ribbon, tubePath } from '../lib/curves.mjs';
import { blur, define, fall, heartPath, n, roundPoly } from '../lib/svg.mjs';
import { across, bare, onArm, skinned, upTo } from '../parts/arms.mjs';
import { rose } from '../parts/flowers.mjs';
import { PINK } from '../parts/hair.mjs';
import { laceCuff, laceGlove } from '../parts/lace.mjs';
import { bareLegs } from '../parts/legs.mjs';
import { cowboyBoots } from '../parts/shoes.mjs';
import { neck } from '../parts/skin.mjs';

define('nightFelt', felt('nightFelt', { blur: 9, lift: 6, shadow: '#0a0612', shadowAlpha: 0.62, shine: '#d9b8ff', shineAlpha: 0.3, rim: 0.3, seed: 15, grain: 0.75, lite: 0.05, dark: 0.03, grainInk: [0.05, 0.03, 0.09] }));
define('night', fall('night', 340, 506, '0 .5 1', ['#51425f', '#42354f', '#352a42']));
define('glow', blur('glow', 5));
define('shardFelt', felt('shardFelt', { blur: 2, lift: 1.4, shadow: '#7a2348', shadowAlpha: 0.3, shineAlpha: 0.3, rim: 0.12, seed: 6, lite: 0.02, dark: 0.02, margin: 0.4 }));

const cloth = (d) => `<g filter="url(#nightFelt)"><path d="${d}" fill="url(#night)"/></g>`;
// A fold shows in black cloth by the light it catches as much as by its shadow.
const folds = (d, width = 2.4) => `<path d="${d}" fill="none" stroke="#120b1b" stroke-width="${width}" stroke-linecap="round" opacity=".55" filter="url(#soft1)"/><path d="${d}" fill="none" stroke="#a48cc0" stroke-width="${n(width * 0.62)}" stroke-linecap="round" opacity=".42" transform="translate(-.8 -2)" filter="url(#soft1)"/>`;

const neckline = 'M210 343 Q256 388 302 343';
const [right, left] = ['186 369 C186 384 192 394 199 404 C206 413 210 420 209 429 C206 446 193 458 189 478 Q186 490 186 503', '326 369 C326 384 320 394 313 404 C306 413 302 420 303 429 C306 446 319 458 323 478 Q326 490 326 503'];
const dress = `${neckline} C313 346 322 354 ${left} Q256 515 186 503 Q186 490 189 478 C193 458 206 446 209 429 C210 420 206 413 199 404 C192 394 186 384 186 369 C190 354 199 346 210 343 Z`;
define('dressShape', `<clipPath id="dressShape"><path d="${dress}"/></clipPath>`);

const shard = (x, y) => `<g filter="url(#shardFelt)"><path d="M${x - 8.4} ${y - 7} L${x - 9} ${y + 8} L${x - 1} ${y + 19} L${x + 8} ${y + 9} L${x + 8.6} ${y - 7} Z" fill="#ffc9dc"/><path d="M${x - 8.4} ${y - 7} L${x - 2} ${y - 7} L${x - 2.6} ${y + 9} L${x - 1} ${y + 19} L${x - 9} ${y + 8} Z" fill="#fff0f5"/><path d="M${x + 3} ${y - 7} L${x + 8.6} ${y - 7} L${x + 8} ${y + 9} L${x + 3} ${y + 12} Z" fill="#f79dbf"/><path d="M${x - 8.6} ${y + 5} L${x - 2.6} ${y + 9} L${x + 3} ${y + 12} L${x + 8.2} ${y + 6} L${x + 8} ${y + 9} L${x - 1} ${y + 19} L${x - 9} ${y + 8} Z" fill="#ff9a62" opacity=".85"/><path d="M${x - 9.6} ${y - 5} L${x - 7} ${y - 11} L${x - 2} ${y - 13} Q${x} ${y - 17} ${x + 2} ${y - 13} L${x + 7} ${y - 11} L${x + 9.8} ${y - 5} L${x + 5} ${y - 3} L${x + 1} ${y - 5} L${x - 4} ${y - 2.6} Z" fill="#c9774a"/><path d="M${x - 6} ${y - 9} Q${x - 1} ${y - 12} ${x + 4} ${y - 10}" fill="none" stroke="#ffd2ad" stroke-width="1.5" stroke-linecap="round"/></g>`;
const cord = (d) => [['#c93a4c', 5, ''], ['#ff7d78', 3.4, ''], ['#ffd0c4', 1.1, ' stroke-dasharray="2.4 2.6"']]
  .map(([ink, width, dashes]) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${width}"${dashes} stroke-linecap="round"/>`).join('');

export default {
  hair: 'down',
  styling: { id: 'windy', wind: 66, inks: PINK },
  inHair: () => rose([361, 150], 1.14, { turn: -8, leaves: [104, 152, -62] }),
  paints: 'rose',
  gems: ['#ff3f74', '#ff9fd6', '#8fe3a8'],
  glove: laceGlove,
  bare: true,
  narrow: true,
  legs: () => `${bareLegs()}${cowboyBoots()}`,
  // Violet light from one side, and pink from the other.
  torso: () => `${neck()}${cloth(dress)}
<g clip-path="url(#dressShape)"><path d="M${right}" fill="none" stroke="#e071ff" stroke-width="13" opacity=".55" filter="url(#glow)"/><path d="M${left}" fill="none" stroke="#ff6fb0" stroke-width="9" opacity=".34" filter="url(#glow)"/></g>
${folds('M213 422 Q228 431 246 428 M300 420 Q287 431 270 429 M211 434 Q226 444 242 440 M302 434 Q288 445 274 442 M203 456 Q222 466 242 459 M311 457 Q294 468 274 464')}${folds('M203 392 Q213 398 219 408 M309 392 Q300 398 294 408', 2)}
<path d="${neckline}" fill="none" stroke="#2a2036" stroke-width="4.6"/><path d="${neckline}" fill="none" stroke="#9c86b6" stroke-width="1" opacity=".6" transform="translate(0 2.4)"/>
<path d="M226 340 Q230 384 256 416 Q282 384 286 340" fill="none" stroke="#7a4129" stroke-width="2.3"/>${shard(256, 428)}`,
  // Pushed up over her elbow in a roll, with her forearm, the bracelet and the
  // lace coming out of it.
  sleeve(arm) {
    const hers = bare(arm);
    const [a, b] = band(arm, 0.57, 0.66, 1.4);
    const roll = roundPoly([a[0], a.at(-1), b.at(-1), b[0]], 6);
    const pushed = [across(arm, 0.4, [0.08, 0.62]), across(arm, 0.47, [0.36, 0.94]), across(arm, 0.54, [0.06, 0.7])].join(' ');
    const [x, y] = onArm(hers, 0.8, 0.34);
    return `${cloth(tubePath(upTo(arm, 0.6)))}${folds(pushed, 2)}${skinned(ribbon(...band(hers, 0.58, 1)))}${cloth(roll)}${laceCuff(hers, 0.85)}${cord(across(hers, 0.77, [0, 1]))}<path d="${heartPath(x, y + 3, 7, 6.4)}" fill="#ffe3ec" stroke="#c06a86" stroke-width=".9"/>`;
  },
};
