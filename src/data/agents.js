// Definições dos 17 agentes: atributos, armas, passivas, habilidades e metadados de IA.
// Valores por grau: [1,2,3,4] (habilidades) e [1,2,3] (suprema). `ap` = proporção do poder de habilidade.
const W = o => ({ type: 'hitscan', pellets: 1, spread: .6, moveSpread: 1.1, airSpread: 1.6, aimSpread: .45, bloom: .25, bloomMax: 2.2, recoil: [.5, .18], fall: [24, 55], fallMin: .45, head: 1.6, auto: true, dt: 'bal', zoom: 1.25, ...o });
export const ROLES = { duelista: 'Duelista', tanque: 'Tanque', suporte: 'Suporte', assassino: 'Assassino', atirador: 'Atirador', controle: 'Controle', especialista: 'Especialista', recon: 'Reconhecimento' };

export const AGENTS = [
  {
    id: 'silas', rate: [3, 4, 3, 1, 2], name: 'Silas', title: 'O Pistoleiro', role: 'duelista', cls: 'Duelista', diff: 3, hp: 640, armor: 13, spirit: 6, speed: 6.5, regen: 2.2, stamina: 3,
    weapon: W({ name: 'Gêmeas de Bronze', kind: 'dual', dmg: 26, rate: 4.4, mag: 12, reload: 1.55, spread: .5, recoil: [.75, .22], fall: [22, 48], auto: false }),
    range: 18, bio: 'Venceu trinta e dois duelos e perdeu o único que importava. Procura o homem que comprou a morte de seu irmão com uma moeda de Aetherium.',
    pers: 'Calmo, irônico, cavalheiro até o primeiro tiro.', strong: 'Dano sustentado preciso; ótimo em 1x1.', weak: 'Sem controle de grupo; sofre contra tanques com escudo.', syn: ['crow', 'aurora'], counter: ['atlas', 'nyx'], look: { cloth: 0x5a2e22, cloth2: 0x8c3b2a, metal: 0xc9963f, skin: 0xc98f66, hair: 0x2b1b14 },
    passive: { name: 'Mão Firme', desc: 'Cada acerto consecutivo aumenta o dano do próximo disparo em 5% (até 6x). Errar remove 2 acúmulos.', max: 6, per: .05 },
    abilities: [
      { id: 'ricochet', name: 'Bala Ricochete', desc: 'Disparo que ricocheteia em superfícies e procura o alvo mais próximo a cada quique.', cd: [11, 10, 9, 8], dmg: [75, 110, 150, 195], ap: .9, range: 45, bounces: 3, ai: { use: 'poke', range: 34, los: false } },
      { id: 'coyote', name: 'Rolamento do Coiote', desc: 'Rola na direção do movimento, reduz dano recebido e recarrega metade do tambor.', cd: [12, 11, 10, 9], refill: [.5, .6, .7, .8], ai: { use: 'mobility', range: 30 } },
      { id: 'bounty', name: 'Recompensa', desc: 'Marca um adversário: ele recebe mais dano de Silas e fica revelado. Eliminá-lo rende Aetherium.', cd: [18, 17, 16, 14], amp: [.12, .15, .18, .22], dur: 8, range: 45, ai: { use: 'debuff', range: 38, los: true } },
      { id: 'duel', name: 'Duelo ao Pôr do Sol', desc: 'Seis disparos especiais, precisos e devastadores. Ainda exigem mira manual.', cd: [110, 98, 85], dmg: [105, 145, 190], ap: .7, dur: 9, shots: 6, ai: { use: 'burst', range: 32, los: true } },
    ],
  },
  {
    id: 'vera', rate: [2, 3, 2, 3, 4], name: 'Vera', title: 'A Engenheira', role: 'especialista', cls: 'Especialista', diff: 3, hp: 610, armor: 10, spirit: 10, speed: 6.2, regen: 2, stamina: 3,
    weapon: W({ name: 'Rifle Pneumático', kind: 'rifle', type: 'projectile', speed: 95, dmg: 23, rate: 5, mag: 24, reload: 1.9, spread: .6, recoil: [.35, .15], fall: [28, 60], pr: .09 }),
    range: 24, bio: 'Construiu a primeira bomba de Aetherium de Solária aos dezesseis anos. Desmontou-a aos dezessete, quando viu para que servia.',
    pers: 'Acelerada, sarcástica, fala com as próprias máquinas.', strong: 'Controle de território e defesa de estruturas.', weak: 'Lenta para reposicionar suas construções.', syn: ['atlas', 'magnus'], counter: ['brutus', 'kai'], look: { cloth: 0x2f6266, cloth2: 0xc98a3a, metal: 0xb0753a, skin: 0xe0ab82, hair: 0xa1431f },
    passive: { name: 'Sucata Viva', desc: 'Eliminações próximas geram sucata: cada uma reduz a recarga das construções em 1 s.', per: 1 },
    abilities: [
      { id: 'turret', name: 'Torreta Vaporosa', desc: 'Monta uma torreta automática que atira em inimigos visíveis.', cd: [24, 22, 20, 18], hp: [260, 360, 480, 640], dmg: [8, 12, 15.5, 20], ap: .06, dur: 32, range: 9, ground: true, max: 2, ai: { use: 'zone', range: 24, self: true } },
      { id: 'magmine', name: 'Mina Magnética', desc: 'Mina invisível que puxa os inimigos e explode.', cd: [16, 15, 14, 12], dmg: [80, 120, 165, 215], ap: .8, r: 5, dur: 60, range: 14, ground: true, max: 3, ai: { use: 'trap', range: 14, chase: true } },
      { id: 'drone', name: 'Drone de Reparo', desc: 'Drone que orbita e cura aliados e construções próximos.', cd: [22, 21, 20, 18], hps: [15, 21, 28, 36], ap: .14, dur: 8, r: 11, ai: { use: 'heal', self: true } },
      { id: 'mecha', name: 'Colosso Portátil', desc: 'Entra em um mecha: casco blindado, metralhadora giratória e pisão.', cd: [140, 125, 110], hull: [900, 1350, 1900], dmg: [15, 20, 26], ap: .08, dur: 15, ai: { use: 'burst', range: 26, self: true } },
    ],
  },
  {
    id: 'atlas', rate: [1, 3, 5, 4, 4], name: 'Atlas', title: 'A Fortaleza', role: 'tanque', cls: 'Tanque', diff: 2, hp: 900, armor: 29, spirit: 16, speed: 5.9, regen: 3.4, stamina: 3,
    weapon: W({ name: 'Escopeta Industrial', kind: 'shotgun', dmg: 11, pellets: 9, rate: 1.35, mag: 6, reload: 2.2, spread: 3.6, moveSpread: .6, aimSpread: 2.6, bloom: .4, recoil: [2.2, .5], fall: [9, 24], fallMin: .2, head: 1.5, auto: false }),
    range: 9, bio: 'Operário que segurou sozinho o teto da Mina 7 por dois dias. A armadura veio depois; a coluna de aço, também.',
    pers: 'Gentil, lento para falar, impossível de mover.', strong: 'Inicia lutas e protege aliados.', weak: 'Alcance curto; vulnerável a perfuração de armadura.', syn: ['elias', 'rex'], counter: ['brutus', 'rose'], look: { cloth: 0x7a4a2a, cloth2: 0x3a4a4c, metal: 0x8a939a, skin: 0x8a5a3c, hair: 0x1c1512 },
    passive: { name: 'Casco Reforçado', desc: 'Receber dano concede 3 de armadura por 5 s, acumulando até 8 vezes.', per: 3, max: 8 },
    abilities: [
      { id: 'shield', name: 'Escudo Frontal', desc: 'Ergue um escudo que bloqueia disparos vindos da frente.', cd: [16, 15, 14, 13], hp: [350, 500, 680, 900], ap: 1.2, dur: 5, ai: { use: 'defense', range: 26 } },
      { id: 'charge', name: 'Investida', desc: 'Avança em linha reta, arrastando o primeiro inimigo. Atordoa contra paredes.', cd: [15, 14, 13, 11], dmg: [70, 105, 140, 180], ap: .6, dist: 15, stun: 1.0, ai: { use: 'engage', range: 14, los: true } },
      { id: 'shock', name: 'Onda de Impacto', desc: 'Golpeia o chão: dano e lentidão em cone.', cd: [10, 9.5, 9, 8], dmg: [72, 108, 145, 190], ap: .8, r: 10, slow: .35, dur: 2.2, ai: { use: 'aoe', range: 9 } },
      { id: 'fortress', name: 'Última Muralha', desc: 'Ergue uma fortaleza circular temporária: aliados dentro recebem 30% menos dano.', cd: [130, 118, 105], hp: [900, 1300, 1800], r: 6.5, dur: 9, resist: .3, ai: { use: 'teamdef', range: 14, self: true } },
    ],
  },
  {
    id: 'luna', rate: [5, 4, 1, 1, 2], name: 'Luna', title: 'A Fantasma', role: 'assassino', cls: 'Assassina', diff: 4, hp: 630, armor: 6, spirit: 10, speed: 6.9, regen: 2, stamina: 4,
    weapon: W({ name: 'Sussurro & Adagas', kind: 'pistol', dmg: 25.5, rate: 4.8, mag: 14, reload: 1.35, spread: .7, recoil: [.55, .2], fall: [16, 36], silent: true }),
    range: 9, meleeMult: 1.5, bio: 'Morreu no incêndio de Véu Alto. O Aetherium discordou.', pers: 'Fala pouco e baixo; acha graça de coisas erradas.', strong: 'Elimina alvos isolados e some.', weak: 'Frágil; revelação e controle a anulam.', syn: ['iris', 'crow'], counter: ['crow', 'rose'], look: { cloth: 0x2a2140, cloth2: 0x6a4a8e, metal: 0x9fa8c0, skin: 0xd9c0b8, hair: 0xe6e2f0 },
    passive: { name: 'Passo Oculto', desc: 'Ataques pelas costas causam 26% mais dano.', per: .26 },
    abilities: [
      { id: 'cloak', name: 'Manto de Penumbra', desc: 'Fica invisível e veloz. Atacar encerra o efeito e fortalece o primeiro golpe.', cd: [20, 18, 16, 14], dur: [4.5, 5, 5.5, 6], haste: .18, bonus: [40, 60, 80, 105], ap: .6, ai: { use: 'stealth', range: 40, self: true } },
      { id: 'blink', name: 'Passo Fantasma', desc: 'Teleporta-se a curta distância na direção da mira.', cd: [13, 12, 11, 9], range: [11, 12, 13, 15], ai: { use: 'gapclose', range: 16 } },
      { id: 'decoy', name: 'Reflexo', desc: 'Projeta uma cópia ilusória que corre e dispara sem causar dano.', cd: [18, 17, 16, 14], dur: [6, 7, 8, 9], ai: { use: 'decoy', range: 30 } },
      { id: 'spectral', name: 'Véu Espectral', desc: 'Entra na dimensão espectral: intangível por instantes. Ao retornar, explode em lâminas.', cd: [105, 94, 82], dur: 2.8, dmg: [170, 250, 340], ap: 1.1, r: 6, ai: { use: 'burst', range: 14, escape: true } },
    ],
  },
  {
    id: 'elias', rate: [2, 2, 2, 1, 5], name: 'Elias', title: 'O Médico', role: 'suporte', cls: 'Suporte', diff: 2, hp: 620, armor: 8, spirit: 16, speed: 6.3, regen: 2.6, stamina: 3,
    weapon: W({ name: 'Rifle Alquímico', kind: 'rifle', type: 'projectile', speed: 80, dmg: 29, rate: 3.6, mag: 18, reload: 1.8, spread: .5, recoil: [.4, .15], fall: [28, 60], pr: .1 }),
    range: 22, bio: 'Cirurgião de guerra dos dois lados. Guarda uma lista com cada nome que não conseguiu salvar.', pers: 'Paciente, seco, prático.', strong: 'Sustento constante e ressurreição.', weak: 'Baixo dano; canalizações interrompíveis.', syn: ['atlas', 'dante'], counter: ['luna', 'kai'], look: { cloth: 0xd9cdb4, cloth2: 0x3f7375, metal: 0xb08a4a, skin: 0x9c6b48, hair: 0x4a4440 },
    passive: { name: 'Juramento', desc: 'Curas são 25% mais fortes em aliados com menos de 35% de vida.', per: .25 },
    abilities: [
      { id: 'healdart', name: 'Dardo Restaurador', desc: 'Dispara um projétil que cura o aliado atingido. Sem alvo aliado, cura Elias.', cd: [7, 6.5, 6, 5], heal: [80, 118, 160, 206], ap: .7, range: 42, ai: { use: 'heal', range: 38, ally: true } },
      { id: 'regen', name: 'Granada Regenerativa', desc: 'Área que cura aliados ao longo do tempo.', cd: [19, 18, 17, 15], hps: [26, 38, 52, 68], ap: .22, dur: 5, r: 5.5, range: 26, ground: true, ai: { use: 'heal', range: 24, area: true } },
      { id: 'stim', name: 'Estimulante', desc: 'Acelera um aliado (e Elias) e aumenta sua cadência.', cd: [20, 19, 18, 16], haste: .25, rate: [.15, .2, .25, .32], dur: 5, range: 32, ai: { use: 'buff', range: 28, ally: true } },
      { id: 'revive', name: 'Contrato com a Vida', desc: 'Canaliza por 3 s para ressuscitar um aliado eliminado há pouco. Pode ser interrompido.', cd: [150, 130, 110], hp: [.45, .6, .8], window: 14, channel: 3, range: 9, ai: { use: 'revive', range: 30 } },
    ],
  },
  {
    id: 'rose', rate: [2, 5, 1, 2, 2], name: 'Rose', title: 'A Caçadora', role: 'atirador', cls: 'Atiradora de Precisão', diff: 4, hp: 630, armor: 6, spirit: 6, speed: 6.2, regen: 2, stamina: 3,
    weapon: W({ name: 'Viúva Longa', kind: 'sniper', dmg: 108, rate: 1, mag: 5, reload: 2.5, spread: 2.2, moveSpread: 2.2, airSpread: 3, aimSpread: .05, bloom: 1.2, recoil: [3, .5], fall: [70, 120], fallMin: .8, head: 1.75, auto: false, zoom: 3.2 }),
    range: 42, bio: 'Filha de caçadores do Ermo. Rastreia a fera solar que levou a mãe — e quem pagou para soltá-la.', pers: 'Metódica, impaciente com barulho.', strong: 'Alcance extremo e punição de erros.', weak: 'Vulnerável a curta distância.', syn: ['crow', 'magnus'], counter: ['luna', 'kai'], look: { cloth: 0x5c6b45, cloth2: 0x7c3b30, metal: 0x6b5a48, skin: 0xd8a077, hair: 0x8c2f1c },
    passive: { name: 'Olho de Falcão', desc: 'Dano da arma aumenta com a distância: até +22% a 60 m.', per: .22 },
    abilities: [
      { id: 'beartrap', name: 'Armadilha de Mola', desc: 'Prende e revela quem pisar.', cd: [16, 15, 14, 12], dmg: [50, 80, 110, 145], ap: .4, root: 1.6, dur: 70, range: 8, ground: true, max: 3, ai: { use: 'trap', range: 12, defend: true } },
      { id: 'thermal', name: 'Visão Térmica', desc: 'Enxerga inimigos através de obstáculos em alcance limitado.', cd: [24, 22, 20, 18], r: [34, 38, 42, 48], dur: 6, ai: { use: 'scout', range: 50, self: true } },
      { id: 'grapple', name: 'Gancho de Caça', desc: 'Puxa Rose até a superfície mirada.', cd: [15, 14, 12, 10], range: [24, 27, 30, 34], ai: { use: 'escape', range: 30 } },
      { id: 'piercer', name: 'Último Suspiro', desc: 'Após mirar por 0,9 s, dispara um projétil perfurante de alcance extremo.', cd: [95, 85, 72], dmg: [300, 430, 580], ap: 1.0, windup: .9, range: 160, ai: { use: 'snipe', range: 110, los: true } },
    ],
  },
  {
    id: 'brutus', rate: [2, 4, 4, 2, 2], name: 'Brutus', title: 'O Demolidor', role: 'tanque', cls: 'Tanque Ofensivo', diff: 3, hp: 800, armor: 22, spirit: 10, speed: 5.9, regen: 3, stamina: 3,
    weapon: W({ name: 'Canhão “Dona Berta”', kind: 'cannon', type: 'projectile', speed: 46, grav: 7, dmg: 62, rate: 1.15, mag: 5, reload: 2.6, spread: .8, recoil: [2.4, .5], splash: 3.2, fall: [60, 90], head: 1, auto: true, pr: .22 }),
    range: 18, bio: 'Demoliu metade de Porto Cinza por contrato, e a outra metade porque o contratante não pagou.', pers: 'Barulhento, riso fácil, ótimo cozinheiro.', strong: 'Dano em área, cobertura e estruturas.', weak: 'Projéteis lentos; fraco contra alvos móveis.', syn: ['atlas', 'nyx'], counter: ['kai', 'rose'], look: { cloth: 0x6b3a22, cloth2: 0xb5522e, metal: 0x4f5358, skin: 0xb87a55, hair: 0x5a2a16 },
    passive: { name: 'Estilhaços', desc: 'Explosões reduzem a armadura do alvo em 4 por 5 s (até 5x) e causam 20% mais dano a estruturas.', per: 4, max: 5 },
    abilities: [
      { id: 'barrel', name: 'Barril Explosivo', desc: 'Arremessa um barril que explode após 1,6 s.', cd: [12, 11, 10, 9], dmg: [100, 145, 190, 245], ap: .9, r: 5, range: 24, ground: true, fuse: 1.6, ai: { use: 'aoe', range: 22, lead: 1 } },
      { id: 'demo', name: 'Carga de Demolição', desc: 'Bomba adesiva: dano enorme a estruturas e coberturas, lentidão em agentes.', cd: [18, 17, 15, 13], dmg: [120, 170, 230, 300], ap: .8, structMult: 2.2, r: 4, range: 20, slow: .4, ai: { use: 'siege', range: 18, los: true } },
      { id: 'ram', name: 'Salto de Aríete', desc: 'Impulsiona-se com uma explosão e atordoa ao aterrissar.', cd: [18, 17, 15, 13], dmg: [70, 105, 145, 190], ap: .6, r: 5, stun: .8, range: 16, ground: true, ai: { use: 'engage', range: 16, los: true } },
      { id: 'ironrain', name: 'Chuva de Ferro', desc: 'Sinaliza uma região e a bombardeia por 5 s.', cd: [125, 112, 98], dmg: [75, 105, 140], ap: .4, r: 11, dur: 5, delay: 1.6, range: 75, ground: true, ai: { use: 'ultaoe', range: 65 } },
    ],
  },
  {
    id: 'nyx', rate: [2, 4, 2, 4, 3], name: 'Nyx', title: 'A Alquimista', role: 'controle', cls: 'Controle', diff: 3, hp: 590, armor: 8, spirit: 14, speed: 6.2, regen: 2.2, stamina: 3,
    weapon: W({ name: 'Borrifador de Vitríolo', kind: 'launcher', type: 'projectile', speed: 52, grav: 3, dmg: 21, rate: 3.4, mag: 16, reload: 1.8, spread: 1, recoil: [.6, .2], fall: [30, 50], head: 1.5, dt: 'aet', dot: 10, pr: .15 }),
    range: 17, bio: 'Boticária banida que descobriu que o Aetherium evapora — e o que acontece com quem o respira.', pers: 'Curiosa, poética, moralmente flexível.', strong: 'Nega áreas e combina substâncias.', weak: 'Pouca mobilidade.', syn: ['brutus', 'iris'], counter: ['kai', 'otto'], look: { cloth: 0x3f4a2d, cloth2: 0x5b2a5e, metal: 0x7f9a4a, skin: 0xb98a6a, hair: 0x20301c },
    passive: { name: 'Catálise', desc: 'Inimigos afetados por duas substâncias diferentes sofrem uma reação de dano a cada 3 s.', dmg: 45, ap: .4 },
    abilities: [
      { id: 'caustic', name: 'Nuvem Cáustica', desc: 'Gás venenoso que causa dano contínuo.', cd: [13, 12, 11, 10], dps: [34, 50, 68, 88], ap: .28, r: 5, dur: 6, range: 28, ground: true, ai: { use: 'aoe', range: 26 } },
      { id: 'tar', name: 'Resina Viscosa', desc: 'Área pegajosa: lentidão severa e bloqueio de esquivas.', cd: [15, 14, 13, 12], slow: [.35, .4, .45, .5], r: 5.5, dur: 6, range: 28, ground: true, ai: { use: 'cc', range: 26 } },
      { id: 'volatile', name: 'Frasco Volátil', desc: 'Explode e silencia. Incendeia nuvens e resinas, dobrando o dano na área.', cd: [12, 11, 10, 9], dmg: [70, 105, 140, 180], ap: .7, r: 4, silence: 1.2, range: 30, ground: true, ai: { use: 'aoe', range: 28 } },
      { id: 'toxstorm', name: 'Tempestade Tóxica', desc: 'Tempestade que se expande, envenena e reduz curas.', cd: [120, 108, 95], dps: [60, 85, 115], ap: .35, r: 15, dur: 8, range: 40, ground: true, ai: { use: 'ultaoe', range: 38 } },
    ],
  },
  {
    id: 'dante', rate: [3, 5, 3, 3, 1], name: 'Dante', title: 'O Forasteiro', role: 'duelista', cls: 'Duelista', diff: 3, hp: 695, armor: 15, spirit: 10, speed: 6.5, regen: 2.8, stamina: 3,
    weapon: W({ name: 'Cano Serrado', kind: 'sawed', dmg: 13, pellets: 8, rate: 1.9, mag: 4, reload: 1.7, spread: 4.2, moveSpread: .4, aimSpread: 3.2, bloom: .2, recoil: [2.4, .6], fall: [7, 19], fallMin: .15, head: 1.5, auto: false }),
    range: 7, meleeMult: 1.45, bio: 'Chegou sem nome em doze cidades. Em onze, a cidade trocou de nome depois.', pers: 'Provocador, leal a quem luta ao lado dele.', strong: 'Combate corpo a corpo e sustento por agressão.', weak: 'Precisa alcançar o alvo.', syn: ['elias', 'atlas'], counter: ['rose', 'nyx'], look: { cloth: 0x231d1f, cloth2: 0x8c1f2b, metal: 0x757b80, skin: 0xc58a63, hair: 0x15100f },
    passive: { name: 'Sangue Quente', desc: 'Roubo de vida de 6%, subindo até 18% conforme perde vida.', base: .06, max: .18 },
    abilities: [
      { id: 'chain', name: 'Corrente Farpada', desc: 'Lança uma corrente que puxa o primeiro inimigo atingido.', cd: [16, 15, 14, 12], dmg: [60, 90, 120, 155], ap: .5, range: 19, ai: { use: 'gapclose', range: 18, los: true, proj: 1 } },
      { id: 'whirl', name: 'Roda de Ferro', desc: 'Gira as correntes ao redor, ferindo e curando por alvo atingido.', cd: [10, 9.5, 9, 8], dmg: [70, 102, 138, 178], ap: .7, heal: [25, 35, 48, 62], r: 5, ai: { use: 'aoe', range: 4.5, self: true } },
      { id: 'pointblank', name: 'À Queima-Roupa', desc: 'Dispara os dois canos: dano alto, empurra o alvo e lança Dante para trás.', cd: [13, 12, 11, 10], dmg: [90, 130, 175, 225], ap: .6, range: 8, ai: { use: 'aoe', range: 6.5, los: true } },
      { id: 'fury', name: 'Fúria do Forasteiro', desc: 'Resistência, velocidade e golpes ampliados. Imune a lentidão.', cd: [110, 98, 86], dur: [7, 8, 9], resist: .32, haste: .25, dmgUp: [.12, .18, .25], ai: { use: 'burst', range: 14, self: true } },
    ],
  },
  {
    id: 'aurora', rate: [2, 3, 2, 2, 5], name: 'Aurora', title: 'A Sacerdotisa Solar', role: 'suporte', cls: 'Suporte Defensivo', diff: 2, hp: 620, armor: 10, spirit: 19, speed: 6.2, regen: 2.4, stamina: 3,
    weapon: W({ name: 'Cetro da Alvorada', kind: 'staff', type: 'projectile', speed: 60, dmg: 31, rate: 2.7, mag: 14, reload: 1.7, spread: .4, recoil: [.4, .1], fall: [30, 55], head: 1.5, dt: 'aet', pr: .16 }),
    range: 20, bio: 'Última do coro que cantava para o Sol inteiro. Agora canta para os pedaços.', pers: 'Serena, firme, humor inesperado.', strong: 'Escudos, purificação e proteção coletiva.', weak: 'Dano pessoal baixo.', syn: ['silas', 'rex'], counter: ['nyx', 'dante'], look: { cloth: 0xe6d3a8, cloth2: 0xd08a2c, metal: 0xe7b94f, skin: 0x7a4e35, hair: 0xf0d48a },
    passive: { name: 'Luz Partilhada', desc: 'Escudos concedidos também curam 20% do valor.', per: .2 },
    abilities: [
      { id: 'aegis', name: 'Égide Solar', desc: 'Protege um aliado com um escudo de luz (ou a si mesma).', cd: [11, 10, 9, 8], shield: [100, 145, 195, 250], ap: .9, dur: 5, range: 36, ai: { use: 'shield', range: 32, ally: true } },
      { id: 'purify', name: 'Purificação', desc: 'Remove efeitos negativos e cura aliados ao redor; queima inimigos.', cd: [17, 16, 15, 13], heal: [55, 80, 110, 145], dmg: [45, 65, 90, 115], ap: .5, r: 9, ai: { use: 'cleanse', range: 9, self: true } },
      { id: 'lance', name: 'Lança de Luz', desc: 'Feixe que perfura inimigos, causa dano e reduz a visão.', cd: [12, 11, 10, 9], dmg: [68, 100, 136, 178], ap: .8, range: 36, blind: 1.6, ai: { use: 'poke', range: 32, los: true } },
      { id: 'goldeclipse', name: 'Eclipse Dourado', desc: 'Aura que concede escudo e 45% de redução de dano aos aliados próximos.', cd: [135, 122, 108], shield: [160, 240, 340], ap: .8, resist: .45, dur: 5, r: 14, ai: { use: 'teamdef', range: 14, self: true } },
    ],
  },
  {
    id: 'crow', rate: [3, 3, 2, 2, 5], name: 'Crow', title: 'O Corvo', role: 'recon', cls: 'Reconhecimento', diff: 3, hp: 620, armor: 8, spirit: 10, speed: 6.5, regen: 2.2, stamina: 3,
    weapon: W({ name: 'Bico Silencioso', kind: 'carbine', dmg: 18, rate: 6.6, mag: 27, reload: 1.8, burst: 3, spread: .55, recoil: [.4, .2], fall: [28, 58], silent: true }),
    range: 24, bio: 'Vende segredos a quem pagar. O mais caro é o próprio nome.', pers: 'Observador, seco, sempre um passo à frente.', strong: 'Informação e controle de emboscadas.', weak: 'Pouco impacto direto em lutas.', syn: ['rose', 'silas'], counter: ['atlas', 'dante'], look: { cloth: 0x1f242b, cloth2: 0x36505a, metal: 0x8a7a4a, skin: 0xcaa07f, hair: 0x0f0f12 },
    passive: { name: 'Olhar Marcado', desc: 'Inimigos feridos por Crow ficam revelados por 2,5 s.', dur: 2.5 },
    abilities: [
      { id: 'scoutcrow', name: 'Corvo Batedor', desc: 'Corvo mecânico voa adiante revelando inimigos no caminho.', cd: [15, 14, 13, 11], range: [50, 58, 66, 76], r: 12, ai: { use: 'scout', range: 60 } },
      { id: 'sensor', name: 'Sensor de Penas', desc: 'Dispositivo oculto que revela inimigos próximos.', cd: [20, 19, 18, 16], r: 16, dur: 80, range: 10, ground: true, max: 3, ai: { use: 'ward', range: 12 } },
      { id: 'flock', name: 'Bando Cortante', desc: 'Corvos perseguem o alvo: dano contínuo e mira perturbada.', cd: [14, 13, 12, 10], dps: [28, 42, 57, 75], ap: .25, dur: 3.5, range: 36, ai: { use: 'debuff', range: 32, los: true } },
      { id: 'skyeyes', name: 'Olhos do Céu', desc: 'Revela todos os inimigos numa grande região.', cd: [100, 88, 75], r: [45, 55, 68], dur: 8, range: 110, ground: true, ai: { use: 'scoutult', range: 110 } },
    ],
  },
  {
    id: 'kai', rate: [5, 4, 2, 2, 1], name: 'Kai', title: 'O Nômade', role: 'assassino', cls: 'Assassino Móvel', diff: 4, hp: 590, armor: 10, spirit: 10, speed: 7.0, regen: 2.4, stamina: 4,
    weapon: W({ name: 'Lâminas do Vento', kind: 'blades', type: 'projectile', speed: 62, dmg: 30, rate: 3.4, mag: 12, reload: 1.2, spread: .6, recoil: [.3, .1], fall: [18, 34], head: 1.55, pr: .14 }),
    range: 10, meleeMult: 1.5, bio: 'Atravessa o deserto a pé uma vez por ano, só para provar que o deserto não mudou de ideia.', pers: 'Leve, competitivo, nunca fica parado.', strong: 'Mobilidade vertical e ataques aéreos.', weak: 'Punido por controle de grupo.', syn: ['magnus', 'otto'], counter: ['nyx', 'atlas'], look: { cloth: 0x2f6f73, cloth2: 0xd0a35c, metal: 0xbfc7c9, skin: 0xa8714a, hair: 0x2a1a12 },
    passive: { name: 'Filho do Vento', desc: 'Atacar após um salto especial ou no ar causa 18% mais dano; stamina recupera 25% mais rápido.', per: .18 },
    abilities: [
      { id: 'upslash', name: 'Corte Ascendente', desc: 'Salta cortando para cima e restaura o salto duplo.', cd: [11, 10, 9, 8], dmg: [70, 105, 145, 190], ap: .7, r: 4.2, ai: { use: 'aoe', range: 4 } },
      { id: 'boomerang', name: 'Lâmina Lunar', desc: 'Lâmina que vai e volta, cortando duas vezes.', cd: [10, 9.5, 9, 8], dmg: [50, 75, 100, 130], ap: .5, range: 24, ai: { use: 'poke', range: 22, los: true } },
      { id: 'windstep', name: 'Passo do Vento', desc: 'Investida veloz que fere quem estiver no caminho. Eliminações reiniciam a recarga.', cd: [12, 11, 10, 8], dmg: [45, 70, 95, 125], ap: .4, dist: 12, ai: { use: 'gapclose', range: 15 } },
      { id: 'dunes', name: 'Dança das Mil Dunas', desc: 'Até cinco investidas encadeadas na direção da mira em 6 s.', cd: [105, 94, 80], dmg: [75, 105, 140], ap: .4, dashes: 5, dur: 6, dist: 11, ai: { use: 'burst', range: 14, los: true } },
    ],
  },
  {
    id: 'magnus', rate: [2, 3, 5, 3, 4], name: 'Magnus', title: 'O Ferreiro', role: 'tanque', cls: 'Tanque de Suporte', diff: 2, hp: 860, armor: 26, spirit: 16, speed: 6.0, regen: 3.2, stamina: 3,
    weapon: W({ name: 'Martelo a Vapor', kind: 'hammer', type: 'melee', dmg: 66, rate: 1.35, mag: 0, reload: 0, reach: 3.9, arc: 1.0, spread: 0, recoil: [0, 0], fall: [90, 99], head: 1, throwDmg: 58, throwCd: 3.2 }),
    range: 4, bio: 'Forjou metade das armas desta guerra. Veio buscar todas de volta.', pers: 'Orgulhoso, paternal, impaciente com armas sujas.', strong: 'Fortalece aliados e segura a linha de frente.', weak: 'Dificuldade contra alvos distantes.', syn: ['rex', 'kai'], counter: ['rose', 'brutus'], look: { cloth: 0x4a3326, cloth2: 0xb0642c, metal: 0x9a8a78, skin: 0xb77950, hair: 0xb04a1e },
    passive: { name: 'Têmpera', desc: 'Aliados a até 14 m recebem 8 de armadura.', per: 8, r: 14 },
    abilities: [
      { id: 'quake', name: 'Martelada Sísmica', desc: 'Fissura em linha que causa dano e atordoa.', cd: [13, 12, 11, 10], dmg: [80, 120, 165, 215], ap: .7, range: 13, stun: .85, ai: { use: 'cc', range: 12, los: true } },
      { id: 'plates', name: 'Placas de Reforço', desc: 'Concede escudo a si e aos aliados próximos.', cd: [18, 17, 16, 14], shield: [90, 135, 185, 240], ap: .7, r: 12, dur: 6, ai: { use: 'teamshield', range: 12, self: true } },
      { id: 'sharpen', name: 'Afiar Arsenal', desc: 'Aumenta dano e cadência das armas aliadas próximas.', cd: [22, 21, 20, 18], dmgUp: [.12, .16, .2, .25], dur: 6, r: 14, ai: { use: 'buff', range: 14, self: true } },
      { id: 'warforge', name: 'Forja de Guerra', desc: 'Bigorna colossal: aliados na área ganham dano, armadura e munição; inimigos queimam.', cd: [130, 118, 104], dmgUp: [.2, .26, .33], armor: 24, dps: [35, 50, 70], r: 9, dur: 10, ai: { use: 'teamdef', range: 14, self: true } },
    ],
  },
  {
    id: 'iris', rate: [2, 3, 2, 5, 3], name: 'Iris', title: 'A Cartomante', role: 'controle', cls: 'Maga de Controle', diff: 4, hp: 580, armor: 6, spirit: 16, speed: 6.3, regen: 2.2, stamina: 3,
    weapon: W({ name: 'Baralho Encantado', kind: 'cards', type: 'projectile', speed: 58, dmg: 15, pellets: 3, rate: 2.5, mag: 15, reload: 1.5, spread: 1.5, moveSpread: .5, recoil: [.3, .1], fall: [26, 46], head: 1.5, dt: 'aet', pr: .13 }),
    range: 17, bio: 'Leu o próprio futuro uma vez. Desde então joga para mudá-lo.', pers: 'Teatral, enigmática, péssima perdedora.', strong: 'Reposiciona lutas inteiras.', weak: 'Depende de tempo e leitura.', syn: ['luna', 'nyx'], counter: ['silas', 'crow'], look: { cloth: 0x4b1f52, cloth2: 0xc79a3a, metal: 0xd8b04c, skin: 0xe2b896, hair: 0x5e2470 },
    passive: { name: 'Destino Selado', desc: 'Cada 5º acerto de carta no mesmo alvo causa 35 de dano extra e o enfraquece em 12%.', n: 5, dmg: 35, ap: .35, weak: .12 },
    abilities: [
      { id: 'mooncard', name: 'Carta da Lua', desc: 'Cria duas ilusões de Iris que avançam e confundem.', cd: [18, 17, 16, 14], dur: [5, 6, 7, 8], ai: { use: 'decoy', range: 28 } },
      { id: 'hangman', name: 'O Enforcado', desc: 'Maldição: silencia e reduz o dano do alvo.', cd: [15, 14, 13, 11], dmg: [60, 90, 125, 165], ap: .6, silence: 1.6, weak: .25, dur: 3.5, range: 32, ai: { use: 'debuff', range: 28, los: true } },
      { id: 'chariot', name: 'A Carruagem', desc: 'Puxa todos os inimigos para o centro da área.', cd: [18, 17, 15, 13], dmg: [55, 85, 115, 150], ap: .5, r: 6, delay: .6, range: 26, ground: true, ai: { use: 'cc', range: 24 } },
      { id: 'inversion', name: 'Inversão', desc: 'Escolha dois locais: após 1,3 s, todos que estiverem neles trocam de lugar.', cd: [120, 106, 92], r: 6, delay: 1.3, range: 45, twoStep: true, ground: true, ai: { use: 'swap', range: 40 } },
    ],
  },
  {
    id: 'rex', rate: [1, 5, 3, 2, 2], name: 'Rex', title: 'O Mercenário', role: 'atirador', cls: 'Atirador Sustentado', diff: 2, hp: 680, armor: 14, spirit: 8, speed: 5.9, regen: 2.4, stamina: 3,
    weapon: W({ name: 'Moedora Mk. IV', kind: 'lmg', dmg: 12, rate: 10, mag: 80, reload: 3.1, spread: 1.5, moveSpread: 1.4, aimSpread: 1.0, bloom: -.02, recoil: [.28, .2], fall: [24, 52], head: 1.5 }),
    range: 22, bio: 'Cobra por hora, mas nunca abandonou um contrato. Nem um amigo.', pers: 'Direto, bem-humorado, conta balas em voz alta.', strong: 'Pressão contínua e destruição de tropas.', weak: 'Imóvel ao extrair o máximo da arma.', syn: ['magnus', 'aurora'], counter: ['rose', 'luna'], look: { cloth: 0x556048, cloth2: 0x8a5a2f, metal: 0x5a6064, skin: 0xd09a72, hair: 0x7a6a50 },
    passive: { name: 'Cano Quente', desc: 'Disparo contínuo aumenta a cadência em até 22%.', per: .22 },
    abilities: [
      { id: 'apammo', name: 'Munição Perfurante', desc: 'Os próximos 30 disparos causam dano extra e ignoram parte da armadura.', cd: [17, 16, 15, 13], bonus: [4, 6, 8, 11], ap: .04, pen: 14, shots: 30, ai: { use: 'buffself', range: 30, self: true } },
      { id: 'bipod', name: 'Bipé de Campo', desc: 'Fixa a arma: precisão e armadura ampliadas, movimento reduzido.', cd: [14, 13, 12, 11], armor: [24, 32, 40, 50], dur: 7, ai: { use: 'buffself', range: 30, self: true } },
      { id: 'stunnade', name: 'Granada Atordoante', desc: 'Atordoa e causa dano em área.', cd: [18, 17, 16, 14], dmg: [50, 75, 105, 140], ap: .5, r: 4.5, stun: 1, range: 24, ground: true, ai: { use: 'cc', range: 22, lead: 1 } },
      { id: 'overload', name: 'Sobrecarga', desc: 'Munição infinita, cadência extrema e projéteis explosivos por 7 s.', cd: [115, 102, 90], rate: [.35, .45, .55], splash: [7, 10, 14], ap: .05, dur: 7, ai: { use: 'burst', range: 28, self: true } },
    ],
  },
  {
    id: 'otto', rate: [3, 3, 2, 4, 4], name: 'Otto', title: 'O Relojoeiro', role: 'especialista', cls: 'Especialista Temporal', diff: 4, hp: 590, armor: 8, spirit: 14, speed: 6.3, regen: 2.2, stamina: 3,
    weapon: W({ name: 'Pistola de Engrenagens', kind: 'pistol', dmg: 34, rate: 3.4, mag: 12, reload: 1.6, spread: .5, recoil: [.7, .2], fall: [24, 50] }),
    range: 19, bio: 'Consertou o relógio da torre de Solária três vezes. Na terceira, o relógio agradeceu.', pers: 'Distraído, cortês, responde antes da pergunta.', strong: 'Sobrevivência e controle de ritmo.', weak: 'Dano explosivo antes do retorno.', syn: ['kai', 'dante'], counter: ['silas', 'rose'], look: { cloth: 0x3b2f4a, cloth2: 0xa8763e, metal: 0xd6a94a, skin: 0xe6bd98, hair: 0xb9b2a6 },
    passive: { name: 'Segundo Emprestado', desc: 'Usar uma habilidade reduz a recarga das demais em 1,2 s.', per: 1.2 },
    abilities: [
      { id: 'slowfield', name: 'Campo de Retardo', desc: 'Esfera que desacelera inimigos e projéteis.', cd: [16, 15, 14, 12], slow: [.35, .4, .45, .5], r: 6, dur: 5, range: 28, ground: true, ai: { use: 'cc', range: 26 } },
      { id: 'echo', name: 'Eco Mecânico', desc: 'Projeção que refaz seus últimos 3 s de movimento e explode ao final.', cd: [14, 13, 12, 10], dmg: [88, 132, 176, 230], ap: .8, r: 5, ai: { use: 'aoe', range: 12, self: true } },
      { id: 'hasten', name: 'Dar Corda', desc: 'Acelera um aliado (e Otto) e reduz suas recargas.', cd: [20, 19, 18, 16], haste: .22, cdr: [1.5, 2, 2.5, 3], dur: 4.5, range: 30, ai: { use: 'buff', range: 28, ally: true } },
      { id: 'rewind', name: 'Retrocesso', desc: 'Retorna à posição de 4 s atrás e recupera parte da vida que possuía.', cd: [100, 88, 75], frac: [.6, .75, .9], ai: { use: 'rewind', range: 99, self: true } },
    ],
  },
  {
    // Escala: a proposta original usa duelistas de 1.000 de vida; os daqui têm ~680. Vida e dano ×0,68; tempos, distâncias e ângulos são os originais.
    id: 'kdoze', rate: [5, 4, 2, 4, 3], name: 'Kdoze', title: 'A Ladra de Distâncias', role: 'assassino', cls: 'Duelista / Assassina', diff: 5, age: 23, hp: 650, armor: 11, spirit: 9, speed: 6.7, regen: 2.2, stamina: 3,
    weapon: W({ name: 'Bitola 12', kind: 'lever', dmg: 13, pellets: 12, rate: 1.25, mag: 6, reload: .45, shell: true, spread: 3.7, moveSpread: .45, airSpread: .8, aimSpread: 2.7, bloom: .2, recoil: [2.3, .5], fall: [8, 28], fallMin: .1, maxR: 28, head: 1.5, auto: false, dt: 'aet' }),
    range: 8, traits: { isolado: 12, tanque: -13, altura: 1.3, cobertura: 9, recurso: 1, avanco: 1, tiroMax: 13 },
    bio: 'Encontrada criança nos destroços da Estação K-12, onde uma cidade inteira desapareceu: prédios do tamanho de moedas, uma locomotiva imóvel no céu. No centro, ela brincava com duas esferas de luz. Uma atraía. A outra afastava. Kdoze não controla a gravidade: ela altera a distância entre as coisas. E há uma pergunta que nunca responde — aquilo foi mesmo um acidente?',
    quote: 'Eu estava bem aqui. Foi o ‘aqui’ que mudou.', pers: 'Debochada, provocadora e autoconfiante.', strong: 'Mobilidade vertical, controle de espaço e explosão de perto.', weak: 'Frágil, depende de proximidade e fica exposta quando erra. A defesa espacial não cobre as costas nem golpes corpo a corpo.', syn: ['elias', 'aurora', 'brutus', 'iris'], counter: ['rose', 'crow', 'nyx', 'atlas', 'dante'], look: { cloth: 0x260b40, cloth2: 0x141019, metal: 0xbab4c4, skin: 0xffeee9, hair: 0xffffff },
    passive: { name: 'Passo Impossível', desc: 'Acertar uma habilidade ofensiva em um agente carrega a próxima esquiva (4 s): não gasta stamina, vai 40% mais longe, funciona no ar e deixa uma imagem residual. Recarga interna de 8 s. Não atravessa paredes nem concede imunidade.', dur: 4, icd: 8, dist: 1.4 },
    abilities: [
      { id: 'singularity', name: 'Singularidade', desc: 'Esfera azul-violeta que, após 0,7 s, comprime o espaço e puxa os inimigos próximos até 2,5 m para o centro. Quem é puxado ainda pode atirar e usar mobilidade. Use a Ruptura durante a formação para criar o Paradoxo Violeta.', cd: [13, 12.5, 12, 11], dmg: [60, 92, 126, 165], ap: .5, range: 22, r: 4.5, pull: 2.5, prep: .7, ground: true, ai: { use: 'space', range: 21, los: true } },
      { id: 'rupture', name: 'Ruptura', desc: 'Explosão carmesim de repulsão: arremessa inimigos 3,5 m e lança Kdoze 4 m na direção oposta à mira. Mire no chão para saltar grandes alturas.', cd: [11, 10.5, 10, 9], dmg: [84, 118, 156, 200], ap: .55, range: 9, push: 3.5, self: 4, ai: { use: 'space', range: 8 },
        // Paradoxo Violeta: Ruptura durante a formação da Singularidade. Consome as duas.
        fuse: { name: 'Paradoxo Violeta', dmg: [160, 215, 275, 340], ap: .85, range: 32, width: 1.3, prep: .65, lock: .22, speed: 38, loss: .25 } },
      { id: 'zero', name: 'Entre o Zero e o Um', desc: 'Camada de distorção frontal (150°) por até 1,2 s: projéteis e tiros param no ar até o limite de absorção; o excedente atravessa. Kdoze anda 20% mais devagar e não pode atacar. Use de novo para encerrar antes. Não protege as costas, nem de golpes corpo a corpo, nem de áreas no chão.', cd: [20, 19, 18, 16], absorb: [170, 225, 285, 350], ap: .5, dur: 1.2, arc: 150, slow: .2, k: 'absorb', ai: { use: 'space', range: 40 } },
      { id: 'dimension', name: 'A Décima Segunda Dimensão', desc: 'Após 1,2 s de preparação (interrompível), abre uma região de 9 m por 5 s: inimigos 25% mais lentos, Kdoze 20% mais rápida e com 30% mais recuperação de stamina. Com ela e o alvo dentro, a Bitola 12 tem metade da dispersão e não perde dano com a distância. Eliminar Kdoze encerra a dimensão.', cd: [125, 112, 100], r: 9, dur: 5, prep: 1.2, slow: .25, haste: .2, stam: .3, spread: .5, ai: { use: 'space', range: 12 } },
    ],
    combos: [['Eclipse', '1 → disparo → 2', 'Atrair, causar dano e afastar'], ['Salto dimensional', 'Pulo → 2 no chão → esquiva', 'Alcançar plataformas'], ['Paradoxo', '1 + 2', 'Dano concentrado a distância'], ['Intocável', '3 → cancelar → disparo', 'Bloquear e contra-atacar'], ['Predadora', '1 → esquiva → disparo', 'Aproximação agressiva'], ['Colapso', '4 → 1 → disparo → 2', 'Dominar uma região'], ['Desaparecimento', '2 → esquiva → salto duplo', 'Fuga emergencial'], ['Execução violeta', '4 → disparo → 1 + 2', 'Finalizar alvo vulnerável']],
  },
];
export const AGENT = Object.fromEntries(AGENTS.map(a => [a.id, a]));
export const abVal = (v, rank) => (Array.isArray(v) ? v[Math.min(v.length, Math.max(1, rank)) - 1] : v);
