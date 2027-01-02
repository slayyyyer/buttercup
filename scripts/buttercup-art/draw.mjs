#!/usr/bin/env node
/**
 * Buttercup's art script: draws the SVGs under overlay/characters/buttercup/ from
 * shared parts. The SVGs are committed; edit the script, not the files.
 *
 *   npm run art:buttercup                              writes them in place
 *   node scripts/buttercup-art/draw.mjs --out <dir>    writes them under <dir>
 *
 * head.svg is her face; the app draws her features on it. Each outfit brings
 * its own set, because her hair and her sleeves change with what she wears:
 *
 *   <outfit>/base.svg              her wings, if any, her back hair, her legs and
 *                                  her shoes
 *   <outfit>/poses/<pose>.svg      arms and props behind her clothes, if any
 *   <outfit>/body.svg              her neck and what she wears on top
 *   <outfit>/hair.svg              the gems by her eyes, her front hair, and
 *                                  what she wears in it
 *   <outfit>/poses/<pose>-front.svg   arms, hands and props in front, if any
 *
 * An outfit (outfits/*.mjs) says
 *
 *   hair, styling           how her hair is done, and what that takes, if anything
 *   paints, gems            what she paints, and the colors of those gems
 *   legs(), torso()         what she wears below and above her waist
 *   sleeve(arm, id)         and on an arm, wherever a pose puts it
 *   wings()                 what she has on her back, if anything
 *   inHair(), glove         what is in her hair and on her hands, if anything
 *   bare                    whether her wrists are bare: her hands go over them,
 *                           and not under a cuff
 *   narrow                  whether it is too narrow to hide a hand on her hip
 */
import fs from 'node:fs';
import path from 'node:path';

import { doc } from './lib/svg.mjs';
import { down, up } from './parts/hair.mjs';
import { braid } from './parts/braid.mjs';
import { ponytail } from './parts/ponytail.mjs';
import { braids } from './parts/braids.mjs';
import { buns } from './parts/buns.mjs';
import { gems, head, onBody, onHead } from './parts/skin.mjs';
import poses from './poses.mjs';
import cherryDress from './outfits/cherry-dress.mjs';
import studio from './outfits/studio.mjs';
import midnightRose from './outfits/midnight-rose.mjs';
import snowDay from './outfits/snow-day.mjs';
import gardenDay from './outfits/garden-day.mjs';
import rollerRink from './outfits/roller-rink.mjs';
import starryNight from './outfits/starry-night.mjs';
import fairyTale from './outfits/fairy-tale.mjs';
import mermaid from './outfits/mermaid.mjs';
import pajamaParty from './outfits/pajama-party.mjs';
import rockShow from './outfits/rock-show.mjs';
import loveLetter from './outfits/love-letter.mjs';
import puddleJumper from './outfits/puddle-jumper.mjs';
import teaGarden from './outfits/tea-garden.mjs';
import miniCollection from './outfits/mini-collection.mjs';
import sweetCollection from './outfits/sweet-collection.mjs';
import altScene from './outfits/alt-scene.mjs';
import pocketfulSweet from './outfits/pocketful-sweet.mjs';
import sugarSprinkles from './outfits/sugar-sprinkles.mjs';

const BUTTERCUP = path.resolve(import.meta.dirname, '..', '..', 'overlay', 'characters', 'buttercup');
export const OUTFITS = {
  studio,
  'cherry-dress': cherryDress,
  'midnight-rose': midnightRose,
  'snow-day': snowDay,
  'garden-day': gardenDay,
  'roller-rink': rollerRink,
  'starry-night': starryNight,
  'fairy-tale': fairyTale,
  mermaid,
  'pajama-party': pajamaParty,
  'rock-show': rockShow,
  'love-letter': loveLetter,
  'puddle-jumper': puddleJumper,
  'tea-garden': teaGarden,
  ...miniCollection,
  ...sweetCollection,
  ...altScene,
  ...pocketfulSweet,
  ...sugarSprinkles,
};
const HAIR = { up, down, braid, ponytail, braids, buns };
export const POSES = Object.keys(poses);

// Every drawing the script owns, by its path under overlay/characters/buttercup/.
export function drawAll() {
  const all = new Map([['head.svg', head()]]);
  for (const [id, wear] of Object.entries(OUTFITS)) {
    const { back, behind, front } = HAIR[wear.hair](wear.styling);
    all.set(`${id}/base.svg`, doc(`${wear.wings?.() ?? ''}${onHead(back)}\n${wear.legs()}\n${behind ? onHead(behind) : ''}`));
    all.set(`${id}/body.svg`, doc(onBody(wear.torso())));
    all.set(`${id}/hair.svg`, doc(onHead(`${gems(wear.gems)}${front}${wear.inHair?.() ?? ''}`)));
    for (const [name, pose] of Object.entries(poses)) {
      const art = pose(wear);
      if (art.back) all.set(`${id}/poses/${name}.svg`, doc(onBody(art.back)));
      if (art.front) all.set(`${id}/poses/${name}-front.svg`, doc(onBody(art.front)));
    }
  }
  return all;
}

function main(argv) {
  const at = argv.indexOf('--out');
  if (at >= 0 && !argv[at + 1]) throw new Error('--out needs a folder');
  const out = at >= 0 ? path.resolve(argv[at + 1]) : BUTTERCUP;
  const all = drawAll();
  for (const [rel, text] of all) {
    const file = path.join(out, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text); // always LF, as drawn
  }
  console.log(`drew ${all.size} files into ${out}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename ?? '')) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(`art:buttercup: ${error.message}`);
    process.exit(1);
  }
}
