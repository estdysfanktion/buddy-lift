#!/usr/bin/env node
// Compiles public/src into the one script the page loads: public/dist/app.js.
// Vercel runs this on every deploy. Run it by hand after editing public/src.
//
// The source files share one global scope and have no imports, so they are
// joined in load order instead of bundled as modules.

import fs from 'node:fs';
import { build } from 'esbuild';

const src = new URL('../public/src/', import.meta.url);
const files = [
  'syncClient.js', 'data.jsx', 'chrome.jsx', 'home.jsx', 'workout.jsx',
  'overlays.jsx', 'settings.jsx', 'tweaks.jsx', 'app.jsx',
];

const unlisted = fs.readdirSync(src).filter(f => !files.includes(f));
if (unlisted.length) throw new Error(`Add to the file list in scripts/build.mjs: ${unlisted.join(', ')}`);

await build({
  stdin: {
    contents: files.map(f => fs.readFileSync(new URL(f, src), 'utf8')).join('\n'),
    loader: 'jsx',
  },
  outfile: 'public/dist/app.js',
  absWorkingDir: new URL('..', import.meta.url).pathname,
  format: 'iife',
  target: 'safari14',
  minify: true,
  logLevel: 'info',
});
