// Objetivos neutros: Trem do Eclipse, Colosso de Ferro, Serpente Solar, eventos dinâmicos, baús, provisões e faróis.
import { TRAIN, BOSSES, EVENTS, ECON, SHARD, NODE_GROWTH } from '../data/config.js';
import { clamp, yawTo, dampAngle, angleDiff, dist2 } from '../core/math.js';
import { Unit, damage, splash, addStatus, heal, knock } from './combat.js';
import { LANES, LANE_NAMES, RAIL_X } from '../world/terrain.js';

const G = {}, P = {};
// ============ Trem do Eclipse ============
const CARS = [{ t: 'loco', o: 0, len: 9.4 }, { t: 'cannon', o: -9.2, len: 8 }, { t: 'flat', o: -17.8, len: 8 }, { t: 'cannon', o: -26.4, len: 8 }];
export class EclipseTrain {
  constructor(sim) { this.sim = sim; this.state = 'idle'; this.next = TRAIN.first; this.n = 0; this.prog = 0; this.owner = -1; this.cars = []; }
  get active() { return this.state !== 'idle' && this.state !== 'warn'; }
  // A altura vem do próprio trilho. Medir o chão aqui encontraria os vagões e faria o trem pular a cada quadro.
  pos(d, o = {}) { const p = this.path; if (d >= 0) p.at(d, o); else { p.at(0, o); o.x += o.dx * d; o.z += o.dz * d; } return o; }
  step(dt) {
    const s = this.sim, t = s.time;
    if (this.state === 'idle') { if (t > this.next - TRAIN.warn) { this.state = 'warn'; s.emit('train_warn', { t: TRAIN.warn }); } return; }
    if (this.state === 'warn') { if (t >= this.next) this.arrive(); return; }
    if (this.state === 'station') return this.stationStep(dt);
    if (this.state === 'choose') { if (t > this.chooseUntil) this.choose(this.pickLane()); return; }
    if (this.state === 'moving') return this.move(dt);
    if (this.state === 'leaving') { if (this.v > 0) { this.v = Math.max(0, this.v - 5 * dt); this.d += this.v * dt; this.place(this.v > 0 ? dt : 0); } if (t > this.goneAt) this.remove(); }
  }
  arrive() {
    const s = this.sim; this.n++; this.state = 'station'; this.prog = 0; this.capTeam = -1; this.owner = -1; this.path = s.map.rails.mid[0]; this.d = 13; this.stateT = s.time; const k = 1 + (this.n - 1) * .3 + s.time / 60 * .015; this.k = k;
    this.cars = CARS.map(c => ({ ...c, x: 0, y: 0, z: 0, yaw: 0, cols: [] }));
    for (const c of this.cars) { const mk = (hx, hz, y0, y1, oz = 0, ox = 0, o = {}) => { const q = { type: 0, x: 0, z: 0, hx, hz, y0: 0, y1: 0, c: 1, s: 0, yaw: 0, r: Math.hypot(hx, hz), dyn: true, mat: 'metal', o: { y0, y1, oz, ox }, vx: 0, vz: 0, ...o }; c.cols.push(q); s.map.col.dyn.push(q); }; if (c.t === 'loco') { mk(1.5, 4.7, .35, 1.25); mk(1.1, 2.9, 1.25, 3.3, -1.5); mk(1.45, 1.3, 1.25, 4.1, 3.2); } else { mk(1.55, c.len / 2, .35, 1.25); if (c.t === 'flat') { mk(.55, .9, 1.25, 2.5, -1.8, -.6); mk(.55, .9, 1.25, 2.5, 1.6, .6); } else mk(.8, .8, 1.25, 2.2); } }
    const U = (sub, hp, r, h) => s.addUnit(new Unit({ kind: 'train', sub, team: 3, hp: hp * k, maxHp: hp * k, radius: r, height: h, armor: 16, spirit: 16, targetable: false, train: this, cd: 0, yaw: 0 }));
    this.engine = U('engine', TRAIN.engineHp, 1.75, 3.6); this.cannons = [U('cannon', TRAIN.cannonHp, 1.0, 2.3), U('cannon', TRAIN.cannonHp, 1.0, 2.3)]; this.place(0); s.emit('train_arrive', { n: this.n }); s.hearAll('trem');
  }
  place(dt) {
    let ci = 0; for (const c of this.cars) {
      const f = this.pos(this.d + c.o + c.len * .3, {}), b = this.pos(this.d + c.o - c.len * .3, {}), x = (f.x + b.x) / 2, y = (f.y + b.y) / 2, z = (f.z + b.z) / 2, yaw = yawTo(f.x - b.x, f.z - b.z), pitch = Math.atan2(f.y - b.y, c.len * .6);
      c.vx = dt ? (x - c.x) / dt : 0; c.vy = dt ? (y - c.y) / dt : 0; c.vz = dt ? (z - c.z) / dt : 0; c.vw = dt ? angleDiff(c.yaw, yaw) / dt : 0; c.vp = dt ? (pitch - (c.pitch || 0)) / dt : 0; c.x = x; c.y = y; c.z = z; c.yaw = yaw; c.pitch = pitch; const cs = Math.cos(yaw), sn = Math.sin(yaw);
      for (const q of c.cols) { q.x = x + q.o.ox * cs + q.o.oz * sn; q.z = z - q.o.ox * sn + q.o.oz * cs; q.y0 = y + q.o.y0; q.y1 = y + q.o.y1; q.c = cs; q.s = sn; q.yaw = yaw; q.vx = c.vx; q.vz = c.vz; q.vy = c.vy; }
      const u = c.t === 'loco' ? this.engine : c.t === 'cannon' ? this.cannons[ci++] : null; if (u) { u.x = x + (c.t === 'loco' ? -sn * 1.2 : 0); u.z = z + (c.t === 'loco' ? -cs * 1.2 : 0); u.y = y + .4; if (c.t === 'loco') u.yaw = yaw; c.unit = u; }
    }
  }
  inZone(a) { const st = this.sim.map.station; return a.alive && Math.abs(a.x - st.x) < st.hx && Math.abs(a.z - st.z) < st.hz && a.y < 9; }
  stationStep(dt) {
    const s = this.sim, n = [0, 0]; for (const a of s.agents) if (this.inZone(a) && !a.fx.spectral) n[a.team]++; this.count = n; this.contested = n[0] > 0 && n[1] > 0;
    if (!this.contested) { const t = n[0] ? 0 : n[1] ? 1 : -1; if (t >= 0) { const v = dt * (1 + .12 * (n[t] - 1)); if (this.capTeam === t || this.prog <= 0) { this.capTeam = t; this.prog += v; } else { this.prog -= v * 2; } } else this.prog = Math.max(0, this.prog - dt * .5); }
    if (this.prog >= TRAIN.capture) { this.owner = this.capTeam; this.state = 'choose'; if (this.owner) { /* parte para o oeste: a composição inverte aqui, parada e coberta pelo vapor */ this.path = s.map.rails.mid[1]; this.place(0); s.emit('train_turn', {}); } this.chooseUntil = s.time + TRAIN.chooseTime; for (const a of s.agents) if (a.team === this.owner && this.inZone(a)) { a.rec.objectives++; s.gain(a, ECON.train, 'trem'); } s.emit('train_captured', { team: this.owner }); }
    else if (s.time - this.stateT > 150) { s.emit('train_leave', {}); this.remove(); }
  }
  pickLane() { // melhor rota segundo o estado das estruturas adversárias
    const s = this.sim, e = 1 - this.owner; let b = 'mid', bs = -1; for (const l of LANES) { const L = s.structs.filter(q => q.team === e && q.lane === l && q.alive); let v = (3 - L.length) * 2 + (L.length ? 1.6 - L[0].hp / L[0].maxHp : -2); v += s.agents.filter(a => a.team === this.owner && a.alive && s.map.zoneAt(a.x, a.z).lane === l).length * .25; if (v > bs) { bs = v; b = l; } } return b;
  }
  choose(lane) {
    if (this.state !== 'choose') return; const s = this.sim; this.lane = lane; this.dir = this.owner ? -1 : 1; this.path = s.map.rails[lane][this.owner ? 1 : 0]; this.state = 'moving'; this.d = this.owner ? 13 : 13; this.stall = 0; this.moveT = s.time; this.stopT = 0;
    if (this.owner) this.d = 13; for (const u of [this.engine, ...this.cannons]) { u.team = this.owner; u.targetable = true; }
    this.stops = s.structs.filter(q => q.team !== this.owner && q.lane === lane).map(q => ({ s: q, d: this.path.project(q.x, q.z, {}).d - 11 })).sort((a, b) => a.d - b.d); s.emit('train_go', { team: this.owner, lane, name: LANE_NAMES[lane] });
  }
  move(dt) {
    const s = this.sim; if (!this.engine.alive) { this.state = 'leaving'; this.goneAt = s.time + 5; s.emit('train_destroyed', { team: this.owner }); this.setNeutral(); return; }
    let sp = TRAIN.speed; if (this.stopT > s.time) sp = 0; this.siege = null;
    for (const q of this.stops) if (q.s.alive && !q.skip && this.d >= q.d - .3) { sp = 0; this.siege = q; q.t = (q.t || 0) + dt; if (q.t > TRAIN.siegeTime) q.skip = true; break; }
    if (this.siege && s.vulnerable(this.siege.s)) { this.fireT = (this.fireT || 0) - dt; if (this.fireT <= 0) { this.fireT = 1.1; const q = this.siege.s, e = this.engine; s.projectile({ kind: 'sunshell', src: e, team: this.owner, x: e.x, y: e.y + 4.4, z: e.z, ...s.lobVel(e.x, e.y + 4.4, e.z, q.x, q.y + 3, q.z, .8), grav: 18, r: .4, life: 1.4, ghost: true, nohit: true, type: 'train', onEnd: () => { damage(s, q, TRAIN.structDps * 1.1 * this.k, { src: e, type: 'train' }); s.ev('explosion', null, { x: q.x, y: q.y + 3, z: q.z, r: 3.5, kind: 'sun' }); } }); } }
    const pv = this.v || 0; this.v = pv + clamp(sp - pv, -6 * dt, 2.4 * dt); this.d += this.v * dt; this.place(dt);
    // Empurra agentes à frente da locomotiva
    if (this.v > 2) { const c = this.cars[0], fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw); s.near(c.x + fx * 5.2, c.z + fz * 5.2, 2.2, u => { if (u.kind === 'agent' && u.alive && u.y < c.y + 1 && Math.hypot(u.x - c.x - fx * 5.2, u.z - c.z - fz * 5.2) < 1.9) { const sd = (u.x - c.x) * -fz + (u.z - c.z) * fx > 0 ? 1 : -1; knock(u, fx * 6 - fz * sd * 7, fz * 6 + fx * sd * 7, 5, .4); if (u.team !== this.owner) damage(s, u, 40, { src: this.engine, type: 'train' }); } }); }
    for (const c of this.cannons) if (c.alive) this.cannonStep(c, dt);
    if (this.d >= this.path.length - 1 || s.time - this.moveT > 210) { this.state = 'leaving'; this.goneAt = s.time + 4; this.setNeutral(); s.emit('train_end', { team: this.owner }); }
  }
  cannonStep(c, dt) {
    const s = this.sim; c.cd -= dt; c.scan = (c.scan || 0) - dt; if (c.scan <= 0 || !c.tgt || !c.tgt.alive) { c.scan = .4; let b = null, bd = TRAIN.cannonRange; s.near(c.x, c.z, bd, u => { if (u.team === c.team || !u.alive || !u.targetable || u.kind === 'structure' || u.kind === 'mob' || u.kind === 'boss' || u.fx.stealth || u.fx.spectral || u.hidden) return; const d = Math.hypot(u.x - c.x, u.z - c.z); if (d < 2.2) return; const k = d - (u.kind === 'agent' ? 4 : 0); if (k < bd && s.map.col.los(c.x, c.y + 3, c.z, u.x, u.y + 1.2, u.z, c.team)) { bd = k; b = u; } }); c.tgt = b; }
    const t = c.tgt; if (!t) return; c.yaw = dampAngle(c.yaw, yawTo(t.x - c.x, t.z - c.z), 5, dt); if (c.cd <= 0) { c.cd = 1 / TRAIN.cannonRate; s.projectile({ kind: 'bolt', src: c, team: c.team, x: c.x, y: c.y + 2.2, z: c.z, ...s.aimVel(c.x, c.y + 2.2, c.z, t.x, t.y + 1, t.z, 42), track: t, turn: 5, r: .3, life: 1.2, dmg: TRAIN.cannonDmg * this.k * (t.kind === 'troop' ? 2.2 : 1), splash: 1.6, type: 'train', tint: c.team }); s.ev('towershot', c, {}); s.noise(c, 40, 'canhão'); }
  }
  // Sabotagem (canalizada por adversários embarcados)
  sabotageTarget(a) { if (this.state !== 'moving' || a.team === this.owner) return null; for (const u of [...this.cannons, this.engine]) if (u.alive && Math.hypot(u.x - a.x, u.z - a.z) < 3.6 && Math.abs(u.y - a.y) < 4.5) return u; return null; }
  sabotage(a, u) { if (!u.alive) return; a.rec.objectives++; if (u.sub === 'cannon') { u.hp = 0; this.sim.kill(u, a, {}); } else { this.stopT = this.sim.time + 9; damage(this.sim, u, u.maxHp * .34, { src: a, type: 'true' }); } this.sim.emit('train_sabotage', { by: a, sub: u.sub }); }
  setNeutral() { for (const u of [this.engine, ...this.cannons]) u.targetable = false; }
  remove() { const s = this.sim; for (const c of this.cars) for (const q of c.cols) { q.gone = true; const i = s.map.col.dyn.indexOf(q); if (i >= 0) s.map.col.dyn.splice(i, 1); } for (const u of [this.engine, ...this.cannons]) { u.alive = false; u.removed = true; } this.cars = []; this.state = 'idle'; this.next = Math.max(s.time + 60, Math.ceil((s.time + TRAIN.every * .6) / 30) * 30); this.owner = -1; this.v = 0; s.emit('train_gone', { next: this.next }); }
}

