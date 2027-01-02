import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

import { buttercup, manifest } from './helpers/characters.js';
import { LETTERS, font, nameSvg } from '../scripts/buttercup-art/lettering.mjs';
import { scenery } from '../scripts/buttercup-art/scenery.mjs';
import { siteCells } from '../scripts/buttercup-art/sheets.mjs';

const { CATALOG, isLookAvailable } = createRequire(import.meta.url)('../overlay/catalog.cjs');
const ROOT = new URL('../', import.meta.url);
const read = (file) => fs.readFileSync(new URL(file, ROOT));
const text = (file) => read(file).toString('utf8').replace(/\r\n/g, '\n');
const page = text('docs/index.html');
const styles = text('docs/site.css');
const script = text('docs/site.js');

// Width and height, from the header of a PNG, or of a WebP without or with
// see-through parts.
function sizeOf(picture) {
  if (picture.toString('latin1', 1, 4) === 'PNG') return [picture.readUInt32BE(16), picture.readUInt32BE(20)];
  const kind = picture.toString('latin1', 8, 16);
  if (kind === 'WEBPVP8 ') return [picture.readUInt16LE(26), picture.readUInt16LE(28)];
  assert.equal(kind, 'WEBPVP8X');
  return [picture.readUIntLE(24, 3) + 1, picture.readUIntLE(27, 3) + 1];
}

