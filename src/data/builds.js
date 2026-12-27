// Builds prontas por agente, builds da própria pessoa, código para compartilhar e a regra da compra automática.
import { ITEM, ITEMS, itemCost, canEquip, SLOTS } from './items.js';
import { AGENT } from './agents.js';

// Estilos de compra, na ordem em que os itens devem entrar. Componentes são absorvidos pela evolução.
export const STYLES = {
  chumbo: { name: 'Chumbo Grosso', tag: 'Arma', desc: 'Dano de arma constante, com vida roubada para seguir de pé.', items: ['polvora', 'botas', 'cantil', 'ponta', 'sanguessuga', 'botasvento', 'incendiaria', 'placas', 'retalhadora', 'dente', 'cronometro', 'reativo', 'relampago', 'juizo', 'fenix', 'ecosolar'] },
  chuva: { name: 'Chuva de Balas', tag: 'Cadência', desc: 'Muita cadência e munição. Cada acerto alimenta o Eco Solar.', items: ['gatilho', 'tambor', 'botas', 'cadencia', 'incendiaria', 'cantil', 'sanguessuga', 'botasvento', 'dente', 'ecosolar', 'reativo', 'relampago', 'cronometro', 'juizo', 'ponta', 'fenix'] },
  clinico: { name: 'Olho Clínico', tag: 'Precisão', desc: 'Para quem acerta a cabeça: longa distância e dano alto por tiro.', items: ['polvora', 'botas', 'mira', 'cantil', 'tambor', 'agulha', 'botasvento', 'incendiaria', 'sanguessuga', 'dente', 'reativo', 'planador', 'cronometro', 'juizo', 'ponta', 'fenix'] },
  aetherium: { name: 'Tempestade de Aetherium', tag: 'Habilidade', desc: 'Todo o investimento no dano das habilidades, com cura por dano causado.', items: ['lente', 'cantil', 'botas', 'prisma', 'ampulheta', 'cronometro', 'placas', 'catalisador', 'botasvento', 'calice', 'mantosol', 'sifao', 'nucleo', 'reativo', 'eterno', 'egide'] },
  relogio: { name: 'Contra o Relógio', tag: 'Recarga', desc: 'Habilidades prontas o tempo todo e efeitos mais longos.', items: ['ampulheta', 'lente', 'cantil', 'cronometro', 'bobina', 'botas', 'prisma', 'alongador', 'placas', 'botasvento', 'catalisador', 'eterno', 'mantosol', 'reativo', 'nucleo', 'egide'] },
  muralha: { name: 'Muralha', tag: 'Defesa', desc: 'Armadura e resistência para entrar primeiro e sair por último.', items: ['colete', 'cantil', 'botas', 'placas', 'mantosol', 'coracao', 'botasvento', 'espinhos', 'egide', 'cronometro', 'ancora', 'reativo', 'estatua', 'fenix'] },
  frente: { name: 'Linha de Frente', tag: 'Briga', desc: 'Vida e dano na mesma medida, para brigas longas de perto.', items: ['cantil', 'polvora', 'botas', 'sanguessuga', 'ponta', 'placas', 'botasvento', 'incendiaria', 'coracao', 'dente', 'reativo', 'retalhadora', 'relampago', 'cronometro', 'fenix', 'juizo'] },
  cura: { name: 'Mãos que Curam', tag: 'Cura', desc: 'Curas e escudos mais fortes, com recarga curta.', items: ['bateria', 'cantil', 'ampulheta', 'calice', 'botas', 'cronometro', 'placas', 'botasvento', 'alongador', 'sifao', 'mantosol', 'coracao', 'eterno', 'egide', 'estatua'] },
  guarda: { name: 'Escudo da Equipe', tag: 'Proteção', desc: 'Resistente o bastante para ficar ao lado de quem precisa.', items: ['colete', 'bateria', 'cantil', 'placas', 'ampulheta', 'botas', 'calice', 'mantosol', 'cronometro', 'botasvento', 'coracao', 'alongador', 'egide', 'espinhos', 'eterno', 'estatua'] },
  vento: { name: 'Vento do Deserto', tag: 'Mobilidade', desc: 'Esquivas de sobra: escolha a luta, ganhe e desapareça.', items: ['esporas', 'polvora', 'botas', 'capa', 'ponta', 'cantil', 'botasvento', 'sanguessuga', 'incendiaria', 'relampago', 'dente', 'ventania', 'reativo', 'juizo', 'fantasma', 'fenix'] },
  fuga: { name: 'Golpe e Fuga', tag: 'Explosão', desc: 'Um combo que resolve a luta e um jeito de sair dela.', items: ['lente', 'esporas', 'polvora', 'prisma', 'capa', 'cronometro', 'frasco', 'botasvento', 'catalisador', 'ponta', 'relampago', 'reativo', 'eterno', 'nucleo', 'fantasma', 'fenix'] },
  terreno: { name: 'Terreno Proibido', tag: 'Controle', desc: 'Zonas maiores, mais longas e um silêncio na hora certa.', items: ['lente', 'bobina', 'cantil', 'prisma', 'alongador', 'botas', 'cronometro', 'mantosol', 'disruptor', 'botasvento', 'placas', 'catalisador', 'eterno', 'reativo', 'nucleo', 'estatua'] },
  olhos: { name: 'Olhos do Céu', tag: 'Reconhecimento', desc: 'Cadência, alcance e pernas para estar em todas as rotas.', items: ['gatilho', 'botas', 'ampulheta', 'cadencia', 'cantil', 'botasvento', 'cronometro', 'mira', 'incendiaria', 'placas', 'agulha', 'relampago', 'ecosolar', 'alongador', 'reativo', 'fantasma'] },
};
// A primeira de cada agente é a recomendada
const PICK = {
  silas: ['chumbo', 'clinico', 'vento'], vera: ['relogio', 'aetherium', 'chuva'], atlas: ['muralha', 'guarda', 'frente'], luna: ['fuga', 'vento', 'chumbo'], elias: ['cura', 'relogio', 'guarda'], rose: ['clinico', 'chumbo', 'vento'], brutus: ['frente', 'muralha', 'aetherium'], nyx: ['terreno', 'aetherium', 'relogio'], dante: ['chumbo', 'frente', 'clinico'],
  aurora: ['guarda', 'cura', 'relogio'], crow: ['olhos', 'clinico', 'terreno'], kai: ['vento', 'fuga', 'frente'], magnus: ['muralha', 'guarda', 'frente'], iris: ['terreno', 'aetherium', 'relogio'], rex: ['chuva', 'chumbo', 'frente'], otto: ['relogio', 'terreno', 'aetherium'], kdoze: ['fuga', 'chumbo', 'vento'],
};
export const MAX_OWN = 4, MAX_LEN = 24;
export const presets = id => (PICK[id] || PICK.silas).map((k, i) => ({ id: k, preset: true, rec: i === 0, ...STYLES[k] }));

