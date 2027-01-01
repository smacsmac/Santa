// Builds the dream while the game goes on: one helper does the land, another one everything that stands on it.
import { survey, beyond } from './land.js';
import { plant, rim } from './place.js';
import { noises, vapour, leaves, tree, stone, shapes, flower, horizon, wonder, KINDS } from './props.js';
import { sculpt } from './sculpt.js';
import { voices } from './voices.js';

export const JOBS = {
  land(tell) { const s = survey((t) => tell(t * 0.8)), p = plant(s); tell(0.95); const { noise, ripple, W } = noises(); return { H: s.H, whole: s.whole, lid: s.lid, roof: s.roof, land: s.land, info: s.info, ...p, rim: rim(s.height, beyond), noise, ripple, W, far: horizon(beyond) }; },
  props(tell) {
    const o = { vapour: vapour(), leaves: leaves(), trees: {}, stones: {}, people: {} }; tell(0.15);
    for (const k in KINDS) o.trees[k] = tree(k, 4); o.flower = flower(5, 0.03, 0.012); o.wonder = wonder(); tell(0.25);
    shapes.forEach((k, i) => { o.stones[k] = stone(k); tell(0.25 + (0.35 * (i + 1)) / shapes.length); });
    const who = Object.keys(sculpt); who.forEach((k, i) => { o.people[k] = sculpt[k](); tell(0.6 + (0.35 * (i + 1)) / who.length); });
    o.voices = voices(); return o;
  },
};
/** Everything that can be handed over without copying. */
const loads = (o, set = new Set()) => { if (!o || typeof o !== 'object') return set; if (ArrayBuffer.isView(o)) set.add(o.buffer); else for (const k in o) loads(o[k], set); return set; };
if (!self.document) self.onmessage = ({ data }) => { try { const out = JOBS[data](((t) => self.postMessage({ job: data, at: t }))); self.postMessage({ job: data, at: 1, out }, [...loads(out)]); } catch (e) { self.postMessage({ job: data, wrong: String(e?.stack ?? e) }); } };
