// A town on a planet: the guide's missions (the survival mission comes first), and the buildings —
// Recycling Center, Rocket Mechanic, Trading Post, Real Estate, Vehicle Garage and your homes.
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { navigate } from '../router';
import { useProgress, addStars, addOnce, spend, wallet, DEFAULT_LOOK } from '../store/progress';
import { useSpace, getSpace, setSpace, markSurvived, markQuest, recycleAll, refuel, repair, buyVehicle, buyPet, buyOutfit, logProbe, bagCount, bagSize, seeRocket, parkVehicle, learnFact, chooseRide, stash } from '../store/space';
import { ridesFor, rideById, isBoat, type Ride } from '../data/vehicles';
import { seasonAt, nowMs } from '../data/holidays';
import { SURF, PROBE_KINDS, PROBE_SITES } from '../data/surfaces';
import { addInv, ownedCount } from '../store/labs';
import { type Body, type BuildingId, type Quest, type Step } from '../data/universe';
import { PLOTS, plotById, itemById } from '../data/labs';
import { SPONSOR_ITEMS } from '../data/sponsors';
import { showroomFor, realRocketById } from '../data/realRockets';
import { PETS, OUTFITS, BLASTER, BACKPACK, BACKPACK_PRICE, FUEL_COST, REPAIR_COST, trinketsOn, JUNK, JUNK_FACTS, ROCK, junkById, SHIP_UPS, upLvl } from '../data/shop';
import { rocketById } from '../data/galaxy';
import { modsFor } from '../data/rocketParts';
import { soundFx } from '../utils/audio';
import { say } from '../utils/voice';
import { toast } from '../ui';
import { Joystick, HoldButton } from './Joystick';
import { Modal, BackpackPanel, PetsPanel, coarse, FILM, type UniverseProps } from './Universe';
import { RankChip, openMissionLog } from './SpaceMissions';
import { getFamily, enterPlanet, leaveWorld, useMmo, labAllowed } from '../net/mmo';
import { openFriendLab } from './Online';
import { HolidayBanner } from './HolidayBanner';
import { TeleportPanel } from './Social';
import { takeTeleport, openFinder } from '../net/social';
import { townPoint, BUILDINGS, lotPoint, lotCarport, doorPoint, type Spot, type TownEvents, type TownInput, type Lot, type FriendHouse, type Trip } from '../three/Town';
import { TR, town, setPlanet, goodSpot } from '../three/planet';
import { roomName, type Hot, type InteriorEvents, type RoomId } from '../three/Interior';
import { CityShopPanel, SouvenirPanel, CityBanner, MyBusinesses, visitCity, LANDMARK_FACTS } from './CityShops';
import { cityById, PORTS, portById, airports, continentById, OCEANS, landSdf, deckAt, type City } from '../data/earth';
import { oceanTrash, OCEAN_TRASH } from '../data/ocean';
import { useOcean, scoop } from '../store/ocean';
import { harborOf, islandAt, placeById, WATER_H } from '../data/earth';
import { terrainHeight } from '../three/Terrain';
import { goalOf, acrossSea } from '../data/goals';
import { landmarkById, type LandmarkId } from '../data/landmarks';
import { getPassport, seeExhibit, markLap } from '../store/passport';
import { HarborPanel, AirportPanel, AutopilotPanel, FishingHud, LandmarkPanel, ExplorerPanel } from './EarthTravel';
import { boostLeft } from '../store/boost';
const ArenaView = lazy(() => import('./ArenaView').then((m) => ({ default: m.ArenaView })));
const ParkView = lazy(() => import('./ParkView').then((m) => ({ default: m.ParkView })));

const TownScene = lazy(() => import('../three/Town'));

const TEAM: Record<string, { id: 'comet' | 'cloud' | 'rust'; name: string }> = { comet: { id: 'comet', name: 'Ice Core Drill' }, earth: { id: 'cloud', name: 'Weather Station Fix' }, mars: { id: 'rust', name: 'Rover Rescue' } };
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
function spotsFor(q: Quest, stepIdx: number, survival: boolean, n: number, emoji: string, world: string): Spot[] {
  const solid = (SURF[world]?.marks || []).filter((m) => m.solid).map((m) => ({ p: townPoint((m.polar * Math.PI) / 180, (m.az * Math.PI) / 180), r: m.solid! + 2.5 }));
  let s = hash(q.id + stepIdx) % 100000 + 11; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const out: Spot[] = [];
  for (let tries = 0; out.length < n && tries < 400; tries++) {
    const polarDeg = survival ? (r() < 0.5 ? 8 + r() * 6 : 24 + r() * 7) : world === 'earth' ? 23 + r() * 22 : 28 + r() * 60; // (on Earth: around Violet Town, not out at sea)
    const az = r() * Math.PI * 2, p = townPoint(town(polarDeg), az);
    // keep away from buildings and other items
    const tooClose = BUILDINGS.some((b) => { const bp = townPoint(town(19), (b.az * Math.PI) / 180); return Math.hypot(bp[0] - p[0], bp[1] - p[1], bp[2] - p[2]) < 4; })
      || out.some((o) => Math.hypot(o.p[0] - p[0], o.p[1] - p[1], o.p[2] - p[2]) < 3.5)
      || solid.some((m) => Math.hypot(m.p[0] - p[0], m.p[1] - p[1], m.p[2] - p[2]) < m.r); // not inside a mountain
    if (!tooClose) out.push({ p, emoji });
  }
  return out;
}
const BOAT = 'earth:boat'; // your boat's own parking spot and pick
const stepText = (s: Step) => s.k === 'quiz' ? `Answer: ${s.q}` : s.say;

