import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The embed build: the app as one script that defines WowFlutter.mount(element), for a page on another
// site. Run it with `npm run build:embed`. The standalone page is built by the default config.
//
//   dist/embed/wow-flutter.js      the app
//   dist/embed/python/wf_core.py   fetched by the app at run time, from next to the script
//   dist/embed/embed-test.html     a host page with its own styles and clashing names, for checking the embed
//   dist/embed/wow-flutter.md      a page for a Jekyll "Just the Docs" site that mounts the app

const here = dirname(fileURLToPath(import.meta.url));
const OUT = 'dist/embed';
const COPIES = [
  ['public/python/wf_core.py', 'python/wf_core.py'],
  ['src/embed-test.html', 'embed-test.html'],
  ['src/embed.md', 'wow-flutter.md'],
];

function copyEmbedFiles() {
  return {
    name: 'copy-embed-files',
    closeBundle() {
      for (const [from, to] of COPIES) {
        const target = resolve(here, OUT, to);
        mkdirSync(dirname(target), { recursive: true });
        copyFileSync(resolve(here, from), target);
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), copyEmbedFiles()],
  // Only python/wf_core.py is needed from public/, and it is copied above.
  publicDir: false,
  // A library build leaves process.env.NODE_ENV alone; React needs it fixed to get its production build.
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    outDir: OUT,
    emptyOutDir: true,
    lib: {
      entry: resolve(here, 'src/embed.jsx'),
      name: 'WowFlutter',
      formats: ['iife'],
      fileName: () => 'wow-flutter.js',
    },
  },
});
