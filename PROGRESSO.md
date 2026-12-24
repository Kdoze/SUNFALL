# Progresso de SUNFALL

Estado do jogo por área. **Pronto** significa implementado e exercitado em testes, simulações ou no navegador. **Parcial** significa que funciona, com a limitação descrita.

## Pronto

**Partida**
- 6 contra 6, com um humano e 11 bots, três rotas, ondas a cada 30 s, Sentinela → Guardião → Bastião → geradores → Coração Solar.
- Proteção contra ataque sem tropas, renascimento de 10 s a 70 s conforme o relógio, retorno à base e fonte de cura.
- A partir do minuto 35, as fortificações das duas equipes recebem dano crescente, com aviso na tela, para a partida não se arrastar.
- Níveis de 1 a 30, Aetherium, 52 equipamentos em quatro categorias e até 12 espaços. Os bots usam a mesma loja e as mesmas regras.
- Trem do Eclipse: captura, votação de rota, canhões, sabotagem e repetição periódica.
- Colosso de Ferro e Serpente Solar, com fases, área de perigo e recompensa de equipe.
- Tempestade de Areia, Eclipse, Desmoronamento, Febre do Ouro e Falha Industrial.
- “Procurado”: prêmio por sequência ou vantagem grande, sem alterar atributos.
- Dano balístico e de Aetherium, Armadura e Resistência por 100/(100 + R), tiro na cabeça de 1,5x a 1,75x.

**Agentes**
- 16 agentes originais e Kdoze, cada um com arma, passiva, três habilidades e suprema.
- Kdoze: Singularidade, Ruptura, Paradoxo Violeta, Entre o Zero e o Um, Dimensão e Passo Impossível, com testes automáticos próprios. Vida e dano foram convertidos para a escala do jogo; todos os valores estão em `src/data/agents.js`.

**Bots**
- Árvore de comportamento, utilidade, máquina de estados, memória, visão e audição, mapas de influência, risco e planejamento em equipe.
- Oito personalidades com variação individual, quatro dificuldades e a adaptativa, que só muda entre partidas.
- Mira com tempo de reação, erro, recuo e correção; os bots só reagem ao que viram, ouviram ou receberam de um aliado.
- Conversa em português, resposta a ordens e recusa com justificativa.

**Movimento e câmera**
- Corrida, deslize, esquiva, salto duplo, salto na parede, escalada, bordas, trilhos aéreos, tirolesas, propulsores e elevadores.
- Câmera sobre o ombro com troca de lado, colisão, FOV de 75 a 110 e controle de tremor.

**Apresentação**
- Mapa, personagens, feras, chefes, estruturas e trem gerados por código, com texturas pintadas por código.
- Os 17 agentes, as tropas e os moradores foram refeitos em low poly estilizado: rostos esculpidos com olhos, sobrancelhas e boca próprios, cabelo em mechas facetadas, silhuetas distintas para mulheres e homens, roupas em camadas e armas detalhadas. O conceito visual de cada agente foi mantido. O rosto e o cabelo ficam em `src/render/sculpt.js`, o corpo e a roupa em `src/render/figure.js` e as receitas de cada personagem em `src/render/characters.js`.
- Cada agente tem uma versão completa (11 a 19 mil triângulos) e uma leve (4 a 6 mil), trocadas conforme a distância e o zoom.
- Ciclo visual do amanhecer ao Eclipse, sombras, oclusão ambiente, névoa, raios de sol, areia e destruição.
- Som e trilha sintetizados, supremas com som próprio, passos inimigos priorizados e trilha que acompanha o ciclo.
- Menu 3D, seleção de agentes, HUD, loja, placar, mapa, roda de ordens, pausa, resultados, histórico, estatísticas, ranking, configurações e créditos.
- Campo de treinamento e modo observador com painel de depuração da IA.

## Parcial

- **Desempenho.** O custo de processamento por quadro foi medido (cerca de 2,6 ms por quadro no ambiente de testes). A meta de 60 quadros por segundo ainda não foi confirmada em uma placa de vídeo real, porque os testes rodaram em renderização por software. Há quatro níveis de qualidade e resolução dinâmica.
- **Som.** Os 130 sons foram conferidos por medição de volume, duração e distorção, mas a mixagem ainda não foi avaliada de ouvido.
- **Equilíbrio.** Medido em dezenas de partidas automáticas entre bots. No último lote de 12, todas terminaram entre 27,6 e 44,9 minutos (média de 35,3), com 5 vitórias do oeste e 7 do leste e nenhum bot preso. Em 56 partidas espelhadas, a vantagem de lado foi de 0,1% ± 2,5% em ouro. A Kdoze venceu 8 de 14 partidas nos dois últimos lotes e cerca de 40% dos duelos isolados. São amostras pequenas: o percentual de cada agente ainda oscila bastante. Agentes que dependem muito de mira ou de reflexo podem render diferente nas mãos de uma pessoa.
- **Elevadores.** Os bots não os usam; preferem escadas e propulsores.
- **Vozes.** São murmúrios sintetizados com legenda, sem dublagem.

## Falta

- Suporte a controle (gamepad) e a telas de toque.
- Outros idiomas além do português.
