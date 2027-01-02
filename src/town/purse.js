// Coins. Either everybody on a farm puts them into one purse, or all of them
// have their own. Sharing is how every farm begins unless somebody asks for it
// otherwise, and once the purse has been divided, nobody can sew it together again.
import { COLS, ROWS, ITEMS } from './items.js';
import { FOLK } from './folk.js';

const empty = () => Array(COLS * ROWS).fill(null);
/** A number for every hero who could ever live here. */
export const purses = (list) => FOLK.map((_, i) => list?.[i] ?? 0);
/** What is in the red sack, in coins. */
export const worth = (sack) => (sack ?? []).reduce((n, s) => n + (s ? s.n * (ITEMS[s.id]?.price ?? 0) : 0), 0);
/** How much there is to divide: the red sack counts as well, because nobody remembers who put what into it. */
export const pot = (farm) => (farm.money ?? 0) + worth(farm.sack);
/** Half of it each; if that does not work out, Santa adds the missing coin. */
export const half = (farm) => Math.ceil(pot(farm) / 2);
/** Two of them divide everything. Returns the new farm. Only once: see `purses`. */
export function divide(farm, a, b) {
  if (farm.purses) return farm;
  const n = half(farm), list = purses(); list[a] = list[b] = n;
  return { ...farm, money: n * 2, purses: list, sack: empty(), sacks: {} };
}

/** What the farm itself has to know. The scene is the keeper of both kinds. */
export const Purse = {
  /** How much this player can spend. */
  coins(p) { return this.purses ? this.purses[p.own] : this.money; },
  /** What everybody has, taken together. */
  wealth() { return this.purses ? this.purses.reduce((a, b) => a + b, 0) : this.money; },
  /** n coins more for this player, or fewer. */
  earn(p, n) { if (this.purses) this.purses[p.own] = Math.max(0, this.purses[p.own] + n); else this.money += n; },
  /** Something everybody on the farm has earned together. */
  earnAll(n) { if (this.purses) FOLK.forEach((_, i) => { if (this.people[i] || this.team.some((p) => p.own === i)) this.purses[i] += n; }); else this.money += n; },
  /** The red sack: everybody finds their own things in it if they have their own purse. */
  sackOf(p) { return this.purses ? (this.sacks[p.own] ??= empty()) : this.sack; },
  /** Everything in the sacks is sold. Returns a bill for each player who is here. */
  sell() {
    const bill = (sack) => { const sold = []; let sum = 0; for (const s of sack) if (s) { const v = s.n * ITEMS[s.id].price, q = sold.find((o) => o.id === s.id); sum += v; if (q) { q.n += s.n; q.sum += v; } else sold.push({ id: s.id, n: s.n, sum: v }); } sack.fill(null); return { sold: sold.sort((a, b) => b.sum - a.sum), sum, shown: 0 }; };
    if (!this.purses) { const b = bill(this.sack); this.money += b.sum; return [b]; }
    const all = new Map(Object.entries(this.sacks).map(([i, sack]) => { const b = bill(sack); this.purses[i] += b.sum; return [Number(i), b]; })); // those who stayed at home are paid as well
    return this.team.map((p) => ({ ...(all.get(p.own) ?? bill([])), p }));
  },
};
