// The diary: what the game did, and what went wrong. It stays in this browser and is
// never sent anywhere. log.html shows it, for grown-ups who want to know, or to pass it on.
const KEY = 'santa.log', MOST = 600, LONG = 700;
/** Which game this is. Changed by hand, whenever something goes out. */
export const EDITION = '2027-01-02 F';
let lines = [], late = 0;
try { lines = JSON.parse(localStorage.getItem(KEY)) ?? []; if (!Array.isArray(lines)) lines = []; } catch { /* a new diary, then */ }

/** Writes it down for good. */
export function flush() { clearTimeout(late); late = 0; try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* then it is only good for today */ } }
const text = (v) => (v instanceof Error ? `${v.name}: ${v.message} ${(v.stack ?? '').split('\n').filter((l) => /\.js/.test(l)).slice(0, 5).map((l) => l.trim().replace(/\(?https?:\/\/[^ ]*?\/(src\/)?/, '(')).join(' < ')}` : typeof v === 'string' ? v : JSON.stringify(v) ?? String(v));
/** One line more. The same line again and again only counts up. */
export function note(...what) {
  const s = what.map(text).join(' ').slice(0, LONG), last = lines[lines.length - 1], t = new Date().toISOString().slice(0, 19);
  if (last && last[1] === s) { last[2] = (last[2] ?? 1) + 1; last[3] = t; } else { lines.push([t, s]); if (lines.length > MOST) lines.splice(0, lines.length - MOST); }
  if (!late) late = setTimeout(flush, 1500);
}
/** Something that should not have happened. It is written down at once, in case nothing comes after it. */
export function oops(...what) { note('!', ...what); flush(); }
export const diary = () => lines.map(([t, s, n, until]) => `${t.replace('T', ' ')}  ${s}${n > 1 ? `  (x${n}, ${until.slice(11)})` : ''}`).join('\n');

/** From here on everything that goes wrong anywhere is written down. Only the game itself does this, not the page that shows the diary. */
export function listen() {
  note(`--- START --- ${EDITION}, page of ${document.lastModified}, window ${innerWidth}x${innerHeight} x${devicePixelRatio}, ${navigator.hardwareConcurrency ?? '?'} cores, ${navigator.language}, ${navigator.userAgent}`);
  addEventListener('error', (e) => oops(e.error ?? `${e.message} ${e.filename}:${e.lineno}`));
  addEventListener('unhandledrejection', (e) => oops('promise', e.reason ?? '?'));
  addEventListener('pagehide', () => { note('page put away'); flush(); });
  document.addEventListener('visibilitychange', () => note(document.hidden ? 'hidden' : 'visible'));
  addEventListener('gamepadconnected', (e) => note('gamepad', e.gamepad.index, e.gamepad.id)); addEventListener('gamepaddisconnected', (e) => note('gamepad gone', e.gamepad.index));
  for (const k of ['warn', 'error']) { const say = console[k].bind(console); console[k] = (...a) => { say(...a); oops(k, ...a); }; }
}
