// Resident AI. Runs only on the host. Routine -> investigate -> chase -> search -> back to routine.
import * as THREE from 'three';
import { FLOOR, FOX_EYE as EYE, angDiff, damp, clamp } from './util.js';
import { chatLog } from './house.js';

const CELL = .2, R = .19;
export class Nav {
  constructor(house) {
    const b = house.lot; this.x = b.x0; this.z = b.z0; this.w = Math.ceil((b.x1 - b.x0) / CELL); this.h = Math.ceil((b.z1 - b.z0) / CELL); this.g = new Uint8Array(this.w * this.h); const doors = new Set(house.doors.map(d => d.box));
    for (const c of house.boxes) { if (doors.has(c) || c.y1 < .28 || c.y0 > .95) continue; const i0 = Math.ceil((c.x0 - R - this.x) / CELL - .5), i1 = Math.floor((c.x1 + R - this.x) / CELL - .5), j0 = Math.ceil((c.z0 - R - this.z) / CELL - .5), j1 = Math.floor((c.z1 + R - this.z) / CELL - .5); for (let j = Math.max(0, j0); j <= Math.min(this.h - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(this.w - 1, i1); i++) this.g[i + j * this.w] = 1; }
    // keep only cells connected to the front door
    const s = this.near(house.porch.x, house.porch.z), seen = new Uint8Array(this.g.length), q = [s]; seen[s] = 1; while (q.length) { const c = q.pop(), i = c % this.w, j = c / this.w | 0; for (const [a, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + d, n = x + y * this.w; if (x < 0 || y < 0 || x >= this.w || y >= this.h || seen[n] || this.g[n]) continue; seen[n] = 1; q.push(n); } } for (let i = 0; i < seen.length; i++) if (!seen[i]) this.g[i] = 1; this.open = seen.reduce((a, v) => a + v, 0);
  }
  pt(c) { return [this.x + (c % this.w + .5) * CELL, this.z + ((c / this.w | 0) + .5) * CELL]; }
  near(x, z) { const i = clamp(Math.floor((x - this.x) / CELL), 0, this.w - 1), j = clamp(Math.floor((z - this.z) / CELL), 0, this.h - 1); if (!this.g[i + j * this.w]) return i + j * this.w; let best = -1, bd = 1e9; for (let r = 1; r < 14; r++) { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= this.w || v >= this.h || this.g[u + v * this.w]) continue; const d = a * a + b * b; if (d < bd) { bd = d; best = u + v * this.w; } } if (best >= 0 && r > 1) break; } return best; }
  path(x0, z0, x1, z1) {
    const s = this.near(x0, z0), e = this.near(x1, z1); if (s < 0 || e < 0) return []; const N = this.g.length, G = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), ex = e % this.w, ey = e / this.w | 0, H = [[0, s]]; G[s] = 0;
    const push = v => { let i = H.push(v) - 1; while (i) { const p = i - 1 >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, pop = () => { const t = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { let a = 2 * i + 1, m = i; if (a < H.length && H[a][0] < H[m][0]) m = a; if (a + 1 < H.length && H[a + 1][0] < H[m][0]) m = a + 1; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return t; };
    while (H.length) { const c = pop()[1]; if (done[c]) continue; done[c] = 1; if (c === e) break; const i = c % this.w, j = c / this.w | 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b) continue; const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= this.w || y >= this.h) continue; const n = x + y * this.w; if (this.g[n] || done[n] || (a && b && (this.g[i + a + j * this.w] || this.g[i + (j + b) * this.w]))) continue; const g = G[c] + (a && b ? 1.414 : 1); if (g < G[n]) { G[n] = g; from[n] = c; push([g + Math.hypot(x - ex, y - ey), n]); } } }
    if (from[e] < 0 && s !== e) return []; const cells = [e]; let c = e; while (c !== s) { c = from[c]; cells.push(c); } cells.reverse();
    const out = [this.pt(cells[0])]; let a = 0; for (let i = 2; i < cells.length; i++) if (!this.line(cells[a], cells[i])) { a = i - 1; out.push(this.pt(cells[a])); } out.push(this.pt(e)); return out;
  }
  line(a, b) { const x0 = a % this.w, y0 = a / this.w | 0, x1 = b % this.w, y1 = b / this.w | 0, n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2; for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); if (this.g[x + y * this.w]) return false; } return true; }
}

