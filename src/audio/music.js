// "Silent Night, Loud Night" - title theme. E minor, 3/4, 184 bpm.
// The bell figure is the traditional Ukrainian "Shchedryk" (Leontovych, 1916,
// public domain); the melodies, bass and drums around it are original.
// Times are in eighth notes: six to a bar.

export const BPM = 184;
export const EIGHTH = 60 / BPM / 2;
const BAR = 6;

const NAMES = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
/** 'F#4' => MIDI number */
const n = (s) => NAMES[s.slice(0, -1)] + (Number(s.slice(-1)) + 1) * 12;

const CHORDS = {
  Em: ['E2', ['E3', 'G3', 'B3'], ['E4', 'G4', 'B4']],
  'Em/D': ['D2', ['E3', 'G3', 'B3'], ['E4', 'G4', 'B4']],
  C: ['C2', ['E3', 'G3', 'C4'], ['E4', 'G4', 'C5']],
  G: ['G1', ['D3', 'G3', 'B3'], ['D4', 'G4', 'B4']],
  D: ['D2', ['F#3', 'A3', 'D4'], ['F#4', 'A4', 'D5']],
  Am: ['A1', ['E3', 'A3', 'C4'], ['E4', 'A4', 'C5']],
  B: ['B1', ['F#3', 'B3', 'D#4'], ['F#4', 'B4', 'D#5']],
};

// Original hero melody, one bar per entry: [note, length in eighths] ...
const HERO = [
  [['E5', 3], ['F#5', 1], ['G5', 2]], [['G5', 3], ['F#5', 1], ['E5', 2]], [['D5', 4], ['B4', 2]], [['A4', 4], ['D5', 1], ['E5', 1]],
  [['E5', 3], ['F#5', 1], ['G5', 2]], [['A5', 3], ['G5', 1], ['E5', 2]], [['F#5', 3], ['E5', 1], ['F#5', 2]], [['D#5', 4], ['F#5', 2]],
  [['B5', 3], ['A5', 1], ['G5', 2]], [['G5', 3], ['F#5', 1], ['E5', 2]], [['B5', 3], ['A5', 1], ['G5', 2]], [['A5', 4], ['F#5', 2]],
  [['G5', 2], ['A5', 2], ['G5', 2]], [['F#5', 2], ['G5', 2], ['A5', 2]], [['B5', 6]], [['D#5', 1], ['F#5', 1], ['B5', 1], ['A5', 1], ['F#5', 1], ['D#5', 1]],
];
const HERO_CHORDS = ['Em', 'C', 'G', 'D', 'Em', 'C', 'D', 'B', 'Em', 'C', 'G', 'D', 'C', 'D', 'Em', 'B'];
// Counter-melody under the bells
const HORNS = [
  [['E4', 6]], [['D4', 6]], [['C4', 4], ['D4', 2]], [['B3', 6]], [['E4', 4], ['F#4', 2]], [['G4', 4], ['F#4', 2]], [['E4', 4], ['G4', 2]], [['F#4', 3], ['D#4', 3]],
];

