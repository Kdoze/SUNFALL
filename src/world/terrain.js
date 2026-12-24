// Terreno: campo de alturas espelhado em X (justiça competitiva) com cânion, cidade, dunas e pântano.
import { clamp, clamp01, lerp, smoothstep, fbm, noise2, segDist, chaikin, Path } from '../core/math.js';

export const WORLD = 800, HALF = 400, CELL = 2.5, GN = WORLD / CELL + 1;
export const WATER_Y = -0.55;

// Eixos das rotas para o lado +X; o outro lado é o reflexo exato.
const HALF_LANES = {
  top: [[292, 5, -36], [270, 4.2, -62], [256, 4, -88], [250, 0, -116], [240, 0, -152], [214, 0, -190], [178, 0, -206], [130, 0, -207], [84, 0, -204], [40, 0, -206], [0, 0, -206]],
  mid: [[292, 5, 0], [262, 4.2, 0], [236, 4, 0], [212, 0, 0], [150, 0, 0], [70, 0, 0], [0, 0, 0]],
  bot: [[292, 5, 36], [270, 4.2, 62], [256, 4, 88], [250, 0, 116], [242, 0, 152], [218, 0, 188], [182, 0, 204], [134, 0, 199], [86, 0, 206], [40, 0, 202], [0, 0, 203]],
};
export const LANES = ['top', 'mid', 'bot'];
export const LANE_NAMES = { top: 'Cânion dos Condenados', mid: 'Distrito do Meio-Dia', bot: 'Pântano de Vidro' };
export const LANE_SHORT = { top: 'cânion', mid: 'meio', bot: 'pântano' };

// Caminho completo do time 0 (oeste, -X) até o time 1 (leste, +X).
export function buildLanePaths() {
  const out = {};
  for (const l of LANES) {
    const h = HALF_LANES[l].map(p => ({ x: p[0], y: p[1], z: p[2] }));
    const west = h.map(p => ({ x: -p.x, y: p.y, z: p.z }));
    const pts = west.concat(h.slice(0, -1).reverse());
    out[l] = new Path(chaikin(pts, 2));
  }
  return out;
}
// Ramal ferroviário: da estação central, por x=±62, até a rota superior/inferior.
export const RAIL_X = 62;
export function buildRailPath(lane, dir) {
  // dir = +1 avança para o leste (time 0 ataca), -1 para o oeste.
  const pts = [{ x: 0, y: 0, z: 0 }];
  if (lane === 'mid') {
    pts.push({ x: 60, y: 0, z: 0 }, { x: 150, y: 0, z: 0 }, { x: 212, y: 0, z: 0 }, { x: 236, y: 4, z: 0 }, { x: 266, y: 4.2, z: 0 });
  } else {
    const s = lane === 'top' ? -1 : 1, H = HALF_LANES[lane];
    pts.push({ x: 40, y: 0, z: 0 }, { x: 56, y: 0, z: s * 4 }, { x: RAIL_X, y: 0, z: s * 20 }, { x: RAIL_X, y: 0, z: s * 100 }, { x: RAIL_X, y: 0, z: s * 180 }, { x: 72, y: 0, z: s * 200 });
    for (const x of [84, 130, 178, 214, 240, 250, 256, 270]) { const p = H.find(q => Math.abs(q[0] - x) < 9); if (p) pts.push({ x: p[0], y: p[1], z: p[2] }); }
  }
  for (const p of pts) p.x *= dir;
  return new Path(chaikin(pts, 2));
}

const polyDist = (px, pz, pts, out) => {
  let best = 1e9; const t = {};
  for (let i = 1; i < pts.length; i++) {
    const d = segDist(px, pz, pts[i - 1][0], pts[i - 1][2], pts[i][0], pts[i][2], t);
    if (d < best) { best = d; if (out) out.y = lerp(pts[i - 1][1], pts[i][1], t.t); }
  }
  return best;
};
// Máscara de caixa com borda suave: 1 dentro, 0 fora após `f` metros.
const boxMask = (x, z, cx, cz, hx, hz, f) => {
  const dx = Math.max(0, Math.abs(x - cx) - hx), dz = Math.max(0, Math.abs(z - cz) - hz);
  return 1 - smoothstep(0, f, Math.hypot(dx, dz));
};
const discMask = (x, z, cx, cz, r, f) => 1 - smoothstep(r, r + f, Math.hypot(x - cx, z - cz));

// Platôs do cânion [cx, cz, hx, hz, altura]
export const MESAS = [
  [88, -243, 34, 17, 10], [186, -243, 24, 16, 10], [10, -245, 14, 15, 10],
  [92, -170, 17, 10, 10], [156, -168, 22, 12, 10], [215, -156, 6, 10, 8],
  [0, -163, 16, 7, 10],
  // Afloramentos baixos da mata seca (região neutra norte)
  [112, -96, 7, 6, 5], [152, -134, 9, 5, 5], [196, -102, 6, 9, 6], [82, -108, 5, 7, 5], [222, -72, 6, 5, 6],
];
// Rampas/estradas elevadas [x0,y0,z0, x1,y1,z1, meia-largura]
export const RAMPS = [
  [128, 0, -224, 112, 10, -240, 3.2], [160, 0, -226, 172, 10, -240, 3.2],
  [118, 0, -186, 104, 10, -172, 3], [184, 0, -178, 170, 10, -170, 3],
  [22, 0, -214, 14, 10, -236, 3], [18, 0, -146, 8, 10, -158, 2.6],
  [104, 0, -106, 110, 5, -98, 2.4], [140, 0, -140, 148, 5, -135, 2.4],
];

