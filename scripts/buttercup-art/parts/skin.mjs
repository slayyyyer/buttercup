// Her skin: its colours, and her face without its features, which the app
// draws on top as pixel art (overlay/pixel-face.js).
import { felt } from '../lib/felt.mjs';
import { blur, define, doc, fall, fade, n, stops } from '../lib/svg.mjs';

export const SKIN = { fill: ['#fff1ea', '#fddfd1', '#f5c3b0'], shade: '#cf6a58', crease: '#e39a88', nail: '#ff6fa3' };
const grainInk = [0.8, 0.36, 0.3];

define('skinFelt', felt('skinFelt', { blur: 11, lift: 6, shadow: SKIN.shade, shadowAlpha: 0.32, shineAlpha: 0.5, rim: 0.14, seed: 3, grain: 0.68, lite: 0.055, dark: 0.045, grainInk }));
define('handFelt', felt('handFelt', { blur: 4.5, lift: 3, shadow: SKIN.shade, shadowAlpha: 0.42, rim: 0.22, seed: 4, lite: 0.04, dark: 0.03, margin: 0.2, grainInk }));
define('skin', `<radialGradient id="skin" gradientUnits="userSpaceOnUse" cx="244" cy="160" r="130">${stops('0 .6 1', SKIN.fill)}</radialGradient>`);
define('skinBody', fall('skinBody', 312, 600, '0 .3 1', ['#fbd8c9', '#fde3d7', '#f6c9b7']));
define('skinHand', fade('skinHand', '0 1', ['#fee6db', '#f8cbb9']));
define('soft1', blur('soft1', 1.2));
define('soft2', blur('soft2', 2));

// Her head is drawn on its own grid, 256 across and her chin on 273, and set
// down on her neck a little smaller. Everything of her from the neck to the
// waist, her arms and what she holds is drawn 22 lower and lifted into place.
const [HEAD_SCALE, HEAD_X, HEAD_Y, LIFT] = [0.95, 12.8, 43.7, -22];
export const onHead = (art) => `<g transform="matrix(${HEAD_SCALE} 0 0 ${HEAD_SCALE} ${HEAD_X} ${HEAD_Y})">${art}</g>`;
export const onBody = (art) => `<g transform="translate(0 ${LIFT})">${art}</g>`;
// A point on her head's grid, on the canvas.
export const headToCanvas = ([x, y]) => [x * HEAD_SCALE + HEAD_X, y * HEAD_SCALE + HEAD_Y];
export { HEAD_SCALE };

export const FACE = 'M256 273 C237 273 212 263 194 243 C176 223 166 198 166 170 C166 112 206 76 256 76 C306 76 346 112 346 170 C346 198 336 223 318 243 C300 263 275 273 256 273 Z';
define('faceClip', `<clipPath id="faceClip"><path d="${FACE}"/></clipPath>`);
define('blushSoft', blur('blushSoft', 6));
const blush = [198, 314].map((x) => `<ellipse cx="${x}" cy="232" rx="20" ry="11" fill="#f77f9f" opacity=".5"/>`).join('');

export const head = () => doc(onHead(`<g filter="url(#skinFelt)"><path d="${FACE}" fill="url(#skin)"/></g>
<g clip-path="url(#faceClip)"><g filter="url(#blushSoft)">${blush}</g></g>`));

// Three rhinestones stuck by the outer corner of each eye, largest first.
const gem = (x, y, r, color) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${color}" stroke="#fff" stroke-opacity=".65" stroke-width="${n(r * 0.24)}"/><path d="M${n(x - r * 0.55)} ${n(y)} L${n(x)} ${n(y - r * 0.55)} L${n(x + r * 0.55)} ${n(y)} L${n(x)} ${n(y + r * 0.55)} Z" fill="#fff" opacity=".35"/><circle cx="${n(x - r * 0.32)}" cy="${n(y - r * 0.36)}" r="${n(r * 0.26)}" fill="#fff"/>`;
export const gems = (colors) => [[180.75, 196, 4.2], [183.75, 207.5, 3.4], [190.75, 217, 2.8]]
  .map(([x, y, r], i) => `${gem(x, y, r, colors[i])}${gem(512 - x, y, r, colors[i])}`).join('');

// Her neck and the top of her chest, with her chin's shadow and collarbones.
export const neck = () => `<g filter="url(#skinFelt)"><path d="M238 312 L274 312 C274 330 277 338 292 342 C306 346 316 352 320 364 L320 380 L192 380 L192 364 C196 352 206 346 220 342 C235 338 238 330 238 312 Z" fill="url(#skinBody)"/></g>
<path d="M238 318 Q256 344 274 318 L274 332 Q256 350 238 332 Z" fill="#d8786a" opacity=".42" filter="url(#soft2)"/>
<path d="M226 353 Q238 354 246 359 M286 353 Q274 354 266 359" fill="none" stroke="${SKIN.crease}" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>`;
