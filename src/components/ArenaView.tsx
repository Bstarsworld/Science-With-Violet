// The Moon BattleBot Arena screens: build your robots, play solo against robot bots, or play online with
// friends on the Moon. Online matches start by themselves: a duel as soon as 2 kids step in, tag team at 4,
// and the big games once everyone in the lobby taps Ready. Each kid's browser runs its own robot.
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useProgress, wallet } from '../store/progress';
import { useBots, getBots, setBots, myBot, buyPart, editBot, newBay, matchDone } from '../store/bots';
import { BOT_COLORS, BOT_NAMES, BAY_PRICE, MODES, MODE_IDS, ARENA_FACTS, partsFor, botPart, botStats, STARTER, botCode, fromCode, decode, encode, F, type BotBuild, type Mode, type PartSlot } from '../data/bots';
import { useMmo, remotes, move } from '../net/mmo';
import { TalkBar } from './Online';
import { Joystick, HoldButton } from './Joystick';
import { soundFx } from '../utils/audio';
import { toast } from '../ui';
import { coarse } from './Universe';
import type { ArenaPlayer, ArenaInput, ArenaHud, ArenaEnd, ArenaEvents } from '../three/Arena';

const ArenaScene = lazy(() => import('../three/Arena'));
const BotPreview = lazy(() => import('../three/Arena').then((m) => ({ default: m.BotPreview })));
type Screen = 'home' | 'garage' | 'lobby' | 'match' | 'end';
const SLOT_TABS: { id: PartSlot; name: string }[] = [{ id: 'chassis', name: '🤖 Body' }, { id: 'weapon', name: '🥊 Weapon' }, { id: 'armor', name: '🛡️ Armor' }, { id: 'wheels', name: '⚫ Wheels' }, { id: 'top', name: '🌀 Spin top' }];

const pick = <T,>(l: T[], i: number) => l[i % l.length];
// robot bots grow with you: a brand-new builder meets robots made of the free starter parts (driven gently),
// and each win lets them use better parts, up to full strength after 8 wins. A bot never gets a part that costs
// more than both the one you have in that slot and what your wins allow.
function robotBot(i: number, team: number, mine: BotBuild, skill: number): ArenaPlayer {
  const part = (slot: PartSlot, k: number) => {
    const cap = Math.max(botPart(mine[slot]).price, Math.round(skill * 140));
    return pick(partsFor(slot).filter((p) => p.price <= cap), k).id;
  };
  return {
    key: `bot${i}`, kind: 'bot', nick: pick(BOT_NAMES, i * 5 + 3), team, skill,
    build: { name: 0, chassis: part('chassis', i + 1), weapon: part('weapon', i * 2 + 1), armor: part('armor', i), wheels: part('wheels', i + 2), top: part('top', i + 1), color: (i * 3 + 1) % 10 },
  };
}
function soloPlayers(mode: Mode, mine: BotBuild): ArenaPlayer[] {
  const skill = Math.min(1, getBots().wins / 8);
  const out: ArenaPlayer[] = [{ key: 'me', kind: 'me', nick: 'You', build: mine, team: 0 }];
  for (let i = 0; i < mode.bots; i++) out.push(robotBot(i, mode.teams ? (i < mode.mates ? 0 : 1) : 0, mine, skill));
  return out;
}
// Tag Team with fewer than 4 kids online: robot bots fill the empty seats. Every kid's tablet runs its own copy of
// them, built the same way on every screen (starter parts, medium skill), so they look and fight the same for everyone.
const COOP_SKILL = 0.35;

