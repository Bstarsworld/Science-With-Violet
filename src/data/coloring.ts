// Violet's Coloring Book: each page is a list of shapes a kid can tap to fill. Drawn on a 600 x 600 page.
export type Shape = { t: 'path' | 'circle' | 'ellipse' | 'rect' | 'polygon'; a: Record<string, string | number>; line?: boolean };
export type ColorPage = { id: string; title: string; emoji: string; shapes: Shape[] };

const P = (d: string, line = false): Shape => ({ t: 'path', a: { d }, line });
const C = (cx: number, cy: number, r: number): Shape => ({ t: 'circle', a: { cx, cy, r } });
const E = (cx: number, cy: number, rx: number, ry: number, transform?: string): Shape => ({ t: 'ellipse', a: transform ? { cx, cy, rx, ry, transform } : { cx, cy, rx, ry } });
const Rr = (x: number, y: number, width: number, height: number, rx = 0): Shape => ({ t: 'rect', a: { x, y, width, height, rx } });
const star = (cx: number, cy: number, r: number): Shape => ({ t: 'polygon', a: { points: Array.from({ length: 10 }, (_, i) => { const rr = i % 2 ? r * 0.45 : r, a = (i / 10) * Math.PI * 2 - Math.PI / 2; return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`; }).join(' ') } });
const cloud = (cx: number, cy: number, s = 1) => P(`M${cx - 70 * s},${cy} a${28 * s},${28 * s} 0 1 1 ${45 * s},${-12 * s} a${34 * s},${34 * s} 0 1 1 ${55 * s},${2 * s} a${26 * s},${26 * s} 0 1 1 ${40 * s},${16 * s} Z`);
const rays = (cx: number, cy: number, r1: number, r2: number, n = 8) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2, w = 0.16;
  const pt = (rad: number, ang: number) => `${(cx + Math.cos(ang) * rad).toFixed(1)},${(cy + Math.sin(ang) * rad).toFixed(1)}`;
  return { t: 'polygon', a: { points: `${pt(r1, a - w)} ${pt(r2, a)} ${pt(r1, a + w)}` } } as Shape;
});
const band = (cx: number, cy: number, ro: number, ri: number) => P(`M${cx - ro},${cy} A${ro},${ro} 0 0 1 ${cx + ro},${cy} L${cx + ri},${cy} A${ri},${ri} 0 0 0 ${cx - ri},${cy} Z`);
const ring = (cx: number, cy: number, rx: number, ry: number, w: number, rot = 0): Shape => ({ t: 'path', a: { d: `M${cx - rx},${cy} a${rx},${ry} 0 1,0 ${rx * 2},0 a${rx},${ry} 0 1,0 ${-rx * 2},0 Z M${cx - rx + w},${cy} a${rx - w},${ry - w * 0.4} 0 1,0 ${(rx - w) * 2},0 a${rx - w},${ry - w * 0.4} 0 1,0 ${-(rx - w) * 2},0 Z`, fillRule: 'evenodd', transform: `rotate(${rot} ${cx} ${cy})` } });
const drop = (x: number, y: number, s = 1) => P(`M${x},${y - 22 * s} C${x + 4 * s},${y - 10 * s} ${x + 14 * s},${y - 2 * s} ${x + 14 * s},${y + 8 * s} A${14 * s},${14 * s} 0 1 1 ${x - 14 * s},${y + 8 * s} C${x - 14 * s},${y - 2 * s} ${x - 4 * s},${y - 10 * s} ${x},${y - 22 * s} Z`);

// stegosaurus plates sit along the top of its body
const plates = [190, 240, 290, 340, 390].map((x) => {
  const cx = 290, cy = 370, rx = 150, ry = 85;
  const y = cy - ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2)) + 14;
  const h = 62 - Math.abs(x - 290) * 0.12;
  return P(`M${x - 26},${y} Q${x - 10},${y - h * 0.7} ${x},${y - h} Q${x + 10},${y - h * 0.7} ${x + 26},${y} Z`);
});

export const PAGES: ColorPage[] = [
  {
    id: 'rocket', title: 'Blast Off!', emoji: '🚀',
    shapes: [
      Rr(0, 0, 600, 600), C(470, 110, 58), ring(470, 110, 100, 26, 16, -12), C(85, 95, 38), C(75, 85, 8), C(98, 108, 6),
      star(170, 60, 16), star(380, 230, 12), star(120, 250, 14), star(530, 290, 15), star(210, 170, 10),
      C(225, 520, 42), C(375, 520, 42), C(300, 548, 48),
      P('M275,385 C268,430 285,472 300,505 C315,472 332,430 325,385 Z'), P('M288,385 C286,416 292,442 300,465 C308,442 314,416 312,385 Z'),
      P('M254,290 C218,312 204,352 204,398 L252,372 Z'), P('M346,290 C382,312 396,352 396,398 L348,372 Z'),
      P('M254,215 L346,215 C352,262 354,312 350,365 L250,365 C246,312 248,262 254,215 Z'),
      P('M300,118 C326,146 341,180 346,215 L254,215 C259,180 274,146 300,118 Z'),
      P('M249,328 L351,328 L351,350 L249,350 Z'), C(300, 268, 31), C(300, 268, 20), P('M266,365 L334,365 L324,388 L276,388 Z'),
      Rr(293, 300, 14, 90, 7),
      cloud(110, 590, 1.3), cloud(510, 592, 1.3),
    ],
  },
  {
    id: 'volcano', title: 'Volcano Eruption', emoji: '🌋',
    shapes: [
      Rr(0, 0, 600, 600), C(505, 95, 48), ...rays(505, 95, 58, 88),
      cloud(250, 170, 1), cloud(360, 120, 0.9), cloud(110, 90, 0.8),
      C(275, 205, 15), C(322, 185, 13), C(298, 150, 11), C(340, 228, 9),
      P('M60,560 L232,252 Q300,228 368,252 L540,560 Z'),
      P('M232,252 Q300,228 368,252 Q300,276 232,252 Z'),
      P('M252,258 C258,300 240,330 256,368 C274,334 264,300 282,264 Z'), P('M340,262 C338,302 360,330 348,372 C330,338 324,300 318,264 Z'),
      P('M0,540 L600,540 L600,600 L0,600 Z'), E(110, 560, 40, 18), E(480, 565, 50, 20), E(300, 585, 30, 12),
      P('M30,540 C40,480 70,470 75,540 Z'), P('M560,540 C555,490 530,480 520,540 Z'),
    ],
  },
  {
    id: 'dino', title: 'Dino Day', emoji: '🦕',
    shapes: [
      Rr(0, 0, 600, 600), C(80, 80, 45), cloud(300, 90, 0.9), cloud(500, 140, 0.8),
      P('M0,500 Q300,455 600,500 L600,600 L0,600 Z'),
      Rr(535, 330, 24, 150, 8), cloud(547, 330, 0.9),
      ...plates,
      P('M150,380 C100,392 62,420 32,472 C82,452 122,432 164,422 Z'),
      Rr(190, 410, 44, 95, 18), Rr(340, 410, 44, 95, 18), E(290, 370, 150, 85),
      P('M410,342 C440,300 470,280 505,284 C540,289 556,315 546,341 C536,362 506,366 482,361 C462,366 442,382 426,398 Z'),
      E(300, 412, 100, 34), Rr(240, 420, 44, 92, 18), Rr(390, 415, 44, 92, 18),
      C(512, 310, 11), C(514, 311, 5),
      P('M500,342 Q515,352 530,342', true),
      E(110, 535, 30, 40), P('M86,530 L98,520 L108,534 L118,520 L132,532', true),
    ],
  },
  {
    id: 'potion', title: 'Potion Lab', emoji: '🧪',
    shapes: [
      Rr(0, 0, 600, 460), C(480, 140, 72), C(480, 140, 56), star(468, 125, 12),
      Rr(40, 112, 200, 14, 4), Rr(60, 60, 40, 52, 8), Rr(118, 72, 36, 40, 8), Rr(172, 52, 46, 60, 10),
      Rr(0, 455, 600, 145), Rr(0, 446, 600, 24, 6),
      P('M260,185 L260,252 L172,438 Q166,456 186,456 L414,456 Q434,456 428,438 L340,252 L340,185 Z'),
      P('M212,352 L388,352 L428,438 Q434,456 414,456 L186,456 Q166,456 172,438 Z'),
      Rr(248, 165, 104, 24, 9), C(300, 138, 15), C(284, 104, 11), C(313, 78, 8),
      C(250, 412, 11), C(332, 398, 14), C(292, 432, 8),
      P('M66,322 L66,450 Q66,456 72,456 L156,456 Q162,456 162,450 L162,322 Z'), P('M66,398 L162,398 L162,450 Q162,456 156,456 L72,456 Q66,456 66,450 Z'),
      Rr(452, 290, 28, 140, 14), Rr(492, 280, 28, 150, 14), Rr(532, 296, 28, 134, 14),
      Rr(454, 370, 24, 58, 12), Rr(494, 350, 24, 78, 12), Rr(534, 385, 24, 43, 12),
      Rr(436, 395, 140, 22, 6),
    ],
  },
  {
    id: 'space', title: 'Planets & Moons', emoji: '🪐',
    shapes: [
      Rr(0, 0, 600, 600), star(60, 60, 14), star(320, 50, 10), star(560, 300, 14), star(380, 560, 12), star(60, 540, 16), star(540, 520, 10), star(420, 250, 9),
      C(215, 330, 150), C(165, 270, 26), C(270, 390, 34), C(160, 400, 18), ring(215, 330, 235, 55, 22, -18),
      C(500, 135, 46), C(486, 120, 10), C(515, 152, 8),
      P('M470,408 C420,386 380,336 356,300 C410,332 462,360 500,404 Z'), C(488, 420, 24),
      E(110, 140, 52, 16), P('M78,136 Q110,92 142,136 Z'), C(80, 150, 5), C(110, 154, 5), C(140, 150, 5),
    ],
  },
  {
    id: 'rainbow', title: 'Rainbow Weather', emoji: '🌈',
    shapes: [
      Rr(0, 0, 600, 600), C(95, 95, 46), ...rays(95, 95, 56, 86),
      band(300, 430, 270, 245), band(300, 430, 245, 220), band(300, 430, 220, 195), band(300, 430, 195, 170), band(300, 430, 170, 145), band(300, 430, 145, 120),
      P('M0,470 Q300,420 600,470 L600,600 L0,600 Z'),
      cloud(65, 445, 1.15), cloud(540, 445, 1.15),
      cloud(470, 120, 0.95), drop(440, 190), drop(480, 215), drop(515, 185), drop(460, 250, 0.8),
      ...[[130, 530], [300, 545], [470, 528]].flatMap(([x, y]) => [Rr(x - 3, y, 6, 50, 3), C(x - 16, y - 8, 13), C(x + 16, y - 8, 13), C(x, y - 24, 13), C(x, y + 8, 13), C(x, y - 8, 10)]),
    ],
  },
];
