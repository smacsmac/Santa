// Music for the levels. The tunes are old carols, all in the public domain:
//  cells, boss - God Rest Ye Merry, Gentlemen (England, 18th century or earlier)
//  works       - Deck the Halls (Wales, 16th century), plus an original second theme
//  island      - Jingle Bells (J. L. Pierpont, 1857), as a calypso
//  sunset      - Silent Night (F. X. Gruber, 1818)
//  temple      - We Three Kings (J. H. Hopkins Jr., 1857), as a caravan march
//  sail        - I Saw Three Ships (England, 17th century), as a sailors' jig, plus an original second theme
//  captain     - the same ships again, under a black flag
//  ice         - Good King Wenceslas (the tune is from the 13th century), on frozen bells
//  night       - Carol of the Bells (M. Leontovych, 1916), plus an original second theme
//  farm        - O Tannenbaum (Germany, 16th century), for a quiet morning, plus an original second theme
//  river       - The Holly and the Ivy (England, traditional), with running water in the left hand, plus an original second theme
//  forest      - Es ist ein Ros entsprungen (Germany, 1599), as quiet as falling snow, plus an original second theme
//  inn         - Ding Dong Merrily on High (T. Arbeau's dance book, 1589), as the dance it used to be
//  town        - Joy to the World (tune from 1839 by L. Mason, after G. F. Handel), for a morning at the market, plus an original second theme
//  castle      - Greensleeves, or What Child Is This (England, 16th century), as a waltz for the harp
// Arrangements are original. Times are in eighth notes.

const NAMES = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
export const n = (s) => NAMES[s.slice(0, -1)] + (Number(s.slice(-1)) + 1) * 12;
/** 'E4:2 G4:1' => [[midi, length], ...]; '-' is a rest. */
export const tune = (s) => s.trim().split(/[\s|]+/).map((v) => { const [p, l] = v.split(':'); return [p === '-' ? null : n(p), Number(l ?? 2)]; });
// Root, then a close triad
export const CHORD = {
  Em: ['E', 'E3', 'G3', 'B3'], D: ['D', 'D3', 'F#3', 'A3'], C: ['C', 'C3', 'E3', 'G3'], B: ['B', 'D#3', 'F#3', 'B3'], Am: ['A', 'E3', 'A3', 'C4'], G: ['G', 'D3', 'G3', 'B3'],
  A: ['A', 'E3', 'A3', 'C#4'], F: ['F', 'F3', 'A3', 'C4'], Dm: ['D', 'D3', 'F3', 'A3'],
};
export const root = (c) => { const m = n(CHORD[c][0] + '1'); return m < 31 ? m + 12 : m; };

/** A little arranger: `bar` moves forward as parts are written. */
export function score(bpm, beats = 8) {
  const ev = [], S = {
    bar: 0,
    add: (at, inst, midi, len, vel = 1, o = {}) => ev.push({ t: S.bar * beats + at, inst, midi, len, vel, ...o }),
    line(notes, inst, vel, shift = 0, o = {}, start = 0) { let t = start; for (const [m, l] of notes) { if (m !== null) S.add(t, inst, m + shift, l * 0.92, vel, o); t += l; } },
    /** Run fn(chord, start, length, bar index) for each half or whole bar. */
    each(chords, fn) { chords.forEach((c, i) => [].concat(c).forEach((ch, j, a) => fn(ch, i * beats + (j * beats) / a.length, beats / a.length, i))); },
    pad(chords, inst, vel, up = 0) { S.each(chords, (c, t, l) => CHORD[c].slice(1).forEach((p, k) => S.add(t, inst, n(p) + up, l, vel, { pan: (k - 1) * 0.35 }))); },
    /** Drum pattern strings, one character per eighth: x loud, o soft. */
    drums(bars, map, from = 0) { for (let i = from; i < bars; i++) for (const [inst, pat] of Object.entries(map)) [...pat].forEach((ch, k) => { if (k < beats && ch !== '.') S.add(i * beats + k * (beats / pat.length), inst, inst === 'tom' ? 50 : 60, 1, ch === 'x' ? 1 : 0.5, { pan: inst === 'hat' || inst === 'shake' ? 0.3 : 0 }); }); },
    end: (loopBar) => ({ events: ev.sort((a, b) => a.t - b.t), loopStart: loopBar * beats, end: S.bar * beats, eighth: 60 / bpm / 2 }),
  };
  return S;
}

const MERRY = tune('E4 | E4 B4 B4 A4 | G4 F#4 E4 D4 | E4 F#4 G4 A4 | B4:6 E4 | E4 B4 B4 A4 | G4 F#4 E4 D4 | E4 F#4 G4 A4 | B4:6 B4 | C5 A4 B4 C5 | D5 E5 B4 A4 | G4 E4 F#4 G4 | A4:4 G4 A4 | B4:4 C5 B4 | B4 A4 G4 F#4 | E4:4 G4:1 F#4:1 E4 | A4:4 G4 A4 | B4 C5 D5 E5 | B4 A4 G4 F#4 | E4:6');
const MERRY_CHORDS = ['Em', ['Em', 'D'], 'C', 'B', 'Em', ['Em', 'D'], 'C', 'B', 'Am', 'G', 'Em', 'D', 'G', ['Em', 'B'], 'C', 'D', 'G', ['Em', 'B'], 'Em', 'B'];
function merry(bpm, heavy) {
  const s = score(bpm), round = [...MERRY.slice(1), [null, 8], MERRY[0]]; // the pick-up note leads back into the loop
  const walk = (chords, vel) => s.each(chords, (c, t, l) => { for (let k = 0; k < l; k += 2) s.add(t + k, 'pizz', root(c) + 12 + [0, 7, 12, 7][(k / 2) % 4], 1.4, vel * (k % 4 ? 0.75 : 1)); });
  const gallop = (chords, vel) => s.each(chords, (c, t, l) => { for (let k = 0; k < l; k++) { s.add(t + k, 'bass', root(c) + (k % 8 === 7 ? 12 : 0), 0.9, vel * (k % 2 ? 0.7 : 1)); if (k % 2 === 0) s.add(t + k + 0.5, 'chug', root(c) + 12, 0.5, vel * 0.55, { pan: -0.25 }); s.add(t + k, 'chug', root(c) + 12, 0.8, vel * (k % 2 ? 0.55 : 0.9), { pan: -0.25 }); } });
  // Tiptoe
  if (!heavy) {
    walk(['Em', 'Em', 'C', 'B'], 1);
    s.drums(4, { shake: 'x.o.x.o.' });
    s.line(tune('-:6 B5:1 G5:1 | E5:2 -:6 | -:6 C6:1 A5:1 | F#5:2 -:6'), 'bell', 0.5, 0, { pan: 0.3 });
    s.bar = 4;
    s.line([MERRY[0], ...round], 'flute', 0.9, 12, { vib: 1 }, -2);
    walk(MERRY_CHORDS, 0.95);
    s.pad(MERRY_CHORDS.slice(0, 20), 'strings', 0.32);
    s.drums(20, { shake: 'xoxoxoxo', kick: 'x.......', snare: '....o...' });
    s.each(MERRY_CHORDS, (c, t, l, i) => { if (i % 4 === 3) s.add(t, 'bell', n(CHORD[c][3]) + 24, 4, 0.5); });
    s.drums(20, { tom: '....xxxx' }, 19);
    s.bar = 24;
  }
  // The band joins in
  s.line(round, 'lead', 0.85, 12, { vib: 1 });
  s.line(round, 'brass', 0.62);
  gallop(MERRY_CHORDS, 0.95);
  s.pad(MERRY_CHORDS, 'choir', heavy ? 0.6 : 0.42);
  s.drums(20, { kick: heavy ? 'x.x.x.xx' : 'x..xx...', snare: heavy ? '..x...x.' : '..x...x.', hat: 'xoxoxoxo', sleigh: 'x.o.x.o.' });
  s.each(MERRY_CHORDS, (c, t, l, i) => { if (i % 4 === 0) { s.add(t, 'crash', 60, 1, 0.7, { pan: -0.3 }); s.add(t, 'hit', root(c) + 24, 3, 0.7); } });
  s.drums(20, { tom: 'xxxxxxxx' }, 19);
  s.bar += 20;
  return s.end(heavy ? 0 : 4);
}

