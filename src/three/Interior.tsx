// Walk-in buildings: every shop in town is a real room you walk around in. Staff walk their rounds and stop
// to wave when you come close (talk to them to buy things). The Vehicle Dealership shows the planet's ride on
// a turntable and scale models of real rockets from all over the world; the Rocket Mechanic has broken rockets
// being fixed and yours up on the lift. The camera looks in from the front, like a dollhouse, so nothing blocks it.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Billboard, Sparkles } from '@react-three/drei';
import { Scientist } from './Scientist';
import { RocketModel } from './RocketModel';
import { PetModel } from './Pets';
import { Label } from './Label';
import { Model, RB, pattern } from './Furniture';
import { RealRocketModel, displayHeight } from './RealRocket';
import { VehicleModel } from './Town';
import { DEFAULT_LOOK, type Look } from '../store/progress';
import type { BuildingId, Vehicle } from '../data/universe';
import type { RocketSpec } from '../data/galaxy';
import { ROCKETS } from '../data/galaxy';
import type { Mods } from '../data/rocketParts';
import type { PetKind } from '../data/shop';
import type { RealRocket } from '../data/realRockets';
import type { LabItem } from '../data/labs';
import { movieOf } from '../data/movies';
import { LANDMARKS, landmarkById, type LandmarkId } from '../data/landmarks';
import { usePassport } from '../store/passport';
import { Exhibits, EXHIBIT_AT } from './LandmarkRooms';

export type RoomId = 'garage' | 'mechanic' | 'recycle' | 'shop' | 'realty' | 'gas' | 'diner' | 'cinema' | LandmarkId;
export type Hot =
  | { k: 'exhibit'; room: LandmarkId; i: number; name: string }
  | { k: 'talk'; who: string; role: string; panel: RoomId }
  | { k: 'rocket'; id: string; name: string }
  | { k: 'ride'; own: boolean }
  | { k: 'hangar' } | { k: 'broken' } | { k: 'brand'; id: string; name: string };
export type InteriorEvents = { onHot: (h: Hot | null) => void; onExit: () => void };
type In = { x: number; y: number; keys: Record<string, boolean>; jump: boolean };

type Prop = { id: string; x: number; z: number; r?: number; s?: number; c?: string; rad?: number; wall?: 'back' | 'left' | 'right'; y?: number };
type Staff = { name: string; role: string; look: Partial<Look>; path: [number, number][]; panel: RoomId; busy?: boolean };
type Room = { name: string; emoji: string; W: number; D: number; floor: string; floorKind: string; wall: string; trim: string; props: Prop[]; staff: Staff[] };

const staffLook = (o: Partial<Look>): Look => ({ ...DEFAULT_LOOK, goggles: 'none', hat: 'none', pet: 'none', ...o } as Look);
const S = (name: string, role: string, panel: RoomId, path: [number, number][], look: Partial<Look>, busy = false): Staff => ({ name, role, panel, path, look, busy });

