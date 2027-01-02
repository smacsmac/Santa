// What the graphics card is told. Every picture shares one block of numbers, the
// same sunlight, the same shadows and the same haze, so that all things belong together.
import { CAVES, SAND } from './hollow.js';

export const FRAME = 164; // floats in the shared block, see Look.share()
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow; precision highp sampler3D; precision mediump sampler2D;
layout(std140) uniform Frame { mat4 uVP; mat4 uFarM; mat4 uNearM; vec4 uEye; vec4 uSun; vec4 uSunCol; vec4 uSky; vec4 uEarth; vec4 uHaze; vec4 uGlow; vec4 uWind; vec4 uLamp[8]; vec4 uPush[4]; vec4 uScreen; vec4 uZenith; vec4 uSide; vec4 uUp; vec4 uMisc; mat4 uWideM; };
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
float sat(float v) { return clamp(v, 0.0, 1.0); }
`;
const SHADE = `
uniform sampler2DShadow uFarMap, uWideMap, uNearMap; uniform sampler2D uNoise;
/** Passing clouds darken the land in large, soft patches. */
float clouds(vec2 p) { float a = texture(uNoise, p * 0.0016 + uWind.xy * uEye.w * 0.0011).r, b = texture(uNoise, p * 0.0047 - uWind.yx * uEye.w * 0.0009).g; return 1.0 - uSunCol.w * smoothstep(0.52, 0.68, a * 0.72 + b * 0.28); }
bool within(vec3 a) { return all(greaterThan(a, vec3(0.003, 0.003, 0.0))) && all(lessThan(a, vec3(0.997, 0.997, 1.0))); }
float wide1(vec3 w) { vec3 a = (uWideM * vec4(w + uSun.xyz * 0.35, 1.0)).xyz; return within(a) ? TAP(uWideMap, a) : 1.0; }
float far1(vec3 w) { vec3 a = (uFarM * vec4(w, 1.0)).xyz; return within(a) ? TAP(uFarMap, a) : wide1(w); }
float shadeV(vec3 w) { return far1(w) * clouds(w.xz); }
#ifdef PLAIN
float shade(vec3 w, float soft) { vec4 b = uNearM * vec4(w, 1.0); float s = far1(w); return all(greaterThan(b.xyz, vec3(0.0))) && all(lessThan(b.xyz, vec3(1.0))) ? min(s, TAP(uNearMap, b.xyz)) : s; }
#else
float shade(vec3 w, float soft) {
  vec3 a = (uFarM * vec4(w, 1.0)).xyz; float s = 1.0;
  if (!within(a)) s = wide1(w); else { vec2 t = soft / vec2(textureSize(uFarMap, 0)); s = 0.25 * (TAP(uFarMap, a + vec3(t.x * 0.5, t.y * 1.3, 0)) + TAP(uFarMap, a + vec3(-t.x * 1.3, t.y * 0.5, 0)) + TAP(uFarMap, a + vec3(-t.x * 0.5, -t.y * 1.3, 0)) + TAP(uFarMap, a + vec3(t.x * 1.3, -t.y * 0.5, 0))); }
  vec4 b = uNearM * vec4(w, 1.0);
  if (b.x > 0.0 && b.x < 1.0 && b.y > 0.0 && b.y < 1.0 && b.z < 1.0) { vec2 t = 1.0 / vec2(textureSize(uNearMap, 0)); float n = 0.25 * (TAP(uNearMap, b.xyz + vec3(t.x * 0.6, t.y * 1.4, 0)) + TAP(uNearMap, b.xyz + vec3(-t.x * 1.4, t.y * 0.6, 0)) + TAP(uNearMap, b.xyz + vec3(-t.x * 0.6, -t.y * 1.4, 0)) + TAP(uNearMap, b.xyz + vec3(t.x * 1.4, -t.y * 0.6, 0))); vec2 e = (1.0 - smoothstep(0.42, 0.5, abs(b.xy - 0.5))); s = min(s, mix(1.0, n, e.x * e.y)); }
  return s * clouds(w.xz);
}
#endif
/** Sabres, fires and sparks: up to four lamps at a time. */
vec3 lamps(vec3 w, vec3 n, float wrap) { vec3 c = vec3(0); for (int i = 0; i < 4; i++) { vec4 l = uLamp[i * 2]; if (l.w <= 0.0) continue; vec3 d = l.xyz - w; float q = dot(d, d), r = l.w * l.w; if (q > r) continue; float f = 1.0 - q / r; c += uLamp[i * 2 + 1].rgb * f * f / (1.0 + q * 0.7) * sat((dot(n, normalize(d)) + wrap) / (1.0 + wrap)); } return c; }
`;
const AIR = `
/** Everything far away fades into the colour of the sky behind it. */
vec4 haze(vec3 w) { vec3 r = w - uEye.xyz; float d = length(r), b = uGlow.w, y = b * r.y, k = uHaze.w * exp(-b * max(uEye.y, 0.0)) * (abs(y) > 0.001 ? (1.0 - exp(-y)) / y : 1.0) * d; vec3 v = r / max(d, 0.001); float s = max(dot(v, uSun.xyz), 0.0); return vec4(mix(uHaze.rgb, uGlow.rgb, 0.25 * s + 0.75 * s * s * s * s * s * s), 1.0 - exp(-k)); }
vec3 tone(vec3 c) {
  c *= uSky.w; float x = min(c.r, min(c.g, c.b)), o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float p = max(c.r, max(c.g, c.b));
  if (p > 0.76) { float q = 1.0 - 0.0576 / (p - 0.52); c *= q / p; c = mix(vec3(q), c, 1.0 / (0.15 * (p - q) + 1.0)); }
  return pow(max(c, 0.0), vec3(0.4545));
}
`;
/** Red and cream, one layer on top of the other, like a stick of candy. */
const CANDY = `
float redrock(vec3 w) { return 1.0 - smoothstep(1.1, 1.4, length((w.xz - vec2(${SAND.mid.map((v) => v.toFixed(1)).join(', ')})) / vec2(${SAND.wide.map((v) => v.toFixed(1)).join(', ')}))); }
vec3 candied(vec3 w, float bend) { float y = (w.y + bend) / 1.35, i = floor(y), f = y - i; vec4 h = fract(sin(vec4(i, i + 1.0, i + 40.0, i + 41.0) * 91.73) * 437.585); h = mix(h, 1.0 - h, step(0.5, fract(vec4(i, i + 1.0, i, i + 1.0) * 0.5)) * vec4(0.0)); vec2 c = mod(vec2(i, i + 1.0), 2.0) * 0.62 + h.xy * 0.38, g = h.zw; float k = smoothstep(0.86, 1.0, f); float t = mix(c.x, c.y, k), q = mix(g.x, g.y, k); return mix(mix(vec3(0.62, 0.12, 0.05), vec3(0.78, 0.25, 0.09), q), mix(vec3(0.9, 0.62, 0.36), vec3(0.96, 0.78, 0.55), q), t); }
`;
/** How dark it is inside the mountain, for everything that stands in there. The ground itself knows from its picture. */
const V = (a) => `vec4(${a.map((v) => v.toFixed(3)).join(', ')})`, GLOOM = `
float gloom(vec3 w) {
  ${CAVES.map(({ box: [x0, x1, z0, z1, top], roofed, mouth: M, way }) => `if (w.x > ${x0.toFixed(1)} && w.x < ${x1.toFixed(1)} && w.z > ${z0.toFixed(1)} && w.z < ${z1.toFixed(1)} && w.y < ${top.toFixed(1)}) { float m = 1.0;
  ${roofed.map(([a, b, ra, rb]) => `{ vec4 a = ${V([a[0], a[1], b[0] - a[0], b[1] - a[1]])}; float t = clamp(dot(w.xz - a.xy, a.zw) / max(dot(a.zw, a.zw), 0.001), 0.0, 1.0); m = min(m, smoothstep(0.5, 2.0, length(w.xz - a.xy - a.zw * t) - ${Math.max(ra, rb).toFixed(2)})); }`).join('\n  ')}
  vec2 o = w.xz - vec2(${M[0].toFixed(2)}, ${M[1].toFixed(2)}); return max(m, 1.0 - 0.72 * smoothstep(-0.5, 8.5, length(o) < 9.0 ? dot(o, vec2(${way[0].toFixed(3)}, ${way[1].toFixed(3)})) : 9.0)); }`).join('\n  ')}
  return 1.0;
}`;
/** Clay and cloth: a clear edge between light and shade, and a bright rim. mat: gloss, glow, fuzz. */
const FIGURE = `
${GLOOM}
vec3 figure(vec3 base, vec3 n, vec3 v, vec3 w, float ao, vec3 mat, float sh) {
  float nl = dot(n, uSun.xyz), f = mat.z, k = smoothstep(-0.05 - f * 0.28, 0.2 + f * 0.32, nl) * sh, up = n.y * 0.5 + 0.5, nv = sat(dot(n, v)), in2 = gloom(w);
  vec3 sun = uSunCol.rgb * 0.66, amb = mix(uEarth.rgb, uSky.rgb, up) * mix(0.35, 1.0, ao) * 1.12 * in2, c = base * (sun * k * mix(0.75, 1.0, ao) + amb + lamps(w, n, 0.3 + f * 0.4));
  c += base * uSunCol.rgb * f * 0.14 * smoothstep(-0.55, 0.1, nl) * (1.0 - k) * sh;
  float rim = pow(1.0 - nv, 3.2) * (0.35 + 0.65 * up); c += rim * in2 * ao * (uSky.rgb * 0.55 + uSunCol.rgb * 0.4 * sh * smoothstep(-0.35, 0.5, nl)) * (0.3 + 0.55 * f) * mix(vec3(1), base, 0.35);
  if (mat.x > 0.01) { vec3 h = normalize(uSun.xyz + v); float s = pow(max(dot(n, h), 0.0), mix(10.0, 160.0, mat.x * mat.x)); c += uSunCol.rgb * smoothstep(0.25, 0.75, s) * mat.x * mat.x * 0.75 * sh; vec3 r = reflect(-v, n); c += mix(uEarth.rgb, mix(uHaze.rgb, uZenith.rgb, sat(r.y)), smoothstep(-0.15, 0.15, r.y)) * (0.04 + 0.5 * pow(1.0 - nv, 4.0)) * mat.x * ao * 0.8 * in2; }
  return c + base * mat.y * 1.6;
}
`;
/** One look at a map of shadows. In the first half of the work Direct3D has no word for the exact kind, and would look for it again with every single tree: seconds for one picture. */
export const VERT = (body) => `${HEAD}#define TAP(m, p) texture(m, p)\n${body}`;
export const FRAG = (body, o = {}) => `${HEAD}#define TAP(m, p) textureLod(m, p, 0.0)\n` + SHADE + AIR + (o.figure ? FIGURE : '') + 'layout(location = 0) out vec4 oCol;\n' + body;

