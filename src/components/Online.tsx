// Planet Violet Online: the grown-up check, the permission checkboxes, nickname picking, friends,
// preset phrases and the parent controls. Kids never type anything that other kids can see.
import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Link, navigate } from '../router';
import { soundFx } from '../utils/audio';
import { toast, setNavOnline } from '../ui';
import {
  useMmo, useFamily, getFamily, setFamily, connect, disconnect, talk, addFriend, answerFriend, removeFriend, invite, block, report,
  rename, updateSettings, requestData, deleteEverything, randomPick, minutesLeft, dismissInvite, goWorld, visitLab, setRaceWith, setMissionWith,
  PHRASES, EMOTES, REPORT_REASONS, NICK_A, NICK_N, CONSENT_VERSION, type Family, type FriendInfo,
} from '../net/mmo';
import { whereIs, teleportToFriend, friendSummary, openFinder } from '../net/social';

// ---------------------------------------------------------------- open the panel from anywhere
type Tab = 'friends' | 'add' | 'here' | 'grownups';
let panel: { open: boolean; tab: Tab } = { open: false, tab: 'friends' };
const subs = new Set<() => void>();
export function openOnline(tab: Tab = 'friends') { panel = { open: true, tab }; subs.forEach((s) => s()); soundFx.playWhoosh?.(); }
function closeOnline() { panel = { ...panel, open: false }; subs.forEach((s) => s()); }
const usePanel = () => useSyncExternalStore((l) => { subs.add(l); return () => subs.delete(l); }, () => panel, () => panel);

// The kid chose "play offline for now" this visit
let offline = false;
export const wantsOnline = () => !!getFamily() && !getFamily()!.paused && !offline;
export function autoConnect() { if (wantsOnline()) connect(); }

