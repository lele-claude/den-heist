// Shared helpers: random numbers, textures, materials, the static-geometry Builder and collision.
import * as THREE from 'three';

export const EYE = 0.6;           // eye height of every PLAYER, PC and VR alike. Lower = closer to the floor
export const FOX_EYE = 0.8;       // eye height of the full-size fox model (the residents)
export const FLOOR = 0.05;        // indoor floor height
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const money = n => '$' + Math.round(n).toLocaleString('en-US');
export function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.pick = a => a[Math.floor(f() * a.length)];
  f.range = (a, b) => a + (b - a) * f();
  return f;
}

/* ---------- procedural textures (greyscale; vertex colours tint them) ---------- */
function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h); return c;
}
function speckle(g, w, h, amount, seed = 1) {
  const r = rng(seed), d = g.getImageData(0, 0, w, h);
  for (let i = 0; i < d.data.length; i += 4) { const n = (r() - .5) * amount; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; }
  g.putImageData(d, 0, 0);
}
const grey = v => `rgb(${v},${v},${v})`;
const TEX = {
  plank: (g, w, h) => {
    const r = rng(4); g.fillStyle = grey(200); g.fillRect(0, 0, w, h);
    for (let row = 0; row < 8; row++) {
      let x = -r() * 200; const y = row * h / 8;
      while (x < w) {
        const len = 150 + r() * 160; g.fillStyle = grey(180 + r() * 60 | 0); g.fillRect(x, y, len, h / 8);
        g.globalAlpha = .13; g.strokeStyle = '#000';
        for (let k = 0; k < 9; k++) { const yy = y + r() * h / 8; g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(x + len * .3, yy + r() * 6 - 3, x + len * .6, yy + r() * 6 - 3, x + len, yy); g.stroke(); }
        g.globalAlpha = 1; g.fillStyle = grey(70); g.fillRect(x, y, 2, h / 8); x += len;
      }
      g.fillStyle = grey(75); g.fillRect(0, y, w, 2);
    }
    speckle(g, w, h, 14);
  },
  wood: (g, w, h) => {
    const r = rng(9); g.fillStyle = grey(215); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { g.globalAlpha = .05 + r() * .12; g.strokeStyle = '#000'; g.lineWidth = 1 + r() * 3; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + r() * 26 - 13, w * .6, y + r() * 26 - 13, w, y); g.stroke(); }
    g.globalAlpha = 1; speckle(g, w, h, 12);
  },
  fabric: (g, w, h) => {
    g.fillStyle = grey(215); g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { g.fillStyle = grey(((x + y) / 4) % 2 ? 235 : 190); g.fillRect(x, y, 3, 3); }
    speckle(g, w, h, 30);
  },
  carpet: (g, w, h) => { g.fillStyle = grey(205); g.fillRect(0, 0, w, h); speckle(g, w, h, 95, 3); },
  tile: (g, w, h) => {
    const r = rng(5); g.fillStyle = grey(130); g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = grey(222 + r() * 26 | 0); g.beginPath(); g.roundRect(x * w / 4 + 2, y * h / 4 + 2, w / 4 - 4, h / 4 - 4, 4); g.fill(); }
    speckle(g, w, h, 7);
  },
  brick: (g, w, h) => {
    const r = rng(6); g.fillStyle = grey(150); g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { g.fillStyle = grey(185 + r() * 60 | 0); g.beginPath(); g.roundRect(x * w / 4 + (y % 2) * w / 8 + 2, y * h / 8 + 2, w / 4 - 4, h / 8 - 4, 3); g.fill(); }
    speckle(g, w, h, 34);
  },
  siding: (g, w, h) => {
    for (let i = 0; i < 6; i++) { const y = i * h / 6, k = g.createLinearGradient(0, y, 0, y + h / 6); k.addColorStop(0, grey(120)); k.addColorStop(.12, grey(250)); k.addColorStop(.9, grey(222)); k.addColorStop(1, grey(150)); g.fillStyle = k; g.fillRect(0, y, w, h / 6 + 1); }
    speckle(g, w, h, 10);
  },
  shingle: (g, w, h) => {
    const r = rng(8); g.fillStyle = grey(70); g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = -1; x < 7; x++) { g.fillStyle = grey(150 + r() * 85 | 0); g.beginPath(); g.roundRect(x * w / 6 + (y % 2) * w / 12 + 1, y * h / 8, w / 6 - 3, h / 8 - 3, [0, 0, 7, 7]); g.fill(); }
    speckle(g, w, h, 40);
  },
  wallpaper: (g, w, h) => {
    g.fillStyle = grey(236); g.fillRect(0, 0, w, h); g.fillStyle = grey(224);
    for (let x = 0; x < 8; x += 2) g.fillRect(x * w / 8, 0, w / 8, h);
    speckle(g, w, h, 9);
  },
  grass: (g, w, h) => {
    const r = rng(2); g.fillStyle = grey(120); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.strokeStyle = grey(70 + r() * 175 | 0); g.globalAlpha = .5; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 6 - 3, y - 3 - r() * 7); g.stroke(); }
    g.globalAlpha = 1;
  },
  asphalt: (g, w, h) => { g.fillStyle = grey(170); g.fillRect(0, 0, w, h); speckle(g, w, h, 90, 7); },
};
const texCache = {};
export function tex(name, repeatMeters = 1) {
  if (!texCache[name]) {
    const t = new THREE.CanvasTexture(canvas(512, 512, TEX[name]));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
    t.repeat.set(1 / repeatMeters, 1 / repeatMeters); texCache[name] = t;
  }
  return texCache[name];
}
export function makeCanvasTexture(w, h, draw) {
  const c = canvas(w, h, draw), t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.redraw = d => { d(c.getContext('2d'), w, h); t.needsUpdate = true; };
  return t;
}

