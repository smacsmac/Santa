// The princess: same skeleton as Santa, so every pose he knows, she knows.
// Winter gown, long plait, crown, and a rosy rocket of her own.
import { ramp } from '../core/pix.js';
import { FUR, BRASS } from './palette.js';
import { princessHead, GOWN, ROSE, GOLD } from './chibi.js';
import { heroFrames, small } from './santa.js';

const PEARL = ramp([0x5c5080, 0xa89cc4, 0xe4dcf0, 0xffffff], 8), BOOT = ramp([0x3c1848, 0x743c80, 0xac6cb4, 0xe4b0e4], 7);

export const GOWNED = {
  coat: GOWN, trim: FUR, boot: BOOT, glove: PEARL, leg: PEARL, body: PEARL, tip: ROSE, neck: 27, head: small(princessHead), face: princessHead,
  /** A bell of a skirt that swings with the stride. */
  dress(q, along, o, legs) {
    const { p, M, S, shape, path } = q, sw = Math.max(0, o.hat), puff = o.air === null ? 0 : 1.6;
    const front = Math.max(legs[0].kx, legs[1].kx), back = Math.min(legs[0].kx, legs[1].kx), hf = along(11 + puff + front * 0.5, -5 + puff), hb = along(-12 - puff + back * 0.5 - sw * 2, -5 + puff + sw * 1.6), mid = along((front + back) * 0.3, -7.4);
    S(shape([[...along(-5.4, 12), 1], [...along(5.6, 12), 1], along(8.6, 4), [...hf, 1], mid, [...hb, 1], along(-9.4, 4)]), GOWN, { R: 9, tex: (x) => Math.sin(x * 0.75) * 0.07 });
    S(M().stroke(path([hb, mid, hf]), 2.3), FUR, { R: 3 });
    S(M().capsule(...along(0, 8), 6, ...along(0, 13 + o.breath), 6.4), GOWN, { R: 7, bias: 0.05 });
    S(M().stroke([along(-6, 6.6), along(0, 5.6), along(6.6, 6.6)], 1.3), BRASS, { R: 2 });
    p.fill(M().ellipse(...along(4, 6), 1.9), GOLD[5]);
  },
};
/** In her cell she has no jetpack, and only stands, sits, and jumps for joy. */
export const princessFrames = (jet, dye) => heroFrames(GOWNED, jet, jet ? null : ['idle', 'sit', 'cheer', 'walk'], dye);
