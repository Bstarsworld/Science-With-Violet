// Friends in the game: the card you get when you tap another kid, the "wants to be friends" note,
// and the Teleport Center / friend finder (who's online, which planet, teleport there).
import React, { useEffect, useState } from 'react';
import { navigate } from '../router';
import { soundFx } from '../utils/audio';
import { RANKS } from '../data/ranks';
import { useMmo, useFamily, getMmo, subscribeMmo, phoneInvites, dismissInvite, talk, block, report, goWorld, setMissionWith, setRaceWith, remotes, rankOfLook, PHRASES, EMOTES, REPORT_REASONS, type FriendInfo } from '../net/mmo';
import {
  usePlayerCard, closePlayer, useOffers, acceptOffer, declineOffer, laterOffer, answerRequest, offerFriend, hasAsked, myGifts, giveGift, giftsLeft,
  useFinder, closeFinder, PLACES, whereIs, friendsByPlanet, friendSummary, teleportTo, teleportToFriend, myPlanet, type Gift, type Offer,
} from '../net/social';
import { openOnline, acceptInvite } from './Online';
import { setBellExtra, bumpBell } from '../ui';

const Sheet: React.FC<{ children: React.ReactNode; onClose: () => void; wide?: boolean }> = ({ children, onClose, wide }) => (
  <div className="fixed inset-0 z-[75] bg-night/55 backdrop-blur-[2px] grid place-items-center p-3 overflow-y-auto"
    onClick={onClose} onPointerDown={(e) => e.stopPropagation()} onPointerMove={(e) => e.stopPropagation()}>
    <div className={`card-solid text-grape w-full ${wide ? 'max-w-xl' : 'max-w-sm'} p-4 sm:p-5 pop-in max-h-[92svh] overflow-y-auto relative`} onClick={(e) => e.stopPropagation()}>
      <button aria-label="Close" className="absolute right-3 top-3 w-9 h-9 rounded-full bg-[#f1ebff] text-lg" onClick={onClose}>✕</button>
      {children}
    </div>
  </div>
);

// ---------------------------------------------------------------- tapping another kid
const QUICK = [0, 2, 3, 4, 11, 17]; // Hi! Follow me! Over here! Let's do science! Thank you! Bye!
const PlayerCard: React.FC<{ id: number; nick: string }> = ({ id, nick }) => {
  const s = useMmo();
  const [view, setView] = useState<'main' | 'gift' | 'report'>('main');
  const [, bump] = useState(0);
  const friend = s.friends.some((f) => f.id === id);
  const here = s.roster.some((r) => r.id === id);
  const rank = rankOfLook(remotes.get(id)?.look);
  useEffect(() => { if (!here) closePlayer(); }, [here]);
  const ask = () => { if (offerFriend(id)) bump((n) => n + 1); };
  const say = (i: number) => { talk('say', i); soundFx.playPop?.(1.2); closePlayer(); };
  if (view === 'report') return (
    <Sheet onClose={closePlayer}>
      <p className="font-display text-lg pr-10">What happened with {nick}?</p>
      <div className="mt-2 grid gap-2">{REPORT_REASONS.map((r, i) => <button key={r} className="text-left rounded-xl bg-[#f1ebff] hover:bg-sun px-3 py-2 text-sm font-semibold" onClick={() => { report(id, i); block(id); closePlayer(); }}>{r}</button>)}</div>
      <p className="text-[12px] text-grape/60 mt-2">We’ll also block them so you won’t see each other. If something felt scary, tell a grown-up right now.</p>
      <button className="btn btn-white btn-sm mt-3" onClick={() => setView('main')}>Back</button>
    </Sheet>
  );
  if (view === 'gift') {
    const gifts = myGifts();
    return (
      <Sheet onClose={closePlayer}>
        <div className="font-display text-xl pr-10">🎁 Give {nick} a gift</div>
        {gifts.length ? (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {gifts.map((g: Gift) => <button key={g.i} className="rounded-2xl bg-[#f1ebff] hover:bg-sun px-2 py-2 text-center" onClick={() => { if (giveGift(id, g)) closePlayer(); }}>
              <div className="text-3xl leading-none">{g.emoji}</div><div className="text-[12px] font-semibold mt-1 leading-tight">{g.label}</div>
            </button>)}
          </div>
        ) : <p className="mt-2 text-sm">Your backpack is empty and you’re out of coins to give. Collect space rocks and junk in space, then come back!</p>}
        <p className="text-[11px] text-grape/55 mt-2">You can give up to {giftsLeft()} more coins today.</p>
        <button className="btn btn-white btn-sm mt-3" onClick={() => setView('main')}>Back</button>
      </Sheet>
    );
  }
  return (
    <Sheet onClose={closePlayer}>
      <div className="flex items-center gap-3 pr-10">
        <div className="w-14 h-14 rounded-2xl bg-[#f1ebff] grid place-items-center text-3xl">{RANKS[rank].emoji}</div>
        <div className="min-w-0">
          <div className="font-display text-2xl leading-tight truncate">{nick}</div>
          <div className="text-[12px] text-grape/60">{RANKS[rank].name}{friend ? ' · 🤝 Your friend' : ''}</div>
        </div>
      </div>
      <div className="mt-4 grid gap-2">
        {!friend && (hasAsked(id)
          ? <div className="rounded-2xl bg-[#e6fff6] px-3 py-2 text-sm font-semibold">💌 You asked! Waiting for {nick} to say yes.</div>
          : <button className="btn btn-sun btn-lg" onClick={ask}>➕ Add friend</button>)}
        {friend && <button className="btn btn-sun btn-lg" onClick={() => setView('gift')}>🎁 Give a gift</button>}
      </div>
      <div className="mt-3 text-[12px] font-semibold text-grape/60">Say something</div>
      <div className="mt-1 grid grid-cols-2 gap-1.5">{QUICK.map((i) => <button key={i} className="rounded-xl bg-[#f1ebff] hover:bg-sun px-2 py-1.5 text-left text-[13px] font-semibold" onClick={() => say(i)}>{PHRASES[i].e} {PHRASES[i].t}</button>)}</div>
      <div className="mt-2 flex flex-wrap gap-1.5">{EMOTES.slice(0, 6).map((e, i) => <button key={e.id} title={e.t} className="w-10 h-10 rounded-xl bg-[#f1ebff] hover:bg-sun text-xl" onClick={() => { talk('emo', i); closePlayer(); }}>{e.e}</button>)}</div>
      <div className="mt-4 flex gap-3 text-[12px] text-grape/55">
        <button className="underline" onClick={() => setView('report')}>🚩 Report</button>
        <button className="underline" onClick={() => { if (confirm(`Block ${nick}? You won’t see each other online.`)) { block(id); closePlayer(); } }}>🚫 Block</button>
      </div>
    </Sheet>
  );
};

