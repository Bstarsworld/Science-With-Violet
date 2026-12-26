// Collect every sentence a kid can see (from the built JS bundles) for Violet's read-aloud voice.
// Usage: npm run build && node scripts/read-aloud-collect.mjs
//   -> recording/read-aloud/sentences.json  every sentence on the site
//   -> recording/read-aloud/missing.json    the ones with no clip yet = the next recording batch ({k, t, say?};
//      `say` is how it's spoken when that differs from how it's written: "464 °C" -> "464 degrees Celsius")
import fs from 'node:fs'; import path from 'node:path';
import { splitSentences, keyOf } from '../src/utils/readKey.mjs';
import { sayText } from './read-aloud-say.mjs';
const { parseAst } = await import('rolldown/parseAst');

const have = new Set(JSON.parse(fs.readFileSync('public/voice/read/index.json', 'utf8')));
const GAP = '\uE000'; // stands for a value that changes (a name, a number): a sentence with one can't be recorded ahead
// drawings (icon paths) and codes that happen to look like a sentence
const junk = (s) => /^\d+px |sans-serif/.test(s) || /\. \.|^\W*\.|[a-z][!?.][A-Z]|@/.test(s) || /^["“(]?M\s?-?\d*\.?\d+[\s,-]/.test(s) || /[a-z]\(\)|_[a-z]|[a-z]_/i.test(s) || !/[a-z]{3}/i.test(s);
const ICON = '\uE001'; // a little picture: fine around a sentence, but "tap 🎒 to open" can't be read without it
const each = (s, f) => { for (const x of splitSentences(s)) if (!junk(x)) f(x); };

// strings inside the sign-in library (Supabase) are messages for programmers, not kids
const lib = new Set();
const litWalk = (n, f) => {
  if (!n || typeof n !== 'object') return;
  if (Array.isArray(n)) { for (const x of n) litWalk(x, f); return; }
  if (n.type === 'Literal' && typeof n.value === 'string') f(n.value);
  else if (n.type === 'TemplateElement') f(n.value?.cooked ?? '');
  for (const k in n) { const v = n[k]; if (v && typeof v === 'object') litWalk(v, f); }
};
const libDir = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? libDir(path.join(d, e.name)) : /\.(m?js)$/.test(e.name) && !/\.min\.|umd/.test(e.name) ? [path.join(d, e.name)] : []));
for (const f of fs.readdirSync('node_modules/@supabase').flatMap((p) => { const d = `node_modules/@supabase/${p}/dist`; return fs.existsSync(d) ? libDir(d) : []; })) {
  try { litWalk(parseAst(fs.readFileSync(f, 'utf8')), (v) => each(v, (x) => lib.add(keyOf(x)))); } catch { /* not a plain module */ }
}

