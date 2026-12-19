// Bring Violet's read-aloud clips into the site: out/<key>.ogg (from the OmniVoice batch) -> public/voice/read/<key>.m4a
// plus public/voice/read/index.json (the keys that exist). A clip whose words didn't come out right (Whisper check
// below 0.9) is left out, so that sentence is simply skipped instead of read wrong.
// Usage: node scripts/read-aloud-import.mjs <folder with out/ and scores.jsonl>
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const src = process.argv[2]; if (!src) { console.error('usage: node scripts/read-aloud-import.mjs <batch folder>'); process.exit(1); }
const want = new Set(JSON.parse(fs.readFileSync('recording/read-aloud/sentences.json', 'utf8')).map((x) => x.k));
const scores = new Map(fs.readFileSync(path.join(src, 'scores.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).map((s) => [s.k, s]));
const dst = 'public/voice/read'; fs.mkdirSync(dst, { recursive: true });
const keep = [], low = [];
for (const f of fs.readdirSync(path.join(src, 'out'))) {
  const k = f.replace(/\.ogg$/, ''); if (!want.has(k)) continue;
  const s = scores.get(k); if (s && s.words < 0.9) { low.push(s); continue; }
  const to = path.join(dst, `${k}.m4a`);
  if (!fs.existsSync(to)) execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', path.join(src, 'out', f), '-ac', '1', '-ar', '24000', '-c:a', 'aac', '-b:a', '40k', '-movflags', '+faststart', to]);
  keep.push(k);
}
// clips for sentences that are gone from the site are removed
for (const f of fs.readdirSync(dst)) if (f.endsWith('.m4a') && !keep.includes(f.slice(0, -4))) fs.unlinkSync(path.join(dst, f));
fs.writeFileSync(path.join(dst, 'index.json'), JSON.stringify(keep.sort()));
fs.writeFileSync('recording/read-aloud/low-scores.json', JSON.stringify(low, null, 1));
console.log(`${keep.length} clips in ${dst}, ${low.length} left out (words below 0.9), ${want.size - keep.length - low.length} not read yet`);
