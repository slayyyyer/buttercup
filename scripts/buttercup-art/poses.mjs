// Every pose, by name. A pose takes what she wears and gives the art behind her
// clothes (`back`) and the art in front of her hair (`front`): her arms, her
// hands and what they hold, in the body's own coordinates (see onBody()).
import { along, arm, flatHand, grip, handOf, openHand, pointing } from './parts/arms.mjs';
import { brush } from './props/brush.mjs';
import { canvas, easel, painted } from './props/painting.mjs';
import { palette } from './props/palette.mjs';
import { cushion, drops, mug, paintTube, sketchbook, sprout, steam, wateringCan } from './props/things.mjs';

const front = { front: true };
// Her two arms in front of her, by their elbows and wrists; the left one
// mirrors the right unless it is given.
const flip = ([x, y]) => [512 - x, y];
function arms(elbow, wrist, [elbow2, wrist2] = [flip(elbow), flip(wrist)]) {
  return { right: arm('right', elbow, wrist, front), left: arm('left', elbow2, wrist2, front) };
}
const sleeves = (wear, { right, left }) => `${wear.sleeve(right, 'right')}${wear.sleeve(left, 'left')}`;

// An arm and the hand at its end. The cuff of a sleeve goes over the hand, but a
// hand goes over a bare wrist.
const ending = (wear, sleeve, hand) => (wear.bare ? `${sleeve}${hand}` : `${hand}${sleeve}`);

// Her right hand closed round a brush that runs from one point to another.
const held = (wear, at, turn, from, to) => {
  const hand = grip(at, turn, { glove: wear.glove });
  return `${hand.palm}${brush(from, to)}${hand.fingers}`;
};
// Both hands closed round the sides of something in front of her.
const between = (wear, thing, [x, y], reach) => {
  const right = grip([x - reach, y], 0, { glove: wear.glove });
  const left = grip([x + reach, y], 0, { mirror: true, glove: wear.glove });
  return `${right.palm}${left.palm}${thing}${right.fingers}${left.fingers}`;
};

// Standing with her brush up and her palette on her other arm.
const RAISED = along([[214, 362], [190, 386], [163, 399], [141, 388], [128, 362], [120, 336]], [18, 20, 21, 20, 18, 15], { from: [214, 362], elbow: [150, 398], wrist: [120, 336] });
const BENT = along([[300, 364], [330, 386], [354, 410], [356, 446]], [19, 21, 20, 16], { from: [300, 364], elbow: [350, 402], wrist: [356, 446] });
const PALETTE = palette([388, 442], 10);
// Her right hand on her hip: behind her clothes, or in front of them where they
// are too narrow to hide it.
const TO_HIP = { half: [18, 20, 20, 19, 17, 15] };
const BEHIND = arm('right', [146, 412], [188, 452], TO_HIP);
const IN_FRONT = arm('right', [146, 414], [190, 446], TO_HIP);
const hip = (wear) => (wear.narrow
  ? { sleeve: wear.sleeve(IN_FRONT, 'right'), hand: flatHand([203, 452], 96, { glove: wear.glove }) }
  : { sleeve: wear.sleeve(BEHIND, 'right'), hand: '' });

// Painting at the easel: her brush dabs at two spots on the canvas.
const EASEL = { at: [44, 226], size: [116, 112] };
const painting = (wrist, hand, turn, tip) => (wear) => ({
  back: `${easel(wear.paints, EASEL.at, EASEL.size)}${wear.sleeve(arm('right', [152, 408], wrist), 'right')}${wear.sleeve(BENT, 'left')}`,
  front: `${PALETTE}${held(wear, hand, turn, [0, 1].map((k) => hand[k] - (tip[k] - hand[k]) * 0.48), tip)}`,
});

