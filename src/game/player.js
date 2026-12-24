// Jogador humano: teclado/mouse → mesma estrutura de comandos usada pelos bots, além da câmera sobre o ombro.
import { T, G } from '../render/gfx.js';
import { clamp, clamp01, damp, dampAngle, lerp, dirFrom, wrapAngle, angleDiff, fwdX, fwdZ, rightX, rightZ, yawTo, dist2 } from '../core/math.js';
import { firstUnit, shotOrigin } from '../sim/combat.js';
const V = new T.Vector3(), D = {}, D2 = {}, HIT = {}, OUT = {}, O = {}, S = Math.sin;
const EDGE = ['jump', 'dash', 'reload', 'melee', 'interact', 'recall'];

// Tab fica de fora para não prender o Alt + Tab
const GRAB = ['Escape', 'ControlLeft', 'ShiftLeft', 'Space', 'Digit1', 'Digit2', 'Digit3', 'Digit4', ...[...'WASDQERFBMGVZXCNT'].map(k => 'Key' + k)];
export class Input {
  constructor(canvas, store) {
    this.canvas = canvas; this.store = store; this.down = new Set(); this.on = {}; this.mx = 0; this.my = 0; this.lmb = false; this.rmb = false; this.locked = false; this.enabled = false; this.cap = null; this.map = {}; this.remap();
    addEventListener('keydown', e => this.key(e, true)); addEventListener('keyup', e => this.key(e, false)); addEventListener('blur', () => this.release()); document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; if (!this.locked) { this.release(); if (this.onUnlock) this.onUnlock(); } });
    document.addEventListener('mousemove', e => { if (!this.locked) return; if (Math.abs(e.movementX) > 700 || Math.abs(e.movementY) > 700) return; this.mx += e.movementX; this.my += e.movementY; });
    document.addEventListener('mousedown', e => this.mouse(e, true)); document.addEventListener('mouseup', e => this.mouse(e, false)); document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('wheel', e => { if (this.locked && this.onWheel) this.onWheel(Math.sign(e.deltaY)); }, { passive: true });
  }
  remap() { this.map = {}; const b = this.store.binds; for (const k in b) if (b[k]) (this.map[b[k]] ||= []).push(k); }
  key(e, dn) {
    if (this.cap && dn) { e.preventDefault(); const f = this.cap; this.cap = null; f(e.code); return; } const tx = e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || ''); if (tx) return; const A = this.map[e.code]; if (this.enabled && (A || e.code === 'Tab' || e.code === 'Space' || (e.ctrlKey && e.code !== 'KeyR'))) e.preventDefault(); if (e.repeat) return; if (e.code === 'Escape' && dn && this.onEsc) { this.onEsc(e); return; } this.act(A, dn);
  }
  mouse(e, dn) { if (this.cap && dn && e.button > 0) { e.preventDefault(); const f = this.cap; this.cap = null; f('Mouse' + e.button); return; } if (!this.locked) return; if (e.button === 0) { this.lmb = dn; if (dn && this.onFire) this.onFire(); } else if (e.button === 2) { this.rmb = dn; if (dn && this.onAim) this.onAim(); } else this.act(this.map['Mouse' + e.button], dn); e.preventDefault(); }
  act(A, dn) { if (!A) return; for (const k of A) { if (dn) { if (this.down.has(k)) continue; this.down.add(k); } else if (!this.down.delete(k)) continue; if (this.enabled && this.onAct) this.onAct(k, dn); } }
  release() { const L = [...this.down]; this.down.clear(); this.lmb = this.rmb = false; if (this.onAct) for (const k of L) this.onAct(k, false); }
  // Tela cheia com captura de teclado: impede que Ctrl + W (agachar + avançar) feche a aba no Chrome e no Edge.
  full(on = true) {
    const D = document, R = D.documentElement, keys = () => { if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(GRAB).catch(() => {}); }; if (!on) { if (D.fullscreenElement) D.exitFullscreen().catch(() => {}); return; } if (D.fullscreenElement) return keys(); if (!R.requestFullscreen) return;
    try { const p = R.requestFullscreen(); if (p && p.then) p.then(keys, () => {}); } catch { /* sem tela cheia */ }
  }
  // O pedido de tela cheia gasta o gesto do usuário; por isso o mouse é capturado antes.
  async take(full) { await this.lock(); if (full) this.full(); }
  async lock() { if (this.locked) return; const c = this.canvas; for (const o of [{ unadjustedMovement: true }, undefined]) { try { await (o ? c.requestPointerLock(o) : c.requestPointerLock()); return; } catch { /* tenta sem a opção; se falhar, o jogo pede um clique */ } } }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
}

