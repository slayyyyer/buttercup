// More for her feet: red cowboy boots, shearling boots, rubber boots, roller
// skates, gold ankle boots, ballet slippers, bunny slippers and lace-up boots.
// Each pair stands where her trainers do (see legs.mjs).
import { felt } from '../lib/felt.mjs';
import { define, fall, heartPath, n, starPath } from '../lib/svg.mjs';
import { stepped } from '../lib/pixels.mjs';

define('bootFelt', felt('bootFelt', { blur: 6, lift: 4.4, shadow: '#6d0b26', shadowAlpha: 0.55, shine: '#ffd9d2', shineAlpha: 0.5, rim: 0.24, seed: 31, lite: 0.05, dark: 0.03 }));
define('suedeFelt', felt('suedeFelt', { blur: 6, lift: 4.4, shadow: '#6b3a1a', shadowAlpha: 0.5, rim: 0.24, seed: 33, lite: 0.06, dark: 0.05, grainInk: [0.45, 0.24, 0.1] }));
define('fluffFelt', felt('fluffFelt', { blur: 3.4, lift: 2.6, shadow: '#a97f68', shadowAlpha: 0.5, shineAlpha: 0.6, rim: 0.2, seed: 34, lite: 0.06, dark: 0.04, margin: 0.2 }));
define('rubberFelt', felt('rubberFelt', { blur: 6, lift: 4.6, shadow: '#a5660c', shadowAlpha: 0.5, shineAlpha: 0.7, rim: 0.24, seed: 35, lite: 0.02, dark: 0.02 }));
define('leatherFelt', felt('leatherFelt', { blur: 4.6, lift: 3.4, shadow: '#8d7fa3', shadowAlpha: 0.45, shineAlpha: 0.5, rim: 0.2, seed: 37, lite: 0.03, dark: 0.03 }));
define('wheelFelt', felt('wheelFelt', { blur: 2.6, lift: 2, shadow: '#98224f', shadowAlpha: 0.5, rim: 0.24, seed: 38, lite: 0.03, dark: 0.03, margin: 0.2 }));
define('bootRed', fall('bootRed', 528, 622, '0 .55 1', ['#f4505f', '#dc2846', '#b9183a']));
define('suede', fall('suede', 548, 620, '0 1', ['#e4b07a', '#c98a52']));
define('rubber', fall('rubber', 530, 620, '0 1', ['#ffdf6e', '#f8bd35']));
define('gildFelt', felt('gildFelt', { blur: 5, lift: 4, shadow: '#7a4a08', shadowAlpha: 0.55, shine: '#fffbe0', shineAlpha: 0.8, rim: 0.26, seed: 91, grain: 0.5, lite: 0.12, dark: 0.07, grainInk: [0.5, 0.3, 0.04] }));
define('goldBoot', fall('goldBoot', 562, 620, '0 .5 1', ['#ffe183', '#f5bf45', '#dc9a2a']));
define('starlight', fall('starlight', 562, 620, '0 1', ['#fff7cf', '#ffe48d']));
define('slipperFelt', felt('slipperFelt', { blur: 4.4, lift: 3.4, shadow: '#a03a74', shadowAlpha: 0.45, shineAlpha: 0.7, rim: 0.22, seed: 92, lite: 0.03, dark: 0.03, margin: 0.2 }));
define('slipper', fall('slipper', 586, 618, '0 1', ['#ffcfe4', '#f79ec6']));
define('bunnyFelt', felt('bunnyFelt', { blur: 6, lift: 4.6, shadow: '#b0507e', shadowAlpha: 0.42, shineAlpha: 0.6, rim: 0.2, seed: 93, lite: 0.07, dark: 0.04 }));
define('punkFelt', felt('punkFelt', { blur: 6, lift: 4.6, shadow: '#08050c', shadowAlpha: 0.66, shine: '#e9dcff', shineAlpha: 0.5, rim: 0.3, seed: 94, lite: 0.05, dark: 0.03, grainInk: [0.04, 0.03, 0.07] }));
define('punk', fall('punk', 526, 616, '0 .5 1', ['#5b5167', '#453c50', '#352d40']));

