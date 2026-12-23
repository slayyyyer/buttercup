// Her hair in two buns high on her head, parted in the middle, with curtain
// bangs and a loose strand by each ear. It gives back, behind and front, as in
// hair.mjs.
import { stepped } from '../lib/pixels.mjs';
import { HAIR, combed, dense, ears, knot, looseStrands, rimArt } from './hair.mjs';
import { bangs } from './ponytail.mjs';

const mirrored = (pts) => pts.map(([x, y]) => [512 - x, y]);
// The half on her right: from her ear along her hairline and up the parting,
// and from her ear round the edge of her head.
const LINE = dense([[172, 208], [173, 176], [184, 145], [208, 121], [236, 110], [256, 107], [256, 76], [256, 44]]);
const EDGE = dense([[158, 208], [144, 160], [148, 126], [160, 96], [178, 72], [200, 56], [226, 46], [256, 42]]);
// Where each hair of it goes under its bun, by its share of the way along.
const foot = (u) => [178 + u * 26, 78 - u * 22];

export function buns({ earring }) {
  const two = [knot([166, 38], [0.7, 0.88], -30), knot([346, 38], [0.7, 0.88], 30)];
  const rim = stepped([[...EDGE, ...mirrored(EDGE).reverse(), [330, 200], [182, 200]], ...two.map(({ outline }) => outline)], { cell: 9, grow: 7 });
  const halves = [combed(LINE, EDGE, 166, foot), combed(mirrored(LINE), mirrored(EDGE), 346, (u) => mirrored([foot(u)])[0])];
  return {
    back: `${rimArt('bunsRim', rim)}${ears(earring)}`,
    behind: '',
    front: `${halves.join('')}<path d="M256 46 Q254 72 256 104" fill="none" stroke="${HAIR.shade}" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
${two.map(({ art }) => art).join('')}
${bangs(false)}${bangs(true)}
${looseStrands(rim)}`,
  };
}
