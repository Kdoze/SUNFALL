# SUNFALL — The Last Frontier

Jogo 3D de tiro em terceira pessoa com estrutura de MOBA. Você e cinco bots defendem o Coração Solar da sua equipe contra seis bots adversários, em Aramonte, uma fronteira de faroeste industrial iluminada por um sol partido.

Roda no navegador do computador, sem instalação, sem conta e sem servidor. O progresso fica salvo no próprio navegador.

## Jogar

**No navegador:** <https://kdoze.github.io/SUNFALL/>. O GitHub Pages publica o ramo `main` a cada envio, sem etapa de compilação. Em uma cópia do repositório, ative em *Settings → Pages*, *Deploy from a branch*, ramo `main`, pasta `/ (root)`.

**No seu computador:** o jogo usa módulos JavaScript, que o navegador não carrega por `file://`. Com o Node instalado:

```bash
node tools/serve.mjs
```

Depois abra `http://localhost:8080`. Use Chrome, Edge ou Firefox atualizados, com WebGL 2, teclado e mouse.

## Controles

Todas as teclas podem ser trocadas em *Configurações → Controles*.

| Tecla | Ação | Tecla | Ação |
|---|---|---|---|
| WASD | Mover | E | Interagir (trem, baús, tirolesas, reviver) |
| Mouse | Mirar | R | Recarregar |
| Botão esquerdo | Atirar | F | Corpo a corpo |
| Botão direito | Mira precisa | Q | Trocar o ombro da câmera |
| Shift | Esquiva (gasta stamina) | B | Loja |
| Espaço | Saltar, salto duplo, salto na parede | Tab | Placar |
| Ctrl | Agachar e deslizar | M | Mapa |
| 1, 2, 3 | Habilidades | G | Roda de ordens |
| 4 | Suprema | V | Marcar um ponto |
| 5, 6, 7 | Itens ativos | T | Usar a Bênção da Serpente |
| Z | Voltar à base | Esc | Pausa |
| H | Inspecionar a arma | J | Provocação |

Segure X e aperte 1 a 4 para evoluir uma habilidade quando houver ponto disponível.

Em *Configurações → Vídeo*, a opção *Tela cheia ao iniciar a partida* vem ligada: fora dela, o navegador fecha a aba com Ctrl + W. No Firefox, use C para agachar.

## Como se vence

Cada rota tem três estruturas: Sentinela, Guardião Mecânico e Bastião. Derrube as três de uma rota para expor os dois geradores; sem geradores, o Coração Solar fica vulnerável. Estruturas longe das suas tropas resistem quase totalmente ao dano.

Dinheiro (Aetherium) vem de tropas, criaturas, baús, eliminações, objetivos e coleta pelo mapa. Quem abate leva a maior parte, e o resto do time divide um butim. O Trem do Eclipse chega aos 8 minutos: a equipe que o capturar escolhe a rota por onde ele avança com seus canhões. O Colosso de Ferro e a Serpente Solar dão bônus a quem os derrota.

### O que dá para coletar

Quase tudo volta depois de um tempo e vale mais conforme a partida avança. O minimapa marca os pontos de coleta, e o mapa ampliado traz a legenda completa.

| Item | Rende no início | Volta em | Observação |
|---|---|---|---|
| Ídolo Solar | 140 | 170 s | Abençoa quem estiver por perto |
| Vagonete de minério | 78 | 125 s | O mais resistente entre os comuns |
| Veio de Aetherium | 58 | 95 s | Bom ponto entre esforço e ganho |
| Cacto de ouro | 30 | 80 s | Cura um pouco e devolve fôlego |
| Caixote de suprimentos | 26 | 75 s | Recupera vida e munição |
| Jarro antigo | 11 | 60 s | Sempre em trios, quebra fácil |
| Lascas de Aetherium | 6 cada | 75 s | É só passar por cima; completar a trilha de cinco rende mais 18 |
| Caixa comum | 8 | não volta | Espalhada por ruas e pátios |

## Skins

Abra *Agentes*, escolha um personagem e clique em uma skin abaixo da grade de retratos. O modelo 3D e o retrato mudam na hora. Também dá para trocar de skin antes de uma partida ou de entrar no campo de treinamento.

Os 17 agentes têm a versão *Clássica* e a variação de cores *Poente*. Vera, Luna, Rose, Nyx, Aurora, Iris e Kdoze também têm figurinos de verão. Sua escolha fica salva por agente neste navegador. Cada bot sorteia uma das skins do próprio agente no início da partida e a mantém até o fim. As skins não alteram atributos nem habilidades.

