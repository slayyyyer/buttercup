// Black lace: sheer net with little roses in it and a scalloped edge. A glove
// is a cuff round her forearm, and a piece over each way she holds her hand,
// which leaves her fingers bare.
import { band, mix, ribbon } from '../lib/curves.mjs';
import { define, n } from '../lib/svg.mjs';

const INK = '#2b1e39';
const bloom = (at) => `<circle cx="${at}" cy="${at}" r="3.1" fill="${INK}"/><path d="M${n(at - 1.92)} ${n(at + 0.31)} Q${n(at - 0.93)} ${n(at - 2.48)} ${n(at + 1.43)} ${n(at - 1.12)} Q${n(at + 1.86)} ${n(at + 1.55)} ${n(at - 0.31)} ${n(at + 1.3)}" fill="none" stroke="#8a749f" stroke-width=".7" stroke-linecap="round"/>`;
define('lace', `<pattern id="lace" patternUnits="userSpaceOnUse" width="14" height="14" patternTransform="rotate(14)"><path d="M0 0 L14 14 M-7 0 L7 14 M7 0 L21 14 M14 0 L0 14 M7 0 L-7 14 M21 0 L7 14" stroke="${INK}" stroke-width=".8" opacity=".8"/>${bloom(3.5)}${bloom(10.5)}</pattern>`);

const lace = (d) => `<path d="${d}" fill="${INK}" opacity=".5"/><path d="${d}" fill="url(#lace)"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="1.2" opacity=".9"/>`;
const scallops = (points, r = 2.7) => points.map(([x, y]) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${INK}"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.34)}" fill="#eebfb0" opacity=".85"/>`).join('');

// Round her bare forearm, from a share of the arm's length to her hand.
export function laceCuff(arm, from) {
  const [a, b] = band(arm, from, 1, 2);
  return `${lace(ribbon(a, b))}${scallops([0.04, 0.23, 0.42, 0.61, 0.8, 0.97].map((t) => mix(a[0], b[0], t)))}`;
}

const RING = '<ellipse cx="3.4" cy="-1.1" rx="4.4" ry="5.3" fill="#f3c553" stroke="#a5711a" stroke-width=".7"/><ellipse cx="3.4" cy="-1.1" rx="2.8" ry="3.6" fill="#ff9d6b"/><ellipse cx="2.6" cy="-2.3" rx="1" ry="1.3" fill="#fff3df"/>';
const row = (y, xs) => xs.map((x) => [x, y]);
// In a hand's own coordinates (see the hands in arms.mjs): what goes over the
// palm and the closed fingers of one that holds something, with a big ring, and
// over each of the others.
export const laceGlove = {
  palm: lace('M-15 -2 C-15 -11 -9 -15 -2 -15 L0 -15 C8 -15 13 -9 13 -2 L13 3 C13 11 8 16 0 16 L-2 16 C-9 16 -15 11 -15 3 Z'),
  fingers: `${lace('M-4 -13.2 L-9 -13.2 Q-13 -12.6 -13 -9.2 Q-13 -6 -11.6 -5.2 Q-13 -4 -13 -1.1 Q-13 2 -11.6 3 Q-13 4 -13 7 Q-13 11 -9 11.2 L-4 11.2 Z')}${scallops([[-4, -10.6], [-4, -5.4], [-4, -0.2], [-4, 5], [-4, 9.8]], 2.3)}${RING}`,
  open: `${lace('M-14 -5 L14 -5 L14.2 5 Q14 17 3 17 L-3 17 Q-14 17 -14.2 5 Z')}${scallops(row(-5, [-12.4, -7.4, -2.5, 2.5, 7.4, 12.4]))}`,
  flat: `${lace('M-13.6 -4 L13.6 -4 L13.8 6 Q13.6 16 3 16 L-3 16 Q-13.6 16 -13.8 6 Z')}${scallops(row(-4, [-12, -7.2, -2.4, 2.4, 7.2, 12]))}`,
  point: `${lace('M-13.8 0 L-4 0 L-4 9.4 L13.6 9.4 Q13 17 3 17 L-3 17 Q-13.6 17 -13.8 6 Z')}${scallops([[-12, 0], [-7.6, 0], [-3.6, 1.4], [-3.6, 6.2], [0.6, 9.6], [5.4, 9.6], [10.4, 9.6]], 2.3)}`,
};
