// What the game remembers between visits: friends made, the sabre colours of each
// player, the last star, the last gate passed at sea, how the crossing went, and
// every farm in Christmas Town.
import { note, oops } from './log.js';

const KEY = 'santa.save', SABERS = [{ santa: 5, princess: 7, elf: 4 }, { santa: 3, princess: 6, elf: 2 }];
const fresh = () => ({ princess: false, knight: false, elf: false, done: false, sabers: SABERS.map((c) => ({ ...c })), resume: null, voyage: null, boat: false, hard: false, level: 0, farms: [], farm: 0 });
let data = fresh(), mine; // mine: what this page has read or written last; undefined when it could not
/** Yesterday's farms, and those of the day before, in case anything ever happens to them. */
function spare(text) {
  const day = new Date().toISOString().slice(0, 10), last = localStorage.getItem(`${KEY}.day1`);
  if (last?.slice(0, 10) === day) return; if (last) localStorage.setItem(`${KEY}.day2`, last); localStorage.setItem(`${KEY}.day1`, `${day} ${text}`);
}
try {
  const text = localStorage.getItem(KEY), d = JSON.parse(text); mine = text;
  if (d?.farms?.length || d?.town) try { spare(text); } catch (e) { note('no room for a copy', e); }
  if (d) {
    const { colors: old, town, ...rest } = d, own = d.sabers ?? (old ? [old, { princess: old.princess }] : []); // there used to be one set of colours for everybody
    data = { ...data, ...rest, sabers: data.sabers.map((c, i) => ({ ...c, ...own[i] })) };
    // There used to be room for one farm only. It moves to the front of the list, and a copy of everything stays behind just in case
    if (town) { data.farms = [town, ...data.farms]; data.level = d.level ?? 2; if (!localStorage.getItem(`${KEY}.before`)) localStorage.setItem(`${KEY}.before`, text); }
  }
} catch (e) { oops('save not read', e); } // storage may be blocked
data.farms = (data.farms ?? []).filter(Boolean);

export const saved = () => data;
export function keep(change) {
  try { // the game may be open twice: what the other page has written since stays
    const now = localStorage.getItem(KEY); if (now && now !== mine) { const d = JSON.parse(now); if (Array.isArray(d?.farms) && mine !== undefined) { note('another page has saved'); Object.assign(data, d, { farms: d.farms.filter(Boolean) }); } }
  } catch { /* never mind */ }
  Object.assign(data, typeof change === 'function' ? change(data) : change);
  try { mine = JSON.stringify(data); localStorage.setItem(KEY, mine); } catch (e) { mine = undefined; oops('NOT SAVED', e); } // this visit still counts
}
/** seat: 0 or 1. Everybody's sabres are their own business. */
export function paint(seat, kind, color) { keep({ sabers: data.sabers.map((c, i) => (i === seat ? { ...c, [kind]: color } : c)) }); }
/** Farms have a list of their own, and are only thrown away from there. */
export const FARMS = 4;
export function keepFarm(i, farm) { keep((d) => { const farms = [...d.farms]; if (farms[i] && farms[i].seed !== farm.seed) { const k = farms.findIndex((f) => f.seed === farm.seed); i = k < 0 ? farms.length : k; } else i = Math.min(i, farms.length); farms[i] = farm; return { farms, farm: i }; }); return i; }
/** One farm becomes another: a new name, or somebody else in the igloo. */
export function changeFarm(i, how) { keep((d) => ({ farms: d.farms.map((f, k) => (k === i ? how(f) : f)) })); }
export function dropFarm(i) { const gone = data.farms[i]?.seed; note('a farm is thrown away', i + 1); keep((d) => ({ farms: d.farms.filter((f, k) => k !== i || f.seed !== gone), farm: 0 })); }
/** The story begins again; the farms stay, and so does whoever came home from the dream. */
export function forget() { data = { ...fresh(), farms: data.farms, elf: data.elf }; keep({}); }
