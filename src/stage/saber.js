// The light sabre: nine colours, a blade that slides out, and the trail it leaves.
// The knight's sword follows the same strokes.
import { css, mix } from '../core/pix.js';
import { glow } from '../core/fx.js';
import { sprite } from './draw.js';

export const SABERS = [
  ['RED', 0xff2838], ['ORANGE', 0xff8418], ['YELLOW', 0xffe020], ['GREEN', 0x38f048], ['TURQUOISE', 0x20f0e0],
  ['BLUE', 0x3080ff], ['PURPLE', 0xa848ff], ['PINK', 0xff58c0], ['RAINBOW', null],
];
const RAD = Math.PI / 180, LENGTH = 44;
/** The colour of a blade right now; the rainbow never sits still. */
export function hue(i, t = 0, along = 0) {
  if (i === 'steel') return 0xb8d8f8;
  const c = SABERS[i]?.[1];
  if (c !== null && c !== undefined) return c;
  const u = (((t * 0.045 + along * 3.2) % 8) + 8) % 8, k = Math.floor(u);
  return mix(SABERS[k][1], SABERS[(k + 1) % 8][1], u - k);
}
/** Light around a blade: whole steps through the rainbow, so few glows need painting. */
export const tint = (i, t = 0) => i === 'steel' ? 0xc0e0ff : SABERS[i][1] ?? SABERS[(Math.floor(t / 22) % 8 + 8) % 8][1];
/** A glowing rod from x, y; angle in radians, up is negative. */
export function rod(g, x, y, a, len, color, t = 0, glowing = 1) {
  if (len < 2) return;
  const cx = Math.cos(a), sy = Math.sin(a), n = Math.round(len);
  for (const u of [0.15, 0.5, 0.85]) glow(g, x + cx * len * u, y + sy * len * u, 20, tint(color, t + u * 66), 0.5 * glowing);
  const put = (r, fill) => { for (let i = 0; i <= n; i++) { g.fillStyle = typeof fill === 'string' ? fill : css(fill(i / n)); g.fillRect(Math.round(x + cx * i) - r, Math.round(y + sy * i) - r, r * 2 + 1, r * 2 + 1); } };
  put(2, (u) => hue(color, t, u));
  put(1, (u) => mix(hue(color, t, u), 0xffffff, 0.72));
  g.fillStyle = '#ffffff';
  for (let i = 1; i < n; i++) g.fillRect(Math.round(x + cx * i), Math.round(y + sy * i), 1, 1);
}
/** Handle in the fist, blade out of it, and a crescent of light while it moves. */
export function drawSaber(g, S, p, hx, hy, deg, tick) {
  if (p.blade <= 0) return;
  const a = p.face > 0 ? -deg * RAD : Math.PI + deg * RAD, c = Math.cos(a), s = Math.sin(a);
  if (p.swing && tick < 16) trail(g, S, p, tick);
  if (p.saber === 'steel') { sword(g, hx, hy, a, LENGTH * p.blade, S.t); return; }
  for (let i = -5; i < 6; i++) { g.fillStyle = i < -3 || (i > 0 && i < 3) ? '#282c40' : '#b8c8dc'; g.fillRect(Math.round(hx + c * i) - 1, Math.round(hy + s * i) - 1, 3, 3); }
  rod(g, hx + c * 6, hy + s * 6, a, LENGTH * p.blade, p.saber, S.t);
}
/** A blade of honest steel, with a glint running along it. */
export function sword(g, x, y, a, len, t = 0) {
  const c = Math.cos(a), s = Math.sin(a), at = (i, v, w, col) => { g.fillStyle = col; g.fillRect(Math.round(x + c * i - s * v - w / 2), Math.round(y + s * i + c * v - w / 2), w, w); }, n = Math.round(len);
  for (let i = 5; i < n; i++) at(i, 0, i > n - 4 ? 4 : 6, '#140c1e');
  for (let i = 5; i < n - 1; i++) { const tip = i > n - 4 ? 2 : 4; at(i, 0, tip, '#8ca4c8'); at(i, -0.8, Math.min(2, tip), '#f4faff'); }
  const k = 5 + ((t * 0.9) % 70); if (k < n - 2) at(k, 0, 4, '#ffffff');
  for (let i = -6; i < 6; i++) at(i, 0, 3, i < 4 ? (i & 1 ? '#5c3418' : '#94582c') : '#140c1e');
  for (let v = -6; v <= 6; v++) at(5, v, 4, '#140c1e');
  for (let v = -5; v <= 5; v++) at(5, v, 2, v < 0 ? '#fff088' : '#e09020');
  at(-7, 0, 4, '#ffc838');
}
function trail(g, S, p, tick) {
  const down = p.stroke % 2, k = Math.min(1, tick / 9), e = 1 - (1 - k) ** 2, from = down ? 128 : -58, to = down ? -58 : 118, head = from + (to - from) * e, tail = from + (to - from) * Math.max(0, e - 0.75 + (tick > 9 ? (tick - 9) * 0.1 : 0));
  const x = p.x + p.face * 7, y = p.y - p.z - 34, N = 14;
  g.globalCompositeOperation = 'lighter';
  for (const [r0, r1, al] of [[24, 62, 0.4], [44, 61, 0.55]]) {
    for (let i = 0; i < N; i++) {
      const at = (q) => (tail + (head - tail) * q) * RAD, a0 = at(i / N), a1 = at((i + 1) / N), q = (i + 1) / N;
      g.fillStyle = css(r0 > 40 ? mix(hue(p.saber, S.t, q), 0xffffff, 0.45) : hue(p.saber, S.t, q), al * q * q * Math.max(0, 1 - Math.max(0, tick - 8) / 8));
      g.beginPath();
      g.moveTo(x + Math.cos(a0) * r1 * p.face, y - Math.sin(a0) * r1);
      g.lineTo(x + Math.cos(a1) * r1 * p.face, y - Math.sin(a1) * r1);
      g.lineTo(x + Math.cos(a1) * (r0 + (1 - q) * 20) * p.face, y - Math.sin(a1) * (r0 + (1 - q) * 20));
      g.lineTo(x + Math.cos(a0) * (r0 + (1 - q) * 20) * p.face, y - Math.sin(a0) * (r0 + (1 - q) * 20));
      g.fill();
    }
  }
  g.globalCompositeOperation = 'source-over';
}
/** Handle on its own, before anyone has picked it up. */
export function hilt(g, S, x, y) { sprite(g, S.art.props.hilt, x, y + 6); }
