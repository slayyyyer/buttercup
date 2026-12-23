// What she paints, as pixel pictures; her easel; and a finished canvas.
import { felt } from '../lib/felt.mjs';
import { define, n, stops } from '../lib/svg.mjs';
import { pixels } from '../lib/pixels.mjs';

const PICTURES = {
  comet: [['........Y...', '........Y...', '.......YLY..', '.....YYLWLYY', '......YLLLY.', '....bBYLYLY.', '...bBpYY.YY.', '..bBpP......', '.bBpP.......', 'bBpP........', 'BpP.........'], { Y: '#ffc93f', L: '#fff0a8', W: '#ffffff', b: '#8fc4ff', B: '#5a8fe8', p: '#c9a6f7', P: '#ff9fcf' }],
  moon: [['...YYYY...', '..YYLL....', '.YYLL...S.', '.YLL...SSS', 'YYLL....S.', 'YYLL......', 'YYLL......', '.YYLL....Y', '.YYYLLLLY.', '..YYYYYY..', '...YYYY...'], { Y: '#ffc94a', L: '#fff0ad', S: '#b79bf0' }],
  butterfly: [['.PP......PP.', 'PLLP.KK.PLLP', 'PLVLP..PLVLP', 'PLVVPKKPVVLP', '.PLLVKKVLLP.', '..PPLKKLPP..', '.BBCLKKLCBB.', '.BCCBKKBCCB.', '.BCB.KK.BCB.', '..B......B..'], { P: '#c77fe6', L: '#f3d4ff', V: '#ff9fd0', K: '#5a3a6e', B: '#6fb8f0', C: '#cdeaff' }],
  whale: [['....w.w......', '...w.w.w.....', '.....w.......', '...BBBBB...B.', '..BLLBBBB.BBB', '.BLBBBBBBB.B.', '.BKBBBBBBBBD.', '.BBBBBBBBBD..', '.BPBBBBBBD...', '..WWWWWBD....', '...WWWWW.....'], { B: '#5fb0ee', L: '#a6d8fb', D: '#3f86cc', W: '#f1fbff', K: '#27375f', P: '#ff9fbf', w: '#8fd3f7' }],
  cassette: [['.PPPPPPPPPPPPP.', 'PLLLLLLLLLLLLLP', 'PLWWWWWWWWWWWLP', 'PLWRWWWWWWWRWLP', 'PLWWWWWWWWWWWLP', 'PLKKKKKKKKKKKLP', 'PLKWWKYYYKWWKLP', 'PLKWWKYYYKWWKLP', 'PLKKKKKKKKKKKLP', 'PLLLLLLLLLLLLLP', 'PPDDDDDDDDDDDPP', '.PPDPPPPPPPDPP.'], { P: '#e83f8c', L: '#ff8cc0', W: '#fff7fb', R: '#ff4f98', K: '#3a2c48', Y: '#ffd34f', D: '#b92a69' }],
  rose: [['...RRRD..', '..RLLRRD.', '.RLRDDRRD', '.RRDLRDRD', '.RRRDDRDD', '..RRRRDD.', 'G..DDDD.G', 'GG..g..GG', '.GG.g.GG.', '...GgG...', '....g....'], { R: '#ff4f84', L: '#ffc2d2', D: '#c4265c', G: '#74c47a', g: '#4f9a5a' }],
  snowflake: [['....B....', '.B.LBL.B.', '..BLBLB..', '.LLBBBLL.', 'BBBBWBBBB', '.LLBBBLL.', '..BLBLB..', '.B.LBL.B.', '....B....'], { B: '#5aa7ea', L: '#b7dcfa', W: '#ffffff' }],
  hummingbird: [['.........VV....', '........VVv....', '.......VVvv....', '....TT.VVvv....', '...TKTTVVv.....', 'bbbTTTTTVv.....', '...RRLTTTT.....', '....RRLTTTt....', '.....WWLTTtt...', '.......WTTttt..', '.........t.ttt.', '..........t..tt'], { T: '#2fae98', L: '#8ee6cf', t: '#1c7a72', R: '#e8386a', W: '#fff4e6', K: '#2a1220', b: '#4b3a55', V: '#7f6bd6', v: '#c3b6f5' }],
  rainbow: [['...RRRRR...', '.RROOOOORR.', '.ROOYYYOOR.', 'ROOYGGGYOOR', 'ROYGBBBGYOR', 'ROYGB.BGYOR', 'WWWGB.BGWWW', 'wWWW...WWWw'], { R: '#ff5f86', O: '#ff9a5c', Y: '#ffd34f', G: '#6fd6a4', B: '#5fbdf2', W: '#ffffff', w: '#e3ecfa' }],
  heart: [['.PPP.PPP.', 'PLLPPPPPD', 'PLPPPPPPD', 'PPPPPPPPD', '.PPPPPPD.', '..PPPPD..', '...PPD...', '....D....'], { P: '#ff5f9e', L: '#ffd0e2', D: '#d93d7d' }],
  flower: [['...PPD...', '...PLD...', 'PPDPPDPPD', 'PLPYYYPLD', 'PPPYOYPPD', '.PPYYYPD.', '.PPDDPPD.', 'PLPD.PLPD', 'PPD..PPD.'], { P: '#ff7f9c', L: '#ffd3dc', D: '#e04a72', Y: '#ffd95e', O: '#f0a93a' }],
};
// One of them, round its middle.
export function painted(what, [x, y], cell = 5) {
  const [rows, inks] = PICTURES[what];
  return pixels(rows, inks, x - (rows[0].length * cell) / 2, y - (rows.length * cell) / 2, cell);
}

