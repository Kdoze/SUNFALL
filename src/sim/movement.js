// Movimentação do agente: corrida, sprint, deslize, esquiva, saltos, wall jump, escalada, bordas e trilhos.
import { MOVE as M } from '../data/config.js';
import { clamp, wrapAngle, fwdX, fwdZ } from '../core/math.js';

const G = {}, R = {};
export function useStamina(a, n = 1) { if (a.stam < n) return false; a.stam -= n; a.stamT = M.staminaDelay; return true; }
export const airborne = a => !a.grounded && !a.ride;

export function stepMovement(sim, a, dt) {
  const { col, terrain } = sim.map, inp = a.input, fx = a.fx, st = a.stats;
  // Stamina
  if (a.stamT > 0) a.stamT -= dt; else if (a.stam < st.stamina) a.stam = Math.min(st.stamina, a.stam + dt / M.staminaRegen * (1 + st.stamRegen + (a.inDim ? a.inDim.stam : 0)));
  a.landT = Math.max(0, a.landT - dt); a.wallT = Math.max(0, a.wallT - dt); a.slideCd = Math.max(0, a.slideCd - dt); a.knockT = Math.max(0, a.knockT - dt);
  const lock = fx.stun || a.lockT > 0; if (a.lockT > 0) a.lockT -= dt;
  if (a.ride) { if (stepRide(sim, a, dt, lock)) return; }
  // Plataforma móvel
  if (a.grounded && a.plat) { if (a.plat.off || a.plat.gone) a.plat = null; else { a.x += (a.plat.vx || 0) * dt; a.z += (a.plat.vz || 0) * dt; a.y += (a.plat.vy || 0) * dt; } }
  if (a.mantle) { stepMantle(a, dt); return; }
  if (a.ledge) { if (stepLedge(sim, a, dt, lock)) return; }

  let mx = inp.mx, mz = inp.mz; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
  if (lock || fx.root || (a.channel && !a.channel.free)) { mx = mz = 0; }
  const moving = mx * mx + mz * mz > .01;
  // Agachar / deslizar
  const sp = Math.hypot(a.vx, a.vz), wantC = inp.crouch && !lock;
  if (wantC && !a.crouch && a.grounded && sp > M.slideMin && a.slideCd <= 0 && a.dashT <= 0 && !fx.root) { a.sliding = true; a.slideT = 0; const k = Math.min(Math.max(sp, Math.min(sp + M.slideBoost, 12.4)), 13.5) / sp; a.vx *= k; a.vz *= k; sim.ev('slide', a); }
  a.crouch = wantC; if (!wantC || !a.grounded || sp < M.slideStop || a.dashT > 0) a.sliding = false;
  /* A recarga só começa a contar quando o deslize termina: encadear esquiva e agachar não o prolonga */
  if (a.sliding) a.slideCd = M.slideCd;
  // Sprint progressivo fora de combate
  const f = moving ? mx * fwdX(a.yaw) + mz * fwdZ(a.yaw) : 0;
  const canSprint = moving && f > .35 && !inp.fire && !inp.aim && !a.crouch && !a.zero && !a.fuse && !a.channel && sim.time - a.lastShot > .7 && sim.time - a.lastAgentHit > 1.6 && !a.firingSlow;
  a.sprintT = canSprint ? Math.min(a.sprintT + dt, 2) : 0; a.sprint = clamp((a.sprintT - M.sprintDelay * .4) / .8, 0, 1);
  let speed = st.speed * fx.speedMul * (1 + (M.sprintMult - 1) * a.sprint);
  if (a.crouch && !a.sliding) speed *= M.crouchMult; else if (f < -.3) speed *= M.backMult; else if (f < .3) speed *= M.strafeMult;
  if (inp.aim && a.aimT > .3) speed *= .72; if (a.zero) speed *= 1 - a.zero.slow; if (a.fuse || (a.channel && a.channel.free)) speed *= .55; if (a.inWater) speed *= M.waterMult;

  // Esquiva direcional
  if (inp.dash && !lock && !fx.root && !fx.tar && a.dashT <= 0 && (!a.channel || a.channel.free) && (a.warp > sim.time || useStamina(a))) {
    const W = a.warp > sim.time ? a.def.passive.dist : 0; if (a.force && a.force.pull) a.force = null;
    let dx = mx, dz = mz; if (!moving) { dx = fwdX(a.yaw); dz = fwdZ(a.yaw); } const l = Math.hypot(dx, dz);
    a.dashX = dx / l; a.dashZ = dz / l; a.dashT = M.dashTime; a.dashV = (a.grounded || W ? M.dash : M.airDash) * (.6 + .4 * fx.speedMul) * (W || 1); if (W) { a.warp = 0; sim.ev('afterimage', a, { dx: a.dashX, dz: a.dashZ }); } if (!a.grounded) a.vy = Math.max(a.vy, 1.5);
    a.lastDash = sim.time; a.techCount++; sim.onDash(a); sim.ev('dash', a);
  }
  // Saltos
  if (a.grounded) a.coyote = .12; else a.coyote -= dt;
  if (inp.jump) a.jumpBuf = .12; else a.jumpBuf -= dt;
  if (a.jumpBuf > 0 && !lock && !fx.root) {
    if (a.coyote > 0) { a.vy = M.jump * (1 + st.jump); if (a.plat) { a.vx += a.plat.vx || 0; a.vz += a.plat.vz || 0; } a.grounded = false; a.plat = null; a.coyote = 0; a.jumpBuf = 0; a.dbl = true; sim.ev('jump', a); }
    else if (a.wallT > 0 && a.wallN && useStamina(a)) { a.vy = M.wallJump * (1 + st.jump * .5); a.vx = a.vx * .45 + a.wallN.x * M.wallPush + mx * 2.5; a.vz = a.vz * .45 + a.wallN.z * M.wallPush + mz * 2.5; a.wallT = 0; a.jumpBuf = 0; a.dbl = true; a.specialAir = sim.time; a.techCount++; sim.ev('walljump', a); }
    else if (a.dbl && useStamina(a)) { a.vy = M.doubleJump * (1 + st.jump); a.dbl = false; a.jumpBuf = 0; a.specialAir = sim.time; if (moving) { const s = Math.hypot(a.vx, a.vz); a.vx = a.vx * .5 + mx * Math.max(s, speed) * .5; a.vz = a.vz * .5 + mz * Math.max(s, speed) * .5; } a.techCount++; sim.ev('doublejump', a); }
  }
  // Velocidade horizontal
  if (a.dashT > 0) { a.dashT -= dt; a.vx = a.dashX * a.dashV; a.vz = a.dashZ * a.dashV; if (a.dashT <= 0) { const e = a.grounded ? Math.min(a.dashV, speed * 1.25) : a.dashV * .72; a.vx = a.dashX * e; a.vz = a.dashZ * e; } }
  else if (a.force) { const q = a.force; q.t -= dt; a.vx = q.vx; a.vz = q.vz; if (q.vy !== undefined) a.vy = q.vy; if (q.t <= 0) { a.force = null; const k = q.keep ?? .4; a.vx *= k; a.vz *= k; } }
  else if (a.grounded) {
    if (a.sliding) {
      const n = terrain.normal(a.x, a.z, G); if (!a.gcol) { a.vx += n.x * 15 * dt; a.vz += n.z * 15 * dt; }
      /* O comando só curva a trajetória, nunca empurra; ladeira abaixo dura mais, mas o atrito cresce até parar */
      let s = Math.hypot(a.vx, a.vz) || 1; const down = a.gcol ? 0 : (n.x * a.vx + n.z * a.vz) / s, hill = down > .1; a.slideT += dt * (hill ? M.slideDown : 1); const over = Math.max(0, a.slideT - M.slideTime); let ux = a.vx / s, uz = a.vz / s;
      if (moving) { const c = ux * mz - uz * mx, al = ux * mx + uz * mz, r = clamp(Math.abs(al) > .999 ? 0 : Math.atan2(c, al), -M.slideTurn * dt, M.slideTurn * dt), q = Math.cos(r), w = Math.sin(r), x = ux * q - uz * w; uz = ux * w + uz * q; ux = x; if (al < -.3) s = Math.max(0, s - 9 * dt); }
      s = Math.min(14, Math.max(0, s - (M.slideFriction + s * M.slideDrag + over * 16) * dt)); a.vx = ux * s; a.vz = uz * s;
    } else {
      const ctl = a.knockT > 0 ? .25 : 1;
      const tx = mx * speed, tz = mz * speed, dx = tx - a.vx, dz = tz - a.vz, d = Math.hypot(dx, dz), ac = (moving ? M.accel : M.accel * .85) * dt * ctl, k = d > ac ? ac / d : 1;
      a.vx += dx * k; a.vz += dz * k;
    }
  } else if (moving) {
    // Aceleração aérea preserva o impulso acumulado
    const cur = a.vx * mx + a.vz * mz, add = clamp(speed - cur, 0, M.airAccel * dt * (a.knockT > 0 ? .4 : 1)); a.vx += mx * add; a.vz += mz * add;
  }
  // Integração com subpassos
  const dist = Math.hypot(a.vx, a.vz) * dt, n = Math.max(1, Math.ceil(dist / .35)), h = dt / n, H = a.crouch ? M.crouchH : a.height;
  let wasG = a.grounded, hitWall = false;
  for (let i = 0; i < n; i++) {
    const ox = a.x, oz = a.z; a.x += a.vx * h; a.z += a.vz * h;
    const hits = col.resolve(a, a.radius, a.y + M.step, a.y + H, R, a.team);
    if (hits) { hitWall = true; const vn = a.vx * R.nx + a.vz * R.nz; if (vn < 0) { a.vx -= R.nx * vn; a.vz -= R.nz * vn; } a.wallN = { x: R.nx, z: R.nz }; a.wallCol = R.col; if (!a.grounded) a.wallT = .22; }
    // Paredão do terreno
    const th = terrain.height(a.x, a.z);
    if (th > a.y + .02) {
      const nn = terrain.normal(a.x, a.z, G);
      if (nn.y < .64 && th > terrain.height(ox, oz) + .01) {
        const hl = Math.hypot(nn.x, nn.z) || 1, nx = nn.x / hl, nz = nn.z / hl, dn = (a.x - ox) * nx + (a.z - oz) * nz;
        if (dn < 0) { a.x -= nx * dn * 1.02; a.z -= nz * dn * 1.02; const vn = a.vx * nx + a.vz * nz; if (vn < 0) { a.vx -= nx * vn; a.vz -= nz * vn; } if (!a.grounded) { a.wallT = .22; a.wallN = { x: nx, z: nz }; } }
        if (terrain.height(a.x, a.z) > a.y + M.step + .4) { a.x = ox; a.z = oz; }
      }
    }
  }
  // Vertical
  const glide = !a.grounded && a.vy < -2.4 && inp.jumpHold && a.pas.glide;
  a.vy -= M.gravity * dt; if (glide) a.vy = Math.max(a.vy, -2.6); a.vy = Math.max(a.vy, -M.maxFall);
  if (a.grounded && a.vy < 0) a.vy = -1;
  let ny = a.y + a.vy * dt;
  if (a.vy > 0) { const c = col.ceiling(a.x, a.z, a.y + 1); if (ny + H > c) { ny = c - H; a.vy = 0; } }
  col.ground(a.x, a.z, Math.max(a.y, ny), M.step, .22, G);
  const gh = G.h, gc = G.col; let steep = false;
  if (!gc) { const nn = terrain.normal(a.x, a.z, R); steep = nn.y < .62; if (steep && ny <= gh + .1) { a.vx += nn.x * 26 * dt; a.vz += nn.z * 26 * dt; } }
  if (ny <= gh || (wasG && a.vy <= 0 && gh > ny - M.step && !steep)) {
    if (!wasG) { const v = -a.vy; a.landT = v > 13 ? .22 : .08; if (v > 5) sim.ev('land', a, { v }); a.fallV = v; }
    ny = gh; a.vy = Math.max(a.vy, 0) * 0; a.grounded = !steep; a.gcol = gc; a.plat = gc && gc.dyn ? gc : null; if (a.grounded) { a.dbl = true; if (a.onLand) { const cb = a.onLand; a.onLand = null; cb(); } }
  } else { a.grounded = false; a.gcol = null; a.plat = null; }
  a.y = ny; a.inWater = a.z > 148 && a.y < -.6 && terrain.height(a.x, a.z) < -.7;
  // Escalada de obstáculos e bordas
  if (hitWall && moving && !lock && a.dashT <= 0 && !a.sliding) tryMantle(sim, a, mx, mz, inp);
  if (a.y < -45 || !Number.isFinite(a.x + a.y + a.z)) { const s = sim.map.spawns[a.team]; a.x = s.x; a.y = s.y; a.z = s.z; a.vx = a.vy = a.vz = 0; }
}

