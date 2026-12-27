// Solária: descrição completa do mapa — colisores, peças visuais e pontos de interesse.
// Tudo é construído para o lado +X e espelhado em -X: mesmas distâncias, coberturas e rotas para os dois times.
import { RNG, clamp, noise2, fbm, dist2, Path } from '../core/math.js';
import { Terrain, LANES, buildLanePaths, buildRailPath, RAIL_X, HALF, WATER_Y, MESAS, RAMPS } from './terrain.js';
import { Colliders } from './collision.js';
import { enrich } from './decor.js';

const PI = Math.PI, FH = 4.2;

class Builder {
  constructor(col, map) { this.col = col; this.map = map; this.o = { x: 0, y: 0, z: 0, yaw: 0, m: 1, side: 1 }; }
  // Executa fn no lado leste e depois refletida no oeste.
  mirror(fn) { for (const m of [1, -1]) { const p = this.o; this.o = { x: 0, y: 0, z: 0, yaw: 0, m, side: m > 0 ? 1 : 0 }; fn(m > 0 ? 1 : 0); this.o = p; } }
  at(x, y, z, yaw, fn) {
    const p = this.o, w = this.tr(x, z);
    this.o = { x: w.x, y: p.y + y, z: w.z, yaw: p.yaw + yaw, m: p.m, side: p.side }; fn(); this.o = p;
  }
  tr(x, z) { // local -> mundo (rotação e depois espelho aplicado na raiz)
    const o = this.o, c = Math.cos(o.yaw), s = Math.sin(o.yaw);
    const wx = x * c + z * s, wz = -x * s + z * c;
    return { x: o.x + wx, z: o.z + wz };
  }
  w(x, z, yaw) { const p = this.tr(x, z), o = this.o; return { x: p.x * o.m, z: p.z, yaw: (o.yaw + yaw) * o.m }; }
  box(x, z, hx, hz, y0, y1, mat, opt = {}) {
    const p = this.w(x, z, opt.yaw || 0), oy = this.o.y;
    let c = null;
    if (!opt.ghost) c = this.col.box(p.x, p.z, hx, hz, oy + y0, oy + y1, p.yaw, { mat, see: opt.see, thin: opt.thin });
    if (!opt.hidden) this.map.vis.push({ k: 'box', x: p.x, z: p.z, hx, hz, y0: oy + y0, y1: oy + y1, yaw: p.yaw, mat, tint: opt.tint, side: this.o.side, nb: opt.nb });
    return c;
  }
  // Rampa subindo no sentido local +Z girado por yaw.
  ramp(x, z, hx, hz, r0, r1, mat, opt = {}) {
    const p = this.w(x, z, opt.yaw || 0), oy = this.o.y, base = oy + (opt.base !== undefined ? opt.base : Math.min(r0, r1) - .3);
    if (!opt.ghost) this.col.ramp(p.x, p.z, hx, hz, base, oy + r0, oy + r1, p.yaw, { mat });
    this.map.vis.push({ k: 'ramp', x: p.x, z: p.z, hx, hz, y0: base, r0: oy + r0, r1: oy + r1, yaw: p.yaw, mat, tint: opt.tint, steps: opt.steps, side: this.o.side });
  }
  cyl(x, z, r, y0, y1, mat, opt = {}) {
    const p = this.w(x, z, 0), oy = this.o.y;
    if (!opt.ghost) this.col.cyl(p.x, p.z, r, oy + y0, oy + y1, { mat, see: opt.see });
    if (!opt.hidden) this.map.vis.push({ k: 'cyl', x: p.x, z: p.z, r, r2: opt.r2 ?? r, y0: oy + y0, y1: oy + y1, mat, tint: opt.tint, seg: opt.seg, side: this.o.side });
  }
  prop(t, x, y, z, yaw = 0, s = 1, opt = {}) {
    const p = this.w(x, z, yaw);
    const r = { t, x: p.x, y: this.o.y + y, z: p.z, yaw: p.yaw, s, side: this.o.side, ...opt };
    this.map.props.push(r); return r;
  }
  // Prop com colisor e, opcionalmente, vida (cobertura destrutível).
  solid(t, x, y, z, yaw, s, shape, opt = {}) {
    const pr = this.prop(t, x, y, z, yaw, s, opt), oy = this.o.y + y, p = this.w(x, z, yaw);
    const c = shape.r ? this.col.cyl(p.x, p.z, shape.r, oy, oy + shape.h, { mat: shape.mat || 'wood' }) : this.col.box(p.x, p.z, shape.hx, shape.hz, oy, oy + shape.h, p.yaw, { mat: shape.mat || 'wood' });
    if (opt.hp) { const d = { col: c, prop: pr, hp: opt.hp, maxHp: opt.hp, x: p.x, y: oy + shape.h / 2, z: p.z, h: shape.h, node: opt.node, dead: false, t: 0 }; c.dest = d; pr.dest = d; this.map.destructibles.push(d); }
    return pr;
  }
  // Parede ao longo do eixo X local em z fixo, com aberturas [centro, largura, base, topo].
  wallX(x0, x1, z, y0, y1, ops, th, mat, tint, alongZ) {
    const put = (a, b, c, d) => { if (b - a < .04 || d - c < .04) return; const m = (a + b) / 2, h = (b - a) / 2; if (alongZ) this.box(z, m, th / 2, h, c, d, mat, { tint }); else this.box(m, z, h, th / 2, c, d, mat, { tint }); };
    let cur = x0;
    for (const o of ops.slice().sort((a, b) => a[0] - b[0])) {
      const a = o[0] - o[1] / 2, b = o[0] + o[1] / 2;
      put(cur, a, y0, y1); put(a, b, y0, y0 + o[2]); put(a, b, y0 + o[3], y1);
      const yw = alongZ ? PI / 2 : 0;
      this.prop(o[2] > .3 ? 'winframe' : 'doorframe', alongZ ? z : o[0], y0 + o[2], alongZ ? o[0] : z, yw, 1, { w: o[1], h: o[3] - o[2], tint: o[4], th });
      cur = b;
    }
    put(cur, x1, y0, y1);
  }
  // Laje retangular com um furo opcional [x0,x1,z0,z1].
  slab(x0, x1, z0, z1, y0, y1, hole, mat, tint) {
    const put = (a, b, c, d) => { if (b - a > .05 && d - c > .05) this.box((a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2, y0, y1, mat, { tint }); };
    if (!hole) return put(x0, x1, z0, z1);
    const [a, b, c, d] = hole;
    put(x0, x1, z0, c); put(x0, x1, d, z1); put(x0, a, c, d); put(b, x1, c, d);
  }
  // Edifício explorável: paredes com portas/janelas, pisos, escadas, sacada e telhado acessível.
  building(b) {
    const { x, z, yaw = 0, w, d, floors = 2, mat = 'planks', tint = 0xb5673c, trim = 0x5a3320, name, sign } = b;
    const hw = w / 2, hd = d / 2, th = .3, stairs = b.stairs !== false, top = floors * FH, sx = -hw + th + 1.15;
    this.at(x, b.y || 0, z, yaw, () => {
      const win = (len, skip) => { const n = Math.max(1, Math.floor((len - 2) / 3.6)), o = []; for (let i = 0; i < n; i++) { const c = -len / 2 + (i + .5) * len / n; if (!skip || skip.every(s => Math.abs(c - s[0]) > s[1])) o.push([c, 1.35, 1.05, 2.7, trim]); } return o; };
      this.box(0, 0, hw + .15, hd + .15, -1.5, .06, 'stone', { tint: 0x8a7462 });
      for (let f = 0; f < floors; f++) {
        const y0 = f * FH + .06, y1 = (f + 1) * FH - .24 + (f === floors - 1 ? 0 : 0);
        const front = f === 0 ? [[b.doorX || 0, 2.6, 0, 3.0, trim], ...win(w, [[b.doorX || 0, 2.6]])] : (b.balcony !== false && f === 1 ? [[0, 2.0, 0, 2.8, trim], ...win(w, [[0, 2.2]])] : win(w));
        const back = f === 0 && b.back !== false ? [[hw * .35, 2.2, 0, 2.9, trim]] : win(w, [[-hw, 4]]);
        const right = f === 0 && b.sideDoor ? [[hd * .35, 2.2, 0, 2.9, trim], [-hd * .45, 1.35, 1.05, 2.7, trim]] : win(d, f % 2 ? [[0, 9]] : null);
        const left = win(d, f % 2 === 0 && stairs ? [[0, 9]] : null);
        this.wallX(-hw, hw, hd, y0, y1, front, th, mat, tint);
        this.wallX(-hw, hw, -hd, y0, y1, back, th, mat, tint);
        this.wallX(-hd, hd, hw, y0, y1, right, th, mat, tint, true);
        this.wallX(-hd, hd, -hw, y0, y1, left, th, mat, tint, true);
      }
      const run = 3.2;
      for (let f = 1; f <= floors; f++) {
        const hasStair = stairs, px = f % 2 ? sx : -sx, hole = hasStair ? [px - 1.1, px + 1.1, -run, run] : null;
        const e = f === floors ? .35 : -.05;
        this.slab(-hw - e, hw + e, -hd - e, hd + e, f * FH - .24, f * FH + .06, hole, f === floors ? 'roof' : 'floor', f === floors ? (b.roofTint || 0x6d4030) : 0x9a6a44);
        if (hasStair) { const s = f % 2 ? 1 : -1; this.ramp(px, 0, 1.0, run, (f - 1) * FH + .06, f * FH + .06, 'floor', { yaw: s > 0 ? PI : 0, steps: 14, base: (f - 1) * FH + .06, tint: 0x7c5233 }); }
      }
      // Parapeito; fachada falsa mais alta na frente
      const ph = 1.0, e = .2;
      this.box(0, -hd - e, hw + .35, .12, top, top + ph, mat, { tint }); this.box(hw + e, 0, .12, hd + .1, top, top + ph, mat, { tint }); this.box(-hw - e, 0, .12, hd + .1, top, top + ph, mat, { tint });
      if (b.facade !== false) { this.box(0, hd + e, hw * .62, .14, top, top + 2.3, mat, { tint }); this.box(-hw * .84, hd + e, hw * .18 + .2, .14, top, top + 1.05, mat, { tint }); this.box(hw * .84, hd + e, hw * .18 + .2, .14, top, top + 1.05, mat, { tint }); }
      else this.box(0, hd + e, hw + .35, .12, top, top + ph, mat, { tint });
      if (name) this.prop('sign', 0, top + 1.2, hd + e + .17, 0, 1, { text: name, w: hw * 1.1, h: 1.25, tint: sign || 0x3b2417 });
      if (b.balcony !== false && floors > 1) {
        this.box(0, hd + 1.45, hw, 1.35, FH - .2, FH + .06, 'floor', { tint: 0x8a5a38 });
        this.box(0, hd + 2.72, hw, .07, FH + .06, FH + 1.05, 'wood', { tint: trim, see: true, hidden: true }); this.prop('railing', 0, FH + .06, hd + 2.72, 0, 1, { w: w, tint: trim });
        for (const px of [-hw + .3, -hw * .33, hw * .33, hw - .3]) this.cyl(px, hd + 2.6, .13, 0, FH - .2, 'wood', { ghost: true, tint: trim, seg: 6 });
        this.box(0, hd + 1.45, hw, 1.35, -.4, .16, 'floor', { tint: 0x7a4f31 });
      } else if (floors === 1 && b.porch !== false) {
        this.box(0, hd + 1.2, hw * .8, 1.2, 3.15, 3.3, 'roof', { tint: b.roofTint || 0x6d4030 });
        for (const px of [-hw * .75, hw * .75]) this.cyl(px, hd + 2.2, .12, 0, 3.15, 'wood', { ghost: true, tint: trim, seg: 6 });
      }
      this.prop('lantern', b.doorX ? b.doorX + 1.9 : 1.9, 2.9, hd + .3, 0, 1, { light: true });
      // Mobiliário interno serve de cobertura
      const r = this.map.rng;
      if (b.kind === 'saloon') { this.solid('bar', hw - 2.6, .06, -1, 0, 1, { hx: .5, hz: 2.6, h: 1.15 }); this.solid('table', 0.4, .06, 2.4, .4, 1, { r: .75, h: .85 }); this.solid('table', 1.6, .06, -3.2, 1, 1, { r: .75, h: .85 }); this.solid('piano', hw - 4.4, .06, hd - 1.1, PI, 1, { hx: .85, hz: .4, h: 1.4 }); }
      else if (b.kind === 'bank') { this.solid('counter', 1.4, .06, -1.6, 0, 1, { hx: 2.8, hz: .35, h: 1.2 }); this.solid('vault', hw - 1.5, .06, -hd + 1.3, 0, 1, { hx: 1, hz: .8, h: 2.3, mat: 'metal' }); }
      else if (b.kind === 'lab') { this.solid('tank', 1.5, .06, -hd + 1.8, 0, 1, { r: .8, h: 2.8, mat: 'metal' }); this.solid('tank', 3.9, .06, -hd + 1.8, 0, 1, { r: .8, h: 2.8, mat: 'metal' }); this.solid('counter', 2, .06, 1.2, 0, 1, { hx: 2.2, hz: .4, h: 1.05, mat: 'metal' }); }
      else { this.solid('crate', hw - 1.4, .06, -hd + 1.5, r.range(0, .5), 1.1, { hx: .6, hz: .6, h: 1.2 }, { hp: 180 }); this.solid('table', .8, .06, .4, r.range(0, 2), 1, { r: .75, h: .85 }); }
      if (floors > 1) { this.solid('bed', hw - 1.6, FH + .06, -hd + 2, 0, 1, { hx: .6, hz: 1.1, h: .7 }); this.solid('shelf', -.6, FH + .06, -hd + .55, 0, 1, { hx: 1, hz: .25, h: 2 }); }
    });
    const p = this.w(x, z, 0);
    this.map.buildings.push({ x: p.x, z: p.z, hw: Math.abs(Math.cos(yaw)) > .5 ? hw : hd, hd: Math.abs(Math.cos(yaw)) > .5 ? hd : hw, floors, name: name || '', y: this.o.y + (b.y || 0) });
  }
}

export function buildMap() {
  const terrain = new Terrain(), col = new Colliders(terrain), rng = new RNG(8301);
  const map = {
    terrain, col, rng, vis: [], props: [], destructibles: [], buildings: [], lanes: buildLanePaths(),
    rails: { top: [buildRailPath('top', 1), buildRailPath('top', -1)], mid: [buildRailPath('mid', 1), buildRailPath('mid', -1)], bot: [buildRailPath('bot', 1), buildRailPath('bot', -1)] },
    camps: [], chests: [], pickups: [], merchants: [], beacons: [], pads: [], lifts: [], ziplines: [], bushes: [], mists: [], structures: [], goldRush: [], trails: [], collapses: [], crystals: [],
    spawns: [{ x: -352, y: 6, z: 0 }, { x: 352, y: 6, z: 0 }], fountainR: 15,
    bosses: { colosso: { x: 0, z: -106, r: 23 }, serpente: { x: 0, z: 107, r: 25 } },
    station: { x: 0, z: 0, hx: 20, hz: 9.5 },
  };
  const B = new Builder(col, map), H = (x, z) => terrain.height(x, z);
  town(B, map, H); canyon(B, map, H); jungles(B, map, H); swamp(B, map, H); bases(B, map, H); structures(map, H); harvest(B, map, H); enrich(B, map, H);
  // Transporte aéreo: cabo elevado ao longo de cada rota.
  map.skyrails = {};
  for (const l of LANES) {
    const p = map.lanes[l], pts = [];
    for (let d = 34; d <= p.length - 34; d += 8) { const q = p.at(d); const mid = l === 'mid' && Math.abs(q.x) < 34 ? 3.4 * (1 - Math.max(0, Math.abs(q.x) - 22) / 12) : 0; pts.push({ x: q.x, y: Math.max(q.y, H(q.x, q.z)) + 7.2 + mid, z: q.z }); }
    map.skyrails[l] = new Path(pts);
  }
  scatter(B, map, H);
  // Limites invisíveis do mundo jogável
  for (const s of [-1, 1]) { col.box(s * 384, 0, 2, 300, -30, 90, 0, { mat: 'none', see: true }); col.box(0, s * 284, 400, 2, -30, 90, 0, { mat: 'none', see: true }); }
  col.build(); trails(map); levelRails(map);
  map.zoneAt = zoneAt; map.inBush = (x, z) => { for (const b of map.bushes) if ((x - b.x) ** 2 + (z - b.z) ** 2 < b.r * b.r) return b; return null; };
  map.mistAt = (x, z) => { let k = 0; for (const m of map.mists) k = Math.max(k, clamp((m.r - Math.hypot(x - m.x, z - m.z)) / 6, 0, 1)); return k; };
  map.isWater = (x, z, y) => z > 148 && y < WATER_Y + .1 && H(x, z) < WATER_Y;
  return map;
}

export function zoneAt(x, z) {
  const ax = Math.abs(x), side = x < 0 ? 0 : 1;
  if (ax > 236 && Math.abs(z) < 92) return { id: 'base' + side, name: side ? 'base dos Errantes' : 'base dos Auríferos', lane: null, side };
  if (z < -148) return { id: 'top', name: ax < 50 ? 'ponte do cânion' : 'cânion', lane: 'top', side };
  if (z > 148) return { id: 'bot', name: ax < 40 ? 'aqueduto do pântano' : 'pântano', lane: 'bot', side };
  if (Math.abs(z) < 56) return { id: 'mid', name: ax < 32 ? 'estação central' : ax < 150 ? 'cidade' : 'saída da cidade', lane: 'mid', side };
  if (z < 0) return { id: 'jn', name: ax < 34 ? 'cratera do Colosso' : 'mata seca', lane: null, side };
  return { id: 'js', name: ax < 36 ? 'ninho da Serpente' : 'dunas', lane: null, side };
}

function town(B, map, H) {
  const { col } = map;
  // Estação Central: plataformas, coberturas transitáveis e passarela sobre os trilhos
  for (const s of [-1, 1]) {
    B.box(0, s * 5.4, 20, 2.8, -.5, 1.0, 'stone', { tint: 0x9c8468 });
    for (const e of [-1, 1]) B.ramp(e * 22, s * 5.4, 2.8, 2, 0, 1.0, 'stone', { yaw: -e * PI / 2, tint: 0x9c8468 });
    B.ramp(0, s * 9.6, 4, 1.4, 0, 1.0, 'stone', { yaw: s > 0 ? PI : 0, tint: 0x9c8468, steps: 4 });
    B.box(0, s * 6, 15, 2.7, 5.55, 5.85, 'roof', { tint: 0x2f5a5c });
    for (const px of [-14, -7, 7, 14]) B.cyl(px, s * 7.6, .2, 1, 5.55, 'metal', { tint: 0x2c4a4c, seg: 8 });
    for (const e of [-1, 1]) B.ramp(e * 19.2, s * 7, 1.1, 4.4, 1.0, 5.85, 'floor', { yaw: -e * PI / 2, steps: 16, base: 1, tint: 0x7c5233 });
    B.solid('bench', -4.5, 1, s * 7, 0, 1, { hx: 1.1, hz: .35, h: .9 }, { hp: 120 }); B.solid('bench', 4.5, 1, s * 7, 0, 1, { hx: 1.1, hz: .35, h: .9 }, { hp: 120 });
    B.solid('crate', -10.5, 1, s * 6.6, .3, 1, { hx: .55, hz: .55, h: 1.1 }, { hp: 180 }); B.solid('crate', 10.5, 1, s * 6.6, -.3, 1, { hx: .55, hz: .55, h: 1.1 }, { hp: 180 });
    B.prop('stationclock', 0, 5.55, s * 3.6, s > 0 ? PI : 0, 1);
  }
  B.box(0, 0, 1.6, 3.4, 5.6, 5.85, 'floor', { tint: 0x7c5233 });
  B.prop('sign', 0, 5.95, 8.75, 0, 1, { text: 'ESTAÇÃO SOLÁRIA', w: 9, h: 1.2, tint: 0x2a3f40 }); B.prop('sign', 0, 5.95, -8.75, PI, 1, { text: 'ESTAÇÃO SOLÁRIA', w: 9, h: 1.2, tint: 0x2a3f40 });
  // Torre do relógio (norte) — escadas internas até o mirante
  B.building({ x: 0, z: -38, w: 13, d: 13, floors: 3, mat: 'brick', tint: 0xa65a3e, trim: 0xd1a045, name: 'TORRE DO MEIO-DIA', facade: false, roofTint: 0x6b4634, balcony: false });
  B.at(0, 3 * FH, -38, 0, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(a * 4.6, b * 4.6, .55, .55, 0, 5.4, 'brick', { tint: 0xa65a3e }); B.box(0, 0, 5.6, 5.6, 5.4, 6.0, 'stone', { tint: 0xc9a25e }); B.prop('clockhead', 0, 6, 0, 0, 1); });
  // Igreja abandonada (sul)
  B.at(0, 0, 40, PI, () => {
    const w = 7.5, d = 12, m = 'stone', t = 0xb29a80;
    B.box(0, 0, w + .2, d + .2, -1.5, .08, 'stone', { tint: 0x8a7462 });
    B.wallX(-w, w, d, .08, 8, [[0, 3, 0, 4.2, 0x4a2f22]], .5, m, t); B.wallX(-w, w, -d, .08, 6, [[3.4, 2.4, 0, 3, 0x4a2f22]], .5, m, t);
    for (const s of [-1, 1]) B.wallX(-d, d, s * w, .08, 6.2, [[-6, 1.6, 1.1, 4.4, 0x5b2a4a], [0, 2.6, 0, 3.4, 0x4a2f22], [6, 1.6, 1.1, 4.4, 0x5b2a4a]], .5, m, t, true);
    B.box(-3.8, 4, 3.8, 7.6, 6.2, 6.6, 'roof', { tint: 0x5c3947 }); B.box(3.8, 7.5, 3.8, 4.2, 6.2, 6.6, 'roof', { tint: 0x5c3947 });
    B.ramp(5.9, -3, 1.1, 4.6, .08, 6.6, 'floor', { base: .08, steps: 18, tint: 0x7c5233 });
    B.box(0, d + .1, 2.6, .9, 8, 12, m, { tint: t }); B.prop('belltower', 0, 12, d + .1, 0, 1);
    for (const z of [-3, 1, 5]) { B.solid('pew', -3, .08, z, 0, 1, { hx: 1.9, hz: .3, h: .95 }, { hp: 140 }); }
    B.solid('altar', -1, .08, -9.4, 0, 1, { hx: 1.4, hz: .6, h: 1.1, mat: 'stone' });
  });
  B.mirror(side => {
    // Lajes sobre o túnel dos contrabandistas (x = ±36)
    for (let z = -55; z <= 55; z += 11) B.box(36, z, 6.2, 5.5, -.95, .05, Math.abs(z) < 12 ? 'cobble' : 'floor', { tint: Math.abs(z) < 12 ? 0x9b7f62 : 0x8a5f3f });
    for (let z = -52; z <= 52; z += 13) { for (const s of [-1, 1]) B.box(36 + s * 3.4, z, .25, .3, -5.4, -.9, 'wood', { tint: 0x5f3c25 }); B.prop('lantern', 36 - 3, -2.2, z + 1, PI / 2, 1, { light: true, tunnel: true }); }
    const N = side ? ['HOTEL MIRAGEM', 'MERCADO ERRANTE', 'BOTICA DA NYX', 'ARMARIA SERPENTE', 'POUSADA DO VÉU', 'TEAR & COURO'] : ['SALOON DO ECLIPSE', 'BANCO DE ARAMONTE', 'GRANDE HOTEL', 'OFICINA SOLAR', 'CORREIO', 'TELÉGRAFO'];
    const S = side ? ['CANTINA DO SOL', 'DELEGACIA LESTE', 'CASA DE JOGOS', 'CURANDEIRA', 'ESTÁBULO', 'ARMAZÉM'] : ['DELEGACIA', 'CASSINO DOURADO', 'JORNAL A FAGULHA', 'FERRARIA', 'BARBEARIA', 'ARMAZÉM'];
    const pal = side ? [0x7d5a86, 0x3f7375, 0xa8552f, 0x6f7a4d, 0x8c3b46, 0x9a6b3c] : [0xb5522e, 0xc99a4b, 0x2f6266, 0xa8763e, 0x9c4535, 0x7f8a5a];
    const mats = side ? ['plaster', 'planks', 'plaster', 'planks', 'plaster', 'planks'] : ['planks', 'brick', 'planks', 'brick', 'planks', 'planks'];
    const kinds = ['saloon', 'bank', null, null, null, null];
    const xs = [[49.5, 14, 3], [77, 14.5, 2], [98, 15, 3], [118.5, 14, 2], [139.5, 14.5, 2], [171, 15, 2]];
    xs.forEach((q, i) => B.building({ x: q[0], z: -21, w: q[1], d: 13, floors: q[2], name: N[i], tint: pal[i], mat: mats[i], kind: kinds[i], sideDoor: i % 2 === 0, trim: side ? 0x3a2a3f : 0x5a3320, roofTint: side ? 0x4b3346 : 0x6d4030 }));
    xs.forEach((q, i) => B.building({ x: q[0], z: 21, yaw: PI, w: q[1], d: 13, floors: [2, 3, 2, 2, 2, 1][i], name: S[i], tint: pal[(i + 3) % 6], mat: mats[(i + 2) % 6], kind: i === 1 ? 'saloon' : null, sideDoor: i % 2 === 1, trim: side ? 0x3a2a3f : 0x5a3320, roofTint: side ? 0x4b3346 : 0x6d4030 }));
    // Segunda fileira e pátios
    B.building({ x: 82, z: -45, yaw: PI, w: 12, d: 11, floors: 1, tint: pal[2], name: '', stairs: true });
    B.building({ x: 128, z: -44, yaw: PI, w: 13, d: 11, floors: 1, tint: pal[4] });
    B.building({ x: 84, z: 45, w: 13, d: 11, floors: 1, tint: pal[1] });
    B.building({ x: 130, z: 44, w: 12, d: 11, floors: 1, tint: pal[5] });
    B.solid('watertower', 106, 0, -44, 0, 1, { r: 2.1, h: 9.5 }); B.solid('watertower', 108, 0, 44, 0, 1, { r: 2.1, h: 9.5 });
    B.solid('wagon', 188, 0, -12, .5, 1, { hx: 1.1, hz: 2, h: 1.9 }); B.solid('wagon', 192, 0, 14, -.7, 1, { hx: 1.1, hz: 2, h: 1.9 });
    B.solid('stall', 22, 0, -18, .3, 1, { hx: 1.6, hz: .9, h: 1.05 }, { hp: 260, tint: side ? 0x5f3a6e : 0xc0632d }); B.solid('stall', 24, 0, 17, PI - .2, 1, { hx: 1.6, hz: .9, h: 1.05 }, { hp: 260, tint: side ? 0x2f6266 : 0xc99a4b });
    B.solid('trough', 88, 0, -12.6, 0, 1, { hx: 1.3, hz: .45, h: .8 }); B.solid('trough', 128, 0, 12.7, 0, 1, { hx: 1.3, hz: .45, h: .8 });
    for (const [cx, cz, y] of [[29, -10.4, .2], [70, -9.6, .6], [110, 9.8, .1], [130, -9.8, .8], [156, 9.6, .3], [178, -8.6, 0], [71, 9.6, .4], [56, -34, .2], [70, 34, .5], [150, -30, .1], [152, 31, .9], [196, -4 - 7, .4]]) B.solid('crate', cx, 0, cz, y, 1.15, { hx: .63, hz: .63, h: 1.26 }, { hp: 200 });
    for (const [cx, cz] of [[43, -11.8], [92, 11.8], [113, -11.6], [147, 11], [150, -11.4], [67, -32], [90, 34], [118, -34]]) { B.solid('barrel', cx, 0, cz, 0, 1, { r: .48, h: 1.15 }, { hp: 110 }); }
    for (const [cx, cz] of [[74, 11.9], [166, -11.9]]) B.solid('hay', cx, 0, cz, .3, 1, { hx: .9, hz: .6, h: 1.1 }, { hp: 140 });
    for (const x of [30, 58, 86, 108, 128, 160, 182]) for (const s of [-1, 1]) B.prop('lamppost', x, 0, s * 10.4, s > 0 ? PI : 0, 1, { light: true });
    for (const x of [44, 105, 165]) for (const s of [-1, 1]) B.prop('banner', x, 7.5, s * 13.4, s > 0 ? PI : 0, 1, { side });
    for (const x of [62, 145]) { B.prop('stringflags', x, 7.6, 0, 0, 1, { len: 25 }); for (const q of [-1, 1]) B.box(x, q * 12.5, .11, .11, 0, 7.6, 'wood', { hidden: true }); }
    map.pickups.push(...both(62, -46, side), ...both(62, 46, side));
    map.merchants.push(...both(154, -48, side), ...both(154, 48, side));
    map.chests.push(...both(36, -30, side, -5.2), ...both(106, -52, side), ...both(98, 21, side, FH + .06));
    // Tirolesas: telhado da cidade ⇄ cânion / pântano
    const top3 = 3 * FH + .06, m = side ? 1 : -1;
    map.ziplines.push({ a: { x: m * 98, y: top3 + 2.6, z: -28.4 }, b: { x: m * 92, y: 12.6, z: -163 } }, { a: { x: m * 77, y: top3 + 2.6, z: 28.4 }, b: { x: m * 84, y: 7.4, z: 177.5 } });
    map.ziplines.push({ a: { x: m * 77, y: 2 * FH + 2.4, z: -16.5 }, b: { x: m * 98, y: 2 * FH + 2.4, z: 16.5 } });
    map.pads.push({ x: m * 100, z: -48, to: { x: m * 98, y: top3, z: -22 } }, { x: m * 74, z: 52, to: { x: m * 77, y: top3, z: 23 } });
  });
  map.chests.push({ x: 0, y: 3 * FH + .06, z: -38 });
}
const both = (x, z, side, y) => [{ x: side ? x : -x, z, y }];

