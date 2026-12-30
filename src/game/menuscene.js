// Cenário vivo do menu: agente em primeiro plano, moradores, trem passando, poeira e pássaros.
import { T, G, worldMat, depthMat } from '../render/gfx.js';
import { makeChar, SCALE } from '../render/characters.js';
import { Rig } from '../render/anim.js';
import { trainGeo } from '../render/creatures.js';
import { AGENTS, AGENT } from '../data/agents.js';
import { equippedSkin } from '../data/skins.js';
import { FACES, setFace } from '../ui/dom.js';
import { clamp, damp, dampAngle, lerp, yawTo, dist2, RNG } from '../core/math.js';
const S = Math.sin, C = Math.cos, R = (a, b) => a + Math.random() * (b - a);
const still = (o = {}) => ({ yaw: 0, pitch: 0, vx: 0, vz: 0, vy: 0, ground: true, crouch: false, slide: false, sprint: 0, dash: false, ride: null, ledge: false, mantle: -1, aim: 0, sinceShot: 9, combat: false, landT: 0, hp: 1, stun: false, recall: false, spin: false, reload: -1, dead: -1, hurtT: 9, hurtF: 0, hurtR: 0, melee: 9, swing: -1, swingD: .5, swingN: 0, gest: null, gestT: 9, inspect: -1, float: false, foot: null, ...o });
const SPOT = { x: -150, z: 7.2 };
const VIEWS = { home: { d: 3.9, h: 1.42, side: -.86, look: 1.16, fov: 62, dy: .1, min: 17.6 }, agent: { d: 3.9, h: 1.3, side: 0, look: .98, fov: 58, dy: 0, min: 13 }, draft: { d: 4.1, h: 1.25, side: 0, look: 1.0, fov: 60, dy: 0, min: 19 }, post: { d: 4.4, h: 1.3, side: -1.05, look: 1.05, fov: 60, dy: 0, min: 20.5 }, page: { d: 6.4, h: 2.7, side: -2.2, look: 1.8, fov: 66, dy: .1, min: 18.6 } };