function tryMantle(sim, a, mx, mz, inp) {
  const c = a.wallCol; if (!c || c.see || c.np || -(a.wallN.x * mx + a.wallN.z * mz) < .55) return;
  if (a.grounded && !inp.jumpHold && !inp.mantle) return;
  const col = sim.map.col, px = a.x - a.wallN.x * .85, pz = a.z - a.wallN.z * .85, max = a.grounded ? M.mantleMax : M.ledgeMax;
  col.ground(px, pz, a.y + max, 0, 0, G); const rise = G.h - a.y;
  if (rise <= M.step || rise > max) return;
  // Espaço livre acima da borda
  const p = { x: px, z: pz }; if (col.resolve(p, .3, G.h + .15, G.h + 1.6, R, a.team)) return;
  if (col.ceiling(px, pz, G.h + .1) < G.h + 1.6) return;
  if (rise > M.mantleMax || (a.vy < -6 && rise > 1.4)) { if (a.vy > 3) return; a.ledge = { x: px, z: pz, y: G.h, t: 0 }; a.vx = a.vy = a.vz = 0; a.y = G.h - 1.95; sim.ev('ledge', a); return; }
  a.mantle = { t: 0, d: .16 + rise * .1, x0: a.x, y0: a.y, z0: a.z, x1: px, y1: G.h, z1: pz, vx: mx, vz: mz }; a.techCount++; sim.ev('mantle', a);
}
function stepMantle(a, dt) {
  const m = a.mantle; m.t += dt; const k = clamp(m.t / m.d, 0, 1), up = clamp(k * 1.6, 0, 1), fw = clamp((k - .35) / .65, 0, 1);
  a.y = m.y0 + (m.y1 - m.y0) * up; a.x = m.x0 + (m.x1 - m.x0) * fw; a.z = m.z0 + (m.z1 - m.z0) * fw; a.vx = a.vz = a.vy = 0;
  if (k >= 1) { a.mantle = null; a.grounded = true; a.vx = m.vx * 5.5; a.vz = m.vz * 5.5; a.dbl = true; }
}
function stepLedge(sim, a, dt, lock) {
  const l = a.ledge; l.t += dt; a.vx = a.vy = a.vz = 0;
  if (lock || a.input.crouch) { a.ledge = null; return false; }
  const fw = a.input.mx * (l.x - a.x) + a.input.mz * (l.z - a.z);
  if (a.input.jump || (l.t > .22 && fw > .2)) { a.mantle = { t: 0, d: .4, x0: a.x, y0: a.y, z0: a.z, x1: l.x, y1: l.y, z1: l.z, vx: a.input.mx, vz: a.input.mz }; a.ledge = null; }
  return true;
}
// Tirolesas e trilhos aéreos
export function startRide(sim, a, ride) { a.ride = ride; a.ride.t = 0; a.ride.fx = a.x; a.ride.fy = a.y; a.ride.fz = a.z; a.grounded = false; a.plat = null; a.sliding = false; a.dashT = 0; a.force = null; sim.ev('ride', a, { kind: ride.kind }); }
export function ridePos(sim, r, o) {
  if (r.kind === 'zip') { const z = r.zip, t = r.d / z.len; o.x = z.a.x + (z.b.x - z.a.x) * t; o.z = z.a.z + (z.b.z - z.a.z) * t; o.y = z.a.y + (z.b.y - z.a.y) * t - Math.sin(t * Math.PI) * z.len * .018 - 2.3; }
  else { sim.map.skyrails[r.lane].at(r.d, o); o.y -= 2.3; }
  return o;
}
function stepRide(sim, a, dt, lock) {
  const r = a.ride, o = {}; r.t += dt;
  const lim = r.kind === 'zip' ? [0, r.zip.len] : sim.railRange(r.lane, a.team);
  const end = r.stop !== undefined ? (r.dir > 0 ? Math.min(lim[1], r.stop) : Math.max(lim[0], r.stop)) : (r.dir > 0 ? lim[1] : lim[0]);
  /* Embala depois do engate e freia nos últimos metros */
  const T0 = M.grabTime, ac = clamp((r.t - T0) / .85, 0, 1), left = Math.abs(end - r.d), spd = (r.kind === 'zip' ? M.zipSpeed : M.railSpeed) * (r.t < T0 ? .12 : .22 + .78 * ac * (2 - ac)) * clamp(.42 + left / 16, .42, 1); r.d += r.dir * spd * dt;
  const done = r.dir > 0 ? r.d >= end : r.d <= end; if (done) r.d = end;
  ridePos(sim, r, o); const q0 = clamp(r.t / T0, 0, 1), k = q0 * (2 - q0), hop = Math.sin(q0 * Math.PI) * .22;
  const ox = a.x, oz = a.z, oy = a.y; a.x = r.fx + (o.x - r.fx) * k; a.y = r.fy + (o.y - r.fy) * k + hop; a.z = r.fz + (o.z - r.fz) * k;
  if (q0 >= 1) { a.vx = (a.x - ox) / dt; a.vz = (a.z - oz) / dt; a.vy = clamp((a.y - oy) / dt, -8, 8); if (!r.on) { r.on = true; a.vy = 0; sim.ev('latch', a, { kind: r.kind }); } }
  if (done || a.input.jump || lock || a.input.crouch || sim.transportOff) {
    const cap = 15, s = Math.hypot(a.vx, a.vz), q = s > cap ? cap / s : 1; a.vx *= q; a.vz *= q; a.vy = a.input.jump ? 5 : Math.min(a.vy, 1); a.ride = null; a.dbl = true; a.jumpBuf = 0; if (r.on) { a.lastRide = sim.time; sim.ev('unride', a, { kind: r.kind, done }); }
  }
  return true;
}
