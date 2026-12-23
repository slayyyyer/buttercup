'use strict';
// Draws every SVG under a folder, and prints as JSON the ones with anything on
// the outermost pixels, where the picture is cut off, and the ones with nothing
// on them at all. The art tests run it:
//   electron scripts/buttercup-art/edges.cjs <folder> --user-data-dir=<dir>
const fs = require('node:fs');
const path = require('node:path');
const { app, BrowserWindow } = require('electron');

const root = process.argv[2];

// In the page: whether a drawing touches its edge, and whether it is empty.
async function look(svg) {
  const image = new Image();
  image.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  await image.decode();
  const { naturalWidth: width, naturalHeight: height } = image;
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, width, height);
  const filled = (x, y) => data[(y * width + x) * 4 + 3] > 0;
  let cut = false;
  for (let y = 0; y < height; y += 1) cut ||= filled(0, y) || filled(width - 1, y);
  for (let x = 0; x < width; x += 1) cut ||= filled(x, 0) || filled(x, height - 1);
  return { cut, empty: !data.some((value) => value > 0) };
}

app.whenReady().then(async () => {
  const window = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  await window.loadURL('data:text/html,<body></body>');
  const files = fs.readdirSync(root, { recursive: true }).filter((file) => file.endsWith('.svg'));
  const wrong = [];
  for (const file of files) {
    const svg = fs.readFileSync(path.join(root, file), 'utf8');
    const { cut, empty } = await window.webContents.executeJavaScript(`(${look})(${JSON.stringify(svg)})`);
    if (cut || empty) wrong.push(`${file.replaceAll('\\', '/')} is ${cut ? 'cut off' : 'empty'}`);
  }
  console.log(JSON.stringify({ drawings: files.length, wrong }));
  app.exit(0);
});
