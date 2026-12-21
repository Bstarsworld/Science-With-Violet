// Friends across the galaxy: tap a real kid to see their card, invite them to be friends, give a friend a gift,
// hear when a friend logs in, see which planet each friend is on, and teleport to them.
// No 3D code here. Everything rides on the live server's existing messages (see sendSide in mmo.ts).
import { useSyncExternalStore } from 'react';
import { navigate } from '../router';
import { toast, notify } from '../ui';
import { soundFx } from '../utils/audio';
import { getSpace, setSpace } from '../store/space';
import { getProgress, setProgress, spend, wallet } from '../store/progress';
import { JUNK, ROCK } from '../data/shop';
import { getMmo, subscribeMmo, sendSide, onSide, setFreqHook, answerFriend, addFriend, codeToNum, enc26, remotes, type FriendInfo } from './mmo';

// ---------------------------------------------------------------- the places kids can be
export const PLACES: Record<string, { name: string; emoji: string }> = {
  mercury: { name: 'Mercury', emoji: '🌑' }, venus: { name: 'Venus', emoji: '🟡' }, earth: { name: 'Earth', emoji: '🌍' },
  moon: { name: 'the Moon', emoji: '🌕' }, iss: { name: 'the Space Station', emoji: '🛰️' }, mars: { name: 'Mars', emoji: '🔴' },
  phobos: { name: 'Phobos', emoji: '🥔' }, ceres: { name: 'Ceres', emoji: '🪨' }, comet: { name: 'Comet 67P', emoji: '☄️' },
  jupiter: { name: 'Jupiter', emoji: '🟠' }, io: { name: 'Io', emoji: '🌋' }, europa: { name: 'Europa', emoji: '🧊' },
  ganymede: { name: 'Ganymede', emoji: '🪐' }, saturn: { name: 'Saturn', emoji: '🪐' }, titan: { name: 'Titan', emoji: '🟠' },
  enceladus: { name: 'Enceladus', emoji: '❄️' }, uranus: { name: 'Uranus', emoji: '🔵' }, neptune: { name: 'Neptune', emoji: '🔵' },
  triton: { name: 'Triton', emoji: '🌐' }, pluto: { name: 'Pluto', emoji: '🤍' },
};
export const placeName = (id: string | undefined) => (id && PLACES[id]?.name) || 'a planet';
/** where a friend is, in kid words */
export function whereIs(f: FriendInfo): { text: string; emoji: string } {
  if (!f.on) return { text: 'Offline', emoji: '💤' };
  if (f.race) return { text: 'Waiting to race', emoji: '🏁' };
  if (f.w === 'planet') return { text: `On ${placeName(f.at)}`, emoji: PLACES[f.at || '']?.emoji || '🪐' };
  if (f.w === 'island') return { text: 'Playing Space Explorers', emoji: '🏝️' };
  if (f.w === 'lab') return { text: 'In a lab', emoji: '🏡' };
  if (f.w === 'mission') return { text: 'On a team mission', emoji: '🛰️' };
  return { text: 'Flying in space', emoji: '🚀' };
}
/** online friends standing in planet towns, by planet */
export function friendsByPlanet(friends: FriendInfo[]): Record<string, FriendInfo[]> {
  const out: Record<string, FriendInfo[]> = {};
  for (const f of friends) if (f.on && f.w === 'planet' && f.at) (out[f.at] ||= []).push(f);
  return out;
}
/** "1 friend on Ceres, 2 friends on Venus" */
export function friendSummary(friends: FriendInfo[]): string {
  const by = friendsByPlanet(friends);
  const parts = Object.entries(by).map(([at, fs]) => `${fs.length} friend${fs.length > 1 ? 's' : ''} on ${placeName(at)}`);
  const other = friends.filter((f) => f.on && !(f.w === 'planet' && f.at)).length;
  if (other) parts.push(`${other} somewhere else`);
  return parts.join(', ');
}
export const myPlanet = (): string | null => { const w = getMmo().world; if (w?.w !== 'planet') return null; const m = /^planet:([a-z]+)/.exec(w.key); return m ? m[1] : null; };

