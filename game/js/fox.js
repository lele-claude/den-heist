// The foxes. A signed-distance sculpture is meshed once (surface nets), skinned to a skeleton,
// and covered in real shell fur. Every limb is posed with IK, so PC legs and VR arms share one body.
import * as THREE from 'three';
import { EYE, FOX_EYE, Builder, clamp, lerp, damp, smooth, makeCanvasTexture, tex, foxFace } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
/* ---------- skeleton (bind pose, metres, facing +Z) ---------- */
const BONES = [
  ['hips', null, 0, .36, 0], ['spine', 'hips', 0, .46, 0], ['chest', 'spine', 0, .56, 0], ['neck', 'chest', 0, .655, .005], ['head', 'neck', 0, .745, .02],
  ['earL', 'head', .066, .865, 0], ['earR', 'head', -.066, .865, 0],
  ['shL', 'chest', .088, .61, 0], ['elL', 'shL', .19, .485, -.01], ['haL', 'elL', .28, .365, .02],
  ['shR', 'chest', -.088, .61, 0], ['elR', 'shR', -.19, .485, -.01], ['haR', 'elR', -.28, .365, .02],
  ['thL', 'hips', .062, .335, 0], ['knL', 'thL', .075, .2, .05], ['anL', 'knL', .078, .07, -.015],
  ['thR', 'hips', -.062, .335, 0], ['knR', 'thR', -.075, .2, .05], ['anR', 'knR', -.078, .07, -.015],
  ['t0', 'hips', 0, .35, -.07], ['t1', 't0', 0, .315, -.19], ['t2', 't1', 0, .3, -.32], ['t3', 't2', 0, .32, -.45],
];
const BI = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
const BP = Object.fromEntries(BONES.map(b => [b[0], V(b[2], b[3], b[4])]));

/* ---------- the sculpture ---------- */
const prims = [];
const cap = (bone, a, b, r0, r1, k = .03, o = {}) => prims.push({ t: 0, bone: BI[bone], a, d: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], r0, r1, k, ...o });
const ell = (bone, c, r, k = .03, o = {}) => prims.push({ t: 1, bone: BI[bone], a: c, r, k, ...o });
ell('hips', [0, .375, -.005], [.094, .092, .086]); ell('spine', [0, .465, .006], [.086, .1, .078]); ell('chest', [0, .56, .008], [.096, .09, .08]);
cap('chest', [-.062, .605, 0], [.062, .605, 0], .046, .046); cap('neck', [0, .61, .0], [0, .73, .012], .064, .06, .04);
ell('chest', [0, .61, .058], [.052, .066, .036], .035);
ell('head', [0, .805, .018], [.1, .086, .098], .035);
for (const s of [1, -1]) {
  const L = s > 0 ? 'L' : 'R';
  ell('head', [s * .062, .772, .034], [.05, .046, .056], .03);
  cap('head', [s * .082, .768, .02], [s * .128, .742, -.012], .032, .008, .025);
  ell('head', [s * .042, .842, .078], [.03, .015, .024], .02);
  cap('ear' + L, [s * .062, .862, .0], [s * .092, .995, -.006], .046, .009, .022, { flat: .42 });
  cap('sh' + L, [s * .085, .607, 0], [s * .19, .485, -.01], .037, .03, .03); cap('el' + L, [s * .19, .485, -.01], [s * .275, .372, .018], .03, .024, .02);
  ell('ha' + L, [s * .291, .35, .025], [.028, .033, .029], .018);
  for (const [dx, dz] of [[.006, .024], [.016, .004], [.01, -.016]]) cap('ha' + L, [s * (.292 + dx * .5), .338, .024 + dz * .7], [s * (.3 + dx), .309, .028 + dz], .0125, .0105, .008);
  cap('ha' + L, [s * .276, .348, .044], [s * .272, .325, .062], .0115, .0095, .009);
  cap('th' + L, [s * .06, .335, .0], [s * .075, .205, .045], .064, .041, .035); cap('kn' + L, [s * .075, .2, .046], [s * .078, .075, -.014], .038, .025, .02);
  cap('an' + L, [s * .078, .062, -.018], [s * .08, .031, .055], .026, .029, .02);
  for (const dx of [-.02, 0, .02]) ell('an' + L, [s * .08 + dx, .021, .084 - Math.abs(dx) * .35], [.0135, .0165, .021], .009);
}
cap('head', [0, .782, .085], [0, .764, .2], .05, .024, .035); cap('head', [0, .745, .07], [0, .738, .172], .031, .015, .018);
cap('t0', [0, .355, -.06], [0, .315, -.19], .028, .05, .03); cap('t1', [0, .315, -.19], [0, .3, -.32], .05, .068, .03); cap('t2', [0, .3, -.32], [0, .32, -.45], .068, .055, .03); cap('t3', [0, .32, -.45], [0, .365, -.56], .055, .01, .03);
const cuts = [];
for (const s of [1, -1]) cuts.push({ a: [s * .068, .885, .026], b: [s * .088, .965, .014], r0: .026, r1: .006 });
for (const s of [1, -1]) cuts.push({ a: [s * .048, .81, .118], b: [s * .048, .81, .1181], r0: .021, r1: .021 });

