// Base gráfica: uniformes globais, névoa atmosférica, material único do mundo (texturas em array) e geometria utilitária.
import * as T from '../../vendor/three.bundle.min.js';
import { L, RM, ARR } from './textures.js';

export const G = {
  uTime: { value: 0 }, uSunDir: { value: new T.Vector3(.2, .5, 1).normalize() }, uFogCol: { value: new T.Color(0xe8b27a) }, uFogSun: { value: new T.Color(0xffc07a) }, uFogK: { value: new T.Vector4(.0042, .02, 6, .9) }, uStorm: { value: new T.Vector4(0, 0, 1, 0) }, uNight: { value: 0 }, uWind: { value: new T.Vector3(1, .3, .12) }, uArr: { value: null }, uRM: { value: RM.map(r => new T.Vector3(...r)) }, uEclipse: { value: 0 },
};
// Névoa com altura, dispersão solar e tempestade local.
T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogW;\n#endif';
T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vec4 fw = vec4(transformed, 1.0);\n #ifdef USE_INSTANCING\n fw = instanceMatrix * fw;\n #endif\n vFogW = (modelMatrix * fw).xyz;\n#endif';
T.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
 varying vec3 vFogW; uniform vec3 uFogCol; uniform vec3 uFogSun; uniform vec4 uFogK; uniform vec3 uSunDir; uniform vec4 uStorm;
 vec3 sfFog(vec3 col, vec3 wp, float bright) {
  vec3 rd = wp - cameraPosition; float d = length(rd); rd /= max(d, .001); float hk = exp(-max(wp.y - uFogK.z, -8.0) * uFogK.y); float f = 1.0 - exp(-pow(d * uFogK.x * mix(.55, 1.0, clamp(hk, 0.0, 1.35)), 1.35));
  float s = pow(max(dot(rd, uSunDir), 0.0), 5.0); vec3 fc = mix(uFogCol, uFogSun, s * uFogK.w); 
  if (uStorm.w > 0.001) { float inside = 1.0 - smoothstep(uStorm.z * .8, uStorm.z * 1.1, min(length(wp.xz - uStorm.xy), length(cameraPosition.xz - uStorm.xy))); float g = 1.0 - exp(-d * .055); f = mix(f, max(f, g), inside * uStorm.w); fc = mix(fc, vec3(.62, .38, .2) * (.35 + .65 * dot(uFogCol, vec3(.4))), inside * uStorm.w * .8); }
  return mix(col, fc * bright, clamp(f, 0.0, 1.0));
 }
#endif`;
T.ShaderChunk.fog_fragment = '#ifdef USE_FOG\n if (any(isnan(gl_FragColor.rgb)) || any(isinf(gl_FragColor.rgb))) gl_FragColor.rgb = vec3(.08);\n gl_FragColor.rgb = sfFog(gl_FragColor.rgb, vFogW, 1.0);\n#endif';
const FOGU = ['uFogCol', 'uFogSun', 'uFogK', 'uSunDir', 'uStorm'];
export const patchFog = (sh, more = []) => { for (const k of [...FOGU, ...more]) sh.uniforms[k] = G[k]; };
export function fogMat(m, fn, key) { m.fog = true; m.onBeforeCompile = sh => { patchFog(sh); fn && fn(sh); }; m.customProgramCacheKey = () => key || (fn ? fn.toString().length + m.type : 'fog' + m.type); return m; }

