// Cartoon surfaces for the real planets, painted in code on a small canvas (nothing to download).
import * as THREE from 'three';
import type { Body } from '../data/universe';

const cache = new Map<string, THREE.Texture>();

function rng(seed: number) { let s = seed * 9973 + 17; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
// smooth value noise
function noise2(seed: number) {
  const r = rng(seed), N = 64, g = Array.from({ length: N * N }, r);
  const at = (x: number, y: number) => g[((y % N) + N) % N * N + ((x % N) + N) % N];
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
const fbm = (n: (x: number, y: number) => number, x: number, y: number) => n(x, y) * 0.55 + n(x * 2.1, y * 2.1) * 0.3 + n(x * 4.3, y * 4.3) * 0.15;
const mix = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** a 256×128 equirectangular texture for a body */
export function planetTexture(b: Body): THREE.Texture {
  const hit = cache.get(b.id); if (hit) return hit;
  const W = b.look === 'gas' || b.look === 'earth' ? 512 : 256, H = W / 2; // giant planets fill the screen up close, so they get a sharper map
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  const n = noise2(hash(b.id) % 1000);
  const c1 = new THREE.Color(b.color), c2 = new THREE.Color(b.color2), white = new THREE.Color('#ffffff');
  const ocean = new THREE.Color('#2f7de0'), land = new THREE.Color('#4fbf6a'), sand = new THREE.Color('#e8c886');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, lat = Math.abs(v - 0.5) * 2;
    let c: THREE.Color;
    const nx = u * 8, ny = v * 4;
    switch (b.look) {
      case 'gas': {
        const band = Math.sin(v * 38 + fbm(n, nx * 0.6, ny * 2) * 4);
        c = mix(c1, c2, band * 0.5 + 0.5);
        if (b.id === 'jupiter') { // the Great Red Spot: a storm bigger than Earth, with soft swirly edges
          const dx = (u - 0.68) * 5, dy = (v - 0.64) * 9, r2 = dx * dx + dy * dy + (fbm(n, nx * 3, ny * 3) - 0.5) * 0.03;
          if (r2 < 0.08) c = mix(c, mix(new THREE.Color('#c9462c'), new THREE.Color('#f0956a'), r2 / 0.08), Math.min(1, (0.08 - r2) / 0.025));
        }
        break;
      }
      case 'earth': {
        const h = fbm(n, nx, ny);
        c = h > 0.56 ? mix(land, new THREE.Color('#2f9e57'), (h - 0.56) * 4) : h > 0.53 ? sand : mix(new THREE.Color('#1f5fd6'), ocean, h * 1.6);
        if (lat > 0.82) c = white;
        const cloud = fbm(n, nx * 1.7 + 30, ny * 1.7);
        if (cloud > 0.62) c = mix(c, white, (cloud - 0.62) * 4);
        break;
      }
      case 'cloud': { const s = fbm(n, nx + Math.sin(ny * 3) * 0.8, ny * 1.5); c = mix(c1, c2, s * 1.2 - 0.1); break; }
      case 'ice': {
        const s = fbm(n, nx, ny);
        c = mix(c1, c2, s * 0.9 - 0.15);
        if (b.id === 'europa') { const line = Math.abs(Math.sin(u * 40 + fbm(n, nx, ny) * 9)); if (line < 0.06) c = new THREE.Color('#a8603a'); }
        if (b.id === 'neptune') { const dx = (u - 0.3) * 2.5, dy = (v - 0.62) * 4; if (dx * dx + dy * dy < 0.05) c = new THREE.Color('#1a2a7a'); }
        if (b.id === 'pluto') {
          // the heart (Tombaugh Regio)
          const hx = (u - 0.55) * 4.4, hy = (0.6 - v) * 4.4 + 0.2;
          if ((hx * hx + hy * hy - 1) ** 3 - hx * hx * hy ** 3 < 0) c = new THREE.Color('#fbf3ea');
        }
        break;
      }
      case 'comet': { const s = fbm(n, nx * 2, ny * 2); c = mix(c1, new THREE.Color('#8a8590'), s); break; }
      case 'station': c = mix(c1, c2, 0.2); break;
      case 'sun': { const s = fbm(n, nx * 2, ny * 2); c = mix(new THREE.Color('#ffe066'), new THREE.Color('#ff8a2a'), s * 1.3 - 0.2); break; }
      default: {
        // rocky: two-tone with craters
        const s = fbm(n, nx, ny);
        c = mix(c1, c2, s * 1.2 - 0.2);
        if (b.id === 'mars' && lat > 0.86) c = white;
        if (b.id === 'io') { const spot = fbm(n, nx * 3 + 9, ny * 3); if (spot > 0.66) c = new THREE.Color('#2a1a0a'); else if (spot > 0.6) c = new THREE.Color('#ff7a2a'); }
      }
    }
    const i = (y * W + x) * 4;
    img.data[i] = c.r * 255; img.data[i + 1] = c.g * 255; img.data[i + 2] = c.b * 255; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // craters on rocky worlds
  if (b.look === 'rock') {
    const r = rng(hash(b.id));
    for (let k = 0; k < 26; k++) {
      const x = r() * W, y = 14 + r() * (H - 28), s = 2 + r() * 7;
      ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x - 0.6, y - 0.6, s, Math.PI, Math.PI * 1.7); ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 2;
  cache.set(b.id, tex);
  return tex;
}

/** rings for Saturn and Uranus: soft stripes that fade at the edges */
export function ringTexture(color: string): THREE.Texture {
  const key = 'ring' + color; const hit = cache.get(key); if (hit) return hit;
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 4;
  const ctx = cv.getContext('2d')!; const c = new THREE.Color(color); const r = rng(hash(color));
  for (let x = 0; x < 256; x++) {
    const edge = Math.min(x / 30, (256 - x) / 30, 1);
    const a = (0.35 + r() * 0.55) * edge * (x > 150 && x < 162 ? 0.1 : 1); // a gap like the Cassini Division
    ctx.fillStyle = `rgba(${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0},${a})`; ctx.fillRect(x, 0, 1, 4);
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; cache.set(key, tex); return tex;
}

/** a soft round glow (for the Sun and nebulas) */
export function glowTexture(color: string): THREE.Texture {
  const key = 'glow' + color; const hit = cache.get(key); if (hit) return hit;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const ctx = cv.getContext('2d')!; const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, color); g.addColorStop(0.35, color + '88'); g.addColorStop(1, color + '00');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; cache.set(key, tex); return tex;
}

/** the whole sky around you: deep space with the Milky Way's band of stars and glowing dust across it */
export function milkyWayTexture(): THREE.Texture {
  const key = 'milkyway'; const hit = cache.get(key); if (hit) return hit;
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#05021a'); bg.addColorStop(0.5, '#0b0526'); bg.addColorStop(1, '#05021a');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // the band: a soft wavy stripe, brighter toward the galaxy's center (worked out small, then smoothly scaled up)
  const n = noise2(7), r = rng(11);
  const SW = 512, SH = 256, sc = document.createElement('canvas'); sc.width = SW; sc.height = SH;
  const sg = sc.getContext('2d')!; const img = sg.createImageData(SW, SH), d = img.data;
  const purple = new THREE.Color('#6a3cc9'), pink = new THREE.Color('#c0508f'), blue = new THREE.Color('#2f5fbf'), gold = new THREE.Color('#e8b46a');
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    const u = x / SW, v = y / SH;
    const mid = 0.5 + Math.sin(u * Math.PI * 2) * 0.08, dist = Math.abs(v - mid);
    const center = Math.max(0, Math.cos((u - 0.88) * Math.PI * 2)) ** 3; // bright toward the core
    const f = fbm(n, u * 14, v * 7), f2 = fbm(n, u * 40 + 3, v * 20);
    let a = Math.max(0, 1 - dist / (0.09 + center * 0.06)) * (0.35 + f * 0.65);
    const dust = Math.max(0, f2 - 0.55) * 2 * Math.max(0, 1 - dist / 0.05); // dark dust lanes down the middle
    a = Math.max(0, a - dust * 0.6) * (0.45 + center * 0.55);
    const col = mix(mix(blue, purple, f), u > 0.7 || u < 0.05 ? gold : pink, center * 0.7 + f2 * 0.3);
    const i = (y * SW + x) * 4; d[i] = col.r * 255; d[i + 1] = col.g * 255; d[i + 2] = col.b * 255; d[i + 3] = Math.min(255, a * 0.8 * 255);
  }
  sg.putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.globalCompositeOperation = 'lighter';
  g.drawImage(sc, 0, 0, W, H); g.globalCompositeOperation = 'source-over';
  // a faint haze of far-off stars inside the band (real stars come from the star field, so they stay sharp)
  for (let i = 0; i < 2500; i++) {
    const u = r(), v = 0.5 + Math.sin(u * Math.PI * 2) * 0.08 + (r() - 0.5) * 0.14;
    g.fillStyle = `rgba(220,215,255,${0.05 + r() * 0.12})`; g.beginPath(); g.arc(u * W, v * H, 0.6 + r() * 0.8, 0, Math.PI * 2); g.fill();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  cache.set(key, tex); return tex;
}
