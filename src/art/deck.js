// Everything on the water as seen from the side: the heroes' boat with its
// glass dome, pirates in dinghies and on ducks, a floating prison, and the
// Captain's ship, bows on.
import { Pix, ramp, mix, noise } from '../core/pix.js';
import { INK, FUR, BRASS, STEEL } from './palette.js';
import { tone } from './kit.js';
import { pen, star, rocket, GOLD, CRIMSON, MINT } from './chibi.js';
import { cycle } from './santa.js';
import { penguinSet } from './foes.js';
import { at } from './waters.js';

const WOOD = ramp([0x2c1810, 0x5c3820, 0x94602f, 0xc48c4c, 0xe8bc7c, 0xfce4b0], 9), PAINT = ramp([0x3c0c24, 0x8c1830, 0xcc3040, 0xf05850, 0xffa890], 8), CREAM = ramp([0x786878, 0xc8b8b0, 0xf4ecdc, 0xffffff], 7);
const PLANK = ramp([0x20101c, 0x482838, 0x74443c, 0xa06c48, 0xd0a064, 0xf0d090], 9), DARK = ramp([0x181428, 0x30283c, 0x504058, 0x786480, 0xa898b0], 7), SAIL = ramp([0x14101e, 0x2c2440, 0x483c60, 0x6c6088], 7), DUCK = ramp([0xa86010, 0xe8a018, 0xffd838, 0xfff088, 0xfffce0], 9);
const LIGHTS = [0xf04048, 0xf8d040, 0x48b860, 0x48a0e8];
/** A fish skeleton: the pirates' coat of arms. */
function bones(q, x, y, k, color = 0xf4f0f8) {
  const { p, M } = q, m = M().ellipse(x - 7 * k, y, 5.4 * k, 4.6 * k).capsule(x - 4 * k, y, 1.1 * k, x + 10 * k, y, 0.9 * k).poly([[x + 9 * k, y], [x + 15 * k, y - 5 * k], [x + 13 * k, y], [x + 15 * k, y + 5 * k]]);
  for (const [d, h] of [[0.5, 4.6], [3.6, 3.8], [6.6, 2.8]]) m.capsule(x + d * k, y - h * k, 0.8 * k, x + (d + 1) * k, y, 0.8 * k).capsule(x + d * k, y + h * k, 0.8 * k, x + (d + 1) * k, y, 0.8 * k);
  p.fill(m, color).fill(M().ellipse(x - 8 * k, y - 0.8 * k, 1.5 * k), 0x181024);
}