export class MenuScene {
  constructor(eng, audio, profile) { this.profile = profile; this.eng = eng; this.audio = audio; this.root = new T.Group(); eng.scene.add(this.root); this.t = 0; this.yaw = 0; this.yawT = 0; this.view = VIEWS.home; this.cur = { ...VIEWS.home }; this.npc = []; this.g = {}; this.train = { s: 420, v: 0, wait: 6 }; this.build(); this.root.visible = false; }
  y(x, z, y = 3) { this.eng.map.col.ground(x, z, y, 1, .2, this.g); return this.g.h; }
  build() {
    const rng = new RNG(41); this.nm = worldMat({ rim: 1, chr: 1 }); this.nm.userData.rim.value.set(0x3a2418); this.nd = depthMat(); for (let i = 0; i < 9; i++) { const m = makeChar('civ' + i % 6, {}, this.nm, 'none'); m.customDepthMaterial = this.nd; m.castShadow = true; m.frustumCulled = false; const k = rng.range(.94, 1.05); m.scale.setScalar(k); this.root.add(m); const x = SPOT.x + rng.range(6, 62), z = (rng.chance(.5) ? 1 : -1) * rng.range(8, 15); this.npc.push({ m, rig: new Rig(m, 'none', 'civ'), s: still({ hp: .95 }), x, z, y: 0, yaw: rng.range(0, 6), v: 0, sp: rng.range(1.15, 1.7), wait: rng.range(0, 9), pts: null, i: 0, talk: i < 4 ? i : -1 }); }
    const A = [[-143.6, 10.4], [-142.3, 11.0], [-134, -9.6], [-132.8, -10.4]]; for (const n of this.npc) if (n.talk >= 0) { [n.x, n.z] = A[n.talk]; const o = A[n.talk ^ 1]; n.yaw = yawTo(o[0] - n.x, o[1] - n.z); }
    const TG = trainGeo(); this.tm = worldMat({ rim: 1 }); this.tm.userData.rim.value.set(0x5a2a90).multiplyScalar(.5); this.cars = [['loco', 0], ['flat', -9], ['cannon', -17.6], ['flat', -26.2]].map(([k, o]) => { const m = new T.Mesh(TG[k], this.tm); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = this.nd; this.root.add(m); return { m, o, k }; }); this.tl = new T.PointLight(0xffb060, 0, 26, 1.5); this.root.add(this.tl); this.key = new T.PointLight(0xffe2c0, 9, 8, 1.6); this.fill = new T.PointLight(0x7ab8ff, 6, 5, 1.8); this.root.add(this.key, this.fill);
  }
  setAgent(id) {
    const skinId = equippedSkin(this.profile, id).id;
    if (this.id === id && this.skinId === skinId) return;
    const d = AGENT[id];
    if (this.id === id) portraits(this.eng, null, this.profile, [d]);
    this.id = id;
    this.skinId = skinId;
    if (this.ch) { this.root.remove(this.ch); this.ch.skeleton.dispose(); this.cm.dispose(); }
    this.cm = worldMat({ rim: 1, chr: 1 }); this.cm.userData.rim.value.set(0xffb060).multiplyScalar(.32); const m = this.ch = makeChar(id, d.look, this.cm, id, skinId); m.scale.setScalar(SCALE[id] || 1); m.customDepthMaterial = this.nd; m.castShadow = true; m.frustumCulled = false; this.root.add(m); this.rig = new Rig(m, d.weapon.kind, id); this.cs = still(); this.idle = 0; this.gest = null; this.pop = 0; this.cs.pose = this.pose || null; this.cs.poseT = 0;
  }
  setPose(p) { this.pose = p; if (this.cs) { this.cs.pose = p; this.cs.poseT = 0; } }
  gesture(id) { this.gest = { id, t: 0 }; this.idle = 0; }
  enter(view = 'home') { const e = this.eng; this.root.visible = true; e.mode = this; e.sim = null; e.eclipse = 0; this.go(view); this.cur = { ...this.view }; for (const n of this.npc) n.y = this.y(n.x, n.z); e.setFov(this.view.fov); if (e.view.sim) e.view.clear(); e.fx.clear && e.fx.clear(); if (this.onFrame) this.onFrame(0); }
  go(view) { this.view = VIEWS[view] || VIEWS.home; this.yawT = 0; this.vn = view; }
  leave() { this.root.visible = false; }
  spin(dx) { this.yawT += dx * .008; }
  frame(dt) {
    const e = this.eng, cam = e.cam, t = this.t += dt, V = this.view, K = this.cur; for (const k in V) K[k] = damp(K[k], V[k], 4.2, dt); e.minute = K.min + S(t * .02) * .8; if (Math.abs(e.hfov - K.fov) > .05) e.setFov(K.fov);
    const y0 = this.y(SPOT.x, SPOT.z), sway = S(t * .31) * .05, up = S(t * .23) * .03; cam.position.set(SPOT.x - K.d, y0 + K.h + up, SPOT.z + K.side * .35 + sway); cam.lookAt(SPOT.x, y0 + K.look + K.dy, SPOT.z + K.side); this.key.position.set(SPOT.x - 2.4, y0 + 2.6, SPOT.z + 1.9); this.fill.position.set(SPOT.x + 1.6, y0 + 1.8, SPOT.z - 1.8);
    if (this.ch) { this.yaw = dampAngle(this.yaw, this.yawT, 9, dt); this.pop = Math.min(1, this.pop + dt * 5); const m = this.ch, s = this.cs; m.position.set(SPOT.x, y0, SPOT.z); const yaw = Math.PI / 2 + .24 + this.yaw; m.rotation.y = yaw; s.yaw = yaw; this.idle += dt; if (this.gest) { this.gest.t += dt; s.gest = this.gest.id; s.gestT = this.gest.t; if (this.gest.t > 2.6) this.gest = null; } else { s.gest = null; s.gestT = 9; } s.inspect = !this.gest && !s.pose && this.idle > 7 ? ((this.idle - 7) % 13) / 2.6 : -1; if (s.inspect > 1) s.inspect = -1; if (s.pose) s.poseT = (s.poseT || 0) + dt; s.lookYaw = clamp(S(t * .4) * .35 - this.yaw * .3, -.7, .7); this.rig.update(s, Math.min(.05, dt)); }
    this.walk(dt); this.trainStep(dt); if (Math.random() < dt * 7) { const x = SPOT.x + R(2, 40), z = R(-13, 15); e.fx.p(x, .3, z, R(-2.6, -1), .12, R(-.3, .3), { t: 5, c: 0xe8b888, a: .22, l: 4, s: .7, e: 2.4 }); } if (Math.random() < dt * 9) e.fx.p(SPOT.x + R(-2, 9), y0 + R(.2, 2.6), SPOT.z + R(-3, 3), R(-.5, -.1), R(-.05, .12), R(-.1, .1), { t: 4, c: 0xffd090, add: .9, a: .8, l: 5, s: .018, e: .012 }); if (this.tick) this.tick(dt);
    if (this.audio && this.audio.ctx) { const a = this.audio; a.lx = cam.position.x; a.ly = cam.position.y; a.lz = cam.position.z; a.yaw = -Math.PI / 2; for (const l of a.L.values()) l.used = false; a.loop('wind', 'wind', .16); a.loop('town', 'town', .2); const c = this.cars[0].m.position; a.loop('train', 'train', this.train.v > 1 ? .6 : 0, clamp(this.train.v / 11, .5, 1.3), { x: c.x, y: 1, z: c.z, range: 130 }); a.frame(dt); }
  }
  walk(dt) {
    const e = this.eng, nav = e.nav; nav.update(2); for (const n of this.npc) {
      let vx = 0, vz = 0; if (n.talk >= 0) { n.s.lookYaw = S(this.t * .5 + n.talk) * .3; n.wait -= dt; if (n.wait < 0) { n.wait = R(3, 8); n.gt = 0; } n.gt = (n.gt ?? 9) + dt; n.s.gest = n.gt < 1.2 ? 'stim' : null; n.s.gestT = n.gt; } else if (n.wait > 0) n.wait -= dt; else if (!n.pts) { if (!n.req) { for (let k = 0; k < 8; k++) { const x = SPOT.x + R(5, 95), z = R(-16, 16); if (Math.abs(z) > 5 && dist2(x, z, n.x, n.z) > 18) { n.req = nav.request({ sx: n.x, sy: n.y, sz: n.z, tx: x, ty: this.y(x, z), tz: z, opt: { maxIt: 3000, noZip: true } }); break; } } } else if (n.req.done) { const r = n.req.result; n.pts = r && r.pts && r.pts.length > 1 && !r.pts.some(p => p.t) ? r.pts : null; n.i = 1; n.req = null; if (!n.pts) n.wait = 1; } } else { const p = n.pts[n.i], d = dist2(n.x, n.z, p.x, p.z); if (d < .5) { if (++n.i >= n.pts.length) { n.pts = null; n.wait = R(2, 9); } } else { vx = (p.x - n.x) / d * n.sp; vz = (p.z - n.z) / d * n.sp; if (dist2(n.x, n.z, SPOT.x, SPOT.z) < 3.4 && (SPOT.x - n.x) * vx + (SPOT.z - n.z) * vz > 0) { n.pts = null; vx = vz = 0; } } }
      n.vx = damp(n.vx || 0, vx, 7, dt); n.vz = damp(n.vz || 0, vz, 7, dt); n.x += n.vx * dt; n.z += n.vz * dt; if (Math.hypot(vx, vz) > .2) n.yaw = dampAngle(n.yaw, yawTo(vx, vz), 6, dt); n.y = damp(n.y, this.y(n.x, n.z, n.y + .8), 14, dt); n.s.vx = n.vx; n.s.vz = n.vz; n.s.yaw = n.yaw; n.m.position.set(n.x, n.y, n.z); n.m.rotation.y = n.yaw; n.rig.update(n.s, Math.min(.05, dt));
    }
  }
  pos(s, o) { const r = this.eng.map.rails.mid; if (s >= 0) r[0].at(s, o); else { r[1].at(-s, o); o.dx = -o.dx; o.dz = -o.dz; } return o; }
  trainStep(dt) {
    const q = this.train, a = {}, b = {}; if (q.wait > 0) { q.wait -= dt; if (q.wait <= 0) { q.s = 240; q.v = 13; if (this.audio) this.audio.play('whistle', { g: .32, bus: 'ui' }); } for (const c of this.cars) c.m.visible = false; this.tl.intensity = 0; return; } q.s -= q.v * dt; if (q.s < -290) { q.wait = R(24, 40); return; }
    for (const c of this.cars) { const s = q.s - c.o; this.pos(s - 3, a); this.pos(s + 3, b); const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, y = this.y(x, z, (a.y ?? 0) + 1.6); c.m.visible = true; c.m.position.set(x, y + S(this.t * 13 + c.o) * .012, z); c.m.rotation.set(0, yawTo(a.x - b.x, a.z - b.z), 0); if (c.k === 'loco') { const yw = c.m.rotation.y, fx = -S(yw), fz = -C(yw); this.tl.position.set(x + fx * 6, y + 2.6, z + fz * 6); this.tl.intensity = 60; if (Math.random() < dt * 26) this.eng.fx.p(x + fx * 3.4, y + 5, z + fz * 3.4, R(-.4, .4), R(2.5, 4), R(-.4, .4), { t: [0, 1, 2], c: 0x8a7a80, a: .7, l: 3, s: .5, e: 3, d: .5 }); if (Math.random() < dt * 14) for (const sd of [-1, 1]) this.eng.fx.p(x + fx * 3 - fz * sd * 1.2, y + .7, z + fz * 3 + fx * sd * 1.2, -fz * sd * 2.5, .4, fx * sd * 2.5, { t: [0, 1], c: 0xfff4e0, a: .5, l: .9, s: .3, e: 1.3 }); } }
  }
}
// Retratos: cada rosto é fotografado do próprio modelo 3D, sobre um fundo que contrasta com cabelo e roupa
const TONE = { silas: 0x3f8288, vera: 0xd0a458, atlas: 0xc0683c, luna: 0x4a7a9a, elias: 0x7d9a62, rose: 0x3f8486, brutus: 0x3a7a84, nyx: 0x84559c, dante: 0xc09a68, aurora: 0x6a4a9c, crow: 0xc99448, kai: 0xc86a40, magnus: 0x3f7884, iris: 0xd0a24c, rex: 0xb8643e, otto: 0x4f8a7c, kdoze: 0x7a48b8 };
// Apenas os visuais já apresentados ficam em cache. A volta ao menu restaura
// os retratos do perfil sem fotografar os agentes outra vez.
const faceCache = new Map();
export function portraits(eng, cb, profile, agents = AGENTS) {
  return showPortraits(eng, agents.map(a => [a, equippedSkin(profile, a.id).id]), cb);
}
export async function showPortraits(eng, choices, cb) {
  const pending = choices.filter(([a, skinId]) => {
    const url = faceCache.get(a.id + ':' + skinId);
    if (!url) return true;
    if (FACES[a.id] !== url) setFace(a.id, url);
    return false;
  });
  if (!pending.length) return;
  const N = 176, r = eng.r, sc = new T.Scene(), cam = new T.PerspectiveCamera(19.5, 1, .1, 20), rt = new T.WebGLRenderTarget(N, N, { samples: 4, type: T.UnsignedByteType }), px = new Uint8Array(N * N * 4), cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), sun = new T.DirectionalLight(0xffe2b8, 4.4), back = new T.DirectionalLight(0xa070ff, 2.2), hm = new T.HemisphereLight(0xdfeaff, 0xb08468, 2.3); sun.position.set(1.6, 2.4, -2.4); back.position.set(-2.4, 1.6, 2); sc.add(sun, back, hm); const mat = worldMat({ rim: 1, chr: 1 }); mat.userData.rim.value.set(0x503020); const old = r.getClearAlpha(), oldColor = r.getClearColor(new T.Color()), fog = G.uFogK.value.clone(); G.uFogK.value.set(0, 0, 0, 0);
  let i = 0; for (const [a, skinId] of pending) {
    const m = makeChar(a.id, a.look, mat, a.id, skinId), k = SCALE[a.id] || 1; m.scale.setScalar(k); m.frustumCulled = false; sc.add(m); const rig = new Rig(m, a.weapon.kind, a.id), s = still({ lookYaw: -.14, eyeYaw: -.4 }), bn = m.userData.bones; for (let j = 0; j < 40; j++) { rig.blinkT = 2; rig.update(s, .05); } for (const q of a.id === 'kdoze' ? [26] : [26, 27, 28]) bn[q].scale.setScalar(.001); m.updateMatrixWorld(true); const hd = m.userData.bones[5].getWorldPosition(new T.Vector3()); cam.position.set(hd.x + .56, hd.y + .15, hd.z - 1.62); cam.lookAt(hd.x, hd.y + .098, hd.z); r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(sc, cam); r.readRenderTargetPixels(rt, 0, 0, N, N, px); r.setRenderTarget(null); sc.remove(m); m.skeleton.dispose(); const I = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = ((N - 1 - y) * N + x) * 4, o = (y * N + x) * 4; for (let c = 0; c < 3; c++) I.data[o + c] = 255 * Math.pow(px[p + c] / 255, .4545); I.data[o + 3] = px[p + 3]; } const tc = document.createElement('canvas'); tc.width = tc.height = N; tc.getContext('2d').putImageData(I, 0, 0); const bg = g.createRadialGradient(N * .5, N * .42, 8, N * .5, N * .5, N * .75), tone = new T.Color(TONE[a.id] || 0xa8683c); bg.addColorStop(0, tone.getStyle()); bg.addColorStop(1, tone.multiplyScalar(.13).getStyle()); g.globalCompositeOperation = 'source-over'; g.fillStyle = bg; g.fillRect(0, 0, N, N); g.drawImage(tc, 0, 0); const url = cv.toDataURL('image/webp', .86);
    faceCache.set(a.id + ':' + skinId, url);
    setFace(a.id, url);
    if (cb) { cb(++i / pending.length); await new Promise(q => setTimeout(q, 0)); }
  } G.uFogK.value.copy(fog); r.setClearColor(oldColor, old); rt.dispose(); mat.dispose();
}
export { VIEWS, lerp };
