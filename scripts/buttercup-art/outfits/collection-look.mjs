// Shared construction for the little dress capsules: the same felt edges,
// stitched details and layered clothes as the rest of Buttercup's wardrobe.
import { felt } from '../lib/felt.mjs';
import { across, creases, cuffOf, longer, puffed, shortSleeve, upTo } from '../parts/arms.mjs';
import { band, ribbon, tubePath } from '../lib/curves.mjs';
import { daisy, rose } from '../parts/flowers.mjs';
import { define, fall, heartPath, starPath } from '../lib/svg.mjs';
import { neck } from '../parts/skin.mjs';

const skirtBase = 'M196 418 L316 418 C329 444 338 479 343 505 Q256 523 169 505 C174 479 183 444 196 418 Z';
const bodice = 'M212 342 Q256 364 300 342 C316 346 326 359 328 376 L316 427 Q256 438 196 427 L184 376 C186 359 196 346 212 342 Z';
const neckline = 'M212 342 Q234 351 256 371 Q278 351 300 342';

function printFor(id, kind, light, deep) {
  const start = `<pattern id="${id}Print" patternUnits="userSpaceOnUse" width="28" height="28">`;
  const end = '</pattern>';
  const bow = '<path d="M14 14 C9 6 3 8 5 14 C7 18 11 17 14 15 C17 17 21 18 23 14 C25 8 19 6 14 14 Z"/>';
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
    strawberries: `<g fill="${light}" stroke="${deep}" stroke-width=".7"><path d="M6 8 Q10 4 14 8 Q14 13 10 17 Q6 13 6 8 Z M19 20 Q23 16 27 20 Q27 25 23 28 Q19 25 19 20 Z"/></g><path d="M7 7 L6 4 L10 6 L13 4 L13 7 M20 19 L19 16 L23 18 L26 16 L26 19" fill="${deep}"/>`,
    bows: `<g fill="${light}" stroke="${deep}" stroke-width=".7">${bow}<path d="M-7 1 C-12 -5 -16 -2 -14 2 C-12 5 -9 4 -7 2 C-5 4 -2 5 0 2 C2 -2 -2 -5 -7 1 Z" transform="translate(21 23) scale(.72)"/></g><circle cx="14" cy="14" r="1.5" fill="${deep}"/>`,
    poppies: `<g fill="${light}" stroke="${deep}" stroke-width=".6"><ellipse cx="8" cy="7" rx="3" ry="4"/><ellipse cx="13" cy="8" rx="3" ry="4"/><ellipse cx="10" cy="12" rx="3" ry="4"/><circle cx="10" cy="9" r="1.5" fill="${deep}"/><ellipse cx="21" cy="22" rx="3" ry="4"/><ellipse cx="26" cy="23" rx="3" ry="4"/><ellipse cx="23" cy="27" rx="3" ry="4"/><circle cx="23" cy="24" r="1.5" fill="${deep}"/></g>`,
    swans: `<path d="M4 18 Q8 11 15 13 Q20 14 22 19 Q19 22 12 22 Q8 22 4 18 Z M17 14 Q15 9 17 6 Q19 4 21 7 Q18 9 20 13" fill="${light}" stroke="${deep}" stroke-width=".8" stroke-linejoin="round"/><circle cx="20" cy="7" r=".7" fill="${deep}"/>`,
    plaid: `<path d="M0 5 H28 M0 19 H28 M5 0 V28 M19 0 V28" stroke="${light}" stroke-width="4" opacity=".58"/><path d="M0 12 H28 M12 0 V28" stroke="${deep}" stroke-width="1.4" opacity=".74"/>`,
    patchwork: `<path d="M0 0 H14 V14 H0 Z M14 14 H28 V28 H14 Z" fill="${light}" opacity=".58"/><path d="M0 14 H28 M14 0 V28" stroke="${deep}" stroke-width="1.2" opacity=".62"/><path d="M4 7 L9 7 M19 21 L24 21" stroke="${light}" stroke-width="1.3"/>`,
    cherries: `<path d="M8 9 Q9 3 14 5 M20 21 Q19 14 14 5" fill="none" stroke="${deep}" stroke-width="1.1"/><circle cx="8" cy="11" r="4" fill="${light}" stroke="${deep}" stroke-width=".7"/><circle cx="21" cy="23" r="4" fill="${light}" stroke="${deep}" stroke-width=".7"/><path d="M11 5 Q14 1 16 5 Q13 7 11 5 Z" fill="${deep}"/>`,
    checker: `<path d="M0 0 H14 V14 H0 Z M14 14 H28 V28 H14 Z" fill="${light}"/><path d="M14 0 H28 V14 H14 Z M0 14 H14 V28 H0 Z" fill="${deep}"/>`,
    bats: `<path d="M2 10 L6 12 L8 8 L12 12 L16 8 L18 12 L23 10 L21 16 Q14 21 7 16 Z" fill="${light}" stroke="${deep}" stroke-width=".7"/><path d="M16 24 L19 26 L21 23 L24 26 L27 24 L25 28 H18 Z" fill="${deep}"/>`,
    moons: `<path d="M12 3 A8 8 0 1 0 20 15 A6 6 0 1 1 12 3 Z" fill="${light}"/><path d="${starPath(22, 22, 3.2)}" fill="${deep}"/>`,
    safetyPins: `<g fill="none" stroke="${light}" stroke-width="1.5" stroke-linecap="round"><path d="M5 5 Q4 2 7 2 L13 10 Q15 13 12 15 L6 7 Q4 5 5 5 Z M20 18 Q19 15 22 15 L27 23 Q29 26 26 27 L21 20 Q19 18 20 18 Z"/></g><circle cx="13" cy="15" r="1.3" fill="${deep}"/><circle cx="27" cy="27" r="1.3" fill="${deep}"/>`,
    skulls: `<g fill="${light}" stroke="${deep}" stroke-width=".7"><path d="M5 9 Q5 4 10 4 Q15 4 15 9 V13 L13 15 H7 L5 13 Z M19 22 Q19 17 24 17 Q28 17 28 22 V25 L26 27 H21 L19 25 Z"/><circle cx="8" cy="10" r="1" fill="${deep}"/><circle cx="12" cy="10" r="1" fill="${deep}"/><circle cx="22" cy="23" r="1" fill="${deep}"/><circle cx="26" cy="23" r="1" fill="${deep}"/></g>`,
    lace: `<g fill="none" stroke="${light}" stroke-width="1.2" opacity=".86"><path d="M0 14 Q7 3 14 14 Q21 3 28 14 Q21 25 14 14 Q7 25 0 14 Z M7 7 Q14 1 21 7 M7 21 Q14 27 21 21"/></g><circle cx="14" cy="14" r="1.4" fill="${deep}"/>`,
  };
  if (!shapes[kind]) throw new Error(`Unknown print "${kind}" for ${id}`);
  define(`${id}Print`, `${start}${shapes[kind]}${end}`);
}