// ---------------------------------------------------------------- the round button in game HUDs
export const OnlineChip: React.FC<{ className?: string }> = ({ className = '' }) => {
  const s = useMmo(), fam = useFamily();
  const here = s.roster.length;
  const label = !fam ? 'Play online' : s.status === 'online' ? (s.world ? `${here + 1} here` : 'Online') : s.status === 'connecting' ? 'Connecting…' : 'Offline';
  const dot = s.status === 'online' ? 'bg-mint' : s.status === 'connecting' ? 'bg-sun animate-pulse' : 'bg-white/50';
  return (
    <button className={`btn btn-white btn-sm relative ${className}`} onClick={() => openOnline(s.reqs.length ? 'friends' : here ? 'here' : 'friends')} title="Play online with friends">
      🌍 <span className="hidden sm:inline">{label}</span><span className={`w-2.5 h-2.5 rounded-full ${dot}`} />
      {s.reqs.length > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-candy text-white text-xs grid place-items-center">{s.reqs.length}</span>}
      {!s.reqs.length && s.status === 'online' && s.friends.some((f) => f.on) && <span className="absolute -top-1.5 -right-1.5 h-5 px-1 rounded-full bg-mint text-grape text-[10px] font-bold grid place-items-center" title="Friends online">🤝{s.friends.filter((f) => f.on).length}</span>}
    </button>
  );
};

// pinned in the header on every game screen
setNavOnline(OnlineChip);

// ---------------------------------------------------------------- phrases + emotes bar
export const TalkBar: React.FC<{ className?: string }> = ({ className = '' }) => {
  const s = useMmo();
  const [open, setOpen] = useState<'say' | 'emo' | null>(null);
  const [wait, setWait] = useState(false);
  if (s.status !== 'online' || !(s.world || s.lobby || s.go)) return null;
  const send = (kind: 'say' | 'emo', i: number) => { if (wait) return; talk(kind, i); setOpen(null); setWait(true); soundFx.playPop?.(1.2); setTimeout(() => setWait(false), 1300); };
  return (
    <div className={`flex flex-col items-start gap-2 ${className}`}>
      {open === 'say' && (
        <div className="pop-in grid grid-cols-2 sm:grid-cols-3 gap-1.5 rounded-2xl bg-white/95 p-2 shadow-[0_5px_0_#b9a3ff] max-w-[min(92vw,460px)]">
          {PHRASES.map((p, i) => <button key={i} onClick={() => send('say', i)} className="rounded-xl bg-[#f1ebff] hover:bg-sun px-2 py-1.5 text-left text-[13px] font-semibold text-grape">{p.e} {p.t}</button>)}
        </div>
      )}
      {open === 'emo' && (
        <div className="pop-in flex flex-wrap gap-1.5 rounded-2xl bg-white/95 p-2 shadow-[0_5px_0_#b9a3ff]">
          {EMOTES.map((e, i) => <button key={e.id} onClick={() => send('emo', i)} title={e.t} className="w-11 h-11 rounded-xl bg-[#f1ebff] hover:bg-sun text-2xl">{e.e}</button>)}
        </div>
      )}
      <div className="flex gap-2">
        <button className={`btn btn-sm ${open === 'say' ? 'btn-sun' : 'btn-white'}`} onClick={() => setOpen(open === 'say' ? null : 'say')}>💬 <span className="hidden sm:inline">Say</span></button>
        <button className={`btn btn-sm ${open === 'emo' ? 'btn-sun' : 'btn-white'}`} onClick={() => setOpen(open === 'emo' ? null : 'emo')}>😀 <span className="hidden sm:inline">Emote</span></button>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- invites from friends
const Invites: React.FC = () => {
  const s = useMmo();
  const fresh = s.invites.filter((i) => Date.now() - i.at < 120000);
  if (!fresh.length) return null;
  const accept = (i: (typeof fresh)[number]) => {
    dismissInvite(i.id);
    if (i.w === 'island') { goWorld('island', i.id); if (location.pathname !== '/play/') navigate('/play/'); }
    else if (i.w === 'lab') { const f = s.friends.find((x) => x.id === i.id); if (f) openFriendLab(f.id); }
    else if (i.w === 'mission') { setMissionWith(i.id); if (location.pathname !== '/galaxy/') navigate(`/galaxy/#mission-with-${i.id}`); }
    else { setRaceWith(i.id); if (location.pathname !== '/galaxy/') navigate(`/galaxy/#race-with-${i.id}`); }
  };
  return (
    <div className="fixed left-1/2 -translate-x-1/2 top-20 z-[60] flex flex-col gap-2 w-[min(94vw,420px)]">
      {fresh.map((i) => (
        <div key={i.id} className="pop-in card-solid text-grape px-4 py-3 flex items-center gap-3">
          <span className="text-2xl">💌</span>
          <div className="flex-1 min-w-0 text-sm"><b>{i.nick}</b> invited you to {i.w === 'race' ? 'a rocket race' : i.w === 'lab' ? 'their lab' : i.w === 'mission' ? 'their team mission' : 'Space Explorers'}!</div>
          <button className="btn btn-sun btn-sm" onClick={() => accept(i)}>Go!</button>
          <button className="text-grape/50 text-lg" aria-label="No thanks" onClick={() => dismissInvite(i.id)}>✕</button>
        </div>
      ))}
    </div>
  );
};
export function openFriendLab(id: number) { visitLab(id); navigate(`/my-lab/#visit-${id}`); }

// ---------------------------------------------------------------- the host (mounted once in App)
export const OnlineHost: React.FC = () => {
  const p = usePanel();
  useEffect(() => { autoConnect(); }, []);
  return (<>
    <Invites />
    {p.open && <Panel tab={p.tab} />}
  </>);
};

const Shell: React.FC<{ children: React.ReactNode; title: string; onClose?: () => void }> = ({ children, title, onClose = closeOnline }) => (
  <div className="fixed inset-0 z-[70] bg-night/70 backdrop-blur-sm grid place-items-center p-3 sm:p-4 overflow-y-auto" onPointerDown={(e) => e.stopPropagation()} onPointerMove={(e) => e.stopPropagation()}>
    <div className="card-solid text-grape w-full max-w-lg p-5 sm:p-6 pop-in max-h-[92svh] overflow-y-auto">
      <div className="flex items-start justify-between gap-3 mb-3">
        <h2 className="font-display text-2xl leading-tight">{title}</h2>
        <button aria-label="Close" className="w-9 h-9 shrink-0 rounded-full bg-[#f1ebff] text-lg" onClick={onClose}>✕</button>
      </div>
      {children}
    </div>
  </div>
);

const Panel: React.FC<{ tab: Tab }> = ({ tab: start }) => {
  const fam = useFamily();
  const s = useMmo();
  const [tab, setTab] = useState<Tab>(start);
  if (!fam) return <Setup />;
  if (s.status === 'stopped' || s.status === 'off' || fam.paused) {
    return (
      <Shell title="🌍 Planet Violet Online">
        <p>{fam.paused ? 'A grown-up paused online play on this device.' : s.msg || 'You’re playing offline right now.'}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {!fam.paused && minutesLeft(fam) > 0 && <button className="btn btn-sun" onClick={() => { offline = false; connect(); }}>🌍 Go online</button>}
          <button className="btn btn-white" onClick={() => setTab('grownups')}>👨‍👩‍👧 Grown-ups</button>
        </div>
        {tab === 'grownups' && <div className="mt-4"><Grownups /></div>}
      </Shell>
    );
  }
  const tabs: [Tab, string][] = [['friends', `🤝 Friends${s.reqs.length ? ` (${s.reqs.length})` : ''}`], ['add', '➕ Add'], ['here', `👀 Here${s.roster.length ? ` (${s.roster.length})` : ''}`], ['grownups', '👨‍👩‍👧 Grown-ups']];
  return (
    <Shell title="🌍 Planet Violet Online">
      <div className="flex items-center gap-2 text-sm -mt-1 mb-3">
        <span className={`w-2.5 h-2.5 rounded-full ${s.status === 'online' ? 'bg-mint' : 'bg-sun animate-pulse'}`} />
        {s.status === 'online' && s.me ? <span>You are <b>{s.me.nick}</b></span> : <span>{s.msg || 'Connecting to Planet Violet…'}</span>}
        <button className="ml-auto text-xs underline text-grape/60" onClick={() => { offline = true; disconnect(); closeOnline(); toast('Playing offline. Tap 🌍 to go back online.', '🌙'); }}>Play offline</button>
      </div>
      <div className="flex flex-wrap gap-1.5 mb-4">{tabs.map(([t, l]) => <button key={t} onClick={() => setTab(t)} className={`rounded-xl px-3 py-1.5 text-sm font-display ${tab === t ? 'bg-violet text-white' : 'bg-[#f1ebff]'}`}>{l}</button>)}</div>
      {tab === 'friends' && <Friends />}
      {tab === 'add' && <AddFriend />}
      {tab === 'here' && <Here />}
      {tab === 'grownups' && <Grownups />}
    </Shell>
  );
};

// ---------------------------------------------------------------- friends
const where = (f: FriendInfo) => { const w = whereIs(f); return f.on ? `${w.emoji} ${w.text}` : 'Offline'; };
const Friends: React.FC = () => {
  const s = useMmo(), fam = useFamily()!;
  const [gate, setGate] = useState<number | null>(null);
  const yes = (id: number) => { if (fam.approveFriends) setGate(id); else { answerFriend(id, true); soundFx.playFanfare?.(); } };
  if (gate !== null) return <GrownUpGate why="Your grown-up asked to say yes to new friends." onPass={() => { answerFriend(gate, true); setGate(null); soundFx.playFanfare?.(); }} onCancel={() => setGate(null)} />;
  return (
    <div className="space-y-3">
      {s.reqs.length > 0 && (
        <div className="rounded-2xl bg-[#fff6d6] p-3">
          <div className="font-display text-sm mb-2">💌 Want to be friends?</div>
          {s.reqs.map((r) => (
            <div key={r.id} className="flex items-center gap-2 py-1">
              <span className="flex-1 font-semibold">{r.nick}</span>
              <button className="btn btn-mint btn-sm" onClick={() => yes(r.id)}>Yes!</button>
              <button className="btn btn-white btn-sm" onClick={() => answerFriend(r.id, false)}>No thanks</button>
            </div>
          ))}
          <p className="text-[11px] text-grape/60 mt-1">Only say yes to friends you know in real life.</p>
        </div>
      )}
      {!s.friends.length && <p className="text-sm">No friends yet! Tap another scientist in the game and hit <b>➕ Add friend</b>, or swap friend codes with a friend you know in real life (tap <b>➕ Add</b>).</p>}
      {s.friends.some((f) => f.on) && (
        <div className="flex items-center gap-2 rounded-2xl bg-[#e6fff6] px-3 py-2">
          <div className="flex-1 text-sm font-semibold">🤝 {friendSummary(s.friends)}</div>
          <button className="btn btn-white btn-sm" onClick={() => { closeOnline(); openFinder(); }}>🗺️ Find</button>
        </div>
      )}
      {s.friends.map((f) => (
        <div key={f.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#f6f2ff] px-3 py-2">
          <span className={`w-2.5 h-2.5 rounded-full ${f.on ? 'bg-mint' : 'bg-grape/25'}`} />
          <div className="flex-1 min-w-0"><div className="font-semibold leading-tight">{f.nick}</div><div className="text-[11px] text-grape/60">{where(f)}</div></div>
          {f.on && f.w === 'planet' && f.at && <button className="btn btn-sun btn-sm" onClick={() => { closeOnline(); teleportToFriend(f); }}>✨ Go</button>}
          {f.on && f.w === 'mission' && <button className="btn btn-sun btn-sm" onClick={() => { setMissionWith(f.id); closeOnline(); if (location.pathname !== '/galaxy/') navigate(`/galaxy/#mission-with-${f.id}`); }}>🛰️ Join</button>}
          {f.on && f.w === 'island' && <button className="btn btn-sun btn-sm" onClick={() => { goWorld('island', f.id); closeOnline(); if (location.pathname !== '/play/') navigate('/play/'); }}>🏝️ Join</button>}
          {f.on && f.race && <button className="btn btn-sun btn-sm" onClick={() => { closeOnline(); setRaceWith(f.id); if (location.pathname !== '/galaxy/') navigate(`/galaxy/#race-with-${f.id}`); }}>🏁 Race</button>}
          {(f.lab || !!f.labs?.length) && <button className="btn btn-sky btn-sm" onClick={() => { closeOnline(); openFriendLab(f.id); }}>🏡 Lab</button>}
          {f.on && s.world && <button className="btn btn-white btn-sm" onClick={() => invite(f.id)}>💌 Invite</button>}
          <button className="text-xs text-grape/40 hover:text-candy" title="Remove friend" onClick={() => { if (confirm(`Remove ${f.nick} from your friends?`)) removeFriend(f.id); }}>✕</button>
        </div>
      ))}
    </div>
  );
};

const AddFriend: React.FC = () => {
  const s = useMmo();
  const [code, setCode] = useState('');
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#f1ebff] p-4 text-center">
        <div className="text-xs font-semibold text-grape/60">Your friend code</div>
        <div className="font-display text-4xl tracking-wider mt-1 select-all">{s.me?.code || '····-····'}</div>
        <p className="text-[12px] text-grape/70 mt-2">Share it with friends you know in real life, in person. Or ask your grown-up to send it to their grown-up.</p>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); if (code.replace(/[^a-z0-9]/gi, '').length === 8) { addFriend(code); setCode(''); } else toast('Friend codes have 8 letters and numbers', '🔢'); }}>
        <label className="text-sm font-semibold">Type your friend’s code</label>
        <div className="mt-1 flex gap-2">
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 9))} placeholder="ABCD-2345" inputMode="text" autoCapitalize="characters" autoComplete="off" spellCheck={false}
            className="flex-1 min-w-0 rounded-xl border-2 border-[#d9c9ff] px-3 py-2 font-display text-xl tracking-wider focus:outline-none focus:border-violet" />
          <button className="btn btn-sun">Add</button>
        </div>
      </form>
    </div>
  );
};