// Both of a pair. `one` draws a shoe round x = 0 with its toe to the left, by
// `m`, which puts an x on the canvas, and `flat`, a stepped sole made of boxes
// between two x and two y.
const pair = (one) => [[212, 1], [300, -1]].map(([cx, side]) => {
  const m = (x) => n(cx + side * x);
  const flat = (boxes, round) => stepped(boxes.map(([x0, x1, y0, y1]) => [[m(x0), y0], [m(x1), y0], [m(x1), y1], [m(x0), y1]]), { cell: 4.5, ox: cx, oy: 607, round });
  return one(m, flat);
}).join('');

export const cowboyBoots = () => pair((m, flat) => {
  const boot = `M${m(-20)} 527 Q${m(-8)} 529 ${m(8)} 545 Q${m(24)} 529 ${m(36)} 527 C${m(35)} 550 ${m(29)} 572 ${m(28)} 588 C${m(30)} 598 ${m(31)} 606 ${m(30)} 613 L${m(-46)} 616 C${m(-50)} 608 ${m(-38)} 603 ${m(-26)} 596 C${m(-15)} 589 ${m(-15)} 566 ${m(-20)} 527 Z`;
  // Its sole, its heel, and the arch between them.
  const sole = flat([[-45, 4, 616, 625], [13, 31, 611.5, 625], [2, 15, 611.5, 616]], 1);
  const glint = ([x, y], k) => `<path d="M${m(x)} ${y - 2.6} L${m(x + 0.8)} ${y - 0.8} L${m(x + 2.6)} ${y} L${m(x + 0.8)} ${y + 0.8} L${m(x)} ${y + 2.6} L${m(x - 0.8)} ${y + 0.8} L${m(x - 2.6)} ${y} L${m(x - 0.8)} ${y - 0.8} Z" fill="#fff" opacity="${k % 2 ? 0.55 : 0.85}"/>`;
  return `<g filter="url(#bootFelt)"><path d="${sole}" fill="#7c2c22"/></g><g filter="url(#bootFelt)"><path d="${boot}" fill="url(#bootRed)"/></g>
<path d="M${m(-19.4)} 529.6 Q${m(-8)} 531.6 ${m(8)} 547.6 Q${m(24)} 531.6 ${m(35.4)} 529.6" fill="none" stroke="#ffe9e4" stroke-width="2.4" stroke-linecap="round"/><path d="${heartPath(m(8), 563, 13, 12)}" fill="#ffe9e4"/>
<path d="M${m(-9)} 558 C${m(-7)} 574 ${m(0)} 580 ${m(8)} 583 C${m(16)} 580 ${m(23)} 574 ${m(25)} 558" fill="none" stroke="#ffd0ca" stroke-width="1.9" stroke-linecap="round"/><path d="M${m(-16)} 594 C${m(-8)} 599 ${m(-6)} 606 ${m(-9)} 613 M${m(-25)} 603 Q${m(-16)} 603 ${m(-14)} 609" fill="none" stroke="#ffd0ca" stroke-width="1.7" stroke-linecap="round"/>
${[[-8, 556], [22, 548], [2, 577], [18, 584], [-24, 604], [-6, 608], [14, 603]].map(glint).join('')}`;
});

// Suede, with fluff at the top, a seam and a button.
export const shearlings = () => pair((m, flat) => {
  const boot = `M${m(-19)} 552 L${m(34)} 552 C${m(35)} 574 ${m(35)} 594 ${m(35)} 611 L${m(-43)} 611 C${m(-44)} 596 ${m(-34)} 590 ${m(-22)} 586 C${m(-17)} 580 ${m(-18)} 566 ${m(-19)} 552 Z`;
  const fluff = Array.from({ length: 9 }, (_, k) => `<circle cx="${m(-17 + k * 6.2)}" cy="${k % 2 ? 550.5 : 547}" r="${k % 2 ? 7 : 7.8}" fill="${k % 2 ? '#fff4e8' : '#fffaf2'}"/>`).join('');
  return `<g filter="url(#suedeFelt)"><path d="${boot}" fill="url(#suede)"/></g><path d="M${m(-17)} 587 C${m(-6)} 594 ${m(-2)} 602 ${m(-3)} 610 M${m(20)} 560 V608" fill="none" stroke="#fff0dc" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="4 3.4" opacity=".85"/>
<g filter="url(#suedeFelt)"><path d="${flat([[-45, 36, 611, 625]], 1.2)}" fill="#8a5a3a"/></g><path d="M${m(-42)} 615.5 L${m(33)} 615.5" stroke="#fff0dc" stroke-width="2.2" stroke-linecap="round" opacity=".9"/><g filter="url(#fluffFelt)">${fluff}</g>
<circle cx="${m(20)}" cy="572" r="4.6" fill="#7b4a2c"/><circle cx="${m(20)}" cy="572" r="3" fill="#a56c44"/>`;
});

