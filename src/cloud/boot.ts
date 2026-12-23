// Must be the first import in main.tsx: swaps players before any part of the game reads its saves.
import { applySwap, readMeta } from './slots';
try {
  applySwap(window.localStorage);
  // if someone switches player in another tab (or this page comes back from the browser's memory), start over with the right one
  const me = readMeta(localStorage).player, check = () => { if (readMeta(localStorage).player !== me) location.reload(); };
  addEventListener('storage', check);
  addEventListener('pageshow', (e) => { if (e.persisted) check(); });
} catch { /* private mode: play without saving */ }
