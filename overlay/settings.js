/* global window, document, performance, requestAnimationFrame, ButtercupCharacters */
(function settingsApp() {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const panel = $('panel');
  const title = $('section-title');
  const eyebrow = $('section-eyebrow');
  const saveState = $('save-state');
  const preview = $('preview');
  const previewFrame = $('preview-frame');
  const previewName = $('preview-name');
  const previewLook = $('preview-look');
  const poseButtons = $('pose-buttons');
  const toastEl = $('settings-toast');

  const SECTIONS = {
    companion: { title: 'Companion & wardrobe', eyebrow: 'Make her yours' },
    personality: { title: 'Personality', eyebrow: 'How she spends quiet time' },
    shortcuts: { title: 'Shortcuts', eyebrow: 'Call her from anywhere' },
    alerts: { title: 'Alerts', eyebrow: 'Only when you want them' },
    connection: { title: 'Connection', eyebrow: 'Where the signals come from' },
    updates: { title: 'Updates', eyebrow: 'Keep her current' },
  };

  const SIZE_OPTIONS = [
    { value: 0.8, name: 'Small', label: 'Small · 80%' },
    { value: 1, name: 'Medium', label: 'Medium · 100%' },
    { value: 1.25, name: 'Large', label: 'Large · 125%' },
    { value: 1.5, name: 'Extra large', label: 'Extra large · 150%' },
    { value: 1.75, name: 'Huge', label: 'Huge · 175%' },
  ];

  const POSE_STATE = {
    idle: { state: 'idle' },
    typingLeft: { state: 'working', poseOverride: 'typingLeft', category: 'editing' },
    typingRight: { state: 'working', poseOverride: 'typingRight', category: 'editing' },
    happy: { state: 'done' },
    wave: { state: 'wave' },
    sleepy: { state: 'sleepy' },
    reading: { state: 'working', poseOverride: 'reading', category: 'reading' },
    tea: { state: 'idle', hobby: { id: 'tea' }, poseOverride: 'tea' },
    gardening: { state: 'idle', hobby: { id: 'gardening' }, poseOverride: 'gardening' },
    flustered: { state: 'error', poseOverride: 'flustered' },
    tapping: { state: 'needs-you', poseOverride: 'tapping' },
    squish: { state: 'working', category: 'compacting', poseOverride: 'squish' },
    waiting: { state: 'working', poseOverride: 'waiting', category: 'editing' },
    thinking: { state: 'thinking' },
    celebrate: { state: 'done', poseOverride: 'celebrate' },
  };

  const CONNECTION_META = {
    claude: {
      name: 'Claude Code',
      description:
        'The packaged helper installs a stable launcher in her folder (~/.buttercup) and merges hooks into your user-level Claude Code settings. It preserves unrelated hooks and respects disableAllHooks; permission decisions are a separate opt-in below.',
    },
    gemini: {
      name: 'Gemini CLI',
      description:
        'Merges Buttercup lifecycle hooks into your user-level Gemini CLI settings. Existing settings and hook groups are preserved, hooksConfig is respected, and every hook returns an empty JSON object without blocking.',
    },
    cursor: {
      name: 'Cursor',
      description:
        'Adds observational hooks to your user-level Cursor hooks.json. Buttercup does not install Cursor’s preToolUse permission hook, so it can never approve or block a tool call.',
    },
    codex: {
      name: 'Codex',
      description:
        'Adds asynchronous lifecycle hooks to your user-level Codex hooks.json (or CODEX_HOME). Review and trust the hooks with /hooks in Codex before they run. Buttercup only observes permission requests; Codex keeps its own approval prompt.',
    },
  };

  let data = null;
  let prefs = null;
  let catalog = null;
  let characterId = 'buttercup';
  let section = 'companion';
  let pose = 'idle';
  let saveTimer = null;
  let toastTimer = null;
  let frameId = null;
  let renamingId = null;

  const esc = (value) =>
    String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

  function toast(message) {
    toastEl.textContent = String(message || '');
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 3600);
  }

  function character() {
    return catalog?.characters?.find((entry) => entry.id === characterId) || catalog?.characters?.[0] || null;
  }

  function characterPrefs() {
    return prefs.characters[characterId];
  }

  function currentLook() {
    return characterPrefs().look;
  }

  // The items of a slot she has.
  function allowed(slotId) {
    const { wardrobe, themes } = character();
    const offered = slotId === 'outfit' ? Object.keys(wardrobe) : themes;
    return catalog.slots.find((slot) => slot.id === slotId).items.filter((item) => offered.includes(item.id));
  }

  // Whether she still has all a look names: a saved one can name an outfit
  // that is gone.
  function canWear(look) {
    return ['outfit', 'theme'].every((slotId) => allowed(slotId).some((item) => item.id === look[slotId]));
  }

  function swatchStyle(swatch) {
    return `background:linear-gradient(135deg, ${swatch[0]}, ${swatch[1]})`;
  }

  function setLocal(nextPrefs) {
    if (!nextPrefs) return;
    prefs = nextPrefs;
    if (prefs.companion?.characterId) characterId = prefs.companion.characterId;
    saveState.textContent = 'Saved locally';
  }

  async function action(type, payload = {}) {
    try {
      const result = await window.buttercupSettings.action(type, payload);
      if (result?.prefs) setLocal(result.prefs);
      if (result?.connection) data.connection = result.connection;
      if (result?.connections) data.connections = result.connections;
      if (result?.shortcut) data.shortcut = result.shortcut;
      if (result?.update) data.update = { ...data.update, ready: result.update, deferred: result.deferred };
      if (result?.newer) data.update = { ...data.update, newer: result.newer };
      if (!result?.ok && result?.error) toast(result.error);
      return result;
    } catch (error) {
      toast(error.message || 'That change could not be saved.');
      return { ok: false, error: error.message };
    }
  }

  function scheduleSave() {
    saveState.textContent = 'Saving…';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      const result = await action('save', { prefs });
      if (result?.ok) saveState.textContent = 'Saved locally';
    }, 320);
  }

  function toggleRow(id, label, description, checked, attrs = '') {
    return `<div class="toggle-row">
      <div><strong>${esc(label)}</strong><small>${esc(description)}</small></div>
      <label class="switch"><input type="checkbox" id="${esc(id)}" ${checked ? 'checked' : ''} ${attrs} /><span aria-hidden="true"></span></label>
    </div>`;
  }

  // A source config.json has switched off cannot be changed from here, so the
  // switch is shown locked with the reason instead of silently doing nothing.
  function sourceLocked(key) {
    return data.sources?.[key]?.locked === true;
  }

  function sourceNote(key) {
    return sourceLocked(key)
      ? '<p class="note rose">Turned off in <span class="mono">~/.buttercup/config.json</span>. Remove that line to use this switch.</p>'
      : '';
  }

  // Saving a source switch restarts the daemon for you, so the toast says that
  // instead of asking for a manual restart.
  function sourceToast(name, enabled) {
    return enabled ? `${name} enabled. Buttercup restarts its daemon to apply it.` : `${name} disabled.`;
  }

  function card(titleText, hint, body, extra = '') {
    return `<section class="card">
      <h2>${esc(titleText)}</h2>
      ${hint ? `<p class="hint">${esc(hint)}</p>` : ''}
      ${body}
      ${extra}
    </section>`;
  }

  function outfitPicker() {
    const slot = catalog.slots.find((entry) => entry.id === 'outfit');
    return `<div class="slot">
      <div class="slot-head"><strong>${esc(slot.label)}</strong><small>${esc(slot.description)}</small></div>
      <div class="outfit-grid">
        ${allowed('outfit')
          .map(
            (item) => `<button type="button" class="outfit" data-slot="outfit" data-value="${esc(item.id)}" aria-pressed="${currentLook().outfit === item.id}">
              <canvas class="outfit-thumb" data-outfit-thumb="${esc(item.id)}" aria-hidden="true"></canvas>
              <strong>${esc(item.label)}</strong>
              <small>${esc(item.hint)}</small>
            </button>`,
          )
          .join('')}
      </div>
    </div>`;
  }

  function themePicker() {
    const slot = catalog.slots.find((entry) => entry.id === 'theme');
    return `<div class="slot">
      <div class="slot-head"><strong>${esc(slot.label)}</strong><small>${esc(slot.description)}</small></div>
      <div class="chips">
        ${allowed('theme')
          .map(
            (item) =>
              `<button type="button" class="chip" data-slot="theme" data-value="${esc(item.id)}" aria-pressed="${currentLook().theme === item.id}"><i style="${swatchStyle(item.swatch)}"></i>${esc(item.label)}</button>`,
          )
          .join('')}
      </div>
    </div>`;
  }

  function lookRow(look) {
    const id = esc(look.id);
    const row = (note, buttons) => `<div class="look-row"><strong>${esc(look.name)}</strong><small>${note}</small><span class="grow"></span>${buttons}</div>`;
    const remove = `<button type="button" class="mini danger" data-look-delete="${id}">Delete</button>`;
    // Its outfit is gone, so all that is left to do is let it go.
    if (!canWear(look.look)) return row('from her old wardrobe', remove);
    if (renamingId === look.id) {
      return `<div class="look-row">
        <input id="rename-input" type="text" maxlength="40" value="${esc(look.name)}" aria-label="New look name" />
        <span class="grow"></span>
        <button type="button" class="mini" data-rename-save="${id}">Save name</button><button type="button" class="mini" data-rename-cancel>Cancel</button>
      </div>`;
    }
    const favorite = (characterPrefs().favorites || []).includes(look.id);
    const wear = `<button type="button" class="mini" data-look-favorite="${id}" aria-pressed="${favorite}" title="Favorite">${favorite ? '★' : '☆'}</button>
      <button type="button" class="mini" data-look-wear="${id}">Wear</button>`;
    if (look.builtin) return row('built in', wear);
    return row('saved', `${wear}
      <label class="mini" title="Include in daily rotation"><input type="checkbox" data-look-rotation="${id}" ${look.includeInRotation !== false ? 'checked' : ''}/> daily</label>
      <button type="button" class="mini" data-look-rename="${id}">Rename</button>
      <button type="button" class="mini" data-look-replace="${id}">Replace</button>
      ${remove}`);
  }

  function renderCompanion() {
    const saved = characterPrefs().looks || [];
    const rotation = characterPrefs().rotation || {};
    const rows = [
      ...catalog.builtinPresets.map((look) => ({ ...look, builtin: true })),
      ...saved.filter(({ look }) => canWear(look)),
      ...saved.filter(({ look }) => !canWear(look)),
    ].map(lookRow);

    panel.innerHTML = [
      card(
        'Who lives on your desktop',
        'A name and pronouns for the pill, the speech bubble, and the onboarding copy.',
        `<div class="field-grid">
          <div class="field"><label for="companion-name">Name</label><input id="companion-name" type="text" maxlength="32" value="${esc(prefs.companion.name)}" data-companion="name" /></div>
          <div class="field"><label for="companion-pronouns">Pronouns</label><input id="companion-pronouns" type="text" maxlength="24" value="${esc(prefs.companion.pronouns)}" data-companion="pronouns" /></div>
        </div>`,
      ),
      card(
        'Wardrobe',
        'What she paints in today.',
        `${outfitPicker()}${themePicker()}
        <div class="row-actions"><button type="button" class="button" data-random>Surprise me</button><span class="hint" style="margin:0">Favorites get a gentle bias.</span></div>`,
      ),
      card(
        'On your desktop',
        'Size changes the character and her window together. Larger sizes need room on this display.',
        `<div class="field"><label for="companion-scale">Size</label>
          <select id="companion-scale" data-scale>
            ${SIZE_OPTIONS.map(
              (option) =>
                `<option value="${option.value}" ${Number(data.scale ?? 1) === option.value ? 'selected' : ''}>${esc(option.label)}</option>`,
            ).join('')}
          </select>
        </div>` +
          toggleRow(
            'floating',
            'Float over other windows',
            'Switched off, your windows can cover her. She still comes forward when an agent needs you, or when you call her from her tray icon.',
            prefs.desktop.floating,
            `data-desktop="floating"${data.floatingLocked ? ' disabled' : ''}`,
          ) +
          (data.floatingLocked
            ? '<p class="note rose">This is a Wayland session, where only the desktop itself can keep a window in front. The switch does nothing here.</p>'
            : ''),
      ),
      card(
        'Saved looks',
        `Save her outfit and theme together, give them a name, and include them in the daily rotation. ${saved.length} / 32 saved.`,
        `<div class="looks-list">${rows.join('')}</div>
        <div class="inline-input"><input id="look-name" type="text" maxlength="40" placeholder="Name this look" /><button type="button" class="button primary" data-save-look>Save current look</button></div>
        <p class="note rose">Daily rotation starts on the next local day after you enable it, and never replaces a manual change made today.</p>`,
      ),
      card(
        'Daily rotation',
        'Prefer a different look each day? Rotation only runs while Buttercup is resting, and skips looks she no longer has.',
        toggleRow('rotation-enabled', 'Rotate daily', 'Pick a different saved or built-in look each day.', rotation.enabled === true, 'data-rotation="enabled"') +
          `<p class="note">${rotation.enabled ? `Enabled ${esc(rotation.enabledOn || 'today')}. Last rotation: ${esc(rotation.lastRotatedDay || 'not yet')}.` : 'Off. Your current look stays put.'}</p>`,
      ),
    ].join('');
  }

  function renderPersonality() {
    const p = prefs.personality;
    const privacy = prefs.privacy || {};
    panel.innerHTML = [
      card(
        'Quiet company',
        'These are presentation preferences, not a second activity model. They never change what the agents report.',
        toggleRow('idle-hobbies', 'Idle hobbies', 'Tea, her sketchbook, and a little gardening when there is no work.', p.idleHobbies !== false, 'data-personality="idleHobbies"') +
          toggleRow('extra-gestures', 'Extra idle gestures', 'An occasional wave or stretch while resting.', p.extraIdleGestures !== false, 'data-personality="extraIdleGestures"') +
          toggleRow('return-greetings', 'Return greetings', 'A small wave when Buttercup comes back after being hidden or summoned.', p.returnGreetings !== false, 'data-personality="returnGreetings"') +
          toggleRow('sleepy', 'Sleep when idle', 'Close her eyes after the quiet timeout instead of staying awake forever.', p.sleepy !== false, 'data-personality="sleepy"') +
          toggleRow('reduced-motion', 'Reduce motion', 'Keep bobbing, blinking, and celebration sparkles still.', p.reducedMotion === true, 'data-personality="reducedMotion"'),
      ),
      card(
        'Screen presence',
        'An always-on-top companion should not turn up in someone else’s demo. This uses the window-capture exclusion the OS provides.',
        toggleRow(
          'hide-from-capture',
          'Stay out of screenshots and recordings',
          'macOS and Windows only. Turn it off if you want her to appear in a capture.',
          privacy.hideFromCapture !== false,
          'data-privacy="hideFromCapture"',
        ),
      ),
      card(
        'Thought bubbles',
        'Optional labels above her head. Requests and errors always use the pill and activity cards instead.',
        `<div class="field"><label for="thought-bubbles">Bubble style</label>
          <select id="thought-bubbles" data-personality-select="thoughtBubbles">
            <option value="off" ${p.thoughtBubbles === 'off' ? 'selected' : ''}>Off</option>
            <option value="emoji" ${p.thoughtBubbles === 'emoji' ? 'selected' : ''}>Emoji</option>
            <option value="words" ${p.thoughtBubbles === 'words' ? 'selected' : ''}>Words</option>
          </select>
        </div>
        <div class="field" style="margin-top:12px"><label for="sleep-after">Sleep after <span id="sleep-value">${Math.round((p.sleepAfterMs || 120000) / 60000)} min</span></label>
          <input id="sleep-after" type="range" min="30000" max="600000" step="30000" value="${p.sleepAfterMs || 120000}" data-sleep />
        </div>`,
      ),
      card(
        'Reactions',
        'Reply reactions are off by default and only use transient presentation categories. They are never stored as personality data or agent results.',
        toggleRow('reply-reactions', 'Reply reactions', 'A tiny happy reaction when a turn completes.', p.replyReactions === true, 'data-personality="replyReactions"') +
          '<p class="note">No reaction is inferred from a test result or file change unless the agent explicitly reported it.</p>',
      ),
    ].join('');
  }

  function renderShortcuts() {
    const shortcut = data.shortcut || {};
    panel.innerHTML = [
      card(
        'Summon Buttercup',
        'Reveal and focus the composer from anywhere. If a draft already exists, it is focused and preserved; nothing is recorded or sent.',
        `<div class="field"><label for="summon-shortcut">Global shortcut</label>
          <input id="summon-shortcut" type="text" maxlength="80" value="${esc(shortcut.accelerator || prefs.shortcuts.summon)}" spellcheck="false" />
        </div>
        <div class="row-actions"><button type="button" class="button primary" data-save-shortcut>Save shortcut</button><button type="button" class="button" data-reset-shortcut>Use default</button></div>
        <div class="status" data-state="${shortcut.ok ? 'connected' : 'error'}"><span class="status-dot"></span><span>${esc(shortcut.ok ? 'Registered with the desktop.' : shortcut.error || 'Not registered yet.')}</span></div>`,
      ),
      card(
        'Keyboard',
        'Local shortcuts only work while Buttercup is focused.',
        `<div class="kv"><span>Compose</span><strong>C</strong><span>Activity</span><strong>A</strong><span>Send draft</span><strong>Ctrl / Cmd + Enter</strong><span>Close panel</span><strong>Esc</strong></div>
        <p class="hint" style="margin-bottom:0">Clicking the character says hi. Dragging the character moves the window.</p>`,
      ),
    ].join('');
  }

  function renderAlerts() {
    const a = prefs.alerts || {};
    const volume = Number.isFinite(Number(a.soundVolume)) ? Number(a.soundVolume) : 60;
    const snoozed = a.snoozeUntil && Date.parse(a.snoozeUntil) > Date.now();
    panel.innerHTML = [
      card(
        'Notifications',
        'Everything is opt-in. Alerts are deduplicated, so polling, startup, and reconnects never replay old requests.',
        toggleRow('alert-requests', 'Permission requests and questions', 'A notification when a session explicitly needs you.', a.requests === true, 'data-alert="requests"') +
          toggleRow('alert-completions', 'Completed turns', 'A notification when an agent explicitly reports completion.', a.completions === true, 'data-alert="completions"') +
          toggleRow('alert-sounds', 'Play a soft sound', 'Independent of visual alerts. Pick a chime or the system beep below.', a.sounds === true, 'data-alert="sounds"') +
          `<div class="field-grid" style="margin-top:10px">
            <div class="field"><label for="alert-sound-style">Sound</label>
              <select id="alert-sound-style" data-alert-field="soundStyle">
                <option value="chime" ${a.soundStyle === 'beep' ? '' : 'selected'}>Soft chime</option>
                <option value="beep" ${a.soundStyle === 'beep' ? 'selected' : ''}>System beep</option>
              </select>
            </div>
            <div class="field"><label for="alert-volume">Volume · <span id="alert-volume-value">${volume}%</span></label>
              <input id="alert-volume" type="range" min="0" max="100" step="5" value="${volume}" data-alert-field="soundVolume" />
            </div>
          </div>
          <div class="row-actions"><button type="button" class="button" data-test-sound>Test sound</button></div>` +
          `<p class="note">${data.notificationsSupported ? 'Desktop notifications are supported on this computer.' : 'Desktop notifications are unavailable on this system; the activity cards and pending badge still update.'}</p>`,
      ),
      card(
        'Snooze',
        'Snoozing suppresses delivery, not state. Pending requests stay visible in the pill and activity panel.',
        `<div class="row-actions">
          <button type="button" class="button" data-snooze="900000">15 minutes</button>
          <button type="button" class="button" data-snooze="3600000">1 hour</button>
          <button type="button" class="button" data-snooze="14400000">4 hours</button>
          <button type="button" class="button" data-snooze="0">Turn off snooze</button>
        </div>
        <p class="note">${snoozed ? `Snoozed until ${esc(new Date(a.snoozeUntil).toLocaleTimeString())}.` : 'Not snoozed.'} Suppressed events are marked seen and never delivered later.</p>`,
      ),
      card(
        'What is never an alert',
        'Idle reminders are information, not a request. A repository watcher settlement is inferred, not a test result.',
        '<p class="hint" style="margin-bottom:0">Inferred completions never produce a completion notification. Explicit permission prompts and questions do, when enabled.</p>',
      ),
    ].join('');
  }

  function connectionLabel(state) {
    return {
      connected: 'Connected',
      installed: 'Installed, waiting for an event',
      repair: 'Needs repair',
      'not-installed': 'Not connected',
      disabled: 'Hooks are disabled',
      error: 'Connection error',
      unknown: 'Checking',
    }[state] || 'Unknown';
  }

  function connectionCard(agent, connection) {
    const meta = CONNECTION_META[agent];
    const state = connection?.state || 'unknown';
    return card(
      meta.name,
      meta.description,
      `<div class="status" data-state="${esc(state)}">
        <span class="status-dot"></span>
        <span><strong>${esc(connectionLabel(state))}.</strong> ${esc(connection?.detail || '')}</span>
      </div>
      <div class="kv">
        <span>Settings</span><strong class="mono">${esc(connection?.settingsPath || '—')}</strong>
        <span>Launcher</span><strong class="mono">${esc(connection?.launcher || '—')}</strong>
        <span>Last hook</span><strong>${connection?.lastHookAt ? esc(new Date(connection.lastHookAt).toLocaleString()) : 'No event observed yet'}</strong>
      </div>
      <div class="row-actions">
        <button type="button" class="button primary" data-connection="install" data-agent="${esc(agent)}">${state === 'not-installed' ? `Connect ${esc(meta.name)}` : state === 'repair' ? 'Repair connection' : 'Reinstall hooks'}</button>
        <button type="button" class="button" data-connection="test" data-agent="${esc(agent)}">Send a test event</button>
        <button type="button" class="button" data-connection="check" data-agent="${esc(agent)}">Check again</button>
        <button type="button" class="button" data-connection="uninstall" data-agent="${esc(agent)}">Remove hooks</button>
      </div>
      <p class="note">Installing only writes the hook configuration. A successful install does not prove an event has arrived; “Connected” requires a recent hook event.</p>`,
    );
  }

  function describeAdapter(adapter) {
    if (!adapter) return 'Starting';
    if (adapter.enabled === false) return 'Off';
    if (adapter.error) return `Error: ${adapter.error}`;
    if (!adapter.available) return adapter.reason || 'Unavailable';
    if (Number.isFinite(adapter.projects)) return `${adapter.projects} project(s)`;
    if (Number.isFinite(adapter.transcripts)) return `${adapter.transcripts} transcript(s)`;
    return 'Ready';
  }

  function renderConnection() {
    const connections = data.connections || { claude: data.connection || {} };
    const health = data.health;
    const watch = data.watch;
    panel.innerHTML = [
      connectionCard('claude', connections.claude || {}),
      card(
        'Permission decisions from Buttercup',
        'Claude Code only, off by default. When enabled, a live permission request gets Allow once and Deny actions in the activity card instead of requiring a window switch.',
        toggleRow(
          'claude-decisions',
          'Allow decisions from Buttercup',
          'Shows Allow once and Deny while Claude’s PermissionRequest hook is waiting. Buttercup holds Claude’s own prompt for up to 8 seconds.',
          prefs.permissions.claudeDecisions === true,
          'data-permission="claudeDecisions"',
        ) +
          '<p class="note rose">This is a security control. It only covers live Claude permission requests; Gemini, Cursor, and Codex remain view-only. Enable it only on a machine where you trust software running as your user.</p>',
      ),
      connectionCard('gemini', connections.gemini || {}),
      connectionCard('cursor', connections.cursor || {}),
      connectionCard('codex', connections.codex || {}),
      card(
        'Freebuff watcher',
        'Freebuff has no hook stream. Buttercup watches the project for file activity and labels those events as inferred.',
        toggleRow(
          'watcher',
          'Watch repository activity',
          'Working and settled states from local file changes.',
          !sourceLocked('freebuffWatcher') && prefs.connection.freebuffWatcher !== false,
          `data-watcher${sourceLocked('freebuffWatcher') ? ' disabled' : ''}`,
        ) +
          '<p class="note rose">Inferred activity never becomes a permission request and never produces a completion notification.</p>' +
          sourceNote('freebuffWatcher'),
      ),
      card(
        'Local session evidence',
        'Two read-only sources, each covering a gap the hooks and the watcher cannot. Neither one sends anything, approves a tool, or reports a passing test.',
        toggleRow(
          'freebuff-database',
          'Read Freebuff’s session database',
          'Follows a running Freebuff turn from desktop-v2.db, read-only, when the AGENTS.md checkpoints have gone quiet.',
          !sourceLocked('freebuffDatabase') && prefs.connection.freebuffDatabase !== false,
          `data-source="freebuffDatabase"${sourceLocked('freebuffDatabase') ? ' disabled' : ''}`,
        ) +
          sourceNote('freebuffDatabase') +
          toggleRow(
            'claude-transcript',
            'Follow Claude transcripts when hooks are quiet',
            'Tails the newest ~/.claude transcript only while the Claude hook is not delivering events.',
            !sourceLocked('claudeTranscript') && prefs.connection.claudeTranscript !== false,
            `data-source="claudeTranscript"${sourceLocked('claudeTranscript') ? ' disabled' : ''}`,
          ) +
          sourceNote('claudeTranscript') +
          '<p class="note rose">Both are labeled inferred, except Freebuff’s own recorded turn. Turning one off makes it silent, never guesses: the remaining sources still work.</p>',
      ),
      card(
        'Local daemon',
        'Buttercup keeps state on your computer and serves it over loopback only.',
        `<div class="status" data-state="${health?.ok ? 'connected' : 'error'}"><span class="status-dot"></span><span>${health?.ok ? `Online on 127.0.0.1:${esc(health.port)} (v${esc(health.version)}).` : 'The local daemon is offline. It will restart with Buttercup.'}</span></div>
        <div class="kv">
          <span>Watcher</span><strong>${watch?.enabled ? esc(watch.directory) : esc(watch?.reason || 'starting')}</strong>
          <span>Quiet window</span><strong>${watch?.quietMs ? `${Math.round(watch.quietMs / 1000)}s` : '—'}</strong>
          <span>Pending</span><strong>${esc(health?.pendingRequests ?? 0)} request(s)</strong>
          <span>Freebuff db</span><strong>${esc(describeAdapter(health?.adapters?.freebuff))}</strong>
          <span>Claude transcripts</span><strong>${esc(describeAdapter(health?.adapters?.claudeTranscript))}</strong>
        </div>
        <div class="row-actions"><button type="button" class="button" data-restart-daemon>Restart daemon</button></div>`,
      ),
      card(
        'Documentation',
        'Setup for Claude Code, Gemini CLI, Cursor, Codex, Freebuff inference, and packaging notes live in the README.',
        '<div class="row-actions"><button type="button" class="button" data-docs>Open setup guide</button></div>',
      ),
    ].join('');
  }

  function renderUpdates() {
    const update = data.update || {};
    // An unsigned copy on a Mac: she has nothing to install, or to put off.
    if (update.byHand) {
      panel.innerHTML = card(
        'Installed version',
        'macOS lets only signed apps update themselves, and this copy is not signed. Buttercup tells you when a new version is out, and you install it yourself.',
        `<div class="kv">
          <span>Current</span><strong>v${esc(data.version)}</strong>
          <span>Update</span><strong>${update.newer ? `v${esc(update.newer)} is out` : 'No new version found yet'}</strong>
        </div>
        <div class="row-actions">
          <button type="button" class="button" data-check-update>Check for updates</button>
          <button type="button" class="button" data-release-page>Open release page</button>
        </div>
        <p class="note">With Homebrew, run <span class="mono">${esc(update.byHand.command)}</span> in a terminal. Without it, take the disk image from the release page. Quit Buttercup first, and open her again afterwards.</p>`,
      );
      return;
    }
    panel.innerHTML = [
      card(
        'Installed version',
        'Updates are downloaded from the release channel. Buttercup never installs an update in the middle of a draft or handoff.',
        `<div class="kv">
          <span>Current</span><strong>v${esc(data.version)}</strong>
          <span>Build</span><strong>${update.packaged ? 'Installed release' : 'Development checkout'}</strong>
          <span>Update</span><strong>${update.ready ? `v${esc(update.version)} ready` : 'No update ready'}</strong>
        </div>
        <div class="row-actions">
          <button type="button" class="button" data-check-update>Check for updates</button>
          <button type="button" class="button primary" data-install-update ${update.ready ? '' : 'disabled'}>Restart and install</button>
        </div>
        <p class="note">${update.deferred ? 'An update is deferred until your draft or handoff is finished. You can still restart explicitly above.' : 'Updates install only when you choose to restart.'}</p>`,
      ),
      card(
        'Update guard',
        'Protect unfinished work. Clearing the draft or closing the composer releases the guard; it never auto-installs behind your back.',
        toggleRow('defer-updates', 'Defer while busy', 'Wait for drafts and handoffs to finish before prompting.', prefs.updates.deferWhileBusy !== false, 'data-update="deferWhileBusy"') +
          '<p class="note rose">The update resumes only when you choose Settings → Updates or the tray menu.</p>',
      ),
    ].join('');
  }

  function renderPanel() {
    if (!prefs || !catalog) return;
    if (section === 'companion') renderCompanion();
    else if (section === 'personality') renderPersonality();
    else if (section === 'shortcuts') renderShortcuts();
    else if (section === 'alerts') renderAlerts();
    else if (section === 'connection') renderConnection();
    else renderUpdates();
    renderPreviewMeta();
  }

  function renderPreviewMeta() {
    previewName.textContent = prefs.companion.name;
    previewFrame.dataset.theme = currentLook().theme;
    previewLook.replaceChildren(...catalog.slots.map((slot) => {
      const chip = document.createElement('span');
      const worn = slot.items.find((item) => item.id === currentLook()[slot.id]);
      chip.textContent = `${slot.label}: ${worn?.label ?? 'none'}`;
      return chip;
    }));
  }

  // Her in each outfit, standing still. Then the rest of what she wears, so the
  // preview has every pose at hand.
  async function renderOutfitThumbs() {
    if (!prefs) return;
    await Promise.all([...panel.querySelectorAll('[data-outfit-thumb]')].map(async (canvas) => {
      const look = { ...currentLook(), outfit: canvas.dataset.outfitThumb };
      await ButtercupCharacters.preload(characterId, look, 'idle');
      if (!canvas.isConnected) return;
      const { width, height } = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ButtercupCharacters.draw(ctx, { characterId, look, now: 1000, width, height, baseY: height - 4, reducedMotion: true });
    }));
    await ButtercupCharacters.preload(characterId, currentLook());
  }

  function render() {
    const meta = SECTIONS[section] || SECTIONS.companion;
    title.textContent = meta.title;
    eyebrow.textContent = meta.eyebrow;
    const supported = character()?.supportedPoses;
    poseButtons.querySelectorAll('[data-pose]').forEach((button) => {
      const available = !Array.isArray(supported) || supported.includes(button.dataset.pose);
      button.hidden = !available;
      if (!available && pose === button.dataset.pose) pose = 'idle';
      button.setAttribute('aria-pressed', String(button.dataset.pose === pose));
    });
    document.querySelectorAll('[data-section]').forEach((button) => {
      if (button.dataset.section === section) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    renderPanel();
    renderOutfitThumbs();
  }

  async function wearLook(id) {
    const cp = characterPrefs();
    const all = [...(catalog.builtinPresets || []), ...(cp.looks || [])];
    const found = all.find((entry) => entry.id === id);
    if (!found) {
      toast('That look no longer exists.');
      return;
    }
    const result = await action('look', { characterId, look: found.look });
    if (result?.ok) {
      render();
      toast(`Wearing ${found.name}.`);
    }
  }

  panel.addEventListener('click', async (event) => {
    const slot = event.target.closest('[data-slot]');
    if (slot) {
      const nextLook = { ...currentLook(), [slot.dataset.slot]: slot.dataset.value };
      const result = await action('look', { characterId, look: nextLook });
      if (result?.ok) render();
      return;
    }
    const random = event.target.closest('[data-random]');
    if (random) {
      const result = await action('random', { characterId });
      if (result?.ok) {
        render();
        toast('A fresh look, just for today.');
      }
      return;
    }
    const saveLook = event.target.closest('[data-save-look]');
    if (saveLook) {
      const name = $('look-name')?.value || '';
      const result = await action('save-look', { characterId, name });
      if (result?.ok) {
        render();
        toast('Look saved.');
      }
      return;
    }
    const favorite = event.target.closest('[data-look-favorite]');
    if (favorite) {
      const result = await action('favorite', { characterId, id: favorite.dataset.lookFavorite });
      if (result?.ok) render();
      return;
    }
    const wear = event.target.closest('[data-look-wear]');
    if (wear) {
      await wearLook(wear.dataset.lookWear);
      return;
    }
    const rename = event.target.closest('[data-look-rename]');
    if (rename) {
      renamingId = rename.dataset.lookRename;
      render();
      $('rename-input')?.focus();
      $('rename-input')?.select();
      return;
    }
    const renameSave = event.target.closest('[data-rename-save]');
    if (renameSave) {
      const name = $('rename-input')?.value || '';
      const result = await action('rename-look', { characterId, id: renameSave.dataset.renameSave, name });
      if (result?.ok) {
        renamingId = null;
        render();
        toast('Look renamed.');
      }
      return;
    }
    if (event.target.closest('[data-rename-cancel]')) {
      renamingId = null;
      render();
      return;
    }
    const replace = event.target.closest('[data-look-replace]');
    if (replace) {
      if (!window.confirm('Replace this saved look with the current outfit?')) return;
      const result = await action('replace-look', { characterId, id: replace.dataset.lookReplace });
      if (result?.ok) {
        render();
        toast('Saved look replaced.');
      }
      return;
    }
    const remove = event.target.closest('[data-look-delete]');
    if (remove) {
      if (!window.confirm('Delete this saved look? This cannot be undone.')) return;
      const result = await action('delete-look', { characterId, id: remove.dataset.lookDelete });
      if (result?.ok) render();
      return;
    }
    const snooze = event.target.closest('[data-snooze]');
    if (snooze) {
      const result = await action('snooze', { durationMs: Number(snooze.dataset.snooze) || 0 });
      if (result?.ok) render();
      return;
    }
    const connectionButton = event.target.closest('[data-connection]');
    if (connectionButton) {
      const operation = connectionButton.dataset.connection;
      const agent = connectionButton.dataset.agent || 'claude';
      const meta = CONNECTION_META[agent] || CONNECTION_META.claude;
      connectionButton.disabled = true;
      connectionButton.textContent =
        operation === 'install' ? 'Connecting…' : operation === 'test' ? 'Sending…' : 'Checking…';
      const result = await action('connection', { operation, agent });
      render();
      if (result?.ok) {
        toast(
          operation === 'install'
            ? `${meta.name} hooks installed.`
            : operation === 'uninstall'
              ? `${meta.name} hooks removed.`
              : operation === 'test'
                ? `${meta.name} delivered a test event to Buttercup in ${result.test?.ms ?? 0} ms.`
                : 'Connection checked.',
        );
      } else if (operation === 'test') {
        toast(result?.error || `${meta.name} did not deliver the test event.`);
      } else if (result?.skipped) {
        toast(result.notes?.[0] || `${meta.name} has hooks disabled.`);
      }
      return;
    }
    const restart = event.target.closest('[data-restart-daemon]');
    if (restart) {
      restart.disabled = true;
      await action('restart-daemon');
      data.health = await window.buttercupSettings.get().then((next) => next.health).catch(() => data.health);
      render();
      toast('Local daemon restarted.');
      return;
    }
    const check = event.target.closest('[data-check-update]');
    if (check) {
      check.disabled = true;
      const result = await action('check-update');
      render();
      if (result?.ok) toast('Update check started.');
      return;
    }
    const install = event.target.closest('[data-install-update]');
    if (install) {
      const result = await action('install-update');
      if (!result?.ok) toast(result?.error || 'The update could not start.');
      return;
    }
    if (event.target.closest('[data-release-page]')) {
      window.buttercupSettings.openExternal(data.update.byHand.page);
      return;
    }
    if (event.target.closest('[data-docs]')) {
      window.buttercupSettings.openExternal('https://github.com/slayyyyer/buttercup#install-and-run');
      return;
    }
    if (event.target.closest('[data-test-sound]')) {
      const result = await action('test-sound');
      if (result?.ok) toast('Played the alert sound.');
      return;
    }
    const shortcutSave = event.target.closest('[data-save-shortcut]');
    if (shortcutSave) {
      const accelerator = $('summon-shortcut')?.value || '';
      const result = await action('shortcut', { accelerator });
      if (result?.ok) {
        data.shortcut = result.shortcut;
        toast('Shortcut registered.');
        render();
      }
      return;
    }
    const resetShortcut = event.target.closest('[data-reset-shortcut]');
    if (resetShortcut) {
      const result = await action('shortcut', { accelerator: 'CommandOrControl+Shift+B' });
      if (result?.ok) {
        data.shortcut = result.shortcut;
        render();
      }
    }
  });

  panel.addEventListener('change', async (event) => {
    const target = event.target;
    if (target.matches('[data-scale]')) {
      const result = await action('scale', { scale: Number(target.value) });
      if (result?.ok) {
        data.scale = result.scale;
        const option = SIZE_OPTIONS.find((entry) => entry.value === result.scale);
        toast(`Size: ${option?.name || result.scale}.`);
      }
      render();
      return;
    }
    if (target.matches('[data-look-rotation]')) {
      const result = await action('rotation-look', {
        characterId,
        id: target.dataset.lookRotation,
        include: target.checked,
      });
      if (result?.ok) render();
      return;
    }
    if (target.matches('[data-rotation]')) {
      const result = await action('rotation', { characterId, enabled: target.checked });
      if (result?.ok) render();
      return;
    }
    if (target.matches('[data-privacy]')) {
      prefs.privacy[target.dataset.privacy] = target.checked;
      scheduleSave();
      return;
    }
    if (target.matches('[data-desktop]')) {
      prefs.desktop[target.dataset.desktop] = target.checked;
      scheduleSave();
      return;
    }
    if (target.matches('[data-personality]')) {
      prefs.personality[target.dataset.personality] = target.checked;
      scheduleSave();
      return;
    }
    if (target.matches('[data-personality-select]')) {
      prefs.personality[target.dataset.personalitySelect] = target.value;
      scheduleSave();
      return;
    }
    if (target.matches('[data-alert]')) {
      prefs.alerts[target.dataset.alert] = target.checked;
      scheduleSave();
      return;
    }
    if (target.matches('[data-alert-field]')) {
      const key = target.dataset.alertField;
      prefs.alerts[key] = key === 'soundVolume' ? Number(target.value) : target.value;
      scheduleSave();
      return;
    }
    if (target.matches('[data-permission]')) {
      prefs.permissions[target.dataset.permission] = target.checked;
      // This is a security boundary, so it takes effect immediately rather
      // than waiting for the normal debounce.
      saveState.textContent = 'Saving…';
      const result = await action('save', { prefs });
      if (result?.ok) saveState.textContent = 'Saved locally';
      toast(target.checked ? 'Permission decisions enabled for Claude Code.' : 'Permission decisions disabled.');
      return;
    }
    if (target.matches('[data-watcher]')) {
      prefs.connection.freebuffWatcher = target.checked;
      scheduleSave();
      toast(sourceToast('Repository watcher', target.checked));
      return;
    }
    if (target.matches('[data-source]')) {
      const key = target.dataset.source;
      const names = { freebuffDatabase: 'Freebuff session reader', claudeTranscript: 'Claude transcript fallback' };
      if (!names[key]) return;
      prefs.connection[key] = target.checked;
      scheduleSave();
      toast(sourceToast(names[key], target.checked));
      return;
    }
    if (target.matches('[data-update]')) {
      prefs.updates[target.dataset.update] = target.checked;
      scheduleSave();
    }
  });

  panel.addEventListener('input', (event) => {
    const target = event.target;
    if (target.matches('[data-alert-field="soundVolume"]')) {
      prefs.alerts.soundVolume = Number(target.value);
      const value = $('alert-volume-value');
      if (value) value.textContent = `${prefs.alerts.soundVolume}%`;
      scheduleSave();
      return;
    }
    if (target.matches('[data-companion]')) {
      prefs.companion[target.dataset.companion] = target.value;
      if (target.dataset.companion === 'name') previewName.textContent = target.value || 'Buttercup';
      scheduleSave();
      return;
    }
    if (target.matches('[data-sleep]')) {
      prefs.personality.sleepAfterMs = Number(target.value) || 120000;
      const value = $('sleep-value');
      if (value) value.textContent = `${Math.round(prefs.personality.sleepAfterMs / 60000)} min`;
      scheduleSave();
    }
  });

  poseButtons.addEventListener('click', (event) => {
    const button = event.target.closest('[data-pose]');
    if (!button) return;
    pose = button.dataset.pose;
    poseButtons.querySelectorAll('[data-pose]').forEach((entry) => {
      entry.setAttribute('aria-pressed', String(entry.dataset.pose === pose));
    });
  });

  document.querySelectorAll('[data-section]').forEach((button) => {
    button.addEventListener('click', () => {
      section = button.dataset.section;
      render();
    });
  });

  $('close-settings').addEventListener('click', () => window.buttercupSettings.close());

  window.buttercupSettings.onSection((next) => {
    if (!SECTIONS[next]) return;
    section = next;
    render();
  });

  window.buttercupSettings.onState((next) => {
    // Still loading: `get` brings all of this.
    if (!data) return;
    if (next.prefs) setLocal(next.prefs);
    // Her menu has this switch too, and her size.
    const floating = $('floating');
    if (floating) floating.checked = prefs.desktop.floating;
    if (next.scale) {
      data.scale = next.scale;
      const size = $('companion-scale');
      if (size) size.value = next.scale;
    }
    if (next.shortcut) data.shortcut = next.shortcut;
    if (next.connection) data.connection = next.connection;
    if (next.connections) data.connections = next.connections;
    if (next.update) data.update = { ...data.update, ...next.update };
  });

  function startPreview() {
    const ctx = preview.getContext('2d');
    let lastWidth = 0;
    let lastHeight = 0;
    function loop(now) {
      frameId = requestAnimationFrame(loop);
      if (document.hidden) return;
      const width = preview.clientWidth;
      const height = preview.clientHeight;
      if (!width || !height) return;
      const dpr = window.devicePixelRatio || 1;
      if (width !== lastWidth || height !== lastHeight) {
        lastWidth = width;
        lastHeight = height;
        preview.width = Math.round(width * dpr);
        preview.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      ctx.clearRect(0, 0, width, height);
      const mapping = POSE_STATE[pose] || POSE_STATE.idle;
      ButtercupCharacters.draw(ctx, {
        characterId,
        look: currentLook(),
        state: mapping.state,
        category: mapping.category || 'thinking',
        hobby: mapping.hobby || null,
        poseOverride: mapping.poseOverride || null,
        now,
        width,
        height,
        baseY: height - 14,
        compact: false,
        cursor: null,
        reducedMotion: false,
        thoughtBubbles: 'off',
        pending: 0,
      });
    }
    frameId = requestAnimationFrame(loop);
  }

  async function init() {
    try {
      data = await window.buttercupSettings.get();
      if (!data?.prefs) throw new Error('Preferences could not be loaded.');
      prefs = data.prefs;
      catalog = data.catalog;
      characterId = prefs.companion.characterId || catalog.characters[0].id;
      $('version').textContent = `Buttercup v${data.version}`;
      render();
      startPreview();
      const connections = Object.values(data.connections || {});
      if (connections.length && connections.every((connection) => connection.state === 'not-installed')) {
        setTimeout(() => toast('Connect Claude Code, Gemini CLI, Cursor, or Codex in Connection.'), 900);
      }
    } catch (error) {
      panel.innerHTML = `<section class="card"><h2>Settings could not load</h2><p class="hint">${esc(error.message)}</p></section>`;
    }
  }

  init();
})();