// Yellow ones for the garden, with little flowers on them.
export const rubberBoots = () => pair((m, flat) => {
  const boot = `M${m(-20)} 532 L${m(36)} 532 C${m(35)} 556 ${m(32)} 576 ${m(33)} 612 L${m(-42)} 612 C${m(-44)} 598 ${m(-34)} 592 ${m(-22)} 588 C${m(-15)} 582 ${m(-17)} 560 ${m(-20)} 532 Z`;
  const flower = ([x, y, r]) => {
    const petals = Array.from({ length: 5 }, (_, k) => {
      const angle = ((72 * k - 90) * Math.PI) / 180;
      return `<circle cx="${n(r * Math.cos(angle))}" cy="${n(r * Math.sin(angle))}" r="${n(r * 0.78)}" fill="#fffaf0"/>`;
    });
    return `<g transform="translate(${m(x)} ${y})">${petals.join('')}<circle r="${n(r * 0.66)}" fill="#f28a3c"/></g>`;
  };
  return `<g filter="url(#rubberFelt)"><path d="${boot}" fill="url(#rubber)"/></g><g filter="url(#rubberFelt)"><path d="M${m(-22)} 528 L${m(38)} 528 L${m(37)} 540 L${m(-21)} 540 Z" fill="#fff6dc"/></g>
${[[17, 562, 4.6], [-2, 580, 3.8], [20, 594, 3.8]].map(flower).join('')}<path d="M${m(-11)} 548 C${m(-9)} 560 ${m(-8)} 568 ${m(-10)} 578 M${m(-33)} 602 Q${m(-26)} 595 ${m(-17)} 595" fill="none" stroke="#fffbe8" stroke-width="3.4" stroke-linecap="round" opacity=".85"/>
<g filter="url(#rubberFelt)"><path d="${flat([[-44, 35, 611, 625]], 1.2)}" fill="#f2a22e"/></g>`;
});

// White boots on four pink wheels, two of them in sight, with a stopper.
export const skates = () => pair((m) => {
  const wheel = (x) => `<g filter="url(#wheelFelt)"><circle cx="${m(x)}" cy="615.5" r="10" fill="#ff7fae"/></g><circle cx="${m(x)}" cy="615.5" r="4.4" fill="#fff3d8"/><circle cx="${m(x)}" cy="615.5" r="2" fill="#f0a93a"/>`;
  return `<g filter="url(#leatherFelt)"><path d="M${m(-10)} 566 L${m(28)} 566 L${m(30)} 604 L${m(-46)} 604 C${m(-49)} 590 ${m(-36)} 586 ${m(-24)} 583 C${m(-14)} 580 ${m(-10)} 574 ${m(-10)} 566 Z" fill="#fffaf4"/><path d="M${m(-46)} 604 C${m(-49)} 590 ${m(-38)} 587 ${m(-30)} 585 C${m(-22)} 590 ${m(-21)} 598 ${m(-22)} 604 Z" fill="#ff9a5c"/></g>
<g filter="url(#leatherFelt)"><path d="M${m(-44)} 602 L${m(30)} 602 L${m(27)} 609 L${m(-40)} 609 Z" fill="#b9b0d0"/><rect x="${Math.min(m(-55), m(-44))}" y="603" width="11" height="11" rx="4" fill="#e8455f"/></g>${wheel(-28)}${wheel(16)}`;
});

