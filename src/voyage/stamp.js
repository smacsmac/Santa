// Shrinking sprites without shimmer: each size is made once, smoothly, then
// given back its hard pixel edge and kept.
const sizes = new WeakMap(), STEP = Math.log(1.055);

function made(img, w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const q = c.getContext('2d', { willReadFrequently: true });
  q.imageSmoothingEnabled = true;
  q.imageSmoothingQuality = 'high';
  q.drawImage(img, 0, 0, w, h);
  const im = q.getImageData(0, 0, w, h), d = im.data;
  for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 104 ? 255 : 0;
  q.putImageData(im, 0, 0);
  return c;
}
export function sized(img, s) {
  if (s > 1.3 || (s > 0.97 && s < 1.03)) return null;
  let list = sizes.get(img);
  if (!list) sizes.set(img, list = new Map());
  const n = Math.round(Math.log(s) / STEP);
  let c = list.get(n);
  if (!c) { const k = Math.exp(n * STEP); list.set(n, c = made(img, Math.max(1, Math.round(img.width * k)), Math.max(1, Math.round(img.height * k)))); }
  return c;
}
/** Draw img at scale s with its bottom centre (or the given fractions of its size) at x, y. */
export function stamp(g, img, x, y, s, ox = 0.5, oy = 1) {
  const c = sized(img, s), w = c ? c.width : Math.round(img.width * s), h = c ? c.height : Math.round(img.height * s);
  if (c) g.drawImage(c, Math.round(x - w * ox), Math.round(y - h * oy)); else g.drawImage(img, Math.round(x - w * ox), Math.round(y - h * oy), w, h);
}

// --- Big scenery that keeps coming closer: any size, any place between two pixels, so that nothing jumps -------------
const levels = new WeakMap();
/** The same picture at 1, 0.71, 0.5, 0.35 ... of its size; -1 is twice as large, with hard pixels. */
function level(img, n) {
  if (n === 0) return img;
  let list = levels.get(img);
  if (!list) levels.set(img, list = {});
  if (list[n]) return list[n];
  const k = n < 0 ? 2 : Math.SQRT1_2 ** n, from = n < 2 ? img : level(img, n - 2), w = img.width * k, h = img.height * k, c = Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) }), q = c.getContext('2d'), j = n < 2 ? 1 : k * 2;
  q.imageSmoothingEnabled = n > 0; q.imageSmoothingQuality = 'high';
  q.drawImage(from, 0, 0, img.width * j, img.height * j, 0, 0, w, h);
  return (list[n] = c);
}
/** Like stamp(), but smooth from one moment to the next. */
export function glide(g, img, x, y, s, ox = 0.5, oy = 1) {
  const n = s > 1 ? -1 : Math.min(7, Math.floor(-2 * Math.log2(s) + 0.01)), pic = level(img, n), k = n < 0 ? 2 : Math.SQRT1_2 ** n, w = img.width * s, h = img.height * s;
  g.imageSmoothingEnabled = true;
  g.drawImage(pic, 0, 0, img.width * k, img.height * k, x - w * ox, y - h * oy, w, h);
  g.imageSmoothingEnabled = false;
}
/** Things on the route: crisp and a little coarse far away, smooth once they are large enough to be seen jumping. */
export const comer = (g, img, x, y, s, ox, oy) => (s < 0.5 ? stamp : glide)(g, img, x, y, s, ox, oy);
