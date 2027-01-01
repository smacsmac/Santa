// Sound engine: samples, envelopes, echo and a look-ahead sequencer.
import { RATE } from './samples.js';
import { buildSong } from './music.js';
import { SONGS, STINGS } from './songs.js';

// Per-instrument mix: volume, attack, release, echo send
export const MIX = {
  bell: { v: 0.3, a: 0.001, r: 0.5, e: 0.5, ring: true },
  strings: { v: 0.105, a: 0.07, r: 0.16, e: 0.35 },
  choir: { v: 0.13, a: 0.1, r: 0.25, e: 0.5 },
  brass: { v: 0.2, a: 0.012, r: 0.09, e: 0.3 },
  lead: { v: 0.21, a: 0.006, r: 0.07, e: 0.4 },
  chug: { v: 0.17, a: 0.002, r: 0.03, e: 0.06 },
  bass: { v: 0.4, a: 0.002, r: 0.04, e: 0 },
  hit: { v: 0.34, a: 0.002, r: 0.2, e: 0.45 },
  timpani: { v: 0.5, a: 0.001, r: 0.4, e: 0.3, ring: true },
  kick: { v: 0.62, ring: true, e: 0 }, snare: { v: 0.36, ring: true, e: 0.14 }, tom: { v: 0.46, ring: true, e: 0.18 },
  hat: { v: 0.12, ring: true, e: 0 }, open: { v: 0.12, ring: true, e: 0 }, crash: { v: 0.2, ring: true, e: 0.2 }, sleigh: { v: 0.12, ring: true, e: 0.25 },
  pizz: { v: 0.32, ring: true, e: 0.25 }, flute: { v: 0.2, a: 0.03, r: 0.1, e: 0.45 }, steel: { v: 0.3, ring: true, e: 0.35 }, shake: { v: 0.13, ring: true, e: 0 }, clave: { v: 0.1, ring: true, e: 0.2 },
};
const FX = { move: 0.2, confirm: 0.34, deny: 0.3, jet: 0.6, slam: 0.75, laugh: 0.85, jump: 0.2, land: 0.3, stomp: 0.5, honk: 0.34, crack: 0.5, candy: 0.2, heal: 0.34, fuel: 0.4, ouch: 0.6, splash: 0.5, glass: 0.65, boing: 0.5, door: 0.5, squeak: 0.3, star: 0.34, throw: 0.3, tumble: 0.42, alert: 0.16, pop: 0.4, burn: 0.3, roll: 0.75, puff: 0.4, swing: 0.34, zap: 0.4, ignite: 0.5, hum: 0.13, surf: 0.1, swish: 0.2, force: 0.62, grind: 0.6, launch: 0.68, quack: 0.36, horn: 0.34, clunk: 0.8, thunder: 0.6, surge: 0.4, dive: 0.42, parry: 0.4, laugh2: 0.4, dig: 0.65, chop: 1, clink: 0.85, coin: 0.2, plant: 0.45, creak: 0.3, knock: 0.85, talk: 0.05, hum2: 0.3, plop: 0.4, drop: 0.28, bite: 0.34, reel: 0.42, brook: 0.09, hoof: 0.5, bells: 0.17, snort: 0.3, whistle: 0.26, squirt: 0.36, bubble: 0.3, chirp: 0.1 };

/** Wire up a context (live or offline) and return its playback functions. */
export function createMixer(ctx, samples) {
  const bank = {};
  const load = (set) => {
    for (const [k, s] of Object.entries(set)) {
      const b = ctx.createBuffer(1, s.data.length, RATE);
      b.copyToChannel(s.data, 0);
      bank[k] = { buffer: b, base: s.base, loop: s.loop };
    }
  };
  load(samples);
  const node = (type, set = {}) => { const x = ctx[`create${type}`](); for (const [k, v] of Object.entries(set)) { if (x[k] instanceof AudioParam) x[k].value = v; else x[k] = v; } return x; };
  const master = node('Gain', { gain: 0.8 }), limiter = node('DynamicsCompressor', { threshold: -8, knee: 6, ratio: 8, attack: 0.003, release: 0.16 });
  const music = node('Gain'), fx = node('Gain'), tone = node('BiquadFilter', { type: 'lowpass', frequency: 11500, Q: 0.5 });
  music.connect(tone).connect(limiter);
  fx.connect(limiter);
  limiter.connect(master).connect(ctx.destination);
  // Echo, darker on every repeat and swinging from side to side
  const send = node('Gain'), dl = ctx.createDelay(1), dr = ctx.createDelay(1), lp = node('BiquadFilter', { type: 'lowpass', frequency: 3400 }), fb = node('Gain', { gain: 0.36 }), wet = node('Gain', { gain: 0.55 });
  dl.delayTime.value = dr.delayTime.value = 0.163 * 1.5;
  const pl = node('StereoPanner', { pan: -0.6 }), pr = node('StereoPanner', { pan: 0.6 });
  send.connect(lp).connect(dl);
  dl.connect(pl).connect(wet);
  dl.connect(dr);
  dr.connect(pr).connect(wet);
  dr.connect(fb).connect(lp);
  wet.connect(tone);

  function note(e, when, dur) {
    if (!bank[e.inst]) return;
    const m = MIX[e.inst], s = bank[e.inst], src = ctx.createBufferSource(), g = ctx.createGain(), pan = ctx.createStereoPanner();
    src.buffer = s.buffer;
    if (s.base) src.playbackRate.value = (440 * 2 ** ((e.midi - 69) / 12)) / s.base;
    if (s.loop) { src.loop = true; [src.loopStart, src.loopEnd] = s.loop; }
    const vol = m.v * e.vel, a = m.a ?? 0.001;
    pan.pan.value = e.pan ?? 0;
    src.connect(g).connect(pan).connect(music);
    if (m.e) { const q = ctx.createGain(); q.gain.value = m.e; pan.connect(q).connect(send); }
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(vol, when + a);
    if (e.vib && dur > 0.3) {
      const lfo = ctx.createOscillator(), depth = ctx.createGain();
      lfo.frequency.value = 5.8;
      depth.gain.setValueAtTime(0, when + 0.16);
      depth.gain.linearRampToValueAtTime(20, when + 0.36);
      lfo.connect(depth).connect(src.detune);
      lfo.start(when);
      lfo.stop(when + dur + 0.3);
    }
    src.start(when);
    if (!m.ring) {
      const end = when + Math.max(dur, a + 0.01);
      g.gain.setValueAtTime(vol, end);
      g.gain.linearRampToValueAtTime(0, end + m.r);
      src.stop(end + m.r + 0.02);
    }
  }
  function effect(name, when = ctx.currentTime) {
    if (!bank[name]) return;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = bank[name].buffer;
    g.gain.value = FX[name];
    src.connect(g).connect(fx);
    if (name === 'laugh' || name === 'slam') { const q = ctx.createGain(); q.gain.value = 0.35; g.connect(q).connect(send); }
    src.start(when);
  }
  /** A steady noise that can be faded in and out; returns its volume control. */
  function loop(name) {
    const s = bank[name], src = ctx.createBufferSource(), g = node('Gain', { gain: 0 });
    src.buffer = s.buffer;
    src.loop = true;
    src.connect(g).connect(fx);
    src.start();
    return (v) => g.gain.setTargetAtTime(v * FX[name], ctx.currentTime, 0.05);
  }
  return { note, effect, loop, load, has: (name) => name in bank, music, master, bank, fx, send };
}