function works() {
  const s = score(166), HALLS = 'D5:3 C5:1 B4 A4 | G4 A4 B4 G4 | A4:1 B4:1 C5:1 A4:1 B4:3 A4:1 | G4 F#4 G4:4';
  const deck = tune(`${HALLS} | ${HALLS} | A4:3 B4:1 C5 A4 | B4:3 C5:1 D5 A4 | B4:1 C#5:1 D5 E5:1 F#5:1 G5 | F#5 E5 D5:4 | D5:3 C5:1 B4 A4 | G4 A4 B4 G4 | E5:1 E5:1 E5:1 E5:1 D5:3 C5:1 | B4 A4 G4:4`);
  const chords = ['G', 'G', ['D', 'G'], ['D', 'G'], 'G', 'G', ['D', 'G'], ['D', 'G'], 'D', ['G', 'D'], ['G', 'A'], ['A', 'D'], 'G', 'G', ['C', 'G'], ['D', 'G']];
  const engine = (list, v) => { s.each(list, (c, t, l) => { for (let k = 0; k < l; k++) { s.add(t + k, 'bass', root(c) + (k % 4 === 3 ? 12 : 0), 0.9, v * (k % 2 ? 0.75 : 1)); s.add(t + k, 'chug', root(c) + 12, 0.7, v * (k % 2 ? 0.5 : 0.85), { pan: -0.25 }); } }); s.drums(list.length, { kick: 'x..x.x..', snare: '..x...x.', hat: 'xoxoxoxo', sleigh: 'x.o.x.o.' }); };
  const arp = (list, v) => s.each(list, (c, t, l) => { const p = CHORD[c].slice(1).map(n); for (let k = 0; k < l * 2; k++) s.add(t + k / 2, 'bell', p[[0, 1, 2, 1][k % 4]] + 24 + (k % 8 === 6 ? 12 : 0), 0.5, v * (k % 4 ? 0.6 : 1), { pan: Math.sin(k) * 0.5 }); });
  // Lift-off
  engine(['Em', 'C', 'D', 'D'], 0.9); s.pad(['Em', 'C', 'D', 'D'], 'brass', 0.45, 12); s.add(0, 'crash', 60, 1, 1); s.drums(4, { tom: 'xxxxxxxx' }, 3); s.bar = 4;
  // Deck the halls
  engine(chords, 1); s.line(deck, 'lead', 0.8, 0, { vib: 1 }); s.line(deck, 'bell', 0.6, 12); s.pad(chords, 'strings', 0.42); s.add(0, 'crash', 60, 1, 0.9); s.bar = 20;
  // Wide-open sky: an original melody
  const sky = ['Em', 'C', 'G', 'D', 'Em', 'C', 'Am', 'D'], over = tune('E5:3 D5:1 E5 G5 | G5:3 F#5:1 E5:4 | D5:3 B4:1 D5 G5 | F#5:6 D5 | E5:3 D5:1 E5 G5 | C6:3 B5:1 A5:4 | A5 G5 F#5 E5 | D5:4 F#5 A5');
  for (let r = 0; r < 2; r++) { engine(sky, 1); arp(sky, 0.4); s.line(over, r ? 'lead' : 'brass', r ? 0.9 : 0.8, r ? 0 : -12, { vib: 1 }); if (r) s.line(over, 'brass', 0.45, -12); s.pad(sky, 'choir', 0.45); s.add(0, 'crash', 60, 1, 0.9); s.drums(8, { tom: '....xxxx' }, 7); s.bar += 8; }
  return s.end(4);
}

function island() {
  const s = score(132);
  const verse = tune('G4 E5 D5 C5 | G4:6 G4:1 G4:1 | G4 E5 D5 C5 | A4:8 | A4 F5 E5 D5 | B4:8 | G5 G5 F5 D5 | E5:8 | G4 E5 D5 C5 | G4:8 | G4 E5 D5 C5 | A4:6 A4 | A4 F5 E5 D5 | G5 G5 G5 G5 | A5 G5 F5 D5 | C5:4 G5:4');
  const vc = ['C', 'C', 'C', 'F', 'F', 'G', 'G', 'C', 'C', 'C', 'C', 'F', 'F', 'G', 'G', ['C', 'G']];
  const chorus = tune('E5 E5 E5:3 G5:1 | E5 E5 E5:4 | E5 G5 C5:3 D5:1 | E5:8 | F5 F5 F5:3 F5:1 | F5 E5 E5 E5:1 E5:1 | E5 D5 D5 E5 | D5:4 G5:4 | E5 E5 E5:3 G5:1 | E5 E5 E5:4 | E5 G5 C5:3 D5:1 | E5:8 | F5 F5 F5:3 F5:1 | F5 E5 E5 E5:1 E5:1 | G5 G5 F5 D5 | C5:8');
  const cc = ['C', 'C', 'C', 'C', 'F', 'C', 'Dm', 'G', 'C', 'C', 'C', 'C', 'F', 'C', 'G', 'C'];
  const calypso = (list, v) => {
    s.each(list, (c, t, l) => { const r = root(c); for (const [k, up, len] of [[0, 0, 2.6], [3, 7, 0.9], [4, 12, 1.8], [6, 7, 1.8]]) if (k < l) s.add(t + k, 'bass', r + up, len, v); for (const k of [1, 3, 5, 7]) if (k < l) CHORD[c].slice(1).forEach((p, i) => s.add(t + k, 'pizz', n(p) + 12, 0.8, v * 0.42, { pan: 0.35 - i * 0.2 })); });
    s.drums(list.length, { kick: 'x...x...', shake: 'xoxxoxxo', snare: '...o..x.', clave: 'x..x..x...x.x...', tom: '......o.' });
  };
  calypso(['C', 'F', 'G', 'C'], 0.9); s.line(tune('-:2 G5:1 E5:1 C5 E5 | F5:3 A5:1 G5:4 | -:2 G5:1 F5:1 D5 B4 | C5:3 E5:1 C5:4'), 'steel', 0.8); s.bar = 4;
  calypso(vc, 1); s.line(verse, 'steel', 1); s.line(verse, 'flute', 0.4, 12, { vib: 1 }); s.bar = 20;
  calypso(cc, 1); s.line(chorus, 'steel', 1); s.line(chorus, 'steel', 0.45, -12, { pan: -0.4 }); s.pad(cc, 'strings', 0.32, 12); s.drums(16, { sleigh: 'x.x.x.x.' }); s.add(0, 'crash', 60, 1, 0.5); s.bar = 36;
  // Breeze: steel pans answer each other
  const bc = ['F', 'C', 'G', 'C', 'F', 'C', 'G', 'G'];
  calypso(bc, 1); s.line(tune('A5:3 G5:1 F5 A5 | G5:3 E5:1 C5:4 | D5:1 E5:1 F5:1 G5:1 B5 G5 | E5:3 G5:1 C6:4 | A5:3 G5:1 F5 C6 | B5 G5 E5:4 | F5 D5 G5 F5 | D5:4 G4:1 A4:1 B4:1 D5:1'), 'steel', 0.95); s.bar = 44;
  return s.end(4);
}