const ROOMS = {
  garage: { name: 'Vehicle Dealership', emoji: '🚙', W: 18, D: 14, floor: '#ffffff', floorKind: 'tiles', wall: '#efe6ff', trim: '#7c4dff',
    props: [
      { id: 'office-desk', x: -6.2, z: 3, r: Math.PI / 2, rad: 1.1 }, { id: 'office-desk', x: 6.2, z: 3, r: -Math.PI / 2, rad: 1.1, c: '#ffd23f' },
      { id: 'balloons', x: -2.9, z: 0.6, rad: 0.3 }, { id: 'balloons', x: 2.9, z: 0.6, rad: 0.3 },
      { id: 'plant-monstera', x: -8.2, z: 6.2, rad: 0.5 }, { id: 'plant-monstera', x: 8.2, z: 6.2, rad: 0.5 }, { id: 'water-cooler', x: 8.3, z: 4.4, rad: 0.4 },
      { id: 'sofa-cloud', x: -4.4, z: 5.9, r: Math.PI, rad: 1.0, c: '#c9b3ff' }, { id: 'coffee-table', x: -4.4, z: 4.6, rad: 0.8 },
      { id: 'poster-rockets', x: -6.5, z: 0, wall: 'back', y: 2.1, s: 1.3 }, { id: 'clock', x: 6.5, z: 0, wall: 'back', y: 2.4 }, { id: 'party-lights', x: 0, z: 0, wall: 'back', y: 3.1, s: 2.2 },
    ],
    staff: [
      S('Max', 'Salesman', 'garage', [[-2.6, 2.2], [2.6, 2.2], [3.4, -1.5], [-3.4, -1.5]], { name: 'Max', skin: '#8d5524', hair: '#111111', hairStyle: 'fade', shirt: '#7c4dff', top: 'tee', build: 'boy' }),
      S('Nia', 'Saleswoman', 'garage', [[-5.4, -3.8], [-5.4, 1.2], [5.4, 1.2], [5.4, -3.8]], { name: 'Nia', skin: '#e0ac69', hair: '#3a2418', hairStyle: 'ponytail', shirt: '#7c4dff', top: 'tee', build: 'girl' }),
    ] },
  mechanic: { name: 'Rocket Mechanic', emoji: '🔧', W: 18, D: 14, floor: '#c9cfe0', floorKind: 'tiles', wall: '#fff1dc', trim: '#ff7a3d',
    props: [
      { id: 'workbench', x: 0, z: -6, rad: 1.1 }, { id: 'toolchest', x: -2.4, z: -6.1, rad: 0.6 }, { id: 'toolchest', x: 2.4, z: -6.1, rad: 0.6, c: '#46c2ff' },
      { id: 'tires', x: -8.1, z: -1, rad: 0.5 }, { id: 'tires', x: -8.1, z: 0.4, rad: 0.5 }, { id: 'drum', x: 8.2, z: 1.5, rad: 0.4 }, { id: 'drum', x: 8.2, z: 2.4, rad: 0.4, c: '#ff4d5a' },
      { id: 'cone', x: -1.6, z: 1.4, rad: 0.25 }, { id: 'cone', x: 1.8, z: 1.4, rad: 0.25 }, { id: 'register', x: 5.6, z: 4.4, r: -Math.PI / 2, rad: 1.0, c: '#ff9a3d' },
      { id: 'water-cooler', x: -8.2, z: 5.6, rad: 0.4 }, { id: 'clock', x: -6, z: 0, wall: 'back', y: 2.6 }, { id: 'shelf-wall', x: 6, z: 0, wall: 'back', y: 2.2 },
    ],
    staff: [
      S('Rosa', 'Mechanic', 'mechanic', [[-1.8, -2], [1.8, -2], [1.8, 3], [-1.8, 3]], { name: 'Rosa', skin: '#c68642', hair: '#2b1a12', hairStyle: 'bun', shirt: '#ff7a3d', top: 'tee', hat: 'cap', build: 'girl' }),
      S('Gus', 'Mechanic', 'mechanic', [[4.9, -0.8]], { name: 'Gus', skin: '#f1c27d', hair: '#b5532a', hairStyle: 'curls', shirt: '#ff7a3d', top: 'tee', goggles: 'round', build: 'boy' }, true),
      S('Kai', 'Parts desk', 'mechanic', [[6.9, 4.4]], { name: 'Kai', skin: '#5c3a21', hair: '#111111', hairStyle: 'locs', shirt: '#ffd23f', top: 'tee', build: 'boy' }),
    ] },
  recycle: { name: 'Recycling Center', emoji: '♻️', W: 16, D: 12, floor: '#dff7d8', floorKind: 'checker', wall: '#f3fff0', trim: '#2f9e57',
    props: [
      { id: 'conveyor', x: -3.2, z: -3.8, rad: 1.0 }, { id: 'conveyor', x: -1.3, z: -3.8, rad: 1.0 }, { id: 'crusher', x: 2, z: -3.9, rad: 1.0 },
      { id: 'bin', x: -7, z: -1, r: Math.PI / 2, rad: 0.6, c: '#46c2ff' }, { id: 'bin', x: -7, z: 0.4, r: Math.PI / 2, rad: 0.6, c: '#ffd23f' }, { id: 'bin', x: -7, z: 1.8, r: Math.PI / 2, rad: 0.6, c: '#7bdc5a' },
      { id: 'drum', x: 6.9, z: -2.6, rad: 0.4 }, { id: 'drum', x: 6.9, z: -1.7, rad: 0.4, c: '#7bdc5a' }, { id: 'tires', x: 6.8, z: 2.2, rad: 0.5 },
      { id: 'plant-monstera', x: 7, z: 4.8, rad: 0.5 }, { id: 'poster-rockets', x: 5.2, z: 0, wall: 'back', y: 2.1 }, { id: 'clock', x: -5.4, z: 0, wall: 'back', y: 2.5 },
    ],
    staff: [S('Juno', 'Recycler', 'recycle', [[-3.8, -1.6], [3.8, -1.6], [3.8, 1.8], [-3.8, 1.8]], { name: 'Juno', skin: '#ffdbac', hair: '#e8c35a', hairStyle: 'braids', shirt: '#7bdc5a', top: 'hoodie', build: 'girl' })] },
  shop: { name: 'Trading Post', emoji: '🛍️', W: 16, D: 12, floor: '#fff1f8', floorKind: 'checker', wall: '#fff6fb', trim: '#ff5fa2',
    props: [
      { id: 'shop-shelf', x: -4.6, z: -5.3, rad: 1.0 }, { id: 'shop-shelf', x: 0, z: -5.3, rad: 1.0, c: '#fff1a8' }, { id: 'shop-shelf', x: 4.6, z: -5.3, rad: 1.0, c: '#bfe8ff' },
      { id: 'shop-shelf', x: -5.5, z: -0.6, r: Math.PI / 2, rad: 1.0 }, { id: 'register', x: 4.2, z: 1.6, r: Math.PI, rad: 1.1, c: '#ff9ad0' },
      { id: 'vending', x: 7.3, z: -1.6, r: -Math.PI / 2, rad: 0.6 }, { id: 'gumball', x: 7.2, z: 4.6, rad: 0.4 }, { id: 'balloons', x: -1.6, z: 3.8, rad: 0.3 },
      { id: 'plant-monstera', x: -7.2, z: 4.8, rad: 0.5 }, { id: 'fruit-bowl', x: 0.6, z: -1.6, rad: 0.35 }, { id: 'party-lights', x: 0, z: 0, wall: 'back', y: 3.1, s: 2 },
    ],
    staff: [S('Pip', 'Shopkeeper', 'shop', [[4.2, 0.3]], { name: 'Pip', skin: '#a86b3c', hair: '#2b1a12', hairStyle: 'puffs', shirt: '#ff5fa2', top: 'tee', build: 'girl' })] },
  realty: { name: 'Real Estate', emoji: '🏡', W: 16, D: 12, floor: '#e8f6ff', floorKind: 'planks', wall: '#f4fbff', trim: '#1f5fd6',
    props: [
      { id: 'map-table', x: 0, z: -2, rad: 1.4 }, { id: 'office-desk', x: -5, z: -4.2, rad: 1.1 }, { id: 'office-desk', x: 5, z: -4.2, rad: 1.1, c: '#ffd23f' },
      { id: 'sofa-cloud', x: -4.6, z: 4.4, r: Math.PI, rad: 1.0, c: '#bfe8ff' }, { id: 'coffee-table', x: -4.6, z: 3.1, rad: 0.8 }, { id: 'sign-sale', x: 6.6, z: 3.6, r: -0.5, rad: 0.4 },
      { id: 'sign-sale', x: 6.6, z: 0.6, r: -0.5, rad: 0.4, c: '#46c2ff' }, { id: 'plant-monstera', x: 7, z: 4.9, rad: 0.5 }, { id: 'water-cooler', x: -7.1, z: 0.4, rad: 0.4 },
      { id: 'frame-ocean', x: -3, z: 0, wall: 'back', y: 2.2 }, { id: 'frame-cat', x: 3, z: 0, wall: 'back', y: 2.2 }, { id: 'clock', x: 0, z: 0, wall: 'back', y: 2.7 },
    ],
    staff: [S('Ava', 'Real estate agent', 'realty', [[-2.2, 1.2], [2.2, 1.2], [2.6, -4.4], [-2.6, -4.4]], { name: 'Ava', skin: '#8d5524', hair: '#111111', hairStyle: 'afro', shirt: '#46c2ff', top: 'labcoat', build: 'girl' })] },
} as Record<RoomId, Room>;
// ------------------------------------------------ Earth's city shops (each city's has its own name on the sign)
Object.assign(ROOMS, {
  gas: { name: 'Gas & Go', emoji: '⛽', W: 14, D: 11, floor: '#f4f4fa', floorKind: 'tiles', wall: '#f0fff6', trim: '#2f9e57',
    props: [
      { id: 'shop-shelf', x: -4.4, z: -4.3, rad: 1.0 }, { id: 'shop-shelf', x: -0.6, z: -4.3, rad: 1.0, c: '#fff1a8' }, { id: 'shop-shelf', x: -4.4, z: -0.6, rad: 1.0, c: '#ffd6e8' },
      { id: 'fridge', x: 6.2, z: -3.8, r: -Math.PI / 2, rad: 0.6 }, { id: 'fridge', x: 6.2, z: -2.4, r: -Math.PI / 2, rad: 0.6, c: '#bfe8ff' }, { id: 'vending', x: 6.2, z: 0.2, r: -Math.PI / 2, rad: 0.6 },
      { id: 'register', x: 3.2, z: 2.2, r: Math.PI, rad: 1.1, c: '#7bdc5a' }, { id: 'gumball', x: 0.8, z: 2.4, rad: 0.4 }, { id: 'water-cooler', x: -6.1, z: 3.6, rad: 0.4 },
      { id: 'balloons', x: -1.4, z: 0.6, rad: 0.3 }, { id: 'clock', x: 4, z: 0, wall: 'back', y: 2.5 }, { id: 'party-lights', x: -2.5, z: 0, wall: 'back', y: 3.1, s: 1.4 },
    ],
    staff: [S('Sam', 'Cashier', 'gas', [[3.2, 0.9]], { name: 'Sam', skin: '#c68642', hair: '#111111', hairStyle: 'fade', shirt: '#2f9e57', top: 'tee', hat: 'cap', build: 'boy' }),
      S('Lia', 'Stocking shelves', 'gas', [[-2.5, -2.4], [-2.5, 1.2], [1.2, 1.2], [1.2, -2.4]], { name: 'Lia', skin: '#ffdbac', hair: '#b5532a', hairStyle: 'ponytail', shirt: '#2f9e57', top: 'tee', build: 'girl' })] },
  diner: { name: 'Diner', emoji: '🍔', W: 16, D: 12, floor: '#ffffff', floorKind: 'checker', wall: '#fff6e8', trim: '#ff5fa2',
    props: [
      { id: 'counter', x: -4, z: -4.8, rad: 1.0 }, { id: 'stove', x: -1.6, z: -5.0, rad: 0.7 }, { id: 'fridge', x: -6.8, z: -4.6, rad: 0.6 }, { id: 'blender', x: -4, z: -4.8, y: 0.95, rad: 0 },
      { id: 'dining-table', x: 3.2, z: -2.6, rad: 1.0 }, { id: 'chair', x: 1.9, z: -2.6, r: Math.PI / 2, rad: 0.35 }, { id: 'chair', x: 4.5, z: -2.6, r: -Math.PI / 2, rad: 0.35 },
      { id: 'dining-table', x: 3.2, z: 1.6, rad: 1.0, c: '#ffd6e8' }, { id: 'chair', x: 1.9, z: 1.6, r: Math.PI / 2, rad: 0.35 }, { id: 'chair', x: 4.5, z: 1.6, r: -Math.PI / 2, rad: 0.35 },
      { id: 'dining-table', x: -3.6, z: 1.8, rad: 1.0, c: '#bfe8ff' }, { id: 'chair', x: -4.9, z: 1.8, r: Math.PI / 2, rad: 0.35 }, { id: 'chair', x: -2.3, z: 1.8, r: -Math.PI / 2, rad: 0.35 },
      { id: 'cake', x: 6.6, z: -4.6, rad: 0.4 }, { id: 'register', x: 6.4, z: 3.6, r: -Math.PI / 2, rad: 1.0, c: '#ff9ad0' }, { id: 'plant-monstera', x: -7, z: 4.6, rad: 0.5 },
      { id: 'party-lights', x: 0, z: 0, wall: 'back', y: 3.1, s: 2 }, { id: 'clock', x: 3.5, z: 0, wall: 'back', y: 2.4 },
    ],
    staff: [S('Lou', 'Chef', 'diner', [[-2.8, -3.7]], { name: 'Lou', skin: '#8d5524', hair: '#111111', hairStyle: 'curls', shirt: '#ffffff', top: 'labcoat', hat: 'cap', build: 'boy' }, true),
      S('Mia', 'Waiter', 'diner', [[0.6, -3.6], [0.6, 3.2], [5.6, 3.2], [5.6, -0.6]], { name: 'Mia', skin: '#e0ac69', hair: '#3a2418', hairStyle: 'bun', shirt: '#ff5fa2', top: 'tee', build: 'girl' })] },
  cinema: { name: 'Movie Theater', emoji: '🎬', W: 16, D: 13, floor: '#3a1a4a', floorKind: 'planks', wall: '#2a1638', trim: '#ffd23f',
    props: [
      { id: 'counter', x: -5.6, z: 4.2, r: Math.PI / 2, rad: 1.0, c: '#ff5f5f' }, { id: 'vending', x: -7.2, z: 1.8, r: Math.PI / 2, rad: 0.6 }, { id: 'gumball', x: -7.2, z: 5.2, rad: 0.4 },
      { id: 'plant-monstera', x: 7.1, z: 5.4, rad: 0.5 }, { id: 'balloons', x: 6.4, z: 3.2, rad: 0.3 },
    ],
    staff: [S('Ray', 'Snack bar', 'cinema', [[-4.3, 4.2]], { name: 'Ray', skin: '#5c3a21', hair: '#111111', hairStyle: 'locs', shirt: '#ff5f5f', top: 'tee', build: 'boy' }),
      S('Zoe', 'Usher', 'cinema', [[5.4, 3.6], [5.4, -2.4], [-1.6, 3.6]], { name: 'Zoe', skin: '#f1c27d', hair: '#e8c35a', hairStyle: 'pigtails', shirt: '#ffd23f', top: 'tee', build: 'girl' })] },
} as Partial<Record<RoomId, Room>>);
// ------------------------------------------------ Earth's landmarks: three exhibits, benches to rest on and a guide who walks around
for (const l of LANDMARKS) (ROOMS as Record<string, Room>)[l.id] = {
  name: l.name, emoji: l.emoji, W: 18, D: 13, floor: l.floor, floorKind: l.floorKind, wall: l.wall, trim: l.trim,
  props: [
    { id: 'bench', x: -5.6, z: 2.6, r: Math.PI, rad: 0.8 }, { id: 'bench', x: 5.6, z: 2.6, r: Math.PI, rad: 0.8 }, { id: 'plant-monstera', x: -8.1, z: 5.4, rad: 0.5 }, { id: 'plant-monstera', x: 8.1, z: 5.4, rad: 0.5 },
    { id: 'clock', x: 7.9, z: 0, wall: 'back', y: 2.4 },
  ],
  staff: [S(l.guide.name, 'Guide', l.id, [[-2.8, 0.6], [2.8, 0.6], [2.4, 2.8], [-2.4, 2.8]], l.guide.look)],
};
export const roomName = (id: RoomId) => `${ROOMS[id].emoji} ${ROOMS[id].name}`;
// the movie theater's seats
const SEATS: [number, number][] = Array.from({ length: 3 }, (_, r) => Array.from({ length: 6 }, (_, c) => [(c - 2.5) * 1.1 + 0.6, -1.6 + r * 1.6] as [number, number])).flat();

