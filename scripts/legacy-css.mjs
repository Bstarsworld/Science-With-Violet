// Make the built CSS work on old browsers too: cheap or hand-me-down tablets, old iPads stuck on iOS 12-15 and
// smart-TV browsers (often Chromium 69-94). Tailwind v4 writes modern CSS that those browsers skip entirely
// (everything inside @layer is ignored before Chrome 99 / Safari 15.4), so after `vite build` this rewrites
// dist/assets/*.css with fallbacks. New browsers see the same page as before.
import fs from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';
import cascadeLayers from '@csstools/postcss-cascade-layers';
import oklab from '@csstools/postcss-oklab-function';
import colorMix from '@csstools/postcss-color-mix-function';

const four = (v) => { const p = postcss.list.space(v); return [p[0], p[1] ?? p[0], p[2] ?? p[0], p[3] ?? p[1] ?? p[0]]; };
const two = (v) => { const p = postcss.list.space(v); return [p[0], p[1] ?? p[0]]; };
// newer shorthand -> the long names every browser knows (this site is left-to-right)
const LONG = {
  inset: (v) => { const [t, r, b, l] = four(v); return { top: t, right: r, bottom: b, left: l }; },
  'inset-inline': (v) => { const [s, e] = two(v); return { left: s, right: e }; },
  'inset-block': (v) => { const [s, e] = two(v); return { top: s, bottom: e }; },
  'inset-inline-start': (v) => ({ left: v }), 'inset-inline-end': (v) => ({ right: v }),
  'padding-inline': (v) => { const [s, e] = two(v); return { 'padding-left': s, 'padding-right': e }; },
  'padding-block': (v) => { const [s, e] = two(v); return { 'padding-top': s, 'padding-bottom': e }; },
  'padding-inline-start': (v) => ({ 'padding-left': v }), 'padding-inline-end': (v) => ({ 'padding-right': v }),
  'margin-inline': (v) => { const [s, e] = two(v); return { 'margin-left': s, 'margin-right': e }; },
  'margin-block': (v) => { const [s, e] = two(v); return { 'margin-top': s, 'margin-bottom': e }; },
  'margin-inline-start': (v) => ({ 'margin-left': v }), 'margin-inline-end': (v) => ({ 'margin-right': v }),
  'border-start-start-radius': (v) => ({ 'border-top-left-radius': v }), 'border-start-end-radius': (v) => ({ 'border-top-right-radius': v }),
  'border-end-start-radius': (v) => ({ 'border-bottom-left-radius': v }), 'border-end-end-radius': (v) => ({ 'border-bottom-right-radius': v }),
};

const oldBrowsers = () => ({
  postcssPlugin: 'old-browser-fallbacks',
  Declaration(d) {
    if (d.__done) return;
    d.__done = true;
    const long = LONG[d.prop];
    if (long) for (const [prop, value] of Object.entries(long(d.value))) d.cloneBefore({ prop, value }).__done = true;
    // 100svh / 100dvh: old browsers get 100vh first
    if (/\d(s|d|l)v[hw]\b/.test(d.value)) d.cloneBefore({ value: d.value.replace(/(\d)(?:s|d|l)v([hw])\b/g, '$1v$2') }).__done = true;
    // `translate: x y` (Chrome 104+, Safari 14.1+) is how Tailwind centers things; older ones get a transform
    if (d.prop === 'translate' && d.parent?.type === 'rule') {
      const [x, y] = two(d.value);
      const rule = d.parent;
      const at = postcss.atRule({ name: 'supports', params: 'not (translate: 0)' });
      const r2 = postcss.rule({ selector: rule.selector });
      r2.append({ prop: 'transform', value: `translate(${x}, ${y})` });
      at.append(r2);
      let top = rule; while (top.parent && top.parent.type !== 'root' && top.parent.type === 'atrule' && top.parent.name !== 'media') top = top.parent;
      top.after(at);
    }
  },
});
oldBrowsers.postcss = true;

const dir = path.resolve('dist/assets');
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.css'))) {
  const file = path.join(dir, f), css = fs.readFileSync(file, 'utf8');
  const out = await postcss([cascadeLayers(), oklab({ preserve: true }), colorMix({ preserve: true }), oldBrowsers()]).process(css, { from: file, to: file });
  fs.writeFileSync(file, out.css);
  console.log(`old-browser CSS: ${f} ${css.length} -> ${out.css.length} bytes, @layer left: ${(out.css.match(/@layer/g) || []).length}`);
}
