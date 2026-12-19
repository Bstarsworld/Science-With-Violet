import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(({ isSsrBuild }) => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      // old browsers too: smart-TV browsers (Chromium 69+ on 2019-2021 TVs), older iPads and cheap tablets.
      // (the 3D needs WebGL 2: Chrome 56+, Safari 15+; the rest of the site works further back)
      target: isSsrBuild ? 'node20' : ['es2017', 'chrome69', 'safari13', 'firefox68', 'edge79'],
      cssTarget: ['chrome69', 'safari13', 'firefox68'],
      // the manifest lets the prerender step add <link rel="modulepreload"> for each page's 3D files,
      // so the browser downloads them alongside the page instead of after it
      manifest: !isSsrBuild,
      rolldownOptions: isSsrBuild ? {} : {
        output: {
          // the 3D engine gets its own file: it rarely changes, so returning visitors load it from cache
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[\/](react|react-dom|scheduler)[\/]/, priority: 2 },
              { name: 'engine-3d', test: /node_modules[\/](three|three-stdlib|@react-three[\/](fiber|drei)|maath|troika|camera-controls|meshline|stats-gl|zustand|its-fine|suspend-react|react-use-measure|@monogrid|@use-gesture|tunnel-rat|hls\.js|detect-gpu)/ },
            ],
          },
        },
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
