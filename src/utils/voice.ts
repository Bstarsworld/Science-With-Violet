// Violet's real recorded voice lines. Drop a recording into src/assets/voice/ named after the line id
// (for example found-2.mp3 or kaboom.m4a) and the game plays it. A line that isn't recorded yet is skipped.
// say('found') picks a random take from found-1, found-2, found-3...
//
// Lines play through Web Audio, not new Audio(): Safari (iPad, iPhone, Mac) blocks an <audio> that starts
// outside a tap, and almost every line starts a moment after one (landing, a find, a finished mission).
// A Web Audio context unlocked by the first tap can play at any time after that.
import { getProgress } from '../store/progress';
import { bgMusic } from './audio';

const files = import.meta.glob('../assets/voice/*.{mp3,m4a,wav,ogg,webm}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const urls: Record<string, string> = {};
for (const [path, url] of Object.entries(files)) urls[path.split('/').pop()!.replace(/\.\w+$/, '')] = url;

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
const buffers = new Map<string, Promise<AudioBuffer | null>>();
let current: { stop: () => void; playing: () => boolean } | null = null;
let lastAt = 0;
let lastPick = '';
let musicVol: number | null = null;

function getCtx(): AudioContext | null {
  if (ctx || typeof window === 'undefined') return ctx;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
    out = ctx.createGain();
    out.gain.value = 1;
    out.connect(ctx.destination);
  } catch { ctx = null; }
  return ctx;
}

// The first tap/click/key anywhere unlocks the voice (and a silent blip wakes iOS's audio).
if (typeof window !== 'undefined') {
  // iOS 17+: play even when the iPad's silent switch is on, like the music already does.
  try { const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (s) s.type = 'playback'; } catch { /* ignore */ }
  const unlock = () => {
    const c = getCtx();
    if (!c) return;
    if (c.state !== 'running') c.resume().catch(() => {});
    try {
      const b = c.createBuffer(1, 1, 22050);
      const s = c.createBufferSource();
      s.buffer = b; s.connect(c.destination); s.start(0);
    } catch { /* ignore */ }
    if (c.state === 'running') ['pointerdown', 'touchend', 'keydown', 'click'].forEach((e) => window.removeEventListener(e, unlock, true));
  };
  ['pointerdown', 'touchend', 'keydown', 'click'].forEach((e) => window.addEventListener(e, unlock, true));
}

function load(take: string): Promise<AudioBuffer | null> {
  let p = buffers.get(take);
  if (!p) {
    const c = getCtx();
    p = !c ? Promise.resolve(null) : fetch(urls[take])
      .then((r) => r.arrayBuffer())
      .then((data) => new Promise<AudioBuffer | null>((res) => {
        // callback form: older Safari has no promise version of decodeAudioData
        try { c.decodeAudioData(data, (b) => res(b), () => res(null)); } catch { res(null); }
      }))
      .catch(() => null);
    p.then((b) => { if (!b) buffers.delete(take); });
    buffers.set(take, p);
  }
  return p;
}

export const hasVoice = (id: string) => Object.keys(urls).some((k) => k === id || k.startsWith(id + '-'));

function duck() {
  if (musicVol === null) musicVol = bgMusic.getVolume();
  bgMusic.setVolume(Math.min(musicVol, 0.12)); // duck the music under Violet
}
function unduck() {
  if (musicVol !== null) { bgMusic.setVolume(musicVol); musicVol = null; }
}

/** <audio> fallback for browsers without Web Audio. */
function playElement(take: string) {
  try {
    const a = new Audio(urls[take]);
    let done = false;
    const me = { stop: () => { done = true; a.pause(); }, playing: () => !done && !a.paused };
    const end = () => { done = true; if (current === me) { current = null; unduck(); } };
    a.onended = end;
    current = me; lastAt = performance.now(); duck();
    a.play().catch(end);
  } catch { /* ignore */ }
}

async function playTake(take: string) {
  const c = getCtx();
  if (!c || !out) { playElement(take); return; }
  if (c.state !== 'running') c.resume().catch(() => {});
  const buf = await load(take);
  if (!buf) { playElement(take); return; }
  try {
    current?.stop();
    const src = c.createBufferSource();
    src.buffer = buf;
    src.connect(out);
    let done = false;
    const me = { stop: () => { if (!done) { done = true; try { src.stop(); } catch { /* ignore */ } } }, playing: () => !done };
    src.onended = () => { done = true; if (current === me) { current = null; unduck(); } };
    current = me; lastAt = performance.now(); duck();
    src.start();
  } catch { unduck(); }
}

/** Play one of Violet's lines. Returns true if a recording exists. `polite` lines don't cut off one that's playing. */
export function say(id: string, opts: { polite?: boolean; delay?: number } = {}): boolean {
  if (typeof window === 'undefined' || !getProgress().sound) return false;
  const takes = Object.keys(urls).filter((k) => k === id || (k.startsWith(id + '-') && /^\d+$/.test(k.slice(id.length + 1))));
  if (!takes.length) return false;
  if (opts.polite && current?.playing() && performance.now() - lastAt < 4000) return true;
  const pool = takes.length > 1 ? takes.filter((t) => t !== lastPick) : takes;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  lastPick = pick;
  load(pick); // start fetching now, so a delayed line is ready on time
  if (opts.delay) setTimeout(() => { void playTake(pick); }, opts.delay); else void playTake(pick);
  return true;
}

// ---- a list of clips played one after another (Violet reading the words on screen)
let queueId = 0;
const urlBufs = new Map<string, Promise<AudioBuffer | null>>();
function loadUrl(url: string): Promise<AudioBuffer | null> {
  let p = urlBufs.get(url);
  if (!p) {
    const c = getCtx();
    p = !c ? Promise.resolve(null) : fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('missing'))))
      .then((data) => new Promise<AudioBuffer | null>((res) => { try { c.decodeAudioData(data, (b) => res(b), () => res(null)); } catch { res(null); } }))
      .catch(() => null);
    p.then((b) => { if (!b) urlBufs.delete(url); });
    urlBufs.set(url, p);
    if (urlBufs.size > 60) urlBufs.delete(urlBufs.keys().next().value as string);
  }
  return p;
}
export function stopUrls() { queueId++; current?.stop(); }
/** play clips in order, with a short breath between sentences; a new call stops the old list */
export async function playUrls(list: string[]) {
  const id = ++queueId; current?.stop();
  const c = getCtx(); if (!c || !out) return;
  if (c.state !== 'running') c.resume().catch(() => {});
  list.slice(0, 3).forEach((u) => void loadUrl(u));
  for (let i = 0; i < list.length; i++) {
    if (i + 2 < list.length) void loadUrl(list[i + 2]);
    const buf = await loadUrl(list[i]);
    if (id !== queueId) return;
    if (!buf) continue;
    await new Promise<void>((res) => {
      try {
        const src = c.createBufferSource(); src.buffer = buf; src.connect(out!);
        let done = false;
        const me = { stop: () => { if (!done) { done = true; try { src.stop(); } catch { /* ignore */ } res(); } }, playing: () => !done };
        src.onended = () => { done = true; if (current === me) current = null; res(); };
        current = me; lastAt = performance.now(); duck(); src.start();
      } catch { res(); }
    });
    if (id !== queueId) return;
    await new Promise((r) => setTimeout(r, 280));
  }
  if (id === queueId) unduck();
}