const ROUTINE = {   // [anchor or 'patrol', min seconds, max seconds]
  granny: [['bed', 90, 130], ['fridge', 5, 8]], chef: [['stove', 22, 34], ['patrol', 1, 1]], gamer: [['desk', 95, 150], ['fridge', 6, 9], ['table', 12, 18]], hero: [['desk', 35, 55], ['patrol', 1, 1]],
  wizard: [['desk', 35, 50], ['patrol', 1, 1]], streamer: [['desk', 80, 120], ['fridge', 5, 8], ['sofa', 12, 18]], dj: [['desk', 18, 28], ['patrol', 1, 1]], guard: [['desk', 12, 18], ['patrol', 1, 1], ['patrol', 1, 1]],
};
const V = () => new THREE.Vector3(), pick = a => a[Math.floor(Math.random() * a.length)], rand = (a, b) => a + Math.random() * (b - a);
export class Brain {
  constructor(house, solids, hooks) {
    this.h = house; this.who = house.who; this.id = house.who.id; this.solids = solids; this.k = hooks; this.nav = new Nav(house); this.pos = V(); this.yaw = 0; this.speed = 0; this.pose = 'idle'; this.state = 'routine'; this.al = 0; this.text = ''; this.tn = 0; this.textT = 0; this.sus = new Map(); this.known = new Set(); this.marks = new Set(); this.step = 0; this.snitch = 0; this.cool = 4; this.path = null; this.first = true; this.quiet = 5; this.opened = []; this.begin(0);
    const a = this.act.a; this.pos.copy(a.pos); this.yaw = a.yaw; this.there = true; this.path = []; this.t = this.id === 'gamer' ? 45 : this.id === 'streamer' ? 70 : rand(this.act.lo, this.act.hi) * .7;
  }
  say(l, force) { const L = Array.isArray(l) ? l : this.who.lines[l]; if (!L || (!force && this.textT > 0)) return; this.text = pick(L); this.tn++; this.textT = 3.4; }
  begin(i) {
    for (const m of this.marks) this.known.add(m); this.marks.clear();      // afterwards he finds fur in the spot you used, and checks it first next time
    const R = ROUTINE[this.id]; this.step = i % R.length; const [n, lo, hi] = R[this.step]; this.state = 'routine'; this.path = null; this.there = false; this.al = 0;
    if (n === 'patrol') { const rooms = this.h.rooms.filter(r => r.type !== 'bath').sort(() => Math.random() - .5).slice(0, this.id === 'guard' ? 4 : 3); this.act = { patrol: rooms.map(r => V().set((r.x0 + r.x1) / 2, FLOOR, (r.z0 + r.z1) / 2)), i: 0 }; this.t = 1.8; } else { this.act = { n, a: this.h.anchors[n] || this.h.anchors.sofa, lo, hi }; this.t = rand(lo, hi); }
    if (this.id === 'gamer' || this.id === 'streamer') if (n === 'fridge') this.say('hungry', true);
  }
  go(x, z, speed, dt) {      // returns true on arrival
    if (!this.path || this.px !== x || this.pz !== z) { this.path = this.nav.path(this.pos.x, this.pos.z, x, z); this.px = x; this.pz = z; if (this.path.length > 1 && Math.hypot(this.path[0][0] - this.pos.x, this.path[0][1] - this.pos.z) < .3) this.path.shift(); }
    if (!this.path.length) { this.speed = 0; return true; }
    const [tx, tz] = this.path[0], dx = tx - this.pos.x, dz = tz - this.pos.z, d = Math.hypot(dx, dz), s = speed * dt; this.turn(Math.atan2(dx, dz), dt, 9); this.speed = speed; if (d <= s + .02) { this.pos.x = tx; this.pos.z = tz; this.path.shift(); return !this.path.length; } this.pos.x += dx / d * s; this.pos.z += dz / d * s; this.pos.y = damp(this.pos.y, this.h.inside(this.pos, 0) ? FLOOR : this.pos.y > .2 ? FLOOR : this.solids.ground(this.pos.x, this.pos.z, .3), 12, dt); return false;
  }
  turn(y, dt, k = 7) { this.yaw += angDiff(this.yaw, y) * Math.min(1, k * dt); }
  face(p, dt) { this.turn(Math.atan2(p.x - this.pos.x, p.z - this.pos.z), dt); }
  doors(dt) { this.h.doors.forEach((d, i) => { const n = Math.hypot(d.pos.x - this.pos.x, d.pos.z - this.pos.z); if (!d.open && n < .6 && this.speed > 0) { this.k.door(i, true); this.opened.push([i, 1.6]); } }); for (const o of this.opened) { const d = this.h.doors[o[0]]; if (Math.hypot(d.pos.x - this.pos.x, d.pos.z - this.pos.z) > .75) o[1] -= dt; if (o[1] < 0 && d.open) this.k.door(o[0], false); } this.opened = this.opened.filter(o => o[1] >= 0); }
  sees(t) {
    if (t.hide >= 0 || t.safe || this.pose === 'sleep') return 0; const eye = V().set(this.pos.x, this.pos.y + EYE, this.pos.z), dx = t.pos.x - eye.x, dz = t.pos.z - eye.z, d = Math.hypot(dx, dz); let range = this.who.sight * (t.crouch ? .62 : 1) * (this.pose === 'game' ? .75 : 1); if (this.state !== 'routine') range += 1.5; if (d > range) return 0;
    const f = (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / (d || 1), cone = this.pose === 'game' || this.pose === 'read' ? .55 : .34; if (f < cone && !(d < .75 && this.state !== 'routine') && d > .42) return 0;
    if (!this.solids.clear(eye, t.eye) && !this.solids.clear(eye, V().set(t.pos.x, t.pos.y + .5, t.pos.z))) return 0; return clamp(1.25 - d / range, .25, 1);
  }
  hear(p, radius, tag) { const e = this.pose === 'sleep' ? this.who.ears : this.who.ears * (this.pose === 'dance' ? .3 : 1); if (!radius || !e || this.state === 'chase' || this.state === 'tie' || this.quiet > 0) return; const d = Math.hypot(p.x - this.pos.x, p.z - this.pos.z), open = this.solids.clear(V().set(this.pos.x, this.pos.y + EYE, this.pos.z), V().set(p.x, p.y + .5, p.z)); if (d < radius * e * (open ? 1 : .72)) this.investigate(p, tag); }
  investigate(p, tag) { if (this.state === 'chase' || this.state === 'tie') return; const was = this.state; this.state = 'look'; this.target = V().copy(p); this.path = null; this.t = 2.6; this.al = 1; this.there = false; if (was === 'routine') { this.k.sfx('huh'); this.say('search', true); } this.quiet = 1.2; }
  chase(id) { if (this.state !== 'chase') { this.say('spot', true); this.k.sfx('alert'); this.dash = 2.5; this.spell = 1.6; } this.state = 'chase'; this.prey = id; this.lost = 0; this.al = 2; this.path = null; }
  search(p) {
    this.state = 'search'; this.al = 1; this.path = null; this.there = false; const H = this.h.hides.map((h, i) => ({ i, h, d: Math.hypot(h.out.x - p.x, h.out.z - p.z) })).filter(o => o.d < 6.5).sort((a, b) => a.d - b.d), L = [];
    for (const o of H) if (this.known.has(o.i) && L.length < 3) L.push(o.i); for (const o of H) if (!L.includes(o.i) && L.length < 4 && Math.random() < (o.d < 2.5 ? .34 : .22)) L.push(o.i); this.list = [{ p: V().copy(p) }, ...L.map(i => ({ i, p: this.h.hides[i].out }))]; this.t = 1.5; this.say('search');
  }
  alarm(p) { if (this.state !== 'tie') { this.quiet = 0; if (this.state !== 'chase') this.investigate(p); this.speedUp = 6; } }
  tick(dt, thieves) {
    this.textT -= dt; if (this.textT < 0) this.text = ''; this.quiet -= dt; this.cool -= dt; this.speedUp = (this.speedUp || 0) - dt; this.speed = 0; const L = this.who.speed; let pose = 'idle';
    // senses
    if (this.state !== 'tie') for (const t of thieves) {
      if (t.safe) { this.sus.delete(t.id); continue; } if (t.hide >= 0 && (this.state === 'look' || this.state === 'search' || this.state === 'chase')) this.marks.add(t.hide);
      const v = this.sees(t); let s = (this.sus.get(t.id) || 0) + (v ? v * dt * (this.state === 'routine' ? 1.7 : 4) : -dt * .5); s = clamp(s, 0, 1); this.sus.set(t.id, s); if (v && s > .35 && this.al === 0) { this.al = 1; this.k.sfx('huh'); } if (s >= 1 && this.state !== 'chase') this.chase(t.id); if (!v) this.hear(t.pos, t.noise);
      if (t.hide < 0 && Math.hypot(t.pos.x - this.pos.x, t.pos.z - this.pos.z) < .44 && Math.abs(t.pos.y - this.pos.y) < .7 && this.pose !== 'sleep') { this.grab(t.id); return; }
    }
    if (this.state === 'routine' && this.al === 1 && ![...this.sus.values()].some(s => s > .2)) this.al = 0;
    // the streamer's chat watches his camera
    this.panic = false; if (this.id === 'streamer' && this.state === 'routine' && this.act.n === 'desk' && this.there) { const room = this.h.rooms.find(r => r.special), t = thieves.find(t => !t.safe && t.hide < 0 && t.pos.x > room.x0 && t.pos.x < room.x1 && t.pos.z > room.z0 && t.pos.z < room.z1); if (t) { this.panic = true; this.snitch += dt; if (this.snitch > .3 && this.snitch - dt <= .3) this.say(['Huh? Why is chat going crazy?'], true); if (this.snitch > 4) { this.snitch = 0; this.say(['WHAT DO YOU MEAN BEHIND ME?!'], true); this.quiet = 0; this.investigate(t.pos); this.speedUp = 8; } } else this.snitch = Math.max(0, this.snitch - dt * .5); }
    if (this.panic) chatLog.panic = .5;

    if (this.state === 'routine') {
      const A = this.act; if (A.patrol) { if (this.go(A.patrol[A.i].x, A.patrol[A.i].z, .95, dt)) { this.t -= dt; pose = this.id === 'dj' ? 'dance' : 'search'; if (this.t < 0) { this.t = this.id === 'dj' ? 5 : 2.2; A.i++; if (A.i >= A.patrol.length) this.begin(this.step + 1); } } else if (Math.random() < dt * .07) this.say('idle'); }
      else if (!this.there) { const a = A.a; if (this.go(a.pos.x, a.pos.z, 1.05, dt)) { const d = V().copy(a.pos).sub(this.pos), l = d.length(); if (l > .03) { this.pos.addScaledVector(d, Math.min(1, dt * 5)); this.turn(a.yaw, dt, 10); } else { this.pos.copy(a.pos); this.there = true; } } }
      else { pose = A.a.pose; this.turn(A.a.yaw, dt); this.t -= dt; if (Math.random() < dt * .05) this.say('idle'); if (this.t < 0) this.begin(this.step + 1); }
      if (this.id === 'chef' && this.there && this.cool < 0) { this.cool = rand(26, 38); const t = thieves.find(t => !t.safe && this.h.inside(t.pos)); if (t) { this.k.sfx('sniff'); this.quiet = 0; this.investigate(V().copy(t.pos).add(V().set(rand(-1, 1), 0, rand(-1, 1)))); } }
    } else if (this.state === 'look') {
      if (this.go(this.target.x, this.target.z, this.speedUp > 0 ? L * .92 : 1.25, dt)) { pose = 'search'; this.t -= dt; if (this.t < 0) this.search(this.pos); } else if (this.speedUp > 0) pose = 'chase';
    } else if (this.state === 'chase') {
      const t = thieves.find(t => t.id === this.prey); pose = 'chase';
      if (!t || t.safe || !this.h.onLot(t.pos)) { this.say('lost', true); this.sus.clear(); this.begin(this.step); this.quiet = 2; }
      else { const v = this.sees(t); if (v) { this.lost = 0; this.lastSeen = V().copy(t.pos); } else this.lost += dt; const seen = this.lastSeen || t.pos;
        if (t.hide >= 0) { if (this.lost < .9) { const h = this.h.hides[t.hide]; if (this.go(h.out.x, h.out.z, L, dt)) { this.grab(t.id); return; } } else this.search(seen); }
        else if (this.lost > 1.7) this.search(seen);
        else { const p = this.lost < .7 ? t.pos : seen; this.rep = (this.rep || 0) - dt; if (this.rep < 0) { this.rep = .22; this.gx = p.x; this.gz = p.z; } let s = L; if (this.id === 'hero') { this.dash -= dt; if (this.dash < 0) { s = L * 1.75; if (this.dash < -.7) this.dash = 6; } } if (this.id === 'wizard' && v) { this.spell -= dt; if (this.spell < 0) { this.spell = 6; this.k.slow(t.id); } } const d = Math.hypot(t.pos.x - this.pos.x, t.pos.z - this.pos.z); if (d < .7 && v) { this.face(t.pos, dt); const k = Math.min(1, s * dt / (d || 1)); this.pos.x += (t.pos.x - this.pos.x) * k; this.pos.z += (t.pos.z - this.pos.z) * k; this.speed = s; this.path = null; } else this.go(this.gx ?? p.x, this.gz ?? p.z, s, dt); } }
    } else if (this.state === 'search') {
      const q = this.list[0]; if (!q) { this.say('lost', true); this.sus.clear(); this.begin(this.step); this.quiet = 1.5; } else if (this.go(q.p.x, q.p.z, 1.35, dt)) { pose = 'search'; if (q.i !== undefined) this.face(this.h.hides[q.i].pos, dt); this.t -= dt; if (this.t < 0) { this.t = 1.5; this.list.shift(); if (q.i !== undefined) { const t = thieves.find(t => t.hide === q.i && !t.safe); if (t) { this.known.add(q.i); this.grab(t.id); return; } } } }
    } else if (this.state === 'tie') { pose = this.t < 2.3 ? 'phone' : 'idle'; this.t -= dt; const v = thieves.find(t => t.id === this.victim); if (v && v.pos.distanceTo(this.pos) < 4) { const dx = this.pos.x - v.pos.x, dz = this.pos.z - v.pos.z, d = Math.hypot(dx, dz) || .01; this.face(v.pos, dt); if (d < 1.05) { const x = this.pos.x + dx / d * dt * 1.3, z = this.pos.z + dz / d * dt * 1.3, n = this.nav; if (!n.g[Math.floor((x - n.x) / CELL) + Math.floor((z - n.z) / CELL) * n.w]) { this.pos.x = x; this.pos.z = z; } } } if (this.t < 0) { this.begin(this.step); this.quiet = 3; } }
        this.pose = pose; this.doors(dt);
  }
  grab(id) { this.state = 'tie'; this.victim = id; this.t = 3.6; this.al = 0; this.path = null; this.speed = 0; this.pose = 'idle'; this.sus.clear(); this.say('caught', true); this.k.caught(id); }
  pack() { const r = v => Math.round(v * 100) / 100; return [r(this.pos.x), r(this.pos.y), r(this.pos.z), r(this.yaw), this.pose, r(this.speed), this.al, this.text, this.tn, this.panic ? 1 : 0]; }
}
