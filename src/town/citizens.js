// People who are simply there: they stroll through the streets, skate on the
// rink, and say hello to whoever comes close.
import { sprite, spot } from '../stage/draw.js';
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { WALKER } from '../art/walkers.js';
import { T } from './world.js';

/** Where they go, corner by corner, in tiles. v: which of the pictures. */
const WALKS = [
  { v: 0, v0: 0.62, path: [[11.5, 47.5], [36, 47.2], [36, 33], [55, 33], [55, 47.2], [78, 47.5], [78.5, 58.6], [48, 58.8], [46.4, 50], [38, 47.6]] },
  { v: 1, v0: 0.5, path: [[79, 16], [79, 45], [78, 47.8], [57, 47.8], [54.4, 40], [40, 43.2], [34.4, 47.8], [12, 48], [11.4, 16]] },
  { v: 2, v0: 0.78, path: [[24, 40], [23, 34.6], [18, 30.8], [23, 25.2], [28.4, 30.4], [34, 30.4], [40, 42], [34.6, 47.4], [24.4, 47.4], [23.4, 41]] },
  { v: 3, v0: 0.7, path: [[44.4, 62], [44.6, 50], [40, 44], [41, 34], [51.6, 34], [50.4, 44], [46.8, 50], [46.8, 62]] },
], SKATES = [{ v: 4, turn: 0.0105, at: 0 }, { v: 5, turn: 0.013, at: 2.4 }, { v: 6, turn: -0.0088, at: 4.4 }];
const HELLO = ['HELLO!', 'MERRY CHRISTMAS!', 'LOVELY WEATHER!', 'NICE TO SEE YOU!', 'SNOW AGAIN TODAY!', 'HAVE YOU SEEN THE CASTLE?'], WHEE = ['WHEEE!', 'LOOK AT ME!', 'FASTER!', 'OOPS!'];

/** One tick for all of them. In the evening, the children go home. */
export function stroll(S, R) {
  if (R.name !== 'town') return;
  R.folk ??= [...WALKS.map((w) => ({ ...w, i: 1, x: w.path[0][0] * T, y: w.path[0][1] * T, step: 0, held: 0, dir: 1 })), ...SKATES.map((k) => ({ ...k, skate: true, a: k.at, x: 0, y: 0, dir: 1, held: 0, step: 0 }))];
  const here = S.team.filter((p) => p.place === R.name && !p.hidden && !p.going);
  for (const q of R.folk) {
    q.gone = q.skate ? S.time > 1200 || S.time < 420 : S.time > 1380; if (q.gone) { q.bubble = null; continue; }
    if (q.bubble && ++q.bubble.t > 130) q.bubble = null; q.shy = Math.max(0, (q.shy ?? 0) - 1);
    const near = here.find((p) => Math.hypot(p.x - q.x, p.y - q.y) < 40);
    if (near && !q.shy && !q.bubble) { q.shy = 700; const list = q.skate ? WHEE : HELLO; q.bubble = { s: near.fx.giant ? 'OH! SO TALL!' : near.fx.tiny ? 'OH! SO SMALL!' : near.fx.rainbow ? 'WHAT A RAINBOW!' : list[Math.floor(Math.random() * list.length)], t: 0 }; if (!near.busy) S.sound('talk'); }
    if (q.skate) { const { x, y, rx, ry } = R.rink, was = q.x; q.a += q.turn; q.x = (x + Math.cos(q.a) * (rx - 1.6)) * T; q.y = (y + 0.2 + Math.sin(q.a) * (ry - 1.4)) * T; if (Math.abs(q.x - was) > 0.12) q.dir = q.x < was ? -1 : 1; q.step += 0.05; if (S.t % 26 === 0) (R.prints ??= []).push({ x: q.x, y: q.y, t: 700, sand: false }); continue; }
    // Good manners: they stop in front of somebody, but not all day
    const [tx, ty] = q.path[q.i], dx = tx * T - q.x, dy = ty * T - q.y, n = Math.hypot(dx, dy), ahead = here.some((p) => { const a = p.x - q.x, b = p.y - q.y; return Math.hypot(a, b) < 24 && a * dx + b * dy > 0; });
    if (ahead && q.held < 260) { q.held++; q.still = true; continue; } if (!ahead) q.held = Math.max(0, q.held - 1); q.still = false;
    if (n < 2) { q.i = (q.i + 1) % q.path.length; continue; } q.x += (dx / n) * q.v0; q.y += (dy / n) * q.v0; if (Math.abs(dx) > 4) q.dir = dx < 0 ? -1 : 1; q.step += q.v0 * 0.075;
  }
}
export function drawCitizen(g, S, q) {
  const set = S.art.citizen[q.v], k = Math.floor(q.step) % 4, img = q.skate ? set[k % 2 ? 'a' : 'b'] : q.still ? (S.t % 170 < 8 ? set.blink : set.stand) : [set.a, set.stand, set.b, set.stand][k];
  spot(g, q.x, q.y - 1, 17, 0.36); g.save(); g.translate(Math.round(q.x), Math.round(q.y)); if (q.skate) g.rotate(q.dir * 0.09); sprite(g, img, 0, -(q.skate ? 0 : k % 2 && !q.still ? 1 : 0), q.dir < 0, WALKER.cx, WALKER.foot); g.restore();
}
/** What they say, in the view and not in the world, so that it can be read from far away. at: from the one to the other. */
export function drawHellos(g, R, at) {
  for (const q of R.folk ?? []) if (q.bubble) {
    const s = tr(q.bubble.s), w = s.length * 8 + 10, [a, b] = at(q.x, q.y), x = Math.round(a), y = Math.round(b - 58 - Math.min(4, q.bubble.t)); g.globalAlpha = Math.min(1, q.bubble.t / 8, (130 - q.bubble.t) / 12);
    g.fillStyle = '#281440'; g.fillRect(x - w / 2 - 1, y, w + 2, 15); g.fillRect(x - w / 2, y - 1, w, 17); g.fillRect(x - 3, y + 16, 7, 1); g.fillRect(x - 2, y + 17, 5, 1); g.fillRect(x - 1, y + 18, 3, 1); g.fillStyle = '#ffffff'; g.fillRect(x - w / 2, y, w, 15); g.fillRect(x - 2, y + 15, 5, 1); g.fillRect(x - 1, y + 16, 3, 1); drawText(g, s, x + 1, y + 4, { style: 'ink' }); g.globalAlpha = 1;
  }
}