const Here: React.FC = () => {
  const s = useMmo();
  const [rep, setRep] = useState<{ id: number; nick: string } | null>(null);
  if (rep) return (
    <div>
      <p className="font-display text-lg">What happened with {rep.nick}?</p>
      <div className="mt-2 grid gap-2">{REPORT_REASONS.map((r, i) => <button key={r} className="text-left rounded-xl bg-[#f1ebff] hover:bg-sun px-3 py-2 text-sm font-semibold" onClick={() => { report(rep.id, i); block(rep.id); setRep(null); }}>{r}</button>)}</div>
      <p className="text-[12px] text-grape/60 mt-2">We’ll also block them so you won’t see each other. If something felt scary, tell a grown-up right now.</p>
      <button className="btn btn-white btn-sm mt-3" onClick={() => setRep(null)}>Cancel</button>
    </div>
  );
  if (!s.world) return <p className="text-sm">Go to Space Explorers, a friend’s lab or a race to see who’s there.</p>;
  return (
    <div className="space-y-2">
      <p className="text-sm text-grape/70">{s.roster.length ? `${s.roster.length} other scientist${s.roster.length > 1 ? 's' : ''} here with you.` : 'Nobody else is here right now.'}</p>
      {s.roster.map((r) => (
        <div key={r.id} className="flex items-center gap-2 rounded-2xl bg-[#f6f2ff] px-3 py-2">
          <span className="flex-1 font-semibold">{r.nick}{s.friends.some((f) => f.id === r.id) ? ' 🤝' : ''}</span>
          <button className="btn btn-white btn-sm" onClick={() => setRep(r)}>🚩 Report</button>
          <button className="btn btn-white btn-sm" onClick={() => { if (confirm(`Block ${r.nick}? You won’t see each other online.`)) block(r.id); }}>🚫 Block</button>
        </div>
      ))}
      <p className="text-[11px] text-grape/55 pt-1">Everyone here talks only with Planet Violet’s preset phrases. If anyone bothers you, tap Report.</p>
    </div>
  );
};

