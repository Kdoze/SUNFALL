// Unidades, efeitos de estado, dano, cura, armas e projéteis.
import { clamp, dirFrom, DEG, angleDiff, yawTo } from '../core/math.js';
import { BACKDOOR, ECON, MIT, PHYS, mitigation, wearOf } from '../data/config.js';
import { ITEM } from '../data/items.js';

let UID = 1;
const BASE_FX = Object.freeze({ speedMul: 1, slow: 0, haste: 0, stun: false, root: false, silence: false, disarm: false, tar: false, stealth: false, spectral: false, invuln: false, reveal: false, resist: 0, armorAdd: 0, dmgUp: 0, amp: 0, rateUp: 0, blind: 0, antiheal: 0, weak: 0, unstop: false, headshotGlow: 0 });

export class Unit {
  constructor(o) {
    this.id = UID++; this.kind = 'unit'; this.team = 0; this.x = this.y = this.z = 0; this.vx = this.vy = this.vz = 0; this.yaw = 0; this.pitch = 0;
    this.radius = .45; this.height = 1.8; this.hp = this.maxHp = 100; this.armor = 0; this.spirit = 0; this.alive = true; this.statuses = []; this.shields = []; this.fx = BASE_FX;
    this.hitBy = new Map(); this.lastHurt = -99; this.targetable = true; Object.assign(this, o);
  }
  get shield() { let s = 0; for (const h of this.shields) s += h.v; return s; }
}

// ---------- Efeitos de estado ----------
const HARD = new Set(['stun', 'root', 'silence', 'slow', 'blind', 'weak', 'disarm', 'tar', 'antiheal', 'burn', 'poison', 'amp', 'mark', 'shred', 'flock']);
export function addStatus(sim, u, k, dur, v = 1, src = null, o = {}) {
  if (!u.alive || dur <= 0) return null;
  const bad = HARD.has(k) && src && src.team !== u.team;
  if (bad) {
    if (u.fx.invuln || u.fx.spectral) return null;
    if (u.fx.unstop && (k === 'stun' || k === 'root' || k === 'slow' || k === 'tar' || k === 'silence')) return null;
    if (u.kind === 'structure' || (u.kind === 'boss' && (k === 'stun' || k === 'root' || k === 'silence' || k === 'slow'))) return null;
    if (u.kind === 'agent' && k === 'slow') v *= 1 - u.stats.slowRes;
    // Rendimentos decrescentes de atordoamento evitam controle infinito
    if (u.kind === 'agent' && k === 'stun') { const e = sim.time - (u.lastStun || -99); if (e < 6) dur *= .55; u.lastStun = sim.time; if (u.channel) sim.interrupt(u, src); u.ride = null; }
    if (u.kind === 'agent' && (k === 'silence') && u.channel) sim.interrupt(u, src);
    if (src.kind === 'agent' && u.kind === 'agent') { u.hitBy.set(src.id, sim.time); if (k === 'stun' || k === 'root' || k === 'silence') src.rec.cc += dur; }
  }
  const id = o.id || k, until = sim.time + dur, ex = u.statuses.find(s => s.id === id && s.k === k && (o.perSrc ? s.src === src : true));
  if (ex) { ex.until = Math.max(ex.until, until); ex.v = o.stack ? Math.min(o.max || 99, ex.v + v) : Math.max(ex.v, v); ex.src = src; Object.assign(ex, o.data); recalcFx(sim, u); return ex; }
  const s = { k, id, v, until, src, t0: sim.time, ...o.data }; u.statuses.push(s); recalcFx(sim, u); return s;
}
export const hasStatus = (u, k) => u.statuses.find(s => s.k === k);
export function clearStatus(sim, u, fn) { const n = u.statuses.length; u.statuses = u.statuses.filter(s => !fn(s)); if (n !== u.statuses.length) recalcFx(sim, u); return n - u.statuses.length; }
export const cleanse = (sim, u) => clearStatus(sim, u, s => HARD.has(s.k));
export function recalcFx(sim, u) {
  if (!u.statuses.length) { u.fx = BASE_FX; return; }
  const f = { ...BASE_FX };
  for (const s of u.statuses) switch (s.k) {
    case 'slow': f.slow = Math.max(f.slow, s.v); break; case 'haste': f.haste = Math.max(f.haste, s.v) + Math.min(f.haste, s.v) * .4; break;
    case 'stun': f.stun = true; break; case 'root': f.root = true; break; case 'silence': f.silence = true; break; case 'disarm': f.disarm = true; break; case 'tar': f.tar = true; break;
    case 'stealth': f.stealth = true; break; case 'spectral': f.spectral = f.invuln = f.disarm = true; break; case 'invuln': f.invuln = true; break; case 'statue': f.invuln = f.stun = true; break;
    case 'reveal': f.reveal = true; break; case 'resist': f.resist = 1 - (1 - f.resist) * (1 - s.v); break; case 'armor': f.armorAdd += s.v; break; case 'shred': f.armorAdd -= s.v; break;
    case 'dmgUp': f.dmgUp += s.v; break; case 'amp': case 'mark': f.amp += s.k === 'mark' ? 0 : s.v; break; case 'rateUp': f.rateUp += s.v; break; case 'blind': case 'flock': f.blind = Math.max(f.blind, s.k === 'flock' ? .6 : s.v); break;
    case 'antiheal': f.antiheal = Math.max(f.antiheal, s.v); break; case 'weak': f.weak = Math.max(f.weak, s.v); break; case 'unstop': f.unstop = true; break;
  }
  if (f.unstop) f.slow = 0; f.speedMul = Math.max(.2, (1 - f.slow) * (1 + f.haste)); u.fx = f;
}
export function tickStatus(sim, u, dt) {
  const L = u.statuses; if (L.length) {
    let ch = false;
    for (let i = L.length - 1; i >= 0; i--) {
      const s = L[i];
      if (s.k === 'burn' || s.k === 'poison' || s.k === 'flock') { s.acc = (s.acc || 0) + dt; if (s.acc >= .5) { s.acc -= .5; damage(sim, u, s.v * .5, { src: s.src, type: 'ability', dot: true, ab: s.ab, elem: s.k }); if (!u.alive) return; } }
      else if (s.k === 'regen') { s.acc = (s.acc || 0) + dt; if (s.acc >= .5) { s.acc -= .5; heal(sim, u, s.v * .5, s.src, { quiet: true }); } }
      if (sim.time >= s.until) { const j = L.indexOf(s); if (j >= 0) L.splice(j, 1); if (s.onEnd) s.onEnd(); ch = true; }
    }
    if (ch) recalcFx(sim, u);
  }
  if (u.shields.length) u.shields = u.shields.filter(s => s.until > sim.time && s.v > 0);
}
export function addShield(sim, u, v, dur, src, id) {
  if (!u.alive) return 0; const ex = id && u.shields.find(s => s.id === id);
  if (ex) { ex.v = Math.max(ex.v, v); ex.until = sim.time + dur; } else u.shields.push({ v, until: sim.time + dur, id, max: v });
  if (src && src.kind === 'agent' && src.rec) { src.rec.shield += v; if (src.pas.luz && src !== u) heal(sim, u, v * .2, src, { quiet: true }); }
  sim.ev('shield', u, { v }); return v;
}
export function heal(sim, u, v, src, o = {}) {
  if (!u.alive || v <= 0) return 0;
  if (src && src.kind === 'agent') { v *= 1 + src.stats.heal; if (src.def.id === 'elias' && src !== u && u.hp < u.maxHp * .35) v *= 1.25; }
  v *= 1 - u.fx.antiheal; if (u.kind === 'agent' && sim.time - u.lastAgentHit < 5) { const w = sim.time - (u.healT || 0); u.healAcc = Math.max(0, (u.healAcc || 0) * Math.exp(-w / MIT.healDecay)); u.healT = sim.time; v /= 1 + MIT.healFatigue * u.healAcc / u.maxHp; u.healAcc += v; } const g = Math.min(v, u.maxHp - u.hp); if (g <= 0) return 0; u.hp += g;
  if (src && src.rec && u.kind === 'agent') { if (u !== src) { src.rec.heal += g; src.lastAssistHeal = sim.time; u.healedBy = u.healedBy || new Map(); u.healedBy.set(src.id, sim.time); } else src.rec.selfHeal += g; }
  if (!o.quiet || g > 12) sim.ev('heal', u, { v: g, by: src }); return g;
}

