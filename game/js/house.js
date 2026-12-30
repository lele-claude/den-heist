// Builds a complete enterable house: walls with openings, roof, porch, yard, rooms, loot, hiding spots.
import * as THREE from 'three';
import { Builder, FLOOR, rng, materials, makeCanvasTexture } from './util.js';
import { F } from './furniture.js';
import { POOLS } from './loot.js';

export const H = 1.75, DOOR_H = 1.32;
const LAYOUT = {
  A: { x0: -6, x1: 6, d: 9, rooms: [['hall', -1, 1, 0, -9], ['living', -6, -1, 0, -5], ['bed', -6, -1, -5, -9], ['kitchen', 1, 6, 0, -4], ['special', 1, 6, -4, -9]],
    open: [['x', -1, -2.5, 1.3, 'arch'], ['x', 1, -2, 1, 'arch'], ['x', -1, -7, .75, 'door'], ['x', 1, -6.5, .75, 'door'], ['z', -5, -1.7, .75, 'door'], ['z', 0, 0, .82, 'front'], ['z', -9, 0, .82, 'back'],
      ['x', -6, -2.5, 1.5, 'win'], ['x', -6, -7, 1.1, 'win'], ['x', 6, -2, 1.1, 'win'], ['x', 6, -6.5, 1.3, 'win'], ['z', 0, -3.5, 1.7, 'win'], ['z', 0, 3.5, 1.4, 'win'], ['z', -9, -3.6, 1.1, 'win']] },
  B: { x0: -7, x1: 7, d: 11, rooms: [['hall', -1, 1, 0, -11], ['living', -7, -1, 0, -5.5], ['bed', -4.6, -1, -5.5, -11], ['bath', -7, -4.6, -5.5, -11], ['kitchen', 1, 7, 0, -4], ['study', 1, 7, -4, -7], ['special', 1, 7, -7, -11]],
    open: [['x', -1, -2.75, 1.3, 'arch'], ['x', 1, -2, 1, 'arch'], ['x', -1, -8.25, .75, 'door'], ['x', 1, -5.5, .75, 'door'], ['x', 1, -9, .75, 'door'], ['z', -5.5, -1.7, .75, 'door'], ['x', -4.6, -10, .75, 'door'], ['z', 0, 0, .82, 'front'], ['z', -11, 0, .82, 'back'],
      ['x', -7, -2.75, 1.5, 'win'], ['x', -7, -8, .8, 'win'], ['x', 7, -2, 1.1, 'win'], ['x', 7, -5.5, 1, 'win'], ['x', 7, -9, 1.3, 'win'], ['z', 0, -4, 1.9, 'win'], ['z', 0, 4, 1.6, 'win'], ['z', -11, -2.6, 1, 'win']] },
  C: { x0: -3, x1: 3, d: 5, rooms: [['cabin', -3, 3, 0, -5]], open: [['z', 0, -1.6, .82, 'front'], ['z', 0, 1.2, 1.2, 'win'], ['x', 3, -2.5, 1.1, 'win'], ['x', -3, -2.8, 1, 'win']] },
};
const FLOORS = { hall: ['plank', 0x9a6b42], living: ['plank', 0xa87a4c], bed: ['carpet', 0xb8a894], kitchen: ['tile', 0xe6e2d6], bath: ['tile', 0xa9cfd6], study: ['plank', 0x7d5333], cabin: ['plank', 0xa87a4c], granny: ['carpet', 0xb79aa8], chef: ['tile', 0xcf9a72], gamer: ['carpet', 0x34384d], hero: ['carpet', 0x2b3a68], wizard: ['plank', 0x57382a], streamer: ['carpet', 0x3a3357], dj: ['plank', 0x3a2a35], guard: ['tile', 0x7a848c], den: ['plank', 0xb0804f] };

