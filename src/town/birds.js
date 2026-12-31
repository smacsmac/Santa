// Robins: they hop about in the forest, and come to the farm for whoever has
// built them a house. They have never hurt anybody.
import { sprite, spot } from '../stage/draw.js';
import { T, SNOW, EARTH, PATH } from './world.js';

const rand = (a, b) => a + Math.random() * (b - a);
/** Somewhere a robin would like to be; near its house, if it has one. */
function perch(R, home) {
  for (let k = 0; k < 30; k++) {
    const x = home ? home.x + rand(-4, 5) : rand(4, R.w - 4), y = home ? home.y + rand(-1, 4) : rand(6, R.h - 4), a = Math.floor(x), b = Math.floor(y);
    if ([SNOW, EARTH, PATH].includes(R.at(a, b)) && !R.thing(a, b)) return [x * T, y * T];
  }
  return null;
}
/** One tick for all the birds of a region. By night they sleep. */
export function flutter(S, R) {
  const homes = R.things.filter((t) => t.kind === 'birdhouse' && !(t.grow > 0)), most = S.time > 1080 || S.time < 400 ? 0 : R.name === 'forest' ? 7 : Math.min(6, homes.length * 2), list = (R.birds ??= []);
  if (list.length < most && S.t % 40 === 0) { const home = homes[list.length >> 1] ?? null, at = perch(R, home); if (at) list.push({ x: at[0], y: at[1] - 8, z: home ? 60 : 140, to: at, home, n: 0, dir: 1, st: 'fly', t: Math.floor(rand(0, 99)) }); }
  for (const b of list) {
    b.t++;
    if (b.st === 'fly') {
      const x = b.to[0] - b.x, y = b.to[1] - b.y, n = Math.hypot(x, y), v = Math.min(n, 1.9); if (n > 1) { b.x += (x / n) * v; b.y += (y / n) * v; b.dir = x < 0 ? -1 : 1; }
      const high = Math.min(46, n * 0.6); b.z += Math.max(-1.6, Math.min(1.4, high - b.z)); if (b.gone) { b.z += 2.2; if (b.z > 230) b.out = true; } else if (n < 2 && b.z < 2) { b.z = 0; b.st = 'sit'; b.n = rand(60, 260); }
      continue;
    }
    const near = S.team.some((p) => p.place === R.name && !p.hidden && !p.fx.sly && !p.fx.tiny && (p.moving || p.air) && Math.hypot(p.x - b.x, p.y - b.y) < 46);
    if (near || most === 0 || list.length > most) { const at = most && perch(R, b.home); if (near) S.sound('chirp'); b.st = 'fly'; b.gone = !at; b.to = at || [b.x + b.dir * 300, b.y - 60]; b.z = 2; continue; }
    if (b.hop > 0) { b.hop--; b.x += b.dir * 0.7; b.z = Math.sin((b.hop / 9) * Math.PI) * 4; } else { b.z = 0; if (b.t % 34 === 0 && Math.random() < 0.6) { if (Math.random() < 0.4) b.dir *= -1; const a = Math.floor((b.x + b.dir * 7) / T), c = Math.floor(b.y / T); if (!R.solid(a, c)) b.hop = 9; } }
    if (--b.n < 0) { const at = perch(R, b.home); if (at) { b.st = 'fly'; b.to = at; b.z = 2; } b.n = 200; }
  }
  if (list.some((b) => b.out)) R.birds = list.filter((b) => !b.out);
}
export function drawBird(g, S, b) {
  const l = S.art.town.robin, pic = l[b.st === 'fly' ? 2 + ((b.t >> 2) & 1) : !b.hop && b.t % 90 < 24 && (b.t >> 2) & 1 ? 1 : 0];
  if (b.z < 90) spot(g, b.x, b.y, 8, 0.26); sprite(g, pic.img, b.x, b.y - b.z, b.dir < 0, pic.x, pic.y);
}