function sunset() {
  const s = score(100, 6);
  const a = 'G4:3 A4:1 G4:2 | E4:6', line = tune(`${a} | ${a} | D5:4 D5:2 | B4:6 | C5:4 C5:2 | G4:6 | A4:4 A4:2 | C5:3 B4:1 A4:2 | ${a} | A4:4 A4:2 | C5:3 B4:1 A4:2 | ${a} | D5:4 D5:2 | F5:3 D5:1 B4:2 | C5:6 | E5:6 | C5 G4 E4 | G4:3 F4:1 D4:2 | C4:6 | -:6`);
  const c = ['C', 'C', 'C', 'C', 'G', 'G', 'C', 'C', 'F', 'F', 'C', 'C', 'F', 'F', 'C', 'C', 'G', 'G', 'C', 'C', 'C', 'G', 'C', 'C'];
  for (let r = 0; r < 2; r++) {
    s.line(line, 'bell', 0.85, 12);
    s.each(c, (ch, t) => { const p = CHORD[ch].slice(1).map(n); [0, 1, 2, 1, 2, 1].forEach((k, i) => s.add(t + i, 'pizz', p[k] + 12, 1.6, i ? 0.32 : 0.45, { pan: 0.3 })); if (r) s.add(t, 'bass', root(ch), 5, 0.4); });
    if (r) { s.pad(c, 'strings', 0.55); s.pad(c, 'choir', 0.4, 12); s.line(line, 'flute', 0.5, 0, { vib: 1 }); }
    s.bar += 24;
  }
  return louder(s.end(0), 1.9); // few instruments, so each may speak up
}
/** Torchlight and old stones: hand drums, plucked strings, and three kings on their way. */
function temple() {
  const s = score(104, 6);
  const verse = 'B4:2 A4:1 G4:2 E4:1 | F#4:1 G4:1 F#4:1 E4:3', road = 'G4:2 G4:1 G4:2 D4:1 | G4:2 E4:1 G4:3';
  const line = tune(`${verse} | ${verse} | G4:2 G4:1 A4:2 A4:1 | B4:2 B4:1 D5:1 C5:1 B4:1 | A4:1 B4:1 A4:1 G4:2 F#4:1 | E4:6`), star = tune(`${road} | ${road} | G4:2 G4:1 A4:2 B4:1 | C5:2 B4:1 A4:2 B4:1 | ${road}`);
  const vc = ['Em', ['B', 'Em'], 'Em', ['B', 'Em'], ['G', 'D'], 'G', ['Am', 'B'], 'Em'], rc = ['G', ['C', 'G'], 'G', ['C', 'G'], ['G', 'D'], ['C', 'D'], 'G', ['C', 'G']];
  const march = (list, v) => {
    s.each(list, (c, t, l) => { const r = root(c); s.add(t, 'bass', r, 1.8, v); s.add(t + 2, 'bass', r + 7, 0.9, v * 0.7); if (l > 3) { s.add(t + 3, 'bass', r + 12, 1.8, v * 0.85); s.add(t + 5, 'bass', r + 7, 0.9, v * 0.7); } const p = CHORD[c].slice(1).map(n); for (let k = 0; k < l; k++) s.add(t + k, 'pizz', p[[0, 1, 2, 1, 2, 1][k % 6]] + 12, 0.9, v * (k % 3 ? 0.36 : 0.55), { pan: k % 2 ? 0.4 : -0.3 }); });
    s.drums(list.length, { kick: 'x..o..', tom: '..x.xx', shake: 'xoxxox', clave: 'x..x.x' });
  };
  s.pad(['Em', 'Em'], 'choir', 0.5); march(['Em', 'Em', 'Em', ['Am', 'B']], 0.8); s.line(tune('-:6 | -:6 | E5:1 F#5:1 G5:1 B5:3 | A5:1 G5:1 F#5:1 D#5:3'), 'flute', 0.8, 0, { vib: 1 }); s.bar = 4;
  march(vc, 0.95); s.line(line, 'flute', 1, 12, { vib: 1 }); s.bar = 12;
  march(vc, 1); s.line(line, 'brass', 0.75); s.line(line, 'flute', 0.5, 12, { vib: 1 }); s.pad(vc, 'strings', 0.45); s.bar = 20;
  s.pad(['D'], 'choir', 0.7, 12); s.drums(1, { tom: 'xxxxxx', crash: 'x.....' }); s.line(tune('F#4:3 A4:3'), 'brass', 0.8, 12); s.bar = 21;
  march(rc, 1); s.line(star, 'lead', 0.7, 12, { vib: 1 }); s.line(star, 'bell', 0.6, 24); s.pad(rc, 'choir', 0.55, 12); s.pad(rc, 'strings', 0.4); s.bar = 29;
  march(rc, 1); s.line(star, 'brass', 0.8, 0); s.line(star, 'bell', 0.6, 12); s.pad(rc, 'choir', 0.6, 12); s.drums(8, { tom: 'xxxxxx' }, 7); s.bar = 37;
  return louder(s.end(4), 1.25);
}
/** Six quick beats to the bar: a jig for a boat in a hurry. */
const SHIPS = 'D5:1 | G5:2 G5:1 A5:2 B5:1 | D6:2 B5:1 A5:2 C6:1 | B5:2 A5:1 G5:2 B5:1 | A5:2 F#5:1 D5:2 D5:1 | G5:2 G5:1 A5:2 B5:1 | D6:2 B5:1 A5:2 C6:1 | B5:2 A5:1 G5:2 A5:1 | B5:2 A5:1 G5:2';
const SHIPS_CHORDS = [['G', 'D'], ['G', 'D'], ['G', 'Em'], 'D', ['G', 'D'], ['G', 'D'], ['G', 'C'], ['D', 'G']];
const jig = (s, list, v, drums) => {
  s.each(list, (c, t, l) => { const r = root(c); for (let k = 0; k < l; k += 3) { s.add(t + k, 'bass', r + (k % 6 ? 7 : 0), 1.7, v); s.add(t + k + 2, 'bass', r + 12, 0.8, v * 0.6); for (const d of [1, 2]) CHORD[c].slice(1).forEach((p, i) => s.add(t + k + d, 'pizz', n(p) + 12, 0.7, v * (d > 1 ? 0.42 : 0.26), { pan: 0.35 - i * 0.2 })); } });
  s.drums(list.length, drums ?? { kick: 'x..x..', snare: '...o..', shake: 'xoxxox', tom: '.....o', sleigh: 'x..x..' });
};
function sail() {
  const s = score(178, 6), line = tune(SHIPS).slice(1), up = [[null, 5], tune(SHIPS)[0]], loop = [...line, [n('D5'), 1]];
  const sea = tune('E5:3 G5:3 | C6:2 B5:1 G5:3 | B5:3 D5:3 | F#5:2 G5:1 A5:3 | B5:3 G5:3 | E5:2 F#5:1 G5:3 | A5:3 F#5:2 E5:1 | D5:6'), sc = ['Em', 'C', 'G', 'D', 'Em', 'C', 'Am', 'D'], deep = tune('E4:3 B4:3 | C5:6 | D5:3 B4:3 | A4:6 | E4:3 B4:3 | C5:3 E5:3 | C5:3 A4:3 | D5:3 F#5:3');
  // Casting off
  jig(s, ['G', 'C', 'G', 'D'], 0.8); s.pad(['G', 'C', 'G', 'D'], 'strings', 0.4, 12); s.line(up, 'flute', 0.8, 0, {}, 18); s.drums(4, { tom: 'xxxxxx' }, 3); s.bar = 4;
  jig(s, SHIPS_CHORDS, 0.9); s.line(loop, 'flute', 1, 0, { vib: 1 }); s.bar = 12;
  jig(s, SHIPS_CHORDS, 1); s.line(loop, 'steel', 0.8, 0); s.line(loop, 'brass', 0.62, -12); s.pad(SHIPS_CHORDS, 'strings', 0.36, 12); s.add(0, 'crash', 60, 1, 0.5); s.bar = 20;
  // Open water
  for (let r = 0; r < 2; r++) { jig(s, sc, 1); s.line(sea, r ? 'lead' : 'brass', r ? 0.7 : 0.8, r ? 0 : -12, { vib: 1 }); s.line(deep, 'strings', 0.7, r ? 12 : 0); s.pad(sc, 'choir', 0.42, 12); if (r) s.line(sea, 'bell', 0.45, 12); s.add(0, 'crash', 60, 1, 0.7); s.drums(8, { tom: 'x.xxxx' }, 7); s.bar += 8; }
  jig(s, SHIPS_CHORDS, 1); s.line(loop, 'bell', 0.8, 12); s.line(loop, 'flute', 0.7, 0, { vib: 1 }); s.line(loop, 'brass', 0.7, -12); s.pad(SHIPS_CHORDS, 'choir', 0.45, 12); s.add(0, 'crash', 60, 1, 0.7); s.bar = 44;
  return louder(s.end(4), 1.1);
}
function captain() {
  const s = score(196, 6), dark = tune('E5:2 E5:1 F#5:2 G5:1 | B5:2 G5:1 F#5:2 A5:1 | G5:2 F#5:1 E5:2 G5:1 | F#5:2 D#5:1 B4:2 B4:1 | E5:2 E5:1 F#5:2 G5:1 | B5:2 G5:1 F#5:2 A5:1 | G5:2 F#5:1 E5:2 F#5:1 | G5:2 F#5:1 E5:2 B4:1');
  const dc = [['Em', 'B'], ['Em', 'B'], ['Em', 'C'], 'B', ['Em', 'B'], ['Em', 'B'], ['Em', 'Am'], ['B', 'Em']], rc = ['Em', 'F', 'Em', 'F', 'Am', 'Em', 'F', 'B'];
  const row = (list, v) => { s.each(list, (c, t, l) => { for (let k = 0; k < l; k++) { s.add(t + k, 'bass', root(c) + (k % 6 === 5 ? 12 : 0), 0.9, v * (k % 3 ? 0.68 : 1)); s.add(t + k, 'chug', root(c) + 12, 0.8, v * (k % 3 ? 0.5 : 0.95), { pan: -0.25 }); } }); s.drums(list.length, { kick: 'x.xx..', snare: '...x..', hat: 'xoxxox', tom: '....oo' }); };
  row(['Em', 'F', 'Em', 'B'], 0.9); s.pad(['Em', 'F', 'Em', 'B'], 'choir', 0.6); s.each(['Em', 'F', 'Em', 'B'], (c, t) => s.add(t, 'hit', root(c) + 24, 3, 0.9)); s.bar = 4;
  for (let r = 0; r < 2; r++) { row(dc, 1); s.line(dark, 'brass', 0.85, -12); if (r) s.line(dark, 'lead', 0.7, 0, { vib: 1 }); s.pad(dc, 'strings', 0.45); s.add(0, 'crash', 60, 1, 0.8); s.drums(8, { tom: 'xxxxxx' }, 7); s.bar += 8; }
  row(rc, 1); s.line(tune('E4:1 G4:1 B4:1 E5:3 | F4:1 A4:1 C5:1 F5:3 | E4:1 G4:1 B4:1 E5:3 | F5:2 E5:1 C5:3 | A4:1 C5:1 E5:1 A5:3 | G5:2 F#5:1 E5:3 | F5:3 A5:3 | F#5:3 D#5:3'), 'lead', 0.85, 0, { vib: 1 }); s.pad(rc, 'choir', 0.6); s.each(rc, (c, t, l, i) => { if (i % 2 === 0) s.add(t, 'hit', root(c) + 24, 3, 0.8); }); s.add(0, 'crash', 60, 1, 0.8); s.bar += 8;
  return s.end(4);
}
/** Snow lay round about, deep and crisp and even: glassy bells, a soft choir, and careful footsteps. */
function ice() {
  const s = score(138), half = 'G4 G4 G4 A4 | G4 G4 D4:4 | E4 D4 E4 F#4 | G4:4 G4:4', line = tune(`${half} | ${half} | D5 C5 B4 A4 | B4 A4 G4:4 | E4 D4 E4 F#4 | G4:4 G4:4 | D4 D4 E4 F#4 | G4 G4 A4:4 | D5 C5 B4 A4 | G4:4 C5:4 | G4:8 | -:8`);
  const hc = ['G', ['G', 'D'], ['C', 'D'], ['C', 'G']], c = [...hc, ...hc, ['G', 'D'], 'Em', ['C', 'D'], ['C', 'G'], ['Em', 'D'], ['Em', 'D'], ['G', 'D'], ['Em', 'C'], 'G', 'D'];
  const steps = (list, v) => { s.each(list, (ch, t, l) => { const p = CHORD[ch].slice(1).map(n); for (let k = 0; k < l; k++) s.add(t + k, 'bell', p[[0, 2, 1, 2][k % 4]] + 24, 0.8, v * (k % 4 ? 0.2 : 0.32), { pan: Math.sin(k * 1.7) * 0.6 }); for (let k = 0; k < l; k += 2) s.add(t + k, 'pizz', root(ch) + 12 + [0, 7][(k / 2) % 2], 1.4, v * 0.8); }); s.drums(list.length, { shake: 'x.o.x.o.', clave: '......o.' }); };
  steps(['Em', 'C', 'G', 'D'], 1); s.pad(['Em', 'C', 'G', 'D'], 'choir', 0.6); s.bar = 4;
  steps(c, 1); s.line(line, 'bell', 0.75, 12); s.line(line, 'flute', 0.75, 12, { vib: 1 }); s.pad(c, 'choir', 0.42); s.bar = 22;
  steps(c, 1); s.each(c, (ch, t, l) => { s.add(t, 'bass', root(ch), l * 0.9, 0.7); }); s.drums(18, { kick: 'x...x...', snare: '..o...o.', sleigh: 'x.x.x.x.' });
  s.line(line, 'brass', 0.62); s.line(line, 'bell', 0.6, 24); s.pad(c, 'strings', 0.5); s.pad(c, 'choir', 0.4, 12); s.bar = 40;
  return louder(s.end(4), 1.2);
}
/** Four notes that never stop, and the whole sky full of bells. */
function night() {
  const s = score(172, 6), bells = tune('G5:2 F#5:1 G5:1 E5:2'), low = ['E3', 'D3', 'C3', 'B2'].map(n);
  const ring = (bars, inst, v, up = 0) => { for (let i = 0; i < bars; i++) s.line(bells, inst, v, up, { pan: i % 2 ? 0.35 : -0.35 }, i * 6); };
  const run = (list, v) => { s.each(list, (c, t, l) => { for (let k = 0; k < l; k++) { s.add(t + k, 'bass', root(c) + (k % 6 === 5 ? 12 : 0), 0.9, v * (k % 2 ? 0.66 : 1)); if (k % 2 === 0) s.add(t + k, 'chug', root(c) + 12, 0.8, v * (k ? 0.5 : 0.85), { pan: -0.25 }); } }); s.drums(list.length, { kick: 'x..x..', snare: '..x..x', hat: 'xoxoxo', sleigh: 'x.x.x.' }); };
  const fall = ['Em', 'D', 'C', 'B', 'Em', 'D', 'C', 'B'];
  ring(4, 'bell', 0.9); s.bar = 4;
  ring(8, 'bell', 0.9); for (let i = 0; i < 8; i++) { s.add(i * 6, 'strings', low[i % 4], 5.8, 0.8); s.add(i * 6, 'strings', low[i % 4] + 12, 5.8, 0.55); } s.drums(8, { shake: 'xoxoxo', kick: 'x.....' }); s.drums(8, { tom: 'xxxxxx' }, 7); s.bar = 12;
  ring(8, 'bell', 0.8); ring(8, 'lead', 0.5); run(fall, 1); s.pad(fall, 'choir', 0.45, 12); s.add(0, 'crash', 60, 1, 0.8); s.bar = 20;
  const list = ['Em', 'Em', 'D', 'D', 'C', 'Am', 'Em', 'B'], over = tune('E5:3 F#5:3 | G5:2 F#5:1 E5:3 | D5:3 E5:3 | F#5:4 D5:2 | C5:3 E5:3 | A5:2 G5:1 F#5:3 | G5:3 F#5:3 | D#5:6');
  for (let r = 0; r < 2; r++) { run(list, 1); s.line(over, 'brass', 0.9, r ? 0 : -12); if (r) s.line(over, 'lead', 0.62, 0, { vib: 1 }); s.pad(list, 'strings', 0.5); s.pad(list, 'choir', 0.4, 12); s.add(0, 'crash', 60, 1, 0.8); s.drums(8, { tom: '..xxxx' }, 7); s.bar += 8; }
  ring(8, 'bell', 0.9); ring(8, 'bell', 0.5, 12); ring(8, 'brass', 0.45, -12); run(fall, 1); s.pad(fall, 'choir', 0.55, 12); s.each(fall, (c, t, l, i) => { if (i % 4 === 0) s.add(t, 'hit', root(c) + 24, 3, 0.7); }); s.bar += 8;
  return louder(s.end(4), 1.05);
}
/** By the river: plucked strings never stop running. */
function river() {
  const s = score(112, 6), T1 = 'G4:1 G4:1 G4:2 E5:2 | D5:2 B4:3 G4:1 | G4:1 G4:1 G4:2 E5:2 | D5:4 D5:1 C5:1 | B4:1 A4:1 G4:2 B4:1 B4:1 | E4:1 E4:1 D4:2 G4:1 A4:1 | B4:1 C5:1 B4:2 A4:2';
  const holly = tune(`${T1} | G4:4 G4:2 | ${T1} | G4:6`), hc = [['G', 'C'], 'G', ['G', 'C'], 'D', 'Em', ['C', 'D'], ['G', 'D'], 'G'], hc2 = [...hc, ...hc];
  const drift = tune('B4:3 D5:1 G5:2 | F#5:3 E5:1 D5:2 | E5:3 C5:1 E5:2 | D5:6 | B4:3 D5:1 G5:2 | A5:3 G5:1 E5:2 | D5:2 C5:2 A4:2 | G4:6'), dc = ['G', 'D', 'C', 'G', 'Em', 'C', 'D', 'G'];
  const run = (list, v) => s.each(list, (c, t, l) => { const p = CHORD[c].slice(1).map(n); for (let k = 0; k < l; k++) s.add(t + k, 'pizz', p[[0, 1, 2, 1, 2, 1][(k + (l < 6 && t % 6 ? 1 : 0)) % 6]] + 12, 1.4, v * (k ? 0.6 : 1), { pan: -0.3 + (k % 3) * 0.3 }); }), low = (list, v) => s.each(list, (c, t, l) => s.add(t, 'bass', root(c) + 12, Math.min(2.6, l), v));
  run(['G', 'C', 'G', 'D'], 0.45); s.line(tune('-:4 D6:1 B5:1 | -:4 E6:1 C6:1 | -:4 D6:1 B5:1 | A5:6'), 'bell', 0.35, 0, { pan: 0.3 }); s.line([[n('G4'), 2]], 'flute', 0.7, 0, { vib: 1 }, 22); s.bar = 4;
  run(hc2, 0.45); low(hc2, 0.4); s.line(holly, 'flute', 0.85, 0, { vib: 1 }); s.pad(hc2.slice(8), 'strings', 0.2, 12); s.drums(16, { shake: 'x.o.o.' }, 8); s.bar = 20;
  run(dc, 0.45); low(dc, 0.44); s.line(drift, 'steel', 0.6); s.pad(dc, 'choir', 0.24, 12); s.drums(8, { shake: 'x.o.o.', clave: '....o.' }); s.bar = 28;
  run(dc, 0.45); low(dc, 0.44); s.line(drift, 'steel', 0.5); s.line(drift, 'flute', 0.5, 12, { vib: 1 }); s.pad(dc, 'strings', 0.26, 12); s.drums(8, { shake: 'x.o.o.', clave: '....o.' }); s.bar = 36;
  run(hc2, 0.42); low(hc2, 0.46); s.line(holly, 'bell', 0.62, 12); s.line(holly, 'strings', 0.42); s.pad(hc2, 'choir', 0.2, 12); s.drums(16, { shake: 'x.o.o.' }); s.bar = 52;
  run(['G', 'C', 'G', 'D'], 0.42); s.line([[n('G4'), 2]], 'flute', 0.7, 0, { vib: 1 }, 22); s.bar = 56;
  return louder(s.end(4), 1.6);
}
/** Under the trees: a very old song, with a music box far away and drops falling from the branches. */
function forest() {
  const s = score(92), P = 'D5:4 D5:2 D5:2 | E5:2 D5:2 D5:4 | B4:4 C5:4 | B4:2 A4:2 G4:4 | F#4:4 G4:4', rose = tune(`${P} | ${P} | B4:4 A4:2 F#4:2 | G4:4 E4:4 | D4:6 -:2 | ${P}`), pc = ['G', ['C', 'G'], ['Em', 'Am'], ['G', 'C'], ['D', 'G']], rc = [...pc, ...pc, ['G', 'D'], ['Em', 'C'], 'D', ...pc];
  const box = tune('G5:3 F#5:1 E5:4 | D5:2 E5:2 B4:4 | C5:3 D5:1 E5:2 G5:2 | F#5:8 | G5:3 A5:1 B5:4 | A5:2 G5:2 E5:4 | C5:2 B4:2 A4:2 D5:2 | G4:8'), bc = ['Em', 'G', 'C', 'D', 'G', 'Am', ['Am', 'D'], 'G'];
  const drip = (list, v) => s.each(list, (c, t, l) => { const q = CHORD[c].slice(1).map(n); for (let k = 0; k < l; k++) if ([0, 2, 3, 5, 6].includes(k % 8)) s.add(t + k, 'pizz', q[(k * 2 + (t >> 3)) % 3] + (k % 3 ? 12 : 24), 1.4, v * (k ? 0.6 : 0.9), { pan: Math.sin(t + k) * 0.5 }); }), low = (list, v) => s.each(list, (c, t, l) => s.add(t, 'bass', root(c) + 12, l * 0.9, v));
  const birds = (at) => s.line(tune('-:5 D7:1 B6:1 D7:1 | -:8 | -:2 G6:1 A6:1 B6:2 -:2 | -:8'), 'bell', 0.16, 0, { pan: 0.55 }, at * 8);
  drip(['G', 'C', 'G', 'D'], 0.46); s.pad(['G', 'C', 'G', 'D'], 'strings', 0.2); birds(0); s.bar = 4;
  drip(rc, 0.4); low(rc, 0.4); s.line(rose, 'flute', 0.85, 0, { vib: 1 }); s.pad(rc, 'strings', 0.22); birds(5); birds(13); s.bar = 22;
  drip(bc, 0.42); low(bc, 0.42); s.line(box, 'bell', 0.5); s.pad(bc, 'choir', 0.22, 12); s.drums(8, { shake: 'o...o...' }); s.bar = 30;
  drip(bc, 0.42); low(bc, 0.44); s.line(box, 'steel', 0.42); s.line(box, 'flute', 0.5, 0, { vib: 1 }); s.pad(bc, 'strings', 0.26, 12); s.drums(8, { shake: 'x...o...' }); s.bar = 38;
  low(rc, 0.42); s.line(rose, 'choir', 0.5, 0); s.line(rose, 'bell', 0.42, 12); s.pad(rc, 'strings', 0.3); drip(rc, 0.26); s.bar = 56;
  drip(['C', 'G', 'Am', 'D'], 0.42); s.pad(['C', 'G', 'Am', 'D'], 'strings', 0.22); s.bar = 60;
  return louder(s.end(4), 1.65);
}
/** In the warm: a tune people have danced to for more than four hundred years. */
function inn() {
  const s = score(138), A = 'C5:2 C5:2 D5:1 C5:1 B4:1 A4:1 | G4:6 G4:2 | A4:2 C5:2 C5:2 B4:2 | C5:4 C5:4', G = 'G5:3 F5:1 E5:1 F5:1 G5:1 E5:1 | F5:3 E5:1 D5:1 E5:1 F5:1 D5:1 | E5:3 D5:1 C5:1 D5:1 E5:1 C5:1 | D5:3 C5:1 B4:1 C5:1 D5:1 B4:1 | C5:3 B4:1 A4:1 B4:1 C5:1 A4:1 | B4:3 A4:1 G4:2 G4:2 | A4:2 C5:2 C5:2 B4:2 | C5:4 C5:4';
  const ding = tune(`${A} | ${A} | ${G}`), ac = [['C', 'F'], 'G', ['F', 'G'], 'C'], cc = [...ac, ...ac, 'C', 'Dm', 'C', 'G', 'Am', ['G', 'C'], ['F', 'G'], 'C'];
  const oom = (list, v) => s.each(list, (c, t, l) => { for (let k = 0; k < l; k += 4) { s.add(t + k, 'bass', root(c) + 12 + (k ? 7 : 0), 1.4, v); for (const p of CHORD[c].slice(1)) s.add(t + k + 2, 'pizz', n(p) + 12, 1, v * 0.62, { pan: 0.25 }); } });
  oom(['C', 'G', 'C', 'G'], 0.5); s.drums(4, { shake: 'x.o.x.o.' }); s.bar = 4;
  oom(cc, 0.5); s.line(ding, 'flute', 0.8, 0, { vib: 1 }); s.drums(16, { shake: 'x.o.x.o.', clave: '..o...o.' }); s.line(ding.slice(-29), 'bell', 0.3, 12, {}, 64); s.bar = 20;
  oom(cc, 0.52); s.line(ding, 'steel', 0.6); s.line(ding, 'flute', 0.42, 12, { vib: 1 }); s.pad(cc, 'strings', 0.24, 12); s.drums(16, { shake: 'xoxoxoxo', clave: '..o...o.', sleigh: 'x...o...' }); s.bar = 36;
  oom(['C', 'G', 'F', 'G'], 0.5); s.line(tune('C6:2 G5:2 E5:2 G5:2 | B5:2 G5:2 D5:4 | A5:2 F5:2 C5:2 F5:2 | G5:8'), 'bell', 0.45); s.drums(4, { shake: 'x.o.x.o.' }); s.bar = 40;
  return louder(s.end(4), 1.55);
}
export const louder = (song, k) => { for (const e of song.events) e.vel *= k; return song; };

