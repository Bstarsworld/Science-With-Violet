import { createRoot } from 'react-dom/client';
import App from './App';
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
addEventListener('load', () => idle(() => Object.values(SCENES).forEach((f, i) => setTimeout(() => f().catch(() => {}), i * 400)), { timeout: 4000 }));

// The page arrives already rendered (for search engines); React then takes it over.
createRoot(document.getElementById('root')!).render(<App />);