// Gold ankle boots with a star on the side, and a glitter of dots.
export const goldBoots = () => pair((m, flat) => {
  const boot = `M${m(-17)} 562 Q${m(7)} 570 ${m(30)} 562 C${m(31)} 580 ${m(29)} 596 ${m(31)} 613 L${m(-43)} 613 C${m(-46)} 599 ${m(-35)} 594 ${m(-24)} 590 C${m(-15)} 586 ${m(-15)} 576 ${m(-17)} 562 Z`;
  return `<g filter="url(#gildFelt)"><path d="${flat([[-44, -4, 611.5, 625], [13, 32, 611.5, 625], [-44, 32, 611.5, 616]], 1)}" fill="#b9781f"/></g><g filter="url(#gildFelt)"><path d="${boot}" fill="url(#goldBoot)"/></g>
<path d="M${m(-15.6)} 566 Q${m(7)} 574 ${m(29)} 566" fill="none" stroke="#fff6cf" stroke-width="2.6" stroke-linecap="round" opacity=".9"/><path d="M${m(-23)} 592 C${m(-12)} 598 ${m(-8)} 605 ${m(-9)} 612" fill="none" stroke="#a5681a" stroke-width="1.8" stroke-linecap="round" opacity=".6"/>
<path d="${starPath(m(9), 587, 7.6, { turn: 0.1 })}" fill="url(#starlight)" stroke="#b9781f" stroke-width="1"/>${[[-30, 603, 1.6], [-18, 607, 1.2], [22, 576, 1.4], [20, 603, 1.5], [-6, 577, 1.3], [0, 604, 1.1]].map(([x, y, r]) => `<circle cx="${m(x)}" cy="${y}" r="${r}" fill="#fffbe6"/>`).join('')}`;
});

// Pink ballet slippers, with ribbons crossed round her calves.
export const balletSlippers = () => pair((m, flat) => {
  const foot = `M${m(-12)} 560 L${m(25)} 560 C${m(26)} 584 ${m(29)} 598 ${m(28)} 612 L${m(-38)} 612 C${m(-40)} 602 ${m(-28)} 597 ${m(-19)} 591 C${m(-12)} 585 ${m(-12)} 574 ${m(-12)} 560 Z`;
  const shoe = `M${m(-20)} 598 C${m(-10)} 604 ${m(4)} 606 ${m(14)} 600 C${m(20)} 596 ${m(25)} 590 ${m(29)} 586 C${m(33)} 598 ${m(33)} 610 ${m(31)} 616 L${m(-42)} 616 C${m(-46)} 604 ${m(-32)} 599 ${m(-20)} 598 Z`;
  const ribbons = [[-14, 588, 27, 572], [27, 588, -13, 572], [-13, 572, 27, 555], [26, 572, -13, 555], [-13, 555, 28, 537], [27, 555, -13, 537]]
    .map(([a, b, c, d]) => `M${m(a)} ${b} Q${m((a + c) / 2)} ${(b + d) / 2 + 5} ${m(c)} ${d}`).join(' ');
  return `<g filter="url(#skinFelt)"><path d="${foot}" fill="url(#skinBody)"/></g><path d="${ribbons}" fill="none" stroke="#d977a6" stroke-width="5.4" stroke-linecap="round"/><path d="${ribbons}" fill="none" stroke="#ffd3e6" stroke-width="3.6" stroke-linecap="round"/><g filter="url(#slipperFelt)"><path d="${flat([[-43, 32, 616, 625]], 1.2)}" fill="#d977a6"/></g><g filter="url(#slipperFelt)"><path d="${shoe}" fill="url(#slipper)"/></g><path d="M${m(-19)} 599.4 C${m(-10)} 605.4 ${m(4)} 607.4 ${m(14)} 601.4 C${m(20)} 597.4 ${m(25)} 591.4 ${m(28.4)} 588" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>`;
});

