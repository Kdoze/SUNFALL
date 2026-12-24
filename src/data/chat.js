// Frases contextuais dos bots. {z}=zona, {l}=rota, {n}=nome, {e}=agente inimigo, {k}=quantidade, {s}=estrutura.
export const CHAT = {
  missing: ['{e} sumiu do {l}. Cuidado aí.', '{k} sumiram do {l}, atenção nas laterais.', 'Não vejo mais {e}. Alguém confirma?', '{l} sem ninguém. Tão vindo por algum lugar.'],
  spotted: ['{e} aqui no {z}.', 'Achei {e}, {z}.', '{e} passando pelo {z}.', 'Olho no {z}: {e}.'],
  many: ['{k} no {z}!', 'Tem {k} deles no {z}, não vem sozinho.', 'Grupo de {k} no {z}.'],
  help: ['Preciso de ajuda no {z}!', 'Tô apanhando aqui no {z}, cola alguém.', 'Ajuda no {z}, {k} em cima de mim.', 'Vem pro {z}, rápido!'],
  coming: ['Tô indo.', 'Segura aí que eu chego.', 'Dez segundos e tô contigo.', 'Indo pro {z}.'],
  nocoming: ['Não chego a tempo, recua.', 'Longe demais, sai daí.', 'Não dá, tô segurando o {l}.'],
  retreat: ['Recua, estamos em desvantagem.', 'Não compra essa briga agora.', 'Sai, sai, sai.', 'Perdemos essa, volta.'],
  lowhp: ['Tô sem vida, vou voltar.', 'Volto já, preciso curar.', 'Base rápida.', 'Quase morri. Voltando.'],
  shop: ['Vou comprar e já volto.', 'Tenho ouro, passando na loja.', 'Fechando item, segura o {l}.'],
  engage: ['Vai, vai!', 'Pega {e}!', 'Tô entrando em {e}.', 'Agora! {e} tá sozinho.', 'Foca {e}.'],
  waitult: ['Espera minha suprema.', 'Minha suprema volta já já, segura.', 'Seguro até a suprema carregar.'],
  ultready: ['Suprema pronta.', 'Tô de suprema.', 'Suprema na mão, chama a jogada.'],
  flank: ['Vou fechar pela {side}.', 'Indo por trás, distrai eles.', 'Tô dando a volta.', 'Flanqueando pelo {z}.'],
  hold: ['Deixa que eu seguro aqui.', 'Seguro o {l}, vão fazer objetivo.', 'Tô de boa no {l}.'],
  split: ['Vou dividir a pressão no {l}.', 'Enquanto eles brigam aí, eu empurro o {l}.', 'Split no {l}. Não morre aí.'],
  push: ['Bora derrubar {s} no {l}.', 'Onda grande no {l}, aproveita.', '{s} tá quase caindo.'],
  defend: ['Tão batendo em {s} no {l}!', 'Defende o {l}!', 'Voltando pra defender {s}.'],
  tower: ['Boa! Agora é seguir pressionando.', 'Menos uma. Próxima!', 'Isso! Abriu o {l}.'],
  towerlost: ['Perdemos {s} no {l}. Calma.', 'Foi {s}. Vamos trocar por outra coisa.', 'Caiu {s}, protege a próxima.'],
  kill: ['Peguei {e}.', '{e} caiu.', 'Um a menos.', 'Tchau, {e}.'],
  acekill: ['Limpamos! Empurra tudo!', 'Todo mundo morto do lado deles, vai no objetivo!', 'É agora, vai!'],
  nice: ['Boa, {n}!', 'Jogou muito, {n}.', 'Que tiro foi esse, {n}?', 'Valeu, {n}!'],
  sorry: ['Foi mal, me empolguei.', 'Vacilei.', 'Não vi {e} chegando.', 'Culpa minha.'],
  revenge: ['{e} vai ter volta.', 'Anotei teu nome, {e}.'],
  train: ['Trem chegando. Agrupa na estação!', 'Bora pegar o trem.', 'Trem em 20, sai das rotas e vem pro meio.'],
  trainlane: ['Manda o trem pelo {l}.', 'Trem no {l}, vai com ele!'],
  sabotage: ['Vou subir no trem deles.', 'Alguém para esse trem comigo.', 'Sabotando o trem.'],
  bosscall: ['Bora fazer {b}? Eles tão em menos.', '{b} agora, vem todo mundo.', 'Dá pra fazer {b}, cola aí.'],
  bossfoe: ['Estão fazendo {b}!', 'Ouvi {b}, eles tão lá.', 'Contesta {b}?'],
  bosssteal: ['Vou tentar roubar {b}.', 'Só preciso do último tiro.'],
  hunt: ['{e} tá valendo ouro. Três comigo, agora.', 'Fecha no {e}, sem entrar um por vez.', 'Vamos parar o {e} juntos.'],
  siege: ['Agrupa no {l}, vamos fechar isso.', 'Todo mundo no {l}.', 'Entrada pelo {l}, juntos.'],
  finish: ['É o fim, vai no Coração!', 'Ignora eles, bate no Coração!', 'Termina isso!'],
  regroup: ['Espera o time, não entra sozinho.', 'Agrupa antes.', 'Faltam {k} vivos, segura.'],
  ambush: ['Tô escondido no {z}, puxa pra cá.', 'Preparei uma no {z}.', '{e} sempre passa por aqui. Vou esperar.'],
  habit: ['{e} vive emboscando no {z}, olha antes de passar.', 'Cuidado com o {z}, {e} gosta de lá.'],
  yes: ['Beleza.', 'Fechado.', 'Pode deixar.', 'Tô contigo.', 'Bora.'],
  no: ['{why}.'],
  alt: ['{why}, melhor {alt}.', '{why}. Que tal {alt}?'],
  wanted: ['{e} tá com {k} de recompensa. Bora buscar.', 'Cartaz do {e} subiu pra {k}, vale a caçada.', 'Quem derrubar {e} leva {k}.'],
  wantedme: ['Tão pagando {k} por mim, me cobre.', 'Virei alvo. Não vou andar sozinho.'], claimed: ['Recompensa do {e} no bolso!', '{k} pelo {e}. Bom trabalho.'],
  start: ['Fico no {l}.', 'Vou de {l}.', '{l} comigo.', 'Boa sorte, gente. {l} aqui.'],
  lanehuman: ['{n}, pega o {l} comigo?', '{n}, falta gente no {l}.', 'Sobrou o {l} pra você, {n}.'],
  swaplane: ['{n} ficou no {l}, então eu cubro o {l2}.', 'Vou de {l2}, {n} tá no {l}.', 'Troquei pro {l2} pra ninguém sobrar sozinho.'],
  reinforce: ['Tô indo reforçar o {l}, segura o {l2}.', '{l} tá precisando de gente, colando.', 'Aqui tá calmo, vou ajudar o {l}.', 'Vi {k} no {l}, chegando pra reforçar.'],
  back: ['{l} resolvido, voltando pro {l2}.', 'Pronto, voltei pro {l2}.', 'Segurou aí? Então volto pro {l2}.'],
  gold: ['Febre do ouro na {z}, vamos.', 'Tem ouro brotando na {z}.'], storm: ['Tempestade na {z}, ninguém enxerga nada lá.', 'Cuidado com emboscada na tempestade.'],
  revive: ['Segura que eu levanto {n}.', 'Levantando {n}, me cobre!'], bless: ['Usei a bênção da Serpente, voltem logo.', 'Serpente gasta. Todo mundo renascendo.'],
  gg: ['GG!', 'Bom jogo, pessoal.', 'Jogaço.'], lose: ['Faltou pouco.', 'Na próxima a gente leva.', 'Aprendemos.'],
};
export const ORDERS = {
  attack: { n: 'Atacar', i: '⚔' }, defend: { n: 'Defender', i: '🛡' }, retreat: { n: 'Recuar', i: '↩' }, group: { n: 'Agrupar', i: '◎' }, help: { n: 'Preciso de ajuda', i: '!' },
  missing: { n: 'Inimigo desaparecido', i: '?' }, objective: { n: 'Atacar objetivo', i: '★' }, wait: { n: 'Aguardar', i: '✋' }, push: { n: 'Pressionar rota', i: '➤' }, ambush: { n: 'Preparar emboscada', i: '☾' },
};
// Falas dos próprios agentes (exibidas/entoadas em momentos do jogo)
export const VOICE = {
  silas: { kill: 'Descanse. Eu fico com o resto.', ult: 'Última luz do dia.', win: 'O sol se põe pra todos.' }, vera: { kill: 'Peça defeituosa removida.', ult: 'Tamanho importa, sim.', win: 'Funcionou! Quer dizer… claro que funcionou.' },
  atlas: { kill: 'Eu avisei pra não empurrar.', ult: 'Daqui ninguém passa.', win: 'Todos de pé. É o que importa.' }, luna: { kill: 'Shhh.', ult: 'Vocês respiram tão alto.', win: 'Já posso sumir?' },
  elias: { kill: 'Não me orgulho disso.', ult: 'Ainda não é a sua hora.', win: 'Ninguém na lista hoje.' }, rose: { kill: 'Vento a favor.', ult: 'Prende a respiração.', win: 'Caçada encerrada.' },
  brutus: { kill: 'BUM! Hahaha!', ult: 'Vai chover, gente!', win: 'Hoje eu cozinho!' }, nyx: { kill: 'Reação completa.', ult: 'Respirem fundo.', win: 'Resultado reproduzível.' },
  dante: { kill: 'Próximo.', ult: 'Agora vocês me irritaram.', win: 'Pago a primeira rodada.' }, aurora: { kill: 'Que a luz te receba.', ult: 'Fiquem sob o sol!', win: 'O coro volta a cantar.' },
  crow: { kill: 'Eu já sabia.', ult: 'Vejo todos vocês.', win: 'Essa informação é grátis.' }, kai: { kill: 'Rápido demais pra você.', ult: 'Tenta acompanhar!', win: 'Corrida até a base?' },
  magnus: { kill: 'Aço ruim quebra.', ult: 'À bigorna!', win: 'Agora limpem essas armas.' }, iris: { kill: 'Estava nas cartas.', ult: 'Troquem de lugar, queridos.', win: 'Eu li esse final.' },
  kdoze: { select: ['Relaxa, eu resolvo. Provavelmente.'], kill: ['Você estava tão perto...', 'Foi mal, achei que você fosse desviar.', 'Nossa... isso era uma tentativa?'], block: ['Quase.', 'Quer sua bala de volta?', 'Faltou só um pouquinho.'], paradox: 'Vamos testar uma teoria.', miss: 'É... na minha cabeça funcionava.', ult: 'Bem-vindo ao espaço entre as coisas.', death: 'Tá... essa eu não calculei.', win: 'Eu disse que resolvia. Provavelmente.' },
  rex: { kill: 'Um a menos na fatura.', ult: 'Hora extra!', win: 'Contrato cumprido.' }, otto: { kill: 'Seu tempo acabou… literalmente.', ult: 'Vamos tentar de novo.', win: 'Pontualíssimo.' },
};
// Conversas entre agentes específicos quando estão na mesma partida
export const DUOS = [
  { a: 'kdoze', b: 'otto', lines: [['kdoze', 'Você controla o tempo, eu controlo o espaço... pensa nas possibilidades.'], ['otto', 'É exatamente isso que me preocupa.']] },
];
export const voiceLine = (id, k, rnd = Math.random) => { const v = VOICE[id] && VOICE[id][k]; return !v ? '' : Array.isArray(v) ? v[Math.floor(rnd() * v.length)] : v; };
// Concordância: “no cidade” → “na cidade”, “do Vera” → “da Vera”, “pro dunas” → “pras dunas”.
const FEM = 'base dos|ponte do|estação central|cidade|saída da|cratera do|mata seca|Serpente|Vera|Luna|Rose|Nyx|Aurora|Iris|Kdoze', MASC = 'cânion|aqueduto|pântano|ninho|meio|Colosso|Silas|Atlas|Elias|Brutus|Dante|Crow|Kai|Magnus|Rex|Otto';
const G = { no: ['no', 'na'], do: ['do', 'da'], ao: ['ao', 'à'], o: ['o', 'a'], pro: ['pro', 'pra'], pelo: ['pelo', 'pela'] }, KEY = {}; for (const k in G) { KEY[G[k][0]] = k; KEY[G[k][1]] = k; }
const swap = (w, i, pl) => { const r = G[KEY[w.toLowerCase()]][i] + (pl ? 's' : ''); return w[0] === w[0].toUpperCase() ? r[0].toUpperCase() + r.slice(1) : r; }, ART_RX = '(^|[\\s“(])(no|na|do|da|ao|à|o|a|pro|pra|pelo|pela) (?=';
const RX = [[new RegExp(ART_RX + '(?:' + FEM + ')(?![a-zà-ú]))', 'gi'), 1, 0], [new RegExp(ART_RX + '(?:' + MASC + ')(?![a-zà-ú]))', 'gi'), 0, 0], [new RegExp(ART_RX + 'dunas)', 'gi'), 1, 1]];
export const agree = t => { for (const [rx, i, pl] of RX) t = t.replace(rx, (_, b, w) => b + swap(w, i, pl) + ' '); return t.replace(/(^|[.!?] )([a-zà-ú])/g, (_, b, c) => b + c.toUpperCase()); };
export const pickLine = (rng, key, vars = {}) => { const L = CHAT[key]; if (!L) return ''; return agree(rng.pick(L).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '…')); };
