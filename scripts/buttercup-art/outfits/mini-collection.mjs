// Ten little skirts and dresses, built from the same felt and layered clothes
// as her hand-drawn wardrobe. Their prints, hems, sleeves and hair pieces vary.
import { felt } from '../lib/felt.mjs';
import { across, creases, cuffOf, longer, puffed, shortSleeve, upTo } from '../parts/arms.mjs';
import { band, ribbon, tubePath } from '../lib/curves.mjs';
import { daisy, rose } from '../parts/flowers.mjs';
import { bareLegs, socks, starTights, tights, trainers } from '../parts/legs.mjs';
import { balletSlippers, goldBoots, rubberBoots, shearlings } from '../parts/shoes.mjs';
import { define, fall, heartPath, starPath } from '../lib/svg.mjs';
import { neck } from '../parts/skin.mjs';

const skirtBase = 'M196 418 L316 418 C329 444 338 479 343 505 Q256 523 169 505 C174 479 183 444 196 418 Z';
const bodice = 'M212 342 Q256 364 300 342 C316 346 326 359 328 376 L316 427 Q256 438 196 427 L184 376 C186 359 196 346 212 342 Z';
const neckline = 'M212 342 Q234 351 256 371 Q278 351 300 342';

function printFor(id, kind, light, deep) {
  const start = `<pattern id="${id}Print" patternUnits="userSpaceOnUse" width="28" height="28">`;
  const end = '</pattern>';
  const shapes = {
    gingham: `<path d="M7 0 V28 M21 0 V28 M0 7 H28 M0 21 H28" stroke="${deep}" stroke-width="9" opacity=".48"/><path d="M0 14 H28 M14 0 V28" stroke="${light}" stroke-width="1.4" opacity=".82"/>`,
    dots: `<circle cx="7" cy="7" r="2.6" fill="${light}"/><circle cx="21" cy="21" r="2.6" fill="${light}"/><circle cx="21" cy="7" r="1.2" fill="${deep}" opacity=".62"/>`,
    stars: `<path d="${starPath(7, 8, 4.2, { turn: .15 })}" fill="${light}"/><path d="${starPath(21, 20, 3.2, { turn: .36 })}" fill="${light}"/><circle cx="21" cy="5" r="1.1" fill="${deep}"/>`,
    hearts: `<path d="${heartPath(8, 8, 8, 7)}" fill="${light}"/><path d="${heartPath(22, 22, 7, 6)}" fill="${light}"/><circle cx="21" cy="6" r="1.1" fill="${deep}"/>`,
    daisies: `<g transform="translate(8 9)">${Array.from({ length: 6 }, (_, k) => `<ellipse transform="rotate(${k * 60})" cy="-4.4" rx="1.8" ry="3.4" fill="${light}"/>`).join('')}<circle r="2.2" fill="${deep}"/></g><g transform="translate(22 22) scale(.78)">${Array.from({ length: 6 }, (_, k) => `<ellipse transform="rotate(${k * 60})" cy="-4.4" rx="1.8" ry="3.4" fill="${light}"/>`).join('')}<circle r="2.2" fill="${deep}"/></g>`,
    stripes: `<path d="M-4 25 L25 -4 M4 32 L32 4" stroke="${light}" stroke-width="3.4" opacity=".82"/><path d="M-5 18 L18 -5" stroke="${deep}" stroke-width="1.2" opacity=".55"/>`,
    clouds: `<path d="M2 18 Q2 14 6 14 Q7 9 12 11 Q16 8 19 12 Q24 12 24 17 Q24 20 20 20 H6 Q2 20 2 18 Z" fill="${light}" opacity=".84"/><circle cx="22" cy="5" r="1.4" fill="${deep}"/>`,
    diamonds: `<path d="M7 2 L12 8 L7 14 L2 8 Z M21 16 L26 22 L21 28 L16 22 Z" fill="${light}" opacity=".72"/><path d="M21 2 L25 6" stroke="${deep}" stroke-width="1.2"/>`,
    tulips: `<path d="M7 13 Q4 8 5 5 L8 8 L11 4 Q13 9 10 13 Z M21 27 Q18 22 19 19 L22 22 L25 18 Q27 23 24 27 Z" fill="${light}"/><path d="M8 13 V20 M22 27 V28" stroke="${deep}" stroke-width="1.5" stroke-linecap="round"/>`,
    confetti: `<path d="M5 5 L10 8 M18 4 L18 10 M5 20 L11 18 M21 19 L25 23" stroke="${light}" stroke-width="2.6" stroke-linecap="round"/><circle cx="22" cy="8" r="1.5" fill="${deep}"/><circle cx="10" cy="25" r="1.3" fill="${deep}"/>`,
  };
  define(`${id}Print`, `${start}${shapes[kind]}${end}`);
}

