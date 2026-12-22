// Curves: seeded chance, smooth lines through points, the shape between two
// edges, hairs that run along it, and tubes for limbs.
import { n, pt } from './svg.mjs';

// Chance that gives the same numbers on every run.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const mix = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];

// The points round `i`, for a curve that ends at its ends or closes on itself.
const picker = (pts, closed) => {
  const N = pts.length;
  return (i) => (closed ? pts[(i + N) % N] : pts[Math.max(0, Math.min(N - 1, i))]);
};
// A smooth path through points (Catmull-Rom, as cubic curves).
export function smooth(pts, { move = true, closed = false } = {}) {
  const at = picker(pts, closed);
  let d = `${move ? 'M' : 'L'}${pt(pts[0])}`;
  for (let i = 0; i < (closed ? pts.length : pts.length - 1); i += 1) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += ` C${pt([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${pt([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${pt(p2)}`;
  }
  return closed ? `${d} Z` : d;
}
// Points sampled along that same curve.
export function sample(pts, per = 8, closed = false) {
  const at = picker(pts, closed);
  const out = [];
  for (let i = 0; i < (closed ? pts.length : pts.length - 1); i += 1) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < per; s += 1) {
      const t = s / per;
      out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3)));
    }
  }
  if (!closed) out.push(pts.at(-1));
  return out;
}
// Every `step`th point, and always the last, for a curve that needs no more.
export const thin = (pts, step) => pts.filter((_, i) => i % step === 0 || i === pts.length - 1);
// The shape between two edges running the same way.
export const ribbon = (A, B) => `${smooth(A)} ${smooth([...B].reverse(), { move: false })} Z`;
// The edge a share `t` of the way from A to B.
export const between = (A, B, t) => A.map((p, i) => mix(p, B[i], t));

// Hairs drawn along the flow between two edges.
export function strands(A, B, { count, seed, inks, width, opacity, wander = 0.03, step = 3 }) {
  const r = rng(seed);
  const N = A.length;
  let out = '';
  for (let k = 0; k < count; k += 1) {
    const t = lerp(0.03, 0.97, (k + r()) / count);
    const w = (r() - 0.5) * wander * 2;
    const i0 = Math.floor(r() * 0.18 * (N - 1));
    const i1 = Math.ceil(N - 1 - r() * 0.22 * (N - 1));
    const line = [];
    for (let i = i0; i <= i1; i += 1) line.push(mix(A[i], B[i], Math.max(0.01, Math.min(0.99, t + w * Math.sin((i / N) * 5 + k)))));
    if (line.length < 3) continue;
    out += `<path d="${smooth(thin(line, step))}" stroke="${inks[Math.floor(r() * inks.length)]}" stroke-width="${n(lerp(...width, r()))}" opacity="${n(lerp(...opacity, r()))}"/>`;
  }
  return `<g fill="none" stroke-linecap="round">${out}</g>`;
}

// ---------------------------------------------------------------- tubes
// A limb along a line of points, `half` its half-width at each: its two edges
// and its ends.
export function tube(points, half, per = 6) {
  const line = sample(points, per);
  const N = line.length - 1;
  const w = (i) => {
    const t = (i / N) * (half.length - 1);
    const k = Math.min(half.length - 2, Math.floor(t));
    return lerp(half[k], half[k + 1], t - k);
  };
  const edge = (side) => line.map((p, i) => {
    const a = line[Math.max(0, i - 1)];
    const b = line[Math.min(N, i + 1)];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] - (side * w(i) * (b[1] - a[1])) / L, p[1] + (side * w(i) * (b[0] - a[0])) / L];
  });
  return { A: edge(1), B: edge(-1), line };
}
const width = (t, i) => Math.hypot(t.A[i][0] - t.B[i][0], t.A[i][1] - t.B[i][1]);
// Its outline: round where it starts, cut straight where it ends, and round at
// its `joint` (a point and a radius) if it has one, where a sharp bend would
// leave a corner.
export function tubePath(t) {
  const r = n(width(t, 0) / 2);
  const outline = `${smooth(t.A)} L${pt(t.B.at(-1))} ${smooth([...t.B].reverse(), { move: false })} A${r} ${r} 0 0 0 ${pt(t.A[0])} Z`;
  if (!t.joint) return outline;
  const [x, y, R] = t.joint;
  // The disc winds the way the outline does, or it would cut a hole in it.
  const sweep = clockwise([...t.A, ...[...t.B].reverse()]) ? 1 : 0;
  return `${outline} M${pt([x - R, y])} a${R} ${R} 0 1 ${sweep} ${2 * R} 0 a${R} ${R} 0 1 ${sweep} ${-2 * R} 0 Z`;
}
// Whether a closed line of points runs clockwise on the screen.
const clockwise = (line) => line.reduce((sum, [x, y], i) => {
  const [x2, y2] = line[(i + 1) % line.length];
  return sum + x * y2 - x2 * y;
}, 0) > 0;
// The two edges of a band across a tube, from one share of its length to
// another, standing `grow` off its sides.
export function band(t, from, to, grow = 0) {
  const N = t.A.length - 1;
  const [i0, i1] = [Math.round(N * from), Math.round(N * to)];
  const [A, B] = [t.A.slice(i0, i1 + 1), t.B.slice(i0, i1 + 1)];
  const off = (P, Q) => P.map((p, i) => {
    const L = Math.hypot(p[0] - Q[i][0], p[1] - Q[i][1]) || 1;
    return [p[0] + ((p[0] - Q[i][0]) * grow) / L, p[1] + ((p[1] - Q[i][1]) * grow) / L];
  });
  return [off(A, B), off(B, A)];
}