// --- The heroes' boat, sailing to the right -------------------------------------------------------------
/** wl: waterline; guard, mate, helm: where three sailors put their feet. */
export const SIDE = { w: 236, h: 116, cx: 118, wl: 84, guard: [50, 48], mate: [100, 58], helm: [142, 56], wheel: [168, 60], tail: [14, 74], bulbs: [[34, 60], [58, 66], [82, 69], [106, 70], [130, 69], [154, 65], [178, 59], [202, 49]] };
const DECK = [[22, 46, 1], [70, 56], [120, 60], [172, 52], [222, 30, 1]];
function sideBack() { // the far wall and the deck
  const q = pen(SIDE.w, SIDE.h, { line: 1 }), { p, S, M, shape, path } = q;
  S(shape([[24, 40, 1], [70, 48], [120, 52], [172, 44], [218, 26, 1], [206, 58], [120, 74], [30, 66, 1]]), WOOD, { R: 7, bias: -0.24, tex: (x, y) => ((y + x * 0.02) % 7 < 1 ? -0.2 : 0) });
  S(M().stroke(path([[24, 40], [70, 48], [120, 52], [172, 44], [218, 26]]), 2.4), CREAM, { R: 3, bias: -0.1 });
  S(M().rect(24, 48, 50, 7), WOOD, { R: 3, bias: 0.16 }); // the step at the stern
  p.path([[24, 51], [74, 51]], 0x8c5c30);
  return p.canvas();
}
function sideHull() {
  const q = pen(SIDE.w, SIDE.h, { line: 2 }), { p, S, M, shape, path } = q;
  rocket(q, [16, 75], [60, 75], 11, { body: MINT, tip: CRIMSON });
  const body = shape([...DECK, [214, 58], [192, 84], [158, 99], [100, 103], [48, 99, 1], [30, 84], [22, 62]]);
  S(body, PAINT, { R: 24, bias: 0.02, tex: (x, y) => ((y - Math.abs(x - 118) * 0.05) % 12 < 1 ? -0.14 : 0) });
  p.fill(M().rect(0, 88, SIDE.w, 30).and(body), (x, y) => mix(p.get(x, y), 0xfff4e4, 0.72)); // white below the waterline
  S(M().stroke(path([[23, 87], [100, 90], [160, 88], [200, 78]]), 1.6), GOLD, { R: 2, w: 0 });
  // The motor sits against the side
  S(M().rect(48, 66, 6, 20), STEEL, { R: 3 }); rocket(q, [12, 75], [46, 75], 10, { body: MINT, tip: CRIMSON });
  S(M().stroke(path(DECK.map(([x, y]) => [x, y])), 3.4), CREAM, { R: 4, bias: 0.04 });
  // Lights, stars and a life ring
  p.path(path([[22, 55], [46, 66], [70, 64], [94, 71], [118, 68], [142, 69], [166, 60], [190, 57], [214, 40]]), 0x183020);
  SIDE.bulbs.forEach(([x, y], i) => S(M().ellipse(x, y, 2.6), tone(LIGHTS[i % 4]), { R: 2, w: 1 }));
  for (const [x, y, r] of [[186, 72, 7], [76, 81, 6]]) star({ ...q, k: 1 }, x, y, r);
  const ring = M().ellipse(130, 82, 9).sub(M().ellipse(130, 82, 4)); S(ring, CREAM, { R: 4, w: 1 }); p.fill(ring, (i, j) => (Math.sin(Math.atan2(j - 82, i - 130) * 4) > 0.2 ? 0xe03848 : -1));
  S(M().ellipse(223, 28, 5), GOLD, { R: 4 }); // a bell on the bow
  return p.canvas();
}
/** The wheel, seen edge on, with one handle after the other coming past. */
const helm = (a) => at(24, 44, (q) => {
  const { M, S } = q;
  S(M().poly([[8, 42], [10, 18], [15, 18], [17, 42]]), WOOD, { R: 3, w: 1 });
  S(M().ellipse(13, 17, 4.6, 14), WOOD, { R: 4, w: 1 }); S(M().ellipse(13, 17, 2, 9), DARK, { R: 2, w: 0 });
  for (let i = 0; i < 3; i++) { const y = 17 + Math.sin(a + (i * Math.PI * 2) / 3) * 16; S(M().ellipse(13 + Math.cos(a + (i * Math.PI * 2) / 3) * 3, y, 2.4), GOLD, { R: 2, w: 1 }); }
}, 1);
export const DOME = { w: 226, h: 128, cx: 113, foot: 122 };
/** A bubble of glass over the crew. */
function dome() {
  const p = new Pix(DOME.w, DOME.h), q = pen(DOME.w, DOME.h), M = q.M, m = M().ellipse(113, 92, 104, 88).and(M().rect(0, 0, DOME.w, 110));
  p.fill(m, 0x9ce4ff, 46).fill(m.clone().sub(M().ellipse(113, 95, 100, 86)), 0xffffff, 190).fill(m.clone().sub(M().ellipse(106, 100, 100, 88)), 0xd0f4ff, 90);
  p.fill(M().stroke(q.path([[30, 66], [44, 40], [70, 21]]), 3.4), 0xffffff, 170).fill(M().stroke(q.path([[84, 14], [100, 10]]), 2.6), 0xffffff, 150).fill(M().stroke(q.path([[190, 60], [198, 78]]), 2), 0xffffff, 110);
  p.fill(M().rect(8, 106, 210, 4), 0xf0b838).fill(M().rect(8, 106, 210, 1), 0xfff088);
  return p.canvas();
}

