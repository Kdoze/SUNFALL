// Ondas de tropas, estruturas defensivas e monstros neutros.
import { WAVE, TROOPS, STRUCTS, CAMPS, MOBS, LEVEL_GROWTH } from '../data/config.js';
import { clamp, yawTo, dampAngle, angleDiff } from '../core/math.js';
import { Unit, damage, splash, addStatus, heal, knock } from './combat.js';

const G = {}, P = {};
export function spawnWave(sim) {
  const n = ++sim.waveN, min = sim.time / 60, k = 1 + min * WAVE.growth;
  const comp = [...Array(WAVE.minis + (min > WAVE.minisLate ? 1 : 0)).fill('mini'), ...WAVE.comp]; if (n % WAVE.bombEach === 0) comp.push('bomb'); if (n % WAVE.siegeEach === 0) comp.push('siege'); if (min > 22) comp.push('melee'); if (min > 32) comp.push('ranged', 'siege');
  for (const team of [0, 1]) for (const lane of ['top', 'mid', 'bot']) {
    const path = sim.map.lanes[lane], boss = sim.teams[team].buffs.colosso > sim.time ? 1.35 : 1;
    // Tropas da rota com o gerador inimigo exposto marcham mais fortes
    const open = sim.laneOpen(1 - team, lane) ? 1.25 : 1;
    comp.forEach((type, i) => {
      const T = TROOPS[type], dir = team ? -1 : 1, d = team ? path.length - 6 + i * 1.7 : 6 - i * 1.7, off = (i % 2 ? 1 : -1) * (3.1 + (i % 3) * .9);
      const p = path.at(clamp(d, 0, path.length), P);
      sim.addUnit(new Unit({ kind: 'troop', type, team, lane, dir, d: clamp(d, 0, path.length), off, x: p.x - p.dz * off, z: p.z + p.dx * off, y: 6, radius: T.radius, height: T.height, hp: T.hp * k * boss * open, maxHp: T.hp * k * boss * open, dmg: T.dmg * k * boss * open, T, cd: 0, armor: 0, yaw: yawTo(p.dx * dir, p.dz * dir), delay: i * .16, think: sim.rng.next() * .4, rush: true, bosted: boss > 1, wave: n }));
    });
  }
  sim.emit('wave', { n });
}
export function stepTroop(sim, u, dt) {
  if (u.delay > 0) { u.delay -= dt; return; }
  const T = u.T, path = sim.map.lanes[u.lane], stun = u.fx.stun; u.cd -= dt; u.think -= dt; let tx = 0, tz = 0, mv = false;
  if (stun) { u.vx = u.vz = 0; return; }
  if (u.lost) { const q = path.project(u.x, u.z, {}); u.d = q.d; u.lost = false; }
  if (u.think <= 0) { u.think = .38 + sim.rng.next() * .1; u.tgt = pickTroopTarget(sim, u); if (T.heal) { u.healT = null; let w = .92; sim.near(u.x, u.z, T.healR, q => { if (q.team === u.team && q.alive && (q.kind === 'troop' || q.kind === 'agent') && q !== u) { const f = q.hp / q.maxHp; if (f < w) { w = f; u.healT = q; } } }); } }
  const t = u.tgt && u.tgt.alive && !u.tgt.fx.stealth && !u.tgt.fx.spectral ? u.tgt : null, ts = T.speedMult || 1;
  if (u.arm) { u.vx = u.vz = 0; if (sim.time >= u.arm) explodeBomb(sim, u); return; }
  if (T.heal && u.healT && u.healT.alive && u.cd <= 0) { u.cd = 1 / T.rate; heal(sim, u.healT, T.heal * (u.maxHp / T.hp), null, { quiet: true }); sim.ev('troopheal', u, { to: u.healT }); }
  if (t) {
    u.rush = false; const dx = t.x - u.x, dz = t.z - u.z, d = Math.hypot(dx, dz) || 1; u.yaw = dampAngle(u.yaw, yawTo(dx, dz), 9, dt);
    if (d - t.radius > T.range) { mv = true; tx = dx / d; tz = dz / d; }
    else if (T.boom) { u.arm = sim.time + T.fuse; u.atkT = sim.time; sim.hazard(u.x, u.y, u.z, T.boom, u.team, T.fuse, 'slam'); sim.ev('bombarm', u, {}); }
    else if (u.cd <= 0 && !u.fx.disarm) {
      u.cd = 1 / T.rate; u.atkT = sim.time; const v = u.dmg * (t.kind === 'structure' ? T.structMult : t.kind === 'agent' ? .85 : 1);
      if (T.splash) { sim.projectile({ kind: 'shell', src: u, team: u.team, x: u.x, y: u.y + 2, z: u.z, ...sim.lobVel(u.x, u.y + 2, u.z, t.x, t.y + 1, t.z, 1.1), grav: 18, r: .3, life: 2, dmg: v, splash: T.splash, type: 'troop' }); }
      else { damage(sim, t, v, { src: u, type: 'troop', ray: T.range > 5 }); if (T.range > 5) sim.ev('trooptracer', u, { to: t }); else sim.ev('troopmelee', u, { to: t }); }
    }
  } else { // segue a rota
    if (u.rush && Math.abs(u.d - path.length / 2) < 60) u.rush = false;
    const sp = (u.rush ? WAVE.rushSpeed : WAVE.speed * ts) * u.fx.speedMul; u.d += u.dir * sp * dt; if (u.d < 0 || u.d > path.length) u.d = clamp(u.d, 0, path.length);
    const p = path.at(u.d, P), gx = p.x - p.dz * u.off, gz = p.z + p.dx * u.off, dx = gx - u.x, dz = gz - u.z, d = Math.hypot(dx, dz);
    if (d > .05) { mv = true; tx = dx / d; tz = dz / d; } if (d > 6) u.d -= u.dir * sp * dt; u.spd = Math.min(sp * 1.15, d / dt); u.yaw = dampAngle(u.yaw, d > .3 ? yawTo(dx, dz) : yawTo(p.dx * u.dir, p.dz * u.dir), 8, dt);
  }
  const base = t ? WAVE.speed * ts * u.fx.speedMul : u.spd || 0; let vx = mv && !u.fx.root ? tx * base : 0, vz = mv && !u.fx.root ? tz * base : 0;
  // Separação entre tropas próximas
  if (t || (sim.tickN + u.id) % 3 === 0) { let sx = 0, sz = 0; sim.near(u.x, u.z, 1.6, q => { if (q !== u && q.kind === 'troop' && q.alive) { const dx = u.x - q.x, dz = u.z - q.z, d = Math.hypot(dx, dz) || .1, m = u.radius + q.radius + .25; if (d < m) { sx += dx / d * (m - d); sz += dz / d * (m - d); } } }); u.sx = sx * 5; u.sz = sz * 5; }
  vx += u.sx || 0; vz += u.sz || 0; u.vx = vx; u.vz = vz; u.x += vx * dt; u.z += vz * dt;
  if (t && (sim.tickN + u.id) % 2 === 0) { sim.map.col.resolve(u, u.radius * .8, u.y + .6, u.y + 1.5, G, u.team); const q = path.project(u.x, u.z, {}); if (q.off < 14) u.d = q.d; else { u.tgt = null; } }
  sim.map.col.ground(u.x, u.z, u.y, 1.3, 0, G); u.y += (G.h - u.y) * Math.min(1, dt * 16);
}
// Estouro do pavio: atinge o outro time e castiga estruturas.
function explodeBomb(sim, u) {
  const T = u.T, x = u.x, y = u.y, z = u.z; if (!u.alive) return; sim.near(x, z, T.boom + 3, q => { if (q.kind === 'structure' && q.team !== u.team && q.alive && Math.hypot(q.x - x, q.z - z) - q.radius < T.boom) damage(sim, q, u.dmg * (T.structMult - 1), { src: u, type: 'troop' }); });
  splash(sim, x, y + .6, z, T.boom, u.dmg, { src: u, type: 'troop' }, .45); sim.ev('explosion', null, { x, y: y + .6, z, r: T.boom, kind: 'cannon' }); sim.noise(u, 45, 'explosão'); u.alive = false; u.removed = true; u.hp = 0; u.deadAt = sim.time;
}
function pickTroopTarget(sim, u) {
  let best = null, bs = -1e9; const R = Math.max(u.T.range + 2, 15);
  sim.near(u.x, u.z, 30, q => {
    if (q.team === u.team || !q.alive || !q.targetable || q.fx.stealth || q.fx.spectral || q.hidden || q.kind === 'mob' || q.kind === 'boss' || Math.abs(q.y - u.y) > 6) return;
    const d = Math.hypot(q.x - u.x, q.z - u.z) - q.radius; let s;
    if (q.kind === 'structure') { if (d > Math.max(u.T.range, 9) + 3 || !sim.vulnerable(q)) return; s = (u.type === 'siege' ? 60 : u.type === 'bomb' ? 48 : 22) - d; }
    else if (d > R) return; else if (q.kind === 'troop') s = 40 - d - (q.type === 'mini' && u.type !== 'mini' ? 3 : 0); else if (q.kind === 'agent') { if (q.y - u.y > 3) return; s = (sim.time - (q.attackedAlly || -9) < 2 ? 46 : 18) - d * 1.3; } else s = 20 - d;
    if (q === u.tgt) s += 6; if (s > bs) { bs = s; best = q; }
  });
  if (best && best.kind === 'agent' && sim.map.lanes[u.lane].project(best.x, best.z, {}).off > 15) return null; return best;
}