// ---------- Dano ----------
export const headMul = (h, a) => h <= 1 ? 1 : Math.min(MIT.headMax, h + (a.stats ? a.stats.head : 0));
// Crítico no corpo é previsível: a carga acumula a cada acerto, sem sorteio.
const critCharge = a => { if (!a.stats || !a.stats.crit) return false; a.critM = (a.critM || 0) + a.stats.crit; if (a.critM >= 1) { a.critM -= 1; return true; } return false; };
export function damage(sim, u, v, o = {}) {
  const src = o.src; if (!u.alive || v <= 0 || u.fx.invuln) return 0;
  if (src && src.team === u.team && u.kind !== 'mob' && !o.self) return 0;
  const isAg = src && src.kind === 'agent';
  if (src) { v *= 1 + (src.fx.dmgUp || 0); v *= 1 - (src.fx.weak || 0); }
  v *= 1 + u.fx.amp; damage.blocked = false;
  if (u.zero && o.ray && src && src.team !== u.team && zeroFaces(u, src.x, src.z)) { v -= zeroAbsorb(sim, u, v, o.x, o.y, o.z, src); if (v <= .01) { damage.blocked = true; return 0; } }
  if (isAg) {
    const mk = u.statuses.length ? u.statuses.find(s => s.k === 'mark' && s.src === src) : null; if (mk) v *= 1 + mk.v;
    if (src.pas.execute && u.hp < u.maxHp * .3 && u.kind === 'agent') v *= 1.18;
    if (src.mecha && o.type === 'weapon') o.type = 'ability2';
  }
  // Égide Elemental bloqueia uma habilidade
  if (o.type === 'ability' && !o.dot && u.kind === 'agent' && isAg && u.pas.spellshield && sim.time > (u.ssCd || 0)) { u.ssCd = sim.time + 22; sim.ev('blocked', u); return 0; }
  if (u.kind === 'structure') {
    if (!sim.vulnerable(u)) { sim.ev('immune', u); return 0; }
    if (src && src.kind !== 'troop' && src.kind !== 'train' && !u.pressed) v *= BACKDOOR;
    if (isAg) v *= (o.structMult || 1) * (o.type === 'ability' ? .55 : .8) * (1 + (sim.teams[src.team].buffs.colosso > sim.time ? .15 : 0)); if (isAg && src.def.id === 'brutus' && o.expl) v *= 1.2;
    if (u.fortify > sim.time) v *= .5; v *= wearOf(sim.time);
  }
  if (u.kind === 'boss' && src) v *= isAg ? 1 : .4;
  if (src && src.kind === 'structure' && sim.teams[u.team] && sim.teams[u.team].buffs.colosso > sim.time) v *= .65;
  if (o.type !== 'true') {
    // Balístico → Armadura; Aetherium → Resistência. Penetração nunca deixa a defesa negativa; só efeitos de quebra deixam.
    const el = (o.dt = o.dt || (o.type === 'ability' && !PHYS.has(o.ab) ? 'aet' : 'bal')) === 'aet'; let ar = el ? u.spirit : u.armor + u.fx.armorAdd; const pen = (o.pen || 0) + (isAg && !el ? src.stats.pen : 0); if (ar > 0) ar = Math.max(0, ar - pen);
    let m = mitigation(Math.max(-60, ar)) * (1 - u.fx.resist); if (u.capeT > sim.time && u.kind === 'agent' && !(u.mecha && u.mecha.hp > 0)) m *= .85;
    v *= Math.max(1 - MIT.cap, m);
  }
  const raw = v;
  // Casco do mecha e escudos absorvem primeiro
  if (u.mecha && u.mecha.hp > 0) { const m = Math.min(u.mecha.hp, v); u.mecha.hp -= m; v -= m; if (u.mecha.hp <= 0) sim.endMecha(u); }
  let sh = 0; for (const s of u.shields) { if (v <= 0) break; const m = Math.min(s.v, v); s.v -= m; v -= m; sh += m; } const broke = sh > 0 && u.kind === 'agent' && !u.shields.some(s => s.v > .5); if (broke) sim.ev('shieldbreak', u, { by: src });
  u.hp -= v; u.lastHurt = sim.time;
  if (src) {
    u.lastHurtBy = src;
    if (isAg && u.kind === 'agent') {
      u.hitBy.set(src.id, sim.time); u.lastAgentHit = src.lastAgentHit = sim.time; src.rec.dmg += raw; u.rec.taken += raw; (u.rec.takenFrom ||= {})[src.id] = (u.rec.takenFrom[src.id] || 0) + raw;
      const d = Math.hypot(src.x - u.x, src.z - u.z); u.dmgProfile.push({ t: sim.time, v: raw, far: d > 26, sp: o.dt === 'aet', id: src.id }); if (u.dmgProfile.length > 60) u.dmgProfile.shift();
      if (u.pas.casco) addStatus(sim, u, 'armor', 5, 5, u, { id: 'casco', stack: true, max: 40 });
      if (src.def.id === 'crow') addStatus(sim, u, 'reveal', 2.5, 1, src, { id: 'crowp' });
      if (u.pas.thorns && o.type === 'weapon' && !o.refl) damage(sim, src, raw * .18, { src: u, type: 'true', refl: true });
      if (src.pas.momentum) addStatus(sim, src, 'haste', 2, .1, src, { id: 'mom' });
      if (u.pas.reactive && u.hp < u.maxHp * .4 && u.hp > 0 && sim.time > (u.reactCd || 0)) { u.reactCd = sim.time + 40; addShield(sim, u, u.maxHp * .25, 5, null, 'react'); }
      if (o.type === 'ability' && !o.dot && src.pas.catalyst) addStatus(sim, u, 'burn', 2, u.maxHp * .015, src, { id: 'cat', data: { ab: 'item' } });
      if (!o.dot) { u.ride = null; }
      sim.onAgentHurt(u, src, raw, o);
    }
    if (isAg && u.kind === 'structure') { src.rec.structDmg += raw; src.lastStructHit = sim.time; }
    if (isAg && !o.refl) {
      const ls = (o.type === 'weapon' || o.type === 'melee' ? src.stats.lifesteal + (src.def.id === 'dante' ? .06 + .12 * (1 - src.hp / src.maxHp) : 0) : src.stats.spellsteal) * (u.kind === 'agent' ? 1 : .4);
      if (ls > 0) heal(sim, src, raw * ls, src, { quiet: true });
    }
  }
  if (isAg || u.kind === 'agent') sim.ev('hit', u, { v: raw, src, crit: o.crit, head: o.head, sh: sh > 0, dt: o.dt, type: o.type, dot: o.dot, x: o.x, y: o.y, z: o.z });
  if (u.hp <= 0) {
    if (u.kind === 'agent' && u.pas.phoenix && sim.time > (u.phxCd || 0)) { u.phxCd = sim.time + 240; u.hp = u.maxHp * .35; addStatus(sim, u, 'invuln', .8, 1, u); sim.ev('phoenix', u); return raw; }
    u.hp = 0; sim.kill(u, src, o);
  }
  return raw;
}
// Distorção espacial de Kdoze: só cobre o arco frontal e só até o limite de absorção.
export const zeroFaces = (u, x, z) => Math.abs(angleDiff(u.yaw, yawTo(x - u.x, z - u.z))) <= u.zero.arc;
export function zeroAbsorb(sim, u, v, x, y, z, src) { const Z = u.zero, m = Math.min(Z.hp, v); if (m <= 0) return 0; Z.hp -= m; Z.n++; Z.got += m; u.rec.absorbed = (u.rec.absorbed || 0) + m; const d = src ? Math.hypot(src.x - u.x, src.z - u.z) || 1 : 1; sim.ev('zeroblock', u, { v: m, x: x ?? u.x, y: y ?? u.y + 1.3, z: z ?? u.z, dx: src ? (src.x - u.x) / d : 0, dz: src ? (src.z - u.z) / d : 0, n: Z.n }); return m; }
// Deslocamento físico controlado (atração/repulsão): respeita paredes, resistência a controle e limites do mapa.
export function shove(sim, u, dx, dz, dist, T = .28, o = {}) {
  if (u.kind === 'structure' || u.kind === 'boss' || u.kind === 'train' || u.fx.unstop || u.fx.invuln || u.mecha || dist <= .05) return; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  if (u.kind === 'agent') { u.force = { vx: dx * dist / T, vz: dz * dist / T, t: T, keep: .12, pull: !!o.pull }; if (!o.pull) { u.dashT = 0; } u.ride = null; u.mantle = null; u.ledge = null; u.sliding = false; if (o.up) { u.vy = o.up; u.grounded = false; } return; }
  if (u.kind === 'summon') return; const w = sim.map.col.raycast(u.x, u.y + .7, u.z, dx, 0, dz, dist + u.radius, null, -1), m = Math.max(0, Math.min(dist, w - u.radius)); u.push = { x: dx * m / T, z: dz * m / T, t: T };
}
export function stepPush(sim, u, dt) { const p = u.push, x = u.x + p.x * dt, z = u.z + p.z * dt, o = {}; sim.map.col.ground(x, z, u.y + 1, .7, .1, o); if (Math.abs(o.h - u.y) < 1.1) { u.x = x; u.z = z; u.y = o.h; } if ((p.t -= dt) <= 0) u.push = null; }
export function splash(sim, x, y, z, r, v, o, fall = .5, each) {
  let n = 0; const src = o.src;
  sim.near(x, z, r + 3, u => {
    if (u.team === src.team || !u.alive || !u.targetable) return; const cy = clamp(y, u.y, u.y + u.height), d = Math.hypot(u.x - x, cy - y, u.z - z) - u.radius; if (d > r) return;
    if (u.kind !== 'structure' && !sim.map.col.los(x, y + .4, z, u.x, u.y + Math.min(1.2, u.height * .6), u.z, src.team)) return;
    damage(sim, u, v * (1 - fall * clamp(d / r, 0, 1)), { ...o, x: u.x, y: cy, z: u.z }); if (each && u.alive) each(u); if (u.kind === 'agent' || u.kind === 'mob') n++;
  });
  sim.hitDest(x, y, z, r, v * (o.destMult || 1), src); return n;
}
export function knock(u, dx, dz, up, t = .35) { if (u.kind === 'structure' || u.kind === 'boss' || u.fx.unstop || u.fx.invuln) return; if (u.kind === 'agent') { u.vx = dx; u.vz = dz; u.vy = up; u.grounded = false; u.knockT = t; u.force = null; u.dashT = 0; u.ride = null; u.mantle = null; u.ledge = null; } else { u.x += dx * .12; u.z += dz * .12; } }

