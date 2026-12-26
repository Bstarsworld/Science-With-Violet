// Violet reads the words on screen. Every sentence on the site was read once ahead of time in Violet's voice
// (scripts/read-aloud-collect.mjs + the OmniVoice batch), saved as /voice/read/<key>.m4a with a list in index.json.
// Text is cut into sentences the same way (utils/readKey.mjs), so a sentence finds its clip by key; a sentence
// with no clip (a number that changes, a brand new line) is skipped.
import { useSyncExternalStore } from 'react';
import { splitSentences, keyOf } from './readKey.mjs';
import { playUrls, stopUrls } from './voice';

const BASE = '/voice/read/';
let have: Set<string> | null = null, loading: Promise<Set<string>> | null = null;
function index(): Promise<Set<string>> {
  if (have) return Promise.resolve(have);
  loading ||= fetch(BASE + 'index.json').then((r) => (r.ok ? r.json() : [])).catch(() => []).then((l: string[]) => (have = new Set(l)));
  return loading;
}

/** read some text aloud; resolves false when none of it has Violet's voice yet */
export async function readText(text: string): Promise<boolean> {
  const keys = await index();
  // a numbered step reaches us as "1 Pour the glue into the bowl.": its clip is the sentence without the number
  const clip = (s: string) => [s, s.replace(/^\d+\s+(?=[A-Z])/, '')].map(keyOf).find((k) => keys.has(k));
  const urls = splitSentences(text.replace(/✓/g, ' ')).map(clip).filter(Boolean).map((k) => `${BASE}${k}.m4a`);
  if (!urls.length) return false;
  playUrls(urls);
  return true;
}
export const stopReading = () => stopUrls();

// ---- "Read to me" mode: tap any words and Violet reads them; pop-up messages are read by themselves
const KEY = 'swv-read-v1';
let on = typeof window !== 'undefined' && localStorage.getItem(KEY) === '1';
const subs = new Set<() => void>();
export const useReadMode = () => useSyncExternalStore((l) => { subs.add(l); return () => subs.delete(l); }, () => on, () => false);
export function setReadMode(v: boolean) {
  on = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* private mode */ }
  subs.forEach((l) => l()); if (v) void index(); else stopUrls();
}
export const readMode = () => on;

const TEXTY = 'p, li, h1, h2, h3, h4, h5, blockquote, figcaption, td, label, .toast-text, [data-read]';
if (typeof window !== 'undefined') {
  if (on) void index();
  // tap words (not buttons or links, which do their own thing) to hear them
  window.addEventListener('click', (e) => {
    if (!on) return;
    const t = e.target as HTMLElement | null;
    if (!t || t.closest('button, a, input, select, textarea, canvas, [data-noread]')) return;
    const el = t.closest(TEXTY) as HTMLElement | null;
    if (!el) return;
    void readText(el.innerText).then((ok) => { if (ok) { el.classList.add('reading'); setTimeout(() => el.classList.remove('reading'), 1200); } });
  }, true);
}