// --- People ----------------------------------------------------------------------------------------------------------
const SKIN = `layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNrm; layout(location = 2) in vec4 aCol; layout(location = 3) in vec4 aMat; layout(location = 4) in uvec4 aBone; layout(location = 5) in vec4 aLoad;
uniform vec4 uBones[84];
void skin(out vec3 w, out vec3 n) { vec4 a = vec4(0), b = vec4(0), c = vec4(0); for (int i = 0; i < 4; i++) { float k = aLoad[i]; if (k <= 0.0) continue; int j = int(aBone[i]) * 3; a += uBones[j] * k; b += uBones[j + 1] * k; c += uBones[j + 2] * k; } vec4 p = vec4(aPos, 1.0); w = vec3(dot(a, p), dot(b, p), dot(c, p)); n = normalize(vec3(dot(a.xyz, aNrm), dot(b.xyz, aNrm), dot(c.xyz, aNrm))); }
`;
export const person = { attribs: ['aPos', 'aNrm', 'aCol', 'aMat', 'aBone', 'aLoad'], vs: VERT(`${SKIN}
out vec3 vW, vN; out vec4 vC; out vec3 vM;
void main() { skin(vW, vN); vC = vec4(lin(aCol.rgb), aCol.a); vM = aMat.xyz; gl_Position = uVP * vec4(vW, 1.0); }`), fs: FRAG(`
in vec3 vW, vN; in vec4 vC; in vec3 vM; uniform vec4 uTint; uniform vec2 uFlash; uniform float uThin;
void main() {
  float by = length(uEye.xyz - vW), grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (grain > (by - 0.35) * 2.5 || grain < uThin) discard; // too close to see past, or a friend in the way
  vec3 n = normalize(vN), v = normalize(uEye.xyz - vW); if (!gl_FrontFacing) n = -n;
  vec3 c = figure(mix(vC.rgb, uTint.rgb, uTint.a), n, v, vW, vC.a, vM, shade(vW + n * 0.03, 1.2));
  c = mix(c, c * 1.75 + vec3(0.22, 0.17, 0.1), uFlash.x); c += uTint.rgb * uFlash.y * pow(1.0 - sat(dot(n, v)), 2.0) * 2.0;
  vec4 h = haze(vW); oCol = vec4(tone(mix(c, h.rgb, h.a)), vM.y * 0.5 + uFlash.y * 0.2); }`, { figure: true }) };
export const personShadow = { attribs: person.attribs, vs: VERT(`${SKIN} void main() { vec3 w, n; skin(w, n); gl_Position = uNearM * vec4(w, 1.0); gl_Position.xyz = gl_Position.xyz * 2.0 - 1.0; }`), fs: '#version 300 es\nprecision highp float; void main() {}' };

// --- The ground --------------------------------------------------------------------------------------------------------
/** Gusts of wind, running over the meadow like waves over water. */
const WINDY = `
float gust(vec2 p) { vec2 q = p - uWind.xy * uEye.w * 5.5; return smoothstep(0.42, 0.78, texture(uNoise, q * vec2(0.0085, 0.0085)).r * 0.75 + texture(uNoise, q.yx * 0.023).g * 0.25); }
/** Grass, whether as blades or as a colour far away. tip: 0 at the root, 1 at the top. */
vec3 meadow(vec3 base, vec3 n, vec3 v, float sh, float ao, float tip, float g) {
  float nl = dot(n, uSun.xyz), back = pow(max(dot(-v, uSun.xyz), 0.0), 3.0), low = 1.0 - sat(uSun.y * 1.4); vec3 warm = base * vec3(1.18, 1.1, 0.5);
  vec3 c = base * (uSunCol.rgb * sh * (0.3 + 0.7 * sat(nl * 1.15)) + mix(uEarth.rgb, uSky.rgb, 0.5 + 0.5 * n.y) * ao);
  c += warm * uSunCol.rgb * sh * back * (0.35 + 0.9 * low) * (0.35 + 0.65 * tip);
  return c + (uSunCol.rgb * sh * 0.5 + uSky.rgb * 0.5) * g * uWind.z * (0.028 + 0.05 * tip) * mix(vec3(1), base * 2.5, 0.5);
}
`;
export const ground = { attribs: ['aGrid'], vs: VERT(`layout(location = 0) in vec3 aGrid; uniform highp sampler2D uHeight; uniform vec3 uChunk; uniform vec4 uField; out vec3 vW;
void main() { vec2 p = uChunk.xy + aGrid.xz; float h = texelFetch(uHeight, ivec2(clamp(p - uField.xy, 0.0, uField.z)), 0).r; vW = vec3(p.x, h - aGrid.y * uChunk.z, p.y); gl_Position = uVP * vec4(vW, 1.0); }`), fs: FRAG(`${WINDY}${CANDY}
in vec3 vW; uniform sampler2D uLand, uInfo, uRipple; uniform vec4 uField; // where this piece begins, how long it is, and which way it faces: a ceiling looks down
/** Inside a branch, the card has to be told how large a dot is; otherwise some of them do all the work everywhere. */
#define GRAIN(s, f) textureGrad(uNoise, vW.s * (f), X.s * (f), Y.s * (f))
void main() {
  vec3 X = dFdx(vW), Y = dFdy(vW); vec2 uv = (vW.xz - uField.xy) / uField.z; vec4 land = texture(uLand, uv), info = texture(uInfo, uv); vec3 to = uEye.xyz - vW, v = normalize(to), n = vec3(info.r * 2.0 - 1.0, 0.0, info.g * 2.0 - 1.0); n.xz *= 1.004; n.y = uField.w * sqrt(max(0.0, 1.0 - dot(n.xz, n.xz))); n = normalize(n);
  float d = length(to), near = sat(1.0 - d / 70.0); vec3 base = lin(land.rgb); vec4 a = texture(uNoise, vW.xz * 0.045), b = texture(uNoise, vW.xz * 0.31);
  float rock = info.a, green = sat(land.a * 2.2) * (1.0 - rock), red = rock > 0.02 ? redrock(vW) * smoothstep(0.38, 0.52, info.b) * (1.0 - smoothstep(34.0, 62.0, vW.y + a.r * 14.0)) : 0.0;
  if (red > 0.0) base = mix(base, candied(vW, (a.r - 0.5) * 3.4 + (b.g - 0.5) * 0.5), red);
  if (rock > 0.02) { // stone: looked at from the side, with layers in it
    vec3 k = abs(n); k = k * k * k; k /= k.x + k.y + k.z; vec4 s = GRAIN(zy, vec2(0.019, 0.031)) * k.x + GRAIN(xy, vec2(0.019, 0.031)) * k.z + GRAIN(xz, 0.023) * k.y, t = GRAIN(zy, 0.19) * k.x + GRAIN(xy, 0.19) * k.z + GRAIN(xz, 0.19) * k.y;
    float side = k.x / max(k.x + k.z, 1e-3), bend = (GRAIN(xz, 0.0031).g - 0.5) * 16.0, y = vW.y + bend, sheet = y / 3.4, f = fract(sheet), id = fract(sin(floor(sheet) * 91.7) * 437.5), ledge = smoothstep(0.0, 0.3, f) * (1.0 - 0.55 * smoothstep(0.86, 1.0, f)), crack = mix(textureGrad(uNoise, vW.xy * vec2(0.017, 0.0043) + vec2(id * 0.3, 0.0), X.xy * vec2(0.017, 0.0043), Y.xy * vec2(0.017, 0.0043)).a, textureGrad(uNoise, vW.zy * vec2(0.017, 0.0043) + vec2(id * 0.3, 0.0), X.zy * vec2(0.017, 0.0043), Y.zy * vec2(0.017, 0.0043)).a, side), steep = 1.0 - k.y;
    vec3 stone = base * (0.74 + 0.42 * s.r + 0.3 * (t.r - 0.5)) * mix(1.0, 0.74 + 0.32 * ledge + 0.1 * id, steep * (0.4 + 0.35 * near)) * (1.0 - (0.18 + 0.16 * near) * smoothstep(0.66, 0.95, crack) * steep); stone = mix(stone, stone * vec3(1.07, 1.0, 0.9), id); base = mix(base, stone, rock);
    n = normalize(n + rock * (vec3(t.r - 0.5, (ledge - 0.6) * steep * 0.5, t.g - 0.5) * 0.7 * near + vec3(s.g - 0.5, s.a - 0.5, s.b - 0.5) * 0.7));
  }
  base *= mix(1.0, 0.74 + 0.36 * a.r + 0.2 * (b.g - 0.5) * near, 1.0 - rock * 0.8); vec2 r = texture(uRipple, vW.xz * 0.19).rg - 0.5; n = normalize(n + vec3(r.x, 0.0, r.y) * 0.5 * near * (1.0 - rock));
  vec2 rq = vW.xz - vec2(60.0, -120.0); float rd = length(rq); if (rd < 24.5) { // the paving of the old arena: rings of slabs around a star
    float lay = max(floor(rd / 2.3), 0.0), cnt = max(1.0, floor(lay * 5.0)), an = atan(rq.y, rq.x) / 6.2832 * cnt + lay * 0.37, cell = floor(an); vec2 e = vec2((abs(fract(rd / 2.3) - 0.5)) * 2.3, lay < 1.0 ? 0.0 : abs(fract(an) - 0.5) * rd * 6.2832 / cnt), lim = vec2(1.15, lay < 1.0 ? 9.0 : rd * 3.1416 / cnt); float gap = min(lim.x - e.x, lim.y - e.y) + (b.r - 0.5) * 0.12, id = fract(sin(cell * 12.9898 + lay * 78.233) * 43758.5453), on = (1.0 - smoothstep(22.0, 24.0, rd + (a.b - 0.5) * 3.0)) * smoothstep(0.34, 0.5, a.r + id * 0.42 + b.a * 0.14);
    vec3 slab = mix(vec3(0.29, 0.265, 0.24), vec3(0.43, 0.4, 0.35), id) * (0.78 + 0.44 * b.r); float t5 = atan(rq.x, -rq.y), k5 = abs(mod(t5 + 15.708, 1.25664) - 0.62832), st = rd * cos(0.62832 - k5); if (rd < 6.9) slab = mix(slab, vec3(0.55, 0.38, 0.16) * (0.8 + 0.4 * b.r), (1.0 - smoothstep(2.42, 2.5, st)) * 0.55);
    slab *= mix(0.34, 1.0, smoothstep(0.02, 0.11, gap)); base = mix(base, slab, on); green *= 1.0 - on; n = normalize(n + on * vec3(rq.x / max(rd, 0.1), 0.0, rq.y / max(rd, 0.1)) * ((1.0 - smoothstep(0.03, 0.16, lim.x - e.x)) * sign(fract(rd / 2.3) - 0.5)) * 0.5); }
  float fine = sat(1.0 - d / 16.0); if (fine > 0.0) { vec4 q = GRAIN(xz, 1.37); base *= 1.0 + fine * ((q.b - 0.5) * 0.75 + (q.a - 0.5) * 0.35) * (1.0 - green * 0.6); }
  if (vW.y < 0.35) base *= mix(1.0, 0.62, (1.0 - smoothstep(0.0, 0.35, vW.y))); // wet sand
  float ao = info.b; for (int i = 0; i < 4; i++) { vec4 q = uPush[i]; if (q.w > 0.0) ao *= 1.0 - 0.55 * (1.0 - smoothstep(0.0, q.w * 0.75, length(vW - q.xyz))); }
  float sh = shade(vW + n * 0.05, 1.3), g = green * gust(vW.xz);
  vec3 c = meadow(base, n, v, sh, ao, green * 0.55, g) + base * lamps(vW, n, 0.25);
  vec4 h = haze(vW); oCol = vec4(tone(mix(c, h.rgb, h.a)), 0.0); }`) };
