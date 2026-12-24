// NavMesh em camadas: amostra superfícies pisáveis em células de 1 m, funde em polígonos retangulares
// e liga portais, saltos, quedas, plataformas de lançamento, tirolesas e trilhos aéreos. A* com fila assíncrona.
import { clamp } from '../core/math.js';
import { BOX, RAMP, CYL } from './collision.js';
import { LANES } from './terrain.js';

const X0 = -384, Z0 = -284, W = 768, D = 568, MAXR = 12, STEP = .62, SLOPE = 1.05;
const DX = [1, -1, 0, 0], DZ = [0, 0, 1, -1];

const GR = {};
export class NavMesh {
  constructor(map) {
    this.map = map; this.queue = []; this.stats = { searches: 0, fails: 0 };
    this.sample(); this.merge(); this.connect(); this.links(); this.pack(); this.flood();
  }
  blocked(cell, x, z, y0, y1, r) {
    const col = this.map.col;
    for (let i = 0; i < cell.length; i++) {
      const c = cell[i]; if (c.y0 >= y1 || c.y1 <= y0 || c.mat === 'none' || c.lift) continue;
      const px = x - c.x, pz = z - c.z;
      if (c.type === CYL) { if (px * px + pz * pz < (c.r + r) * (c.r + r)) return true; continue; }
      const lx = px * c.c - pz * c.s, lz = px * c.s + pz * c.c, qx = clamp(lx, -c.hx, c.hx), qz = clamp(lz, -c.hz, c.hz);
      if ((lx - qx) ** 2 + (lz - qz) ** 2 >= r * r) continue;
      if (c.type === RAMP && c.r0 + (c.r1 - c.r0) * (qz + c.hz) / (2 * c.hz) <= y0) continue;
      return true;
    }
    return false;
  }
  sample() {
    const { col, terrain } = this.map, start = new Int32Array(W * D + 1), ys = [], fl = [], tmp = [];
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
      start[j * W + i] = ys.length;
      const x = X0 + i + .5, z = Z0 + j + .5, cell = col.cells[col.ci(z) * 100 + col.ci(x)], th = terrain.height(x, z);
      tmp.length = 0;
      if (th < 22) { const gx = terrain.height(x + .6, z) - terrain.height(x - .6, z), gz = terrain.height(x, z + .6) - terrain.height(x, z - .6); if (Math.hypot(gx, gz) / 1.2 < .98) tmp.push(th, 1); }
      for (let k = 0; k < cell.length; k++) {
        const c = cell[k]; if (c.type === CYL || c.dest || c.see || c.prop || c.mat === 'none' || c.y1 < th - .1) continue;
        if (c.type === BOX && Math.min(c.hx, c.hz) < .5) continue;
        const s = col.surf(c, x, z, 0); if (s > th - .15) tmp.push(s, c.type === RAMP ? 1 : 0);
      }
      if (tmp.length > 2) { const a = []; for (let k = 0; k < tmp.length; k += 2) a.push([tmp[k], tmp[k + 1]]); a.sort((p, q) => p[0] - q[0]); tmp.length = 0; for (const p of a) if (!tmp.length || p[0] - tmp[tmp.length - 2] > .25) tmp.push(p[0], p[1]); else { tmp[tmp.length - 2] = p[0]; tmp[tmp.length - 1] |= p[1]; } }
      for (let k = 0; k < tmp.length; k += 2) { const s = tmp[k]; if (cell.length && this.blocked(cell, x, z, s + .55, s + 1.8, .42)) continue; ys.push(s); fl.push(tmp[k + 1]); }
    }
    start[W * D] = ys.length;
    this.start = start; this.ys = Float32Array.from(ys); this.fl = Uint8Array.from(fl); this.n = ys.length; this.poly = new Int32Array(ys.length).fill(-1);
  }
  // Vizinho caminhável do span s na célula (i,j); -1 se não houver.
  walk(s, i, j) {
    if (i < 0 || j < 0 || i >= W || j >= D) return -1;
    const y = this.ys[s], f = this.fl[s], c = j * W + i; let b = -1, bd = 9;
    for (let k = this.start[c]; k < this.start[c + 1]; k++) { const d = Math.abs(this.ys[k] - y); if (d < bd && (d <= STEP || (f && this.fl[k] && d <= SLOPE))) { bd = d; b = k; } }
    return b;
  }
  merge() {
    const P = this.polys = []; const { start, poly, ys } = this;
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) for (let s = start[j * W + i]; s < start[j * W + i + 1]; s++) {
      if (poly[s] >= 0) continue;
      const rows = [[s]]; let r = rows[0];
      while (r.length < MAXR) { const n = this.walk(r[r.length - 1], i + r.length, j); if (n < 0 || poly[n] >= 0) break; r.push(n); }
      while (rows.length < MAXR) {
        const pr = rows[rows.length - 1], nr = []; let ok = true;
        for (let a = 0; a < r.length; a++) { const n = this.walk(pr[a], i + a, j + rows.length); if (n < 0 || poly[n] >= 0 || (a && this.walk(nr[a - 1], i + a, j + rows.length) !== n)) { ok = false; break; } nr.push(n); }
        if (!ok) break; rows.push(nr);
      }
      const id = P.length; let y = 0, c = 0; for (const q of rows) for (const n of q) { poly[n] = id; y += ys[n]; c++; }
      P.push({ i0: i, j0: j, i1: i + r.length - 1, j1: j + rows.length - 1, x: X0 + i + r.length / 2, z: Z0 + j + rows.length / 2, y: y / c, e: [], comp: -1 });
    }
  }
  connect() {
    const { start, poly, ys, polys, map } = this, portals = new Map(), jumps = new Map(), col = map.col;
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) for (let s = start[j * W + i]; s < start[j * W + i + 1]; s++) {
      const p = poly[s], x = X0 + i + .5, z = Z0 + j + .5, y = ys[s];
      for (let d = 0; d < 4; d++) {
        const n = this.walk(s, i + DX[d], j + DZ[d]);
        if (n >= 0) {
          const q = poly[n]; if (q === p) continue;
          const key = p * 262144 * 4 + q * 4 + d; let e = portals.get(key);
          const ax = x + DX[d] * .5, az = z + DZ[d] * .5;
          if (!e) { e = { to: q, t: 0, x0: ax, z0: az, x1: ax, z1: az, y: (y + ys[n]) / 2, y1: ys[n] }; portals.set(key, e); polys[p].e.push(e); }
          else { e.x0 = Math.min(e.x0, ax); e.x1 = Math.max(e.x1, ax); e.z0 = Math.min(e.z0, az); e.z1 = Math.max(e.z1, az); }
          continue;
        }
        // Quedas e saltos além da borda
        for (let k = 1; k <= 5; k++) {
          const ii = i + DX[d] * k, jj = j + DZ[d] * k; if (ii < 0 || jj < 0 || ii >= W || jj >= D) break;
          const cx = X0 + ii + .5, cz = Z0 + jj + .5, cell = col.cells[col.ci(cz) * 100 + col.ci(cx)];
          if (map.terrain.height(cx, cz) > y + .5 || (cell.length && this.blocked(cell, cx - DX[d] * .5, cz - DZ[d] * .5, y + .3, y + 1.8, .3))) break;
          let hit = -1; const c = jj * W + ii;
          for (let m = start[c + 1] - 1; m >= start[c]; m--) if (ys[m] < y - .5) { hit = m; break; }
          if (cell.length && this.blocked(cell, cx, cz, y + .3, y + 1.8, .3)) break;
          if (hit < 0) continue;
          const dy = y - ys[hit]; if (dy > 14) break; if (col.ground(cx, cz, y + .2, .4, .12, GR) > ys[hit] + .7) continue; // há piso ali: não é uma borda
          if (dy < STEP) break;
          const q = poly[hit]; if (q === p) break;
          const key = p + ':' + q + ':' + ((i + j) >> 2);
          if (!jumps.has(key)) {
            jumps.set(key, 1); const y1 = ys[hit], tx = X0 + ii + .5, tz = Z0 + jj + .5;
            polys[p].e.push({ to: q, t: 2, x0: x, z0: z, x1: tx, z1: tz, y, y1, c: k + 1 + dy * .25 });
            if (dy <= 3.6 && k <= 3) polys[q].e.push({ to: p, t: 1, x0: tx, z0: tz, x1: x, z1: z, y: y1, y1: y, c: k + 2 + dy * 1.6 });
          }
          break;
        }
      }
    }
  }
  links() {
    const m = this.map, add = (a, b, t, c, data) => {
      const p = this.find(a.x, a.y, a.z, 5), q = this.find(b.x, b.y, b.z, 5); if (p < 0 || q < 0) { (this.badLinks ||= []).push([t, a, b, p, q]); return; }
      const A = this.last(p, a), Bq = this.last(q, b);
      this.polys[p].e.push({ to: q, t, x0: A.x, z0: A.z, x1: Bq.x, z1: Bq.z, y: A.y, y1: Bq.y, c, ...data });
    };
    for (const p of m.pads) { p.y ??= m.terrain.height(p.x, p.z); p.y = m.terrain.height(p.x, p.z); add(p, p.to, 3, 5 + Math.hypot(p.to.x - p.x, p.to.z - p.z) * .4, { pad: p }); }
    m.ziplines.forEach((z, k) => {
      z.id = k; z.len = Math.hypot(z.b.x - z.a.x, z.b.y - z.a.y, z.b.z - z.a.z);
      const fa = { x: z.a.x, y: z.a.y - 2.4, z: z.a.z }, fb = { x: z.b.x, y: z.b.y - 2.4, z: z.b.z };
      add(fa, fb, 4, 5 + z.len * .55, { zip: z, rev: 0 }); add(fb, fa, 4, 5 + z.len * .55, { zip: z, rev: 1 });
    });
    this.railStops = {};
    for (const l of LANES) {
      const r = m.skyrails[l], stops = [0, r.length]; 
      for (const s of m.structures) if (s.lane === l) stops.push(r.project(s.x, s.z, {}).d);
      stops.push(r.length / 2 - 34, r.length / 2 + 34); stops.sort((a, b) => a - b); this.railStops[l] = stops;
      const g = stops.map(d => { const q = r.at(d); return { x: q.x, z: q.z, y: Math.max(m.terrain.height(q.x, q.z), q.y - 7.2) }; });
      for (let a = 0; a < stops.length; a++) for (let b = 0; b < stops.length; b++) if (a !== b && Math.abs(stops[a] - stops[b]) > 40) add(g[a], g[b], 5, 9 + Math.abs(stops[a] - stops[b]) * .42, { lane: l, d0: stops[a], d1: stops[b] });
    }
  }
  pack() { const n = this.polys.length; this.g = new Float32Array(n); this.f = new Float32Array(n); this.ex = new Float32Array(n); this.ez = new Float32Array(n); this.from = new Int32Array(n); this.fe = new Array(n); this.mark = new Int32Array(n); this.closed = new Int32Array(n); this.run = 0; this.heap = []; }
  flood() { // componente principal a partir da base
    const s = this.find(-340, 6, 0, 6), q = [s]; this.polys[s].comp = 0; let k = 0;
    while (k < q.length) for (const e of this.polys[q[k++]].e) if (e.t !== 5 && this.polys[e.to].comp < 0) { this.polys[e.to].comp = 0; q.push(e.to); }
    this.reach = q.length;
  }
  find(x, y, z, rad = 3) {
    const ci = Math.floor(x - X0), cj = Math.floor(z - Z0); let best = -1, bd = 1e9;
    for (let r = 0; r <= rad; r++) {
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || i < 0 || j < 0 || i >= W || j >= D) continue;
        const c = j * W + i, h = r ? Math.hypot(X0 + i + .5 - x, Z0 + j + .5 - z) * 1.2 : 0;
        // Piso acima custa mais que piso abaixo; mais de um degrau abaixo é outro andar
        for (let s = this.start[c]; s < this.start[c + 1]; s++) { const dy = this.ys[s] - y, d = h + (dy > 0 ? dy * 2.4 : dy > -1.4 ? -dy : -dy * 3 - 2.8); if (d < bd) { bd = d; best = this.poly[s]; } }
      }
      if (best >= 0 && bd < r * 1.2 + .9) break;
    }
    return best;
  }
  // Ponto pisável mais próximo dentro do polígono.
  last(p, a) {
    const q = this.polys[p], x = clamp(a.x, X0 + q.i0 + .5, X0 + q.i1 + .5), z = clamp(a.z, Z0 + q.j0 + .5, Z0 + q.j1 + .5);
    return { x, z, y: this.heightIn(p, x, z) };
  }
  heightIn(p, x, z) { const c = clamp(Math.floor(z - Z0), 0, D - 1) * W + clamp(Math.floor(x - X0), 0, W - 1); for (let s = this.start[c]; s < this.start[c + 1]; s++) if (this.poly[s] === p) return this.ys[s]; return this.polys[p].y; }
  snap(x, y, z, rad = 6) { const p = this.find(x, y, z, rad); return p < 0 ? null : this.last(p, { x, z }); }
  reachable(x, y, z) { const p = this.find(x, y, z, 2); return p >= 0 && this.polys[p].comp === 0; }

  search(sx, sy, sz, tx, ty, tz, opt = {}) {
    const a = this.find(sx, sy, sz, 5), b = this.find(tx, ty, tz, 6); this.stats.searches++;
    if (a < 0 || b < 0) { this.stats.fails++; return null; }
    const goal = this.last(b, { x: tx, z: tz }), P = this.polys, run = ++this.run, { g, f, ex, ez, from, fe, mark, closed } = this, H = this.heap; H.length = 0;
    const cost = opt.cost, rail = opt.rail, k = .86, maxIt = opt.maxIt || 9000;
    const push = n => { let i = H.length; H.push(n); while (i) { const q = (i - 1) >> 1; if (f[H[q]] <= f[n]) break; H[i] = H[q]; i = q; } H[i] = n; };
    const pop = () => { const r = H[0], n = H.pop(); if (H.length) { let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && f[H[c + 1]] < f[H[c]]) c++; if (f[H[c]] >= f[n]) break; H[i] = H[c]; i = c; } H[i] = n; } return r; };
    const h = (x, z) => Math.hypot(goal.x - x, goal.z - z) * k * (rail ? .5 : 1);
    mark[a] = run; g[a] = 0; ex[a] = sx; ez[a] = sz; from[a] = -1; f[a] = h(sx, sz); push(a);
    let it = 0, best = a, bh = f[a], found = false;
    while (H.length && it++ < maxIt) {
      const c = pop(); if (closed[c] === run) continue; closed[c] = run; if (this.blocked2 && c !== a) { let bl = false; for (const q of this.blocked2) if (Math.abs(P[c].x - q.x) < q.r && Math.abs(P[c].z - q.z) < q.r * .5) bl = true; if (bl) continue; }
      if (c === b) { found = true; break; }
      const cx = ex[c], cz = ez[c], E = P[c].e, hh = f[c] - g[c]; if (hh < bh) { bh = hh; best = c; }
      for (let i = 0; i < E.length; i++) {
        const e = E[i], n = e.to; if (closed[n] === run) continue;
        let px, pz, w;
        if (e.t === 0) {
          if (e.x0 === e.x1) { px = e.x0; const dx = goal.x - cx, t = Math.abs(dx) > .01 ? (px - cx) / dx : 0; pz = clamp(t > 0 && t < 1 ? cz + (goal.z - cz) * t : cz, e.z0, e.z1); }
          else { pz = e.z0; const dz = goal.z - cz, t = Math.abs(dz) > .01 ? (pz - cz) / dz : 0; px = clamp(t > 0 && t < 1 ? cx + (goal.x - cx) * t : cx, e.x0, e.x1); }
          w = Math.hypot(px - cx, pz - cz);
        } else {
          if (e.t === 5 && !(rail && rail(e))) continue; if (e.t === 4 && opt.noZip) continue;
          px = e.x1; pz = e.z1; w = Math.hypot(e.x0 - cx, e.z0 - cz) + e.c;
        }
        if (cost) w *= cost(P[n].x, P[n].z);
        const ng = g[c] + w; if (mark[n] === run && ng >= g[n]) continue;
        mark[n] = run; g[n] = ng; ex[n] = px; ez[n] = pz; from[n] = c; fe[n] = e; f[n] = ng + h(px, pz); push(n);
      }
    }
    let c = found ? b : best; const seq = [];
    while (from[c] >= 0) { seq.push(fe[c]); c = from[c]; }
    seq.reverse();
    // Pontos iniciais nos portais e relaxamento (esticar a corda)
    const pts = [{ x: sx, y: sy, z: sz, t: 0 }];
    for (const e of seq) {
      if (e.t === 0) pts.push({ x: clamp(sx, e.x0, e.x1), z: clamp(sz, e.z0, e.z1), y: e.y1, t: 0, e });
      else pts.push({ x: e.x0, z: e.z0, y: e.y, t: 0, fix: 1 }, { x: e.x1, z: e.z1, y: e.y1, t: e.t, e, fix: 1 });
    }
    if (found) pts.push({ x: goal.x, z: goal.z, y: goal.y, t: 0, fix: 1 }); else { const q = P[best]; pts.push({ x: q.x, z: q.z, y: q.y, t: 0, fix: 1 }); }
    for (let pass = 0; pass < 5; pass++) for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i]; if (p.fix) continue; const e = p.e, A = pts[i - 1], Bp = pts[i + 1];
      if (e.x0 === e.x1) { const dx = Bp.x - A.x; const t = Math.abs(dx) > .01 ? clamp((e.x0 - A.x) / dx, 0, 1) : .5; p.x = e.x0; p.z = clamp(A.z + (Bp.z - A.z) * t, e.z0, e.z1); }
      else { const dz = Bp.z - A.z; const t = Math.abs(dz) > .01 ? clamp((e.z0 - A.z) / dz, 0, 1) : .5; p.z = e.z0; p.x = clamp(A.x + (Bp.x - A.x) * t, e.x0, e.x1); }
    }
    // Remove pontos colineares
    const out = [];
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i]; if (!p.fix && i < pts.length - 1) { const A = out.length ? out[out.length - 1] : pts[0], Bp = pts[i + 1], abx = Bp.x - A.x, abz = Bp.z - A.z, l = Math.hypot(abx, abz) || 1; if (Math.abs((p.x - A.x) * abz - (p.z - A.z) * abx) / l < .12 && Math.abs(p.y - A.y) < 1.2) continue; }
      out.push({ x: p.x, y: p.y, z: p.z, t: p.t, e: p.t ? p.e : null });
    }
    return { pts: out, ok: found, cost: g[found ? b : best], it };
  }
  // Fila assíncrona: cada pedido devolve um ticket; resolvido em update().
  request(req) { req.done = false; req.result = null; this.queue.push(req); return req; }
  update(maxReq = 4) {
    for (let n = 0; n < maxReq && this.queue.length; n++) {
      const r = this.queue.shift(); if (r.cancel) { n--; continue; }
      r.result = this.search(r.sx, r.sy, r.sz, r.tx, r.ty, r.tz, r.opt); r.done = true;
    }
  }
}