// ---------------------------------------------------------------- grown-ups only
export const GrownUpGate: React.FC<{ why?: string; onPass: () => void; onCancel?: () => void }> = ({ why, onPass, onCancel }) => {
  const q = useMemo(() => { const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4), c = 11 + Math.floor(Math.random() * 9); return { text: `${a} × ${b} + ${c}`, ans: a * b + c }; }, []);
  const [v, setV] = useState(''), [miss, setMiss] = useState(0), [lock, setLock] = useState(0);
  useEffect(() => { if (!lock) return; const t = setTimeout(() => setLock(0), 30000); return () => clearTimeout(t); }, [lock]);
  const check = (e: React.FormEvent) => { e.preventDefault(); if (Number(v) === q.ans) onPass(); else { setV(''); const m = miss + 1; setMiss(m); if (m >= 3) { setLock(Date.now()); setMiss(0); } soundFx.playDrip?.(); } };
  return (
    <form onSubmit={check} className="rounded-2xl bg-[#f1ebff] p-4">
      <div className="font-display text-lg">👨‍👩‍👧 Grown-ups only</div>
      {why && <p className="text-sm mt-1">{why}</p>}
      {lock ? <p className="mt-3 text-sm font-semibold">Too many tries. Please wait 30 seconds.</p> : (<>
        <label className="block mt-3 text-sm">Please answer: <b className="font-display text-xl">{q.text} = ?</b></label>
        <div className="mt-2 flex gap-2">
          <input value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" autoFocus aria-label="Answer" className="w-28 rounded-xl border-2 border-[#d9c9ff] px-3 py-2 font-display text-xl focus:outline-none focus:border-violet" />
          <button className="btn btn-sun">OK</button>
          {onCancel && <button type="button" className="btn btn-white" onClick={onCancel}>Back</button>}
        </div>
        {miss > 0 && <p className="text-xs text-candy mt-2">Not quite. Try again.</p>}
      </>)}
    </form>
  );
};