/** The same land for a machine without a graphics card: the light is worked out at the corners of the squares, and only the colour and the shadow of whoever walks there at every dot. */
export const plainGround = { attribs: ['aGrid'], vs: VERT(`${SHADE}${AIR}${WINDY} layout(location = 0) in vec3 aGrid; uniform highp sampler2D uHeight; uniform sampler2D uInfo; uniform vec3 uChunk; uniform vec4 uField; out vec3 vW, vN, vS; out vec4 vL, vH; out float vD;
void main() {
  vec2 p = uChunk.xy + aGrid.xz; float h = texelFetch(uHeight, ivec2(clamp(p - uField.xy, 0.0, uField.z)), 0).r; vW = vec3(p.x, h - aGrid.y * uChunk.z, p.y); gl_Position = uVP * vec4(vW, 1.0);
  vec4 i = textureLod(uInfo, (p - uField.xy) / uField.z, 0.0); vec3 n = vec3(i.r * 2.0 - 1.0, 0.0, i.g * 2.0 - 1.0); n.y = uField.w * sqrt(max(0.05, 1.0 - dot(n.xz, n.xz))); float nl = sat(dot(n, uSun.xyz) * 1.15);
  vS = uSunCol.rgb * (0.3 + 0.7 * nl) * clouds(p); vL = vec4(mix(uEarth.rgb, uSky.rgb, 0.5 + 0.5 * n.y) * i.b + lamps(vW, n, 0.25), i.a); vH = haze(vW); vN = n; vD = smoothstep(0.38, 0.52, i.b); }`), fs: FRAG(`${CANDY}
in vec3 vW, vN, vS; in vec4 vL, vH; in float vD; uniform sampler2D uLand; uniform vec4 uField;
void main() {
  vec4 land = texture(uLand, (vW.xz - uField.xy) / uField.z), a = texture(uNoise, vW.xz * 0.045), b = texture(uNoise, (vL.a > 0.5 && abs(vN.y) < 0.72 ? vec2(vW.x + vW.z, vW.y * 3.0) : vW.xz) * 0.19); float near = sat(1.0 - length(uEye.xyz - vW) / 60.0); vec3 base = lin(land.rgb); if (vL.a > 0.05) base = mix(base, candied(vW, (a.r - 0.5) * 3.4), vL.a * redrock(vW) * vD * (1.0 - smoothstep(34.0, 62.0, vW.y + a.r * 14.0))); base *= 0.7 + 0.36 * a.r + 0.5 * (b.g - 0.5) * (0.35 + 0.65 * near);
  vec2 q = vW.xz - vec2(60.0, -120.0); float rd = length(q); if (rd < 24.0) { float lay = floor(rd / 2.3), e = abs(fract(rd / 2.3) - 0.5); base = mix(base, mix(vec3(0.36, 0.33, 0.29), vec3(0.43, 0.4, 0.35), fract(lay * 0.5)) * (0.8 + 0.4 * b.r) * mix(1.0, 0.45, smoothstep(0.44, 0.48, e)), smoothstep(23.0, 21.0, rd)); } // the old arena
  if (vW.y < 0.35) base *= mix(1.0, 0.62, 1.0 - smoothstep(0.0, 0.35, vW.y));
  oCol = vec4(tone(mix(base * (vS * shade(vW + vN * 0.05, 1.0) + vL.rgb), vH.rgb, vH.a)), 0.0); }`) };
export const groundShadow = { attribs: ['aGrid'], vs: VERT(`layout(location = 0) in vec3 aGrid; uniform highp sampler2D uHeight; uniform vec3 uChunk; uniform vec4 uField; uniform mat4 uCast;
void main() { vec2 p = uChunk.xy + aGrid.xz; gl_Position = uCast * vec4(p.x, texelFetch(uHeight, ivec2(clamp(p - uField.xy, 0.0, uField.z)), 0).r - aGrid.y * uChunk.z, p.y, 1.0); }`), fs: personShadow.fs };
/** Mountains behind the mountains. */
export const range = { attribs: ['aPos', 'aNrm', 'aCol', 'aMat'], vs: VERT(`layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNrm; layout(location = 2) in vec4 aCol; layout(location = 3) in vec4 aMat; uniform vec4 uAt; out vec3 vW, vN; out vec4 vC; out float vG;
void main() { vW = aPos * uAt.w + uAt.xyz; vN = aNrm; vC = vec4(lin(aCol.rgb), aCol.a); vG = aMat.y; gl_Position = uVP * vec4(vW, 1.0); }`), fs: FRAG(`
in vec3 vW, vN; in vec4 vC; in float vG;
void main() { vec3 n = normalize(vN); float a = texture(uNoise, vW.xz * 0.004).r, b = texture(uNoise, vW.zy * 0.011 + vW.xx * 0.004).g; vec3 base = vC.rgb * (0.7 + 0.35 * a + 0.3 * b); n = normalize(n + vec3(a - 0.5, 0.0, b - 0.5) * 0.5);
  vec3 c = base * (uSunCol.rgb * sat(dot(n, uSun.xyz) * 1.1) * clouds(vW.xz) + mix(uEarth.rgb, uSky.rgb, 0.5 + 0.5 * n.y) * vC.a) + base * vG * 2.0; vec4 h = haze(vW); oCol = vec4(tone(mix(c, h.rgb, h.a)), 0.0); }`) };

