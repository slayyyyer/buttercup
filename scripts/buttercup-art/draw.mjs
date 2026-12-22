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
 *   <outfit>/base.svg              her back hair, legs and shoes
 *   <outfit>/poses/<pose>.svg      arms and props behind her clothes, if any
 *   <outfit>/body.svg              her neck and what she wears on top
 *   <outfit>/hair.svg              the gems by her eyes, and her front hair
 *   <outfit>/poses/<pose>-front.svg   arms, hands and props in front, if any
 */
import fs from 'node:fs';
import path from 'node:path';

import { doc } from './lib/svg.mjs';
import { down, up } from './parts/hair.mjs';
import { gems, head, onBody, onHead } from './parts/skin.mjs';
import poses from './poses.mjs';
import cherryDress from './outfits/cherry-dress.mjs';
import studio from './outfits/studio.mjs';

const BUTTERCUP = path.resolve(import.meta.dirname, '..', '..', 'overlay', 'characters', 'buttercup');
export const OUTFITS = { studio, 'cherry-dress': cherryDress };
export const POSES = Object.keys(poses);

// Every drawing the script owns, by its path under overlay/characters/buttercup/.
export function drawAll() {
  const all = new Map([['head.svg', head()]]);
  const hair = { up: up(), down: down() };
  for (const [id, wear] of Object.entries(OUTFITS)) {
    const { back, behind, front } = hair[wear.hair];
    all.set(`${id}/base.svg`, doc(`${onHead(back)}\n${wear.legs()}\n${behind ? onHead(behind) : ''}`));
    all.set(`${id}/body.svg`, doc(onBody(wear.torso())));
    all.set(`${id}/hair.svg`, doc(onHead(`${gems(wear.gems)}${front}`)));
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