export class Sound {
  constructor(samples) {
    this.samples = samples;
    this.ctx = null;
    this.muted = false;
    this.playing = false;
    this.quiet = false; // set while a cut-scene is being skipped
    this.songs = {};
    this.loops = {};
  }
  /** More samples, once the level has been built. */
  add(samples) { Object.assign(this.samples, samples); this.mixer?.load(samples); }
  /** Browsers only allow sound after a key press or a tap: call this from one. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { this.ctx = new AC({ latencyHint: 'interactive' }); } catch { return; }
      this.mixer = createMixer(this.ctx, this.samples);
      this.mixer.master.gain.value = this.muted ? 0 : 0.8;
      if (this.wanted) this.playMusic(this.wanted);
      document.addEventListener('visibilitychange', () => (document.hidden ? this.ctx.suspend() : this.ctx.resume()));
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
  }
  play(name) { if (this.ctx && !this.quiet) this.mixer.effect(name); }
  /** Continuous sound at a volume from 0 to 1. */
  loop(name, v) {
    if (!this.ctx || !this.mixer.has(name)) return;
    const l = (this.loops[name] ??= { set: this.mixer.loop(name), v: 0 });
    if (Math.abs(l.v - v) > 0.02 || (!v && l.v)) { l.set(v); l.v = v; }
  }
  hush() { for (const name of Object.keys(this.loops)) this.loop(name, 0); }
  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.mixer.master.gain.setTargetAtTime(this.muted ? 0 : 0.8, this.ctx.currentTime, 0.02);
    return this.muted;
  }
  /** Lower the music under a voice or a big effect. */
  duck(level, seconds) {
    if (!this.ctx) return;
    const g = this.mixer.music.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(level, t, 0.04);
    g.setTargetAtTime(1, t + seconds, 0.35);
  }
  /** Start a song by name; does nothing if it is already playing. */
  playMusic(name = 'title') {
    if (this.wanted === name && this.playing) return;
    this.wanted = name;
    if (!this.ctx) return;
    clearInterval(this.timer);
    this.playing = false;
    if (this.quiet) return; // a skipped cut-scene only starts the last song it asks for
    this.playing = true;
    const song = (this.songs[name] ??= name === 'title' ? buildSong() : SONGS[name]());
    let origin = this.ctx.currentTime + 0.08, index = 0; // clock time of song position 0
    const tick = () => {
      const { events, loopStart, end, eighth } = song;
      while (true) {
        const e = events[index], at = origin + e.t * eighth;
        if (at > this.ctx.currentTime + 0.25) break;
        if (at > this.ctx.currentTime - 0.05) this.mixer.note(e, Math.max(at, this.ctx.currentTime), e.len * eighth);
        if (++index >= events.length) {
          index = events.findIndex((v) => v.t >= loopStart);
          origin += (end - loopStart) * eighth;
        }
        this.index = index;
      }
    };
    tick();
    this.timer = setInterval(tick, 40);
  }
  stopMusic() { clearInterval(this.timer); this.playing = false; this.wanted = null; }
  /** A short phrase over (or instead of) the music. */
  sting(name) {
    if (!this.ctx || this.quiet) return;
    const { events, eighth } = STINGS[name](), t0 = this.ctx.currentTime + 0.04;
    for (const e of events) this.mixer.note(e, t0 + e.t * eighth, e.len * eighth);
  }
}
