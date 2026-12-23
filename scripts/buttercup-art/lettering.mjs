// Her handwriting: the pixel letters of the website's headings, as a font, and
// her name as she paints it, glossy as the heart on her easel.
import { pixels } from './lib/pixels.mjs';

// ---------------------------------------------------------------- the letters
// A letter is its rows from the top; each stands on the line under row 9, and
// `y`, `g` and the like hang three rows below it. A row may be cut short.
const ASCENT = 10;
const at = (top, ...rows) => [...Array(top).fill(''), ...rows];
const times = (count, row) => Array(count).fill(row);
const small = (...rows) => at(3, ...rows);

export const LETTERS = {
  a: small('.####.', '....##', '.#####', ...times(3, '##..##'), '.#####'),
  b: [...times(3, '##'), '#####.', ...times(5, '##..##'), '#####.'],
  c: small('.####.', '##..##', ...times(3, '##'), '##..##', '.####.'),
  d: [...times(3, '....##'), '.#####', ...times(5, '##..##'), '.#####'],
  e: small('.####.', ...times(2, '##..##'), '######', '##', '##..##', '.####.'),
  f: ['..###', ...times(2, '.##'), '#####', ...times(6, '.##')],
  g: small('.#####', ...times(5, '##..##'), '.#####', ...times(2, '....##'), '.####.'),
  h: [...times(3, '##'), '#####.', ...times(6, '##..##')],
  i: ['##', '##', '', ...times(7, '##')],
  j: ['..##', '..##', '', ...times(9, '..##'), '###.'],
  k: [...times(3, '##'), '##..##', '##.##.', '####', '###', '####', '##.##.', '##..##'],
  l: [...times(9, '##.'), '.##'],
  m: small('#########.', ...times(6, '##..##..##')),
  n: small('#####.', ...times(6, '##..##')),
  o: small('.####.', ...times(5, '##..##'), '.####.'),
  p: small('#####.', ...times(5, '##..##'), '#####.', ...times(3, '##')),
  q: small('.#####', ...times(5, '##..##'), '.#####', ...times(3, '....##')),
  r: small('##.##', '####', ...times(5, '##')),
  s: small('.#####', '##', '##', '.####.', ...times(2, '....##'), '#####.'),
  t: at(1, ...times(2, '.##'), '#####', ...times(5, '.##'), '..###'),
  u: small(...times(6, '##..##'), '.#####'),
  v: small(...times(4, '##..##'), ...times(2, '.####.'), '..##'),
  w: small(...times(6, '##..##..##'), '.########.'),
  x: small(...times(2, '##..##'), '.####.', '..##', '.####.', ...times(2, '##..##')),
  y: small(...times(6, '##..##'), '.#####', ...times(2, '....##'), '.####.'),
  z: small('######', '....##', '...##.', '..##', '.##', '##', '######'),
  0: ['.####.', ...times(8, '##..##'), '.####.'],
  1: ['..##', '.###', '####', ...times(7, '..##')],
  2: ['.####.', '##..##', ...times(2, '....##'), '...##.', '..##', '.##', '##', '##', '######'],
  3: ['.####.', '##..##', ...times(2, '....##'), '..###.', ...times(3, '....##'), '##..##', '.####.'],
  4: ['....##.', '...###.', '..####.', '.##.##.', '##..##.', '#######', ...times(4, '....##.')],
  5: ['######', '##', '##', '#####.', ...times(4, '....##'), '##..##', '.####.'],
  6: ['.####.', '##..##', '##', '##', '#####.', ...times(4, '##..##'), '.####.'],
  7: ['######', ...times(2, '....##'), ...times(2, '...##.'), ...times(5, '..##')],
  8: ['.####.', ...times(3, '##..##'), '.####.', ...times(4, '##..##'), '.####.'],
  9: ['.####.', ...times(4, '##..##'), '.#####', ...times(2, '....##'), '##..##', '.####.'],
  '.': at(8, '##', '##'),
  ',': at(8, '##', '##', '.#', '#.'),
  ':': at(4, '##', '##', '', '', '##', '##'),
  '!': [...times(7, '##'), '', '##', '##'],
  '?': ['.####.', '##..##', '....##', '...##.', ...times(2, '..##'), '', '', '..##', '..##'],
  '’': ['##', '##', '.#', '#.'],
  '-': at(5, '####', '####'),
  '–': at(5, '######', '######'),
  '&': ['.###', '##.##', '##.##', '.###', '.###.##', '##.###', ...times(2, '##..##'), '##.####', '.###.##'],
  '+': at(3, '', '..##', '..##', '######', '######', '..##', '..##'),
  ' ': [],
};
const SAME = { "'": '’', '—': '–' };
const SPACE = 4;
const widthOf = (rows) => Math.max(...rows.map((row) => row.length), 0) || SPACE;