// ---------- Escolha e builds próprias (guardadas no perfil) ----------
export function mine(P, id) {
  const B = P.builds ||= {}, M = B[id] ||= { sel: null, own: [] };
  // Ordem montada em versões anteriores vira uma build própria
  const old = P.loadout && P.loadout[id]; if (old) { const it = old.filter(i => ITEM[i]); if (it.length && !M.own.length) { M.own.push({ id: 'm1', name: 'Minha build', items: it }); M.sel ||= 'm1'; } delete P.loadout[id]; }
  return M;
}
export const allBuilds = (P, id) => [...presets(id), ...mine(P, id).own];
export const current = (P, id) => { const M = mine(P, id), L = allBuilds(P, id); return L.find(b => b.id === M.sel) || L[0]; };
export const choose = (P, id, b) => { mine(P, id).sel = b; };
export function copyBuild(P, id, src) {
  const M = mine(P, id); if (M.own.length >= MAX_OWN) return null; let n = 1; while (M.own.some(b => b.id === 'm' + n)) n++;
  const base = (src.name || 'Build').replace(/ \(\d+\)$/, '').slice(0, 20); let name = src.preset ? 'Minha ' + base : base, k = 2; while (M.own.some(b => b.name === name)) name = `${base} (${k++})`; const b = { id: 'm' + n, name: name.slice(0, 26), items: src.items.slice(0, MAX_LEN) }; M.own.push(b); M.sel = b.id; return b;
}
export function removeBuild(P, id, b) { const M = mine(P, id); M.own = M.own.filter(q => q.id !== b); if (M.sel === b) M.sel = null; }

