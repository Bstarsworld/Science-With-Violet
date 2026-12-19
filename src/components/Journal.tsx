// Science Safari's Field Journal: every creature you photograph, with your own photo and a real science fact.
// Photos are kept only on this device (localStorage), never uploaded.
import React, { useEffect, useState } from 'react';
import { CREATURES } from '../data/galaxy';
import { useProgress } from '../store/progress';
import { soundFx } from '../utils/audio';

const KEY = 'swv-photos-v1';
export function loadPhotos(): Record<string, string> {
  try { return JSON.parse(window.localStorage.getItem(KEY) || '{}'); } catch { return {}; }
}
export function savePhoto(id: string, url: string) {
  try { window.localStorage.setItem(KEY, JSON.stringify({ ...loadPhotos(), [id]: url })); } catch { /* storage full: keep playing */ }
}

export const Journal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const p = useProgress();
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { setPhotos(loadPhotos()); const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  const got = CREATURES.filter((c) => p.photos.includes(c.id)).length;
  const sel = CREATURES.find((c) => c.id === open);
  return (
    <div className="fixed inset-0 z-[70] bg-night/80 backdrop-blur-sm grid place-items-center p-3 sm:p-6" onClick={onClose}>
      <div className="w-full max-w-3xl max-h-[92svh] overflow-y-auto rounded-[28px] p-5 sm:p-7 pop-in text-grape" style={{ background: 'linear-gradient(#fff8e6, #ffeec2)', boxShadow: '0 10px 0 #c98a00, 0 40px 80px -20px rgba(0,0,0,.8)' }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="kicker !text-candy">Science Safari</div>
            <h2 className="font-display text-3xl sm:text-4xl leading-none mt-1">📔 Field Journal</h2>
            <p className="mt-2 text-sm text-grape/70">{got}/{CREATURES.length} creatures photographed. Find them on Violet's Island in Space Explorers and press 📷 to snap their picture!</p>
          </div>
          <button className="btn btn-white btn-sm shrink-0" onClick={onClose} aria-label="Close journal">✕</button>
        </div>
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          {CREATURES.map((c, i) => {
            const has = p.photos.includes(c.id);
            return (
              <button key={c.id} onClick={() => { soundFx.playPop(1.1); setOpen(c.id); }} className="text-left bg-white rounded-2xl p-2 pb-3 shadow-[0_5px_0_#e6d3a3] hover:-translate-y-1 transition" style={{ transform: `rotate(${(i % 3 - 1) * 1.5}deg)` }}>
                <div className="aspect-[4/3] rounded-xl overflow-hidden grid place-items-center" style={{ background: has ? '#222' : 'repeating-linear-gradient(45deg,#efe6ff,#efe6ff 10px,#e6dafc 10px,#e6dafc 20px)' }}>
                  {has && photos[c.id] ? <img src={photos[c.id]} alt={`Your photo of the ${c.name}`} className="w-full h-full object-cover" /> : <span className={`text-5xl ${has ? '' : 'grayscale brightness-0 opacity-25'}`}>{c.emoji}</span>}
                </div>
                <div className="mt-2 px-1 font-display text-[15px] leading-tight">{has ? c.name : '???'} {c.rare && <span className="text-[11px] bg-sun rounded-full px-1.5 py-0.5 ml-1 align-middle">RARE</span>}</div>
                <div className="px-1 text-[12px] text-grape/60 leading-snug mt-0.5">{has ? 'Tap to read the fact' : `Hint: ${c.where}`}</div>
              </button>
            );
          })}
        </div>
        {sel && (
          <div className="mt-5 rounded-2xl bg-white p-4 sm:p-5 shadow-[0_5px_0_#e6d3a3] pop-in" key={sel.id}>
            <div className="font-display text-xl">{sel.emoji} {p.photos.includes(sel.id) ? sel.name : 'Not found yet'}</div>
            <p className="mt-1.5">{p.photos.includes(sel.id) ? sel.fact : `This creature is ${sel.where}. Go find it and snap a photo to unlock its science fact!`}</p>
          </div>
        )}
      </div>
    </div>
  );
};