// ---------------------------------------------------------------- her name
// The pixels of a word as a set of "x,y", a pixel apart from letter to letter.
function spell(word) {
  const on = new Set();
  const starts = [];
  let x = 0;
  for (const letter of word) {
    const rows = LETTERS[letter];
    starts.push(x);
    rows.forEach((row, y) => [...row].forEach((c, i) => c === '#' && on.add(`${x + i},${y}`)));
    x += widthOf(rows) + 1;
  }
  return { on, starts, width: x - 1 };
}
// The same shape at twice the pixels, its steps halved (the Scale2x rule).
function finer(on) {
  const has = (x, y) => on.has(`${x},${y}`);
  const out = new Set();
  const xs = [...on].map((key) => key.split(',').map(Number));
  const [x1, y1] = [Math.max(...xs.map((p) => p[0])) + 1, Math.max(...xs.map((p) => p[1])) + 1];
  for (let y = -1; y <= y1; y += 1) {
    for (let x = -1; x <= x1; x += 1) {
      const p = has(x, y);
      const [a, b, c, d] = [has(x, y - 1), has(x + 1, y), has(x - 1, y), has(x, y + 1)];
      const four = [
        c === a && c !== d && a !== b ? a : p,
        a === b && a !== c && b !== d ? b : p,
        d === c && d !== b && c !== a ? c : p,
        b === d && b !== a && d !== c ? d : p,
      ];
      four.forEach((v, k) => v && out.add(`${2 * x + (k % 2)},${2 * y + (k >> 1)}`));
    }
  }
  return out;
}

// Her paints, and the buttercup that grows from the `r`.
const INKS = { P: '#ff5f9e', L: '#ffd0e2', D: '#d93d7d', O: '#8f1f52', Y: '#ffd34f', W: '#fff3bd', G: '#f0a93a', B: '#b8741a' };
const BUTTERCUP = [
  '....BBBBB....',
  '...BYYWYYB...',
  '.BBBYWYYYBBB.',
  'BYYBYYYYGBYYB',
  'BYWYYYGYYYWYB',
  'BYYYYGBGYYYYB',
  '.BYYYYGYYYGB.',
  '..BGYYYYYGB..',
  '.BYYYGBGYYYB.',
  'BYWYYB.BYWYYB',
  'BYYYGB.BYYYGB',
  '.BGGB...BGGB.',
  '..BB.....BB..',
];

// A row of characters for each row of pixels, as pixels() takes them.
export function nameArt(word = 'buttercup') {
  const { on: coarse, starts } = spell(word);
  const on = finer(coarse);
  const has = (x, y) => on.has(`${x},${y}`);
  const cells = new Map();
  const put = (x, y, ink) => cells.set(`${x},${y}`, ink);
  for (const key of on) {
    const [x, y] = key.split(',').map(Number);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!has(x + dx, y + dy)) put(x + dx, y + dy, 'O');
  }
  for (const key of on) {
    const [x, y] = key.split(',').map(Number);
    // Shaded along the right and underneath, with a shine up at the left.
    const shade = !has(x + 1, y) || !has(x, y + 1);
    const shine = !shade && has(x - 1, y) && !has(x - 2, y) && has(x, y - 1) && !has(x, y - 3);
    put(x, y, shade ? 'D' : shine ? 'L' : 'P');
  }
  const r = word.indexOf('r');
  if (r >= 0) {
    const [left, top] = [2 * (starts[r] + 3) - 1, -7];
    BUTTERCUP.forEach((row, j) => [...row].forEach((c, i) => c !== '.' && put(left + i, top + j, c)));
  }
  const spots = [...cells.keys()].map((key) => key.split(',').map(Number));
  const [x0, y0] = [0, 1].map((k) => Math.min(...spots.map((p) => p[k])));
  const [x1, y1] = [0, 1].map((k) => Math.max(...spots.map((p) => p[k])));
  const rows = [];
  for (let y = y0; y <= y1; y += 1) {
    let row = '';
    for (let x = x0; x <= x1; x += 1) row += cells.get(`${x},${y}`) ?? '.';
    rows.push(row);
  }
  return rows;
}
export function nameSvg(word) {
  const rows = nameArt(word);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${rows[0].length} ${rows.length}">${pixels(rows, INKS, 0, 0, 1)}</svg>\n`;
}

