// 52 equipamentos em quatro categorias. Limites: 12 espaços, no máximo 4 por categoria e 3 itens ativos.
export const CATS = { arma: { name: 'Armamento', color: '#d9803a' }, vida: { name: 'Vitalidade', color: '#6fae5a' }, energia: { name: 'Energia', color: '#a678e0' }, mov: { name: 'Mobilidade', color: '#58b5b8' } };
export const SLOTS = 12, PER_CAT = 4, MAX_ACTIVE = 3;
const T = [0, 500, 1300, 3000, 5700];
const I = (id, cat, tier, name, stats, desc, o = {}) => ({ id, cat, tier, name, stats, desc, cost: T[tier], ...o });
export const ITEMS = [
  // ARMAMENTO
  I('polvora', 'arma', 1, 'Pólvora Fina', { dmg: .09 }, 'Grãos menores, estrondo maior.'),
  I('tambor', 'arma', 1, 'Tambor Estendido', { ammo: .3, dmg: .04 }, 'Mais tiros antes da pausa.'),
  I('gatilho', 'arma', 1, 'Gatilho Leve', { rate: .08 }, 'Sensível como um segredo.'),
  I('mola', 'arma', 1, 'Mola de Recarga', { reload: .22, dmg: .03 }, 'Recarrega antes do eco.'),
  I('ponta', 'arma', 2, 'Ponta de Aço', { dmg: .12, pen: 13 }, 'Ignora parte da armadura.', { from: 'polvora' }),
  I('mira', 'arma', 2, 'Mira de Latão', { dmg: .08, head: .1 }, 'Amplia o dano de acertos na cabeça.', { from: 'polvora' }),
  I('cadencia', 'arma', 2, 'Engrenagem de Cadência', { rate: .17, ammo: .15 }, 'O tambor nunca descansa.', { from: 'gatilho' }),
  I('incendiaria', 'arma', 2, 'Balas Incendiárias', { dmg: .08, ap: 8 }, 'Acertos queimam por 2 s (dano de Aetherium).', { from: 'tambor', pas: 'burn' }),
  I('escorpiao', 'arma', 2, 'Veneno de Escorpião', { dmg: .09, hp: 60 }, 'Acertos reduzem a cura recebida pelo alvo em 35% por 4 s.', { from: 'mola', pas: 'antiheal' }),
  I('retalhadora', 'arma', 3, 'Retalhadora', { dmg: .19, pen: 22 }, 'Cada acerto remove 3 de Armadura (até 6x) por 4 s.', { from: 'ponta', pas: 'shred' }),
  I('dente', 'arma', 3, 'Dente de Serpente', { dmg: .16, lifesteal: .09, crit: .1 }, 'Rouba vida; a cada 10 acertos no corpo, um é crítico (1,4x).', { from: 'incendiaria' }),
  I('agulha', 'arma', 3, 'Olho da Agulha', { dmg: .2, head: .15 }, 'Acertos a mais de 30 m causam 12% a mais.', { from: 'mira', pas: 'longshot' }),
  I('ecosolar', 'arma', 4, 'Eco Solar', { rate: .25, dmg: .24, ammo: .2 }, 'A cada 6 acertos, um raio salta para dois inimigos próximos.', { from: 'cadencia', pas: 'chain' }),
  I('juizo', 'arma', 4, 'Juízo Final', { dmg: .36, crit: .15 }, 'Alvos com menos de 30% de vida recebem 18% mais dano.', { from: 'dente', pas: 'execute' }),
  // VITALIDADE
  I('cantil', 'vida', 1, 'Cantil Cheio', { hp: 95, regen: 1.6 }, 'Água limpa vale mais que ouro.'),
  I('colete', 'vida', 1, 'Colete de Couro', { armor: 11, hp: 50 }, 'Curtido em sol e azar.'),
  I('amuleto', 'vida', 1, 'Amuleto Errante', { spirit: 14, hp: 50 }, 'Reduz dano de Aetherium.'),
  I('placas', 'vida', 2, 'Placas Rebitadas', { armor: 21, hp: 130 }, 'Contra balas, lâminas e explosões.', { from: 'colete' }),
  I('mantosol', 'vida', 2, 'Manto Solar', { spirit: 24, hp: 130 }, 'Resistência a habilidades e armas de energia.', { from: 'amuleto' }),
  I('frasco', 'vida', 2, 'Frasco de Emergência', { hp: 110 }, 'ATIVO: recupera 24% da vida em 3 s.', { from: 'cantil', act: 'flask', cd: 45 }),
  I('sanguessuga', 'vida', 2, 'Sanguessuga Mecânica', { hp: 110, lifesteal: .1 }, 'Rouba vida com a arma.', { from: 'cantil' }),
  I('reativo', 'vida', 3, 'Escudo Reativo', { hp: 210, armor: 10 }, 'Abaixo de 40% de vida, ganha escudo de 25% da vida máxima (40 s).', { from: 'placas', pas: 'reactive' }),
  I('coracao', 'vida', 3, 'Coração de Ferro', { hp: 400, regen: 6 }, 'Fora de combate, regenera 2,5% da vida por segundo.', { from: 'cantil', pas: 'ooc' }),
  I('espinhos', 'vida', 3, 'Couraça de Espinhos', { armor: 32, hp: 200 }, 'Devolve 18% do dano de armas recebido.', { from: 'placas', pas: 'thorns' }),
  I('egide', 'vida', 3, 'Égide Elemental', { spirit: 38, hp: 200 }, 'Bloqueia uma habilidade inimiga a cada 22 s.', { from: 'mantosol', pas: 'spellshield' }),
  I('fenix', 'vida', 4, 'Relicário da Fênix', { hp: 420, armor: 13, spirit: 13 }, 'Evita a morte uma vez a cada 240 s, renascendo com 35% da vida.', { from: 'reativo', pas: 'phoenix' }),
  I('estatua', 'vida', 4, 'Estátua de Ouro', { armor: 29, spirit: 29, hp: 180 }, 'ATIVO: torna-se intangível e imóvel por 2 s.', { from: 'egide', act: 'statue', cd: 110 }),
  // ENERGIA
  I('lente', 'energia', 1, 'Lente de Quartzo', { ap: 13 }, 'Concentra o poder das habilidades.'),
  I('ampulheta', 'energia', 1, 'Ampulheta Lascada', { cdr: .06 }, 'Tempo a favor.'),
  I('bobina', 'energia', 1, 'Bobina Longa', { range: .08, dur: .08 }, 'Alcance e duração de efeitos.'),
  I('bateria', 'energia', 1, 'Bateria de Latão', { ap: 7, heal: .09 }, 'Potencializa curas e escudos.'),
  I('prisma', 'energia', 2, 'Prisma de Aetherium', { ap: 29 }, 'Luz partida em força.', { from: 'lente' }),
  I('cronometro', 'energia', 2, 'Cronômetro de Bolso', { cdr: .12, ap: 9 }, 'Habilidades voltam antes.', { from: 'ampulheta' }),
  I('alongador', 'energia', 2, 'Amplificador Rúnico', { dur: .18, range: .14, ap: 8 }, 'Efeitos mais longos e distantes.', { from: 'bobina' }),
  I('calice', 'energia', 2, 'Cálice da Aurora', { heal: .22, ap: 13, hp: 90 }, 'Para quem mantém os outros vivos.', { from: 'bateria' }),
  I('catalisador', 'energia', 3, 'Catalisador Instável', { ap: 48 }, 'Dano de habilidade queima 3% da vida máxima do alvo.', { from: 'prisma', pas: 'catalyst' }),
  I('disruptor', 'energia', 3, 'Pulso Disruptor', { ap: 32, hp: 120 }, 'ATIVO: silencia inimigos a até 9 m por 1,8 s.', { from: 'prisma', act: 'disrupt', cd: 38 }),
  I('sifao', 'energia', 3, 'Sifão Arcano', { ap: 34, spellsteal: .15, hp: 130 }, 'Habilidades curam 15% do dano causado.', { from: 'calice' }),
  I('nucleo', 'energia', 4, 'Núcleo Estelar', { ap: 95 }, 'Aumenta todo o poder de habilidade em 18%.', { from: 'catalisador', pas: 'apmult' }),
  I('eterno', 'energia', 4, 'Relógio Eterno', { cdr: .24, ap: 45 }, 'Eliminações e assistências reduzem recargas em 25%.', { from: 'cronometro', pas: 'refresh' }),
  // MOBILIDADE
  I('botas', 'mov', 1, 'Botas de Viagem', { speed: .38 }, 'Mais chão por minuto.'),
  I('esporas', 'mov', 1, 'Esporas de Prata', { stamina: 1 }, '+1 carga de stamina.'),
  I('molas', 'mov', 1, 'Solas de Mola', { jump: .14, stamRegen: .15 }, 'Saltos mais altos.'),
  I('botasvento', 'mov', 2, 'Botas do Vendaval', { speed: .72, slowRes: .15 }, 'Velocidade e resistência a lentidão.', { from: 'botas' }),
  I('esporasouro', 'mov', 2, 'Esporas de Ouro', { stamina: 1, stamRegen: .32, speed: .2 }, 'Esquivas com mais frequência.', { from: 'esporas' }),
  I('capa', 'mov', 2, 'Capa do Fugitivo', { speed: .35, hp: 70 }, 'Após esquivar: +20% de velocidade e 15% de resistência por 1,5 s.', { from: 'esporas', pas: 'cape' }),
  I('ancora', 'mov', 2, 'Âncora de Sela', { slowRes: .42, hp: 140 }, 'Resistência a lentidão.', { from: 'botas' }),
  I('planador', 'mov', 3, 'Planador de Lona', { speed: .45, jump: .24, dmg: .08 }, 'Segure o salto no ar para planar. +8% de dano no ar.', { from: 'molas', pas: 'glide' }),
  I('foguetes', 'mov', 3, 'Botas-Foguete', { speed: .6, hp: 100 }, 'ATIVO: impulso na direção da mira.', { from: 'esporasouro', act: 'rocket', cd: 24 }),
  I('relampago', 'mov', 3, 'Passadas do Relâmpago', { speed: 1.1, rate: .08 }, 'Acertar inimigos concede +10% de velocidade por 2 s.', { from: 'botasvento', pas: 'momentum' }),
  I('ventania', 'mov', 4, 'Espírito da Ventania', { speed: .85, stamina: 2, stamRegen: .3, hp: 150 }, 'Esquivar concede escudo de 120 (6 s de recarga).', { from: 'capa', pas: 'dashshield' }),
  I('fantasma', 'mov', 4, 'Passo do Fantasma', { speed: .95, ap: 25, dmg: .1 }, 'ATIVO: 3 s de invisibilidade e velocidade.', { from: 'relampago', act: 'vanish', cd: 60 }),
];
export const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));
export const STAT_LABEL = { dmg: ['Dano da arma', '%'], rate: ['Cadência', '%'], ammo: ['Munição', '%'], reload: ['Recarga', '%'], pen: ['Penetração de armadura', ''], head: ['Dano na cabeça', '%'], crit: ['Carga crítica', '%'], hp: ['Vida', ''], armor: ['Armadura', ''], spirit: ['Resistência', ''], regen: ['Regeneração', '/s'], lifesteal: ['Roubo de vida', '%'], spellsteal: ['Sifão de habilidade', '%'], ap: ['Poder de habilidade', ''], cdr: ['Redução de recarga', '%'], range: ['Alcance', '%'], dur: ['Duração', '%'], heal: ['Amplificação de cura', '%'], speed: ['Velocidade', ' m/s'], stamina: ['Stamina', ''], stamRegen: ['Recup. de stamina', '%'], jump: ['Salto', '%'], slowRes: ['Resist. a lentidão', '%'] };
export const statText = (k, v) => { const l = STAT_LABEL[k]; return `+${String(l[1] === '%' ? Math.round(v * 100) : +v.toFixed(2)).replace('.', ',')}${l[1]} ${l[0]}`; };
// Custo restante considerando o componente já possuído.
// Efeito do item em uma linha: atributos e, quando existe, o que ele faz de especial
export const brief = it => [...Object.keys(it.stats).map(k => statText(k, it.stats[k])), ...(it.act ? ['tem uso ativo'] : [])].join(' · ');
export const itemCost = (it, owned) => it.cost - (it.from && owned.includes(it.from) ? ITEM[it.from].cost : 0);
export function canEquip(it, owned) {
  const list = owned.filter(i => i !== it.from);
  if (list.includes(it.id)) return 'Já equipado';
  if (list.length >= SLOTS) return 'Sem espaços livres';
  if (list.filter(i => ITEM[i].cat === it.cat).length >= PER_CAT) return `Máximo de ${PER_CAT} em ${CATS[it.cat].name}`;
  if (it.act && list.filter(i => ITEM[i].act).length >= MAX_ACTIVE) return `Máximo de ${MAX_ACTIVE} itens ativos`;
  return null;
}
// Recomendações por função (ordem de compra) — usadas na interface e como base das compras dos bots.
export const BUILDS = {
  duelista: ['polvora', 'botas', 'cantil', 'ponta', 'sanguessuga', 'botasvento', 'cadencia', 'retalhadora', 'reativo', 'relampago', 'dente', 'juizo', 'cronometro', 'fenix'],
  assassino: ['polvora', 'esporas', 'lente', 'capa', 'ponta', 'prisma', 'botasvento', 'incendiaria', 'dente', 'catalisador', 'relampago', 'reativo', 'juizo', 'fantasma'],
  atirador: ['polvora', 'tambor', 'botas', 'mira', 'cadencia', 'cantil', 'botasvento', 'agulha', 'sanguessuga', 'incendiaria', 'ecosolar', 'reativo', 'planador', 'juizo'],
  tanque: ['colete', 'cantil', 'botas', 'placas', 'mantosol', 'botasvento', 'coracao', 'cronometro', 'espinhos', 'egide', 'ancora', 'polvora', 'ponta', 'fenix'],
  suporte: ['bateria', 'cantil', 'ampulheta', 'calice', 'cronometro', 'botas', 'placas', 'botasvento', 'alongador', 'sifao', 'egide', 'eterno', 'coracao', 'estatua'],
  controle: ['lente', 'bobina', 'cantil', 'prisma', 'cronometro', 'botas', 'alongador', 'mantosol', 'catalisador', 'botasvento', 'disruptor', 'reativo', 'nucleo', 'estatua'],
  especialista: ['lente', 'polvora', 'cantil', 'prisma', 'botas', 'cronometro', 'incendiaria', 'placas', 'botasvento', 'catalisador', 'alongador', 'reativo', 'nucleo', 'eterno'],
  recon: ['polvora', 'botas', 'gatilho', 'cadencia', 'mira', 'botasvento', 'cantil', 'cronometro', 'incendiaria', 'agulha', 'relampago', 'reativo', 'ecosolar', 'fantasma'],
};
