// A tiny router with real addresses (/lab/, /videos/ ...) so every page can be found on Google.
import React, { useSyncExternalStore } from 'react';
import { EXPERIMENTS, hasSteps } from './data/videos';
import { SCIENCE_NODES } from './data/scienceData';

let ssrPath = '/';
export const setSsrPath = (p: string) => { ssrPath = p; };

const subs = new Set<() => void>();
const notify = () => subs.forEach((s) => s());
if (typeof window !== 'undefined') window.addEventListener('popstate', notify);

const norm = (p: string) => (p.endsWith('/') ? p : p + '/');
export function usePath() {
  return useSyncExternalStore(
    (cb) => { subs.add(cb); return () => subs.delete(cb); },
    () => norm(window.location.pathname),
    () => ssrPath,
  );
}

export function navigate(to: string) {
  if (typeof window === 'undefined') return;
  if (norm(window.location.pathname) === norm(to)) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  window.history.pushState(null, '', to);
  window.scrollTo(0, 0);
  notify();
}

export const Link: React.FC<React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }> = ({ to, onClick, children, ...rest }) => (
  <a
    href={to}
    onClick={(e) => {
      onClick?.(e);
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      navigate(to);
    }}
    {...rest}
  >
    {children}
  </a>
);

// every page, with its title and description (used by the page and by the prerender for Google)
export const SITE = 'https://sciencewithviolet.com';
export type Meta = { path: string; title: string; description: string; noindex?: boolean };

const STATIC: Meta[] = [
  { path: '/', title: 'Science with Violet | Fun Science Experiments, Games & Videos for Kids', description: 'Explore a magical 3D science world with Violet! Watch kids science experiment videos, mix potions in the lab, play science games, create your own scientist and try easy experiments at home.' },
  { path: '/play/', title: 'Space Explorers: Create Your Scientist & Play | Science with Violet', description: 'Create your own scientist and explore Violet’s Island in Space Explorers: collect science treasures, solve quests and restore Violet’s lab in a free 3D story adventure for kids.' },
  { path: '/galaxy/', title: 'Space Explorers with Violet: Free Space Game for Kids | Science with Violet', description: 'Become a Space Explorer with Violet! Fly your own rocket to the real planets, land on Mars and the Moon, take missions from Mission Control, find Orion’s Belt, rank up from Space Cadet to Space Legend and play with friends. Free, no ads, no sign-up.' },
  { path: '/my-lab/', title: 'Build Your Own Science Lab: Free Kids Building Game | Science with Violet', description: 'Buy a lot on a planet with Science Coins and build your own 3D science lab. Place microscopes, telescopes, robots and fish tanks, stack building blocks and decorate it your way. Free, no sign-up.' },
  { path: '/coloring/', title: 'Free Science Coloring Pages for Kids | Science with Violet', description: 'Color science pages online: a rocket, a volcano, a dinosaur, a potion lab, planets and a rainbow. Tap to fill, then save your picture to print. Free, no sign-up.' },
  { path: '/lab/', title: 'Potion Lab: Mix Chemicals & Discover Reactions | Science with Violet', description: 'Mix colorful potions in Violet’s 3D Potion Lab! Discover fizzing, foaming, glowing reactions, and watch out: the wrong mix goes KABOOM. A free chemistry game for kids.' },
  { path: '/games/', title: 'Free Science Games for Kids | Science with Violet', description: 'Free online science games for kids: sink or float, dino dig, space gravity, the human body, animal habitats and the Potion Lab.' },
  { path: '/videos/', title: 'Science Videos for Kids | Science with Violet Episodes', description: 'Watch every episode of Science with Violet: elephant toothpaste, Mentos geysers, slime, lava lamps, bottle rockets, clouds in a bottle and more kids science experiments.' },
  { path: '/experiments/', title: 'Easy Science Experiments for Kids to Do at Home | Science with Violet', description: 'Easy at-home science experiments for kids with materials, step-by-step instructions and the science explained, each with a video from Violet.' },
  { path: '/worlds/', title: 'Science Worlds for Kids: Space, Dinosaurs, Animals & More | Science with Violet', description: 'Explore six science worlds for kids: fun experiments, space, dinosaurs, animals, the human body and mystery quests, each with fun facts, a home experiment and a game.' },
  { path: '/grown-ups/', title: 'Science Resources for Parents & Teachers | Science with Violet', description: 'The best science websites for kids, where to buy science kits, and science museums to visit in Los Angeles and across the USA, picked for parents and teachers.' },
  { path: '/online-safety/', title: 'Online Play Safety Guide for Parents | Science with Violet', description: 'How Planet Violet Online keeps kids safe: no typed chat, preset phrases only, no personal information, friend codes, friends-only mode, report and block, time limits and parent controls.' },
  { path: '/privacy/', title: 'Privacy Policy | Science with Violet', description: 'What Science with Violet collects (almost nothing), how optional online play works under COPPA, how long we keep data, and how parents can review or delete it.' },
  { path: '/terms/', title: 'Terms of Use & Community Rules | Science with Violet', description: 'The rules for Planet Violet Online: be kind, only add friends you know, keep secrets secret, play fair, and report anything that feels wrong. Plus the terms for parents.' },
  { path: '/about/', title: 'About Science with Violet | A Science Show for Kids', description: 'Science with Violet is a science show for kids hosted by Violet, a young scientist in Los Angeles, doing real experiments and science field trips.' },
];

export const ROUTES: Meta[] = [
  ...STATIC,
  ...EXPERIMENTS.filter((e) => e.category !== 'show').map((e) => ({
    path: `/experiments/${e.slug}/`,
    title: hasSteps(e) ? `${e.title} Experiment for Kids: Easy Steps & Video | Science with Violet` : `${e.title} | Science with Violet`,
    description: hasSteps(e) ? `${e.blurb} Watch Violet do it, then try it at home: materials, ${e.steps!.length} easy steps and the science explained.` : e.blurb,
  })),
  ...SCIENCE_NODES.map((n) => ({
    path: `/worlds/${n.id}/`,
    title: `${titleCase(n.title)} for Kids | Science with Violet`,
    description: `${n.description} Fun facts, a home experiment and games.`.slice(0, 300),
  })),
];

function titleCase(s: string) { return s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()); }
export const metaFor = (path: string): Meta => ROUTES.find((r) => r.path === path) || { path, title: 'Lost in Space | Science with Violet', description: 'This page floated away. Head back to Planet Violet!', noindex: true };
