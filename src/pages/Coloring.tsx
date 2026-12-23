// Violet's Coloring Book: tap a shape to fill it, then save the picture to your device. Saved only on this device.
import React, { useEffect, useRef, useState } from 'react';
import { Link } from '../router';
import { PAGES, type ColorPage, type Shape } from '../data/coloring';
import { useProgress, addOnce, addStars } from '../store/progress';
import { soundFx } from '../utils/audio';
import { say } from '../utils/voice';
import { toast, VioletFace } from '../ui';
import { onCloudSave } from '../cloud/live';

const KEY = 'swv-coloring-v1';
type Fills = Record<string, Record<number, string>>;
const PALETTE = ['#ff5f5f', '#ff9a6b', '#ffb23f', '#ffd23f', '#fff27a', '#7bdc5a', '#2f9e57', '#3ee0b5', '#5fd0ff', '#46c2ff', '#1f5fd6', '#7c4dff', '#b07cff', '#ff9ad0', '#ff5fa2', '#c8875a', '#8d5532', '#f6d3b3', '#d49b6a', '#5e3620', '#ffffff', '#c9c4d9', '#6d6489', '#22183a'];
const MAGIC = ['#ff5f5f', '#ffb23f', '#ffd23f', '#7bdc5a', '#3ee0b5', '#46c2ff', '#7c4dff', '#ff5fa2'];
const INK = '#2b1a4a';

const load = (): Fills => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };

const ShapeEl: React.FC<{ s: Shape; fill: string; onTap?: () => void }> = ({ s, fill, onTap }) => {
  const props = { ...s.a, fill: s.line ? 'none' : fill, stroke: INK, strokeWidth: s.line ? 4 : 5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const, onClick: onTap, style: { cursor: onTap && !s.line ? 'pointer' : undefined, pointerEvents: s.line ? 'none' : undefined, transition: 'fill .15s' } as React.CSSProperties };
  return React.createElement(s.t, props);
};

const Art: React.FC<{ page: ColorPage; fills: Record<number, string>; onTap?: (i: number) => void; svgRef?: React.Ref<SVGSVGElement>; className?: string }> = ({ page, fills, onTap, svgRef, className }) => (
  <svg ref={svgRef} viewBox="0 0 600 600" xmlns="http://www.w3.org/2000/svg" className={className} role="img" aria-label={`Coloring page: ${page.title}`}>
    {page.shapes.map((s, i) => <ShapeEl key={i} s={s} fill={fills[i] || '#ffffff'} onTap={onTap ? () => onTap(i) : undefined} />)}
  </svg>
);