export const plainRange = { attribs: range.attribs, vs: VERT(`${SHADE}${AIR} layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNrm; layout(location = 2) in vec4 aCol; layout(location = 3) in vec4 aMat; uniform vec4 uAt; out vec3 vC; out float vG;
void main() { vec3 w = aPos * uAt.w + uAt.xyz, n = normalize(aNrm); gl_Position = uVP * vec4(w, 1.0); float a = textureLod(uNoise, w.xz * 0.004, 0.0).r, b = textureLod(uNoise, w.zy * 0.011 + w.xx * 0.004, 0.0).g; vec3 base = lin(aCol.rgb) * (0.7 + 0.35 * a + 0.3 * b); n = normalize(n + vec3(a - 0.5, 0.0, b - 0.5) * 0.5);
  vec3 c = base * (uSunCol.rgb * sat(dot(n, uSun.xyz) * 1.1) * clouds(w.xz) + mix(uEarth.rgb, uSky.rgb, 0.5 + 0.5 * n.y) * aCol.a) + base * aMat.y * 2.0; vec4 h = haze(w); vC = tone(mix(c, h.rgb, h.a)); vG = 0.0; }`), fs: `#version 300 es
precision highp float; in vec3 vC; in float vG; layout(location = 0) out vec4 oCol; void main() { oCol = vec4(vC, vG); }` };

// --- Blades of grass ----------------------------------------------------------------------------------------------------
export const grass = { attribs: ['aSeed'], vs: VERT(`layout(location = 0) in vec4 aSeed; uniform highp sampler2D uHeight, uCut; uniform sampler2D uLand, uInfo; uniform vec4 uPatch, uDens; uniform vec3 uBurn;
${SHADE}${AIR}${WINDY} out vec3 vC; out float vG;
void main() {
  float seg = uPatch.w, side = float(gl_VertexID & 1) * 2.0 - 1.0, t = float(gl_VertexID >> 1) / seg; if (gl_VertexID >= int(seg) * 2) side = 0.0;
  vec2 p = uPatch.xy + aSeed.xy * uPatch.z, uv = (p + 256.0) / 512.0; float dist = length(p - uEye.xz), rank = float(gl_InstanceID) / uDens.z, want = min(1.0, pow(uDens.x / max(dist, 0.1), 1.35)) * (1.0 - smoothstep(uDens.y * 0.72, uDens.y, dist));
  float live = smoothstep(0.0, 0.1, want - rank); vec4 land = textureLod(uLand, uv, 0.0); live *= smoothstep(fract(aSeed.w * 7.31) * 0.34, fract(aSeed.w * 7.31) * 0.34 + 0.08, land.a);
  if (live < 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vC = vec3(0); vG = 0.0; return; }
  float ground = textureLod(uHeight, (p + 256.5) / 513.0, 0.0).r, y = ground - 0.04; float h = uDens.w * (0.55 + 0.75 * aSeed.w) * (0.34 + 1.05 * land.a) * live;
  float age = uEye.w - texelFetch(uCut, ivec2(mod(floor(p * 8.0), 512.0)), 0).r, cut = 0.0; if (age >= 0.0 && age < 26.0) { cut = 1.0 - smoothstep(14.0, 26.0, age); h = mix(h, min(h, 0.1 + 0.07 * fract(aSeed.w * 13.7)), cut); }
  float a = aSeed.z * 6.2832; vec2 dir = vec2(cos(a), sin(a)); float g = gust(p), wob = sin(uEye.w * (1.7 + aSeed.w) + p.x * 0.9 + p.y * 0.7 + a) * 0.5 + 0.5;
  vec2 bend = dir * (0.18 + 0.42 * fract(aSeed.w * 3.7)) + uWind.xy * uWind.z * (0.12 + g * 0.95 + 0.13 * wob * (0.4 + g));
  for (int i = 0; i < 4; i++) { vec4 q = uPush[i]; if (q.w <= 0.0) continue; vec2 r = p - q.xz; float l = length(r), f = (1.0 - smoothstep(q.w * 0.3, q.w, l)) * (1.0 - smoothstep(0.3, 1.2, abs(q.y - ground))); bend = mix(bend, r / max(l, 0.05) * 1.5, f); h *= 1.0 - 0.42 * f; }
  float b2 = dot(bend, bend), fall = 1.0 / sqrt(1.0 + b2 * 0.55); vec3 w = vec3(p.x, y, p.y) + vec3(bend.x, 0.0, bend.y) * (t * t * h * 0.72 * fall); w.y += h * t * mix(1.0, fall, t);
  float wide = 0.021 * (0.75 + 0.5 * fract(aSeed.w * 5.3)) * (1.0 - t * t * 0.85) / sqrt(max(want, 0.03)); wide = max(wide, dist * uScreen.w * 0.75 * (1.0 - t * 0.6));
  vec3 sv = vec3(-dir.y, 0.0, dir.x); sv = normalize(mix(sv, uSide.xyz * (dot(sv, uSide.xyz) < 0.0 ? -1.0 : 1.0), 0.55)); w += sv * side * wide; gl_Position = uVP * vec4(w, 1.0);
  vec4 info = textureLod(uInfo, uv, 0.0); vec3 gn = vec3(info.r * 2.0 - 1.0, 0.0, info.g * 2.0 - 1.0); gn.y = sqrt(max(0.05, 1.0 - dot(gn.xz, gn.xz))); vec3 n = normalize(gn + sv * side * 0.35 + vec3(bend.x, 0.0, bend.y) * 0.3 * t);
  float sh = shadeV(w + gn * 0.12); vec4 m = uNearM * vec4(w, 1.0); if (all(greaterThan(m.xyz, vec3(0.0))) && all(lessThan(m.xyz, vec3(1.0)))) sh = min(sh, TAP(uNearMap, m.xyz));
  float root = mix(0.42, 1.0, smoothstep(0.0, 0.75, t)); root = mix(root, 0.9, smoothstep(18.0, 60.0, dist)); float ao = info.b * root; for (int i = 0; i < 4; i++) { vec4 q = uPush[i]; if (q.w > 0.0) ao *= 1.0 - 0.5 * (1.0 - smoothstep(0.0, q.w * 0.8, length(w - q.xyz))); }
  vec3 base = lin(land.rgb) * (0.74 + 0.36 * textureLod(uNoise, p * 0.045, 0.0).r) * mix(vec3(0.92, 0.95, 0.9), vec3(1.24, 1.2, 1.0), t) * (0.86 + 0.28 * fract(aSeed.w * 9.1)), v = normalize(uEye.xyz - w);
  vec3 c = meadow(base * mix(1.0, root, 0.55), n, v, sh, ao, t, g * (0.3 + t)) + base * lamps(w, n, 0.8); float hot = cut * exp(-max(age, 0.0) * 1.7) * smoothstep(0.55, 1.0, t); c += uBurn * hot * 3.0; vG = hot;
  vec4 f = haze(w); vC = tone(mix(c, f.rgb, f.a)); }`), fs: `#version 300 es
precision highp float; in vec3 vC; in float vG; layout(location = 0) out vec4 oCol; void main() { oCol = vec4(vC, vG); }` };
export const flowers = { attribs: ['aPos', 'aNrm', 'aCol', 'aMat', '', '', 'aAt', 'aHow'], vs: VERT(`layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNrm; layout(location = 2) in vec4 aCol; layout(location = 3) in vec4 aMat; layout(location = 6) in vec4 aAt; layout(location = 7) in vec4 aHow; uniform highp sampler2D uCut;
${SHADE}${AIR}${WINDY} out vec3 vC; out float vG;
void main() {
  float age = uEye.w - texelFetch(uCut, ivec2(mod(floor(aAt.xz * 8.0), 512.0)), 0).r, d = length(aAt.xyz - uEye.xyz), s = aAt.w * (1.0 + d * 0.018) * (1.0 - smoothstep(uMisc.y * 0.8, uMisc.y, d)); if (age >= 0.0 && age < 26.0) s *= smoothstep(16.0, 26.0, age);
  float ca = cos(aHow.x), sa = sin(aHow.x); vec3 q = vec3(aPos.x * ca + aPos.z * sa, aPos.y, -aPos.x * sa + aPos.z * ca) * s, n = normalize(vec3(aNrm.x * ca + aNrm.z * sa, aNrm.y, -aNrm.x * sa + aNrm.z * ca)); float g = gust(aAt.xz), up = aPos.y * aPos.y * 9.0;
  vec2 bend = uWind.xy * uWind.z * (0.06 + 0.3 * g) + vec2(sin(uEye.w * 2.1 + aHow.x * 5.0), cos(uEye.w * 1.7 + aHow.x * 3.0)) * 0.03; for (int i = 0; i < 4; i++) { vec4 k = uPush[i]; if (k.w <= 0.0) continue; vec2 r = aAt.xz - k.xz; float l = length(r); bend += r / max(l, 0.05) * (1.0 - smoothstep(k.w * 0.3, k.w, l)) * 0.5; q.y *= 1.0 - 0.5 * (1.0 - smoothstep(k.w * 0.3, k.w, l)); }
  vec3 w = aAt.xyz + q + vec3(bend.x, 0.0, bend.y) * up * s * 0.8; gl_Position = uVP * vec4(w, 1.0); vec3 tint = aHow.y < 0.5 ? vec3(0.98, 0.97, 0.94) : aHow.y < 1.5 ? vec3(1.0, 0.76, 0.12) : aHow.y < 2.5 ? vec3(0.95, 0.16, 0.14) : aHow.y < 3.5 ? vec3(0.45, 0.42, 0.95) : vec3(0.98, 0.5, 0.72);
  vec3 base = lin(mix(aCol.rgb, tint * aCol.rgb, aMat.x)), v = normalize(uEye.xyz - w); vec3 c = meadow(base, n, v, shadeV(w + vec3(0.0, 0.1, 0.0)), aCol.a, aMat.x, 0.0) + base * lamps(w, n, 0.8); vG = uMisc.x * aMat.x * 0.25; c += base * vG * 0.9; vec4 f = haze(w); vC = tone(mix(c, f.rgb, f.a)); }`), fs: grass.fs };

