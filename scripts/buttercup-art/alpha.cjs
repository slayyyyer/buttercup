'use strict';
// Lays SVG drawings of one size over each other, and prints as JSON how opaque
// they are together at some points, from 0 to 255. The art tests run it:
//   electron scripts/buttercup-art/alpha.cjs <jobs.json> --user-data-dir=<dir>
// A job is { svgs, points }: the drawings, lowest first, and [x, y] on their grid.
const fs = require('node:fs');
const { app, BrowserWindow } = require('electron');

const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));

// In the page.
async function measure({ svgs, points }) {
  const [left, top, width, height] = svgs[0].match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  for (const svg of svgs) {
    const image = new Image();
    image.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    await image.decode();
    ctx.drawImage(image, 0, 0);
  }
  return points.map(([x, y]) => ctx.getImageData(Math.round(x - left), Math.round(y - top), 1, 1).data[3]);
}

app.whenReady().then(async () => {
  const window = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  await window.loadURL('data:text/html,<body></body>');
  const found = [];
  for (const job of jobs) found.push(await window.webContents.executeJavaScript(`(${measure})(${JSON.stringify(job)})`));
  console.log(JSON.stringify(found));
  app.exit(0);
});