function canyon(B, map, H) {
  // Passagem subterrânea sob a ponte central
  for (let x = -22; x <= 22; x += 11) B.box(x, -185, 5.5, 6.6, -1.1, .06, 'floor', { tint: 0x7a5538 });
  for (let x = -20; x <= 20; x += 10) { for (const s of [-1, 1]) B.box(x, -185 + s * 3.3, .3, .25, -11.2, -1, 'wood', { tint: 0x5f3c25 }); B.prop('lantern', x + 1, -4, -185 + 2.9, PI, 1, { light: true, tunnel: true }); }
  B.box(0, -163, 2.2, 2.2, 10, 10.6, 'stone', { tint: 0x9c6b4a });
  map.beacons.push({ x: 0, z: -163, y: 10.6, id: 'canyon' });
  B.mirror(side => {
    const m = side ? 1 : -1;
    // Ponte da rota sobre o desfiladeiro
    B.box(36, -206, 12, 10.2, -1.2, .06, 'floor', { tint: 0x86603f });
    for (const s of [-1, 1]) { B.box(36, -206 + s * 10.1, 12, .15, .06, 1.1, 'wood', { tint: 0x5f3c25, see: true, hidden: true }); B.prop('railing', 36, .06, -206 + s * 10.1, 0, 1, { w: 24, tint: 0x5f3c25 }); }
    for (const x of [28, 36, 44]) B.box(x, -206, .5, 8, -11.5, -1.1, 'wood', { tint: 0x5f3c25 });
    // Pontes suspensas entre platôs
    const susp = (x, z, len, yaw, y) => B.at(x, 0, z, yaw, () => { B.box(0, 0, 1.5, len / 2, y - .25, y, 'floor', { tint: 0x8c6644, nb: 1 }); for (const s of [-1, 1]) B.box(s * 1.5, 0, .06, len / 2, y, y + 1, 'wood', { see: true, hidden: true }); B.prop('ropebridge', 0, y, 0, 0, 1, { len }); });
    susp(39, -240, 33, PI / 2, 10.2);
    susp(100, -204, 52, 0, 10.2);
    susp(134, -238, 26, PI / 2, 10.2);
    susp(124, -167, 28, PI / 2, 10.2);
    // Mina do Eco: galeria sob o platô com saída no topo
    B.solid('minehead', 152, 0, -221.5, 0, 1, { hx: .01, hz: .01, h: .1 });
    B.building({ x: 146, z: -228, w: 13, d: 11, floors: 2, tint: 0x7d5a3c, name: 'MINA DO ECO', mat: 'planks', balcony: false, roofTint: 0x54382a });
    B.building({ x: 206, z: -224, yaw: 0, w: 12, d: 11, floors: 2, tint: 0x8d6b45, name: side ? 'POSTO DO CORVO' : 'GARIMPO 83', mat: 'planks', roofTint: 0x54382a });
    B.solid('locowreck', 66, 0, -224.5, .22, 1, { hx: 2, hz: 5.2, h: 3 });
    for (const [x, z, s] of [[118, -218, 1.2], [160, -193, 1.1], [194, -194, 1.4], [74, -192, 1.2], [56, -218, 1.3], [14, -217, 1.2], [231.5, -171, 1.3], [92, -193, .9], [142, -196, 1]]) B.solid('rock', x, -.2, z, x * 7 % 6, s, { r: 1.25 * s, h: 2 * s, mat: 'rock' });
    for (const [x, z] of [[78, -214], [114, -198], [138, -217], [166, -197], [200, -214], [20, -200], [52, -196]]) B.solid('crate', x, H(m * x, z) - .05, z, x % 2, 1.2, { hx: .66, hz: .66, h: 1.32 }, { hp: 200 });
    for (const [x, z, y] of [[84, -250, 10], [98, -230, 10], [74, -234, 10], [180, -236, 10], [196, -246, 10], [94, -178, 10], [86, -168, 10], [150, -176, 10], [168, -163, 10], [8, -240, 10]]) B.solid('rock', x, H(m * x, z) - .25, z, x, .8, { r: 1, h: 1.55, mat: 'rock' });
    B.solid('minecart', 130, 0, -200, .4, 1, { hx: .7, hz: 1.1, h: 1.3, mat: 'metal' }); B.solid('minecart', 210, 0, -200, 1.2, 1, { hx: .7, hz: 1.1, h: 1.3, mat: 'metal' });
    map.pads.push({ x: m * 72, z: -221, to: { x: m * 76, y: 10.2, z: -240 } }, { x: m * 150, z: -186, to: { x: m * 154, y: 10.2, z: -172 } }, { x: m * 38, z: -172, y: -11, to: { x: m * 54, y: 1, z: -178 }, up: 1 });
    map.lifts.push({ x: m * 126, z: -224.5, hx: 1.6, hz: 1.6, y0: .1, y1: 10.3, period: 9 });
    map.chests.push(...both(8, -185, side, -11), ...both(98, -252, side), ...both(196, -240, side));
    map.pickups.push(...both(92, -176, side), ...both(118, -214, side));
    map.collapses.push({ x: m * 36, z: -160, r: 6, alt: { x: m * 26, z: -150 } });
  });
}