function hairPiece(kind, ink, accent, x = 358, y = 146) {
  if (kind === 'flower') return daisy([x, y], .58, -9);
  if (kind === 'rose') return rose([x, y], .57, { turn: -12, leaves: [118, 246] });
  if (kind === 'star') return `<g transform="translate(${x} ${y})"><path d="${starPath(0, 0, 13, { turn: .14 })}" fill="${ink}" stroke="${accent}" stroke-width="1.3" stroke-linejoin="round"/><circle cx="-2.5" cy="-3" r="2.2" fill="#fff8da" opacity=".85"/></g>`;
  if (kind === 'bow') return `<g transform="translate(${x} ${y}) rotate(-12)"><path d="M0 0 C-14 -14 -24 -6 -18 4 C-13 11 -5 7 0 3 C5 7 13 11 18 4 C24 -6 14 -14 0 0 Z" fill="${ink}" stroke="${accent}" stroke-width="1.5"/><circle r="3.2" fill="#ffe18b" stroke="${accent}" stroke-width=".8"/></g>`;
  if (kind === 'pearls') return `<g fill="${ink}" stroke="${accent}" stroke-width=".8">${[-12, -4, 4, 12].map((dx, k) => `<circle cx="${x + dx}" cy="${y + (k % 2 ? 2 : -1)}" r="3.4"/>`).join('')}</g>`;
  if (kind === 'pins') return `<g transform="translate(${x} ${y})" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round"><path d="M-13 -9 Q-16 -12 -12 -14 L-2 -1 Q2 4 -2 7 L-12 -6 Q-15 -9 -13 -9 Z M4 2 Q1 -1 5 -3 L13 8 Q16 12 12 14 L4 4 Q2 2 4 2 Z"/><circle cx="-2" cy="7" r="2" fill="${accent}"/><circle cx="12" cy="14" r="2" fill="${accent}"/></g>`;
  if (kind === 'bat') return `<g transform="translate(${x} ${y})"><path d="M0 2 L-8 -5 L-7 1 L-15 -2 L-12 7 Q-7 12 0 7 Q7 12 12 7 L15 -2 L7 1 L8 -5 Z" fill="${ink}" stroke="${accent}" stroke-width="1.5" stroke-linejoin="round"/><circle cx="-3" cy="4" r="1" fill="#fff0bd"/><circle cx="3" cy="4" r="1" fill="#fff0bd"/></g>`;
  if (kind === 'skull') return `<g transform="translate(${x} ${y})" fill="${ink}" stroke="${accent}" stroke-width="1"><path d="M-10 -5 Q-10 -14 0 -14 Q10 -14 10 -5 V2 L6 6 H-6 L-10 2 Z"/><circle cx="-4" cy="-4" r="2" fill="${accent}"/><circle cx="4" cy="-4" r="2" fill="${accent}"/><path d="M-3 3 V6 M0 3 V6 M3 3 V6"/></g>`;
  return '';
}

