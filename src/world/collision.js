// Colisores estáticos (caixas rotacionadas, rampas, cilindros) em grade espacial + colisores dinâmicos.
import { clamp } from '../core/math.js';
import { HALF } from './terrain.js';

export const BOX = 0, RAMP = 1, CYL = 2;
const GS = 8, GW = (HALF * 2) / GS;

export class Colliders {
  constructor(terrain) {
    this.terrain = terrain; this.list = []; this.dyn = []; this.cells = null; this.stamp = 0;
  }
  // Caixa: centro (x,z), meia-extensão (hx,hz), base y0, topo y1, rotação yaw.
  box(x, z, hx, hz, y0, y1, yaw = 0, extra) {
    const q = Math.round(yaw / (Math.PI / 2));
    if (Math.abs(yaw - q * Math.PI / 2) < 1e-4) { if (q & 1) [hx, hz] = [hz, hx]; yaw = 0; }
    return this.add({ type: BOX, x, z, hx, hz, y0, y1, c: Math.cos(yaw), s: Math.sin(yaw), yaw, r: Math.hypot(hx, hz), ...extra });
  }
  // Rampa: superfície sobe de r0 (lado local -Z) até r1 (lado local +Z).
  ramp(x, z, hx, hz, y0, r0, r1, yaw = 0, extra) {
    return this.add({ type: RAMP, x, z, hx, hz, y0, y1: Math.max(r0, r1), r0, r1, c: Math.cos(yaw), s: Math.sin(yaw), yaw, r: Math.hypot(hx, hz), ...extra });
  }
  cyl(x, z, r, y0, y1, extra) { return this.add({ type: CYL, x, z, r, hx: r, hz: r, y0, y1, c: 1, s: 0, yaw: 0, ...extra }); }
  add(c) { c.id = this.list.length; c.off = false; this.list.push(c); return c; }
  build() {
    const tmp = Array.from({ length: GW * GW }, () => []);
    for (const c of this.list) {
      const i0 = this.ci(c.x - c.r), i1 = this.ci(c.x + c.r), j0 = this.ci(c.z - c.r), j1 = this.ci(c.z + c.r);
      const ex = c.type === CYL ? c.r : Math.abs(c.c) * c.hx + Math.abs(c.s) * c.hz, ez = c.type === CYL ? c.r : Math.abs(c.s) * c.hx + Math.abs(c.c) * c.hz;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x0 = i * GS - HALF, z0 = j * GS - HALF;
        if (c.x + ex < x0 - .6 || c.x - ex > x0 + GS + .6 || c.z + ez < z0 - .6 || c.z - ez > z0 + GS + .6) continue;
        tmp[j * GW + i].push(c);
      }
    }
    this.cells = tmp; for (const c of this.list) c.st = 0;
  }
  ci(v) { return clamp(Math.floor((v + HALF) / GS), 0, GW - 1); }
  // Altura da superfície do colisor sobre o ponto (com margem m), ou -Infinity fora dele.
  surf(c, x, z, m = 0) {
    const px = x - c.x, pz = z - c.z;
    if (c.type === CYL) return px * px + pz * pz <= (c.r + m) * (c.r + m) ? c.y1 : -Infinity;
    const lx = px * c.c - pz * c.s, lz = px * c.s + pz * c.c;
    if (lx < -c.hx - m || lx > c.hx + m || lz < -c.hz - m || lz > c.hz + m) return -Infinity;
    if (c.type === BOX) return c.y1;
    return c.r0 + (c.r1 - c.r0) * clamp((lz + c.hz) / (2 * c.hz), 0, 1);
  }
  // Superfície mais alta pisável abaixo de y+step. Escreve resultado em out.
  ground(x, z, y, step, m, out) {
    let h = this.terrain.height(x, z), col = null;
    const cell = this.cells[this.ci(z) * GW + this.ci(x)];
    for (let i = 0; i < cell.length; i++) {
      const c = cell[i]; if (c.off || c.y0 > y + step) continue;
      const s = this.surf(c, x, z, c.type === RAMP ? 0 : m); if (s <= y + step && s > h) { h = s; col = c; }
    }
    for (let i = 0; i < this.dyn.length; i++) {
      const c = this.dyn[i]; if (c.off || c.y0 > y + step || c.noStand) continue;
      const s = this.surf(c, x, z, m); if (s <= y + step && s > h) { h = s; col = c; }
    }
    out.h = h; out.col = col; return h;
  }
  ceiling(x, z, y) {
    let h = Infinity; const cell = this.cells[this.ci(z) * GW + this.ci(x)];
    for (const c of cell) if (!c.off && c.y0 > y && c.y0 < h && this.surf(c, x, z, .1) > -Infinity) h = c.y0;
    for (const c of this.dyn) if (!c.off && c.y0 > y && c.y0 < h && this.surf(c, x, z, .1) > -Infinity) h = c.y0;
    return h;
  }
  // Empurra um cilindro vertical para fora dos colisores. Devolve nº de contatos; normal do último em out.
  resolve(p, r, y0, y1, out, team = -1) {
    let hits = 0; out.nx = 0; out.nz = 0; out.col = null;
    for (let pass = 0; pass < 2; pass++) {
      let moved = false;
      const i0 = this.ci(p.x - r), i1 = this.ci(p.x + r), j0 = this.ci(p.z - r), j1 = this.ci(p.z + r), st = ++this.stamp;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const cell = this.cells[j * GW + i];
        for (let k = 0; k < cell.length; k++) { const c = cell[k]; if (c.st === st || c.off) continue; c.st = st; if (this.push(c, p, r, y0, y1, out)) { hits++; moved = true; } }
      }
      for (const c of this.dyn) { if (c.off || (c.passTeam !== undefined && c.passTeam === team)) continue; if (this.push(c, p, r, y0, y1, out)) { hits++; moved = true; } }
      if (!moved) break;
    }
    return hits;
  }
  push(c, p, r, y0, y1, out) {
    if (c.y0 >= y1 || c.y1 <= y0) return false;
    const px = p.x - c.x, pz = p.z - c.z;
    if (c.type === CYL) {
      const d = Math.hypot(px, pz), R = c.r + r; if (d >= R) return false;
      const nx = d > 1e-4 ? px / d : 1, nz = d > 1e-4 ? pz / d : 0;
      p.x = c.x + nx * R; p.z = c.z + nz * R; out.nx = nx; out.nz = nz; out.col = c; return true;
    }
    const lx = px * c.c - pz * c.s, lz = px * c.s + pz * c.c;
    const qx = clamp(lx, -c.hx, c.hx), qz = clamp(lz, -c.hz, c.hz);
    let dx = lx - qx, dz = lz - qz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) return false;
    if (c.type === RAMP) { const top = c.r0 + (c.r1 - c.r0) * (qz + c.hz) / (2 * c.hz); if (top <= y0 + .12) return false; }
    let nx, nz, pen;
    if (d2 > 1e-8) { const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; pen = r - d; }
    else { // centro dentro da caixa: sai pela face mais próxima
      const a = c.hx - Math.abs(lx), b = c.hz - Math.abs(lz);
      if (a < b) { nx = lx < 0 ? -1 : 1; nz = 0; pen = a + r; } else { nx = 0; nz = lz < 0 ? -1 : 1; pen = b + r; }
    }
    const wx = nx * c.c + nz * c.s, wz = -nx * c.s + nz * c.c;
    p.x += wx * pen; p.z += wz * pen; out.nx = wx; out.nz = wz; out.col = c; return true;
  }
  rayCol(c, ox, oy, oz, dx, dy, dz, best, out) {
    const px = ox - c.x, pz = oz - c.z;
    if (c.type === CYL) {
      const a = dx * dx + dz * dz, b = px * dx + pz * dz, cc = px * px + pz * pz - c.r * c.r;
      let t0 = -Infinity, t1 = Infinity, nx = 0, ny = 0, nz = 0;
      if (a > 1e-9) { const D = b * b - a * cc; if (D < 0) return best; const q = Math.sqrt(D); t0 = (-b - q) / a; t1 = (-b + q) / a; nx = (px + dx * t0) / c.r; nz = (pz + dz * t0) / c.r; } else if (cc > 0) return best;
      if (Math.abs(dy) > 1e-9) { let a0 = (c.y0 - oy) / dy, a1 = (c.y1 - oy) / dy; if (a0 > a1) [a0, a1] = [a1, a0]; if (a0 > t0) { t0 = a0; nx = nz = 0; ny = dy > 0 ? -1 : 1; } if (a1 < t1) t1 = a1; } else if (oy < c.y0 || oy > c.y1) return best;
      if (t0 > t1 || t1 < 0 || t0 < 0 || t0 >= best) return best;
      if (out) { out.nx = nx; out.ny = ny; out.nz = nz; out.col = c; } return t0;
    }
    const lx = px * c.c - pz * c.s, lz = px * c.s + pz * c.c, ex = dx * c.c - dz * c.s, ez = dx * c.s + dz * c.c;
    let t0 = -Infinity, t1 = Infinity, ax = 0, sg = 1;
    if (Math.abs(ex) > 1e-9) { let a = (-c.hx - lx) / ex, b = (c.hx - lx) / ex; if (a > b) [a, b] = [b, a]; if (a > t0) { t0 = a; ax = 0; sg = ex > 0 ? -1 : 1; } if (b < t1) t1 = b; } else if (lx < -c.hx || lx > c.hx) return best;
    if (Math.abs(ez) > 1e-9) { let a = (-c.hz - lz) / ez, b = (c.hz - lz) / ez; if (a > b) [a, b] = [b, a]; if (a > t0) { t0 = a; ax = 2; sg = ez > 0 ? -1 : 1; } if (b < t1) t1 = b; } else if (lz < -c.hz || lz > c.hz) return best;
    if (Math.abs(dy) > 1e-9) { let a = (c.y0 - oy) / dy, b = (c.y1 - oy) / dy; if (a > b) [a, b] = [b, a]; if (a > t0) { t0 = a; ax = 1; sg = dy > 0 ? -1 : 1; } if (b < t1) t1 = b; } else if (oy < c.y0 || oy > c.y1) return best;
    if (c.type === RAMP) {
      const k = (c.r1 - c.r0) / (2 * c.hz), f0 = oy - (c.r0 + k * (lz + c.hz)), fd = dy - k * ez; // f<=0 é o interior
      if (Math.abs(fd) > 1e-9) { const t = -f0 / fd; if (fd < 0) { if (t > t0) { t0 = t; ax = 3; } } else if (t < t1) t1 = t; } else if (f0 > 0) return best;
    }
    if (t0 > t1 || t1 < 0 || t0 < 0 || t0 >= best) return best;
    if (out) {
      out.col = c; let nx = 0, ny = 0, nz = 0;
      if (ax === 0) nx = sg; else if (ax === 2) nz = sg; else if (ax === 1) ny = sg; else { const k = (c.r1 - c.r0) / (2 * c.hz), l = Math.hypot(1, k); ny = 1 / l; nz = -k / l; }
      out.nx = nx * c.c + nz * c.s; out.ny = ny; out.nz = -nx * c.s + nz * c.c;
    }
    return t0;
  }
  // Raio contra o mundo. Devolve distância (ou max) e preenche out {col,nx,ny,nz,terrain}.
  raycast(ox, oy, oz, dx, dy, dz, max, out, team = -1) {
    let best = max; if (out) { out.col = null; out.terrain = false; out.nx = 0; out.ny = 1; out.nz = 0; }
    const st = ++this.stamp;
    let i = Math.floor((ox + HALF) / GS), j = Math.floor((oz + HALF) / GS);
    const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1;
    const tdx = Math.abs(dx) > 1e-9 ? GS / Math.abs(dx) : Infinity, tdz = Math.abs(dz) > 1e-9 ? GS / Math.abs(dz) : Infinity;
    let tx = tdx === Infinity ? Infinity : ((dx > 0 ? (i + 1) * GS - HALF - ox : ox - (i * GS - HALF)) / Math.abs(dx));
    let tz = tdz === Infinity ? Infinity : ((dz > 0 ? (j + 1) * GS - HALF - oz : oz - (j * GS - HALF)) / Math.abs(dz));
    let t = 0;
    while (t < best && i >= 0 && j >= 0 && i < GW && j < GW) {
      const cell = this.cells[j * GW + i];
      for (let k = 0; k < cell.length; k++) { const c = cell[k]; if (c.st === st) continue; c.st = st; if (c.off || c.see) continue; best = this.rayCol(c, ox, oy, oz, dx, dy, dz, best, out); }
      if (tx < tz) { t = tx; tx += tdx; i += si; } else { t = tz; tz += tdz; j += sj; }
    }
    for (const c of this.dyn) { if (c.off || c.see || (c.passTeam !== undefined && c.passTeam === team)) continue; best = this.rayCol(c, ox, oy, oz, dx, dy, dz, best, out); }
    const tt = this.terrain.raycast(ox, oy, oz, dx, dy, dz, best);
    if (tt >= 0 && tt < best) { best = tt; if (out) { out.col = null; out.terrain = true; this.terrain.normal(ox + dx * tt, oz + dz * tt, N); out.nx = N.x; out.ny = N.y; out.nz = N.z; } }
    return best;
  }
  los(ax, ay, az, bx, by, bz, team) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz); if (d < .01) return true;
    return this.raycast(ax, ay, az, dx / d, dy / d, dz / d, d, null, team) >= d - .05;
  }
}
const N = {};
