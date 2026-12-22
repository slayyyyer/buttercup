// Studio day: a tie-dye sweatshirt with a crystal on a cord, ripped black jeans
// and pink trainers, with her hair up in the bun.
import { felt } from '../lib/felt.mjs';
import { lerp, ribbon, rng, tubePath } from '../lib/curves.mjs';
import { define, n } from '../lib/svg.mjs';
import { creases, cuffOf } from '../parts/arms.mjs';
import { jeans, trainers } from '../parts/legs.mjs';
import { neck } from '../parts/skin.mjs';

const INKS = ['#ff8fb4', '#ff9fa0', '#b59df0', '#86d0f7', '#ffe07a', '#b59df0', '#ff8fb4', '#86d0f7'];
const [CLOTH, FOLD] = ['#fff9fc', '#a9859f'];
define('dyeFelt', felt('dyeFelt', { blur: 9, lift: 6, shadow: '#8d5f8e', shineAlpha: 0.45, rim: 0.2, seed: 15, grain: 0.72, dark: 0.03, grainInk: [0.55, 0.3, 0.5] }));
define('dyeBlur', '<filter id="dyeBlur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5.5" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="4" result="t"/><feDisplacementMap in="b" in2="t" scale="22" xChannelSelector="R" yChannelSelector="G"/></filter>');
define('crystalFelt', felt('crystalFelt', { blur: 2, lift: 1.4, shadow: '#7a2348', shadowAlpha: 0.3, shineAlpha: 0.3, rim: 0.12, seed: 6, lite: 0.02, dark: 0.02, margin: 0.4 }));

function blots(seed, count, [x0, x1], [y0, y1]) {
  const r = rng(seed);
  return Array.from({ length: count }, (_, k) => {
    const [x, y] = [lerp(x0, x1, r()), lerp(y0, y1, r())];
    return `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(lerp(9, 22, r()))}" ry="${n(lerp(7, 17, r()))}" fill="${INKS[k % INKS.length]}" opacity="${n(lerp(0.65, 1, r()))}"/>`;
  }).join('');
}
// Dyed cloth in the shape of `d`; `dye` is its blots, moved by `at`.
const cloth = (id, d, dye, at = '') => `<g filter="url(#dyeFelt)"><path d="${d}" fill="${CLOTH}"/><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><g${at ? ` transform="${at}"` : ''}><g filter="url(#dyeBlur)">${dye}</g></g></g></g>`;
const folds = (d) => `<path d="${d}" fill="none" stroke="${FOLD}" stroke-width="2.6" stroke-linecap="round" opacity=".32" filter="url(#soft1)"/>`;
const crystal = (x, y) => `<g filter="url(#crystalFelt)"><path d="M${x - 7} ${y - 6} L${x - 7} ${y + 7} L${x} ${y + 15} L${x + 7} ${y + 7} L${x + 7} ${y - 6} Z" fill="#ffc4da"/><path d="M${x - 7} ${y - 6} L${x - 2} ${y - 6} L${x - 2} ${y + 9} L${x} ${y + 15} L${x - 7} ${y + 7} Z" fill="#ffe9f2"/><path d="M${x + 3} ${y - 6} L${x + 7} ${y - 6} L${x + 7} ${y + 7} L${x + 3} ${y + 9} Z" fill="#f58fb8"/><path d="M${x - 8} ${y - 6} Q${x} ${y - 16} ${x + 8} ${y - 6} Q${x} ${y - 3} ${x - 8} ${y - 6} Z" fill="#e8b545"/></g>`;

const body = 'M212 341 Q256 376 300 341 C314 345 324 354 328 370 L330 436 Q331 450 318 454 L194 454 Q181 450 182 436 L184 370 C188 354 198 345 212 341 Z';
const hem = 'M190 449 Q256 457 322 449 L319 466 Q256 473 193 466 Z';
const collar = 'M212 341 Q256 376 300 341';
const bodyDye = blots(19, 46, [90, 424], [336, 470]);
const armDye = blots(31, 34, [-74, 84], [-66, 66]);

export default {
  hair: 'up',
  paints: 'heart',
  gems: ['#4fb4f0', '#ff7fb2', '#d9f1ff'],
  legs: () => `${trainers()}${jeans()}`,
  torso: () => `${neck()}${cloth('sweat-body', body, bodyDye)}
${folds('M204 404 Q212 422 208 440 M308 400 Q300 420 305 440 M236 432 Q256 440 276 432')}
${cloth('sweat-hem', hem, bodyDye)}<path d="${Array.from({ length: 22 }, (_, k) => `M${n(196 + k * 5.7)} ${n(452 + 5 * Math.sin((k / 21) * Math.PI))} v13`).join(' ')}" stroke="${FOLD}" stroke-width="1.3" opacity=".45"/>
<g filter="url(#dyeFelt)"><path d="${collar}" fill="none" stroke="#fdeef6" stroke-width="9.5"/></g>
<path d="${collar}" fill="none" stroke="${FOLD}" stroke-width="8" stroke-dasharray="1.2 3.4" opacity=".4"/>
<path d="M228 338 Q236 372 256 394 Q276 372 284 338" fill="none" stroke="#8a5138" stroke-width="2.2"/>${crystal(256, 402)}`,
  // The dye is laid out round her elbow and turns with her forearm, so it stays
  // on the cloth when her arm moves.
  sleeve(arm, id) {
    const { elbow: [x, y], wrist } = arm;
    const at = `translate(${n(x)} ${n(y)}) rotate(${n((Math.atan2(wrist[1] - y, wrist[0] - x) * 180) / Math.PI)})`;
    const cuff = cuffOf(arm);
    return `${cloth(`${id}-sleeve`, tubePath(arm), armDye, at)}${folds(creases(arm))}${cloth(`${id}-cuff`, ribbon(...cuff.edges), armDye, at)}<path d="${cuff.ribs}" fill="none" stroke="${FOLD}" stroke-width="1.2" opacity=".5"/>`;
  },
};
