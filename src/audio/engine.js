// Sound engine: samples, envelopes, echo and a look-ahead sequencer.
import { RATE } from './samples.js';
import { buildSong } from './music.js';

// Per-instrument mix: volume, attack, release, echo send
const MIX = {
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
};
const FX = { move: 0.2, confirm: 0.34, deny: 0.3, jet: 0.6, slam: 0.75, laugh: 0.85 };

/** Wire up a context (live or offline) and return its playback functions. */
export function createMixer(ctx, samples) {
  const bank = {};
  for (const [k, s] of Object.entries(samples)) {
    const b = ctx.createBuffer(1, s.data.length, RATE);
    b.copyToChannel(s.data, 0);
    bank[k] = { buffer: b, base: s.base, loop: s.loop };
  }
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
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = bank[name].buffer;
    g.gain.value = FX[name];
    src.connect(g).connect(fx);
    if (name === 'laugh' || name === 'slam') { const q = ctx.createGain(); q.gain.value = 0.35; g.connect(q).connect(send); }
    src.start(when);
  }
  return { note, effect, music, master };
}

export class Sound {
  constructor(samples) {
    this.samples = samples;
    this.ctx = null;
    this.muted = false;
    this.playing = false;
  }
  /** Browsers only allow sound after a key press or a tap: call this from one. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { this.ctx = new AC({ latencyHint: 'interactive' }); } catch { return; }
      this.mixer = createMixer(this.ctx, this.samples);
      this.song = buildSong();
      this.mixer.master.gain.value = this.muted ? 0 : 0.8;
      if (this.wanted) this.playMusic();
      document.addEventListener('visibilitychange', () => (document.hidden ? this.ctx.suspend() : this.ctx.resume()));
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
  }
  play(name) { if (this.ctx) this.mixer.effect(name); }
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
  playMusic() {
    this.wanted = true;
    if (!this.ctx || this.playing) return;
    this.playing = true;
    this.origin = this.ctx.currentTime + 0.08; // clock time of song position 0
    this.index = 0;
    const tick = () => {
      const { events, loopStart, end, eighth } = this.song;
      while (true) {
        const e = events[this.index], at = this.origin + e.t * eighth;
        if (at > this.ctx.currentTime + 0.25) break;
        if (at > this.ctx.currentTime - 0.05) this.mixer.note(e, Math.max(at, this.ctx.currentTime), e.len * eighth);
        if (++this.index >= events.length) {
          this.index = events.findIndex((v) => v.t >= loopStart);
          this.origin += (end - loopStart) * eighth;
        }
      }
    };
    tick();
    this.timer = setInterval(tick, 40);
  }
}
