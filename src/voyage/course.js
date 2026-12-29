// The route of the boat level. A row is three characters, one per lane:
//   o mint     O big sweet    ^ mint high in the air   h heart    u cocoa (full speed)
//   i ice      c candy cane   m sea urchin             (I C M: with mints to jump for)
//   B iceberg  T tentacle: no jumping over these       r ramp
//   g garland  s seagull: stay low                     p present on a balloon, for the gunner
//   w a wave across all three lanes: it lifts the boat
// Words that start with ! are events. A pattern name with ~ is mirrored.
import { rng } from '../core/pix.js';

export const ROW = 150;
const P = {
  rest: '... ... ...',
  line: '.o. .o. .o. .o.', left: 'o.. o.. o.. o..', wave: '.o. .o. o.. o.. o.. .o. .o. ..o ..o ..o .o.',
  split: 'o.o o.o o.o oBo o.o ... ...', side: '.oo .oo B.o ..o ..o ... ...', slalom: '.o. .oo B.o ..o .o. oo. o.B o.. o.. .o. ... ...',
  hop: '.o. .o. .o. ... CCC ... ... ... ...', hopone: '.o. .o. ... BIB ... ... ... ...', hops: '... ICI ... ... ... ... MCM ... ... ... ...',
  low: '.o. .o. ggg .o. .o. ... ...', lowhop: '.o. ... cCc ... ... ... .o. ggg .o. ... ...', gulls: 'o.. o.. s.. o.. .os .o. .o. ... ...',
  dash: '.u. .o. .o. .i. .o. .o. iii .o. .o. .mo .o. .o. ... ...', fly: '.r. ... .^. .^. .^. .^. ... .O. ...', flyside: 'or. ... .^. .^. .^. .^. ... BOB ... ... ...',
  urchins: '.oo m.o ..o ..o .om .o. oo. omm o.. o.. ... ...', arms: 'o.. o.. oT. o.. .o. ..o T.o ..o ..o ... ...', alley: 'BoB .o. BoB ... .oB .o. Bo. ... ... ...', gate2: 'Bo. .o. ... ggg ... ... .oB ... ...',
  sweets: 'oOo .o. ... .o. oOo ... ...', maze: 'Bo. .o. .oB ... .oB .o. Bo. .o. BoB .o. ... ...', surge: '... .w. ... .o. o.. .w. ... .m. ... .w. .O. ... ...',
  gift: '... .p. ... ...', gifts: 'p.. ... ..p ... ...', life: '... h.. ... ... ...', treat: 'BOB ... ... ...', treat2: '... OBO ... ... ...',
};
const parts = (s) => s.trim().split(/\s+/);
/**
 * One entry per stretch between two gates, each a small world of its own.
 *  air    the weather: null, 'mist' or 'storm'
 *  tune   the music
 *  shore  what lies beside the route; near: distance from the middle, gap: how closely it stands
 *  duty   who turns up when the gunner has had nothing to do for a while
 */
export const SECTIONS = [
  { name: 'THE CANDY ISLANDS', air: null, tune: 'sail', shore: ['lolly', 'cake', 'palm', 'lolly', 'cake', 'whale', 'tower'], near: [330, 240], gap: [330, 260], duty: ['raider', 'duck'], text: `
    rest !hint:lanes line left~ sweets side !hint:jump rest hop rest
    !raider sweets~ !hint:fly rest fly !hint:low rest low gift
    !hint:cocoa rest dash !raider slalom treat rest` },
  { name: 'THE ICE PASS', air: 'mist', tune: 'ice', shore: ['cliff', 'crag', 'cliff'], near: [292, 30], gap: [150, 40], duty: ['duck'], text: `
    rest left !arch maze rest low urchins !duck !arch arms rest gulls gift
    !arch !hint:cocoa dash arms~ life !duck urchins~ !arch gate2 treat2 rest` },
  { name: 'THE PIRATE STORM', air: 'storm', tune: 'boss', shore: ['reef', 'wreck', 'reef', 'tower'], near: [330, 200], gap: [420, 380], duty: ['raider', 'raider', 'duck'], text: `
    rest !raider surge !raider:blue rest wave !chaser rest surge !duck gifts
    !raider alley !chaser rest surge~ life !raider:blue dash
    lowhop !duck !raider surge arms gift !chaser treat rest rest` },
];
export const BOSS = SECTIONS.length;

/** Turns the text into a list of things with a place on the route, nearest first. */
function rows(text, hard, seed) {
  const out = [], r = rng(seed);
  let z = 1500, busy = 0;
  const lay = (row) => {
    let cells = [...row];
    const solid = cells.filter((c) => /[icmICMBTgs]/.test(c)).length;
    // The hard way: a second obstacle beside a lonely one, always with a way through
    if (hard && solid === 1 && r() < 0.6) { const free = [0, 1, 2].filter((i) => cells[i] === '.' || cells[i] === 'o'); if (free.length > 1) cells[free[Math.floor(r() * free.length)]] = r() < 0.5 ? 'm' : 'i'; } else if (hard && !solid && z - busy > ROW * 6 && r() < 0.34) { cells[Math.floor(r() * 3)] = 'mics'[Math.floor(r() * 4)]; }
    if (cells.some((c) => /[icmICMBTgs]/.test(c))) busy = z;
    cells.forEach((c, lane) => { if (c !== '.') out.push({ at: z, c, lane }); });
    z += ROW;
  };
  for (const w of parts(text)) {
    if (w[0] === '!') { const [name, arg] = w.slice(1).split(':'); out.push({ at: z, event: name, arg }); if (hard && name !== 'hint' && name !== 'arch' && r() < 0.75) out.push({ at: z + ROW * (name === 'duck' ? 2 : 7), event: name, arg: arg === 'blue' ? undefined : 'blue' }); continue; }
    const flip = w.endsWith('~'), list = P[flip ? w.slice(0, -1) : w];
    for (const row of list ? parts(list) : [w]) lay(flip ? [...row].reverse().join('') : row);
  }
  return { list: out.sort((a, b) => a.at - b.at), length: z };
}
/** The whole route: where each stretch starts, and everything that waits along it. */
export function chart(hard) {
  const starts = [], list = [], shores = [];
  let at = 0;
  SECTIONS.forEach((s, i) => {
    const q = rows(s.text, hard, 40 + i), r = rng(90 + i);
    starts.push(at);
    for (const e of q.list) list.push({ ...e, at: e.at + at });
    let side = i % 2 ? 1 : -1;
    for (let z = at + (s.air ? 900 : 200), n = 0; z < at + q.length + (s.air ? 0 : 600); z += s.gap[0] + r() * s.gap[1], n++, side = -side) { const kind = s.shore[Math.floor(r() * s.shore.length)]; shores.push({ at: z, kind, x: side * (s.near[0] + r() * s.near[1] + (kind === 'whale' ? 60 : 0)) }); }
    at += q.length;
  });
  starts.push(at);
  return { starts, list, shores, end: at };
}