// ---------- Estruturas ----------
export function stepStructure(sim, s, dt) {
  const T = s.S; s.cd -= dt; s.scan -= dt; if (!sim.vulnerable(s) && s.kind2 !== 'core') { if (s.kind2 === 'generator' && !sim.baseOpen(s.team)) return; }
  if (s.scan <= 0) {
    s.scan = .25; s.pressed = false; let troopN = null, bd = 1e9, ag = null, ad = 1e9, tr = null; const prev = s.tgt;
    sim.near(s.x, s.z, 34, u => {
      if (u.team === s.team || !u.alive || !u.targetable) return; const d = Math.hypot(u.x - s.x, u.z - s.z) - u.radius;
      if ((u.kind === 'troop' || u.kind === 'train') && d < 32) s.pressed = true;
      if (d > T.range || u.fx.stealth || u.fx.spectral || u.hidden || u.kind === 'mob' || u.kind === 'boss') return;
      if (u.kind === 'agent') { const ang = sim.time - (u.attackedAlly || -9) < 2.5 && u.attackedNear && Math.hypot(u.attackedNear.x - s.x, u.attackedNear.z - s.z) < T.range; if (sim.map.col.los(s.x, s.y + T.muzzle, s.z, u.x, u.y + 1.2, u.z, s.team)) { const sc = d - (ang ? 100 : 0) - (u === prev ? 8 : 0); if (sc < ad) { ad = sc; ag = u; s.aggroAg = ang || u === prev; } } }
      else if (u.kind === 'train') tr = u; else { const sc = d - (u === prev ? 5 : 0) - (u.type === 'siege' ? 4 : 0); if (sc < bd) { bd = sc; troopN = u; } }
    });
    // Tropas primeiro; agente que atacou aliado protegido passa à frente
    s.tgt = ag && s.aggroAg && (ad < -40 || !troopN) ? ag : troopN || ag || tr; if (s.tgt !== prev) { s.heat = 0; if (s.tgt && s.tgt.kind === 'agent') sim.ev('lock', s, { to: s.tgt }); s.cd = Math.max(s.cd, s.tgt && s.tgt.kind === 'agent' ? .55 : .15); }
  }
  const t = s.tgt; if (!t || !t.alive) return; s.aim = dampAngle(s.aim || 0, yawTo(t.x - s.x, t.z - s.z), 7, dt);
  if (s.cd <= 0) {
    s.cd = 1 / T.rate; const min = sim.time / 60, base = T.dmg * (1 + min * .022), v = t.kind === 'agent' ? base * (1 + s.heat * T.ramp) : base * (t.kind === 'troop' ? 1.55 : 1); if (t.kind === 'agent') s.heat = Math.min(6, s.heat + 1);
    sim.projectile({ kind: 'bolt', src: s, team: s.team, x: s.x, y: s.y + T.muzzle, z: s.z, ...sim.aimVel(s.x, s.y + T.muzzle, s.z, t.x, t.y + t.height * .55, t.z, 46), track: t, turn: 16, r: .3, life: 1.6, dmg: v, splash: T.splash || 0, type: 'struct', ghost: true, tint: s.team }); s.shotT = sim.time; sim.noise(s, 40, 'torre'); sim.ev('towershot', s, {});
  }
  if (T.slam) { s.slamCd = (s.slamCd || 0) - dt; if (s.slamCd <= 0) { let n = 0; sim.near(s.x, s.z, T.slam, u => { if (u.team !== s.team && u.kind === 'agent' && u.alive && !u.fx.stealth && Math.hypot(u.x - s.x, u.z - s.z) < T.slam) n++; }); if (n) { s.slamCd = 7; sim.hazard(s.x, s.y, s.z, T.slam, s.team, 1.1, 'slam'); s.slamT = sim.time; sim.after(1.1, () => { if (!s.alive) return; splash(sim, s.x, s.y + 1, s.z, T.slam, 110 + sim.time / 60 * 4, { src: s, type: 'struct' }, .3, u => { if (u.kind === 'agent') { const dx = u.x - s.x, dz = u.z - s.z, d = Math.hypot(dx, dz) || 1; knock(u, dx / d * 10, dz / d * 10, 5, .5); } }); sim.ev('slam', s, { r: T.slam }); }); } } }
}