// --- Trees and stones, many of each ----------------------------------------------------------------------------------
const MANY = `layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNrm; layout(location = 2) in vec4 aCol; layout(location = 3) in vec4 aMat; layout(location = 6) in vec4 aAt; layout(location = 7) in vec4 aTurn; layout(location = 8) in vec4 aHow;
vec3 spin(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
/** The top of a tree moves, its foot does not. */
vec3 sway(vec3 w, float up, float soft) { float s = uWind.z * up * up * 0.011, a = uEye.w * 0.9 + aHow.y * 6.28; return w + vec3(uWind.x, 0.0, uWind.y) * s * (1.0 + 0.7 * sin(a)) + vec3(sin(uEye.w * 2.3 + w.x * 1.7 + w.z), sin(uEye.w * 2.9 + w.z * 1.3), cos(uEye.w * 2.1 + w.x)) * soft * uWind.z * 0.035; }
`;
export const stones = { attribs: ['aPos', 'aNrm', 'aCol', 'aMat', '', '', 'aAt', 'aTurn', 'aHow'], vs: VERT(`${MANY} out vec3 vW, vN; out vec4 vC; out vec3 vM;
void main() { vec3 l = aPos * aAt.w; vW = aAt.xyz + spin(aTurn, l); if (aHow.z > 0.0) vW = sway(vW, l.y, 0.0); vN = spin(aTurn, aNrm); vC = vec4(lin(aCol.rgb) * (1.0 + aHow.x), aCol.a); vM = aMat.xyz; vM.y *= 1.0 + aHow.w * 4.0; gl_Position = uVP * vec4(vW, 1.0); }`), fs: FRAG(`
in vec3 vW, vN; in vec4 vC; in vec3 vM;
void main() { vec3 n = normalize(vN), v = normalize(uEye.xyz - vW); float d = length(uEye.xyz - vW), g = (texture(uNoise, vW.xy * 0.35 + vW.zz * 0.21).b + texture(uNoise, vW.zy * 0.9).a - 1.0) * sat(1.0 - d / 30.0) * (1.0 - vM.x);
  vec3 c = figure(vC.rgb * (1.0 + g * 0.28), normalize(n + vec3(g, 0.0, -g) * 0.16), v, vW, vC.a, vM, shade(vW + n * 0.06, 1.2)); vec4 h = haze(vW); oCol = vec4(tone(mix(c, h.rgb, h.a)), vM.y * 0.5); }`, { figure: true }) };
export const stonesShadow = { attribs: stones.attribs, vs: VERT(`${MANY} uniform mat4 uCast; void main() { vec3 l = aPos * aAt.w; gl_Position = uCast * vec4(aAt.xyz + spin(aTurn, l) + aNrm * 0.0, 1.0); }`), fs: personShadow.fs };
/** A card always looks at us, but is lit as if it lay on a round crown. */
const CARD = `
#ifdef PLAIN
#define THIN 0.012
#else
#define THIN 0.08
#endif
uniform vec4 uCard; uniform vec3 uRight, uTop; out vec2 vU;
/** Leaves between the camera and whoever plays step aside. */
float aside(vec3 m) { vec3 a = uPush[0].xyz + vec3(0.0, 0.95, 0.0) - uEye.xyz, b = m - uEye.xyz; float k = clamp(dot(a, b) / max(dot(a, a), 0.01), 0.0, 0.9); return smoothstep(0.45, 1.35, length(b - a * k)) * smoothstep(0.7, 2.3, length(b)); }
vec3 card(out vec3 mid, out vec2 c, float want, float see) { float rank = float(gl_VertexID / 4) / uCard.y, live = smoothstep(0.0, THIN, want - rank); c = aMat.xy * 2.0 - 1.0; mid = aAt.xyz + spin(aTurn, aPos * aAt.w); if (see > 0.5) live *= aside(mid); float a = aMat.w * 6.2832; if (uCard.x == 2.0) { vec3 o = spin(aTurn, aNrm); o.y = o.y > 0.95 ? 1.0 : -0.34 * length(o.xz); a = atan(dot(o, uTop), dot(o, uRight)) + (aMat.w - 0.5) * 0.7; } a += sin(uEye.w * 1.3 + aMat.w * 40.0) * 0.05 * uWind.z; float s = aMat.z * 1.6 * aAt.w * live * 0.62 / pow(max(want, 0.025), 0.42);
  mid = sway(mid, mid.y - aAt.y, 1.0); vec2 r = vec2(c.x * cos(a) - c.y * sin(a), c.x * sin(a) + c.y * cos(a)) * s; vU = vec2((aMat.x + uCard.x) * 0.25, aMat.y); return mid + uRight * r.x + uTop * r.y; }
`;
export const cards = { attribs: stones.attribs, vs: VERT(`${MANY}${CARD}${SHADE} out vec3 vW, vN; out vec4 vC; out float vS;
void main() { vec3 mid; vec2 c; float d = length(aAt.xyz - uEye.xyz), want = clamp(pow(uCard.z / d, 1.15), uCard.w, 1.0); vW = card(mid, c, want, 1.0); vec3 n = spin(aTurn, aNrm); vN = normalize(n + (uSide.xyz * (vW - mid).x + uUp.xyz * (vW.y - mid.y)) * 0.0 + (vW - mid) * 0.5 / max(aAt.w, 0.2)); vC = vec4(lin(aCol.rgb) * (1.0 + aHow.x * vec3(1.0, 0.6, 0.2)), aCol.a); vS = shadeV(mid + uSun.xyz * 0.55 * aAt.w + n * 0.35); gl_Position = uVP * vec4(vW, 1.0); }`), fs: FRAG(`
in vec3 vW, vN; in vec4 vC; in vec2 vU; in float vS; uniform sampler2D uLeaf; uniform float uHard;
void main() {
  vec4 t = texture(uLeaf, vU); float a = (t.a - 0.5) / max(fwidth(t.a), 0.02) + 0.5; if (uHard > 0.5 ? a < 0.5 : a < 0.02) discard;
  vec3 n = normalize(vN), v = normalize(uEye.xyz - vW), base = vC.rgb * (0.5 + 0.82 * t.r); float nl = dot(n, uSun.xyz), k = smoothstep(-0.32, 0.72, nl), back = pow(max(dot(-v, uSun.xyz), 0.0), 2.5) * (1.0 - smoothstep(-0.4, 0.5, nl));
  vec3 c = base * (uSunCol.rgb * vS * (k * 1.05 + back * vec3(1.15, 1.05, 0.4) * 0.9 * t.g) + mix(uEarth.rgb, uSky.rgb, 0.5 + 0.5 * n.y) * vC.a * (0.72 + 0.45 * t.r) + lamps(vW, n, 0.7)); c += uSunCol.rgb * vS * smoothstep(0.55, 1.0, k) * base * 0.28 * t.r;
  vec4 h = haze(vW); oCol = vec4(tone(mix(c, h.rgb, h.a)), sat(a)); }`) };
export const cardsShadow = { attribs: stones.attribs, vs: VERT(`${MANY}${CARD} uniform mat4 uCast; void main() { vec3 m; vec2 c; gl_Position = uCast * vec4(card(m, c, uCard.z, 0.0), 1.0); }`), fs: `#version 300 es
precision highp float; in vec2 vU; uniform sampler2D uLeaf; void main() { if (texture(uLeaf, vU).a < 0.45) discard; }` };