// ---------------------------------------------------------------- the font
// A pixel is 100 units and the letters are drawn on 16 of them, so a heading is
// sharp at any multiple of 16 px. Capitals look like the small letters: she
// writes them that way.
const UNIT = 100;
const EM = 16 * UNIT;
const DESCENT = 3;

// The outline of a letter's pixels, wound the way a font wants it, y up.
function outlines(rows) {
  const has = (x, y) => rows[y]?.[x] === '#';
  const next = new Map();
  const add = (a, b) => next.set(a.join(), [...(next.get(a.join()) ?? []), b]);
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== '#') return;
    if (!has(x, y - 1)) add([x, y], [x + 1, y]);
    if (!has(x + 1, y)) add([x + 1, y], [x + 1, y + 1]);
    if (!has(x, y + 1)) add([x + 1, y + 1], [x, y + 1]);
    if (!has(x - 1, y)) add([x, y + 1], [x, y]);
  }));
  const loops = [];
  while (next.size) {
    const start = next.keys().next().value;
    const loop = [];
    for (let key = start; next.has(key) && !(loop.length && key === start);) {
      loop.push(key.split(',').map(Number));
      const ways = next.get(key);
      const to = ways.pop();
      if (!ways.length) next.delete(key);
      key = to.join();
    }
    loops.push(loop.filter(([x, y], i) => {
      const [ax, ay] = loop.at(i - 1);
      const [bx, by] = loop[(i + 1) % loop.length];
      return (x - ax) * (by - y) !== (y - ay) * (bx - x);
    }).map(([x, y]) => [x * UNIT, (ASCENT - y) * UNIT]));
  }
  return loops;
}

const u16 = (...values) => Buffer.from(values.flatMap((v) => [(v >> 8) & 255, v & 255]));
const u32 = (...values) => Buffer.from(values.flatMap((v) => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]));
const padded = (data) => Buffer.concat([data, Buffer.alloc((4 - (data.length % 4)) % 4)]);
const sum = (data) => {
  const all = padded(data);
  let total = 0;
  for (let i = 0; i < all.length; i += 4) total = (total + all.readUInt32BE(i)) >>> 0;
  return total;
};