const plain = (address) => address.replace(/\?.*$/, '');
const attributesOf = (tag) => Object.fromEntries([...tag.matchAll(/([a-z-]+)="([^"]*)"/g)].map(([, name, value]) => [name, value]));
const tagsOf = (html, name) => [...html.matchAll(new RegExp(`<${name}\\s[^>]*>`, 'g'))].map(([tag]) => attributesOf(tag));
const wordsOf = (html) => html.replace(/<br>/g, ' ').replace(/<[^>]+>/g, '').replaceAll('&amp;', '&');

test('every picture on the website is there, in the shape its tag gives it', () => {
  const pictures = tagsOf(page, 'img');
  assert.ok(pictures.length > 0);
  for (const { src, width, height } of pictures) {
    const file = plain(src);
    if (file === 'art/name.svg') continue;
    const [w, h] = sizeOf(read(`docs/${file}`));
    assert.ok(Math.abs(Number(width) / Number(height) - w / h) < 0.005, `${file} is ${w}x${h}, not ${width}x${height}`);
  }
});

test('the website loads nothing from anywhere else, and every file it asks for is there', () => {
  const { origin, pathname } = new URL(tagsOf(page, 'link').find(({ rel }) => rel === 'canonical').href);
  const loaded = [
    ...tagsOf(page, 'link').filter(({ rel }) => rel !== 'canonical').map(({ href }) => href),
    ...tagsOf(page, 'script').map(({ src }) => src),
    ...[...styles.matchAll(/url\("([^"]+)"\)/g)].map(([, address]) => address).filter((address) => !address.startsWith('data:')),
    // The picture other sites show with a link to it: they need its whole address.
    tagsOf(page, 'meta').find(({ property }) => property === 'og:image').content.replace(origin + pathname, ''),
  ];
  for (const address of loaded) {
    assert.doesNotMatch(address, /^(https?:)?\/\//, address);
    assert.ok(read(`docs/${plain(address)}`).length > 0, address);
  }
  assert.deepEqual(sizeOf(read('docs/shots/card.png')), [1200, 630]);
});

test('one cache-buster for the whole website, so a visitor who comes back never sees half of a change', () => {
  const values = [page, styles, script].flatMap((source) => [...source.matchAll(/\?v=([\w.-]+)/g)].map(([, value]) => value));
  assert.equal(new Set(values).size, 1, [...new Set(values)].join(', '));
  // Everything that is loaded carries it, the picture for other sites too.
  const bare = [...`${page}${styles}`.matchAll(/(?:src=|url\(|content=|<link [^>]*href=)"([^"]+\.(?:webp|png|svg|css|js|woff))"/g)].map(([, address]) => address);
  assert.deepEqual(bare, []);
});

test('its links lead somewhere: to a place on the page, or to a file of the version it names', () => {
  const ids = new Set([...page.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id));
  const links = tagsOf(page, 'a').map(({ href }) => href);
  for (const link of links.filter((href) => href.startsWith('#'))) assert.ok(ids.has(link.slice(1)), link);
  const [version] = page.match(/(?<=version )\d+\.\d+\.\d+/);
  const downloads = links.filter((href) => href.includes('/releases/'));
  assert.ok(downloads.length >= 5);
  for (const link of downloads) assert.deepEqual([...new Set(link.match(/\d+\.\d+\.\d+/g))], [version], link);
});

test('the website has every picture npm run art:site draws, at the size it draws it, in every outfit', () => {
  const cells = siteCells(manifest);
  for (const { file, width, height, crop, options } of cells) {
    assert.deepEqual(sizeOf(read(`docs/${file}`)), crop ? [crop.width, crop.height] : [width, height], file);
    assert.equal(isLookAvailable(options.look, 'buttercup'), true, file);
    assert.ok(options.poseOverride === undefined || buttercup.supportedPoses.includes(options.poseOverride), file);
  }
  for (const [name, { width, height }] of Object.entries(scenery())) assert.deepEqual(sizeOf(read(`docs/art/${name}.webp`)), [width * 2, height * 2], name);
  // Whatever she wears, the page finds a picture for every pose it shows.
  const drawn = new Set(cells.map(({ file }) => file));
  const shown = [...tagsOf(page, 'img').map((img) => img['data-pose']).filter(Boolean), ...[...script.matchAll(/pose: '(\w+)'/g)].map(([, pose]) => pose), 'typingRight'];
  for (const outfit of Object.keys(buttercup.wardrobe)) for (const pose of shown) assert.ok(drawn.has(`poses/${outfit}/${pose}.webp`), `${pose} in ${outfit}`);
});

test('her name, the letters of the headings and her colors are the ones the art and the app have now', () => {
  assert.equal(text('docs/art/name.svg'), nameSvg());
  assert.deepEqual(read('docs/art/buttercup.woff'), font());
  assert.equal(text('docs/art/themes.css'), text('overlay/themes.css'));
});

test('everything set in her letters only uses letters she has', () => {
  // The styles set these in them: headings, buttons, sounds, and the names of her outfits and pictures.
  const set = [...page.matchAll(/<(h1|h2|h3)[^>]*>([\s\S]*?)<\/\1>|<a class="button"[^>]*>([^<]*)<|<b class="sfx"[^>]*>([\s\S]*?)<\/b>|<(?:span|figcaption)><strong>([^<]*)</g)].map(([, , ...parts]) => wordsOf(parts.find((part) => part !== undefined)));
  set.push(...[...script.matchAll(/download\.textContent = '([^']+)'/g)].map(([, words]) => words));
  assert.ok(set.length > 20);
  for (const words of set) for (const letter of words.replace(/\s+/g, ' ').toLowerCase()) assert.ok(letter in LETTERS, `“${letter}” in “${words.trim()}”`);
});

test('the wardrobe on the website is the one in the app', () => {
  const offered = (kind) => tagsOf(page, 'button').map((button) => button[`data-${kind}`]).filter(Boolean);
  const inApp = (id) => CATALOG.slots.find((slot) => slot.id === id).items;
  assert.deepEqual(offered('outfit'), inApp('outfit').map(({ id }) => id));
  assert.deepEqual(offered('theme'), inApp('theme').map(({ id }) => id));
  for (const { label } of inApp('outfit')) assert.ok(page.includes(`<strong>${label}</strong>`), label);
  for (const { id, label } of inApp('theme')) assert.match(page, new RegExp(`data-theme="${id}"[^>]*aria-label="${label}"`));
});

test('the website and the README count her outfits and her colors right', () => {
  const words = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four', 'twenty-five', 'twenty-six', 'twenty-seven', 'twenty-eight', 'twenty-nine', 'thirty', 'thirty-one', 'thirty-two', 'thirty-three', 'thirty-four', 'thirty-five', 'thirty-six', 'thirty-seven', 'thirty-eight', 'thirty-nine', 'forty', 'forty-one', 'forty-two', 'forty-three', 'forty-four', 'forty-five', 'forty-six', 'forty-seven', 'forty-eight', 'forty-nine', 'fifty', 'fifty-one', 'fifty-two', 'fifty-three', 'fifty-four', 'fifty-five', 'fifty-six', 'fifty-seven', 'fifty-eight', 'fifty-nine', 'sixty', 'sixty-one', 'sixty-two', 'sixty-three', 'sixty-four'];
  const right = { outfits: Object.keys(buttercup.wardrobe).length, colors: buttercup.themes.length, themes: buttercup.themes.length };
  for (const file of ['docs/index.html', 'README.md']) {
    const counts = [...text(file).matchAll(/(?<![\w-])(\w+(?:-\w+)?) (outfits|colors|themes)\b/g)].filter(([, word]) => words.includes(word.toLowerCase()));
    assert.ok(counts.some(([, , kind]) => kind === 'outfits'), file);
    for (const [phrase, word, kind] of counts) assert.equal(words.indexOf(word.toLowerCase()), right[kind], `${file} says “${phrase}”`);
  }
});

test('the website knows how high her hair stands in every outfit, so her pill floats right above it', () => {
  for (const outfit of Object.keys(buttercup.wardrobe)) assert.match(styles, new RegExp(`\\[data-outfit="${outfit}"\\][^{}]*\\{ --head: \\d+%; \\}`), outfit);
});

test('every picture in the README is there', () => {
  const pictures = tagsOf(text('README.md'), 'img');
  assert.ok(pictures.length > 0);
  for (const { src } of pictures) assert.ok(read(src).length > 0, src);
});

test('the download links in the README and on the website are the files of the latest release', () => {
  const { version } = JSON.parse(text('package.json'));
  // The files of 5.0.0 still had her old name.
  const name = version === '5.0.0' ? 'Buffy' : text('electron-builder.yml').match(/^productName: (\S+)/m)[1];
  const files = ['linux-x86_64.AppImage', 'mac-arm64.dmg', 'mac-x64.dmg', 'win-x64.exe'].map((kind) => `v${version}/${name}-${version}-${kind}`);
  const linked = (file) => [...new Set([...text(file).matchAll(/\/releases\/download\/([^)"\s]+)/g)].map(([, link]) => link))].sort();
  assert.deepEqual(linked('README.md'), files.flatMap((file) => [file, `${file}.sha256`]));
  assert.deepEqual(linked('docs/index.html'), files);
});

// GitHub forwards the project's old address to a new one, but not the website's.
test('every link to the project and to its website uses the address in package.json', () => {
  const [, owner, repo] = JSON.parse(text('package.json')).repository.url.match(/github\.com\/([\w-]+)\/([\w-]+)\.git$/);
  const files = ['README.md', 'CHANGELOG.md', 'RELEASING.md', 'packaging/README.md', 'docs/index.html', 'Casks/buttercup.rb', 'overlay/main.cjs', 'overlay/settings.js',
    'scripts/bump-cask.js', 'scripts/check-cask.js'];
  for (const file of files) {
    const names = [...text(file).matchAll(new RegExp(`\\b${owner}(?:\\.github\\.io)?/([\\w-]+)`, 'g'))].map(([, name]) => name);
    assert.deepEqual([...new Set(names)], [repo], file);
  }
  assert.ok(text('electron-builder.yml').includes(`\n  owner: ${owner}\n  repo: ${repo}\n`), 'the address she looks for updates at');
  assert.ok(wordsOf(page).includes(`git clone https://github.com/${owner}/${repo}\ncd ${repo}\n`), 'the folder that git clone makes');
});
