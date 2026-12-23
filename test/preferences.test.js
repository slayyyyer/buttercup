import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

import { defaultPrefs, normalizePrefs } from '../src/prefs.js';

test('both local evidence sources are on by default', () => {
  const prefs = defaultPrefs();
  assert.equal(prefs.connection.freebuffDatabase, true);
  assert.equal(prefs.connection.claudeTranscript, true);
  assert.equal(prefs.connection.freebuffWatcher, true);
  assert.equal(prefs.privacy.hideFromCapture, true, 'she stays out of capture by default');
});

test('a disabled source stays disabled', () => {
  const prefs = normalizePrefs({
    connection: { freebuffDatabase: false, claudeTranscript: false },
  });
  assert.equal(prefs.connection.freebuffDatabase, false);
  assert.equal(prefs.connection.claudeTranscript, false);
});

test('a missing or malformed switch keeps the source on', () => {
  const prefs = normalizePrefs({ connection: { freebuffDatabase: 'nope', claudeTranscript: null } });
  assert.equal(prefs.connection.freebuffDatabase, true);
  assert.equal(prefs.connection.claudeTranscript, true);
  assert.equal(normalizePrefs({}).connection.freebuffDatabase, true);
  assert.equal(normalizePrefs({}).connection.claudeTranscript, true);
});

test('capture exclusion defaults on and only an explicit false turns it off', () => {
  assert.equal(normalizePrefs({}).privacy.hideFromCapture, true);
  assert.equal(normalizePrefs({ privacy: {} }).privacy.hideFromCapture, true);
  assert.equal(normalizePrefs({ privacy: { hideFromCapture: 'nope' } }).privacy.hideFromCapture, true);
  assert.equal(normalizePrefs({ privacy: { hideFromCapture: false } }).privacy.hideFromCapture, false);
});

test('she floats over other windows unless you switch that off', () => {
  assert.equal(defaultPrefs().desktop.floating, true);
  // A settings file from before the switch has nothing about it.
  const { desktop, ...before } = defaultPrefs();
  assert.equal(normalizePrefs(before).desktop.floating, true);
  assert.equal(normalizePrefs({ ...before, desktop: 'nope' }).desktop.floating, true);
  assert.equal(normalizePrefs({ ...before, desktop: { floating: 'nope' } }).desktop.floating, true);

  const off = normalizePrefs({ ...before, desktop: { floating: false } });
  assert.equal(off.desktop.floating, false);
  assert.equal(normalizePrefs(structuredClone(off)).desktop.floating, false, 'and so it is at the next start');
});

test('the switches survive a round trip with other preferences', () => {
  const prefs = normalizePrefs({
    connection: { freebuffWatcher: false, freebuffDatabase: false, claudeTranscript: true },
    companion: { name: 'Mochi' },
  });
  assert.equal(prefs.connection.freebuffWatcher, false);
  assert.equal(prefs.connection.freebuffDatabase, false);
  assert.equal(prefs.connection.claudeTranscript, true);
  assert.equal(prefs.companion.name, 'Mochi');
});

test('she is called Buttercup, and a name you gave her yourself is kept', () => {
  const named = (version, name) => normalizePrefs({ ...defaultPrefs(), version, companion: { name } }).companion.name;
  assert.equal(defaultPrefs().companion.name, 'Buttercup');
  assert.equal(named(3, 'Buffy'), 'Buttercup', 'her old name was what 4.0.0 saved unless you typed another');
  assert.equal(named(3, 'Clementine'), 'Clementine');
  assert.equal(named(4, 'Buffy'), 'Buffy', 'since then it is a name somebody chose');
});

test('settings saved before she was renamed are all kept', () => {
  const saved = defaultPrefs();
  saved.version = 3;
  saved.companion = { ...saved.companion, characterId: 'buffy', name: 'Buffy', pronouns: 'they/them' };
  saved.alerts.sounds = true;
  saved.personality.sleepAfterMs = 60000;
  saved.shortcuts.summon = 'Alt+Space';
  const hers = { ...saved.characters.buttercup, look: { outfit: 'cherry-dress', theme: 'mint' }, favorites: ['builtin-cherry-picking'] };
  saved.characters = { buffy: hers };

  const prefs = normalizePrefs(structuredClone(saved));
  const companion = { ...saved.companion, characterId: 'buttercup', name: 'Buttercup' };
  assert.deepEqual(prefs, { ...saved, version: 4, companion, characters: { buttercup: hers } });
  assert.deepEqual(normalizePrefs(structuredClone(prefs)), prefs, 'and the next start changes nothing');
});

test('only the code that takes over an old copy still knows her old name', () => {
  const files = ['bin', 'overlay', 'scripts', 'src'].flatMap((folder) =>
    fs.readdirSync(new URL(`../${folder}/`, import.meta.url), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => path.join(entry.parentPath, entry.name)));
  assert.ok(files.length > 50);
  const former = files.filter((file) => /buffy/i.test(path.basename(file) + fs.readFileSync(file, 'latin1')));
  assert.deepEqual(former.map((file) => path.basename(file)), ['former-name.cjs']);
});
