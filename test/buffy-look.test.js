import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

import { DEFAULT_LOOK, SLOT_KEYS, defaultPrefs, normalizePrefs } from '../src/prefs.js';
import { planRotation, rotationAfterApply } from '../src/rotation.js';

const catalog = createRequire(import.meta.url)('../overlay/catalog.cjs');
const buffy = catalog.getCharacter('buffy');

// A look as it was stored while she had another wardrobe.
const OLD_LOOK = { outfit: 'blue-princess', bow: 'none', hat: 'tiara', glasses: 'none', wand: 'none', theme: 'mint' };
const saved = (id, look, extra = {}) => ({ id, name: id, look, includeInRotation: true, ...extra });
const wardrobe = (patch = {}) => ({ ...defaultPrefs().characters.buffy, ...patch });

test('she is the only companion, whatever companion was chosen before', () => {
  assert.deepEqual(Array.from(catalog.CHARACTERS, ({ id }) => id), ['buffy']);
  for (const id of ['mochi', 'fox-wizard', undefined]) assert.equal(catalog.getCharacter(id), buffy);
});

test('new installs start in the look her drawings call the default', () => {
  assert.deepEqual(catalog.defaultLook('buffy'), { ...DEFAULT_LOOK });
  assert.deepEqual(defaultPrefs().characters.buffy.look, { ...DEFAULT_LOOK });
  assert.equal(catalog.isLookAvailable(DEFAULT_LOOK, 'buffy'), true);
});

test('settings can name every outfit she is drawn in, and every theme', () => {
  assert.deepEqual(catalog.SLOT_IDS, SLOT_KEYS);
  const items = Object.fromEntries(catalog.SLOTS.map(({ id, items: all }) => [id, all.map((item) => item.id)]));
  assert.deepEqual(items.outfit.toSorted(), Object.keys(buffy.wardrobe).sort());
  assert.deepEqual(items.theme, [...buffy.themes]);
  for (const slot of SLOT_KEYS) assert.deepEqual(catalog.allowedItems(buffy, slot), items[slot]);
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
  const colors = Array.from(buffy.themes, (theme) => ruleOf(css, `[data-theme="${theme}"]`));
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
  assert.deepEqual(catalog.normalizeLook(OLD_LOOK, 'buffy'), { outfit: DEFAULT_LOOK.outfit, theme: 'mint' });
  assert.deepEqual(catalog.normalizeLook({ outfit: 'cherry-dress' }, 'buffy'), { outfit: 'cherry-dress', theme: DEFAULT_LOOK.theme });
  for (const nothing of [undefined, null, {}, { outfit: 'constructor', theme: 7 }]) {
    assert.deepEqual(catalog.normalizeLook(nothing, 'buffy'), { ...DEFAULT_LOOK });
  }
});

test('stored looks keep an outfit and a theme, and nothing of the pieces she used to wear', () => {
  const prefs = defaultPrefs();
  prefs.characters.buffy = wardrobe({ look: OLD_LOOK, looks: [saved('a', OLD_LOOK), saved('b', { outfit: 'cherry-dress' })] });
  prefs.characters.buffy.clothing = { hat: false };
  const { buffy: stored } = normalizePrefs(prefs).characters;
  assert.deepEqual(stored.look, { outfit: 'blue-princess', theme: 'mint' });
  assert.deepEqual(stored.looks.map(({ look }) => look), [{ outfit: 'blue-princess', theme: 'mint' }, { outfit: 'cherry-dress', theme: 'plum' }]);
  assert.equal('clothing' in stored, false);
});

test('a look saved in her old wardrobe stays in the list until it is deleted, and is never put on', () => {
  const old = saved('old', { outfit: 'blue-princess', theme: 'mint' }, { name: 'Ball' });
  const character = wardrobe({ looks: [old], favorites: ['old'] });
  assert.ok(catalog.looksFor('buffy', character).includes(old));
  assert.equal(catalog.isLookAvailable(old.look, 'buffy'), false);
  // A favorite she cannot wear is never the surprise.
  for (let i = 0; i < 50; i += 1) assert.notEqual(catalog.randomLook('buffy', character, () => i / 50).outfit, 'blue-princess');
  const { character: without } = catalog.deleteLook(character, 'old');
  assert.deepEqual([without.looks, without.favorites], [[], []]);
});

test('her built-in looks are ones she can wear, each in an outfit of its own', () => {
  const builtins = catalog.looksFor('buffy', wardrobe());
  for (const { look, name } of builtins) assert.equal(catalog.isLookAvailable(look, 'buffy'), true, name);
  assert.equal(new Set(builtins.map(({ look }) => look.outfit)).size, Object.keys(buffy.wardrobe).length);
});

test('a surprise is always another outfit, in any theme, and now and then a favorite', () => {
  const character = wardrobe({
    look: { outfit: 'studio', theme: 'plum' },
    looks: [saved('best', { outfit: 'cherry-dress', theme: 'midnight' }), saved('same', { outfit: 'studio', theme: 'sky' })],
    favorites: ['best', 'same'],
  });
  const themes = new Set();
  let favorites = 0;
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 400; i += 1) {
    const look = catalog.randomLook('buffy', character, random);
    assert.equal(look.outfit, 'cherry-dress');
    themes.add(look.theme);
    if (look.theme === 'midnight') favorites += 1;
  }
  assert.deepEqual([...themes].sort(), [...buffy.themes].sort());
  assert.ok(favorites > 150 && favorites < 260, `her favorite came up ${favorites} times in 400`);
});

test('daily rotation goes through every look she can wear, and over the ones from her old wardrobe', () => {
  let character = wardrobe({
    looks: [saved('Ball', OLD_LOOK), saved('Picnic', { outfit: 'cherry-dress', theme: 'mint' }), saved('Rest', { outfit: 'studio', theme: 'sky' }, { includeInRotation: false })],
    rotation: { enabled: true, enabledOn: '2026-01-01' },
  });
  const worn = [];
  for (let day = 2; day <= 7; day += 1) {
    const now = new Date(2026, 0, day, 9).getTime();
    const plan = planRotation({
      prefs: { characters: { buffy: character } },
      catalog: catalog.CATALOG,
      characterId: 'buffy',
      now,
      isAvailable: (look) => catalog.isLookAvailable(look, 'buffy'),
    });
    worn.push(plan.name);
    // What main.cjs does: store the look, then mark the day.
    character = rotationAfterApply({ ...character, look: catalog.normalizeLook(plan.look, 'buffy') }, plan, now);
  }
  assert.deepEqual(worn, ['Cherry picking', 'Picnic', 'Studio day', 'Cherry picking', 'Picnic', 'Studio day']);
});