// --- The sky ---------------------------------------------------------------------------------------------------------------
const SKY = `
uniform sampler2D uDomeA, uDomeB;
vec3 air(vec3 d, out float h) { h = 1.0 - exp(-max(d.y, 0.0) * 3.4); float s = max(dot(d, uSun.xyz), 0.0), s6 = s * s * s * s * s * s; vec3 c = mix(mix(uHaze.rgb, uGlow.rgb, 0.25 * s + 0.75 * s6), uZenith.rgb, h); return c + uGlow.rgb * (0.16 * s6 * s6 + 0.05 * s6) * (1.0 - h * 0.5); }
/** Clouds are kept as a round picture of the whole sky: how much sun, how much sky, how thick. */
vec4 dome(vec3 d) { vec2 u = d.xz / (1.0 + max(d.y, 0.0)) * 0.5 + 0.5; return mix(texture(uDomeA, u), texture(uDomeB, u), uMisc.w); }
vec3 cloudy(vec3 c, vec3 d, vec4 k) { float s = max(dot(d, uSun.xyz), 0.0), edge = (1.0 - k.a) * k.a * 4.0; vec3 lit = uSunCol.rgb * k.r * (1.0 + 1.6 * edge * pow(s, 8.0)) + mix(uHaze.rgb, uZenith.rgb, 0.45) * (0.22 + 0.62 * k.g); float far = smoothstep(0.015, 0.2, d.y); return mix(c, mix(c, lit, 0.35 + 0.65 * far), k.a * smoothstep(0.0, 0.07, d.y)); }
`;
export const sky = { attribs: [], vs: VERT(`out vec3 vD; void main() { vec2 p = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 4.0 - 1.0; vD = cross(uUp.xyz, uSide.xyz) + uSide.xyz * p.x * uSide.w + uUp.xyz * p.y * uUp.w; gl_Position = vec4(p, 1.0, 1.0); }`), fs: FRAG(`${SKY}
#ifdef PLAIN
#define BANDS 4
#else
#define BANDS 12
#endif
in vec3 vD; float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  vec3 d = normalize(vD); float h, night = uMisc.x, s = max(dot(d, uSun.xyz), 0.0); vec3 c = air(d, h); float glow = pow(s, 90.0) * 0.5 + pow(s, 14.0) * 0.16; vec4 k = dome(d); float open = 1.0 - k.a * smoothstep(0.0, 0.1, d.y);
  if (night > 0.01 && d.y > -0.02) {
    vec2 u = d.xz / (1.0 + abs(d.y)) * 46.0, i = floor(u), f = fract(u) - 0.5; float r = h21(i), b = (1.0 - smoothstep(0.0, 0.1 * r + 0.02, length(f - (vec2(h21(i + 7.0), h21(i + 13.0)) - 0.5) * 0.7))) * step(0.52, r) * (0.55 + 0.45 * sin(uEye.w * (1.0 + r * 3.0) + r * 40.0)); vec2 u2 = d.xz / (1.0 + abs(d.y)) * 120.0, i2 = floor(u2); b += (1.0 - smoothstep(0.0, 0.24, length(fract(u2) - 0.5))) * step(0.8, h21(i2)) * 0.35;
    c += vec3(0.85, 0.92, 1.0) * b * night * open * smoothstep(0.02, 0.25, d.y); glow += b * night * open * 0.25;
    vec3 au = vec3(0); float q = 0.0; for (int j = 0; j < BANDS; j++) { float e = (float(j) + h21(gl_FragCoord.xy + 3.0)) / float(BANDS); vec2 p = d.xz / (d.y + 0.16) * (1.0 + e * 0.55); float n = textureLod(uNoise, p * vec2(0.045, 0.075) + vec2(uEye.w * 0.0018, uEye.w * 0.0011), 1.0).r, m = textureLod(uNoise, p * vec2(0.22, 0.05) - uEye.w * 0.004, 2.0).g, z = (n - 0.53) * 17.0, band = exp(-z * z) * (0.35 + 1.1 * m * m); au += mix(vec3(0.1, 1.0, 0.5), vec3(0.62, 0.25, 1.0), smoothstep(0.1, 0.85, e)) * band * exp(-e * 2.1); }
    float up = smoothstep(0.03, 0.3, d.y) * smoothstep(-0.9, 0.3, -d.z); c += au * 0.2 * night * up * open; glow += dot(au, vec3(0.05)) * night * up * open;
  }
  float disc = smoothstep(0.99946, 0.99962, s); vec3 moon = vec3(0.95, 0.97, 1.0) * (0.75 + 0.45 * texture(uNoise, d.xy * 7.0).r); c += mix(uSunCol.rgb * 9.0, moon * 1.3, night) * (night > 0.5 ? smoothstep(0.99925, 0.99935, s) : disc) * open; c = cloudy(c, d, k);
  glow = glow * (0.35 + 0.65 * open) + disc * open; oCol = vec4(tone(c), sat(glow)); }`) };
/** Paints clouds into that round picture, a small piece at a time. */
export const puff = { attribs: [], vs: VERT(`out vec2 vU; void main() { vec2 p = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 4.0 - 1.0; vU = p; gl_Position = vec4(p, 0.0, 1.0); }`), fs: HEAD + `
uniform sampler3D uVapour; uniform sampler2D uNoise; uniform vec4 uCloud; in vec2 vU; layout(location = 0) out vec4 oCol; const float LO = 900.0, HI = 2100.0;
float dens(vec3 p, bool fine) { float h = (p.y - LO) / (HI - LO); if (h < 0.0 || h > 1.0) return 0.0; vec2 q = p.xz + uCloud.xy; float cov = textureLod(uNoise, q * 0.000043, 0.5).r * 0.72 + textureLod(uNoise, q * 0.00013, 2.0).g * 0.28, tall = smoothstep(0.3, 0.75, cov), prof = smoothstep(0.0, 0.1, h) * (1.0 - smoothstep(0.1 + 0.3 * tall, 0.28 + 0.72 * tall, h));
  float b = textureLod(uVapour, vec3(q.x, p.y * 1.25, q.y) * 0.00031, 0.0).r, d = (b * 0.62 + cov * 0.9 - uCloud.z) * prof; if (d <= 0.0) return 0.0; if (fine) { float e = textureLod(uVapour, vec3(q.x, p.y, q.y) * 0.00125 + b * 0.05, 0.0).g; d -= (1.0 - e) * 0.16 * (1.15 - h * 0.5); } return max(d, 0.0); }
void main() {
  float r2 = dot(vU, vU); if (r2 > 1.03) { oCol = vec4(0); return; } vec3 d = vec3(2.0 * vU.x, max(1.0 - r2, 0.0), 2.0 * vU.y) / (1.0 + r2); float y = max(d.y, 0.012) + 0.02; float t0 = LO / y, t1 = HI / y; if (t0 > 26000.0) { oCol = vec4(0); return; }
  t1 = min(t1, t0 + 7000.0); const int N = 44; float st = (t1 - t0) / float(N), t = t0 + st * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453), T = 1.0, sun = 0.0, amb = 0.0; vec3 L = normalize(vec3(uSun.x, max(uSun.y, 0.12), uSun.z)); float mu = dot(d, L), phase = 0.72 + 0.5 * pow(max(mu, 0.0), 5.0);
  for (int i = 0; i < N; i++) { vec3 p = vec3(d.x, y, d.z) * t; float q = dens(p, true); if (q > 0.0) { float o = 0.0, s = 45.0; vec3 l = p; for (int j = 0; j < 5; j++) { l += L * s; o += dens(l, j < 2) * s; s *= 1.75; } float a = 1.0 - exp(-q * st * 0.021), e = exp(-o * 0.014) * 0.78 + exp(-o * 0.0032) * 0.3, h = (p.y - LO) / (HI - LO); sun += T * a * e * (1.0 - exp(-q * 26.0) * 0.45) * phase; amb += T * a * (0.35 + 0.75 * h); T *= 1.0 - a; if (T < 0.015) break; } t += st; }
  float fade = (1.0 - smoothstep(12000.0, 26000.0, t0)); oCol = vec4(sat(sun), sat(amb), 0.0, (1.0 - T) * fade); if (oCol.a > 0.001) oCol.rg = oCol.rg / max(1.0 - T, 0.001); }` };

// --- Water -------------------------------------------------------------------------------------------------------------------
export const water = { attribs: ['aGrid'], vs: VERT(`layout(location = 0) in vec2 aGrid; uniform vec4 uPool; out vec3 vW; void main() { vW = vec3(uPool.x + aGrid.x * uPool.z, 0.0, uPool.y + aGrid.y * uPool.w); gl_Position = uVP * vec4(vW, 1.0); }`), fs: FRAG(`${SKY}
in vec3 vW; uniform highp sampler2D uHeight; uniform sampler2D uLand, uRipple, uRim;
#ifdef PLAIN
void main() {
  float deep = -texture(uHeight, (vW.xz + 256.5) / 513.0).r; if (deep < -0.06) discard; vec3 to = uEye.xyz - vW, v = normalize(to); float t = uEye.w, calm = 1.0 / (1.0 + length(to) * 0.022), hh; vec2 s = (texture(uRipple, vW.xz * 0.11 + uWind.xy * t * 0.02).rg - 0.5) * 0.3 * mix(0.4, 1.0, calm); vec3 n = normalize(vec3(s.x, 1.0, s.y)), r = reflect(-v, n); r.y = abs(r.y) + 0.012;
  vec3 up = air(normalize(r), hh), light = uSunCol.rgb * sat(uSun.y * 1.4 + 0.15) * 0.8 + uSky.rgb, c = lin(texture(uLand, (vW.xz + 256.0) / 512.0).rgb) * light * exp(-max(deep, 0.0) * vec3(1.15, 0.38, 0.3)) + vec3(0.008, 0.115, 0.13) * light * (1.0 - exp(-max(deep, 0.0) * 0.55)); c = mix(c, up, 0.04 + 0.9 * pow(1.0 - sat(dot(n, v)), 5.0)); c += uSunCol.rgb * pow(max(dot(n, normalize(uSun.xyz + v)), 0.0), 120.0) * 0.5; c = mix(c, light * 0.85, (1.0 - smoothstep(0.0, 0.16, deep)) * 0.5);
  vec4 h = haze(vW); oCol = vec4(tone(mix(c, h.rgb, h.a)), 0.0); }
#else
void main() {
  float deep = -texture(uHeight, (vW.xz + 256.5) / 513.0).r; if (deep < -0.06) discard; vec3 to = uEye.xyz - vW, v = normalize(to); float d = length(to), t = uEye.w, calm = 1.0 / (1.0 + d * 0.022);
  vec2 w = uWind.xy, a = texture(uRipple, vW.xz * 0.062 + w * t * 0.018).rg - 0.5, b = texture(uRipple, vW.zx * 0.157 - w.yx * t * 0.027).rg - 0.5, e = texture(uRipple, vW.xz * 0.47 + w * t * 0.06).rg - 0.5; vec2 s = (a * 0.62 + b * 0.5 + e * 0.3 * calm) * 0.33 * mix(0.45, 1.0, calm) * smoothstep(-0.05, 0.8, deep + 0.2);
  for (int i = 0; i < 4; i++) { vec4 q = uPush[i]; if (q.w <= 0.0 || q.y > 0.5) continue; vec2 r = vW.xz - q.xz; float l = length(r); s += r / max(l, 0.1) * sin(l * 9.0 - t * 7.0) * exp(-l * 1.1) * 0.35; }
  vec3 n = normalize(vec3(s.x, 1.0, s.y)), r = reflect(-v, n); r.y = abs(r.y) + 0.012; r = normalize(r); float f = 0.025 + 0.975 * pow(1.0 - sat(dot(n, v)), 5.0), hh; vec3 up = cloudy(air(r, hh), r, dome(r));
  // The far shore stands on its head in the water
  float rim = texture(uRim, vec2(atan(r.x, -r.z) / 6.2832 + 0.5, 0.5)).r * 1.2 + (a.x + b.y) * 0.05; up = mix(up, mix(vec3(0.05, 0.1, 0.045) * (uSunCol.rgb * 0.5 + uSky.rgb), uHaze.rgb, 0.16), (1.0 - smoothstep(rim - 0.012, rim + 0.012, r.y)) * 0.9);
  float sh = shade(vec3(vW.x, 0.1, vW.z), 1.5), dd = max(deep, 0.0) / max(v.y * 0.6 + 0.4, 0.2); vec3 bed = lin(texture(uLand, (vW.xz + n.xz * min(deep, 1.5) * 0.9 + 256.0) / 512.0).rgb) * (0.75 + 0.45 * texture(uNoise, vW.xz * 0.11 + n.xz * 0.2).b); float ca = texture(uRipple, vW.xz * 0.21 + t * 0.021).b + texture(uRipple, vW.zx * 0.17 - t * 0.017).b; bed *= 1.0 + 0.9 * sh * (1.0 - smoothstep(0.02, 0.1, abs(ca - 1.0))) * exp(-dd * 0.7);
  vec3 light = uSunCol.rgb * sh * sat(uSun.y * 1.4 + 0.15) + uSky.rgb, c = bed * light * exp(-dd * vec3(1.15, 0.38, 0.3)) + vec3(0.008, 0.115, 0.13) * light * (1.0 - exp(-dd * 0.55)); c = mix(c, up, f); c += lamps(vW, n, 0.3) * 0.12;
  vec3 hv = normalize(uSun.xyz + v); float g = pow(max(dot(n, hv), 0.0), 900.0) * 9.0 + pow(max(dot(n, hv), 0.0), 120.0) * 0.35; c += uSunCol.rgb * g * sh;
  float foam = (1.0 - smoothstep(0.0, 0.34, deep)) * smoothstep(0.35, 0.7, texture(uNoise, vW.xz * 0.24 + w * t * 0.03).b + (1.0 - smoothstep(0.0, 0.1, deep)) * 0.5) + (1.0 - smoothstep(0.0, 0.05, abs(deep - 0.17 - 0.07 * sin(t * 0.8 + vW.x * 0.35 + vW.z * 0.28)))) * 0.5; c = mix(c, light * 0.85, sat(foam) * 0.75);
  vec4 h = haze(vW); oCol = vec4(tone(mix(c, h.rgb, h.a)), sat(g * sh * 0.12)); }
#endif`) };