// --- Pirates -------------------------------------------------------------------------------------------------
export const SKIFF = { w: 128, h: 128, cx: 64, wl: 108, deck: 98 };
/** A dinghy; whoever sits in it is drawn between `back` and `front`. */
function skiff(color, back) {
  return at(SKIFF.w, SKIFF.h, (q) => {
    const { p, S, M, shape, path } = q, C = tone(color, 8);
    if (back) {
      S(M().rect(30, 14, 5, 90), PLANK, { R: 3 });
      const sail = shape([[34, 20, 1], [58, 28], [74, 48], [76, 74, 1], [56, 70], [34, 74, 1]]);
      S(sail, SAIL, { R: 20, bias: 0.08 }); p.fill(sail, (x, y) => (Math.floor((y - 20) / 10) % 2 ? mix(p.get(x, y), color, 0.5) : -1)); bones(q, 53, 50, 1);
      S(M().poly([[30, 14], [8, 19], [30, 25]]), C, { R: 4 });
      S(shape([[12, 88, 1], [64, 94], [116, 84, 1], [100, 104], [24, 104]]), PLANK, { R: 6, bias: -0.26 });
      return;
    }
    S(shape([[8, 90, 1], [64, 98], [122, 84, 1], [112, 108], [94, 121, 1], [28, 121, 1], [14, 108]]), PLANK, { R: 14, bias: 0.05, tex: (x, y) => ((y - 88) % 9 === 0 ? -0.24 : 0) });
    S(M().stroke(path([[8, 90], [64, 98], [122, 84]]), 2.8), C, { R: 3 });
    S(M().ellipse(60, 109, 7), BRASS, { R: 3 }); p.fill(M().ellipse(60, 109, 4.6), 0x1c1428); bones(q, 60, 109, 0.32);
  });
}
/** An inflatable duck in a hurry, front and back halves. */
function floater(back) {
  return at(SKIFF.w, SKIFF.h, (q) => {
    const { p, S, M, shape } = q;
    if (back) { S(M().ellipse(56, 100, 44, 12), DUCK, { R: 8, bias: -0.18 }); return; }
    S(shape([[6, 88, 1], [18, 98], [56, 104], [92, 100], [100, 110], [84, 121], [30, 121], [12, 110]]), DUCK, { R: 13, bias: 0.02 });
    S(shape([[34, 104], [52, 100], [66, 106], [48, 115]]), DUCK, { R: 6, bias: 0.12 });
    S(shape([[82, 104], [86, 86], [84, 74], [94, 64], [108, 66], [113, 78], [106, 90], [102, 108]]), DUCK, { R: 14 });
    S(shape([[109, 74], [123, 78], [122, 83], [108, 85]]), tone(0xf07020), { R: 4 }); p.path([[110, 80], [121, 81]], 0x8c3010);
    p.fill(M().ellipse(102, 75, 3, 3.8), INK).fill(M().ellipse(101, 73.6, 1.2), 0xffffff).fill(M().stroke([[92, 66], [107, 70]], 1.4), INK);
  });
}
/** A raft with a cage. hits: how many times the lock has been struck. */
export const JAIL = { w: 170, h: 160, cx: 85, wl: 138, floor: 130, lock: [120, 88], jailer: [142, 130] };
function jail(back, broken) {
  return at(JAIL.w, JAIL.h, (q) => {
    const { p, S, M, shape } = q;
    if (back) {
      S(M().rect(18, 24, 88, 106), DARK, { R: 10, bias: -0.3 });
      for (let x = 30; x < 104; x += 14) S(M().rect(x, 30, 3, 98), STEEL, { R: 2, bias: -0.3, w: 1 });
      return;
    }
    for (const [i, x] of [16, 48, 80, 112, 144].entries()) { S(M().ellipse(x, 142, 15, 11), PLANK, { R: 9, bias: i % 2 ? -0.05 : 0.04 }); for (const r of [4, 8]) p.fill(M().ellipse(x, 142, r + 1, r * 0.74 + 1).sub(M().ellipse(x, 142, r, r * 0.74)), PLANK[2]); }
    S(M().rect(4, 128, 162, 7), WOOD, { R: 3 });
    // Roof with a snow cap, and what is left of the bars
    S(M().rect(12, 20, 100, 9), STEEL, { R: 4 }); S(shape([[12, 21, 1], [16, 13], [40, 9], [66, 12], [90, 8], [110, 14], [112, 21, 1], [92, 24], [70, 20], [40, 25]]), FUR, { R: 6 });
    if (!broken) for (let i = 0; i < 7; i++) S(M().rect(14 + Math.round(i * 15.4), 28, 4, 102), STEEL, { R: 3, w: 1 }); else for (const x of [14, 106]) S(M().rect(x, 28, 4, 102), STEEL, { R: 3, w: 1 });
    if (broken) { S(M().capsule(30, 28, 2, 38, 52, 2), STEEL, { R: 2, w: 1 }); S(M().capsule(74, 28, 2, 66, 46, 2), STEEL, { R: 2, w: 1 }); }
    S(M().rect(12, 74, 100, 4), STEEL, { R: 3, w: 1, bias: broken ? -9 : 0 });
    if (broken) p.fill(M().rect(19, 73, 86, 7), -1);
  });
}
const lock = (i) => at(40, 44, (q) => {
  const { p, S, M } = q;
  S(M().stroke(q.path([[12, 24], [12, 10], [20, 5], [28, 10], [28, 24]]), 3), STEEL, { R: 3 });
  S(M().rect(6, 20, 28, 21), GOLD, { R: 8 }); p.fill(M().ellipse(20, 29, 3.4).poly([[18, 30], [22, 30], [23.4, 37], [16.6, 37]]), INK);
  for (const c of [[[8, 22], [15, 28], [12, 34], [18, 40]], [[33, 24], [26, 29], [29, 35], [24, 40]], [[14, 20], [19, 26], [26, 23], [31, 30]]].slice(0, i)) p.fill(M().stroke(c, 1.2), 0x5c2808);
});

