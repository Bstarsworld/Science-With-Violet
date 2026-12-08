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
      // the manifest lets the prerender step add <link rel="modulepreload"> for each page's 3D files,
      // so the browser downloads them alongside the page instead of after it
      manifest: !isSsrBuild,
      rolldownOptions: isSsrBuild ? {} : {
        output: {
          // the 3D engine gets its own file: it rarely changes, so returning visitors load it from cache
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[\/](react|react-dom|scheduler)[\/]/, priority: 2 },
              { name: 'engine-3d', test: /node_modules[\/](three|three-stdlib|@react-three|postprocessing|maath|troika|camera-controls|meshline|stats-gl|zustand|its-fine|suspend-react|react-use-measure|@monogrid|@use-gesture|tunnel-rat|hls\.js|detect-gpu|n8ao)/ },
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
