import './cloud/boot'; // first: swaps players before anything reads the saves
import { createRoot } from 'react-dom/client';
import App from './App';
import { LOADERS, loadPage, pageKey } from './pages/registry';
// fonts are served from this site (no render-blocking trip to Google, and no third-party request on a kids' site)
import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/titan-one/400.css';
import './index.css';

// Start the page's 3D scene right away (its files are already downloading thanks to modulepreload),
// then quietly fetch the other scenes once the page is idle so moving around the site feels instant.
const SCENES: Record<string, () => Promise<unknown>> = {
  '/': () => import('./three/HeroScene'),
  '/play/': () => import('./three/Island'),
  '/lab/': () => import('./three/LabScene'),
  '/galaxy/': () => import('./three/Galaxy'),
  '/my-lab/': () => import('./three/LabBuilder'),
};
SCENES[location.pathname]?.();
const idle = (window as any).requestIdleCallback || ((f: () => void) => setTimeout(f, 2500));
const EXTRA = [() => import('./three/Expedition'), () => import('./three/Race')]; // team missions + races open from the galaxy
addEventListener('load', () => idle(() => [...Object.values(LOADERS), ...Object.values(SCENES), ...EXTRA].forEach((f, i) => setTimeout(() => f().catch(() => {}), i * 250)), { timeout: 4000 }));

// The page arrives already rendered (for search engines); React takes it over once this page's code is here.
const start = () => createRoot(document.getElementById('root')!).render(<App />);
loadPage(pageKey(location.pathname)).then(start, start);

// keep the game's code on the device for instant return visits (see public/sw.js)
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