/* ---------- poster atlas: 4x4 original pictures ---------- */
export const POSTERS = {};
const posterDraw = {
  hero: (g) => { g.fillStyle = '#b3202c'; g.fillRect(0, 0, 128, 192); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#e8b23a' : '#c93a2c'; g.beginPath(); g.moveTo(64, 90); g.arc(64, 90, 200, i * Math.PI / 8, (i + 1) * Math.PI / 8); g.fill(); } g.fillStyle = '#17224f'; g.beginPath(); g.moveTo(64, 40); g.lineTo(112, 175); g.lineTo(16, 175); g.fill(); foxFace(g, 64, 70, 1.1); txt(g, 'MIGHTY VULPES', 184, 13); },
  hero2: (g) => { const k = g.createLinearGradient(0, 0, 0, 192); k.addColorStop(0, '#0b1a4a'); k.addColorStop(1, '#3f78d8'); g.fillStyle = k; g.fillRect(0, 0, 128, 192); ring(g, 64, 84, 46, '#c5283a'); ring(g, 64, 84, 35, '#eef'); ring(g, 64, 84, 24, '#c5283a'); ring(g, 64, 84, 14, '#234a9f'); star(g, 64, 84, 13, '#fff'); txt(g, 'HEROES UNITE', 170, 14); },
  hero3: (g) => { g.fillStyle = '#ffd23c'; g.fillRect(0, 0, 128, 192); g.fillStyle = '#e2352b'; burst(g, 64, 80, 58, 34, 14); g.fillStyle = '#fff'; burst(g, 64, 80, 44, 27, 12); g.fillStyle = '#17224f'; g.font = '900 30px Impact,sans-serif'; g.textAlign = 'center'; g.fillText('POW!', 64, 91); txt(g, 'COMIC NIGHT', 176, 14, '#17224f'); },
  wizard: (g) => { g.fillStyle = '#1c1238'; g.fillRect(0, 0, 128, 192); g.fillStyle = '#f5e4a4'; g.beginPath(); g.arc(88, 44, 22, 0, 7); g.fill(); for (let i = 0; i < 30; i++) g.fillRect(i * 47 % 128, i * 31 % 110, 1.5, 1.5); g.fillStyle = '#0a0718'; for (const [x, w, h] of [[14, 22, 70], [36, 26, 95], [62, 20, 60], [82, 26, 82], [104, 18, 50]]) { g.fillRect(x, 165 - h, w, h); g.beginPath(); g.moveTo(x - 3, 165 - h); g.lineTo(x + w / 2, 140 - h); g.lineTo(x + w + 3, 165 - h); g.fill(); } g.fillStyle = '#ffcf5a'; for (let i = 0; i < 22; i++) g.fillRect(18 + i * 37 % 96, 105 + i * 13 % 52, 2.5, 4); txt(g, 'SCHOOL OF MAGIC', 184, 12); },
  wizard2: (g) => { g.fillStyle = '#6d1220'; g.fillRect(0, 0, 128, 192); g.strokeStyle = '#d9a93a'; g.lineWidth = 4; g.strokeRect(7, 7, 114, 178); g.fillStyle = '#d9a93a'; g.beginPath(); g.moveTo(24, 30); g.lineTo(104, 30); g.lineTo(104, 105); g.lineTo(64, 150); g.lineTo(24, 105); g.fill(); foxFace(g, 64, 78, 1.1); txt(g, 'FOXTAIL HOUSE', 172, 12); },
  game: (g) => { g.fillStyle = '#0c0f22'; g.fillRect(0, 0, 128, 192); const c = ['#28e0d0', '#ff4f9a', '#ffe14a', '#6bff7a']; for (let i = 0; i < 60; i++) { g.fillStyle = c[i % 4]; g.globalAlpha = .85; g.fillRect((i * 53 % 16) * 8, 20 + (i * 29 % 13) * 8, 8, 8); } g.globalAlpha = 1; txt(g, 'PIXEL DEN 3', 165, 16, '#28e0d0'); },
  game2: (g) => { g.fillStyle = '#ff5a3c'; g.fillRect(0, 0, 128, 192); g.fillStyle = '#fff3d6'; g.beginPath(); g.roundRect(16, 58, 96, 60, 28); g.fill(); g.fillStyle = '#2a1a3a'; g.fillRect(32, 80, 24, 8); g.fillRect(40, 72, 8, 24); for (const [x, y] of [[82, 78], [94, 88], [82, 98]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } txt(g, 'NO SLEEP', 165, 20, '#2a1a3a'); },
  music: (g) => { g.fillStyle = '#e9e1cf'; g.fillRect(0, 0, 128, 192); ring(g, 64, 80, 48, '#151515'); for (let r = 22; r < 46; r += 5) { g.strokeStyle = '#333'; g.lineWidth = 1; g.beginPath(); g.arc(64, 80, r, 0, 7); g.stroke(); } ring(g, 64, 80, 17, '#e24a2a'); ring(g, 64, 80, 3, '#e9e1cf'); txt(g, 'NIGHT HOWL', 162, 17, '#151515'); },
  food: (g) => { g.fillStyle = '#2f6b4f'; g.fillRect(0, 0, 128, 192); ring(g, 64, 84, 44, '#f7f2e6'); ring(g, 64, 84, 34, '#e9e0cc'); g.fillStyle = '#e8743a'; g.beginPath(); g.ellipse(64, 84, 22, 13, -.4, 0, 7); g.fill(); g.fillStyle = '#3f9b4a'; g.beginPath(); g.ellipse(80, 72, 8, 4, .6, 0, 7); g.fill(); txt(g, 'BON APPETIT', 162, 15); },
  land: (g) => { const k = g.createLinearGradient(0, 0, 0, 120); k.addColorStop(0, '#f3a65a'); k.addColorStop(1, '#f7dfb0'); g.fillStyle = k; g.fillRect(0, 0, 128, 192); ring(g, 86, 74, 15, '#fff4d0'); hills(g, 100, '#7d6b94'); hills(g, 124, '#4f5c7f', 20); hills(g, 150, '#2f4356', 50); },
  land2: (g) => { g.fillStyle = '#bfd9e2'; g.fillRect(0, 0, 128, 192); g.fillStyle = '#eef6f7'; g.beginPath(); g.moveTo(10, 130); g.lineTo(60, 40); g.lineTo(120, 130); g.fill(); g.fillStyle = '#3f6b62'; for (let i = 0; i < 9; i++) { const x = i * 16, y = 118 + i * 17 % 18; g.beginPath(); g.moveTo(x - 12, y + 50); g.lineTo(x, y - 14); g.lineTo(x + 12, y + 50); g.fill(); } g.fillStyle = '#2d4a4c'; g.fillRect(0, 160, 128, 32); },
  portrait: (g) => { const k = g.createRadialGradient(64, 80, 10, 64, 90, 110); k.addColorStop(0, '#7d6440'); k.addColorStop(1, '#2a1c12'); g.fillStyle = k; g.fillRect(0, 0, 128, 192); g.fillStyle = '#3b2438'; g.beginPath(); g.ellipse(64, 180, 52, 62, 0, 0, 7); g.fill(); g.fillStyle = '#f1e7d2'; g.beginPath(); g.moveTo(46, 122); g.lineTo(82, 122); g.lineTo(64, 156); g.fill(); foxFace(g, 64, 82, 1.5); },
  abstract: (g) => { g.fillStyle = '#efe6d6'; g.fillRect(0, 0, 128, 192); g.fillStyle = '#d5533b'; g.fillRect(14, 20, 58, 82); g.fillStyle = '#1f3d63'; g.beginPath(); g.arc(80, 112, 36, 0, 7); g.fill(); g.fillStyle = '#e9b53e'; g.fillRect(30, 130, 76, 20); },
  secure: (g) => { g.fillStyle = '#e9c62c'; g.fillRect(0, 0, 128, 192); g.fillStyle = '#141414'; g.fillRect(10, 10, 108, 172); g.fillStyle = '#e9c62c'; g.beginPath(); g.ellipse(64, 80, 40, 22, 0, 0, 7); g.fill(); ring(g, 64, 80, 14, '#141414'); ring(g, 64, 80, 5, '#e23b2b'); txt(g, 'I SEE YOU', 146, 19, '#e9c62c'); },
  wanted: (g) => { g.fillStyle = '#e5d2a4'; g.fillRect(0, 0, 128, 192); txt(g, 'WANTED', 34, 26, '#3a2414'); foxFace(g, 64, 95, 1.5); g.fillStyle = '#111'; g.fillRect(30, 84, 68, 12); txt(g, 'SNEAKY FOX', 168, 15, '#3a2414'); },
  cinema: (g) => { g.fillStyle = '#0c1430'; g.fillRect(0, 0, 128, 192); g.fillStyle = '#e8c04a'; star(g, 64, 70, 40, '#e8c04a'); star(g, 64, 70, 28, '#b3202c'); txt(g, 'MOVIE NIGHT', 150, 16, '#e8c04a'); },
};
function txt(g, s, y, size, c = '#fff') { g.fillStyle = c; g.font = `900 ${size}px "Arial Black",Impact,sans-serif`; g.textAlign = 'center'; g.fillText(s, 64, y, 116); }
function ring(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function burst(g, x, y, r, q, n) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, k = i % 2 ? q : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); }
function star(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .42 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); }
function hills(g, y, c, o = 0) { g.fillStyle = c; g.beginPath(); g.moveTo(0, 192); for (let x = 0; x <= 128; x += 4) g.lineTo(x, y + Math.sin((x + o) * .05) * 12 + Math.sin((x + o) * .13) * 5); g.lineTo(128, 192); g.fill(); }
export function foxFace(g, x, y, s = 1, c = '#e0702a') {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = c; g.beginPath(); g.moveTo(-26, -28); g.lineTo(-10, -14); g.lineTo(10, -14); g.lineTo(26, -28); g.lineTo(27, 2); g.lineTo(0, 27); g.lineTo(-27, 2); g.fill();
  g.fillStyle = '#fff6e8'; g.beginPath(); g.moveTo(-27, 2); g.lineTo(-9, 5); g.lineTo(0, 27); g.lineTo(9, 5); g.lineTo(27, 2); g.lineTo(0, 28); g.fill();
  g.fillStyle = '#1b120e'; g.beginPath(); g.ellipse(-11, -1, 3, 4, 0, 0, 7); g.ellipse(11, -1, 3, 4, 0, 0, 7); g.fill(); g.beginPath(); g.arc(0, 24, 4, 0, 7); g.fill();
  g.restore();
}
let posterTex;
function posterAtlas() {
  if (posterTex) return posterTex;
  posterTex = makeCanvasTexture(1024, 1536, g => {
    Object.keys(posterDraw).forEach((k, i) => { g.save(); g.translate((i % 4) * 256, Math.floor(i / 4) * 384); g.scale(2, 2); g.beginPath(); g.rect(0, 0, 128, 192); g.clip(); posterDraw[k](g); g.restore(); POSTERS[k] = i; });
  });
  return posterTex;
}