const WALL_H = 3.4;
// the rocket plinths in the dealership, and their collision
const plinthSpots: [number, number][] = [[-7.6, -4.8], [-7.6, -1.6], [-7.6, 1.4], [-3.6, -5.6], [0, -6], [3.6, -5.6], [7.6, -4.8], [7.6, -1.6], [7.6, 1.4]];
const PODIUM: [number, number] = [0, -1.6];
const BROKEN: [number, number][] = [[4.9, -2.4], [-5.2, 2.2]];
const LIFT: [number, number] = [-4.4, -2.6];
const BRANDS: [number, number][] = [[-1.6, 1.2], [0.6, 1.2]];

type Props = {
  kind: RoomId; look: Look; pet: PetKind | null; petWear?: string | null; input: React.MutableRefObject<In>; active: boolean;
  vehicle: Vehicle; ownsVehicle: boolean; spec: RocketSpec; mods?: Mods; rockets: RealRocket[]; seen: string[]; brands: LabItem[];
  ev: InteriorEvents; origin: [number, number, number]; title?: string;
};

type Mover = { x: number; z: number; a: number; walk: React.MutableRefObject<number> };

export const Interior: React.FC<Props> = ({ kind, look, pet, petWear, input, active, vehicle, ownsVehicle, spec, mods, rockets, seen, brands, ev, origin, title }) => {
  const R = ROOMS[kind];
  const mark = landmarkById(kind), passport = usePassport(), seenEx = mark ? passport.seen[mark.id] || [] : [];
  const { camera } = useThree();
  const me = useMemo<Mover>(() => ({ x: 0, z: R.D / 2 - 1.4, a: Math.PI, walk: { current: 0 } }), [R]);
  const petM = useMemo<Mover>(() => ({ x: 0.8, z: R.D / 2 - 0.8, a: Math.PI, walk: { current: 0 } }), [R]);
  const meG = useRef<THREE.Group>(null), petG = useRef<THREE.Group>(null);
  const cam = useMemo(() => ({ p: new THREE.Vector3(), l: new THREE.Vector3(), first: true }), []);
  const O = useMemo(() => new THREE.Vector3(...origin), [origin]);

  // everything you bump into
  const blocks = useMemo(() => {
    const b: { x: number; z: number; r: number }[] = R.props.filter((p) => !p.wall && p.rad).map((p) => ({ x: p.x, z: p.z, r: p.rad! }));
    if (kind === 'garage') { b.push({ x: PODIUM[0], z: PODIUM[1], r: 2.2 }); plinthSpots.forEach(([x, z]) => b.push({ x, z, r: 0.75 })); }
    if (kind === 'mechanic') { b.push({ x: LIFT[0], z: LIFT[1], r: 1.8 }); BROKEN.forEach(([x, z]) => { b.push({ x: x - 1.0, z, r: 1.0 }, { x: x + 0.9, z, r: 1.0 }); }); }
    if (kind === 'shop' && brands.length) BRANDS.slice(0, brands.length).forEach(([x, z]) => b.push({ x, z, r: 0.6 }));
    if (mark) EXHIBIT_AT.forEach(([x, z]) => b.push({ x, z, r: 1.75 }));
    if (kind === 'cinema') SEATS.forEach(([x, z]) => b.push({ x, z, r: 0.5 }));
    return b;
  }, [R, kind, brands.length]);

  // staff: walk their loop, stop and wave when you're close
  const staff = useMemo(() => R.staff.map((s) => ({ ...s, m: { x: s.path[0][0], z: s.path[0][1], a: 0, walk: { current: 0 } } as Mover, i: 0 })), [R]);
  const staffG = useRef<(THREE.Group | null)[]>([]);
  const [greet, setGreet] = useState<boolean[]>(() => R.staff.map(() => false));
  const greetRef = useRef(greet); greetRef.current = greet;
  const hotKey = useRef<string>('');

  useEffect(() => () => ev.onHot(null), [ev]);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), k = input.current.keys;
    // you: move the way you push (screen directions), face where you walk
    let mx = active ? input.current.x : 0, mz = active ? -input.current.y : 0;
    if (active) { if (k.arrowup || k.w) mz = -1; if (k.arrowdown || k.s) mz = 1; if (k.arrowleft || k.a) mx = -1; if (k.arrowright || k.d) mx = 1; }
    const len = Math.hypot(mx, mz);
    if (len > 0.08) {
      const sp = 4.2 * Math.min(1, len); me.x += (mx / len) * sp * dt * Math.min(1, len); me.z += (mz / len) * sp * dt * Math.min(1, len);
      const want = Math.atan2(mx, mz); let d = want - me.a; d = Math.atan2(Math.sin(d), Math.cos(d)); me.a += d * Math.min(1, dt * 12);
    }
    me.walk.current += ((len > 0.08 ? 1 : 0) - me.walk.current) * Math.min(1, dt * 8);
    // walls and things
    const hw = R.W / 2 - 0.45, hd = R.D / 2 - 0.45;
    for (const b of blocks) { const dx = me.x - b.x, dz = me.z - b.z, d = Math.hypot(dx, dz), r = b.r + 0.35; if (d < r && d > 1e-4) { me.x = b.x + (dx / d) * r; me.z = b.z + (dz / d) * r; } }
    for (const s of staff) { const dx = me.x - s.m.x, dz = me.z - s.m.z, d = Math.hypot(dx, dz); if (d < 0.7 && d > 1e-4) { me.x = s.m.x + (dx / d) * 0.7; me.z = s.m.z + (dz / d) * 0.7; } }
    me.x = Math.max(-hw, Math.min(hw, me.x));
    // the door is in the middle of the front wall: walk out through it
    if (me.z > hd) { if (Math.abs(me.x) < 1.3 && me.z > R.D / 2 + 0.2) { ev.onExit(); return; } if (Math.abs(me.x) >= 1.3) me.z = hd; }
    me.z = Math.max(-hd, me.z);
    if (meG.current) { meG.current.position.set(me.x, 0, me.z); meG.current.rotation.y = me.a; }
    // your pet tags along
    { const dx = me.x - petM.x, dz = me.z - petM.z, d = Math.hypot(dx, dz); if (d > 1.3) { petM.x += (dx / d) * Math.min(d - 1.3, 4.5 * dt); petM.z += (dz / d) * Math.min(d - 1.3, 4.5 * dt); petM.a = Math.atan2(dx, dz); } if (petG.current) { petG.current.position.set(petM.x, 0.45, petM.z); petG.current.rotation.y = petM.a; } }

    // staff
    const g2 = [...greetRef.current]; let changed = false;
    staff.forEach((s, i) => {
      const dx = me.x - s.m.x, dz = me.z - s.m.z, near = Math.hypot(dx, dz) < 2.6;
      if (near) { const want = Math.atan2(dx, dz); let d = want - s.m.a; d = Math.atan2(Math.sin(d), Math.cos(d)); s.m.a += d * Math.min(1, dt * 6); s.m.walk.current *= 0.8; }
      else if (s.path.length > 1) {
        const [tx, tz] = s.path[s.i], ex = tx - s.m.x, ez = tz - s.m.z, d = Math.hypot(ex, ez);
        if (d < 0.15) s.i = (s.i + 1) % s.path.length; else { s.m.x += (ex / d) * 1.3 * dt; s.m.z += (ez / d) * 1.3 * dt; const want = Math.atan2(ex, ez); let dd = want - s.m.a; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); s.m.a += dd * Math.min(1, dt * 6); }
        s.m.walk.current += ((d < 0.15 ? 0 : 1) - s.m.walk.current) * Math.min(1, dt * 6);
      } else if (!s.busy) { s.m.a += (Math.atan2(0, 1) - s.m.a) * Math.min(1, dt * 2); }
      if (g2[i] !== near) { g2[i] = near; changed = true; }
      const g = staffG.current[i]; if (g) { g.position.set(s.m.x, 0, s.m.z); g.rotation.y = s.m.a; }
    });
    if (changed) setGreet(g2);

    // what can I do here?
    let hot: Hot | null = null, best = 99;
    const consider = (x: number, z: number, r: number, h: Hot) => { const d = Math.hypot(me.x - x, me.z - z); if (d < r && d < best) { best = d; hot = h; } };
    staff.forEach((s) => consider(s.m.x, s.m.z, 2.3, { k: 'talk', who: s.name, role: s.role, panel: s.panel }));
    if (kind === 'garage') { consider(PODIUM[0], PODIUM[1], 3.3, { k: 'ride', own: ownsVehicle }); rockets.forEach((r, i) => plinthSpots[i] && consider(plinthSpots[i][0], plinthSpots[i][1], 1.7, { k: 'rocket', id: r.id, name: r.name })); }
    if (kind === 'mechanic') { consider(5.6, 4.4, 2.0, { k: 'hangar' }); consider(LIFT[0], LIFT[1], 2.6, { k: 'hangar' }); BROKEN.forEach(([x, z]) => consider(x, z, 2.4, { k: 'broken' })); }
    if (kind === 'shop') brands.forEach((b, i) => BRANDS[i] && consider(BRANDS[i][0], BRANDS[i][1], 1.5, { k: 'brand', id: b.id, name: b.name }));
    if (mark) mark.exhibits.forEach((e, i) => consider(EXHIBIT_AT[i][0], EXHIBIT_AT[i][1], 3.1, { k: 'exhibit', room: mark.id, i, name: `${e.emoji} ${e.name}` }));
    const key = hot ? JSON.stringify(hot) : '';
    if (key !== hotKey.current) { hotKey.current = key; ev.onHot(hot); }

    // the camera looks in from the front and a bit above, like a dollhouse
    const cx = Math.max(-R.W / 2 + 5, Math.min(R.W / 2 - 5, me.x)) * 0.85;
    const want = new THREE.Vector3(cx, 6.3, Math.min(me.z + 7.2, R.D / 2 + 5)).add(O);
    const look2 = new THREE.Vector3(me.x * 0.9, mark ? 2.4 : 0.7 /* (exhibits are tall: look up at them, clear of the buttons) */, me.z - 1.8).add(O);
    if (cam.first) { cam.p.copy(want); cam.l.copy(look2); cam.first = false; } else { cam.p.lerp(want, 1 - Math.exp(-dt * 4)); cam.l.lerp(look2, 1 - Math.exp(-dt * 6)); }
    camera.position.copy(cam.p); camera.up.set(0, 1, 0); camera.lookAt(cam.l);
  });

  const floorTex = useMemo(() => { const t = pattern(R.floorKind, R.floor, 1).clone(); t.repeat.set(R.W / 2, R.D / 2); t.needsUpdate = true; return t; }, [R]);
  const wallM = useMemo(() => new THREE.MeshStandardMaterial({ color: R.wall, roughness: 0.85 }), [R]);
  const trimM = useMemo(() => new THREE.MeshStandardMaterial({ color: R.trim, roughness: 0.6 }), [R]);
  const wallPos = (p: Prop): { pos: [number, number, number]; rot: number } => p.wall === 'left' ? { pos: [-R.W / 2 + 0.08, p.y ?? 2, p.x], rot: Math.PI / 2 } : p.wall === 'right' ? { pos: [R.W / 2 - 0.08, p.y ?? 2, p.x], rot: -Math.PI / 2 } : { pos: [p.x, p.y ?? 2, -R.D / 2 + 0.08], rot: 0 };
  const broken = useMemo(() => [ROCKETS[2] || ROCKETS[0], ROCKETS[3] || ROCKETS[1]], []);

  return (
    <group position={origin}>
      <color attach="background" args={['#1d1145']} />
      <ambientLight intensity={0.5} />
      <pointLight position={[0, 6, 2]} intensity={60} distance={30} color="#fff3e0" />
      {/* floor, walls (the front one is low so you can see in), the open doorway */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}><planeGeometry args={[R.W, R.D]} /><meshStandardMaterial map={floorTex} roughness={0.35} metalness={0.05} /></mesh>
      <mesh material={wallM} position={[0, WALL_H / 2, -R.D / 2 - 0.1]}><boxGeometry args={[R.W + 0.4, WALL_H, 0.2]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={wallM} position={[s * (R.W / 2 + 0.1), WALL_H / 2, 0]}><boxGeometry args={[0.2, WALL_H, R.D + 0.2]} /></mesh>)}
      <mesh material={trimM} position={[0, 0.15, -R.D / 2 + 0.01]}><boxGeometry args={[R.W, 0.3, 0.06]} /></mesh>
      {[-1, 1].map((s) => <mesh key={'t' + s} material={trimM} position={[s * (R.W / 2 - 0.01), 0.15, 0]}><boxGeometry args={[0.06, 0.3, R.D]} /></mesh>)}
      {[-1, 1].map((s) => <mesh key={'f' + s} material={wallM} position={[s * (R.W / 4 + 0.65), 0.35, R.D / 2 + 0.1]}><boxGeometry args={[R.W / 2 - 1.3, 0.7, 0.2]} /></mesh>)}
      <mesh position={[0, 0.012, R.D / 2 - 0.4]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2.4, 0.9]} /><meshStandardMaterial color={R.trim} /></mesh>
      <Billboard position={[0, 1.2, R.D / 2 + 0.3]}><Label fontSize={0.32} color="#ffffff" outlineWidth={0.05} outlineColor="#1d0b4f">🚪 EXIT</Label></Billboard>
      {kind !== 'cinema' && !mark && <Label position={[0, 2.95, -R.D / 2 + 0.05]} fontSize={0.55} color={R.trim} outlineWidth={0.04} outlineColor="#ffffff">{(title || `${R.emoji} ${R.name}`).toUpperCase()}</Label>}

      {R.props.map((p, i) => {
        if (p.wall) { const w = wallPos(p); return <group key={i} position={w.pos} rotation={[0, w.rot, 0]} scale={p.s || 1}><Model id={p.id} c={p.c} /></group>; }
        return <group key={i} position={[p.x, 0, p.z]} rotation={[0, p.r || 0, 0]} scale={p.s || 1}><Model id={p.id} c={p.c} /></group>;
      })}

      {mark && <Exhibits list={mark.exhibits} seen={seenEx} trim={R.trim} />}
      {kind === 'garage' && <Showroom vehicle={vehicle} rockets={rockets} seen={seen} />}
      {kind === 'cinema' && <Theater W={R.W} D={R.D} title={title} />}
      {kind === 'diner' && <Sparkles count={16} scale={[0.8, 1.6, 0.6]} position={[-1.6, 1.8, -5.0]} size={10} speed={0.5} color="#ffffff" opacity={0.6} />}
      {kind === 'gas' && <Slushie />}
      {kind === 'mechanic' && (
        <>
          <group position={[LIFT[0], 0, LIFT[1]]}><Model id="lift" /><group position={[0, 0.58, 0]} scale={1.35}><RocketModel spec={spec} mods={mods} /></group>
            <Billboard position={[0, 4.4, 0]}><Label fontSize={0.3} color="#ffd23f" outlineWidth={0.05} outlineColor="#1d0b4f">Your rocket</Label></Billboard></group>
          {BROKEN.map(([x, z], i) => (
            <group key={i} position={[x, 0, z]}>
              {[-1.0, 1.0].map((o) => <RB key={o} p={[o, 0.35, 0]} s={[0.3, 0.7, 0.9]} c="#ffd23f" rad={0.05} />)}
              <group position={[0, 1.15, 0]} rotation={[0, i ? 0.25 : -0.2, 0]}><group position={[1.3, 0, 0]} rotation={[0, 0, Math.PI / 2 - (i ? 0.08 : -0.06)]} scale={1.15}><RocketModel spec={broken[i]} /></group></group>
              <Sparkles count={14} scale={[1.2, 0.8, 1.2]} position={[0.2, 1.1, 0.3]} size={6} speed={2.2} color="#ffb23f" />
              <Sparkles count={20} scale={[1.6, 2.6, 1.6]} position={[-0.6, 1.9, 0]} size={14} speed={0.4} color="#9a9aaa" opacity={0.5} />
              <Billboard position={[0, 2.5, 0]}><Label fontSize={0.26} color="#ffffff" outlineWidth={0.05} outlineColor="#1d0b4f">{i ? '🔧 Hit a space rock' : '🔧 Engine trouble'}</Label></Billboard>
            </group>
          ))}
          <Billboard position={[5.6, 2.3, 4.4]}><Label fontSize={0.3} color="#ffd23f" outlineWidth={0.05} outlineColor="#1d0b4f">🚀 PARTS + PAINT</Label></Billboard>
        </>
      )}
      {kind === 'shop' && brands.map((b, i) => BRANDS[i] && (
        <group key={b.id} position={[BRANDS[i][0], 0, BRANDS[i][1]]}><Model id={b.id} />
          <Billboard position={[0, 1.6, 0]}><Label fontSize={0.2} color="#ffffff" outlineWidth={0.04} outlineColor="#1d0b4f">{`${b.name} · Sponsored`}</Label></Billboard></group>
      ))}

      {staff.map((s, i) => (
        <group key={s.name} ref={(el) => { staffG.current[i] = el; }}>
          <Scientist look={staffLook(s.look)} walk={s.m.walk} wave={greet[i]} scale={0.72} />
          <Billboard position={[0, 2.35, 0]}><Label fontSize={0.26} color="#ffffff" outlineWidth={0.05} outlineColor="#1d0b4f">{`${greet[i] ? '💬 ' : ''}${s.name} · ${s.role}`}</Label></Billboard>
          {s.busy && <Sparkles count={10} scale={[0.6, 0.5, 0.6]} position={[0, 1.0, 0.55]} size={5} speed={2.5} color="#ffd23f" />}
        </group>
      ))}

      <group ref={meG}><Scientist look={{ ...look, pet: 'none' }} walk={me.walk} scale={0.7} /></group>
      {pet && <group ref={petG}><group scale={0.55}><PetModel kind={pet} outfit={petWear} /></group></group>}
    </group>
  );
};