function capsule(p, x, y, z) {
  const d = p.d, dx = x - p.a[0], dy = y - p.a[1], dz = z - p.a[2], h = clamp((dx * d[0] + dy * d[1] + dz * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2] + 1e-9), 0, 1);
  const ex = dx - d[0] * h, ey = dy - d[1] * h, ez = (dz - d[2] * h) / (p.flat || 1);
  return (Math.hypot(ex, ey, ez) - (p.r0 + (p.r1 - p.r0) * h)) * (p.flat ? .6 : 1);
}
const D = new Float32Array(prims.length);
function sdf(x, y, z) {
  let d = 1e3;
  for (let i = 0; i < prims.length; i++) {
    const p = prims[i]; let e;
    if (p.t === 0) e = capsule(p, x, y, z);
    else { const a = (x - p.a[0]) / p.r[0], b = (y - p.a[1]) / p.r[1], c = (z - p.a[2]) / p.r[2], k0 = Math.hypot(a, b, c), k1 = Math.hypot(a / p.r[0], b / p.r[1], c / p.r[2]); e = k1 < 1e-6 ? -Math.min(...p.r) : k0 * (k0 - 1) / k1; }
    D[i] = e; const k = p.k, h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25;
  }
  for (const c of cuts) { const e = -capsule({ a: c.a, d: [c.b[0] - c.a[0], c.b[1] - c.a[1], c.b[2] - c.a[2]], r0: c.r0, r1: c.r1 }, x, y, z), k = .012, h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.max(d, e) + h * h * k * .25; }
  return d;
}

/* ---------- naive surface nets ---------- */
function sculpt(step) {
  const lo = [-.36, -.02, -.62], hi = [.36, 1.03, .25], n = lo.map((l, i) => Math.ceil((hi[i] - l) / step) + 1), [nx, ny, nz] = n;
  const F = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  // coarse pass skips empty space
  const big = 4;
  F.fill(1);
  for (let k = 0; k < nz; k += big) for (let j = 0; j < ny; j += big) for (let i = 0; i < nx; i += big) {
    const c = sdf(lo[0] + (i + big / 2) * step, lo[1] + (j + big / 2) * step, lo[2] + (k + big / 2) * step);
    if (Math.abs(c) > step * big * 1.6 + .02) { if (c < 0) for (let kk = k; kk < Math.min(nz, k + big); kk++) for (let jj = j; jj < Math.min(ny, j + big); jj++) for (let ii = i; ii < Math.min(nx, i + big); ii++) F[at(ii, jj, kk)] = -1; continue; }
    for (let kk = k; kk < Math.min(nz, k + big); kk++) for (let jj = j; jj < Math.min(ny, j + big); jj++) for (let ii = i; ii < Math.min(nx, i + big); ii++) F[at(ii, jj, kk)] = sdf(lo[0] + ii * step, lo[1] + jj * step, lo[2] + kk * step);
  }
  const vid = new Int32Array(F.length).fill(-1), P = [], I = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0, c = 0, sx = 0, sy = 0, sz = 0; const g = [];
    for (let q = 0; q < 8; q++) { const f = F[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; g.push(f); if (f < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) { if (a & b) continue; const o = a | b; if ((g[a] < 0) === (g[o] < 0)) continue; const t = g[a] / (g[a] - g[o]); sx += (a & 1) + (b === 1 ? t : 0); sy += (a >> 1 & 1) + (b === 2 ? t : 0); sz += (a >> 2) + (b === 4 ? t : 0); c++; }
    vid[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + sx / c) * step, lo[1] + (j + sy / c) * step, lo[2] + (k + sz / c) * step);
  }
  const S = [1, nx, nx * ny];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = at(i, j, k), s = F[o] < 0;
    for (let a = 0; a < 3; a++) {
      if ((F[o + S[a]] < 0) === s) continue; const u = S[(a + 1) % 3], v = S[(a + 2) % 3];
      const q = [vid[o], vid[o - u], vid[o - u - v], vid[o - v]]; if (q.some(x => x < 0)) continue;
      I.push(...(s ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]]));
    }
  }
  return { P, I };
}
const shirtMask = (x, y, z) => { const a = Math.abs(x), torso = smooth(.355, .37, y) * smooth(.672, .655, y + Math.max(0, z) * .25), arm = a > .1 ? smooth(.258, .246, a) : 1; return Math.min(torso + (a > .1 && y > .37 && y < .66 ? 1 : 0), 1) * arm * (z < -.075 && y < .42 ? 0 : 1); };