/** A day on the farm: nobody is in a hurry. */
function farm() {
  const s = score(102, 6), A = 'C5:1.5 C5:0.5 C5:2 D5:2 | E5:1.5 E5:0.5 E5:3 E5:1 | D5:1 E5:1 F5:2 B4:2 | D5:2 C5:2', B = 'G5:1 E5:1 A5:3 G5:1 | G5:1 F5:1 F5:3 F5:1 | F5:1 D5:1 G5:3 F5:1 | F5:1 E5:1 E5:2';
  const carol = tune(`${A} G4:2 | ${A} -:1 G5:1 | ${B} G4:2 | ${A} -:2`), cc = ['C', 'Am', 'G', 'C', 'C', 'Am', ['Dm', 'G'], 'C', 'C', 'Dm', 'G', 'C', 'C', 'Am', 'G', 'C'];
  const walk = tune('E5:3 G5:1 C6:2 | B5:3 A5:1 G5:2 | A5:3 F5:1 A5:2 | G5:6 | E5:3 G5:1 C6:2 | D6:3 C6:1 A5:2 | G5:2 F5:2 D5:2 | C5:6'), wc = ['C', 'Em', 'F', 'C', 'Am', 'F', 'G', 'C'];
  const pluck = (list, v) => s.each(list, (ch, t, l) => { const p = CHORD[ch].slice(1).map(n); [0, 1, 2, 1, 2, 1].slice(0, l).forEach((k, i) => s.add(t + i, 'pizz', p[k] + 12, 1.5, v * (i ? 0.62 : 1), { pan: 0.25 })); }), low = (list, v) => s.each(list, (ch, t, l) => { s.add(t, 'bass', root(ch) + 12, 1.8, v); if (l > 3) s.add(t + 4, 'bass', root(ch) + 19, 1.4, v * 0.6); });
  pluck(['C', 'G'], 0.5); s.line([[n('G4'), 2]], 'flute', 0.7, 0, { vib: 1 }, 10); s.bar = 2;
  pluck(cc, 0.5); low(cc, 0.42); s.line(carol, 'flute', 0.85, 0, { vib: 1 }); s.drums(16, { shake: 'x.o.o.' }, 8); s.bar = 18;
  pluck(wc, 0.5); low(wc, 0.46); s.line(walk, 'steel', 0.62, 0); s.pad(wc, 'strings', 0.3, 12); s.drums(8, { shake: 'x.o.o.', clave: '....o.' }); s.bar = 26;
  pluck(wc, 0.5); low(wc, 0.46); s.line(walk, 'steel', 0.55, 0); s.line(walk, 'flute', 0.5, 12, { vib: 1 }); s.pad(wc, 'choir', 0.26, 12); s.drums(8, { shake: 'x.o.o.', clave: '....o.' }); s.bar = 34;
  pluck(cc, 0.46); low(cc, 0.5); s.line(carol, 'bell', 0.7, 12); s.line(carol, 'strings', 0.42, 0); s.pad(cc, 'choir', 0.24, 12); s.drums(16, { shake: 'x.o.o.' }); s.bar = 50;
  pluck(['C', 'G', 'C', 'G'], 0.45); s.line([[n('G4'), 2]], 'flute', 0.7, 0, { vib: 1 }, 22); s.bar = 54;
  return louder(s.end(2), 1.7);
}
/** The middle of town: everybody is up, and somebody is always whistling. */
function town() {
  const s = score(126), joy = tune('D5:2 C#5:1.5 B4:0.5 A4:3 G4:1 | F#4:2 E4:2 D4:3 A4:1 | B4:3 B4:1 C#5:3 C#5:1 | D5:3 D5:1 D5:1 C#5:1 B4:1 A4:1 | A4:1.5 G4:0.5 F#4:1 D5:1 D5:1 C#5:1 B4:1 A4:1 | A4:1.5 G4:0.5 F#4:1 F#4:1 F#4:1 F#4:1 F#4:1 F#4:0.5 G4:0.5 | A4:3 G4:0.5 F#4:0.5 E4:1 E4:1 E4:1 E4:0.5 F#4:0.5 | G4:3 F#4:0.5 E4:0.5 D4:1 D5:2 B4:1 | A4:1.5 G4:0.5 F#4:1 G4:1 F#4:2 E4:2 | D4:8'), jc = ['D', ['A', 'D'], ['G', 'A'], 'D', 'D', 'D', ['D', 'A'], ['A', 'D'], ['D', 'A'], 'D'];
  const walk = tune('B4:1 D5:1 G5:2 F#5:1 E5:1 D5:2 | E5:1 F#5:1 G5:2 E5:4 | A4:1 C5:1 E5:2 D5:1 C5:1 A4:2 | A4:2 B4:1 C5:1 D5:4 | B4:1 D5:1 G5:2 A5:1 G5:1 D5:2 | G5:1 F#5:1 E5:2 B4:4 | C5:1 E5:1 G5:2 F#5:1 E5:1 D5:1 C#5:1 | D5:8'), wc = ['G', 'C', 'Am', 'D', 'G', 'Em', ['C', 'A'], 'D'];
  const oom = (list, v) => s.each(list, (c, t, l) => { for (let k = 0; k < l; k += 2) { if (k % 4 === 0) s.add(t + k, 'bass', root(c) + 12 + (k % 8 ? 7 : 0), 1.5, v); else for (const p of CHORD[c].slice(1)) s.add(t + k, 'pizz', n(p) + 12, 0.9, v * 0.55, { pan: 0.25 }); } }), ring = (list, v) => s.each(list, (c, t) => CHORD[c].slice(1).forEach((p, k) => s.add(t + k * 0.5, 'bell', n(p) + 24, 2, v, { pan: 0.4 - k * 0.3 })));
  oom(['D', 'G', 'D', 'A'], 0.5); ring(['D', 'G', 'D', 'A'], 0.3); s.drums(4, { shake: 'x.o.x.o.', sleigh: 'x...o...' }); s.bar = 4;
  oom(jc, 0.5); s.line(joy, 'flute', 0.85, 0, { vib: 1 }); s.drums(10, { shake: 'x.oox.o.', clave: '..o...o.' }); ring(jc, 0.16); s.bar = 14;
  oom(wc, 0.5); s.line(walk, 'steel', 0.6); s.line(walk, 'bell', 0.24, 12); s.pad(wc, 'strings', 0.24, 12); s.drums(8, { shake: 'xoxoxoxo', clave: '..o...o.' }); s.bar = 22;
  oom(jc, 0.54); s.line(joy, 'brass', 0.5); s.line(joy, 'flute', 0.5, 12, { vib: 1 }); s.pad(jc, 'choir', 0.24, 12); s.drums(10, { shake: 'xoxoxoxo', sleigh: 'x...x...', snare: '..o...o.', kick: 'o...o...' }); s.bar = 32;
  oom(wc, 0.46); s.line(walk, 'flute', 0.6, 0, { vib: 1 }); ring(wc, 0.2); s.drums(8, { shake: 'o...o...' }); s.bar = 40;
  return louder(s.end(4), 1.5);
}
/** The great hall: a harp, a fire, and three beats to every bar. */
function castle() {
  const s = score(112, 6), A = 'G4:2 A4:1 B4:1.5 C#5:0.5 B4:1 | A4:2 F#4:1 D4:1.5 E4:0.5 F#4:1 | G4:2 E4:1 E4:1.5 D#4:0.5 E4:1 | F#4:2 D#4:1 B3:2 E4:1 | G4:2 A4:1 B4:1.5 C#5:0.5 B4:1 | A4:2 F#4:1 D4:1.5 E4:0.5 F#4:1 | G4:1.5 F#4:0.5 E4:1 D#4:1.5 C#4:0.5 D#4:1 | E4:6', B = 'D5:3 D5:1.5 C#5:0.5 B4:1 | A4:2 F#4:1 D4:1.5 E4:0.5 F#4:1 | G4:2 E4:1 E4:1.5 D#4:0.5 E4:1 | F#4:2 D#4:1 B3:3 | D5:3 D5:1.5 C#5:0.5 B4:1 | A4:2 F#4:1 D4:1.5 E4:0.5 F#4:1 | G4:1.5 F#4:0.5 E4:1 D#4:1.5 C#4:0.5 D#4:1 | E4:6', green = tune(A), chorus = tune(B), ac = ['Em', 'D', 'Em', 'B', 'Em', 'D', ['C', 'B'], 'Em'], bc = ['G', 'D', 'Em', 'B', 'G', 'D', ['C', 'B'], 'Em'];
  // Up and down the strings
  const harp = (list, v) => s.each(list, (c, t, l) => { const q = CHORD[c].slice(1).map(n), run = [root(c) + 12, q[0] + 12, q[1] + 12, q[2] + 12, q[1] + 12, q[0] + 12]; for (let k = 0; k < l; k++) s.add(t + k, 'pizz', run[l < 6 ? k : k % 6], Math.min(2.4, l - k), v * (k ? 0.7 : 1), { pan: -0.4 + (k % 6) * 0.14 }); }), low = (list, v) => s.each(list, (c, t, l) => s.add(t, 'bass', root(c) + 12, l * 0.9, v)), waltz = (bars, v) => s.drums(bars, { shake: v ? 'x.oo.o' : 'o..o..' });
  harp(['Em', 'D', 'Em', 'B'], 0.6); s.pad(['Em', 'D', 'Em', 'B'], 'strings', 0.16); s.bar = 4;
  harp(ac, 0.56); low(ac, 0.3); s.line(green, 'bell', 0.52, 12); s.bar = 12;
  harp(bc, 0.56); low(bc, 0.34); s.line(chorus, 'bell', 0.48, 12); s.line(chorus, 'flute', 0.5, 0, { vib: 1 }); s.pad(bc, 'strings', 0.22, 12); s.bar = 20;
  harp(ac, 0.5); low(ac, 0.4); s.line(green, 'flute', 0.8, 12, { vib: 1 }); s.pad(ac, 'strings', 0.26, 12); waltz(8, 0); s.bar = 28;
  harp(bc, 0.5); low(bc, 0.42); s.line(chorus, 'strings', 0.6, 12); s.line(chorus, 'flute', 0.5, 12, { vib: 1 }); s.line(chorus, 'bell', 0.3, 24); s.pad(bc, 'choir', 0.26, 12); waltz(8, 1); s.bar = 36;
  harp(['Em', 'C', 'Am', 'B'], 0.56); s.pad(['Em', 'C', 'Am', 'B'], 'strings', 0.18); s.bar = 40;
  return louder(s.end(4), 1.75);
}
/** Under the ground: drops of water, a tune to keep warm by, and a second one that comes out of the fire. Whoever falls asleep will hear that one again. */
function cave() {
  const s = score(88, 6), cosy = tune('E4:3 G4:2 F#4:1 | E4:4 C4:2 | E4:3 G4:2 A4:1 | B4:6 | E5:3 D5:2 B4:1 | C5:2 B4:1 A4:3 | C5:1 B4:1 A4:1 F#4:3 | E4:6'), dream = tune('G4:3 D5:3 | C5:1 B4:1 A4:4 | B4:3 E5:3 | D5:6 | G4:3 D5:3 | E5:1 D5:1 C5:4 | B4:2 C5:2 A4:2 | G4:6'), cc = ['Em', 'C', 'Em', 'B', 'Em', 'C', 'Am', 'Em'], dc = ['G', 'D', 'Em', 'G', 'C', 'Am', 'D', 'G'];
  const drops = (list, v) => s.each(list, (c, t, l, i) => { const q = CHORD[c].slice(1).map(n); [[0, q[0] + 12], [2, q[2] + 12], [i % 2 ? 3 : 3.5, q[1] + 24], [5, q[2] + 12]].forEach(([at, m], k) => s.add(t + at, 'pizz', m, 1.4, v * (k ? 0.55 : 1), { pan: -0.6 + k * 0.4 })); }), low = (list, v) => s.each(list, (c, t) => s.add(t, 'bass', root(c) + 12, 5.6, v)), embers = (bars, v) => s.drums(bars, { clave: '..o...', shake: v ? 'o..o..' : 'o.....' });
  drops(['Em', 'C', 'Em', 'B'], 0.6); s.pad(['Em', 'C', 'Em', 'B'], 'choir', 0.16); s.bar = 4;
  drops(cc, 0.5); low(cc, 0.34); s.line(cosy, 'flute', 0.72, 12, { vib: 1 }); s.pad(cc, 'strings', 0.16); embers(8, 0); s.bar = 12;
  drops(dc, 0.4); low(dc, 0.3); s.line(dream, 'bell', 0.5, 12); s.pad(dc, 'choir', 0.24); s.bar = 20;
  drops(cc, 0.46); low(cc, 0.42); s.line(cosy, 'steel', 0.6, 12); s.line(cosy, 'flute', 0.34, 24, { vib: 1 }); s.pad(cc, 'strings', 0.24, 12); embers(8, 1); s.bar = 28;
  drops(dc, 0.4); low(dc, 0.38); s.line(dream, 'flute', 0.6, 12, { vib: 1 }); s.line(dream, 'bell', 0.34, 24); s.pad(dc, 'choir', 0.3, 12); embers(8, 1); s.bar = 36;
  drops(['Em', 'C', 'Am', 'B'], 0.56); s.pad(['Em', 'C', 'Am', 'B'], 'choir', 0.18); s.bar = 40;
  return louder(s.end(4), 1.75);
}
export const SONGS = { cells: () => merry(142, false), boss: () => merry(178, true), works, island, temple, sunset, sail, captain, ice, night, farm, river, forest, inn, town, castle, cave };

