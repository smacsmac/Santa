// Eight ways to look, although hands only reach in four: `dir` (d, u, l, r) is
// what tools and doors go by, `way` (also dl, dr, ul, ur) is only for the eyes.

/** Which set of pictures goes with a way, and whether it is seen in a mirror. */
const VIEWS = { d: ['d', false], u: ['u', false], r: ['s', false], l: ['s', true], dr: ['f', false], dl: ['f', true], ur: ['b', false], ul: ['b', true] };
/** The slant only counts while it agrees with where the hands are pointing. */
export const viewOf = (q) => VIEWS[q.way?.includes(q.dir) ? q.way : q.dir];
/** Where somebody looks who moves by x, y. was: where they looked before, so that a shaky thumb does not make them dither. */
export function wayOf(x, y, was) {
  const a = Math.abs(x), b = Math.abs(y);
  if (Math.min(a, b) > Math.max(a, b) * (was?.length > 1 ? 0.33 : 0.48)) return (y < 0 ? 'u' : 'd') + (x < 0 ? 'l' : 'r');
  return a > b ? (x < 0 ? 'l' : 'r') : y < 0 ? 'u' : 'd';
}
