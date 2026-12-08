import React, { Suspense, lazy, useEffect } from 'react';
const Portrait = import.meta.env.DEV ? lazy(() => import('./three/Portrait')) : null;
const Lineup = import.meta.env.DEV ? lazy(() => import('./three/Lineup')) : null;
import { usePath, metaFor, SITE } from './router';
import { Nav, Footer, Toasts } from './ui';
import Home from './pages/Home';
import { VideosPage, ExperimentsPage, ExperimentPage } from './pages/Videos';
import { WorldsPage, WorldPage } from './pages/Worlds';
import { GrownUpsPage, AboutPage, NotFound } from './pages/Info';
import { GamesPage } from './pages/Games';

import PlayPage from './pages/Play';
import LabPage from './pages/Lab';
import GalaxyPage from './pages/Galaxy';
import ColoringPage from './pages/Coloring';
import MyLabPage from './pages/MyLab';
import { MissionHost } from './components/Missions';
import { Rewards } from './components/Rewards';

function Page({ path }: { path: string }) {
  if (Lineup && path === '/__lineup/') return <Suspense fallback={null}><Lineup /></Suspense>;
  if (Portrait && path === '/__violet/') return <Suspense fallback={null}><Portrait /></Suspense>;
  if (path === '/') return <Home />;
  if (path === '/play/') return <PlayPage />;
  if (path === '/lab/') return <LabPage />;
  if (path === '/galaxy/') return <GalaxyPage />;
  if (path === '/coloring/') return <ColoringPage />;
  if (path === '/my-lab/') return <MyLabPage />;
  if (path === '/games/') return <GamesPage />;
  if (path === '/videos/') return <VideosPage />;
  if (path === '/experiments/') return <ExperimentsPage />;
  if (path.startsWith('/experiments/')) return <ExperimentPage slug={path.split('/')[2]} />;
  if (path === '/worlds/') return <WorldsPage />;
  if (path.startsWith('/worlds/')) return <WorldPage id={path.split('/')[2]} />;
  if (path === '/grown-ups/') return <GrownUpsPage />;
  if (path === '/about/') return <AboutPage />;
  return <NotFound />;
}

export default function App() {
  const path = usePath();
  useEffect(() => {
    const m = metaFor(path);
    document.title = m.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', m.description);
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', SITE + path);
  }, [path]);
  const fullBleed = path === '/play/' || path === '/lab/' || path === '/galaxy/';
  return (
    <>
      <div className="sky" aria-hidden />
      <Nav />
      <main key={path}>
        <Page path={path} />
      </main>
      {!fullBleed && <Footer />}
      <Toasts />
      <Rewards />
      <MissionHost />
    </>
  );
}
