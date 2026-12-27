# Progresso de SUNFALL

Estado do jogo por área. **Pronto** significa implementado e exercitado em testes, simulações ou no navegador. **Parcial** significa que funciona, com a limitação descrita.

## Pronto

**Partida**
- 6 contra 6, com um humano e 11 bots, três rotas, ondas a cada 30 s, Sentinela → Guardião → Bastião → geradores → Coração Solar.
- Proteção contra ataque sem tropas, renascimento de 10 s a 70 s conforme o relógio, retorno à base e fonte de cura.
- A partir do minuto 35, as fortificações das duas equipes recebem dano crescente, com aviso na tela, para a partida não se arrastar.
- Níveis de 1 a 30, Aetherium, 52 equipamentos em quatro categorias e até 12 espaços. Os bots usam a mesma loja e as mesmas regras.
- Economia contra bola de neve: abates pagam menos no fim de jogo, o time divide um butim, a experiência alcança quem ficou para trás e a venda devolve 50%.
- Equipamentos com teto de acúmulo (recarga 40%, roubo de vida 16%) e retorno menor acima do teto de dano e velocidade. Cada grau de habilidade exige um nível: 1, 4, 8 e 13.
- Ondas com miudezas (Engrenitos e Diabretes) e, a cada duas ondas, uma bomba rolante. Abatida por um agente, ela explode no meio da própria tropa.
- 226 pontos de coleta que voltam depois de quebrados (30 veios, 20 caixotes, 16 vagonetes, 24 cactos de ouro, 132 jarros e 4 Ídolos Solares), 24 trilhas com 120 lascas de Aetherium, 97 caixas comuns, 12 barris de pólvora e 12 covis de escaravelhos, tudo espelhado entre os dois lados.
- Trem do Eclipse: captura, votação de rota, canhões, sabotagem e repetição periódica. Os trilhos são assentados no terreno e o trem segue essa linha. Um teste automático mede altura, giro e inclinação a cada quadro, nas três rotas e nos dois sentidos.
- Colosso de Ferro e Serpente Solar, com fases, área de perigo e recompensa de equipe.
- Tempestade de Areia, Eclipse, Desmoronamento, Febre do Ouro e Falha Industrial.
- “Procurado”: prêmio por sequência ou vantagem grande, sem alterar atributos.
- Dano balístico e de Aetherium, Armadura e Resistência por 100/(100 + R), tiro na cabeça de 1,5x a 1,75x.

- Três builds prontas por agente (13 estilos ao todo), builds próprias, código para compartilhar e compra automática na base, no comerciante e à espera do renascimento. A sequência de compra aparece na seleção de agente, no cartão *Próxima compra* da tela de jogo, no placar e na loja, sempre com o efeito e o preço. A regra fica em `src/data/builds.js`. As builds prontas são do próprio jogo: como ele é offline, não há um servidor com builds da comunidade, e a troca entre pessoas é feita pelo código.

**Agentes**
- 16 agentes originais e Kdoze, cada um com arma, passiva, três habilidades e suprema.
- Rostos femininos com proporções próprias: olhos, queixo, nariz e maçãs variam de uma agente para outra. A Kdoze tem pupila em anel, sobrancelha cortada, marcas de régua no rosto, corte raspado de um lado e figurino de alfaiataria.
- Kdoze: Singularidade, Ruptura, Paradoxo Violeta, Entre o Zero e o Um, Dimensão e Passo Impossível, com testes automáticos próprios. Vida e dano foram convertidos para a escala do jogo; todos os valores estão em `src/data/agents.js`.

**Bots**
- Árvore de comportamento, utilidade, máquina de estados, memória, visão e audição, mapas de influência, risco e planejamento em equipe.
- Oito personalidades com variação individual, quatro dificuldades e a adaptativa, que só muda entre partidas.
- Mira com tempo de reação, erro, recuo e correção; os bots só reagem ao que viram, ouviram ou receberam de um aliado.
- Coleta no caminho: sem inimigo por perto, quebram o que está ao alcance sem largar a rota.
- Conversa em português, resposta a ordens e recusa com justificativa.
- Dois por rota no começo, com um da dupla saindo para coletar quando a onda está resolvida; reforço à rota que aperta, com volta ao posto depois; caçada em trio ao inimigo “Procurado”.
- Emparelhamento: nas partidas com humano, o time rival entra um pouco acima do seu na escala de habilidade. Vida e dano continuam iguais para todos.

