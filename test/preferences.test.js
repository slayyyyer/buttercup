import fs from 'node:fs';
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
  saved.companion = { ...saved.companion, name: 'Buffy', pronouns: 'they/them' };
  saved.alerts.sounds = true;
  saved.personality.sleepAfterMs = 60000;
  saved.shortcuts.summon = 'Alt+Space';
  saved.characters.buffy.look = { outfit: 'cherry-dress', theme: 'mint' };
  saved.characters.buffy.favorites = ['builtin-cherry-picking'];

  const prefs = normalizePrefs(structuredClone(saved));
  assert.equal(prefs.version, 4);
  assert.deepEqual(prefs, { ...saved, version: 4, companion: { ...saved.companion, name: 'Buttercup' } });
  assert.deepEqual(normalizePrefs(structuredClone(prefs)), prefs, 'and the next start changes nothing');
});

test('every text the app shows calls her Buttercup', () => {
  // Code names, the `buffy` command, its folder and the installed program keep
  // the old one: agents that are already connected, and updates, rely on them.
  const read = (folder) =>
    fs.readdirSync(new URL(`../${folder}/`, import.meta.url), { recursive: true })
      .filter((name) => /\.(c?js|html)$/.test(name))
      .flatMap((name) =>
        fs.readFileSync(new URL(`../${folder}/${name}`, import.meta.url), 'utf8').split(/\r?\n/)
          .filter((line) => /\bBuffy\b/.test(line)).map((line) => line.trim()));
  // All but the name the settings of 4.0.0 are recognized by.
  assert.deepEqual([...read('overlay'), ...read('src')], ["const FORMER_NAME = 'Buffy';"]);
});