const MINUTES = [[0, 'No limit'], [30, '30 min'], [60, '1 hour'], [120, '2 hours']] as const;
const Check: React.FC<{ on: boolean; set: (v: boolean) => void; children: React.ReactNode }> = ({ on, set, children }) => (
  <label className="flex gap-3 items-start rounded-xl bg-white px-3 py-2.5 cursor-pointer border-2 border-[#e3d9ff] has-[:checked]:border-mint">
    <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="mt-1 w-5 h-5 accent-[#3ee0b5] shrink-0" />
    <span className="text-[14px] leading-snug">{children}</span>
  </label>
);

// first time: a grown-up turns online play on
const Setup: React.FC = () => {
  const [step, setStep] = useState<'ask' | 'gate' | 'consent' | 'nick'>('ask');
  const [agree, setAgree] = useState({ parent: false, notice: false, phrases: false, terms: false });
  const [fo, setFo] = useState(false), [races, setRaces] = useState(true), [approve, setApprove] = useState(true), [mins, setMins] = useState<number>(60);
  const all = agree.parent && agree.notice && agree.phrases && agree.terms;
  if (step === 'ask') return (
    <Shell title="🌍 Play online with friends!">
      <p>Play Space Explorers together, visit your friends’ labs and race your rockets!</p>
      <div className="mt-3 rounded-2xl bg-[#fff6d6] p-3 font-semibold">✋ First, ask a grown-up to turn on online play.</div>
      <div className="mt-4 flex flex-wrap gap-2"><button className="btn btn-sun" onClick={() => setStep('gate')}>👨‍👩‍👧 I’m a grown-up</button><button className="btn btn-white" onClick={closeOnline}>Maybe later</button></div>
    </Shell>
  );
  if (step === 'gate') return <Shell title="👨‍👩‍👧 For grown-ups"><GrownUpGate why="Online play needs a parent or guardian to turn it on." onPass={() => setStep('consent')} onCancel={() => setStep('ask')} /></Shell>;
  if (step === 'consent') return (
    <Shell title="Turn on online play">
      <div className="text-[14px] space-y-2">
        <p>Planet Violet Online lets kids play together in the browser. Here’s how we keep it safe:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li><b>No typing to other kids.</b> They talk only with preset phrases and emotes.</li>
          <li><b>No names, emails, photos or locations.</b> Nicknames come from word lists, like “Cosmic Otter 42”.</li>
          <li><b>Friends need a friend code</b> that kids swap in real life.</li>
          <li><b>Report and block</b> on every player, checked by a real grown-up.</li>
          <li>No ads, no purchases with real money, and nothing is ever sold or shared.</li>
        </ul>
        <p className="text-grape/70">Read the details: <Link to="/online-safety/" target="_blank" className="underline">Online safety guide</Link> · <Link to="/privacy/" target="_blank" className="underline">Privacy policy</Link> · <Link to="/terms/" target="_blank" className="underline">Terms & rules</Link></p>
      </div>
      <div className="mt-4 space-y-2">
        <Check on={agree.parent} set={(v) => setAgree({ ...agree, parent: v })}>I am this child’s <b>parent or legal guardian</b>, and I’m 18 or older.</Check>
        <Check on={agree.notice} set={(v) => setAgree({ ...agree, notice: v })}>I have read the <b>privacy policy</b> and know what online play stores (a random player number, the nickname, friend code, scientist look, rocket and shared lab).</Check>
        <Check on={agree.phrases} set={(v) => setAgree({ ...agree, phrases: v })}>I understand my child will <b>see other kids’ scientists and preset phrases</b>, and can’t type messages to them.</Check>
        <Check on={agree.terms} set={(v) => setAgree({ ...agree, terms: v })}>I agree to the <b>Terms of Use and Community Rules</b>, and I’ll talk with my child about being kind online.</Check>
      </div>
      <div className="mt-5 rounded-2xl bg-[#f6f2ff] p-3 space-y-3">
        <div className="font-display">Your settings <span className="text-xs font-sans text-grape/60">(change them any time in 🌍 → Grown-ups)</span></div>
        <div>
          <div className="text-sm font-semibold mb-1">Who can my child play with?</div>
          <div className="grid gap-1.5">
            {([[false, 'Any kid on Planet Violet', 'Kids meet others in shared worlds, with preset phrases only'], [true, 'Friends only', 'Only kids you’ve added with a friend code']] as const).map(([v, t, d]) => (
              <label key={t} className={`flex gap-2 items-start rounded-xl px-3 py-2 cursor-pointer border-2 ${fo === v ? 'border-violet bg-white' : 'border-transparent bg-white/60'}`}>
                <input type="radio" name="fo" checked={fo === v} onChange={() => setFo(v)} className="mt-1 accent-[#7c4dff]" /><span className="text-sm"><b>{t}</b><br /><span className="text-grape/60">{d}</span></span>
              </label>
            ))}
          </div>
        </div>
        <Check on={approve} set={setApprove}>A grown-up has to say yes to each new friend</Check>
        <Check on={races} set={setRaces}>Allow online rocket races</Check>
        <div className="flex flex-wrap items-center gap-2 text-sm"><span className="font-semibold">Online time each day:</span>{MINUTES.map(([m, l]) => <button key={m} onClick={() => setMins(m)} className={`rounded-lg px-2.5 py-1 font-semibold ${mins === m ? 'bg-violet text-white' : 'bg-white'}`}>{l}</button>)}</div>
      </div>
      <button disabled={!all} className={`btn btn-sun w-full mt-5 ${all ? '' : 'opacity-50 cursor-not-allowed'}`} onClick={() => setStep('nick')}>✅ Turn on online play</button>
      {!all && <p className="text-xs text-center text-grape/60 mt-2">Tick all four boxes to continue.</p>}
    </Shell>
  );
  return <NickPicker onDone={(pick) => {
    setFamily({ cv: CONSENT_VERSION, at: new Date().toISOString(), settings: { fo, races }, approveFriends: approve, minutes: mins, pick });
    offline = false; connect(); closeOnline(); soundFx.playFanfare?.(); toast('Online play is on! Have fun, scientist!', '🌍');
  }} />;
};