function jungles(B, map, H) {
  // Cratera do Colosso e ninho da Serpente
  for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + .3; const x = Math.cos(a) * 29, z = -106 + Math.sin(a) * 27; if (Math.abs(x) > 8 && i % 2) B.solid('rock', x, H(x, z) - .4, z, a, 1.4, { r: 1.7, h: 2.7, mat: 'rock' }); }
  B.prop('drill', 0, H(0, -130) - .5, -131, 0, 1); B.col.cyl(0, -131, 2.6, -4, 8, { mat: 'metal' });
  B.prop('serpentbones', 0, -3, 128, 0, 1);
  B.mirror(side => {
    const m = side ? 1 : -1, r = map.rng, y = (x, z) => H(m * x, z);
    // --- Norte: Ermo Ferroso ---
    B.building({ x: 172, z: -118, yaw: 0, w: 13, d: 11, floors: 1, tint: 0x7d5a3c, name: 'SERRARIA', y: y(172, -118) + .1 });
    B.building({ x: 88, z: -72, yaw: PI, w: 12, d: 11, floors: 1, tint: side ? 0x6b4a6e : 0x9c5a34, y: y(88, -72) + .1 });
    B.solid('minecart', 44, y(44, -84), -84, .5, 1, { hx: .7, hz: 1.1, h: 1.3, mat: 'metal' });
    B.solid('boiler', 132, y(132, -74), -74, .8, 1, { hx: 1.2, hz: 2.6, h: 2.5, mat: 'metal' });
    B.solid('locowreck', 206, y(206, -140) - .3, -138, 1.1, 1, { hx: 2, hz: 5.2, h: 3 });
    for (const [x, z, s] of [[48, -98, 1.6], [70, -128, 1.5], [104, -124, 1.8], [126, -104, 1.7], [140, -88, 1.3], [186, -88, 1.6], [212, -106, 1.5], [232, -96, 1.8], [160, -72, 1.4], [116, -66, 1.2], [230, -128, 1.5], [190, -128, 1.3], [48, -66, 1.3], [146, -112, 1.4]]) B.solid('rock', x, y(x, z) - .3, z, x * 3 % 6, s, { r: 1.25 * s, h: 2 * s, mat: 'rock' });
    for (const [x, z] of [[78, -90], [120, -116], [180, -70], [214, -88], [56, -112], [164, -92], [196, -118], [100, -140]]) B.solid('deadtree', x, y(x, z) - .1, z, x, 1, { r: .38, h: 5 });
    for (const [x, z] of [[90, -118], [134, -122], [148, -76], [204, -76], [226, -112], [40, -76], [178, -100]]) B.solid('cactus', x, y(x, z) - .1, z, x, r.range(.85, 1.25), { r: .45, h: 3 });
    map.beacons.push({ x: m * 112, z: -96, id: 'n' + side }, { x: m * 112, z: 97, id: 's' + side });
    // --- Sul: Dunas da Serpente, ruínas ancestrais ---
    const by = y(112, 97) - .6;
    B.at(112, by, 97, .2, () => { B.box(0, 0, 8.5, 8.5, 0, 1.9, 'sandstone', {}); B.box(0, 0, 6, 6, 1.9, 3.5, 'sandstone', {}); B.box(0, 0, 3.6, 3.6, 3.5, 5.1, 'sandstone', {}); B.ramp(0, 7.4, 1.4, 5, 0, 5.1, 'sandstone', { yaw: PI, base: 0, steps: 16 }); });
    for (const [x, z, h] of [[84, 92, 4], [90, 110, 6], [138, 92, 5], [136, 112, 3.4], [156, 84, 5.5], [184, 100, 6], [196, 108, 3], [208, 86, 5], [59, 78, 5], [52, 120, 4.5], [72, 134, 5.5], [168, 132, 4], [226, 120, 5]]) B.solid('pillar', x, y(x, z) - .3, z, 0, 1, { r: .85, h: h + .3, mat: 'stone' }, { h: h + .3 });
    for (const [x, z, a] of [[150, 104, .3], [84, 126, 1.2], [200, 70, 0], [48, 98, 1.4]]) { B.at(x, y(x, z) - .2, z, a, () => { B.box(-2.6, 0, .75, .75, 0, 4.4, 'sandstone', {}); B.box(2.6, 0, .75, .75, 0, 4.4, 'sandstone', {}); B.box(0, 0, 3.6, .8, 4.4, 5.3, 'sandstone', {}); }); }
    for (const [x, z, a, l] of [[124, 76, .2, 5], [172, 116, 1.3, 6], [98, 142, .1, 5], [216, 104, .6, 5], [70, 104, 1.5, 4]]) B.box(x, z, l, .6, y(x, z) - .6, y(x, z) + 1.5, 'sandstone', { yaw: a });
    for (const [x, z, s] of [[116, 124, 1.5], [190, 74, 1.5], [146, 124, 1.4], [222, 78, 1.6], [58, 92, 1.3], [232, 132, 1.7]]) B.solid('rock', x, y(x, z) - .3, z, x, s, { r: 1.25 * s, h: 2 * s, mat: 'rock' });
    for (const [x, z] of [[104, 70], [160, 70], [128, 136], [180, 142], [92, 78], [214, 134], [48, 74]]) B.solid('palm', x, y(x, z) - .1, z, x, r.range(.9, 1.2), { r: .32, h: 5 });
    // Acampamentos espelhados
    const camps = [['small', 96, -86], ['medium', 130, -92], ['small', 178, -84], ['large', 206, -122], ['medium', 84, -138], ['small', 96, 84], ['medium', 132, 122], ['small', 176, 84], ['large', 210, 118], ['medium', 74, 118], ['swarm', 71, -104], ['swarm', 152, -118], ['swarm', 116, 81], ['swarm', 156, 134], ['swarm', 48, -227], ['swarm', 120, 223]];
    for (const [tier, x, z] of camps) map.camps.push({ tier, x: m * x, z, side: m > 0 ? 1 : 0, id: map.camps.length });
    map.chests.push(...both(152, -134, side), ...both(196, -102, side), ...both(222, -72, side), ...both(48, 134, side), ...both(196, 136, side), ...both(226, 92, side));
    map.pickups.push(...both(48, -120, side), ...both(150, -58, side), ...both(118, 60, side), ...both(48, 108, side));
    map.goldRush.push({ x: m * 118, z: -78, n: 'mata seca' }, { x: m * 120, z: 82, n: 'dunas' });
    map.pads.push({ x: m * 142, z: -122, to: { x: m * 152, y: 5.4, z: -133 } }, { x: m * 190, z: -90, to: { x: m * 196, y: 6.4, z: -102 } }, { x: m * 24, z: -88, y: -3, to: { x: m * 44, y: 1, z: -74 }, up: 1 }, { x: m * 26, z: 92, y: -3, to: { x: m * 46, y: 2, z: 82 }, up: 1 });
    map.bushes.push(...[[62 + 12, -100, 4], [148, -98, 4.5], [118, -132, 4], [220, -86, 4], [104, -60, 4], [52, -132, 4], [160, 96, 4.5], [104, 112, 4.5], [64, 90, 4], [218, 98, 4.5], [188, 128, 4], [142, 74, 4], [88, 62, 4]].map(b => ({ x: m * b[0], z: b[1], r: b[2], kind: b[1] < 0 ? 'dry' : 'oasis' })));
  });
}

