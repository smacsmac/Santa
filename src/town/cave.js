// A secret at the bottom of the farm: small footprints, a way through the trees,
// and a cave with a fire in it that eats plants and then begins to dream. What
// the five who live there have to say is in elves.js.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { glow } from '../core/fx.js';
import { mix } from '../core/pix.js';
import { sprite, spot } from '../stage/draw.js';
import { daylight } from './clock.js';
import { T, SNOW, SPOT, DELL } from './world.js';
import { MURAL, SPRING } from '../art/cave.js';

/** Everything that grows. The fire is not hard to please. */
export const PLANTS = ['shroom', 'moon', 'berry', 'snowdrop', 'bloom', 'cone', 'floss', 'mint', 'holly', 'straw', 'pumpkin', 'cane', 'mintseed', 'strawseed', 'pumpseed', 'seeds'];
export const FIRE = { x: 17 * T, y: 11.7 * T }, SEAT = [20.5 * T, 13 * T - 1];
const ease = (k) => k * k * (3 - 2 * k), far = (p, wide = 1.3) => Math.hypot((p.x - FIRE.x) / wide, p.y - FIRE.y), step6 = (v) => Math.round(v * 6) / 6; // colours are kept ready, so there should not be too many of them
/** hue: 0 as fires are, 1 while it dreams; wish: where that is going. flare: how high it leaps. joy: for how long the five of them cheer. */
export const kindle = () => ({ hue: 0, wish: 0, flare: 0, joy: 0, tosses: [] });
/** Is this player about to throw something into the fire, rather than to eat it? */
export function feeds(p, R) { const id = p.held?.id; if (R.name !== 'cave' || !(PLANTS.includes(id) || id === 'wood') || far(p) > 74) return false; const [a, b] = { d: [0, 1], u: [0, -1], l: [-1, 0], r: [1, 0] }[p.dir], n = Math.hypot(FIRE.x - p.x, FIRE.y - p.y) || 1; return ((FIRE.x - p.x) * a + (FIRE.y - p.y) * b) / n > 0.25; }
/** Does the green button lead into the dream from here? */
export const calls = (S, p, R) => R.name === 'cave' && S.fire.wish > 0 && S.fire.hue > 0.4 && !S.fire.tosses.length && far(p) < 98;
/** from: whose hand it leaves. */
export function toss(S, R, id, from, by) { S.fire.tosses.push({ id, x0: from.x, y0: from.y, x: from.x, y: from.y, z: 18, t: 0, n: 16 + Math.round(Math.hypot(from.x - FIRE.x, from.y - FIRE.y) * 0.14), by }); S.sound('throw'); }

/** One moment in the cave. Returns whoever has just made the fire dream. */
export function tend(S, R) {
  const f = S.fire; let by = null;
  f.hue += Math.sign(f.wish - f.hue) * Math.min(Math.abs(f.wish - f.hue), 0.022); f.flare = Math.max(0, f.flare - 0.011); if (f.joy > 0) f.joy--;
  for (const q of f.tosses) {
    const k = ++q.t / q.n; q.x = q.x0 + (FIRE.x - q.x0) * k; q.y = q.y0 + (FIRE.y - q.y0) * k; q.z = 18 + 14 * k + Math.sin(k * Math.PI) * 34; if (k < 1) continue;
    q.gone = true; const plant = PLANTS.includes(q.id), c = plant ? ['#e8a4ff', '#bc58fc', '#fff4ff', '#8424cc'] : ['#ffc850', '#ff8c28', '#fff8d0'];
    for (let i = 0; i < (plant ? 46 : 18); i++) { const a = Math.random() * 6.28, v = Math.random() * 1.7; R.bits.push({ x: FIRE.x + Math.cos(a) * 10, y: FIRE.y + Math.sin(a) * 4, z: 24 + Math.random() * 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5, vz: 1.6 + Math.random() * 2.6, t: 0, life: 40 + Math.random() * 40, c: c[i % c.length], r: i % 3 ? 2 : 3 }); }
    if (plant) { if (!f.wish) by = q.by ?? S.team[0]; f.wish = 1; f.flare = 1; f.joy = 190; S.sound('surge'); S.sound('star'); S.sound('cheer'); S.shake(2); } else { f.flare = Math.max(f.flare, 0.5); S.sound('crack'); if (q.by) S.hint(q.by, 'THE FIRE SAYS THANK YOU! BUT IT LIKES PLANTS EVEN BETTER.'); }
  }
  f.tosses = f.tosses.filter((q) => !q.gone);
  return by;
}
/** A snowball! It takes more than that. */
export function hiss(S, R, p) { S.sound('splash'); for (let i = 0; i < 16; i++) R.bits.push({ x: FIRE.x + (Math.random() - 0.5) * 30, y: FIRE.y, z: 20 + Math.random() * 20, vx: (Math.random() - 0.5) * 0.8, vy: 0, vz: 1.6 + Math.random() * 1.6, t: 0, life: 40, c: '#dce4f8', r: 3 }); S.fire.flare = Math.max(S.fire.flare, 0.35); if (p) S.hint(p, 'PSSSHHH! THIS FIRE NEVER GOES OUT, NOT EVEN WITH SNOW.'); }

