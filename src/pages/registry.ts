// Each page's code is its own download, so Science Island doesn't wait for the Videos page, the legal pages, etc.
// The browser loads the current page's file before React starts (main.tsx), and the rest quietly when idle.
// The server build (prerender) fills MODS with every page up front, so pages still render to HTML for Google.
type Mod = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export const LOADERS = {
  home: () => import('./Home'),
  play: () => import('./Play'),
  lab: () => import('./Lab'),
  galaxy: () => import('./Galaxy'),
  coloring: () => import('./Coloring'),
  mylab: () => import('./MyLab'),
  games: () => import('./Games'),
  videos: () => import('./Videos'),
  worlds: () => import('./Worlds'),
  info: () => import('./Info'),
  legal: () => import('./Legal'),
} satisfies Record<string, () => Promise<Mod>>;
export type PageKey = keyof typeof LOADERS;

/** source file of each page (the prerender step uses it to add <link rel="modulepreload">) */
export const PAGE_FILE: Record<PageKey, string> = {
  home: 'src/pages/Home.tsx', play: 'src/pages/Play.tsx', lab: 'src/pages/Lab.tsx', galaxy: 'src/pages/Galaxy.tsx',
  coloring: 'src/pages/Coloring.tsx', mylab: 'src/pages/MyLab.tsx', games: 'src/pages/Games.tsx', videos: 'src/pages/Videos.tsx',
  worlds: 'src/pages/Worlds.tsx', info: 'src/pages/Info.tsx', legal: 'src/pages/Legal.tsx',
};

export const MODS: Partial<Record<PageKey, Mod>> = {};

export function pageKey(path: string): PageKey {
  if (path === '/') return 'home';
  if (path === '/play/') return 'play';
  if (path === '/lab/') return 'lab';
  if (path === '/galaxy/') return 'galaxy';
  if (path === '/coloring/') return 'coloring';
  if (path === '/my-lab/') return 'mylab';
  if (path === '/games/') return 'games';
  if (path === '/videos/' || path.startsWith('/experiments/')) return 'videos';
  if (path.startsWith('/worlds/')) return 'worlds';
  if (path === '/online-safety/' || path === '/privacy/' || path === '/terms/') return 'legal';
  return 'info'; // grown-ups, about, and the 404 page
}

const pending: Partial<Record<PageKey, Promise<Mod>>> = {};
export function loadPage(k: PageKey): Promise<Mod> {
  if (MODS[k]) return Promise.resolve(MODS[k]!);
  return (pending[k] ??= LOADERS[k]().then((m) => (MODS[k] = m)));
}
