// Bring Violet's read-aloud clips into the site: out/<key>.ogg (from the OmniVoice batch) -> public/voice/read/<key>.m4a
// plus public/voice/read/index.json (the keys that exist). A clip whose words didn't come out right (Whisper check
// below 0.9) is left out, so that sentence is simply skipped instead of read wrong.
// A batch only ADDS clips: the ones already on the site stay. Clips for sentences that are gone from the site are
// only listed; add --prune to delete them.
// Usage: node scripts/read-aloud-import.mjs <folder with out/ and scores.jsonl> [--prune]
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const src = process.argv[2]; if (!src || src.startsWith('--')) { console.error('usage: node scripts/read-aloud-import.mjs <batch folder> [--prune]'); process.exit(1); }
const prune = process.argv.includes('--prune');
const want = new Set(JSON.parse(fs.readFileSync('recording/read-aloud/sentences.json', 'utf8')).map((x) => x.k));
const scores = new Map(fs.readFileSync(path.join(src, 'scores.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).map((s) => [s.k, s]));
const dst = 'public/voice/read'; fs.mkdirSync(dst, { recursive: true });
const have = () => fs.readdirSync(dst).filter((f) => f.endsWith('.m4a')).map((f) => f.slice(0, -4));
const before = new Set(have()), low = [];
let added = 0, unscored = 0;
for (const f of fs.readdirSync(path.join(src, 'out')).filter((x) => x.endsWith('.ogg'))) {
  const k = f.slice(0, -4); if (!want.has(k) || before.has(k)) continue;
  const s = scores.get(k); if (!s) { unscored++; continue; }
  if (s.words < 0.9) { low.push(s); continue; }
  // written under another name first, so a conversion that fails half way never counts as a finished clip
  const to = path.join(dst, `${k}.m4a`), tmp = path.join(dst, `${k}.part`);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', path.join(src, 'out', f), '-ac', '1', '-ar', '24000', '-c:a', 'aac', '-b:a', '40k', '-movflags', '+faststart', '-f', 'ipod', tmp]);
  fs.renameSync(tmp, to); added++;
}
const gone = have().filter((k) => !want.has(k));
if (prune) for (const k of gone) fs.unlinkSync(path.join(dst, `${k}.m4a`));
const all = have().sort();
fs.writeFileSync(path.join(dst, 'index.json'), JSON.stringify(all));
fs.writeFileSync('recording/read-aloud/low-scores.json', JSON.stringify(low, null, 1));
const read = new Set(all);
console.log(`${added} clips added, ${all.length} in ${dst} (${before.size} before)`);
console.log(`${low.length} left out (words below 0.9)${unscored ? `, ${unscored} left out (never checked)` : ''}, ${[...want].filter((k) => !read.has(k)).length} sentences still have no clip`);
if (gone.length) console.log(`${gone.length} clips are for sentences no longer on the site${prune ? ': deleted' : ' (kept; --prune deletes them)'}`);
