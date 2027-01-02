// Music of the dream. "Breath of the North" is an original theme: a few notes of
// piano while one walks, the whole orchestra when it matters. The knight fights to
// the Dance of the Sugar Plum Fairy (P. I. Tchaikovsky, The Nutcracker, 1892, public domain).
// In the little house a music box plays Silent Night.
// The king of the jujubes bounces to In the Hall of the Mountain King (E. Grieg, Peer Gynt, 1875, public domain).
// And down the mountain one goes to Jingle Bells (J. L. Pierpont, 1857, public domain).
import { score, tune, CHORD, root, louder, n } from '../audio/songs.js';

const A = tune('G4:3 D5:3 | C5:1 B4:1 A4:4 | B4:3 E5:3 | D5:6 | G4:3 D5:3 | E5:1 D5:1 C5:4 | B4:2 C5:2 A4:2 | G4:6'), B = tune('E5:3 G5:3 | F#5:1 E5:1 D5:4 | C5:3 E5:3 | D5:6 | B4:3 E5:3 | D5:1 C5:1 B4:4 | A4:2 B4:2 F#4:2 | G4:6');
const AC = ['G', 'D', 'Em', 'G', 'C', 'Am', 'D', 'G'], BC = ['Em', 'D', 'C', 'G', 'Em', 'G', 'D', 'G'];
const key = (m) => (m < 52 ? 'pianoL' : m < 69 ? 'piano' : 'pianoH');
/** The piano of this dream: always a little late, never in a hurry. */
function hands(s) {
  const put = (t, m, l, v, pan = 0) => s.add(Math.max(s.bar ? -1 : 0, t + 0.06 * Math.sin(t * 7.3 + m)), key(m), m, l, v * (m < 52 ? 1 : m < 69 ? 0.95 : 0.8), { pan: pan + (m - 62) * 0.012 });
  return { put, line(notes, v, up = 0) { let t = 0; for (const [m, l] of notes) { if (m !== null) put(t, m + up, l + 3, v * (0.86 + 0.14 * Math.sin(t * 1.7))); t += l; } }, roll(list, v, how = [0, 1, 2, 3]) { s.each(list, (c, t) => { const q = CHORD[c].slice(1).map(n), run = [root(c) + 12, q[0], q[1], q[2], q[0] + 12, q[1] + 12]; how.forEach((k, i) => put(t + i * (6 / how.length), run[k], 6, v * (i ? 0.66 : 1))); }); } };
}
/** Walking: a phrase, and then the wind. */
function wander() {
  const s = score(94, 6), p = hands(s), cut = (T, a, b) => { let t = 0; const o = []; for (const [m, l] of T) { if (t >= a * 6 && t < b * 6) o.push([m, l]); t += l; } return o; };
  const air = (list, v) => s.pad(list, 'strings', v, 12);
  p.roll(['G', 'C'], 0.42, [0, 2, 3]); air(['G', 'C'], 0.07); s.bar = 2; p.line(cut(A, 0, 4), 0.62); p.roll(['G', 'D', 'Em', 'G'], 0.36, [0, 2, 3]); s.bar = 8;
  p.put(0, n('D6'), 4, 0.3); p.put(1.5, n('B5'), 4, 0.24); p.put(3, n('G5'), 6, 0.22); air(['C', 'G'], 0.07); s.bar = 12;
  p.line(cut(A, 4, 8), 0.62); p.roll(['C', 'Am', 'D', 'G'], 0.36, [0, 2, 3]); air(['C', 'Am', 'D', 'G'], 0.06); s.bar = 19;
  p.put(0, n('E3'), 8, 0.5); p.put(0.5, n('B3'), 8, 0.34); p.put(3, n('F#5'), 6, 0.34); p.put(4, n('G5'), 6, 0.36); s.bar = 21; p.put(0, n('C3'), 8, 0.5); p.put(0.5, n('G3'), 8, 0.34); p.put(3, n('E5'), 6, 0.34); p.put(4, n('D5'), 6, 0.34); s.bar = 24;
  p.line(cut(B, 0, 4), 0.6); p.roll(['Em', 'D', 'C', 'G'], 0.36, [0, 2, 3, 4]); s.line(cut(B, 2, 4), 'flute', 0.16, 0, { vib: 1 }, 12); s.bar = 31;
  p.put(0, n('A5'), 5, 0.26); p.put(1, n('D6'), 5, 0.26); p.put(3, n('B5'), 6, 0.2); air(['Am', 'D'], 0.06); s.bar = 35; p.line(cut(B, 4, 8), 0.62); p.roll(['Em', 'G', 'D', 'G'], 0.38, [0, 2, 3]); air(['Em', 'G', 'D', 'G'], 0.07); s.bar = 44;
  return louder(s.end(0), 1.8);
}
/** When the valley opens, and when the star is lit again. */
function dawn(bars = 16) {
  const s = score(104, 6), p = hands(s), up = (list, v) => s.each(list, (c, t) => { const q = CHORD[c].slice(1).map(n), run = [q[0], q[1], q[2], q[0] + 12, q[2], q[1]]; for (let k = 0; k < 6; k++) s.add(t + k, 'pizz', run[k] + 12, 1.6, v * (k ? 0.6 : 1), { pan: -0.5 + k * 0.2 }); }), low = (list, v) => s.each(list, (c, t) => { s.add(t, 'bass', root(c) + 12, 5, v); s.add(t, 'timpani', root(c) + 12, 5, v * 0.5); });
  s.add(0, 'crash', 60, 1, 0.34); s.line(A, 'strings', 0.85, 12); s.line(A, 'brass', 0.5); s.pad(AC, 'choir', 0.4); s.pad(AC, 'strings', 0.28); up(AC, 0.5); low(AC, 0.6); s.bar = 8; s.add(0, 'crash', 60, 1, 0.3); s.line(B, 'strings', 0.9, 12); s.line(B, 'flute', 0.5, 12, { vib: 1 }); s.line(B, 'brass', 0.55); s.pad(BC, 'choir', 0.46); s.pad(BC, 'strings', 0.3); up(BC, 0.5); low(BC, 0.66); s.line(B, 'bell', 0.3, 24); s.bar = 16;
  if (bars === 16) { p.line(A.slice(0, 6), 0.5); p.roll(['G', 'D', 'Em', 'G'], 0.34, [0, 2, 3]); s.pad(['G', 'D', 'Em', 'G'], 'strings', 0.14, 12); s.bar = 24; }
  return louder(s.end(bars === 16 ? 16 : 0), 1.3);
}
/** Night, and the northern lights: everything at peace. */
function aurora() {
  const s = score(84, 6), p = hands(s), glow = (list, v) => s.each(list, (c, t) => { const q = CHORD[c].slice(1).map(n); [q[2] + 12, q[0] + 24, q[1] + 24, q[0] + 24].forEach((m, k) => s.add(t + k * 1.5, 'bell', m, 3, v * (k ? 0.6 : 0.9), { pan: Math.sin(t + k) * 0.6 })); });
  p.line(A, 0.6); p.roll(AC, 0.36, [0, 2, 3, 4]); glow(AC, 0.14); s.pad(AC, 'strings', 0.1, 12); s.bar = 8; p.line(B, 0.6); p.roll(BC, 0.38, [0, 2, 3, 4]); s.pad(BC, 'choir', 0.16, 12); s.line(B, 'flute', 0.26, 0, { vib: 1 }); s.bar = 18;
  s.line(A, 'strings', 0.42, 12); p.roll(AC, 0.42, [0, 1, 2, 3, 4, 3]); glow(AC, 0.16); s.pad(AC, 'choir', 0.18); s.bar = 27; p.put(0, n('G5'), 6, 0.3); p.put(2, n('D6'), 6, 0.3); p.put(5, n('B5'), 8, 0.24); s.pad(['C', 'G'], 'strings', 0.1, 12); s.bar = 31; return louder(s.end(0), 1.55);
}
/** Little thieves: mischief on tiptoe, and then a chase. */
function scuffle() {
  const s = score(152), M = tune('E5:1 -:1 G5:1 F#5:1 E5:1 -:1 B4:2 | C5:1 -:1 E5:1 D5:1 C5:1 -:1 A4:2 | B4:1 C5:1 B4:1 A4:1 G4:1 F#4:1 G4:1 A4:1 | B4:2 D#5:2 F#5:2 B5:2 | E5:1 -:1 G5:1 F#5:1 E5:1 -:1 B5:2 | A5:1 -:1 C6:1 B5:1 A5:1 -:1 E5:2 | G5:1 F#5:1 E5:1 D#5:1 E5:1 F#5:1 D#5:1 B4:1 | E5:4 -:4'), C = ['Em', 'Am', 'Em', 'B', 'Em', 'Am', ['Em', 'B'], 'Em'];
  const beat = (list, v, full) => { s.each(list, (c, t, l) => { for (let k = 0; k < l; k++) { s.add(t + k, 'pizz', root(c) + 12 + [0, 12, 7, 12][k % 4], 0.9, v * (k % 2 ? 0.55 : 0.95)); if (full && k % 2 === 0) s.add(t + k, 'bass', root(c), 0.9, v * (k % 4 ? 0.6 : 0.85)); } }); s.drums(list.length, full ? { tom: 'x..x..x.', shake: 'xoxoxoxo', clave: '..x...x.', kick: 'x...x...' } : { tom: 'x..x..x.', shake: 'x.o.x.o.' }); };
  beat(['Em', 'Em'], 0.9, false); s.add(0, 'timpani', n('E2'), 4, 0.8); s.bar = 2; beat(C, 0.85, true); s.line(M, 'pizz', 0.95, 0); s.line(M, 'flute', 0.55, 0); s.bar = 10; beat(C, 0.9, true); s.line(M, 'brass', 0.5, -12); s.line(M, 'strings', 0.6, 0); s.line(M, 'bell', 0.28, 12); s.pad(C, 'strings', 0.2); s.bar = 18;
  const D = ['C', 'D', 'Em', 'Em', 'Am', 'B', 'Em', 'B']; beat(D, 0.9, true); s.line(tune('E5:3 D5:1 C5:2 E5:2 | D5:3 C5:1 B4:2 D5:2 | B4:2 E5:2 G5:2 E5:2 | B5:8 | C6:3 B5:1 A5:2 E5:2 | D#5:3 F#5:1 B5:4 | G5:2 F#5:2 E5:2 G5:2 | F#5:4 D#5:4'), 'strings', 0.75, 0); s.pad(D, 'choir', 0.24); s.bar = 26; return louder(s.end(2), 1.15);
}
/** On a sled: once through the whole song is just about as long as the whole mountain. */
function sleigh() {
  const s = score(208), X = tune('B4:1 B4:1 B4:2 | B4:1 B4:1 B4:2 | B4:1 D5:1 G4:1.5 A4:.5 | B4:4 | C5:1 C5:1 C5:1.5 C5:.5 | C5:1 B4:1 B4:1 B4:.5 B4:.5 | B4:1 A4:1 A4:1 B4:1 | A4:2 D5:2 | B4:1 B4:1 B4:2 | B4:1 B4:1 B4:2 | B4:1 D5:1 G4:1.5 A4:.5 | B4:4 | C5:1 C5:1 C5:1 C5:1 | C5:1 B4:1 B4:1 B4:.5 B4:.5 | D5:1 D5:1 C5:1 A4:1 | G4:4'), XC = ['G', 'G', 'G', 'G', 'C', 'G', 'A', 'D', 'G', 'G', 'G', 'G', 'C', 'G', 'D', 'G'];
  const Y = tune('D4:1 B4:1 A4:1 G4:1 | D4:3 D4:.5 D4:.5 | D4:1 B4:1 A4:1 G4:1 | E4:4 | E4:1 C5:1 B4:1 A4:1 | F#4:4 | D5:1 D5:1 C5:1 A4:1 | B4:4 | D4:1 B4:1 A4:1 G4:1 | D4:4 | D4:1 B4:1 A4:1 G4:1 | E4:3 E4:1 | E4:1 C5:1 B4:1 A4:1 | D5:1 D5:1 D5:1 D5:1 | E5:1 D5:1 C5:1 A4:1 | G4:2 D5:2'), YC = ['G', 'G', 'G', 'C', 'Am', 'D', 'D', 'G', 'G', 'G', 'G', 'C', 'Am', 'D', 'D', 'G'];
  const trot = (list, v) => { s.each(list, (c, t, l) => { for (let k = 0; k < l; k++) { s.add(t + k, k % 2 ? 'pizz' : 'bass', k % 2 ? n(CHORD[c][2]) + 12 : root(c) + (k === 2 ? 7 : 0) + 12, 0.8, v * (k % 2 ? 0.5 : 0.8)); if (k % 2) s.add(t + k, 'pizz', n(CHORD[c][3]) + 12, 0.7, v * 0.42, { pan: 0.3 }); } }); s.drums(list.length, { shake: 'x.o.x.o.', clave: '....x...' }); };
  s.drums(2, { shake: 'x.o.x.o.' }); s.add(0, 'timpani', n('G2'), 2, 0.6); s.add(4, 'timpani', n('D2'), 2, 0.6); s.line(tune('D5:1 D5:1 E5:1 F#5:1 | G5:2 D5:2'), 'flute', 0.5, 12); s.bar = 2;
  trot(XC, 0.9); s.line(X, 'bell', 0.5, 12); s.line(X, 'pizz', 0.9, 12); s.line(X, 'flute', 0.4, 12); s.pad(XC, 'strings', 0.2); s.bar = 18;
  trot(YC, 0.85); s.line(Y, 'strings', 0.75, 12); s.line(Y, 'flute', 0.45, 12); s.pad(YC, 'choir', 0.2); s.bar = 34; s.add(0, 'crash', 60, 1, 0.3);
  trot(XC, 1); s.line(X, 'strings', 0.8, 12); s.line(X, 'brass', 0.55); s.line(X, 'bell', 0.45, 24); s.pad(XC, 'choir', 0.34); s.bar = 50; return louder(s.end(18), 1.25);
}
// --- The knight ---------------------------------------------------------------------------------------------------------------
const PLUM = tune('G5:.5 E5:.5 | G5:1 F#5:1 D#5:1 E5:1 | D5:.5 D5:.5 D5:1 C#5:.5 C#5:.5 C#5:1 | C5:.5 C5:.5 C5:1 B4:.5 E5:.5 C5:.5 E5:.5 | B4:3'), PC = ['Em', 'G', 'Am', 'B'];
/** Asleep on his knees: a music box under a layer of moss. */
function plum() { const s = score(92, 4); s.each(['Em', 'Em', 'Em', 'Em'], (c, t) => { s.add(t, 'pizz', n('E2'), 1, 0.7); s.add(t + 1, 'pizz', n('G3'), 1, 0.4); s.add(t + 2, 'pizz', n('E2'), 1, 0.55); s.add(t + 3, 'pizz', n('G3'), 1, 0.4); }); s.pad(['Em', 'Em'], 'choir', 0.16); s.bar = 4; s.line(PLUM, 'bell', 0.5, 12, { pan: 0.2 }, -1); s.each(PC, (c, t) => { for (const [k, q] of [[0, 0], [1, 1], [2, 0], [3, 2]]) s.add(t + k, 'pizz', k % 2 ? n(CHORD[c][q + 1]) : root(c) + 12, 1, k % 2 ? 0.32 : 0.55); }); s.bar = 9; return louder(s.end(0), 1.9); }
function duel() {
  const s = score(138, 4), run = (list, v) => { s.each(list, (c, t, l) => { for (let k = 0; k < l * 2; k++) s.add(t + k / 2, 'bass', root(c) + (k % 4 === 3 ? 12 : 0), 0.45, v * (k % 4 ? 0.66 : 1)); for (let k = 0; k < l; k++) s.add(t + k, 'chug', root(c) + 12, 0.8, v * (k % 2 ? 0.5 : 0.85), { pan: -0.25 }); }); }, kit = (b, hard) => s.drums(b, { kick: hard ? 'x.ox..x.' : 'x...x...', snare: '..x...x.', hat: 'xoxoxoxo', ...(hard && { tom: '......xx' }) });
  s.pad(['Em', 'Em', 'C', 'B'], 'choir', 0.6); s.each(['Em', 'Em', 'C', 'B'], (c, t) => { s.add(t, 'hit', root(c) + 24, 3, 0.8); s.add(t, 'timpani', root(c) + 12, 3, 0.9); s.add(t + 3, 'timpani', root(c) + 12, 1, 0.5); }); run(['Em', 'Em', 'C', 'B'], 0.7); s.bar = 4;
  const low = tune('G4:.5 E4:.5 | G4:1 F#4:1 D#4:1 E4:1 | D4:.5 D4:.5 D4:1 C#4:.5 C#4:.5 C#4:1 | C4:.5 C4:.5 C4:1 B3:.5 E4:.5 C4:.5 E4:.5 | B3:3'), reply = tune('B4:1 E5:1 G5:1.5 F#5:.5 | E5:1 D#5:1 E5:2 | A4:1 C5:1 E5:1.5 D5:.5 | C5:1 B4:1 A4:2 | G4:1 B4:1 E5:1.5 D#5:.5 | E5:1 F#5:1 G5:2 | F#5:1 E5:1 D#5:1 C5:1 | B4:4'), RC = ['Em', 'Em', 'Am', 'Am', 'Em', 'Em', 'B', 'B'];
  for (let r = 0; r < 2; r++) { run(PC, 0.9); kit(4, r); s.line(PLUM, 'bell', 0.62, 12, { pan: 0.2 }, -1); s.line(low, 'brass', 0.9, 0, {}, -1); if (r) s.line(PLUM, 'lead', 0.5, 0, {}, -1); s.pad(PC, 'strings', 0.4); s.bar += 4; }
  s.add(0, 'crash', 60, 1, 0.7); run(RC, 1); kit(8, 1); s.line(reply, 'brass', 0.95); s.line(reply, 'strings', 0.7, 12); s.pad(RC, 'choir', 0.5); s.bar += 8;
  s.add(0, 'crash', 60, 1, 0.5); s.pad(PC, 'strings', 0.5); s.drums(4, { tom: 'x.xx.x.x', shake: 'xxxxxxxx' }); s.each(PC, (c, t) => { s.add(t, 'timpani', root(c) + 12, 4, 0.9); for (let k = 0; k < 8; k++) s.add(t + k / 2, 'pizz', root(c) + 24 + [0, 12, 7, 12][k % 4], 0.5, 0.6); }); s.line(PLUM, 'flute', 0.8, 12, {}, -1); s.line(PLUM, 'pizz', 0.7, 0, {}, -1); s.bar += 4; run(PC, 1); kit(4, 1); s.line(PLUM, 'strings', 0.95, 12, {}, -1); s.line(low, 'brass', 1, 0, {}, -1); s.line(PLUM, 'bell', 0.5, 24, {}, -1); s.pad(PC, 'choir', 0.5); s.bar += 4;
  return louder(s.end(4), 0.86);
}
/** Under the mountain: a lullaby, hummed for a hundred winters, and drops of water that keep time. */
function hollow() {
  const s = score(80, 6), p = hands(s), M = tune('E5:3 B4:3 | G4:1 A4:1 B4:4 | C5:3 A4:2 G4:1 | F#4:6 | E5:3 G5:3 | F#5:1 E5:1 B4:4 | A4:2 C5:2 F#4:2 | E4:6'), N = tune('G5:3 F#5:2 E5:1 | D5:4 B4:2 | C5:3 E5:3 | B4:6 | G5:3 F#5:2 E5:1 | D5:2 E5:2 B4:2 | A4:3 F#4:3 | E4:6'), C1 = ['Em', 'G', 'Am', 'B', 'Em', 'G', 'Am', 'Em'], C2 = ['Em', 'G', 'C', 'B', 'Em', 'G', 'Am', 'Em'];
  const drops = (list, v) => s.each(list, (c, t) => { const q = CHORD[c].slice(1).map(n); s.add(t + 1.5, 'bell', q[2] + 12, 3, v, { pan: 0.5 }); s.add(t + 4, 'bell', q[0] + 24, 3, v * 0.7, { pan: -0.5 }); });
  p.roll(['Em', 'Am'], 0.34, [0, 2, 3]); drops(['Em', 'Am'], 0.13); s.pad(['Em', 'Am'], 'choir', 0.1); s.bar = 2; s.line(M, 'flute', 0.3, 0, { vib: 1 }); p.roll(C1, 0.34, [0, 2, 3]); drops(C1, 0.11); s.pad(C1, 'choir', 0.12); s.bar = 10; p.line(N, 0.56); p.roll(C2, 0.34, [0, 2, 3, 4]); s.pad(C2, 'strings', 0.1, 12); s.bar = 18;
  p.line(M, 0.56); s.line(M, 'strings', 0.2, 0); p.roll(C1, 0.34, [0, 2, 3]); drops(C1, 0.13); s.pad(C1, 'choir', 0.14); s.bar = 27; p.put(0, n('B5'), 5, 0.24); p.put(3, n('E5'), 8, 0.24); drops(['Em', 'Em'], 0.12); s.bar = 29; return louder(s.end(0), 1.7);
}
/** A very large person bounces on a throne: In the Hall of the Mountain King (E. Grieg, 1875, public domain). Every time a little louder, and a little faster. */
function hall() {
  const s = score(150), M = tune('E4:1 F#4:1 G4:1 A4:1 B4:1 G4:1 B4:2 | A#4:1 F#4:1 A#4:2 A4:1 F4:1 A4:2 | E4:1 F#4:1 G4:1 A4:1 B4:1 G4:1 B4:1 E5:1 | D5:1 B4:1 G4:1 B4:1 D5:4'), N = tune('B4:1 C#5:1 D#5:1 E5:1 F#5:1 D#5:1 F#5:2 | G5:1 D#5:1 G5:2 F#5:1 D#5:1 F#5:2 | B4:1 C#5:1 D#5:1 E5:1 F#5:1 D#5:1 F#5:2 | G5:1 D#5:1 G5:2 F#5:4');
  const march = (c, bars, v, full) => { for (let b = 0; b < bars; b++) for (let k = 0; k < 8; k++) { const t = b * 8 + k, r = root(c) + 12; if (k % 2 === 0) s.add(t, 'bass', r + (k % 4 ? 7 : 0) - (full ? 12 : 0), 0.9, v * (k % 4 ? 0.7 : 1)); else s.add(t, 'pizz', r + 19, 0.7, v * 0.5, { pan: 0.3 }); if (full && k % 2 === 0) s.add(t, 'timpani', r, 1, v * (k % 4 ? 0.35 : 0.6)); } };
  const pass = (lead, v, up, full) => { march('Em', 4, v, full); for (const [i, w] of lead) s.line(M, i, w, up); s.bar += 4; march('B', 4, v, full); for (const [i, w] of lead) s.line(N, i, w, up); s.bar += 4; };
  pass([['pizz', 0.95]], 0.7, -12, false); s.drums(8, { shake: 'x.o.x.o.' }); pass([['pizz', 0.9], ['flute', 0.4]], 0.8, 0, false); s.drums(8, { shake: 'xoxoxoxo', kick: 'x...x...', clave: '..x...x.' }); pass([['strings', 0.75], ['pizz', 0.7], ['brass', 0.4]], 0.9, 0, true);
  s.drums(8, { kick: 'x.x.x.x.', snare: '..x...x.', hat: 'xoxoxoxo' }); s.add(0, 'crash', 60, 1, 0.6); pass([['brass', 0.75], ['strings', 0.8], ['bell', 0.3]], 1, 0, true); s.pad(['Em', 'B'], 'choir', 0.4); s.each(['Em', 'Em', 'B', 'Em'], (c, t) => { for (const k of [0, 3, 6]) { s.add(t + k, 'hit', root(c) + 24, 1, 0.5); s.add(t + k, 'timpani', root(c) + 12, 1.5, 0.8); } }); s.bar += 4; return louder(s.end(0), 1.0);
}
/** What the music box in the little house plays: Silent Night (F. X. Gruber, 1818, public domain). */
function lullaby() {
  const s = score(76, 6), p = hands(s), L = 'G4:3 A4:1 G4:2 | E4:6 | G4:3 A4:1 G4:2 | E4:6 | D5:4 D5:2 | B4:6 | C5:4 C5:2 | G4:6 | A4:4 A4:2 | C5:3 B4:1 A4:2 | G4:3 A4:1 G4:2 | E4:6 | A4:4 A4:2 | C5:3 B4:1 A4:2 | G4:3 A4:1 G4:2 | E4:6 | D5:4 D5:2 | F5:3 D5:1 B4:2 | C5:6 | E5:6 | C5:2 G4:2 E4:2 | G4:3 F4:1 D4:2 | C4:6 | C4:6', C = ['C', 'C', 'C', 'C', 'G', 'G', 'C', 'C', 'F', 'F', 'C', 'C', 'F', 'F', 'C', 'C', 'G', 'G', 'C', 'C', 'C', 'G', 'C', 'C'], M = tune(L);
  const comb = (v) => s.each(C, (c, t) => { const q = CHORD[c].slice(1).map(n); [q[0], q[1], q[2], q[1]].forEach((m, k) => s.add(t + k * 1.5, 'bell', m + 12, 2, v * (k ? 0.6 : 1), { pan: Math.sin(t + k) * 0.4 })); }); s.line(M, 'bell', 0.5, 24); comb(0.13); s.bar = 24; s.line(M, 'bell', 0.42, 24); p.line(M, 0.42, 12); comb(0.12); s.pad(C, 'strings', 0.08, 12); s.bar = 49; return louder(s.end(0), 1.5);
}
export const TUNES = { lullaby, hall, hollow, wander, dawn, aurora, scuffle, sleigh, plum, duel };
const sting = (bpm, parts) => { const s = score(bpm); for (const [line, inst, vel, up = 0] of parts) s.line(tune(line), inst, vel, up); return louder({ events: s.end(0).events, eighth: 60 / bpm / 2 }, 1.6); };
export const CUES = {
  force: () => sting(116, [['E4:1 B4:1 E5:1 G#5:1 B5:2 E6:6', 'bell', 0.9], ['E4:4 G#4:2 B4:6', 'choir', 0.8], ['B3:4 E4:2 G#4:6', 'strings', 0.7], ['E2:4 E2:6', 'timpani', 0.6]]),
  shard: () => sting(132, [['G4:1 D5:1 G5:1 B5:1 A5:2 D6:2 | G6:8', 'bell', 0.9], ['G4:4 C5:4 | D5:8', 'strings', 0.8], ['B3:4 E4:4 | G4:8', 'choir', 0.7], ['D5:4 E5:2 F#5:2 | G5:8', 'flute', 0.8], ['G2:4 C3:4 | G2:8', 'timpani', 0.6]]),
  safe: () => sting(150, [['B4:1 D5:1 G5:2 F#5:1 G5:5', 'pizz', 1], ['G4:4 G4:6', 'strings', 0.5], ['D6:1 -:1 G6:4', 'bell', 0.6]]), gift: () => sting(160, [['G4:1 B4:1 D5:1 G5:2 E5:1 G5:5', 'bell', 1], ['D5:1 G5:1 B5:1 D6:2 C6:1 D6:5', 'flute', 0.7], ['G3:3 C4:3 G3:5', 'timpani', 0.5]]),
  fall: () => sting(84, [['B4:2 A4:2 F#4:2 E4:8', 'pianoL', 0.9], ['G4:4 E4:10', 'strings', 0.5]]), eyes: () => sting(70, [['D5:3 G5:3 A5:8', 'pianoH', 0.6], ['G3:6 E3:8', 'pianoL', 0.5]]),
};
