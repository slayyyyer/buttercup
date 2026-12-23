// Her strawberry-blonde hair, two ways: up in a big bun with two paintbrushes
// through it, and down in long waves swept over from a side part. Both give
//   back    behind all of her
//   behind  behind her shoulder, but in front of `back`
//   front   over her face and her clothes
import { felt } from '../lib/felt.mjs';
import { between, lerp, mix, ribbon, rng, sample, smooth, strands, thin } from '../lib/curves.mjs';
import { blur, define, fall, n } from '../lib/svg.mjs';
import { stepped } from '../lib/pixels.mjs';
import { brush } from '../props/brush.mjs';
import { SKIN } from './skin.mjs';

const HAIR = {
  rim: ['#bd663a', '#b8673a', '#b98246'], line: '#7d3b1c', shade: '#8c3d17', deep: '#a35730', ends: '#ffe09c',
  fill: ['#c2744a', '#f4ae7c', '#e39862', '#dc9259', '#efb878', '#ffe2ab'],
  dark: ['#a95c35', '#bf7146', '#cf8650'], light: ['#ffd09a', '#ffeac6', '#f8b880'],
};
const { fill, dark, light } = HAIR;
const grainInk = [0.62, 0.28, 0.1];
define('rimFelt', felt('rimFelt', { blur: 5, lift: 4, shadow: '#5c2a12', shadowAlpha: 0.5, shine: light[1], shineAlpha: 0.4, rim: 0.16, seed: 5, lite: 0.06, dark: 0.07, line: 0, grainInk }));
define('hairFelt', felt('hairFelt', { blur: 5.5, lift: 4.4, shadow: HAIR.shade, shadowAlpha: 0.6, shine: light[1], shineAlpha: 0.4, rim: 0.26, seed: 2, grain: 0.62, grainInk }));
define('soft4', blur('soft4', 4));
define('rimFill', fall('rimFill', 0, 440, '0 .5 1', HAIR.rim));
define('backFill', fall('backFill', 40, 440, '0 .5 1', [dark[1], HAIR.deep, dark[2]]));
define('hairFill', fall('hairFill', 34, 430, '0 .16 .32 .55 .8 1', fill));
define('hairFillB', fall('hairFillB', 34, 430, '0 .16 .32 .55 .8 1', [dark[1], fill[2], fill[3], dark[2], fill[2], fill[4]]));
define('bunFill', fall('bunFill', -28, 80, '0 .16 .32 .55 .8 1', [fill[3], fill[4], fill[1], fill[2], fill[3], dark[1]]));
define('bunFillB', fall('bunFillB', -28, 80, '0 .16 .32 .55 .8 1', [fill[2], fill[1], fill[2], fill[3], dark[2], dark[1]]));
define('hairEnds', `<linearGradient id="hairEnds" gradientUnits="userSpaceOnUse" x1="0" y1="236" x2="0" y2="436"><stop offset="0" stop-color="${HAIR.ends}" stop-opacity="0"/><stop offset=".55" stop-color="${HAIR.ends}" stop-opacity=".34"/><stop offset="1" stop-color="${HAIR.ends}" stop-opacity=".72"/></linearGradient>`);

const dense = (pts) => sample(pts, 5);
const loop = (a, b) => [...a, ...[...b].reverse()];
const LINE = 1.8;
// The stepped rim round her hair, with a darker line just inside its edge.
// `not` is a shape it stops at: another rim it grows out of.
function rimArt(id, d, not = null) {
  const art = `<g filter="url(#rimFelt)"><path d="${d}" fill="url(#rimFill)"/></g><clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="none" stroke="${HAIR.line}" stroke-width="${LINE * 2}" stroke-linejoin="round" clip-path="url(#${id})"/>`;
  if (!not) return art;
  return `<mask id="${id}-out" maskUnits="userSpaceOnUse" x="-20" y="-120" width="560" height="760"><path d="M-20 -120 H540 V640 H-20 Z" fill="#fff"/><path d="${not}" fill="#000" stroke="#fff" stroke-width="${LINE * 2}"/></mask><g mask="url(#${id}-out)">${art}</g>`;
}
// One lock between its two edges: its shadow on what is under it, its hairs,
// and the gold its ends turn.
function drawLock(a, b, { seed, fill: ink = 'hairFill', count = 13, shadow = 0.42, zone = '' }) {
  const d = ribbon(thin(a, 2), thin(b, 2));
  const under = shadow ? `<g${zone ? ` clip-path="url(#${zone})"` : ''}><path d="${d}" fill="${HAIR.shade}" opacity="${shadow}" transform="translate(1 5)" filter="url(#soft4)"/></g>` : '';
  return `${under}<g filter="url(#hairFelt)"><path d="${d}" fill="url(#${ink})"/>
${strands(a, b, { count, seed, inks: dark, width: [0.9, 2.6], opacity: [0.22, 0.52] })}
${strands(a, b, { count: Math.round(count * 0.8), seed: seed + 50, inks: light, width: [0.7, 2.1], opacity: [0.32, 0.8] })}<path d="${d}" fill="url(#hairEnds)"/></g>`;
}

