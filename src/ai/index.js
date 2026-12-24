// Montagem de partidas: nomes, escolha de agentes por composição e criação dos cérebros.
import { RNG } from '../core/math.js';
import { AGENTS, AGENT } from '../data/agents.js';
import { BOT_NAMES } from '../data/ai.js';
import { Brain } from './bot.js';
import { TeamMind } from './team.js';

export const createBrain = (sim, a) => new Brain(sim, a);
export const createMind = (sim, t) => new TeamMind(sim, t);
const GROUP = { tanque: 'frente', duelista: 'dano', assassino: 'assalto', atirador: 'dano', suporte: 'apoio', controle: 'magia', especialista: 'magia', recon: 'assalto' };
// Obrigatórios em toda equipe: 1 Tanque, 1 Suporte e 1 Atirador/Duelista. Nenhum time pode esgotar a função do outro.
export const NEED = ['frente', 'apoio', 'dano'];
export const groupOf = id => GROUP[AGENT[id].role];
const countOf = (ids, g) => ids.filter(i => groupOf(i) === g).length;
export function legalPick(id, team, foes, taken) {
  if (taken.has(id)) return false; const g = groupOf(id), free = x => AGENTS.filter(d => !taken.has(d.id) && GROUP[d.role] === x).length; if (NEED.includes(g) && countOf(team, g) > 0 && countOf(foes, g) === 0 && free(g) <= 1) return false;
  const miss = NEED.filter(x => countOf(team, x) === 0 && x !== g).length; return 5 - team.length >= miss;
}
// Escolha de agente: função que falta, sinergia com aliados (incluindo o humano) e resposta aos inimigos já revelados.
export function pickAgent(rng, team, foes, taken) {
  let best = null, bs = -1e9; const cnt = {}; for (const id of team) { const g = groupOf(id); cnt[g] = (cnt[g] || 0) + 1; }
  for (const d of AGENTS) { if (!legalPick(d.id, team, foes, taken)) continue; const g = GROUP[d.role], n = cnt[g] || 0; let s = rng.range(0, 1.9), y = 0; if (g === 'frente') s += n === 0 ? 1.7 : n === 1 ? .15 : -1.6; if (g === 'apoio') s += n === 0 ? 1.7 : -2; if (g === 'dano') s += n === 0 ? 1.5 : n === 1 ? .15 : -1; if (g === 'assalto') s += n === 0 ? .8 : n === 1 ? .1 : -1; if (g === 'magia') s += n === 0 ? .8 : n === 1 ? .15 : -1; for (const id of team) { if (AGENT[id].role === d.role) s -= .5; if (d.syn.includes(id) || AGENT[id].syn.includes(d.id)) y += .4; } s += Math.min(.6, y); for (const id of foes) { if (AGENT[id].counter.includes(d.id)) s += .28; if (d.counter.includes(id)) s -= .28; } if (s > bs) { bs = s; best = d.id; } } return best || AGENTS.find(d => !taken.has(d.id)).id;
}
// Ordem de draft: o humano escolhe primeiro; depois os times alternam e cada bot reage ao que já foi revelado.
export function draft({ seed, human = null, humanTeam = 0 }) {
  const rng = new RNG(seed), taken = new Set(), T = [[], []], order = []; if (human) { taken.add(human); T[humanTeam].push(human); order.push({ team: humanTeam, agent: human, human: true }); }
  while (T[0].length < 6 || T[1].length < 6) { const f = human ? 1 - humanTeam : seed & 1, t = T[f].length < 6 && T[f].length <= T[1 - f].length ? f : T[1 - f].length < 6 ? 1 - f : f, id = pickAgent(rng, T[t], T[1 - t], taken); taken.add(id); T[t].push(id); order.push({ team: t, agent: id }); } return { T, order };
}
export function buildRoster({ seed, human = null, humanTeam = 0, skills = [1, 1], personas, teams = null }) {
  const rng = new RNG(seed ^ 0x5bd1), names = rng.shuffle(BOT_NAMES.slice()), T = teams || draft({ seed, human: human && human.agent, humanTeam }).T;
  const out = []; for (const t of [0, 1]) T[t].forEach((id, i) => { const h = !!human && t === humanTeam && id === human.agent; out.push({ team: t, agent: id, name: h ? human.name : names.pop(), human: h, skill: skills[t], persona: personas && personas[out.length] }); }); return out;
}
