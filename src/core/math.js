// Matemática compartilhada entre simulação, IA e renderização. Sem dependências.
export const PI = Math.PI, TAU = Math.PI * 2, DEG = Math.PI / 180;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => clamp01((v - a) / (b - a));
export const smooth = t => { t = clamp01(t); return t * t * (3 - 2 * t); };
export const smoothstep = (a, b, v) => smooth((v - a) / (b - a));
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const wrapAngle = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
export const angleDiff = (from, to) => wrapAngle(to - from);
export const dampAngle = (a, b, k, dt) => a + angleDiff(a, b) * (1 - Math.exp(-k * dt));
export const dist2 = (ax, az, bx, bz) => Math.hypot(bx - ax, bz - az);
export const dist3 = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
export const distXZ = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
export const sqXZ = (a, b) => { const x = b.x - a.x, z = b.z - a.z; return x * x + z * z; };

// Convenção: yaw 0 olha para -Z; yaw positivo gira para a esquerda (igual à three.js).
export const yawTo = (dx, dz) => Math.atan2(-dx, -dz);
export const fwdX = yaw => -Math.sin(yaw);
export const fwdZ = yaw => -Math.cos(yaw);
export const rightX = yaw => Math.cos(yaw);
export const rightZ = yaw => -Math.sin(yaw);
export function dirFrom(yaw, pitch, out = {}) {
  const c = Math.cos(pitch);
  out.x = -Math.sin(yaw) * c; out.y = Math.sin(pitch); out.z = -Math.cos(yaw) * c;
  return out;
}
export const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
export const copy3 = (o, a) => { o.x = a.x; o.y = a.y; o.z = a.z; return o; };

// Gerador determinístico (mulberry32) com utilidades.
export class RNG {
  constructor(seed = 1) { this.s = seed >>> 0; }
  next() {
    let t = (this.s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  chance(p) { return this.next() < p; }
  gauss(m = 0, s = 1) {
    let u = 0, v = 0;
    while (u === 0) u = this.next();
    while (v === 0) v = this.next();
    return m + s * Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
  }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
}

export function hash2(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise2(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
export function fbm(x, y, oct = 4, s = 0) {
  let a = 0.5, f = 1, r = 0;
  for (let i = 0; i < oct; i++) { r += a * noise2(x * f, y * f, s + i * 17); a *= 0.5; f *= 2.03; }
  return r;
}

// Distância de ponto a segmento em XZ; devolve também o parâmetro t.
export function segDist(px, pz, ax, az, bx, bz, out) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? clamp01(((px - ax) * dx + (pz - az) * dz) / l2) : 0;
  const d = Math.hypot(px - ax - dx * t, pz - az - dz * t);
  if (out) { out.t = t; out.d = d; }
  return d;
}

// Polilinha com comprimento acumulado — usada em rotas, trilhos e tirolesas.
export class Path {
  constructor(pts) {
    this.pts = pts; this.acc = [0];
    for (let i = 1; i < pts.length; i++) this.acc.push(this.acc[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, (pts[i].y || 0) - (pts[i - 1].y || 0), pts[i].z - pts[i - 1].z));
    this.length = this.acc[this.acc.length - 1];
  }
  at(d, out = {}) {
    d = clamp(d, 0, this.length);
    let lo = 0, hi = this.acc.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.acc[m] <= d) lo = m; else hi = m; }
    const a = this.pts[lo], b = this.pts[hi] || a, l = this.acc[hi] - this.acc[lo] || 1, t = (d - this.acc[lo]) / l;
    out.x = lerp(a.x, b.x, t); out.y = lerp(a.y || 0, b.y || 0, t); out.z = lerp(a.z, b.z, t);
    const il = 1 / (Math.hypot(b.x - a.x, b.z - a.z) || 1);
    out.dx = (b.x - a.x) * il; out.dz = (b.z - a.z) * il; out.i = lo;
    return out;
  }
  // Projeta um ponto na polilinha: devolve {d: distância ao longo, off: distância lateral, y}.
  project(x, z, out = {}) {
    let best = 1e9; const tmp = {};
    for (let i = 1; i < this.pts.length; i++) {
      const a = this.pts[i - 1], b = this.pts[i];
      const d = segDist(x, z, a.x, a.z, b.x, b.z, tmp);
      if (d < best) { best = d; out.d = this.acc[i - 1] + tmp.t * (this.acc[i] - this.acc[i - 1]); out.off = d; out.y = lerp(a.y || 0, b.y || 0, tmp.t); }
    }
    return out;
  }
}
// Suaviza cantos de uma polilinha (Chaikin).
export function chaikin(pts, it = 2) {
  for (let k = 0; k < it; k++) {
    const o = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      o.push({ x: lerp(a.x, b.x, .25), y: lerp(a.y || 0, b.y || 0, .25), z: lerp(a.z, b.z, .25) }, { x: lerp(a.x, b.x, .75), y: lerp(a.y || 0, b.y || 0, .75), z: lerp(a.z, b.z, .75) });
    }
    o.push(pts[pts.length - 1]); pts = o;
  }
  return pts;
}
export const fmtTime = s => { s = Math.max(0, Math.floor(s)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
export const fmtNum = n => { n = Math.round(n); return n >= 10000 ? (n / 1000).toFixed(1).replace('.', ',') + 'k' : n.toLocaleString('pt-BR'); };