define('woodFelt', felt('woodFelt', { blur: 5, lift: 3.6, shadow: '#7d431a', shadowAlpha: 0.5, shineAlpha: 0.5, rim: 0.24, seed: 12, dark: 0.05, grainInk: [0.5, 0.26, 0.1] }));
define('paperFelt', felt('paperFelt', { blur: 4, lift: 2.6, shadow: '#a97c8e', shadowAlpha: 0.4, shineAlpha: 0.3, rim: 0.2, seed: 9, lite: 0.03, dark: 0.03 }));
define('easelWood', `<linearGradient id="easelWood" gradientUnits="userSpaceOnUse" x1="10" y1="110" x2="120" y2="620">${stops('0 .5 1', ['#f3cf9c', '#dfa868', '#c98a4c'])}</linearGradient>`);

// A stretched canvas `w` by `h` round its middle, with a sky, a hill and what
// she painted on it.
export function canvas(what, [x, y], [w, h], cell) {
  const [left, top] = [x - w / 2, y - h / 2];
  const [l, t, r, b] = [left + 4.5, top + 4.5, left + w - 4.5, top + h - 4.5];
  const hill = t + (b - t) * 0.74;
  return `<g filter="url(#paperFelt)"><rect x="${n(left)}" y="${n(top)}" width="${w}" height="${h}" rx="5" fill="#fffaf4"/></g><rect x="${n(l)}" y="${n(t)}" width="${n(r - l)}" height="${n(b - t)}" rx="3" fill="#dcf0fb"/>
<path d="M${n(l)} ${n(hill)} Q${n(l + (r - l) * 0.26)} ${n(hill - 11)} ${n(l + (r - l) * 0.52)} ${n(hill - 2)} T${n(r)} ${n(hill - 5)} V${n(b - 3)} Q${n(r)} ${n(b)} ${n(r - 3)} ${n(b)} H${n(l + 3)} Q${n(l)} ${n(b)} ${n(l)} ${n(b - 3)} Z" fill="#cdeec9"/>
${painted(what, [x, y - 3], cell)}`;
}

// Her easel, standing beside her with the canvas on its ledge.
export function easel(what, [x, y], [w, h]) {
  const top = y - h / 2;
  const ledge = y + h / 2 + 5;
  const wood = (d, width) => `<path d="${d}" fill="none" stroke="url(#easelWood)" stroke-width="${width}" stroke-linecap="round"/>`;
  return `<g filter="url(#woodFelt)">${wood(`M${x} ${top - 16} L${x} 622`, 8)}${wood(`M${x - 6} ${top - 8} L${x - 40} 640`, 9)}${wood(`M${x + 6} ${top - 8} L${x + 40} 640`, 9)}${wood(`M${x - 26} 512 L${x + 26} 512`, 7)}</g>
${canvas(what, [x, y], [w, h], 6)}
<g filter="url(#woodFelt)">${wood(`M${x - w / 2 + 1} ${ledge} L${x + w / 2 - 1} ${ledge}`, 11)}<rect x="${x - 11}" y="${top - 10}" width="22" height="15" rx="4" fill="url(#easelWood)"/></g>`;
}
