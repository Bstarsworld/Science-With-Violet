// Shared by the site and the read-aloud scripts: how text is cut into sentences and how each sentence gets its key.
/** a sentence worth reading aloud: words a kid reads, not code, URLs, colors or CSS */
export function isReadable(s) {
  if (s.length < 12 || s.length > 260) return false;
  if (/[<>{}=;|\\]|https?:|\.(js|tsx?|png|jpe?g|svg|mp3|m4a|wav|json|css)\b|#[0-9a-f]{3,6}\b|[a-z][A-Z][a-z]|\b(px|rem|rgba?|var|const|function|return|null|undefined)\b|--|__/.test(s)) return false;
  const words = s.match(/[A-Za-z’']+/g) || [];
  if (words.length < 3) return false;
  if (!/^[“"(¿¡]?[A-Z0-9]/.test(s.trim())) return false; // starts like a sentence
  if (!/[a-z]/.test(s)) return false;
  return /[.!?…”"]$/.test(s.trim()) || words.length >= 4;
}
/** cut text into sentences (keeps "Dr.", "No. 1", "67P", decimals together) */
export function splitSentences(text) {
  const clean = String(text).replace(/\p{Extended_Pictographic}|️|‍/gu, ' ').replace(/[·•|]/g, '. ').replace(/\s+/g, ' ').trim();
  // keep titles and short forms with the next word ("Dr. Nova", "Mt. Everest", "No. 1")
  const safe = clean.replace(/\b(Dr|Mr|Mrs|Ms|Mt|St|No|vs|Jr|Sr|Prof|Capt|Lt|approx|etc)\.\s/g, '$1\u2024 ');
  const parts = safe.split(/(?<=[.!?…])["”’)]?\s+(?=["“(]?[A-Z0-9])/).map((p) => p.replace(/\u2024/g, '.'));
  return parts.map((p) => p.trim()).filter(isReadable);
}
/** the lookup key for one sentence: lower case, letters and digits only, then a short hash */
export function keyOf(s) {
  const n = String(s).toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9']+/g, ' ').trim();
  if (!n) return '';
  let h1 = 0x811c9dc5, h2 = 0x1b873593;
  for (let i = 0; i < n.length; i++) { const c = n.charCodeAt(i); h1 = Math.imul(h1 ^ c, 0x01000193); h2 = Math.imul(h2 ^ c, 0x5bd1e995); }
  return ((h1 >>> 0).toString(36) + (h2 >>> 0).toString(36)).slice(0, 12);
}