// ---------------------------------------------------------------- tiny stores
type Card = { id: number; nick: string } | null;
type Offer = { id: number; nick: string; code: string; at: number; req?: boolean /* a waiting friend request (answer it, don't send a new one) */ };
type Tele = { planet: string; to?: number; n: number } | null;
let card: Card = null, offers: Offer[] = [], tele: Tele = null, finder = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((s) => s());
const sub = (l: () => void) => { subs.add(l); return () => { subs.delete(l); }; };
export const usePlayerCard = () => useSyncExternalStore(sub, () => card, () => null);
export const useOffers = () => useSyncExternalStore(sub, () => offers, () => offers);
export const useTeleport = () => useSyncExternalStore(sub, () => tele, () => null);
export const useFinder = () => useSyncExternalStore(sub, () => finder, () => false);
export const getTeleport = () => tele;

/** tapped another kid in the 3D world */
export function openPlayer(id: number) { const r = remotes.get(id); if (!r) return; card = { id, nick: r.nick }; emit(); soundFx.playPop?.(1.1); }
export const closePlayer = () => { card = null; emit(); };
/** the friend finder: who's online, where, and teleport buttons */
export const openFinder = () => { finder = true; emit(); soundFx.playWhoosh?.(); };
export const closeFinder = () => { finder = false; emit(); };

// ---------------------------------------------------------------- teleporting
/** teleport to a planet town; with a friend, into their crowd. Works from any page. */
export function teleportTo(planet: string, to?: number) {
  if (!PLACES[planet]) return;
  tele = { planet, to, n: Date.now() }; card = null; finder = false; emit();
  soundFx.playWhoosh?.();
  if (typeof location !== 'undefined' && location.pathname !== '/galaxy/') navigate('/galaxy/');
}
/** the planet town takes the friend to land next to (once) */
export function takeTeleport(planet: string): number | undefined {
  if (!tele || tele.planet !== planet) return undefined;
  const to = tele.to; tele = null; return to;
}
export function teleportToFriend(f: FriendInfo): boolean {
  if (!f.on) return false;
  if (f.w === 'planet' && f.at) { teleportTo(f.at, f.id); toast(`Teleporting to ${f.nick} on ${placeName(f.at)}!`, '✨'); return true; }
  return false;
}

// ---------------------------------------------------------------- friend invites by tapping
// kids I invited, and when (kept for a day, even if the page reloads, so their yes still finds me)
const ASK_KEY = 'swv-asked-v1', DAY = 24 * 3600 * 1000;
const asked = new Map<number, number>((() => { try { return (JSON.parse(localStorage.getItem(ASK_KEY) || '[]') as [number, number][]).filter(([, t]) => Date.now() - t < DAY); } catch { return []; } })());
function saveAsked() { try { localStorage.setItem(ASK_KEY, JSON.stringify([...asked].filter(([, t]) => Date.now() - t < DAY))); } catch { /* private mode */ } }
export function offerFriend(id: number): boolean {
  const s = getMmo(), me = s.me, r = remotes.get(id);
  // they already asked me? then this is a yes
  if (s.reqs.some((q) => q.id === id)) { answerFriend(id, true); offers = offers.filter((x) => x.id !== id); emit(); soundFx.playFanfare?.(); return true; }
  if (!me || !r) { toast('They left before you could ask. Try again!', '🪐'); return false; }
  if (s.friends.some((f) => f.id === id)) { toast(`You and ${r.nick} are already friends!`, '🤝'); return false; }
  const last = asked.get(id); if (last && Date.now() - last < 15000) { toast(`You asked ${r.nick} already. Wait for them to say yes!`, '💌'); return false; }
  const n = codeToNum(me.code), body = n === null ? null : enc26(n, 9);
  if (!body || !sendSide('f', id, body)) { toast('Couldn’t send that. Try again!', '🪐'); return false; }
  asked.set(id, Date.now()); saveAsked();
  toast(`Friend invite sent to ${r.nick}!`, '💌');
  return true;
}
export const hasAsked = (id: number) => { const t = asked.get(id); return !!t && Date.now() - t < 10 * 60000; };
/** say yes: if they already sent me a friend request, accept it; otherwise send mine (their device says yes right away) */
export function acceptOffer(o: Offer) {
  if (o.req || getMmo().reqs.some((q) => q.id === o.id)) answerFriend(o.id, true);
  else { asked.set(o.id, Date.now()); saveAsked(); addFriend(o.code); }
  offers = offers.filter((x) => x.id !== o.id); emit(); soundFx.playFanfare?.();
  toast(`You said yes to ${o.nick}! 🤝`, '🤝');
}
/** "No thanks" on a waiting request answers it; on an invite it just closes the note */
export function declineOffer(o: Offer) { if (o.req) answerFriend(o.id, false); offers = offers.filter((x) => x.id !== o.id); emit(); }
/** hide the pop-up note but keep the request waiting in the phone */
export function laterOffer(o: Offer) { offers = offers.filter((x) => x.id !== o.id); emit(); }
/** answer a waiting friend request from the phone */
export function answerRequest(id: number, yes: boolean) { answerFriend(id, yes); offers = offers.filter((x) => x.id !== id); emit(); if (yes) soundFx.playFanfare?.(); }

