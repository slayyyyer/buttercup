// Pixel shapes: the stepped outline her hair and soles have, and small pictures.
import { n, roundPoly } from './svg.mjs';

const inside = (x, y, poly) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
// Whether a point is in a shape or within `grow` of its edge.
const near = (x, y, poly, grow) => {
  if (inside(x, y, poly)) return true;
  if (!grow) return false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const [ax, ay] = poly[j];
    const [dx, dy] = [poly[i][0] - ax, poly[i][1] - ay];
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    if (Math.hypot(x - ax - t * dx, y - ay - t * dy) <= grow) return true;
  }
  return false;
};

// The groups of free cells in a grid that touch each other, and that taken
// cells close in on every side.
function gaps(taken, [x0, x1], [y0, y1]) {
  const seen = new Set();
  const found = [];
  for (let j = y0; j <= y1; j += 1) {
    for (let i = x0; i <= x1; i += 1) {
      const gap = [];
      let closed = true;
      const queue = [[i, j]];
      while (queue.length) {
        const [a, b] = queue.pop();
        const key = `${a},${b}`;
        if (a < x0 || a > x1 || b < y0 || b > y1) closed = false;
        else if (!taken.has(key) && !seen.has(key)) {
          seen.add(key);
          gap.push(key);
          queue.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
        }
      }
      if (closed && gap.length) found.push(gap);
    }
  }
  return found;
}

// The stepped outline of some shapes: every grid cell whose middle is in one,
// or within `grow` of it, traced round. A gap inside it of no more than `fill`
// cells is closed.
export function stepped(shapes, { cell = 9, grow = 0, round = 1.2, ox = 0, oy = 0, fill = 0 } = {}) {
  const xs = shapes.flat().map((p) => p[0]);
  const ys = shapes.flat().map((p) => p[1]);
  const span = (values, o) => [Math.floor((Math.min(...values) - grow - o) / cell) - 1, Math.ceil((Math.max(...values) + grow - o) / cell) + 1];
  const [x0, x1] = span(xs, ox);
  const [y0, y1] = span(ys, oy);
  const on = new Set();
  for (let j = y0; j <= y1; j += 1) {
    for (let i = x0; i <= x1; i += 1) {
      if (shapes.some((poly) => near(ox + (i + 0.5) * cell, oy + (j + 0.5) * cell, poly, grow))) on.add(`${i},${j}`);
    }
  }
  for (const gap of fill ? gaps(on, [x0, x1], [y0, y1]) : []) if (gap.length <= fill) gap.forEach((key) => on.add(key));
  const has = (i, j) => on.has(`${i},${j}`);
  const edges = new Map();
  const add = (a, b) => edges.set(a.join(), [...(edges.get(a.join()) ?? []), b]);
  for (const key of on) {
    const [i, j] = key.split(',').map(Number);
    if (!has(i, j - 1)) add([i, j], [i + 1, j]);
    if (!has(i + 1, j)) add([i + 1, j], [i + 1, j + 1]);
    if (!has(i, j + 1)) add([i + 1, j + 1], [i, j + 1]);
    if (!has(i - 1, j)) add([i, j + 1], [i, j]);
  }
  const loops = [];
  while (edges.size) {
    const [start] = edges.keys();
    const loop = [];
    let at = start;
    do {
      const next = edges.get(at);
      const to = next.pop();
      if (!next.length) edges.delete(at);
      loop.push(at.split(',').map(Number));
      at = to.join();
    } while (at !== start && edges.has(at));
    const corners = loop.filter((p, i) => {
      const a = loop[(i + loop.length - 1) % loop.length];
      const b = loop[(i + 1) % loop.length];
      return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) !== 0;
    });
    loops.push(roundPoly(corners.map(([i, j]) => [ox + i * cell, oy + j * cell]), round));
  }
  return loops.join(' ');
}

// A small picture: rows of characters, one colour a character, `cell` square.
export function pixels(rows, inks, left, top, cell) {
  let out = '';
  rows.forEach((row, j) => {
    let i = 0;
    while (i < row.length) {
      let k = i + 1;
      while (k < row.length && row[k] === row[i]) k += 1;
      const ink = inks[row[i]];
      if (ink) out += `<rect x="${n(left + i * cell)}" y="${n(top + j * cell)}" width="${n((k - i) * cell + 0.15)}" height="${n(cell + 0.15)}" fill="${ink}"/>`;
      i = k;
    }
  });
  return `<g shape-rendering="crispEdges">${out}</g>`;
}
