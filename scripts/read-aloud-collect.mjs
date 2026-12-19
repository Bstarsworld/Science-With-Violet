// Collect every sentence a kid can see (from the built JS bundles and prerendered pages) for Violet's read-aloud voice.
// Usage: npm run build && node scripts/read-aloud-collect.mjs  -> recording/read-aloud/sentences.json
import fs from 'node:fs'; import path from 'node:path';
import { splitSentences, keyOf } from '../src/utils/readKey.mjs';
const out = new Map();
const add = (s) => { for (const x of splitSentences(s)) { const k = keyOf(x); if (k && !out.has(k)) out.set(k, x); } };
// skip library chunks (three.js, React, confetti): their strings are messages for programmers, not kids
const files = fs.readdirSync('dist/assets').filter((f) => f.endsWith('.js') && !/^(engine-3d|react|confetti|rolldown-runtime|FxImpl)/.test(f)).map((f) => path.join('dist/assets', f));
// a real parser (Vite's own, rolldown), so every string and template piece is found, however the bundle is minified
const { parseAst } = await import('rolldown/parseAst');
const walk = (n) => {
  if (!n || typeof n !== 'object') return;
  if (Array.isArray(n)) { for (const x of n) walk(x); return; }
  if (n.type === 'Literal' && typeof n.value === 'string') add(n.value);
  else if (n.type === 'TemplateElement') add(n.value?.cooked ?? n.value?.raw ?? '');
  for (const k in n) { const v = n[k]; if (v && typeof v === 'object') walk(v); }
};
for (const f of files) walk(parseAst(fs.readFileSync(f, 'utf8')));
fs.mkdirSync('recording/read-aloud', { recursive: true });
const list = [...out].map(([k, t]) => ({ k, t })).sort((a, b) => a.k.localeCompare(b.k));
fs.writeFileSync('recording/read-aloud/sentences.json', JSON.stringify(list, null, 0));
console.log(list.length, 'sentences,', list.reduce((a, x) => a + x.t.length, 0), 'characters');
