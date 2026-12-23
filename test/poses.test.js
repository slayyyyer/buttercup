import test from 'node:test';
import assert from 'node:assert/strict';

import { buttercup, loadCharacters } from './helpers/characters.js';
import { loadClassic } from './helpers/classic.js';

const { poseFor } = loadCharacters().characters;
const { HOBBIES } = loadClassic(new URL('../overlay/hobbies.js', import.meta.url)).ButtercupHobbies;
const { WEIGHTS } = loadClassic(new URL('../overlay/pose-smoother.js', import.meta.url)).ButtercupPoses;

test('what an agent does decides her pose', () => {
  for (const [options, pose] of [
    [{ state: 'idle' }, 'idle'],
    [{ state: 'thinking' }, 'thinking'],
    [{ state: 'working', category: 'editing' }, 'typingLeft'],
    [{ state: 'working', category: 'running' }, 'typingLeft'],
    [{ state: 'working', category: 'reading' }, 'reading'],
    [{ state: 'working', category: 'searching' }, 'reading'],
    [{ state: 'working', category: 'compacting' }, 'squish'],
    [{ state: 'needs-you' }, 'tapping'],
    [{ state: 'error' }, 'flustered'],
    [{ state: 'done' }, 'happy'],
    [{ state: 'hello' }, 'happy'],
    [{ state: 'wave' }, 'wave'],
    [{ state: 'sleepy' }, 'sleepy'],
    [{ state: 'offline' }, 'idle'],
  ]) assert.equal(poseFor(options), pose, JSON.stringify(options));
});

test('waiting, a celebration and a greeting show over what she is doing, and what needs you over them', () => {
  const editing = { state: 'working', category: 'editing' };
  assert.equal(poseFor({ ...editing, waiting: true }), 'waiting');
  assert.equal(poseFor({ ...editing, waiting: true, celebration: true }), 'celebrate');
  assert.equal(poseFor({ state: 'idle', greeting: true }), 'wave');
  assert.equal(poseFor({ state: 'done', greeting: true, celebration: true }), 'celebrate');
  assert.equal(poseFor({ state: 'needs-you', greeting: true, celebration: true }), 'tapping');
  assert.equal(poseFor({ state: 'error', greeting: true, celebration: true }), 'flustered');
});

test('each hobby has a pose of its own', () => {
  assert.deepEqual([...HOBBIES].map((hobby) => poseFor({ state: 'idle', hobby })), ['reading', 'tea', 'stretch', 'gardening']);
  assert.equal(poseFor({ state: 'working', category: 'editing', hobby: HOBBIES[0] }), 'typingLeft', 'work comes first');
});

test('every pose she can take is drawn in every outfit, and ranked against the others', () => {
  const states = ['idle', 'thinking', 'working', 'needs-you', 'error', 'done', 'offline', 'sleepy', 'hello', 'wave'];
  const categories = ['thinking', 'reading', 'searching', 'editing', 'running', 'compacting', 'tool'];
  const flags = [{}, { waiting: true }, { celebration: true }, { greeting: true }];
  const taken = new Set(['typingRight']); // painting swaps between two
  for (const state of states) {
    for (const category of categories) {
      for (const hobby of [null, ...HOBBIES]) for (const flag of flags) taken.add(poseFor({ state, category, hobby, ...flag }));
    }
  }
  for (const [outfit, { posesFront }] of Object.entries(buttercup.wardrobe)) {
    for (const pose of taken) assert.ok(posesFront[pose], `${pose} has no drawing in ${outfit}`);
    assert.deepEqual([...buttercup.supportedPoses, 'stretch'].sort(), Object.keys(posesFront).sort(), outfit);
  }
  assert.deepEqual([...taken].sort(), Object.keys(WEIGHTS).sort());
});
