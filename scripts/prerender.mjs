// Writes a complete HTML file for every page so Google and AI crawlers see real words, titles,
// descriptions and structured data, then writes sitemap.xml.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const ssr = fs.readdirSync(path.join(root, 'dist-ssr')).find((f) => /^entry-server\.(m?js)$/.test(f));
const { render, ROUTES, metaFor, SITE, jsonLd, pageFile } = await import(pathToFileURL(path.join(root, 'dist-ssr', ssr)).href);
const template = fs.readFileSync(path.join(root, 'dist', 'index.html'), 'utf8');
// each page's 3D scene: preload it (and everything it needs) while the page itself loads
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'dist', '.vite', 'manifest.json'), 'utf8'));
const SCENES = { '/': 'src/three/HeroScene.tsx', '/play/': 'src/three/Island.tsx', '/lab/': 'src/three/LabScene.tsx', '/galaxy/': 'src/three/Galaxy.tsx', '/my-lab/': 'src/three/LabBuilder.tsx' };
function preloads(p) {
  const files = new Set(); const walk = (k) => { const e = manifest[k]; if (!e || files.has(e.file)) return; files.add(e.file); (e.imports || []).forEach(walk); };
  walk(pageFile(p)); // this page's own code
  if (SCENES[p]) walk(SCENES[p]); // and its 3D scene
  const already = new Set([manifest['index.html'].file, ...(manifest['index.html'].imports || []).map((k) => manifest[k].file)]);
  return [...files].filter((f) => !already.has(f)).map((f) => `<link rel="modulepreload" crossorigin href="/${f}">`).join('');
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function page(p, meta) {
  const url = SITE + p;
  let html = template
    .replace(/<title>.*?<\/title>/s, `<title>${esc(meta.title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(meta.description)}`)
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(meta.title)}`)
    .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(meta.description)}`)
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
    .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`)
    .replace('<!--LDJSON-->', `<script type="application/ld+json">${JSON.stringify(jsonLd(p)).replace(/</g, '\u003c')}</script>`)
    .replace('</head>', `${preloads(p)}</head>`)
    .replace('<div id="root"></div>', `<div id="root">${render(p)}</div>`);
  if (meta.noindex) html = html.replace('content="index, follow', 'content="noindex, follow');
  return html;
}

for (const r of ROUTES) {
  const out = r.path === '/' ? path.join(root, 'dist', 'index.html') : path.join(root, 'dist', ...r.path.split('/').filter(Boolean), 'index.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, page(r.path, r));
}
fs.writeFileSync(path.join(root, 'dist', '404.html'), page('/404/', metaFor('/404/')));

const today = new Date().toISOString().slice(0, 10);
const prio = (p) => (p === '/' ? '1.0' : p.split('/').length > 3 ? '0.7' : '0.9');
fs.writeFileSync(path.join(root, 'dist', 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  ROUTES.map((r) => `  <url><loc>${SITE}${r.path}</loc><lastmod>${today}</lastmod><priority>${prio(r.path)}</priority></url>`).join('\n') +
  `\n</urlset>\n`);
fs.rmSync(path.join(root, 'dist-ssr'), { recursive: true, force: true });
fs.rmSync(path.join(root, 'dist', '.vite'), { recursive: true, force: true });
console.log(`prerendered ${ROUTES.length} pages + 404 + sitemap.xml`);
