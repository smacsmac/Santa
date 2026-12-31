// 8x8 arcade lettering, plus a smooth 16-pixel version for menus.
import { Pix, Mask, mix, clamp } from './pix.js';

const G = {
  0: '384CC6C6C66438', 1: '1838181818187E', 2: '7CC60E3C78E0FE', 3: '7E0C183C06C67C', 4: '1C3C6CCCFE0C0C',
  5: 'FCC0FC0606C67C', 6: '3C60C0FCC6C67C', 7: 'FEC60C18303030', 8: '7CC6C67CC6C67C', 9: '7CC6C67E060C78',
  A: '386CC6C6FEC6C6', B: 'FCC6C6FCC6C6FC', C: '3C66C0C0C0663C', D: 'F8CCC6C6C6CCF8', E: 'FEC0C0FCC0C0FE',
  F: 'FEC0C0FCC0C0C0', G: '3E60C0CEC6663E', H: 'C6C6C6FEC6C6C6', I: '7E18181818187E', J: '06060606C6C67C',
  K: 'C6CCD8F0F8DCCE', L: 'C0C0C0C0C0C0FE', M: 'C6EEFEFED6C6C6', N: 'C6E6F6FEDECEC6', O: '7CC6C6C6C6C67C',
  P: 'FCC6C6C6FCC0C0', Q: '7CC6C6C6DECC7A', R: 'FCC6C6CEF8DCCE', S: '78CCC07C06C67C', T: '7E181818181818',
  U: 'C6C6C6C6C6C67C', V: 'C6C6C6EE7C3810', W: 'C6C6D6FEFEEEC6', X: 'C6EE7C387CEEC6', Y: '6666663C181818',
  Z: 'FE0E1C3870E0FE', ' ': '00000000000000', '!': '18181818180018', '?': '7CC60C18180018', '.': '00000000001818',
  ',': '00000000181830', "'": '18183000000000', ':': '00181800181800', '-': '0000007E000000', '+': '0018187E181800', '/': '060C183060C080',
};

// Accents sit in the two rows above a capital, the cedilla in the row below
const ACCENT = { '\u0300': [0x30, 0x18], '\u0301': [0x0c, 0x18], '\u0302': [0x18, 0x66], '\u0308': [0, 0x6c], '\u0327': [0, 0, 0x18] };
/** Pixel test for one character; rows run from -2 to 7. */
function bits(ch) {
  const [base, mark] = ch.normalize('NFD'), h = G[base] ?? G['?'], m = ACCENT[mark] ?? [];
  const row = (y) => (y < 0 ? m[y + 2] ?? 0 : y > 6 ? (y === 7 && m[2]) || 0 : parseInt(h.substr(y * 2, 2), 16));
  return (x, y) => (y < -2 || y > 7 || x < 0 || x > 7 ? 0 : (row(y) >> (7 - x)) & 1);
}

/** Text as a mask. size 1 = 8px, size 2 = 16px with Scale2x smoothing. */
function textMask(str, size, pad) {
  const adv = 8 * size, m = new Mask(str.length * adv + pad * 2, 8 * size + pad * 2);
  [...str].forEach((ch, i) => {
    const b = bits(ch);
    for (let y = -2; y < 8; y++) for (let x = 0; x < 8; x++) {
      const X = pad + i * adv + x * size, Y = pad + y * size, e = b(x, y);
      if (size === 1) { if (e) m.a[Y * m.w + X] = 1; continue; }
      const u = b(x, y - 1), d = b(x, y + 1), l = b(x - 1, y), r = b(x + 1, y), split = u !== d && l !== r;
      m.a[Y * m.w + X] = split && l === u ? l : e;
      m.a[Y * m.w + X + 1] = split && u === r ? r : e;
      m.a[(Y + 1) * m.w + X] = split && l === d ? l : e;
      m.a[(Y + 1) * m.w + X + 1] = split && d === r ? r : e;
    }
  });
  return m;
}

// Vertical colour bands, top to bottom
const STYLES = {
  steel: [0xffffff, 0xd8e8f8, 0x98b8e0, 0x6888c0],
  gold: [0xfffce0, 0xffe470, 0xffb428, 0xe07018],
  fire: [0xffe870, 0xffa830, 0xf05820, 0xb81c20],
  white: [0xffffff, 0xffffff, 0xffffff, 0xffffff],
  dim: [0x7880b0, 0x6068a0, 0x485088, 0x343c70],
  ink: [0x181230, 0x181230, 0x181230, 0x181230], // plain, for paper and speech bubbles
  red: [0xffb0a0, 0xff5848, 0xd82838, 0x981028],
  rose: [0xffe8e0, 0xffb0a8, 0xff8088, 0xf05870], // red that can be read in the dark
};

const cache = new Map(), padOf = (size) => (size === 1 ? 3 : 6);
/** Ready-to-draw text canvas (cached), with outline and drop shadow. */
export function text(str, { size = 1, style = 'steel' } = {}) {
  const key = `${size}|${style}|${str}`;
  if (cache.has(key)) return cache.get(key);
  const pad = padOf(size), m = textMask(str.toUpperCase(), size, pad), p = new Pix(m.w, m.h), c = STYLES[style];
  const o = m.grow(size === 1 ? 1 : 1.5);
  if (style !== 'ink') p.fill(o.shift(0, size).or(o), 0x08041a);
  p.fill(m, (x, y) => {
    const t = clamp((y - pad) / (7 * size - 1)) * 3, k = Math.min(2, Math.floor(t));
    return mix(c[k], c[k + 1], Math.round((t - k) * 2) / 2);
  });
  const cv = p.canvas();
  cache.set(key, cv);
  return cv;
}
export function drawText(g, str, x, y, opt = {}) {
  const c = text(str, opt), pad = padOf(opt.size ?? 1);
  const w = c.width - pad * 2, ox = opt.align === 'left' ? 0 : opt.align === 'right' ? w : w / 2;
  g.drawImage(c, Math.round(x - ox - pad), Math.round(y - pad));
}