const sting = (bpm, parts) => { const s = score(bpm); for (const [line, inst, vel, up = 0] of parts) s.line(tune(line), inst, vel, up); return louder({ events: s.end(0).events, eighth: 60 / bpm / 2 }, 1.7); };
/** Short phrases for big moments. */
export const STINGS = {
  found: () => sting(150, [['G4:1 A4:1 B4:1 D5:1 G5:3 F#5:1 G5:8', 'brass', 1], ['G5:1 A5:1 B5:1 D6:1 G6:4 -:1 D6:1 G6:6', 'bell', 0.9], ['G3:4 C4:4 G3:8', 'timpani', 0.9, -12], ['B4:4 C5:3 -:1 B4:8', 'choir', 0.8], ['D5:4 E5:3 -:1 D5:8', 'strings', 0.8]]),
  friend: () => sting(180, [['C5:1 E5:1 G5:1 C6:1 G5:1 C6:3', 'bell', 0.9], ['E5:1 G5:1 C6:1 E6:1 C6:1 E6:3', 'bell', 0.5]]),
  over: () => sting(110, [['E5 D5 C5 B4:6', 'bell', 0.8], ['C4:4 G3:6', 'strings', 0.7]]),
  // The sabre: the whole orchestra climbs into a wall of light
  saber: () => sting(120, [['E4:1 B4:1 E5:1 F#5:1 G5:3 F#5:1 | B5:3 A5:1 B5:8', 'brass', 1.1], ['E3:4 C3:4 | G3:4 E3:8', 'brass', 0.8], ['E4:4 E4:4 | D4:4 E4:8', 'choir', 1], ['B4:4 C5:4 | B4:4 B4:8', 'choir', 1], ['G4:4 G4:4 | G4:4 G4:8', 'strings', 1], ['E2:1 E2:1 E2:1 E2:1 C3:1 C3:1 C3:1 C3:1 | D3:1 D3:1 D3:1 D3:1 E2:8', 'timpani', 1], ['-:4 E6:1 G6:1 B6:2 | D6:1 F#6:1 A6:2 E6:1 G6:1 B6:6', 'bell', 0.8], ['E4:1 -:7 | -:4 E4:4', 'crash', 0.9]]),
  princess: () => sting(150, [['G4:1 C5:1 E5:1 G5:3 E5:1 G5:1 | C6:8', 'flute', 1.2], ['C5:2 E5:2 G5:2 E5:2 | E5:8', 'bell', 0.9], ['C4:4 F4:4 | G4:8', 'strings', 0.9], ['E4:4 A4:4 | C5:8', 'choir', 0.8], ['C3:4 F3:4 | C3:8', 'timpani', 0.7]]),
  lullaby: () => sting(84, [['G4:3 A4:1 G4:2 E4:6 | G5:4 E5:4 C5:8', 'bell', 0.8, 12], ['C4:6 G3:6 | C4:14', 'strings', 0.7], ['E4:6 E4:6 | E4:14', 'choir', 0.5]]),
  catch: () => sting(168, [['G4:1 C5:1 E5:1 G5:2 E5:1 G5:5', 'bell', 1], ['C5:1 E5:1 G5:1 C6:2 G5:1 C6:5', 'flute', 0.8], ['C4:3 G3:3 C4:5', 'timpani', 0.5]]),
  tamed: () => sting(172, [['G4:1 C5:1 E5:1 G5:2 E5:1 G5:1 C6:3 | B5:1 A5:1 B5:1 C6:1 E6:7', 'bell', 1], ['E4:4 E4:3 G4:3 | A4:2 B4:2 C5:7', 'brass', 0.8], ['C3:3 G3:4 C3:3 | F3:2 G3:2 C3:7', 'timpani', 0.6], ['C5:5 E5:5 | F5:2 G5:2 G5:7', 'strings', 0.7]]),
  morning: () => sting(150, [['G4:1 C5:1 E5:1 G5:3 E5:2 | A5:3 G5:1 C6:8', 'flute', 1], ['C4:4 E4:4 | F4:4 G4:8', 'strings', 0.6], ['C5:2 E5:2 G5:2 C6:2 | A5:4 G5:8', 'bell', 0.6]]),
  win: () => sting(170, [['C5:1 C5:1 C5:1 F5:3 E5:1 F5:1 G5:8', 'brass', 1], ['F5:3 A5:3 C6:2 E6:8', 'bell', 0.8], ['A4:3 C5:5 C5:8', 'strings', 0.8]]),
};
