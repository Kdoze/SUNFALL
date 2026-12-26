// Salvamento local: ajustes, teclas, perfil, patente, histórico e estatísticas.
const KEY = 'sunfall.save.v1', clone = o => JSON.parse(JSON.stringify(o));
export const BIND_INFO = [
  ['Movimento', [['fwd', 'Avançar', 'KeyW'], ['back', 'Recuar', 'KeyS'], ['left', 'Esquerda', 'KeyA'], ['right', 'Direita', 'KeyD'], ['jump', 'Saltar / salto duplo', 'Space'], ['dash', 'Esquiva', 'ShiftLeft'], ['crouch', 'Agachar / deslizar', 'ControlLeft'], ['crouch2', 'Agachar (alternativa)', 'KeyC']]],
  ['Combate', [['reload', 'Recarregar', 'KeyR'], ['melee', 'Corpo a corpo', 'KeyF'], ['shoulder', 'Trocar ombro', 'KeyQ'], ['ab1', 'Habilidade 1', 'Digit1'], ['ab2', 'Habilidade 2', 'Digit2'], ['ab3', 'Habilidade 3', 'Digit3'], ['ab4', 'Suprema', 'Digit4'], ['item1', 'Item ativo 1', 'Digit5'], ['item2', 'Item ativo 2', 'Digit6'], ['item3', 'Item ativo 3', 'Digit7'], ['rank', 'Evoluir habilidade (segure + 1–4)', 'KeyX']]],
  ['Mundo e equipe', [['interact', 'Interagir', 'KeyE'], ['recall', 'Retornar à base', 'KeyZ'], ['ping', 'Marcação rápida', 'KeyV'], ['comm', 'Roda de comunicação', 'KeyG'], ['bless', 'Bênção da Serpente', 'KeyT'], ['shop', 'Loja', 'KeyB'], ['score', 'Placar', 'Tab'], ['map', 'Mapa ampliado', 'KeyM'], ['inspect', 'Inspecionar arma', 'KeyH'], ['emote', 'Provocação', 'KeyJ']]],
];
export const DEF_BINDS = Object.fromEntries(BIND_INFO.flatMap(g => g[1].map(b => [b[0], b[2]])));
export const DEF = {
  v: 1, profile: { name: 'Forasteiro', since: 0, last: 'silas', loadout: {}, builds: {}, skins: {} },
  settings: { fov: 90, sens: 1, sensAim: .75, invertY: false, shake: 1, smooth: .5, quality: 'media', dyn: true, scale: 1, fpsCap: 0, showFps: false, volMaster: .8, volSfx: .9, volMusic: .55, volUi: .7, volVoice: .8, footsteps: 1, colorblind: false, hud: 1, dmgNumbers: true, quickcast: 'soltar', autoLevel: false, autoShop: true, holdAim: true, tips: true, difficulty: 'normal', subtitles: true, autoFull: true, qAuto: true, crossColor: '#fff3d6', motion: true },
  binds: DEF_BINDS, rank: { pts: 0, best: 0, streak: 0 }, adapt: 1, history: [], stats: { n: 0, w: 0, k: 0, d: 0, a: 0, dmg: 0, taken: 0, heal: 0, str: 0, obj: 0, gold: 0, time: 0, best: 0, agents: {} },
};
const merge = (d, s) => { for (const k in d) if (s[k] === undefined) s[k] = clone(d[k]); else if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]) && s[k] && typeof s[k] === 'object') merge(d[k], s[k]); return s; };
let S = null, tm = 0;
export function load() { if (S) return S; let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { s = {}; } S = merge(DEF, s); if (!S.profile.since) S.profile.since = Date.now(); return S; }
export function save(now) { clearTimeout(tm); const f = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* armazenamento cheio ou bloqueado: segue sem salvar */ } }; if (now) f(); else tm = setTimeout(f, 250); }
export function resetAll() { S = null; try { localStorage.removeItem(KEY); } catch { /* sem armazenamento */ } return load(); }
export const resetSettings = () => { Object.assign(S.settings, clone(DEF.settings)); Object.assign(S.binds, clone(DEF_BINDS)); save(); };