function swamp(B, map, H) {
  // Aqueduto submerso no centro
  B.at(0, 0, 230, 0, () => { for (const s of [-1, 1]) for (let x = -24; x <= 24; x += 12) if (!(s < 0 && x === 0)) B.box(x, s * 3.6, x === 24 || x === -24 ? 5 : 6, .6, -3, 2.6, 'sandstone', { tint: 0x7f8f7c }); B.box(0, 0, 29, 4.3, 2.6, 3.4, 'sandstone', { tint: 0x7f8f7c }); });
  for (const e of [-1, 1]) B.ramp(e * 34, 230, 2, 5.2, -.6, 3.4, 'sandstone', { yaw: -e * PI / 2, base: -3, steps: 12, tint: 0x7f8f7c });
  B.mirror(side => {
    const m = side ? 1 : -1, r = map.rng, y = (x, z) => H(m * x, z), dk = 3.0;
    // Vila sobre palafitas e passarelas
    const deck = (x, z, hx, hz) => { B.box(x, z, hx, hz, dk - .3, dk, 'floor', { tint: 0x6f5a44, nb: 1 }); for (const a of [-1, 1]) for (const b of [-1, 1]) B.cyl(x + a * (hx - .3), z + b * (hz - .3), .16, -2.5, dk - .3, 'wood', { tint: 0x4f3b2b, seg: 6, ghost: true }); };
    deck(84, 182, 7, 5.5); deck(116, 180, 7, 6); deck(100, 181, 9, 1.4); deck(150, 178, 6, 5); deck(133.5, 179, 10.5, 1.4); deck(84, 172, 1.4, 5);
    B.ramp(73.6, 182, 1.4, 3.6, .1, dk, 'floor', { yaw: PI / 2, tint: 0x6f5a44, steps: 8 }); B.ramp(159.4, 178, 1.4, 3.6, .1, dk, 'floor', { yaw: -PI / 2, tint: 0x6f5a44, steps: 8 }); B.ramp(116, 189.4, 1.5, 3.6, .1, dk, 'floor', { yaw: PI, tint: 0x6f5a44, steps: 8 });
    B.building({ x: 118, z: 178, y: dk - .06, w: 8, d: 7, floors: 1, tint: side ? 0x5a6e58 : 0x8a6240, stairs: false, porch: false, back: true, mat: 'planks', roofTint: 0x4c5540 });
    B.building({ x: 208, z: 172, y: y(208, 172) + .1, yaw: 0, w: 12, d: 11, floors: 1, tint: 0x6d7a55, name: side ? 'VILA LODO' : 'VILA BRUMA', roofTint: 0x4c5540 });
    // Laboratórios abandonados
    B.building({ x: 134, z: 228, y: .3, yaw: PI, w: 15, d: 13, floors: 2, tint: 0x6f7f7a, mat: 'brick', name: 'LABORATÓRIO VII', kind: 'lab', trim: 0x2c4a4c, sideDoor: true, roofTint: 0x3b4a48 });
    B.building({ x: 66, z: 238, y: -.2, yaw: PI, w: 13, d: 12, floors: 1, tint: 0x6f7f7a, mat: 'brick', name: 'ANEXO', kind: 'lab', trim: 0x2c4a4c, roofTint: 0x3b4a48 });
    B.building({ x: 196, z: 232, y: .2, yaw: PI, w: 13, d: 12, floors: 2, tint: 0x7a6d5c, mat: 'plaster', name: 'POSTO DE COLETA', trim: 0x4a3b2c, roofTint: 0x4c4540 });
    // Ruínas ancestrais
    for (const [x, z, h] of [[20, 186, 5], [34, 184, 3], [48, 190, 4.5], [30, 216, 5], [52, 218, 3.2], [168, 188, 4], [176, 218, 5.5], [224, 200, 4.2], [236, 178, 5], [96, 220, 4], [110, 214, 3]]) B.solid('pillar', x, y(x, z) - .4, z, 0, 1, { r: .85, h: h + .4, mat: 'stone' }, { h: h + .4, moss: 1 });
    for (const [x, z, a, l] of [[42, 172, .3, 5], [64, 214, .1, 4], [152, 214, .2, 5], [184, 180, 1.2, 4], [16, 212, 0, 4], [116, 216, .1, 3.5]]) B.box(x, z, l, .6, y(x, z) - .8, y(x, z) + 1.6, 'sandstone', { yaw: a, tint: 0x7f8f7c });
    // Cristais gigantes de Aetherium
    for (const [x, z, s] of [[24, 176, 1.5], [54, 180, 1.2], [92, 236, 1.9], [104, 244, 1.3], [160, 238, 2.1], [172, 246, 1.4], [142, 206 + 6, 1], [190, 214, 1.2], [226, 218, 1.8], [10, 242, 1.7], [36, 246, 1.5], [178, 166, 1.3], [66, 168, 1.1]]) { B.solid('crystal', x, y(x, z) - .5, z, x, s, { r: .95 * s, h: 3.6 * s, mat: 'crystal' }, { light: true }); map.crystals.push({ x: m * x, z, r: 9 }); }
    for (const [x, z] of [[48, 206 - 22 + 34, 1], [76, 224], [84, 246], [118, 244], [150, 248], [168, 202 + 8], [206, 248], [214, 214], [232, 160], [192, 194 - 34], [128, 160], [96, 162], [54, 160], [30, 164], [238, 194]]) B.solid('swamptree', x, y(x, z) - .3, z, x * 5, r.range(.9, 1.3), { r: .55, h: 6 });
    for (const [x, z] of [[75, 196], [118, 208], [142, 194], [164, 198], [200, 206], [28, 196], [98, 198 + 11]]) B.solid('crate', x, y(x, z) - .1, z, x % 3, 1.15, { hx: .63, hz: .63, h: 1.26 }, { hp: 200 });
    for (const [x, z, s] of [[60, 194, 1], [126, 192, 1.1], [174, 212, 1.2], [214, 196, 1.2], [78, 214, 1]]) B.solid('rock', x, y(x, z) - .3, z, x, s, { r: 1.25 * s, h: 2 * s, mat: 'rock' }, { moss: 1 });
    map.mists.push({ x: m * 62, z: 236, r: 26 }, { x: m * 152, z: 234, r: 26 }, { x: m * 20, z: 236, r: 22 }, { x: m * 176, z: 172, r: 16 });
    map.bushes.push(...[[44, 214, 4.5], [88, 216, 4.5], [108, 194 + 24, 4.5], [156, 212, 5], [190, 186, 4.5], [70, 188 + 24, 4], [36, 190, 4], [204, 216, 5], [140, 186, 4], [66, 178, 4], [226, 186, 4], [120, 248, 4.5], [52, 248, 4.5]].map(b => ({ x: m * b[0], z: b[1], r: b[2], kind: 'reed' })));
    map.chests.push(...both(14, 230, side), ...both(66, 238, side), ...both(134, 228, side, .3 + FH), ...both(150, 178, side, dk));
    map.pickups.push(...both(100, 181, side, dk), ...both(196, 222, side));
    map.pads.push({ x: m * 104, z: 236, to: { x: m * 134, y: .3 + 2 * FH + .06, z: 230 } });
  });
}