// --- The Captain's ship, bow first ------------------------------------------------------------------------
/** guns: the mouths of the two cannons; deck: where the Captain stands. */
export const SHIP = { w: 330, h: 320, bow: 296, wl: 268, guns: [[292, 166], [276, 222]], deck: [214, 134] };
function prow(torn) {
  return at(SHIP.w, SHIP.h, (q) => {
    const { p, S, M, shape, path } = q;
    // Masts and sails, blown towards the heroes
    for (const [x, top, w, h, k] of [[72, 6, 104, 116, 2.4], [176, 34, 70, 78, 1.5]]) {
      S(M().rect(x - 5, top, 10, 150 - top), PLANK, { R: 5 });
      const y = top + 12, m = shape([[x - 8, y, 1], [x + w * 0.4, y + 2], [x + w * 0.74, y + h * 0.3], [x + w * 0.8, y + h * 0.7], [x + w * 0.56, y + h, 1], [x + w * 0.2, y + h - 6], [x - 14, y + h, 1], [x + 6, y + h * 0.5]]);
      S(m, SAIL, { R: 30, bias: 0.06 }); p.fill(m, (i, j) => (Math.floor((i - x + 200 + (j - y) * 0.1) / 15) % 2 ? mix(p.get(i, j), 0x7c1c44, 0.5) : -1));
      bones(q, x + w * 0.38, y + h * 0.48, k);
      if (torn) for (const [u, v, r] of [[0.1, 0.24, 10], [0.5, 0.7, 13], [0.6, 0.3, 7]]) p.fill(M().ellipse(x + u * w, y + v * h, r, r * 0.8).and(m), 0x3c3464);
      S(M().capsule(x - 16, y - 1, 3, x + w * 0.5, y - 1, 3), PLANK, { R: 3 });
      S(M().poly([[x - 4, top - 2], [x - 34, top + 5], [x - 4, top + 12]]), CRIMSON, { R: 4 });
    }
    // Bowsprit and figurehead: a very cross fish
    S(M().capsule(250, 150, 5, 326, 116, 3), PLANK, { R: 5 });
    const hull = shape([[-10, 118, 1], [60, 138], [150, 146], [236, 138], [300, 118, 1], [306, 146], [290, 206], [262, 262], [240, 288, 1], [-10, 292, 1]]);
    S(hull, PLANK, { R: 44, bias: 0.03, tex: (x, y) => { const v = y - 0.0009 * (x - 120) ** 2; return ((v % 14) + 14) % 14 < 1.2 ? -0.24 : ((x + (Math.floor(v / 14) % 2) * 26) % 52 < 1 ? -0.14 : (noise(x * 0.04, y * 0.4, 5) - 0.5) * 0.12); } });
    for (const dy of [22, 84]) S(M().stroke(path([[-10, 118 + dy], [60, 138 + dy], [150, 146 + dy], [236, 138 + dy * 0.98], [298 - dy * 0.14, 118 + dy]]), 3), BRASS, { R: 3 });
    S(M().stroke(path([[-10, 118], [60, 138], [150, 146], [236, 138], [302, 116]]), 6), CRIMSON, { R: 6 });
    for (const x of [40, 104, 168]) { S(M().rect(x - 15, 184, 30, 26), CRIMSON, { R: 5 }); S(M().ellipse(x, 197, 4), BRASS, { R: 3 }); }
    S(M().rect(118, 116, 11, 16), BRASS, { R: 4 }); p.rect(120, 119, 7, 9, 0xfff0a0);
    // The bow guns
    for (const [i, [x, y]] of SHIP.guns.entries()) { S(M().ellipse(x - 26, y, 15, 14), DARK, { R: 8 }); S(M().poly([[x - 32, y - 9], [x + 2, y - 11], [x + 2, y + 11], [x - 32, y + 9]]), STEEL, { R: 9, bias: -0.12 }); S(M().ellipse(x + 2, y, 5, 13), BRASS, { R: 4 }); p.fill(M().ellipse(x + 3, y, 3, 9), 0x08060c); if (i) S(M().ellipse(x - 24, y, 4), BRASS, { R: 3 }); }
    for (const [i, x] of [[0, 20], [1, 58], [2, 96], [3, 134], [4, 172], [5, 210]]) if (i < 6) S(M().ellipse(x, 252, 5), BRASS, { R: 3 });
  });
}

export const deckSteps = [
  (a) => { a.side = { back: sideBack(), hull: sideHull(), wheel: cycle(6, (r) => helm(r / 3)), dome: dome() }; },
  (a) => { a.raider = penguinSet('raider', 1.9); a.bluer = penguinSet('bluer', 1.9); a.glider = penguinSet('flyer', 1.8); a.skipper = penguinSet('captain', 2.9); },
  (a) => { a.skiff = { raider: [skiff(0xc82840, true), skiff(0xc82840, false)], bluer: [skiff(0x3868c8, true), skiff(0x3868c8, false)], duck: [floater(true), floater(false)] }; a.jail = [jail(true), jail(false, false), jail(false, true)]; a.lock = [0, 1, 2, 3].map(lock); },
  (a) => { a.prow = [prow(false), prow(true)]; },
];