function hairPiece(kind, ink, accent, x = 358, y = 146) {
  if (kind === 'flower') return daisy([x, y], .58, -9);
  if (kind === 'rose') return rose([x, y], .57, { turn: -12, leaves: [118, 246] });
  if (kind === 'star') return `<g transform="translate(${x} ${y})"><path d="${starPath(0, 0, 13, { turn: .14 })}" fill="${ink}" stroke="${accent}" stroke-width="1.3" stroke-linejoin="round"/><circle cx="-2.5" cy="-3" r="2.2" fill="#fff8da" opacity=".85"/></g>`;
  if (kind === 'bow') return `<g transform="translate(${x} ${y}) rotate(-12)"><path d="M0 0 C-14 -14 -24 -6 -18 4 C-13 11 -5 7 0 3 C5 7 13 11 18 4 C24 -6 14 -14 0 0 Z" fill="${ink}" stroke="${accent}" stroke-width="1.5"/><circle r="3.2" fill="#ffe18b" stroke="${accent}" stroke-width=".8"/></g>`;
  if (kind === 'pearls') return `<g fill="${ink}" stroke="${accent}" stroke-width=".8">${[-12, -4, 4, 12].map((dx, k) => `<circle cx="${x + dx}" cy="${y + (k % 2 ? 2 : -1)}" r="3.4"/>`).join('')}</g>`;
  return '';
}

function skirtDetails(style, accent, light) {
  if (style === 'pleated') {
    return `<path d="${Array.from({ length: 9 }, (_, k) => `M${205 + k * 12.8} 425 L${195 + k * 15.2} 500`).join(' ')}" fill="none" stroke="${accent}" stroke-width="1.45" opacity=".46"/><path d="M184 501 Q256 518 328 501" fill="none" stroke="${light}" stroke-width="2.2" opacity=".9"/>`;
  }
  if (style === 'petal') {
    return `<path d="M177 496 Q194 483 210 500 Q226 517 242 501 Q256 488 270 501 Q286 517 302 500 Q318 483 335 496" fill="none" stroke="${light}" stroke-width="3.2" stroke-linecap="round"/><path d="M230 430 Q238 462 242 497 M282 430 Q274 462 270 497" fill="none" stroke="${accent}" stroke-width="1.4" opacity=".46"/>`;
  }
  if (style === 'tiered') {
    return `<path d="M182 475 Q256 491 330 475 L335 492 Q256 510 177 492 Z" fill="${light}" opacity=".58"/><path d="M180 476 Q256 492 332 476 M175 495 Q256 514 337 495" fill="none" stroke="${accent}" stroke-width="1.6" opacity=".72"/>`;
  }
  if (style === 'wrap') {
    return `<path d="M202 422 Q248 439 316 427 L302 503 Q255 516 178 499 Q211 466 202 422 Z" fill="${light}" opacity=".34"/><path d="M202 422 Q248 439 316 427" fill="none" stroke="${accent}" stroke-width="2.2"/>`;
  }
  if (style === 'sunray') {
    return `<path d="${Array.from({ length: 13 }, (_, k) => `M${198 + k * 9.7} 422 Q${194 + k * 10.4} 460 ${183 + k * 12.2} 502`).join(' ')}" fill="none" stroke="${accent}" stroke-width="1.2" opacity=".4"/><path d="M177 503 Q256 520 335 503" fill="none" stroke="${light}" stroke-width="2.6"/>`;
  }
  if (style === 'bubble') {
    return `<path d="M178 493 Q190 485 202 497 Q214 510 226 498 Q238 485 250 497 Q262 510 274 498 Q286 485 298 497 Q310 510 322 498 Q331 490 336 494" fill="none" stroke="${light}" stroke-width="3.4" stroke-linecap="round"/><path d="M211 432 Q222 454 217 477 M301 432 Q290 454 295 477" fill="none" stroke="${accent}" stroke-width="1.4" opacity=".44"/>`;
  }
  if (style === 'scallop') {
    return `<path d="M177 503 Q188 492 199 503 Q210 514 221 503 Q232 492 243 503 Q254 514 265 503 Q276 492 287 503 Q298 514 309 503 Q320 492 331 503" fill="none" stroke="${light}" stroke-width="3.1" stroke-linecap="round"/>`;
  }
  if (style === 'ruffle') {
    return `<path d="M181 484 Q192 475 203 484 Q214 493 225 484 Q236 475 247 484 Q258 493 269 484 Q280 475 291 484 Q302 493 313 484 Q324 475 335 484" fill="none" stroke="${light}" stroke-width="3.4"/><path d="M183 495 Q256 510 333 495" fill="none" stroke="${accent}" stroke-width="1.6" opacity=".65"/>`;
  }
  return `<path d="M182 502 Q256 519 330 502" fill="none" stroke="${light}" stroke-width="2.4"/>`;
}