function bases(B, map, H) {
  B.mirror(side => {
    const wall = side ? 'plaster' : 'brick', t = side ? 0x7a5a74 : 0xa8653f, trim = side ? 0x3a2a3f : 0xc99a3f, m = side ? 1 : -1;
    const seg = (x, z, hx, hz) => { B.box(x, z, hx, hz, -1, 9.2, wall, { tint: t }); B.box(x, z, hx + .3, hz + .3, 9.2, 9.7, 'stone', { tint: trim }); };
    for (const s of [-1, 1]) {
      seg(241, s * 24, 1.2, 11); seg(241, s * 49, 1.2, 10); seg(241, s * 74, 1.2, 9); seg(280, s * 88, 13, 1.2);
      for (const [x, z] of [[241, 12], [241, 36.5], [241, 61.5], [241, 84], [266, 88]]) { B.cyl(x, s * z, 2.4, -1, 11.5, wall, { tint: t, r2: 2.2, seg: 10 }); B.prop('turretcap', x, 11.5, s * z, 0, 1, { side }); }
      B.building({ x: 268, z: s * 40, y: 4, yaw: PI / 2 * (1), w: 13, d: 12, floors: 2, tint: side ? 0x8c4a3a : 0x2f6266, name: side ? (s < 0 ? 'TENDA DOS CAÇADORES' : 'CÍRCULO ALQUÍMICO') : (s < 0 ? 'FUNDIÇÃO SOLAR' : 'QUARTEL AURÍFERO'), mat: side ? 'plaster' : 'brick', trim, roofTint: side ? 0x4b3346 : 0x3c4a4c });
      B.solid(side ? 'totem' : 'smokestack', 306, 4, s * 64, 0, 1, { r: 2, h: 14, mat: 'stone' });
      B.solid('boiler', 296, 4, s * 74, PI / 2, 1, { hx: 2.6, hz: 1.2, h: 2.5, mat: 'metal' });
      for (const [x, z] of [[262, 14], [256, 26], [292, 18], [300, 38], [286, 52]]) B.solid('crate', x, 4, s * z, z, 1.25, { hx: .7, hz: .7, h: 1.4 }, { hp: 260 });
      for (const x of [252, 276, 300, 326]) B.prop('lamppost', x, 4, s * 8.5, s > 0 ? PI : 0, 1, { light: true });
      B.prop('banner', 239.6, 8.6, s * 16, -PI / 2, 1.4, { side }); B.prop('banner', 239.6, 8.6, s * 30, -PI / 2, 1.4, { side });
      for (const a of [.5, 1.1, 2.0, 2.6]) B.solid('pillar', 350 + Math.cos(a) * 14, 5.6, s * Math.sin(a) * 14, 0, 1, { r: .8, h: 5, mat: 'stone' }, { h: 5, gold: 1 });
    }
    B.prop('coredais', 316, 4, 0, 0, 1, { side });
    map.merchants.push({ x: m * 342, z: 8, base: side });
  });
}

