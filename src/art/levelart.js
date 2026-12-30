// Everything the levels need, painted in a background thread while the player
// is still in the menus. Where workers are not allowed, it is painted on demand.
import { santaFrames, heroFrames, flameFrames } from './santa.js';
import { penguinSet, crabSet, fishSet, elfSet, mouseSet } from './foes.js';
import { buildProps } from './props.js';
import { placeSteps } from './places.js';
import { templeSteps } from './temple.js';
import { princessFrames } from './princess.js';
import { knightFrames, GALLANT } from './knight.js';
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
import { buildLevelSamples } from '../audio/samples.js';

export const steps = [
  (a) => { a.santa = santaFrames(false); a.flames = flameFrames(); },
  (a) => { [a.santaJet, a.santa2Jet] = santaFrames(true, DYES.santa); },
  (a) => { a.princess = princessFrames(false); [a.princessJet, a.princess2Jet] = princessFrames(true, DYES.princess); },
  (a) => { a.knight = heroFrames(GALLANT, false, ['idle', 'sit', 'cheer']); [a.knightJet, a.knight2Jet] = knightFrames(true, DYES.knight); },
  (a) => { for (const g of ['guard', 'spike', 'thrower', 'flyer', 'beach', 'digger']) a[g] = penguinSet(g); a.warden = penguinSet('warden', 2.7); },
  (a) => { a.crab = crabSet(); a.fish = fishSet(); a.mouse = mouseSet(); a.elves = [0x38a058, 0xe05890, 0x4088d8, 0xe08830, 0x9058c8].map(elfSet); },
  (a) => { a.props = buildProps(); },
  ...placeSteps,
  ...templeSteps,
  crewSteps, pirateSteps, shipSteps, ...waterSteps, ...deckSteps, ...deepSteps, ...walkerSteps, ...townSteps, ...riverSteps, ...reindeerSteps, ...forestSteps,
  (a) => { a.samples = buildLevelSamples(); },
];

/** Buffers from the worker become canvases, a few at a time so the menus stay smooth. */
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
    try {
      const w = this.worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      w.onmessage = async ({ data }) => {
        if (this.local) return;
        if (!data.art) { this.progress = data.progress * 0.9; return; }
        w.terminate();
        this.finish(await revive(data.art, (p) => { this.progress = p; }));
      };
      w.onerror = () => { this.worker = null; if (this.wanted) this.paint(); };
    } catch { this.worker = null; }
  }
  /** The level is about to start: make sure someone is painting. */
  need() { this.wanted = true; if (!this.art && !this.worker) this.paint(); }
  async paint() {
    if (this.local) return;
    this.local = true;
    const art = {};
    for (const [i, step] of steps.entries()) { this.progress = i / steps.length; await new Promise((r) => setTimeout(r, 20)); step(art); }
    this.finish(art);
  }
  finish(art) { this.art = art; this.progress = 1; this.done(art); }
}