function makeLook(spec) {
  const { id, top, skirt, accent, light, deep, hair, hairPiece: piece, paint, print, shape, legs, sleeve = 'puff' } = spec;
  const filter = `${id}Felt`;
  const topFill = `${id}Top`;
  const skirtFill = `${id}Skirt`;
  const printId = `${id}Print`;
  define(filter, felt(filter, { blur: 7.5, lift: 5.1, shadow: deep, shadowAlpha: .42, shineAlpha: .42, rim: .22, seed: spec.seed, grain: .72, lite: .04, dark: .03 }));
  define(topFill, fall(topFill, 340, 432, '0 .55 1', [top[0], top[1], top[2] || top[1]]));
  define(skirtFill, fall(skirtFill, 416, 520, '0 .5 1', [skirt[0], skirt[1], skirt[2] || skirt[1]]));
  printFor(id, print, light, accent);
  const bottom = skirtBase;
  const pleats = skirtDetails(shape, accent, light);
  const waistband = `M198 416 Q256 426 314 416 L316 427 Q256 440 196 427 Z`;
  const bow = `<path d="M256 422 C244 408 232 411 234 421 C236 430 249 429 256 424 C263 429 276 430 278 421 C280 411 268 408 256 422 Z" fill="${accent}" stroke="${deep}" stroke-width="1.2" stroke-linejoin="round"/><circle cx="256" cy="423" r="3.2" fill="${light}" stroke="${deep}" stroke-width=".8"/>`;
  const dots = spec.buttons ? [386, 404].map((y) => `<circle cx="256" cy="${y}" r="3.2" fill="${light}" stroke="${deep}" stroke-width=".8"/>`).join('') : '';
  const collar = spec.collar === 'sailor'
    ? `<path d="M214 342 L256 375 L242 392 Q218 371 204 350 Z M298 342 L256 375 L270 392 Q294 371 308 350 Z" fill="${light}" stroke="${accent}" stroke-width="1.2" stroke-linejoin="round"/>`
    : spec.collar === 'ruffle'
      ? `<path d="M212 342 Q234 357 256 372 Q278 357 300 342" fill="none" stroke="${light}" stroke-width="7" stroke-linecap="round"/><path d="M212 342 Q234 357 256 372 Q278 357 300 342" fill="none" stroke="${accent}" stroke-width="1.5" stroke-dasharray="2 2"/>`
      : `<path d="${neckline}" fill="none" stroke="${light}" stroke-width="5.2" stroke-linecap="round"/><path d="${neckline}" fill="none" stroke="${accent}" stroke-width="1.2" stroke-dasharray="2 2" stroke-linecap="round"/>`;
  const accessory = piece ? hairPiece(piece, accent, deep, spec.clipX, spec.clipY) : '';
  const mark = spec.mark === 'flower'
    ? daisy([spec.markX || 292, spec.markY || 401], .36, 7)
    : spec.mark === 'rose'
      ? rose([spec.markX || 292, spec.markY || 401], .34, { leaves: [110, 250] })
      : spec.mark === 'heart'
        ? `<path d="${heartPath(spec.markX || 292, spec.markY || 401, 13, 11)}" fill="${light}" stroke="${deep}" stroke-width="1"/>`
        : spec.mark === 'star'
          ? `<path d="${starPath(spec.markX || 292, spec.markY || 401, 7)}" fill="${light}" stroke="${deep}" stroke-width=".8"/>`
        : '';

  return {
    hair,
    styling: spec.styling,
    inHair: () => accessory,
    paints: paint,
    gems: [light, accent, '#fff0bd'],
    bare: sleeve !== 'long',
    narrow: true,
    legs,
    torso: () => `${neck()}<g filter="url(#${filter})"><path d="${bottom}" fill="url(#${skirtFill})"/><path d="${bottom}" fill="url(#${printId})" opacity="${spec.printOpacity || .74}"/><path d="${bodice}" fill="url(#${topFill})"/></g>
<path d="${waistband}" fill="${spec.belt || accent}" stroke="${deep}" stroke-width="1" stroke-linejoin="round"/>
${spec.bow === false ? '' : bow}${pleats}
<path d="M220 438 Q230 447 242 444 M292 438 Q282 447 270 444" fill="none" stroke="${deep}" stroke-width="2" stroke-linecap="round" opacity=".28" filter="url(#soft1)"/>
${collar}${dots}${mark}
${spec.sash ? `<path d="M256 418 Q278 430 298 419 L302 428 Q278 439 256 430 Z" fill="${spec.sash}"/><path d="M294 423 Q313 422 316 434 Q308 441 297 433 L304 451 L296 450 L291 432 Z" fill="${spec.sash}" stroke="${deep}" stroke-width=".8"/>` : ''}`,
    sleeve(arm) {
      if (sleeve === 'long') {
        const cuff = cuffOf(longer(arm, 8));
        return `<g filter="url(#${filter})"><path d="${tubePath(arm)}" fill="url(#${topFill})"/></g><path d="${creases(arm)}" fill="none" stroke="${deep}" stroke-width="2.2" stroke-linecap="round" opacity=".32"/><path d="${ribbon(...cuff.edges)}" fill="${light}" stroke="${accent}" stroke-width="1.1"/><path d="${cuff.ribs}" fill="none" stroke="${deep}" stroke-width="1.1" opacity=".48"/>`;
      }
      if (sleeve === 'short') {
        const cap = tubePath(upTo(arm, .37));
        return shortSleeve(arm, `<g filter="url(#${filter})"><path d="${cap}" fill="url(#${topFill})"/></g><path d="${across(arm, .34, [-.03, 1.03], .02)}" fill="none" stroke="${accent}" stroke-width="3.3" stroke-linecap="round"/>`);
      }
      const puff = puffed(arm, .32, 7.5);
      const cuff = ribbon(...band(arm, .29, .36, 1));
      return shortSleeve(arm, `<g filter="url(#${filter})"><path d="${tubePath(puff)}" fill="url(#${topFill})"/></g><path d="${creases(arm)}" fill="none" stroke="${deep}" stroke-width="2" stroke-linecap="round" opacity=".28"/><path d="${cuff}" fill="${light}" stroke="${accent}" stroke-width="1.2"/>`);
    },
  };
}