export class Player {
  constructor(ses, a) { this.s = ses; this.a = a; this.st = ses.store.settings; this.yaw = a.yaw; this.pitch = -.05; this.rec = 0; this.recY = 0; this.buf = {}; this.cast = -1; this.hold = -1; this.aimTog = false; this.dist = 3.2; this.sh = 1; this.fov = this.st.fov; this.py = a.y; this.px = a.x; this.pz = a.z; this.cd = 3.2; this.sprintK = 0; this.rollK = 0; this.sway = 0; this.spec = null; this.specI = 0; this.item = -1; this.free = null; this.hitK = 0; this.hx = 0; this.hy = 0; this.lead = 0; this.auto = false; this.cam = new T.Vector3(a.x, a.y + 3, a.z); this.tgt = null; this.castAim = null; this.dip = 0; this.stormT = 0; }
  get ground() { const h = this.hold; return h >= 0 && this.a.abilities[h] && this.a.abilities[h].def.ground; }
  // Eventos de tecla
  action(k, dn) {
    const a = this.a, st = this.st, S0 = this.s; if (k.startsWith('ab')) { const i = +k[2] - 1; if (dn) { if (S0.input.down.has('rank')) { S0.rankUp(i); return; } if (!a.alive) return; const ab = a.abilities[i]; if (!ab.rank && !a.mecha) { S0.hud && S0.hud.deny(i, a.points && S0.sim.canRank(a, i) ? 'evolua' : 'bloqueada'); return; } if (st.quickcast === 'soltar' && ab.def.ground && !a.mecha) this.hold = i; else this.cast = i; } else if (this.hold === i) { this.cast = i; this.hold = -1; } return; }
    if (!dn) return; if (EDGE.includes(k)) this.buf[k] = S0.sim.time; else if (k === 'shoulder') this.sh *= -1; else if (k.startsWith('item')) this.item = +k[4] - 1; else if (k === 'inspect') S0.eng.view.inspect = 1; else if (k === 'emote') { if (a.alive && a.grounded && !a.channel && S0.sim.time - a.lastShot > .6) { a.act = { k: 'emote', id: 'taunt', t: S0.sim.time, n: 0 }; S0.sim.ev('voice', a, { k: 'kill' }); } }
  }
  cancelHold() { if (this.hold >= 0) { this.hold = -1; return true; } return false; }
  // Olhar: por quadro, sem atraso
  look(dt) {
    const I = this.s.input, a = this.a, st = this.st; const z = this.aimK || 0, sens = .0021 * st.sens * lerp(1, st.sensAim * (this.fov / st.fov), z); if (this.s.hud && this.s.hud.look(I.mx, I.my)) { I.mx = I.my = 0; return; } const dx = I.mx * sens, dy = I.my * sens * (st.invertY ? -1 : 1); I.mx = I.my = 0; if (!this.s.live || (this.auto && !this.free)) { if (this.auto && !this.free) { this.yaw = a.yaw; this.pitch = a.pitch; } return; } if (this.free) { this.yaw = wrapAngle(this.yaw - dx); this.pitch = clamp(this.pitch - dy, -1.45, 1.4); return; } this.yaw = wrapAngle(this.yaw - dx); this.pitch = clamp(this.pitch - dy, -1.45, 1.4); if (dy > 0) this.rec = Math.max(0, this.rec - dy); if (Math.abs(dx) > 0) this.recY *= .9;
    // Recuo: sobe com o disparo e volta quando o jogador para de atirar
    const kp = a.kickP, ky = a.kickY; a.kickP = a.kickY = 0; this.pitch = Math.min(1.4, this.pitch + kp); this.yaw = wrapAngle(this.yaw + ky); this.rec += kp; this.recY += ky; if (this.s.sim.time - a.lastShot > .13) { const k = 1 - Math.exp(-7 * dt), r = this.rec * k, y = this.recY * k; this.pitch -= r; this.rec -= r; this.yaw = wrapAngle(this.yaw - y); this.recY -= y; }
  }
  // Ponto do mundo sob a mira (parte da câmera; o tiro sai do personagem)
  trace() {
    const c = this.cam, d = dirFrom(this.yaw, this.pitch, D), a = this.a, col = this.s.sim.map.col, pre = Math.max(0, (a.x - c.x) * d.x + (a.y + 1.4 - c.y) * d.y + (a.z - c.z) * d.z) * .9; const ox = c.x + d.x * pre, oy = c.y + d.y * pre, oz = c.z + d.z * pre; const w = col.raycast(ox, oy, oz, d.x, d.y, d.z, 220, OUT, a.team); firstUnit(this.s.sim, ox, oy, oz, d.x, d.y, d.z, w, u => u !== a && u.alive && !(u.fx && u.fx.stealth && u.team !== a.team && !u.fx.reveal), 0, HIT); const t = HIT.u ? HIT.t : w; this.tgt = HIT.u; this.tHead = HIT.head; this.tD = t + pre; return { x: ox + d.x * t, y: oy + d.y * t, z: oz + d.z * t, t: t + pre };
  }
  // Comandos do passo fixo de simulação
  apply() {
    const a = this.a, I = this.s.input, inp = a.input, sim = this.s.sim, t = sim.time, live = this.s.live && I.enabled && !this.s.paused; if (this.auto) return; const dn = k => live && I.down.has(k); a.shoulder = this.sh; if (a.mecha) a.shoulder = 1;
    let f = (dn('fwd') ? 1 : 0) - (dn('back') ? 1 : 0), r = (dn('right') ? 1 : 0) - (dn('left') ? 1 : 0); const l = Math.hypot(f, r) || 1; f /= l; r /= l; inp.mx = fwdX(this.yaw) * f + rightX(this.yaw) * r; inp.mz = fwdZ(this.yaw) * f + rightZ(this.yaw) * r; inp.fire = live && I.lmb && this.hold < 0; inp.aim = live && (this.st.holdAim ? I.rmb : this.aimTog); inp.jumpHold = dn('jump'); inp.mantle = dn('jump') || dn('fwd'); inp.crouch = dn('crouch') || dn('crouch2');
    for (const k of EDGE) if (this.buf[k] !== undefined) { if (live && t - this.buf[k] < .16) { inp[k] = true; if (k !== 'dash' || a.stam >= 1 || a.warp > t) delete this.buf[k]; } else delete this.buf[k]; }
    // Direção do tiro converge para o ponto sob a mira
    const p = this.trace(), o = shotOrigin(a, O); let dx = p.x - o.x, dy = p.y - o.y, dz = p.z - o.z; const dd = Math.hypot(dx, dy, dz), dot = (dx * D.x + dy * D.y + dz * D.z) / (dd || 1); if (dd > 1.6 && dot > .5) { const h = Math.hypot(dx, dz); a.yaw = yawTo(dx, dz); a.pitch = Math.atan2(dy, h); } else { a.yaw = this.yaw; a.pitch = this.pitch; }
    if (this.cast >= 0) { const i = this.cast; this.cast = -1; if (live) { inp.cast = i; const ab = a.abilities[i]; if (ab.rank && ab.cd > 0 && !(ab.def.id === 'zero' && a.zero)) this.s.hud && this.s.hud.deny(i, 'recarga'); } } if (this.item >= 0) { inp.item = this.item; this.item = -1; }
  }
  // Câmera por quadro
  camera(dt, al) {
    const E = this.s.eng, cam = E.cam, a = this.a, st = this.st, sim = this.s.sim, view = E.view; if (sim.over) return this.endCam(dt); if (this.free) return this.freeCam(dt); if (!a.alive && !a.reviving) return this.deadCam(dt); this.spec = null; const v = view.byId.get(a), x = v ? v.x : a.x, z = v ? v.z : a.z, yT = v ? v.y : a.y; if (this.wasDead) { this.wasDead = false; this.yaw = a.team ? Math.PI / 2 : -Math.PI / 2; this.pitch = -.05; this.py = yT; }
    const mech = !!a.mecha, aim = a.input.aim && !a.channel && !mech ? 1 : 0, scope = a.def.weapon.kind === 'sniper'; this.aimK = damp(this.aimK || 0, aim, 15, dt); const zk = this.aimK; this.shK = damp(this.shK ?? 1, this.sh, 11, dt); this.py = Math.abs(yT - this.py) > 3 ? yT : damp(this.py, yT, a.grounded ? 20 : 34, dt); this.cr = damp(this.cr || 0, a.crouch || a.sliding ? 1 : 0, 12, dt);
    const cy = this.yaw, cp = this.pitch, d = dirFrom(cy, cp, D), rx = rightX(cy), rz = rightZ(cy); const h = lerp(1.62, 1.12, this.cr) + (mech ? 1.35 : 0) + (a.ride ? .1 : 0), off = lerp(.62, .5, zk) * this.shK * (mech ? 1.8 : 1), back = (mech ? 6 : lerp(3.25, scope ? .9 : 1.65, zk)) + (a.ride ? 1.4 : 0) + this.sprintK * .25; this.dip = damp(this.dip, a.landT > 0 ? -.13 : 0, a.landT > 0 ? 24 : 9, dt); const px = x, pyy = this.py + h + .12 + this.dip, pz = z; const col = sim.map.col;
    // Ombro e recuo só vão até onde não há parede
    let so = off; { const s = Math.sign(off) || 1, w = col.raycast(px, pyy, pz, rx * s, 0, rz * s, Math.abs(off) + .25, null, a.team); so = s * Math.min(Math.abs(off), Math.max(0, w - .25)); } this.so = damp(this.so ?? so, so, 22, dt); const ox = px + rx * this.so, oy = pyy, oz = pz + rz * this.so; let L = back; for (const [u, q] of [[0, 0], [.18, 0], [-.18, 0], [0, .16], [0, -.12]]) { const w = col.raycast(ox + rx * u, oy + q, oz + rz * u, -d.x, -d.y, -d.z, back + .22, null, a.team); L = Math.min(L, Math.max(.25, w - .22)); } this.cd = L < this.cd ? damp(this.cd, L, 40, dt) : damp(this.cd, L, 6, dt); const q = this.cd;
    let X = ox - d.x * q, Y = oy - d.y * q + (1 - Math.min(1, q / 2)) * .12, Z = oz - d.z * q; this.cam.set(X, Y, Z);
    // Tremor e balanço (respeitam a opção de acessibilidade)
    const sp = Math.hypot(a.vx, a.vz); this.sprintK = damp(this.sprintK, a.sprint > .5 && sp > 6 ? 1 : 0, 4, dt); const sh = Math.min(1, E.fx.shake) ** 1.4 * st.shake, t = G.uTime.value; const nx = (S(t * 47) + S(t * 71 + 1)) * .5 * sh, ny = (S(t * 53 + 2) + S(t * 83)) * .5 * sh; X += rx * nx * .1; Y += ny * .1; Z += rz * nx * .1; cam.position.set(X, Y, Z); this.hitK = Math.max(0, this.hitK - dt * 6); const hk = this.hitK * st.shake; this.rollK = damp(this.rollK, (a.sliding ? .03 * this.shK : 0) - clamp((a.vx * rx + a.vz * rz) * .0016, -.014, .014), 8, dt); cam.rotation.set(cp + ny * .012 + hk * this.hy * .02, cy + nx * .012 + hk * this.hx * .02, this.rollK * (st.motion ? 1 : 0) + nx * .008, 'YXZ');
    const zoom = lerp(1, scope ? a.weapon.zoom || 3 : a.weapon.zoom || 1.25, zk), dashK = a.dashT > 0 ? 1 : 0; this.dk = damp(this.dk || 0, dashK, 16, dt); const f = 2 * Math.atan(Math.tan(st.fov * Math.PI / 360) / zoom) * 180 / Math.PI + (st.motion ? this.sprintK * 3 + this.dk * 6 : 0); if (Math.abs(f - this.fov) > .02) { this.fov = f; E.setFov(f); } view.hideNear = q < .9 || (scope && zk > .82); this.scope = scope && zk > .82;
  }
  // Fim de partida: a câmera circula o Coração Solar que caiu
  endCam(dt) { const E = this.s.eng, cam = E.cam, c = this.s.sim.structs.find(q => q.kind2 === 'core' && q.team !== this.s.sim.winner), k = this.endK = (this.endK || 0) + dt, an = (c.team ? Math.PI : 0) + .5 + k * .16, r = 15 - Math.min(3, k * .5); this.scope = false; E.view.hideNear = false; cam.position.set(c.x + Math.cos(an) * r, c.y + 6.2, c.z + Math.sin(an) * r); cam.lookAt(c.x, c.y + 3.6, c.z); this.cam.copy(cam.position); if (this.fov !== 80) { this.fov = 80; E.setFov(80); } }
  deadCam(dt) {
    const E = this.s.eng, cam = E.cam, a = this.a, view = E.view, sim = this.s.sim; this.wasDead = true; view.hideNear = false; this.scope = false; this.hold = -1; this.aimK = 0; const dT = view.byId.get(a) ? view.byId.get(a).deadT : 9; const mates = sim.agents.filter(q => q.team === a.team && q.alive); let u = a; if (dT > 2.6 && mates.length) u = this.spec = mates[((this.specI % mates.length) + mates.length) % mates.length]; if (this.lastSpec !== u && u !== a) this.yaw = u.yaw; else if (u !== a) this.yaw = dampAngle(this.yaw, u.yaw, 1.4, dt); const v = view.byId.get(u), x = v ? v.x : u.x, z = v ? v.z : u.z; let y = (v ? v.y : u.y) + 1.6; if (u !== a) this.pitch = damp(this.pitch, -.2, 2, dt); const d = dirFrom(this.yaw, Math.min(this.pitch, u === a ? -.35 : .4), D), w = sim.map.col.raycast(x, y, z, -d.x, -d.y, -d.z, 5, null, -1), L = Math.max(.6, Math.min(4.6, w - .25)); if (L < 1.7 && u !== a) y += 1.7 - L; V.set(x - d.x * L, y - d.y * L, z - d.z * L); if (this.lastSpec !== u) { cam.position.copy(V); this.lastSpec = u; } else cam.position.lerp(V, 1 - Math.exp(-14 * dt)); this.cam.copy(cam.position); cam.lookAt(x, y - (u === a ? .8 : 0), z); if (Math.abs(this.fov - this.st.fov) > .1) { this.fov = this.st.fov; E.setFov(this.fov); } this.py = a.y;
  }
  // Câmera livre do modo observador
  freeCam(dt) { const I = this.s.input, E = this.s.eng, cam = E.cam, F = this.free, dn = k => I.down.has(k), sp = (dn('dash') ? 60 : 22) * dt; if (F.follow && F.follow.alive) { const v = E.view.byId.get(F.follow), d = dirFrom(this.yaw, this.pitch, D), w = this.s.sim.map.col.raycast(v.x, v.y + 1.7, v.z, -d.x, -d.y, -d.z, 5.4, null, -1), L = Math.max(.6, Math.min(5, w - .3)); cam.position.set(v.x - d.x * L, v.y + 1.7 - d.y * L, v.z - d.z * L); F.x = cam.position.x; F.y = cam.position.y; F.z = cam.position.z; } else { const d = dirFrom(this.yaw, this.pitch, D), f = (dn('fwd') ? 1 : 0) - (dn('back') ? 1 : 0), r = (dn('right') ? 1 : 0) - (dn('left') ? 1 : 0), u = (dn('jump') ? 1 : 0) - (dn('crouch') || dn('crouch2') ? 1 : 0); F.x += (d.x * f + rightX(this.yaw) * r) * sp; F.y += (d.y * f + u) * sp; F.z += (d.z * f + rightZ(this.yaw) * r) * sp; F.y = Math.max(this.s.sim.map.terrain.height(F.x, F.z) + .5, F.y); cam.position.set(F.x, F.y, F.z); } this.cam.copy(cam.position); cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); if (this.fov !== this.st.fov) { this.fov = this.st.fov; E.setFov(this.fov); } }
  hurt(src, v) { this.hitK = Math.min(1, this.hitK + v / 160); if (src) { const an = angleDiff(this.yaw, yawTo(src.x - this.a.x, src.z - this.a.z)); this.hx = -S(an); this.hy = Math.cos(an) > 0 ? 1 : -1; } }
  // O que o humano realmente vê: cone da câmera, distância, folhagem e linha de visão
  sees(u) { const c = this.s.eng.cam, dx = u.x - c.position.x, dy = u.y + 1.2 - c.position.y, dz = u.z - c.position.z, d = Math.hypot(dx, dy, dz); if (d > 95) return false; const f = this.s.eng.fw; if ((dx * f.x + dy * f.y + dz * f.z) / (d || 1) < .52) return false; const col = this.s.sim.map.col; return col.los(c.position.x, c.position.y, c.position.z, u.x, u.y + 1.5, u.z, this.a.team) || col.los(c.position.x, c.position.y, c.position.z, u.x, u.y + .7, u.z, this.a.team); }
}
export { clamp01, D2, dist2 };