/* ---------- room furnishing (x: from hall outwards 0..W, z: 0..-D) ---------- */
const lp = (r, k) => POOLS[k] ? [r.pick(POOLS[k])] : ['vase'];
const ROOM = {
  hall(b, W, D, r, c) {
    F.rug(b, W / 2, -D / 2, .9, D - 1.6, c.accent, c.accent2);
    for (const [x, z, rot, p] of [[0, -4.3, 90, c.posters[0]], [W, -.75, -90, c.posters[1]], [0, -D + .9, 90, c.posters[2]]]) b.at(x, z, rot, () => b.poster(p, 0, .95, .02, .42, .62, { frame: c.frame }));
    b.at(0, -5.2, 90, () => { b.solid(0, 0, .13, .7, .5, .26); b.blob(0, .13, .7, .26); b.box('wood', c.wood, 0, .47, .13, .7, .03, .26); b.box('wood', c.wood, 0, .36, .12, .62, .1, .2); for (const s of [1, -1]) b.cyl('wood', c.wood, s * .3, 0, .13, .014, .47, { r2: .02 }); F.lamp(b, -.22, .5, .13); b.loot(.12, .5, .13, ['cash', 'watch', 'phone'], .8); });
    F.plant(b, W - .22, -.24, .95); F.plant(b, .24, -D + .24, .9);
    b.cyl('metal', 0x8b7340, W / 2, H - .12, -D * .3, .01, .12); b.sph('glow', 0xffe2b0, W / 2, H - .18, -D * .3, .075); b.light(W / 2, H - .35, -D * .3, 0xffc98a, .9); b.sph('glow', 0xffe2b0, W / 2, H - .1, -D * .78, .06); b.light(W / 2, H - .35, -D * .78, 0xffc98a, .7);
  },
  living(b, W, D, r, c) {
    F.rug(b, W * .56, -D / 2 - .15, 2.5, 2.3, c.accent, c.rug);
    b.at(W * .56, -D, 0, () => { F.tv(b, 1.25); b.loot(.6, .28, .15, ['console', 'gamepad', 'tablet'], 1); b.loot(-.62, .28, .15, lp(r, 'living'), 1); });
    b.at(W * .56, -D + 2.95, 180, () => { F.sofa(b, 1.7, c.sofa); b.anchor('sofa', .1, .34, 'sit'); b.hide('sofa', 0, -.22, 1.15, -.2); });
    b.at(W * .56, -D + 1.62, 0, () => { F.coffee(b, .95, .5, c.wood); b.loot(.2, .24, 0, ['phone', 'camera', 'tablet'], .8); b.box('paint', 0xd9523c, -.25, .24, .04, .16, .02, .21, { r: .003, ry: .3 }); });
    b.at(W - .02, -D / 2, -90, () => { F.curtain(b, 1.7, c.curtain); });
    b.at(W - .4, -.42, -135, () => { F.armchair(b, c.sofa2); });
    b.at(W * .42, 0, 180, () => { b.solid(0, 0, .17, 1.3, .45, .34); b.blob(0, .17, 1.3, .34); b.box('wood', c.wood, 0, .06, .17, 1.3, .38, .33); b.box('wood', c.wood, 0, .43, .17, 1.34, .025, .36); for (const s of [-1, 0, 1]) b.box('wood', c.wood, s * .42, .1, .338, .39, .3, .012, { r: .006 }); b.loot(-.4, .455, .17, ['vase', 'candle', 'piggy'], 1); b.loot(.35, .455, .17, lp(r, 'living'), 1.1); });
    F.floorLamp(b, W - .35, -D + .4); F.plant(b, 1.75, -D + .3, 1.05);
    b.at(1.6, 0, 180, () => b.poster(c.posters[1], 0, 1.05, .01, .4, .6, { frame: c.frame }));
  },
  bed(b, W, D, r, c) {
    F.rug(b, W - 1.6, -D + 1.7, 1.9, 1.3, c.rug, c.accent2);
    b.at(W - 1, -D, 0, () => { F.bed(b, 1.25, c.wood, 0xf2ece0, c.sofa); b.poster(c.posters[2], 0, 1.25, .01, .6, .46, { frame: c.frame }); });
    b.at(W - .19, -D + .02, 0, () => F.nightstand(b, c.wood, 1)); b.at(W - 1.86, -D + .02, 0, () => { F.nightstand(b, c.wood); b.loot(0, .36, .16, ['watch', 'ring', 'phone'], 1.2); });
    b.at(W, -D + 2.65, -90, () => { F.dresser(b, 1, c.wood); b.loot(-.25, .543, .19, ['jewelry', 'ring'], 1.6); b.loot(.25, .543, .19, lp(r, 'bed'), 1.2); if (W < 4.5) F.mirror(b, .75, .6, .7); });
    b.at(W * .62, 0, 180, () => F.wardrobe(b, 1.05, c.wood)); b.at(W * .62 - .9, 0, 180, () => F.basket(b));
    b.light(W / 2, 1.4, -D / 2, 0xffb780, .5);
  },
  kitchen(b, W, D, r, c) {
    const k = c.cabinet, S = W - 1.4;
    b.at(W - .33, -D, 0, () => F.fridge(b)); b.at(W - .97, -D, 0, () => F.stove(b)); const w = W - 1.3 - 1.75;
    b.at(1.75 + w / 2, -D, 0, () => { F.counter(b, w, k); F.upper(b, w, k); b.loot(-w / 2 + .3, .526, .24, ['mixer', 'silver'], 1); b.loot(w / 2 - .35, .526, .24, lp(r, 'kitchen'), 1); });
    b.at(W, -D / 2 + .1, -90, () => { F.sink(b, 1.5, k); b.lathe('gloss', 0xf2ece0, .6, .526, .25, [[0, 0], [.05, 0], [.1, .05]]); for (let i = 0; i < 4; i++) b.sph('gloss', [0xd9523c, 0xe0a23a, 0x8fb04a, 0xd9523c][i], .6 + Math.cos(i * 1.6) * .04, .575, .25 + Math.sin(i * 1.6) * .04, .034); b.loot(-.58, .526, .24, ['phone', 'cash', 'wine'], .9); });
    b.at(W * .5, -1.35, 0, () => { F.table(b, 1.15, .7, c.wood, 4); b.loot(.1, .495, 0, ['silver', 'candle', 'cash'], 1.1); b.anchor('table', -.25, .52, 'eat', { turn: Math.PI }); b.cyl('metal', 0x222226, 0, 1.3, 0, .005, .45); b.cyl('gloss', c.accent, 0, 1.15, 0, .16, .13, { r2: .04 }); b.sph('glow', 0xffe2b0, 0, 1.16, 0, .05); b.light(0, 1.05, 0, 0xffc98a, 1); });
    b.at(W - .75, 0, 180, () => F.wardrobe(b, .95, k));
  },
  bath(b, W, D, r, c) {
    b.at(W / 2 + .2, -D, 0, () => { F.tub(b); b.poster('land2', 0, 1.1, .01, .5, .4, { frame: 0xe8e2d4 }); }); b.at(W, -D * .42, -90, () => F.toilet(b));
    b.at(W, -D * .7, -90, () => { F.sink(b, .8, 0xe8e2d4, 0xd9dde2); F.mirror(b, .8, .6, .6); b.loot(.27, .526, .2, lp(r, 'bath'), 1.5); }); b.at(.0, -D * .55, 90, () => F.basket(b)); F.rug(b, W / 2, -D * .65, .8, .6, 0xe6eef0); b.light(W / 2, 1.4, -D / 2, 0xdff0ff, .8); b.sph('glow', 0xeaf6ff, W / 2, H - .06, -D / 2, .07);
  },
  study(b, W, D, r, c) {
    F.rug(b, W * .55, -D / 2, 2.4, 1.6, c.accent, c.rug); b.at(W, -D / 2, -90, () => { F.desk(b, 1.35, c.wood); b.loot(-.35, .46, .25, ['laptop', 'files'], 1.4); b.loot(.42, .46, .2, lp(r, 'study'), 1.1); F.lamp(b, .1, .46, .1); F.gamingChair(b, .78, 0x5a3322); });
    b.at(W * .42, -D, 0, () => F.shelf(b, 1.5, 1.45, c.wood, 1, 77)); b.at(W * .72, -D, 0, () => { F.dresser(b, 1, c.wood); b.loot(0, .543, .19, lp(r, 'study'), 1.2); }); b.at(W * .5, 0, 180, () => F.wardrobe(b, 1, c.wood)); b.at(W * .76, 0, 180, () => b.poster(c.posters[0], 0, 1, .01, .46, .68, { frame: c.frame }));
  },
  granny(b, W, D, r, c) {
    F.rug(b, W * .55, -D * .5, 2.7, 1.9, 0x9a6a86, 0xe6cfd8);
    b.at(W - 1, -D, 0, () => { F.bed(b, 1.1, 0x6b4128, 0xfaf3ea, 0xc58fa6); for (let i = 0; i < 12; i++) b.box('fabric', [0xe0b45a, 0x8fb0a0, 0xb58bb8, 0xe9e4d8][(i * 7) % 4], -.42 + (i % 4) * .28, .386, .72 + Math.floor(i / 4) * .27, .26, .014, .25, { r: .006 }); }); b.at(W - 1.8, -D, 0, () => { F.nightstand(b, 0x6b4128, 1); b.loot(.08, .36, .2, ['ring', 'jewelry'], 3); });
    b.at(2.05, -D, 0, () => { F.shelf(b, 1, 1.4, 0x6b4128, 1, 5); }); b.at(W, -D * .42, -90, () => { F.dresser(b, 1.2, 0x6b4128); F.mirror(b, .75, .7, .7); b.loot(-.35, .543, .19, ['jewelry'], 4); b.loot(0, .543, .19, ['clock'], 4); b.loot(.38, .543, .19, ['vase'], 3); });
    b.at(W * .42, 0, 180, () => F.wardrobe(b, 1.05, 0x6b4128)); b.at(W * .72, -1, 180, () => { F.armchair(b, 0xa06aa8); b.loot(0, .28, .4, ['yarn'], 2); }); b.at(W - .3, -.1, 180, () => { b.solid(0, 0, .15, .34, 1.5, .28); b.box('wood', 0x5a3322, 0, 0, .15, .34, 1.45, .26); b.cyl('gloss', 0xfaf6e8, 0, 1.1, .281, .11, .01, { rx: Math.PI / 2 }); b.torus('gold', 0xd9a93a, 0, 1.21, .285, .115, .01); b.box('gloss', 0x1a100c, 0, .3, .281, .18, .65, .006); b.cyl('gold', 0xd9a93a, 0, .4, .286, .05, .01, { rx: Math.PI / 2 }); });
    F.rug(b, 2.2, -1.3, .8, .6, 0xe0b45a);
  },
  chef(b, W, D, r, c) {
    b.at(W, -D / 2, -90, () => { F.counter(b, 2.9, 0x6b4128, 0xcfc8ba); b.at(-.95, 0, 0, () => { b.box('brick', 0xb0603f, 0, .52, .27, .9, .72, .54); b.box('matte', 0x140c08, 0, .56, .5, .5, .3, .09, { r: .05 }); b.box('glow', 0xff7a2a, 0, .57, .53, .4, .09, .03); b.box('brick', 0xb0603f, 0, 1.22, .2, .45, .53, .4); b.light(0, .75, .9, 0xff8a3c, 1.2); }); b.loot(.25, .526, .28, ['goldpan'], 5); b.loot(.95, .526, .25, ['mixer', 'silver'], 2.5); for (let i = 0; i < 5; i++) { b.at(-.15 + i * .3, .12, 0, () => { b.lathe('metal', i % 2 ? 0xc77a4a : 0xd6dae0, 0, 1.05, 0, [[0, 0], [.07, 0], [.075, .08]], { rx: Math.PI / 2 }); }); } b.cyl('metal', 0x44444a, .45, 1.22, .06, .01, 1.5, { rz: Math.PI / 2 }); });
    b.at(W * .5, -D, 0, () => { b.solid(0, 0, .17, 2, 1.5, .34); b.blob(0, .17, 2, .34); b.box('wood', 0x4a2f20, 0, 0, .015, 2, 1.5, .03); for (let i = 0; i < 6; i++) b.box('wood', 0x4a2f20, 0, i * .295, .17, 2, .025, .32); for (const s of [-1, 0, 1]) b.box('wood', 0x4a2f20, s * .985, 0, .17, .03, 1.5, .33); for (let y = 0; y < 5; y++) for (let x = 0; x < 11; x++) if ((x * 7 + y * 5) % 9 && x !== 5) b.cyl('gloss', [0x1f3a24, 0x3a1420, 0x2a2414][(x + y) % 3], -.86 + x * .172, .045 + y * .295, .2, .036, .24, { rx: Math.PI / 2 }); });
    b.at(W * .5, -D + .6, 0, () => { b.loot(-.45, 0, .1, ['wine'], 2.5); }); b.at(W * .5, -D / 2 + .3, 90, () => { F.table(b, 1.5, .8, 0x7a4a2c, 4); b.loot(-.35, .495, 0, ['silver'], 2.5); b.loot(.35, .495, 0, ['wine'], 3); b.box('fabric', 0xf5f0e4, 0, .494, 0, .5, .006, .82, { r: .002 }); });
    b.at(W * .4, 0, 180, () => F.crates(b)); b.at(W * .72, 0, 180, () => { F.dresser(b, 1, 0x6b4128); b.loot(0, .543, .19, ['trophy'], 4); b.poster('food', 0, 1.1, .01, .42, .62, { frame: 0x3a2418 }); }); b.at(W - .35, -.05, 180, () => F.basket(b));
  },
  gamer(b, W, D, r, c) {
    F.rug(b, W * .6, -D / 2, 2.2, 1.9, 0x1c1f30, 0x28475c);
    b.at(W, -D / 2, -90, () => { F.desk(b, 1.7, 0x17171b, 1); F.monitor(b, 0, 0, .56, 'game', 0); }); b.at(W, -D / 2, -90, () => { F.monitor(b, 0, .13, .58, 'game'); F.monitor(b, -.55, .2, .46, 'chat', .42); F.monitor(b, .55, .2, .46, 'game', -.42); b.box('gloss', 0x101014, 0, .461, .36, .38, .018, .13); for (let i = 0; i < 12; i++) b.box('glow', [0xff3a7a, 0xffb23a, 0x4affa0, 0x28e0d0, 0x6a7aff, 0xd24aff][i >> 1], -.165 + i * .03, .476, .36, .022, .006, .1, { r: .002 }); b.box('gloss', 0x101014, .28, .461, .36, .05, .022, .08, { r: .01 }); b.box('gloss', 0x17171b, .72, 0, .3, .2, .43, .4); b.box('glow', 0x28e0d0, .614, .06, .3, .004, .3, .3); F.gamingChair(b, .74, 0x28e0d0); b.anchor('desk', 0, .7, 'game', { turn: Math.PI }); b.loot(-.75, .46, .36, ['gpu'], 5); b.loot(.75, .46, .36, ['gamepad'], 3); b.light(0, .9, .6, 0x4ad8ff, 1.1); });
    b.at(W - .85, -D, 0, () => F.bed(b, .95, 0x23263a, 0xdfe6f2, 0x28475c)); b.at(2.2, -D, 0, () => { b.solid(0, 0, .28, .6, 1.35, .56); b.blob(0, .28, .6, .56); b.box('gloss', 0x2a1a5a, 0, 0, .25, .58, .5, .5); b.box('gloss', 0x2a1a5a, 0, .48, .2, .58, .85, .4); b.box('gloss', 0x111118, 0, .5, .42, .58, .05, .3, { rx: .2 }); b.box('glow', 0xff4f9a, 0, 1.14, .405, .5, .14, .01); b.extras.push({ type: 'game', pos: b.world(0, .86, .406), yaw: b.yaw(), w: .46, h: .4 }); b.sph('gloss', 0xe2352b, -.12, .62, .46, .026); b.cyl('metal', 0xc0c4cc, -.12, .54, .46, .008, .07); for (let i = 0; i < 3; i++) b.cyl('glow', [0xffe14a, 0x28e0d0, 0xff4f9a][i], .06 + i * .07, .55, .46, .02, .015); b.light(0, 1, .8, 0xff4f9a, .7); });
    b.at(W * .45, 0, 180, () => F.wardrobe(b, 1.05, 0x23263a, 0x2f3450)); b.at(W * .78, 0, 180, () => { F.shelf(b, 1.1, 1.3, 0x23263a, 0); for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) if ((i + k * 3) % 4) b.box('gloss', [0x28e0d0, 0xff4f9a, 0xffe14a, 0x6a7aff][(i * 3 + k) % 4], -.42 + k * .1, i * .325 + .024, .1, .025, .2, .14, { r: .003 }); b.loot(.35, .674, .13, ['figure'], 4); b.loot(.3, .35, .13, ['console'], 4); b.loot(.3, 1.3, .1, ['trophy'], 4); });
    b.at(W, -.9, -90, () => b.poster('game', 0, 1, .01, .44, .66, { frame: 0x111116 })); b.at(W * .5, -D, 0, () => b.poster('game2', 0, 1.05, .01, .44, .66, { frame: 0x111116 })); strip(b, W, D, 0x7a3cff);
    b.sph('fabric', 0xff7a3c, 1.9, .16, -1.7, .28, { sy: .62 }); b.solid(1.9, 0, -1.7, .4, .25, .4, false);
  },
  hero(b, W, D, r, c) {
    F.rug(b, W * .55, -D / 2, 2.8, 2.6, 0x7a1f2c, 0x2b3a68);
    b.at(W * .55, -D, 0, () => { b.box('matte', 0x0c0c10, 0, .45, .02, 2.1, 1.2, .04); b.extras.push({ type: 'movie', pos: b.world(0, 1.05, .045), yaw: b.yaw(), w: 2, h: 1.1 }); for (const s of [1, -1]) F.speaker(b, s * 1.3, .2, .75); b.light(0, 1, 1, 0x7fa8ff, 1.1); });
    b.at(W * .55, -D + 2.9, 180, () => { F.sofa(b, 1.75, 0x2b3a68); b.anchor('desk', 0, .34, 'sit'); b.sph('gloss', 0xf6e7b0, .5, .33, .36, .07); b.lathe('paint', 0xc0312b, .5, .27, .36, [[0, 0], [.05, 0], [.08, .09]]); });
    b.at(W, -D * .3, -90, () => { F.wardrobe(b, .95, 0x1f2b52, 0xb3202c); }); b.at(W, -D * .55, -90, () => { F.shelf(b, 1.05, 1.1, 0x1f2b52, 0); b.box('glow', 0xbfe0ff, 0, 1.07, .22, .95, .006, .012); for (let i = 0; i < 3; i++) b.loot(-.32 + i * .32, .39, .13, ['figure'], 2.5); b.loot(0, 1.1, .12, ['shield'], 5.5); });
    b.at(W * .45, 0, 180, () => { b.solid(0, 0, .2, 1.4, .5, .4); b.blob(0, .2, 1.4, .4); b.box('gloss', 0x15151a, 0, 0, .2, 1.4, .48, .38); b.box('glow', 0xffd23c, 0, .44, .392, 1.3, .015, .004); b.loot(-.42, .48, .2, ['hammer'], 5); b.loot(.05, .48, .2, ['comic'], 4); b.loot(.45, .48, .2, ['comic'], 4); b.poster('hero', -.45, 1.12, .01, .42, .62, { frame: 0xd9a93a }); b.poster('hero2', .05, 1.12, .01, .42, .62, { frame: 0xd9a93a }); b.poster('hero3', .55, 1.12, .01, .42, .62, { frame: 0xd9a93a }); });
    b.at(W * .82, 0, 180, () => suit(b, 0xb3202c, 0xe8b23a)); b.at(1.7, -D, 0, () => suit(b, 0x22357c, 0xe9e9ee)); strip(b, W, D, 0xffc23c);
  },
  wizard(b, W, D, r, c) {
    F.rug(b, W * .55, -D / 2, 2.8, 2, 0x5a1626, 0xc9973a);
    b.at(W * .42, -D, 0, () => F.shelf(b, 1.8, 1.65, 0x4a2a1c, 1, 11)); b.at(W * .76, -D, 0, () => F.shelf(b, 1.8, 1.65, 0x4a2a1c, 1, 23));
    b.at(W * .6, -D / 2 - .1, -90, () => { F.armchair(b, 0x6d1220); b.anchor('desk', 0, .34, 'read'); }); b.at(W, -D * .45, -90, () => { F.desk(b, 1.5, 0x4a2a1c); b.loot(-.48, .46, .25, ['wand'], 5); b.loot(.05, .46, .28, ['tome'], 4.5); b.loot(.5, .46, .22, ['potion'], 3); b.poster('wizard2', -.95, .9, .01, .42, .62, { frame: 0xd9a93a }); });
    b.at(W - .5, -.45, 0, () => { b.lathe('metal', 0x2a2a30, 0, .05, 0, [[0, 0], [.14, .02], [.22, .12], [.23, .2], [.19, .28], [.21, .3], [.18, .3], [.17, .24]]); b.cyl('glow', 0x4affa0, 0, .27, 0, .175, .012); for (let i = 0; i < 6; i++) b.sph('glow', 0xa6ffd0, Math.cos(i * 2) * .1, .3 + (i % 3) * .045, Math.sin(i * 2) * .1, .012 + (i % 2) * .008); for (let i = 0; i < 3; i++) b.cyl('metal', 0x2a2a30, Math.cos(i * 2.1) * .15, 0, Math.sin(i * 2.1) * .15, .015, .1); b.solid(0, 0, 0, .44, .32, .44); b.blob(0, 0, .45, .45); b.light(0, .8, 0, 0x4affa0, .9); });
    b.at(W * .38, 0, 180, () => F.wardrobe(b, 1.1, 0x3a2030, 0x4a2a3c)); b.at(W * .64, 0, 180, () => { F.dresser(b, 1.1, 0x4a2a1c); b.loot(-.3, .543, .19, ['tome'], 4); b.loot(.3, .543, .19, ['candle'], 3); b.poster('wizard', 0, 1.1, .01, .42, .62, { frame: 0xd9a93a }); });
    for (let i = 0; i < 9; i++) { const x = 1 + (i * 1.7) % (W - 1.6), z = -.7 - (i * 1.13) % (D - 1.3), y = 1.28 + (i % 3) * .1; b.cyl('paint', 0xfaf3df, x, y, z, .016, .12); b.sph('glow', 0xffc45a, x, y + .145, z, .013, { sy: 1.9 }); } b.light(W * .4, 1.35, -D * .6, 0xffb45a, .9);
  },
  streamer(b, W, D, r, c) {
    F.rug(b, W * .7, -D / 2, 2, 2, 0x1a1530, 0x4a2f8a);
    b.at(W, -D / 2, -90, () => { F.desk(b, 1.8, 0xe9e6f5, 1); F.monitor(b, -.28, .13, .6, 'game', .1); F.monitor(b, .4, .15, .5, 'chat', -.28); b.box('gloss', 0xf2f2f5, -.2, .461, .36, .38, .018, .13); for (let i = 0; i < 12; i++) b.box('glow', i % 2 ? 0xff4f9a : 0x8a5cff, -.365 + i * .03, .476, .36, .022, .006, .1, { r: .002 }); b.torus('glow', 0xfff0fa, .82, 1.1, .2, .17, .018); b.cyl('metal', 0x2a2a30, .82, 0, .18, .012, .92); b.tube('metal', 0x2a2a30, [[-.85, .46, .1], [-.85, .85, .15], [-.45, .8, .35]], .01); b.cyl('metal', 0x2a2a30, -.43, .72, .37, .03, .09); b.box('gloss', 0x111114, -.02, .885, .13, .09, .035, .04); b.sph('glow', 0xff2a2a, .03, .905, .152, .006); F.gamingChair(b, .74, 0x8a5cff); b.anchor('desk', -.1, .7, 'game', { turn: Math.PI }); b.loot(-.78, .46, .34, ['mic'], 4.5); b.loot(.78, .46, .36, ['gpu'], 5); b.light(0, 1, .7, 0xc79aff, 1.3); b.box('glow', 0xff2a3a, 0, 1.38, .015, .42, .16, .02); b.extras.push({ type: 'live', pos: b.world(0, 1.46, .03), yaw: b.yaw(), w: .4, h: .14 }); });
    b.at(W * .76, -D, 0, () => { b.loot(-.52, 1.075, .1, ['play'], 6); b.loot(0, 1.075, .1, ['play'], 6); F.trophyShelf(b, 1.4, 1.05, 0xe9e6f5); F.crates(b, 0x8a7ac0); }); b.at(W * .4, -D, 0, () => { F.sofa(b, 1.3, 0xff4f9a); }); 
    b.at(W * .42, 0, 180, () => F.wardrobe(b, 1.1, 0xe9e6f5, 0xcfc8ea)); b.at(W * .68, 0, 180, () => { F.dresser(b, 1, 0xe9e6f5); b.loot(-.25, .543, .19, ['camera'], 3.5); b.loot(.25, .543, .19, ['laptop'], 3.5); b.poster('game', 0, 1.05, .01, .42, .62, { frame: 0x7a3cff }); });
    for (let i = 0; i < 8; i++) b.box('fabric', i % 2 ? 0x2a2050 : 0x4a2f8a, 1.8 + (i % 4) * .3, 1.0 + (i >> 2) * .3, -D + .03, .27, .27, .05, { r: .02 }); b.at(W - .35, -.05, 180, () => F.curtainBox?.(b)); strip(b, W, D, 0xff4f9a); F.plant(b, W - .3, -.3, 1);
  },
  dj(b, W, D, r, c) {
    F.rug(b, W * .62, -D / 2, 2.3, 2.3, 0x1d1a26, 0x6b2f5c);
    b.at(W, -D / 2, -90, () => { for (const s of [1, -1]) F.speaker(b, s * 1.2, .2, 1.1); b.solid(0, 0, .55, 1.5, .5, .5); b.blob(0, .55, 1.5, .5); b.box('gloss', 0x17171b, 0, 0, .55, 1.5, .47, .48); for (let i = 0; i < 10; i++) b.box('glow', [0xff4f9a, 0xffcf3c, 0x28e0d0][i % 3], -.63 + i * .14, .08, .793, .08, .1 + ((i * 7) % 5) * .055, .004); for (const s of [1, -1]) { b.cyl('metal', 0x2c2c34, s * .38, .47, .55, .17, .025); b.cyl('gloss', 0x0c0c0f, s * .38, .494, .55, .15, .007, { seg: 36 }); b.cyl('gloss', 0xe2447a, s * .38, .5, .55, .045, .004); b.tube('metal', 0xd6dae0, [[s * .38 + .19, .5, .4], [s * .38 + .17, .52, .5], [s * .38 + .1, .505, .57]], .006); } b.box('gloss', 0x2c2c34, 0, .47, .55, .28, .035, .4); for (let i = 0; i < 9; i++) b.cyl('metal', 0xc0c4cc, -.08 + (i % 3) * .08, .505, .44 + Math.floor(i / 3) * .09, .013, .018); b.anchor('desk', 0, 1.1, 'dance', { turn: Math.PI }); b.light(0, 1.2, 1.1, 0xff4f9a, 1.2); });
    b.at(W * .6, -D, 0, () => { b.solid(0, 0, .2, 2, .5, .4); b.box('wood', 0x3a2a35, 0, 0, .2, 2, .48, .38); b.blob(0, .2, 2, .4); for (let i = 0; i < 40; i++) b.box('paint', [0xe2447a, 0xffcf3c, 0x2f8f8a, 0xe9e1cf, 0x2a2a34][(i * 7) % 5], -.93 + i * .047, .07, .3, .03, .33, .3, { r: .002 }); b.loot(-.6, .48, .2, ['synth'], 5); b.loot(0, .48, .2, ['vinyl'], 4.5); b.loot(.6, .48, .2, ['synth'], 5); for (let i = 0; i < 6; i++) b.cyl('gloss', 0x0f0f12, -.75 + i * .3, .95 + (i % 2) * .16, .02, .12, .012, { rx: Math.PI / 2, seg: 30 }), b.cyl('gloss', [0xe2447a, 0xffcf3c, 0x28e0d0][i % 3], -.75 + i * .3, 1.03 + (i % 2) * .16, .028, .04, .01, { rx: Math.PI / 2 }); });
    b.at(W * .4, 0, 180, () => F.wardrobe(b, 1.1, 0x3a2a35)); b.at(W * .66, 0, 180, () => F.crates(b, 0x55424f)); b.at(W * .86, 0, 180, () => { F.dresser(b, .9, 0x3a2a35); b.loot(-.22, .543, .19, ['mic'], 3.5); b.loot(.22, .543, .19, ['trophy'], 4); b.poster('music', 0, 1.05, .01, .42, .62, { frame: 0x111114 }); });
    b.at(1.75, -D, 0, () => guitar(b)); b.cyl('metal', 0x888890, W * .55, 1.5, -D / 2, .006, .25); b.add(new THREE.IcosahedronGeometry(.13, 2), 'metal', 0xeef2ff, W * .55, 1.42, -D / 2); b.extras.push({ type: 'disco', pos: b.world(W * .55, 1.42, -D / 2) }); strip(b, W, D, 0x28e0d0);
  },
  guard(b, W, D, r, c) {
    b.at(W, -D / 2, -90, () => { F.desk(b, 1.8, 0x23272b, 1); for (let i = 0; i < 6; i++) { const x = -.6 + (i % 3) * .6; b.box('gloss', 0x101014, x, .62 + (i > 2 ? .38 : 0), .06, .57, .35, .05, { r: .006 }); b.extras.push({ type: i % 2 ? 'cam' : 'cam2', pos: b.world(x, .795 + (i > 2 ? .38 : 0), .087), yaw: b.yaw(), w: .54, h: .32 }); } b.box('gloss', 0x15181b, 0, .461, .34, .5, .018, .14); F.gamingChair(b, .74, 0xe9c62c); b.anchor('desk', 0, .7, 'game', { turn: Math.PI }); b.loot(-.65, .46, .34, ['files'], 4); b.loot(.65, .46, .34, ['files'], 4); b.light(0, 1, .7, 0x7fffb0, .9); });
    b.at(W * .72, -D, 0, () => { b.solid(0, 0, .3, 1.05, 1, .56); b.blob(0, .3, 1.05, .56); b.box('metal', 0x4a5056, 0, 0, .28, 1.05, 1, .54, { r: .03 }); b.box('metal', 0x5d646b, 0, .08, .56, .85, .84, .04, { r: .02 }); b.torus('metal', 0xd6dae0, .15, .5, .6, .11, .012); for (let i = 0; i < 3; i++) b.cyl('metal', 0xd6dae0, .15, .5 - .011, .6, .009, .22, { rz: i * 1.047 + .001 }); b.box('gloss', 0x111114, -.22, .45, .582, .14, .2, .01); b.box('glow', 0x4aff7a, -.22, .6, .589, .1, .03, .002); b.loot(-.28, 1, .3, ['goldbar'], 5.5); b.loot(.25, 1, .3, ['gem'], 7); });
    b.at(W * .4, -D, 0, () => { b.solid(0, 0, .25, 1.3, 1.5, .5); b.blob(0, .25, 1.3, .5); for (const s of [1, -1]) { b.box('metal', 0x23272b, s * .33, 0, .25, .62, 1.5, .5); for (let i = 0; i < 9; i++) { b.box('gloss', 0x15181b, s * .33, .08 + i * .155, .5, .54, .12, .012); for (let k = 0; k < 5; k++) b.sph('glow', [0x4aff7a, 0xffb23a, 0x4aff7a, 0x4ab0ff][(i * 3 + k) % 4], s * .33 - .2 + k * .05, .14 + i * .155, .51, .006, { seg: 6 }); } } });
    b.at(W * .4, 0, 180, () => F.wardrobe(b, 1.1, 0x3d4247, 0x4a5056)); b.at(W * .68, 0, 180, () => { F.dresser(b, 1.1, 0x3d4247); b.loot(-.3, .543, .19, ['goldbar'], 5); b.loot(.3, .543, .19, ['gem'], 6); b.poster('secure', -.2, 1.1, .01, .42, .62, { frame: 0x111114 }); b.poster('wanted', .3, 1.1, .01, .42, .62, { frame: 0x111114 }); }); b.at(W - .55, 0, 180, () => F.crates(b, 0x55606a));
    b.at(0, 0, 0, () => { b.extras.push({ type: 'laser', a: b.world(1.6, .62, -.1), b: b.world(1.6, .62, -D + .1) }, { type: 'laser', a: b.world(2.6, .1, -.6), b: b.world(2.6, .1, -D + .6) }); }); strip(b, W, D, 0xff3b2b);
  },
  den(b, W, D, r, c) { ROOM.living(b, W, D, r, { ...c, accent: 0xb3202c }); },
  cabin(b, W, D, r, c) {
    F.rug(b, 3, -2.4, 2.6, 1.7, 0xb3452c, 0xe9d9b8); b.at(4.9, -D, 0, () => F.bed(b, 1.1, 0x7a4a2c, 0xf2ece0, 0x3f6b4a)); b.at(1.2, -D, 0, () => { F.shelf(b, 1, 1.4, 0x7a4a2c); }); b.at(3, -D, 0, () => { b.box('brick', 0x9a6a55, 0, 0, .2, 1.1, .8, .4); b.box('brick', 0x9a6a55, 0, .8, .15, .7, H - .8, .3); b.box('matte', 0x0c0806, 0, .08, .37, .6, .45, .08); b.box('glow', 0xff8a2a, 0, .1, .39, .4, .16, .05, { r: .04 }); b.box('wood', 0x5a3322, 0, .78, .22, 1.25, .05, .46); b.solid(0, 0, .2, 1.1, 1.7, .4); b.light(0, .6, .9, 0xff8a3c, 1.6); }); b.at(0, -2, 90, () => F.sofa(b, 1.5, 0x3f6b4a)); b.at(W, -2.4, -90, () => { F.dresser(b, 1, 0x7a4a2c); F.lamp(b, .2, .54, .18); }); F.plant(b, W - .3, -.3, 1.1); b.at(3, -2.4, 0, () => F.coffee(b, .8, .5, 0x7a4a2c));
  },
};
function strip(b, W, D, c) { b.box('glow', c, W / 2, H - .03, -.02, W - .04, .012, .012, { r: .002 }); b.box('glow', c, W / 2, H - .03, -D + .02, W - .04, .012, .012, { r: .002 }); b.box('glow', c, W - .02, H - .03, -D / 2, .012, .012, D - .04, { r: .002 }); b.light(W * .4, 1.4, -D * .3, c, .55); }
function suit(b, c, c2) { b.solid(0, 0, .25, .5, 1.45, .46); b.blob(0, .25, .5, .46); b.box('gloss', 0x15151a, 0, 0, .25, .5, .1, .46); b.box('glass', 0xffffff, 0, .1, .25, .46, 1.3, .42); b.box('gloss', 0x15151a, 0, 1.4, .25, .5, .05, .46); b.box('glow', 0xfff3d0, 0, 1.395, .25, .3, .006, .3); b.box('fabric', c, 0, .55, .24, .19, .26, .11, { r: .05 }); b.box('fabric', c, 0, .42, .24, .16, .14, .1, { r: .04 }); for (const s of [1, -1]) { b.cyl('fabric', c, s * .05, .12, .24, .03, .33, { r2: .045 }); b.box('fabric', c2, s * .05, .1, .26, .06, .09, .12, { r: .025 }); b.cyl('fabric', c, s * .135, .5, .24, .024, .28, { r2: .034 }); b.sph('fabric', c2, s * .135, .5, .24, .032); b.cyl('fabric', c, s * .045, .95, .24, .03, .1, { r2: .004 }); } b.sph('gloss', c, 0, .92, .24, .078, { sy: 1.1 }); b.box('gloss', c2, 0, .885, .3, .1, .05, .03, { r: .012 }); b.box('gold', c2, 0, .66, .3, .07, .06, .012, { r: .02 }); }
function guitar(b) { b.at(0, .12, 0, () => { b.sph('gloss', 0xe2447a, 0, .2, 0, .14, { sz: .22, sy: .9 }); b.sph('gloss', 0xe2447a, 0, .36, 0, .105, { sz: .28 }); b.box('wood', 0x5a3322, 0, .36, .02, .045, .55, .025); b.box('gloss', 0x17171b, 0, .9, .015, .07, .11, .022); b.box('metal', 0xd6dae0, 0, .16, .032, .08, .018, .012); for (let i = 0; i < 4; i++) b.box('metal', 0xe6eaf0, -.014 + i * .009, .17, .036, .0015, .75, .0015, { r: .0005 }); }); }

