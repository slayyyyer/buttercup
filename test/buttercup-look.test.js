import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

import { DEFAULT_LOOK, SLOT_KEYS, defaultPrefs, normalizePrefs } from '../src/prefs.js';
import { planRotation, rotationAfterApply } from '../src/rotation.js';

const catalog = createRequire(import.meta.url)('../overlay/catalog.cjs');
const buttercup = catalog.getCharacter('buttercup');

// A look as it was stored while she had another wardrobe.
const OLD_LOOK = { outfit: 'blue-princess', bow: 'none', hat: 'tiara', glasses: 'none', wand: 'none', theme: 'mint' };
const saved = (id, look, extra = {}) => ({ id, name: id, look, includeInRotation: true, ...extra });
const wardrobe = (patch = {}) => ({ ...defaultPrefs().characters.buttercup, ...patch });

test('she is the only companion, whatever companion was chosen before', () => {
  assert.deepEqual(Array.from(catalog.CHARACTERS, ({ id }) => id), ['buttercup']);
  for (const id of ['mochi', 'fox-wizard', undefined]) assert.equal(catalog.getCharacter(id), buttercup);
});

test('new installs start in the look her drawings call the default', () => {
  assert.deepEqual(catalog.defaultLook('buttercup'), { ...DEFAULT_LOOK });
  assert.deepEqual(defaultPrefs().characters.buttercup.look, { ...DEFAULT_LOOK });
  assert.equal(catalog.isLookAvailable(DEFAULT_LOOK, 'buttercup'), true);
});

test('settings can name every outfit she is drawn in, and every theme', () => {
  assert.deepEqual(catalog.SLOT_IDS, SLOT_KEYS);
  const items = Object.fromEntries(catalog.SLOTS.map(({ id, items: all }) => [id, all.map((item) => item.id)]));
  assert.deepEqual(items.outfit.toSorted(), Object.keys(buttercup.wardrobe).sort());
  assert.deepEqual(items.theme, [...buttercup.themes]);
  for (const slot of SLOT_KEYS) assert.deepEqual(catalog.allowedItems(buttercup, slot), items[slot]);
});

test('no outfit she has had as a painter ever leaves her wardrobe, so every look saved since then still fits', () => {
  const had = [
    ['studio', 'cherry-dress'], // 5.0.0
    ['midnight-rose', 'snow-day', 'garden-day', 'roller-rink'], // 6.1.0
    ['starry-night', 'fairy-tale', 'mermaid', 'pajama-party', 'rock-show'], // 6.2.0
    ['love-letter', 'puddle-jumper', 'tea-garden'], // added outfits
    ['bluebell-check', 'lemon-drop', 'lavender-moon', 'peach-ruffle', 'mint-twirl', 'rosewater', 'daisy-sunshine', 'cocoa-bow', 'cloudberry', 'star-sprinkle'], // more skirts and dresses
  ].flat();
  for (const outfit of had) assert.equal(catalog.isLookAvailable({ outfit, theme: 'plum' }, 'buttercup'), true, outfit);
});

