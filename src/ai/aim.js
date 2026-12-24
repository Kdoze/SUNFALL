// Mira humanizada: o bot enxerga o alvo com atraso, move a mão com aceleração limitada,
// erra o rastreamento, corrige em excesso e sofre recuo. Nenhuma chance de acerto é sorteada.
import { clamp, angleDiff, wrapAngle, yawTo, DEG } from '../core/math.js';

export class Aim {
  constructor(bot) { this.b = bot; const a = bot.a; this.yaw = a.yaw; this.pitch = 0; this.vy = 0; this.vp = 0; this.ny = 0; this.np = 0; this.biasY = 0; this.biasP = 0; this.err = 9; this.acq = 0; this.tgt = null; this.lag = .12; this.wY = 0; this.wP = 0; this.headBias = bot.rng.next(); this.ch = 0; }
  // Posição percebida: amostra do histórico do alvo com atraso de reação + extrapolação da velocidade percebida.
  perceived(u) {
    const b = this.b, sim = b.sim, H = u.hist, D = b.diff; if (!H || H.length < 3) return { x: u.x, y: u.y, z: u.z, vx: u.vx || 0, vz: u.vz || 0 };
    const t = sim.time - this.lag; let i = H.length - 1; while (i > 0 && H[i].t > t) i--; const h = H[i], k = Math.min(.35, sim.time - h.t) * (D.lead * .75 + b.p.predict * .3); return { x: h.x + h.vx * k, y: h.y + (u.y - h.y) * .7, z: h.z + h.vz * k, vx: h.vx, vz: h.vz };
  }
  // Direção desejada para atingir o alvo com a arma/habilidade atual.
  at(u, speed = 0, grav = 0, part = 'body') {
    const b = this.b, a = b.a, p = this.perceived(u), ox = a.x + Math.cos(a.yaw) * .22, oy = a.y + (a.mecha ? 2.5 : a.crouch ? 1.05 : 1.5), oz = a.z - Math.sin(a.yaw) * .22; let hy = part === 'feet' ? .25 : part === 'head' ? (u.crouch ? 1 : u.height - .2) : u.height * .62; if (u.kind === 'structure') hy = Math.min(u.height * .5, 2.6); let tx = p.x, ty = p.y + hy, tz = p.z;
    let d = Math.hypot(tx - ox, ty - oy, tz - oz); if (speed) { for (let i = 0; i < 2; i++) { const T = d / speed * (b.diff.lead * .8 + b.p.predict * .25); tx = p.x + p.vx * T; tz = p.z + p.vz * T; d = Math.hypot(tx - ox, ty - oy, tz - oz); } if (grav) ty += grav * .5 * (d / speed) ** 2; }
    return { yaw: yawTo(tx - ox, tz - oz), pitch: Math.atan2(ty - oy, Math.hypot(tx - ox, tz - oz)), d };
  }
  setTarget(u) { if (u !== this.tgt) { this.tgt = u; const r = this.b.diff.react; this.lag = this.b.rng.range(r[0], r[1]) * .42 * (1.18 - this.b.p.reflex * .36); this.acq = 0; this.headBias = this.b.rng.next(); this.biasY = this.b.rng.gauss(0, 2.2) * DEG * (1 + this.b.diff.flick); this.biasP = this.b.rng.gauss(0, 1.3) * DEG; } }
  // Move a mira para (yaw, pitch) desejados. `combat` ativa ruído de rastreamento.
  update(dt, wy, wp, combat, dist = 20, tv = 0) {
    const b = this.b, a = b.a, D = b.diff, pr = b.p.prec; let ty = wy, tp = wp;
    if (combat) {
      // Ruído correlacionado (tremor + erro de leitura), maior sob pressão e contra alvos rápidos
      const press = clamp((b.pressure || 0), 0, 1), A = D.trackErr * (1.3 - pr * .55) * (.55 + tv * .085) * (1 + press * .5) * (a.fx.blind ? 1 + a.fx.blind * 3.5 : 1) * DEG * clamp(16 / Math.max(5, dist), .4, 1.6), th = 3.6;
      this.ny += -this.ny * th * dt + A * Math.sqrt(2 * th * dt) * b.rng.gauss(); this.np += -this.np * th * dt + A * .55 * Math.sqrt(2 * th * dt) * b.rng.gauss();
      this.acq += dt; const dec = Math.exp(-dt * (2.2 + D.level * .9)); this.biasY *= dec; this.biasP *= dec; ty += this.ny + this.biasY; tp += this.np + this.biasP;
    } else { this.ny *= 1 - 3 * dt; this.np *= 1 - 3 * dt; }
    // Recuo da arma: o cano sobe de verdade; o bot compensa parcialmente
    this.yaw += a.kickY; this.pitch += a.kickP; a.kickP = a.kickY = 0;
    const k = D.acc * (combat ? 1 : .55), damp = combat ? 1.62 - D.flick : 2; // sub-amortecido => correções excessivas
    const ey = angleDiff(this.yaw, ty), ep = tp - this.pitch, maxA = 95 + D.level * 28, maxV = D.turn * DEG * (combat ? 1 : .5);
    this.vy += clamp(k * k * ey - damp * k * this.vy, -maxA, maxA) * dt; this.vp += clamp(k * k * ep - damp * k * this.vp, -maxA, maxA) * dt; this.vy = clamp(this.vy, -maxV, maxV); this.vp = clamp(this.vp, -maxV * .7, maxV * .7);
    this.yaw = wrapAngle(this.yaw + this.vy * dt); this.pitch = clamp(this.pitch + this.vp * dt, -1.45, 1.45); this.err = Math.hypot(angleDiff(this.yaw, wy) * Math.cos(this.pitch), this.pitch - wp); a.yaw = this.yaw; a.pitch = this.pitch;
  }
  // Decide apertar o gatilho pelo que o bot vê, não por garantia de acerto.
  wantsFire(dt, u, d) {
    const b = this.b, a = b.a, w = a.weapon; if (this.acq < .06 + this.lag * .5) return false; const size = Math.atan2(u.radius + (w.splash ? w.splash * .55 : w.pellets ? .5 : .1), d), tol = size * (w.auto ? 1.9 : 1.15) * (1.35 - b.p.patience * .5) + (w.kind === 'sniper' ? 0 : .008); return this.err < tol;
  }
}