// --- The way there ------------------------------------------------------------------------------------------------------------
const TRACKS = Array.from({ length: 15 }, (_, i) => { const k = i / 14, x = (33.4 + 4.1 * ease(k) + Math.sin(k * 5) * 0.35) * T, y = (39.6 + 7.4 * k) * T; return [x + (i % 2 ? 3 : -3), y]; });
/** Somebody small has been here. */
export function drawTracks(g, R) { if (!R.dell) return; for (const [x, y] of TRACKS) { const a = Math.floor(x / T), b = Math.floor(y / T); if (R.at(a, b) !== SNOW || R.thing(a, b)) continue; g.fillStyle = 'rgba(132,156,212,0.8)'; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 3); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(Math.round(x) - 1, Math.round(y) + 2, 2, 1); } }
/** How far south somebody may look: no further than the trees, until they have found a way through. */
export const depth = (p, R) => (R.dell ? R.dell + (R.h - R.dell) * ease(p.deep ?? 0) : R.h);
/** On the farm: whoever goes south finds out. */
export function explore(S, R, here) {
  if (!R.dell) return;
  for (const p of here) {
    const in2 = p.y > (R.dell - 1.3) * T; p.deep = !p.cam ? Number(in2) : Math.max(0, Math.min(1, (p.deep ?? 0) + (in2 ? 0.016 : -0.03)));
    if (!S.told.has('glade')) {
      if (in2) { S.told.add('glade'); S.told.add('tracks'); S.shout = { text: tr('A SECRET CLEARING'), over: tr('CHRISTMAS TOWN'), t: 0 }; S.sting('found'); S.save(); } else if (!S.told.has('tracks') && S.told.has('met') && !p.busy && Math.hypot(p.x - 36.6 * T, p.y - 43.5 * T) < 84) { S.told.add('tracks'); S.hint(p, 'TINY FOOTPRINTS, STRAIGHT INTO THE TREES! WHO COULD THAT BE?'); }
    }
  }
}

