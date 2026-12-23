// Family accounts: a grown-up signs in, then each child taps their own player. Kids never sign in or type anything here.
import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Link, navigate } from '../router';
import { soundFx } from '../utils/audio';
import { toast, setNavFamily } from '../ui';
import { GrownUpGate, Check, Shell } from './Online';
import { NICK_A, NICK_N, randomPick, getFamily } from '../net/mmo';
import {
  useFamilyAccount, getFamilyAccount, startFamily, signIn, signOut, agree, addPlayer, switchTo, dropPlayer, dropFamily, download, save,
  guestProgress, guestWaiting,
} from '../cloud/family';
import type { PlayerInfo } from '../cloud/slots';

export const ICONS = ['🦊', '🐼', '🦄', '🐙', '🦖', '🐬', '🦉', '🐯', '🐸', '🦋', '🐨', '🚀'];
export const playerName = (p: { a: number; n: number }) => `${NICK_A[p.a] ?? 'Cosmic'} ${NICK_N[p.n] ?? 'Explorer'}`;
const icon = (p?: PlayerInfo) => (p ? ICONS[p.icon] || '🚀' : '💾');

let open = false; const subs = new Set<() => void>();
export function openFamily() { open = true; subs.forEach((l) => l()); soundFx.playWhoosh?.(); }
function close() { open = false; subs.forEach((l) => l()); }
const useOpen = () => useSyncExternalStore((l) => { subs.add(l); return () => { subs.delete(l); }; }, () => open, () => false);

