// What the game remembers between visits: friends made, the sabre colours of each
// player, the last star, the last gate passed at sea, how the crossing went, and the
// whole of the farm in Christmas Town.
const KEY = 'santa.save', SABERS = [{ santa: 5, princess: 7 }, { santa: 3, princess: 6 }];
const fresh = () => ({ princess: false, knight: false, done: false, sabers: SABERS.map((c) => ({ ...c })), resume: null, voyage: null, boat: false, hard: false, town: null });
let data = fresh();
try {
  const d = JSON.parse(localStorage.getItem(KEY));
  if (d) {
    const { colors: old, ...rest } = d, mine = d.sabers ?? (old ? [old, { princess: old.princess }] : []); // there used to be one set of colours for everybody
    data = { ...data, ...rest, sabers: data.sabers.map((c, i) => ({ ...c, ...mine[i] })) };
  }
} catch { /* storage may be blocked */ }

export const saved = () => data;
export function keep(change) {
  Object.assign(data, change);
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* fine: this visit still counts */ }
}
/** seat: 0 or 1. Everybody's sabres are their own business. */
export function paint(seat, kind, color) { keep({ sabers: data.sabers.map((c, i) => (i === seat ? { ...c, [kind]: color } : c)) }); }
export function forget() { data = fresh(); keep({}); }
