// How the middle of town looks when it is alive: strings of light over the
// streets, water in the fountain, flags on the castle, and all of it at night.
import { glow } from '../core/fx.js';
import { sprite } from '../stage/draw.js';
import { T } from './world.js';
import { TOWERS, GLOWS, HOUSES, BAUBLES } from '../art/city.js';
import { SHELF } from '../art/court.js';
import { CAVEDRESS, CAVELIGHT } from './cave.js';
import { MINEDRESS, MINELIGHT } from './mine.js';

const BULBS = ['#ff4850', '#ffd040', '#50b8ff', '#58d868', '#ff90d0'];
/** How far a picture reaches beyond the middle of its foot, sideways and up. */
export const REACH = { castle: [240, 400], house: [110, 210], bigtree: [90, 230], cave: [90, 190], stall: [90, 100], inn: [110, 180], shop: [90, 160], oak: [90, 180], stable: [90, 150], igloo2: [90, 140], pillar: [40, 140], basin: [90, 120] };

/** From lamp to lamp, over everybody's heads. */
export function drawWires(g, S, R, cx, cy, v) {
  const { t } = S;
  for (const [a, b, n] of R.wires) {
    const x0 = a * T, y = b * T - 54, L = n * T; if (x0 > cx + v.w || x0 + L < cx || y > cy + v.h + 10 || y < cy - 30) continue;
    const sag = (i) => y + Math.sin((i / L) * Math.PI) * 15 + Math.sin(t * 0.02 + i * 0.02) * 0.8; g.fillStyle = '#2c3050'; for (let i = 0; i < L; i += 2) g.fillRect(x0 + i, Math.round(sag(i)), 2, 1);
    for (let i = 8, k = 0; i < L - 4; i += 12, k++) { const X = Math.round(x0 + i), Y = Math.round(sag(i)) + 1, on = (Math.floor(t / 34) + k) % 5 !== 0; g.fillStyle = '#1c1430'; g.fillRect(X - 2, Y, 5, 6); g.fillStyle = BULBS[k % 5]; g.globalAlpha = on ? 1 : 0.55; g.fillRect(X - 1, Y + 1, 3, 4); g.globalAlpha = 1; if (on) { g.fillStyle = '#ffffff'; g.fillRect(X - 1, Y + 1, 1, 2); } }
  }
}
/** Notes in the air around the harp, and candles overhead. */
export function drawHall(g, S, R, here) {
  const { t, art } = S, harp = R.things.find((q) => q.who === 'amelie'), many = harp?.solo > 0 ? 7 : 3;
  if (harp) for (let i = 0; i < many; i++) { const k = ((t * 0.6 + i * 41) % 123) / 123, x = Math.round((harp.x + 0.2) * T + Math.sin(k * 7 + i * 2) * 11 + k * 16), y = Math.round((harp.y + 1) * T - 50 - k * 46); g.globalAlpha = Math.min(1, (1 - k) * 2, k * 8); for (const [o, c] of [[1, '#281440'], [0, BULBS[(i * 2 + 1) % 5]]]) { g.fillStyle = c; g.fillRect(x - 2 - o, y - 1 - o, 4 + o * 2, 3 + o * 2); g.fillRect(x + 1 - o, y - 8 - o, 1 + o * 2, 8 + o * 2); if (i % 2) { g.fillRect(x + 1 - o, y - 8 - o, 6 + o * 2, 2 + o * 2); g.fillRect(x + 6 - o, y - 8 - o, 1 + o * 2, 7 + o * 2); g.fillRect(x + 3 - o, y - 2 - o, 4 + o * 2, 3 + o * 2); } else g.fillRect(x + 2 - o, y - 7 - o, 3 + o * 2, 2 + o * 2); } } g.globalAlpha = 1;
  // The bottles catch the light
  for (let i = 0; i < 5; i++) { const n = Math.floor((t + i * 31) / 60) * 7 + i * 13, k = (t + i * 31) % 60; if (k > 16) continue; const x = SHELF.x + ((n * 37) % SHELF.w), y = SHELF.y + ((n * 23) % SHELF.h), r = k < 8 ? 2 : 1; g.fillStyle = '#ffffff'; g.fillRect(x - r, y, r * 2 + 1, 1); g.fillRect(x, y - r, 1, r * 2 + 1); }
  const pic = art.town[`chandelier${Math.floor(t / 9) % 2}`], x = 14 * T, y = 182 + Math.sin(t * 0.02) * 1.2, under = here.some((p) => Math.abs(p.x - x) < 58 && p.y > y - 60 && p.y < y + 46); R.fade = (R.fade ?? 1) + ((under ? 0.28 : 1) - (R.fade ?? 1)) * 0.08;
  g.globalAlpha = R.fade; for (let i = 0; i < 12; i++) { g.globalAlpha = R.fade * (1 - i / 12); g.fillStyle = i % 2 ? '#e8b030' : '#a86818'; g.fillRect(x - 1, Math.round(y) - 54 - i * 4, 2, 4); } g.globalAlpha = R.fade; sprite(g, pic.img, x, y, false, pic.x, pic.y); glow(g, x, y - 26, 46, 0xffd070, 0.22 * R.fade); g.globalAlpha = 1;
}
const fire = (g, S, x, y, w, h, k = 1) => { const f = S.art.town.fire[Math.floor(S.t / 7) % 3]; g.save(); g.beginPath(); g.rect(x - w / 2, y - h, w, h - 3); g.clip(); g.translate(x, y - 2); g.scale(k, k); g.drawImage(f.img, -f.x, -f.y); g.restore(); };
/** What moves on a thing that otherwise stands still. x, y: the middle of its foot. */
export const DRESS = {
  ...CAVEDRESS, ...MINEDRESS,
  castle(g, S, q, x, y) {
    const { t, art } = S; TOWERS.forEach((w, i) => { if (i) { const p = art.town.pennant[Math.floor(t / 8 + i) % 4]; sprite(g, p.img, x + w.x, y + w.y - w.h - w.cone - 3, w.x < 0, p.x, p.y); } });
    const a = 0.5 + 0.5 * Math.sin(t * 0.06); glow(g, x, y - 369, 22 + a * 8, 0xffe070, 0.35 + a * 0.2);
  },
  bigtree(g, S, q, x, y) {
    const { t } = S; BAUBLES.forEach(([a, b, c], i) => { if ((Math.floor(t / 26) + i) % 4 === 0) { g.fillStyle = '#ffffff'; g.fillRect(x + a - 1, y + b - 1, 3, 3); g.globalAlpha *= 0.5; g.fillStyle = BULBS[c]; g.fillRect(x + a - 4, y + b, 9, 1); g.fillRect(x + a, y + b - 4, 1, 9); g.globalAlpha /= 0.5; } }); glow(g, x, y - 197, 26 + Math.sin(t * 0.07) * 4, 0xffe070, 0.4 * q.see);
  },
  basin(g, S, q, x, y) {
    const { t } = S; for (let i = 0; i < 26; i++) { const k = ((t * 1.1 + i * 9) % 46) / 46, a = i * 2.4, r = 19 + k * 20, X = x + Math.cos(a) * r, Y = y - 38 + Math.sin(a) * r * 0.32 + k * k * 21 - Math.sin(k * Math.PI) * 7; g.fillStyle = i % 3 ? 'rgba(200,236,255,0.9)' : '#ffffff'; g.fillRect(Math.round(X), Math.round(Y), 2, k > 0.5 ? 3 : 2); }
    for (let i = 0; i < 4; i++) { const k = ((t * 0.7 + i * 17) % 60) / 60; g.strokeStyle = `rgba(255,255,255,${0.6 * (1 - k)})`; g.beginPath(); g.ellipse(x - 30 + i * 20, y - 17 + (i % 2) * 5, 2 + k * 7, 1 + k * 2.4, 0, 0, 7); g.stroke(); }
  },
  fireplace(g, S, q, x, y) { fire(g, S, x, y, 54, 36, 1.5); },
  icestar(g, S, q, x, y) { const n = (S.t + q.x * 40) % 90; if (n < 12) { const r = n < 6 ? 3 : 2; g.fillStyle = '#ffffff'; g.fillRect(x - 7 - r, y - 42, r * 2 + 1, 1); g.fillRect(x - 7, y - 42 - r, 1, r * 2 + 1); } },
  choir(g, S, q, x, y) { if (q.solo > 0) q.solo--; const { t } = S, many = q.solo > 0 ? 5 : 1; for (let i = 0; i < many; i++) { const k = ((t * 0.7 + i * 27) % 130) / 130, X = Math.round(x - 26 + ((i * 26) % 78) + Math.sin(k * 6 + i) * 6), Y = Math.round(y - 44 - k * 30); g.globalAlpha = Math.min(1, (1 - k) * 2, k * 8); for (const [o, c] of [[1, '#281440'], [0, BULBS[i % 5]]]) { g.fillStyle = c; g.fillRect(X - 2 - o, Y - 1 - o, 4 + o * 2, 3 + o * 2); g.fillRect(X + 1 - o, Y - 8 - o, 1 + o * 2, 8 + o * 2); g.fillRect(X + 2 - o, Y - 7 - o, 3 + o * 2, 2 + o * 2); } g.globalAlpha = 1; } },
};
/** The same places in the dark. on: puts a round light somewhere. */
export const CITYLIGHT = {
  ...CAVELIGHT, ...MINELIGHT,
  castle(on, k, f, x, y) { for (const [a, b, r, c] of GLOWS) on(x + a, y + b, r, c, k); on(x, y - 90, 200, 0x9088e0, k * 0.42); },
  house(on, k, f, x, y, t) { const h = HOUSES[t.v]; for (const [a, b] of h.win) on(x + a, y + b, h.awning ? 34 : 28, 0xffc060, k); for (const a of h.up) on(x + a, y - (h.gable ? 66 : 88), 22, 0xffc870, k * 0.9); on(x, y - 22, 26, 0xffb060, k * 0.8); on(x, y - (h.gable ? 56 : 66), 60, 0xffb8a0, k * 0.3); },
  gaslamp(on, k, f, x, y) { on(x, y - 44, 58, 0xffc070, k * 0.8); on(x, y - 49, 15, 0xfff0c0, k * 0.8); on(x, y - 4, 40, 0xffb060, k * 0.45); },
  bigtree(on, k, f, x, y, t, S) { for (let i = 0; i < 6; i++) on(x + Math.sin(i * 2.4) * (44 - i * 6), y - 34 - i * 26, 40, [0xff9090, 0xffe090, 0x90c8ff, 0xa0f0a0, 0xffb0e0][(i + Math.floor(S.t / 60)) % 5], k * 0.62); on(x, y - 197, 44, 0xffe890, k); on(x, y - 8, 70, 0xffc080, k * 0.6); },
  basin(on, k, f, x, y) { on(x, y - 20, 70, 0x80c8ff, k * 0.75); on(x, y - 60, 40, 0xb0e0ff, k * 0.6); },
  stall(on, k, f, x, y) { on(x, y - 34, 46, 0xffc080, k * 0.7); }, choir(on, k, f, x, y) { on(x, y - 24, 56, 0xffd090, k * 0.75); },
  icestar(on, k, f, x, y) { on(x, y - 34, 40, 0x90d0ff, k * 0.7); }, swan(on, k, f, x, y) { on(x, y - 28, 42, 0x90d0ff, k * 0.7); }, guard(on, k, f, x, y) { on(x, y - 30, 30, 0xffc890, k * 0.5); },
  fireplace(on, k, f, x, y) { on(x, y - 10, 110, 0xffa050, k * f); }, throne(on, k, f, x, y) { on(x, y - 44, 64, 0xffd890, k * 0.7); },
};