// ---------------------------------------------------------------- down, in long waves
function wave(edge, amp, phase, turns, start) {
  const N = edge.length - 1;
  return edge.map(([x, y], i) => {
    const t = i / N;
    const ramp = Math.max(0, (t - start) / (1 - start)) ** 0.8;
    return [x + amp * ramp * Math.sin(phase + t * turns * Math.PI * 2), y];
  });
}
// The edges of one lock between two shares of a curtain. It swells and narrows
// with its wave, and closes to a curled tip.
const [AMP, TURNS, START, CLOSE, SWELL] = [17, 2.15, 0.27, 0.27, 0.24];
function lock({ A, B }, from, to, phase, tip) {
  const N = A.length - 1;
  const [a0, b0] = [between(A, B, from), between(A, B, to)];
  const swelled = a0.map((p, i) => {
    const t = i / N;
    const s = Math.max(0, (t - START) / (1 - START)) * SWELL * Math.sin(phase * 1.3 + t * TURNS * Math.PI * 4);
    return [mix(p, b0[i], -s), mix(b0[i], p, -s)];
  });
  const a = wave(swelled.map((p) => p[0]), AMP, phase, TURNS, START);
  const b = wave(swelled.map((p) => p[1]), AMP, phase + 0.15, TURNS, START);
  return [a, b].map((edge) => edge.map((p, i) => {
    const t = i / N;
    if (t < 1 - CLOSE) return p;
    const s = (t - (1 - CLOSE)) / CLOSE;
    const end = mix(a[i], b[i], 0.5);
    return [lerp(p[0], end[0], s ** 2.4) + tip[0] * s ** 2, lerp(p[1], end[1], s ** 2.4) + tip[1] * s ** 2];
  }));
}