// --- Light, sparks and dust ---------------------------------------------------------------------------------------------
/** Blade of light: always as wide as it should be, from wherever one looks. */
export const blade = { attribs: [], vs: VERT(`uniform vec4 uFrom, uTo; out vec2 vQ; out float vL;
void main() { vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)); vec3 ax = uTo.xyz - uFrom.xyz; float l = length(ax); ax /= max(l, 1e-4); vec3 m = mix(uFrom.xyz, uTo.xyz, c.y), s = normalize(cross(ax, uEye.xyz - m)); float w = uFrom.w * 9.0; vQ = vec2((c.x * 2.0 - 1.0) * w, mix(-w, l + w, c.y)); vL = l; gl_Position = uVP * vec4(uFrom.xyz + ax * vQ.y + s * vQ.x, 1.0); gl_Position.z -= 0.0006 * gl_Position.w; }`), fs: `#version 300 es
precision highp float; in vec2 vQ; in float vL; uniform vec4 uFrom, uTo; uniform vec3 uTint; layout(location = 0) out vec4 oCol;
void main() { float d = length(vec2(vQ.x, max(0.0, abs(vQ.y - vL * 0.5) - vL * 0.5))) / uFrom.w, core = (1.0 - smoothstep(0.7, 1.15, d)), halo = exp(-max(d - 0.7, 0.0) * 0.95) * (1.0 - smoothstep(6.5, 9.0, d)) * uTo.w; vec3 c = mix(uTint, vec3(1), 0.86) * core + uTint * halo * (1.0 - core) * 0.95; oCol = vec4(c, core + halo * 0.55); }` };
/** What the blade leaves behind when it is swung. */
export const ribbon = { attribs: ['aPos', 'aHow'], vs: VERT(`layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aHow; out vec3 vH; void main() { vH = aHow; gl_Position = uVP * vec4(aPos, 1.0); }`), fs: `#version 300 es
precision highp float; in vec3 vH; uniform vec3 uTint; layout(location = 0) out vec4 oCol; void main() { float a = vH.y * vH.y, e = smoothstep(0.0, 0.25, vH.x), k = a * e * (0.3 + 0.7 * vH.x * vH.x), w = smoothstep(0.7, 1.0, vH.x) * a; oCol = vec4(mix(uTint, vec3(1), 0.25 + w * 0.7) * (k * 0.8 + w * 0.75), k * 0.6); }` };
export const motes = { attribs: ['aAt', 'aCol', 'aHow'], vs: VERT(`layout(location = 0) in vec4 aAt; layout(location = 1) in vec4 aCol; layout(location = 2) in vec4 aHow; out vec2 vQ; out vec4 vC; out float vK, vR;
void main() { vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0; vK = floor(aHow.w); vR = fract(aHow.w); float l = length(aHow.xyz); vec3 w = aAt.xyz; vQ = c; vC = aCol;
  if (vK == 5.0) { w += vec3(c.x, 0.0, c.y) * aAt.w; } else if (l > 1e-4) { vec3 ax = aHow.xyz / l, s = normalize(cross(ax, uEye.xyz - w)); w += ax * c.y * (l * 0.5 + aAt.w) + s * c.x * aAt.w; } else { float a = vR * 6.2832; vec2 r = vec2(c.x * cos(a) - c.y * sin(a), c.x * sin(a) + c.y * cos(a)); w += (uSide.xyz * r.x + uUp.xyz * r.y) * aAt.w; }
  gl_Position = uVP * vec4(w, 1.0); }`), fs: FRAG(`in vec2 vQ; in vec4 vC; in float vK, vR; uniform float uMatte;
void main() { float d = length(vQ), a = 0.0, hot = 0.0; int k = int(vK + 0.5); // a number with a point: some machines lose whole ones on the way here
  if (k == 0) a = exp(-d * d * 3.2) * (1.0 - smoothstep(0.6, 1.0, d)); else if (k == 1) { a = (1.0 - smoothstep(0.0, 1.0, abs(vQ.x))) * (1.0 - smoothstep(0.2, 1.0, abs(vQ.y))); hot = (1.0 - smoothstep(0.0, 0.45, abs(vQ.x))); a *= a; }
  else if (k == 2) { vec2 q = abs(vQ); a = sat(0.055 / (q.x * q.y * 9.0 + 0.045) - 0.12) * (1.0 - smoothstep(0.35, 1.0, d)); hot = (1.0 - smoothstep(0.0, 0.3, d)); }
  else if (k == 3) { float n = textureLod(uNoise, vQ * 0.16 + vR, 0.0).r * 0.6 + textureLod(uNoise, vQ * 0.33 - vR, 0.0).g * 0.4; a = (1.0 - smoothstep(0.25, 1.0, d + (n - 0.5) * 1.1)); }
  else if (k == 4) { vec2 q = vQ * vec2(1.7, 1.0); a = (1.0 - smoothstep(0.86, 1.0, length(vec2(q.x * (1.0 + 0.5 * vQ.y), q.y)))); }
  else if (k == 5) { a = (1.0 - smoothstep(0.0, 0.18, abs(d - 0.8))) * (1.0 - smoothstep(0.94, 1.0, d)); a *= a; }
  else { float y = vQ.y * 0.5 + 0.5, n = textureLod(uNoise, vec2(vR * 3.0 + vQ.x * 0.1, y * 0.2 - uEye.w * 0.42 + vR), 0.0).r - 0.5, m = textureLod(uNoise, vec2(vQ.x * 0.24 - vR, y * 0.42 - uEye.w * 0.8), 0.0).g - 0.5, x = vQ.x + n * 1.5 * y; y *= 1.12 + m * 0.5; float w = 0.7 * sqrt(sat(y * 4.5)) * pow(sat(1.0 - y), 0.8) * (1.0 + m * 1.3 * y), q = w - abs(x); a = smoothstep(0.0, 0.13, q); hot = smoothstep(0.12, 0.6, q) * (1.0 - y) * 0.8; }
  a *= vC.a; if (a < 0.004) discard; vec3 c = mix(vC.rgb, vec3(1), hot * 0.75); oCol = uMatte > 0.5 ? vec4(c * a, a) : vec4(c * a * 1.25, a * 0.42); }`) };