export default {
  idle: (wear) => ({
    back: `${wear.sleeve(RAISED, 'right')}${wear.sleeve(BENT, 'left')}`,
    front: `${PALETTE}${held(wear, [115, 316], -20, [140, 366], [78, 214])}${painted(wear.paints, [60, 172])}`,
  }),
  typingLeft: painting([118, 352], [110, 334], -34, [40, 244]),
  typingRight: painting([124, 344], [118, 325], -26, [64, 226]),
  // The finished picture, held up for you.
  happy: (wear) => ({
    front: `${sleeves(wear, arms([166, 420], [190, 432]))}${between(wear, canvas(wear.paints, [256, 414], [124, 100], 6), [256, 424], 62)}`,
  }),
  wave: (wear) => {
    const waving = arm('left', [366, 404], [402, 338], front);
    const { at, turn } = handOf(waving);
    const { sleeve, hand } = hip(wear);
    return { back: sleeve, front: `${hand}${ending(wear, wear.sleeve(waving, 'left'), openHand(at, turn, { mirror: true, glove: wear.glove }))}` };
  },
  // Dozing, arms round a heart cushion.
  sleepy: (wear) => ({
    front: `${sleeves(wear, arms([164, 428], [200, 446]))}${cushion([256, 416])}${flatHand([212, 444], 66, { glove: wear.glove })}${flatHand([300, 444], -66, { mirror: true, glove: wear.glove })}`,
  }),
  reading: (wear) => ({
    front: `${sleeves(wear, arms([164, 418], [186, 438]))}${between(wear, sketchbook([256, 420], wear.paints), [256, 432], 72)}`,
  }),
  tea: (wear) => ({
    front: `${steam([256, 384])}${sleeves(wear, arms([166, 426], [216, 426]))}${between(wear, mug([256, 418]), [256, 420], 27)}`,
  }),
  // Watering her sprout.
  gardening: (wear) => {
    const can = grip([406, 452], 24, { mirror: true, glove: wear.glove });
    const { sleeve, hand } = hip(wear);
    return {
      back: sleeve,
      front: `${hand}${sprout([470, 606], 0.95)}${drops([[487, 518, 4.4], [480, 533, 5], [488, 548, 4.8]])}${wear.sleeve(arm('left', [356, 404], [396, 438], front), 'left')}${can.palm}${wateringCan([412, 492], 20, 0.92)}${can.fingers}`,
    };
  },
  // Oh no: hands to her cheeks.
  flustered: (wear) => {
    const both = arms([150, 418], [179, 324]);
    const hands = `${flatHand([186, 306], 12, { glove: wear.glove })}${flatHand([326, 306], -12, { mirror: true, glove: wear.glove })}`;
    return { front: ending(wear, sleeves(wear, both), hands) };
  },
  // A tap on the glass: she needs you.
  tapping: (wear) => {
    const reaching = arm('left', [354, 420], [370, 344], front);
    const { at, turn } = handOf(reaching);
    const { sleeve, hand } = hip(wear);
    return { back: sleeve, front: `${hand}${ending(wear, wear.sleeve(reaching, 'left'), pointing(at, turn, { mirror: true, glove: wear.glove }))}` };
  },
  // Squeezing a tube of paint with all her might.
  squish: (wear) => ({
    front: `${sleeves(wear, arms([164, 426], [222, 420]))}${between(wear, paintTube([256, 412]), [256, 412], 22)}`,
  }),
  // Waiting: arms crossed. Her left hand is up her sleeve, or under her arm.
  waiting: (wear) => {
    const { right, left } = arms([164, 424], [262, 418], [[350, 426], [250, 436]]);
    const { at, turn } = handOf(left);
    const tucked = wear.bare ? flatHand(at, turn, { mirror: true, glove: wear.glove }) : '';
    return { front: `${wear.sleeve(left, 'left')}${tucked}${wear.sleeve(right, 'right')}${flatHand([279, 415], 80, { glove: wear.glove })}` };
  },
  // Thinking: a finger to her chin, her other arm under her elbow.
  thinking: (wear) => {
    const { right, left } = arms([164, 426], [276, 440], [[338, 426], [306, 354]]);
    const chin = handOf(left);
    const raised = ending(wear, wear.sleeve(left, 'left'), pointing(chin.at, chin.turn + 8, { glove: wear.glove }));
    return { front: `${raised}${ending(wear, wear.sleeve(right, 'right'), flatHand([291, 441], 82, { glove: wear.glove }))}` };
  },
  celebrate: (wear) => {
    const open = arm('left', [366, 386], [404, 306], front);
    const { at, turn } = handOf(open);
    return {
      back: wear.sleeve(arm('right', [144, 384], [102, 306]), 'right'),
      front: `${held(wear, [96, 286], -24, [122, 340], [44, 168])}${ending(wear, wear.sleeve(open, 'left'), openHand(at, turn, { mirror: true, glove: wear.glove }))}`,
    };
  },
};
