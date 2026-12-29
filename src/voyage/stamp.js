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