const WORLD_VPARS = `attribute vec3 aux; varying vec3 vAux; varying vec2 vUvW; varying float vRim; uniform float uTime; uniform vec3 uWind;
`;
const WORLD_VERT = `#include <begin_vertex>
 vAux = aux; vUvW = uv;
 if (aux.y > 0.001) { vec3 ip = vec3(modelMatrix[3]); 
 #ifdef USE_INSTANCING
  ip = (modelMatrix * instanceMatrix[3]).xyz;
 #endif
  float ph = dot(ip.xz, vec2(.13, .17)) + dot(position.xz, vec2(.35)); float w = (sin(uTime * 1.7 + ph) * .6 + sin(uTime * 3.9 + ph * 2.3) * .25 + .35) * uWind.z; transformed.xz += uWind.xy * w * aux.y; transformed.y -= abs(w) * aux.y * .22; }
`;
const WORLD_FPARS = `precision highp sampler2DArray; varying vec3 vAux; varying vec2 vUvW; uniform sampler2DArray uArr; uniform vec3 uRM[24]; uniform float uNight; uniform float uTime; vec3 gRM; float gLum;
`;
const WORLD_MAP = `
 float lay = floor(vAux.x + .5); vec4 wt = texture(uArr, vec3(vUvW, lay)); gRM = uRM[int(lay)]; gLum = dot(wt.rgb, vec3(.35, .5, .15)); diffuseColor.rgb *= wt.rgb;
`;
const WORLD_NORMAL = `
 { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(gLum), hy = dFdy(gLum); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1); vec3 gr = sign(det) * (hx * r1 + hy * r2); float fall = 1.0 - smoothstep(18.0, 60.0, length(vViewPosition)); vec3 nn = abs(det) * normal - gr * .045 * gRM.z * fall * (gl_FrontFacing ? 1.0 : -1.0); float nl = dot(nn, nn); if (nl > 1e-28) normal = nn / sqrt(nl); }
`;
// Personagens: textura mais discreta, pele com luz que atravessa, cabelo com faixa de brilho e tecido aveludado nas bordas
const CHR_MAP = `
 float lay = floor(vAux.x + .5); vec4 wa = textureLod(uArr, vec3(vUvW, lay), 9.0), wt = texture(uArr, vec3(vUvW, lay)); float isSkin = lay == 15.0 ? 1.0 : 0.0, isHair = lay == 23.0 ? 1.0 : 0.0, isCloth = lay == 10.0 || lay == 11.0 ? 1.0 : 0.0; float kx = isSkin > .5 ? .05 : isHair > .5 ? .22 : lay == 10.0 ? .2 : lay == 11.0 ? .26 : lay == 12.0 || lay == 17.0 ? .12 : .7; kx *= 1.0 - .75 * smoothstep(4.0, 16.0, length(vViewPosition)); wt = mix(wa, wt, kx); gRM = uRM[int(lay)]; gLum = dot(wt.rgb, vec3(.35, .5, .15)); diffuseColor.rgb *= wt.rgb; gRM.z *= isSkin > .5 ? 0.0 : isHair > .5 ? .05 : .3; if (isSkin > .5) gRM.x = .62; if (isHair > .5) gRM.x = .7;
`;
const CHR_NORMAL = `
 { vec3 fN = cross(dFdx(vViewPosition), dFdy(vViewPosition)); float fl = dot(fN, fN); if (fl > 1e-20) { fN /= sqrt(fl); if (dot(fN, normal) < 0.0) fN = -fN; float fk = lay == 12.0 || lay == 17.0 ? 0.0 : isSkin > .5 ? .6 : isHair > .5 ? .2 : .78; normal = normalize(mix(normal, fN, fk)); } }
`;
const CHR_LIGHT = `
 { vec3 V0 = normalize(vViewPosition), Lk = normalize((viewMatrix * vec4(uSunDirV, 0.0)).xyz), upv = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); float nv = clamp(dot(normal, V0), 0.0, 1.0), nl = dot(normal, Lk), day = 1.0 - .7 * uNight;
  if (isSkin > .5) { float tm = smoothstep(-.45, .1, nl) * (1.0 - smoothstep(.05, .6, nl)); totalEmissiveRadiance += diffuseColor.rgb * (vec3(.22, .07, .045) * tm * day + vec3(.16, .1, .085) * pow(1.0 - nv, 2.0) + .05); }
  else if (isHair > .5) { vec3 tg = normalize(upv - normal * dot(upv, normal) + normal * .12); vec3 hv = normalize(V0 + normalize(Lk + upv * .6 + V0 * .5)); float th = dot(tg, hv), sp = pow(max(1.0 - th * th, 0.0), 42.0), s2 = pow(max(1.0 - (th - .16) * (th - .16), 0.0), 14.0); totalEmissiveRadiance += (diffuseColor.rgb * .8 + .05) * (sp * .75 + s2 * .16) * day * (.4 + .6 * smoothstep(-.3, .5, nl)) + diffuseColor.rgb * pow(1.0 - nv, 3.0) * .3 * day; }
  else if (isCloth > .5) totalEmissiveRadiance += diffuseColor.rgb * pow(1.0 - nv, 3.0) * .34 * day; }
`;
export function worldMat(o = {}) {
  const { rim = 0, ghost = false, chr = 0, ...p } = o; const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, fog: true, ...p }); m.userData.rim = { value: new T.Color(0, 0, 0) }; m.userData.flash = { value: new T.Vector4(1, 1, 1, 0) };
  m.onBeforeCompile = sh => {
    patchFog(sh, ['uTime', 'uWind', 'uArr', 'uRM', 'uNight']); sh.uniforms.uArr = { value: ARR }; if (rim) { sh.uniforms.uRim = m.userData.rim; sh.uniforms.uFlash = m.userData.flash; }
    sh.vertexShader = WORLD_VPARS + sh.vertexShader.replace('#include <begin_vertex>', WORLD_VERT); if (chr) sh.vertexShader = sh.vertexShader.replace('#include <shadowmap_vertex>', '#if defined( USE_SHADOWMAP )\n worldPosition.xyz += uSunDirV * .16;\n#endif\n#include <shadowmap_vertex>').replace('void main() {', 'uniform vec3 uSunDirV;\nvoid main() {'), sh.uniforms.uSunDirV = G.uSunDir; // rosto não recebe sombra riscada de si mesmo
    sh.fragmentShader = (rim ? 'uniform vec3 uRim; uniform vec4 uFlash;\n' : '') + (chr ? 'uniform vec3 uSunDirV;\n' : '') + WORLD_FPARS + sh.fragmentShader.replace('#include <map_fragment>', (rim ? '' : ' if (vAux.y > .02) { float nd = length(vViewPosition); if (nd < 3.2 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) > (nd - 1.3) / 1.9) discard; }\n') + (chr ? CHR_MAP : WORLD_MAP)).replace('#include <normal_fragment_maps>', chr ? WORLD_NORMAL + CHR_NORMAL : WORLD_NORMAL)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * clamp(gRM.x + (.7 - gLum) * .25, .06, 1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * gRM.y;')
      .replace('#include <emissivemap_fragment>', `${chr ? CHR_LIGHT : ''} float gl0 = vAux.z >= 0.0 ? vAux.z : -vAux.z * uNight; totalEmissiveRadiance += diffuseColor.rgb * gl0 * 2.6;${rim ? ' { float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.6); totalEmissiveRadiance += uRim * fr + uFlash.rgb * uFlash.w; }' : ''}`);
    // Triângulos finos com MSAA: amostra cor e normal dentro da face, sem pontos claros ou escuros nas bordas
    if (chr) for (const k of ['vertexShader', 'fragmentShader']) { const f = k === 'vertexShader' ? 'vertex' : 'fragment'; sh[k] = sh[k].replace('varying vec3 vAux', 'centroid varying vec3 vAux'); for (const c of ['color', 'normal']) { const n = `${c}_pars_${f}`; sh[k] = sh[k].replace(`#include <${n}>`, T.ShaderChunk[n].replace(/varying/g, 'centroid varying')); } }
  };
  m.customProgramCacheKey = () => 'world' + (rim ? 'R' : '') + (chr ? 'C' : '') + (p.transparent ? 't' : ''); return m;
}
export const depthMat = () => { const m = new T.MeshDepthMaterial({ depthPacking: T.BasicDepthPacking, side: T.DoubleSide }); m.onBeforeCompile = sh => { sh.uniforms.uTime = G.uTime; sh.uniforms.uWind = G.uWind; sh.vertexShader = 'attribute vec3 aux; varying vec3 vAux; varying vec2 vUvW; uniform float uTime; uniform vec3 uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', WORLD_VERT); }; m.customProgramCacheKey = () => 'worldD'; return m; };