// Text as it appears on screen: "Hi <b>there</b> friend" is one sentence, `a ? 'x' : 'y'` is two possible ones.
const INLINE = new Set(['b', 'strong', 'em', 'i', 'span', 'a', 'small', 'u', 'sup', 'sub', 'mark']);
const cross = (lists) => lists.reduce((acc, l) => (acc.length * l.length > 24 ? acc.map((a) => a + GAP) : acc.flatMap((a) => l.map((b) => a + b))), ['']);
function texts(n) {
  if (!n) return [''];
  switch (n.type) {
    case 'Literal': return [typeof n.value === 'string' || typeof n.value === 'number' ? String(n.value) : ''];
    case 'TemplateLiteral': return cross(n.quasis.flatMap((q, i) => [[q.value.cooked ?? ''], ...(i < n.expressions.length ? [texts(n.expressions[i])] : [])]));
    case 'BinaryExpression': return n.operator === '+' ? cross([texts(n.left), texts(n.right)]) : [GAP];
    case 'ConditionalExpression': return [...texts(n.consequent), ...texts(n.alternate)];
    case 'LogicalExpression': return n.operator === '&&' ? ['', ...texts(n.right)] : [GAP, ...texts(n.right)];
    case 'ArrayExpression': return cross(n.elements.map(texts));
    case 'ParenthesizedExpression': return texts(n.expression);
    case 'CallExpression': {
      const [tag, props] = n.arguments;
      if (props?.type !== 'ObjectExpression') return [GAP];
      const name = tag?.type === 'Literal' ? tag.value : tag?.type === 'TemplateLiteral' && !tag.expressions.length ? tag.quasis[0].value.cooked : null;
      const prop = (k) => props.properties.find((p) => (p.key?.name ?? p.key?.value) === k)?.value;
      if (name && !INLINE.has(name)) return ['. ']; // a box or a new line: the sentence ends there
      if (prop('children')) return texts(prop('children')); // bold words, links
      return name || prop('size') || prop('className') ? [ICON] : [GAP];
    }
    default: return [GAP];
  }
}
const whole = new Map(), pieces = new Map(), cut = new Set();
const seen = (s) => each(s.replace(/(^|[.!?…])\s*\uE001/g, '$1 ').replace(/\uE001\s*($|(?=[.!?…]))/g, ''), (x) => { const k = keyOf(x); if (k && !x.includes(GAP) && !x.includes(ICON) && !lib.has(k) && !whole.has(k)) whole.set(k, x); });
const joined = (n) => {
  const parts = n.type === 'ArrayExpression' ? n.elements : n.type === 'TemplateLiteral' ? n.quasis : null;
  for (const t of texts(n)) {
    seen(t.replaceAll(GAP, ` ${GAP} `));
    // pieces next to a changing value are only part of a sentence: no point recording them
    if (parts && t.includes(GAP)) for (const s of t.split(/(?<=[.!?…])\s+/)) if (s.includes(GAP)) for (const p of s.split(GAP)) each(p, (x) => { if (!/[.!?…]$/.test(x)) cut.add(keyOf(x)); });
  }
};
const walk = (n) => {
  if (!n || typeof n !== 'object') return;
  if (Array.isArray(n)) { for (const x of n) walk(x); return; }
  if (n.type === 'Literal' && typeof n.value === 'string') each(n.value, (x) => { const k = keyOf(x); if (k && !lib.has(k) && !pieces.has(k)) pieces.set(k, x); });
  else if (n.type === 'TemplateElement') each(n.value?.cooked ?? '', (x) => { const k = keyOf(x); if (k && !lib.has(k) && !pieces.has(k)) pieces.set(k, x); });
  if (n.type === 'TemplateLiteral' || (n.type === 'BinaryExpression' && n.operator === '+')) joined(n);
  if (n.type === 'Property' && (n.key?.name ?? n.key?.value) === 'children') joined(n.value);
  for (const k in n) { const v = n[k]; if (v && typeof v === 'object') walk(v); }
};
// skip library chunks (three.js, React, confetti): their strings are messages for programmers, not kids
const files = fs.readdirSync('dist/assets').filter((f) => f.endsWith('.js') && !/^(engine-3d|react|confetti|rolldown-runtime|FxImpl)/.test(f)).map((f) => path.join('dist/assets', f));
for (const f of files) walk(parseAst(fs.readFileSync(f, 'utf8')));

// (a step's number, stuck to the front of it here, is taken off: the site looks for the sentence without it)
// The finished pages: lines whose numbers and names are filled in at build time ("Collect 4 geodes, then answer: ...")
const plain = (h) => h.replace(/<!--.*?-->/g, '').replace(/<\/?(b|strong|em|i|span|a|small|u|sup|sub|mark)\b[^>]*>/g, '').replace(/<[^>]+>/g, '. ')
  .replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const pages = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? pages(path.join(d, e.name)) : e.name === 'index.html' ? [path.join(d, e.name)] : []));
const shown = new Map();
for (const f of pages('dist')) {
  const h = fs.readFileSync(f, 'utf8').replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, '');
  for (const m of h.matchAll(/<(p|li|h[1-5]|blockquote|figcaption|td|label)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
    each(plain(m[2]).replace(/(^|\. )\d+(?=[A-Z][a-z]|A )/g, '$1'), (x) => { const k = keyOf(x); if (k && !shown.has(k)) shown.set(k, x); });
  }
}

const out = new Map([...shown, ...whole]);
let dropped = 0;
for (const [k, t] of pieces) if (!out.has(k)) { if (cut.has(k) && !have.has(k)) dropped++; else out.set(k, t); }
fs.mkdirSync('recording/read-aloud', { recursive: true });
const list = [...out].map(([k, t]) => ({ k, t })).sort((a, b) => a.k.localeCompare(b.k));
const missing = list.filter((x) => !have.has(x.k)).map((x) => { const say = sayText(x.t); return say === x.t ? x : { ...x, say }; });
fs.writeFileSync('recording/read-aloud/sentences.json', JSON.stringify(list, null, 0));
fs.writeFileSync('recording/read-aloud/missing.json', JSON.stringify(missing, null, 0));
console.log(`${list.length} sentences on the site, ${missing.length} with no clip yet (${missing.reduce((a, x) => a + x.t.length, 0)} characters)`);
console.log(`skipped: ${lib.size} library messages, ${dropped} half-sentences around a changing name or number`);