// ============ Chefes ============
export function stepBosses(sim, dt) {
  for (const k in sim.bosses) {
    const b = sim.bosses[k]; if (!b.unit) { if (sim.time >= b.next) spawnBoss(sim, k, b); continue; }
    const u = b.unit; if (!u.alive) { b.unit = null; b.next = sim.time + BOSSES[k].respawn; continue; } (k === 'colosso' ? colosso : serpente)(sim, u, dt);
  }
}
function spawnBoss(sim, k, b) { const B = BOSSES[k], p = sim.map.bosses[k], m = 1 + sim.time / 60 * .035, y = sim.map.terrain.height(p.x, p.z); b.unit = sim.addUnit(new Unit({ kind: 'boss', sub: k, team: 2, x: p.x, y, z: p.z, hx: p.x, hz: p.z, radius: B.radius, height: B.height, hp: B.hp * m, maxHp: B.hp * m, armor: 18, spirit: 18, dmg: B.dmg * m, atk: 2, phase: 1, B, yaw: 0, threat: new Map(), anim: 'idle', animT: 0 })); sim.emit('boss_spawn', { boss: k, name: B.name }); }
function bossTarget(sim, u) { let b = null, bs = -1; sim.near(u.hx, u.hz, u.B.leash, a => { if (a.kind !== 'agent' || !a.alive || a.fx.stealth || a.fx.spectral) return; const d = Math.hypot(a.x - u.x, a.z - u.z), hit = sim.time - (u.hitBy.get(a.id) || -99) < 6; const s = (hit ? 30 : 0) + 30 - d + (a === u.tgt ? 6 : 0); if ((hit || d < 9 || u.aggro) && s > bs) { bs = s; b = a; } }); return b; }
function bossCommon(sim, u, dt) {
  u.atk -= dt; u.scanT = (u.scanT || 0) - dt; const f = u.hp / u.maxHp, ph = f > .62 ? 1 : f > .3 ? 2 : 3; if (ph > u.phase) { u.phase = ph; sim.emit('boss_phase', { boss: u.sub, phase: ph }); u.atk = Math.min(u.atk, .8); }
  if (u.scanT <= 0) { u.scanT = .4; const t = bossTarget(sim, u); u.aggro = !!t; if (t) { u.tgt = t; u.idleT = 0; } else { u.tgt = null; u.idleT = (u.idleT || 0) + .4; if (u.idleT > 6 && u.hp < u.maxHp) { u.hp = Math.min(u.maxHp, u.hp + u.maxHp * .03); u.phase = 1; } } } return u.tgt;
}
const say = (u, a, t) => { u.anim = a; u.animT = u.sim.time; u.animD = t; };
function colosso(sim, u, dt) {
  const t = bossCommon(sim, u, dt), T = sim.map.terrain;
  if (u.charge) { const c = u.charge; c.t -= dt; u.x += c.x * 15 * dt; u.z += c.z * 15 * dt; sim.near(u.x, u.z, 3.6, a => { if (a.kind === 'agent' && a.alive && !c.done.has(a.id) && Math.hypot(a.x - u.x, a.z - u.z) < 3.4) { c.done.add(a.id); damage(sim, a, u.dmg * 1.2, { src: u, type: 'boss' }); knock(a, c.x * 12, c.z * 12, 6, .5); } }); if (c.t <= 0 || Math.hypot(u.x - u.hx, u.z - u.hz) > 21) { u.charge = null; sim.ev('slam', u, { r: 4 }); } u.y = T.height(u.x, u.z); return; }
  if (!t) { const dx = u.hx - u.x, dz = u.hz - u.z, d = Math.hypot(dx, dz); if (d > .6) { u.x += dx / d * 2.4 * dt; u.z += dz / d * 2.4 * dt; u.yaw = dampAngle(u.yaw, yawTo(dx, dz), 3, dt); u.moving = true; } else u.moving = false; u.y = T.height(u.x, u.z); return; }
  const dx = t.x - u.x, dz = t.z - u.z, d = Math.hypot(dx, dz) || 1; u.moving = false; if (u.busy > sim.time) return; u.yaw = dampAngle(u.yaw, yawTo(dx, dz), 3.2, dt);
  if (d > 5.2) { const s = u.B.speed * (u.phase > 1 ? 1.3 : 1); u.x += dx / d * s * dt; u.z += dz / d * s * dt; u.moving = true; } u.y = T.height(u.x, u.z); if (u.atk > 0) return;
  const r = sim.rng.next(), rage = u.phase === 3 ? .72 : 1; u.atkN = (u.atkN || 0) + 1;
  if (u.phase === 3 && u.atkN % 4 === 0) { say(u, 'pulse', 1.5); u.busy = sim.time + 1.7; u.atk = 3; sim.hazard(u.x, u.y, u.z, 13, 2, 1.5, 'pulse'); sim.after(1.5, () => { if (!u.alive) return; splash(sim, u.x, u.y + 2, u.z, 13, u.dmg * 1.5, { src: u, type: 'boss' }, .55); sim.ev('slam', u, { r: 13 }); }); }
  else if (d < 8 || r < .3) { const wt = .95 * rage, x = u.x + dx / d * Math.min(d, 4), z = u.z + dz / d * Math.min(d, 4); say(u, 'slam', wt); u.busy = sim.time + wt + .3; u.atk = 2.4 * rage; sim.hazard(x, u.y, z, 5.6, 2, wt, 'slam'); sim.after(wt, () => { if (!u.alive) return; splash(sim, x, u.y + 1, z, 5.6, u.dmg, { src: u, type: 'boss' }, .3, q => { if (q.kind === 'agent') addStatus(sim, q, 'slow', 1.5, .3, u); }); sim.ev('slam', u, { r: 5.6, x, z }); }); }
  else if (r < .62 || u.phase === 1) { const wt = 1.0 * rage; say(u, 'charge', wt); u.busy = sim.time + wt; u.atk = 3.6 * rage; const cx = dx / d, cz = dz / d; for (let k = 1; k <= 4; k++) sim.hazard(u.x + cx * k * 3.6, u.y, u.z + cz * k * 3.6, 3, 2, wt + .6, 'line'); sim.after(wt, () => { if (u.alive) u.charge = { x: cx, z: cz, t: .95, done: new Set() }; }); }
  else { say(u, 'barrage', 1.2); u.busy = sim.time + 1.2; u.atk = 4 * rage; const A = sim.agents.filter(a => a.alive && dist2(a.x, a.z, u.hx, u.hz) < u.B.leash + 6); for (let i = 0; i < 5 + u.phase * 2; i++) { const a = A[i % A.length]; if (!a) break; const x = a.x + sim.rng.gauss(0, 2.2) + a.vx * .5, z = a.z + sim.rng.gauss(0, 2.2) + a.vz * .5, w = 1.1 + i * .14; sim.hazard(x, T.height(x, z), z, 2.9, 2, w, 'shell'); sim.after(w, () => { if (!u.alive) return; splash(sim, x, T.height(x, z) + .5, z, 2.9, u.dmg * .7, { src: u, type: 'boss' }, .3); sim.ev('explosion', null, { x, y: T.height(x, z) + .5, z, r: 2.9, kind: 'cannon' }); }); } }
}
function serpente(sim, u, dt) {
  const t = bossCommon(sim, u, dt), T = sim.map.terrain; u.y = T.height(u.x, u.z) - (u.under ? 9 : 0); u.targetable = !u.under;
  if (u.beam) { const b = u.beam; b.t -= dt; b.a += b.w * dt; u.yaw = b.a; const dx = -Math.sin(b.a), dz = -Math.cos(b.a); b.tk = (b.tk || 0) - dt; if (b.tk <= 0) { b.tk = .2; for (const a of sim.agents) { if (!a.alive) continue; const px = a.x - u.x, pz = a.z - u.z, l = px * dx + pz * dz, off = Math.abs(px * dz - pz * dx); if (l > 0 && l < 27 && off < 1.3 && a.y < u.y + 9 + 3.2) damage(sim, a, u.dmg * .42, { src: u, type: 'boss' }); } } if (b.t <= 0) u.beam = null; return; }
  if (!t) return; const dx = t.x - u.x, dz = t.z - u.z, d = Math.hypot(dx, dz) || 1; if (u.busy > sim.time) return; u.yaw = dampAngle(u.yaw, yawTo(dx, dz), 5, dt); if (u.atk > 0) return; u.atkN = (u.atkN || 0) + 1; const r = sim.rng.next(), rage = u.phase === 3 ? .75 : 1;
  if (u.phase === 3 && u.atkN % 4 === 0) { say(u, 'beam', 1.2); u.busy = sim.time + 1.2; const a0 = u.yaw - 1.2 * (r < .5 ? 1 : -1), w = (r < .5 ? 1 : -1) * 1.05; sim.ev('beamwarn', u, { a: a0, w }); sim.after(1.2, () => { if (u.alive && !u.under) u.beam = { a: a0, w, t: 2.6 }; }); u.atk = 5; }
  else if (d < 7) { const wt = .85 * rage; say(u, 'tail', wt); u.busy = sim.time + wt + .2; u.atk = 2.3 * rage; sim.hazard(u.x, u.y, u.z, 8, 2, wt, 'slam'); sim.after(wt, () => { if (!u.alive || u.under) return; splash(sim, u.x, u.y + 1, u.z, 8, u.dmg * 1.05, { src: u, type: 'boss' }, .2, q => { if (q.kind === 'agent') { const a = q.x - u.x, b = q.z - u.z, l = Math.hypot(a, b) || 1; knock(q, a / l * 11, b / l * 11, 5, .4); } }); sim.ev('slam', u, { r: 8 }); }); }
  else if (r < .45 || (u.phase === 1 && r < .7)) { say(u, 'spit', .5); u.busy = sim.time + .5; u.atk = 2.2 * rage; const n = u.phase + 2; for (let i = 0; i < n; i++) sim.after(.4 + i * .16, () => { if (!u.alive || !t.alive || u.under) return; const lead = .35; sim.projectile({ kind: 'venom', src: u, team: 2, x: u.x, y: u.y + 5.4, z: u.z, ...sim.aimVel(u.x, u.y + 5.4, u.z, t.x + t.vx * lead + sim.rng.gauss(0, .7), t.y + 1, t.z + t.vz * lead + sim.rng.gauss(0, .7), 30), r: .45, life: 1.6, dmg: u.dmg * .5, splash: 2.2, type: 'boss' }); }); }
  else { u.under = true; say(u, 'burrow', 1); u.busy = sim.time + 2.2; u.atk = 3 * rage; sim.ev('burrow', u, {}); sim.after(1.0, () => { const a = t.alive ? t : u, R = 17; let x = a.x + a.vx * .4, z = a.z + a.vz * .4; const q = Math.hypot(x - u.hx, z - u.hz); if (q > R) { x = u.hx + (x - u.hx) / q * R; z = u.hz + (z - u.hz) / q * R; } u.x = x; u.z = z; sim.hazard(x, T.height(x, z), z, 5, 2, 1.05, 'emerge'); sim.after(1.05, () => { if (!u.alive) return; u.under = false; u.targetable = true; say(u, 'emerge', .6); const y = T.height(x, z); splash(sim, x, y + 1, z, 5, u.dmg * 1.25, { src: u, type: 'boss' }, .3, k => { if (k.kind === 'agent') knock(k, 0, 0, 9, .5); }); sim.ev('slam', u, { r: 5, x, z }); }); }); }
}

