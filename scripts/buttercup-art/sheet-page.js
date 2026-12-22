/* global window, document, performance, requestAnimationFrame, Blob, Image, URL, ButtercupCharacters, ButtercupPixelFace */
// In-page drawing for the review sheets and the frame-cost probe. Uses the real renderer.
(function sheetPage() {
  'use strict';

  const PAD = 14;
  const LABEL_HEIGHT = 22;

  function drawCell(ctx, cell) {
    if (cell.view) ctx.translate(-cell.view.x, -cell.view.y);
    ButtercupCharacters.draw(ctx, cell.options);
  }

  // Draws the labelled grid on one canvas and resolves to its size in pixels.
  window.renderSheet = async function renderSheet(cells, { columns = 5, scale = 1 } = {}) {
    for (const cell of cells) await ButtercupCharacters.preload('buttercup', cell.options.look);
    const cols = Math.max(1, Math.min(columns, cells.length || 1));
    const rows = Math.ceil(cells.length / cols) || 1;
    const colWidths = new Array(cols).fill(120);
    const rowHeights = new Array(rows).fill(0);
    cells.forEach((cell, i) => {
      colWidths[i % cols] = Math.max(colWidths[i % cols], cell.width);
      rowHeights[Math.floor(i / cols)] = Math.max(rowHeights[Math.floor(i / cols)], cell.height);
    });
    const sum = (list, extra) => list.reduce((total, n) => total + n + extra, PAD);
    const width = sum(colWidths, PAD);
    const height = sum(rowHeights, PAD + LABEL_HEIGHT);

    let canvas = document.getElementById('sheet');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'sheet';
      document.body.appendChild(canvas);
    }
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    canvas.style.width = `${canvas.width}px`;
    canvas.style.height = `${canvas.height}px`;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = '#f4efe6';
    ctx.fillRect(0, 0, width, height);

    if (!cells.length) {
      ctx.fillStyle = '#6b6357';
      ctx.font = '14px sans-serif';
      ctx.fillText('no cells', PAD, PAD + 14);
      return { width: canvas.width, height: canvas.height, png: canvas.toDataURL('image/png') };
    }

    let y = PAD;
    for (let r = 0; r < rows; r += 1) {
      let x = PAD;
      for (let c = 0; c < cols; c += 1) {
        const cell = cells[r * cols + c];
        if (cell) {
          ctx.fillStyle = '#6b6357';
          ctx.font = '12px sans-serif';
          ctx.textBaseline = 'top';
          ctx.fillText(cell.label, x, y + 4);
          ctx.save();
          ctx.translate(x, y + LABEL_HEIGHT);
          ctx.fillStyle = '#fffaf0';
          ctx.fillRect(0, 0, cell.width, cell.height);
          ctx.beginPath();
          ctx.rect(0, 0, cell.width, cell.height);
          ctx.clip();
          drawCell(ctx, cell);
          ctx.restore();
        }
        x += colWidths[c] + PAD;
      }
      y += rowHeights[r] + PAD + LABEL_HEIGHT;
    }
    return { width: canvas.width, height: canvas.height, png: canvas.toDataURL('image/png') };
  };

  // Draws a cell on her icon's tile, rosy with a white edge, and resolves to its PNG.
  window.renderIcon = async function renderIcon(cell) {
    await ButtercupCharacters.preload('buttercup', cell.options.look);
    const canvas = document.createElement('canvas');
    const side = cell.width;
    canvas.width = side;
    canvas.height = side;
    const ctx = canvas.getContext('2d');
    const rosy = ctx.createLinearGradient(0, 0, 0, side);
    rosy.addColorStop(0, '#fff4f8');
    rosy.addColorStop(1, '#ffe0ed');
    for (const [inset, fill] of [[0, '#ffffff'], [9, '#f59ec1'], [13, rosy]]) {
      ctx.beginPath();
      ctx.roundRect(inset, inset, side - 2 * inset, side - 2 * inset, 100 - inset);
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.clip();
    drawCell(ctx, cell);
    return canvas.toDataURL('image/png');
  };

  const canvasOf = (width, height) => Object.assign(document.createElement('canvas'), { width, height });

  // Draws a cell over nothing and resolves to its WebP: all of it, or the
  // `crop` of it. `blink` closes her eyes.
  window.renderPicture = async function renderPicture(cell) {
    await ButtercupCharacters.preload('buttercup', cell.options.look);
    const whole = canvasOf(cell.width, cell.height);
    const { draw } = ButtercupPixelFace;
    if (cell.blink) ButtercupPixelFace.draw = (ctx, face) => draw(ctx, { ...face, blink: true });
    try {
      drawCell(whole.getContext('2d'), cell);
    } finally {
      ButtercupPixelFace.draw = draw;
    }
    const { x, y, width, height } = cell.crop ?? { x: 0, y: 0, ...cell };
    const canvas = canvasOf(width, height);
    canvas.getContext('2d').drawImage(whole, -x, -y);
    return canvas.toDataURL('image/webp', 0.86);
  };

  // Draws an SVG document at `scale` and resolves to its WebP.
  window.renderSvg = async function renderSvg({ svg, width, height }, scale) {
    const image = new Image();
    image.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    await image.decode();
    const canvas = canvasOf(width * scale, height * scale);
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(image.src);
    return canvas.toDataURL('image/webp', 0.86);
  };

  // Animates one cell for `seconds` with the real clock, timing each draw.
  window.runPerf = async function runPerf(cell, seconds) {
    await ButtercupCharacters.preload('buttercup', cell.options.look);
    const canvas = document.createElement('canvas');
    canvas.width = cell.width;
    canvas.height = cell.height;
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const times = [];
    return new Promise((resolve) => {
      let startedAt = null;
      function frame(now) {
        if (startedAt === null) startedAt = now;
        ctx.clearRect(0, 0, cell.width, cell.height);
        const before = performance.now();
        drawCell(ctx, { ...cell, options: { ...cell.options, now } });
        ctx.getImageData(0, 0, 1, 1); // forces the queued drawing to raster inside the timed window
        times.push(performance.now() - before);
        if (now - startedAt < seconds * 1000) {
          requestAnimationFrame(frame);
          return;
        }
        canvas.remove();
        const sorted = [...times].sort((a, b) => a - b);
        const at = (q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];
        resolve({ frames: times.length, medianMs: at(0.5), p95Ms: at(0.95) });
      }
      requestAnimationFrame(frame);
    });
  };
})();