function structures(map, H) {
  // Deslocadas do eixo da rota para o trem e as tropas passarem.
  const S = { top: [[100, -199.5], [178, -198.5], [246.5, -142]], mid: [[88, 7.5], [152, -7.5], [214, 8]], bot: [[104, 194.5], [182, 196.5], [248.5, 140]] };
  const kinds = ['sentinel', 'guardian', 'bastion'];
  for (const team of [0, 1]) {
    const m = team ? 1 : -1;
    for (const l of LANES) S[l].forEach((p, i) => map.structures.push({ kind: kinds[i], team, lane: l, tier: i, x: m * p[0], z: p[1], y: H(m * p[0], p[1]) }));
    map.structures.push({ kind: 'generator', team, lane: null, tier: 3, x: m * 290, z: -26, y: 4, gen: 0 }, { kind: 'generator', team, lane: null, tier: 3, x: m * 290, z: 26, y: 4, gen: 1 });
    map.structures.push({ kind: 'core', team, lane: null, tier: 4, x: m * 316, z: 0, y: 4 });
  }
  for (const s of map.structures) if (s.kind !== 'core') { const r = { sentinel: 1.5, guardian: 2, bastion: 2.6, generator: 2 }[s.kind]; s.col = map.col.cyl(s.x, s.z, r, s.y - 1, s.y + { sentinel: 7, guardian: 5.5, bastion: 8, generator: 5 }[s.kind], { mat: 'metal' }); }
  else s.col = map.col.cyl(s.x, s.z, 3, s.y - 1, s.y + 4.5, { mat: 'metal' });
}