export function down() {
  // The curtains either side of her part, from their inner edge to their outer.
  const L = {
    A: dense([[300, 92], [266, 100], [230, 119], [198, 150], [180, 190], [174, 232], [167, 276], [168, 320], [160, 364], [166, 398]]),
    B: dense([[288, 34], [224, 32], [164, 60], [130, 118], [121, 184], [114, 240], [103, 294], [104, 346], [94, 392], [108, 430]]),
  };
  const R = {
    A: dense([[298, 92], [320, 107], [334, 136], [340, 174], [341, 214], [348, 260], [346, 306], [353, 350], [347, 392]]),
    B: dense([[288, 34], [340, 39], [377, 74], [394, 132], [396, 192], [406, 246], [408, 300], [418, 350], [406, 398]]),
  };
  const locks = [
    [lock(L, 0.72, 1.0, 3.7, [-9, -10]), 3, 'hairFillB'],
    [lock(R, 0.7, 1.0, 0.4, [12, -8]), 13, 'hairFillB'],
    [lock(L, 0.24, 0.56, 4.3, [6, 14]), 5, 'hairFillB'],
    [lock(R, 0.22, 0.56, 1.1, [-6, 14]), 15, 'hairFillB'],
    [lock(L, 0.46, 0.82, 4.0, [-3, 6]), 7, 'hairFill'],
    [lock(R, 0.44, 0.8, 0.7, [4, 8]), 17, 'hairFill'],
    [lock(L, 0.0, 0.34, 4.7, [10, -2]), 9, 'hairFill'],
    [lock(R, 0.0, 0.34, 1.5, [-10, -2]), 19, 'hairFill'],
  ];
  const cap = sample([[256, 60], [330, 66], [372, 120], [380, 200], [376, 262], [256, 280], [136, 262], [132, 200], [140, 120], [182, 66]], 4, true);
  // The hair that hangs behind her.
  const hang = (x, end, half, phase, seed) => {
    const line = [[256 + (x - 256) * 0.7, 120], [256 + (x - 256) * 0.92, 200], [x, 270], [x + (x - 256) * 0.05, 330], [x + (x - 256) * 0.06, end - 26], [x + (x - 256) * 0.1, end]];
    const w = [half * 0.8, half, half * 1.05, half, half * 0.72, 0.6];
    const side = (s) => wave(dense(line.map(([px, py], i) => [px + s * w[i], py])), 12, phase, 2, 0.3);
    return [side(-1), side(1), seed];
  };
  const falls = [hang(256, 392, 34, 0.4, 201), hang(214, 404, 30, 3.4, 203), hang(298, 404, 30, 0.6, 205), hang(176, 416, 27, 3.8, 207), hang(336, 416, 27, 0.9, 209), hang(142, 424, 24, 4.1, 211), hang(370, 424, 24, 1.1, 213)];
  const trimmed = ([a, b]) => loop(a.slice(0, Math.round(a.length * 0.97)), b.slice(0, Math.round(b.length * 0.97)));
  const rim = stepped([cap, ...falls.map(trimmed), ...locks.map(([edges]) => trimmed(edges))], { cell: 9, grow: 7.5 });
  define('downZone', `<clipPath id="downZone"><path d="${rim}"/></clipPath>`);
  define('aboveShoulder', '<clipPath id="aboveShoulder"><path d="M0 -100 H512 V268 H214 L190 284 L0 284 Z"/></clipPath>');
  const draw = ([[a, b], seed, ink]) => drawLock(a, b, { seed, fill: ink, zone: 'downZone' });
  const left = locks.filter((_, i) => i % 2 === 0).map(draw).join('\n');
  const right = locks.filter((_, i) => i % 2).map(draw).join('\n');
  return {
    back: `${rimArt('downRim', rim)}
<g filter="url(#hairFelt)"><path d="${smooth(thin(cap, 2), { closed: true })}" fill="url(#backFill)"/></g>
${falls.map(([a, b, seed]) => `<g filter="url(#hairFelt)"><path d="${ribbon(thin(a, 2), thin(b, 2))}" fill="url(#backFill)"/>${strands(a, b, { count: 10, seed, inks: [HAIR.deep, dark[0]], width: [1.1, 3], opacity: [0.3, 0.6] })}${strands(a, b, { count: 6, seed: seed + 1, inks: [fill[3], fill[2]], width: [0.9, 2.2], opacity: [0.3, 0.65] })}</g>`).join('\n')}`,
    // Her left curtain goes behind her shoulder, and what is above the shoulder
    // is drawn again in front of her face.
    behind: left,
    front: `<g clip-path="url(#aboveShoulder)">${left}</g>\n${right}`,
  };
}

// ---------------------------------------------------------------- up, in the big bun
const BUN = { x: 256, y: 26, rx: 70, ry: 52 };
const onBun = (deg, k) => [BUN.x + BUN.rx * k * Math.cos((deg * Math.PI) / 180), BUN.y + BUN.ry * k * Math.sin((deg * Math.PI) / 180)];
// A wrap: part of a ring round the bun, thickest in its middle, closing at both ends.
const wrap = (from, to, r, w) => {
  const N = 30;
  const edge = (side) => Array.from({ length: N + 1 }, (_, i) => {
    const t = i / N;
    return onBun(from + (to - from) * t, r + (side * w * Math.sin(Math.PI * t) ** 0.55) / 2);
  });
  return [edge(1), edge(-1)];
};