// ---------------------------------------------------------------- the dealership showroom
const Showroom: React.FC<{ vehicle: Vehicle; rockets: RealRocket[]; seen: string[] }> = ({ vehicle, rockets, seen }) => {
  const turn = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (turn.current) turn.current.rotation.y += dt * 0.5; });
  return (
    <>
      <group position={[PODIUM[0], 0, PODIUM[1]]}>
        <mesh position={[0, 0.15, 0]}><cylinderGeometry args={[2.1, 2.25, 0.3, 48]} /><meshStandardMaterial color="#2a1a5a" metalness={0.3} roughness={0.3} /></mesh>
        <mesh position={[0, 0.31, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.9, 2.05, 48]} /><meshBasicMaterial color="#ffd23f" toneMapped={false} /></mesh>
        <group ref={turn} position={[0, 0.3, 0]} scale={1.35}><VehicleModel v={vehicle} /></group>
        <spotLight position={[0, 6, 2]} angle={0.5} penumbra={0.6} intensity={80} distance={14} color="#fff6e0" />
        <Billboard position={[0, 3.6, 0]}><Label fontSize={0.38} color="#ffd23f" outlineWidth={0.06} outlineColor="#1d0b4f">{`${vehicle.emoji} ${vehicle.name}`}</Label></Billboard>
      </group>
      {rockets.map((r, i) => plinthSpots[i] && (
        <group key={r.id} position={[plinthSpots[i][0], 0, plinthSpots[i][1]]}>
          <mesh position={[0, 0.22, 0]}><cylinderGeometry args={[0.55, 0.62, 0.44, 28]} /><meshStandardMaterial color="#ffffff" roughness={0.3} /></mesh>
          <mesh position={[0, 0.45, 0]}><cylinderGeometry args={[0.56, 0.56, 0.03, 28]} /><meshStandardMaterial color={seen.includes(r.id) ? '#3ee0b5' : '#ffd23f'} emissive={seen.includes(r.id) ? '#3ee0b5' : '#ffd23f'} emissiveIntensity={0.4} /></mesh>
          <group position={[0, 0.46, 0]}><RealRocketModel r={r} /></group>
          <Billboard position={[0, 0.46 + displayHeight(r) + 0.35, 0]}><Label fontSize={0.2} color="#ffffff" outlineWidth={0.04} outlineColor="#1d0b4f">{`${r.flag} ${r.name}${seen.includes(r.id) ? ' ✓' : ''}`}</Label></Billboard>
        </group>
      ))}
    </>
  );
};

