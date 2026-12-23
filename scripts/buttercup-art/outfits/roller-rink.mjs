// Roller rink: a cream tee with a rainbow across it, light blue flares with star
// patches, white roller skates and gold hoops, with her hair in a high ponytail.
import { felt } from '../lib/felt.mjs';
import { band, ribbon, tubePath } from '../lib/curves.mjs';
import { define, fall, n } from '../lib/svg.mjs';
import { shortSleeve, upTo } from '../parts/arms.mjs';
import { flares } from '../parts/legs.mjs';
import { skates } from '../parts/shoes.mjs';
import { neck } from '../parts/skin.mjs';

const [PINK, ORANGE, YELLOW] = ['#ff6f91', '#ff9a5c', '#ffd257'];
const RAINBOW = [PINK, ORANGE, YELLOW, '#7fd6a4', '#6cbdf2', '#b08cf0'];
define('teeFelt', felt('teeFelt', { blur: 9, lift: 6, shadow: '#a9705c', shadowAlpha: 0.4, shineAlpha: 0.45, rim: 0.2, seed: 71, grain: 0.75, lite: 0.03, dark: 0.03, grainInk: [0.6, 0.45, 0.4] }));
define('tee', fall('tee', 340, 430, '0 1', ['#fffdf7', '#fdf1e2']));
define('beltFelt', felt('beltFelt', { blur: 3, lift: 2.2, shadow: '#5b2a12', shadowAlpha: 0.5, seed: 72, margin: 0.3 }));
define('towelFelt', felt('towelFelt', { blur: 4, lift: 3, shadow: '#a3264f', shadowAlpha: 0.45, seed: 73, lite: 0.07, dark: 0.05, margin: 0.2 }));

const cloth = (d) => `<g filter="url(#teeFelt)"><path d="${d}" fill="url(#tee)"/></g>`;
const towel = (d, ink) => `<g filter="url(#towelFelt)"><path d="${d}" fill="${ink}"/></g>`;
const neckline = 'M213 343 Q256 380 299 343';
const tee = `${neckline} C313 346 322 355 325 371 L316 398 C311 410 308 420 308 432 L204 432 C204 420 201 410 196 398 L187 371 C190 355 199 346 213 343 Z`;
define('teeShape', `<clipPath id="teeShape"><path d="${tee}"/></clipPath>`);
// Its stripes sweep down across her, from her shoulder to her waist; `k` counts
// them from the top.
const sweep = (k) => {
  const y = (at) => n(at + k * 8.2);
  return `M176 ${y(372)} C216 ${y(368)} 240 ${y(386)} 262 ${y(394)} C288 ${y(402)} 312 ${y(398)} 340 ${y(384)}`;
};
const rainbow = RAINBOW.map((ink, k) => `<path d="${sweep(k)}" fill="none" stroke="${ink}" stroke-width="8.6"/>`).join('');

export default {
  hair: 'ponytail',
  paints: 'rainbow',
  gems: ['#ffd34f', '#5cc3f5', '#ff86b4'],
  bare: true,
  narrow: true,
  legs: () => `${skates()}${flares()}`,
  torso: () => `${neck()}${cloth(tee)}
<g clip-path="url(#teeShape)">${rainbow}<path d="${sweep(-0.45)}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".6"/></g>
<path d="M214 408 Q222 418 220 428 M300 412 Q292 420 294 430" fill="none" stroke="#8a5a5a" stroke-width="2.4" stroke-linecap="round" opacity=".3" filter="url(#soft1)"/>
<path d="${neckline}" fill="none" stroke="${PINK}" stroke-width="6"/><path d="${neckline}" fill="none" stroke="#ffc0cf" stroke-width="1.4" transform="translate(0 -1)"/>
<g filter="url(#beltFelt)"><path d="M203 425 Q256 434 309 425 L310 438 Q256 447 202 438 Z" fill="#b5723f"/></g><g filter="url(#beltFelt)"><rect x="244" y="425" width="24" height="20" rx="6" fill="#f3c553"/></g><rect x="249.5" y="430" width="13" height="10" rx="3" fill="#b5723f"/>`,
  // Short, with three stripes at its edge, and a towelling band on her wrist.
  sleeve(arm) {
    const round = (from, to) => ribbon(...band(arm, from, to, 0.7));
    const sleeve = `${cloth(tubePath(upTo(arm, 0.36)))}<path d="${round(0.24, 0.275)}" fill="${YELLOW}"/><path d="${round(0.275, 0.31)}" fill="${ORANGE}"/>${towel(round(0.31, 0.37), PINK)}`;
    return `${shortSleeve(arm, sleeve)}${towel(round(0.8, 0.97), '#ff8fb0')}<path d="${round(0.865, 0.905)}" fill="#fff6ee"/>`;
  },
};