// ---------- Acampamentos neutros ----------
export function stepCamps(sim, dt) {
  for (const c of sim.camps) {
    if (c.alive.length) { for (let i = c.alive.length - 1; i >= 0; i--) if (!c.alive[i].alive) c.alive.splice(i, 1); if (!c.alive.length) { c.next = sim.time + CAMPS[c.tier].respawn; c.cleared = sim.time; } continue; }
    if (sim.time >= c.next) spawnCamp(sim, c);
  }
}
function spawnCamp(sim, c) {
  const k = 1 + sim.time / 60 * .045; for (const [type, ox, oz] of CAMPS[c.tier].mobs) {
    const M = MOBS[type], x = c.x + ox * (c.side ? 1 : -1), z = c.z + oz, y = sim.map.terrain.height(x, z);
    const u = new Unit({ kind: 'mob', type, team: 2, camp: c, M, x, y, z, hx: x, hz: z, radius: M.radius, height: M.height, hp: M.hp * k, maxHp: M.hp * k, dmg: M.dmg * k, yaw: sim.rng.next() * 6, cd: 1, gold: 0, armor: type === 'coiote' ? 0 : 20, aggro: null, idle: sim.rng.next() * 4 }); sim.addUnit(u); c.alive.push(u);
  } c.total = c.alive.length;
}
export function stepMob(sim, m, dt) {
  const M = m.M; m.cd -= dt; m.scanT = (m.scanT || 0) - dt; let vx = 0, vz = 0; const home = Math.hypot(m.x - m.hx, m.z - m.hz);
  if (m.aggro && (!m.aggro.alive || m.aggro.fx.stealth || home > 17 || Math.hypot(m.aggro.x - m.hx, m.aggro.z - m.hz) > 27)) { m.aggro = null; m.back = home > 10; }
  if (!m.aggro && !m.back && m.scanT <= 0) { m.scanT = .4; sim.near(m.x, m.z, 5.5, u => { if (!m.aggro && u.kind === 'agent' && u.alive && !u.fx.stealth && !u.crouch && Math.abs(u.y - m.y) < 3) { m.aggro = u; for (const q of m.camp.alive) if (!q.aggro) q.aggro = u; } }); }
  if (m.fx.stun) { m.vx = m.vz = 0; } else if (m.aggro) {
    const t = m.aggro, dx = t.x - m.x, dz = t.z - m.z, d = Math.hypot(dx, dz) || 1; m.yaw = dampAngle(m.yaw, yawTo(dx, dz), 8, dt);
    if (m.wind > 0) { m.wind -= dt; if (m.wind <= 0) { if (M.slam) { splash(sim, m.x, m.y + .5, m.z, M.slam, m.dmg, { src: m, type: 'mob' }, .3); sim.ev('slam', m, { r: M.slam }); } else if (d - t.radius < M.range + .8 && Math.abs(t.y - m.y) < 2.2) damage(sim, t, m.dmg, { src: m, type: 'mob' }); } }
    else if (d - t.radius > M.range * .8) { if (!m.fx.root) { vx = dx / d * M.speed; vz = dz / d * M.speed; } } else if (m.cd <= 0) { m.cd = 1 / M.rate; m.wind = M.slam ? .8 : .32; m.atkT = sim.time; if (M.slam) sim.hazard(m.x, m.y, m.z, M.slam, 2, .8, 'slam'); }
  } else if (m.back || home > 2.5) { const dx = m.hx - m.x, dz = m.hz - m.z, d = Math.hypot(dx, dz) || 1; vx = dx / d * M.speed * 1.3; vz = dz / d * M.speed * 1.3; m.yaw = dampAngle(m.yaw, yawTo(dx, dz), 8, dt); m.hp = Math.min(m.maxHp, m.hp + m.maxHp * .12 * dt); if (d < 1.2) m.back = false; }
  sim.near(m.x, m.z, 2.4, q => { if (q !== m && q.kind === 'mob' && q.alive) { const dx = m.x - q.x, dz = m.z - q.z, d = Math.hypot(dx, dz) || .1, k = m.radius + q.radius + .2; if (d < k) { vx += dx / d * (k - d) * 6; vz += dz / d * (k - d) * 6; } } });
  const sp = m.fx.speedMul; m.vx = vx * sp; m.vz = vz * sp; if (vx || vz) { m.x += m.vx * dt; m.z += m.vz * dt; sim.map.col.resolve(m, m.radius * .8, m.y + .7, m.y + 1.4, G, 2); } const h = sim.map.col.ground(m.x, m.z, m.y, .9, 0, G); m.y += (h - m.y) * Math.min(1, dt * 12);
}
export { STRUCTS, addStatus, angleDiff, LEVEL_GROWTH };
