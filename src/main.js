// Ponto de entrada: carregamento, menu, partidas e volta ao menu.
import { Engine } from './game/engine.js';
import { Session } from './game/session.js';
import { Input } from './game/player.js';
import { MenuScene, portraits } from './game/menuscene.js';
import { GameAudio } from './audio/audio.js';
import { Hud } from './ui/hud.js';
import { Menu } from './ui/menu.js';
import { btn, h, snd } from './ui/dom.js';
import { load, record, save } from './save/store.js';
import { DIFF_LEVEL, rivalLevel } from './data/ai.js';
const $ = s => document.querySelector(s), wait = (t = 0) => new Promise(r => setTimeout(r, t)), ld = $('#load'), bar = ld.querySelector('i'), msg = ld.querySelector('.msg');
const prog = (p, t) => { bar.style.width = Math.round(p * 100) + '%'; if (t) msg.textContent = t; };

async function boot() {
  if (matchMedia('(any-pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) await new Promise(ok => { const m = h('div', 'err', '<b>SUNFALL foi feito para computador.</b><br>É preciso teclado e mouse para jogar. Abra este endereço em um computador.<br>'); m.append(btn('Abrir mesmo assim', () => { m.replaceWith(msg); ok(); })); msg.replaceWith(m); });
  const store = load(), canvas = $('#c'), ui = $('#ui'); const test = document.createElement('canvas').getContext('webgl2'); if (!test) throw new Error('webgl'); const lose = test.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
  const eng = new Engine(canvas, store.settings); await Promise.all(['400 20px Rye', '700 20px "Barlow Condensed"', '600 20px "Barlow Condensed"', '400 20px Barlow'].map(f => document.fonts.load(f).catch(() => {}))); await eng.load((p, t) => prog(p * .9, t));
  prog(.88, 'Fotografando os agentes'); await portraits(eng, k => prog(.88 + k * .08), store.profile); const audio = new GameAudio(store); prog(.97, 'Afinando os instrumentos'); await wait(); await audio.prepare(k => prog(.96 + k * .03));
  const input = new Input(canvas, store), scene = new MenuScene(eng, audio, store.profile), hud = new Hud(ui, store, audio); snd.play = k => audio.ui(k); let ses = null; const app = { eng, store, audio, input, scene, hud, get ses() { return ses; } };
  const menu = app.menu = new Menu(ui, store, { eng, audio, input, scene, play: o => start({ mode: 'match', ...o }), watch: o => start({ mode: 'watch', ...o }), train: o => start({ mode: 'train', ...o }) });
  const end = () => { if (ses) { ses.dispose(); ses = null; portraits(eng, null, store.profile); } scene.enter('home'); audio.menu(true); };
  async function start(o) {
    menu.hide(); audio.draft(); veil(o.mode === 'train' ? 'Preparando os bonecos' : 'Preparando a fronteira'); await wait(60); const k = o.level || store.settings.difficulty, lv = k === 'adaptativa' ? store.adapt : DIFF_LEVEL[k] ?? 1; scene.leave(); if (o.mode !== 'watch') input.take(store.settings.autoFull); else if (store.settings.autoFull) input.full();
    ses = app.ses0 = new Session(eng, { ...o, level: k, levelN: lv, skills: o.mode === 'match' ? [0, 1].map(t => t === (o.team || 0) ? lv : rivalLevel(lv)) : [lv, lv], store, input, hud, audio, onEnd: sum => { const w = o.mode === 'watch'; if (!w && sum.ranked) Object.assign(sum, record(sum)); end(); if (w) menu.show('home'); else menu.show('result', sum); }, onQuit: () => { const s = ses, ab = o.mode === 'match' && !s.sim.over && s.sim.time > 60; let sum = null; if (ab) { sum = s.summary(); sum.win = false; sum.perf = Math.min(sum.perf, .2); Object.assign(sum, record(sum)); } end(); if (sum) menu.show('result', sum); else menu.show('home'); } }); eng.mode = ses; eng.setFov(store.settings.fov); await wait(120); unveil();
  }
  const vl = h('div', 'load out', '<div><h1>SUNFALL</h1><p></p></div>'); document.body.append(vl); const veil = t => { vl.querySelector('p').textContent = t; vl.classList.remove('out'); }, unveil = () => vl.classList.add('out');
  // Mouse: um clique no cenário assume o controle; perder a captura pausa a partida
  document.addEventListener('mousedown', e => { if (!ses || ses.paused || ses.sim.over || input.locked || e.button) return; if (ses.ui && ses.ui !== 'wheel') return; if (e.target.closest('.panel,.dev,.vote,.btn')) return; const f = store.settings.autoFull && !document.fullscreenElement && !ses.asked; ses.asked = true; input.take(f); });
  input.onUnlock = () => { if (ses && ses.live && ses.mode !== 'watch' && !ses.ui && !ses.paused && !ses.sim.over && !ses.player.auto) hud.P.pause(true); };
  input.onEsc = () => { if (!ses || ses.sim.over) return; if (ses.mode === 'watch' && input.locked) { input.unlock(); return; } hud.P.esc(); };
  addEventListener('keydown', e => { const l = { ArrowUp: 'top', ArrowRight: 'mid', ArrowDown: 'bot', Numpad1: 'top', Numpad2: 'mid', Numpad3: 'bot' }[e.code]; if (ses && hud.P.vote && l) hud.P.pickLane(l); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(true); if (ses && ses.mode !== 'watch' && !ses.paused && !ses.sim.over && !ses.player.auto) hud.P.pause(true); } });
  addEventListener('beforeunload', e => { save(true); if (ses && !ses.sim.over && ses.mode !== 'watch') { e.preventDefault(); e.returnValue = ''; } });
  eng.onAuto = () => { save(); if (ses) hud.toast('Qualidade reduzida para manter a fluidez. Ajuste em Configurações → Vídeo.'); };
  scene.setAgent(store.profile.last in FALL ? store.profile.last : 'silas'); scene.enter('home'); eng.start(); menu.show('home'); menu.hide(); prog(1, 'Tudo pronto'); globalThis.SUNFALL = app;
  const go = btn('Entrar', async () => { try { audio.unlock(); audio.menu(true); } catch (e) { console.error(e); } ld.classList.add('out'); menu.show('home'); setTimeout(() => ld.remove(), 800); }, 'gold'); msg.replaceWith(go); go.focus();
}
import { AGENT as FALL } from './data/agents.js';
boot().catch(e => { console.error(e); const m = h('div', 'err', e.message === 'webgl' ? '<b>Este navegador não abriu o WebGL 2.</b><br>Ative a aceleração de hardware nas configurações ou use uma versão recente do Chrome, Edge ou Firefox.' : `<b>O jogo não conseguiu carregar.</b><br>Recarregue a página. Se continuar, abra o console do navegador: o erro foi “${String(e.message).replace(/</g, '&lt;')}”.`); msg.replaceWith(m); });
