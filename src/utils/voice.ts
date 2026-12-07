// Violet's real recorded voice lines. Drop a recording into src/assets/voice/ named after the line id
// (for example found-2.mp3 or kaboom.m4a) and the game plays it. A line that isn't recorded yet is skipped.
// say('found') picks a random take from found-1, found-2, found-3...
import { getProgress } from '../store/progress';
import { bgMusic } from './audio';

const files = import.meta.glob('../assets/voice/*.{mp3,m4a,wav,ogg,webm}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const urls: Record<string, string> = {};
for (const [path, url] of Object.entries(files)) urls[path.split('/').pop()!.replace(/\.\w+$/, '')] = url;

let current: HTMLAudioElement | null = null;
let lastAt = 0;
let lastPick = '';
let musicVol: number | null = null;

export const hasVoice = (id: string) => Object.keys(urls).some((k) => k === id || k.startsWith(id + '-'));

/** Play one of Violet's lines. Returns true if a recording exists. `polite` lines don't cut off one that's playing. */
export function say(id: string, opts: { polite?: boolean; delay?: number } = {}): boolean {
  if (typeof window === 'undefined' || !getProgress().sound) return false;
  const takes = Object.keys(urls).filter((k) => k === id || (k.startsWith(id + '-') && /^\d+$/.test(k.slice(id.length + 1))));
  if (!takes.length) return false;
  if (opts.polite && current && !current.paused && performance.now() - lastAt < 4000) return true;
  const pool = takes.length > 1 ? takes.filter((t) => t !== lastPick) : takes;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  lastPick = pick;
  const play = () => {
    try {
      current?.pause();
      const a = new Audio(urls[pick]);
      a.volume = 1;
      current = a; lastAt = performance.now();
      if (musicVol === null) musicVol = bgMusic.getVolume();
      const vol = musicVol;
      bgMusic.setVolume(Math.min(vol, 0.12)); // duck the music under Violet
      const restore = () => { if (current === a) { bgMusic.setVolume(vol); musicVol = null; } };
      a.onended = restore; a.onpause = restore;
      a.play().catch(restore);
    } catch { /* ignore */ }
  };
  if (opts.delay) setTimeout(play, opts.delay); else play();
  return true;
}
