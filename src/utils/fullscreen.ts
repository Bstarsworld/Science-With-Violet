// Full-screen game mode. Two layers, so it works everywhere:
// 1) a page lock (html.game-full) that stops the page from scrolling, so a swipe on an iPad can't scroll you out of the game;
// 2) the browser's real full screen where it exists (desktop, Android, iPad). iPhone Safari has no full screen for pages, so there it's the lock only.
import { useSyncExternalStore } from 'react';

type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> | void };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
const doc = () => document as FsDoc;
const realFull = () => !!(doc().fullscreenElement || doc().webkitFullscreenElement);
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
let asked = false; // we asked the browser for real full screen

export const isFull = () => typeof document !== 'undefined' && document.documentElement.classList.contains('game-full');

export function setFull(on: boolean) {
  if (typeof document === 'undefined' || on === isFull()) return;
  const html = document.documentElement as FsEl;
  html.classList.toggle('game-full', on);
  window.scrollTo(0, 0);
  try {
    if (on) {
      const req = html.requestFullscreen ? html.requestFullscreen({ navigationUI: 'hide' }) : html.webkitRequestFullscreen?.();
      asked = !!(html.requestFullscreen || html.webkitRequestFullscreen);
      if (req && typeof (req as Promise<void>).catch === 'function') (req as Promise<void>).catch(() => { asked = false; });
    } else {
      asked = false;
      if (realFull()) { const ex = doc().exitFullscreen ? doc().exitFullscreen() : doc().webkitExitFullscreen?.(); if (ex && typeof (ex as Promise<void>).catch === 'function') (ex as Promise<void>).catch(() => {}); }
    }
  } catch { /* the lock alone still works */ }
  emit();
}

// iPad Safari leaves full screen on any swipe the page doesn't keep for itself, so steering with the joystick or
// holding Boost/Jump near the bottom kept throwing kids out. While the game is full screen, the page keeps every
// touch drag (except inside a scrolling list or window), and the joystick and hold buttons keep their touches.
const scrolls = (t: EventTarget | null) => {
  for (let el = t instanceof Element ? t : null; el && el !== document.body; el = el.parentElement) {
    if (el.closest('[data-hold]')) return false;
    const s = getComputedStyle(el);
    if (/(auto|scroll)/.test(s.overflowY + s.overflowX) && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) return true;
  }
  return false;
};
if (typeof document !== 'undefined') {
  document.addEventListener('touchmove', (e) => { if (isFull() && e.cancelable && !scrolls(e.target)) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchstart', (e) => { if (isFull() && e.cancelable && e.target instanceof Element && e.target.closest('[data-hold]')) e.preventDefault(); }, { passive: false });
}

// pressing Esc (or the browser's own exit) also leaves game full-screen mode
if (typeof document !== 'undefined') {
  const onChange = () => { if (!realFull() && asked) { asked = false; document.documentElement.classList.remove('game-full'); emit(); } };
  document.addEventListener('fullscreenchange', onChange);
  document.addEventListener('webkitfullscreenchange', onChange);
}

export const useFull = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, isFull, () => false);