// ---------- Código para compartilhar ----------
// Formato: SF1.agente.nome.itens, com dois caracteres por item (posição na lista de equipamentos)
export const encode = (agent, b) => ['SF1', agent, encodeURIComponent(b.name).replace(/\./g, '%2E'), b.items.map(i => ITEMS.indexOf(ITEM[i]).toString(36).padStart(2, '0')).join('')].join('.');
export function decode(code) {
  const p = String(code || '').trim().split('.'); if (p.length !== 4 || p[0] !== 'SF1' || !AGENT[p[1]]) return null; let name; try { name = decodeURIComponent(p[2]); } catch { return null; }
  if (!/^([0-9a-z]{2})+$/.test(p[3])) return null; const items = []; for (const q of p[3].match(/../g)) { const it = ITEMS[parseInt(q, 36)]; if (!it) return null; if (!items.includes(it.id)) items.push(it.id); }
  return { agent: p[1], name: name.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 26) || 'Build importada', items: items.slice(0, MAX_LEN) };
}

// ---------- Compra automática ----------
const above = (id, up) => { for (let k = ITEM[id].from; k; k = ITEM[k].from) if (k === up) return true; return false; };
// Já tenho o item, ou uma evolução dele
export const has = (id, items) => items.includes(id) || items.some(o => above(o, id));
// Próxima compra da ordem: { id: o que comprar agora, goal: item da build, cost, ok }. Guarda para o próximo item em vez de pular, mas adianta o componente que couber no bolso.
export function nextBuy(order, items, gold) {
  for (const id of order) {
    const it = ITEM[id]; if (!it || has(id, items) || canEquip(it, items)) continue; const cost = itemCost(it, items); if (gold >= cost) return { id, goal: id, cost, ok: true };
    for (let k = it.from; k; k = ITEM[k].from) { const c = ITEM[k]; if (has(k, items) || canEquip(c, items)) continue; const v = itemCost(c, items); if (gold >= v) return { id: k, goal: id, cost: v, ok: true }; }
    return { id, goal: id, cost, ok: false };
  }
  return null;
}
// O que a próxima visita à loja compra com o ouro de agora (now), o item seguinte com o que falta para ele (next) e os que vêm depois (later)
export function plan(order, items, gold, ahead = 4) {
  let own = items.slice(), g = gold; const now = [], later = [], take = q => { own = own.filter(o => o !== ITEM[q.id].from); own.push(q.id); };
  for (let i = 0; i < 12; i++) { const n = nextBuy(order, own, g); if (!n || !n.ok) break; now.push(n); g -= n.cost; take(n); }
  while (later.length <= ahead) { const n = nextBuy(order, own, Infinity); if (!n) break; later.push({ id: n.goal, cost: n.cost }); take(n); }
  const f = later.shift(); return { now, next: f ? { ...f, have: Math.min(g, f.cost) } : null, later: later.map(q => q.id) };
}
// Momento da partida em que cada item entra, pelo custo acumulado
export function phases(items) {
  const out = [['Começo', []], ['Meio', []], ['Final', []]]; let own = [], sum = 0; for (const id of items) { const it = ITEM[id]; if (!it) continue; sum += itemCost(it, own); own = own.filter(o => o !== it.from); own.push(id); out[sum <= 4200 ? 0 : sum <= 15000 ? 1 : 2][1].push(id); }
  return out.filter(p => p[1].length);
}
// O que sobra equipado ao fim da ordem, o custo total e os itens que não caberiam
export function outcome(items) { let own = [], cost = 0; const out = []; for (const id of items) { const it = ITEM[id]; if (!it || has(id, own)) continue; if (canEquip(it, own)) { out.push(id); continue; } cost += itemCost(it, own); own = own.filter(o => o !== it.from); own.push(id); } return { own, cost, out, full: own.length >= SLOTS }; }

// Respostas a situações da partida: ficam à mão, mas nunca entram sozinhas
const SIT = [
  ['mantosol', 'Muito dano de Aetherium', c => c.sp > .58], ['placas', 'Muito dano balístico', c => c.sp >= 0 && c.sp < .4], ['escorpiao', 'Inimigos que curam', c => c.heal > 0], ['retalhadora', 'Tanques inimigos', c => c.tank >= 2], ['frasco', 'Rota difícil', c => c.deaths > 1.3], ['ancora', 'Lentidão e prisões', c => c.slow > 1],
  ['egide', 'Uma habilidade decide a luta', c => c.sp > .68], ['disruptor', 'Quem depende de habilidades', c => c.mage >= 2], ['estatua', 'Virar o alvo de todos', c => c.deaths > 2.2], ['foguetes', 'Alcançar ou fugir', () => false],
];
export function situational(order, items, ctx) { return SIT.filter(s => !order.includes(s[0]) && !has(s[0], items)).map(([id, why, f]) => ({ id, why, hot: !!f(ctx) })).sort((a, b) => b.hot - a.hot).slice(0, 6); }