export const NickPicker: React.FC<{ onDone: (pick: [number, number]) => void; title?: string }> = ({ onDone, title = 'Pick your online nickname!' }) => {
  const make = () => Array.from({ length: 6 }, randomPick);
  const [opts, setOpts] = useState<[number, number][]>(make);
  const [sel, setSel] = useState<[number, number] | null>(null);
  return (
    <Shell title={title}>
      <p className="text-sm">Other kids will see this name. It’s made from fun words, so nobody knows your real name.</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {opts.map((o, i) => <button key={i} onClick={() => { setSel(o); soundFx.playPop?.(1.1); }} className={`rounded-2xl px-3 py-3 font-display text-base ${sel === o ? 'bg-sun shadow-[0_4px_0_#c98a00]' : 'bg-[#f1ebff] hover:bg-[#e6dcff]'}`}>{NICK_A[o[0]]} {NICK_N[o[1]]}</button>)}
      </div>
      <button className="mt-2 text-sm underline text-grape/70" onClick={() => { setOpts(make()); setSel(null); }}>🎲 Show me more</button>
      <p className="text-xs text-grape/60 mt-2">A number gets added at the end, like “{sel ? `${NICK_A[sel[0]]} ${NICK_N[sel[1]]}` : 'Cosmic Otter'} 42”.</p>
      <button disabled={!sel} className={`btn btn-sun w-full mt-4 ${sel ? '' : 'opacity-50'}`} onClick={() => sel && onDone(sel)}>🚀 That’s me!</button>
    </Shell>
  );
};