/* ---------- materials ---------- */
let mats;
export function materials() {
  if (mats) return mats;
  const S = (o, t, m, bump = 1.2) => new THREE.MeshStandardMaterial({ vertexColors: true, ...(t ? { map: tex(t, m), bumpMap: tex(t, m), bumpScale: bump } : {}), ...o });
  const blob = makeCanvasTexture(64, 64, (g, w) => { const k = g.createRadialGradient(32, 32, 4, 32, 32, 32); k.addColorStop(0, 'rgba(0,0,0,.75)'); k.addColorStop(.6, 'rgba(0,0,0,.4)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(0, 0, w, w); });
  mats = {
    paint: S({ roughness: .75 }), gloss: S({ roughness: .22 }), matte: S({ roughness: 1 }),
    metal: S({ roughness: .3, metalness: .95 }), gold: S({ roughness: .22, metalness: 1 }),
    wood: S({ roughness: .55 }, 'wood', .6), plank: S({ roughness: .5 }, 'plank', 1.6, 2), fabric: S({ roughness: 1 }, 'fabric', .35, 1.5),
    carpet: S({ roughness: 1 }, 'carpet', .7, 3), tile: S({ roughness: .25 }, 'tile', 1.1, 1.5), brick: S({ roughness: .95 }, 'brick', 1, 3),
    siding: S({ roughness: .8 }, 'siding', 1.1, 2.5), shingle: S({ roughness: .95 }, 'shingle', 1.2, 4), wall: S({ roughness: .95 }, 'wallpaper', .8, .3),
    grass: S({ roughness: 1 }, 'grass', 1.6, 3), asphalt: S({ roughness: .95 }, 'asphalt', 1.8, 2),
    leaf: S({ roughness: .9, flatShading: true }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    glass: new THREE.MeshStandardMaterial({ color: 0x9fc4dd, vertexColors: true, roughness: .06, metalness: .1, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide }),
    poster: S({ roughness: .6, map: posterAtlas() }),
    blob: new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
  };
  for (const k in mats) mats[k].name = k;
  return mats;
}

/* ---------- chamfered box: 24 shared-normal vertices read as a soft rounded edge ---------- */
export function chamferBox(w, h, d, r) {
  const H = [w / 2, h / 2, d / 2]; r = Math.min(r, H[0] * .9, H[1] * .9, H[2] * .9);
  const P = [], N = [], I = [], id = {};
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) for (const p of [-1, 1]) for (const q of [-1, 1]) {
    const b = (a + 1) % 3, c = (a + 2) % 3, v = [0, 0, 0], n = [0, 0, 0], sg = [0, 0, 0];
    v[a] = s * H[a]; v[b] = p * (H[b] - r); v[c] = q * (H[c] - r); n[a] = s; sg[a] = s; sg[b] = p; sg[c] = q;
    id[a + ':' + sg] = P.length / 3; P.push(...v); N.push(...n);
  }
  const tri = (a, b, c) => {
    const A = P.slice(a * 3, a * 3 + 3), B = P.slice(b * 3, b * 3 + 3), C = P.slice(c * 3, c * 3 + 3);
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const k = [0, 1, 2].reduce((t, i) => t + n[i] * (N[a * 3 + i] + N[b * 3 + i] + N[c * 3 + i]), 0);
    I.push(...(k >= 0 ? [a, b, c] : [a, c, b]));
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const S = (a, x, y, z) => id[a + ':' + [x, y, z]];
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3, c = (a + 2) % 3, m = (s, p, q) => { const g = [0, 0, 0]; g[a] = s; g[b] = p; g[c] = q; return g; };
    for (const s of [-1, 1]) quad(S(a, ...m(s, -1, -1)), S(a, ...m(s, 1, -1)), S(a, ...m(s, 1, 1)), S(a, ...m(s, -1, 1)));
    for (const s of [-1, 1]) for (const p of [-1, 1]) quad(S(a, ...m(s, p, -1)), S(a, ...m(s, p, 1)), S(b, ...m(s, p, 1)), S(b, ...m(s, p, -1)));
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(S(0, x, y, z), S(1, x, y, z), S(2, x, y, z));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  return g;
}

/* ---------- Builder: merges everything into one mesh per material ---------- */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _c = new THREE.Color(), _n = new THREE.Matrix3();
export class Builder {
  constructor() { this.b = {}; this.stack = [new THREE.Matrix4()]; this.boxes = []; this.loots = []; this.hides = []; this.anchors = {}; this.lights = []; this.extras = []; }
  get top() { return this.stack[this.stack.length - 1]; }
  at(x, z, rot, fn, y = 0) {
    _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(0, rot * Math.PI / 180, 0)), _s.set(1, 1, 1));
    this.stack.push(this.top.clone().multiply(_m)); fn(); this.stack.pop(); return this;
  }
  world(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.top); }
  yaw() { const e = this.top.elements; return Math.atan2(e[8], e[10]); }   // direction local +z points to
  add(geo, mat, color, x, y, z, o = {}) {
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0); _m.compose(_v.set(x, y, z), _q.setFromEuler(_e), _s.set(o.sx || 1, o.sy || 1, o.sz || 1));
    const M = this.top.clone().multiply(_m), k = this.b[mat] ||= { p: [], n: [], c: [], u: [], i: [] };
    _n.getNormalMatrix(M); _c.set(color);
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, base = k.p.length / 3, v = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i);
      if (o.uv) k.u.push(U.getX(i), U.getY(i));
      else { const X = v.x * (o.sx || 1), Y = v.y * (o.sy || 1), Z = v.z * (o.sz || 1), a = Math.abs(n.x), b = Math.abs(n.y), c = Math.abs(n.z); if (b >= a && b >= c) k.u.push(X, Z); else if (a >= c) k.u.push(Z, Y); else k.u.push(X, Y); }
      v.applyMatrix4(M); n.applyMatrix3(_n).normalize();
      k.p.push(v.x, v.y, v.z); k.n.push(n.x, n.y, n.z);
      const g = o.grad ? 1 - o.grad * (1 - (P.getY(i) > 0 ? 1 : 0)) : 1; k.c.push(_c.r * g, _c.g * g, _c.b * g);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) k.i.push(base + geo.index.getX(i)); else for (let i = 0; i < P.count; i++) k.i.push(base + i);
    return this;
  }
  // y is the BOTTOM of the shape
  box(mat, color, x, y, z, w, h, d, o = {}) {
    this.add(chamferBox(w, h, d, o.r ?? .012), mat, color, x, y + h / 2, z, o);
    if (o.solid) this.solid(x, y, z, w, h, d, o.op);
    if (o.shade) this.blob(x, z, w, d);
    return this;
  }
  cyl(mat, color, x, y, z, r, h, o = {}) { return this.add(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg || 20, 1, !!o.open), mat, color, x, y + (o.rx || o.rz ? Math.max(r, o.r2 || 0) : h / 2), z, o); }
  sph(mat, color, x, y, z, r, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg || 18, (o.seg || 18) * .7 | 0, 0, Math.PI * 2, 0, o.cut || Math.PI), mat, color, x, y, z, o); }
  torus(mat, color, x, y, z, r, t, o = {}) { return this.add(new THREE.TorusGeometry(r, t, o.ts || 8, o.seg || 24, o.arc || Math.PI * 2), mat, color, x, y, z, o); }
  lathe(mat, color, x, y, z, pts, o = {}) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), o.seg || 24), mat, color, x, y, z, o); }
  tube(mat, color, pts, r, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), o.n || 20, r, 6), mat, color, 0, 0, 0, o); }
  tri(mat, color, pts, z, depth) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); return this.add(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), mat, color, 0, 0, z); }
  blob(x, z, w, d, y = .006) { const g = new THREE.PlaneGeometry(w * 1.35 + .1, d * 1.35 + .1); g.rotateX(-Math.PI / 2); return this.add(g, 'blob', 0xffffff, x, y, z, { uv: 1 }); }
  poster(name, x, y, z, w, h, o = {}) {
    materials(); const i = POSTERS[name] ?? 0, g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv;
    for (let k = 0; k < 4; k++) u.setXY(k, ((i % 4) + u.getX(k)) / 4, 1 - (Math.floor(i / 4) + 1 - u.getY(k)) / 4);
    if (o.frame) { this.box('wood', o.frame, x, y - h / 2 - .025, z, w + .05, h + .05, .025, { r: .008, ...o }); z += .015; }
    return this.add(g, 'poster', 0xffffff, x, y, z + .004, { uv: 1, ...o });
  }
  solid(x, y, z, w, h, d, op) {   // axis-aligned collider (rotations are multiples of 90 degrees)
    const a = this.world(x - w / 2, y, z - d / 2), b = this.world(x + w / 2, y + h, z + d / 2);
    const c = { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), op: op ?? h > 1.1, on: true };
    this.boxes.push(c); return c;
  }
  loot(x, y, z, kinds, w = 1) { this.loots.push({ pos: this.world(x, y, z), yaw: this.yaw(), kinds, w }); }
  hide(type, x, z, ox, oz) { this.hides.push({ type, pos: this.world(x, 0, z), out: this.world(ox, 0, oz), yaw: this.yaw() }); }
  anchor(name, x, z, pose, o = {}) { this.anchors[name] = { pos: this.world(x, o.y || 0, z), yaw: this.yaw() + (o.turn || 0), pose }; }
  light(x, y, z, color, power = 1) { this.lights.push({ pos: this.world(x, y, z), color, power }); }
  build(group = new THREE.Group(), shadow = true) {
    const M = materials();
    for (const k in this.b) {
      const d = this.b[k], g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(d.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2)); g.setIndex(d.i);
      const m = new THREE.Mesh(g, M[k]); const flat = k === 'glow' || k === 'glass' || k === 'blob' || k === 'poster';
      m.castShadow = shadow && !flat; m.receiveShadow = !flat; if (k === 'glass') m.renderOrder = 3; if (k === 'blob') m.renderOrder = 1;
      group.add(m);
    }
    this.b = {}; return group;
  }
}