const geoCache = {};
function foxGeometry(step) {
  if (geoCache[step]) return geoCache[step];
  const { P, I } = sculpt(step), n = P.length / 3, N = new Float32Array(n * 3), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4), MK = new Float32Array(n * 4), CB = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], e = .003;
    const nn = V(sdf(x + e, y, z) - sdf(x - e, y, z), sdf(x, y + e, z) - sdf(x, y - e, z), sdf(x, y, z + e) - sdf(x, y, z - e)).normalize(); nn.toArray(N, i * 3);
    // skin weights follow whichever body part's surface is closest
    sdf(x, y, z); const w = new Map(), min = Math.min(...D);
    prims.forEach((p, k) => { const v = Math.exp(-(D[k] - min) / .011); w.set(p.bone, Math.max(w.get(p.bone) || 0, v)); });
    const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((a, b) => a + b[1], 0);
    top.forEach((t, k) => { SI[i * 4 + k] = t[0]; SW[i * 4 + k] = t[1] / sum; });
    // markings
    const a = Math.abs(x), wob = Math.sin(x * 90) * Math.sin(y * 80 + z * 70) * .006, head = y > .7 && z > -.1;
    let white = 0, dark = 0, len = .62;
    if (head) {
      white = Math.max(smooth(.785, .768, y + wob - Math.max(0, z - .1) * .06) * smooth(-.02, .02, z), smooth(.77, .75, y + wob));
      white = Math.max(white, smooth(.014, .006, Math.hypot(a - .04, (y - .85) * 1.3) * .5) * (z > .06 ? 1 : 0) * .8);
      len = lerp(.62, .16, smooth(.08, .16, z)); if (a > .07 && y < .79) len = .95;
      if (Math.hypot(a - .048, y - .81, z - .108) < .034) { len = .06; dark = smooth(.034, .024, Math.hypot(a - .048, y - .81, z - .108)); white *= 1 - dark; }
      if (y > .87) { len = .3; const inner = nn.z > .25 && Math.abs(nn.x) < .85; if (inner) { white = 1; len = .55; } else { dark = smooth(.93, .965, y + wob); white = 0; } }
    } else if (z < -.09 && a < .1) { white = smooth(-.43, -.455, z + wob * 2); len = 1.75; dark = 0; if (z > -.16) len = lerp(.9, 1.75, smooth(-.09, -.16, z)); }
    else {
      white = smooth(.052, .04, a + wob) * smooth(.03, .05, z) * smooth(.33, .36, y); if (y > .56 && z > .03 && a < .07) { len = 1.2; white = Math.max(white, smooth(.066, .05, a)); }
      if (a > .16) { dark = smooth(.215, .235, a + wob); len = lerp(.6, .3, dark); if (a > .275) len = .14; }
      if (y < .3 && a > .02) { dark = smooth(.17, .135, y + wob); len = lerp(.6, .22, dark); if (y < .035) len = .08; }
    }
    MK.set([white, dark, len, shirtMask(x, y, z)], i * 4);
    let c = V(0, -1, -.25); if (head) c = y > .86 ? V(x * 2, 1, -.4) : V(x * 3, (y - .78) * 1.5 - .1, -1); else if (z < -.09 && a < .1) c = V(x, (y - .32) * .6 - .1, -1); else if (a > .12) c = V(Math.sign(x) * .6, -.75, .1);
    c.normalize().toArray(CB, i * 3);
  }
  const at = { position: new THREE.Float32BufferAttribute(P, 3), normal: new THREE.BufferAttribute(N, 3), skinIndex: new THREE.BufferAttribute(SI, 4), skinWeight: new THREE.BufferAttribute(SW, 4), mask: new THREE.BufferAttribute(MK, 4), comb: new THREE.BufferAttribute(CB, 3) };
  const mk = idx => { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(idx); return g; };
  const shirt = []; for (let i = 0; i < I.length; i += 3) if (Math.max(MK[I[i] * 4 + 3], MK[I[i + 1] * 4 + 3], MK[I[i + 2] * 4 + 3]) > .02) shirt.push(I[i], I[i + 1], I[i + 2]);
  return geoCache[step] = { base: mk(I), shirt: mk(shirt), at, I, verts: n };
}

/* ---------- fur, skin and cloth materials ---------- */
const VHEAD = `
attribute vec4 mask; attribute vec3 comb; uniform float uShells, uLen, uTime, uShirt, uHat; varying vec4 vMask; varying vec3 vBind; varying float vH;
`;
const FHEAD = `
uniform vec3 uA, uB, uC, uS1, uS2; uniform float uStripe, uShirt, uDetail; varying vec4 vMask; varying vec3 vBind; varying float vH;
float h31(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
vec3 h33(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
function foxMaterial(u, kind) {
  const m = new THREE.MeshStandardMaterial({ roughness: kind === 'shirt' ? .95 : .82, side: kind === 'shirt' ? THREE.DoubleSide : THREE.FrontSide, envMapIntensity: .55 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = VHEAD + s.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>
      vMask = mask; vBind = position; vH = 0.;
      vec3 fn = normalize(objectNormal);
      ${kind === 'fur' ? `vH = float(gl_InstanceID + 1) / uShells;
        vec3 cb = (bindMatrixInverse * skinMatrix * bindMatrix * vec4(comb, 0.)).xyz;
        float L = uLen * mask.z * (1. - uShirt * smoothstep(.2, .6, mask.w)) * (1. - uHat * smoothstep(.835, .85, position.y) * (1. - smoothstep(.05, .06, abs(position.x)) * step(.885, position.y)));
        cb += .16 * vec3(sin(uTime * 1.3 + position.y * 9.), 0., cos(uTime * 1.1 + position.x * 9.));
        transformed += fn * vH * L * .8 + cb * vH * vH * L * .75;` : ''}
      ${kind === 'shirt' ? 'transformed += fn * .0095;' : ''}`);
    s.fragmentShader = FHEAD + s.fragmentShader.replace('#include <color_fragment>', kind === 'shirt' ? `
      if (vMask.w < .5) discard;
      float st = uStripe > 0. ? step(.5, fract(vBind.y * uStripe)) : 0.;
      float knit = .86 + .14 * sin(vBind.x * 900.) * sin(vBind.y * 900.);
      float hem = smoothstep(.5, .62, vMask.w); diffuseColor.rgb = mix(uS1, uS2, max(st, 1. - hem)) * knit * mix(.8, 1., vn(vBind * 40.));` : `
      vec3 col = mix(uA, uB, vMask.x); col = mix(col, uC, vMask.y);
      float big = vn(vBind * 26.), fine = vn(vBind * 95.);
      col *= mix(.78, 1.14, big); 
      ${kind === 'fur' ? `
        vec3 q = vBind * uDetail, id = floor(q), f = fract(q) - .5; vec3 r = h33(id);
        float strand = length(f - (r - .5) * .5), tall = .45 + .55 * h31(id + 7.);
        float w = mix(.62, .07, pow(vH / tall, 1.15));
        if (vH > tall || strand > w) discard;
        col *= mix(.8, 1.22, h31(id + 3.)) * mix(.42, 1.18, vH) ;
        col = mix(col, col * vec3(1.12,1.05,.92) + .015, vH * .5);` : 'col *= mix(.5, .75, fine);'}
      diffuseColor.rgb = col;`)
      // soft light passing through the fur tips
      .replace('#include <opaque_fragment>', kind === 'fur' ? `float rim = pow(1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), 3.); outgoingLight += diffuseColor.rgb * rim * .35 * vH * (.35 + dot(outgoingLight, vec3(.5)));
      #include <opaque_fragment>` : '#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'fox-' + kind;
  return m;
}
const irisCache = {};
function eyeTexture(c) {
  return irisCache[c] ||= makeCanvasTexture(256, 128, g => {
    g.fillStyle = '#efe8da'; g.fillRect(0, 0, 256, 128);
    const x = 64, y = 64, R = 33, k = g.createRadialGradient(x, y, 4, x, y, R); k.addColorStop(0, '#fff3c0'); k.addColorStop(.35, c); k.addColorStop(.85, c); k.addColorStop(1, '#1a0f06');
    g.fillStyle = k; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
    g.globalAlpha = .35; for (let i = 0; i < 60; i++) { g.strokeStyle = i % 2 ? '#3a1d05' : '#fff0b0'; g.beginPath(); const a = i * .1047; g.moveTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); g.lineTo(x + Math.cos(a) * 30, y + Math.sin(a) * 30); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = '#080504'; g.beginPath(); g.ellipse(x, y, 11, 21, 0, 0, 7); g.fill();
  });
}