// ---------- Raio contra unidades ----------
export function rayUnit(u, ox, oy, oz, dx, dy, dz, max, pad = 0) {
  // Devolve t e se acertou a cabeça (em rayUnit.head)
  const px = u.x - ox, pz = u.z - oz, a = dx * dx + dz * dz, r = u.radius + pad; rayUnit.head = false;
  const b = px * dx + pz * dz; if (b < -r && a > 1e-6) return -1;
  let best = -1; const H = u.crouch ? 1.2 : u.height, ag = u.kind === 'agent' || u.sub === 'decoy' || u.kind === 'troop';
  if (ag && !u.mecha) {
    const hy = u.y + H - .2 - oy, hr = .25 + pad, bb = b + hy * dy, c = px * px + hy * hy + pz * pz - hr * hr, D = bb * bb - c;
    if (D >= 0) { const t = bb - Math.sqrt(D); if (t >= 0 && t <= max) { best = t; rayUnit.head = true; } }
  }
  const top = u.y + (ag ? H - .3 : H) + pad, bot = u.y - pad; let t0, t1;
  if (a > 1e-9) { const D = b * b - a * (px * px + pz * pz - r * r); if (D < 0) return best; const q = Math.sqrt(D); t0 = (b - q) / a; t1 = (b + q) / a; } else { if (px * px + pz * pz > r * r) return best; t0 = 0; t1 = max; }
  if (Math.abs(dy) > 1e-9) { let k0 = (bot - oy) / dy, k1 = (top - oy) / dy; if (k0 > k1) [k0, k1] = [k1, k0]; t0 = Math.max(t0, k0); t1 = Math.min(t1, k1); } else if (oy < bot || oy > top) return best;
  if (t0 > t1 || t1 < 0) return best; t0 = Math.max(0, t0); if (t0 > max) return best;
  if (best < 0 || t0 < best - .12) { best = t0; rayUnit.head = false; }
  return best;
}
export function firstUnit(sim, ox, oy, oz, dx, dy, dz, max, pred, pad = 0, out = {}) {
  let best = max; out.u = null; out.head = false;
  for (const u of sim.units) {
    if (!u.alive || !u.targetable || u.fx.spectral || !pred(u)) continue;
    const ex = u.x - ox, ez = u.z - oz; if (ex * ex + ez * ez > (best + u.radius + 1) ** 2) continue;
    const t = rayUnit(u, ox, oy, oz, dx, dy, dz, best, pad); if (t >= 0 && t < best) { best = t; out.u = u; out.head = rayUnit.head; }
  }
  out.t = best; return out;
}

