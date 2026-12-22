import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import electronPath from 'electron';
import { decode, encode, compare } from './helpers/png.js';
import { defaultPrefs } from '../src/prefs.js';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const GOLDEN = path.join(ROOT, 'test', 'goldens', process.platform, 'compact.png');
const UPDATE = process.env.UPDATE_GOLDENS === '1';

// The compact window is 234x300 CSS px at every size, and what is in it is
// framed by the character system, not by the layout. A regression shows up as
// pixels moving, so a golden recorded from the frozen fixture catches it.
const SIZE = { width: 234, height: 300 };

// Measured on this capture: ±20 per channel of noise moves no blocks, a shift
// of one pixel moves 13% of them, and one of two pixels over 20%. Another runner
// may antialias her differently, so CI only fails on more than one pixel.
const MAX_BLOCK_RATIO = process.env.CI ? 0.15 : 0.03;

// The homes she is shot from: her look is the same in both.
const HOMES = {
  'new install': { port: '45177', edit: () => {} },
  // Another companion chosen, and an outfit and a tiara she no longer has.
  'upgrade from 4.0.0': {
    port: '45178',
    edit: (prefs) => {
      const look = { outfit: 'blue-princess', theme: 'plum', bow: 'none', hat: 'tiara', glasses: 'none', wand: 'none' };
      const clothing = { outfit: true, bow: true, hat: true, glasses: true, wand: true };
      const buffy = { ...prefs.characters.buttercup, look, clothing };
      prefs.characters = { buffy, mochi: { ...buffy, look: { ...look, outfit: 'classic' } } };
      prefs.companion.characterId = 'mochi';
    },
  },
};

// Everything here has to be stable across runs: no daemon, no clock, no motion.
async function seedHome(home, edit) {
  await fs.mkdir(home, { recursive: true });
  const prefs = defaultPrefs();
  prefs.personality = {
    ...prefs.personality,
    reducedMotion: true,
    sleepy: false,
    idleHobbies: false,
    extraIdleGestures: false,
    returnGreetings: false,
    thoughtBubbles: 'off',
  };
  edit(prefs);
  await fs.writeFile(path.join(home, 'preferences.json'), JSON.stringify(prefs, null, 2));
  await fs.writeFile(path.join(home, 'window.json'), JSON.stringify({ scale: 1 }, null, 2));
}

async function shoot({ port, edit }) {
  const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'buttercup-golden-'));
  const home = path.join(workspace, 'home');
  const shot = path.join(workspace, 'compact.png');
  try {
    await seedHome(home, edit);
    await promisify(execFile)(
      electronPath,
      [
        ROOT,
        `--user-data-dir=${path.join(workspace, 'profile')}`,
        '--shot',
        shot,
        '--shot-mode',
        'compact',
        '--shot-fixture',
        '--shot-exit',
      ],
      {
        env: { ...process.env, BUTTERCUP_HOME: home, BUTTERCUP_PORT: port },
        timeout: 60_000,
        windowsHide: true,
      },
    );
    return await fs.readFile(shot);
  } finally {
    await fs.rm(workspace, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

test('golden shots keep her compact frame in place, after a new install and an upgrade from 4.0.0', async (t) => {
  if (process.platform === 'linux' && !process.env.DISPLAY) {
    return t.skip('Electron needs a display; golden shots are recorded on a desktop.');
  }
  const recorded = await fs.readFile(GOLDEN).catch(() => null);
  if (!recorded && !UPDATE) {
    return t.skip(`no ${process.platform} golden yet — record one with UPDATE_GOLDENS=1 npm run test:shots`);
  }

  const shots = await Promise.all(Object.values(HOMES).map(shoot));
  if (UPDATE) {
    await fs.mkdir(path.dirname(GOLDEN), { recursive: true });
    await fs.writeFile(GOLDEN, shots[0]);
  }
  const golden = decode(UPDATE ? shots[0] : recorded);

  for (const [index, name] of Object.keys(HOMES).entries()) {
    await t.test(name, async () => {
      const image = decode(shots[index]);
      const { width, height } = image;
      assert.deepEqual({ width, height }, SIZE);
      assert.deepEqual({ width: golden.width, height: golden.height }, SIZE);

      const result = compare(golden, image);
      if (result.blockRatio <= MAX_BLOCK_RATIO) return;
      const artifact = path.join(os.tmpdir(), `buttercup-golden-${name.replace(/\W+/g, '-')}-diff.png`);
      await fs.writeFile(artifact, encode(result.mask));
      assert.fail(
        `She no longer matches her golden: ${result.blockDiffering} of ${result.blockTotal} blocks differ (${(result.blockRatio * 100).toFixed(2)}%), ` +
          `${result.differing} pixels, largest channel delta ${result.worst}. ` +
          `Diff written to ${artifact}. Re-record with UPDATE_GOLDENS=1 npm run test:shots if the change is intended.`,
      );
    });
  }
});