// ---------------------------------------------------------------- gifts between friends
export type Gift = { i: number; label: string; emoji: string; coins?: number; item?: string };
const COIN_GIFTS = [5, 10, 25];
const GIFT_CAP = 100; // coins a kid can give away each day
export function giftByIndex(i: number): Gift | null {
  if (i < COIN_GIFTS.length) return { i, label: `${COIN_GIFTS[i]} coins`, emoji: '🪙', coins: COIN_GIFTS[i] };
  if (i === COIN_GIFTS.length) return { i, label: ROCK.name, emoji: ROCK.emoji, item: ROCK.id };
  const j = JUNK[i - COIN_GIFTS.length - 1];
  return j ? { i, label: j.name, emoji: j.emoji, item: j.id } : null;
}
/** what I can give right now: coins, plus anything in my backpack */
export function myGifts(): Gift[] {
  const out: Gift[] = [], left = giftsLeft(), w = wallet(getProgress());
  COIN_GIFTS.forEach((c, i) => { if (c <= w && c <= left) out.push(giftByIndex(i)!); });
  const bag = getSpace().bag;
  for (let i = COIN_GIFTS.length; ; i++) { const g = giftByIndex(i); if (!g) break; if (g.item && (bag[g.item] || 0) > 0) out.push(g); }
  return out;
}
const GKEY = 'swv-gifts-v1';
const today = () => new Date().toISOString().slice(0, 10);
function given(): number { try { const g = JSON.parse(localStorage.getItem(GKEY) || 'null'); return g?.day === today() ? g.coins : 0; } catch { return 0; } }
export const giftsLeft = () => Math.max(0, GIFT_CAP - given());
function takeFromBag(id: string) { setSpace((q) => { const bag = { ...q.bag }; const n = (bag[id] || 0) - 1; if (n > 0) bag[id] = n; else delete bag[id]; return { bag }; }); }
let lastGift = 0;
export function giveGift(id: number, g: Gift): boolean {
  const s = getMmo(), f = s.friends.find((x) => x.id === id), r = remotes.get(id);
  if (!f) { toast('You can give gifts to friends.', '🎁'); return false; }
  if (!r) { toast(`${f.nick} needs to be here with you to get a gift.`, '🎁'); return false; }
  if (Date.now() - lastGift < 2500) return false;
  if (g.coins) {
    if (g.coins > giftsLeft()) { toast('That’s all the coins you can give today. Keep some for you!', '🪙'); return false; }
    if (!spend(g.coins)) { toast('Not enough coins for that gift.', '🪙'); return false; }
    try { localStorage.setItem(GKEY, JSON.stringify({ day: today(), coins: given() + g.coins })); } catch { /* ignore */ }
  } else if (g.item) {
    if (!(getSpace().bag[g.item] > 0)) return false;
    takeFromBag(g.item);
  }
  const ok = sendSide('g', id, enc26(g.i, 2)! + enc26(Math.floor(Math.random() * 676), 2)!);
  if (!ok) { // put it back
    if (g.coins) setProgress((p) => ({ spent: (p.spent || 0) - g.coins! }));
    else if (g.item) setSpace((q) => ({ bag: { ...q.bag, [g.item!]: (q.bag[g.item!] || 0) + 1 } }));
    toast('Couldn’t send that gift. Try again!', '🎁'); return false;
  }
  lastGift = Date.now();
  toast(`You gave ${f.nick} ${g.coins ? g.label : `a ${g.label}`}!`, '🎁'); soundFx.playChime?.(1.2);
  return true;
}