// Pontos de coleta: veios na mata, caixotes ao lado das rotas, ídolos disputados e barris de pólvora perto das brigas.
const HARVEST = {
  vein: [[58.6, -92], [154, -72], [198, -96], [114, -118], [226, -58], [73.4, 104.6], [152, 92], [199, 127], [110, 134], [228, 66], [119, -242], [10, -225], [84, 230], [172, 226], [26, 212]],
  cache: [[72, -40], [98, 36], [142, -34], [162, 36], [72, -213], [156, -215], [56, 212], [146, 210], [118, -74], [140, 66]],
  idol: [[65, -72], [66, 70]],
  cart: [[176, -238], [80, -172], [206, -178], [182, -52], [182, 44], [140, -112], [140, 110], [98, 170]],
  cactus: [[56, -160], [188, -154], [98, -148], [224, -124], [50, -130], [176, -70], [200, -58], [128, 86], [44, 104], [200, 62], [212, 146], [86, 146]],
  powder: [[132, -214], [62, -197], [106, -8], [164, 10.2], [130, 190], [74, 192]],
};
// Grupos de três jarros: quebram com um ou dois tiros
const POTS = [[110, -220], [146, -196], [56, -196], [230, -202], [80, -64], [158, -106], [80, -124], [80, -34], [128, 32], [146, -52], [212, 26], [212, -22], [92, 56], [158, 74], [80, 92], [182, 116], [44, 182], [134, 188], [194, 176], [230, 188], [104, 212], [212, 236]];
// Trilhas de lascas, muitas no alto ou fora do caminho: [x, z] de cada pedaço e a altura de onde procurar o chão
const TRAILS = [
  { n: 'telhado', y: 13.5, p: [[46, -26], [53, -26], [49.5, -22.5], [46, -19], [53, -19]] },
  { n: 'cobertura da estação', y: 6.6, p: [[3, 6], [6, 6], [9, 6], [12, 6], [15, 6]] },
  { n: 'ponte alta do cânion', y: 11, p: [[99, -219], [99, -211], [99, -203], [99, -195], [99, -187]] },
  { n: 'leito seco', y: -9.5, p: [[36, -236], [36, -228], [38, -190], [38, -181], [38, -172]] },
  { n: 'mirante da mata', y: 5, p: [[169, -122], [176, -122], [172.5, -118.5], [169, -115], [176, -115]] },
  { n: 'trilha da mata', p: [[50, -106], [58, -112], [66, -118], [74, -123], [82, -128]] },
  { n: 'mata de fora', p: [[206, -76], [208, -84], [210, -92], [214, -100], [219, -108]] },
  { n: 'trilha das dunas', p: [[44, 86], [52, 90], [60, 92], [68, 92], [76, 98]] },
  { n: 'dunas de fora', p: [[182, 62], [188, 69], [194, 76], [201, 83], [207, 91]] },
  { n: 'aqueduto', y: 4.4, p: [[3, 230], [9, 230], [15, 230], [21, 230], [27, 230]] },
  { n: 'palafitas', y: 4, p: [[78, 177], [84, 177], [90, 177], [111, 177], [117, 177]] },
  { n: 'fundo do pântano', p: [[158, 250], [167, 249], [176, 248], [185, 248], [194, 248]] },
];
function trails(map) {
  const g = {}; for (const [i, T] of TRAILS.entries()) for (const s of [-1, 1]) map.trails.push({ n: T.n, id: i * 2 + (s > 0 ? 1 : 0), pts: T.p.map(([x, z]) => { const h = map.terrain.height(s * x, z); g.h = h; map.col.ground(s * x, z, T.y ?? h + 1.2, .3, .3, g); return { x: s * x, y: g.h, z }; }) });
}
// Trilhos assentados no chão, com subidas suaves: o desenho e o trem usam esta mesma linha
function levelRails(map) {
  const g = {}, keep = map.destructibles.map(d => d.col.off); map.destructibles.forEach(d => { d.col.off = true; });
  for (const l in map.rails) map.rails[l] = map.rails[l].map(p => { const n = Math.ceil(p.length / 1.5), Q = Array.from({ length: n + 1 }, (_, i) => { const q = p.at(p.length * i / n); return { x: q.x, z: q.z, y: map.col.ground(q.x, q.z, q.y + 1.5, 1.2, 0, g) }; }); const sm = (y, k) => y.map((_, i) => { let s = 0, w = 0; for (let j = -k; j <= k; j++) { const v = y[clamp(i + j, 0, n)], u = k + 1 - Math.abs(j); s += v * u; w += u; } return s / w; }); const Y = sm(sm(Q.map(q => q.y), 4), 3); return new Path(Q.map((q, i) => ({ x: q.x, y: Y[i], z: q.z }))); });
  map.destructibles.forEach((d, i) => { d.col.off = keep[i]; });
}
function harvest(B, map, H) {
  const S = { vein: ['veio', .95, 1.7, 'crystal'], cache: ['suprimento', .62, 1.15, 'wood'], idol: ['idolo', 1.1, 3.1, 'stone'], powder: ['polvora', .5, 1.15, 'wood'], cart: ['vagonete', 1, 1.5, 'metal'], cactus: ['cactoouro', .5, 1.7, 'wood'], pot: ['jarro', .38, .95, 'stone'] }, L = { ...HARVEST, pot: POTS.flatMap(([x, z], i) => [[0, 0], [1.5, .5], [.35, 1.6]].map(([a, b]) => { const r = i * 2.1, c = Math.cos(r), s = Math.sin(r); return [x + a * c - b * s, z + a * s + b * c]; })) };
  B.mirror(side => { const m = side ? 1 : -1; for (const k in L) for (const [x, z] of L[k]) { const [t, r, h, mat] = S[k]; B.solid(t, x, H(m * x, z) - .08, z, (x * 7 + z * 3) % 6, 1, { r, h, mat }, { hp: 100, node: k, light: k === 'vein' || k === 'idol' || k === 'cart' }); } });
}