export function up() {
  // Combed up off her face: hairs run from her hairline to the foot of the bun.
  const hairline = dense([[172, 208], [173, 176], [184, 145], [208, 121], [236, 110], [256, 113], [276, 110], [304, 121], [328, 145], [339, 176], [340, 208]]);
  const crown = dense([[158, 208], [144, 160], [154, 108], [186, 66], [224, 48], [256, 44], [288, 48], [326, 66], [358, 108], [368, 160], [354, 208]]);
  const cap = ribbon(thin(crown, 2), thin(hairline, 2));
  const r = rng(77);
  const comb = (inks, count, width, opacity) => {
    let out = '';
    for (let k = 0; k < count; k += 1) {
      const u = (k + r()) / count;
      const i = Math.min(hairline.length - 1, Math.floor(u * hairline.length));
      const [low, high] = [hairline[i], crown[i]];
      const end = [256 + (u - 0.5) * 92, 52];
      const mid = mix(low, high, 0.55 + 0.35 * Math.abs(u - 0.5));
      const q = mix(mid, end, 0.45);
      out += `<path d="${smooth([mix(low, high, r() * 0.12), mix(low, mid, 0.7), [q[0] + (mid[0] - 256) * 0.16, q[1]], end])}" stroke="${inks[Math.floor(r() * inks.length)]}" stroke-width="${n(lerp(...width, r()))}" opacity="${n(lerp(...opacity, r()))}"/>`;
    }
    return `<g fill="none" stroke-linecap="round">${out}</g>`;
  };
  const wraps = [
    [wrap(140, 400, 0.84, 0.36), 101, 'bunFill'],
    [wrap(-35, 205, 0.8, 0.42), 103, 'bunFillB'],
    [wrap(118, 372, 0.5, 0.36), 105, 'bunFill'],
    [wrap(-25, 190, 0.42, 0.38), 107, 'bunFillB'],
    [wrap(60, 330, 0.2, 0.26), 109, 'bunFill'],
    [wrap(-80, 170, 0.12, 0.24), 111, 'bunFillB'],
  ];
  // The loose strands by her face, left and right.
  const tail = (side, long) => {
    const line = [[186, 112], [165, 146], [157, 186], [162, 228], [149, 270], [156, 310 + long * 0.5], [143, 346 + long]];
    const half = [1.5, 6.5, 8, 8, 7.5, 6, 0.4];
    const edge = (s) => dense(line.map(([x, y], i) => [side < 0 ? x + s * half[i] : 512 - x - s * half[i], y]));
    return [edge(1), edge(-1)];
  };
  const tails = [[tail(-1, 0), 121], [tail(1, 26), 123]];
  const round = Array.from({ length: 40 }, (_, i) => onBun((i / 40) * 360, 1));
  const rim = stepped([[...crown, [330, 200], [182, 200]], round], { cell: 9, grow: 7 });
  const tailRim = stepped(tails.map(([[a, b]]) => loop(a.slice(8), b.slice(8))), { cell: 4.5, grow: 2.6, round: 1.4 });
  const ear = (side) => {
    const x = side < 0 ? 163 : 349;
    return `<g filter="url(#skinFelt)"><ellipse cx="${x}" cy="203" rx="12" ry="18" fill="${SKIN.fill[1]}"/></g><path d="M${x - side * 4} 194 Q${x + side * 7} 194 ${x + side * 3} 209" fill="none" stroke="#e59a86" stroke-width="2.6" stroke-linecap="round" opacity=".8"/><circle cx="${x + side * 2}" cy="220" r="4" fill="#bfe6ff" stroke="#fff" stroke-opacity=".65"/><circle cx="${x + side * 2 - 1.3}" cy="218.6" r="1.1" fill="#fff"/>`;
  };
  define('upZone', '<clipPath id="upZone"><path d="M60 -90 H452 V430 H60 Z"/></clipPath>');
  define('tailFadeFill', '<linearGradient id="tailFadeFill" gradientUnits="userSpaceOnUse" x1="0" y1="118" x2="0" y2="182"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>');
  define('tailFade', '<mask id="tailFade" maskUnits="userSpaceOnUse" x="60" y="60" width="400" height="400"><rect x="60" y="60" width="400" height="400" fill="url(#tailFadeFill)"/></mask>');
  return {
    back: `${rimArt('upRim', rim)}${ear(-1)}${ear(1)}`,
    behind: '',
    front: `<path d="${cap}" fill="${HAIR.shade}" opacity=".4" transform="translate(0 5)" filter="url(#soft4)"/>
<g filter="url(#hairFelt)"><path d="${cap}" fill="url(#hairFill)"/>${comb(dark, 46, [0.9, 2.6], [0.25, 0.55])}${comb(light, 34, [0.7, 2.1], [0.3, 0.75])}</g>
${brush([176, 98], [350, -24], { paint: ['#ff7fb2', '#e23f7f'], handle: ['#ff9cc0', '#e8508a'], size: 1.05 })}
${brush([336, 98], [164, -26], { paint: ['#8fd8ff', '#3fa7e8'], handle: ['#c9a6f0', '#8f62d0'], size: 1.05 })}
<ellipse cx="${BUN.x}" cy="${BUN.y + 7}" rx="${BUN.rx - 1}" ry="${BUN.ry}" fill="${HAIR.shade}" opacity=".5" filter="url(#soft4)"/>
<g filter="url(#hairFelt)"><ellipse cx="${BUN.x}" cy="${BUN.y}" rx="${BUN.rx}" ry="${BUN.ry}" fill="${dark[1]}"/></g>
${wraps.map(([[a, b], seed, ink]) => drawLock(a, b, { seed, fill: ink, count: 12, shadow: 0.5, zone: 'upZone' })).join('\n')}
${rimArt('tailRim', tailRim, rim)}<g mask="url(#tailFade)">${tails.map(([[a, b], seed]) => drawLock(a, b, { seed, count: 10, shadow: 0 })).join('')}</g>`,
  };
}