/* ---------- clothes and gear hung on bones ---------- */
const GEAR = {
  headphones: (b, c) => { b.torus('gloss', c, 0, .84, .0, .118, .009, { arc: Math.PI, seg: 30 }); for (const s of [1, -1]) { b.cyl('gloss', 0x16161c, s * .121, .783, 0, .036, .026, { rz: Math.PI / 2 }); b.cyl('glow', c, s * .137, .799, 0, .02, .003, { rz: Math.PI / 2 }); } b.tube('gloss', 0x16161c, [[.12, .8, .02], [.12, .76, .08], [.07, .735, .16]], .003); b.sph('matte', 0x111114, .066, .735, .163, .009); },
  glasses: (b, c) => { for (const s of [1, -1]) { b.torus('metal', c, s * .049, .81, .132, .029, .0035); b.tube('metal', c, [[s * .078, .814, .128], [s * .1, .82, .06], [s * .1, .82, .01]], .003); } b.tube('metal', c, [[-.02, .815, .137], [0, .822, .142], [.02, .815, .137]], .003); },
  scarf: (b, a, c) => { for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2; b.torus('fabric', i % 2 ? a : c, 0, .668, .008, .076, .022, { rx: Math.PI / 2, rz: t, arc: Math.PI / 8 + .02, seg: 4 }); } for (let i = 0; i < 6; i++) b.box('fabric', i % 2 ? a : c, .045, .625 - i * .03, .088 - i * .002, .05, .031, .014); },
  chef: b => { b.cyl('fabric', 0xffffff, 0, .875, -.005, .075, .06); for (let i = 0; i < 9; i++) { const a = i * .698; b.sph('fabric', 0xffffff, Math.cos(a) * .055, .955, Math.sin(a) * .055 - .005, .044); } b.sph('fabric', 0xffffff, 0, .975, 0, .055); },
  nightcap: (b, c) => { b.cyl('fabric', 0xffffff, 0, .862, -.005, .082, .024); b.cyl('fabric', c, 0, .882, -.012, .076, .075, { r2: .046 }); b.tube('fabric', c, [[0, .94, -.01], [.05, .975, -.03], [.11, .93, -.05], [.135, .85, -.05]], .026); b.sph('fabric', 0xffffff, .137, .83, -.05, .026); },
  curlers: (b, c) => { for (const [x, y, z] of [[0, .895, .05], [-.045, .9, .02], [.045, .9, .02], [0, .912, -.01]]) b.cyl('gloss', c, x, y - .02, z, .017, .042, { rz: Math.PI / 2 }); },
  mask: b => { for (const s of [1, -1]) b.torus('fabric', 0x15151a, s * .048, .81, .122, .027, .0075); b.torus('fabric', 0x15151a, 0, .81, .016, .106, .009, { rx: Math.PI / 2, seg: 30 }); },
  beanie: (b, c) => { b.sph('fabric', c, 0, .845, .0, .1, { cut: Math.PI / 2, sy: .8 }); b.torus('fabric', 0x3a3d49, 0, .852, .0, .096, .015, { rx: Math.PI / 2 }); b.sph('fabric', 0x3a3d49, 0, .932, .0, .02); },
  cap: (b, c) => { b.sph('fabric', c, 0, .85, .0, .098, { cut: Math.PI / 2, sy: .62 }); b.cyl('fabric', c, 0, .853, .1, .06, .008, { sz: 1.1 }); },
  visor: (b, c) => { b.box('gloss', 0x101014, 0, .787, .118, .165, .046, .036, { r: .015 }); b.box('glow', c, 0, .803, .1372, .13, .012, .002, { r: .001 }); b.torus('gloss', 0x101014, 0, .81, .01, .108, .008, { rx: Math.PI / 2 }); },
  chain: (b, c) => { b.torus('gold', c, 0, .615, .045, .062, .005, { rx: .5 }); b.cyl('gold', c, 0, .53, .1, .022, .006, { rx: Math.PI / 2 }); },
  apron: (b, c) => { b.box('fabric', c, 0, .4, .098, .13, .2, .008, { rx: -.03 }); b.box('fabric', c, 0, .33, .092, .19, .11, .008); },
  emblem: (b, c) => { b.cyl('gold', c, 0, .536, .096, .03, .008, { rx: Math.PI / 2 }); b.box('gloss', 0xc52a2a, 0, .553, .106, .02, .026, .003, { rz: .78 }); },
};
const HEADGEAR = new Set(['headphones', 'glasses', 'chef', 'nightcap', 'curlers', 'mask', 'beanie', 'cap', 'visor']);