type Active = { q: Quest; i: number; got: Set<number>; rode: number; survival: boolean; seen?: string[] /* oceans sailed so far */ };
// the mission you're on, kept on this device so a long trip can carry on tomorrow
type SavedAct = { id: string; i: number; seen?: string[] };
const loadAct = (world: string): SavedAct | null => { try { return JSON.parse(localStorage.getItem(`swv-act-${world}`) || 'null'); } catch { return null; } };
const saveAct = (world: string, a: SavedAct | null) => { try { if (a) localStorage.setItem(`swv-act-${world}`, JSON.stringify(a)); else localStorage.removeItem(`swv-act-${world}`); } catch { /* play without saving */ } };
type N3 = [number, number, number];
const unit3 = (v: N3): N3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a: N3, b: N3): N3 => unit3([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);

/** how many friends are online, and a tap shows where they are */
export const FriendsButton: React.FC = () => {
  const s = useMmo(); const n = s.friends.filter((f) => f.on).length;
  if (s.status !== 'online') return null;
  return <button className="btn btn-white btn-sm relative" onClick={openFinder}>🤝 <span className="hidden sm:inline">Friends</span>{n > 0 && <span className="min-w-5 h-5 px-1 rounded-full bg-mint text-grape text-xs grid place-items-center">{n}</span>}</button>;
};

export const TownView: React.FC<UniverseProps & { body: Body; onTakeOff: () => void }> = ({ body, onTakeOff, onChallenge, onMission, onHangar }) => {
  const L = body.land!; setPlanet(body.id);
  const p = useProgress();
  const sp = useSpace(), ocean = useOcean();
  const free = sp.survived.includes(body.id) || !L.survival || !!FILM;
  const online = !FILM && !!getFamily();
  useEffect(() => { const to = takeTeleport(body.id); if (!online) return; enterPlanet(body.id, to); return () => leaveWorld(); }, [online, body.id]);
  const [near, setNear] = useState<string | null>(null);
  const [panel, setPanel] = useState<null | BuildingId | RoomId | 'bag' | 'pets' | 'home' | 'ground' | 'tele' | 'souvenir' | 'harbor' | 'airport' | 'autopilot' | 'map'>((import.meta.env.DEV && (new URLSearchParams(location.search).get('devpanel') as BuildingId | null)) || null); // dev only: ?devpanel=recycle
  const markAt = useRef<Record<string, number>>({}), markNow = useRef('');
  const [attr, setAttr] = useState<'arena' | 'park' | null>(null); // standing at the BattleBot Arena or Starland Park
  const [inAttr, setInAttr] = useState<'arena' | 'park' | null>(null);
  const [probeLog, setProbeLog] = useState(false);
  const [act, setAct] = useState<Active | null>(null);
  const [quiz, setQuiz] = useState<{ wrong: number[]; right: boolean } | null>(null);
  const [done, setDone] = useState<{ q: Quest; survival: boolean } | null>(null);
  const [riding, setRiding] = useState(!!FILM?.ride || (import.meta.env.DEV && new URLSearchParams(location.search).has('devride'))); // dev only: ?devride
  const [borrowed, setBorrowed] = useState(false);
  const [touch] = useState(coarse);
  const input = useRef<TownInput>({ x: 0, y: 0, keys: {}, jump: false });
  // your ride on this world: the one you picked at the dealership (any of the 10 made for this world)
  const allRides = ridesFor(body.id), earth = body.id === 'earth';
  // (on Earth, boats are kept apart from cars: they're sold and launched at the harbors, and each stays parked where you left it)
  const rides = useMemo(() => (earth ? allRides.filter((r) => !isBoat(r)) : allRides), [allRides, earth]);
  const ownedRides = rides.filter((r) => sp.vehicles.includes(r.id)), ownedBoats = earth ? allRides.filter((r) => isBoat(r) && sp.vehicles.includes(r.id)) : [];
  const myRide: Ride = ownedRides.find((r) => r.id === sp.ride[body.id]) || ownedRides[0] || L.vehicle;
  const myBoat: Ride | null = ownedBoats.find((r) => r.id === sp.ride[BOAT]) || ownedBoats[0] || null;
  const [afloat, setAfloat] = useState(false); // riding your boat (not your car)
  const V = afloat && myBoat ? myBoat : myRide;
  const ownsVehicle = ownedRides.length > 0 || borrowed;
  const spec = rocketById(p.rocket), mods = modsFor(p.fit, p.paint, p.raceNo);
  const homes = PLOTS.filter((x) => x.planet === body.id && p.plots.includes(x.id)).map((x) => ({ id: x.id, name: x.name, emoji: x.emoji }));
  // the neighborhood: every home on this world has its own lot (yours, or for sale), and friends live next door
  const lots = useMemo<Lot[]>(() => PLOTS.filter((x) => x.planet === body.id).map((x, i) => ({ id: x.id, name: x.name, emoji: x.emoji, price: x.price, slot: i, own: p.plots.includes(x.id), at: x.at })), [body.id, p.plots]);
  const mmo = useMmo();
  const friends = useMemo<FriendHouse[]>(() => (online ? mmo.friends.filter((f) => labAllowed(f.id) && f.labs?.some((id) => plotById(id)?.planet === body.id)).slice(0, 3).map((f, j) => ({ id: f.id, nick: f.nick, j })) : []), [online, mmo.friends, body.id]);
  // walk-in shops
  const [inside, setInside] = useState<RoomId | null>(null);
  if (import.meta.env.DEV) (window as unknown as { __room?: unknown }).__room = setInside; // dev only: lets a test script look inside any room
  const [onLand, setOnLand] = useState(''); // Earth: the continent or ocean you're on, for the title line
  const [place, setPlace] = useState<{ title?: string; city?: string }>({}); // which city shop you're in (Earth)
  const [city, setCity] = useState<string | null>(null), [banner, setBanner] = useState<City | null>(null);
  const [boosting, setBoosting] = useState(0);
  useEffect(() => { const t = setInterval(() => setBoosting(boostLeft()), 500); return () => clearInterval(t); }, []);
  const [hot, setHot] = useState<Hot | null>(null);
  const [card, setCard] = useState<string | null>(null);
  const rockets = useMemo(() => showroomFor(body.id), [body.id]);
  const brands = useMemo(() => SPONSOR_ITEMS.filter((b) => itemById(b.id)), []);
  // your vehicle waits where you left it (or in your carport, or outside the dealership)
  const where = useRef<[number, number, number]>([0, TR, 0]);
  const [borrowSpot, setBorrowSpot] = useState<[number, number, number] | null>(null);
  const ownHere = ownedRides.length > 0;
  const homeLot = lots.find((l) => l.own && !l.at) || lots.find((l) => l.own); // (your Violet Town home first)
  const garageAz = BUILDINGS.find((b) => b.id === 'garage')!.az;
  const parked: [number, number, number] | null = !ownsVehicle ? null : !ownHere ? borrowSpot
    : (goodSpot(sp.parked[body.id]) && sp.parked[body.id]) || (homeLot ? lotCarport(homeLot) : (() => { const v = doorPoint(garageAz, 2.6).multiplyScalar(TR); return [v.x, v.y, v.z] as [number, number, number]; })());

  const boatAt = sp.parked[BOAT], boatHere = useMemo(() => (earth && myBoat && goodSpot(boatAt) && !(riding && afloat) ? { v: myBoat, at: boatAt } : null), [earth, myBoat, boatAt, riding, afloat]);
  const [ground, setGround] = useState<string | null>(null); // the fishing ground you're in
  const [lapPart, setLapPart] = useState(0); // how far around Lady Liberty
  const [going, setGoing] = useState<Trip | null>(null); // on autopilot
  const afloatRef = useRef(afloat); afloatRef.current = afloat;

  useEffect(() => {
    const dn = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault(); input.current.keys[k] = true; if (k === 'e') { if (insideRef.current) useHot(); else if (nearRef.current) openNear(); } };
    const up = (e: KeyboardEvent) => { input.current.keys[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', dn); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // first time here: the guide gives you the survival mission right away
  useEffect(() => { if (!free) { setPanel('npc'); } }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const step = act ? act.q.steps[act.i] : null;
  const spots = useMemo(() => (act && step?.k === 'collect' ? spotsFor(act.q, act.i, act.survival, step.n, step.emoji, body.id) : []), [act?.q, act?.i]); // eslint-disable-line react-hooks/exhaustive-deps

  // Earth's missions are long, so you can leave and carry on later
  useEffect(() => { if (!earth || act) return; const s = loadAct(body.id), q = s && L.quests.find((x) => x.id === s.id); if (q && s.i < q.steps.length && !sp.quests.includes(q.id)) setAct({ q, i: s.i, got: new Set(), rode: 0, survival: false, seen: s.seen || [] }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (earth && act && !act.survival) saveAct(body.id, { id: act.q.id, i: act.i, seen: act.seen }); }, [earth, act, body.id]);
  const drop = () => { setAct(null); saveAct(body.id, null); setQuiz(null); toast('Mission stopped. You can start it again any time.', '📋'); };
  // the arrow that shows the way, and how far it is
  const [goal, setGoal] = useState<[number, number, number] | null>(null), [far, setFar] = useState('');
  useEffect(() => {
    if (!earth || !step) { setGoal(null); setFar(''); return; }
    const look = () => {
      const g = goalOf(step, where.current); if (!g) { setGoal(null); setFar(''); return; }
      const w = where.current, l = Math.hypot(...w) || 1, d = Math.acos(Math.max(-1, Math.min(1, (g[0] * w[0] + g[1] * w[1] + g[2] * w[2]) / l))) * TR;
      setGoal((o) => (o && Math.hypot(o[0] / TR - g[0], o[1] / TR - g[1], o[2] / TR - g[2]) < 1e-3 ? o : [g[0] * TR, g[1] * TR, g[2] * TR]));
      setFar(d < 9 ? '📍 You’re here!' : `🧭 ${Math.round(d)} steps away${acrossSea(w, g) && step.k !== 'catch' && step.k !== 'sell' && step.k !== 'circle' ? ', across the sea: take a boat ⚓ or a plane ✈️' : ''}`);
    };
    look(); const t = setInterval(look, 700); return () => clearInterval(t);
  }, [earth, act?.q, act?.i]); // eslint-disable-line react-hooks/exhaustive-deps
  /** something happened in the world: does it finish (or move along) this step of the mission? */
  const did = (k: Step['k'], what: string, n = 1) => {
    const a = actRef.current, s = a?.q.steps[a.i]; if (!a || !s || s.k !== k) return;
    if (s.k === 'city' && s.id === what || s.k === 'mark' && s.name === what || s.k === 'stamp' && s.room === what || s.k === 'circle' && s.place === what) return advance();
    if (s.k === 'catch' || s.k === 'sell') { a.rode += n; if (a.rode >= s.n) advance(); else setAct({ ...a }); }
    if (s.k === 'oceans' && !a.seen?.includes(what)) { const seen = [...(a.seen || []), what]; if (seen.length >= s.n) advance(); else setAct({ ...a, seen }); }
  };

  // already standing where this step wants you? then it's done
  useEffect(() => {
    if (!earth || !step) return; const t = setTimeout(() => { if (step.k === 'city' && city) did('city', city); else if (step.k === 'mark' && markNow.current) did('mark', markNow.current); else if (step.k === 'stamp' && insideRef.current === step.room && getPassport().stamps.includes(step.room)) did('stamp', step.room); }, 1500);
    return () => clearTimeout(t);
  }, [earth, act?.q, act?.i]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = (q: Quest, survival: boolean) => { setAct({ q, i: 0, got: new Set(), rode: 0, survival }); setPanel(null); soundFx.playFanfare?.(); say('mission-new', { delay: 300 }); toast(stepText(q.steps[0]), '📋'); if (q.steps[0].k === 'quiz') setQuiz({ wrong: [], right: false }); };
  const advance = () => setAct((a) => {
    if (!a) return a;
    const i = a.i + 1;
    if (i >= a.q.steps.length) { finish(a); return null; }
    const s = a.q.steps[i]; toast(stepText(s), '📋'); soundFx.playChime?.(1.1);
    if (s.k === 'quiz') setQuiz({ wrong: [], right: false });
    return { ...a, i, got: new Set(), rode: 0, seen: [] };
  });
  const finish = (a: Active) => {
    addStars(a.q.coins);
    if (a.survival) markSurvived(body.id, L.gear?.id); else markQuest(a.q.id);
    saveAct(body.id, null); setDone({ q: a.q, survival: a.survival }); setBorrowed(false);
    soundFx.playFanfare?.(); say('mission-done', { delay: 300 });
  };
  const actRef = useRef(act); actRef.current = act;
  const nearRef = useRef(near); nearRef.current = near;
  const hotRef = useRef(hot); hotRef.current = hot;
  const insideRef = useRef(inside); insideRef.current = inside;
  const freeRef = useRef(free); freeRef.current = free;
  const ridingRef = useRef(riding); ridingRef.current = riding;
  const lastLock = useRef(0);
  const park = (spot: [number, number, number]) => { if (afloatRef.current) parkVehicle(BOAT, spot); else if (rides.some((r) => getSpace().vehicles.includes(r.id))) parkVehicle(body.id, spot); else setBorrowSpot(spot); };
  // leaving this world (or the page) while driving: your ride stays parked right where you were, for next time
  const parkRef = useRef(park); parkRef.current = park;
  useEffect(() => () => { if (ridingRef.current) parkRef.current(where.current); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const enter = (b: RoomId, title?: string, cityId?: string) => {
    if (!freeRef.current) { if (Date.now() - lastLock.current > 2500) { lastLock.current = Date.now(); toast('Finish the survival mission first!', '🔒'); } return; }
    if (ridingRef.current) { park(where.current); setRiding(false); } // hop off at the door, like parking at the curb
    if (getPassport().stamps.includes(b)) setTimeout(() => did('stamp', b), 600); // (already have this stamp: going in is enough)
    setInside(b); setPlace({ title, city: cityId }); setPanel(null); setHot(null); soundFx.playWhoosh?.();
  };
  const leave = (drive = false) => { setInside(null); setHot(null); setPanel(null); setCard(null); if (drive) setRiding(true); soundFx.playWhoosh?.(); };
  /** the nearest dry land you could step onto from a boat (a pier, a beach, an island) */
  const ashore = (): [number, number, number] | null => {
    const w = where.current, l = Math.hypot(...w) || 1, n: [number, number, number] = [w[0] / l, w[1] / l, w[2] / l];
    for (const pt of PORTS) { const h = harborOf(pt); for (const q of [h.dock, h.end]) if (Math.hypot(q[0] - n[0], q[1] - n[1], q[2] - n[2]) * TR < 7) return h.end; }
    const ax: [number, number, number] = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u = cross(ax, n), v = cross(n, u);
    for (let r = 1; r <= 9; r += 0.5) for (let k = 0; k < 20; k++) {
      const a = (k / 20) * Math.PI * 2, c = (Math.cos(a) * r) / TR, s = (Math.sin(a) * r) / TR, q = unit3([n[0] + u[0] * c + v[0] * s, n[1] + u[1] * c + v[1] * s, n[2] + u[2] * c + v[2] * s]), V3 = { x: q[0], y: q[1], z: q[2] };
      if (landSdf(V3) > 1.6 && terrainHeight(V3) > WATER_H + 0.03) return q;
    }
    return null;
  };
  const hopOff = () => {
    // park in your carport if you're home, otherwise right where you are
    const w = where.current; let spot: [number, number, number] = w;
    if (afloatRef.current) {
      const to = ashore(); if (!to) { toast('You’re out at sea! Sail up to a beach, an island or a harbor, then hop off.', '🌊'); return; }
      parkVehicle(BOAT, w); input.current.put = { n: to, to: [to[0] * 2 - w[0] / TR, to[1] * 2 - w[1] / TR, to[2] * 2 - w[2] / TR] };
      setRiding(false); setAfloat(false); soundFx.playPop?.(0.9); return;
    }
    if (earth) { // (no hopping out of a plane in the sky, or over the middle of the ocean)
      if ((input.current.alt || 0) > 0.6 && !(input.current.alt! < 3 && landSdf({ x: w[0], y: w[1], z: w[2] }) < 0)) { toast('Land first! Stop flying forward and your plane glides down.', '🛩️'); return; }
      const n = { x: w[0], y: w[1], z: w[2] }; if (landSdf(n) < -0.6 && deckAt(n) < -1) { toast('You can’t hop off over the ocean! Fly to some land first.', '🌊'); return; }
    }
    for (const l of lots) if (l.own) { const h = lotPoint(l); if (Math.hypot(h[0] - w[0], h[1] - w[1], h[2] - w[2]) < 7) { spot = lotCarport(l); toast(`Parked in your carport at ${l.name}!`, V.emoji); break; } }
    park(spot); setRiding(false); soundFx.playPop?.(0.9);
  };
  /** leave whatever you're riding right here, without walking anywhere */
  const letGo = () => { if (ridingRef.current) park(where.current); };
  /** launch a boat at a harbor's dock (no boat: tie up and step onto the pier) */
  const launch = (port: string, boat: string) => {
    const pt = portById(port); if (!pt) return; const h = harborOf(pt); setPanel(null); soundFx.playWhoosh?.();
    if (!boat) { parkVehicle(BOAT, [h.dock[0] * TR, h.dock[1] * TR, h.dock[2] * TR]); input.current.put = { n: h.end, to: h.quay }; setRiding(false); setAfloat(false); return; }
    if (!afloatRef.current) letGo();
    chooseRide(BOAT, boat); setAfloat(true); setRiding(true); input.current.put = { n: h.dock, to: h.sea };
    toast(touch ? 'You’re the captain! Push the joystick up to go.' : 'You’re the captain! Hold the up arrow to go.', '🚤');
  };
  /** one of your cars, waiting right here (at a harbor or an airport) */
  const callCar = (id: string) => {
    const from = place.city || '', pt = portById(from), ap = airports().find((a) => a.id === from); setPanel(null);
    if (afloatRef.current && pt) parkVehicle(BOAT, harborOf(pt).dock.map((x) => x * TR) as [number, number, number]);
    const at = pt ? harborOf(pt).quay : ap?.gate, face = pt ? harborOf(pt).end : ap?.n; if (!at || !face) return;
    chooseRide(body.id, id); setAfloat(false); setRiding(true); soundFx.playWhoosh?.();
    input.current.put = { n: at, to: pt ? [at[0] * 2 - face[0], at[1] * 2 - face[1], at[2] * 2 - face[2]] : face };
  };
  const travel = (t: Trip, ride?: string) => {
    if (!t.own) { if (afloatRef.current) launch(place.city || '', ''); else letGo(); setRiding(false); setAfloat(false); input.current.put = null; }
    else if (ride) { if (t.kind === 'boat') { if (!afloatRef.current) letGo(); chooseRide(BOAT, ride); setAfloat(true); } else { letGo(); chooseRide(body.id, ride); setAfloat(false); } setRiding(true); }
    input.current.trip = t; setPanel(null);
  };
  const [exhibit, setExhibit] = useState<{ room: LandmarkId; i: number } | null>(null);
  const useHot = () => {
    const h = hotRef.current; if (!h) return;
    soundFx.playPop?.(1.1);
    if (h.k === 'talk') { setPanel(h.panel); }
    else if (h.k === 'exhibit') { const e = landmarkById(h.room)?.exhibits[h.i]; if (e) { seeExhibit(h.room, h.i); learnFact(e.fact); setExhibit({ room: h.room, i: h.i }); } }
    else if (h.k === 'rocket') { setCard(h.id); if (seeRocket(h.id)) toast('New rocket for your collection! +2 Science Coins', '🚀'); }
    else if (h.k === 'ride') { if (h.own) leave(true); else setPanel('garage'); }
    else if (h.k === 'hangar') onHangar();
    else if (h.k === 'broken') toast('Space is rough on rockets! Tiny space rocks zoom faster than bullets, so rockets need tough shields.', '🔧');
    else if (h.k === 'brand') setPanel('shop');
  };
  const iev = useMemo<InteriorEvents>(() => ({ onHot: (h) => setHot(h), onExit: () => leave() }), []); // eslint-disable-line react-hooks/exhaustive-deps

  const ev = useMemo<TownEvents>(() => ({
    onDoor: (b, title, cityId) => enter(b, title, cityId),
    onCity: (c) => {
      setCity(c); const C = c ? cityById(c) : null; if (!C) return; did('city', C.id);
      setBanner(C); soundFx.playFanfare?.();
      const fact = C.facts[Math.floor(Math.random() * C.facts.length)];
      setTimeout(() => toast(fact, '🔬'), 1500); learnFact(fact);
      if (visitCity(C.id)) setTimeout(() => toast(`First visit to ${C.name}! +10 Science Coins`, '🗺️'), 3000);
    },
    onPlace: (kind, id) => {
      if (kind === 'continent') { const c = continentById(id); setOnLand(id === 'home' || !c ? '' : `${c.emoji} ${c.name}`); } else { const o = OCEANS[id]; setOnLand(o ? `🌊 ${o.name}` : ''); }
      if (kind === 'ocean' && afloatRef.current) did('oceans', id);
      const now = Date.now(), k = `${kind}:${id}`; if (id === 'home' || now - (markAt.current[k] || 0) < 90000) return; markAt.current[k] = now;
      if (kind === 'continent') { const c = continentById(id); if (c) { soundFx.playChime?.(1.2); toast(`${c.emoji} Welcome to ${c.name}! ${c.hello}`, '🗺️'); } return; }
      const o = OCEANS[id]; if (o) { learnFact(o.fact); toast(`You’re on the ${o.name}! ${o.fact}`, '🌊'); }
    },
    onSea: () => toast('Too deep to walk! Go to a harbor ⚓ and take out a boat (there’s a free one!), or fly from an airport ✈️.', '🌊'),
    onTrash: (i) => {
      const t = TRASH[i]; if (!t) return true;
      if (!stash(t.item.id)) { const now = Date.now(); if (now - (markAt.current.full || 0) > 8000) { markAt.current.full = now; toast('Your backpack is full! Empty it at a harbor’s ♻️ bin or the Recycling Center.', '🎒'); } return false; }
      const isNew = scoop(i, t.item.id); soundFx.playCollect?.();
      if (isNew) { learnFact(t.item.fact); toast(`New in your Ocean Log: ${t.item.name}! ${t.item.fact}`, t.item.emoji); }
      else toast(`Scooped up a ${t.item.name}! Recycle it for coins.`, t.item.emoji);
      return true;
    },
    onGround: (id) => { setGround(id); if (id) soundFx.playChime?.(1.1); },
    onLap: (id, part) => {
      setLapPart(part >= 1 ? 0 : part); if (part < 1) return;
      did('circle', id); soundFx.playFanfare?.();
      if (markLap(id)) { addStars(15); toast('You sailed all the way around the Statue of Liberty! +15 Science Coins', '🗽'); } else toast('Another lap around Lady Liberty!', '🗽');
    },
    onTrip: (t, arrived, tookOver) => { setGoing(arrived ? null : t); soundFx.playWhoosh?.(); toast(tookOver ? 'You have the controls, captain!' : arrived ? `Welcome to ${t.name}!` : t.kind === 'boat' ? `All aboard! Sailing to ${t.name}…` : `Takeoff! Flying to ${t.name}…`, t.kind === 'boat' ? '⛴️' : '✈️'); },
    onNear: (b) => {
      setNear(b);
      const a = actRef.current; const s = a?.q.steps[a.i];
      if (b && s?.k === 'visit' && s.b === b) advance();
    },
    onSpot: (i) => {
      const a = actRef.current; const s = a?.q.steps[a.i]; if (!a || s?.k !== 'collect' || a.got.has(i)) return;
      soundFx.playCollect?.();
      const got = new Set(a.got); got.add(i);
      if (got.size >= s.n) { setAct({ ...a, got }); setTimeout(advance, 250); } else setAct({ ...a, got });
    },
    onDome: () => { soundFx.playDrip?.(); toast(`${L.hazard.emoji} It’s not safe out there yet! Finish ${L.npc.name}’s mission to get your ${L.gear?.name || 'gear'}.`, '🛡️'); },
    onMark: (m) => {
      setAttr(m && (m.kind === 'arena' || m.kind === 'park') ? m.kind : null);
      markNow.current = m?.name || ''; if (!m) return; did('mark', m.name);
      if (PROBE_KINDS.includes(m.kind) && logProbe(m.name)) { // a real probe or lander: recover it (capsules) or scan it (landers stay where they are)
        const site = PROBE_SITES.find((x) => x.name === m.name), n = getSpace().probes.length;
        addStars(15); soundFx.playFanfare?.(); learnFact(m.fact);
        toast(site?.capsule ? `📦 You recovered the ${m.name}! +15 Science Coins (${n}/${PROBE_SITES.length} in your Probe Logbook)` : `📡 You found and scanned ${m.name}! +15 Science Coins (${n}/${PROBE_SITES.length} in your Probe Logbook)`, '🛰️');
        setTimeout(() => toast(`${m.name}! ${m.fact}`, '🔬'), 600); markAt.current[m.name] = Date.now(); return;
      }
      const first = learnFact(m.fact), now = Date.now();
      if (!first && now - (markAt.current[m.name] || 0) < 45000) return; // don't repeat it every step
      markAt.current[m.name] = now; soundFx.playChime?.(1.3); toast(`${m.name}! ${m.fact}`, '🔬');
    },
    onTick: ({ riding: r, moving, dt }) => {
      const a = actRef.current; const s = a?.q.steps[a.i]; if (!a || s?.k !== 'ride' || !r || !moving) return;
      a.rode += dt; if (a.rode >= s.secs) { a.rode = -999; advance(); }
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);

  const openNear = () => {
    const n = nearRef.current; if (!n) return;
    if (n === 'car') { setAfloat(false); setRiding(true); soundFx.playWhoosh?.(); return; }
    if (n === 'boat') { const at = getSpace().parked[BOAT], w = where.current; if (!at) return; setAfloat(true); setRiding(true); soundFx.playWhoosh?.(); const l = Math.hypot(...at); input.current.put = { n: [at[0] / l, at[1] / l, at[2] / l], to: [(at[0] * 2 - w[0]) / l, (at[1] * 2 - w[1]) / l, (at[2] * 2 - w[2]) / l] }; return; }
    if (n.startsWith('home:')) { navigate(`/my-lab/#${n.slice(5)}`); return; }
    if (n.startsWith('friend:')) { openFriendLab(Number(n.slice(7))); return; }
    if (n.startsWith('lot:')) { setPanel('realty'); soundFx.playPop?.(1.1); return; }
    if (n === 'npc') { setPanel('npc'); soundFx.playPop?.(1.1); return; }
    if (n === 'tele') { setPanel('tele'); soundFx.playWhoosh?.(); return; }
    if (n.startsWith('harbor:')) { setPlace({ city: n.slice(7) }); setPanel('harbor'); soundFx.playPop?.(1.1); return; }
    if (n.startsWith('airport:')) { setPlace({ city: n.slice(8) }); setPanel('airport'); soundFx.playPop?.(1.1); return; }
    if (n.startsWith('bin:')) { setPanel('recycle'); soundFx.playPop?.(1.1); return; }
    if (n.startsWith('city:')) {
      const [, cid, li] = n.split(':'), C = placeById(cid), l = C?.lots[Number(li)]; if (!C || !l) return;
      if (l.room) { enter(l.room as RoomId, `${l.emoji} ${l.name}`, C.id); return; }
      if (l.k === 'gas' || l.k === 'diner' || l.k === 'cinema') { enter(l.k, `${l.emoji} ${l.name}`, C.id); return; }
      if (l.k === 'shop') { setPlace({ title: `${l.emoji} ${l.name}`, city: C.id }); setPanel('souvenir'); soundFx.playPop?.(1.1); return; }
      const f = LANDMARK_FACTS[l.look || ''] || cityById(cid)?.facts[0] || ''; if (f) learnFact(f); soundFx.playChime?.(1.3); toast(`${l.name}! ${f}`, l.emoji); return;
    }
    enter(n as RoomId);
  };
  const nearName = !near ? '' : near === 'car' ? `${myRide.emoji} Hop in your ${myRide.name}` : near === 'boat' ? `${myBoat?.emoji} Hop in your ${myBoat?.name}`
    : near.startsWith('home:') ? `🏡 ${homes.find((h) => `home:${h.id}` === near)?.name} · Go in`
    : near.startsWith('friend:') ? `🤝 Visit ${friends.find((f) => `friend:${f.id}` === near)?.nick}’s house`
    : near.startsWith('lot:') ? `🪧 ${lots.find((l) => `lot:${l.id}` === near)?.name} is for sale · Look`
    : near === 'tele' ? '🌀 Teleport Center · Beam anywhere'
    : near.startsWith('harbor:') ? `⚓ ${portById(near.slice(7))?.name} Harbor · Boats`
    : near.startsWith('airport:') ? `✈️ ${airports().find((a) => a.id === near.slice(8))?.name} · Flights`
    : near.startsWith('bin:') ? '♻️ Recycling bin · Recycle your trash'
    : near.startsWith('city:') ? (() => { const [, cid, li] = near.split(':'), l = placeById(cid)?.lots[Number(li)]; return !l ? '' : `${l.emoji} ${l.name} · ${l.k === 'landmark' && !l.room ? 'Read about it' : l.k === 'shop' ? 'Shop' : 'Go in'}`; })()
    : near === 'npc' ? `💬 Talk to ${L.npc.name}` : (() => { const b = BUILDINGS.find((x) => x.id === near)!; return `${b.emoji} ${b.name} · Go in`; })();
  const hotName = !hot ? '' : hot.k === 'exhibit' ? `${hot.name} · Look closer` : hot.k === 'talk' ? `💬 Talk to ${hot.who}` : hot.k === 'rocket' ? `🚀 ${hot.name} · Read about it` : hot.k === 'ride' ? (hot.own ? `${V.emoji} Hop in and drive it out!` : `${V.emoji} ${rides.length} rides for sale · Look`)
    : hot.k === 'hangar' ? '🚀 Parts, paint + new rockets' : hot.k === 'broken' ? '🔧 What happened?' : `⭐ ${hot.name}`;
  const cardRocket = card ? realRocketById(card) : null;
  const npcBusy = !free || L.quests.some((q) => !sp.quests.includes(q.id));

  return (
    <div className="absolute inset-0 select-none">
      {inAttr === 'arena' && <Suspense fallback={null}><ArenaView onExit={() => setInAttr(null)} /></Suspense>}
      {inAttr === 'park' && <Suspense fallback={null}><ParkView onExit={() => setInAttr(null)} /></Suspense>}
      {!inAttr && <Suspense fallback={<div className="absolute inset-0 grid place-items-center bg-night text-white font-display text-2xl">🛬 Landing…</div>}>
        <TownScene body={body} look={p.look || DEFAULT_LOOK} spec={spec} mods={mods} pet={sp.pet} petWear={sp.pet ? sp.wear[sp.pet] : null}
          riding={riding && ownsVehicle ? V : null} myRide={myRide} boat={boatHere} goal={going ? null : goal} trashGot={ocean.got} free={free} spots={spots} got={act?.got || new Set()} homes={homes}
          npcLook={L.npc.look} npcBusy={npcBusy} input={input} ev={ev} active={!panel && !quiz && !done && !card && !exhibit} online={online} bots={FILM?.bots || 0} filmCam={FILM ? FILM.tcam : null}
          lots={lots} friends={friends} parked={riding && !afloat ? null : parked} where={where} inside={inside} insideTitle={place.title} insideCity={place.city} iev={iev} ownsVehicle={ownsVehicle} rockets={rockets} seen={sp.seenRockets} brands={brands} />
      </Suspense>}
      {!inAttr && attr && !inside && !panel && (
        <div className="hud absolute left-1/2 -translate-x-1/2 bottom-56 sm:bottom-44 z-30">
          <button className="btn btn-sun btn-lg animate-pulse whitespace-nowrap" onClick={() => { soundFx.playWhoosh?.(); setInAttr(attr); }}>{attr === 'arena' ? '🤖 Enter the BattleBot Arena' : '🎢 Enter Starland Park'}</button>
        </div>
      )}

      {/* top left: where you are, coins, mission tracker */}
      <div className="hud absolute left-3 sm:left-5 top-20 sm:top-24 z-20 flex flex-col gap-1.5 max-w-[min(70vw,330px)]">
        <RankChip onClick={openMissionLog} />
        {body.id === 'earth' && !inside && !FILM && <HolidayBanner />}
        <button className="self-start bg-black/45 backdrop-blur rounded-2xl px-3 py-1 text-white text-xs font-bold" onClick={() => setProbeLog(true)}>🛰️ Probe Logbook {sp.probes.length}/{PROBE_SITES.length}</button>
        <div className="bg-black/45 backdrop-blur rounded-2xl px-3 py-1.5 text-white">
          {inside && <div className="font-display text-lg leading-tight">{place.title || roomName(inside)}</div>}
          {inside === 'garage' && <div className="text-[11px] text-white/80">🚀 Real rockets seen: {sp.seenRockets.length}/18 · each world shows different ones!</div>}
          {!inside && <div className="font-display text-lg leading-tight">{city && cityById(city) ? `${cityById(city)!.emoji} ${cityById(city)!.name}` : onLand || `${body.emoji} ${L.town}`} · {body.name.replace('The ', '')}</div>}
          {!inside && body.id === 'earth' && ocean.total > 0 && <div className="text-[11px] text-white/80">🌊 Ocean cleanup: {ocean.got.length} today · {ocean.total} in all</div>}
          {boosting > 0 && <div className="text-[11px] text-sun font-bold">⚡ Snack zoom! {boosting}s</div>}
          <div className="text-[11px] text-white/80">🪙 {wallet(p)} · 🪶 Gravity {L.gravity}× Earth{L.gravity < 0.5 ? ' (jump!)' : L.gravity > 1.5 ? ' (heavy!)' : ''}</div>
        </div>
        {act && step && (
          <div className="card-solid text-grape px-3 py-2 text-sm">
            <div className="text-[11px] font-semibold text-candy">{act.survival ? '🛡️ Survival mission' : '📋 Mission'} · {act.q.title}</div>
            <div className="font-semibold leading-snug">{stepText(step)}</div>
            {(step.k === 'catch' || step.k === 'sell') && <div className="mt-1 text-xs">🐟 {Math.min(step.n, act.rode)}/{step.n} crates</div>}
            {step.k === 'oceans' && <div className="mt-1 text-xs">🌊 {(act.seen || []).length}/{step.n}: {(act.seen || []).map((o) => OCEANS[o]?.name).join(', ')}</div>}
            {step.k === 'circle' && lapPart > 0 && <div className="mt-1 h-3 rounded-full bg-grape/10 overflow-hidden"><div className="h-full bg-mint" style={{ width: `${lapPart * 100}%` }} /></div>}
            {far && !inside && <div className="mt-1 text-xs font-semibold text-grape/80">{far}</div>}
            {step.k === 'collect' && <div className="mt-1 text-xs">{step.emoji.repeat(act.got.size)}<span className="opacity-30">{step.emoji.repeat(step.n - act.got.size)}</span> {act.got.size}/{step.n}</div>}
            {step.k === 'ride' && !ownsVehicle && <button className="btn btn-sun btn-sm mt-1" onClick={() => { setBorrowed(true); setAfloat(false); setRiding(true); }}>{L.vehicle.emoji} Borrow the {L.vehicle.name}</button>}
            {step.k === 'ride' && ownsVehicle && !riding && <button className="btn btn-sun btn-sm mt-1" onClick={() => setRiding(true)}>{V.emoji} Hop on</button>}
            {step.k === 'quiz' && !quiz && <button className="btn btn-sun btn-sm mt-1" onClick={() => setQuiz({ wrong: [], right: false })}>❓ Answer</button>}
          </div>
        )}
        {!act && !free && <button className="btn btn-sun btn-sm self-start" onClick={() => setPanel('npc')}>🛡️ Talk to {L.npc.name}</button>}
      </div>

      <div className="hud absolute right-3 sm:right-5 top-20 sm:top-24 z-20 flex flex-col lg:flex-row gap-2 items-end">
        {inside ? <button className="btn btn-sun btn-sm" onClick={() => leave()}>🚪 Leave</button> : <button className="btn btn-sun btn-sm" onClick={onTakeOff}>🚀 Take off</button>}
        {earth && !inside && <button className="btn btn-sky btn-sm" onClick={() => setPanel('map')}>🗺️ Map</button>}
        <button className="btn btn-white btn-sm" onClick={openMissionLog}>📡 Missions</button>
        <button className="btn btn-white btn-sm" onClick={() => setPanel('bag')}>🎒 {bagCount(sp)}/{bagSize(sp)}</button>
        <button className="btn btn-white btn-sm" onClick={() => setPanel('pets')}>🐾 Pets</button>
        {!inside && online && <FriendsButton />}
        {!inside && SURF[body.id] && <button className="btn btn-white btn-sm" onClick={() => setPanel('ground')}>🔬 Ground</button>}
      </div>

      {panel === 'tele' && <TeleportPanel center here={body.id} onClose={() => setPanel(null)} />}
      {/* go inside */}
      {!inside && near && !panel && (
        <div className="hud absolute left-1/2 -translate-x-1/2 bottom-40 sm:bottom-28 z-20">
          <button className="btn btn-sun btn-lg animate-pulse whitespace-nowrap" onClick={openNear}>{nearName} {touch ? '' : '(E)'}</button>
        </div>
      )}
      {inside && hot && !panel && !card && (
        <div className="hud absolute left-1/2 -translate-x-1/2 bottom-40 sm:bottom-28 z-20">
          <button className="btn btn-sun btn-lg animate-pulse whitespace-nowrap" onClick={useHot}>{hotName} {touch ? '' : '(E)'}</button>
        </div>
      )}

      {earth && !inside && ground && riding && afloat && !going && !panel && !near && <FishingHud ground={ground} canFish={V.model === 'fishboat'} onCatch={() => did('catch', ground)} />}
      {earth && !inside && lapPart > 0 && lapPart < 1 && !panel && !near && step?.k !== 'circle' && <div className="hud absolute left-1/2 -translate-x-1/2 bottom-40 sm:bottom-28 z-20 card-solid text-grape px-4 py-2 text-center w-[min(80vw,280px)]"><div className="font-display text-sm">🗽 Sail all the way around!</div><div className="mt-1 h-3 rounded-full bg-grape/10 overflow-hidden"><div className="h-full bg-mint transition-all" style={{ width: `${lapPart * 100}%` }} /></div></div>}
      {earth && !inside && going?.own && !panel && <div className="hud absolute left-1/2 -translate-x-1/2 bottom-40 sm:bottom-28 z-20"><button className="btn btn-sun btn-lg whitespace-nowrap" onClick={() => { input.current.stopTrip = true; }}>🕹️ I’ll drive!</button></div>}

      {touch && <Joystick input={input} className="hud left-4 bottom-5" />}
      <div className="hud absolute right-3 sm:right-6 bottom-5 z-20 flex gap-2 items-end">
        {earth && !inside && !going && riding && (afloat || V.model === 'plane') && <button className="w-[72px] h-[72px] sm:w-20 sm:h-20 rounded-full font-display text-[11px] leading-tight shadow-[0_5px_0_rgba(0,0,0,0.25)] bg-white text-grape" onClick={() => setPanel('autopilot')}><span className="block text-2xl">🧭</span>Autopilot</button>}
        {!inside && !going && ownsVehicle && (riding || near === 'car') && <button className={`w-[72px] h-[72px] sm:w-20 sm:h-20 rounded-full font-display text-[11px] leading-tight shadow-[0_5px_0_rgba(0,0,0,0.25)] ${riding ? 'bg-sun text-grape' : 'bg-white text-grape'}`} onClick={() => (riding ? hopOff() : setRiding(true))}><span className="block text-2xl">{V.emoji}</span>{riding ? 'Hop off' : 'Hop in'}</button>}
        {!inside && <HoldButton label="Jump" emoji="⤴️" color="bg-sky" onHold={(on) => { if (on) input.current.jump = true; }} />}
      </div>
      {!touch && <div className="hud absolute left-4 bottom-4 z-10 text-xs text-white/70 pointer-events-none">{inside ? '⬆️⬇️⬅️➡️ / WASD walk · E talk · walk out the door to leave' : '⬆️⬇️⬅️➡️ / WASD walk · Space jump · walk into a door to go in'}</div>}

      {/* ---------- windows ---------- */}
      {panel === 'npc' && <GuidePanel body={body} free={free} act={act} onStart={start} onClose={() => setPanel(null)} onChallenge={onChallenge} onMission={onMission} />}
      {panel === 'recycle' && <RecyclePanel onClose={() => setPanel(null)} />}
      {panel === 'harbor' && place.city && <HarborPanel from={place.city} myBoat={myBoat} afloat={riding && afloat} onDrive={(b) => launch(place.city!, b)} onTrip={travel} onCar={callCar} onSold={(n) => did('sell', '', n)} onRecycle={() => setPanel('recycle')} onClose={() => setPanel(null)} />}
      {panel === 'airport' && place.city && <AirportPanel from={place.city} onTrip={travel} onCar={callCar} onClose={() => setPanel(null)}
        onFly={(id) => { const a = airports().find((x) => x.id === place.city); if (!a) return; letGo(); chooseRide(body.id, id); setAfloat(false); setRiding(true); setPanel(null); input.current.put = { n: a.at(-a.half * 0.6, 0), to: a.at(a.half, 0) }; soundFx.playWhoosh?.(); toast(touch ? 'You’re the pilot! Push the joystick up to take off.' : 'You’re the pilot! Hold the up arrow to take off.', '🛩️'); }} />}
      {panel === 'autopilot' && riding && <AutopilotPanel kind={afloat ? 'boat' : 'plane'} ride={V} onTrip={(t) => travel(t)} onClose={() => setPanel(null)} />}
      {panel === 'map' && <ExplorerPanel where={where} goal={goal} act={act?.q.id || null} onStart={(q) => start(q, false)} onDrop={drop} onClose={() => setPanel(null)} />}
      {panel && landmarkById(panel) && <LandmarkPanel id={panel as LandmarkId} busy={!!act} missions={L.quests.filter((q) => act?.q.id !== q.id && !sp.quests.includes(q.id) && q.steps.some((s) => s.k === 'stamp' && s.room === panel))} onStart={(q) => start(q, false)} onStamp={(id) => did('stamp', id)} onClose={() => setPanel(null)} />}
      {exhibit && (() => { const l = landmarkById(exhibit.room)!, e = l.exhibits[exhibit.i], left = l.exhibits.length - (getPassport().seen[exhibit.room] || []).length; return (
        <Modal title={`${e.emoji} ${e.name}`} kicker={l.name} onClose={() => setExhibit(null)}>
          <p className="text-lg">{e.fact}</p>
          <p className="mt-3 text-sm text-grape/70">{getPassport().stamps.includes(exhibit.room) ? '🛂 You already have this landmark’s stamp.' : left > 0 ? `${left} more to look at, then talk to ${l.guide.name} for your passport stamp.` : `You’ve seen everything! Talk to ${l.guide.name} to earn your passport stamp.`}</p>
          <button className="btn btn-sun mt-4 w-full" onClick={() => setExhibit(null)}>Cool!</button>
        </Modal>); })()}
      {panel === 'mechanic' && <MechanicPanel onClose={() => setPanel(null)} onHangar={onHangar} />}
      {panel === 'shop' && <ShopPanel body={body} onClose={() => setPanel(null)} />}
      {panel === 'realty' && <RealtyPanel body={body} onClose={() => setPanel(null)} />}
      {(panel === 'gas' || panel === 'diner' || panel === 'cinema') && <CityShopPanel kind={panel} cityId={place.city || ''} title={place.title} onClose={() => setPanel(null)} />}
      {panel === 'souvenir' && place.city && <SouvenirPanel cityId={place.city} title={place.title || 'Souvenirs'} onClose={() => setPanel(null)} />}
      {banner && !inside && <CityBanner city={banner} onDone={() => setBanner(null)} />}
      {panel === 'garage' && <GaragePanel body={body} inside={inside === 'garage'} onClose={() => setPanel(null)} onRide={() => (inside ? leave(true) : (setRiding(true), setPanel(null)))} />}
      {cardRocket && (
        <Modal title={`${cardRocket.flag} ${cardRocket.name}`} kicker={`${cardRocket.country} · first flew ${cardRocket.year} · ${cardRocket.height} meters tall`} onClose={() => setCard(null)}>
          <p className="text-lg font-semibold">{cardRocket.big}</p>
          <ul className="mt-3 list-disc pl-5 space-y-1.5">{cardRocket.facts.map((f) => <li key={f}>{f}</li>)}</ul>
          <div className="mt-3 rounded-2xl bg-[#f1ebff] p-3 text-sm">📏 That’s about {Math.max(1, Math.round(cardRocket.height / 3))} stories tall. A school bus is about 12 meters long, so this rocket is as tall as {Math.max(1, Math.round(cardRocket.height / 12))} school bus{Math.round(cardRocket.height / 12) === 1 ? '' : 'es'} standing on end!</div>
          <div className="mt-2 text-xs text-grape/70">🚀 You’ve seen {sp.seenRockets.length} of 18 real rockets. Visit dealerships on other worlds to find the rest!</div>
          <button className="btn btn-sun mt-4 w-full" onClick={() => setCard(null)}>Cool!</button>
        </Modal>
      )}
      {panel === 'ground' && SURF[body.id] && (() => { const g = SURF[body.id]; const finds = g.marks.filter((m) => m.name && m.fact); return (
        <Modal title={`🔬 ${g.title}`} kicker={`What ${body.name.replace('The ', '')} is really like`} onClose={() => setPanel(null)}>
          <ul className="list-disc pl-5 space-y-1.5">{g.facts.map((f) => <li key={f}>{f}</li>)}</ul>
          {finds.length > 0 && <>
            <div className="mt-4 font-display text-lg">🧭 Things to find here</div>
            <ul className="mt-1 space-y-1.5">{finds.map((m) => <li key={m.name} className="rounded-2xl bg-[#f1ebff] px-3 py-2 text-sm">{sp.facts.includes(m.fact!) ? '✅' : '❔'} <b>{m.name}</b>{sp.facts.includes(m.fact!) ? `: ${m.fact}` : ' · walk up to it to learn about it!'}</li>)}</ul>
          </>}
          <button className="btn btn-sun mt-4 w-full" onClick={() => setPanel(null)}>Let’s explore!</button>
        </Modal>); })()}
      {panel === 'bag' && <BackpackPanel onClose={() => setPanel(null)} />}
      {panel === 'pets' && <PetsPanel onClose={() => setPanel(null)} />}
      {probeLog && (
        <Modal title="🛰️ Probe Logbook" kicker={`Real probes and landers found: ${sp.probes.length} of ${PROBE_SITES.length}`} onClose={() => setProbeLog(false)} wide>
          <p className="text-sm">Land on each world and walk up to its probe. 📦 Sample capsules get <b>recovered</b>, just like real recovery teams do. 📡 Landers get <b>scanned</b>: the real ones stay where they landed, as history sites.</p>
          <div className="mt-3 grid sm:grid-cols-2 gap-2">{PROBE_SITES.map((x) => { const got = sp.probes.includes(x.name); return (
            <div key={x.name} className={`rounded-2xl p-3 ${got ? 'bg-sun/20' : 'bg-grape/5'}`}>
              <div className="flex items-center gap-2"><span className="text-xl">{got ? (x.capsule ? '📦' : '📡') : '❔'}</span><b className="flex-1">{got ? x.name : 'Not found yet'}</b><span className="text-xs">on {x.world === 'comet' ? 'the comet' : x.world === 'moon' ? 'the Moon' : x.world[0].toUpperCase() + x.world.slice(1)}</span></div>
              {got && <p className="text-xs mt-1">{x.fact}</p>}
            </div>); })}</div>
        </Modal>
      )}
      {quiz && step?.k === 'quiz' && <QuizPanel step={step} seed={act!.q.id} state={quiz} setState={setQuiz} onDone={() => { setQuiz(null); advance(); }} />}
      {done && (
        <Modal title="Mission complete! 🎉" kicker={done.q.title} onClose={() => setDone(null)}>
          <p className="text-lg">{done.q.done}</p>
          <div className="mt-3 rounded-2xl bg-[#fff6d6] p-3 font-semibold">🪙 +{done.q.coins} Science Coins</div>
          {done.survival && L.gear && <div className="mt-2 rounded-2xl bg-[#e6fff6] p-3"><b>{L.gear.emoji} {L.gear.name}</b>: {L.gear.what}<div className="text-sm mt-1">The dome is open. Explore all of {body.name.replace('The ', '')}, and visit the shops!</div></div>}
          <button className="btn btn-sun mt-4 w-full" onClick={() => setDone(null)}>Let’s go!</button>
        </Modal>
      )}
    </div>
  );
};

// ---------------------------------------------------------------- the planet's guide
const GuidePanel: React.FC<{ body: Body; free: boolean; act: Active | null; onStart: (q: Quest, survival: boolean) => void; onClose: () => void } & Pick<UniverseProps, 'onChallenge' | 'onMission'>> = ({ body, free, act, onStart, onClose, onChallenge, onMission }) => {
  const L = body.land!; const sp = useSpace();
  const team = TEAM[body.id];
  return (
    <Modal title={L.npc.name} kicker={`${L.npc.title} · ${L.town}`} onClose={onClose} wide>
      <p className="text-lg">“{L.npc.hi}”</p>
      {!free && L.survival && (
        <div className="mt-3 rounded-2xl bg-[#fff0f6] p-4 ring-2 ring-candy/40">
          <div className="text-xs font-semibold text-candy">🛡️ SURVIVAL MISSION · do this first to stay on {body.name.replace('The ', '')}</div>
          <div className="font-display text-xl">{L.hazard.emoji} {L.hazard.name}</div>
          <p className="text-sm">{L.hazard.what}</p>
          <p className="mt-2"><b>{L.survival.title}:</b> {L.survival.intro}</p>
          {act?.survival ? <div className="mt-2 text-sm font-semibold">✅ You’re on it! Check the mission box at the top.</div>
            : <button className="btn btn-sun mt-3" onClick={() => onStart(L.survival!, true)}>🛡️ Start the mission · 🪙 {L.survival.coins} + {L.gear?.emoji} {L.gear?.name}</button>}
        </div>
      )}
      {free && (
        <>
          <div className="mt-3 grid sm:grid-cols-2 gap-2">
            {L.quests.map((q) => { const did = sp.quests.includes(q.id); return (
              <div key={q.id} className={`rounded-2xl p-3 ${did ? 'bg-[#e6fff6]' : 'bg-[#f1ebff]'}`}>
                <div className="font-display">{did ? '✅' : '📋'} {q.title}</div>
                <p className="text-sm">{q.intro}</p>
                {!did && (act?.q.id === q.id ? <div className="text-sm font-semibold mt-1">You’re on it!</div> : <button className="btn btn-sun btn-sm mt-2" disabled={!!act} onClick={() => onStart(q, false)}>Start · 🪙 {q.coins}</button>)}
              </div>
            ); })}
            {team && <div className="rounded-2xl p-3 bg-[#fff6d6]"><div className="font-display">🛰️ Team mission: {team.name}</div><p className="text-sm">Do it with a robot crew or with friends online!</p><button className="btn btn-sun btn-sm mt-2" onClick={() => onMission(team.id)}>Start the team mission</button></div>}
            {body.id === 'earth' && <div className="rounded-2xl p-3 bg-[#fff6d6]"><div className="font-display">🌧️ Raindrop Rescue</div><p className="text-sm">Learn the water cycle: catch the raindrops!</p><button className="btn btn-sun btn-sm mt-2" onClick={() => onChallenge('rain')}>Play</button></div>}
            {body.id === 'ceres' && <div className="rounded-2xl p-3 bg-[#fff6d6]"><div className="font-display">☄️ Meteor Dodge</div><p className="text-sm">Fly through the asteroid belt!</p><button className="btn btn-sun btn-sm mt-2" onClick={() => onChallenge('meteor')}>Play</button></div>}
          </div>
          {body.id === 'earth' && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="btn btn-white btn-sm" onClick={() => navigate('/play/')}>🏝️ Space Explorers story</button>
              <button className="btn btn-white btn-sm" onClick={() => navigate('/lab/')}>⚗️ Potion Lab</button>
              <button className="btn btn-white btn-sm" onClick={() => navigate('/coloring/')}>🎨 Coloring Book</button>
            </div>
          )}
          {!L.quests.length && !team && <p className="mt-3 text-sm">Thanks for visiting! Check out the Trading Post for souvenirs from {body.name.replace('The ', '')}.</p>}
        </>
      )}
      {body.stats && <div className="mt-4 flex flex-wrap gap-1.5 text-xs">{Object.entries(body.stats).map(([k, v]) => <span key={k} className="bg-[#f1ebff] rounded-full px-2.5 py-1">{v}</span>)}</div>}
      <ul className="mt-3 list-disc pl-5 text-sm space-y-1">{body.facts.map((f) => <li key={f}>{f}</li>)}</ul>
    </Modal>
  );
};

// ---------------------------------------------------------------- quiz (answers shuffled, wrong answers just get crossed out)
const QuizPanel: React.FC<{ step: Extract<Step, { k: 'quiz' }>; seed: string; state: { wrong: number[]; right: boolean }; setState: (s: { wrong: number[]; right: boolean }) => void; onDone: () => void }> = ({ step, seed, state, setState, onDone }) => {
  const order = useMemo(() => { const o = step.a.map((_, i) => i); let s = hash(seed + step.q); for (let i = o.length - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; }, [step, seed]);
  return (
    <Modal title={step.q} kicker="Science question" onClose={() => setState({ ...state })}>
      <div className="grid gap-2">
        {order.map((i) => {
          const wrong = state.wrong.includes(i), right = state.right && i === step.right;
          return <button key={i} disabled={wrong || state.right} className={`rounded-2xl px-4 py-3 text-left font-semibold text-lg transition ${right ? 'bg-[#3ee0b5] text-white' : wrong ? 'bg-[#eee] line-through opacity-50' : 'bg-[#f1ebff] hover:bg-sun'}`}
            onClick={() => { if (i === step.right) { setState({ ...state, right: true }); soundFx.playFanfare?.(); say('right'); } else { setState({ ...state, wrong: [...state.wrong, i] }); soundFx.playDrip?.(); say('wrong', { polite: true }); } }}>{step.a[i]}</button>;
        })}
      </div>
      {state.wrong.length > 0 && !state.right && <p className="mt-2 text-sm">Not quite! Try another one.</p>}
      {state.right && <><div className="mt-3 rounded-2xl bg-[#e6fff6] p-3">✅ <b>Yes!</b> {step.fact}</div><button className="btn btn-sun mt-3 w-full" onClick={onDone}>Next</button></>}
    </Modal>
  );
};

// ---------------------------------------------------------------- buildings
const Price: React.FC<{ n: number }> = ({ n }) => <span className="whitespace-nowrap">🪙 {n}</span>;
const buyMsg = () => toast('Not enough Science Coins yet. Do missions, recycle junk and open your daily gift!', '🪙');

const TRASH = oceanTrash();
const RecyclePanel: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const sp = useSpace(); const n = bagCount(sp);
  const [tab, setTab] = useState<'bag' | 'log' | 'ocean' | 'facts'>('bag'); const ocean = useOcean();
  const [done, setDone] = useState<{ id: string; n: number }[] | null>(null);
  const items = Object.entries(sp.bag).filter(([, k]) => k > 0);
  const info = (id: string) => (id === 'rock' ? { ...ROCK, kind: 'Space rock', into: 'gravel for moon roads', coins: 1, year: undefined, rare: false } : junkById(id));
  const go = () => { const list = items.map(([id, k]) => ({ id, n: k })); const r = recycleAll(); if (r.pieces) { soundFx.playFanfare?.(); setDone(list); toast(`Recycled ${r.pieces} pieces for ${r.coins} Science Coins!`, '♻️'); } };
  return (
    <Modal title="♻️ Recycling Center" kicker="What is space junk, really?" onClose={onClose} wide>
      <div className="flex flex-wrap gap-2 mb-3">{([['bag', `🎒 My junk (${n})`], ['log', `📖 Junk Logbook ${sp.junkLog.length}/${JUNK.length}`], ['ocean', `🌊 Ocean Log ${ocean.log.length}/${OCEAN_TRASH.length}`], ['facts', '🧠 Junk facts']] as const).map(([k, l]) => <button key={k} className={`btn btn-sm ${tab === k ? 'btn-sun' : 'btn-white'}`} onClick={() => { setTab(k); setDone(null); }}>{l}</button>)}</div>
      {tab === 'bag' && !done && (<>
        <p className="text-sm">Space junk is anything people sent to space that doesn’t work anymore: dead satellites, old rocket parts, crash pieces, even tools astronauts dropped! On Earth you can also scoop up trash floating in the oceans with a boat. Here’s what you scooped up:</p>
        {!items.length && <p className="mt-3 rounded-2xl bg-[#f1ebff] p-3">Your backpack is empty. Fly through the junk cloud around Earth to scoop some up, or sail Earth’s oceans and pick up floating trash!</p>}
        <div className="mt-3 grid gap-2 max-h-[46vh] overflow-y-auto pr-1">{items.map(([id, k]) => { const x = info(id); if (!x) return null; return (
          <div key={id} className={`rounded-2xl p-3 flex gap-3 items-start ${x.rare ? 'bg-[#fff2c2] ring-2 ring-sun' : 'bg-[#f1ebff]'}`}>
            <div className="text-4xl">{x.emoji}</div>
            <div className="flex-1 min-w-0"><div className="font-display leading-tight">{x.name} <span className="text-sm">× {k}</span>{x.rare && <span className="ml-1 text-xs font-bold text-[#b7791f]">⭐ FAMOUS</span>}</div>
              <div className="text-xs font-bold text-grape/70">{x.kind}{x.year ? ` · ${x.year}` : ''}</div>
              <p className="text-[13px] mt-1">{x.fact}</p>
              <div className="text-xs mt-1">♻️ Becomes: <b>{x.into}</b> · 🪙 {x.coins} each</div></div>
          </div>); })}</div>
        <button className="btn btn-sun mt-3 w-full" disabled={!n} onClick={go}>♻️ Recycle everything</button>
      </>)}
      {tab === 'bag' && done && (
        <div>
          <p className="font-display text-lg">Into the machine it goes!</p>
          <div className="mt-2 grid gap-2">{done.map(({ id, n: k }, q) => { const x = info(id); if (!x) return null; return (
            <div key={id} className="recycle-row rounded-2xl bg-[#e9fff6] p-2 flex items-center gap-2 text-sm" style={{ animationDelay: `${q * 0.35}s` }}>
              <span className="text-2xl recycle-in" style={{ animationDelay: `${q * 0.35}s` }}>{x.emoji}</span><span>{x.name} × {k}</span><span className="mx-1">➜ ⚙️ ➜</span><b className="flex-1">{x.into}</b><span>🪙 {x.coins * k}</span>
            </div>); })}</div>
          <button className="btn btn-white mt-3 w-full" onClick={() => setDone(null)}>Back</button>
        </div>
      )}
      {tab === 'ocean' && (<>
        <p className="text-sm mb-2">About 8 million tons of plastic wash into the oceans every year. Sail or fly low over floating trash on Earth to scoop it up. It drifts back in every day, so keep cleaning! 🌊 You’ve cleaned up {ocean.total} pieces.</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[46vh] overflow-y-auto pr-1">{OCEAN_TRASH.map((x) => { const got = ocean.log.includes(x.id); return (
          <div key={x.id} className={`rounded-2xl p-2 text-center ${got ? 'bg-[#e9f6ff]' : 'bg-[#eee] opacity-70'}`} title={got ? x.fact : 'Not found yet'}>
            <div className="text-3xl">{got ? x.emoji : '❔'}</div>
            <div className="font-display text-sm leading-tight mt-1">{got ? x.name : 'Not found yet'}</div>
            {got && <div className="text-[11px]">♻️ {x.into}</div>}
          </div>); })}</div>
      </>)}
      {tab === 'log' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[52vh] overflow-y-auto pr-1">{JUNK.map((x) => { const got = sp.junkLog.includes(x.id); return (
          <div key={x.id} className={`rounded-2xl p-2 text-center ${got ? (x.rare ? 'bg-[#fff2c2]' : 'bg-[#f1ebff]') : 'bg-[#eee] opacity-70'}`} title={got ? x.fact : 'Not found yet'}>
            <div className="text-3xl">{got ? x.emoji : '❔'}</div>
            <div className="font-display text-sm leading-tight mt-1">{got ? x.name : (x.rare ? '⭐ A famous piece' : 'Not found yet')}</div>
            <div className="text-[11px]">{got ? `${x.kind}${x.year ? ` · ${x.year}` : ''}` : x.kind}</div>
          </div>); })}</div>
      )}
      {tab === 'facts' && <ul className="grid gap-2 text-sm">{Object.values(JUNK_FACTS).map((f) => <li key={f} className="rounded-2xl bg-[#f1ebff] p-3">{f}</li>)}</ul>}
    </Modal>
  );
};

const MechanicPanel: React.FC<{ onClose: () => void; onHangar: () => void }> = ({ onClose, onHangar }) => {
  const p = useProgress(); const sp = useSpace();
  const pay = (n: number, fn: () => void) => { if (wallet(p) < n) { fn(); toast('This one’s on the house!', '🔧'); return; } spend(n); fn(); soundFx.playChime?.(1); };
  const nextB = BLASTER[sp.blaster + 1], nextBag = BACKPACK_PRICE[sp.bagLvl + 1];
  return (
    <Modal title="🔧 Rocket Mechanic" kicker="Fuel, repairs and upgrades" onClose={onClose}>
      <div className="grid gap-2">
        <Row label={`⛽ Fuel: ${Math.round(sp.fuel)}%`} bar={sp.fuel}>{sp.fuel < 100 ? <button className="btn btn-sun btn-sm" onClick={() => pay(FUEL_COST, refuel)}>Fill up · <Price n={FUEL_COST} /></button> : <span className="text-sm">Full!</span>}</Row>
        <Row label={`🛡️ Rocket: ${Math.round(sp.hull)}%`} bar={sp.hull}>{sp.hull < 100 ? <button className="btn btn-sun btn-sm" onClick={() => pay(REPAIR_COST, repair)}>Fix it · <Price n={REPAIR_COST} /></button> : <span className="text-sm">Like new!</span>}</Row>
        <Row label={`💥 ${BLASTER[sp.blaster].name}`}>{nextB ? <button className="btn btn-white btn-sm" onClick={() => { if (!spend(nextB.price)) return buyMsg(); setSpace((s) => ({ blaster: s.blaster + 1 })); soundFx.playFanfare?.(); }}>Get {nextB.name} · <Price n={nextB.price} /></button> : <span className="text-sm">Best blaster!</span>}</Row>
        <Row label={`🎒 Backpack: ${BACKPACK[sp.bagLvl]} spaces`}>{nextBag !== undefined ? <button className="btn btn-white btn-sm" onClick={() => { if (!spend(nextBag)) return buyMsg(); setSpace((s) => ({ bagLvl: s.bagLvl + 1 })); soundFx.playFanfare?.(); }}>{BACKPACK[sp.bagLvl + 1]} spaces · <Price n={nextBag} /></button> : <span className="text-sm">Biggest!</span>}</Row>
      </div>
      <div className="font-display mt-4 mb-1">🛠️ Ship systems</div>
      <div className="grid gap-2">{SHIP_UPS.map((u) => { const l = upLvl(sp.ups, u.id), price = u.prices[l]; return (
        <div key={u.id} className="rounded-2xl bg-[#f1ebff] p-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2"><div className="text-3xl">{u.emoji}</div>
            <div className="flex-1 min-w-[150px]"><div className="font-semibold text-sm">{u.name} {'★'.repeat(l)}<span className="text-grape/30">{'★'.repeat(3 - l)}</span></div><div className="text-xs">{l ? <>Now: {u.what(l)}<br /></> : null}{price !== undefined ? `${l ? 'Next' : 'Get it'}: ${u.what(l + 1)}` : ''}</div></div>
            {price !== undefined ? <button className="btn btn-white btn-sm" onClick={() => { if (!spend(price)) return buyMsg(); setSpace((s) => ({ ups: { ...s.ups, [u.id]: l + 1 } })); soundFx.playFanfare?.(); learnFact(u.fact); toast(`${u.emoji} ${u.name} installed! ${u.fact}`, '🛠️'); }}>{l ? 'Upgrade' : 'Install'} · <Price n={price} /></button> : <span className="text-sm">Maxed!</span>}
          </div>
          <p className="text-[12px] mt-1 text-grape/70">{u.fact}</p>
        </div>); })}</div>
      <button className="btn btn-sky mt-3 w-full" onClick={() => { onClose(); onHangar(); }}>🚀 Rocket Hangar + Garage (paint, engines, new rockets)</button>
      <p className="mt-3 text-xs text-grape/70">Real fact: rockets burn fuel to push hot gas out the back. The gas pushes back on the rocket and sends it forward!</p>
    </Modal>
  );
};
const Row: React.FC<{ label: string; bar?: number; children: React.ReactNode }> = ({ label, bar, children }) => (
  <div className="rounded-2xl bg-[#f1ebff] p-3 flex items-center gap-3">
    <div className="flex-1"><div className="font-semibold text-sm">{label}</div>{bar !== undefined && <div className="mt-1 h-2 rounded-full bg-white overflow-hidden"><div className="h-full bg-candy" style={{ width: `${bar}%` }} /></div>}</div>
    {children}
  </div>
);

const ShopPanel: React.FC<{ body: Body; onClose: () => void }> = ({ body, onClose }) => {
  const p = useProgress(); const sp = useSpace();
  const [tab, setTab] = useState<'trinkets' | 'pets' | 'outfits' | 'brands'>(SPONSOR_ITEMS.length ? 'brands' : 'trinkets');
  const items = trinketsOn(body.id);
  const pets = PETS.filter((x) => x.price > 0 && (!x.where || x.where === body.id));
  return (
    <Modal title="🛍️ Trading Post" kicker={`Souvenirs from ${body.name.replace('The ', '')} · 🪙 ${wallet(p)}`} onClose={onClose} wide>
      <div className="flex gap-2 flex-wrap">
        {([...(SPONSOR_ITEMS.length ? ['brands'] as const : []), 'trinkets', 'pets', 'outfits'] as const).map((t) => <button key={t} className={`btn btn-sm ${tab === t ? 'btn-sun' : 'btn-white'}`} onClick={() => setTab(t)}>{t === 'brands' ? '⭐ Brands' : t === 'trinkets' ? '🔭 Trinkets' : t === 'pets' ? '🐾 Pets' : '🎀 Pet outfits'}</button>)}
      </div>
      {tab === 'brands' && (
        <div className="mt-2 grid sm:grid-cols-2 gap-2">
          {SPONSOR_ITEMS.map((it) => { const own = ownedCount(it.id); return (
            <div key={it.id} className="rounded-2xl p-3 bg-[#f1ebff]">
              <div className="flex items-center gap-2"><span className="text-3xl">{it.emoji}</span><div className="flex-1"><div className="font-display leading-tight">{it.name}</div><div className="text-[11px] font-semibold text-grape/60">Sponsored · {it.sponsor}{own ? ` · you have ${own}` : ''}</div></div></div>
              <button className="btn btn-sun btn-sm mt-2" onClick={() => { if (!spend(it.price)) return buyMsg(); addInv(it.id); soundFx.playFanfare?.(); toast(`${it.name} is in your home storage!`, it.emoji); }}>Get it · <Price n={it.price} /></button>
            </div>
          ); })}
          <p className="text-xs sm:col-span-2 text-grape/60">Sponsored items cost Science Coins only, never real money.</p>
        </div>
      )}
      {tab === 'trinkets' && (
        <>
          <p className="mt-2 text-sm">Trinkets go into your storage. Put them in any of your labs, and they make research every day!</p>
          {!items.length && <p className="mt-2">No trinkets here. Try another planet!</p>}
          <div className="mt-2 grid sm:grid-cols-2 gap-2">
            {items.map((it) => { const own = ownedCount(it.id); return (
              <div key={it.id} className={`rounded-2xl p-3 ${it.rarity === 'legendary' ? 'bg-[#fff6d6] ring-2 ring-sun' : it.rarity === 'rare' ? 'bg-[#e8f7ff]' : 'bg-[#f1ebff]'}`}>
                <div className="flex items-center gap-2"><span className="text-3xl">{it.emoji}</span><div className="flex-1"><div className="font-display leading-tight">{it.name}</div><div className="text-[11px] uppercase tracking-wide font-semibold text-candy">{it.rarity}{own ? ` · you have ${own}` : ''}</div></div></div>
                <p className="text-xs mt-1">{it.fact}</p>
                <button className="btn btn-sun btn-sm mt-2" onClick={() => { if (!spend(it.price)) return buyMsg(); addInv(it.id); soundFx.playFanfare?.(); toast(`${it.name} is in your lab storage!`, it.emoji); }}>Buy · <Price n={it.price} /></button>
              </div>
            ); })}
          </div>
        </>
      )}
      {tab === 'pets' && (
        <div className="mt-2 grid sm:grid-cols-2 gap-2">
          {!pets.length && <p>No pets for sale here.</p>}
          {pets.map((x) => { const own = sp.pets.includes(x.id); return (
            <div key={x.id} className="rounded-2xl p-3 bg-[#f1ebff]">
              <div className="flex items-center gap-2"><span className="text-3xl">{x.emoji}</span><div className="font-display">{x.name}</div></div>
              <p className="text-xs mt-1">{x.what}</p>
              {own ? <div className="text-sm font-semibold mt-2">✅ Yours!</div> : <button className="btn btn-sun btn-sm mt-2" onClick={() => { if (!buyPet(x.id, x.price)) return buyMsg(); soundFx.playFanfare?.(); toast(`${x.name} joined your crew!`, x.emoji); }}>Adopt · <Price n={x.price} /></button>}
            </div>
          ); })}
          <p className="text-xs sm:col-span-2">Some pets live only on certain planets. Explore to find them all!</p>
        </div>
      )}
      {tab === 'outfits' && (
        <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
          {OUTFITS.map((o) => { const own = sp.outfits.includes(o.id); return (
            <div key={o.id} className="rounded-2xl p-3 bg-[#f1ebff] text-center">
              <div className="text-3xl">{o.emoji}</div><div className="font-display text-sm">{o.name}</div>
              {own ? <div className="text-xs font-semibold mt-1">✅ Yours (dress up in 🐾 Pets)</div> : <button className="btn btn-sun btn-sm mt-1" onClick={() => { if (!buyOutfit(o.id, o.price)) return buyMsg(); soundFx.playChime?.(1.2); }}>Buy · <Price n={o.price} /></button>}
            </div>
          ); })}
        </div>
      )}
    </Modal>
  );
};

const RealtyPanel: React.FC<{ body: Body; onClose: () => void }> = ({ body, onClose }) => {
  const p = useProgress();
  const lots = PLOTS.filter((x) => x.planet === body.id);
  return (
    <Modal title="🏡 Real Estate" kicker={`Homes and labs on ${body.name.replace('The ', '')} · 🪙 ${wallet(p)}`} onClose={onClose} wide>
      <p className="text-sm">Own a home on every world! Build a lab inside, fill it with trinkets, and invite your friends over.</p>
      {!lots.length && <p className="mt-2">No homes for sale here yet. Try a bigger world!</p>}
      <div className="mt-2 grid sm:grid-cols-2 gap-2">
        {lots.map((x) => { const own = p.plots.includes(x.id); return (
          <div key={x.id} className="rounded-2xl p-3 bg-[#f1ebff]">
            <div className="flex items-center gap-2"><span className="text-3xl">{x.emoji}</span><div><div className="font-display leading-tight">{x.name}</div><div className="text-xs">Size {x.size} · +{x.bonus} research a day</div></div></div>
            <p className="text-xs mt-1">{x.blurb}</p>
            {own ? <button className="btn btn-sky btn-sm mt-2" onClick={() => navigate(`/my-lab/#${x.id}`)}>🏡 Go inside</button>
              : <button className="btn btn-sun btn-sm mt-2" onClick={() => { if (!spend(x.price)) return buyMsg(); addOnce('plots', x.id); soundFx.playFanfare?.(); toast(`You own ${x.name}! It’s in town now.`, '🏡'); }}>Buy · <Price n={x.price} /></button>}
          </div>
        ); })}
      </div>
      <div className="mt-3"><MyBusinesses /></div>
    </Modal>
  );
};

const GaragePanel: React.FC<{ body: Body; inside?: boolean; onClose: () => void; onRide: () => void }> = ({ body, inside, onClose, onRide }) => {
  const sp = useSpace(); const rides = ridesFor(body.id).filter((r) => body.id !== 'earth' || !isBoat(r)), season = seasonAt(nowMs());
  const mine = rides.filter((r) => sp.vehicles.includes(r.id));
  const current = mine.find((r) => r.id === sp.ride[body.id]) || mine[0];
  const SEASON_WORD = { winter: '❄️ winter', spring: '🌸 spring', summer: '☀️ summer', fall: '🍂 fall' } as const;
  return (
    <Modal title="🚙 Vehicle Dealership" kicker={`${rides.length} rides made for ${body.name.replace('The ', '')}`} onClose={onClose}>
      <div className="grid sm:grid-cols-2 gap-2">
        {rides.map((v) => {
          const own = sp.vehicles.includes(v.id), using = current?.id === v.id, closed = !own && !!v.season && v.season !== season;
          return (
            <div key={v.id} className={`rounded-2xl p-3 ${using ? 'bg-mint/30 ring-2 ring-mint' : 'bg-[#f1ebff]'} ${closed ? 'opacity-60' : ''}`}>
              <div className="flex items-center gap-2"><span className="text-3xl">{v.emoji}</span><div className="flex-1 min-w-0"><div className="font-display leading-tight">{v.name}</div><div className="text-[11px]">⚡ {v.speed}× walking{v.season ? ` · ${SEASON_WORD[v.season]} only` : ''}</div></div></div>
              <p className="text-xs mt-1">{v.what}</p>
              {using ? <button className="btn btn-sun btn-sm mt-2" onClick={onRide}>{inside ? '🚗 Drive it out!' : 'Ride it!'}</button>
                : own ? <button className="btn btn-sky btn-sm mt-2" onClick={() => { chooseRide(body.id, v.id); soundFx.playPop?.(1.1); toast(`You’ll ride the ${v.name} on ${body.name.replace('The ', '')} now!`, v.emoji); }}>Use this one</button>
                : closed ? <div className="text-xs font-semibold mt-2">Comes back in {SEASON_WORD[v.season!]}!</div>
                : <button className="btn btn-sun btn-sm mt-2" onClick={() => { if (!buyVehicle(v.id, v.price)) return buyMsg(); chooseRide(body.id, v.id); soundFx.playFanfare?.(); toast(`The ${v.name} is yours!`, v.emoji); }}>Buy · <Price n={v.price} /></button>}
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-grape/70">Every world needs its own rides. A Mars rover wouldn’t work in Jupiter’s clouds! Seasonal rides are for sale only in their season, and yours to keep.{body.id === 'earth' && ' Looking for a boat? They’re sold at the harbors ⚓.'}</p>
      <p className="mt-1 text-xs text-grape/70">You have {sp.vehicles.length} vehicle{sp.vehicles.length === 1 ? '' : 's'} across the galaxy. Your ride stays parked where you leave it, even when you fly away. Hop off near your home and it parks in your carport.</p>
    </Modal>
  );
};