export const ArenaView: React.FC<{ onExit: () => void }> = ({ onExit }) => {
  const mmo = useMmo();
  const online = mmo.status === 'online' && mmo.world?.w === 'planet' && !!mmo.me;
  const [screen, setScreen] = useState<Screen>('home');
  const [mode, setMode] = useState<Mode>(MODES[0]);
  const [players, setPlayers] = useState<ArenaPlayer[]>([]);
  const [isOnline, setIsOnline] = useState(false);
  const [startAt, setStartAt] = useState(0);
  const [matchKey, setMatchKey] = useState(0);
  const [hud, setHud] = useState<ArenaHud | null>(null);
  const [end, setEnd] = useState<(ArenaEnd & { coins: number }) | null>(null);
  const [ready, setReady] = useState(false);
  const [foundAt, setFoundAt] = useState<number | null>(null); // 'Match found!': wait a moment so every kid's screen sees the same lobby
  const [now, setNow] = useState(performance.now());
  const input = useRef<ArenaInput>({ x: 0, y: 0, attack: false, boost: false, keys: {} });
  const touch = useMemo(() => coarse(), []);
  const fact = useMemo(() => ARENA_FACTS[Math.floor(Math.random() * ARENA_FACTS.length)], []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => { input.current.keys[e.key.toLowerCase()] = true; if (e.key === ' ' && screen === 'match') e.preventDefault(); };
    const up = (e: KeyboardEvent) => { input.current.keys[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [screen]);
  useEffect(() => { const t = setInterval(() => setNow(performance.now()), 250); return () => clearInterval(t); }, []);

  const start = (m: Mode, list: ArenaPlayer[], onl: boolean) => {
    input.current = { x: 0, y: 0, attack: false, boost: false, keys: {} };
    setMode(m); setPlayers(list); setIsOnline(onl); setHud(null); setEnd(null); setStartAt(performance.now() + 3500); setMatchKey((k) => k + 1); setScreen('match'); soundFx.playWhoosh?.();
  };
  const playSolo = (m: Mode) => start(m, soloPlayers(m, myBot()), false);

  // ---------------- online lobby: who's waiting for which game (read from the 7 numbers they send)
  const mi = MODE_IDS.indexOf(mode.id);
  const lobby = useMemo(() => {
    if (!online || screen !== 'lobby') return { queued: [] as { id: number; nick: string; ready: boolean; robot: number; me: boolean }[], busy: false, counts: {} as Record<string, number> };
    const counts: Record<string, number> = {}; const queued: { id: number; nick: string; ready: boolean; robot: number; me: boolean }[] = []; let busy = false;
    for (const r of mmo.roster) {
      const d = remotes.get(r.id)?.d; const x = d ? decode(d) : null; if (!x) continue;
      const id = MODE_IDS[x.mode]; if (x.stage === 0) counts[id] = (counts[id] || 0) + 1;
      if (x.mode !== mi) continue;
      if (x.stage === 1) busy = true; else if (x.stage === 0) queued.push({ id: r.id, nick: r.nick, ready: !!(x.flags & F.ready), robot: x.robot, me: false });
    }
    queued.push({ id: mmo.me!.id, nick: `${mmo.me!.nick} (you)`, ready, robot: botCode(myBot()), me: true });
    queued.sort((a, b) => a.id - b.id);
    return { queued, busy, counts };
  }, [online, screen, mmo.roster, mmo.me, mi, ready, now]); // eslint-disable-line react-hooks/exhaustive-deps

  // while I'm in the lobby, tell everyone which game I'm waiting for
  useEffect(() => {
    if (!online || screen !== 'lobby') return;
    const send = () => move(encode(mi, 0, 0, 0, 0, 0, 100, (ready ? F.ready : 0) | (foundAt ? F.attack : 0), 0, 0, botCode(myBot())));
    send(); const t = setInterval(send, 300); return () => clearInterval(t);
  }, [online, screen, mi, ready, foundAt]);

  // not in the lobby or a match (garage, results, menus): tell the others I'm not waiting, so nobody starts a game with me
  useEffect(() => {
    if (!online || screen === 'lobby' || screen === 'match') return;
    const send = () => move(encode(mi, 2, 0, 0, 0, 0, 100, 0, 0, 0, botCode(myBot())));
    send(); const t = setInterval(send, 1500); return () => clearInterval(t);
  }, [online, screen, mi]);

  // start the match when the lobby is full enough (every kid's browser decides the same way)
  const found = useRef<typeof lobby.queued | null>(null);
  useEffect(() => {
    const cancel = () => { if (foundAt) { setFoundAt(null); found.current = null; } };
    if (!online || screen !== 'lobby') { cancel(); return; }
    if (!foundAt) {
      if (lobby.busy) return;
      const q = lobby.queued; let take: typeof q = [];
      // Tag Team: 4 kids, or 2-3 kids who all tap Ready team up and robot bots fill the other seats
      const coop = mode.id === 'tag' && q.length >= 2 && q.length < mode.need && q.every((x) => x.ready);
      if (mode.fixed) { if (q.length >= mode.need) take = q.slice(0, mode.need); else if (coop) take = q; }
      else if (q.length >= mode.need && q.every((x) => x.ready)) take = q;
      if (!take.some((x) => x.me)) return;
      found.current = take; setFoundAt(performance.now() + 1600); soundFx.playChime?.(1.4); return; // everyone keeps saying 'waiting' for a moment, so all screens agree
    }
    // match found: go when the moment is up, or as soon as one of the others has already started
    const take = found.current || [];
    const st = (id: number) => { const d = remotes.get(id)?.d; const x = d ? decode(d) : null; return x && x.mode === mi ? x.stage : -1; };
    const others = take.filter((x) => !x.me);
    if (others.some((x) => st(x.id) !== 0 && st(x.id) !== 1)) { cancel(); return; } // someone left
    if (performance.now() < foundAt && !others.some((x) => st(x.id) === 1)) return;
    setFoundAt(null); found.current = null;
    const fill = mode.fixed ? Math.max(0, mode.need - take.length) : 0; // empty seats get robot bots (Tag Team only)
    const team = (i: number) => (!mode.teams ? 0 : fill && take.length === 2 ? 0 : i % 2); // 2 kids play on the same team
    const list: ArenaPlayer[] = take.map((x, i) => ({ key: x.me ? 'me' : `r${x.id}`, kind: x.me ? 'me' : 'remote', id: x.id, nick: x.me ? 'You' : x.nick, build: x.me ? myBot() : fromCode(x.robot), team: team(i) }));
    for (let j = 0; j < fill; j++) list.push(robotBot(j, 1, STARTER, COOP_SKILL));
    setReady(false); start(mode, list, true);
  }, [lobby, online, screen, mode, foundAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const ev = useMemo<ArenaEvents>(() => ({
    onHud: (h) => setHud(h),
    onSay: (text, emoji) => toast(text, emoji),
    onEnd: (e) => { const coins = matchDone({ won: e.won, kos: e.kos, caps: e.caps, online: isOnline }); if (e.won) soundFx.playFanfare?.(); setEnd({ ...e, coins }); setScreen('end'); },
  }), [isOnline]);

  const exit = () => { input.current = { x: 0, y: 0, attack: false, boost: false, keys: {} }; onExit(); };

  return (
    <div className="fixed inset-0 z-[60] bg-[#0b0820] text-white overflow-hidden">
      {screen === 'match' && (
        <>
          <Suspense fallback={<div className="absolute inset-0 grid place-items-center font-display text-xl">Opening the arena…</div>}>
            <ArenaScene mode={mode} players={players} input={input} ev={ev} startAt={startAt} online={isOnline} matchKey={matchKey} />
          </Suspense>
          {/* top: everybody's health */}
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 flex flex-wrap justify-center gap-1.5 max-w-[96vw] pointer-events-none">
            {hud?.ents.map((e) => (
              <div key={e.key} className={`rounded-xl px-2 py-1 text-[11px] font-bold min-w-[92px] ${e.out ? 'bg-black/50 opacity-60' : 'bg-black/45'}`} style={{ borderBottom: `3px solid ${e.color}` }}>
                <div className="truncate max-w-[120px]">{e.me ? '⭐ You' : e.nick}{e.carry ? ' 🚩' : ''}{mode.respawn ? ` · ${e.pts}` : ''}</div>
                <div className="h-1.5 rounded-full bg-white/20 overflow-hidden mt-0.5"><div className="h-full" style={{ width: `${(e.hp / e.max) * 100}%`, background: e.hp / e.max > 0.4 ? '#3ee0b5' : '#ff5f5f' }} /></div>
              </div>
            ))}
          </div>
          <div className="absolute top-3 left-3 z-10 font-display text-sm bg-black/40 rounded-xl px-3 py-1.5 pointer-events-none">
            {mode.emoji} {mode.name}<br />⏱️ {hud ? `${Math.floor(hud.left / 60)}:${String(Math.floor(hud.left % 60)).padStart(2, '0')}` : '3:00'}
            {mode.id === 'ctf' && hud && <><br /><span className="text-[#46c2ff]">Blue {hud.teamPts[0]}</span> · <span className="text-[#ff5f5f]">Red {hud.teamPts[1]}</span> <span className="text-white/60">(first to 3)</span></>}
            {mode.id === 'koth' && <><br /><span className="text-white/70">first to 30 👑</span></>}
          </div>
          <button className="absolute top-3 right-3 z-10 btn btn-white btn-sm" onClick={() => { setScreen(isOnline ? 'lobby' : 'home'); }}>✖ Quit</button>
          {startAt > now && <div className="absolute inset-0 z-10 grid place-items-center pointer-events-none"><div className="text-center"><div className="font-display text-8xl drop-shadow-lg">{Math.ceil((startAt - now) / 1000)}</div><p className="mt-2 max-w-md mx-auto text-sm bg-black/40 rounded-xl p-2">{mode.how}</p></div></div>}
          {/* my charge bar */}
          <div className="absolute left-1/2 -translate-x-1/2 bottom-4 z-10 w-56 pointer-events-none">
            <div className="text-[11px] font-bold text-center mb-0.5">⚡ {mode.id === 'spin' ? 'Dash' : 'Weapon + boost'} power</div>
            <div className="h-2.5 rounded-full bg-white/20 overflow-hidden"><div className="h-full bg-sun" style={{ width: `${hud?.charge ?? 100}%` }} /></div>
            {!touch && <div className="text-[10px] text-white/60 text-center mt-1">WASD / arrows drive · Space attacks · Shift boosts</div>}
          </div>
          {touch && <>
            <Joystick input={input} className="left-5 bottom-6" />
            <div className="absolute right-4 bottom-5 z-20 flex gap-3">
              <HoldButton label="Boost" emoji="⚡" color="bg-sky" onHold={(on) => { input.current.boost = on; }} />
              <HoldButton label={mode.id === 'spin' ? 'Dash' : 'Attack'} emoji={mode.id === 'spin' ? '🌀' : '💥'} onHold={(on) => { input.current.attack = on; }} />
            </div>
          </>}
        </>
      )}

      {screen !== 'match' && (
        <div className="absolute inset-0 overflow-y-auto">
          <div className="max-w-3xl mx-auto p-4 sm:p-6 pb-24">
            <div className="flex items-center gap-3">
              <div className="text-5xl">🤖</div>
              <div className="flex-1"><div className="text-xs font-bold tracking-widest text-candy uppercase">On the Moon</div><h2 className="font-display text-2xl sm:text-3xl leading-tight">Tranquility BattleBot Arena</h2></div>
              <div className="font-display text-sm bg-white/10 rounded-xl px-3 py-1.5">🪙 <Coins /></div>
              <button className="btn btn-white btn-sm" onClick={exit}>🚪 Leave</button>
            </div>

            {screen === 'home' && <Home online={online} onSolo={playSolo} onOnline={(m) => { setMode(m); setReady(false); setScreen('lobby'); }} onGarage={() => setScreen('garage')} fact={fact} />}
            {screen === 'garage' && <Garage onBack={() => setScreen('home')} />}
            {screen === 'lobby' && (
              <div className="mt-4">
                <div className="flex gap-2 flex-wrap">{MODES.map((m) => <button key={m.id} className={`btn btn-sm ${m.id === mode.id ? 'btn-sun' : 'btn-white'}`} onClick={() => { setMode(m); setReady(false); }}>{m.emoji} {m.name}{lobby.counts[m.id] ? ` · ${lobby.counts[m.id]} waiting` : ''}</button>)}</div>
                <div className="mt-3 rounded-3xl bg-white/10 p-4">
                  <div className="font-display text-xl">{mode.emoji} {mode.name}</div>
                  <p className="text-sm text-white/80">{mode.how}</p>
                  {foundAt && <p className="mt-2 rounded-xl bg-mint/30 p-2 font-display text-lg animate-pulse">⚔️ Match found! Get ready…</p>}
                  {lobby.busy && <p className="mt-2 rounded-xl bg-sun/20 p-2 text-sm">⚔️ A match is going on right now. You’re next in line!</p>}
                  <div className="mt-3 grid gap-1.5">{lobby.queued.map((q, i) => (
                    <div key={q.id} className="rounded-xl bg-white/10 px-3 py-2 flex items-center gap-2 text-sm">
                      <span className="text-lg">{mode.teams ? (i % 2 && !(mode.id === 'tag' && lobby.queued.length < 4) ? '🔴' : '🔵') : '🤖'}</span><b className="flex-1 truncate">{q.nick}</b>
                      {(!mode.fixed || mode.id === 'tag') && <span>{q.ready ? '✅ Ready' : '⏳ Getting ready'}</span>}
                    </div>))}</div>
                  <p className="mt-2 text-xs text-white/70">{mode.id === 'tag' ? `Starts as soon as 4 players are here (${lobby.queued.length}/4). Only 2 or 3 of you? Everyone tap Ready and you team up against robot bots!` : mode.fixed ? `Starts as soon as ${mode.need} players are here (${lobby.queued.length}/${mode.need}).` : `Starts when at least ${mode.need} players are here and everyone taps Ready.`} Tip: invite your friends to the Moon from the 🌍 Online menu!</p>
                  {(!mode.fixed || mode.id === 'tag') && <button className={`btn mt-3 w-full ${ready ? 'btn-white' : 'btn-sun'}`} onClick={() => setReady((r) => !r)}>{ready ? '✋ Not ready yet' : '✅ I’m ready!'}</button>}
                  <button className="btn btn-white mt-2 w-full" onClick={() => playSolo(mode)}>🤖 Play with robot bots instead</button>
                </div>
                <TalkBar className="mt-3" />
                <button className="btn btn-white mt-3" onClick={() => setScreen('home')}>← Back</button>
              </div>
            )}
            {screen === 'end' && end && (
              <div className="mt-6 rounded-3xl bg-white text-grape p-6 text-center">
                <div className="text-6xl">{end.won ? '🏆' : '🤖'}</div>
                <h3 className="font-display text-3xl mt-2">{end.title}</h3>
                <p className="mt-2">{end.kos ? `💥 ${end.kos} knockout${end.kos === 1 ? '' : 's'} · ` : ''}{end.caps ? `🚩 ${end.caps} capture${end.caps === 1 ? '' : 's'} · ` : ''}You earned <b>🪙 {end.coins} Science Coins</b>!</p>
                <p className="mt-3 text-sm text-grape/70">{fact}</p>
                <div className="mt-4 flex flex-wrap gap-2 justify-center">
                  <button className="btn btn-sun" onClick={() => (isOnline ? (setReady(false), setScreen('lobby')) : playSolo(mode))}>🔁 Play again</button>
                  <button className="btn btn-white" onClick={() => setScreen('garage')}>🔧 Upgrade my robot</button>
                  <button className="btn btn-white" onClick={() => setScreen('home')}>🏟️ Other games</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const Coins: React.FC = () => { const p = useProgress(); return <>{wallet(p)}</>; };

const Home: React.FC<{ online: boolean; onSolo: (m: Mode) => void; onOnline: (m: Mode) => void; onGarage: () => void; fact: string }> = ({ online, onSolo, onOnline, onGarage, fact }) => {
  const b = useBots(), bot = myBot(b);
  return (
    <div className="mt-4 grid gap-3">
      <div className="rounded-3xl bg-white/10 p-4 flex items-center gap-3">
        <div className="w-28 h-24 shrink-0 rounded-2xl bg-black/30 overflow-hidden"><Suspense fallback={null}><BotPreview build={bot} /></Suspense></div>
        <div className="flex-1"><div className="font-display text-lg">{BOT_NAMES[bot.name % BOT_NAMES.length]}</div><div className="text-xs text-white/70">🏆 {b.wins} wins · 🎮 {b.played} matches · 💥 {b.kos} knockouts</div></div>
        <button className="btn btn-sun" onClick={onGarage}>🔧 Robot Garage</button>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">{MODES.map((m) => (
        <div key={m.id} className="rounded-3xl bg-white text-grape p-4">
          <div className="font-display text-lg">{m.emoji} {m.name}</div>
          <p className="text-sm mt-1">{m.how}</p>
          <div className="mt-3 flex gap-2 flex-wrap">
            <button className="btn btn-sun btn-sm" onClick={() => onSolo(m)}>🤖 vs robot bots</button>
            {online && <button className="btn btn-sky btn-sm" onClick={() => onOnline(m)}>🌍 Play online</button>}
          </div>
        </div>))}</div>
      {!online && <p className="text-sm text-white/70">🌍 Turn on online play (top of the screen) to battle friends and family who are on the Moon too.</p>}
      <p className="text-sm rounded-2xl bg-white/10 p-3">🌙 {fact}</p>
    </div>
  );
};

const Garage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const b = useBots(), p = useProgress();
  const [tab, setTab] = useState<PartSlot>('chassis');
  const i = Math.min(b.pick, b.robots.length - 1), bot = b.robots[i], st = botStats(bot);
  const equip = (id: string) => editBot(i, { [tab]: id } as Partial<BotBuild>);
  const bar = (label: string, v: number, max: number) => <div className="text-[11px]"><div className="flex justify-between"><span>{label}</span><span>{Math.round(v)}</span></div><div className="h-1.5 rounded-full bg-white/20"><div className="h-full rounded-full bg-sun" style={{ width: `${Math.min(100, (v / max) * 100)}%` }} /></div></div>;
  return (
    <div className="mt-4">
      <div className="flex gap-2 flex-wrap items-center">
        {b.robots.map((r, k) => <button key={k} className={`btn btn-sm ${k === i ? 'btn-sun' : 'btn-white'}`} onClick={() => setBots(() => ({ pick: k }))}>🤖 {BOT_NAMES[r.name % BOT_NAMES.length]}</button>)}
        {BAY_PRICE[b.robots.length] !== undefined && <button className="btn btn-sm btn-sky" onClick={() => { if (newBay()) { soundFx.playFanfare?.(); toast('New robot bay! Build a second robot.', '🤖'); } else toast('Not enough Science Coins yet. Win matches to earn more!', '🪙'); }}>➕ New robot · 🪙 {BAY_PRICE[b.robots.length]}</button>}
      </div>
      <div className="mt-3 grid sm:grid-cols-[260px_1fr] gap-3">
        <div className="rounded-3xl bg-white/10 p-3">
          <div className="h-48 rounded-2xl bg-black/30 overflow-hidden"><Suspense fallback={null}><BotPreview build={bot} spin={tab === 'top'} /></Suspense></div>
          <div className="mt-2 flex items-center gap-2"><button className="btn btn-white btn-sm" onClick={() => editBot(i, { name: (bot.name + 1) % BOT_NAMES.length })}>🎲</button><div className="font-display flex-1 truncate">{BOT_NAMES[bot.name % BOT_NAMES.length]}</div></div>
          <div className="mt-2 flex flex-wrap gap-1">{BOT_COLORS.map((c, k) => <button key={c} aria-label={`Paint ${k}`} className={`w-7 h-7 rounded-full border-2 ${bot.color === k ? 'border-white scale-110' : 'border-white/30'}`} style={{ background: c }} onClick={() => editBot(i, { color: k })} />)}</div>
          <div className="mt-3 grid gap-1.5">{bar('❤️ Health', st.hp, 170)}{bar('💨 Speed', st.speed * 10, 120)}{bar('💥 Hit power', st.power, 45)}{bar('🌀 Spin', st.spin, 140)}</div>
        </div>
        <div>
          <div className="flex gap-1.5 flex-wrap">{SLOT_TABS.map((t) => <button key={t.id} className={`btn btn-sm ${tab === t.id ? 'btn-sun' : 'btn-white'}`} onClick={() => setTab(t.id)}>{t.name}</button>)}</div>
          <div className="mt-2 grid gap-2">{partsFor(tab).map((part) => {
            const own = b.parts.includes(part.id), on = bot[tab] === part.id;
            return (
              <div key={part.id} className={`rounded-2xl p-3 ${on ? 'bg-sun/25 ring-2 ring-sun' : 'bg-white/10'}`}>
                <div className="flex items-center gap-2 flex-wrap"><span className="text-2xl">{part.emoji}</span><b className="flex-1 min-w-[120px]">{part.name}</b>
                  {on ? <span className="text-sm">✅ On your robot</span> : own ? <button className="btn btn-white btn-sm" onClick={() => equip(part.id)}>Put it on</button>
                    : <button className="btn btn-sun btn-sm" onClick={() => { if (wallet(p) < part.price) { toast('Not enough Science Coins yet. Win matches to earn more!', '🪙'); return; } if (buyPart(part.id, part.price)) { equip(part.id); soundFx.playFanfare?.(); toast(`${part.emoji} ${part.name}! ${part.fact}`, '🔧'); } }}>Buy · 🪙 {part.price}</button>}
                </div>
                <p className="text-[12px] text-white/75 mt-1">{part.fact}</p>
              </div>);
          })}</div>
        </div>
      </div>
      <button className="btn btn-white mt-3" onClick={onBack}>← Back</button>
    </div>
  );
};
