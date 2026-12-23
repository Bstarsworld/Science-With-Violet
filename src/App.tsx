import React, { Suspense, lazy, useEffect, useState } from 'react';
const Portrait = import.meta.env.DEV ? lazy(() => import('./three/Portrait')) : null;
const Lineup = import.meta.env.DEV ? lazy(() => import('./three/Lineup')) : null;
import { usePath, metaFor, SITE } from './router';
import { Nav, Footer, Toasts } from './ui';
import { MODS, loadPage, pageKey } from './pages/registry';
import { MissionHost } from './components/Missions';
import { Rewards } from './components/Rewards';
import { OnlineHost } from './components/Online';
import { SocialHost } from './components/Social';
import { FamilyHost } from './components/Family';

function Page({ path }: { path: string }) {
  const k = pageKey(path);
  const m = MODS[k];
  const [, loaded] = useState(0);
  useEffect(() => { if (!m) loadPage(k).then(() => loaded((n) => n + 1)); }, [k, m]);
  if (Lineup && path === '/__lineup/') return <Suspense fallback={null}><Lineup /></Suspense>;
  if (Portrait && path === '/__violet/') return <Suspense fallback={null}><Portrait /></Suspense>;
  if (!m) return <div className="min-h-[70vh] grid place-items-center"><div className="text-6xl animate-bounce">🚀</div></div>;
  if (path === '/') return <m.default />;
  if (path === '/play/' || path === '/lab/' || path === '/galaxy/' || path === '/coloring/' || path === '/my-lab/') return <m.default />;
  if (path === '/games/') return <m.GamesPage />;
  if (path === '/videos/') return <m.VideosPage />;
  if (path === '/experiments/') return <m.ExperimentsPage />;
  if (path.startsWith('/experiments/')) return <m.ExperimentPage slug={path.split('/')[2]} />;
  if (path === '/worlds/') return <m.WorldsPage />;
  if (path.startsWith('/worlds/')) return <m.WorldPage id={path.split('/')[2]} />;
  if (path === '/grown-ups/') return <m.GrownUpsPage />;
  if (path === '/about/') return <m.AboutPage />;
  if (path === '/online-safety/') return <m.OnlineSafetyPage />;
  if (path === '/privacy/') return <m.PrivacyPage />;
  if (path === '/terms/') return <m.TermsPage />;
  return <m.NotFound />;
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
      <OnlineHost />
      <SocialHost />
      <FamilyHost />
    </>
  );
}
