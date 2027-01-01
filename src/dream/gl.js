// A thin layer over WebGL 2: programs, meshes, pictures and things to draw into.
import { note, oops } from '../core/log.js';

/** What a graphics card draws in place of an effect that it will not have: nothing at all. */
const NOTHING = ['#version 300 es\nvoid main() { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }', '#version 300 es\nprecision mediump float;\nout vec4 oCol;\nvoid main() { oCol = vec4(0.0); }'];

export class GL {
  constructor(canvas, o = {}) {
    const g = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false, desynchronized: false, ...o });
    if (!g) throw new Error('no WebGL 2');
    Object.assign(this, { g, canvas, programs: [], lost: false, strict: 0, slow: g.getExtension('KHR_parallel_shader_compile'), sharp: g.getExtension('EXT_texture_filter_anisotropic'), bytes: 0, calls: 0, tris: 0 });
    this.smooth = !!g.getExtension('OES_texture_float_linear');
    this.timer = g.getExtension('EXT_disjoint_timer_query_webgl2');
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; oops('dream: the card is gone'); });
    this.frame = g.createBuffer(); this.current = null; this.units = [];
  }
  /** Who draws for us, by the name on its box. soft: there is no graphics card at all, and the processor has to do it. */
  who() {
    if (this.name) return this.name; const { g } = this, e = g.getExtension('WEBGL_debug_renderer_info'), raw = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) ?? ''), m = /^ANGLE \((.*)\)\s*$/.exec(raw), name = m ? m[1].split(', ').slice(1).join(', ') || m[1] : raw;
    return this.name = { raw, soft: /swiftshader|basic render|llvmpipe|softpipe|\bwarp\b|software/i.test(raw), name: name.replace(/\((R|TM|C)\)/gi, '').replace(/\s*\(0x[0-9a-f]+\)/gi, '').replace(/(\s+(Direct3D|OpenGL|Vulkan|Metal|vs_\d)|,).*$/i, '').replace(/[^A-Za-z0-9 .+-]/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 32) };
  }
  /** Compiling happens on the side where the browser can do that; see ready(). attribs: names in order. must: no picture without it. */
  program(name, vs, fs, attribs = [], must = true) { const o = { name, must, off: false, done: false, at: {}, ...this.build(vs, fs, attribs) }; this.programs.push(o); return o; }
  build(vs, fs, attribs = []) {
    const { g } = this, p = g.createProgram(), sh = [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]].map(([t, src]) => { const s = g.createShader(t); g.shaderSource(s, src); g.compileShader(s); g.attachShader(p, s); return s; });
    attribs.forEach((a, i) => a && g.bindAttribLocation(p, i, a)); g.linkProgram(p); return { p, sh };
  }
  /** True once every program is there; throws when one of them never will be. */
  ready() {
    const { g, slow } = this;
    for (const o of this.programs) { if (o.done) continue; if (slow && !g.getProgramParameter(o.p, slow.COMPLETION_STATUS_KHR)) return false; this.check(o); if (!slow) return this.programs.every((q) => q.done); }
    return true;
  }
  check(o) {
    const { g } = this; o.done = true;
    if (!g.getProgramParameter(o.p, g.LINK_STATUS)) {
      const why = `${o.name}: ${g.getProgramInfoLog(o.p)} ${o.sh.map((s) => g.getShaderInfoLog(s)).join(' ')}`; if (o.must || o.off || g.isContextLost()) throw new Error(why);
      console.warn(why); o.sh.forEach((s) => g.deleteShader(s)); g.deleteProgram(o.p); Object.assign(o, this.build(...NOTHING), { off: true }); return this.check(o);
    }
    for (const s of o.sh) g.deleteShader(s);
    const n = g.getProgramParameter(o.p, g.ACTIVE_UNIFORMS); let unit = 0; g.useProgram(o.p); this.current = o;
    for (let i = 0; i < n; i++) { const u = g.getActiveUniform(o.p, i), name = u.name.replace('[0]', ''), loc = g.getUniformLocation(o.p, u.name); if (!loc) continue; const pic = [g.SAMPLER_2D, g.SAMPLER_3D, g.SAMPLER_2D_SHADOW, g.SAMPLER_2D_ARRAY, g.SAMPLER_CUBE].includes(u.type); o.at[name] = { loc, type: u.type, size: u.size, unit: pic ? unit++ : -1 }; if (pic) g.uniform1i(loc, o.at[name].unit); }
    const b = g.getUniformBlockIndex(o.p, 'Frame'); if (b !== g.INVALID_INDEX) g.uniformBlockBinding(o.p, b, 0);
  }
  /**
   * Some cards only find out while they draw that they cannot do something, and
   * then they try again with every single thing they draw. So the first few
   * pictures are checked one program at a time, and whatever is refused is left out.
   */
  trust() {
    const { g, current: o } = this; let bad = 0; for (let e, i = 0; i < 6 && (e = g.getError()); i++) { if (e === g.INVALID_OPERATION) bad = e; else note('dream: card says', e, 'at', o?.name); } if (!bad || !o || g.isContextLost()) return;
    oops(`dream: ${o.name} is refused${o.off ? ' again' : ''}`); if (o.must) throw new Error(`${o.name}: the card will not draw it`); if (o.off) return;
    Object.assign(o, this.build(...NOTHING), { off: true, done: false, at: {} }); this.current = null;
  }
  use(o, values) { if (this.strict && this.current !== o) this.trust(); if (!o.done) this.check(o); if (this.current !== o) { this.g.useProgram(o.p); this.current = o; } if (values) this.set(values); return o; }
  set(values) {
    const { g, current: o } = this;
    for (const k in values) {
      const u = o.at[k], v = values[k]; if (!u || v === undefined) continue;
      if (u.unit >= 0) { g.activeTexture(g.TEXTURE0 + u.unit); g.bindTexture(v.kind ?? g.TEXTURE_2D, v.t); continue; }
      switch (u.type) {
        case g.FLOAT: if (v.length) g.uniform1fv(u.loc, v); else g.uniform1f(u.loc, v); break;
        case g.FLOAT_VEC2: g.uniform2fv(u.loc, v); break; case g.FLOAT_VEC3: g.uniform3fv(u.loc, v); break; case g.FLOAT_VEC4: g.uniform4fv(u.loc, v); break;
        case g.FLOAT_MAT4: g.uniformMatrix4fv(u.loc, false, v); break; default: g.uniform1i(u.loc, v);
      }
    }
  }
  /** Numbers everybody needs, sent once a picture. */
  share(data) { const { g } = this; g.bindBuffer(g.UNIFORM_BUFFER, this.frame); g.bufferData(g.UNIFORM_BUFFER, data, g.DYNAMIC_DRAW); g.bindBufferBase(g.UNIFORM_BUFFER, 0, this.frame); }

  // --- Meshes -------------------------------------------------------------------------------------------------
  buffer(data, kind, use) { const { g } = this, b = g.createBuffer(); g.bindBuffer(kind ?? g.ARRAY_BUFFER, b); g.bufferData(kind ?? g.ARRAY_BUFFER, data, use ?? g.STATIC_DRAW); this.bytes += data.byteLength ?? data; return b; }
  /** streams: [{ buf, stride, each, list: [[slot, size, type, normalised, offset, whole numbers?], ...] }] */
  vao(streams, idx) {
    const { g } = this, v = g.createVertexArray(); g.bindVertexArray(v);
    for (const s of streams) { g.bindBuffer(g.ARRAY_BUFFER, s.buf); for (const [slot, size, type, unit, off, whole] of s.list) { g.enableVertexAttribArray(slot); if (whole) g.vertexAttribIPointer(slot, size, type, s.stride, off); else g.vertexAttribPointer(slot, size, type, unit, s.stride, off); if (s.each) g.vertexAttribDivisor(slot, s.each); } }
    if (idx) g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, idx); g.bindVertexArray(null); return v;
  }
  /** A mesh as pack() leaves it: place, normal, colour, stuff, and bones. more: streams of one entry for each copy. */
  mesh(m, more = []) {
    const { g } = this, buf = this.buffer(m.verts), idx = this.buffer(m.idx, g.ELEMENT_ARRAY_BUFFER), list = [[0, 3, g.FLOAT, false, 0], [1, 3, g.BYTE, true, 12], [2, 4, g.UNSIGNED_BYTE, true, 16], [3, 4, g.UNSIGNED_BYTE, true, 20]];
    if (m.stride === 32) list.push([4, 4, g.UNSIGNED_BYTE, false, 24, true], [5, 4, g.UNSIGNED_BYTE, true, 28]);
    return { vao: this.vao([{ buf, stride: m.stride, list }, ...more], idx), n: m.idx.length, type: m.wide ? g.UNSIGNED_INT : g.UNSIGNED_SHORT, buf, idx };
  }
  draw(m, copies = 0, first = 0, n = m.n) { const { g } = this; g.bindVertexArray(m.vao); this.calls++; this.tris += (n / 3) * (copies || 1); const off = first * (m.type === g.UNSIGNED_INT ? 4 : 2); if (copies) g.drawElementsInstanced(g.TRIANGLES, n, m.type, off, copies); else g.drawElements(g.TRIANGLES, n, m.type, off); }

  // --- Pictures ------------------------------------------------------------------------------------------------
  /** o: { w, h, d, data, inner, format, type, mips, wrap, near, levels, sharp } */
  tex(o) {
    const { g } = this, kind = o.d ? (o.stack ? g.TEXTURE_2D_ARRAY : g.TEXTURE_3D) : g.TEXTURE_2D, t = g.createTexture(), inner = o.inner ?? g.RGBA8, format = o.format ?? g.RGBA, type = o.type ?? g.UNSIGNED_BYTE, wrap = o.wrap ? g.REPEAT : g.CLAMP_TO_EDGE;
    g.activeTexture(g.TEXTURE0); g.bindTexture(kind, t); g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
    if (o.levels) o.levels.forEach((l, i) => g.texImage2D(kind, i, inner, l.w, l.h, 0, format, type, l.data)); else if (o.d) g.texImage3D(kind, 0, inner, o.w, o.h, o.d, 0, format, type, o.data ?? null); else g.texImage2D(kind, 0, inner, o.w, o.h, 0, format, type, o.data ?? null);
    if (o.mips) g.generateMipmap(kind);
    const many = o.mips || o.levels; g.texParameteri(kind, g.TEXTURE_MIN_FILTER, o.near ? g.NEAREST : many ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(kind, g.TEXTURE_MAG_FILTER, o.near ? g.NEAREST : g.LINEAR); g.texParameteri(kind, g.TEXTURE_WRAP_S, wrap); g.texParameteri(kind, g.TEXTURE_WRAP_T, o.wrapT ?? wrap); if (o.d && !o.stack) g.texParameteri(kind, g.TEXTURE_WRAP_R, wrap);
    if (o.levels) g.texParameteri(kind, g.TEXTURE_MAX_LEVEL, o.levels.length - 1);
    if (o.compare) { g.texParameteri(kind, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE); g.texParameteri(kind, g.TEXTURE_COMPARE_FUNC, g.LEQUAL); }
    if (o.sharp && this.sharp) g.texParameterf(kind, this.sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(o.sharp, g.getParameter(this.sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return { t, kind, w: o.w, h: o.h };
  }
  /** Somewhere to draw: a colour picture, a depth picture, or both; samples > 1 cannot be read, only copied. */
  target({ w, h, samples = 0, depth = false, color = true, inner, shadow = false }) {
    const { g } = this, f = g.createFramebuffer(), o = { f, w, h, samples, bin: [] }; g.bindFramebuffer(g.FRAMEBUFFER, f);
    if (samples > 1) {
      for (const [on, fmt, at] of [[color, g.RGBA8, g.COLOR_ATTACHMENT0], [depth, g.DEPTH_COMPONENT24, g.DEPTH_ATTACHMENT]]) if (on) { const r = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, r); g.renderbufferStorageMultisample(g.RENDERBUFFER, samples, fmt, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, at, g.RENDERBUFFER, r); o.bin.push(() => g.deleteRenderbuffer(r)); }
    } else {
      if (color) { o.color = this.tex({ w, h, inner }); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, o.color.t, 0); o.bin.push(() => g.deleteTexture(o.color.t)); } else { g.drawBuffers([g.NONE]); g.readBuffer(g.NONE); }
      if (depth) { o.depth = this.tex({ w, h, inner: g.DEPTH_COMPONENT24, format: g.DEPTH_COMPONENT, type: g.UNSIGNED_INT, near: !shadow, compare: shadow }); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, o.depth.t, 0); o.bin.push(() => g.deleteTexture(o.depth.t)); }
    }
    o.free = () => { o.bin.forEach((q) => q()); g.deleteFramebuffer(f); };
    return o;
  }
  into(o, x = 0, y = 0, w = o ? o.w : this.canvas.width, h = o ? o.h : this.canvas.height) { const { g } = this; g.bindFramebuffer(g.FRAMEBUFFER, o ? o.f : null); g.viewport(x, y, w, h); }
  free() { this.g.getExtension('WEBGL_lose_context')?.loseContext(); this.lost = true; }
}
