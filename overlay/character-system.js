/* global document, Image, globalThis, requestIdleCallback, cancelIdleCallback */
(function characterSystem() {
  'use strict';

  const MANIFEST = globalThis.BUTTERCUP_MANIFEST || { characters: [] };
  function getCharacter(id) {
    return MANIFEST.characters.find((character) => character.id === id) || MANIFEST.characters[0];
  }

  // What she is drawn from in the outfit a look names, or in her default one
  // when she has no such outfit: a saved look can name one that is gone.
  function drawingsFor(character, look) {
    const { wardrobe, defaultLook } = character;
    return Object.hasOwn(wardrobe, look?.outfit ?? '') ? wardrobe[look.outfit] : wardrobe[defaultLook.outfit];
  }

  // The files a pose is drawn from, in order: those under her features, then
  // those over them. Her hands go last, so they can pass in front of her hair.
  function layersOf(character, look, pose) {
    const { base, body, hair, poses, posesFront } = drawingsFor(character, look);
    return {
      under: [base, poses[pose], body, character.head].filter(Boolean),
      over: [hair, posesFront[pose]].filter(Boolean),
    };
  }

  // Every file draw() asks the cache for in a pose. Typing alternates between
  // two poses, so it takes both.
  function filesFor(character, look, pose) {
    const poses = pose === 'typingLeft' || pose === 'typingRight' ? ['typingLeft', 'typingRight'] : [pose];
    return [...new Set(poses.flatMap((one) => Object.values(layersOf(character, look, one)).flat()))];
  }

  // Every file of the outfit a look names.
  function assetList(character, look) {
    const { base, body, hair, poses, posesFront } = drawingsFor(character, look);
    return [...new Set([base, body, character.head, hair, ...Object.values(poses), ...Object.values(posesFront)])];
  }

  // Each file asked for, by its path: when it has loaded or failed to, and its
  // image once it has loaded.
  const loads = new Map();
  const images = new Map();
  let loading = 0;

  function load(rel) {
    if (!loads.has(rel)) {
      loading += 1;
      loads.set(rel, new Promise((resolve) => {
        const image = new Image();
        image.decoding = 'async';
        image.onload = () => {
          images.set(rel, image);
          resolve();
        };
        image.onerror = () => {
          console.warn(`buttercup: ${rel} could not be loaded`);
          resolve();
        };
        image.src = `characters/${rel}`;
      }).then(() => {
        loading -= 1;
      }));
    }
    return loads.get(rel);
  }

  // Load all she is drawn from in the outfit a look names, or in one pose of it.
  async function preload(characterId, look, pose = null) {
    const character = getCharacter(characterId);
    const files = pose ? filesFor(character, look, pose) : assetList(character, look);
    await Promise.all(files.map(load));
  }

  // Whether something was asked for and all of it has loaded, or failed to.
  function isSettled() {
    return loads.size > 0 && loading === 0;
  }

  function poseFor({
    state = 'idle',
    category = 'thinking',
    hobby = null,
    greeting = false,
    waiting = false,
    celebration = false,
  } = {}) {
    if (state === 'error') return 'flustered';
    if (state === 'needs-you') return 'tapping';
    if (celebration) return 'celebrate';
    if (greeting || state === 'wave') return 'wave';
    if (state === 'done' || state === 'hello') return 'happy';
    if (state === 'thinking') return 'thinking';
    if (state === 'working') {
      if (category === 'compacting') return 'squish';
      if (waiting) return 'waiting';
      if (category === 'reading' || category === 'searching') return 'reading';
      return 'typingLeft';
    }
    if (state === 'sleepy') return 'sleepy';
    if (state === 'idle' && hobby) {
      if (hobby.id === 'reading') return 'reading';
      if (hobby.id === 'coffee' || hobby.id === 'tea') return 'tea';
      if (hobby.id === 'gardening') return 'gardening';
      if (hobby.id === 'stretch') return 'stretch';
    }
    return 'idle';
  }

  // The pose a frame is drawn in: the one asked for, or the state's. While she
  // works her brush dabs at two spots in turn, unless motion is reduced.
  function resolvePose(options) {
    const pose = options.poseOverride || poseFor(options);
    if (options.poseOverride || options.reducedMotion || pose !== 'typingLeft') return pose;
    return Math.floor((options.now || 0) / 260) % 2 === 0 ? 'typingLeft' : 'typingRight';
  }

  function roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + width, y, x + width, y + height, radius);
    ctx.arcTo(x + width, y + height, x, y + height, radius);
    ctx.arcTo(x, y + height, x, y, radius);
    ctx.arcTo(x, y, x + width, y, radius);
    ctx.closePath();
  }

  function drawSparkle(ctx, x, y, size, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const angle = (Math.PI / 4) * i;
      const radius = i % 2 === 0 ? size : size * 0.35;
      const px = x + Math.cos(angle) * radius;
      const py = y + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHeart(ctx, x, y, size, alpha, color) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y + size * 0.7);
    ctx.bezierCurveTo(x - size * 1.4, y - size * 0.35, x - size * 0.4, y - size, x, y - size * 0.35);
    ctx.bezierCurveTo(x + size * 0.4, y - size, x + size * 1.4, y - size * 0.35, x, y + size * 0.7);
    ctx.fill();
    ctx.restore();
  }

  // Three dots where she will stand, while her drawings load.
  function drawPlaceholder(ctx, { width = 380, height = 520, baseY = null, now = 0, reducedMotion = false }) {
    const size = Math.min(width, height) * 0.022;
    ctx.save();
    ctx.fillStyle = '#e78bb0';
    for (let i = 0; i < 3; i += 1) {
      ctx.globalAlpha = reducedMotion ? 0.6 : 0.45 + 0.35 * Math.sin(now / 260 - i);
      ctx.beginPath();
      ctx.arc(width / 2 + (i - 1) * size * 3.4, (baseY ?? height) - height * 0.3, size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  const THOUGHTS = { thinking: '💭', working: '🎨', done: '✨', sleepy: '☾', reading: '📖', coffee: '☕', gardening: '🌱', stretch: '🌸' };

  function drawThought(ctx, { x, y, state, thoughtBubbles, hobby }) {
    if (thoughtBubbles === 'off') return;
    if (state === 'needs-you' || state === 'error' || state === 'offline') return;
    let label = null;
    if (state === 'thinking') label = 'thinking';
    else if (state === 'working') label = 'working';
    else if (state === 'done') label = 'done';
    else if (state === 'sleepy') label = 'sleepy';
    else if (hobby) label = hobby.id;
    if (!label) return;
    const words = thoughtBubbles === 'words';
    const text = words ? label : THOUGHTS[label] || '💭';
    ctx.save();
    ctx.font = words ? '600 11px "Segoe UI", system-ui, sans-serif' : '15px "Segoe UI Emoji", "Segoe UI", sans-serif';
    const width = Math.max(28, ctx.measureText(text).width + 18);
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = 'rgba(44, 27, 41, 0.9)';
    ctx.strokeStyle = 'rgba(255, 186, 214, 0.35)';
    ctx.lineWidth = 1;
    roundRect(ctx, x, y, width, 24, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff4ea';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + width / 2, y + 12.5);
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 24);
    ctx.lineTo(x + 6, y + 31);
    ctx.lineTo(x + 16, y + 24);
    ctx.fillStyle = 'rgba(44, 27, 41, 0.9)';
    ctx.fill();
    ctx.restore();
  }

  // At window scale 1 she is drawn in a frame this tall. Every effect is sized
  // for it, and grows and shrinks with her.
  const FRAME_HEIGHT = 475;

  // Where the state effects go, as plain numbers: around her head, given like
  // her face box as a centre and a size. A custom sprite has no head box, so
  // they go around where its head most likely is. `k` is how much bigger than
  // at window scale 1 she is drawn.
  function effectPlacements({ x, y, width, height }, { head = null, tap = null, paint = null } = {}) {
    const k = height / FRAME_HEIGHT;
    const box = head || { cx: x + width / 2, cy: y + height * 0.4, width: width * 0.7, height: height * 0.5 };
    const { cx, cy, width: w, height: h } = box;
    const top = cy - h / 2;
    return {
      k,
      ring: { cx, cy: cy - 6 * k, rx: w * 0.72, ry: h * 0.72 },
      badge: { x: cx + w * 0.6, y: cy - h * 0.44 },
      // The error cloud rains beside her: the pill sits right above her head.
      cloud: { x: cx - w * 0.72, y: cy - h * 0.53 },
      thought: { x: cx + w * 0.6, y: cy - h * 0.3 },
      sweat: { x: cx + w * 0.44, y: cy - h * 0.16 },
      // The flustered stress marks: where each starts and which way it flicks.
      stress: [-1, 1].flatMap((side) => [0, 1].map((i) => ({
        x: cx + side * (w * 0.58 + i * 6 * k),
        y: cy - h * (0.02 + i * 0.1),
        dx: side * 10 * k,
        dy: -5 * k,
      }))),
      clock: { x: cx - w * 0.69, y: cy - h * 0.42 },
      // The wave heart floats up from the hand she waves with.
      heart: { x: cx + w * 0.78, y: cy + h * 0.02 },
      // Sparkles that circle her head when a turn is done.
      orbit: { cx, cy: cy - 6 * k, rx: w * 0.72, ry: h * 0.7 },
      // Where she taps the glass, and where paint squirts from as she squeezes
      // a tube of it.
      tap,
      paint,
      // Confetti rains past her on both sides. A piece whose lane crosses her
      // face, within `middle` of the centre, fades out above it.
      confetti: { cx, spread: w * 0.95, top: top - 60 * k, fall: 330 * k, middle: w * 0.42, shortFall: 60 * k + h * 0.3 },
      cheer: [
        { x: cx + w * 0.62, y: cy - h * 0.36, size: 8 * k },
        { x: cx - w * 0.6, y: cy - h * 0.12, size: 6.5 * k },
      ],
    };
  }

  // The ring round her head while something waits for you. It goes behind her,
  // so it is drawn before her.
  function drawRing(ctx, { ring }, { state, now, reducedMotion, pending }) {
    if (state !== 'needs-you' && !(pending > 0)) return;
    const pulse = reducedMotion ? 0.6 : 0.5 + 0.25 * Math.sin(now / 420);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(ring.cx, ring.cy, ring.rx, ring.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 168, 204, ${pulse * 0.32})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 126, 178, ${pulse})`;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  // With motion reduced, every effect stays as it looks at this time.
  const STILL_AT = 325;

  function drawStateEffects(ctx, place, { state, pose = null, now: time, reducedMotion, pending, celebration = false }) {
    const now = reducedMotion ? STILL_AT : time;
    const { k } = place;
    if (pending > 0) {
      ctx.save();
      const { x: bx, y: by } = place.badge;
      ctx.fillStyle = '#e5447f';
      ctx.beginPath();
      ctx.arc(bx, by, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffe4ef';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(pending), bx, by + 0.5);
      ctx.restore();
    }
    if (state === 'error') {
      const { x: cx, y: cy } = place.cloud;
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#8d7fa3';
      ctx.beginPath();
      ctx.arc(cx - 13 * k, cy + 11 * k, 8 * k, 0, Math.PI * 2);
      ctx.arc(cx, cy + 7 * k, 11 * k, 0, Math.PI * 2);
      ctx.arc(cx + 13 * k, cy + 11 * k, 8 * k, 0, Math.PI * 2);
      ctx.fill();
      roundRect(ctx, cx - 21 * k, cy + 9 * k, 42 * k, 10 * k, 5 * k);
      ctx.fill();
      ctx.strokeStyle = '#8fc4e6';
      ctx.lineWidth = 2 * k;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i += 1) {
        const rx = cx + (i - 1) * 12 * k;
        const fall = (now / 700 + i * 0.37) % 1;
        ctx.globalAlpha = 0.9 * (1 - fall * 0.7);
        ctx.beginPath();
        ctx.moveTo(rx, cy + (22 + fall * 8) * k);
        ctx.lineTo(rx - 2 * k, cy + (28 + fall * 8) * k);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (state === 'done') {
      const colors = ['#ffd77a', '#ffa3c6', '#b9d7ff'];
      const { orbit } = place;
      for (let i = 0; i < 5; i += 1) {
        const angle = (Math.PI * 2 * i) / 5 + now / 900;
        drawSparkle(
          ctx,
          orbit.cx + Math.cos(angle) * orbit.rx,
          orbit.cy + Math.sin(angle) * orbit.ry,
          6 * k,
          colors[i % colors.length],
          0.55 + 0.35 * Math.sin(now / 260 + i),
        );
      }
    }
    if (pose === 'flustered') {
      ctx.save();
      const drop = 0.5 + 0.5 * Math.sin(now / 520);
      ctx.translate(place.sweat.x, place.sweat.y);
      ctx.scale(k, k);
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#a9dcf2';
      ctx.strokeStyle = '#4f86a8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -9 - drop * 3);
      ctx.bezierCurveTo(-7, -1, -7, 6, 0, 7);
      ctx.bezierCurveTo(7, 6, 7, -1, 0, -9 - drop * 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = 'rgba(231, 139, 176, 0.8)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      place.stress.forEach((mark) => {
        ctx.beginPath();
        ctx.moveTo(mark.x, mark.y);
        ctx.lineTo(mark.x + mark.dx, mark.y + mark.dy);
        ctx.stroke();
      });
      ctx.restore();
    }

    if (pose === 'tapping') {
      // Ripples on the glass, spreading from her fingertip.
      ctx.save();
      ctx.strokeStyle = '#ff5fa2';
      ctx.shadowColor = 'rgba(255, 255, 255, 0.9)';
      ctx.shadowBlur = 3;
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        const phase = (now / 900 + i / 3) % 1;
        ctx.globalAlpha = (1 - phase) * 0.8;
        ctx.beginPath();
        ctx.arc(place.tap.cx, place.tap.cy, (5 + phase * 20) * k, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (pose === 'squish') {
      // Drops of paint hop out of the tube to both sides.
      const colors = ['#ff5f9e', '#ffd34f', '#5cc3f5', '#b18cff', '#5fd6a5', '#ff9b5c'];
      ctx.save();
      colors.forEach((color, i) => {
        const t = (now / 1100 + i * 0.29) % 1;
        const side = i % 2 ? 1 : -1;
        const reach = 30 + (i >> 1) * 12;
        const rise = Math.sin(Math.PI * t * 0.8) * (30 + (i % 3) * 8) - 26 * t * t;
        ctx.globalAlpha = Math.min(1, 2.4 * (1 - t));
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(place.paint.cx + side * reach * t * k, place.paint.cy - rise * k, (3.6 - (i % 3) * 0.5) * k, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    if (pose === 'waiting') {
      ctx.save();
      const r = 15 * k;
      const { x: bx, y: by } = place.clock;
      ctx.fillStyle = '#fff6fa';
      ctx.strokeStyle = '#e78bb0';
      ctx.lineWidth = 2.5 * k;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#5c3150';
      ctx.lineWidth = 2 * k;
      ctx.lineCap = 'round';
      const minute = (now / 2600) * Math.PI * 2;
      const hour = now / 9000;
      for (const [angle, length] of [[minute, 0.62], [hour, 0.4]]) {
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.sin(angle) * r * length, by - Math.cos(angle) * r * length);
        ctx.stroke();
      }
      ctx.fillStyle = '#e78bb0';
      for (let i = 0; i < 3; i += 1) {
        ctx.globalAlpha = 0.55 + 0.45 * Math.sin(now / 480 + i * 0.8);
        ctx.beginPath();
        ctx.arc(bx + (i - 1) * 8 * k, by + r + 9 * k, 2.2 * k, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (celebration || pose === 'celebrate') {
      ctx.save();
      const colors = ['#ffd77a', '#ff9fc6', '#b9d7ff', '#b8e8c8', '#d5b8ff'];
      const pieces = reducedMotion ? 8 : 18;
      const { confetti, cheer } = place;
      for (let i = 0; i < pieces; i += 1) {
        const lane = Math.sin(i * 2.399) * confetti.spread;
        const fall = (now / 1100 + i * 0.137) % 1;
        ctx.globalAlpha = 0.95 - fall * 0.45;
        ctx.fillStyle = colors[i % colors.length];
        ctx.save();
        ctx.translate(confetti.cx + lane, confetti.top + fall * (Math.abs(lane) < confetti.middle ? confetti.shortFall : confetti.fall));
        ctx.rotate(fall * 7 + i);
        ctx.fillRect(-2.4 * k, -4.5 * k, 4.8 * k, 9 * k);
        ctx.restore();
      }
      ctx.restore();
      drawSparkle(ctx, cheer[0].x, cheer[0].y, cheer[0].size, '#ffd77a', 0.9);
      drawSparkle(ctx, cheer[1].x, cheer[1].y, cheer[1].size, '#ff9fc6', 0.8);
    }

    if (state === 'wave') {
      const rise = Math.sin(now / 300) * 3 * k;
      drawHeart(ctx, place.heart.x, place.heart.y - rise, 10 * k, 0.9, '#ff7fae');
    }
  }

  // One bitmap cache per page; without one (or without a document) layers are
  // drawn live from their images.
  const layers = globalThis.ButtercupLayerCache && typeof document !== 'undefined'
    ? globalThis.ButtercupLayerCache.createLayerCache({
      // Her look on screen, the poses and window sizes the overlay keeps ready
      // for it (about 25 layers while she paints), and a new look while it is
      // warmed fit; what is no longer drawn or kept ages out.
      limit: 48,
      maxIdleMs: 30000,
      createCanvas: (width, height) => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        return canvas;
      },
    })
    : null;

  // Where and how big a picture goes: as large as the window lets it, standing
  // on baseY. The compact window's pill stays where it is, so she leaves it
  // more room there.
  function frameFor(aspect, { width = 380, height = 520, baseY = null, compact = false }) {
    const drawHeight = Math.min(height * (compact ? 0.88 : 0.96), width / aspect);
    const drawWidth = drawHeight * aspect;
    return { drawWidth, drawHeight, originX: (width - drawWidth) / 2, originY: (baseY ?? height) - drawHeight };
  }

  // Her frame, and her bitmaps' size in device pixels. draw() and warm() share
  // it, so both ask the cache for the same bitmaps. Read the device-pixel ratio
  // from ctx before her own transforms.
  function geometry(character, ctx, options) {
    const { size } = character;
    const frame = frameFor(size.width / size.height, options);
    const transform = ctx.getTransform();
    const ratio = Math.max(1, Math.hypot(transform.a, transform.b));
    return {
      ...frame,
      bitmapWidth: Math.round(frame.drawWidth * ratio),
      bitmapHeight: Math.round(frame.drawHeight * ratio),
    };
  }

  // What the cache knows one layer's bitmap by.
  function layerSpec(rel, geo) {
    return { key: rel, width: geo.bitmapWidth, height: geo.bitmapHeight };
  }

  // An idle slot, or 100 ms at the latest: frames that fill every frame leave
  // no idle time, and a warm-up must still finish. A patient wait has no such
  // limit: it is for layers that may never be drawn, so it only ever takes
  // time the frames leave over. An abort ends the wait at once.
  function idle({ patient = false, signal = null } = {}) {
    return new Promise((resolve) => {
      if (signal?.aborted) {
        resolve();
        return;
      }
      if (typeof requestIdleCallback !== 'function') {
        setTimeout(resolve, 0);
        return;
      }
      const stop = () => {
        if (typeof cancelIdleCallback === 'function') cancelIdleCallback(id);
        resolve();
      };
      const id = requestIdleCallback(() => {
        signal?.removeEventListener('abort', stop);
        resolve();
      }, patient ? undefined : { timeout: 100 });
      signal?.addEventListener('abort', stop, { once: true });
    });
  }

  // Build the bitmaps draw(ctx, options) will want, one layer per idle slot,
  // without drawing anything on ctx. A layer the cache holds needs no slot; it
  // is only marked as used. Once `signal` aborts (a newer warm-up replaced
  // this one), nothing more is built. A patient warm-up builds only in idle
  // time (see idle()).
  async function warm(ctx, options, { signal = null, patient = false } = {}) {
    const character = getCharacter(options.characterId);
    await preload(character.id, options.look);
    if (!layers || signal?.aborted) return;
    const geo = geometry(character, ctx, options);
    for (const rel of filesFor(character, options.look, resolvePose(options))) {
      const image = images.get(rel);
      if (!image) continue;
      const spec = layerSpec(rel, geo);
      if (!layers.has(spec)) await idle({ patient, signal });
      if (signal?.aborted) return;
      layers.bitmap(image, spec);
    }
  }

  // Let every bitmap go but the layers the given frames (draw options) draw.
  function trim(ctx, frames) {
    if (!layers) return;
    layers.trim(frames.flatMap((options) => {
      const character = getCharacter(options.characterId);
      const geo = geometry(character, ctx, options);
      return filesFor(character, options.look, resolvePose(options)).map((rel) => layerSpec(rel, geo));
    }));
  }

  // The ground shadow under a frame. It stays put while she floats.
  function drawShadow(ctx, { originX, originY, drawWidth, drawHeight }, spread) {
    const x = originX + drawWidth / 2;
    const y = originY + drawHeight * 0.985;
    const radius = drawWidth * spread;
    const shadow = ctx.createRadialGradient(x, y, 2, x, y, radius);
    shadow.addColorStop(0, 'rgba(44, 24, 40, 0.26)');
    shadow.addColorStop(1, 'rgba(44, 24, 40, 0)');
    ctx.save();
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.ellipse(x, y, radius, drawHeight * 0.035, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // A sprite of your own (buttercup hatch) in her place.
  function drawSprite(ctx, options) {
    const { customImage, state = 'idle', now = 0, reducedMotion = false, pending = 0, celebration = false } = options;
    const frame = frameFor(customImage.naturalWidth / customImage.naturalHeight, options);
    const { drawWidth, drawHeight, originX, originY } = frame;
    const y = originY + (reducedMotion ? 0 : Math.sin(now / 1000) * 2.2);
    const place = effectPlacements({ x: originX, y, width: drawWidth, height: drawHeight });
    const mood = { state, now, reducedMotion, pending, celebration };
    drawShadow(ctx, frame, 0.34);
    drawRing(ctx, place, mood);
    ctx.drawImage(customImage, originX, y, drawWidth, drawHeight);
    drawStateEffects(ctx, place, mood);
  }

  // Where she looks while her hands are busy, from -1 to 1 each way: at her
  // canvas, at her sketchbook, at her sprout. Otherwise she watches the cursor.
  const LOOKS_AT = {
    typingLeft: [-1, 0.2],
    typingRight: [-1, 0.2],
    reading: [0, 1],
    tea: [0, 0.6],
    gardening: [1, 1],
  };
  const EYES_STAY_OPEN = new Set(['needs-you', 'error', 'sleepy', 'done', 'hello', 'wave', 'offline']);

  function draw(ctx, options) {
    const {
      characterId,
      look = {},
      state = 'idle',
      hobby = null,
      now = 0,
      compact = false,
      cursor = null,
      reducedMotion = false,
      thoughtBubbles = 'off',
      pending = 0,
      celebration = false,
      stateSince = 0,
      customImage = null,
    } = options;
    // Aged bitmaps go even while frames draw none of them (a custom sprite).
    layers?.sweep();
    if (customImage?.naturalWidth) {
      drawSprite(ctx, options);
      return;
    }

    const character = getCharacter(characterId);
    const pose = resolvePose(options);
    const { under, over } = layersOf(character, look, pose);
    if (![...under, ...over].every((rel) => images.has(rel))) {
      preload(character.id, look);
      drawPlaceholder(ctx, options);
      return;
    }

    const geo = geometry(character, ctx, options);
    const { drawWidth, drawHeight, originX, originY } = geo;
    // A box or a point in her drawings' pixels, in this frame's.
    const scale = drawHeight / character.size.height;
    const placed = ({ x, y, width = 0, height = 0 }) => ({ cx: x * scale, cy: y * scale, width: width * scale, height: height * scale });

    const bobAmplitude = reducedMotion ? 0 : state === 'sleepy' ? 1 : 2.4;
    const bob = Math.sin(now / 1000) * bobAmplitude + (reducedMotion ? 0 : Math.sin(now / 2600) * 0.8);
    const breathe = reducedMotion ? 1 : 1 + Math.sin(now / 1500) * 0.005;
    const attention = state === 'needs-you';
    const shake = state === 'error' && !reducedMotion ? Math.sin(now / 42) * 2.1 : 0;
    const hop = state === 'done' && !reducedMotion ? -Math.abs(Math.sin(now / 190)) * 5 : 0;
    const waveTilt = state === 'wave' && !reducedMotion ? Math.sin(now / 120) * 0.025 : 0;
    const pulse = attention && !reducedMotion ? 1 + Math.sin(now / 380) * 0.008 : 1;
    const squish = pose === 'squish' && !reducedMotion ? 0.97 + Math.sin(now / 180) * 0.014 : 1;
    const tap = pose === 'tapping' && !reducedMotion ? Math.sin(now / 95) * 1.8 : 0;
    const cheerHop = pose === 'celebrate' && !reducedMotion ? -Math.abs(Math.sin(now / 170)) * 7 : 0;
    const helloAge = state === 'hello' ? Math.max(0, now - stateSince) : -1;
    const helloWiggle = helloAge >= 0 && !reducedMotion
      ? Math.sin(helloAge / 48) * 0.022 * Math.max(0, 1 - helloAge / 1200)
      : 0;
    const helloSquash = helloAge >= 0 && !reducedMotion
      ? Math.sin(Math.min(helloAge, 720) / 62) * Math.exp(-Math.min(helloAge, 720) / 320)
      : 0;
    const curiousTilt = !reducedMotion && (attention || pose === 'waiting' || pose === 'thinking')
      ? Math.sin(now / 1200) * 0.012
      : 0;

    drawShadow(ctx, geo, compact ? 0.26 : 0.32);

    ctx.save();
    ctx.translate(originX + drawWidth / 2 + shake + tap, originY + drawHeight / 2 + bob + hop + cheerHop);
    ctx.rotate(waveTilt + helloWiggle + curiousTilt);
    ctx.scale(
      (1 + (breathe - 1) * 0.5) * pulse * (2 - squish) * (1 + helloSquash * 0.05),
      (1 - (breathe - 1) * 0.5) * squish * (1 - helloSquash * 0.04),
    );
    ctx.translate(-drawWidth / 2, -drawHeight / 2);

    const drawLayer = (rel) => {
      const image = images.get(rel);
      if (!layers) {
        ctx.drawImage(image, 0, 0, drawWidth, drawHeight);
        return;
      }
      const { canvas, x, y } = layers.bitmap(image, layerSpec(rel, geo));
      const [sx, sy] = [drawWidth / geo.bitmapWidth, drawHeight / geo.bitmapHeight];
      ctx.drawImage(canvas, x * sx, y * sy, canvas.width * sx, canvas.height * sy);
    };

    const place = effectPlacements(
      { x: 0, y: 0, width: drawWidth, height: drawHeight },
      { head: placed(character.headBox), tap: placed(character.tap), paint: placed(character.paint) },
    );
    // Compact shows her pose and what waits for you, without the other effects.
    const mood = compact ? { state: 'idle', now, reducedMotion, pending } : { state, pose, now, reducedMotion, pending, celebration };
    drawRing(ctx, place, mood);
    under.forEach(drawLayer);
    const face = placed(character.face);
    let [gazeX, gazeY] = LOOKS_AT[pose] || [0, 0];
    if (pose === 'tapping' && !reducedMotion) gazeX = Math.sin(now / 240);
    else if (cursor && !LOOKS_AT[pose]) {
      const dx = cursor.x - (originX + face.cx);
      const dy = cursor.y - (originY + face.cy);
      const distance = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, distance / 120);
      gazeX = (dx / distance) * reach;
      gazeY = (dy / distance) * reach;
    }
    globalThis.ButtercupPixelFace.draw(ctx, {
      x: face.cx,
      y: face.cy,
      width: face.width,
      height: face.height,
      state,
      pose,
      blink: !reducedMotion && !EYES_STAY_OPEN.has(state) && now % 4300 < 115,
      gazeX,
      gazeY,
      hobby,
      now,
      stateSince,
      shadow: drawingsFor(character, look).shadow,
      lips: drawingsFor(character, look).lips,
    });
    over.forEach(drawLayer);

    drawStateEffects(ctx, place, mood);
    if (!compact) drawThought(ctx, { ...place.thought, state, thoughtBubbles, hobby });
    ctx.restore();
  }

  globalThis.ButtercupCharacters = {
    getCharacter,
    preload,
    isSettled,
    poseFor,
    draw,
    warm,
    trim,
    // While the overlay is hidden its bitmaps do not age.
    pauseAging: () => layers?.pause(),
    resumeAging: () => layers?.resume(),
    effectPlacements,
    drawStateEffects,
    drawSparkle,
    drawHeart,
  };
})();