const Grownups: React.FC = () => {
  const [ok, setOk] = useState(false);
  if (!ok) return <GrownUpGate onPass={() => setOk(true)} />;
  return <ParentControls />;
};

export const ParentControls: React.FC = () => {
  const fam = useFamily()!, s = useMmo();
  const [naming, setNaming] = useState(false);
  const save = (f: Partial<Family>) => { const n = { ...fam, ...f }; setFamily(n); if (f.settings) updateSettings(n.settings); };
  useEffect(() => {
    if (!s.data) return;
    const blob = new Blob([JSON.stringify(s.data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'planet-violet-online-data.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }, [s.data]);
  if (naming) return <NickPicker title="Pick a new nickname" onDone={(pick) => { rename(pick); setNaming(false); toast('New nickname saved!', '✨'); }} />;
  const left = minutesLeft(fam);
  return (
    <div className="space-y-3 text-[14px]">
      <div className="rounded-2xl bg-[#f6f2ff] p-3">
        <div>Nickname: <b>{s.me?.nick || '…'}</b> · Friend code: <b>{s.me?.code || '…'}</b></div>
        <div>Friends: <b>{s.friends.length}</b>{s.friends.length ? ` (${s.friends.map((f) => f.nick).join(', ')})` : ''}</div>
        <div>Online time left today: <b>{left === Infinity ? 'no limit' : `${left} min`}</b></div>
        <button className="mt-1 text-xs underline" onClick={() => setNaming(true)}>Change nickname</button>
      </div>
      <div className="grid gap-1.5">
        <div className="font-semibold">Who can my child play with?</div>
        {([[false, 'Any kid on Planet Violet (preset phrases only)'], [true, 'Friends only']] as const).map(([v, t]) => (
          <label key={t} className="flex gap-2 items-center"><input type="radio" checked={fam.settings.fo === v} onChange={() => save({ settings: { ...fam.settings, fo: v } })} className="accent-[#7c4dff]" />{t}</label>
        ))}
      </div>
      <Check on={fam.approveFriends} set={(v) => save({ approveFriends: v })}>A grown-up has to say yes to each new friend</Check>
      <Check on={fam.settings.races} set={(v) => save({ settings: { ...fam.settings, races: v } })}>Allow online rocket races</Check>
      <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">Online time each day:</span>{MINUTES.map(([m, l]) => <button key={m} onClick={() => save({ minutes: m })} className={`rounded-lg px-2.5 py-1 font-semibold ${fam.minutes === m ? 'bg-violet text-white' : 'bg-[#f1ebff]'}`}>{l}</button>)}</div>
      <div className="pt-2 flex flex-wrap gap-2">
        <button className="btn btn-white btn-sm" disabled={s.status !== 'online'} onClick={() => requestData()}>⬇️ Download our online data</button>
        {fam.paused
          ? <button className="btn btn-mint btn-sm" onClick={() => { save({ paused: false }); connect(); }}>▶️ Turn online play back on</button>
          : <button className="btn btn-white btn-sm" onClick={() => { save({ paused: true }); disconnect(); }}>⏸️ Pause online play</button>}
        <button className="btn btn-sm" style={{ ['--c' as string]: '#ff5f7a', ['--e' as string]: '#b01e44' }} onClick={async () => {
          if (!confirm('Delete this child’s online scientist, friends and shared lab from our server, and turn off online play on this device? This can’t be undone. (Their offline game progress stays on this device.)')) return;
          await deleteEverything(); closeOnline(); toast('All online data was deleted.', '🗑️');
        }}>🗑️ Delete all online data</button>
      </div>
      <p className="text-[12px] text-grape/60">Questions? Read the <Link to="/online-safety/" className="underline" onClick={closeOnline}>online safety guide</Link> and <Link to="/privacy/" className="underline" onClick={closeOnline}>privacy policy</Link>.</p>
    </div>
  );
};
