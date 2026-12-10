import { renderToString } from 'react-dom/server';
import App from './App';
import { MODS, PAGE_FILE, pageKey } from './pages/registry';
import * as Home from './pages/Home';
import * as Play from './pages/Play';
import * as Lab from './pages/Lab';
import * as Galaxy from './pages/Galaxy';
import * as Coloring from './pages/Coloring';
import * as MyLab from './pages/MyLab';
import * as Games from './pages/Games';
import * as Videos from './pages/Videos';
import * as Worlds from './pages/Worlds';
import * as Info from './pages/Info';
import * as Legal from './pages/Legal';

// every page is ready up front on the server, so renderToString never waits
Object.assign(MODS, { home: Home, play: Play, lab: Lab, galaxy: Galaxy, coloring: Coloring, mylab: MyLab, games: Games, videos: Videos, worlds: Worlds, info: Info, legal: Legal });
export const pageFile = (path: string) => PAGE_FILE[pageKey(path)];
import { setSsrPath, ROUTES, metaFor, SITE } from './router';
import { jsonLd } from './seo';

export { ROUTES, metaFor, SITE, jsonLd };
export function render(path: string) {
  setSsrPath(path);
  return renderToString(<App />);
}