/** Seeds on the wind by day, fireflies by night: there is no end to them, and nobody has to count them. */
export const fluff = { attribs: [], vs: VERT(`uniform highp sampler2D uHeight; out vec2 vQ; out vec4 vC; float h1(float n) { return fract(sin(n * 78.233) * 43758.5453); }
void main() { float i = float(gl_InstanceID), a = h1(i + 0.3), b = h1(i + 7.7), e = h1(i + 3.1), night = uMisc.x; vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0, q = vec2(a, b) * 44.0 + uWind.xy * uEye.w * mix(1.1 + e, 0.12, night) + vec2(sin(uEye.w * 0.5 + i), cos(uEye.w * 0.4 + i * 1.7)) * 0.9; q = mod(q - uEye.xz, 44.0) - 22.0; vec2 p = q + uEye.xz;
  float y = textureLod(uHeight, (p + 256.5) / 513.0, 0.0).r, up = mix(0.4 + e * 5.0, 0.3 + e * 1.5, night) + sin(uEye.w * (0.4 + e * 0.5) + i) * 0.35; vec3 w = vec3(p.x, max(y, 0.0) + up, p.y); float d = length(w - uEye.xyz), see = (1.0 - smoothstep(15.0, 22.0, length(q))) * smoothstep(1.0, 2.5, d), s = mix(0.014 + 0.012 * e, 0.05, night);
  vC = mix(vec4(vec3(1.0, 0.98, 0.9) * (0.5 + 0.5 * uSunCol.r), 0.75), vec4(0.85, 1.0, 0.35, smoothstep(0.1, 0.9, sin(uEye.w * (0.8 + a) + i * 2.4))), night); vC.a *= see; if (y < -0.3 && night < 0.5) vC.a *= 0.3; vQ = c; w += (uSide.xyz * c.x + uUp.xyz * c.y) * max(s, d * uScreen.w * 1.3); gl_Position = uVP * vec4(w, 1.0); }`), fs: `#version 300 es
precision highp float; in vec2 vQ; in vec4 vC; layout(location = 0) out vec4 oCol; void main() { float d = length(vQ), a = exp(-d * d * 3.5) * vC.a; oCol = vec4(vC.rgb * a, a * 0.5); }` };
/** Lights of the great tree: points that are never too small to see. */
export const lights = { attribs: ['aAt'], vs: VERT(`layout(location = 0) in vec4 aAt; uniform vec4 uAt; uniform float uLit; out vec2 vQ; out vec3 vC; out float vS;
void main() { vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0; vec3 w = aAt.xyz * uAt.w + uAt.xyz; float big = aAt.w > 8.0 ? 1.0 : 0.0, d = length(w - uEye.xyz), s = max(mix(10.0, 40.0, big), d * uScreen.w * 2.3); vQ = c; vS = big; int k = int(aAt.w); vec3 t = k == 0 ? vec3(1.3, 0.1, 0.06) : k == 1 ? vec3(1.2, 0.66, 0.1) : k == 2 ? vec3(0.1, 0.4, 1.3) : k == 3 ? vec3(0.2, 1.1, 0.15) : vec3(1.2, 0.2, 0.9); if (big > 0.5) t = vec3(1.0, 0.85, 0.4);
  float z = exp(-max(d - 900.0, 0.0) * 0.00022), b = big > 0.5 ? 0.75 + 0.15 * sin(uEye.w * 1.4) : (0.55 + 0.45 * sin(uEye.w * 1.1 + float(gl_InstanceID) * 1.9)) * uLit; vC = t * b * z; gl_Position = uVP * vec4(w + (uSide.xyz * c.x + uUp.xyz * c.y) * s, 1.0); }`), fs: `#version 300 es
precision highp float; in vec2 vQ; in vec3 vC; in float vS; layout(location = 0) out vec4 oCol;
void main() { float d = length(vQ), a = exp(-d * d * 5.0); if (vS > 0.5) { float t = atan(vQ.x, vQ.y), k = abs(mod(t + 15.708, 1.25664) - 0.62832), star = (1.0 - smoothstep(0.0, 0.03, d * cos(0.62832 - k) - 0.17)); vec2 q = abs(vQ); a = star + a * 0.5 + 0.012 / (q.x * q.y * 30.0 + 0.03) * (1.0 - smoothstep(0.1, 1.0, d)); } a *= (1.0 - smoothstep(0.75, 1.0, d)); oCol = vec4(mix(vC, vec3(1), sat1(a * 0.25)) * a, a * 0.5); }`.replace('sat1(', 'min(1.0, ') };
/** A pillar of light, to say: here is something. */
export const beam = { attribs: [], vs: VERT(`uniform vec4 uAt; out vec2 vQ; void main() { vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)); vec3 s = normalize(cross(vec3(0.0, 1.0, 0.0), uEye.xyz - uAt.xyz)); vQ = vec2(c.x * 2.0 - 1.0, c.y); gl_Position = uVP * vec4(uAt.xyz + vec3(0.0, c.y * 60.0, 0.0) + s * vQ.x * uAt.w, 1.0); }`), fs: `#version 300 es
precision highp float; in vec2 vQ; uniform vec3 uTint; layout(location = 0) out vec4 oCol; void main() { float a = (exp(-vQ.x * vQ.x * 9.0) * 0.5 + exp(-vQ.x * vQ.x * 90.0) * 0.5) * pow(max(1.0 - vQ.y, 0.0), 1.7) * smoothstep(0.0, 0.015, vQ.y); oCol = vec4(uTint * a, a * 0.4); }` };

// --- From light to picture ----------------------------------------------------------------------------------------------
const PAGE = `#version 300 es
precision highp float; out vec2 vU; void main() { vec2 p = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 4.0 - 1.0; vU = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`, SHEET = `#version 300 es
precision highp float; in vec2 vU; layout(location = 0) out vec4 oCol; uniform sampler2D uPic; uniform vec4 uDot;
`;
export const bright = { attribs: [], vs: PAGE, fs: `${SHEET} void main() { vec4 a = texture(uPic, vU + uDot.xy * vec2(-1.0, -1.0)), b = texture(uPic, vU + uDot.xy * vec2(1.0, -1.0)), c = texture(uPic, vU + uDot.xy * vec2(-1.0, 1.0)), d = texture(uPic, vU + uDot.xy); vec3 s = vec3(0); for (int i = 0; i < 4; i++) { vec4 q = i == 0 ? a : i == 1 ? b : i == 2 ? c : d; float l = dot(q.rgb, vec3(0.3, 0.55, 0.15)); s += q.rgb * q.rgb * (q.a * 1.25 + smoothstep(0.86, 1.0, l) * 0.22); } oCol = vec4(s * 0.25, (a.a + b.a + c.a + d.a) * 0.25); }` };
export const down = { attribs: [], vs: PAGE, fs: `${SHEET} void main() { vec2 o = uDot.xy; oCol = (texture(uPic, vU) * 4.0 + texture(uPic, vU - o) + texture(uPic, vU + o) + texture(uPic, vU + vec2(o.x, -o.y)) + texture(uPic, vU - vec2(o.x, -o.y))) * 0.125; }` };
export const up = { attribs: [], vs: PAGE, fs: `${SHEET} void main() { vec2 o = uDot.xy; oCol = (texture(uPic, vU + vec2(-o.x * 2.0, 0.0)) + texture(uPic, vU + vec2(-o.x, o.y)) * 2.0 + texture(uPic, vU + vec2(0.0, o.y * 2.0)) + texture(uPic, vU + o) * 2.0 + texture(uPic, vU + vec2(o.x * 2.0, 0.0)) + texture(uPic, vU + vec2(o.x, -o.y)) * 2.0 + texture(uPic, vU + vec2(0.0, -o.y * 2.0)) + texture(uPic, vU - o) * 2.0) / 12.0 * uDot.z; }` };
/** Sunbeams: light smeared away from the sun, wherever nothing stands in its way. */
export const rays = { attribs: [], vs: PAGE, fs: `${SHEET} uniform vec4 uSunAt; void main() { vec2 d = (uSunAt.xy - vU) / 26.0, p = vU + d * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); float s = 0.0, w = 1.0; for (int i = 0; i < 26; i++) { vec2 e = (p - uSunAt.xy) * vec2(uSunAt.w, 1.0); s += textureLod(uPic, p, 0.0).a * w * (1.0 - smoothstep(0.0, 0.62, length(e))); w *= 0.965; p += d; } oCol = vec4(vec3(s / 16.0 * uSunAt.z), 1.0); }` };
export const finish = { attribs: [], vs: PAGE, fs: `${SHEET} uniform sampler2D uBloom, uRays; uniform vec4 uGrade, uBars, uVeil; uniform vec3 uBeam;
void main() {
  vec2 c2 = vU - 0.5; float r2 = dot(c2 * vec2(1.0, 0.8), c2 * vec2(1.0, 0.8)); vec2 o = uDot.xy; vec3 c = texture(uPic, vU).rgb, e = (texture(uPic, vU + vec2(o.x, 0.0)).rgb + texture(uPic, vU - vec2(o.x, 0.0)).rgb + texture(uPic, vU + vec2(0.0, o.y)).rgb + texture(uPic, vU - vec2(0.0, o.y)).rgb) * 0.25; c = max(c + (c - e) * uDot.z, 0.0);
  vec3 b = texture(uBloom, vU).rgb; c = 1.0 - (1.0 - min(c, 1.0)) * (1.0 - min(b * uGrade.x, 1.0)); c += uBeam * texture(uRays, vU).r * (1.0 - c * 0.6);
  float l = dot(c, vec3(0.3, 0.56, 0.14)); c = mix(vec3(l), c, uGrade.y); c = mix(c, c * c * (3.0 - 2.0 * c), uGrade.z); c *= 1.0 - uGrade.w * smoothstep(0.12, 0.62, r2);
  c = mix(c, uVeil.rgb, uVeil.a); c = mix(c, uVeil.rgb * 0.0 + vec3(0.36, 0.16, 0.6), uBars.z * smoothstep(0.1, 0.55, r2)); if (abs(c2.y) > 0.5 - uBars.x) c *= 1.0 - uBars.y; c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0; oCol = vec4(c, 1.0); }` };