export const COATS = {
  red: ['#d2611c', '#f3e6d2', '#1d1310'], ember: ['#b8431a', '#f0dcc0', '#1a0f0d'], arctic: ['#d9dde2', '#ffffff', '#8d949d'], silver: ['#5b5f69', '#c9cdd3', '#15161a'],
  sand: ['#d9ab6a', '#fbf0da', '#6b4a2c'], cocoa: ['#7a4a2c', '#e8d2b4', '#25140d'], gold: ['#e39a2c', '#fff2d2', '#3a2212'], shadow: ['#2f2b33', '#9a93a0', '#0c0b0e'],
};
export const COAT_NAMES = Object.keys(COATS);
const SHIRTS = { crook: ['#e9e4d8', '#1b1c22', 22] };

const _a = V(), _b = V(), _c = V(), _d = V(), _qp = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4();
let clock = 0; export const quality = { shells: 22, step: .0115, vr: false };
export function foxClock(dt) { clock += dt; }

export class Fox {
  constructor(look = {}) {
    this.look = look; this.group = new THREE.Group(); this.tilt = new THREE.Group(); this.group.add(this.tilt);
    const geo = foxGeometry(quality.step), coat = COATS[look.coat] || COATS.red, sh = look.shirt || null, C = c => ({ value: new THREE.Color(c) });
    this.u = { uShells: { value: quality.shells }, uLen: { value: (look.fluff || 1) * .036 }, uTime: { value: 0 }, uShirt: { value: sh ? 1 : 0 }, uHat: { value: (look.gear || []).some(g => /beanie|cap|chef|nightcap/.test(g[0])) ? 1 : 0 }, uA: C(coat[0]), uB: C(coat[1]), uC: C(coat[2]), uS1: C(sh ? sh[0] : 0), uS2: C(sh ? sh[1] : 0), uStripe: { value: sh ? sh[2] || 0 : 0 }, uDetail: { value: 330 } };
    this.bone = {}; const bones = BONES.map(([n, p]) => { const b = new THREE.Bone(); b.name = n; b.position.copy(BP[n]); if (p) { b.position.sub(BP[p]); this.bone[p].add(b); } this.bone[n] = b; b.userData.rest = b.position.clone(); return b; });
    this.tilt.add(this.bone.hips); this.group.updateMatrixWorld(true); this.skel = new THREE.Skeleton(bones);
    const mesh = (g, m) => { const s = new THREE.SkinnedMesh(g, m); s.bind(this.skel, new THREE.Matrix4()); s.frustumCulled = false; this.tilt.add(s); return s; };
    this.skin = mesh(geo.base, foxMaterial(this.u, 'skin')); this.skin.castShadow = this.skin.receiveShadow = true;
    const ig = new THREE.InstancedBufferGeometry(); for (const k in geo.at) ig.setAttribute(k, geo.at[k]); ig.setIndex(geo.I); ig.instanceCount = quality.shells;
    this.fur = mesh(ig, foxMaterial(this.u, 'fur')); this.fur.receiveShadow = true;
    if (sh) { this.shirt = mesh(geo.shirt, foxMaterial(this.u, 'shirt')); this.shirt.castShadow = this.shirt.receiveShadow = true; }
    this.addFace(look.eyes || '#d98a1e'); for (const [k, ...a] of look.gear || []) this.addGear(k, ...a);
    if (look.cape) this.addCape(look.cape);
    this.walk = 0; this.t = Math.random() * 9; this.blink = 2; this.pose = 'idle'; this.hy = .36; this.lean = 0; this.hands = { L: V(.17, .33, .03), R: V(-.17, .33, .03) }; this.headYaw = 0; this.headPitch = 0; this.wantYaw = 0; this.wantPitch = 0; this.sitK = 0; this.lieK = 0;
  }
  hang(bone, b) { const g = b.build(); g.position.copy(BP[bone]).negate(); this.bone[bone].add(g); return g; }
  addFace(eye) {
    const b = new Builder();
    b.sph('gloss', 0x0d0a0a, 0, .771, .226, .0155, { sy: .78, sz: .85 }); b.box('gloss', 0x0d0a0a, 0, .752, .2215, .003, .014, .004, { r: .001 });
    b.tube('matte', 0x1a100d, [[-.03, .75, .175], [-.014, .7455, .212], [0, .7485, .2235], [.014, .7455, .212], [.03, .75, .175]], .0021, { n: 12 });
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) b.tube('matte', 0x2a221f, [[s * .026, .764 - i * .005, .19], [s * .08, .766 - i * .01, .195], [s * .125, .756 - i * .018, .175]], .0006, { n: 6 });
    this.face = this.hang('head', b); this.lids = [];
    for (const s of [1, -1]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(.0238, 24, 16), new THREE.MeshPhysicalMaterial({ map: eyeTexture(eye), roughness: .08, clearcoat: 1, clearcoatRoughness: .02, emissive: new THREE.Color(eye), emissiveIntensity: .05 }));
      m.position.set(s * .0475, .81, .1035).sub(BP.head); m.rotation.y = s * .26; this.bone.head.add(m);
      const lid = new THREE.Mesh(new THREE.SphereGeometry(.0256, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1a100c, roughness: .8, side: THREE.DoubleSide })); lid.position.copy(m.position); lid.rotation.order = 'YXZ'; lid.rotation.y = s * .26; this.bone.head.add(lid); this.lids.push(lid);
    }
  }
  addGear(k, ...a) { const b = new Builder(); GEAR[k](b, ...a); return this.hang(HEADGEAR.has(k) ? 'head' : 'chest', b); }
  addCape(c) {
    const g = new THREE.PlaneGeometry(.26, .44, 8, 12); g.translate(0, -.22, 0); this.capeRest = g.attributes.position.array.slice();
    this.cape = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: .7, map: tex('fabric') })); this.cape.castShadow = true;
    this.cape.position.set(0, .645, -.085).sub(BP.chest); this.bone.chest.add(this.cape);
    const b = new Builder(); b.torus('fabric', c, 0, .652, .0, .083, .013, { rx: Math.PI / 2 }); this.hang('chest', b);
  }
  rope() {
    if (!this.ropes) { const b = new Builder(); for (let i = 0; i < 6; i++) b.torus('fabric', 0xc9a368, 0, .44 + i * .028, .004, .142 - Math.abs(i - 2.5) * .004, .0105, { rx: Math.PI / 2 + (i % 2 ? .06 : -.06), sy: .82 }); b.sph('fabric', 0xc9a368, 0, .52, .125, .024); b.tube('fabric', 0xc9a368, [[0, .52, .13], [.05, .54, .15], [.03, .5, .15], [0, .52, .135]], .008); b.tube('fabric', 0xc9a368, [[0, .52, .13], [-.05, .54, .15], [-.03, .5, .15], [0, .52, .135]], .008); this.ropes = this.hang('spine', b); }
    this.ropes.visible = this.pose === 'tied' || this.pose === 'jailed';
  }
  sack(v) {
    if (v > 0 && !this.bag) { const b = new Builder(); b.sph('fabric', 0x8a6b45, 0, .5, -.19, .115, { sy: 1.08, sz: .85 }); b.cyl('fabric', 0x7a5d3b, 0, .6, -.17, .035, .05, { r2: .055 }); b.torus('fabric', 0xd8c08a, 0, .612, -.17, .037, .008, { rx: Math.PI / 2 }); b.tube('fabric', 0x7a5d3b, [[.02, .62, -.16], [.09, .67, -.05], [.09, .62, .07], [.02, .55, .1]], .01); b.cyl('gold', 0xf0c24a, 0, .49, -.292, .035, .006, { rx: Math.PI / 2 }); this.bag = this.hang('chest', b); }
    if (this.bag) { this.bag.visible = v > 0; const s = .75 + Math.min(.5, v * .5); this.bag.scale.setScalar(s); this.bag.position.copy(BP.chest).multiplyScalar(-s); }
  }
  firstPerson(on) { this.fp = on; }

  // Two-bone IK in world space. Limbs stretch a little so VR arms always reach the paws.
  limb(up, mid, end, target, pole, stretchy, parent) {
    const U = this.bone[up], M = this.bone[mid], E = this.bone[end], ru = M.userData.rest, rl = E.userData.rest;
    parent.matrixWorld.decompose(_d, _qp, _c); const S = _a.copy(U.userData.rest).applyMatrix4(parent.matrixWorld);
    let a = ru.length() * this.size, b = rl.length() * this.size; const dir = _b.copy(target).sub(S); let d = Math.max(dir.length(), .02); dir.divideScalar(d);
    const k = d > (a + b) * .985 ? (stretchy ? Math.min(d / ((a + b) * .985), 2.6) : 1) : 1; a *= k; b *= k; d = Math.min(d, (a + b) * .995); d = Math.max(d, Math.abs(a - b) + .005);
    const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x)), pl = _c.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
    const e = V(0, 0, 0).copy(dir).multiplyScalar(x).addScaledVector(pl, h);       // elbow, relative to S
    const inv = _q1.copy(_qp).invert(), du = e.clone().normalize().applyQuaternion(inv);
    U.quaternion.setFromUnitVectors(ru.clone().normalize(), du);
    _q2.copy(_qp).multiply(U.quaternion).invert(); const dl = dir.multiplyScalar(d).sub(e).normalize().applyQuaternion(_q2);
    M.quaternion.setFromUnitVectors(rl.clone().normalize(), dl); M.position.copy(ru).multiplyScalar(k); E.position.copy(rl).multiplyScalar(k);
    return M;
  }
  /* s: {pose, speed, crouch 0..1, yawLook, pitchLook, vr:{L,R} world hand positions, dist to camera} */
  update(dt, s = {}) {
    if (s.pose) this.pose = s.pose; const P = this.pose, B = this.bone, sp = s.speed || 0, t = this.t += dt, sit = P === 'game' || P === 'sit' || P === 'drive' || P === 'read' || P === 'tied' || P === 'jailed' || P === 'eat', lie = P === 'sleep' || P === 'hide', run = sp > 1.75;
    // VR players have no legs: the leg bones fold up inside the hips, which leaves a smooth furry torso
    const legless = !!s.vr; if (legless !== this.legless) { this.legless = legless; for (const q of ['thL', 'thR']) B[q].scale.setScalar(legless ? .001 : 1); }
    // VR bodies stay full size and hang down to the floor; players with legs are scaled to the same eye height
    const size = legless || s.full ? 1 : this.look.size || 1; if (size !== this.size) { this.size = size; this.group.scale.setScalar(size); }
    this.u.uTime.value = clock;
    this.sitK = damp(this.sitK, sit ? 1 : 0, 9, dt); this.lieK = damp(this.lieK, lie ? 1 : 0, 7, dt);
    this.walk += dt * (sp * (run ? 6.4 : 8.4)); const w = this.walk, mv = clamp(sp / .8, 0, 1), cr = s.crouch || 0, breath = Math.sin(t * 1.9) * .003;
    const floorSit = P === 'tied' || P === 'jailed';
    let hy = lerp(.36 - cr * .13, floorSit ? .1 : .325, this.sitK) + breath + Math.abs(Math.sin(w)) * .02 * mv * (1 - this.sitK) * (legless ? 0 : 1), lean = lerp((run ? .28 : .07) * mv + cr * .55, P === 'game' ? .13 : P === 'drive' ? .02 : .0, this.sitK);
    if (P === 'cook') lean += .1; if (P === 'dance') { hy += Math.abs(Math.sin(t * 6.2)) * .022; }
    this.hy = damp(this.hy, hy, 14, dt); this.lean = damp(this.lean, lean, 9, dt);
    this.tilt.rotation.x = -this.lieK * Math.PI / 2; this.tilt.position.set(0, this.lieK * .1, this.lieK * .42);
    B.hips.position.set(P === 'dance' ? Math.sin(t * 3.1) * .025 : 0, this.hy, 0); B.hips.rotation.set(this.lean * .35, Math.sin(w) * .1 * mv, Math.sin(w) * .035 * mv);
    B.spine.rotation.set(this.lean * .4 + breath, -Math.sin(w) * .08 * mv, P === 'dance' ? Math.sin(t * 3.1) * .12 : 0); B.chest.rotation.set(this.lean * .35 + breath * 2, -Math.sin(w) * .1 * mv, 0);
    // head
    let ty = s.lookYaw ?? 0, tp = s.lookPitch ?? 0;
    if (P === 'search') { ty = Math.sin(t * 1.9) * .95; tp = .1 + Math.sin(t * 1.3) * .2; } else if (P === 'game') { ty += Math.sin(t * .8) * .12; tp += .05; } else if (P === 'eat') tp = .25 + Math.sin(t * 7) * .06; else if (P === 'cook' || P === 'read') tp = .42; else if (P === 'dance') tp = Math.sin(t * 6.2) * .16; else if (P === 'tied') { ty = Math.sin(t * 5) * .35; tp = .12; } else if (P === 'idle' && s.lookYaw === undefined) ty = Math.sin(t * .5) * .4;
    this.headYaw = damp(this.headYaw, clamp(ty, -1.25, 1.25), 9, dt); this.headPitch = damp(this.headPitch, clamp(tp, -.9, .9), 9, dt);
    B.neck.rotation.set(-this.lean * .5 + this.headPitch * .35, this.headYaw * .4, 0); B.head.rotation.set(-this.lean * .55 + this.headPitch * .65, this.headYaw * .6, P === 'dance' ? Math.sin(t * 3.1) * .12 : 0);
    const hs = this.fp ? .001 : 1; B.head.scale.setScalar(hs); if (this.fp) B.neck.scale.setScalar(.3);
    const alert = P === 'chase' || P === 'search'; for (const q of ['L', 'R']) { const g = q === 'L' ? 1 : -1; B['ear' + q].rotation.set(alert ? .12 : -.08 + Math.max(0, Math.sin(t * .9 + g * 1.3) - .93) * 5, 0, g * (floorSit ? -.45 : alert ? .1 : -.06)); }
    // tail
    const wag = P === 'dance' || P === 'eat' ? .5 : alert ? .15 : .2 + mv * .16, wf = P === 'dance' || P === 'eat' ? 6 : 1.8 + mv * 4; ['t0', 't1', 't2', 't3'].forEach((n, i) => B[n].rotation.set((run ? .12 : lerp(-.16, .02, mv)) + (i === 0 ? this.lean * -.3 + this.sitK * .28 : (alert ? .12 : -.02)) + Math.sin(t * 1.3 - i) * .05, Math.sin(t * wf - i * .75) * wag * (.5 + i * .3), 0));
    // cape
    if (this.cape) { const p = this.cape.geometry.attributes.position, r = this.capeRest; for (let i = 0; i < p.count; i++) { const x = r[i * 3], v = -r[i * 3 + 1] / .44; p.setXYZ(i, x * (1 + v * .5), r[i * 3 + 1] * (1 - mv * .12 * v), -v * (.05 + mv * .22 + this.sitK * -.03) + Math.sin(t * (3 + mv * 8) + v * 5 + x * 14) * .02 * v * (1 + mv)); } p.needsUpdate = true; this.cape.geometry.computeVertexNormals(); }
    // blink
    this.blink -= dt; if (this.blink < -.14) this.blink = 1.5 + Math.random() * 4; const shut = P === 'sleep' ? 1 : this.blink < 0 ? 1 : 0, narrow = P === 'chase' ? .2 : shut; for (const l of this.lids) l.rotation.x = -.62 + narrow * 1.9;
    this.group.updateMatrixWorld(true);

    // hands and feet: targets in fox-local space
    const L = V(.165, .33 - cr * .12, .03), R = V(-.165, .33 - cr * .12, .03), swing = Math.sin(w) * (run ? .16 : .09) * mv; L.z -= swing; R.z += swing; L.y += Math.abs(swing) * .3; R.y += Math.abs(swing) * .3; if (run) { L.y += .11; R.y += .11; L.z += .06; R.z += .06; }
    if (cr > .5) { L.set(.09, .36 + Math.sin(w) * .02, .2); R.set(-.09, .36 - Math.sin(w) * .02, .2); }
    const set = (a, b, c, d, e, f) => { L.set(a, b, c); R.set(d, e, f); };
    if (P === 'game') set(.1 + Math.sin(t * 9) * .008, .475 + Math.abs(Math.sin(t * 11)) * .01, .25, -.13 + Math.sin(t * 2.3) * .03, .475, .25 + Math.sin(t * 3.1) * .02);
    else if (P === 'drive') { const k = (s.steer || 0) * .07; set(.1, .53 - k, .26, -.1, .53 + k, .26); } else if (P === 'eat') { const k = Math.max(0, Math.sin(t * 3)); set(.08, .4 + k * .27, .2 - k * .02, -.09, .4, .22); }
    else if (P === 'cook') set(.11, .49, .22, -.07 + Math.cos(t * 5) * .03, .5, .23 + Math.sin(t * 5) * .03); else if (P === 'read') set(.075, .48, .2, -.075, .48, .2); else if (P === 'sit') set(.1, .34, .15, -.1, .34, .15);
    else if (P === 'chase') set(.12, .56 + Math.sin(w) * .03, .25, -.12, .56 - Math.sin(w) * .03, .25); else if (P === 'search') set(.17, .33, .05, -.07, .845, .15); else if (P === 'phone') set(.12, .4, .1, -.115, .78, .06);
    else if (P === 'dance') set(.17, .55 + Math.sin(t * 6.2) * .1, .13, -.17, .55 - Math.sin(t * 6.2) * .1, .13); else if (P === 'jailed') set(.09, .32, .13, -.09, .32, .13); else if (P === 'tied') set(.05, .32, -.11, -.05, .32, -.11); else if (P === 'sleep') set(.07, .55, .11, -.07, .5, .11); else if (P === 'hide') set(.09, .6, .1, -.09, .6, .1); else if (P === 'grab') R.set(-.05, .58, .32);
    const world = v => v.applyMatrix4(this.tilt.matrixWorld);
    for (const [q, T] of [['L', L], ['R', R]]) {
      const sg = q === 'L' ? 1 : -1; let tgt;
      if (s.vr) { tgt = s.vr[q]; } else { this.hands[q].x = damp(this.hands[q].x, T.x, 16, dt); this.hands[q].y = damp(this.hands[q].y, T.y, 16, dt); this.hands[q].z = damp(this.hands[q].z, T.z, 16, dt); tgt = world(this.hands[q].clone()); }
      this.limb('sh' + q, 'el' + q, 'ha' + q, tgt, V(sg * .55, -.6, -.6).transformDirection(this.tilt.matrixWorld), true, B.chest); B['ha' + q].rotation.set(P === 'game' || P === 'drive' ? -.5 : 0, 0, 0);
      if (legless) continue;
      const ph = w + (q === 'L' ? 0 : Math.PI), st = (run ? .17 : .1) * mv, foot = V(sg * .078, .07 + Math.max(0, Math.cos(ph)) * (run ? .1 : .055) * mv, -.015 + Math.sin(ph) * st);
      if (floorSit) foot.set(sg * .1, .075, .24); else foot.lerp(V(sg * .085, P === 'drive' ? .1 : .07, .2), this.sitK); if (lie) foot.set(sg * .07, .09, 0);
      if (s.lift) foot.y += s.lift;
      this.limb('th' + q, 'kn' + q, 'an' + q, world(foot), V(sg * .12, .1, 1).transformDirection(this.tilt.matrixWorld), false, B.hips);
      // keep soles level
      B['th' + q].updateWorldMatrix(false, true); const A = B['an' + q]; A.parent.matrixWorld.decompose(_d, _q1, _c); this.tilt.getWorldQuaternion(_q2); A.quaternion.copy(_q1.invert().multiply(_q2)); if (mv > .05 && !lie) A.rotateX(Math.max(0, -Math.sin(ph)) * .6 * mv);
    }
    if (P === 'tied' || P === 'jailed' || this.ropes) this.rope();
    // fur level of detail
    const d = s.dist ?? 2, far = clamp(1 - (d - 1.6) / 9, 0, 1), n = Math.max(quality.vr ? 5 : 7, Math.round(quality.shells * (.35 + .65 * far))); this.u.uShells.value = n; this.fur.geometry.instanceCount = n; this.u.uDetail.value = d < 2.5 ? 330 : d < 5 ? 235 : 150;
  }
  dispose() { this.group.removeFromParent(); this.fur.geometry.dispose(); this.skel.dispose(); }
}
export const PLAYER_SIZE = EYE / FOX_EYE;
export const crookLook = (coat, i = 0) => ({ size: PLAYER_SIZE, coat, shirt: [...SHIRTS.crook], gear: [['mask'], i % 2 ? ['cap', 0x23252e] : ['beanie', 0x23252e]] });
export { foxFace };