export default function Coloring() {
  const p = useProgress();
  const [fills, setFills] = useState<Fills>({});
  const [pageId, setPageId] = useState(PAGES[0].id);
  const [color, setColor] = useState('#ff5fa2');
  const [magic, setMagic] = useState(false);
  const undo = useRef<{ page: string; i: number; prev?: string }[]>([]);
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => { setFills(load()); say('color-hi', { polite: true }); }, []);
  const page = PAGES.find((x) => x.id === pageId)!;
  useEffect(() => {
    const filled = Object.keys(fills[pageId] || {}).length;
    if (filled >= Math.ceil(page.shapes.filter((s) => !s.line).length * 0.8) && addOnce('badges', `color-${pageId}`)) { addStars(3); toast('Beautiful coloring! +3 Science Coins', '🎨'); }
  }, [fills, pageId, page]);
  const pf = fills[pageId] || {};
  useEffect(() => { onCloudSave(KEY, () => setFills(load())); return () => onCloudSave(KEY, () => {}); }, []); // colored on another device
  const save = (fn: (f: Fills) => Fills) => setFills((prev) => { const f = fn(prev); try { localStorage.setItem(KEY, JSON.stringify(f)); } catch { /* ignore */ } return f; });

  const tap = (i: number) => {
    const c = magic ? MAGIC[Math.floor(Math.random() * MAGIC.length)] : color;
    undo.current.push({ page: pageId, i, prev: pf[i] });
    save((f) => ({ ...f, [pageId]: { ...(f[pageId] || {}), [i]: c } }));
    soundFx.playPop?.(0.9 + Math.random() * 0.5);
  };
  const back = () => {
    const u = undo.current.pop(); if (!u) return;
    save((all) => { const f = { ...(all[u.page] || {}) }; if (u.prev) f[u.i] = u.prev; else delete f[u.i]; return { ...all, [u.page]: f }; }); soundFx.playDrip?.();
  };
  const clear = () => { save((f) => ({ ...f, [pageId]: {} })); undo.current = undo.current.filter((u) => u.page !== pageId); soundFx.playWhoosh?.(); };

  const download = async () => {
    if (!svg.current) return;
    const xml = new XMLSerializer().serializeToString(svg.current);
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
    await new Promise((r) => { img.onload = r; img.onerror = r; });
    const W = 1200, H = 1300;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d')!;
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
    x.drawImage(img, 0, 0, W, W);
    x.fillStyle = '#7c4dff'; x.fillRect(0, W, W, H - W);
    x.fillStyle = '#ffffff'; x.font = 'bold 40px "Fredoka", "Baloo 2", system-ui, sans-serif'; x.textAlign = 'center';
    const who = p.look?.name ? `Colored by ${p.look.name}` : 'My science coloring page';
    x.fillText(`${who} · ScienceWithViolet.com`, W / 2, W + 62);
    cv.toBlob((b) => {
      if (!b) return;
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `science-with-violet-${pageId}.png`;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      soundFx.playFanfare?.(); say('color-saved'); toast('Saved to your device!', '🖼️');
    }, 'image/png');
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 pt-24 sm:pt-28">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="kicker">Crayon Comet</div>
          <h1 className="font-display text-4xl sm:text-6xl h-pop h-pop-sun leading-none mt-1">Violet’s Coloring Book</h1>
        </div>
        <Link to="/galaxy/" className="btn btn-sky btn-sm">🌌 Back to the galaxy</Link>
      </div>

      {/* pick a page */}
      <div className="mt-5 flex gap-2.5 overflow-x-auto pb-2 -mx-1 px-1">
        {PAGES.map((pg) => (
          <button key={pg.id} onClick={() => { setPageId(pg.id); soundFx.playPop?.(1.1); }} className={`shrink-0 w-24 sm:w-28 rounded-2xl p-1.5 transition ${pg.id === pageId ? 'bg-sun shadow-[0_4px_0_#c98a00]' : 'bg-white/10 hover:bg-white/20'}`}>
            <Art page={pg} fills={fills[pg.id] || {}} className="w-full aspect-square rounded-xl bg-white" />
            <div className={`mt-1 font-display text-xs ${pg.id === pageId ? 'text-grape' : 'text-white'}`}>{pg.emoji} {pg.title}</div>
          </button>
        ))}
      </div>

      <div className="mt-4 grid lg:grid-cols-[1fr_300px] gap-4 items-start">
        <div className="rounded-[26px] bg-white p-2 sm:p-3 shadow-[0_10px_0_#4b22b3,0_30px_60px_-25px_rgba(0,0,0,.8)]">
          <Art page={page} fills={pf} onTap={tap} svgRef={svg} className="w-full h-auto block rounded-2xl select-none touch-manipulation" />
        </div>
        <div className="card-solid !bg-white/95 text-grape p-4 lg:sticky lg:top-24">
          <div className="flex gap-3 items-center"><VioletFace size={44} /><p className="text-sm leading-snug">Pick a color, then <b>tap a shape</b> to fill it in!</p></div>
          <div className="mt-3 grid grid-cols-8 lg:grid-cols-6 gap-2">
            {PALETTE.map((c) => (
              <button key={c} aria-label={`Color ${c}`} onClick={() => { setColor(c); setMagic(false); soundFx.playHover?.(); }}
                className={`aspect-square rounded-full transition hover:scale-110 ${!magic && color === c ? 'ring-4 ring-violet scale-110' : 'ring-2 ring-[#e3d9ff]'}`} style={{ background: c }} />
            ))}
          </div>
          <button onClick={() => { setMagic(!magic); soundFx.playZap?.(); }} className={`mt-3 w-full rounded-xl py-2 font-display text-sm ${magic ? 'text-white' : 'text-grape bg-[#f1ebff]'}`} style={magic ? { background: 'linear-gradient(90deg,#ff5f5f,#ffb23f,#ffd23f,#3ee0b5,#46c2ff,#7c4dff)' } : undefined}>✨ Rainbow magic {magic ? 'ON' : 'off'}</button>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button className="btn btn-white btn-sm" onClick={back}>↩️ Undo</button>
            <button className="btn btn-white btn-sm" onClick={clear}>🧽 Clear</button>
          </div>
          <button className="btn btn-sun w-full mt-2" onClick={download}>💾 Save to my device</button>
          <p className="mt-2 text-[11px] text-grape/55">Your coloring is saved on this device only. Nothing is uploaded.</p>
        </div>
      </div>

      <section className="mt-16 text-white max-w-4xl">
        <h2 className="font-display text-3xl sm:text-4xl">Free science coloring pages for kids</h2>
        <p className="mt-3 text-white/80 text-lg">Color six science pages right in the browser: a rocket blasting off, an erupting volcano, a friendly stegosaurus, a bubbling potion lab, planets and moons, and a rainbow with rain clouds. Tap to fill, use Rainbow Magic for surprise colors, then save your picture to print or share. It works on phones, tablets and computers, with no sign-up.</p>
        <div className="mt-6 grid sm:grid-cols-2 gap-4">
          <div className="card p-5"><h3 className="font-display text-xl">🎨 Color and learn</h3><p className="mt-2 text-white/75">Each page connects to a Science with Violet experiment, like the <Link to="/experiments/diy-bottle-rocket/" className="text-sun underline">DIY Bottle Rocket</Link> and the <Link to="/experiments/rainbow-rain/" className="text-sun underline">Rainbow Rain</Link> experiment.</p></div>
          <div className="card p-5"><h3 className="font-display text-xl">⭐ Earn Science Coins</h3><p className="mt-2 text-white/75">Color most of a page to earn 3 Science Coins. Spend them on rockets, pets and homes in <Link to="/galaxy/" className="text-sun underline">Space Explorers</Link>.</p></div>
        </div>
      </section>
    </div>
  );
}