function braidTie([x, y], side, accent, light, deep) {
  return `<g transform="translate(${x} ${y}) scale(${side} 1)"><path d="M0 0 C-10 -12 -18 -5 -13 2 C-9 7 -3 3 0 1 C3 3 9 7 13 2 C18 -5 10 -12 0 0 Z" fill="${accent}" stroke="${deep}" stroke-width="1.1"/><circle r="2.2" fill="${light}" stroke="${deep}" stroke-width=".6"/></g>`;
}

function skirtDetails(style, accent, light) {
  if (style === 'pleated') return `<path d="${Array.from({ length: 9 }, (_, k) => `M${205 + k * 12.8} 425 L${195 + k * 15.2} 500`).join(' ')}" fill="none" stroke="${accent}" stroke-width="1.45" opacity=".46"/><path d="M184 501 Q256 518 328 501" fill="none" stroke="${light}" stroke-width="2.2" opacity=".9"/>`;
  if (style === 'petal') return `<path d="M177 496 Q194 483 210 500 Q226 517 242 501 Q256 488 270 501 Q286 517 302 500 Q318 483 335 496" fill="none" stroke="${light}" stroke-width="3.2" stroke-linecap="round"/><path d="M230 430 Q238 462 242 497 M282 430 Q274 462 270 497" fill="none" stroke="${accent}" stroke-width="1.4" opacity=".46"/>`;
  if (style === 'tiered' || style === 'double-tier') return `<path d="M182 458 Q256 475 330 458 L335 475 Q256 492 177 475 Z" fill="${light}" opacity=".36"/><path d="M182 475 Q256 491 330 475 L335 492 Q256 510 177 492 Z" fill="${light}" opacity=".58"/><path d="M180 476 Q256 492 332 476 M175 495 Q256 514 337 495" fill="none" stroke="${accent}" stroke-width="1.6" opacity=".72"/>`;
  if (style === 'wrap') return `<path d="M202 422 Q248 439 316 427 L302 503 Q255 516 178 499 Q211 466 202 422 Z" fill="${light}" opacity=".34"/><path d="M202 422 Q248 439 316 427" fill="none" stroke="${accent}" stroke-width="2.2"/>`;
  if (style === 'sunray') return `<path d="${Array.from({ length: 13 }, (_, k) => `M${198 + k * 9.7} 422 Q${194 + k * 10.4} 460 ${183 + k * 12.2} 502`).join(' ')}" fill="none" stroke="${accent}" stroke-width="1.2" opacity=".4"/><path d="M177 503 Q256 520 335 503" fill="none" stroke="${light}" stroke-width="2.6"/>`;
  if (style === 'bubble') return `<path d="M178 493 Q190 485 202 497 Q214 510 226 498 Q238 485 250 497 Q262 510 274 498 Q286 485 298 497 Q310 510 322 498 Q331 490 336 494" fill="none" stroke="${light}" stroke-width="3.4" stroke-linecap="round"/><path d="M211 432 Q222 454 217 477 M301 432 Q290 454 295 477" fill="none" stroke="${accent}" stroke-width="1.4" opacity=".44"/>`;
  if (style === 'scallop') return `<path d="M177 503 Q188 492 199 503 Q210 514 221 503 Q232 492 243 503 Q254 514 265 503 Q276 492 287 503 Q298 514 309 503 Q320 492 331 503" fill="none" stroke="${light}" stroke-width="3.1" stroke-linecap="round"/>`;
  if (style === 'ruffle' || style === 'lace') return `<path d="M181 484 Q192 475 203 484 Q214 493 225 484 Q236 475 247 484 Q258 493 269 484 Q280 475 291 484 Q302 493 313 484 Q324 475 335 484" fill="none" stroke="${light}" stroke-width="3.4"/><path d="M183 495 Q256 510 333 495" fill="none" stroke="${accent}" stroke-width="1.6" opacity=".65"/>${style === 'lace' ? Array.from({ length: 11 }, (_, k) => `<circle cx="${184 + k * 14.4}" cy="499" r="1.5" fill="${light}"/>`).join('') : ''}`;
  if (style === 'stitch') return `<path d="M179 493 Q256 510 333 493" fill="none" stroke="${light}" stroke-width="2.6" stroke-dasharray="3 4"/><path d="M198 431 L184 493 M314 431 L328 493" fill="none" stroke="${accent}" stroke-width="1.5" stroke-dasharray="3 4"/>`;
  return `<path d="M182 502 Q256 519 330 502" fill="none" stroke="${light}" stroke-width="2.4"/>`;
}

