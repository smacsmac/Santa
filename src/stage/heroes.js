// Who can be played, what sets them apart, and who wears what when two players
// want to be the same person.
import { saved } from '../core/save.js';

export const KINDS = ['santa', 'princess', 'knight', 'elf'];
const ABOUT = {
  santa: { name: 'SANTA', jump: 7 },
  princess: { name: 'PRINCESS', jump: 8.3 }, // springs almost half as high again
  knight: { name: 'ROBIN', jump: 7, sword: true, shield: true }, // no light sabre: good steel, and a shield
  elf: { name: 'PLUM', jump: 7.2, twice: 7.7 }, // no jetpack: she jumps again in mid-air, head over heels
};
const TWINS = { santa: 'GREEN SANTA', princess: 'ICE PRINCESS', knight: 'BLUE ROBIN', elf: 'GOLDEN PLUM' };
/** By look: 'santa' in red, 'santa2' in green, and so on. `art` is the name of the pictures. */
export const HEROES = Object.fromEntries(KINDS.flatMap((k) => ['', '2'].map((v) => [k + v, { ...ABOUT[k], ...(v && { name: TWINS[k] }), base: k, art: k + v }])));
export const base = (look) => HEROES[look].base;
/** The clothes left over when somebody else is already dressed as `taken`. */
export const dress = (kind, taken) => (taken === kind ? `${kind}2` : kind);
/** Friends made so far. The elf only comes along once the princess is free: until then the story is Santa's alone. */
export const owned = () => KINDS.filter((k) => k === 'santa' || (saved()[k] && (k !== 'elf' || saved().princess)));
/** The pictures of somebody at work: with a rocket on their back, unless they never wear one. */
export const suit = (art, look) => art[HEROES[look].twice ? look : `${look}Jet`];
/** Who goes along when somebody plays alone. */
export const partner = (look) => (base(look) === 'santa' ? 'princess' : 'santa');
/** What a hero fights with: a colour, or 'steel'. Every player has colours of their own. */
export const bladeOf = (look, seat) => (HEROES[look].sword ? 'steel' : saved().sabers[seat]?.[base(look)] ?? 5);
/**
 * The next hero in line for whoever plays `look`. mate: { look, ai } is the other
 * one, if any. Returns [new look, new look for the mate], or null when there is
 * nobody else. A computer's hero gives way; a person keeps theirs.
 */
export function next(look, mate, list = owned()) {
  if (list.length < 2) return null;
  const kind = list[(list.indexOf(base(look)) + 1) % list.length];
  if (!mate) return [kind, null];
  if (mate.ai) return base(mate.look) === kind ? [kind, base(look)] : [kind, mate.look];
  return [dress(kind, mate.look), mate.look];
}