// ============ Eventos dinâmicos ============
export class MapEvents {
  constructor(sim) { this.sim = sim; this.next = 210; this.cur = null; this.last = null; this.upcoming = null; }
  step(dt) {
    const s = this.sim, t = s.time;
    if (this.cur) { if (t >= this.cur.until) this.end(); else this.run(dt); return; }
    if (this.upcoming) { if (t >= this.upcoming.at) this.start(); return; }
    if (t >= this.next) { const pool = Object.keys(EVENTS).filter(k => k !== this.last); const k = s.rng.pick(pool), E = EVENTS[k]; this.upcoming = { k, at: t + E.warn, zone: k === 'sandstorm' ? s.rng.pick(['jn', 'js', 'mid', 'top']) : k === 'goldrush' ? s.rng.pick(['jn', 'js']) : null }; s.emit('event_warn', { k, name: E.name, desc: E.desc, t: E.warn, zone: this.upcoming.zone }); }
  }
  start() {
    const s = this.sim, u = this.upcoming, E = EVENTS[u.k]; this.upcoming = null; this.last = u.k; this.cur = { k: u.k, zone: u.zone, t0: s.time, until: s.time + E.dur, acc: 0 };
    if (u.k === 'failure') s.transportOff = true; if (u.k === 'collapse') s.setCollapse(true); s.emit('event_start', { k: u.k, name: E.name, desc: E.desc, zone: u.zone, dur: E.dur });
  }
  run(dt) {
    const s = this.sim, c = this.cur; c.acc += dt;
    if (c.k === 'eclipse') { if (c.acc > .5) { c.acc = 0; for (const a of s.agents) if (a.alive) for (const q of s.map.crystals) if (dist2(a.x, a.z, q.x, q.z) < q.r) { heal(s, a, a.maxHp * .012, null, { quiet: true }); for (const ab of a.abilities) ab.cd = Math.max(0, ab.cd - .5); a.crystalT = s.time; break; } } }
    if (c.k === 'goldrush' && c.acc > 2.2) { c.acc = 0; for (const g of s.map.goldRush) if ((g.z < 0) === (c.zone === 'jn')) { if (s.nuggets.filter(n => n.g === g).length < 9) { const a = s.rng.range(0, 6.28), r = s.rng.range(1, 8), x = g.x + Math.cos(a) * r, z = g.z + Math.sin(a) * r; s.nuggets.push({ x, y: s.map.terrain.height(x, z), z, g, id: s.nid++ }); } } }
  }
  end() { const s = this.sim, k = this.cur.k; if (k === 'failure') s.transportOff = false; if (k === 'collapse') s.setCollapse(false); if (k === 'goldrush') s.nuggets.length = 0; s.emit('event_end', { k, name: EVENTS[k].name }); this.cur = null; this.next = s.time + 110 + s.rng.next() * 70; }
  // Fator de visibilidade (0..1) num ponto.
  visAt(x, z) { const c = this.cur; if (!c || c.k !== 'sandstorm') return 1; const id = this.sim.map.zoneAt(x, z).id; const k = clamp(Math.min(this.sim.time - c.t0, c.until - this.sim.time) / 4, 0, 1); return id === c.zone ? 1 - .62 * k : 1; }
}

