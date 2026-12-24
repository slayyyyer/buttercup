import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { JSDOM } from 'jsdom';

import { defaultPrefs, normalizePrefs } from '../src/prefs.js';
import { buttercup } from './helpers/characters.js';

const require = createRequire(import.meta.url);
const catalog = require('../overlay/catalog.cjs');
const source = (name) => fs.readFileSync(new URL(`../overlay/${name}`, import.meta.url), 'utf8');
const { version } = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

/**
 * These tests boot the real overlay and settings documents in jsdom with the
 * same scripts the pages load. They are smoke tests: the point is that the
 * wiring survives a boot — no dead selectors, no handlers for buttons that no
 * longer exist, no pane that throws on a normal payload.
 */
function stubCanvas(window) {
  const gradient = { addColorStop() {} };
  const context = new Proxy(
    {},
    {
      get(_target, property) {
        if (property === 'createLinearGradient' || property === 'createRadialGradient') return () => gradient;
        if (property === 'measureText') return () => ({ width: 0 });
        if (property === 'canvas') return null;
        return () => {};
      },
      set() {
        return true;
      },
    },
  );
  window.HTMLCanvasElement.prototype.getContext = () => context;
}

function boot(documentName, prepare, query = '') {
  const dom = new JSDOM(source(documentName), {
    url: `http://localhost/${query}`,
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  stubCanvas(dom.window);
  if (prepare) prepare(dom.window);
  return dom;
}

// The scripts a page loads, in its order.
const scriptsOf = (page) => [...source(page).matchAll(/<script src="([^"]+)"/g)].map(([, script]) => script);

function run(window, ...scripts) {
  for (const script of scripts) window.eval(source(script));
}

/**
 * Poll for the document to reach a shape instead of sleeping for a guessed
 * duration: a cold jsdom boot on a loaded CI runner takes longer than this
 * machine does, and a fixed sleep would fail as if the wiring were broken.
 */
async function waitFor(check, what, timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    if (check()) return;
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

function overlayApi(listen) {
  return {
    getSnapshot: async () => null,
    requestMode: async () => ({ mode: 'full', scale: 1 }),
    getComposer: async () => ({ draft: '', project: null }),
    hello: async () => ({}),
    copy: async () => {},
    handoff: async () => ({}),
    decidePermission: async () => ({ ok: false }),
    dismissSession: async () => ({ ok: true }),
    focusSession: async () => ({ ok: true }),
    snooze: async () => ({ ok: true }),
    closeComposer: async () => ({ ok: true }),
    openClaude: async () => {},
    openSettings: async () => {},
    setIgnoreMouse: () => {},
    menu: () => {},
    dragStart: () => {},
    dragMove: () => {},
    dragEnd: () => {},
    onState: listen('state'),
    onPrefs: listen('prefs'),
    onCatalog: listen('catalog'),
    onMode: listen('mode'),
    onToast: listen('toast'),
    onUpdate: listen('update'),
    onChime: listen('chime'),
    onCursor: listen('cursor'),
    onDraft: listen('draft'),
    onOffline: listen('offline'),
    onOpenPanel: listen('open-panel'),
    onSummon: listen('summon'),
    onVisibility: listen('visibility'),
  };
}

/**
 * Boot the overlay. `prepare(window)` runs before any script, `before(window)`
 * before the last one, renderer.js, so a test can wrap what the renderer will
 * call. `handlers` holds what the renderer subscribed to.
 */
function bootOverlay({ prepare, before, query } = {}) {
  const handlers = new Map();
  const listen = (name) => (fn) => {
    handlers.set(name, fn);
    return () => handlers.delete(name);
  };
  const dom = boot('index.html', (window) => {
    window.buttercup = overlayApi(listen);
    prepare?.(window);
  }, query);
  const scripts = scriptsOf('index.html');
  run(dom.window, ...scripts.slice(0, -1));
  before?.(dom.window);
  run(dom.window, scripts.at(-1));
  return { dom, document: dom.window.document, handlers };
}

test('her pill says the name in her settings, and Buttercup until they arrive', async () => {
  const { dom, document, handlers } = bootOverlay();
  try {
    const name = () => document.getElementById('pill-name').textContent;
    // What the stored state of an older version calls her.
    handlers.get('state')({ current: { state: 'idle' }, sessions: [], pendingRequests: 0, companion: { name: 'Momo' } });
    assert.equal(name(), 'Buttercup');
    const prefs = defaultPrefs();
    prefs.companion.name = 'Rosie';
    handlers.get('prefs')({ prefs, mode: 'full', scale: 1 });
    await waitFor(() => name() === 'Rosie', 'the name in her settings');
  } finally {
    dom.window.close();
  }
});

test('the overlay boots with the toolbar it actually wires', async () => {
  const { dom, handlers } = bootOverlay();

  try {
    const { document } = dom.window;
    await waitFor(() => document.querySelector('#toolbar [data-action]'), 'the overlay toolbar');

    const actions = [...document.querySelectorAll('#toolbar [data-action]')].map((button) => button.dataset.action);
    assert.deepEqual(actions, ['compose', 'activity', 'hello', 'compact', 'settings']);
    assert.equal(document.querySelector('[data-action="dictate"]'), null, 'the removed dictation button must not come back');
    assert.equal(document.querySelector('[aria-label="Start dictation"]'), null);

    assert.ok(handlers.has('state'), 'renderer subscribes to state');
    handlers.get('state')({
      current: { state: 'working', message: 'using read_files', source: 'freebuff-db', since: Date.now(), seq: 1 },
      sessions: [],
      pendingRequests: 0,
      reaction: null,
      companion: null,
      xp: 0,
      level: 1,
      mood: 70,
    });
    await waitFor(() => document.getElementById('app').dataset.state === 'working', "the overlay's working state");
    // The pill composes the state and category; the message itself is what the
    // compact pill and the activity card show.
    assert.match(document.getElementById('pill-state').textContent, /Working/);
    assert.equal(document.getElementById('app').dataset.state, 'working');
  } finally {
    dom.window.close();
  }
});

test('what waits for you is counted on the pill and the toolbar, and nowhere else', async () => {
  const { dom, document, handlers } = bootOverlay();
  try {
    handlers.get('state')({ ...snapshot({ state: 'needs-you', category: 'permission' }, 2), pendingRequests: 2 });
    await waitFor(() => !document.getElementById('pill-pending').hidden, 'the count on the pill');
    const counts = [...document.querySelectorAll('body *')].filter((element) => element.children.length === 0 && element.textContent.trim() === '2');
    assert.deepEqual(counts.map(({ id }) => id), ['pill-pending', 'toolbar-pending']);
  } finally {
    dom.window.close();
  }
});

test('what an agent is doing follows its state, unless that only says it again', async () => {
  const { dom, document, handlers } = bootOverlay();
  try {
    const says = [
      ['thinking', 'thinking', 'Thinking'],
      ['working', 'editing', 'Working · editing'],
      ['error', 'error', 'Error'],
      ['needs-you', 'permission', 'Needs you · permission'],
      ['done', 'completion', 'Finished'],
    ];
    document.querySelector('#toolbar [data-action="activity"]').click();
    for (const [index, [state, category, line]] of says.entries()) {
      const sessions = [{ id: 'one', source: 'claude', state, category, message: 'a message', updatedAt: Date.now() }];
      handlers.get('state')({ ...snapshot({ state, category }, index + 2), sessions });
      await waitFor(() => document.querySelector('.card')?.dataset.state === state, `the ${state} card`);
      assert.equal(document.getElementById('pill-state').textContent, line);
      assert.match(document.querySelector('.card .card-meta').textContent, new RegExp(`^${line} · [^·]+$`));
    }
  } finally {
    dom.window.close();
  }
});

test('her celebration carries her own name', async () => {
  const { dom, document, handlers } = bootOverlay();
  try {
    const { textContent: name } = document.getElementById('pill-name');
    handlers.get('state')({ ...snapshot({ state: 'done', category: 'completion' }, 2), celebration: { at: 5, message: 'tests passed' } });
    await waitFor(() => /tests passed/.test(document.getElementById('bubble').textContent), 'the bubble');
    assert.equal(document.querySelector('.bubble-source').textContent, name);
    assert.equal(name, 'Buttercup');
  } finally {
    dom.window.close();
  }
});

test('the overlay draws the default look before preferences arrive', async () => {
  const drawn = [];
  const { dom } = bootOverlay({
    // Preferences never arrive: no prefs event, and hello never answers.
    prepare: (window) => {
      window.buttercup.hello = () => new Promise(() => {});
    },
    before: (window) => {
      const draw = window.ButtercupCharacters.draw;
      window.ButtercupCharacters.draw = (ctx, options) => {
        drawn.push(options);
        return draw(ctx, options);
      };
    },
  });
  try {
    await waitFor(() => drawn.length > 0, 'the first frame');
    assert.equal(drawn[0].characterId, 'buttercup');
    assert.deepEqual({ ...drawn[0].look }, { ...buttercup.defaultLook });
  } finally {
    dom.window.close();
  }
});

// The looks she changes between here, told apart by their themes, and a
// stand-in for the first row her frame paints in each, which the overlay
// measures to seat her name pill.
const LOOKS = { plum: 'studio', rose: 'cherry-dress', mint: 'studio', midnight: 'cherry-dress' };
const TOP_ROW = { plum: 222, rose: 149, mint: 148, midnight: 233 };

// Preferences as main.cjs broadcasts them, with her in the look of a theme.
// Return greetings are off, so she is idle (and her pill is laid out) at once.
function prefsEvent(theme = 'plum', edit = () => {}) {
  const prefs = normalizePrefs(defaultPrefs(), { now: Date.now() });
  prefs.characters.buttercup.look = { outfit: LOOKS[theme], theme };
  prefs.personality.returnGreetings = false;
  edit(prefs);
  return { prefs, mode: 'full', scale: 1 };
}

/**
 * An overlay whose warm-ups the test watches. With `hold`, each call to
 * ButtercupCharacters.warm waits in `warms` until the test settles it; without,
 * it resolves at once. `events` lists the frames drawn and the warm-ups asked
 * for, in order; `aging` the calls that pause, resume or trim her bitmaps; and
 * timers of 30 s or more wait in `longTimers` for the test to run them. The
 * canvas reports a top row that depends on the look drawn last, and
 * `frames` counts the frames drawn. Frames get the page's clock moved
 * `clock.ahead` ms forward, so a test can let time pass for them.
 */
function bootWarmingOverlay({ hold = true } = {}) {
  const seen = { lastDrawn: null, frames: 0 };
  const warms = [];
  const events = [];
  const aging = [];
  const longTimers = [];
  const clock = { ahead: 0 };
  const overlay = bootOverlay({
    prepare: (window) => {
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (callback) => raf((stamp) => callback(stamp + clock.ahead));
      const stub = window.HTMLCanvasElement.prototype.getContext;
      window.HTMLCanvasElement.prototype.getContext = function getContext(...args) {
        const ctx = stub.apply(this, args);
        const canvas = this;
        return new Proxy(ctx, {
          get(target, property) {
            if (property !== 'getImageData') return target[property];
            return () => {
              const data = new Uint8ClampedArray(canvas.width * canvas.height * 4);
              const row = TOP_ROW[seen.lastDrawn];
              if (row !== undefined) data[row * canvas.width * 4 + 3] = 255;
              return { data, width: canvas.width, height: canvas.height };
            };
          },
        });
      };
      const setTimeout = window.setTimeout.bind(window);
      window.setTimeout = (fn, ms, ...args) => {
        if (ms < 30_000) return setTimeout(fn, ms, ...args);
        longTimers.push({ fn, ms });
        return 0;
      };
    },
    before: (window) => {
      const { ButtercupCharacters } = window;
      const draw = ButtercupCharacters.draw;
      ButtercupCharacters.draw = (ctx, options) => {
        seen.lastDrawn = options.look.theme;
        seen.frames += 1;
        events.push({ kind: 'draw', options });
        return draw(ctx, options);
      };
      // jsdom never loads her images, so loading is stubbed as done.
      ButtercupCharacters.preload = async () => ({ ready: true });
      ButtercupCharacters.warm = (_ctx, options, how = {}) => {
        events.push({ kind: 'warm', options, how });
        if (!hold) return Promise.resolve();
        return new Promise((resolve, reject) => warms.push({ resolve, reject }));
      };
      ButtercupCharacters.pauseAging = () => aging.push({ kind: 'pause' });
      ButtercupCharacters.resumeAging = () => aging.push({ kind: 'resume' });
      ButtercupCharacters.trim = (_ctx, frames) => aging.push({ kind: 'trim', frames });
    },
  });
  const afterFrames = async (count) => {
    const target = seen.frames + count;
    await waitFor(() => seen.frames >= target, `${count} more frames`);
  };
  return { ...overlay, seen, warms, events, aging, longTimers, afterFrames, clock };
}

test('a frozen shot shows her as her preferences have her, even when they arrive after its first frame', async () => {
  const drawn = [];
  const { dom, handlers } = bootOverlay({
    query: '?shot=frozen',
    before: ({ ButtercupCharacters }) => {
      const { draw } = ButtercupCharacters;
      ButtercupCharacters.draw = (ctx, options) => {
        drawn.push(options.poseOverride);
        return draw(ctx, options);
      };
    },
  });
  try {
    // Its clock stands ten minutes on, when she would be asleep.
    await waitFor(() => drawn.at(-1) === 'sleepy', 'her first frame');
    handlers.get('prefs')(prefsEvent('plum', ({ personality }) => {
      Object.assign(personality, { sleepy: false, idleHobbies: false, extraIdleGestures: false });
    }));
    await waitFor(() => drawn.at(-1) === 'idle', 'her awake');
  } finally {
    dom.window.close();
  }
});

// A state snapshot as the daemon streams it.
function snapshot(current, seq) {
  return {
    current: { message: '', source: 'test', since: Date.now(), seq, ...current },
    sessions: [],
    pendingRequests: 0,
    reaction: null,
    companion: null,
    xp: 0,
    level: 1,
    mood: 70,
  };
}

const drawnPoses = (events) => events.filter((event) => event.kind === 'draw').map((event) => event.options.poseOverride);

test('when her look changes, the name pill and the bubble move to the new one once it is drawn', async () => {
  const { dom, document, handlers, seen, warms, afterFrames } = bootWarmingOverlay();
  try {
    const pill = document.getElementById('pill');
    const bubble = document.getElementById('bubble');
    const { innerHeight } = dom.window;
    // jsdom lays out nothing, so the pill is 0 px tall: it sits 8 px over her top row.
    const seated = (theme) => [`${TOP_ROW[theme] - 8}px`, `${innerHeight - (TOP_ROW[theme] - 8) + 8}px`];

    handlers.get('prefs')(prefsEvent('plum'));
    warms.shift().resolve();
    await waitFor(() => pill.style.top === seated('plum')[0], 'the pill over her first look');

    handlers.get('prefs')(prefsEvent('rose'));
    await afterFrames(3);
    assert.equal(seen.lastDrawn, 'plum', 'frames keep drawing the look she has on while the new one warms');
    assert.deepEqual([pill.style.top, bubble.style.bottom], seated('plum'));

    warms.shift().resolve();
    await waitFor(() => seen.lastDrawn === 'rose', 'the new look on screen');
    await afterFrames(3);
    assert.deepEqual([pill.style.top, bubble.style.bottom], seated('rose'), 'the pill and the bubble follow it');
  } finally {
    dom.window.close();
  }
});

test('the pill and the bubble sit over her head while an agent works, and when a panel makes the window taller', async () => {
  const { dom, document, handlers, warms } = bootWarmingOverlay();
  try {
    const pill = document.getElementById('pill');
    const bubble = document.getElementById('bubble');
    const over = () => [`${TOP_ROW.plum - 8}px`, `${dom.window.innerHeight - (TOP_ROW.plum - 8) + 8}px`];
    // She has not stood still once since the app started.
    handlers.get('state')(snapshot({ state: 'working', category: 'editing' }, 2));
    handlers.get('prefs')(prefsEvent('plum'));
    warms.shift().resolve();
    await waitFor(() => pill.style.top === over()[0], 'the pill over her');
    assert.equal(bubble.style.bottom, over()[1]);

    handlers.get('state')(snapshot({ state: 'needs-you', category: 'permission' }, 3));
    dom.window.innerHeight += 110;
    dom.window.dispatchEvent(new dom.window.Event('resize'));
    await waitFor(() => bubble.style.bottom === over()[1], 'the bubble over the pill again');
    assert.equal(pill.style.top, over()[0]);
  } finally {
    dom.window.close();
  }
});

test('her theme is on the page as soon as it is chosen', async () => {
  const { dom, document, handlers } = bootOverlay();
  try {
    for (const theme of ['mint', 'midnight', 'plum']) {
      handlers.get('prefs')(prefsEvent(theme));
      assert.equal(document.documentElement.dataset.theme, theme);
    }
  } finally {
    dom.window.close();
  }
});

test('a warm-up a newer one replaced never changes what she draws', async () => {
  const { dom, handlers, seen, warms, afterFrames } = bootWarmingOverlay();
  try {
    handlers.get('prefs')(prefsEvent('plum'));
    warms.shift().resolve();
    await afterFrames(2);

    handlers.get('prefs')(prefsEvent('rose'));
    handlers.get('prefs')(prefsEvent('mint'));
    const [rose, mint] = warms.splice(0);
    rose.resolve();
    await afterFrames(3);
    assert.equal(seen.lastDrawn, 'plum', 'the replaced warm-up finished first, and changed nothing');
    mint.resolve();
    await waitFor(() => seen.lastDrawn === 'mint', 'the newest look on screen');

    handlers.get('prefs')(prefsEvent('midnight'));
    handlers.get('prefs')(prefsEvent('rose'));
    const [midnight, roseAgain] = warms.splice(0);
    roseAgain.resolve();
    await waitFor(() => seen.lastDrawn === 'rose', 'the newest look on screen');
    midnight.resolve();
    await afterFrames(3);
    assert.equal(seen.lastDrawn, 'rose', 'the replaced warm-up finished last, and changed nothing');
  } finally {
    dom.window.close();
  }
});

test('a warm-up that fails is logged, and the new look still shows', async () => {
  const { dom, handlers, seen, warms, afterFrames } = bootWarmingOverlay();
  try {
    handlers.get('prefs')(prefsEvent('plum'));
    warms.shift().resolve();
    await afterFrames(2);

    const warnings = [];
    dom.window.console.warn = (...args) => warnings.push(args);
    handlers.get('prefs')(prefsEvent('rose'));
    const failure = new Error('a layer could not be built');
    warms.shift().reject(failure);
    await waitFor(() => seen.lastDrawn === 'rose', 'the new look on screen');
    assert.equal(warnings.length, 1);
    assert.ok(warnings[0].includes(failure), 'the warning carries the error');
  } finally {
    dom.window.close();
  }
});

test('the pose the smoother is about to settle on is warmed before a frame draws it', async () => {
  const { dom, handlers, events } = bootWarmingOverlay({ hold: false });
  try {
    handlers.get('prefs')(prefsEvent());
    await waitFor(() => drawnPoses(events).filter((pose) => pose === 'idle').length > 3, 'her idle frames');
    handlers.get('state')(snapshot({ state: 'done', category: 'completion' }, 2));
    await waitFor(() => drawnPoses(events).includes('happy'), 'her happy pose');

    const firstHappy = events.findIndex((event) => event.kind === 'draw' && event.options.poseOverride === 'happy');
    const warmed = events.findIndex((event) => event.kind === 'warm' && event.options.poseOverride === 'happy');
    assert.ok(warmed >= 0 && warmed < firstHappy, 'the happy pose was warmed before it was drawn');
    assert.notEqual(events[warmed].how.patient, true, 'and not patiently: it shows 250 ms after it is first wanted');
    const { width, height, compact, characterId } = events[firstHappy].options;
    assert.deepEqual(
      { width, height, compact, characterId },
      (({ width, height, compact, characterId }) => ({ width, height, compact, characterId }))(events[warmed].options),
      'at the size and for the look the frames draw',
    );
  } finally {
    dom.window.close();
  }
});

test('while she types, every pose a state change would show at once is warmed', async () => {
  const { dom, handlers, events } = bootWarmingOverlay({ hold: false });
  try {
    handlers.get('prefs')(prefsEvent());
    await waitFor(() => drawnPoses(events).filter((pose) => pose === 'idle').length > 3, 'her idle frames');
    handlers.get('state')(snapshot({ state: 'working', category: 'editing' }, 2));
    // Typing is drawn without the smoother's pose: frames pick the hand.
    await waitFor(() => events.filter((event) => event.kind === 'draw' && event.options.state === 'working').length > 30, 'her typing');

    const { poseFor } = dom.window.ButtercupCharacters;
    const exits = new Set([
      poseFor({ state: 'idle' }),
      poseFor({ state: 'done' }),
      poseFor({ state: 'done', celebration: true }),
      poseFor({ state: 'error' }),
      poseFor({ state: 'needs-you' }),
      poseFor({ state: 'working', category: 'reading' }),
      poseFor({ state: 'working', category: 'compacting' }),
      poseFor({ state: 'working', category: 'editing', waiting: true }),
    ]);
    const typingFrom = events.findIndex((event) => event.kind === 'draw' && event.options.state === 'working' && event.options.poseOverride === null);
    const exitWarms = events.slice(typingFrom).filter((event) => event.kind === 'warm');
    const warmed = new Set(exitWarms.map((event) => event.options.poseOverride));
    for (const pose of exits) assert.ok(warmed.has(pose), `${pose} is warmed while she types`);
    // Any of them may never be drawn: they take only time the frames leave over.
    for (const event of exitWarms) assert.equal(event.how.patient, true, `${event.options.poseOverride} is warmed patiently`);
  } finally {
    dom.window.close();
  }
});

test('hiding pauses the aging of her bitmaps, and a long hide keeps only what the first frames after show draw', async () => {
  const { dom, handlers, events, aging, longTimers, afterFrames } = bootWarmingOverlay({ hold: false });
  try {
    handlers.get('prefs')(prefsEvent());
    await afterFrames(5);
    handlers.get('visibility')(false);
    assert.deepEqual(aging.map((call) => call.kind), ['pause']);
    const lastFrame = events.filter((event) => event.kind === 'draw').at(-1).options;

    assert.equal(longTimers.length, 1, 'a long hide is timed');
    longTimers[0].fn();
    const trim = aging.find((call) => call.kind === 'trim');
    assert.ok(trim, 'a long hide lets the other bitmaps go');
    assert.ok(trim.frames.some((frame) => frame === lastFrame), 'and keeps the frame she will show first');
    assert.ok(trim.frames.every((frame) => frame.width === lastFrame.width && frame.height === lastFrame.height));

    handlers.get('visibility')(true);
    assert.equal(aging.at(-1).kind, 'resume');
  } finally {
    dom.window.close();
  }
});

test('preferences that arrive without the message round them are ignored, not half applied', async () => {
  const { dom, handlers, events, afterFrames } = bootWarmingOverlay({ hold: false });
  try {
    handlers.get('prefs')(prefsEvent());
    await afterFrames(2);
    // Main always sends { prefs, mode, scale }. Bare preferences would skip
    // all a real change does (its mode, its warm-up, its pill), so they must
    // change nothing at all.
    const bare = prefsEvent('plum', (prefs) => {
      prefs.personality.reducedMotion = true;
    }).prefs;
    handlers.get('prefs')(bare);
    const from = events.length;
    await afterFrames(3);
    const frames = events.slice(from).filter((event) => event.kind === 'draw');
    assert.ok(frames.length >= 3 && frames.every((event) => event.options.reducedMotion === false), 'frames keep the preferences they had');
  } finally {
    dom.window.close();
  }
});

test("after a switch to compact, the full size's layers are kept warm, and a resize re-warms the look", async () => {
  const { dom, handlers, events } = bootWarmingOverlay({ hold: false });
  const { window } = dom;
  try {
    handlers.get('prefs')(prefsEvent());
    const full = { width: window.innerWidth, height: window.innerHeight };
    // Long enough at the full size for it to count as the full mode's size.
    await new Promise((resolve) => setTimeout(resolve, 700));

    const before = events.length;
    Object.defineProperty(window, 'innerWidth', { value: 234, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 300, configurable: true });
    window.dispatchEvent(new window.Event('resize'));
    handlers.get('mode')({ mode: 'compact', scale: 1 });
    const lookWarm = events.slice(before).find((event) => event.kind === 'warm');
    assert.ok(lookWarm, 'a resize warms the look at the new size');
    assert.equal(lookWarm.options.width, 234);

    const fullWarm = () => events.slice(before).find((event) => event.kind === 'warm' && event.options.width === full.width && event.options.compact === false);
    await waitFor(() => fullWarm(), 'the full size warmed while compact', 3000);
    assert.equal(events.filter((event) => event.kind === 'draw').at(-1).options.compact, true, 'while frames draw compact');
    assert.equal(fullWarm().how.patient, true, 'patiently: a switch back may never come');
    assert.notEqual(lookWarm.how.patient, true, 'while the look at the new size is warmed at once');
  } finally {
    dom.window.close();
  }
});

// The window sizes main gives the modes at scale 1 (window-state.cjs). Full is
// the test window's own size.
const MODE_SIZES = { compose: { width: 420, height: 780 }, cards: { width: 420, height: 760 }, compact: { width: 234, height: 300 } };

// Show her in a mode as main does: resize the window, then send the mode.
function showMode(window, handlers, mode, size = MODE_SIZES[mode]) {
  Object.defineProperty(window, 'innerWidth', { value: size.width, configurable: true });
  Object.defineProperty(window, 'innerHeight', { value: size.height, configurable: true });
  window.dispatchEvent(new window.Event('resize'));
  handlers.get('mode')({ mode, scale: 1 });
}

// Long enough at a size for it to count as a mode's size (500 ms).
const sizeRemembered = () => new Promise((resolve) => setTimeout(resolve, 700));

const sizeOf = ({ width, height, compact }) => `${width}x${height}${compact ? ' compact' : ''}`;
const warmedSizes = (events) => events.filter((event) => event.kind === 'warm').map((event) => sizeOf(event.options));
const warmedPoses = (events) => events.filter((event) => event.kind === 'warm').map(({ options }) => `${sizeOf(options)} ${options.poseOverride}`);

test('in full mode, once the composer and the cards have been open, a pose change warms nothing at their sizes', async () => {
  const { dom, handlers, events } = bootWarmingOverlay({ hold: false });
  const { window } = dom;
  try {
    handlers.get('prefs')(prefsEvent());
    const full = { width: window.innerWidth, height: window.innerHeight };
    await sizeRemembered();
    showMode(window, handlers, 'compose');
    await sizeRemembered();
    showMode(window, handlers, 'cards');
    await sizeRemembered();
    showMode(window, handlers, 'full', full);
    await sizeRemembered();

    const from = events.length;
    handlers.get('state')(snapshot({ state: 'error', category: 'error' }, 2));
    await waitFor(() => drawnPoses(events.slice(from)).filter((pose) => pose === 'flustered').length > 5, 'her flustered pose');
    const elsewhere = warmedSizes(events.slice(from)).filter((size) => size !== sizeOf(full));
    assert.deepEqual(elsewhere, [], 'nothing is warmed at the composer or the cards size');
  } finally {
    dom.window.close();
  }
});

test('while she is compact, a state change warms nothing at her other sizes, which stay warm in the pose they were warmed in', async () => {
  const { dom, handlers, events, clock } = bootWarmingOverlay({ hold: false });
  const { window } = dom;
  try {
    handlers.get('prefs')(prefsEvent());
    await sizeRemembered();
    showMode(window, handlers, 'compose');
    await sizeRemembered();
    showMode(window, handlers, 'compact');
    await sizeRemembered();

    const from = events.length;
    handlers.get('state')(snapshot({ state: 'done', category: 'completion' }, 2));
    await waitFor(() => drawnPoses(events.slice(from)).filter((pose) => pose === 'happy').length > 5, 'her happy pose');
    const elsewhere = warmedSizes(events.slice(from)).filter((size) => size !== sizeOf({ ...MODE_SIZES.compact, compact: true }));
    assert.deepEqual(elsewhere, [], 'nothing is warmed at the full or the composer size');

    // Over 10 s later her other sizes are touched again, so the cache keeps
    // them: in the pose they were warmed in, not the one she shows.
    const later = events.length;
    clock.ahead = 10_500;
    const touched = () => events.slice(later).filter((event) => event.kind === 'warm' && !event.options.compact);
    await waitFor(() => touched().length > 0, 'her other sizes touched again');
    assert.deepEqual([...new Set(touched().map((event) => event.options.poseOverride))], ['idle'], 'in the pose they were warmed in');
  } finally {
    dom.window.close();
  }
});

test('a switch after a pose change touches the sizes she is not drawn at in the pose they were warmed in, and warms nothing else there', async () => {
  const { dom, handlers, events, afterFrames } = bootWarmingOverlay({ hold: false });
  const { window } = dom;
  try {
    handlers.get('prefs')(prefsEvent());
    const full = { width: window.innerWidth, height: window.innerHeight };
    await sizeRemembered();
    showMode(window, handlers, 'compose');
    await sizeRemembered();
    showMode(window, handlers, 'compact');
    await sizeRemembered();
    handlers.get('state')(snapshot({ state: 'done', category: 'completion' }, 2));
    await waitFor(() => drawnPoses(events).at(-1) === 'happy', 'her happy pose');

    // The resize warms her look at the new size at once, so count from there.
    showMode(window, handlers, 'full', full);
    const from = events.length;
    await afterFrames(5);
    const atOnce = warmedPoses(events.slice(from)).filter((frame) => !frame.startsWith(`${sizeOf(full)} `));
    assert.deepEqual(atOnce.sort(), ['234x300 compact idle', '420x780 idle'], 'the size she left and the composer size, once each, idle as they were warmed');

    // And so it stays once the new size counts as a mode's.
    await sizeRemembered();
    const since = warmedPoses(events.slice(from)).filter((frame) => !frame.startsWith(`${sizeOf(full)} `));
    assert.deepEqual(since.sort(), atOnce, 'nothing more is warmed at either');
  } finally {
    dom.window.close();
  }
});

// A settings payload as main.cjs sends it, with preferences as `edit` leaves them.
function settingsPayload(edit = () => {}) {
  const prefs = normalizePrefs(defaultPrefs(), { now: Date.now() });
  edit(prefs);
  return {
    version,
    scale: 1,
    prefs,
    catalog: structuredClone(catalog.CATALOG),
    connections: {},
    connection: {},
    health: { ok: true, port: 4517, version, adapters: {}, pendingRequests: 0 },
    watch: { enabled: true, directory: 'C:/code/demo', quietMs: 2000 },
    update: { packaged: true, ready: false, version: null, deferred: false },
    shortcut: { accelerator: 'CommandOrControl+Shift+B', ok: true },
    sources: {},
    notificationsSupported: true,
  };
}

/**
 * Boot the settings window with its scripts, serving `payload`. It asks main
 * for changes through `answer(type, change)`, which says what comes back, and
 * `asked` lists them. `loaded` lists what it loads of her, `drawn` the frames it
 * draws, and `opened` the links it opens. `push(state)` is a change that main
 * tells it about.
 */
function bootSettings(payload, { answer = () => ({ ok: true }), confirm = () => true } = {}) {
  const asked = [];
  const loaded = [];
  const drawn = [];
  const opened = [];
  let push;
  const dom = boot('settings.html', (window) => {
    window.confirm = confirm;
    // jsdom lays out nothing: give the preview a size, or it draws no frame.
    Object.defineProperties(window.HTMLCanvasElement.prototype, { clientWidth: { value: 240 }, clientHeight: { value: 300 } });
    window.buttercupSettings = {
      get: async () => payload,
      action: async (type, change) => {
        asked.push([type, structuredClone(change)]);
        return answer(type, change);
      },
      close: async () => {},
      openExternal: async (url) => opened.push(url),
      onSection: () => () => {},
      onState: (listener) => (push = listener),
    };
  });
  const scripts = scriptsOf('settings.html');
  run(dom.window, ...scripts.slice(0, -1));
  const { ButtercupCharacters } = dom.window;
  const { draw } = ButtercupCharacters;
  ButtercupCharacters.draw = (ctx, options) => {
    drawn.push(options);
    return draw(ctx, options);
  };
  // jsdom never loads her images, so loading is stubbed as done.
  ButtercupCharacters.preload = async (_id, look, pose) => {
    loaded.push(`${look.outfit} ${pose ?? 'in every pose'}`);
  };
  run(dom.window, scripts.at(-1));
  return { dom, document: dom.window.document, asked, loaded, drawn, opened, push };
}

test('the settings window boots every pane, including the trimmed Connection one', async () => {
  const { dom, document } = bootSettings(settingsPayload());

  try {
    await waitFor(() => document.querySelector('[data-section]'), 'the settings sections');

    const sections = [...document.querySelectorAll('[data-section]')].map((button) => button.dataset.section);
    assert.deepEqual(sections, ['companion', 'personality', 'shortcuts', 'alerts', 'connection', 'updates']);

    const panel = document.getElementById('panel');
    document.querySelector('[data-section="personality"]').click();
    await waitFor(() => /Stay out of screenshots/.test(panel.innerHTML), 'the Personality pane');
    assert.match(panel.innerHTML, /data-privacy="hideFromCapture"/, 'capture exclusion is switchable');

    document.querySelector('[data-section="connection"]').click();
    await waitFor(() => /Local session evidence/.test(panel.innerHTML), 'the Connection pane');
    const connection = panel.innerHTML;
    assert.match(connection, /Local session evidence/);
    assert.match(connection, /Freebuff/);
    assert.match(connection, /Send a test event/, 'each agent can be verified end to end');
    assert.doesNotMatch(connection, /Dictation/, 'the removed dictation card must not come back');
    assert.doesNotMatch(connection, /cloud turn/i, 'the removed cloud-turn state must not come back');

    document.querySelector('[data-section="updates"]').click();
    await waitFor(() => /Restart and install/.test(panel.innerHTML), 'the Updates pane');
    assert.match(panel.innerHTML, /Restart and install/);
  } finally {
    dom.window.close();
  }
});

test('a copy that cannot update itself says in Settings how to get a new version', async () => {
  const payload = settingsPayload();
  const byHand = { command: 'brew upgrade --cask buttercup', page: 'https://example.com/releases' };
  payload.update = { ...payload.update, newer: null, byHand };
  const { dom, document, asked, opened, push } = bootSettings(payload, { answer: () => ({ ok: true, newer: '5.1.0' }) });
  try {
    const updates = document.querySelector('[data-section="updates"]');
    const panel = document.getElementById('panel');
    await waitFor(() => panel.textContent.trim(), 'the settings');
    updates.click();
    assert.match(panel.textContent, /No new version found yet/);
    assert.ok(panel.textContent.includes(byHand.command));
    assert.equal(panel.querySelector('[data-install-update], #defer-updates'), null, 'she has nothing to install, or to put off');

    panel.querySelector('[data-release-page]').click();
    assert.deepEqual(opened, [byHand.page]);

    panel.querySelector('[data-check-update]').click();
    await waitFor(() => /v5\.1\.0 is out/.test(panel.textContent), 'the version she found');
    assert.deepEqual(asked, [['check-update', {}]]);

    push({ update: { newer: '5.2.0' } });
    updates.click();
    assert.match(panel.textContent, /v5\.2\.0 is out/, 'and one she finds by herself');
    assert.ok(panel.textContent.includes(byHand.command));
  } finally {
    dom.window.close();
  }
});

// Main's answer to `save`: what it stored.
const saved = (type, change) => ({ ok: true, ...(type === 'save' && { prefs: structuredClone(change.prefs) }) });

test('whether she floats over other windows is a switch next to her size', async () => {
  const { dom, document, asked } = bootSettings(settingsPayload(), { answer: saved });
  try {
    await waitFor(() => document.getElementById('companion-scale'), 'her size');
    const floating = document.getElementById('floating');
    assert.ok(floating, 'there is a switch');
    assert.match(floating.closest('.toggle-row').textContent, /Float over other windows/);
    assert.ok(floating.closest('.card').querySelector('#companion-scale'));
    assert.equal(floating.checked, true, 'on, as she has always been');
    assert.doesNotMatch(floating.closest('.card').textContent, /Wayland/);

    floating.click();
    await waitFor(() => asked.length, 'the change');
    const [type, { prefs }] = asked[0];
    assert.equal(type, 'save');
    assert.equal(prefs.desktop.floating, false);
  } finally {
    dom.window.close();
  }
});

test('a desktop that decides about it itself locks the switch, with the reason', async () => {
  const { dom, document } = bootSettings({ ...settingsPayload(), floatingLocked: true });
  try {
    await waitFor(() => document.getElementById('floating'), 'the switch');
    const floating = document.getElementById('floating');
    assert.equal(floating.disabled, true);
    assert.match(floating.closest('.card').textContent, /Wayland/);
  } finally {
    dom.window.close();
  }
});

test('the switch follows her menu while the settings are open', async () => {
  const payload = settingsPayload();
  const { dom, document, asked, push } = bootSettings(payload, { answer: saved });
  try {
    await waitFor(() => document.getElementById('companion-scale'), 'her size');
    push({ prefs: { ...structuredClone(payload.prefs), desktop: { floating: false } } });
    assert.equal(document.getElementById('floating')?.checked, false);

    // The next change saves everything the settings know, so they have to know this too.
    const name = document.getElementById('companion-name');
    name.value = 'Rosie';
    name.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    await waitFor(() => asked.length, 'the new name');
    const { prefs } = asked[0][1];
    assert.deepEqual([prefs.companion.name, prefs.desktop.floating], ['Rosie', false]);
  } finally {
    dom.window.close();
  }
});

test('a change that comes while the settings are still loading does no harm', async () => {
  const payload = settingsPayload();
  const { dom, document, push } = bootSettings(payload);
  try {
    assert.doesNotThrow(() => push({ prefs: structuredClone(payload.prefs), scale: 1 }));
    await waitFor(() => document.getElementById('companion-scale'), 'her size');
  } finally {
    dom.window.close();
  }
});

test('her size follows her menu while the settings are open', async () => {
  const { dom, document, push } = bootSettings(settingsPayload());
  try {
    await waitFor(() => document.getElementById('companion-scale'), 'her size');
    const shown = () => document.getElementById('companion-scale').value;
    push({ scale: 1.25 });
    assert.equal(shown(), '1.25');
    push({ update: { newer: '5.2.0' } });
    assert.equal(shown(), '1.25', 'other news leaves it alone');

    document.querySelector('[data-section="personality"]').click();
    push({ scale: 0.8 });
    document.querySelector('[data-section="companion"]').click();
    assert.equal(shown(), '0.8', 'and you can be elsewhere in them');
  } finally {
    dom.window.close();
  }
});

const pressed = (document, selector) => [...document.querySelectorAll(selector)].filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.dataset.value);

test('her wardrobe shows her in each outfit, and offers every theme', async () => {
  const { dom, document, loaded, drawn } = bootSettings(settingsPayload((prefs) => {
    prefs.characters.buttercup.look = { outfit: 'cherry-dress', theme: 'mint' };
  }));
  try {
    await waitFor(() => document.querySelector('.outfit'), 'the outfits');
    const offered = (slot) => [...document.querySelectorAll(`[data-slot="${slot}"]`)].map((button) => button.dataset.value);
    assert.deepEqual(offered('outfit'), Object.keys(buttercup.wardrobe));
    assert.deepEqual(offered('theme'), [...buttercup.themes]);
    assert.deepEqual(new Set([...document.querySelectorAll('[data-slot]')].map((button) => button.dataset.slot)), new Set(catalog.SLOT_IDS), 'and nothing else to wear');
    assert.deepEqual(pressed(document, '[data-slot]'), ['cherry-dress', 'mint'], 'what she wears is pressed');

    // Each picture is of her in that outfit, standing still. The preview moves.
    assert.equal(document.querySelectorAll('.outfit canvas').length, offered('outfit').length);
    const pictures = () => drawn.filter((options) => options.reducedMotion).map(({ look }) => `${look.outfit} ${look.theme}`);
    await waitFor(() => pictures().length === offered('outfit').length, 'a picture for each');
    assert.deepEqual(pictures(), offered('outfit').map((outfit) => `${outfit} mint`));
    const standing = offered('outfit').map((outfit) => `${outfit} idle`);
    await waitFor(() => loaded.length > standing.length, 'the rest of what she wears');
    assert.deepEqual(loaded, [...standing, 'cherry-dress in every pose'], 'the pictures come first, then what the preview needs for a click on a pose');
  } finally {
    dom.window.close();
  }
});

test('choosing an outfit or a theme changes that, and keeps the other', async () => {
  const payload = settingsPayload();
  const { dom, document, asked } = bootSettings(payload, {
    // As main answers: the preferences with the look stored.
    answer: (_type, { look }) => {
      const prefs = structuredClone(payload.prefs);
      prefs.characters.buttercup.look = look;
      return { ok: true, prefs };
    },
  });
  try {
    await waitFor(() => document.querySelector('.outfit'), 'the outfits');
    document.querySelector('[data-value="cherry-dress"] strong').click();
    await waitFor(() => pressed(document, '.outfit')[0] === 'cherry-dress', 'the cherry dress pressed');
    document.querySelector('[data-value="midnight"]').click();
    await waitFor(() => pressed(document, '.chip')[0] === 'midnight', 'the midnight theme pressed');
    assert.deepEqual(asked, [
      ['look', { characterId: 'buttercup', look: { outfit: 'cherry-dress', theme: 'plum' } }],
      ['look', { characterId: 'buttercup', look: { outfit: 'cherry-dress', theme: 'midnight' } }],
    ]);
    assert.match(document.getElementById('preview-look').textContent, /Cherry dress.*Midnight/i);
    assert.equal(document.getElementById('preview-frame').dataset.theme, 'midnight', 'the preview shows her in that color');
  } finally {
    dom.window.close();
  }
});

test('a look saved in her old wardrobe is listed last, and all you can do with it is delete it', async () => {
  const look = (id, outfit) => ({ id, name: id, look: { outfit, theme: 'mint' }, includeInRotation: true });
  const answers = [false, true];
  const { dom, document, asked } = bootSettings(
    settingsPayload((prefs) => {
      prefs.characters.buttercup.looks = [look('Ball', 'blue-princess'), look('Picnic', 'cherry-dress')];
    }),
    { confirm: () => answers.shift() },
  );
  try {
    await waitFor(() => document.querySelector('.look-row'), 'the saved looks');
    const rows = [...document.querySelectorAll('.look-row')];
    const names = rows.map((row) => row.querySelector('strong').textContent);
    assert.deepEqual(names, [...catalog.CATALOG.builtinPresets.map(({ name }) => name), 'Picnic', 'Ball']);
    const buttons = (row) => [...row.querySelectorAll('button')].map((button) => button.textContent);
    assert.deepEqual(buttons(rows.at(-2)), ['☆', 'Wear', 'Rename', 'Replace', 'Delete']);
    assert.deepEqual(buttons(rows.at(-1)), ['Delete']);
    assert.match(rows.at(-1).textContent, /from her old wardrobe/);

    const remove = rows.at(-1).querySelector('button');
    remove.click();
    assert.deepEqual(asked, [], 'it asks you first');
    remove.click();
    assert.deepEqual(asked, [['delete-look', { characterId: 'buttercup', id: 'Ball' }]]);
  } finally {
    dom.window.close();
  }
});

test('the preview has a button for every pose, and shows the one you press', async () => {
  const { dom, document, drawn } = bootSettings(settingsPayload());
  try {
    await waitFor(() => document.querySelector('.outfit'), 'the outfits');
    const buttons = [...document.querySelectorAll('[data-pose]')].filter((button) => !button.hidden);
    // Painting goes on by itself, from one hand position to the other.
    assert.deepEqual(buttons.map((button) => button.dataset.pose).sort(), [...buttercup.supportedPoses].filter((pose) => pose !== 'typingRight').sort());
    const { poseFor } = dom.window.ButtercupCharacters;
    for (const button of buttons) {
      button.click();
      const { pose } = button.dataset;
      const from = drawn.length;
      await waitFor(() => drawn.length > from + 1, `the ${pose} preview`);
      const { poseOverride, ...options } = drawn.at(-1);
      assert.equal(poseOverride ?? poseFor(options), pose);
      assert.deepEqual([...document.querySelectorAll('[data-pose][aria-pressed="true"]')], [button]);
    }
  } finally {
    dom.window.close();
  }
});