export default {
  'bluebell-check': makeLook({ id: 'bluebell-check', seed: 121, hair: 'braid', hairPiece: 'flower', paint: 'flower', print: 'gingham', shape: 'pleated', top: ['#fffdf5', '#f6ebd7'], skirt: ['#a6c8ee', '#7fa9dc', '#638dc5'], accent: '#d989a5', light: '#fff4e9', deep: '#4e719a', legs: () => `${bareLegs()}${socks()}${balletSlippers()}`, collar: 'sailor', buttons: true, mark: 'flower' }),
  'lemon-drop': makeLook({ id: 'lemon-drop', seed: 122, hair: 'ponytail', hairPiece: 'bow', clipX: 345, clipY: 89, paint: 'rainbow', print: 'dots', shape: 'scallop', top: ['#ffe17e', '#f4c34f', '#dfa638'], skirt: ['#ffe88e', '#f9d45d', '#e9b641'], accent: '#ed8ca9', light: '#fff8e6', deep: '#a67825', legs: () => `${bareLegs()}${trainers()}`, collar: 'ruffle', mark: 'heart', markX: 282, markY: 390 }),
  'lavender-moon': makeLook({ id: 'lavender-moon', seed: 123, hair: 'up', hairPiece: 'star', clipX: 318, clipY: 67, paint: 'moon', print: 'stars', shape: 'tiered', top: ['#f0e5ff', '#d1b9ee', '#b69bdc'], skirt: ['#6e5b9c', '#51427d', '#403362'], accent: '#e5bf59', light: '#fff0bb', deep: '#443460', legs: () => `${tights()}${goldBoots()}`, sleeve: 'long', collar: 'ruffle' }),
  'peach-ruffle': makeLook({ id: 'peach-ruffle', seed: 124, hair: 'down', hairPiece: 'rose', paint: 'flower', print: 'daisies', shape: 'petal', top: ['#ffe3d3', '#f4bca9', '#e89e8d'], skirt: ['#f6b3a5', '#e88e88', '#ce6d75'], accent: '#b65a76', light: '#fff4e8', deep: '#87475b', legs: () => `${bareLegs()}${balletSlippers()}`, collar: 'ruffle', mark: 'flower' }),
  'mint-twirl': makeLook({ id: 'mint-twirl', seed: 125, hair: 'up', hairPiece: 'bow', clipX: 318, clipY: 67, paint: 'heart', print: 'confetti', shape: 'ruffle', top: ['#f4fff5', '#c7e9d5', '#9fd3b6'], skirt: ['#f5b7d3', '#e68fb7', '#cc6e99'], accent: '#4c9a78', light: '#fff0f0', deep: '#35745a', legs: () => `${bareLegs()}${socks()}${trainers()}`, collar: 'sailor', bow: false, mark: 'heart' }),
  'rosewater': makeLook({ id: 'rosewater', seed: 126, hair: 'down', hairPiece: 'rose', paint: 'rose', print: 'hearts', shape: 'wrap', top: ['#fff4ed', '#f6d8d3', '#ebc0c4'], skirt: ['#df7890', '#c95373', '#a83d61'], accent: '#f0bd6b', light: '#ffe8df', deep: '#824053', legs: () => `${tights()}${shearlings()}`, sleeve: 'long', collar: 'sailor', mark: 'rose', sash: '#f4d18c' }),
  'daisy-sunshine': makeLook({ id: 'daisy-sunshine', seed: 127, hair: 'braid', hairPiece: 'flower', clipX: 356, clipY: 164, paint: 'hummingbird', print: 'daisies', shape: 'sunray', top: ['#d8f4ee', '#a5dfd2', '#78c7b9'], skirt: ['#ffe382', '#f3c950', '#e2a935'], accent: '#4d9c83', light: '#fff6d8', deep: '#8e6b2b', legs: () => `${bareLegs()}${socks()}${rubberBoots()}`, sleeve: 'short', collar: 'ruffle' }),
  'cocoa-bow': makeLook({ id: 'cocoa-bow', seed: 128, hair: 'braid', hairPiece: 'bow', paint: 'heart', print: 'hearts', shape: 'pleated', top: ['#f7e6d5', '#dec0a0', '#be9877'], skirt: ['#c58c69', '#a86d54', '#855142'], accent: '#ed9cb4', light: '#fff4e6', deep: '#694538', legs: () => `${tights()}${trainers()}`, sleeve: 'long', collar: 'ruffle', mark: 'heart', belt: '#f0c982' }),
  'cloudberry': makeLook({ id: 'cloudberry', seed: 129, hair: 'ponytail', hairPiece: 'pearls', clipX: 348, clipY: 138, paint: 'whale', print: 'clouds', shape: 'bubble', top: ['#e7f8ff', '#acdff4', '#86c7e6'], skirt: ['#af9bd8', '#8f79c4', '#745eaa'], accent: '#f5a6b7', light: '#fff4ef', deep: '#5b4c87', legs: () => `${bareLegs()}${socks()}${balletSlippers()}`, collar: 'sailor', mark: 'heart' }),
  'star-sprinkle': makeLook({ id: 'star-sprinkle', seed: 130, hair: 'up', hairPiece: 'star', clipX: 318, clipY: 67, paint: 'comet', print: 'stars', shape: 'tiered', top: ['#ffd9e9', '#f3a9cb', '#df83ae'], skirt: ['#454b8e', '#343a73', '#262d5d'], accent: '#f4cb63', light: '#fff0bd', deep: '#292c59', legs: () => `${starTights()}${goldBoots()}`, collar: 'ruffle', mark: 'star' }),
};