// The letters as a TrueType font in a WOFF file. Nothing in it is compressed,
// so it is the same on every computer.
export function font(family = 'Buttercup') {
  const empty = { rows: [], width: SPACE };
  const glyphs = [empty, ...Object.entries(LETTERS).map(([letter, rows]) => ({ letter, rows, width: widthOf(rows) }))];
  const index = new Map(glyphs.map(({ letter }, i) => [letter, i]));
  const codes = new Map();
  for (const letter of Object.keys(LETTERS)) {
    codes.set(letter.codePointAt(0), index.get(letter));
    codes.set(letter.toUpperCase().codePointAt(0), index.get(letter));
  }
  for (const [other, letter] of Object.entries(SAME)) codes.set(other.codePointAt(0), index.get(letter));
  codes.set(0xa0, index.get(' '));

  const drawn = glyphs.map(({ rows }) => {
    const loops = outlines(rows);
    if (!loops.length) return { data: Buffer.alloc(0), points: 0, contours: 0, box: [0, 0, 0, 0] };
    const points = loops.flat();
    const box = [0, 1].map((k) => Math.min(...points.map((p) => p[k]))).concat([0, 1].map((k) => Math.max(...points.map((p) => p[k]))));
    let end = -1;
    const ends = loops.map((loop) => (end += loop.length));
    const steps = (k) => points.map((p, i) => p[k] - (i ? points[i - 1][k] : 0));
    // Every point is on its curve, and every step takes two bytes.
    const data = padded(Buffer.concat([u16(loops.length, ...box), u16(...ends, 0), Buffer.alloc(points.length, 1), u16(...steps(0)), u16(...steps(1))]));
    return { data, points: points.length, contours: loops.length, box };
  });
  const box = [0, 1].map((k) => Math.min(...drawn.map((g) => g.box[k]))).concat([2, 3].map((k) => Math.max(...drawn.map((g) => g.box[k]))));
  const advance = glyphs.map(({ width }) => (width + 1) * UNIT);

  let offset = 0;
  const loca = u32(...drawn.map(({ data }) => (offset += data.length) - data.length), offset);
  const sorted = [...codes].sort(([a], [b]) => a - b);
  // One run for each code, and the last that every such table ends with.
  const runs = [...sorted.map(([code, glyph]) => [code, code, glyph - code]), [0xffff, 0xffff, 1]];
  const span = 2 * 2 ** Math.floor(Math.log2(runs.length));
  const map = Buffer.concat([
    u16(4, 16 + 8 * runs.length, 0, runs.length * 2, span, Math.log2(span / 2), runs.length * 2 - span),
    u16(...runs.map((r) => r[1]), 0), u16(...runs.map((r) => r[0])), u16(...runs.map((r) => r[2])), u16(...runs.map(() => 0)),
  ]);
  const names = [[1, family], [2, 'Regular'], [3, `${family} pixel letters`], [4, family], [5, 'Version 1.0'], [6, family]]
    .map(([id, text]) => [id, Buffer.from(text, 'utf16le').swap16()]);
  let from = 0;
  const [up, down] = [(ASCENT + 1) * UNIT, DESCENT * UNIT];
  const tables = {
    'OS/2': Buffer.concat([
      u16(4, Math.round(advance.reduce((a, b) => a + b) / advance.length), 400, 5, 0, 800, 800, 0, 200, 800, 800, 0, 600, 200, 500, 0),
      Buffer.alloc(10), u32(1, 0, 0, 0), Buffer.from('BTRC'), u16(0x40, sorted[0][0], sorted.at(-1)[0]),
      u16(up, -down, 0, up, down), u32(1, 0), u16(7 * UNIT, ASCENT * UNIT, 0, 32, 1),
    ]),
    cmap: Buffer.concat([u16(0, 1, 3, 1), u32(12), map]),
    glyf: Buffer.concat(drawn.map(({ data }) => data)),
    head: Buffer.concat([u32(0x10000, 0x10000, 0, 0x5f0f3cf5), u16(3, EM), Buffer.alloc(16), u16(...box, 0, 16, 2, 1, 0)]),
    hhea: Buffer.concat([u32(0x10000), u16(up, -down, 0, Math.max(...advance), 0, 0, box[2], 1, 0, 0, 0, 0, 0, 0, 0, glyphs.length)]),
    hmtx: u16(...glyphs.flatMap((_, i) => [advance[i], drawn[i].box[0]])),
    loca,
    maxp: Buffer.concat([u32(0x10000), u16(glyphs.length, Math.max(...drawn.map((g) => g.points)), Math.max(...drawn.map((g) => g.contours)), 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0)]),
    name: Buffer.concat([
      u16(0, names.length, 6 + 12 * names.length),
      ...names.map(([id, text]) => u16(3, 1, 0x409, id, text.length, (from += text.length) - text.length)),
      ...names.map(([, text]) => text),
    ]),
    post: Buffer.concat([u32(0x30000, 0), u16(-UNIT, UNIT), u32(0, 0, 0, 0, 0)]),
  };

  const tags = Object.keys(tables).sort();
  const start = 12 + 16 * tags.length;
  const power = 2 ** Math.floor(Math.log2(tags.length));
  let place = start;
  const sfnt = Buffer.concat([
    u32(0x10000), u16(tags.length, 16 * power, Math.log2(power), 16 * (tags.length - power)),
    ...tags.map((tag) => Buffer.concat([Buffer.from(tag), u32(sum(tables[tag]), (place += padded(tables[tag]).length) - padded(tables[tag]).length, tables[tag].length)])),
    ...tags.map((tag) => padded(tables[tag])),
  ]);
  // What makes the whole file add up; its own table is summed without it.
  const sums = Object.fromEntries(tags.map((tag) => [tag, sum(tables[tag])]));
  tables.head.writeUInt32BE((0xb1b0afba - sum(sfnt)) >>> 0, 8);

  const head = 44 + 20 * tags.length;
  let spot = head;
  const directory = tags.map((tag) => {
    const { length } = tables[tag];
    const entry = Buffer.concat([Buffer.from(tag), u32(spot, length, length, sums[tag])]);
    spot += padded(tables[tag]).length;
    return entry;
  });
  return Buffer.concat([
    Buffer.from('wOFF'), u32(0x10000, spot), u16(tags.length, 0), u32(sfnt.length), u16(1, 0), u32(0, 0, 0, 0, 0),
    ...directory, ...tags.map((tag) => padded(tables[tag])),
  ]);
}
