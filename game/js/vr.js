// VR: Gorilla-style locomotion. Your paws push off floors, walls and furniture; there is no joystick walking.
// Your real height is measured once, then shifted so that VR eyes sit exactly at EYE, the same as on PC.
import * as THREE from 'three';
import { EYE, clamp } from './util.js';
const V = () => new THREE.Vector3(), HR = .055, UP = V().set(0, 1, 0);
export class VR {
  constructor(renderer, camera, scene) {
    this.r = renderer; this.cam = camera; this.rig = new THREE.Group(); scene.add(this.rig); this.active = false; this.H0 = 0; this.vel = V(); this.hist = []; this.turnReady = true;
    this.hands = ['left', 'right'].map(side => ({ side, last: V(), touch: false, raw: V(), pos: V(), quat: new THREE.Quaternion(), ray: V().set(0, 0, -1), trig: false, was: false, stick: [0, 0], trigV: 0, ok: false, btn: false }));
    this.ctl = [0, 1].map(i => { const g = renderer.xr.getControllerGrip(i), t = renderer.xr.getController(i); this.rig.add(g, t); t.addEventListener('connected', e => { t.userData.src = e.data; }); t.addEventListener('disconnected', () => { t.userData.src = null; }); return { g, t }; });
    this.laser = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(), V()]), new THREE.LineBasicMaterial({ color: 0xffd069 })); this.laser.visible = false; this.laser.frustumCulled = false; scene.add(this.laser);
  }
  async start(onEnd) {
    const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] }); this.r.xr.setReferenceSpaceType('local-floor'); this.r.xr.setFramebufferScaleFactor(.9); await this.r.xr.setSession(s);
    this.rig.add(this.cam); this.active = true; this.H0 = 0; this.settle = 0; s.addEventListener('end', () => { this.active = false; this.rig.remove(this.cam); this.laser.visible = false; onEnd(); });
  }
  readInput() {
    for (const h of this.hands) h.ok = false;
    for (const { g, t } of this.ctl) { const src = t.userData.src; if (!src || (src.handedness !== 'left' && src.handedness !== 'right')) continue; const h = this.hands[src.handedness === 'left' ? 0 : 1]; h.obj = src.gripSpace ? g : t; h.t = t; h.ok = t.visible || g.visible; const p = src.gamepad, b = i => p?.buttons[i]?.pressed, a = p?.axes || []; h.was = h.trig; h.trig = !!(b(0) || b(1)); h.trigV = p?.buttons[0]?.value || 0; h.stick = a.length > 2 ? [a[2], a[3]] : [a[0] || 0, a[1] || 0]; h.wasBtn = h.btn; h.btn = !!(b(4) || b(5)); }
    const y = this.cam.position.y; if (!this.H0 && y > .3) { this.settle++; if (this.settle > 20) this.H0 = y; }        // calibrate standing or seated height
    if (this.hands[0].btn && !this.hands[0].wasBtn && y > .3) this.H0 = y;                                             // left X or Y recalibrates
  }
  headLocal() { return this.cam.position; }
  headWorld(out = V()) { return out.copy(this.cam.position).applyQuaternion(this.rig.quaternion).add(this.rig.position); }
  yaw() { const d = V().set(0, 0, -1).applyQuaternion(this.cam.quaternion).applyQuaternion(this.rig.quaternion); return Math.atan2(-d.x, -d.z); }
  // put the player's head above (x,z) with feet at y
  place(x, y, z, yaw) { if (yaw !== undefined) this.rig.rotation.y += yaw - this.yaw(); this.rig.updateMatrixWorld(true); const h = V().copy(this.cam.position).applyQuaternion(this.rig.quaternion); this.rig.position.set(x - h.x, y + EYE - (this.H0 || 1.6), z - h.z); this.vel.set(0, 0, 0); this.hist.length = 0; this.sync(true); }
  sync(reset) { this.rig.updateMatrixWorld(true); for (const h of this.hands) { if (!h.ok) continue; h.raw.copy(h.obj.position).applyQuaternion(this.rig.quaternion).add(this.rig.position); h.quat.copy(this.rig.quaternion).multiply(h.obj.quaternion); h.ray.set(0, 0, -1).applyQuaternion(h.t.quaternion).applyQuaternion(this.rig.quaternion); if (reset) { h.last.copy(h.raw); h.pos.copy(h.raw); h.touch = false; h.sag = 0; h.relY = undefined; h.stuck = true; } } }
  turn(P) { const x = this.hands[1].stick[0]; if (Math.abs(x) > .65 && this.turnReady) { this.turnReady = false; const w = this.headWorld(); this.rig.rotation.y -= Math.sign(x) * Math.PI / 6; this.rig.updateMatrixWorld(true); const n = this.headWorld(); this.rig.position.x += w.x - n.x; this.rig.position.z += w.z - n.z; this.sync(true); } else if (Math.abs(x) < .3) this.turnReady = true; }
  // returns {speed, slap}. P.pos is the feet position shared with the PC controller.
  move(dt, P, solids, slow) {
    const base = EYE - (this.H0 || 1.6), rig = this.rig.position, before = V().copy(rig); this.sync(); let n = 0, slap = false, idle = 0; const mv = V(), headY = this.headWorld().y, floor = solids.ground(P.pos.x, P.pos.z, P.pos.y + .3, .06);
    for (const h of this.hands) {     // each paw sweeps from where it last was to where it is now
      if (!h.ok) continue; h.hit = false;
      if (h.stuck) { const c = V().copy(h.raw); c.y = Math.max(c.y, floor + HR + .02); if (solids.pushSphere(c, HR)) { h.last.copy(h.raw); h.relY = h.raw.y - headY; continue; } h.stuck = false; h.last.copy(c); }     // after a teleport, ignore a paw that starts inside furniture
      const rel = h.raw.y - headY, down = ((h.relY ?? rel) - rel) / Math.max(dt, .001); h.relY = rel; const to = V().copy(h.raw); to.y -= 9.8 * 2 * dt * dt; const s = solids.sweep(h.last, to, HR); h.hit = s.hit;
      if (s.hit) { const anchor = h.touch ? h.last : s.p; const m = V().copy(anchor).sub(h.raw);
        // arms hanging at your sides reach the floor: that must not lift you, only a real downward push does
        const over = Math.max(0, m.y); if (anchor.y < floor + HR + .1 && down < .35) { h.sag = over; idle++; } else h.sag = Math.min(h.sag, over); m.y -= h.sag; mv.add(m); n++; if (!h.touch) slap = true; }
    }
    if (n === 2) mv.multiplyScalar(.5); if (mv.length() > .45) mv.setLength(.45);
    if (n) { const head = this.headWorld(), t = solids.sweep(head, V().copy(head).add(mv), .1); rig.add(t.p.sub(head)); if (idle === n) { const gap = rig.y - base - floor; if (gap > 0) rig.y -= Math.min(gap, 1.1 * dt); } }
    else { this.vel.y -= 9.8 * dt; rig.addScaledVector(this.vel, dt); }
    // body: feet on the floor, never inside walls
    this.rig.updateMatrixWorld(true); const hw = this.headWorld(); P.pos.set(hw.x, rig.y - base, hw.z); const g = solids.ground(hw.x, hw.z, P.pos.y + .3, .06); P.ground = P.pos.y <= g + .02;
    if (P.pos.y < g) { rig.y += g - P.pos.y; P.pos.y = g; if (this.vel.y < 0) this.vel.y = 0; } if (P.ground && !n) { const f = Math.exp(-5 * dt); this.vel.x *= f; this.vel.z *= f; }
    const b = V().copy(P.pos); solids.pushBody(b, .13, Math.max(.35, hw.y - P.pos.y + .05), .24); rig.x += b.x - P.pos.x; rig.z += b.z - P.pos.z; P.pos.x = b.x; P.pos.z = b.z;
    const hd = this.headWorld(), h2 = V().copy(hd); if (solids.pushSphere(h2, .1)) { rig.add(h2.sub(hd)); if (this.vel.y > 0) this.vel.y = 0; }
    this.sync(); for (const h of this.hands) { if (!h.ok) continue; const s = solids.sweep(h.last, h.raw, HR); h.touch = !!h.hit; if (h.touch && h.last.distanceTo(h.raw) < .75) h.last.copy(s.p); else { h.last.copy(s.hit ? s.p : h.raw); if (h.last.distanceTo(h.raw) > .75) h.last.copy(h.raw); } h.pos.copy(h.last); }
    // throw yourself: average recent speed becomes jump speed on release
    const v = V().copy(rig).sub(before).divideScalar(Math.max(dt, .001)); this.hist.push(v); if (this.hist.length > 7) this.hist.shift(); if (n) { const a = this.hist.reduce((s, q) => s.add(q), V()).divideScalar(this.hist.length); if (a.length() > .35) { a.multiplyScalar(1.15 * (slow ? .4 : 1)); if (a.length() > 4.6) a.setLength(4.6); this.vel.copy(a); } else this.vel.set(0, 0, 0); }
    return { speed: Math.hypot(v.x, v.z), slap };
  }
  pulse(i, s = .5, ms = 40) { try { for (const { t } of this.ctl) if (t.userData.src?.handedness === this.hands[i].side) t.userData.src.gamepad?.hapticActuators?.[0]?.pulse(s, ms); } catch {} }
}