export function makeLook(spec) {
  const { id, top, skirt, accent, light, deep, hair, hairPiece: piece, paint, print, shape, legs, sleeve = 'puff' } = spec;
  const styling = spec.styling ?? (hair === 'braids' ? { tie: (point, side) => braidTie(point, side, accent, light, deep) } : undefined);
  const filter = `${id}Felt`;
  const topFill = `${id}Top`;
  const skirtFill = `${id}Skirt`;
  const printId = `${id}Print`;
  define(filter, felt(filter, { blur: 7.5, lift: 5.1, shadow: deep, shadowAlpha: .42, shineAlpha: .42, rim: .22, seed: spec.seed, grain: .72, lite: .04, dark: .03 }));
  define(topFill, fall(topFill, 340, 432, '0 .55 1', [top[0], top[1], top[2] || top[1]]));
  define(skirtFill, fall(skirtFill, 416, 520, '0 .5 1', [skirt[0], skirt[1], skirt[2] || skirt[1]]));
  printFor(id, print, light, accent);
  const waistband = 'M198 416 Q256 426 314 416 L316 427 Q256 440 196 427 Z';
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
          : spec.mark === 'bat'
            ? `<path d="M${spec.markX || 292} ${spec.markY || 401} l-7 -7 l1 6 l-8 -2 l3 8 q5 4 11 0 q6 4 11 0 l3 -8 l-8 2 l1 -6 Z" fill="${light}" stroke="${deep}" stroke-width=".9" stroke-linejoin="round"/>`
            : spec.mark === 'skull'
              ? `<g transform="translate(${spec.markX || 292} ${spec.markY || 401})" fill="${light}" stroke="${deep}" stroke-width=".8"><path d="M-8 -4 Q-8 -11 0 -11 Q8 -11 8 -4 V2 L5 5 H-5 L-8 2 Z"/><circle cx="-3" cy="-3" r="1.5" fill="${deep}"/><circle cx="3" cy="-3" r="1.5" fill="${deep}"/></g>`
              : '';
  const apron = spec.apron ? `<path d="M228 366 Q256 357 284 366 L292 423 Q256 433 220 423 Z" fill="${spec.apron}" stroke="${deep}" stroke-width="1.1" stroke-linejoin="round"/><path d="M230 418 L282 418 Q292 447 300 489 Q256 503 212 489 Q220 447 230 418 Z" fill="${spec.apron}" stroke="${deep}" stroke-width="1.1" stroke-linejoin="round"/><path d="M238 436 Q256 442 274 436 L272 454 Q256 459 240 454 Z" fill="${light}" stroke="${deep}" stroke-width=".8"/>` : '';
  const pockets = spec.pockets ? `<path d="M194 445 Q208 438 222 446 L220 465 Q207 469 195 464 Z M290 446 Q304 438 318 445 L317 464 Q305 469 292 465 Z" fill="${spec.pockets}" stroke="${deep}" stroke-width="1" stroke-linejoin="round"/><path d="M200 448 Q208 445 216 448 M296 448 Q304 445 312 448" fill="none" stroke="${light}" stroke-width="1.2"/>` : '';
  const studs = spec.studs ? Array.from({ length: 9 }, (_, k) => `<circle cx="${204 + k * 13}" cy="428" r="1.8" fill="${light}" stroke="${deep}" stroke-width=".6"/>`).join('') : '';
  const sash = spec.sash ? `<path d="M256 418 Q278 430 298 419 L302 428 Q278 439 256 430 Z" fill="${spec.sash}"/><path d="M294 423 Q313 422 316 434 Q308 441 297 433 L304 451 L296 450 L291 432 Z" fill="${spec.sash}" stroke="${deep}" stroke-width=".8"/>` : '';

  return {
    hair,
    styling,
    inHair: () => accessory,
    paints: paint,
    gems: [light, accent, '#fff0bd'],
    bare: sleeve !== 'long',
    narrow: true,
    legs,
    torso: () => `${neck()}<g filter="url(#${filter})"><path d="${skirtBase}" fill="url(#${skirtFill})"/><path d="${skirtBase}" fill="url(#${printId})" opacity="${spec.printOpacity || .74}"/><path d="${bodice}" fill="url(#${topFill})"/></g>
${apron}<path d="${waistband}" fill="${spec.belt || accent}" stroke="${deep}" stroke-width="1" stroke-linejoin="round"/>
${spec.bow === false ? '' : bow}${skirtDetails(shape, accent, light)}
<path d="M220 438 Q230 447 242 444 M292 438 Q282 447 270 444" fill="none" stroke="${deep}" stroke-width="2" stroke-linecap="round" opacity=".28" filter="url(#soft1)"/>
${collar}${dots}${mark}${pockets}${studs}${sash}`,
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