export function buildSong() {
  const ev = [];
  const add = (bar, at, inst, note, len, vel = 1, o = {}) => ev.push({ t: bar * BAR + at, inst, midi: typeof note === 'string' ? n(note) : note, len, vel, ...o });

  const bells = (bar, up = 0, vel = 1, inst = 'bell') => {
    [['G5', 0, 2], ['F#5', 2, 1], ['G5', 3, 1], ['E5', 4, 2]].forEach(([s, t, l]) => add(bar, t, inst, n(s) + up, l, vel * (t === 0 ? 1 : 0.8), { pan: 0.2 }));
  };
  const melody = (bar, line, inst, vel, shift = 0, o) => line.forEach((notes, i) => { let t = 0; for (const [s, l] of notes) { add(bar + i, t, inst, n(s) + shift, l * 0.96, vel, o); t += l; } });
  const pad = (bar, ch, vel, inst = 'strings', len = BAR) => CHORDS[ch][1].forEach((s, i) => add(bar, 0, inst, s, len, vel, { pan: (i - 1) * 0.35 }));
  const gallop = (bar, ch, vel = 1) => {
    const r = n(CHORDS[ch][0]);
    [0, 1, 2, 3, 4, 5].forEach((t) => add(bar, t, 'bass', r + (t === 5 ? 12 : 0), 0.9, vel * (t % 2 ? 0.72 : 1)));
    [2.5, 4.5].forEach((t) => add(bar, t, 'bass', r, 0.45, vel * 0.6));
  };
  const chug = (bar, ch, vel = 1) => { const r = n(CHORDS[ch][0]) + 12; [0, 1, 1.5, 2, 3, 3.5, 4, 5].forEach((t) => add(bar, t, 'chug', r, 0.8, vel * (t % 2 === 0 ? 1 : 0.65), { pan: -0.25 })); };
  const arp = (bar, ch, vel = 1) => { const [a, b, c] = CHORDS[ch][2].map(n); [a, b, c, a + 12, c, b, a, b, c, a + 12, c, b].forEach((m, i) => add(bar, i / 2, 'bell', m, 0.5, vel * (i % 3 ? 0.6 : 0.9), { pan: Math.sin(i) * 0.5 })); };
  const drums = (bar, { fill = false, crash = false, ride = 'hat' } = {}) => {
    const odd = bar % 2;
    (odd ? [0, 3] : [0, 1.5]).forEach((t) => add(bar, t, 'kick', 60, 1, 1));
    if (!fill) {
      add(bar, 2, 'snare', 60, 1, odd ? 0.55 : 0.95);
      if (odd) add(bar, 4, 'snare', 60, 1, 1);
      for (let t = 0; t < 6; t++) add(bar, t, t === 5 && odd ? 'open' : ride, 60, 1, t % 2 ? 0.45 : 0.75, { pan: 0.3 });
    } else {
      [0, 1, 1.5, 2].forEach((t) => add(bar, t, 'snare', 60, 1, 0.6 + t * 0.1));
      [[2.5, 57], [3, 57], [3.5, 52], [4, 52], [4.5, 47], [5, 47], [5.5, 43]].forEach(([t, m], i) => add(bar, t, 'tom', m, 1, 0.95, { pan: 0.4 - i * 0.13 }));
    }
    if (crash) add(bar, 0, 'crash', 60, 1, 0.8, { pan: -0.3 });
  };
  const sleigh = (bar, vel = 0.7) => [0, 2, 3, 4].forEach((t) => add(bar, t, 'sleigh', 60, 1, vel * (t ? 0.7 : 1), { pan: -0.4 }));

  let b = 0;
  // Intro: a lone music box in the snow... then the drums of war (8 bars)
  for (let i = 0; i < 8; i++) {
    bells(b + i, 0, 0.9);
    sleigh(b + i, 0.6);
    if (i >= 2) add(b + i, 0, 'timpani', ['E2', 'D2', 'C2', 'B1'][i % 4], 6, 0.5 + i * 0.05);
    if (i >= 4) { pad(b + i, ['Em', 'Em/D', 'C', 'B'][i - 4], 0.4 + (i - 4) * 0.12); pad(b + i, ['Em', 'Em/D', 'C', 'B'][i - 4], 0.5, 'choir'); }
    if (i === 6) [3, 4, 5].forEach((t) => add(b + i, t, 'timpani', 'E2', 1, 0.8));
  }
  drums(b + 7, { fill: true });
  b += 8;
  const loopStart = b * BAR;

  // A: bells over the full band (16 bars)
  const fall = ['Em', 'Em/D', 'C', 'B'];
  for (let i = 0; i < 16; i++) {
    const ch = fall[i % 4];
    bells(b + i, 0, 1);
    if (i >= 8) bells(b + i, -12, 0.55, 'lead');
    gallop(b + i, ch);
    chug(b + i, ch, i < 8 ? 0.7 : 0.95);
    pad(b + i, ch, 0.5);
    drums(b + i, { crash: i % 8 === 0, fill: i === 15 });
    sleigh(b + i, 0.5);
  }
  melody(b, HORNS, 'brass', 0.75);
  melody(b + 8, HORNS, 'brass', 0.95);
  b += 16;

  // B: the hero melody (16 bars)
  for (let i = 0; i < 16; i++) {
    const ch = HERO_CHORDS[i];
    gallop(b + i, ch);
    chug(b + i, ch, 0.7);
    pad(b + i, ch, 0.62);
    arp(b + i, ch, 0.42);
    drums(b + i, { crash: i % 8 === 0, fill: i === 7 || i === 15 });
  }
  melody(b, HERO, 'lead', 0.95, 0, { vib: 1 });
  melody(b, HERO, 'brass', 0.45, -12);
  b += 16;

  // C: the chase - the bells climb while the orchestra strikes (8 bars)
  const climb = [['Em', 0], ['Em', 0], ['C', 5], ['C', 5], ['Am', 5], ['Am', 5], ['B', null], ['B', null]];
  climb.forEach(([ch, up], i) => {
    if (up !== null) { bells(b + i, up, 0.95); bells(b + i, up - 12, 0.6, 'lead'); }
    gallop(b + i, ch, 1);
    add(b + i, 0, 'hit', n(CHORDS[ch][0]) + 24, 3, 0.85);
    if (i % 2) add(b + i, 3, 'hit', n(CHORDS[ch][0]) + 24, 2, 0.7);
    pad(b + i, ch, 0.55, 'choir');
    drums(b + i, { crash: i === 0, fill: i === 7 });
    sleigh(b + i, 0.5);
  });
  // Run up the harmonic minor scale into the reprise
  ['B4', 'C5', 'D#5', 'E5', 'F#5', 'G5', 'A5', 'B5', 'C6', 'D#6', 'E6', 'F#6'].forEach((s, i) => { add(b + 6, i, 'strings', s, 1.1, 0.75); add(b + 6, i, 'bell', s, 1, 0.7); });
  b += 8;

  // B again, with the bells ringing over the hero melody (16 bars)
  for (let i = 0; i < 16; i++) {
    const ch = HERO_CHORDS[i];
    gallop(b + i, ch);
    chug(b + i, ch, 0.9);
    pad(b + i, ch, 0.5);
    pad(b + i, ch, 0.42, 'choir');
    drums(b + i, { crash: i % 4 === 0, fill: i === 15 });
    sleigh(b + i, 0.55);
    if (ch === 'Em' || ch === 'C') bells(b + i, 0, 0.6); else arp(b + i, ch, 0.4);
  }
  melody(b, HERO, 'lead', 0.95, 0, { vib: 1 });
  melody(b, HERO, 'brass', 0.6, -12);
  b += 16;

  // Breath before the loop: bells alone, then the fill (4 bars)
  for (let i = 0; i < 4; i++) {
    bells(b + i, 0, 1);
    sleigh(b + i, 0.6);
    pad(b + i, fall[i], 0.4, 'choir');
    add(b + i, 0, 'timpani', ['E2', 'D2', 'C2', 'B1'][i], 6, 0.8);
  }
  drums(b + 3, { fill: true });
  b += 4;

  ev.sort((p, q) => p.t - q.t);
  return { events: ev, loopStart, end: b * BAR, eighth: EIGHTH };
}