/* ---------- collision world ---------- */
export class Solids {
  constructor() { this.sets = []; }           // [{bounds, boxes}]
  add(boxes, margin = .5) {
    const b = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 };
    for (const c of boxes) { b.x0 = Math.min(b.x0, c.x0); b.x1 = Math.max(b.x1, c.x1); b.z0 = Math.min(b.z0, c.z0); b.z1 = Math.max(b.z1, c.z1); }
    b.x0 -= margin; b.x1 += margin; b.z0 -= margin; b.z1 += margin;
    const s = { b, boxes, on: true }; this.sets.push(s); return s;
  }
  remove(s) { const i = this.sets.indexOf(s); if (i >= 0) this.sets.splice(i, 1); }
  near(x, z, r, out = []) {
    out.length = 0;
    for (const s of this.sets) {
      if (!s.on || x + r < s.b.x0 || x - r > s.b.x1 || z + r < s.b.z0 || z - r > s.b.z1) continue;
      for (const c of s.boxes) if (c.on && x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1) out.push(c);
    }
    return out;
  }
  // Highest thing to stand on at (x,z) that is not above `maxY`
  ground(x, z, maxY, r = .1) { let y = 0; for (const c of this.near(x, z, r)) if (c.y1 <= maxY && c.y1 > y) y = c.y1; return y; }
  // Push an upright body (radius r, from y+step to y+h) out of walls
  pushBody(p, r, h, step = .22) {
    for (let k = 0; k < 3; k++) {
      let hit = false;
      for (const c of this.near(p.x, p.z, r)) {
        if (c.y1 <= p.y + step || c.y0 >= p.y + h) continue;
        const a = p.x + r - c.x0, b = c.x1 - p.x + r, d = p.z + r - c.z0, e = c.z1 - p.z + r;
        if (a <= 0 || b <= 0 || d <= 0 || e <= 0) continue;
        const m = Math.min(a, b, d, e); hit = true;
        if (m === a) p.x -= a; else if (m === b) p.x += b; else if (m === d) p.z -= d; else p.z += e;
      }
      if (!hit) break;
    }
  }
  // Sphere push-out in 3D; returns true when it touched something (used by VR hands and head)
  pushSphere(p, r) {
    let hit = false;
    if (p.y < r) { p.y = r; hit = true; }
    for (const c of this.near(p.x, p.z, r)) {
      const x = clamp(p.x, c.x0, c.x1), y = clamp(p.y, c.y0, c.y1), z = clamp(p.z, c.z0, c.z1);
      let dx = p.x - x, dy = p.y - y, dz = p.z - z; const d = Math.hypot(dx, dy, dz);
      if (d >= r) continue; hit = true;
      if (d > 1e-5) { const k = (r - d) / d; p.x += dx * k; p.y += dy * k; p.z += dz * k; }
      else {
        const o = [p.x - c.x0, c.x1 - p.x, p.y - c.y0, c.y1 - p.y, p.z - c.z0, c.z1 - p.z], i = o.indexOf(Math.min(...o));
        if (i === 0) p.x = c.x0 - r; else if (i === 1) p.x = c.x1 + r; else if (i === 2) p.y = c.y0 - r; else if (i === 3) p.y = c.y1 + r; else if (i === 4) p.z = c.z0 - r; else p.z = c.z1 + r;
      }
    }
    return hit;
  }
  // Move a sphere from a to b in small steps, stopping against surfaces
  sweep(a, b, r) {
    const d = a.distanceTo(b), n = Math.min(40, Math.max(1, Math.ceil(d / (r * .7)))), p = a.clone(), s = b.clone().sub(a).divideScalar(n);
    let hit = false; for (let i = 0; i < n; i++) { p.add(s); if (this.pushSphere(p, r)) hit = true; }
    return { p, hit };
  }
  // Is the line a->b free of see-blocking boxes?
  clear(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    for (const s of this.sets) {
      if (!s.on || Math.max(a.x, b.x) < s.b.x0 || Math.min(a.x, b.x) > s.b.x1 || Math.max(a.z, b.z) < s.b.z0 || Math.min(a.z, b.z) > s.b.z1) continue;
      for (const c of s.boxes) {
        if (!c.on || !c.op) continue;
        let t0 = 0, t1 = 1, ok = true;
        for (const [o, d, l, h] of [[a.x, dx, c.x0, c.x1], [a.y, dy, c.y0, c.y1], [a.z, dz, c.z0, c.z1]]) {
          if (Math.abs(d) < 1e-9) { if (o < l || o > h) { ok = false; break; } continue; }
          let u = (l - o) / d, v = (h - o) / d; if (u > v) [u, v] = [v, u];
          t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) { ok = false; break; }
        }
        if (ok) return false;
      }
    }
    return true;
  }
}