// ============ Baús, provisões, faróis e pepitas ============
export function stepPickups(sim, dt) {
  if (sim.tickN % 3) return; const t = sim.time;
  for (const c of sim.chests) if (t >= c.next) for (const a of sim.agents) if (a.alive && Math.abs(a.x - c.x) < 1.7 && Math.abs(a.z - c.z) < 1.7 && Math.abs(a.y - c.y) < 2.2) { c.next = t + 170; const g = ECON.chest + t / 60 * ECON.chestGrow; sim.gain(a, g, 'baú'); a.rec.chests++; const b = sim.rng.pick(['haste', 'dmgUp', 'resist']); addStatus(sim, a, b, 20, b === 'haste' ? .1 : .08, a, { id: 'chest' }); sim.emit('chest', { a, g, c }); break; }
  for (const p of sim.pickups) if (t >= p.next) for (const a of sim.agents) if (a.alive && a.hp < a.maxHp * .92 && Math.abs(a.x - p.x) < 1.6 && Math.abs(a.z - p.z) < 1.6 && Math.abs(a.y - p.y) < 2.2) { p.next = t + 50; heal(sim, a, a.maxHp * .2, null); a.ammo = sim.magOf(a); sim.ev('pickup', a, {}); break; }
  for (let i = sim.nuggets.length - 1; i >= 0; i--) { const n = sim.nuggets[i]; for (const a of sim.agents) if (a.alive && Math.abs(a.x - n.x) < 1.6 && Math.abs(a.z - n.z) < 1.6 && Math.abs(a.y - n.y) < 2.5) { sim.nuggets.splice(i, 1); sim.gain(a, ECON.goldRush, 'pepita'); sim.ev('nugget', a, {}); break; } }
  // Lascas: recolhidas ao passar por cima; a trilha completa em sequência paga um bônus
  for (const T of sim.trails) for (const a of sim.agents) {
    if (!a.alive || Math.abs(a.x - T.x) > T.r || Math.abs(a.z - T.z) > T.r) continue;
    for (const p of T.pts) if (t >= p.next && Math.abs(a.x - p.x) < SHARD.reach && Math.abs(a.z - p.z) < SHARD.reach && Math.abs(a.y - p.y) < 2.4) {
      const k = 1 + t / 60 * NODE_GROWTH.gold; if (T.by === a && t - T.at < SHARD.window) T.n0++; else { T.by = a; T.n0 = 1; } T.at = t; p.next = t + SHARD.respawn; sim.gain(a, SHARD.gold * k, 'lascas'); sim.ev('shard', a, { p, n: T.n0 });
      if (T.n0 >= T.pts.length) { sim.gain(a, SHARD.full * k, 'lascas'); a.rec.nodes = (a.rec.nodes || 0) + 1; sim.ev('trail', a, { T, p }); T.by = null; T.n0 = 0; for (const q of T.pts) q.next = p.next; }
    }
  }
  for (const b of sim.beacons) {
    let n = [0, 0]; for (const a of sim.agents) if (a.alive && dist2(a.x, a.z, b.x, b.z) < 4 && Math.abs(a.y - b.y) < 3) n[a.team]++; const tm = n[0] && !n[1] ? 0 : n[1] && !n[0] ? 1 : -1;
    if (tm >= 0 && !(b.team === tm && b.until > t + 60)) { if (b.cap !== tm) { b.cap = tm; b.prog = 0; } b.prog += dt * 3; if (b.prog >= 2.6) { b.team = tm; b.until = t + 85; b.prog = 0; for (const a of sim.agents) if (a.team === tm && a.alive && dist2(a.x, a.z, b.x, b.z) < 4) { a.rec.objectives++; sim.gain(a, 40, 'farol'); } sim.emit('beacon', { team: tm, b }); } } else if (tm < 0) b.prog = 0; if (b.until <= t) b.team = -1;
  }
}
export { RAIL_X };