// ---------------------------------------------------------------- the movie theater: a big screen and rows of red seats
const Theater: React.FC<{ W: number; D: number; title?: string }> = ({ W, D, title }) => {
  const screen = useRef<THREE.MeshStandardMaterial>(null);
  const mv = movieOf();
  useFrame(({ clock }) => { const t = clock.elapsedTime; if (screen.current) { screen.current.color.setHSL((t * 0.05) % 1, 0.55, 0.55); screen.current.emissive.setHSL((t * 0.05 + 0.5) % 1, 0.6, 0.25); } });
  return (
    <>
      <mesh position={[0, 2.0, -D / 2 + 0.12]}><planeGeometry args={[W * 0.62, 2.7]} /><meshStandardMaterial ref={screen} color="#ffffff" emissive="#46c2ff" emissiveIntensity={0.8} toneMapped={false} /></mesh>
      <mesh position={[0, 2.0, -D / 2 + 0.1]}><planeGeometry args={[W * 0.62 + 0.4, 3.1]} /><meshStandardMaterial color="#111018" /></mesh>
      <Label position={[0, 2.35, -D / 2 + 0.14]} fontSize={0.9}>{mv.poster}</Label>
      <Label position={[0, 1.35, -D / 2 + 0.14]} fontSize={0.3} color="#ffffff" outlineWidth={0.04} outlineColor="#1d0b4f">{`Today: ${mv.title}`}</Label>
      <Label position={[0, 3.25, -D / 2 + 0.14]} fontSize={0.3} color="#ffd23f" outlineWidth={0.04} outlineColor="#1d0b4f">{title || '🎬 Movie Theater'}</Label>
      {[-1, 1].map((s) => <mesh key={s} position={[s * (W * 0.31 + 0.5), 2.0, -D / 2 + 0.2]}><boxGeometry args={[0.6, 3.2, 0.3]} /><meshStandardMaterial color="#c8102e" roughness={0.9} /></mesh>)}
      {SEATS.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.25, 0]}><boxGeometry args={[0.8, 0.5, 0.7]} /><meshStandardMaterial color="#c8102e" roughness={0.8} /></mesh>
          <mesh position={[0, 0.65, 0.32]}><boxGeometry args={[0.8, 0.8, 0.12]} /><meshStandardMaterial color="#a00d24" roughness={0.8} /></mesh>
        </group>
      ))}
      {/* the popcorn machine */}
      <group position={[-5.6, 0.95, 4.2]}>
        <mesh position={[0, 0.5, 0]}><boxGeometry args={[0.7, 0.8, 0.6]} /><meshStandardMaterial color="#fff6d6" transparent opacity={0.5} /></mesh>
        <mesh position={[0, 0.95, 0]}><boxGeometry args={[0.8, 0.12, 0.7]} /><meshStandardMaterial color="#ff5f5f" /></mesh>
        <Sparkles count={18} scale={[0.5, 0.5, 0.4]} position={[0, 0.45, 0]} size={8} speed={1.5} color="#fff3b0" />
      </group>
      <Billboard position={[-5.6, 2.6, 4.2]}><Label fontSize={0.3} color="#ffd23f" outlineWidth={0.05} outlineColor="#1d0b4f">🍿 SNACK BAR</Label></Billboard>
    </>
  );
};