/* ---------- live screens ---------- */
const screens = {}; let scrT = 0;
export const chatLog = { lines: ['hi chat', 'LETS GOOO', 'first time here', 'W stream', 'gg', 'clip that'], panic: 0 };
const USERS = ['foxfan22', 'den_dweller', 'vixen_vi', 'tailspin', 'nightowl', 'kitsu', 'berry_thief', 'paws4real'], CHAT = ['LMAO', 'W', 'gg', 'nice shot', 'love the setup', 'POG', 'play the horror one', 'one more game!!', 'what mic is that', 'hi from Foxford'], PANIC = ['BEHIND YOU', 'BRO TURN AROUND', 'THERE IS SOMEONE IN YOUR ROOM', 'ROBBER!!!', 'not a bit, LOOK', 'he is taking your stuff', 'CALL THE COPS', 'WHO IS THAT'];
const draw = {
  game(g, w, h, t) { g.fillStyle = '#122046'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { g.fillStyle = ['#1d3468', '#28508a', '#3a78a8', '#52a08a'][i]; for (let x = -1; x < 8; x++) { const X = (x * 44 - (t * (12 + i * 14)) % 44); g.fillRect(X, h * .45 + i * 14 + ((x + 9) * 37 % 23), 40, h); } } const y = h * .62 - Math.abs(Math.sin(t * 4)) * 30; g.fillStyle = '#ff8a3c'; g.fillRect(70, y, 18, 18); g.fillRect(66, y - 6, 7, 8); g.fillRect(85, y - 6, 7, 8); g.fillStyle = '#ffe14a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(256 - (t * 60 + i * 60) % 280, 60 + i * 9, 5, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.font = 'bold 13px monospace'; g.fillText('SCORE ' + (Math.floor(t * 73) % 99999), 8, 16); g.fillStyle = '#e2352b'; g.fillRect(8, 22, 60 + Math.sin(t) * 20, 6); },
  movie(g, w, h, t) { const s = Math.floor(t / 4) % 3; const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, ['#1a2a5a', '#5a1a2a', '#2a1a4a'][s]); k.addColorStop(1, ['#f0905a', '#ffc25a', '#5ab0ff'][s]); g.fillStyle = k; g.fillRect(0, 0, w, h); g.fillStyle = '#0b0d18'; for (let i = 0; i < 10; i++) g.fillRect(i * 27, h - 30 - (i * 53 % 40), 24, 90); g.save(); g.translate(60 + (t % 4) * 40, 60 + Math.sin(t * 3) * 10); g.rotate(-.2); g.fillStyle = '#c0202c'; g.beginPath(); g.moveTo(-34, 6 + Math.sin(t * 20) * 4); g.lineTo(0, -8); g.lineTo(0, 10); g.fill(); g.fillStyle = '#22357c'; g.fillRect(-4, -8, 34, 13); g.fillStyle = '#e0702a'; g.beginPath(); g.arc(35, -3, 8, 0, 7); g.fill(); g.restore(); if (Math.sin(t * 5) > .8) { g.fillStyle = 'rgba(255,240,180,.8)'; g.beginPath(); g.arc(190, 70, 24, 0, 7); g.fill(); } g.fillStyle = '#000'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10); },
  chat(g, w, h, t) { g.fillStyle = chatLog.panic > 0 && Math.sin(t * 14) > 0 ? '#5a0f1c' : '#14121f'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a5cff'; g.fillRect(0, 0, w, 18); g.fillStyle = '#fff'; g.font = 'bold 11px sans-serif'; g.fillText('STREAM CHAT   40,212 watching', 6, 13); chatLog.lines.slice(-7).forEach((l, i) => { g.fillStyle = ['#ff8ab8', '#7fe0d0', '#ffd23c', '#8ab4ff'][l.length % 4]; g.font = 'bold 13px sans-serif'; const u = USERS[l.length * 3 % 8] + ':'; g.fillText(u, 6, 36 + i * 17); g.fillStyle = '#fff'; g.fillText(l, 12 + g.measureText(u).width, 36 + i * 17); }); },
  live(g, w, h, t) { g.fillStyle = '#c0142a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '900 78px "Arial Black",sans-serif'; g.textAlign = 'center'; g.fillText(Math.sin(t * 3) > -.6 ? 'ON AIR' : '', w / 2, h * .7, w - 20); g.textAlign = 'left'; },
  cam(g, w, h, t) { g.fillStyle = '#0c1a12'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3aa060'; g.lineWidth = 2; g.strokeRect(90, 45, 80, 45); for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x ? 170 : 90, y ? 90 : 45); g.stroke(); } g.fillStyle = 'rgba(120,255,160,.15)'; g.fillRect(0, (t * 60) % h, w, 6); g.fillStyle = '#7fffb0'; g.font = '12px monospace'; g.fillText('CAM 1 HALL', 8, 16); if (t % 1 < .5) { g.fillStyle = '#ff3b2b'; g.beginPath(); g.arc(w - 14, 12, 5, 0, 7); g.fill(); } },
  cam2(g, w, h, t) { g.fillStyle = '#0c1a12'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d4a30'; g.fillRect(0, 90, w, 60); g.fillStyle = '#2a7a4a'; g.fillRect(50, 40, 90, 60); g.beginPath(); g.moveTo(40, 42); g.lineTo(95, 12); g.lineTo(150, 42); g.fill(); g.fillStyle = 'rgba(120,255,160,.15)'; g.fillRect(0, (t * 60 + 40) % h, w, 6); g.fillStyle = '#7fffb0'; g.font = '12px monospace'; g.fillText('CAM 2 YARD', 8, 16); },
};
function screenMat(type) { if (!screens[type]) { const t = makeCanvasTexture(256, 144, () => {}); screens[type] = { t, m: new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) }; t.redraw((g, w, h) => draw[type](g, w, h, 0)); } return screens[type].m; }
export function tickScreens(dt, active) {
  scrT += dt; chatLog.panic -= dt; if (!active) return; const n = Math.floor(scrT * 9); if (n === tickScreens.n) return; tickScreens.n = n;
  if (n % (chatLog.panic > 0 ? 3 : 14) === 0) { const L = chatLog.panic > 0 ? PANIC : CHAT; chatLog.lines.push(L[Math.floor(Math.random() * L.length)]); if (chatLog.lines.length > 20) chatLog.lines.shift(); }
  for (const k in screens) screens[k].t.redraw((g, w, h) => draw[k](g, w, h, scrT));
}

/* ---------- the shell ---------- */
export class House {
  constructor(idx, who, wx, wz, rot, num) {
    this.idx = idx; this.who = who; this.L = LAYOUT[who.layout]; this.group = new THREE.Group(); this.inner = new THREE.Group(); this.group.add(this.inner);
    const e = new Builder(), b = new Builder(), L = this.L, r = this.r = rng(idx * 97 + 5); this.doors = []; this.rooms = [];
    const pal = [[0x9c4a3c, 0xe6cfa8], [0x3f6b5a, 0xe9dcc0], [0x3c5078, 0xd7dfee], [0x7a2f3a, 0xf0d9a0]][idx % 4];
    this.c = { accent: pal[0], accent2: pal[1], rug: [0xd9c7a4, 0x8fa3a0, 0x55648a, 0xd7b06a][idx % 4], wood: [0x7a4a2c, 0x5a3a28, 0x8f6238, 0x4a3022][(idx * 3) % 4], frame: 0x2a1c14, sofa: [0xa3524a, 0x4f7a6a, 0x55648a, 0x8a3a44, 0x6b4f80, 0x7f78a8, 0xc06a4a, 0x59636b][idx % 8], sofa2: [0xd9b87a, 0xc9a07a, 0x7f8fb0, 0x3c5078][idx % 4], curtain: [0xd9a0a8, 0x8fb39a, 0x55648a, 0xb3202c, 0x6d1220, 0xb09af0, 0xe2447a, 0x3d4247][idx % 8], cabinet: [0xe9dcc8, 0x4f7a6a, 0x3f4a66, 0xa33434, 0x5d4a6e, 0xe9e6f5, 0xd8803f, 0x3d4247][idx % 8], posters: { hero: ['hero', 'hero2', 'cinema'], wizard: ['wizard', 'portrait', 'wizard2'], gamer: ['game', 'game2', 'abstract'], streamer: ['game2', 'abstract', 'game'], dj: ['music', 'abstract', 'music'], guard: ['secure', 'wanted', 'land2'], chef: ['food', 'land', 'food'] }[who.room] || ['land', 'portrait', 'land2'] };
    const place = (B, fn) => B.at(wx, wz, rot, fn);
    place(e, () => this.shell(e, num)); place(b, () => this.interior(b));
    e.build(this.group); b.build(this.inner);
    this.hides = b.hides; this.loots = b.loots; this.anchors = b.anchors; this.lights = [...b.lights, ...e.lights]; this.boxes = [...e.boxes, ...b.boxes]; this.lasers = []; this.disco = null;
    place(e, () => { for (const o of L.open) if (['door', 'front', 'back'].includes(o[4])) this.door(e, o); this.at0 = e.world(0, 0, 0); this.porch = e.world(L === LAYOUT.C ? -1.6 : 0, 0, .7); this.yardGate = e.world(0, 0, 5.4); const q = [e.world(L.x0, 0, 0), e.world(L.x1, 0, -L.d)], y = [e.world(-8.6, 0, 4.4), e.world(8.6, 0, -L.d - 3.2)]; const bb = (a, b) => ({ x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) }); this.box = bb(...q); this.lot = bb(...y); for (const R of L.rooms) this.rooms.push({ type: R[0] === 'special' ? who.room : R[0], special: R[0] === 'special', ...bb(e.world(R[1], 0, R[3]), e.world(R[2], 0, R[4])) }); });
    this.boxes.push(...this.doors.map(d => d.box));
    for (const x of b.extras) {
      if (x.type === 'laser') { const len = x.a.distanceTo(x.b), m = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, len, 6), new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false, transparent: true, opacity: .85 })); m.position.copy(x.a).add(x.b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), x.b.clone().sub(x.a).normalize()); this.inner.add(m); this.lasers.push(x); }
      else if (x.type === 'disco') { this.disco = []; for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(.06, 10), new THREE.MeshBasicMaterial({ color: [0xff4f9a, 0xffcf3c, 0x28e0d0, 0xffffff][i % 4], transparent: true, opacity: .5, depthWrite: false })); m.rotation.x = -Math.PI / 2; this.inner.add(m); this.disco.push({ m, a: i * 2.4, r: .3 + i * .09, c: x.pos }); } }
      else { const m = new THREE.Mesh(new THREE.PlaneGeometry(x.w, x.h), screenMat(x.type)); m.position.copy(x.pos); m.rotation.y = x.yaw; this.inner.add(m); }
    }
    // warm window light seen from the street while the interior is not drawn
    this.far = new THREE.Group(); this.group.add(this.far); const fb = new Builder(); place(fb, () => { for (const [ax, c, at, w, k] of L.open) if (k === 'win') fb.box('glow', (idx + Math.round(at)) % 3 ? 0xd98f45 : 0x5a4632, ax === 'x' ? c * .985 : at, .62 + FLOOR, ax === 'x' ? at : c + (c ? .1 : -.1), ax === 'x' ? .02 : w, .75, ax === 'x' ? w : .02, { r: .002 }); }); fb.build(this.far, false);
  }
  wall(b, s, len, openings, mat, color, t, solid, ext) {
    // runs along local +x, visible face towards +z
    const seg = (a, z, y0, y1) => { if (z - a < .01 || y1 - y0 < .01) return; b.box(mat, color, (a + z) / 2, y0, t / 2, z - a, y1 - y0, t, { r: .001 }); if (solid) b.solid((a + z) / 2, y0, 0, z - a, y1 - y0, .12, true); if (!ext && y0 < .01) { b.box('paint', this.who.trim, (a + z) / 2, 0, t + .008, z - a, .09, .016, { r: .005 }); } };
    let x = 0; const O = openings.sort((a, c) => a.s - c.s), top = ext ? H + .1 : H;
    for (const o of O) { const y0 = o.k === 'win' ? .6 : 0, y1 = o.k === 'win' ? 1.38 : o.k === 'arch' ? 1.45 : DOOR_H; seg(x, o.s - o.w / 2, 0, top); seg(o.s - o.w / 2, o.s + o.w / 2, 0, y0); seg(o.s - o.w / 2, o.s + o.w / 2, y1, top); x = o.s + o.w / 2;
      const tr = this.who.trim, q = .05; for (const g of [1, -1]) b.box('paint', tr, o.s + g * (o.w / 2 + q / 2 - .005), y0 - (y0 ? q : 0), t / 2 + .012, q, y1 - y0 + q * (y0 ? 2 : 1), t + .025, { r: .008 }); b.box('paint', tr, o.s, y1, t / 2 + .012, o.w, q, t + .025, { r: .008 });
      if (o.k === 'win') { b.box('paint', tr, o.s, y0 - q, t / 2 + .03, o.w + .14, q, t + .07, { r: .01 }); if (ext) { b.box('glass', 0xffffff, o.s, y0, 0, o.w, y1 - y0, .01, { r: .001 }); b.box('paint', tr, o.s, y0, .01, .03, y1 - y0, .03, { r: .005 }); b.box('paint', tr, o.s, (y0 + y1) / 2 - .015, .01, o.w, .03, .03, { r: .005 }); b.solid(o.s, y0, 0, o.w, y1 - y0, .08, false); for (const g of [1, -1]) { b.box('paint', this.who.roof, o.s + g * (o.w / 2 + .19), y0 - .02, t + .012, .24, y1 - y0 + .04, .025, { r: .006 }); for (let i = 0; i < 7; i++) b.box('paint', this.who.roof, o.s + g * (o.w / 2 + .19), y0 + .05 + i * .1, t + .026, .18, .07, .014, { r: .005, rx: .3 }); } } } }
    seg(x, len, 0, top); if (!ext) b.box('paint', this.who.trim, len / 2, H - .05, t + .008, len, .05, .016, { r: .005 });
  }
  sides(rx0, rx1, z0, z1, out) {
    const on = (ax, c, f) => this.L.open.filter(o => o[0] === ax && Math.abs(o[1] - c) < .01 && (ax === 'z' ? o[2] > rx0 && o[2] < rx1 : o[2] < z0 && o[2] > z1)).map(o => ({ s: f(o[2]), w: o[3], k: o[4] })), W = rx1 - rx0, D = z0 - z1;
    return out ? [[rx1, z1, 180, W, on('z', z1, v => rx1 - v)], [rx0, z0, 0, W, on('z', z0, v => v - rx0)], [rx0, z1, -90, D, on('x', rx0, v => v - z1)], [rx1, z0, 90, D, on('x', rx1, v => z0 - v)]]
      : [[rx0, z1, 0, W, on('z', z1, v => v - rx0)], [rx1, z0, 180, W, on('z', z0, v => rx1 - v)], [rx0, z0, 90, D, on('x', rx0, v => z0 - v)], [rx1, z1, -90, D, on('x', rx1, v => v - z1)]];
  }
  shell(b, num) {
    const { x0, x1, d } = this.L, W = x1 - x0, w = this.who, cx = (x0 + x1) / 2, fx = this.L === LAYOUT.C ? -1.6 : 0;
    b.box('brick', 0x8a8078, cx, -.2, -d / 2, W + .2, .22, d + .2, { r: .01 }); b.solid(cx, -.3, -d / 2, W + .1, .3 + FLOOR, d + .1, false);
    for (const [x, z, rot, len, o] of this.sides(x0, x1, 0, -d, 1)) b.at(x, z, rot, () => { this.wall(b, 0, len, o, w.mat, w.siding, .07, 0, 1); b.box('brick', 0x8a7a70, len / 2, -.04, .045, len + .1, .09, .1, { r: .006 }); }, FLOOR);
    for (const x of [x0, x1]) for (const z of [0, -d]) b.box('paint', w.trim, x, 0, z, .17, H + .15, .17, { r: .01 });
    // roof
    const half = d / 2 + .42, rise = d * .27, ang = Math.atan2(rise, half), len = Math.hypot(half, rise), y = H + FLOOR + .1;
    b.box('paint', 0xd8d2c6, cx, H + FLOOR, -d / 2, W + .1, .1, d + .1, { r: .01 }); b.solid(cx, H + FLOOR, -d / 2, W, .2, d, true);
    for (const s of [1, -1]) { b.box('shingle', w.roof, cx, y + rise / 2 - .05, -d / 2 + s * half / 2, W + .75, .1, len + .06, { rx: s * ang, r: .02 }); b.box('paint', w.trim, cx, y - .13, -d / 2 + s * (half + .01), W + .78, .14, .05, { r: .01 }); b.cyl('metal', 0xd8dce0, cx, y - .06, -d / 2 + s * (half + .06), .045, W + .8, { rz: Math.PI / 2 }); }
    b.box('shingle', w.roof, cx, y + rise - .02, -d / 2, W + .77, .09, .2, { r: .03 });
    for (const s of [1, -1]) b.at(s > 0 ? x1 : x0, -d / 2, 90, () => { b.tri(w.mat, w.siding, [[-half + .3, y - .1], [half - .3, y - .1], [0, y + rise - .08]], s > 0 ? -.03 : -.05, .08); b.cyl('paint', w.trim, 0, y + rise * .3, s * .05, .26, .05, { rx: Math.PI / 2 }); b.cyl('glow', 0x8a6a3a, 0, y + rise * .3 + .05, s * .06, .21, .05, { rx: Math.PI / 2 }); for (const k of [1, -1]) b.box('paint', w.trim, k * half / 2, y + rise / 2 - .1, s * .36, len + .05, .13, .04, { rz: -k * ang, r: .01 }); });
    b.box('brick', 0x9a5f4a, x0 + W * .22, y + rise * .3, -d * .62, .55, rise * 1.05, .5); b.box('paint', 0x6a6a6a, x0 + W * .22, y + rise * 1.33, -d * .62, .64, .07, .59); b.cyl('paint', 0xb0603f, x0 + W * .22, y + rise * 1.35, -d * .62, .1, .2);
    // porch
    b.box('plank', 0x9a8468, fx, 0, .62, 2.4, FLOOR, 1.2, { r: .01 }); b.solid(fx, -.2, .62, 2.4, .2 + FLOOR, 1.2, false); b.box('paint', 0xb8b0a4, fx, 0, 1.36, 1.3, .028, .34);
    for (const s of [1, -1]) { b.box('paint', w.trim, fx + s * 1.08, FLOOR, 1.1, .16, .12, .16); b.cyl('paint', w.trim, fx + s * 1.08, FLOOR, 1.1, .05, 1.52, { r2: .042 }); b.box('paint', w.trim, fx + s * 1.08, 1.5, 1.1, .15, .07, .15); b.solid(fx + s * 1.08, 0, 1.1, .13, 1.6, .13, false); b.box('shingle', w.roof, fx + s * .68, 1.84, .56, 1.52, .07, 1.45, { rz: -s * .42, r: .015 }); }
    b.box('paint', w.trim, fx, 1.55, 1.1, 2.4, .09, .1); b.at(fx, 0, 0, () => b.tri(w.mat, w.siding, [[-1.2, 1.62], [1.2, 1.62], [0, 2.14]], 1.12, .05));
    b.sph('glow', 0xffe0a8, fx, 1.47, .6, .07); b.light(fx, 1.3, .9, 0xffc07a, 1.1); F.rug(b, fx, .42, .7, .4, 0x6b5236, 0x8a6d49); const mt = this.numTex(num); const pm = new THREE.Mesh(new THREE.PlaneGeometry(.26, .16), new THREE.MeshStandardMaterial({ map: mt })); const p = b.world(fx + .72, 1.12, .09); pm.position.copy(p); pm.rotation.y = b.yaw(); this.group.add(pm);
    b.at(fx - .82, .16, 0, () => { b.lathe('gloss', 0x7a8a90, 0, FLOOR, 0, [[0, 0], [.09, 0], [.13, .2], [.11, .2], [0, .17]]); for (let i = 0; i < 9; i++) b.sph('leaf', i % 3 ? 0x4f9150 : 0xe07a9a, Math.cos(i * 2.4) * .08, .29 + (i % 3) * .05, Math.sin(i * 2.4) * .08, .05, { seg: 7 }); });
    // garden: path, hedges, flowers, mailbox, fence
    for (let i = 0; i < 6; i++) b.box('paint', [0xa9a399, 0x9b958b][i % 2], fx + Math.sin(i * 1.7) * .05, -.035, 1.85 + i * .54, .85, .05, .44, { r: .02 });
    const R = rng(num * 7); for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const x = s * (1.75 + i * (W / 2 - 1.9) / 3.2) + cx; b.add(new THREE.IcosahedronGeometry(.34, 2), 'leaf', [0x2f5a36, 0x37683e][i % 2], x, .24, .46, { sy: .85 + R() * .35, sz: .8, ry: R() * 6 }); b.solid(x, 0, .46, .5, .45, .45, false); for (let k = 0; k < 5; k++) b.sph('gloss', [0xf0c04a, 0xe07a9a, 0xf2f0ea, 0xc05ad0][(i + k) % 4], x + (R() - .5) * .6, .06 + R() * .05, .86 + R() * .16, .032, { seg: 6 }); }
    const fc = 0xe9e4d8, by = -d - 3; const fence = (x, z, rot, n) => b.at(x, z, rot, () => { for (let i = 0; i < n; i++) { b.box('paint', fc, i * .2 + .1, .04, 0, .13, .72, .025, { r: .01 }); b.tri('paint', fc, [[i * .2 + .035, .75], [i * .2 + .165, .75], [i * .2 + .1, .83]], -.012, .024); } for (const y of [.2, .55]) b.box('paint', fc, n * .1, y, -.025, n * .2, .06, .025, { r: .005 }); b.solid(n * .1, 0, 0, n * .2, .85, .08, false); });
    fence(-8.5, by, 0, 85); fence(-8.5, 0, 90, Math.round((d + 3) / .2)); fence(8.5, 0, 90, Math.round((d + 3) / .2));
    b.at(2.1, 4.1, 0, () => { b.cyl('wood', 0x7a5a3c, 0, 0, 0, .03, .55); b.box('metal', w.roof, 0, .55, 0, .17, .11, .3, { r: .05 }); b.box('gloss', 0xc0312b, .095, .6, .05, .012, .1, .02, { r: .003 }); });
    this.decor(b, x0, x1, d);
  }
  numTex(n) { return makeCanvasTexture(128, 80, (g, w, h) => { g.fillStyle = '#1b1c22'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9a93a'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#f5e4b8'; g.font = 'bold 50px Georgia,serif'; g.textAlign = 'center'; g.fillText(n, w / 2, 58); }); }
  decor(b, x0, x1, d) {
    const w = this.who.room, gn = (x, z, c) => b.at(x, z, .3, () => { b.cyl('paint', 0x3f5f8a, 0, 0, 0, .09, .16, { r2: .06 }); b.sph('paint', 0xf0c8a0, 0, .2, 0, .055); b.sph('fabric', 0xffffff, 0, .165, .035, .05); b.cyl('paint', c, 0, .225, 0, .062, .17, { r2: .003 }); });
    if (w === 'granny') { gn(-3.4, 2.4, 0xc0312b); gn(-3, 2.7, 0x3f8a5a); gn(3.5, 2.5, 0xd9a93a); } else if (w === 'chef') { for (let i = 0; i < 8; i++) b.sph('leaf', i % 3 ? 0x5f9a4a : 0xd9523c, 3.2 + (i % 4) * .4, .12, 1.9 + (i >> 2) * .4, .11, { seg: 8 }); b.box('wood', 0x8a6638, 3.8, 0, 2.1, 1.9, .1, 1); }
    else if (w === 'hero') b.at(-3.6, 2.4, 0, () => { b.box('brick', 0xb8b0a4, 0, 0, 0, .7, .3, .7); b.solid(0, 0, 0, .7, .9, .7, false); b.at(0, -.25, 0, () => suit(b, 0xc0c4cc, 0xe8b23a), .3); }); else if (w === 'wizard') b.at(-4, 2.4, 0, () => { b.cyl('metal', 0x33333a, 0, 0, 0, .02, 1.1); b.box('metal', 0x33333a, 0, 1.08, 0, .16, .2, .16); b.box('glow', 0xffc45a, 0, 1.11, 0, .11, .13, .165); b.light(0, 1.2, .3, 0xffb45a, .6); });
    else if (w === 'streamer') { b.at(4, 2.4, 0, () => { b.box('glow', 0x8a5cff, 0, .3, 0, .1, .7, .05); b.box('glow', 0xff4f9a, .16, .3, 0, .1, .45, .05); b.box('gloss', 0x17171b, .08, 0, 0, .6, .3, .3); }); } else if (w === 'dj') { F.speaker(b, 3.4, 2.2, .7); F.speaker(b, 4.2, 2.2, .7); } else if (w === 'guard') for (const x of [-4, 4]) b.at(x, 2.3, 0, () => { b.cyl('metal', 0x33383c, 0, 0, 0, .03, 1.3); b.box('metal', 0x55606a, 0, 1.28, .08, .1, .1, .26, { rx: .3 }); b.sph('glow', 0xff3b2b, 0, 1.3, .215, .015); });
    else if (w === 'gamer') b.at(-3.8, 2.4, 0, () => { for (let i = 0; i < 9; i++) if (i % 2 === 0) b.box('gloss', [0x28e0d0, 0xff4f9a, 0xffe14a][i % 3], (i % 3) * .2 - .2, .05 + Math.floor(i / 3) * .2, 0, .19, .19, .19); });
  }
  interior(b) {
    const who = this.who;
    for (const [type, x0, x1, z0, z1] of this.L.rooms) {
      const t = type === 'special' ? who.room : type, W = x1 - x0, D = z0 - z1, f = FLOORS[t] || FLOORS.living, tint = { hall: who.in, kitchen: 0xe9e2d2, bath: 0xd5e8ea, special: who.in }[type] || who.in;
      b.at((x0 + x1) / 2, (z0 + z1) / 2, 0, () => { b.box(f[0], f[1], 0, 0, 0, W, FLOOR, D, { r: .001 }); b.box('paint', 0xf1ece2, 0, H + FLOOR - .02, 0, W, .03, D, { r: .001 }); });
      b.at(0, 0, 0, () => { for (const [x, z, rot, len, o] of this.sides(x0, x1, z0, z1)) b.at(x, z, rot, () => { const c = new THREE.Color(tint); c.lerp(new THREE.Color(0xf4ead8), type !== 'hall' && type !== 'special' ? .45 : .2); this.wall(b, 0, len, o, 'wall', c, .05, 1); }, FLOOR);
        const go = ROOM[t]; if (x1 > 0 || type === 'hall') b.at(x0, z0, 0, () => go(b, W, D, this.r, this.c), FLOOR); else b.at(x1, z1, 180, () => go(b, W, D, this.r, this.c), FLOOR); });
    }
    if (who.room === 'guard') b.extras.push({ type: 'laser', a: b.world(-1, .62, -4.7), b: b.world(1, .62, -4.7) }, { type: 'laser', a: b.world(-1, .1, -7.2), b: b.world(1, .1, -7.2) });
  }
  door(b, [ax, c, at, w, kind]) {
    const x = ax === 'x' ? c : at, z = ax === 'x' ? at : c, col = kind === 'front' ? this.c.accent : kind === 'back' ? 0x6b7a80 : 0xf0e8da, B = new Builder(); let box, pos, yaw;
    b.at(x, z, ax === 'x' ? 90 : 0, () => { box = b.solid(0, FLOOR, 0, w, DOOR_H, .06, true); this.boxesPop = b.boxes.pop(); pos = b.world(-w / 2, FLOOR, 0); yaw = b.yaw(); });
    B.box('paint', col, w / 2, .008, 0, w - .012, DOOR_H - .012, .045, { r: .006 }); for (const s of [1, -1]) { for (const [y, h] of [[.12, .42], [.68, .52]]) for (const q of [.28, .72]) B.box('paint', col, w * q, y, s * .024, w * .34, h, .012, { r: .008 }); B.cyl('gold', 0xd9a93a, w - .08, .6, s * .035, .01, .05, { rx: Math.PI / 2 }); B.sph('gold', 0xd9a93a, w - .08, .61, s * .065, .026); }
    if (kind === 'front') { B.box('glow', 0xc98a45, w / 2, 1.04, .026, w * .5, .13, .006); B.torus('gold', 0xd9a93a, w / 2, .86, .04, .035, .006); }
    const g = B.build(); g.position.copy(pos); g.rotation.y = yaw; this.group.add(g); const ctr = pos.clone().add(new THREE.Vector3(Math.cos(yaw) * w / 2, .6, -Math.sin(yaw) * w / 2));
    this.doors.push({ g, box, yaw, kind, open: false, k: 0, pos: ctr });
  }
  setDoor(i, open) { const d = this.doors[i]; if (d.open === open) return false; d.open = open; d.box.on = !open; return true; }
  tick(dt, t, dist) {
    this.inner.visible = dist < 24; this.far.visible = !this.inner.visible; this.group.visible = dist < 95;
    if (dist > 30) return; for (const d of this.doors) { const w = d.open ? 1 : 0; if (d.k !== w) { d.k += (w - d.k) * Math.min(1, dt * 8); if (Math.abs(d.k - w) < .005) d.k = w; d.g.rotation.y = d.yaw + d.k * 1.75; } }
    if (this.disco && dist < 14) for (const q of this.disco) { const a = q.a + t * .5; q.m.position.set(q.c.x + Math.cos(a) * q.r, FLOOR + .022, q.c.z + Math.sin(a) * q.r); }
  }
  inside(p, m = 0) { const b = this.box; return p.x > b.x0 - m && p.x < b.x1 + m && p.z > b.z0 - m && p.z < b.z1 + m; }
  onLot(p) { const b = this.lot; return p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1; }
  roomAt(p) { return this.rooms.find(r => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1); }
}
export { suit };