const styles = (file) => fs.readFileSync(new URL(`../overlay/${file}`, import.meta.url), 'utf8').replace(/\/\*[^]*?\*\//g, '');
// What a stylesheet sets for a selector: each property, and its value.
const ruleOf = (css, selector) => {
  const bodies = css.split('}').map((rule) => rule.split('{')).filter(([head]) => head.split(',').some((one) => one.trim() === selector)).map(([, body]) => body);
  assert.ok(bodies.length, `a rule for ${selector}`);
  return Object.fromEntries(bodies.join(';').split(';').map((line) => line.split(/:(.*)/s).map((part) => part?.trim())).filter(([name]) => name));
};

test('every theme has colors of its own for her pill, her panels and their buttons', () => {
  const css = styles('themes.css');
  const colors = Array.from(buttercup.themes, (theme) => ruleOf(css, `[data-theme="${theme}"]`));
  for (const theme of colors) assert.deepEqual(Object.keys(theme), ['--panel', '--accent', '--button', '--button-deep']);
  for (const name of ['--panel', '--accent', '--button']) assert.equal(new Set(colors.map((theme) => theme[name])).size, colors.length, name);
  assert.deepEqual(ruleOf(css, ':root'), ruleOf(css, `[data-theme="${DEFAULT_LOOK.theme}"]`), 'before her look is known, her default one');

  const overlay = styles('styles.css');
  for (const surface of ['.pill', '.bubble', '.toolbar', '.sheet', '.toast']) assert.match(ruleOf(overlay, surface).background, /var\(--panel/, surface);
  assert.match(ruleOf(overlay, '.primary').background, /var\(--button\).*var\(--button-deep\)/);
  assert.match(ruleOf(styles('settings.css'), '.preview-frame').background, /var\(--panel\)/, 'and the preview in settings');
  for (const page of ['index.html', 'settings.html']) assert.match(styles(page), /href="themes\.css"/, page);
});

test('someone who upgrades in an old outfit finds her in her default one, in their theme', () => {
  assert.deepEqual(catalog.normalizeLook(OLD_LOOK, 'buttercup'), { outfit: DEFAULT_LOOK.outfit, theme: 'mint' });
  assert.deepEqual(catalog.normalizeLook({ outfit: 'cherry-dress' }, 'buttercup'), { outfit: 'cherry-dress', theme: DEFAULT_LOOK.theme });
  for (const nothing of [undefined, null, {}, { outfit: 'constructor', theme: 7 }]) {
    assert.deepEqual(catalog.normalizeLook(nothing, 'buttercup'), { ...DEFAULT_LOOK });
  }
});

test('stored looks keep an outfit and a theme, and nothing of the pieces she used to wear', () => {
  const prefs = defaultPrefs();
  prefs.characters.buttercup = wardrobe({ look: OLD_LOOK, looks: [saved('a', OLD_LOOK), saved('b', { outfit: 'cherry-dress' })] });
  prefs.characters.buttercup.clothing = { hat: false };
  const { buttercup: stored } = normalizePrefs(prefs).characters;
  assert.deepEqual(stored.look, { outfit: 'blue-princess', theme: 'mint' });
  assert.deepEqual(stored.looks.map(({ look }) => look), [{ outfit: 'blue-princess', theme: 'mint' }, { outfit: 'cherry-dress', theme: 'plum' }]);
  assert.equal('clothing' in stored, false);
});

test('a look saved in her old wardrobe stays in the list until it is deleted, and is never put on', () => {
  const old = saved('old', { outfit: 'blue-princess', theme: 'mint' }, { name: 'Ball' });
  const character = wardrobe({ looks: [old], favorites: ['old'] });
  assert.ok(catalog.looksFor('buttercup', character).includes(old));
  assert.equal(catalog.isLookAvailable(old.look, 'buttercup'), false);
  // A favorite she cannot wear is never the surprise.
  for (let i = 0; i < 50; i += 1) assert.notEqual(catalog.randomLook('buttercup', character, () => i / 50).outfit, 'blue-princess');
  const { character: without } = catalog.deleteLook(character, 'old');
  assert.deepEqual([without.looks, without.favorites], [[], []]);
});

test('her built-in looks are ones she can wear, each in an outfit of its own', () => {
  const builtins = catalog.looksFor('buttercup', wardrobe());
  for (const { look, name } of builtins) assert.equal(catalog.isLookAvailable(look, 'buttercup'), true, name);
  assert.equal(new Set(builtins.map(({ look }) => look.outfit)).size, Object.keys(buttercup.wardrobe).length);
});

test('a surprise is always another outfit, in any theme, and now and then a favorite', () => {
  const character = wardrobe({
    look: { outfit: 'studio', theme: 'plum' },
    looks: [saved('best', { outfit: 'cherry-dress', theme: 'midnight' }), saved('same', { outfit: 'studio', theme: 'sky' })],
    favorites: ['best', 'same'],
  });
  const outfits = new Set();
  const themes = new Set();
  let favorites = 0;
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1200; i += 1) {
    const look = catalog.randomLook('buttercup', character, random);
    outfits.add(look.outfit);
    themes.add(look.theme);
    if (look.outfit === 'cherry-dress' && look.theme === 'midnight') favorites += 1;
  }
  assert.deepEqual([...outfits].sort(), Object.keys(buttercup.wardrobe).filter((outfit) => outfit !== 'studio').sort());
  assert.deepEqual([...themes].sort(), [...buttercup.themes].sort());
  assert.ok(favorites > 450 && favorites < 750, `her favorite came up ${favorites} times in 1200`);
});

test('daily rotation goes through every look she can wear, and over the ones from her old wardrobe', () => {
  let character = wardrobe({
    looks: [saved('Ball', OLD_LOOK), saved('Picnic', { outfit: 'cherry-dress', theme: 'mint' }), saved('Rest', { outfit: 'studio', theme: 'sky' }, { includeInRotation: false })],
    rotation: { enabled: true, enabledOn: '2026-01-01' },
  });
  // She starts in the first of them, so the second comes first.
  const [first, ...rest] = [...catalog.CATALOG.builtinPresets.map(({ name }) => name), 'Picnic'];
  const round = [...rest, first];
  const worn = [];
  for (let day = 2; day < 2 + 2 * round.length; day += 1) {
    const now = new Date(2026, 0, day, 9).getTime();
    const plan = planRotation({
      prefs: { characters: { buttercup: character } },
      catalog: catalog.CATALOG,
      characterId: 'buttercup',
      now,
      isAvailable: (look) => catalog.isLookAvailable(look, 'buttercup'),
    });
    worn.push(plan.name);
    // What main.cjs does: store the look, then mark the day.
    character = rotationAfterApply({ ...character, look: catalog.normalizeLook(plan.look, 'buttercup') }, plan, now);
  }
  assert.deepEqual(worn, [...round, ...round]);
});
