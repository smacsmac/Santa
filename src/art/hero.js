// Santa on the title screen: hugging his rocket, sack of presents behind him.
// Drawn facing right like everybody else, then turned round: he flies left.
import { Pix } from '../core/pix.js';
import { pen, santaHead, riding, flame, star, RIDE_JET } from './chibi.js';
import { SUIT, cycle } from './santa.js';

const K = 1.72;
export const HERO_W = 146, HERO_H = 160;
const X = 80, Y = 58;
/** Where the flame leaves the rocket once he is turned round. */
export const HERO_NOZZLE = { x: HERO_W - 1 - (X + RIDE_JET.x * K), y: Y + RIDE_JET.y * K };
export const HERO_JET_DIR = { x: -Math.cos(RIDE_JET.dir), y: Math.sin(RIDE_JET.dir) };

const turn = (p) => new Pix(p.w, p.h).blit(p, 0, 0, true).canvas();
/** { frames: a gentle bob of hat and feet, flames: [cruising, full power], star } */
export function santaHero() {
  const frames = cycle(6, (a, i) => {
    const q = pen(HERO_W, HERO_H, { k: K });
    riding(q, X, Y, { ...SUIT, head: santaHead }, { face: i === 5 ? 'blink' : 'open', hat: 0.14 + 0.1 * Math.sin(a), kick: Math.sin(a), sack: true });
    return turn(q.p);
  });
  const flames = [[52, 16], [72, 19]].map(([len, wide]) => cycle(6, (a) => flame(len, wide, Math.PI - RIDE_JET.dir, a, 2)));
  const s = pen(22, 22, { k: 1.6 });
  star(s, 11, 11, 8);
  return { frames, flames, star: s.p.canvas() };
}