// ---------- Patentes ----------
export const RANKS = [['Cinzas', '#8d8680'], ['Cobre', '#c47a4a'], ['Ferro', '#8f9aa3'], ['Prata', '#c9d2da'], ['Ouro', '#f0b84a'], ['Platina', '#7fd0c4'], ['Diamante', '#86b4f5'], ['Mestre', '#c98af0'], ['Lendário', '#ff7a4a'], ['Eclipse', '#b45cff']];
const ROM = ['III', 'II', 'I'];
export function rankOf(pts) { const d = Math.floor(pts / 100), i = Math.min(9, Math.floor(d / 3)); return { i, name: RANKS[i][0], color: RANKS[i][1], sub: i < 9 ? ROM[d % 3] : '', in: i < 9 ? pts % 100 : pts - 2700, label: RANKS[i][0] + (i < 9 ? ' ' + ROM[d % 3] : ''), step: i * 3 + (i < 9 ? d % 3 : 0) }; }
// Pontos: resultado, desempenho relativo à própria equipe e dificuldade enfrentada. Derrota com boa atuação perde menos.
export function rankDelta(win, perf, level, pts) { const tier = pts / 300, exp = 1 + (level - tier / 2.6) * .16; let d = win ? 20 + perf * 10 : -17 + perf * 8; d *= win ? Math.max(.45, exp) : Math.max(.6, 2 - exp); if (pts < 300 && d < 0) d *= .5; return Math.round(d); }
export function record(sum) {
  const s = load(), st = s.stats, R = sum.me; const before = s.rank.pts; if (sum.ranked) { s.rank.pts = Math.max(0, before + rankDelta(sum.win, sum.perf, sum.level, before)); s.rank.best = Math.max(s.rank.best, s.rank.pts); s.rank.streak = sum.win ? Math.max(1, s.rank.streak + 1) : Math.min(-1, s.rank.streak - 1);
    // Dificuldade adaptativa: só muda entre partidas, nunca durante
    s.adapt = Math.max(0, Math.min(3, s.adapt + (sum.win ? .1 : -.12) + (sum.perf - .5) * .16 + (Math.abs(s.rank.streak) > 2 ? Math.sign(s.rank.streak) * .06 : 0))); }
  st.n++; if (sum.win) st.w++; for (const k of ['k', 'd', 'a', 'dmg', 'taken', 'heal', 'str', 'obj', 'gold']) st[k] += R[k] || 0; st.time += sum.time; st.best = Math.max(st.best, R.k); const A = st.agents[R.agent] ||= { n: 0, w: 0, k: 0, d: 0, a: 0, dmg: 0, acc: 0 }; A.n++; if (sum.win) A.w++; A.k += R.k; A.d += R.d; A.a += R.a; A.dmg += R.dmg; A.acc += R.acc;
  s.history.unshift({ ...sum, before, after: s.rank.pts, at: Date.now() }); if (s.history.length > 30) s.history.length = 30; save(true); return { before, after: s.rank.pts };
}
const NAMES = { Space: 'Espaço', ShiftLeft: 'Shift', ShiftRight: 'Shift dir.', ControlLeft: 'Ctrl', ControlRight: 'Ctrl dir.', AltLeft: 'Alt', Tab: 'Tab', Escape: 'Esc', Enter: 'Enter', Backquote: "'", Minus: '-', Equal: '=', BracketLeft: '´', BracketRight: '[', Semicolon: 'Ç', Quote: '~', Comma: ',', Period: '.', Slash: ';', CapsLock: 'Caps', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Mouse3: 'Mouse 4', Mouse4: 'Mouse 5', Mouse1: 'Botão do meio' };
export const keyName = c => !c ? '—' : NAMES[c] || c.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ');