// ---------------------------------------------------------------- a slushie machine that spins (gas station)
const Slushie: React.FC = () => {
  const a = useRef<THREE.Group>(null), b = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (a.current) a.current.rotation.y += dt * 2; if (b.current) b.current.rotation.y -= dt * 2.4; });
  return (
    <group position={[1.2, 0, 2.5]}>
      <mesh position={[0, 0.5, 0]}><boxGeometry args={[1.1, 1.0, 0.6]} /><meshStandardMaterial color="#e8e4f4" /></mesh>
      {[[-0.27, '#46c2ff', a], [0.27, '#ff5fa2', b]].map(([x, c, r]) => (
        <group key={String(x)} position={[x as number, 1.35, 0]}>
          <mesh><cylinderGeometry args={[0.22, 0.22, 0.7, 14]} /><meshStandardMaterial color={c as string} transparent opacity={0.75} /></mesh>
          <group ref={r as React.RefObject<THREE.Group>}><mesh><boxGeometry args={[0.32, 0.5, 0.04]} /><meshStandardMaterial color="#ffffff" /></mesh></group>
        </group>
      ))}
      <Billboard position={[0, 2.2, 0]}><Label fontSize={0.24} color="#ffffff" outlineWidth={0.04} outlineColor="#1d0b4f">🧊 SLUSHIES</Label></Billboard>
    </group>
  );
};