/** the round button in the header: who's playing, or "save my game" */
export const FamilyChip: React.FC = () => {
  const f = useFamilyAccount(), me = f.players.find((p) => p.id === f.player);
  return (
    <button onClick={openFamily} aria-label={me ? `Playing as ${playerName(me)}. Switch player` : 'Save my game'} title={me ? `Playing as ${playerName(me)}` : 'Save my game on every device'}
      className="relative w-10 h-10 shrink-0 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 grid place-items-center text-xl transition-colors">
      {icon(me)}
      {(f.status === 'again' || f.saving === 'full') && <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-candy text-[10px] font-bold grid place-items-center text-white">!</span>}
    </button>
  );
};
setNavFamily(FamilyChip);

export const FamilyHost: React.FC = () => {
  const show = useOpen();
  useEffect(() => {
    startFamily().then((back) => { if (back) openFamily(); }).catch(() => {});
    try {
      if (sessionStorage.getItem('swv-hello')) {
        sessionStorage.removeItem('swv-hello');
        setTimeout(() => { const f = getFamilyAccount(), me = f.players.find((p) => p.id === f.player); toast(me ? `Hi, ${playerName(me)}!` : 'Playing as a guest on this device.', me ? icon(me) : '👋'); }, 900);
      }
    } catch { /* private mode */ }
  }, []);
  return show ? <Panel /> : null;
};

const Panel: React.FC = () => {
  const f = useFamilyAccount();
  const [adult, setAdult] = useState(false), [view, setView] = useState<'home' | 'add' | 'manage'>('home'), [gate, setGate] = useState<null | (() => void)>(null);
  const grown = (then: () => void) => { if (adult) then(); else setGate(() => then); };
  if (gate) return <Shell title="👨‍👩‍👧 For grown-ups" onClose={close}><GrownUpGate why="This part needs a parent or guardian." onPass={() => { setAdult(true); const g = gate; setGate(null); g(); }} onCancel={() => setGate(null)} /></Shell>;
  if (f.status === 'loading') return <Shell title="👨‍👩‍👧 Family account" onClose={close}><p className="py-6 text-center">One moment…</p></Shell>;
  if (f.status === 'off') return <Shell title="💾 Save your game on every device!" onClose={close}><Intro adult={adult} ask={() => grown(() => {})} problem={f.problem} /></Shell>;
  if (f.status === 'consent') return <Shell title="👨‍👩‍👧 Your permission" onClose={close}><Consent done={() => { setAdult(true); setView('add'); }} /></Shell>;
  if (view === 'add') return <Shell title="Add a child" onClose={close}><AddPlayer first={!f.players.length} done={() => setView('home')} /></Shell>;
  if (view === 'manage' && f.status === 'ready') return <Shell title="👨‍👩‍👧 Family account" onClose={close}><Manage back={() => setView('home')} /></Shell>;
  return <Shell title="Who’s playing?" onClose={close}><Players add={() => grown(() => setView('add'))} manage={() => grown(() => setView('manage'))} /></Shell>;
};

const Intro: React.FC<{ adult: boolean; ask: () => void; problem: string }> = ({ adult, ask, problem }) => {
  const [busy, setBusy] = useState(false);
  if (!adult) return (<>
    <p>Play on the iPad, then keep going on the computer. Your coins, labs, rides and missions come with you!</p>
    <div className="mt-3 rounded-2xl bg-[#fff6d6] p-3 font-semibold">✋ First, ask a grown-up to set it up.</div>
    {problem && <p role="alert" className="mt-3 text-sm font-semibold text-candy">{problem}</p>}
    <div className="mt-4 flex flex-wrap gap-2"><button className="btn btn-sun" onClick={ask}>👨‍👩‍👧 I’m a grown-up</button><button className="btn btn-white" onClick={close}>Maybe later</button></div>
    <p className="mt-3 text-xs text-grape/60">You don’t need this to play. Your game is always saved on this device.</p>
  </>);
  return (<div className="text-[14px] space-y-3">
    <p>A free family account keeps each child’s game progress safe and brings it to any device you sign in on.</p>
    <ul className="list-disc pl-5 space-y-1">
      <li><b>You sign in, not your child.</b> Use your own Google account, once on each device.</li>
      <li><b>Each child gets a player</b> with a nickname from our word lists, like “Cosmic Otter”. We never ask for a child’s name, age or email.</li>
      <li><b>We save game progress only.</b> The name typed for a scientist and photos taken in the game stay on this device.</li>
      <li><b>See, download or delete</b> all of it at any time.</li>
    </ul>
    <p className="text-grape/70">Read the details: <Link to="/privacy/" target="_blank" className="underline">Privacy policy</Link> · <Link to="/terms/" target="_blank" className="underline">Terms & rules</Link></p>
    {problem && <p role="alert" className="font-semibold text-candy">{problem}</p>}
    <button className="btn btn-white w-full" disabled={busy} onClick={async () => { setBusy(true); await signIn(); setBusy(false); }}>
      <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z" /><path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-7.9-6.2a24 24 0 0 0 0 21.6l7.9-6.2z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-5 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.2C6.5 42.6 14.6 48 24 48z" /></svg>
      {busy ? 'Opening Google…' : 'Sign in with Google'}</button>
  </div>);
};

const Consent: React.FC<{ done: () => void }> = ({ done }) => {
  const [a, setA] = useState({ parent: false, notice: false }), [busy, setBusy] = useState(false), [oops, setOops] = useState(false);
  const f = useFamilyAccount(), ok = a.parent && a.notice && !busy;
  return (<div className="space-y-3">
    <p className="text-sm">Signed in as <b>{f.email}</b>. Nothing about your child has been saved yet.</p>
    <Check on={a.parent} set={(v) => setA({ ...a, parent: v })}>I am the <b>parent or legal guardian</b> of the children who will use this account, and I’m 18 or older.</Check>
    <Check on={a.notice} set={(v) => setA({ ...a, notice: v })}>I have read the <Link to="/privacy/" target="_blank" className="underline font-bold">privacy policy</Link> and <Link to="/terms/" target="_blank" className="underline font-bold">terms</Link>, and I agree to Science with Violet <b>saving my children’s game progress</b> under their made-up nicknames.</Check>
    {oops && <p role="alert" className="text-sm font-semibold text-candy">That didn’t save. Check the internet and try again.</p>}
    <button disabled={!ok} className={`btn btn-sun w-full ${ok ? '' : 'opacity-50 cursor-not-allowed'}`} onClick={async () => { setBusy(true); setOops(false); try { await agree(); soundFx.playFanfare?.(); if (!getFamilyAccount().players.length) done(); } catch { setOops(true); setBusy(false); } }}>✅ I agree</button>
    <button className="text-sm underline text-grape/70 block mx-auto" onClick={() => signOut()}>No thanks, sign me out</button>
  </div>);
};

const Players: React.FC<{ add: () => void; manage: () => void }> = ({ add, manage }) => {
  const f = useFamilyAccount(), [busy, setBusy] = useState(''), [oops, setOops] = useState(''), guest = !f.player, guestHere = guest ? guestProgress() : guestWaiting();
  const pick = async (id: string | null) => { if (id === f.player) { close(); return; } setBusy(id || 'guest'); setOops(''); soundFx.playPop?.(1.2); try { await switchTo(id); } catch { setBusy(''); setOops('We need the internet to bring this player here the first time. Please try again.'); } };
  const tile = (on: boolean) => `rounded-3xl p-4 text-center border-4 transition-transform active:scale-95 disabled:opacity-60 ${on ? 'bg-[#fff6d6] border-sun' : 'bg-[#f1ebff] border-transparent hover:border-[#d9c9ff]'}`;
  return (<div>
    {f.status === 'again' && <div className="mb-3 rounded-2xl bg-[#ffe9ef] p-3 text-sm"><b>Please ask a grown-up to sign in again.</b> You can keep playing. Your game is saved on this device until then.<br /><button className="btn btn-white btn-sm mt-2" onClick={() => signIn()}>Sign in with Google</button></div>}
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {f.players.map((p) => <button key={p.id} disabled={!!busy} onClick={() => pick(p.id)} className={tile(p.id === f.player)}><div className="text-5xl">{icon(p)}</div><div className="font-display mt-1 leading-tight">{playerName(p)}</div><div className="text-xs text-grape/60 mt-1">{busy === p.id ? 'Getting ready…' : p.id === f.player ? 'Playing now' : 'Tap to play'}</div></button>)}
      {(guest || guestHere) && <button disabled={!!busy} onClick={() => pick(null)} className={tile(guest)}><div className="text-5xl">👤</div><div className="font-display mt-1 leading-tight">Guest</div><div className="text-xs text-grape/60 mt-1">{busy === 'guest' ? 'Getting ready…' : guest ? 'Playing now' : 'Only on this device'}</div></button>}
      {f.players.length < 6 && f.status === 'ready' && <button disabled={!!busy} onClick={add} className={`${tile(false)} border-dashed !border-[#d9c9ff]`}><div className="text-5xl">➕</div><div className="font-display mt-1 leading-tight">Add a child</div><div className="text-xs text-grape/60 mt-1">Grown-ups</div></button>}
    </div>
    {oops && <p role="alert" className="mt-3 text-sm font-semibold text-candy">{oops}</p>}
    {f.player && <p className="mt-4 text-sm text-center text-grape/70" aria-live="polite">{f.saving === 'full' ? '⚠️ This device is full, so new progress from other devices can’t fit.' : f.status !== 'ready' ? '📴 No connection. Saved on this device for now.' : f.saving === 'saved' ? '✅ Your game is saved.' : f.saving === 'saving' ? '💾 Saving…' : '⏳ Saved on this device. We’ll try the cloud again soon.'}</p>}
    {guest && guestHere && f.players.length > 0 && <p className="mt-4 text-sm rounded-2xl bg-[#f6f2ff] p-3">The game on this device isn’t in a player yet. To keep it on every device, tap <b>Add a child</b> and choose “Use the game on this device”.</p>}
    <div className="mt-4 flex justify-between items-center gap-2"><button className="btn btn-sun" onClick={() => { close(); if (!location.pathname.startsWith('/galaxy')) navigate('/galaxy/'); }}>🚀 Play</button>{f.status === 'ready' && <button className="text-sm underline text-grape/70" onClick={manage}>👨‍👩‍👧 Grown-ups</button>}</div>
  </div>);
};

const AddPlayer: React.FC<{ first: boolean; done: () => void }> = ({ first, done }) => {
  const f = useFamilyAccount(), used = f.players.map((p) => p.icon), has = guestProgress();
  const make = (): [number, number][] => { const mine = getFamily()?.pick; return [...(has && mine ? [mine as [number, number]] : []), ...Array.from({ length: 6 }, randomPick)].slice(0, 6) as [number, number][]; };
  const [opts, setOpts] = useState(make), [sel, setSel] = useState<[number, number] | null>(null), [ic, setIc] = useState(() => Math.max(0, ICONS.findIndex((_, i) => !used.includes(i))));
  const [keep, setKeep] = useState(has), [busy, setBusy] = useState(false), [oops, setOops] = useState(false);
  return (<div className="space-y-4">
    <p className="text-sm">{first ? 'Let your child pick a picture and a nickname. ' : ''}Nicknames are made from fun words, so nobody needs to give a real name.</p>
    <div className="grid grid-cols-6 gap-2">{ICONS.map((e, i) => <button key={e} aria-label={`Picture ${i + 1}`} aria-pressed={ic === i} onClick={() => { setIc(i); soundFx.playPop?.(1.1); }} className={`rounded-2xl py-2 text-3xl ${ic === i ? 'bg-sun' : 'bg-[#f1ebff]'}`}>{e}</button>)}</div>
    <div><div className="grid grid-cols-2 gap-2">{opts.map((o) => <button key={o.join()} aria-pressed={sel === o} onClick={() => { setSel(o); soundFx.playPop?.(1.1); }} className={`rounded-2xl px-3 py-3 font-display ${sel === o ? 'bg-sun shadow-[0_4px_0_#c98a00]' : 'bg-[#f1ebff] hover:bg-[#e6dcff]'}`}>{playerName({ a: o[0], n: o[1] })}</button>)}</div>
      <button className="mt-2 text-sm underline text-grape/70" onClick={() => { setOpts(make()); setSel(null); }}>🎲 Show me more</button></div>
    {has && <div className="rounded-2xl bg-[#f6f2ff] p-3 space-y-2"><div className="font-display">There’s already a game on this device</div>
      {([[true, 'Use the game on this device', 'This child keeps all of its coins, labs, rides and missions'], [false, 'Start a new game', 'The game on this device stays here as “Guest”']] as const).map(([v, t, d]) => <label key={t} className={`flex gap-2 items-start rounded-xl px-3 py-2 cursor-pointer border-2 ${keep === v ? 'border-violet bg-white' : 'border-transparent bg-white/60'}`}><input type="radio" name="keep" checked={keep === v} onChange={() => setKeep(v)} className="mt-1 accent-[#7c4dff]" /><span className="text-sm"><b>{t}</b><br /><span className="text-grape/60">{d}</span></span></label>)}</div>}
    {oops && <p role="alert" className="text-sm font-semibold text-candy">That didn’t work. Check the internet and try again.</p>}
    <div className="flex gap-2"><button className="btn btn-white" disabled={busy} onClick={done}>Back</button>
      <button disabled={!sel || busy} className={`btn btn-sun flex-1 ${sel && !busy ? '' : 'opacity-50'}`} onClick={async () => { if (!sel) return; setBusy(true); setOops(false); try { await addPlayer(sel[0], sel[1], ic, has && keep); soundFx.playFanfare?.(); done(); } catch { setOops(true); setBusy(false); } }}>{busy ? 'Making your player…' : '🚀 That’s me!'}</button></div>
  </div>);
};

const Manage: React.FC<{ back: () => void }> = ({ back }) => {
  const f = useFamilyAccount(), [busy, setBusy] = useState(false);
  const run = (fn: () => Promise<unknown>) => async () => { setBusy(true); try { await fn(); } catch { toast('That didn’t work. Check the internet and try again.', '📴'); } setBusy(false); };
  const saveFile = async () => {
    await save(); const all: Record<string, unknown> = {};
    for (const p of f.players) all[`${playerName(p)} (${p.id})`] = await download(p);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ parentEmail: f.email, children: all }, null, 2)], { type: 'application/json' })); a.download = 'science-with-violet-family-data.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  return (<div className="space-y-3 text-[14px]">
    <div className="rounded-2xl bg-[#f6f2ff] p-3">Signed in as <b>{f.email}</b></div>
    {f.players.map((p) => <div key={p.id} className="flex items-center gap-3 rounded-2xl bg-[#f1ebff] px-3 py-2"><span className="text-3xl">{icon(p)}</span><b className="flex-1">{playerName(p)}</b>
      <button disabled={busy} className="text-sm underline text-candy" onClick={() => { if (confirm(`Delete ${playerName(p)}? This erases their saved game from our database and from this device. This can’t be undone.`)) run(() => dropPlayer(p.id))(); }}>Delete</button></div>)}
    <div className="flex flex-wrap gap-2 pt-1">
      <button className="btn btn-white btn-sm" disabled={busy} onClick={run(saveFile)}>⬇️ Download everything</button>
      <button className="btn btn-white btn-sm" disabled={busy} onClick={run(signOut)}>👋 Sign out on this device</button>
      <button className="btn btn-sm" disabled={busy} style={{ ['--c' as string]: '#ff5f7a', ['--e' as string]: '#b01e44' }} onClick={() => { if (confirm('Delete your family account? This erases your sign-in, every child’s player and all their saved games from our database, and can’t be undone. Only the game being played right now stays, on this device.')) run(async () => { await dropFamily(); toast('Your family account was deleted.', '🗑️'); close(); })(); }}>🗑️ Delete the account</button>
    </div>
    <p className="text-[12px] text-grape/60">After you sign out, each child’s game stays on this device and opens again when you sign back in. Online play is separate: its settings are in 🌍 → Grown-ups.</p>
    <button className="btn btn-white btn-sm" onClick={back}>Back</button>
  </div>);
};