// ---------- Armas ----------
export const shotOrigin = (a, o = {}) => { const c = Math.cos(a.yaw), s = Math.sin(a.yaw), k = .22 * (a.shoulder || 1); o.x = a.x + c * k; o.y = a.y + (a.mecha ? 2.5 : a.crouch ? 1.05 : 1.5); o.z = a.z - s * k; return o; };
export function weaponStats(sim, a) { // valores efetivos da arma
  const w = a.weapon, st = a.stats, fx = a.fx;
  return { dmg: w.dmg * st.dmgMul * (a.wMul || 1), rate: w.rate * (1 + st.rate + fx.rateUp + (a.heat || 0)), mag: w.mag ? Math.round(w.mag * (1 + st.ammo)) : 0, reload: w.reload / (1 + st.reload) };
}
export function spreadOf(a) {
  const w = a.weapon; let s = w.spread + (w.aimSpread - w.spread) * a.aimT; const mv = clamp(Math.hypot(a.vx, a.vz) / 7, 0, 1.4);
  s += w.moveSpread * mv * (1 - a.aimT * .6) + (a.grounded || a.ride ? 0 : w.airSpread * (1 - a.aimT * .4)) + a.bloom; if (a.crouch && !a.sliding) s *= .8; if (a.bipodT > 0) s *= .3; if (a.inDim) s *= a.inDim.spread; if (a.fx.blind) s += a.fx.blind * 2.2; if (a.duel) s = 0; return Math.max(0, s);
}
const D3 = {}, OR = {}, HIT = {}, RAY = {};
export function updateWeapon(sim, a, dt) {
  const w = a.weapon, inp = a.input, ws = weaponStats(sim, a), fx = a.fx;
  a.fireCd -= dt; a.bloom = Math.max(0, a.bloom - dt * (w.bloomMax + 1.5) * 1.6); a.meleeCd -= dt; a.altCd = Math.max(0, a.altCd - dt); a.bipodT = Math.max(0, (a.bipodT || 0) - dt);
  const busy = fx.stun || a.channel || a.mantle || a.lockT > 0 || a.zero || a.fuse;
  a.aimT = clamp(a.aimT + (inp.aim && !busy && !a.reloadT && w.type !== 'melee' ? dt * 6.5 : -dt * 8), 0, 1);
  if (a.def.id === 'rex' && !a.mecha) a.heat = clamp((a.heat || 0) + (inp.fire && a.ammo > 0 && !a.reloadT ? dt * .08 : -dt * .25), 0, .22);
  // Recarga
  if (a.reloadT > 0) { a.reloadT -= dt; if (a.reloadT <= 0) { const left = a.reloadT; a.reloadT = 0; if (w.shell) { a.ammo++; sim.ev('shell', a); if (a.ammo < ws.mag && !inp.fire) { a.reloadD = ws.reload; a.reloadT = left + ws.reload; } else sim.ev('reloaded', a); } else { a.ammo = ws.mag; sim.ev('reloaded', a); } } }
  else if (ws.mag && !busy && ((inp.reload && a.ammo < ws.mag) || a.ammo <= 0) && !a.duel) { a.reloadT = ws.reload; a.reloadD = ws.reload; sim.ev('reload', a, { d: ws.reload }); }
  // Corpo a corpo
  if (inp.melee && a.meleeCd <= 0 && !busy && !fx.disarm) { a.meleeCd = .9; a.reloadT = 0; a.act = { k: 'melee', t: sim.time }; sim.breakStealth(a); sim.ev('melee', a); a.pendingMelee = .16; if (Math.hypot(a.vx, a.vz) < 7 && a.grounded) { a.vx += -Math.sin(a.yaw) * 4; a.vz += -Math.cos(a.yaw) * 4; } }
  if (a.pendingMelee > 0) { a.pendingMelee -= dt; if (a.pendingMelee <= 0) meleeHit(sim, a, (46 + a.level * 3.4) * (a.def.meleeMult || 1) * a.stats.dmgMul ** .5, 2.7, .75); }
  // Disparo alternativo do martelo: arremesso
  if (w.type === 'melee' && inp.aim && a.altCd <= 0 && !busy && !fx.disarm) {
    a.altCd = w.throwCd; a.lastShot = sim.time; sim.breakStealth(a); a.act = { k: 'throw', t: sim.time }; shotOrigin(a, OR); dirFrom(a.yaw, a.pitch, D3); sim.ev('shot', a, { kind: 'hammer' }); sim.noise(a, 30, 'tiro');
    sim.projectile({ kind: 'hammer', src: a, team: a.team, x: OR.x, y: OR.y, z: OR.z, vx: D3.x * 38, vy: D3.y * 38, vz: D3.z * 38, r: .35, life: .75, dmg: w.throwDmg * a.stats.dmgMul, type: 'weapon', slow: .25 }); return;
  }
  a.firing = false;
  if (a.burstLeft > 0) { if (a.fireCd <= 0 && a.ammo > 0 && !busy) { a.burstLeft--; shoot(sim, a, w, ws); a.fireCd = a.burstLeft ? .065 : w.burst / ws.rate - .065 * (w.burst - 1); } return; }
  if (!inp.fire || busy || fx.disarm || a.fireCd > 0 || a.dashT > 0) return;
  if (a.reloadT > 0) { if ((w.kind === 'shotgun' || w.shell) && a.ammo > 0) { a.reloadT = 0; } else return; }
  if (w.type !== 'melee' && a.ammo <= 0 && !a.duel) return;
  if (w.type === 'melee') { a.fireCd = 1 / ws.rate; a.lastShot = sim.time; a.act = { k: 'swing', t: sim.time, n: (a.swingN = (a.swingN || 0) + 1) }; sim.breakStealth(a); sim.ev('swing', a); sim.noise(a, 18, 'golpe'); a.swingT = .18; a.firing = true; a.swingDmg = ws.dmg; return; }
  if (w.burst) { a.burstLeft = w.burst - 1; shoot(sim, a, w, ws); a.fireCd = .065; return; }
  a.fireCd = 1 / ws.rate; shoot(sim, a, w, ws);
}
export function tickSwing(sim, a, dt) { if (a.swingT > 0) { a.swingT -= dt; if (a.swingT <= 0) { const h = meleeHit(sim, a, a.swingDmg, a.weapon.reach || 3.5, a.weapon.arc || 1, 'weapon'); a.rec.shots++; if (h) a.rec.hits++; } } }
export function meleeHit(sim, a, dmg, reach, arc, type = 'melee') {
  shotOrigin(a, OR); dirFrom(a.yaw, clamp(a.pitch, -.6, .5), D3); let n = 0; const cx = a.x, cy = a.y + 1.1, cz = a.z;
  sim.near(a.x, a.z, reach + 3, u => {
    if (u.team === a.team || !u.alive || !u.targetable) return; const dx = u.x - cx, dz = u.z - cz, dy = clamp(cy, u.y, u.y + u.height) - cy, d = Math.hypot(dx, dz) || .01; if (d - u.radius > reach || Math.abs(dy) > 2) return;
    if ((dx * D3.x + dz * D3.z) / (d * Math.hypot(D3.x, D3.z)) < Math.cos(arc) && d > u.radius + .7) return;
    if (u.kind !== 'structure' && !sim.map.col.los(cx, cy + .3, cz, u.x, u.y + Math.min(1.1, u.height * .6), u.z, a.team)) return;
    let v = dmg; if (a.def.id === 'luna') { const bx = -Math.sin(u.yaw), bz = -Math.cos(u.yaw); if ((dx * bx + dz * bz) / d > .3) v *= 1.22; } if (a.def.id === 'kai' && (!a.grounded || sim.time - a.specialAir < 1.2)) v *= 1.18; if (a.furyT > sim.time) v *= 1.3;
    v += sim.consumeStealthBonus(a); damage(sim, u, v, { src: a, type, x: u.x - dx / d * u.radius, y: cy, z: u.z - dz / d * u.radius }); if (u.kind === 'agent' && type === 'melee') knock(u, dx / d * 3.5, dz / d * 3.5, 1.5, .15); onWeaponHit(sim, a, u, type === 'weapon'); n++;
  });
  sim.hitDest(cx + D3.x * 1.6, cy, cz + D3.z * 1.6, 1.4, dmg * 1.4, a); return n;
}
function shoot(sim, a, w, ws) {
  a.firing = true; a.lastShot = sim.time; a.act = { k: 'fire', t: sim.time, n: (a.shotN = (a.shotN || 0) + 1) };
  const cloakBonus = sim.consumeStealthBonus(a); sim.breakStealth(a);
  let dmg = ws.dmg, pen = 0, duel = false, spl = w.splash || 0;
  if (a.duel) { duel = true; dmg = a.duel.dmg; a.duel.n--; a.fireCd = Math.max(.42, a.fireCd); if (a.duel.n <= 0) a.duel = null; }
  else if (!(a.overT > sim.time)) a.ammo--;
  if (a.ap && a.ap.n > 0) { a.ap.n--; dmg += a.ap.v; pen += a.ap.pen; }
  if (a.def.id === 'silas' && !duel) dmg *= 1 + (a.steady || 0) * .05;
  if (a.pas.glide && !a.grounded) dmg *= 1.08;
  if (a.def.id === 'kai' && (!a.grounded || sim.time - a.specialAir < 1.2)) dmg *= 1.18;
  const sp = spreadOf(a) * DEG; a.bloom = clamp(a.bloom + w.bloom, 0, w.bloomMax);
  shotOrigin(a, OR); const rec = duel ? .5 : 1; a.kickP += w.recoil[0] * DEG * rec * (1 - a.aimT * .25) * (a.bipodT > 0 ? .35 : 1); a.kickY += (sim.rng.next() - .5) * 2 * w.recoil[1] * DEG * rec;
  sim.ev('shot', a, { kind: w.kind, duel, x: OR.x, y: OR.y, z: OR.z }); sim.noise(a, w.silent ? 16 : 62, 'tiro'); a.rec.shots++; let anyHit = false, enemyHit = false;
  for (let i = 0; i < (w.pellets || 1); i++) {
    const ang = sim.rng.next() * 6.2832, rr = Math.sqrt(sim.rng.next()) * sp, yaw = a.yaw + Math.cos(ang) * rr, pit = a.pitch + Math.sin(ang) * rr; dirFrom(yaw, pit, D3);
    const base = { src: a, type: 'weapon', pen, duel, ray: true };
    if (w.type === 'projectile') {
      sim.projectile({ kind: w.kind, src: a, team: a.team, x: OR.x + D3.x * .5, y: OR.y + D3.y * .5, z: OR.z + D3.z * .5, vx: D3.x * w.speed, vy: D3.y * w.speed, vz: D3.z * w.speed, grav: w.grav || 0, r: w.pr || .12, life: 2.2, dmg: dmg + (i ? 0 : cloakBonus), type: 'weapon', head: headMul(w.head, a), dt: w.dt, splash: spl, dot: w.dot, fall: w.fall, fallMin: w.fallMin, ox: OR.x, oz: OR.z, weapon: true, pen }); continue;
    }
    const wd = sim.map.col.raycast(OR.x, OR.y, OR.z, D3.x, D3.y, D3.z, w.maxR || w.fall[1] * 1.9 + 20, RAY, a.team); const wc = RAY.col, wn = [RAY.nx, RAY.ny, RAY.nz], terr = RAY.terrain;
    firstUnit(sim, OR.x, OR.y, OR.z, D3.x, D3.y, D3.z, wd, u => u.team !== a.team, 0, HIT);
    const t = HIT.t, hx = OR.x + D3.x * t, hy = OR.y + D3.y * t, hz = OR.z + D3.z * t;
    if (HIT.u) {
      const u = HIT.u, head = HIT.head; let v = dmg * (a.inDim && Math.hypot(u.x - a.inDim.x, u.z - a.inDim.z) < a.inDim.r ? 1 : falloff(w, t)); let crit = head;
      if (head) v *= headMul(w.head, a); else if (critCharge(a)) { v *= MIT.crit; crit = true; }
      v += i ? 0 : cloakBonus; v = passiveMul(sim, a, u, v, t); damage(sim, u, v, { ...base, crit, head, dt: w.dt, x: hx, y: hy, z: hz, expl: false }); if (damage.blocked) { if (!sim.headless && i < 5) sim.ev('tracer', a, { x: hx - D3.x * .8, y: hy - D3.y * .8, z: hz - D3.z * .8, w: w.kind, hit: null, wall: null, duel, i }); continue; } onWeaponHit(sim, a, u, true, i); anyHit = true; if (u.kind === 'agent') { enemyHit = true; if (head) a.rec.heads++; }
      if (duel && u.kind === 'agent') addStatus(sim, u, 'slow', .8, .3, a);
      if (a.overT > sim.time) splash(sim, hx, hy, hz, 2.4, a.overSplash, { src: a, type: 'ability', ab: 'overload' }, .4);
    } else if (wc || terr) { if (wc && wc.dest) sim.damageDest(wc.dest, dmg * (w.pellets ? 1.2 : 1), a); if (wc && wc.hpShield) wc.hpShield(dmg * falloff(w, t), a); }
    if (!sim.headless && (i < 5 || i % 2 === 0)) sim.ev('tracer', a, { x: hx, y: hy, z: hz, w: w.kind, hit: HIT.u, wall: !HIT.u && (wc || terr), n: wn, mat: wc ? wc.mat : terr ? 'sand' : null, duel, i });
    if (t < 60) sim.noiseAt(hx, hy, hz, 9, a, 'impacto');
  }
  if (w.type !== 'projectile') { if (anyHit) a.rec.hits++; if (enemyHit) a.rec.agentHits++; if (a.def.id === 'silas') a.steady = anyHit ? Math.min(6, (a.steady || 0) + 1) : Math.max(0, (a.steady || 0) - 2); }
}
export const falloff = (w, d) => (d <= w.fall[0] ? 1 : d >= w.fall[1] ? w.fallMin : 1 - (1 - w.fallMin) * (d - w.fall[0]) / (w.fall[1] - w.fall[0]));
export function passiveMul(sim, a, u, v, dist) {
  if (a.def.id === 'rose') v *= 1 + .22 * clamp((dist - 12) / 48, 0, 1);
  if (a.def.id === 'luna' && u.kind === 'agent') { const dx = u.x - a.x, dz = u.z - a.z, d = Math.hypot(dx, dz) || 1; if ((dx * -Math.sin(u.yaw) + dz * -Math.cos(u.yaw)) / d > .3) v *= 1.22; }
  if (a.pas.longshot && dist > 30) v *= 1.12; return v;
}
export function onWeaponHit(sim, a, u, ranged, idx = 0) {
  if (idx > 0) return; const ag = u.kind === 'agent';
  if (a.pas.burn) addStatus(sim, u, 'burn', 2, 8 + a.stats.ap * .22, a, { id: 'inc', data: { ab: 'item' } });
  if (ag && a.pas.antiheal) addStatus(sim, u, 'antiheal', 4, .35, a); if (a.pas.shred && (ag || u.kind === 'boss')) addStatus(sim, u, 'shred', 4, 3, a, { id: 'ret', stack: true, max: 18 });
  if (a.pas.chain && ranged) { a.chainN = (a.chainN || 0) + 1; if (a.chainN >= 6) { a.chainN = 0; let n = 0; sim.near(u.x, u.z, 9, q => { if (n < 2 && q !== u && q.team !== a.team && q.alive && q.targetable && q.kind !== 'structure') { n++; damage(sim, q, 45 + a.stats.dmgMul * 28, { src: a, type: 'ability', ab: 'item' }); sim.ev('bolt', u, { to: q }); } }); } }
  if (a.def.id === 'iris' && ag) { const s = u.irisN = (u.irisN || 0) + 1; if (s >= 5) { u.irisN = 0; damage(sim, u, 35 + a.stats.ap * .35, { src: a, type: 'ability', ab: 'passive' }); addStatus(sim, u, 'weak', 3, .12, a); sim.ev('seal', u); } }
}