// ---------------------------------------------------------------- messages from other kids' devices
const seenGifts = new Set<string>();
onSide((m) => {
  const s = getMmo(), r = remotes.get(m.from); if (!r) return;
  if (m.kind === 'f') {
    if (s.friends.some((f) => f.id === m.from)) return;
    offers = [...offers.filter((o) => o.id !== m.from), { id: m.from, nick: r.nick, code: m.code, at: Date.now() }].slice(-3); emit();
    soundFx.playChime?.(1.3);
    return;
  }
  if (m.kind === 'g') {
    if (!s.friends.some((f) => f.id === m.from)) return; // gifts only come from friends
    const key = `${m.from}:${m.nonce}`; if (seenGifts.has(key)) return; seenGifts.add(key);
    const g = giftByIndex(m.gift); if (!g) return;
    if (g.coins) setProgress((p) => ({ spent: (p.spent || 0) - g.coins! }));
    else if (g.item) setSpace((q) => ({ bag: { ...q.bag, [g.item!]: (q.bag[g.item!] || 0) + 1 } }));
    toast(`${r.nick} gave you ${g.coins ? g.label : `a ${g.label}`}! 🎁`, g.emoji); soundFx.playFanfare?.();
  }
});
// a kid I invited said yes: their device sends a friend request, and mine says yes right away
// (anyone else's request pops up with Yes / No, and waits in the 📱 phone until it's answered)
setFreqHook((id, nick) => {
  const t = asked.get(id);
  if (t && Date.now() - t < DAY) { asked.delete(id); saveAsked(); answerFriend(id, true); return true; }
  offers = [...offers.filter((o) => o.id !== id), { id, nick, code: '', at: Date.now(), req: true }].slice(-3); emit();
  soundFx.playChime?.(1.3);
  return true;
});

// ---------------------------------------------------------------- "your friend logged in!"
let prev: Map<number, FriendInfo> | null = null, prevStatus = '';
// wait a moment after a friend logs in, so the note can say which planet they landed on
const arriving = new Set<number>();
function justOn(id: number) {
  if (arriving.has(id)) return; arriving.add(id);
  setTimeout(() => {
    arriving.delete(id);
    const f = getMmo().friends.find((x) => x.id === id); if (!f?.on) return;
    const w = whereIs(f), here = f.w === 'planet' && f.at === myPlanet();
    toast(`Your friend ${f.nick} just logged in! ${here ? 'They’re here with you!' : `${w.text}. Tap 🤝 to go see them.`}`, '🤝'); soundFx.playChime?.(1.4);
  }, 3000);
}
subscribeMmo(() => {
  const s = getMmo();
  if (s.status !== 'online') { if (prevStatus === 'online') prev = null; prevStatus = s.status; return; }
  prevStatus = s.status;
  if (!s.me) return;
  const now = new Map(s.friends.map((f) => [f.id, f]));
  if (prev === null) {
    prev = now;
    // friend requests waiting from before: pop them up (they stay in the 📱 phone too)
    if (s.reqs.length) { offers = [...offers.filter((o) => !s.reqs.some((q) => q.id === o.id)), ...s.reqs.map((q) => ({ id: q.id, nick: q.nick, code: '', at: Date.now(), req: true }))].slice(-3); emit(); }
    const on = s.friends.filter((f) => f.on);
    if (on.length === 1) toast(`Your friend ${on[0].nick} is online! ${whereIs(on[0]).text}.`, '🤝');
    else if (on.length > 1) toast(`${on.length} friends are online: ${friendSummary(s.friends)}.`, '🤝');
    return;
  }
  if (now === prev || s.friends.every((f) => prev!.get(f.id) === f)) { prev = now; return; }
  const here = myPlanet();
  for (const f of s.friends) {
    const p = prev.get(f.id);
    if (!p) { toast(`You and ${f.nick} are friends now!`, '🤝'); soundFx.playFanfare?.(); continue; }
    if (f.on && !p.on) { justOn(f.id); continue; }
    if (arriving.has(f.id)) continue; // the "logged in" note will say where they landed
    if (f.on && f.w === 'planet' && f.at && (p.w !== 'planet' || p.at !== f.at)) {
      if (f.at === here) { toast(`${f.nick} landed on ${placeName(f.at)} with you!`, '🤝'); soundFx.playChime?.(1.2); }
      else notify(`${f.nick} went to ${placeName(f.at)}.`, PLACES[f.at]?.emoji || '🪐');
    }
  }
  prev = now;
});
export type { Offer };
