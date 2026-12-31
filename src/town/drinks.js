// What Clementine's drinks do. Nothing in them is strong, except the giant's
// hot chocolate: a rainbow at your heels, flowers wherever you walk, a bubble
// around you, stars in your hair, and two ways of not being the usual size.
import { css, mix } from '../core/pix.js';

export const DRINKS = ['fizz', 'teeny', 'giant', 'bubbles', 'petals', 'starry', 'mystery'];
const PETALS = [0xff78a8, 0xffd048, 0xb088ff, 0xff9050, 0xffffff, 0x78c8ff], FADE = 460, rand = (a) => (Math.random() - 0.5) * a;
/** How large somebody is supposed to be. */
const size = (fx) => (fx.tiny ? 0.55 : fx.giant ? 1.65 : 1);

/** One of the others, for whoever likes surprises. */
export const surprise = () => DRINKS[Math.floor(Math.random() * (DRINKS.length - 1))];
/** One tick for one player, busy or not. */
export function fizzle(S, R, p) {
  const { fx, tick } = p, want = size(fx), d = want - p.girth; p.girth = Math.abs(d) < 0.02 ? want : p.girth + d * 0.09 + Math.sin(tick * 0.7) * 0.02;
  const { x, y, z } = p, ox = p.was?.[0] ?? x, oy = p.was?.[1] ?? y, vx = x - ox, vy = y - oy, v = Math.hypot(vx, vy); p.was = [x, y];
  if (p.hidden || p.going || v > 12) return;
  if (fx.rainbow && v > 0.4 && !(p.ride?.trail === 1 && p.air)) { const a = Math.atan2(vy, vx); R.rays.push({ x: x - vx * 3, y: y - vy * 3, z: z + 4 + Math.abs(Math.cos(a)) * 8, a, len: v + 2, t: 0, low: true }); }
  if (fx.bloom && !p.air) { p.bloom = (p.bloom ?? 0) + v; if (p.bloom > 13) { p.bloom = 0; (R.petals ??= []).push({ x: x + rand(16), y: y - 1 + rand(9), c: PETALS[Math.floor(Math.random() * PETALS.length)], t: 0, big: Math.random() < 0.4 }); if (R.petals.length > 160) R.petals.shift(); } }
  if (fx.stars && tick % 4 === 0) R.sparks.push({ kind: 2, c: [0xffe060, 0xfff4b0, 0xffffff][tick % 3], x: x + rand(30), y: y + 2, z: z + 4 + Math.random() * 30, vx: rand(0.3), vy: 0, vz: 0.35, t: 0, life: 46, spin: tick % 9 });
  if (fx.giant && p.moving && !p.air && !p.ride && !R.inside && Math.floor(p.step) % 2 === 0 && Math.floor(p.step) !== p.stomp) { p.stomp = Math.floor(p.step); R.bits.push(...S.puff(x, y, 6, '#ffffff', 26)); S.sound('stomp'); }
}
/** Flowers do not last on snow. */
export function wither(R) { if (!R.petals?.length) return; for (const q of R.petals) q.t++; R.petals = R.petals.filter((q) => q.t < FADE); }
/** They lie flat on the ground, under everybody's feet. */
export function drawPetals(g, R, seen) {
  for (const q of R.petals ?? []) {
    if (!seen(q.x, q.y, 12)) continue; const k = q.t < 14 ? (q.t / 14) * (1.3 - 0.3 * (q.t / 14)) : 1, r = (q.big ? 4 : 3) * k, m = q.big ? 5 : 4, X = Math.round(q.x), Y = Math.round(q.y); g.globalAlpha = Math.min(1, (FADE - q.t) / 60);
    g.fillStyle = '#2c8848'; g.fillRect(X, Y, 2, 5); g.fillRect(X + 2, Y + 3, 3, 2); g.fillRect(X - 3, Y + 2, 3, 2); const leaf = (c, n) => { g.fillStyle = css(c); for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.fillRect(X + Math.round(i * r) - 2, Y - 3 + Math.round(j * r) - 2, n, n); };
    leaf(mix(q.c, 0x301848, 0.5), m); leaf(q.c, m - 1); g.fillStyle = q.c === 0xffd048 ? '#ffffff' : '#ffd848'; g.fillRect(X - 1, Y - 4, 2, 2);
  }
  g.globalAlpha = 1;
}
/** Round and shiny. x, y: the middle of whoever is inside. */
export function drawBubble(g, x, y, t) {
  const r = 25 + Math.sin(t * 0.09) * 0.8, w = r * (1 + Math.sin(t * 0.07) * 0.02); g.save(); g.fillStyle = 'rgba(190,232,255,0.24)'; g.beginPath(); g.ellipse(x, y, w, r, 0, 0, 7); g.fill();
  g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.strokeStyle = ['#ff98c0', '#ffd890', '#f4ffa8', '#98f0c0', '#90d0ff', '#d0a8ff'][i]; g.globalAlpha = 0.95; g.beginPath(); g.ellipse(x, y, w, r, 0, i * 1.047 + t * 0.012, (i + 1.06) * 1.047 + t * 0.012); g.stroke(); }
  g.globalAlpha = 0.95; g.fillStyle = '#ffffff'; for (const [a, b, m, n] of [[-0.58, -0.62, 7, 3], [-0.72, -0.42, 3, 5], [0.55, 0.6, 4, 2]]) g.fillRect(Math.round(x + a * r), Math.round(y + b * r), m, n); g.restore();
}
