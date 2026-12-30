// What the game remembers between visits: friends made, the sabre colours of each
// player, the last star, the last gate passed at sea, how the crossing went, and
// every farm in Christmas Town.
const KEY = 'santa.save', SABERS = [{ santa: 5, princess: 7 }, { santa: 3, princess: 6 }];
const fresh = () => ({ princess: false, knight: false, done: false, sabers: SABERS.map((c) => ({ ...c })), resume: null, voyage: null, boat: false, hard: false, level: 0, farms: [], farm: 0 });
let data = fresh();
try {
  const text = localStorage.getItem(KEY), d = JSON.parse(text);
  if (d) {
    const { colors: old, town, ...rest } = d, mine = d.sabers ?? (old ? [old, { princess: old.princess }] : []); // there used to be one set of colours for everybody
    data = { ...data, ...rest, sabers: data.sabers.map((c, i) => ({ ...c, ...mine[i] })) };
    // There used to be room for one farm only. It moves to the front of the list, and a copy of everything stays behind just in case
    if (town) { data.farms = [town, ...data.farms]; data.level = d.level ?? 2; if (!localStorage.getItem(`${KEY}.before`)) localStorage.setItem(`${KEY}.before`, text); }
  }
} catch { /* storage may be blocked */ }

export const saved = () => data;
export function keep(change) {
  Object.assign(data, change);
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* fine: this visit still counts */ }
}
/** seat: 0 or 1. Everybody's sabres are their own business. */
export function paint(seat, kind, color) { keep({ sabers: data.sabers.map((c, i) => (i === seat ? { ...c, [kind]: color } : c)) }); }
/** Farms have a list of their own, and are only thrown away from there. */
export const FARMS = 4;
export function keepFarm(i, farm) { const farms = [...data.farms]; farms[i] = farm; keep({ farms, farm: i }); }
export function dropFarm(i) { keep({ farms: data.farms.filter((_, k) => k !== i), farm: 0 }); }
/** The story begins again; the farms stay. */
export function forget() { data = { ...fresh(), farms: data.farms }; keep({}); }
