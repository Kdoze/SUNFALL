// Parâmetros de inteligência artificial: dificuldades, personalidades e nomes.
// A dificuldade muda habilidade de percepção, mira, comunicação e estratégia — nunca vida ou dano.
export const DIFFS = {
  iniciante: { name: 'Iniciante', react: [.42, .64], turn: 350, acc: 10, trackErr: 2.3, head: .08, flick: .28, recoilCtl: .4, lead: .5, tactics: .36, mapSense: .4, comms: .4, abil: .46, dodge: .28, think: 1.55, shop: .65, coord: .4 },
  normal: { name: 'Normal', react: [.24, .38], turn: 530, acc: 14.6, trackErr: 1.24, head: .43, flick: .17, recoilCtl: .72, lead: .82, tactics: .76, mapSense: .76, comms: .76, abil: .8, dodge: .6, think: 1.05, shop: .9, coord: .74 },
  dificil: { name: 'Difícil', react: [.20, .32], turn: 620, acc: 17, trackErr: .96, head: .55, flick: .14, recoilCtl: .83, lead: .9, tactics: .88, mapSense: .88, comms: .9, abil: .9, dodge: .7, think: .82, shop: 1, coord: .9 },
  especialista: { name: 'Especialista', react: [.16, .26], turn: 760, acc: 20, trackErr: .66, head: .68, flick: .1, recoilCtl: .92, lead: .97, tactics: .98, mapSense: .98, comms: 1, abil: .98, dodge: .84, think: .64, shop: 1, coord: 1 },
};
const KEYS = ['iniciante', 'normal', 'dificil', 'especialista'];
// Interpola dificuldades: nível contínuo 0..3 (usado pelo modo adaptativo e pelo ranking).
export function diffAt(level) {
  level = Math.max(0, Math.min(3, level)); const i = Math.min(2, Math.floor(level)), t = level - i, A = DIFFS[KEYS[i]], B = DIFFS[KEYS[i + 1]], o = {};
  for (const k in A) o[k] = k === 'name' ? (t < .5 ? A.name : B.name) : Array.isArray(A[k]) ? A[k].map((v, j) => v + (B[k][j] - v) * t) : A[k] + (B[k] - A[k]) * t; o.level = level; return o;
}
// Emparelhamento: o time adversário é escolhido um pouco acima para compensar um humano que joga melhor que os bots do próprio time.
const RIVAL = [.1, .25, .3, 0];
export const rivalLevel = lv => { const i = Math.min(2, Math.floor(lv)), t = lv - i; return Math.min(3, lv + RIVAL[i] + (RIVAL[i + 1] - RIVAL[i]) * t); };
export const DIFF_LEVEL = { iniciante: 0, normal: 1, dificil: 2, especialista: 3 };

const P = (name, o) => ({ name, aggr: .5, patience: .5, prec: .5, reflex: .5, courage: .5, coop: .5, creat: .5, map: .5, objective: .5, predict: .5, ...o });
export const PERSONAS = {
  agressivo: P('Agressivo', { aggr: .9, patience: .2, courage: .85, reflex: .65, objective: .4 }),
  estrategista: P('Estrategista', { aggr: .4, patience: .7, map: .9, objective: .9, predict: .8, coop: .7 }),
  cauteloso: P('Cauteloso', { aggr: .22, patience: .85, courage: .25, map: .7, predict: .65 }),
  protetor: P('Protetor', { aggr: .42, coop: .95, courage: .62, patience: .6 }),
  oportunista: P('Oportunista', { aggr: .58, patience: .75, creat: .8, courage: .45, predict: .7 }),
  invasor: P('Invasor', { aggr: .68, creat: .85, courage: .66, coop: .38, map: .65 }),
  lider: P('Líder', { aggr: .58, coop: .88, map: .85, objective: .85, courage: .65 }),
  farm: P('Especialista em Farm', { aggr: .28, patience: .8, objective: .55, coop: .42, prec: .62 }),
};
export const PERSONA_KEYS = Object.keys(PERSONAS);
export function rollPersona(rng, key) { const b = PERSONAS[key], o = { key, name: b.name }; for (const k in b) if (k !== 'name') o[k] = Math.max(.05, Math.min(1, b[k] + rng.gauss(0, .09))); return o; }
// Afinidade entre função e personalidade.
export const ROLE_PERSONA = { duelista: ['agressivo', 'oportunista', 'lider', 'farm'], assassino: ['invasor', 'oportunista', 'agressivo'], atirador: ['farm', 'cauteloso', 'oportunista', 'estrategista'], tanque: ['lider', 'protetor', 'agressivo'], suporte: ['protetor', 'cauteloso', 'lider'], controle: ['estrategista', 'cauteloso', 'oportunista'], especialista: ['estrategista', 'farm', 'invasor'], recon: ['invasor', 'estrategista', 'oportunista'] };
export const BOT_NAMES = ['Tonho Bala', 'Marisa77', 'Gibão', 'kaique_zl', 'Dona Lurdes', 'Zé Faísca', 'PistolinhaBR', 'Nina Rubi', 'Coronel K', 'jheni.exe', 'Seu Osvaldo', 'Ventania', 'Bia Trovão', 'mlk_do_trem', 'Caolho', 'Ravena', 'Pé de Pano', 'Dudu Navalha', 'Lia Maré', 'Fumaça', 'Tatu', 'Capitu', 'Sombra9', 'Rapadura', 'Vovó Bang', 'Zeca Trilho', 'Iara', 'Xerife Bob', 'Juca Ferro', 'Mandacaru', 'Tina Dinamite', 'Lobo Manso'];