// ---------- Construtor de geometria ----------
const col = new T.Color(), V = new T.Vector3(), N = new T.Vector3();
export class GB {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.a = []; this.i = []; this.sk = null; this.m = new T.Matrix4(); this.st = []; this.q = new T.Matrix3(); this.lay = L.plain; this.sway = 0; this.glow = 0; this.r = this.g = this.b = 1; this.us = .4; this.bones = null; this.flip = false; }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { this.st.push(this.m.clone()); const e = new T.Euler(rx, ry, rz, 'YXZ'); this.m.multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(e), new T.Vector3(sx, sy, sz))); this.upd(); return this; }
  pop() { this.m = this.st.pop(); this.upd(); return this; }
  upd() { this.q.getNormalMatrix(this.m); this.flip = this.m.determinant() < 0; }
  at(x, y, z, rx, ry, rz, s, fn) { if (typeof s === 'function') { fn = s; s = 1; } this.push(x, y, z, rx, ry, rz, s); fn(this); return this.pop(); }
  set(layer, color = 0xffffff, glow = 0, sway = 0) { this.lay = typeof layer === 'string' ? L[layer] : layer; col.set(color); this.r = col.r; this.g = col.g; this.b = col.b; this.glow = glow; this.sway = sway; return this; }
  weight(...b) { this.bones = b; return this; } // [osso, peso, osso, peso]
  v(x, y, z, nx, ny, nz, u, v, k = 1, sw = this.sway) { V.set(x, y, z).applyMatrix4(this.m); N.set(nx, ny, nz).applyMatrix3(this.q).normalize(); const i = this.p.length / 3; this.p.push(V.x, V.y, V.z); this.n.push(N.x, N.y, N.z); this.u.push(u, v); this.c.push(this.r * k, this.g * k, this.b * k); this.a.push(this.lay, sw, this.glow); if (this.sk) { const b = this.bones || [0, 1]; this.sk.push(b); } return i; }
  tri(a, b, c) { if (this.flip) this.i.push(a, c, b); else this.i.push(a, b, c); }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  // Face plana a partir de 4 pontos
  face(P, k = [1, 1, 1, 1], uv) { const [a, b, c, d] = P, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const w = Math.hypot(ux, uy, uz) * this.us, h = Math.hypot(vx, vy, vz) * this.us; uv = uv || [[0, 0], [w, 0], [w, h], [0, h]]; const I = P.map((p, i) => this.v(p[0], p[1], p[2], nx, ny, nz, uv[i][0], uv[i][1], k[i])); if (I.length === 4) this.quad(...I); else this.tri(...I); return this; }
  // Caixa com chanfro: bordas claras captam a luz e evitam aspecto de protótipo
  box(x, y, z, hx, hy, hz, o = {}) {
    const b = Math.min(o.nb ? .003 : o.b ?? .04, hx * .45, hy * .45, hz * .45), us = this.us, kb = o.kb ?? .72, kt = o.kt ?? 1.06, off = o.off ?? (x * .37 + z * .53), sk = o.skip || '', tx = o.tx ?? 1, tz = o.tz ?? tx; const Y = s => s > 0 ? kt : kb;
    const px = (s, t) => (s > 0 ? tx : 1) * t, pz = (s, t) => (s > 0 ? tz : 1) * t; // afinamento no topo
    const F = (ax, s, uh, vh, fn, n, rot) => { const I = []; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = fn(a, c), U = a * uh * us + off, W = c * vh * us + off * .7; I.push(this.v(x + q[0], y + q[1], z + q[2], ...n, rot ? W : U, rot ? U : W, Y(q[1]))); } this.quad(...I); };
    const X = hx, Z = hz, H = hy, rv = !!o.rv;
    if (!sk.includes('z')) F(0, 1, X, H, (a, c) => [a * (px(c, X) - b), c * (H - b), pz(c, Z)], [0, (1 - tz) * Z / H * .5, 1], rv);
    if (!sk.includes('Z')) F(0, -1, X, H, (a, c) => [-a * (px(c, X) - b), c * (H - b), -pz(c, Z)], [0, (1 - tz) * Z / H * .5, -1], rv);
    if (!sk.includes('x')) F(0, 1, Z, H, (a, c) => [px(c, X), c * (H - b), -a * (pz(c, Z) - b)], [1, (1 - tx) * X / H * .5, 0], rv);
    if (!sk.includes('X')) F(0, -1, Z, H, (a, c) => [-px(c, X), c * (H - b), a * (pz(c, Z) - b)], [-1, (1 - tx) * X / H * .5, 0], rv);
    if (!sk.includes('t')) F(0, 1, X, Z, (a, c) => [a * (tx * X - b), H, -c * (tz * Z - b)], [0, 1, 0], o.rt);
    if (!sk.includes('b')) F(0, 1, X, Z, (a, c) => [a * (X - b), -H, c * (Z - b)], [0, -1, 0]);
    if (b > .004 && !o.nb) { // arestas
      const ed = (A, B, C, D, n, k) => { const I = [[A, 0, 0], [B, 1, 0], [C, 1, .06], [D, 0, .06]].map(([q, u, v]) => this.v(x + q[0], y + q[1], z + q[2], ...n, u + off, v, k)); this.quad(...I); };
      const tX = tx * X, tZ = tz * Z, r = .707; ed([-tX + b, H - b, tZ], [tX - b, H - b, tZ], [tX - b, H, tZ - b], [-tX + b, H, tZ - b], [0, r, r], 1.18); ed([tX - b, H - b, -tZ], [-tX + b, H - b, -tZ], [-tX + b, H, -tZ + b], [tX - b, H, -tZ + b], [0, r, -r], 1.18); ed([tX, H - b, tZ - b], [tX, H - b, -tZ + b], [tX - b, H, -tZ + b], [tX - b, H, tZ - b], [r, r, 0], 1.18); ed([-tX, H - b, -tZ + b], [-tX, H - b, tZ - b], [-tX + b, H, tZ - b], [-tX + b, H, -tZ + b], [-r, r, 0], 1.18);
      for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const a = sx * sz > 0; const P = [[sx * X, -H + b, sz * (Z - b)], [sx * (X - b), -H + b, sz * Z], [sx * (tX - b), H - b, sz * tZ], [sx * tX, H - b, sz * (tZ - b)]]; ed(...(a ? [P[1], P[0], P[3], P[2]] : P), [sx * r, 0, sz * r], 1.1); }
    }
    return this;
  }
  // Superfície de revolução ou loft: anéis [y, raioX, raioZ, dx, dz, k]
  loft(rings, seg = 10, o = {}) {
    const a0 = o.a0 ?? 0, a1 = o.a1 ?? Math.PI * 2, us = this.us * (o.us || 1), full = a1 - a0 > 6.2, base = []; let vv = 0;
    for (let j = 0; j < rings.length; j++) { const q = rings[j], ry = q[2] ?? q[1], pr = rings[Math.max(0, j - 1)], nx = rings[Math.min(rings.length - 1, j + 1)]; if (j) vv += Math.hypot(q[0] - pr[0], q[1] - pr[1]); const dy = nx[0] - pr[0] || 1e-4, sl = -((nx[1] + (nx[2] ?? nx[1])) / 2 - (pr[1] + (pr[2] ?? pr[1])) / 2) / dy; if (o.w) this.bones = o.w(j, q); const row = [];
      for (let i = 0; i <= seg; i++) { const t = a0 + (a1 - a0) * i / seg, c = Math.cos(t), s = Math.sin(t), sq = o.sq ? 1 / Math.pow(Math.pow(Math.abs(c), o.sq) + Math.pow(Math.abs(s), o.sq), 1 / o.sq) : 1, rx = q[1] * sq * (o.warp ? o.warp(t, j) : 1), rz = ry * sq * (o.warp ? o.warp(t, j) : 1); if (o.wa) this.bones = o.wa(t, j, q); let n = [c / Math.max(q[1], .02), sl / Math.max((q[1] + ry) / 2, .02), s / Math.max(ry, .02)]; if (sl > 30 || sl < -30) n = [0, Math.sign(sl), 0]; row.push(this.v(s * 0 + c * rx + (q[3] || 0), q[0], s * rz + (q[4] || 0), ...n, (t - a0) * Math.max(.12, (rings[0][1] + rings[rings.length >> 1][1]) / 2) * us * 1.2, vv * us, (q[5] ?? 1))); }
      base.push(row); }
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < seg; i++) { const a = base[j][i], b = base[j][i + 1], c = base[j + 1][i + 1], d = base[j + 1][i]; if (o.flat) { this.flatQuad(a, b, c, d); } else { this.quad(a, d, c, b); if (o.ds) this.quad(a, b, c, d); } }
    if (o.cap !== false && full) { const cap = (row, q, s) => { const c = this.v(q[3] || 0, q[0], q[4] || 0, 0, s, 0, .5, .5, q[5] ?? 1), R = row.map((id, i) => { const t = a0 + (a1 - a0) * i / seg, sq = o.sq ? 1 / Math.pow(Math.pow(Math.abs(Math.cos(t)), o.sq) + Math.pow(Math.abs(Math.sin(t)), o.sq), 1 / o.sq) : 1; return this.v(Math.cos(t) * q[1] * sq + (q[3] || 0), q[0], Math.sin(t) * (q[2] ?? q[1]) * sq + (q[4] || 0), 0, s, 0, .5 + Math.cos(t) * q[1] * us, .5 + Math.sin(t) * q[1] * us, (q[5] ?? 1)); }); for (let i = 0; i < seg; i++) s > 0 ? this.tri(c, R[i + 1], R[i]) : this.tri(c, R[i], R[i + 1]); }; const a = rings[0], b = rings[rings.length - 1]; if (o.w) this.bones = o.w(0, a); if (a[1] > .012 && o.cap !== 'top') cap(base[0], a, -1); if (o.w) this.bones = o.w(rings.length - 1, b); if (b[1] > .012 && o.cap !== 'bottom') cap(base[base.length - 1], b, 1); }
    return this;
  }
  flatQuad(a, b, c, d) { const g = i => [this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]], A = g(a), C = g(c), D = g(d), e1 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], e2 = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], B = g(b), e3 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]]; let n = [e2[1] * e3[2] - e2[2] * e3[1], e2[2] * e3[0] - e2[0] * e3[2], e2[0] * e3[1] - e2[1] * e3[0]]; if (Math.hypot(...n) < 1e-7) n = [e2[1] * e1[2] - e2[2] * e1[1], e2[2] * e1[0] - e2[0] * e1[2], e2[0] * e1[1] - e2[1] * e1[0]]; const l = Math.hypot(...n) || 1; const I = [a, d, c, b].map(i => { const k = this.p.length / 3; this.p.push(...g(i)); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.u.push(this.u[i * 2], this.u[i * 2 + 1]); this.c.push(this.c[i * 3], this.c[i * 3 + 1], this.c[i * 3 + 2]); this.a.push(this.a[i * 3], this.a[i * 3 + 1], this.a[i * 3 + 2]); if (this.sk) this.sk.push(this.sk[i]); return k; }); this.i.push(I[0], I[1], I[2], I[0], I[2], I[3]); }
  cyl(x, y0, z, r, y1, r2 = r, seg = 10, o = {}) { const b = Math.min(o.b ?? .03, r * .4, Math.abs(y1 - y0) * .3); return this.at(x, 0, z, 0, 0, 0, () => this.loft([[y0, r - b, r - b, 0, 0, .74], [y0 + b, r, r, 0, 0, .8], [y1 - b, r2, r2, 0, 0, 1.05], [y1, Math.max(.001, r2 - b), Math.max(.001, r2 - b), 0, 0, 1.25]], seg, o)); }
  // Tubo ao longo de pontos
  tube(P, r, seg = 6, o = {}) { const up = new T.Vector3(0, 1, 0), d = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(); let prev = null, l = 0; for (let i = 0; i < P.length; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[Math.min(P.length - 1, i + 1)]; d.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]).normalize(); a.crossVectors(Math.abs(d.y) > .95 ? new T.Vector3(1, 0, 0) : up, d).normalize(); b.crossVectors(d, a); const R = typeof r === 'function' ? r(i / (P.length - 1)) : r; if (i) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); if (o.w) this.bones = o.w(i / (P.length - 1)); const row = []; for (let k = 0; k <= seg; k++) { const t = k / seg * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), n = [a.x * c + b.x * s, a.y * c + b.y * s, a.z * c + b.z * s]; row.push(this.v(P[i][0] + n[0] * R, P[i][1] + n[1] * R, P[i][2] + n[2] * R, ...n, k / seg, l * this.us, o.k ? o.k(i / (P.length - 1)) : .86 + .2 * n[1])); } if (prev) for (let k = 0; k < seg; k++) this.quad(prev[k], prev[k + 1], row[k + 1], row[k]); prev = row; } return this; }
  // Pedra facetada suave: icosfera deformada e achatada
  blob(x, y, z, rx, ry, rz, seed = 1, rough = .2, det = 1, o = {}) { const g = new T.IcosahedronGeometry(1, det), P = g.attributes.position; const key = new Map(), idx = []; const nrm = []; const nz = (a, b, c) => { const s = Math.sin(a * 2.1 + seed * 3.7) * Math.cos(b * 2.7 + seed * 1.3) + Math.sin(c * 2.3 + seed * 5.1 + a) * .7; return 1 + s * rough; }; const Q = []; for (let i = 0; i < P.count; i++) { let a = P.getX(i), b = P.getY(i), c = P.getZ(i); const k = nz(a, b, c), fl = o.flat0 !== undefined ? Math.max(b * k, o.flat0) : b * k; Q.push([x + a * k * rx, y + fl * ry, z + c * k * rz, a, b, c]); }
    for (let i = 0; i < Q.length; i += 3) { const [A, B, C] = [Q[i], Q[i + 1], Q[i + 2]], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], fn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...fn) || 1; const s = o.smooth ?? .45; const I = [A, B, C].map(q => { const n = [q[3] / rx * s + fn[0] / l * (1 - s), q[4] / ry * s + fn[1] / l * (1 - s), q[5] / rz * s + fn[2] / l * (1 - s)], ax = Math.abs(fn[0]), ay = Math.abs(fn[1]), az = Math.abs(fn[2]); const uv = ay > ax && ay > az ? [q[0], q[2]] : ax > az ? [q[2], q[1]] : [q[0], q[1]]; return this.v(q[0], q[1], q[2], ...n, uv[0] * this.us, uv[1] * this.us, .72 + .4 * (q[4] * .5 + .5)); }); this.tri(...I); } g.dispose(); return this; }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('aux', new T.Float32BufferAttribute(this.a, 3)); if (this.sk) { const n = this.p.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const b = this.sk[i]; for (let k = 0; k < b.length; k += 2) { si[i * 4 + k / 2] = b[k]; sw[i * 4 + k / 2] = b[k + 1]; } } g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); } g.setIndex(this.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
}
export { L, T };