**Movimento e câmera**
- Corrida, deslize, esquiva, salto duplo, salto na parede, escalada, bordas, trilhos aéreos, tirolesas, propulsores e elevadores.
- Deslize com fim garantido (cerca de 1,2 s no plano): o direcional só curva o movimento, esquivar encerra o deslize e há 1,25 s de espera até o próximo.
- Trilho aéreo com salto até o cabo, encaixe do carrinho, corpo pendurado que balança com a velocidade, tiro com uma mão e salto na saída. Cada agente usa um de três jeitos de segurar.
- Câmera sobre o ombro com troca de lado, colisão, FOV de 75 a 110 e controle de tremor.

**Apresentação**
- Mapa, personagens, feras, chefes, estruturas e trem gerados por código, com texturas pintadas por código.
- Os 17 agentes, as tropas e os moradores foram refeitos em low poly estilizado: rostos esculpidos com olhos, sobrancelhas e boca próprios, cabelo em mechas facetadas, silhuetas distintas para mulheres e homens, roupas em camadas e armas detalhadas. O conceito visual de cada agente foi mantido. O rosto e o cabelo ficam em `src/render/sculpt.js`, o corpo e a roupa em `src/render/figure.js` e as receitas de cada personagem em `src/render/characters.js`.
- Cada agente tem uma versão completa (11 a 23 mil triângulos) e uma leve (4 a 7 mil), trocadas conforme a distância e o zoom.
- Estruturas de defesa com desenho próprio por time (farol, xerife de ferro e fortim) e quatro estados de dano.
- Marcos por região: moinhos girando, torres de perfuração, arcos de pedra, estátuas, obeliscos, rostos antigos, ossadas, vagões, acampamentos, cogumelos gigantes, canoas, cordões de luz na rua principal, balões e dois dirigíveis em ronda.
- Ciclo visual do amanhecer ao Eclipse, sombras, oclusão ambiente, névoa, raios de sol, areia e destruição.
- Som sintetizado, supremas com som próprio e passos inimigos priorizados.
- Trilha composta para o jogo, com sete temas: lobby (valsa em Sol maior), contagem, e uma faixa por fase da partida, cada uma com andamento, tom e instrumentos próprios. A partida abre com rufar, chicote e pancada, e as camadas de bateria, cordas e guitarra entram conforme o combate.
- Menu 3D, seleção de agentes, HUD, loja, placar, mapa, roda de ordens, pausa, resultados, histórico, estatísticas, ranking, configurações e créditos.
- Campo de treinamento e modo observador com painel de depuração da IA.

## Parcial

- **Desempenho.** O custo de processamento por quadro foi medido (cerca de 2,6 ms por quadro no ambiente de testes). O cenário novo elevou a cena de 0,8–1,4 para 0,6–1,7 milhão de triângulos por quadro, sombras incluídas, com até 300 chamadas de desenho. A meta de 60 quadros por segundo ainda não foi confirmada em uma placa de vídeo real, porque os testes rodaram em renderização por software. Há quatro níveis de qualidade e resolução dinâmica.
- **Som.** Os 137 sons e os sete temas da trilha foram conferidos por medição (volume, pico, afinação, equilíbrio de graves e agudos, melodia à frente do acompanhamento), mas ainda não foram avaliados de ouvido.
- **Equilíbrio.** Medido em partidas automáticas. Um substituto do jogador (bot com mira e reação de quem joga bem) venceu 6 de 8 partidas completas no Normal, com 2,9 de KDA e 14% de ouro acima da média, praticamente o mesmo da rodada anterior (5 de 8, KDA 2,9 e 15%). Com a coleta nova, os 12 agentes juntos quebram cerca de 480 pontos por partida (antes eram 13), de modo que ela não favorece só o jogador. Duração média de 37 minutos e nenhum bot preso. São amostras pequenas: o percentual de cada agente e a sensação de dificuldade nas mãos de uma pessoa ainda precisam de partidas reais. A adaptativa continua ajustando o nível entre partidas.
- **Elevadores.** Os bots não os usam; preferem escadas e propulsores.
- **Vozes.** São murmúrios sintetizados com legenda, sem dublagem.

## Falta

- Suporte a controle (gamepad) e a telas de toque.
- Outros idiomas além do português.