// --- Pictures ----------------------------------------------------------------------------------------------------------------------
const twinkle = (g, x, y, r) => { g.fillStyle = '#ffffff'; g.fillRect(x - r, y, r * 2 + 1, 1); g.fillRect(x, y - r, 1, r * 2 + 1); };
/** A star of the old painting that is alight. */
function spark(g, x, y, r, t) { const a = 0.5 + 0.5 * Math.sin(t); glow(g, x, y, Math.round(r * 4), 0xffd060, 0.5 + 0.3 * a); g.fillStyle = '#ffe890'; for (let i = -r; i <= r; i++) { const k = Math.round((r - Math.abs(i)) * 0.42); g.fillRect(x - k, y + i, k * 2 + 1, 1); g.fillRect(x + i, y - k, 1, k * 2 + 1); } g.fillStyle = '#ffffff'; g.fillRect(x - 1, y - 1, 3, 3); }
export const frameOf = (S) => Math.floor(S.t / 5) % 8;
/** What moves on these things. x, y: the middle of the foot. */
export const CAVEDRESS = {
  blaze(g, S, q, x, y) {
    const { t, fire: f, art } = S, pic = (h) => art.town.blaze[h][frameOf(S)], main = f.hue > 0.5 ? 1 : 0, a = f.hue > 0.98 || f.hue < 0.02 ? 0 : f.hue, k = f.flare;
    if (a) { const p = pic(1); g.globalAlpha = a; sprite(g, p.img, x, y, false, p.x, p.y); g.globalAlpha = 1; }
    if (k > 0.02) { const p = pic(main), h = p.y - 12, wide = 1 + 0.3 * k, tall = 1 + 0.75 * k; g.save(); g.translate(Math.round(x), Math.round(y - 12)); g.scale(wide, tall); g.globalAlpha = Math.min(1, k * 2.5); g.drawImage(p.img, 0, 0, p.img.width, h, -p.x, -h, p.img.width, h); g.restore(); }
    const C = main ? ['#fff4ff', '#e8a4ff', '#bc58fc'] : ['#fff8d0', '#ffc850', '#ff8c28'];
    for (let i = 0; i < 16; i++) { const u = ((t * (0.6 + (i % 4) * 0.13) + i * 37) % 130) / 130, r = u < 0.5 ? 2 : 1; g.globalAlpha = Math.min(1, (1 - u) * 1.6); g.fillStyle = C[i % 3]; g.fillRect(Math.round(x + Math.sin(u * 8 + i * 2.1) * (6 + u * 20) + ((i * 13) % 27) - 13), Math.round(y - 40 - u * (92 + 50 * k)), r, r); } g.globalAlpha = 1;
  },
  mural(g, S) {
    const { t, dream: d } = S; for (const [i, [a, b]] of MURAL.bits.entries()) if (i < d.s.length) spark(g, MURAL.x + a, MURAL.y + b, 5, t * 0.05 + i * 1.3);
    if (d.done) { const x = MURAL.x + MURAL.star[0], y = MURAL.y + MURAL.star[1]; glow(g, x, y, 40, 0xffe080, 0.55 + 0.2 * Math.sin(t * 0.04)); spark(g, x, y, 8, t * 0.06); for (let i = 0; i < 7; i++) { const n = Math.floor((t + i * 19) / 50) * 5 + i, k = (t + i * 19) % 50; if (k < 14) twinkle(g, x - 16 + ((n * 17) % 33), y + 10 + ((n * 23) % 46), k < 7 ? 2 : 1); } }
  },
  spring(g, S) {
    const { t } = S, X = SPRING.x * T, Y = SPRING.y * T; for (let i = 0; i < 5; i++) { const k = ((t * 0.5 + i * 31) % 110) / 110, x = X - 30 + ((i * 37) % 62), y = Y - 10 + ((i * 17) % 22); g.strokeStyle = `rgba(190,222,255,${0.5 * (1 - k)})`; g.beginPath(); g.ellipse(x, y, 2 + k * 12, 1 + k * 4.4, 0, 0, 7); g.stroke(); }
    // A drop from the ceiling, every now and then
    const k = t % 170, x = Math.round(X + 12); if (k < 26) { g.fillStyle = '#c8e4ff'; g.fillRect(x, Math.round(Y - 84 + (k / 26) ** 2 * 84), 1, 4); } else if (k < 60) { const u = (k - 26) / 34; g.strokeStyle = `rgba(230,244,255,${0.9 * (1 - u)})`; g.beginPath(); g.ellipse(x, Y, 1 + u * 16, 1 + u * 6, 0, 0, 7); g.stroke(); }
  },
  crystal(g, S, q, x, y) { const n = (S.t + q.x * 43) % 140; if (n < 14) twinkle(g, Math.round(x - 4 + (q.y % 3) * 4), Math.round(y - 24 - (q.x % 3) * 4), n < 7 ? 2 : 1); },
  glowcap(g, S, q, x, y) { const { t } = S; for (let i = 0; i < 4; i++) { const k = ((t * 0.4 + i * 29 + q.x * 7) % 100) / 100; g.globalAlpha = Math.min(1, k * 5, (1 - k) * 2) * 0.8; g.fillStyle = '#a0f8ff'; g.fillRect(Math.round(x - 12 + i * 8 + Math.sin(k * 6 + i) * 4), Math.round(y - 20 - k * 28), 1, 1); } g.globalAlpha = 1; },
  cave(g, S, q, x, y) {
    const { t } = S, f = 0.6 + 0.25 * Math.sin(t * 0.11) * Math.sin(t * 0.07); glow(g, x, y - 12, 26, 0xc080ff, 0.45 * f);
    for (let i = 0; i < 9; i++) { const k = ((t * 0.28 + i * 20) % 180) / 180; g.fillStyle = `rgba(196,172,244,${0.62 * Math.min(1, k * 6) * (1 - k)})`; g.beginPath(); g.arc(x - 8 + Math.sin(k * 6 + i) * 6 + k * 22, y - 74 - k * 128, 3 + k * 10, 0, 7); g.fill(); } // from far away, this is all there is to see of it
  },
};
/** The same places in the dark; down there it always is. on: a round light somewhere. */
export const CAVELIGHT = {
  blaze(on, k, f, x, y, t, S) { const h = step6(S.fire.hue), a = mix(0xff9848, 0xb060ff, h), b = mix(0xffdc98, 0xeccaff, h), up = S.fire.flare; on(x, y - 14, 170, a, 0.95 * f); on(x, y - 24, 92, b, Math.min(1, 0.8 * f + up)); on(x, y - 110, 110, a, 0.55 * f + 0.45 * up); },
  mural(on, k, f, x, y, t, S) {
    on(MURAL.x, MURAL.y + 6, 110, mix(0xffb070, 0xc890ff, step6(S.fire.hue)), 0.34 * f); MURAL.bits.forEach(([a, b], i) => { if (i < S.dream.s.length) on(MURAL.x + a, MURAL.y + b, 18, 0xffe490, 0.95); }); if (S.dream.done) on(MURAL.x + MURAL.star[0], MURAL.y + MURAL.star[1] + 10, 52, 0xffe490, 0.95);
    for (let i = 0; i < 5; i++) on(508 + i * 26, 114, 26, [0xff8088, 0xffe080, 0x80c8ff, 0x88f090, 0xffb0e0][i], 0.6); // the string of lights over the beds
    on(MURAL.x, 428, 70, daylight(S.time), 0.95); on(MURAL.x, 400, 40, daylight(S.time), 0.5);
  },
  spring(on) { on(SPRING.x * T, SPRING.y * T, 62, 0x5c9cff, 0.72); }, glowcap(on, k, f, x, y) { on(x, y - 14, 38, 0x60e4ff, 0.8); on(x, y - 16, 16, 0xc0fcff, 0.6); }, crystal(on, k, f, x, y) { on(x, y - 18, 34, 0xa894ff, 0.72); }, crystal2(on, k, f, x, y) { on(x, y - 12, 26, 0xa894ff, 0.66); }, cot(on, k, f, x, y) { on(x, y - 8, 34, 0xffb080, 0.3); },
  cave(on, k, f, x, y, t, S) { on(x, y - 14, 46, 0xc080ff, k * f); on(x, y + 8, 64, 0xb070ff, k * 0.7 * f); on(x, y - 96, 66, 0x9a70f4, k * 0.9 * f); on(x + 8, y - 140, 52, 0x9a70f4, k * 0.5 * f); },
};
/** One of the five, on a log. */
export function drawElf(g, S, q, x, y, set, talk) {
  const { t, fire: f } = S, joy = f.joy > 0 && f.joy < 186 - ((q.x * 7 + q.y * 3) % 5) * 5; spot(g, x, y - 1, 26, 0.34);
  sprite(g, joy ? set.joy : talk ? set.talk : (t + q.x * 37 + q.y * 53) % 190 < 7 ? set.blink : set.stand, x + (q.shake ? Math.sin(q.shake) * 2 : 0), y, !!q.flip, set.cx, set.foot);
  if (joy && f.joy > 90) { const k = (186 - f.joy) / 96; g.globalAlpha = Math.min(1, (1 - k) * 3, k * 10); drawText(g, tr(q.who === 'berry' ? 'WOW!' : 'OOOOH!'), x, Math.round(y - 62 - k * 12), { style: 'white' }); g.globalAlpha = 1; }
}
/** Over everybody's heads: what is on its way into the fire. */
export function drawCave(g, S) { for (const q of S.fire.tosses) { g.save(); g.translate(Math.round(q.x), Math.round(q.y - q.z)); g.rotate(q.t * 0.3); g.drawImage(S.art.icons[q.id], -10, -10); g.restore(); } }
/** After the dark has been laid over everything, the fire still shines. */
export function shine(g, S, cx, cy) { const { fire: f, t } = S, c = mix(0xff9840, 0xa850ff, step6(f.hue)), k = 0.92 + 0.08 * Math.sin(t * 0.31) * Math.sin(t * 0.17); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, FIRE.x - cx, FIRE.y - 30 - cy, 110, c, (0.3 + 0.45 * f.flare) * k); glow(g, FIRE.x - cx, FIRE.y - 30 - cy, 44, c, 0.3 * k); g.restore(); }
/** How dark it is between the lights. */
export const gloom = (S) => mix(0x544c86, 0x5c449a, step6(S.fire.hue));
