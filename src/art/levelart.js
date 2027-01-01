// Everything the levels need, painted in a background thread while the player
// is still in the menus. Where workers are not allowed, it is painted on demand.
import { note, oops } from '../core/log.js';
import { santaFrames, heroFrames, flameFrames } from './santa.js';
import { penguinSet, crabSet, fishSet, elfSet, mouseSet } from './foes.js';
import { buildProps } from './props.js';
import { placeSteps } from './places.js';
import { templeSteps } from './temple.js';
import { princessFrames } from './princess.js';
import { knightFrames, GALLANT } from './knight.js';
import { elfFrames, elfFlights, HONEY } from './elf.js';
import { DYES } from './outfits.js';
import { crewSteps } from './crew.js';
import { pirateSteps, shipSteps } from './pirates.js';
import { waterSteps } from './waters.js';
import { deckSteps } from './deck.js';
import { deepSteps } from './deep.js';
import { walkerSteps } from './walkers.js';
import { townSteps } from './town.js';
import { riverSteps } from './river.js';
import { reindeerSteps } from './reindeer.js';
import { forestSteps } from './forest.js';
import { homeSteps } from './home.js';
import { citySteps } from './city.js';
import { courtSteps } from './court.js';
import { caveSteps } from './cave.js';
import { mineSteps } from './mine.js';
import { buildLevelSamples } from '../audio/samples.js';

/** From here on nothing needs what was painted before, and nothing before needs this. */
function scenery(a) { a.props = buildProps(); }
export const steps = [
  (a) => { a.santa = santaFrames(false); a.flames = flameFrames(); },
  (a) => { [a.santaJet, a.santa2Jet] = santaFrames(true, DYES.santa); },
  (a) => { a.princess = princessFrames(false); [a.princessJet, a.princess2Jet] = princessFrames(true, DYES.princess); },
  (a) => { a.knight = heroFrames(GALLANT, false, ['idle', 'sit', 'cheer']); [a.knightJet, a.knight2Jet] = knightFrames(true, DYES.knight); },
  (a) => { [a.elf, a.elf2] = elfFrames(DYES.elf); [a.elfJet, a.elf2Jet] = elfFlights(DYES.elf); },
  (a) => { for (const g of ['guard', 'spike', 'thrower', 'flyer', 'beach', 'digger']) a[g] = penguinSet(g); a.warden = penguinSet('warden', 2.7); },
  (a) => { a.crab = crabSet(); a.fish = fishSet(); a.mouse = mouseSet(); a.elves = [0x38a058, 0xe05890, 0x4088d8, 0xe08830, 0x9058c8].map((c, i) => (i === 4 ? elfSet(c, HONEY, 0x2c2a48) : elfSet(c))); },
  ...walkerSteps, ...townSteps, ...riverSteps, ...reindeerSteps, ...forestSteps, ...homeSteps, ...citySteps, ...courtSteps, ...caveSteps, ...mineSteps,
  scenery, ...placeSteps, ...templeSteps, crewSteps, pirateSteps, shipSteps, ...waterSteps, ...deckSteps, ...deepSteps,
  (a) => { a.samples = buildLevelSamples(); },
];

/** Two painters are done in half the time. */
export const parts = () => { const i = steps.indexOf(scenery); return i > 0 ? [steps.slice(0, i), steps.slice(i)] : [steps]; };

/** Buffers from the workers become canvases, a few at a time so the menus stay smooth. */
async function revive(tree, tell) {
  const jobs = [];
  (function walk(o) { for (const k of Object.keys(o)) { const v = o[k]; if (!v || typeof v !== 'object' || ArrayBuffer.isView(v)) continue; if (v.pixels) jobs.push([o, k, v]); else walk(v); } })(tree);
  let t = performance.now();
  for (const [i, [o, k, v]] of jobs.entries()) {
    const c = document.createElement('canvas');
    c.width = v.w;
    c.height = v.h;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(v.pixels), v.w, v.h), 0, 0);
    o[k] = c;
    if (performance.now() - t > 5) { tell(0.9 + (0.1 * i) / jobs.length); await new Promise((r) => setTimeout(r)); t = performance.now(); }
  }
  return tree;
}

export class LevelArt {
  constructor(done) {
    this.done = done;
    this.art = null;
    this.progress = 0;
    this.local = false;
    this.workers = []; this.born = this.moved = performance.now();
    try {
      const all = parts(), far = all.map(() => 0), art = {}; let left = all.length;
      const fail = (e) => { oops('a painter has given up:', e?.message ?? e ?? '?'); for (const w of this.workers) w.terminate(); this.workers = []; if (this.wanted) this.paint(); };
      this.workers = all.map((_, i) => {
        const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module', name: `${i}` });
        w.onmessage = async ({ data }) => {
          if (this.local) return; this.moved = performance.now();
          if (!data.art) { far[i] = data.progress; this.progress = Math.max(this.progress, (0.9 * far.reduce((a, b) => a + b)) / far.length); return; }
          w.terminate(); Object.assign(art, data.art);
          if (--left === 0) try { this.finish(await revive(art, (p) => { this.progress = p; })); } catch (e) { fail(e); }
        };
        w.onerror = fail; return w;
      });
    } catch { this.workers = []; }
  }
  /** The level is about to start: make sure someone is painting. */
  need() { this.wanted = true; if (!this.art && !this.workers.length) this.paint(); this.watch ??= setInterval(() => { if (this.art || this.local) clearInterval(this.watch); else if (!document.hidden && performance.now() - this.moved > 25000) { oops('the painters have fallen asleep at', this.progress); for (const w of this.workers) w.terminate(); this.workers = []; this.paint(); } }, 2000); }
  async paint() {
    if (this.local) return;
    this.local = true;
    const art = {};
    for (const [i, step] of steps.entries()) { this.progress = i / steps.length; await new Promise((r) => setTimeout(r, 20)); step(art); }
    this.finish(art);
  }
  finish(art) { if (this.art) return; note('painted in', Math.round(performance.now() - this.born), this.local ? 'ms, by hand' : 'ms'); this.art = art; this.progress = 1; this.done(art); }
}