// ---------- Projéteis ----------
export function stepProjectiles(sim, dt) {
  const L = sim.projectiles;
  for (let i = L.length - 1; i >= 0; i--) {
    const p = L[i]; p.life -= dt; let sm = 1; if (p.team !== undefined) for (const z of sim.zones) if (z.kind === 'slowfield' && z.team !== p.team && Math.hypot(z.x - p.x, z.y - p.y, z.z - p.z) < z.r + .5) sm = .25;
    if (p.track && p.track.alive) { const t = p.track, dx = t.x - p.x, dy = t.y + 1.1 - p.y, dz = t.z - p.z, d = Math.hypot(dx, dy, dz) || 1, s = Math.hypot(p.vx, p.vy, p.vz), k = Math.min(1, p.turn * dt); p.vx += (dx / d * s - p.vx) * k; p.vy += (dy / d * s - p.vy) * k; p.vz += (dz / d * s - p.vz) * k; }
    if (p.step) p.step(p, dt); p.vy -= (p.grav || 0) * dt;
    const sx = p.vx * dt * sm, sy = p.vy * dt * sm, sz = p.vz * dt * sm, len = Math.hypot(sx, sy, sz); let dead = p.life <= 0 || p.gone, timeout = dead;
    if (!dead && len > 1e-6) {
      const dx = sx / len, dy = sy / len, dz = sz / len; const wd = p.ghost ? len : sim.map.col.raycast(p.x, p.y, p.z, dx, dy, dz, len, RAY, p.team), wall = wd < len, wc = RAY.col, wt = RAY.terrain, nx = RAY.nx, ny = RAY.ny, nz = RAY.nz;
      if (!p.nohit) firstUnit(sim, p.x, p.y, p.z, dx, dy, dz, wd, u => !(p.noStruct && u.kind === 'structure') && (p.allies ? u.team === p.team && u !== p.src && u.kind === 'agent' : u.team !== p.team) && !(p.done && p.done.has(u.id)), p.r, HIT); else { HIT.u = null; HIT.t = wd; }
      const t = HIT.t; p.x += dx * t; p.y += dy * t; p.z += dz * t;
      if (HIT.u) { const u = HIT.u, head = HIT.head; hitProjectile(sim, p, u, head); if (!p.pierce || p.eaten) dead = true; else (p.done ||= new Set()).add(u.id); }
      else if (wall) {
        if (wc && wc.hpShield) { wc.hpShield(p.dmg || 40, p.src); dead = true; } else if (wc && wc.dest && p.dmg) sim.damageDest(wc.dest, p.dmg, p.src);
        if (!dead) { if (p.bounce > 0) { p.bounce--; const d = p.vx * nx + p.vy * ny + p.vz * nz; p.vx = (p.vx - 2 * d * nx) * p.rest; p.vy = (p.vy - 2 * d * ny) * p.rest; p.vz = (p.vz - 2 * d * nz) * p.rest; p.x += nx * .05; p.y += ny * .05; p.z += nz * .05; } else { dead = true; p.hitWall = wc || wt; p.nx = nx; p.ny = ny; p.nz = nz; } }
        if (p.weapon && !p.splash) sim.ev('impact', null, { x: p.x, y: p.y, z: p.z, n: [nx, ny, nz], mat: wc ? wc.mat : 'sand', kind: p.kind });
      }
    }
    if (dead) { if (p.splash && !timeout && !p.eaten) explode(sim, p); if (p.onEnd && !p.eaten) p.onEnd(p, timeout); p.gone = true; L[i] = L[L.length - 1]; L.pop(); }
  }
}
function hitProjectile(sim, p, u, head) {
  const a = p.src; if (u.zero && !p.allies && zeroFaces(u, p.x - p.vx, p.z - p.vz)) { const v = p.dmg || 55, m = zeroAbsorb(sim, u, v, p.x, p.y, p.z, { x: p.x - p.vx, z: p.z - p.vz }); if (m >= v - .01) { p.eaten = true; return; } if (p.dmg) p.dmg -= m; }
  if (p.onHit) p.onHit(p, u, head);
  if (p.dmg && !p.splash && !p.allies) {
    const d = p.ox !== undefined ? Math.hypot(p.x - p.ox, p.z - p.oz) : 0; let v = p.dmg * (p.fall ? falloff(p, d) : 1), crit = false; if (p.weapon) { if (head) { v *= p.head; crit = true; } else if (critCharge(a)) { v *= MIT.crit; crit = true; } v = passiveMul(sim, a, u, v, d); }
    damage(sim, u, v, { src: a, type: p.type || 'ability', crit, head: head && !!p.weapon && p.head > 1, dt: p.dt, ab: p.ab, pen: p.pen, x: p.x, y: p.y, z: p.z, structMult: p.structMult });
    if (p.weapon) { onWeaponHit(sim, a, u, true); const q = 1 / (a.def.weapon.pellets || 1); a.rec.hits += q; if (u.kind === 'agent') { a.rec.agentHits += q; if (head) a.rec.heads += q; } if (p.dot) { addStatus(sim, u, 'poison', 2.4, p.dot + a.stats.ap * .06, a, { id: 'nyxw', data: { ab: 'gas' } }); } }
    if (p.slow) addStatus(sim, u, 'slow', 1.2, p.slow, a); if (p.loss && u.kind === 'agent') p.dmg *= 1 - p.loss;
  }
}
function explode(sim, p) {
  const a = p.src; let hit = false; splash(sim, p.x, p.y, p.z, p.splash, p.dmg, { src: a, type: p.type || 'ability', ab: p.ab, expl: true, destMult: p.kind === 'cannon' ? 1.6 : 1, structMult: p.structMult }, .45, u => { hit = true; if (p.weapon) onWeaponHit(sim, a, u, true); if (a.def && a.def.id === 'brutus') addStatus(sim, u, 'shred', 5, 4, a, { id: 'est', stack: true, max: 20 }); if (p.onSplash) p.onSplash(u); });
  if (p.weapon && hit) { a.rec.hits++; a.rec.agentHits++; } sim.ev('explosion', null, { x: p.x, y: p.y, z: p.z, r: p.splash, kind: p.kind }); sim.noiseAt(p.x, p.y, p.z, 45, a, 'explosão');
}
export { BASE_FX, ITEM, ECON };