export class Terrain {
  constructor() {
    this.h = new Float32Array(GN * GN);
    this.splat = new Float32Array(GN * GN * 4); // areia, rocha, vegetação, pavimento
    this.maxCoarse = new Float32Array(40 * 40).fill(-99);
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) {
      const x = -HALF + i * CELL, z = -HALF + j * CELL;
      this.h[j * GN + i] = this.eval(x, z);
    }
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) {
      const k = j * GN + i, x = -HALF + i * CELL, z = -HALF + j * CELL;
      this.paint(k, i, j, x, z);
      for (let a = -1; a <= 0; a++) for (let b = -1; b <= 0; b++) {
        const ci = clamp(Math.floor((x + HALF + a * .1) / 20), 0, 39), cj = clamp(Math.floor((z + HALF + b * .1) / 20), 0, 39);
        this.maxCoarse[cj * 40 + ci] = Math.max(this.maxCoarse[cj * 40 + ci], this.h[k]);
      }
    }
  }
  eval(wx, z) {
    const x = Math.abs(wx), az = Math.abs(z);
    let h = 0;
    // Relevo por região
    const north = smoothstep(-54, -72, z), south = smoothstep(54, 74, z);
    const canyon = smoothstep(-146, -156, z), swamp = smoothstep(148, 162, z);
    h += north * (1 - canyon) * (fbm(x * .03, z * .03, 3, 5) * 2.2);
    h += south * (1 - swamp) * (Math.sin(x * .075 + z * .04 + fbm(x * .02, z * .02, 2, 9) * 3) * 1.25 + 0.7 + fbm(x * .05, z * .05, 2, 7) * .8);
    h += canyon * fbm(x * .05, z * .05, 2, 3) * .7;
    // Pântano: planície alagada com canais sinuosos
    if (swamp > 0) {
      let s = 0.25 + fbm(x * .04, z * .04, 3, 21) * 1.0;
      const ch = Math.abs(z - (228 + Math.sin(x * .045) * 13)), ch2 = Math.abs(z - (176 + Math.sin(x * .05 + 2) * 9));
      s -= (1 - smoothstep(4, 12, ch)) * 1.7 + (1 - smoothstep(3, 9, ch2)) * 1.5;
      s -= discMask(x, z, 60, 236, 10, 8) * 1.1 + discMask(x, z, 158, 232, 12, 8) * 1.0;
      h = lerp(h, s, swamp);
    }
    // Platôs com paredões estratificados
    for (const m of MESAS) {
      const w = fbm(x * .11, z * .11, 2, 31) * 3.2;
      const k = boxMask(x + w * .6, z + w, m[0], m[1], m[2], m[3], 4.2);
      if (k > 0) h = lerp(h, Math.max(h, m[4] + fbm(x * .06, z * .06, 2, 8) * .5), k);
    }
    // Arenas de chefes
    let pit = discMask(x, z, 0, -106, 23, 9); if (pit) h = lerp(h, -3.5, pit);
    pit = discMask(x, z, 0, 107, 25, 10); if (pit) h = lerp(h, -3 + fbm(x * .1, z * .1, 2, 4) * .3, pit);
    // Desfiladeiro (Passagem dos Mortos) e sua subida para a mata seca
    if (z < -108) {
      const cx = 36 + Math.sin(z * .06) * 2, half = 6.5;
      const k = 1 - smoothstep(half, half + 3.2, Math.abs(x - cx));
      if (k > 0) { const fl = z < -150 ? -11 : lerp(-11, 0, smoothstep(-150, -110, z)); h = lerp(h, Math.min(h, fl), k * (1 - smoothstep(-256, -266, z))); }
      const t = boxMask(x, z, 14, -185, 24, 3.4, 2.6); if (t > 0) h = lerp(h, Math.min(h, -11), t);
    }
    // Cidade: plataforma nivelada
    const town = (1 - smoothstep(50, 62, az)) * (1 - smoothstep(208, 222, x));
    h = lerp(h, 0, town);
    // Base elevada
    const base = boxMask(x, z, 308, 0, 71, 88, 7);
    if (base > 0) h = lerp(h, 4, base);
    const dais = discMask(x, z, 350, 0, 13, 5); if (dais > 0) h = lerp(h, 6, dais);
    // Montanhas de contorno
    const edge = Math.max(
      smoothstep(258, 296, -z), smoothstep(256, 292, z), smoothstep(372, 392, x),
      smoothstep(262, 286, x) * smoothstep(96, 112, az),
      smoothstep(300, 330, x) * smoothstep(88, 104, az));
    if (edge > 0) { const n = fbm(x * .018, z * .018, 4, 40); h = lerp(h, 26 + n * 30 + Math.abs(noise2(x * .05, z * .05, 6)) * 14, edge); }
    // Estradas das rotas e ramal ferroviário nivelam o terreno
    const o = {};
    for (const l of LANES) {
      const d = polyDist(x, z, HALF_LANES[l], o);
      const w = l === 'mid' ? 9 : 10.5;
      const k = 1 - smoothstep(w, w + 5, d);
      if (k > 0 && !(l === 'top' && Math.abs(x - 36) < 11)) h = lerp(h, o.y, k);
    }
    if (az < 206 && az > 8) { const k = 1 - smoothstep(3.6, 7.5, Math.abs(x - RAIL_X)); if (k > 0) h = lerp(h, 0, k); }
    // Rampas para os platôs
    const t = {};
    for (const r of RAMPS) {
      const d = segDist(x, z, r[0], r[2], r[3], r[5], t), k = 1 - smoothstep(r[6], r[6] + 2.2, d);
      if (k > 0) h = lerp(h, lerp(r[1], r[4], t.t), k);
    }
    // Túnel dos Contrabandistas sob a cidade
    if (az < 82) {
      const k = 1 - smoothstep(3.1, 5.2, Math.abs(x - 36));
      if (k > 0) { const fl = az < 60 ? -5.2 : lerp(-5.2, 0, smoothstep(60, 80, az)); h = lerp(h, Math.min(h, fl), k); }
    }
    return h;
  }
  paint(k, i, j, x, z) {
    const h = this.h, ax = Math.abs(x);
    const hx = h[j * GN + Math.min(GN - 1, i + 1)] - h[j * GN + Math.max(0, i - 1)], hz = h[Math.min(GN - 1, j + 1) * GN + i] - h[Math.max(0, j - 1) * GN + i];
    const slope = Math.hypot(hx, hz) / (CELL * 2);
    const n = fbm(x * .05, z * .05, 3, 77);
    let rock = smoothstep(.55, 1.0, slope + n * .15), road = 0, veg = 0;
    const o = {};
    for (const l of LANES) { const d = polyDist(ax, z, HALF_LANES[l], o); road = Math.max(road, (1 - smoothstep(l === 'mid' ? 8 : 5, l === 'mid' ? 12 : 10, d + n * 3)) * (l === 'mid' ? .9 : .75)); }
    if (Math.abs(z) < 60 && ax < 212) road = Math.max(road, .55 + n * .5);
    const base = boxMask(ax, z, 306, 0, 62, 80, 8); road = Math.max(road, base);
    if (z > 140) veg = smoothstep(144, 168, z) * clamp01(.75 + n * .9);
    if (z > 60 && z <= 150) veg = Math.max(veg, clamp01(n * 1.5 - .1) * .5);
    if (z < -60) veg = Math.max(veg, clamp01(n * 1.6 - .25) * .45);
    road *= 1 - rock; veg *= (1 - rock) * (1 - road);
    const s = this.splat, q = k * 4;
    s[q] = Math.max(0, 1 - rock - road - veg); s[q + 1] = rock; s[q + 2] = veg; s[q + 3] = road;
  }
  height(x, z) {
    const fx = clamp((x + HALF) / CELL, 0, GN - 1.001), fz = clamp((z + HALF) / CELL, 0, GN - 1.001);
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * GN + i, h = this.h;
    // Mesma diagonal usada na malha renderizada.
    if (u + v <= 1) return h[k] + (h[k + 1] - h[k]) * u + (h[k + GN] - h[k]) * v;
    const d = h[k + GN + 1];
    return d + (h[k + GN] - d) * (1 - u) + (h[k + 1] - d) * (1 - v);
  }
  normal(x, z, o = {}) {
    const e = .8, hx = this.height(x + e, z) - this.height(x - e, z), hz = this.height(x, z + e) - this.height(x, z - e);
    const l = Math.hypot(hx, 2 * e, hz); o.x = -hx / l; o.y = 2 * e / l; o.z = -hz / l; return o;
  }
  // Marcha o raio contra o campo de alturas; devolve t ou -1.
  raycast(ox, oy, oz, dx, dy, dz, max) {
    let t = 0, prev = 0; const step = 1.2;
    while (t <= max) {
      const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t;
      if (x < -HALF || x > HALF || z < -HALF || z > HALF) return -1;
      const cm = this.maxCoarse[clamp(((z + HALF) / 20) | 0, 0, 39) * 40 + clamp(((x + HALF) / 20) | 0, 0, 39)];
      if (y < cm + .5 && y < this.height(x, z)) {
        let a = prev, b = t;
        for (let k = 0; k < 8; k++) { const m = (a + b) / 2; if (oy + dy * m < this.height(ox + dx * m, oz + dz * m)) b = m; else a = m; }
        return b;
      }
      if (t >= max) break;
      prev = t; t = Math.min(max, t + (y > cm + 8 ? 5 : step));
    }
    return -1;
  }
}