## Builds e compra automática

Cada agente tem três builds prontas, com ordem de compra dividida em começo, meio e final. Escolha uma na seleção de agente, em *Equipamentos* ou na própria loja. Com a *Compra automática* ligada (é o padrão), o jogo compra o próximo item sempre que você está na base, perto de um comerciante fora de combate ou esperando para renascer. Se o item da vez ainda não cabe no bolso, ele adianta o componente ou guarda o Aetherium.

- Prefere comprar tudo na mão? Escolha *Nenhuma* na seleção de agente. A escolha vale para as próximas partidas, até você escolher uma build ou religar a compra automática na loja.
- Na seleção de agente, a aba *Build* lista todos os itens na ordem de compra, com o efeito e o preço de cada um. Passe o mouse sobre uma build para comparar.
- Durante a partida, o cartão *Próxima compra*, no canto direito, mostra nome, efeito, preço e quanto falta. Quando o Aetherium já basta, ele lista o que será comprado na próxima passagem pela base ou pelo comerciante. Cada compra aparece na tela com o efeito do item.
- O placar e a aba *Build* da loja mostram a sequência inteira, com o que você já tem e o que vem a seguir.
- Na loja, *Comprar antes dos outros* põe um item na frente da fila sem mexer na build.
- Mudar uma build pronta cria uma cópia sua. São até quatro por agente.
- *Copiar código* gera um texto curto para mandar a build a outra pessoa; quem recebe cola em *Equipamentos*.

## O que tem dentro

- 17 agentes, cada um com arma, passiva, três habilidades e suprema próprias.
- 52 equipamentos em quatro categorias, com até 12 espaços.
- Builds prontas para cada agente e compra automática: ao chegar à base ou a um comerciante, os próximos itens entram sozinhos.
- Trilha original que muda com o jogo: valsa de saloon no lobby, tensão na escolha das equipes e um tema de batalha para cada fase, do amanhecer ao Eclipse.
- 11 bots que enxergam, ouvem, lembram, erram, conversam e fazem planos em equipe: jogam em dupla por rota, reforçam a que aperta e caçam quem dispara na frente, em quatro dificuldades mais a adaptativa.
- Ondas com seis tipos de tropa, de miudezas que correm na frente a bombas rolantes que explodem nas estruturas.
- Três rotas, regiões neutras, túneis, trilhos aéreos, dois chefes e cinco eventos dinâmicos.
- Ranking offline, histórico, estatísticas e análise da partida com sugestões.
- Campo de treinamento e modo observador, em que os 12 agentes são bots e dá para ver rotas, percepção e influência da IA.

## Ferramentas de desenvolvimento

O jogo não tem etapa de compilação: o que está no repositório é o que roda. A simulação não depende do navegador, então as partidas podem ser jogadas no terminal.

```bash
node tools/tests.mjs
```

Testes das regras, da economia, dos dados, das rotas, das skins e da Kdoze.

```bash
node tools/simulate.mjs 4 2 100
```

Partidas completas com 12 bots: quantidade, dificuldade (0 a 3) e semente. Mostra duração, vencedor, bots presos ou parados, aglomeração, perseguições longas e desempenho por agente.

```bash
node tools/duels.mjs kdoze
```

Duelos do agente contra todos os outros.

## Organização

| Pasta | Conteúdo |
|---|---|
| `src/data` | Números do jogo: agentes, itens, economia, estruturas, dificuldades e falas |
| `src/sim` | Regras: combate, movimento, habilidades, tropas, objetivos e eventos |
| `src/ai` | Percepção, decisões, planos de equipe, mira e compras dos bots |
| `src/world` | Terreno, construções, colisão e malha de navegação |
| `src/render` | Modelos, animação, efeitos, céu e pós-processamento |
| `src/audio` | Som e trilha gerados em tempo real; as partituras ficam em `score.js` |
| `src/ui` | Menus, HUD, loja, mapa, resultados e configurações |
| `src/game` | Câmera, controles do jogador e sessão |

O estado de cada parte está em [PROGRESSO.md](PROGRESSO.md).

## Créditos

Modelos, texturas, sons e música são gerados por código. Bibliotecas e fontes de terceiros, incluídas em `vendor`: [three.js](https://threejs.org) (MIT) e as fontes Rye, Barlow e Barlow Condensed (SIL Open Font License).
