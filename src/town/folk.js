// Who lives in Christmas Town. An igloo, its chest, a post, a reindeer and a bag
// belong to a hero, not to whoever happens to be player one that day.
import { ramp } from '../core/pix.js';
import { CRIMSON } from '../art/chibi.js';
import { HEROES, base, owned } from '../stage/heroes.js';
import { saved, keep } from '../core/save.js';

/** A saved farm knows everybody by their number in this list. Old farms knew "player one" and "player two": those are the first two now. */
export const FOLK = ['princess', 'santa', 'knight', 'princess2', 'santa2', 'knight2', 'elf', 'elf2'];
export const numberOf = (look) => FOLK.indexOf(look);
/** In their usual clothes? */
export const plain = (i) => HEROES[FOLK[i]].base === FOLK[i];
/** May this one be chosen here? Friends made so far, and whoever has lived on this farm before. */
export const welcome = (farm, i) => owned().includes(base(FOLK[i])) || !!farm?.people?.[i];
export const nameOf = (i) => HEROES[FOLK[i]].name;

// --- Colours: every flag, ribbon, rug and saddle comes in red and is dyed for the others ------------------------
export const DYE = [null,
  ramp([0x101c50, 0x24409c, 0x3c70d8, 0x6ca4f4, 0xacd4fc, 0xe8f8ff], 9), ramp([0x0c2c28, 0x14603c, 0x28984c, 0x58c868, 0xa4ec94, 0xe4fcd0], 9),
  ramp([0x3c1048, 0x8c2878, 0xd850a8, 0xf488c8, 0xfcc0e4, 0xfff0fa], 9), ramp([0x4c2808, 0x946010, 0xd89c20, 0xf8c83c, 0xfce88c, 0xfffcdc], 9), ramp([0x24144c, 0x4c2c94, 0x7c4cd4, 0xa880f0, 0xd4b8fc, 0xf4ecff], 9),
  ramp([0x0c2c38, 0x10585c, 0x1c9088, 0x54c8b0, 0xa4f0d0, 0xe4fff0], 9), ramp([0x4c1c0c, 0x944010, 0xdc701c, 0xfc9c48, 0xfcd0a0, 0xfff2e0], 9)];
/** One colour for signs and maps. */
export const COLOUR = ['#e04250', '#3c70d8', '#28984c', '#e868b8', '#e0a828', '#8c5ce0', '#1c9c90', '#e87828'];
const pots = new WeakMap();
/** The same picture in the colours of somebody else. */
export function dyed(img, i) {
  if (!DYE[i]) return img;
  let all = pots.get(img); if (!all) pots.set(img, all = []);
  return (all[i] ??= recolour(img, [[CRIMSON, DYE[i]]]));
}
/** pairs: from these colours, to those. */
export function recolour(img, pairs) {
  const to = new Map(pairs.flatMap(([a, b]) => a.map((v, k) => [v, b[k]]))), c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }), g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const q = g.getImageData(0, 0, c.width, c.height), d = q.data;
  for (let k = 0; k < d.length; k += 4) { const v = d[k + 3] && to.get((d[k] << 16) | (d[k + 1] << 8) | d[k + 2]); if (v) { d[k] = v >> 16; d[k + 1] = (v >> 8) & 255; d[k + 2] = v & 255; } }
  g.putImageData(q, 0, 0);
  return c;
}

// --- Moving house -------------------------------------------------------------------------------------------------
const OWNED = ['igloo', 'igloo2', 'hitch'], HOME = /^home(\d)$/;
/** Everything two of them own changes hands, both ways. Returns the new farm. */
export function trade(farm, a, b) {
  const flip = (i) => (i === a ? b : i === b ? a : i), list = (l) => FOLK.map((_, i) => l?.[flip(i)] ?? null), { farm: land, ...rest } = farm.regions ?? {};
  return {
    ...farm, homes: list(farm.homes), chests: list(farm.chests), posts: list(farm.posts), ...(farm.purses ? { purses: list(farm.purses).map((n) => n ?? 0), sacks: Object.fromEntries(Object.entries(farm.sacks ?? {}).map(([k, v]) => [flip(Number(k)), v])) } : {}),
    people: list(farm.people).map((p) => p && { ...p, place: p.place?.replace(HOME, (_, n) => `home${flip(Number(n))}`) }),
    trunks: Object.fromEntries(Object.entries(farm.trunks ?? {}).map(([k, v]) => [k >= 900 ? 900 + flip(k - 900) : k, v])), // dressers
    herd: farm.herd?.map((d) => (d.owner === null ? d : { ...d, owner: flip(d.owner) })),
    regions: land ? { ...rest, farm: { ...land, t: land.t.map((t) => (OWNED.includes(t[0]) ? [...t.slice(0, 6), flip(t[6] ?? 0), ...t.slice(7)] : t)) } } : rest,
  };
}
/**
 * Farms from before belonged to players. With two of them, player one was the
 * princess and player two was Santa. Somebody who was alone keeps everything
 * under the name they went by.
 */
function settle(farm) {
  const alone = !farm.people?.[1] && !farm.homes?.[1], who = alone ? numberOf(farm.people?.[0]?.look) : 0;
  return { ...(who > 0 ? trade(farm, 0, who) : farm), v: 2 };
}
/** Every farm, ready to be lived on. */
export function farms() {
  if (saved().farms.some((f) => !(f.v > 1))) keep((d) => ({ farms: d.farms.map((f) => (f.v > 1 ? f : settle(f))) }));
  return saved().farms;
}
