// Background painter, one of two: same drawing code, but "canvases" are plain pixel buffers.
import { Pix } from '../core/pix.js';
import { parts } from './levelart.js';

const buffers = [];
Pix.prototype.canvas = function () { buffers.push(this.d.buffer); return { pixels: this.d.buffer, w: this.w, h: this.h }; };
const art = {}, steps = parts()[Number(self.name) || 0];
steps.forEach((step, i) => { step(art); postMessage({ progress: (i + 1) / steps.length }); });
postMessage({ art }, [...new Set(buffers)]);