// Slippers with ears and a face, for indoors.
export const bunnies = () => pair((m, flat) => {
  const ear = (x, lean) => `<g transform="translate(${m(x)} 590) rotate(${(m(1) - m(0)) * lean})"><path d="M-6.6 4 C-11 -10 -9 -29 0 -31 C9 -29 11 -10 6.6 4 Z" fill="#ffc2da"/><path d="M-2.8 0 C-5.4 -9 -4.6 -21 0 -23 C4.6 -21 5.4 -9 2.8 0 Z" fill="#ff8fbd"/></g>`;
  return `<g filter="url(#bunnyFelt)"><path d="${flat([[-47, 37, 616, 625]], 1.4)}" fill="#e985b2"/></g><g filter="url(#bunnyFelt)">${ear(-7, 17)}</g>
<g filter="url(#bunnyFelt)"><path d="M${m(-20)} 588 C${m(-8)} 580 ${m(24)} 578 ${m(35)} 592 C${m(41)} 604 ${m(38)} 616 ${m(34)} 617 L${m(-42)} 617 C${m(-54)} 612 ${m(-52)} 592 ${m(-20)} 588 Z" fill="#ffc2da"/></g><g filter="url(#bunnyFelt)">${ear(-24, -16)}</g>
<g filter="url(#bunnyFelt)"><ellipse cx="${m(-30)}" cy="608" rx="9.6" ry="6.8" fill="#fff6fa"/></g><path d="M${m(-33.4)} 603.4 H${m(-27.4)} L${m(-30.4)} 607 Z" fill="#ff6fa8" stroke="#ff6fa8" stroke-width="1.6" stroke-linejoin="round"/>
<g fill="#3a2238"><rect x="${Math.min(m(-42.4), m(-38.6))}" y="596" width="3.8" height="6.4" rx=".8"/><rect x="${Math.min(m(-22.4), m(-18.6))}" y="596" width="3.8" height="6.4" rx=".8"/></g><g fill="#fff"><rect x="${Math.min(m(-41.6), m(-40))}" y="596.8" width="1.6" height="1.8"/><rect x="${Math.min(m(-21.6), m(-20))}" y="596.8" width="1.6" height="1.8"/></g><circle cx="${m(-14)}" cy="606" r="3.4" fill="#ff8fbd" opacity=".6"/>`;
});

// Black lace-up boots on a thick sole, with pink laces.
export const combatBoots = () => pair((m, flat) => {
  const boot = `M${m(-19)} 530 Q${m(8)} 536 ${m(33)} 530 C${m(33)} 556 ${m(31)} 580 ${m(33)} 609 L${m(-43)} 609 C${m(-46)} 593 ${m(-35)} 588 ${m(-23)} 584 C${m(-15)} 578 ${m(-17)} 556 ${m(-19)} 530 Z`;
  const laces = [[541, -14, 4], [551, -13, 4], [561, -13, 4], [571, -13, 3], [581, -18, 0]].map(([y, a, b]) => `M${m(a)} ${y} L${m(b)} ${y + 7} M${m(b)} ${y} L${m(a)} ${y + 7}`).join(' ');
  return `<g filter="url(#punkFelt)"><path d="${flat([[-46, 36, 607, 625]], 1)}" fill="#2c2536"/></g><g filter="url(#punkFelt)"><path d="${boot}" fill="url(#punk)"/></g>
<path d="M${m(-42)} 609.5 H${m(33)}" stroke="#ffd34f" stroke-width="2" stroke-dasharray="4 3" stroke-linecap="round" opacity=".9"/><path d="${laces}" fill="none" stroke="#ff69ad" stroke-width="2.7" stroke-linecap="round"/>
<path d="M${m(-5)} 537 C${m(-22)} 526 ${m(-26)} 538 ${m(-5)} 538 C${m(10)} 526 ${m(18)} 535 ${m(-5)} 538 M${m(-5)} 538 L${m(-13)} 550 M${m(-5)} 538 L${m(4)} 550" fill="none" stroke="#ff8cc0" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M${m(-36)} 600 Q${m(-32)} 594 ${m(-24)} 592 M${m(25)} 545 Q${m(27)} 566 ${m(25)} 588" fill="none" stroke="#cdbde6" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>`;
});
