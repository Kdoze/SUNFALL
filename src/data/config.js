// Parâmetros globais de balanceamento. Tudo que é ajustável na partida mora aqui.
export const TEAMS = [
  { id: 0, name: 'Os Auríferos', short: 'Auríferos', color: 0xe8a33d, css: '#f0b04a', dark: '#6b4415' },
  { id: 1, name: 'Os Errantes', short: 'Errantes', color: 0x9b6bd6, css: '#b58af0', dark: '#3f2a63' },
];
export const MOVE = {
  radius: .45, height: 1.8, crouchH: 1.15, eye: 1.62, gravity: 21, jump: 7.6, doubleJump: 7.4, wallJump: 7.2, wallPush: 6.2,
  accel: 62, airAccel: 17, friction: 11, slideFriction: 3.6, slideDrag: .3, slideTime: 1.05, slideDown: .35, slideStop: 4.2, slideTurn: 1.5, slideCd: 1.25, sprintMult: 1.42, sprintDelay: 1.0, crouchMult: .55, strafeMult: .93, backMult: .84,
  dash: 15.5, dashTime: .22, airDash: 13.5, slideMin: 5.4, slideBoost: 2.4, step: .56, mantleReach: .75, mantleMax: 2.15, ledgeMax: 2.7,
  maxFall: 34, staminaRegen: 5.2, staminaDelay: .6, zipSpeed: 17, railSpeed: 24, grabTime: .38, waterMult: .86,
};
export const ECON = {
  start: 600, passive: 1.55, troopShare: 28, troopRadius: 38,
  troop: { melee: 38, ranged: 34, support: 42, siege: 88, mini: 12, bomb: 34 }, lastHitShare: .38,
  // Abate: quem finaliza leva menos no fim de jogo e o resto do time divide um butim, para ninguém disparar sozinho
  kill: 240, killPerLevel: 11, killTeam: .1, assist: .5, firstBlood: 150,
  structure: { sentinel: 280, guardian: 380, bastion: 480, generator: 420, core: 0 },
  camp: { swarm: 78, small: 95, medium: 170, large: 300 }, chest: 95, chestGrow: 9, goldRush: 45, boss: 420, train: 160,
  xpPerGold: 1, sell: .5,
};
// XP acumulado para cada nível (1..30)
export const XP = (() => { const a = [0, 0]; let t = 0; for (let l = 2; l <= 30; l++) { t += 190 + (l - 2) * 62; a[l] = t; } return a; })();
export const SKILL_LEVELS = [1, 2, 3, 5, 6, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25];
export const ULT_LEVELS = [5, 12, 19]; // nível mínimo por grau da suprema
// Nível mínimo para cada grau de uma habilidade comum: ninguém leva uma só ao máximo enquanto as outras ficam no chão.
export const RANK_LEVELS = [1, 4, 8, 13];
// Limites de acúmulo: o que passar do teto brando rende só a fração indicada; recarga e roubo de vida têm teto firme.
export const STACK = { speed: [1.1, .5], dmg: [.55, .6], cdr: .4, lifesteal: .16, slowRes: .7 };
export const softCap = (v, [cap, k]) => v > cap ? cap + (v - cap) * k : v;
// Experiência alcança: abaixo da média da partida rende mais, acima rende menos. Vale para os doze agentes.
export const CATCHUP = { k: .05, min: .75, max: 1.4 };
export const LEVEL_GROWTH = { hp: .044, dmg: .022, regen: .05, bonusHp: .03, bonusDmg: .03, ap: 3.2 };
// Renascimento cresce com o relógio: ~10 s no início, 60–70 s a partir dos 35 min. É o que permite fechar partidas.
export const RESPAWN = (lvl, time = 0) => Math.min(70, 9.6 + 52 * Math.pow(Math.min(1, time / 2100), 1.25) + lvl * .27);
// Mitigação: dano final = dano × 100 / (100 + R). Cada ponto vale +1% de vida efetiva (nunca imunidade).
// O teto soma Armadura/Resistência com reduções temporárias; a fadiga de cura fecha a outra rota de imortalidade.
export const MIT = { k: 100, cap: .75, headMax: 2, crit: 1.4, healFatigue: .85, healDecay: 7 };
export const mitigation = r => r >= 0 ? MIT.k / (MIT.k + r) : 2 - MIT.k / (MIT.k - r);
// Tipos de dano: balístico (Armadura), aetherium (Resistência), verdadeiro (ignora defesas).
// Habilidades de dano balístico (metal, impacto e pólvora). Todas as demais causam dano de Aetherium.
export const PHYS = new Set(['ricochet', 'turret', 'charge', 'shock', 'beartrap', 'piercer', 'barrel', 'demo', 'ram', 'ironrain', 'chain', 'whirl', 'pointblank', 'flock', 'upslash', 'boomerang', 'dunes', 'quake', 'stunnade', 'mecha', 'magmine']);
export const DMG_TYPE = { bal: 'Balístico', aet: 'Aetherium', true: 'Verdadeiro' };
// “Procurado”: recompensa extra por sequência ou grande vantagem de Aetherium. Não altera atributos de ninguém.
export const WANTED = { streak: [3, 4, 5, 7, 9], lead: [.3, .45, .62, .85, 1.2], leadFrom: 420, min: 90, perStreak: 70, leadGold: 420, max: 900, helperShare: .4, ambush: .12, slump: .82, slumpMin: .4 };
export const WAVE = { first: 12, every: 30, comp: ['melee', 'melee', 'melee', 'ranged', 'ranged', 'support'], siegeEach: 3, minis: 3, minisLate: 14, bombEach: 2, growth: .055, speed: 5.0, rushSpeed: 9.5 };
export const TROOPS = {
  melee: { hp: 290, dmg: 13, rate: 1.0, range: 2.3, radius: .5, height: 1.75, structMult: .75 },
  ranged: { hp: 190, dmg: 17, rate: .8, range: 17, radius: .45, height: 1.7, structMult: .8 },
  support: { hp: 230, dmg: 7, rate: .8, range: 15, radius: .45, height: 1.7, heal: 13, healR: 9, structMult: .5 },
  // Miudezas: correm na frente, absorvem tiros de torre e valem pouco
  mini: { hp: 92, dmg: 6, rate: 1.25, range: 1.7, radius: .34, height: .95, structMult: .4, speedMult: 1.16 },
  // Tatu-Bomba: rola até o alvo, arma o pavio e explode; abatido por um agente, estoura no meio da própria tropa
  bomb: { hp: 210, dmg: 74, rate: 1, range: 2.1, radius: .55, height: 1.15, structMult: 3.4, speedMult: 1.05, boom: 3.4, fuse: .75 },
  siege: { hp: 720, dmg: 48, rate: .42, range: 22, radius: 1.0, height: 2.2, structMult: 2.6, splash: 2.4 },
};
export const STRUCTS = {
  sentinel: { name: 'Sentinela', hp: 4700, range: 25, dmg: 62, rate: 1.0, radius: 1.5, height: 7, muzzle: 6.4, splash: 0, ramp: .28 },
  guardian: { name: 'Guardião Mecânico', hp: 6800, range: 23, dmg: 84, rate: .62, radius: 2.0, height: 5.5, muzzle: 4.4, splash: 4.2, ramp: .2, slam: 9 },
  bastion: { name: 'Bastião', hp: 8600, range: 28, dmg: 58, rate: 1.7, radius: 2.6, height: 8, muzzle: 7, splash: 0, ramp: .16 },
  generator: { name: 'Gerador', hp: 6400, range: 20, dmg: 50, rate: .9, radius: 2.0, height: 5, muzzle: 4.6, splash: 0, ramp: .15 },
  core: { name: 'Coração Solar', hp: 13500, range: 26, dmg: 80, rate: .9, radius: 3.0, height: 6, muzzle: 5.5, splash: 3.5, ramp: .1 },
};
export const BACKDOOR = .22; // fração do dano recebido por estruturas sem tropas inimigas por perto
// Desgaste: a partir do minuto 35 as estruturas das duas equipes recebem dano crescente, para a partida não passar de ~45 min
export const WEAR = { from: 2100, perMin: .09, max: 1.2 };
export const wearOf = t => t > WEAR.from ? 1 + Math.min(WEAR.max, (t - WEAR.from) / 60 * WEAR.perMin) : 1;
export const TROOP_NAMES = { melee: 'Tropa de choque', ranged: 'Atirador da tropa', support: 'Portador da chama', siege: 'Canhão de cerco', mini: ['Engrenito', 'Diabrete'], bomb: ['Tatu-Bomba', 'Frasco Rolante'] };
// Pontos de coleta espalhados pelo mapa. Quebrar rende Aetherium e experiência a quem deu o golpe final (e parte a quem está junto).
export const NODES = {
  vein: { name: 'Veio de Aetherium', hp: 440, gold: 58, share: .4, respawn: 95, radius: .95, height: 1.7, icon: 'crystal' },
  cache: { name: 'Caixote de suprimentos', hp: 150, gold: 26, share: .3, heal: .14, ammo: 1, respawn: 75, radius: .6, height: 1.1, icon: 'coin' },
  idol: { name: 'Ídolo Solar', hp: 1500, gold: 140, share: .5, buff: 40, respawn: 170, radius: 1.15, height: 3.1, icon: 'star' },
  cart: { name: 'Vagonete de minério', hp: 620, gold: 78, share: .4, respawn: 125, radius: 1.05, height: 1.5, icon: 'crystal' },
  cactus: { name: 'Cacto de ouro', hp: 200, gold: 30, share: .3, heal: .05, stam: 2, respawn: 80, radius: .6, height: 1.7, icon: 'coin' },
  pot: { name: 'Jarro antigo', hp: 45, gold: 11, share: .25, respawn: 60, radius: .42, height: .95, icon: 'coin' },
  powder: { name: 'Barril de pólvora', hp: 40, boom: 4.4, dmg: 90, respawn: 60, radius: .5, height: 1.15 },
};
export const NODE_GROWTH = { hp: .05, gold: .035 };
// Lascas de Aetherium: trilhas de cinco pedaços que se recolhem ao passar por cima. Quem completa a trilha ganha um bônus.
export const SHARD = { gold: 6, full: 18, window: 14, respawn: 75, reach: 1.7 };
// Caixas comuns do cenário também rendem um troco a quem quebra
export const CRATE_GOLD = 8;
export const CAMPS = {
  swarm: { mobs: [['escaravelho', -1.4, 0], ['escaravelho', 1.4, .3], ['escaravelho', 0, 1.6], ['escaravelho', .2, -1.5]], respawn: 65, first: 45 },
  small: { mobs: [['coiote', -1.6, 0], ['coiote', 1.6, .6], ['coiote', 0, 2]], respawn: 85, first: 75 },
  medium: { mobs: [['javali', 0, 0], ['coiote', -2.4, 1], ['coiote', 2.4, 1]], respawn: 110, first: 90 },
  large: { mobs: [['golem', 0, 0], ['javali', -3, 1.4]], respawn: 150, first: 120 },
};
export const MOBS = {
  escaravelho: { name: 'Escaravelho de Cobre', hp: 125, dmg: 9, rate: 1.1, range: 1.9, speed: 6.2, radius: .45, height: .8 },
  coiote: { name: 'Coiote de Sílex', hp: 260, dmg: 15, rate: 1.0, range: 2.4, speed: 6.6, radius: .55, height: 1.2 },
  javali: { name: 'Javali Couraçado', hp: 620, dmg: 32, rate: .7, range: 2.8, speed: 5.4, radius: .85, height: 1.6 },
  golem: { name: 'Golem de Aetherium', hp: 1250, dmg: 58, rate: .55, range: 4, speed: 3.6, radius: 1.2, height: 3, slam: 4.5 },
};
export const BOSSES = {
  colosso: { name: 'Colosso de Ferro', hp: 7800, dmg: 95, radius: 2.6, height: 7.5, spawn: 420, respawn: 330, speed: 2.4, leash: 26 },
  serpente: { name: 'Serpente Solar', hp: 7000, dmg: 80, radius: 2.2, height: 6.5, spawn: 600, respawn: 360, speed: 0, leash: 28 },
};
export const TRAIN = { first: 480, every: 330, warn: 20, capture: 12, chooseTime: 9, speed: 7.2, engineHp: 3200, cannonHp: 850, structDps: 135, cannonDmg: 46, cannonRate: .8, cannonRange: 26, idleTimeout: 100, siegeTime: 26 };
export const EVENTS = {
  sandstorm: { name: 'Tempestade de Areia', warn: 12, dur: 55, desc: 'Visibilidade reduzida na região.' },
  eclipse: { name: 'Eclipse', warn: 12, dur: 60, desc: 'Cristais recarregam energia e curam quem estiver próximo.' },
  collapse: { name: 'Desmoronamento', warn: 10, dur: 110, desc: 'O desfiladeiro foi bloqueado. Uma fenda lateral se abriu.' },
  goldrush: { name: 'Febre do Ouro', warn: 15, dur: 60, desc: 'Veios de Aetherium afloram numa região neutra.' },
  failure: { name: 'Falha Industrial', warn: 10, dur: 50, desc: 'Trilhos aéreos e plataformas fora de operação.' },
};
export const SKY = [ // ciclo visual (minutos)
  { t: 0, name: 'Amanhecer' }, { t: 10, name: 'Sol a pino' }, { t: 20, name: 'Pôr do sol' }, { t: 30, name: 'Anoitecer' }, { t: 40, name: 'Eclipse' },
];
