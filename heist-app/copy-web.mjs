// Builds www/ for the Android app from ../heist, with three.js bundled locally so the app works offline.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(here, '..', 'heist');
const www = path.join(here, 'www');
const three = path.join(here, 'node_modules', 'three');
const CDN = 'https://cdn.jsdelivr.net/npm/three@0.187.0/';

const ver = JSON.parse(fs.readFileSync(path.join(three, 'package.json'), 'utf8')).version;
if (ver !== '0.187.0') throw new Error(`three ${ver} installed, the game expects 0.187.0`);

fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(www, { recursive: true });
for (const f of ['icon-192.png', 'icon-512.png', 'manifest.webmanifest']) fs.copyFileSync(path.join(src, f), path.join(www, f));
fs.cpSync(path.join(src, 'assets'), path.join(www, 'assets'), { recursive: true }); // character models (CC0)

let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
if (!html.includes(CDN + 'build/three.module.js') || !html.includes(CDN + 'examples/jsm/')) throw new Error('import map in heist/index.html changed; update copy-web.mjs');
html = html.replaceAll(CDN, './vendor/three/');

// fonts: the web page loads them from Google Fonts; the app bundles the same faces (OFL, @fontsource) so it needs no internet
const GF = /<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*<link href="https:\/\/fonts\.googleapis\.com\/css2\?[^"]+" rel="stylesheet">/;
if (!GF.test(html)) throw new Error('Google Fonts links in heist/index.html changed; update copy-web.mjs');
const FACES = [['Manrope', 'manrope', [500, 600, 700, 800]], ['Cormorant Garamond', 'cormorant-garamond', [600, 700]]];
fs.mkdirSync(path.join(www, 'fonts'));
let css = '';
for (const [family, pkg, weights] of FACES) for (const w of weights) {
  const file = `${pkg}-latin-${w}-normal.woff2`;
  fs.copyFileSync(path.join(here, 'node_modules', '@fontsource', pkg, 'files', file), path.join(www, 'fonts', file));
  css += `@font-face{font-family:'${family}';font-style:normal;font-weight:${w};font-display:swap;src:url(${file}) format('woff2')}\n`;
}
fs.writeFileSync(path.join(www, 'fonts', 'fonts.css'), css);
html = html.replace(GF, '<link rel="stylesheet" href="fonts/fonts.css">');
fs.writeFileSync(path.join(www, 'index.html'), html);

const copy = rel => fs.cpSync(path.join(three, rel), path.join(www, 'vendor', 'three', rel), { recursive: true });
['build/three.module.js', 'build/three.core.js', 'examples/jsm/postprocessing', 'examples/jsm/shaders', 'examples/jsm/environments', 'examples/jsm/utils', 'examples/jsm/loaders/GLTFLoader.js'].forEach(copy);
console.log('www/ ready (three.js', ver, 'and fonts bundled)');
