// What the game remembers between visits: friends made, sabre colours, last star,
// the last gate passed at sea, and whether the first half of the crossing is done.
const KEY = 'santa.save', FRESH = { princess: false, done: false, colors: { santa: 5, princess: 7 }, resume: null, voyage: null, boat: false, hard: false };
const fresh = () => ({ ...FRESH, colors: { ...FRESH.colors } });
let data = fresh();
try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) data = { ...data, ...d, colors: { ...data.colors, ...d.colors } }; } catch { /* storage may be blocked */ }

export const saved = () => data;
export function keep(change) {
  Object.assign(data, change);
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* fine: this visit still counts */ }
}
export function forget() { data = fresh(); keep({}); }
