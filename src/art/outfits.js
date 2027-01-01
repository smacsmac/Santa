// The second set of clothes: when two players choose the same hero, one of them
// wears these. Pictures are painted once and dyed, colour for colour.
import { ramp } from '../core/pix.js';
import { CRIMSON, MINT, ROSE, GOWN } from './chibi.js';
import { TUNIC } from './knight.js';
import { GRAPE, MOSS } from './elf.js';

const FOREST = ramp([0x0c2430, 0x14503c, 0x208448, 0x48b858, 0x98e080, 0xe0fcc0], 9), CANDY = ramp([0x4c1430, 0xa03048, 0xe06468, 0xf8a498, 0xffdcd0, 0xffffff], 9);
const ICE = ramp([0x0c2c58, 0x1c5c9c, 0x3498cc, 0x74ccec, 0xb8f0fc, 0xf0ffff], 9), SUN = ramp([0x5c3410, 0xb07018, 0xe8b030, 0xf8d868, 0xfff4b8, 0xffffff], 9);
const ROYAL = ramp([0x101c50, 0x24409c, 0x3c70d8, 0x6ca4f4, 0xacd4fc, 0xe8f8ff], 9);
const HONEY = ramp([0x54280c, 0xa05c10, 0xe0a024, 0xfccc50, 0xffec9c, 0xfffbdc], 9), LAGOON = ramp([0x0c2c38, 0x10585c, 0x1c9088, 0x54c8b0, 0xa4f0d0, 0xe4fff0], 9);
const dyer = (...pairs) => { const m = new Map(); for (const [a, b] of pairs) a.forEach((c, i) => m.set(c, b[i])); return (p) => p.map((c) => m.get(c) ?? c); };
export const DYES = {
  santa: dyer([CRIMSON, FOREST], [MINT, CANDY]), // Father Christmas used to wear green
  princess: dyer([GOWN, ICE], [ROSE, SUN]),
  knight: dyer([TUNIC, ROYAL]),
  elf: dyer([GRAPE, HONEY], [MOSS, LAGOON]),
};