function scatter(B, map, H) {
  // Detritos, cactos e rochas menores em posições válidas; espelhados.
  const r = map.rng, taken = [], { col } = map, laneP = map.lanes;
  const free = (x, z, rad) => {
    for (const l of LANES) { if (laneP[l].project(x, z, {}).off < 11 + rad) return false; }
    if (Math.abs(x - RAIL_X) < 6 + rad && Math.abs(z) < 210) return false;
    if (Math.abs(x - 36) < 9 && Math.abs(z) < 84) return false;
    if (Math.abs(x - 36) < 11 && z < -104) return false;
    if (x > 236 && Math.abs(z) < 92) return false;
    if (Math.hypot(x, z + 106) < 27 || Math.hypot(x, z - 107) < 29) return false;
    for (const p of RAMPS) { const mx = (p[0] + p[3]) / 2, mz = (p[2] + p[5]) / 2; if (dist2(x, z, mx, mz) < 13) return false; }
    for (const p of map.pads) if (dist2(Math.abs(p.x), p.z, x, z) < 4 || dist2(Math.abs(p.to.x), p.to.z, x, z) < 3) return false;
    for (const p of [...map.camps, ...map.chests, ...map.pickups, ...map.merchants, ...map.beacons]) if (dist2(Math.abs(p.x), p.z, x, z) < 5 + rad) return false;
    for (const p of map.lifts) if (dist2(Math.abs(p.x), p.z, x, z) < 4) return false;
    for (const T of TRAILS) for (const p of T.p) if (dist2(p[0], p[1], x, z) < 1.6 + rad) return false;
    for (const c of col.list) if (c.x > -4 && dist2(c.x, c.z, x, z) < c.r + rad + 1.4) return false;
    for (const t of taken) if (dist2(t.x, t.z, x, z) < t.r + rad + 1.2) return false;
    const h = H(x, z); if (Math.abs(H(x + 1.5, z) - h) > .7 || Math.abs(H(x, z + 1.5) - h) > .7) return false;
    return true;
  };
  const put = (n, z0, z1, x1, fn) => { for (let i = 0, k = 0; i < n && k < n * 12; k++) { const x = r.range(6, x1), z = r.range(z0, z1); if (!free(x, z, 1)) continue; i++; taken.push({ x, z, r: 1 }); const a = r.range(0, 6), s = r.range(.8, 1.2), v = r.next(); B.mirror(side => fn(x, H(side ? x : -x, z), z, a, s, v)); } };
  put(30, -250, -152, 244, (x, y, z, a, s, v) => v < .4 ? B.solid('cactus', x, y - .1, z, a, s, { r: .4, h: 2.6 }) : B.solid('rock', x, y - .25, z, a, s * .8, { r: s, h: 1.5 * s, mat: 'rock' }));
  put(34, -146, -58, 236, (x, y, z, a, s, v) => v < .35 ? B.solid('cactus', x, y - .1, z, a, s, { r: .4, h: 2.6 }) : v < .6 ? B.solid('deadtree', x, y - .1, z, a, s, { r: .35, h: 5 }) : B.solid('rock', x, y - .25, z, a, s, { r: 1.2 * s, h: 1.9 * s, mat: 'rock' }));
  put(28, 58, 146, 236, (x, y, z, a, s, v) => v < .3 ? B.solid('palm', x, y - .1, z, a, s, { r: .3, h: 5 }) : v < .55 ? B.solid('pillar', x, y - .3, z, a, 1, { r: .85, h: 2 + s * 2, mat: 'stone' }, { h: 2 + s * 2 }) : B.solid('rock', x, y - .25, z, a, s, { r: 1.2 * s, h: 1.9 * s, mat: 'rock' }));
  put(34, 150, 252, 244, (x, y, z, a, s, v) => v < .55 ? B.solid('swamptree', x, y - .3, z, a, s, { r: .5, h: 6 }) : v < .8 ? B.solid('rock', x, y - .25, z, a, s, { r: 1.2 * s, h: 1.9 * s, mat: 'rock' }, { moss: 1 }) : B.solid('crystal', x, y - .4, z, a, s * .7, { r: .65 * s, h: 2.4 * s, mat: 'crystal' }));
  // Vegetação leve e enfeites sem colisão
  const deco = (n, z0, z1, x1, types) => { for (let i = 0; i < n; i++) { const x = r.range(-x1, x1), z = r.range(z0, z1), h = H(x, z); if (Math.abs(H(x + 1, z) - h) > .8) continue; B.prop(r.pick(types), x, h - .05, z, r.range(0, 6), r.range(.7, 1.3), { deco: 1 }); } };
  deco(500, -262, -150, 250, ['pebble', 'drygrass', 'drygrass', 'pebble', 'skull']);
  deco(620, -150, -56, 240, ['drygrass', 'drygrass', 'pebble', 'bushlet', 'bushlet']);
  deco(560, 56, 150, 240, ['drygrass', 'agave', 'pebble', 'bushlet']);
  deco(900, 150, 262, 250, ['reedlet', 'reedlet', 'mushroom', 'fern', 'fern', 'reedlet']);
}
export { FH };