// ---------------------------------------------------------------- "wants to be friends!"
const OfferNote: React.FC<{ o: Offer }> = ({ o }) => {
  useEffect(() => { const t = setTimeout(() => laterOffer(o), 5 * 60000); return () => clearTimeout(t); }, [o]);
  return (
    <div className="pointer-events-auto pop-in w-[min(92vw,360px)] rounded-3xl bg-white text-grape p-3 shadow-[0_6px_0_#b9a3ff] ring-2 ring-[#e3d6ff]">
      <div className="font-display text-lg leading-tight">🤝 {o.nick} wants to be friends!</div>
      <p className="text-[11px] text-grape/60 mt-0.5">Only say yes to kids you know.</p>
      <div className="mt-2 flex gap-2">
        <button className="btn btn-mint btn-sm" onClick={() => acceptOffer(o)}>Yes!</button>
        <button className="btn btn-white btn-sm" onClick={() => declineOffer(o)}>No thanks</button>
        <button className="btn btn-white btn-sm" onClick={() => laterOffer(o)} title="It waits in your phone">Later 📱</button>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- Teleport Center + friend finder
const joinFriend = (f: FriendInfo, done: () => void) => {
  if (teleportToFriend(f)) return done();
  if (f.w === 'island') { goWorld('island', f.id); done(); if (location.pathname !== '/play/') navigate('/play/'); return; }
  if (f.w === 'mission') { setMissionWith(f.id); done(); if (location.pathname !== '/galaxy/') navigate(`/galaxy/#mission-with-${f.id}`); return; }
  if (f.race) { setRaceWith(f.id); done(); if (location.pathname !== '/galaxy/') navigate(`/galaxy/#race-with-${f.id}`); }
};
const canJoin = (f: FriendInfo) => f.on && ((f.w === 'planet' && !!f.at) || f.w === 'island' || f.w === 'mission' || !!f.race);

export const TeleportPanel: React.FC<{ onClose: () => void; center?: boolean; here?: string }> = ({ onClose, center, here: at }) => {
  const s = useMmo(), fam = useFamily();
  const here = at || myPlanet();
  const on = s.friends.filter((f) => f.on), off = s.friends.length - on.length;
  const by = friendsByPlanet(s.friends);
  const online = s.status === 'online';
  return (
    <Sheet onClose={onClose} wide>
      <div className="pr-10">
        <div className="kicker !text-candy">{center ? 'Beam anywhere in the galaxy' : 'Where are my friends?'}</div>
        <h2 className="font-display text-2xl sm:text-3xl leading-tight">{center ? '🌀 Teleport Center' : '🤝 Find my friends'}</h2>
      </div>
      <div className="mt-3 rounded-2xl bg-[#f6f2ff] p-3">
        {!fam ? <div className="text-sm">Play online to see where your friends are. <button className="underline font-semibold" onClick={() => { onClose(); openOnline(); }}>🌍 Play online</button></div>
          : !online ? <div className="text-sm">You’re offline right now. <button className="underline font-semibold" onClick={() => { onClose(); openOnline(); }}>🌍 Go online</button></div>
          : <>
            <div className="font-display text-lg leading-tight">{on.length ? `🤝 ${friendSummary(s.friends)}` : s.friends.length ? 'None of your friends are online right now.' : 'No friends yet! Tap another scientist to add them.'}</div>
            {on.length > 0 && <div className="mt-2 grid gap-1.5">
              {on.map((f) => { const w = whereIs(f); const same = f.w === 'planet' && f.at === here; return (
                <div key={f.id} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-mint shrink-0" />
                  <div className="flex-1 min-w-0"><div className="font-semibold leading-tight truncate">{f.nick}</div><div className="text-[12px] text-grape/60">{w.emoji} {w.text}</div></div>
                  {same ? <span className="text-[12px] font-semibold text-grape/60">Here with you!</span>
                    : canJoin(f) ? <button className="btn btn-sun btn-sm" onClick={() => joinFriend(f, onClose)}>✨ Teleport</button> : null}
                </div>); })}
            </div>}
            {off > 0 && <div className="text-[12px] text-grape/55 mt-2">💤 {off} friend{off > 1 ? 's' : ''} offline</div>}
          </>}
      </div>
      <div className="mt-4 font-display text-lg">🪐 Teleport to a planet</div>
      <div className="mt-2 grid grid-cols-3 sm:grid-cols-4 gap-1.5">
        {Object.entries(PLACES).map(([id, p]) => { const n = by[id]?.length || 0, me = id === here; return (
          <button key={id} disabled={me} onClick={() => { teleportTo(id); onClose(); }}
            className={`relative rounded-2xl px-2 py-2 text-center ${me ? 'bg-[#e6fff6] ring-2 ring-mint' : 'bg-[#f1ebff] hover:bg-sun'} ${n ? 'ring-2 ring-[#ff9ad0]' : ''}`}>
            <div className="text-2xl leading-none">{p.emoji}</div>
            <div className="text-[12px] font-semibold mt-1 leading-tight capitalize">{p.name.replace(/^the /, '')}</div>
            {me && <div className="text-[10px] text-grape/60">You’re here</div>}
            {n > 0 && <span className="absolute -top-1.5 -right-1.5 rounded-full bg-candy text-white text-[11px] font-bold px-1.5 py-0.5">🤝{n}</span>}
          </button>); })}
      </div>
    </Sheet>
  );
};

// ---------------------------------------------------------------- mounted once for the whole site
export const SocialHost: React.FC = () => {
  const card = usePlayerCard(), offers = useOffers(), finder = useFinder();
  return (<>
    {card && <PlayerCard key={card.id} id={card.id} nick={card.nick} />}
    {finder && <TeleportPanel onClose={closeFinder} />}
    {offers.length > 0 && <div className="fixed left-1/2 -translate-x-1/2 top-[68px] z-[74] flex flex-col gap-2 pointer-events-none">{offers.map((o) => <OfferNote key={o.id} o={o} />)}</div>}
  </>);
};

// ---------------------------------------------------------------- 📱 the phone: friend requests wait here until you answer them
const INV_WHAT: Record<string, string> = { lab: 'invited you to their home', island: 'invited you to Science Island', race: 'invited you to a rocket race', mission: 'invited you to their team mission', planet: 'invited you to come play' };
const INV_GO: Record<string, string> = { lab: '🏡 Visit', island: '🏝️ Go', race: '🏁 Race', mission: '🛰️ Join', planet: '✨ Go' };
const PhoneRequests: React.FC<{ close: () => void }> = ({ close }) => {
  const s = useMmo();
  const inv = phoneInvites();
  if (!s.reqs.length && !inv.length) return null;
  return (
    <>
    {inv.length > 0 && (
      <div className="mb-1 rounded-xl bg-[#fff6d6] p-2">
        <div className="px-1 font-display">💌 Invites</div>
        {inv.slice().reverse().map((i) => (
          <div key={`${i.id}:${i.w}`} className="flex items-center gap-2 px-1 py-1.5 border-t border-white text-sm">
            <div className="flex-1"><b>{i.nick}</b> {INV_WHAT[i.w] || 'invited you'}</div>
            <button className="btn btn-sun btn-sm" onClick={() => { close(); acceptInvite(i); }}>{INV_GO[i.w] || 'Go!'}</button>
            <button className="btn btn-white btn-sm" aria-label="No thanks" onClick={() => dismissInvite(i.id, i.w)}>✕</button>
          </div>
        ))}
      </div>
    )}
    {s.reqs.length > 0 && (
    <div className="mb-1 rounded-xl bg-[#effff7] p-2">
      <div className="px-1 font-display">🤝 Friend requests</div>
      {s.reqs.map((q) => (
        <div key={q.id} className="flex items-center gap-2 px-1 py-1.5 border-t border-white text-sm">
          <div className="flex-1"><b>{q.nick}</b> wants to be friends</div>
          <button className="btn btn-mint btn-sm" onClick={() => answerRequest(q.id, true)}>Yes!</button>
          <button className="btn btn-white btn-sm" onClick={() => answerRequest(q.id, false)}>No</button>
        </div>
      ))}
      <p className="px-1 pt-1 text-[11px] text-grape/60">Only say yes to kids you know.</p>
    </div>
    )}
    </>
  );
};
setBellExtra({ count: () => getMmo().reqs.length + phoneInvites().length, Panel: PhoneRequests });
subscribeMmo(() => bumpBell());
