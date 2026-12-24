// Motor gráfico: renderizador, mundo, céu, pós-processamento, resolução dinâmica e laço de quadros.
import { T, G } from '../render/gfx.js';
import { buildTextureArray } from '../render/textures.js';
import { World } from '../render/world.js';
import { Sky } from '../render/sky.js';
import { Post, QUALITY } from '../render/post.js';
import { FX } from '../render/fx.js';
import { View } from '../render/view.js';
import { MapFX } from '../render/mapfx.js';
import { buildMap } from '../world/map.js';
import { NavMesh } from '../world/nav.js';
import { clamp, damp } from '../core/math.js';
const wait = () => new Promise(r => setTimeout(r, 0));

export class Engine {
  constructor(canvas, st) {
    this.canvas = canvas; this.st = st; this.q = { ...QUALITY[st.quality] || QUALITY.media }; this.qn = st.quality;
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); r.shadowMap.enabled = this.q.shadow > 0; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NoToneMapping; r.outputColorSpace = T.LinearSRGBColorSpace; r.setPixelRatio(1); r.info.autoReset = false;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(60, 16 / 9, .08, this.q.far); this.hfov = 90; this.k = 1; this.ms = 12; this.fps = 60; this.last = 0; this.mode = null; this.minute = 4; this.eclipse = 0; this.focus = new T.Vector3(); this.ready = false; this.dynT = 0; this.stat = { calls: 0, tris: 0, cpu: 0 }; this.fw = new T.Vector3();
    addEventListener('resize', () => this.resize());
  }
  async load(cb) {
    cb(.02, 'Pintando texturas à mão'); await wait(); await wait(); buildTextureArray(); cb(.22, 'Erguendo Solária'); await wait(); this.map = buildMap(); cb(.34, 'Traçando rotas e telhados'); await wait(); this.nav = new NavMesh(this.map); this.world = { map: this.map, nav: this.nav };
    this.W = new World(this.map, this.scene, this.q); let i = 0; for (const s of this.W.build()) { i++; cb(Math.min(.8, .42 + i * .012), typeof s === 'string' ? s : 'Construindo a cidade'); await wait(); }
    this.sky = new Sky(this.scene, this.r, this.q); this.post = new Post(this.r, this.q); this.fx = new FX(this.scene, this.q, this.map); this.view = new View(this.scene, this.map, this.q, this.fx); this.post.space = this.view.space; this.mfx = new MapFX(this.scene, this.map, this.fx, this.W); cb(.86, 'Acendendo os lampiões'); await wait(); this.resize(); this.ready = true;
  }
  resize() {
    const c = this.canvas, w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 1.5), s = clamp(this.q.scale * this.st.scale * this.k, .4, 1.5) * dpr; let W = Math.max(320, Math.round(w * s)), H = Math.max(180, Math.round(h * s)); const lim = this.qn === 'ultra' ? 3840 * 2160 : this.qn === 'alta' ? 2560 * 1440 : 1920 * 1080; if (W * H > lim) { const k = Math.sqrt(lim / (W * H)); W = Math.round(W * k); H = Math.round(H * k); } if (this.W2 === W && this.H2 === H && this.vw === w) return; this.W2 = W; this.H2 = H; this.vw = w; this.r.setSize(W, H, false); c.style.width = w + 'px'; c.style.height = h + 'px'; if (this.post) this.post.size(W, H); this.cam.aspect = w / h; this.setFov(this.hfov);
  }
  // FOV horizontal em 16:9, convertido para o vertical da câmera
  setFov(h) { this.hfov = h; const v = 2 * Math.atan(Math.tan(h * Math.PI / 360) / (16 / 9)); this.cam.fov = v * 180 / Math.PI; this.cam.updateProjectionMatrix(); }
  setQuality(n) { this.qn = n; const Q = QUALITY[n]; if (!Q) return; Object.assign(this.q, Q); this.k = 1; this.r.shadowMap.enabled = Q.shadow > 0; if (this.sky) { this.sky.sun.castShadow = Q.shadow > 0; const s = this.sky.sun.shadow; s.mapSize.set(Q.shadow || 512, Q.shadow || 512); if (s.map) { s.map.dispose(); s.map = null; } } const sp = this.post && this.post.space; if (this.post) { this.post = new Post(this.r, this.q); this.post.space = sp; } this.cam.far = Q.far; this.W2 = 0; this.resize(); }
  start() { const f = t => { this.raf = requestAnimationFrame(f); if (this.st.fpsCap) { const m = 1000 / this.st.fpsCap - .6; if (t - this.last < m) return; } const raw = (t - this.last) / 1000; this.last = t; if (raw <= 0) return; this.frame(Math.min(.1, raw), raw); }; this.last = performance.now(); this.raf = requestAnimationFrame(f); }
  frame(dt, raw = dt) {
    const c0 = performance.now(); this.ms = damp(this.ms, raw * 1000, 3, dt); this.fps = 1000 / Math.max(1, this.ms); if (this.mode) this.mode.frame(dt); if (this.ready && !this.hold) this.render(dt); this.stat.cpu = damp(this.stat.cpu, performance.now() - c0, 4, dt);
    // Resolução dinâmica: só reage a quedas sustentadas e, se subir causar nova queda, espera antes de tentar outra vez
    if (this.st.dyn && this.ready && !document.hidden) {
      this.dynT += dt; this.dynW = Math.max(0, (this.dynW || 0) - dt); if (this.dynT > 1.6) {
        this.dynT = 0; const tgt = this.st.fpsCap ? 1000 / Math.min(60, this.st.fpsCap) : 16.7, o = this.k, slow = this.ms > tgt * 1.22; if (slow) { if (this.dynUp) { this.dynW = 45; this.dynUp = 0; } this.k = Math.max(.55, this.k - .1); } else if (this.ms < tgt * 1.04 && this.k < 1 && !this.dynW) { this.k = Math.min(1, this.k + .05); this.dynUp = 1; } else this.dynUp = 0; if (o !== this.k) this.resize();
        // Computador lento mesmo na resolução mínima: baixa a qualidade uma vez, se o jogador nunca a escolheu
        this.slowN = slow && this.k <= .55 ? (this.slowN || 0) + 1 : 0; if (this.slowN > 4 && this.st.qAuto && this.qn !== 'baixa') { this.slowN = 0; this.st.quality = 'baixa'; this.setQuality('baixa'); if (this.onAuto) this.onAuto(); }
      }
    }
  }
  render(dt) {
    const cam = this.cam; G.uTime.value += dt; cam.updateMatrixWorld(); cam.getWorldDirection(this.fw); this.focus.copy(cam.position).addScaledVector(this.fw, 36); this.sky.update(this.minute, this.focus, this.eclipse, dt); this.post.exposure = this.sky.S.ex; this.post.grade.copy(this.sky.S.gr); this.W.update(dt, cam, this.sim || null, this.sky.night); this.mfx.update(dt, cam, this.sim, this.minute); this.fx.update(dt, cam); const sm = this.r.shadowMap; sm.autoUpdate = this.q.shadow >= 2048; if (!sm.autoUpdate) sm.needsUpdate = !(this.fN = (this.fN || 0) + 1 & 1); this.r.info.reset(); this.post.render(this.scene, cam); this.stat.calls = this.r.info.render.calls; this.stat.tris = this.r.info.render.triangles;
  }
}
