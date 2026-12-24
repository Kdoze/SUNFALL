// Percepção sensorial e memória individual. Um bot só sabe o que viu, ouviu, sentiu ou lhe contaram.
import { clamp, angleDiff, yawTo, dist2 } from '../core/math.js';

const TAU_SRC = { visao: 9, som: 5, dano: 5, minimapa: 7, comunicacao: 9, marca: 7 };
export class Perception {
  constructor(b) { this.b = b; this.seen = new Map(); this.mem = new Map(); this.sseq = 0; this.casts = new Map(); this.t = b.rng.next() * .15; this.mapT = b.rng.next() * 2; this.visible = []; }
  // Alcance visual efetivo considerando clima, neblina e mato.
  sightTo(u) {
    const { sim, a } = this.b; let r = 78; r *= Math.min(sim.mapEvents.visAt(a.x, a.z), sim.mapEvents.visAt(u.x, u.z)); const m = Math.max(sim.map.mistAt(a.x, a.z), sim.map.mistAt(u.x, u.z)); r *= 1 - .62 * m; if (u.kind === 'agent' && sim.time - u.lastShot > 1.2) { const h = sim.map.inBush(u.x, u.z); if (h) { const mine = sim.map.inBush(a.x, a.z); r = mine === h ? r : Math.min(r, 8.5); } } if (u.fx.stealth) r = u.fx.reveal ? r : 3.2; return r;
  }
  canSee(u) {
    const { sim, a } = this.b, dx = u.x - a.x, dz = u.z - a.z, d = Math.hypot(dx, dz); if (u.fx.spectral) return 0; if (a.thermalSet && a.thermalSet.has(u.id)) return 1; if (d > this.sightTo(u)) return 0;
    const ang = Math.abs(angleDiff(a.yaw, yawTo(dx, dz))); if (ang > 1.05 && !(d < 6 && ang < 2.5)) return 0;
    const ex = a.x, ey = a.y + 1.6, ez = a.z, col = sim.map.col; if (!col.los(ex, ey, ez, u.x, u.y + (u.crouch ? 1 : 1.55), u.z, a.team) && !col.los(ex, ey, ez, u.x, u.y + .8, u.z, a.team)) return 0;
    return clamp(1.25 - d / 95 - ang * .35, .25, 1);
  }
  note(u, x, y, z, src, conf, o = {}) {
    const t = this.b.sim.time, id = u.id, m = this.mem.get(id); if (m && m.t > t - .05 && m.conf >= conf && src !== 'visao') return; if (m && src !== 'visao' && conf < m.conf * Math.exp(-(t - m.t) / 6) && t - m.t < 3) return;
    this.mem.set(id, { u, x, y, z, vx: o.vx || 0, vz: o.vz || 0, t, src, conf, ttl: TAU_SRC[src] || 6, hp: o.hp ?? (m ? m.hp : 1), body: o.body || null });
  }
  // Habilidades que este bot VIU o inimigo usar há pouco (única base para supor recargas alheias).
  spent(u, win = 9) { const C = this.casts.get(u.id); if (!C) return 0; let n = 0; for (const k in C) if (this.b.sim.time - C[k] < win) n++; return n; }
  confOf(m) { return m.conf * Math.exp(-(this.b.sim.time - m.t) / m.ttl); }
  known(min = .15) { const r = []; for (const m of this.mem.values()) { if (!m.u.alive && this.b.sim.time - m.u.deadAt > .3) continue; const c = this.confOf(m); if (c >= min) r.push({ ...m, c, age: this.b.sim.time - m.t }); } return r; }
  update(dt) {
    this.t -= dt; const b = this.b, { sim, a } = b; if (this.t > 0) return; const step = .11; this.t = step + b.rng.next() * .03; const t = sim.time, D = b.diff; this.visible.length = 0;
    const look = (u, owner) => {
      let s = this.seen.get(u.id); if (!s) this.seen.set(u.id, s = { ex: 0, vis: false, t: -9 }); const v = this.canSee(u);
      if (v) { const rt = b.rng.range(D.react[0], D.react[1]) * (1.15 - b.p.reflex * .3) * (b.alert > t ? .72 : 1); s.ex = Math.min(1.2, s.ex + step / Math.max(.08, rt) * v * (u.fx.reveal ? 1.6 : 1)); if (s.ex >= 1) { if (!s.vis) { s.since = t; b.onSpot(u); } if (u.act && u.act.k === 'cast' && u.act.t !== s.castT) { s.castT = u.act.t; let C = this.casts.get(u.id); if (!C) this.casts.set(u.id, C = {}); C[u.act.n] = u.act.t; } s.vis = true; s.t = t; this.visible.push(u); this.note(owner || u, u.x, u.y, u.z, 'visao', 1, { vx: u.vx, vz: u.vz, hp: u.kind === 'summon' ? u.fakeHp : u.hp / u.maxHp, body: u }); } }
      else { s.ex = Math.max(0, s.ex - step * 1.4); if (t - s.t > .28) s.vis = false; else if (s.vis) this.visible.push(u); }
    };
    for (const u of sim.agents) if (u.team !== a.team && u.alive && dist2(u.x, u.z, a.x, a.z) < 82) look(u); else if (u.team !== a.team) { const s = this.seen.get(u.id); if (s) { s.vis = false; s.ex = 0; } }
    for (const u of sim.units) if (u.sub === 'decoy' && u.alive && u.team !== a.team && dist2(u.x, u.z, a.x, a.z) < 60) { if (u.fooled === undefined) u.fooled = {}; const f = u.fooled[a.id] ??= sim.time + (2.8 - D.tactics * 1.6) + b.rng.next() * 1.5; if (sim.time < f) look(u, u.owner); }
    // Revelações por habilidades são compartilhadas com o time todo (o jogador também as vê)
    for (const u of sim.agents) if (u.team !== a.team && u.alive && (u.fx.reveal || (a.thermalSet && a.thermalSet.has(u.id)))) this.note(u, u.x, u.y, u.z, 'marca', .92, { vx: u.vx, vz: u.vz });
    // Audição
    for (let i = sim.sounds.length - 1; i >= 0; i--) { const s = sim.sounds[i]; if (s.s <= this.sseq) break; if (s.team === a.team || !s.src || s.src === a) continue; const d = dist2(s.x, s.z, a.x, a.z), occ = d < 12 ? 1 : .85, R = s.r * occ * (.85 + D.mapSense * .2); if (d > R) continue; if (s.src.kind === 'agent') { const e = (.06 + .1 * (1 - D.tactics)) * d + .8, c = clamp(.72 - d / R * .4, .25, .75); this.note(s.src, s.x + b.rng.gauss(0, e), s.y, s.z + b.rng.gauss(0, e), 'som', c); if (s.kind === 'tiro' && d < 45) b.heard = { x: s.x, z: s.z, t }; } } this.sseq = sim.sseq;
    // Olhada no minimapa: mesma informação que o jogador humano recebe
    this.mapT -= step; if (this.mapT <= 0) { this.mapT = b.rng.range(.7, 1.6) + (1 - D.mapSense * .6 - b.p.map * .4) * 4; for (const u of sim.agents) if (u.team !== a.team && u.alive && u.seenBy && t - u.seenBy[a.team] < 1.2 && u.lastSeen) this.note(u, u.lastSeen.x, u.lastSeen.y, u.lastSeen.z, 'minimapa', .78, { vx: u.vx * .5, vz: u.vz * .5 }); }
    if (sim.tickN % 40 === 0) for (const [k, m] of this.mem) if (this.confOf(m) < .05) this.mem.delete(k);
  }
  isVis(u) { const s = this.seen.get(u.id); return !!(s && s.vis); }
}
