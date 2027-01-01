# 🏎️ Retro Turbo Racer

**Jogo de corrida arcade para o navegador: desvie do trânsito, junte combos, use o turbo e desbloqueie carros novos.**
Feito com HTML, CSS e JavaScript puro (Canvas 2D), sem motor de jogo e sem dependências para jogar.

![Versão](https://img.shields.io/badge/vers%C3%A3o-4.66.0-green)
![Testes](https://img.shields.io/badge/testes-630%20passando-brightgreen)
![Idiomas](https://img.shields.io/badge/idiomas-PT%20%7C%20EN%20%7C%20ES-orange)
![Plataforma](https://img.shields.io/badge/plataforma-Web%20%7C%20Android-lightgrey)

## ▶️ Jogue agora

| Onde | Link |
|---|---|
| 🎮 **Jogar no navegador** | https://julio-cezar-s.github.io/retro-turbo-racer/ |
| 📦 Código-fonte | https://github.com/julio-cezar-s/retro-turbo-racer |

> **Publicando o link:** o endereço acima é o do GitHub Pages deste repositório. Se ele ainda não abrir, ative em
> **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`** e aguarde ~1 minuto.
> Funciona em qualquer hospedagem estática (Netlify, Vercel, Cloudflare Pages): basta publicar a raiz do projeto.

**Ou rode no seu computador**, sem instalar nada: abra o `index.html` no navegador (clique duas vezes). Se preferir
um servidor local: `python3 -m http.server 8000` e acesse http://localhost:8000.

---

## 🕹️ Como jogar

Você dirige por uma estrada de três faixas. **Desvie de tudo, sobreviva o máximo que puder e faça pontos.**

### Controles

| Ação | Computador | Celular |
|---|---|---|
| Virar à esquerda | `←` ou `A` | tocar e segurar a **metade esquerda** da tela |
| Virar à direita | `→` ou `D` | tocar e segurar a **metade direita** da tela |
| Turbo | `Espaço` | botão **TURBO** (dá para virar e usar turbo juntos) |
| Pausar | `P` ou `Esc` | botão de pausa |
| Tela cheia | botão de tela cheia | botão de tela cheia |

No celular a direção é, por padrão, **invisível**: a tela é dividida em duas zonas de toque, e arrastar o dedo
de um lado para o outro troca a direção. Em **Opções → Controle** (desde a 4.11.0) dá para escolher:
**tela toda** (padrão), **um lado** (o toque invisível fica só na metade esquerda ou direita da tela, dividida de novo ao meio)
ou **botões** (dois botões ◀ ▶ visíveis, no lado escolhido, acima dos medidores — sem cobrir o turbo nem o velocímetro).
A escolha fica salva no aparelho. O jogo roda no celular **em pé ou deitado** (desde a 4.10.2) e também no computador. Em pé a vista fica
estreita e comprida: a câmera se afasta para a pista caber, o painel de combo e os medidores ficam menores e a pista
para em 5 faixas (7 só deitado). Girar o aparelho no meio da partida pausa o jogo.

### Avisos na corrida

Nível novo, pista mais larga, carro desbloqueado e missão cumprida aparecem como **pílulas pequenas e translúcidas** no alto da tela (perto do horizonte, longe do carro e dos obstáculos), empilhadas e curtas (2–3 s) — desde a 4.12.0. Nada de faixas grandes cobrindo a pista. Em pé (4.12.1 a 4.12.3), o painel de combo, o medidor de sequência, os textos de quase-colisão e o medidor de power-up ficam menores e saem do centro da pista.

O **nível** não fica mais fixo na tela (desde a 4.13.0): aparece nos pórticos sobre a pista e em alguns outdoors (no lugar de RETRO/TURBO) e, ao subir, num aviso curto.

### Carro de lado nas curvas

Ao esterçar (e quando a curva da pista o empurra), o carro gira um pouco e **mostra a lateral** do lado para onde vira, com janela e roda, e volta ao centro nas retas (desde a 4.14.0). É só visual: hitbox e física não mudam, e na derrapagem do óleo vale a guinada de sempre.

### Escolha do jogo

A primeira tela (desde a 4.15.0) mostra **dois jogos**: a **corrida** (este jogo) e o **tiro**. Escolher a corrida abre o menu de sempre; o botão **◀ JOGOS** do menu volta à escolha. A tela começa escondida no HTML e só é mostrada quando o carregamento termina, então uma falha de script nunca bloqueia o menu da corrida. Código em `js/tela-inicial/menu.js` e estilos em `css/estilos/menus.css`.

### Jogo de tiro em primeira pessoa (desde a 4.16.0)

Cartão **TIRO** da escolha de jogos: labirinto 3D estilo Wolfenstein (raycaster em Canvas 2D, texturas procedurais), com ondas de **capangas** (correm e batem) e **soldados** (atiram de longe), todos pessoas desenhadas de frente, caixas de munição e kits de vida, recorde salvo no aparelho. No PC: WASD anda, mouse ou setas giram, clique/ESPAÇO atira, R recarrega, ESC pausa. No celular: lado esquerdo anda, lado direito olha, botões FOGO e RECARGA. Abre em tela própria, por cima, sem tocar na corrida. **Armas (desde a 4.17.0):** pistola, escopeta (onda 2), submetralhadora (onda 3) e canhão de plasma (onda 5, atravessa inimigos); cada uma com pente, reserva, som e clarão próprios; a caixa de munição reabastece todas. Troca: teclas 1–4, F, roda do mouse ou botão ARMA. **Inimigos espertos (desde a 4.20.0):** quando você atira perto deles, depois de um instante de reação eles se jogam para o lado ou se agacham (agachado, tiros altos passam por cima); os capangas correm em zigue-zague e os soldados trocam de lado; a esperteza cresce a cada onda. **Olhar para cima e para baixo (desde a 4.19.0):** mouse, arrastar o dedo na metade direita ou PgUp/PgDn (C recentraliza); o tiro acompanha a altura da mira (passa por cima de quem está no chão e bate no piso se mirar muito para baixo). **Visual (desde a 4.18.0):** imagem mais nítida e suavizada (340 linhas), piso e teto texturizados em perspectiva, paredes de 128 px com relevo e desgaste, névoa azul, luz do tiro iluminando o cenário, sombra no chão sob os inimigos e vinheta de lente. Código em `js/tiro/` (`dados`, `motor`, `inimigos`, `entrada`, `jogo`), 4º lote do envio ao GitHub.

Cartão **DEFESA** da escolha de jogos (desde a 4.21.0): defesa de torres vista de cima. Robôs (batedor, soldado, tanque e chefe a cada 5 ondas) andam por um caminho em curvas até a base; você gasta **sucata** construindo torres nos terrenos livres: atiradora, metralhadora, canhão (dano em área), congelante (deixa os robôs lentos) e franco-atirador (longo alcance). Cada torre tem 3 níveis (melhorar) e pode ser vendida; a cada onda os robôs ficam mais fortes; se a **energia** da base acaba, o jogo termina e a melhor onda fica salva no aparelho. Toque numa torre da loja e depois num terreno; no PC: teclas 1–5, ESPAÇO inicia a onda, U melhora, DEL vende, F muda a velocidade (x1/x2/x3), P pausa. Em pé o mapa gira para caber na tela. **Visual (desde a 4.21.1):** tudo arredondado; robôs variados: drone voador (hélices girando), zangão voador (asas), soldado bípede, aranha pesada de oito pernas e mecha chefe, com pernas que andam no ritmo; as torres mudam de aparência a cada nível (nível 2 blindada com parafusos e canos extras, nível 3 dourada com brilho e detalhes). **HD e realismo (desde a 4.22.0):** imagem com supersampling (no mínimo 2x, até 3x), fundo pintado uma vez com grama texturizada, terra batida com trilhas e cascalho, plataformas de pedra em relevo, árvores e rochas; robôs e torres com luz e sombra metálicas, olhos que brilham, clarão no cano, tiros com rastro luminoso, explosões com onda de choque e fumaça nos robôs feridos. **Modo automático (desde a 4.22.1):** arraste o botão da onda para cima para as ondas saírem sem parar; toque nele de novo (ou tecla A) para desligar; ao segurar o botão aparece um letreiro LED "AUTOMÁTICO" com uma seta para cima explicando o gesto (4.22.2). **Sons (desde a 4.23.0):** todos sintetizados (sem arquivos) e respeitando a opção de som: tiro próprio de cada torre (estalo, rajada, estrondo do canhão, cristal do gelo, estampido do franco-atirador), impacto, explosão dos robôs (maior no chefe), alarme de vazamento, buzina de início de onda e alerta do chefe, fanfarra de onda vencida, construir, melhorar, vender, aviso de sucata, auto ligado/desligado e fim de jogo; com intervalo mínimo por efeito para não virar barulho. Código em `js/defesa/`, 5º lote do envio ao GitHub.

### Dicas para pontuar

- **Quase-colisões valem pontos:** passar raspando num carro rende bônus. Arrisque com juízo.
- **Combo:** desviar em sequência, sem bater, aumenta o multiplicador. Bateu, o combo zera.
- **Guarde o turbo** para trechos abertos; ele recarrega com o tempo e com o power-up Nitro.
- **Escudo antes de arriscar:** ele absorve uma batida (mas não protege de óleo e cones).
- **Pontos x2 + combo alto** é onde estão as maiores pontuações.
- **Jogue todo dia:** as missões diárias dão estrelas e uma sequência de dias seguidos.

---

## ✨ O que o jogo tem

### Corrida
- Estrada em perspectiva 3D simulada, com cenário lateral (vegetação, construções, sinalização, atmosfera).
- **8 níveis de dificuldade** que sobem com a distância: mais trânsito, menos espaço entre obstáculos e carros que trocam de faixa.
- **7 tipos de obstáculo:** carros, polícia, caminhões, motos, cones, manchas de óleo e barreiras.
- Velocidade progressiva, turbo com barra de energia, pausa e tela de Game Over com resumo.

### Power-ups

| Item | Efeito |
|---|---|
| ⚡ **Nitro** | +40 de turbo na hora |
| 🛡️ **Escudo** | absorve uma colisão (até 15 s) e dá 1,25 s extra de proteção |
| 🐢 **Câmera lenta** | o mundo anda a 60% da velocidade por 6 s; a direção continua responsiva |
| ✖️2 **Pontos x2** | dobra os pontos recebidos por 10 s |

### 🚘 Carros como prêmio (4.2.0)
Seis carros para escolher na tela **CARROS**. O Rubro já vem liberado; os outros abrem **em ordem, um por partida**,
quando você alcança a meta de pontos numa só corrida:

| # | Carro | Meta (pontos numa partida) |
|---|---|---|
| 1 | Rubro | liberado |
| 2 | Cobalto | 1500 |
| 3 | Solar | 3500 |
| 4 | Víbora | 6000 |
| 5 | Fantasma | 9000 |
| 6 | Noturno | 13000 |

Os carros diferem só no **visual** (cores, aerofólio, listras, lanternas). Hitbox, física e pontuação são iguais para todos.

### 📅 Missões diárias (4.3.0)
Todo dia há **3 missões** (fácil, média e difícil), iguais para todos os jogadores naquela data e renovadas à
meia-noite. Exemplos: "faça 2500 pontos numa partida", "desvie de 60 obstáculos hoje", "dirija por 5 min hoje".
Cada missão dá **1, 2 ou 3 estrelas**, e cumprir as três mantém sua **sequência de dias seguidos**.

### 🛣️ Pista de 5 e 7 faixas (4.8.0 / 4.9.0)

A corrida começa com 3 faixas. Depois de uns 400 de distância (cerca de 1 minuto) a pista **alarga aos poucos para 5 faixas** e, bem mais à frente (1100), **para 7 faixas**, sempre com aviso na tela; a câmera se afasta para caber tudo e o cenário acompanha. Os obstáculos passam a usar todas as faixas. Uma nova partida volta para 3.

### 🛢️ Óleo na pista (4.7.0)

Ao pisar numa mancha de óleo o carro **derrapa e fica de lado**. Se pisar em outra mancha logo em seguida (cerca de 5 segundos), o carro **roda uma volta inteira**, quase sem controle e perdendo velocidade. Pneus melhores da Oficina encurtam a derrapagem e o giro.

### 🏎️ Estilos de carro (4.6.0)

Cada carro agora tem a sua carroceria, e não só outra cor: **Rubro** (esportivo original), **Cobalto** (clássico), **Solar** (cunha), **Víbora** (muscle car), **Fantasma** (hiper-esportivo) e **Noturno** (furtivo). Formas originais, com a mesma hitbox e física; pintura, rodas e neon da Oficina funcionam em todos.

### 🛠️ Oficina (4.5.0)
Ganhe **moedas** jogando e gaste na **Oficina** para melhorar o seu carro: **motor** (turbo rende mais), **pneus**
(responde melhor e derrapa menos) e **velocidade** (acelera mais e vai mais longe), com 5 níveis cada. Também dá para
mudar a **aparência**: pintura, rodas coloridas e **neon** embaixo do carro. Cada carro tem as suas melhorias.

### 🔊 Som de motor (4.4.0)
O carro tem **som de motor realista**, gerado no navegador (sem arquivo de áudio): a nota sobe com a
velocidade, há **troca de marchas**, o **turbo** faz a turbina assobiar e o motor "morre" na batida.
Some ao pausar e respeita a opção de som.

### Extras
- 🌍 **3 idiomas** (português, inglês e espanhol), trocáveis até durante a partida.
- 📏 **Unidades independentes do idioma:** km/h ou mph, km ou mi.
- 🏅 **Recordes** com pontuação e data.
- 🔊 Som de motor e efeitos sonoros sintetizados (sem arquivos de áudio pesados) e opção de silenciar.
- 📱 Layout responsivo para celular, tablet, notebook e telas ultrawide, com tela cheia.
- 🎁 Recompensas voluntárias (anúncio simulado por turbo extra ou para continuar a corrida).
- 🤖 Pronto para virar app **Android** com Capacitor.

---

## 🗂️ Estrutura do projeto

```text
retro-turbo-racer/
├── index.html              # página única; a ordem dos <script> importa (scripts globais, sem módulos)
├── css/                    # estilos: base, estilos/ (menus, HUD, layout, carros, missões), tela-inicial/
├── audio/                  # recursos de áudio
├── assets/cenarios/        # imagens do cenário (construções, decorações, estrada, vegetação)
├── js/                     # todo o código do jogo, dividido por assunto
│   ├── config.js, entities.js, input.js
│   ├── game/               # loop principal, reinício, estado da partida
│   ├── inicio/             # versão do jogo e inicialização
│   ├── pista/              # estrada em perspectiva e trajeto
│   ├── cenarios/           # paisagem, vegetação, construções, sinalização, atmosfera
│   ├── carros/             # catálogo, desenho do carro do jogador, desbloqueio por pontos
│   ├── obstaculos/         # tipos, criação, movimento, colisão e desenho
│   ├── dificuldade/        # níveis, padrões de tráfego e diretor
│   ├── powerups/           # nitro, escudo, câmera lenta, pontos x2
│   ├── combo/              # combos, desvios e pontuação
│   ├── quase-colisao/      # bônus de quase-colisão
│   ├── missoes/            # missões diárias (parâmetros, estado salvo e progresso)
│   ├── recompensas/        # recompensas voluntárias
│   ├── sistemas/           # pontos, recordes e outros sistemas de jogo
│   ├── audio/              # sons
│   ├── idiomas/            # sistema de tradução e textos (pt, en, es)
│   ├── ecras/              # HUD, menus, resumo e eventos de botões
│   ├── tela-inicial/       # telas do menu: carros e missões
│   ├── layout/             # escala e adaptação à tela
│   ├── controles/          # toque e controles móveis
│   └── LEIA-ME.md          # guia técnico detalhado, versão por versão
├── tests/                  # testes automatizados (Node) e ferramentas de verificação no navegador
├── scripts/                # Android (Capacitor) e planejamento de envio ao GitHub
├── package.json
└── capacitor.config.json
```

Cada pasta de `js/` cuida de **um assunto** e conversa com as outras por funções globais. Para entender uma
funcionalidade, comece pela pasta dela; o `js/LEIA-ME.md` explica como ajustar metas, níveis, textos e carros.

### Ajustes rápidos (para quem quer mexer)

| Quero... | Edite |
|---|---|
| Mudar as metas dos carros | `pontos` de cada carro em `js/carros/catalogo.js` |
| Criar um carro novo | um item em `CARROS_JOGADOR` + as 3 traduções `carros.<id>` |
| Deixar o jogo mais fácil ou difícil | `js/dificuldade/niveis.js` (`intervalo` e `distancia`) |
| Mudar as missões | `js/missoes/parametros.js` |
| Traduzir ou mudar textos | `js/idiomas/textos/pt.js`, `en.js`, `es.js` |

---

## 🧪 Desenvolvimento e testes

Requisitos para jogar: **apenas um navegador**. Para os testes: **Node.js 20+**.

```bash
npm install          # só necessário para o Android (Capacitor)
npm test             # roda os testes automatizados
```

- Cerca de **630 testes** cobrem física, pontuação, power-ups, combos, idiomas, controles de toque, layout, carros,
  missões e organização dos arquivos.
- Há também verificações em **navegador real** (Chromium/Playwright) para layout, idiomas e toque: veja os
  scripts `npm run verificar-*`.
- **Android:** `npm run android:adicionar` e depois `npm run android:executar` (precisa do Android Studio).

### Regras do projeto
1. Não trocar de motor: continua HTML/CSS/JS puro com Canvas 2D.
2. Hitbox dos veículos fixa em **84%** da largura visual.
3. Física, pontuação e balanceamento mudam à parte das alterações de interface.
4. Toda novidade vem com teste, a suíte completa roda antes de enviar e a versão é atualizada em um só lugar
   (`js/inicio/versao.js`, `package.json` e o `?v=` do `index.html` andam juntos).

---

**Investidor Idle (desde a 4.31.0):** quarto jogo da escolha de jogos, trazido de um HTML pronto: renda fixa, mercado de risco, reserva de emergência, quiz, diversificação, conquistas e aposentadoria com Legado. Roda numa tela própria dentro de um Shadow DOM, dividido em `js/investidor/jogo.js` (lógica), `js/investidor/dados/` (ativos, mercado, quiz, dicas), `js/investidor/interface/` (HTML) e `css/investidor/jogo.css` (estilo), então o estilo e os ids dele não misturam com os outros jogos. O relógio só anda com a tela aberta e, ao reabrir, o progresso salvo (`jogo-investimentos-v1`) rende o ganho de quem ficou fora. O som segue o botão OPÇÕES do projeto. **Idiomas (desde a 4.32.0):** o jogo todo segue o idioma escolhido em OPÇÕES (português, inglês e espanhol), inclusive no meio da partida e do quiz. As traduções ficam em `js/investidor/idiomas/` (`nucleo.js` com a função de tradução, `en/` e `es/` com `jogo.js` e `quiz.js`); o texto em português é a própria chave, e um teste confere que nenhum texto ficou sem tradução. O ranking online não está disponível nesta versão.

**Labirinto Sombrio (desde a 4.33.0):** quinto jogo da escolha de jogos: terror em primeira pessoa num labirinto gerado a cada nível, com corredores estreitos (1 bloco) e salões e passagens largas (3 blocos). Ache as chaves no escuro (3, e 4 a partir do nível 4), volte à porta de saída e escape da criatura, que patrulha, ouve passos (mais longe se você corre) e te vê de longe com a lanterna ligada. A lanterna gasta pilha (há pilhas espalhadas), correr gasta fôlego, e o coração acelera e a tela pisca quando ele chega perto. Cada nível é maior e a criatura mais rápida. A imagem é um raycaster por software com texturas desenhadas por código (tijolo, pedra, pedra úmida, sangue, porta, chão e teto), luz por pixel (cone quente da lanterna, penumbra azulada, queda por distância) e resolução que acompanha a tela e baixa sozinha se o aparelho não der conta. Controles: WASD, mouse ou setas, SHIFT corre, F lanterna, ESC pausa; no celular, analógico fixo, arrastar para olhar e botões LANTERNA e CORRER. **Móveis (desde a 4.34.0, em 3D real na 4.35.0):** cadeiras, cadeiras caídas, mesas quebradas, caixotes, barris, uma estante tombada com livros, um armário sem a porta e uma cama velha (4.36.0) jogados nos cantos das salas largas. São objetos 3D parados no mundo (caixas e cilindro cortados por raios, com giro fixo e sombreado pelo ângulo da face): você anda em volta e vê todos os lados, eles não viram para a câmera. São sólidos (você esbarra) e nunca ficam no meio da sala. Ficam em `js/labirinto/moveis/` (`modelos.js` com as peças, `madeira.js` com as texturas e `desenho.js` com o desenho). **Quadros nas paredes (desde a 4.56.0, refeitos na 4.56.1 em estilo de pintura a óleo):** retratos de pessoas (homem de bigode, mulher, velho de barba, senhora de peruca, soldado, menino, nobre e rei) e pinturas de monstros (ciclope, demônio, caveira, fantasma, aranha, morto-vivo, tentáculos e lobisomem) pendurados em algumas paredes, em molduras douradas envelhecidas. Na 4.56.1 foram repintados em estilo de pintura a óleo (luz de um lado só, sombras suaves, grão de tela, verniz rachado e cantos escurecidos, sem contorno de desenho animado). **Quadros vivos (4.57.0):** cerca de metade dos retratos da mulher, do velho e do nobre e dos monstros ganham vida: os olhos acompanham você (esquerda, centro ou direita), e de perto (menos de 6 blocos) a boca abre e fecha e a cabeça treme. As poses são pintadas na hora, uma por imagem, e guardadas (`labQuadroDaParede` em `quadros/animacao.js`). Os olhos vermelhos dos monstros brilham no escuro. Desenhados por código em `js/labirinto/quadros/`, escolhidos por `labColocarQuadros` (`mapa.js`) e pintados na parede pelo raycaster (`motor.js`). Código em `js/labirinto/` (`dados`, `mapa`, `texturas/`, `quadros/`, `motor`, `monstro`, `entrada`, `jogo`) e `css/estilos/labirinto.css`; textos em pt, en e es.

## 🔄 Histórico de versões

| Versão | Novidade |
|---|---|
| 3.1 | Power-ups (nitro, escudo, câmera lenta, pontos x2) |
| 3.2 | Layout responsivo e tela cheia |
| 3.3 – 3.4 | Português, inglês e espanhol; unidades independentes |
| 3.5 | Direção por zonas invisíveis de toque |
| 3.6 | Tela inteira e campo de visão adaptativo |
| 3.7 – 3.8 | Turbo no indicador e recompensas voluntárias |
| 4.0 | Preparação para Android (Capacitor) |
| 4.1 | Tela de escolha de carro |
| 4.2 | Carros como prêmio de pontuação |
| **4.3** | **Missões diárias** |

## 🛣️ Ideias para o futuro
- Novas paisagens e cenários (cidade, deserto, noite, neve).
- Usar as estrelas das missões como moeda (carros exclusivos, turbo extra).
- Curvas na pista.
- Ranking online e publicação nas lojas.

## 🔐 Privacidade
O jogo guarda no **navegador do próprio aparelho** (`localStorage`): idioma, unidades, som, recordes, carro escolhido,
carros liberados e missões. Nada é enviado a servidores e não há rastreamento. As recompensas por anúncio são
**simuladas**; antes de usar anúncios reais será preciso documentar política de privacidade e consentimento.

## 📄 Licença
Ainda não há licença definida. Enquanto não houver um arquivo de licença no repositório, não se presume autorização
para copiar, modificar ou redistribuir o código.

---

**Velocidade, reflexos e diversão em uma experiência arcade.** 🏁


Sons do tiro (desde a 4.23.1): estampido próprio de cada arma (com a bombeada da escopeta e o zumbido do plasma), troca de arma, recarga em três tempos, tiros de inimigos que ficam mais baixos com a distância, golpes de corpo a corpo, dano no jogador, grunhido e queda dos inimigos derrubados, passos, coleta de itens, início de onda e fim de jogo.


**Fases da defesa (desde a 4.24.0):** 5 ambientes, cada um com caminho, visual, clima e dificuldade próprios: 1 CAMPO (10 ondas), 2 DESERTO (12, dunas, cactos e poeira), 3 NEVE (14, gelo, pinheiros e neve caindo), 4 VULCÃO (16, rachaduras de lava e brasas) e 5 FÁBRICA (20, piso metálico, esteira com faixas de alerta e faíscas de neon). Cumprir a meta de ondas salva a base e libera a fase seguinte (o progresso e a melhor onda de cada fase ficam salvos no aparelho). Robôs ficam mais fortes a cada fase. A escolha da fase está na tela inicial da defesa; vence-se ao cumprir o objetivo, com o botão PRÓXIMA FASE.


**Sons mais naturais (desde a 4.25.0):** os efeitos dos jogos de tiro e de defesa deixaram de ser bipes de onda quadrada. Agora são camadas de ruído filtrado (estalo, corpo do tiro, explosão), batidas graves, vozes com formantes (gemido dos inimigos e do jogador), sinos suaves nas confirmações, eco de sala e um compressor para não estourar. As funções novas (`sonRuido`, `sonTom`, `sonVoz`, `sonSino`, `sonTiro`, `sonExplosao`) estão em `js/audio/sintetizador.js`; os sons da corrida não mudaram.

**Sons gravados (desde a 4.37.0):** os efeitos de corrida (combo, quase-colisão, power-ups, carro novo, missão), tiro (troca, recarga, golpe, dano, explosão, itens), defesa (construir, melhorar, vender, explosões, onda, chefe) e labirinto (chave, pilha, lanterna, porta, batida, susto, vitória) agora usam arquivos de áudio reais, em `audio/sons/` (49 MP3 pequenos, ~350 KB, licença CC0, veja `audio/sons/LICENCA-SONS.txt`). O código está em `js/audio/amostras.js`: `tocarAmostra("id")` toca o arquivo; se ele ainda não carregou, o jogo usa o som sintetizado de antes. Seguem sintetizados (não há equivalente no pacote): estampidos das armas, motor, sirene, rosnado e passos.

**Labirinto mais claro (4.37.1):** luz ambiente mais que o dobro, lanterna mais forte e com cone maior, queda de luz com a distância bem mais suave e vinheta das bordas menos escura. Os valores ficam em `LAB_LUZ` (`js/labirinto/motor.js`).

**Aviso de atualização (desde a 4.38.0):** ao abrir o jogo (e a cada 10 min, ou ao voltar para a aba), ele confere o arquivo `ultima-versao.js` da raiz (carregado por `<script>`, sem cache). Se o número for maior que o da versão rodando, aparece uma janelinha "Nova atualização!" na escolha de jogos (nunca no meio de uma partida). **Atualizar agora** recarrega a página com os arquivos novos (`?atualizado=versão` força o navegador a buscar o `index.html` novo); **Depois** fecha até a próxima visita. O progresso (moedas, carros, recordes, missões, opções) fica no `localStorage` e não é tocado. Sem internet, ou no app Android, nada aparece. **Ao publicar uma versão nova, `ultima-versao.js` precisa subir junto** (o número é trocado no mesmo Localizar e Substituir do `versao.js`). Código em `js/inicio/atualizacao.js` e `css/estilos/atualizacao.css`; textos em pt, en e es.

**Esconderijos no labirinto (desde a 4.39.0):** armários e camas velhas viram esconderijo (sempre há pelo menos 2 por nível). Perto de um e olhando para ele, **ESPAÇO** (ou **C**, ou o botão ESCONDER no celular) entra; de novo para sair. Escondido você não anda, não faz barulho, a lanterna apaga e a tela vira uma fresta. Se a criatura estava te caçando e **não te viu entrar**, ela perde o rastro (3x mais rápido), vai ao último lugar em que te sentiu e **procura por perto** por uns 9 segundos antes de voltar a patrulhar; se estiver bem ao lado do esconderijo, pode **farejar** (22% por segundo). Se ela **te viu entrar**, sabe onde você está e vem direto: dá para vê-la chegar pela fresta e sair correndo antes (ou ser pego). Também mudou: ao perder você de vista, ela agora vai ao último lugar em que te sentiu (antes seguia seu caminho exato) e passa pelo novo estado "procurando". Ajustes em `LAB.monstro` e `LAB.esconderijo` (`js/labirinto/dados.js`); código em `js/labirinto/esconderijo.js` e `js/labirinto/monstro.js`.

**Isca de barulho (desde a 4.40.0):** tecla **G** (ou botão ISCA no celular) joga um objeto para onde você olha (até 7 blocos, para na parede). Ao cair faz barulho: se a criatura **não está te vendo** e está a até 20 blocos de caminho, ela vai conferir o local (mais depressa) e depois procura por perto por uns 9 segundos. Se ela te vê, ignora o barulho. Você começa cada nível com 2 iscas e ganha 1 a cada chave achada (máximo 4); o contador aparece no HUD. Valores em `LAB.isca` (`js/labirinto/dados.js`); código em `js/labirinto/isca.js` e `labMonstroOuvirIsca` em `monstro.js`.

**Corre-Corre em alta resolução (4.50.0):** o desenho foi separado em `js/rua/desenho/` (na 4.57.1 o arquivo único de 2.206 linhas virou 22 arquivos de até ~160 linhas: base, ceu, chao, beira-da-rua, obstaculos*, veiculos, moedas-itens, corredor*, robo*, efeitos, hud e quadro) e ficou bem mais detalhado: céu com sol e nuvens, duas camadas de cidade ao fundo, prédios com janelas acesas e lojas com toldo, árvores, postes com luz, calçada com lajes, faixa de pedestres, bueiros, carros e caminhões com vidro, faróis e rodas, corredor com mochila e boné, linhas de velocidade e vinheta. A tela usa até 3x a resolução do aparelho. Na 4.50.1 o corredor ganhou esqueleto: pernas com joelho, braços com cotovelo balançando, tronco inclinado, mochila e cabelo balançando, poeira dos passos, câmera que balança e treme em alta velocidade. Na 4.50.2 entrou o ciclo de dia e noite (a cada ~700 m: lua, estrelas, janelas e postes acesos, faróis com brilho), passarinhos, hidrantes, bancos, placas de rua e brilho nas moedas. Na 4.51.0 vieram mais desafios: deslizar (seta para baixo ou deslize para baixo) por baixo de barreiras de obra, buracos na rua (só pulando), motos rápidas vindo na sua direção e trechos combinados (barreira seguida de lixeiras). Na 4.52.0 entraram as habilidades para pegar na estrada: escudo (aguenta uma batida), ímã de moedas, super pulo (passa por cima de carros) e moedas em dobro, com ícones e barrinhas de tempo na tela. Na 4.53.0 apareceu o robô do mal que persegue: bateu uma vez, ele chega perto (e some aos poucos); bateu de novo ainda perto dele, ele te pega. Na 4.53.1 o robô ganhou mais detalhes: pistões hidráulicos, garras de três dedos, núcleo de energia girando, grade de ventilação, listras de perigo, fumaça, faíscas, cabeça que gira para o jogador e visor com varredura. Na 4.53.2 o corredor ficou maior e mais visível, com contorno escuro, anel ciano no chão e mais detalhes: tênis com cadarço, meias, joelheiras, listras refletivas, mochila com bolso e zíper, cordões do capuz, boné com costuras e mãos com dedos. Na 4.54.0 vieram as fases: a cada 450 m o cenário e o desafio mudam (centro, pôr do sol, noite, chuva e neve), com aviso na tela, 100 pontos de prêmio e um escudo de presente; depois da neve volta ao começo, mais difícil. Na 4.55.0 bater ganhou efeito físico: a tela treme e dá um clarão, voam fragmentos, o corredor é arremessado, gira no ar, quica e fica caído com estrelinhas, tudo em câmera lenta antes da tela final; no tropeço o corredor sacode.

**Corre-Corre, o sexto jogo (desde a 4.49.0, no lugar do Pulo Infinito):** corrida infinita a pé numa rua de 3 pistas, vista por trás. Deslize o dedo para os lados para trocar de pista, para cima (ou toque) para pular e para baixo para cair rápido; no PC use setas ou A, D, W e espaço, e P pausa. Desvie de lixeiras (dá para pular), pedestres (que andam na sua direção), postes, carros e caminhões, e junte moedas. A velocidade cresce com a distância e sempre sobra uma pista passável. O recorde em pontos (metros + moedas) é salvo. Código em `js/rua/` (`dados.js`, `motor.js` com as regras testáveis, `desenho.js` com o desenho em alta resolução e `jogo.js`) e `css/estilos/rua.css`.

**Mais fases na defesa (desde a 4.47.0):** agora são **8 fases**. As três novas são o **Pântano** (lama, juncos e esporos brilhando; 22 ondas), a **Cidade** em ruínas (concreto rachado, postes e poeira; 24 ondas) e o **Espaço** (rochas roxas, cristais e estrelas; 26 ondas). Cada uma tem caminho próprio, mais longo, robôs mais fortes (1,9 / 2,05 / 2,2 de vida) e mais sucata inicial (260 / 280 / 300). Seguem liberadas uma a uma ao vencer a anterior, e o recorde é guardado por fase. Dados em `DEFESA_FASES` (`js/defesa/dados.js`) e ambientes em `DEFESA_TEMAS` (`js/defesa/jogo.js`).

**Proteção automática dos efeitos (desde a 4.66.0):** se um jogo fica lento (mediana de ~2 s de quadros acima de 42 ms, menos de ~24 fps) com os efeitos completos, o jogo passa sozinho para o modo REDUZIDO naquela sessão; a opção salva não muda e voltar ao normal é só recarregar a página. Intervalos de aba em segundo plano não contam. Código em `js/tela-inicial/efeitos-visuais.js`; testes em `tests/36-protecao-automatica-de-efeitos.test.js`.

**Opção "Efeitos visuais" (desde a 4.65.0):** botão nas Opções e na Pausa que vale para os seis jogos — EFEITOS: COMPLETOS (tudo), REDUZIDOS (câmera parada e 25% das partículas, igual ao "reduzir movimento" do aparelho) e DESLIGADOS (sem nenhum efeito de realismo). Fica salva junto das outras opções (campo `effects` de `retroTurboOptions`); o código está em `js/tela-inicial/efeitos-visuais.js` e cada jogo consulta `efeitosReduzido()` / `efeitosDesligados()`. Testes em `tests/35-opcao-efeitos-visuais.test.js`.

**Efeitos de realismo na Corrida (desde a 4.64.0):** `js/game/efeitos/` — câmera do mundo (o HUD fica parado) com zoom pela velocidade e pelo turbo, inclinação leve ao esterçar e trepidação da estrada em alta velocidade; poeira nos pneus traseiros que cresce com a velocidade (usa o sistema de partículas que já existia); "fantasmas" de lente do sol; graduação de cor (quente, e fria no turbo) e granulado de filme. Respeita "reduzir movimento" (câmera parada e 25% da poeira). Testes em `tests/34-efeitos-corrida.test.js`.

**Efeitos de realismo no Corre-Corre (desde a 4.63.0):** `js/rua/efeitos/` — poeira nos passos, no pulo, no deslize, na troca de pista, no pouso e na batida (molhada na chuva, branca na neve), faíscas douradas nas moedas e azuis nos itens, câmera que dá zoom com a velocidade, inclina nas trocas de pista e afunda ao pousar, reflexo do sol com "fantasmas" de lente, graduação de cor (quente de dia, fria à noite e na chuva) e granulado de filme. Respeita "reduzir movimento" (câmera parada e 25% das partículas). Testes em `tests/33-efeitos-corre-corre.test.js`.

**Efeitos de realismo na Defesa (desde a 4.62.0):** `js/defesa/efeitos/` — marcas de queimado no chão onde os robôs explodem, brasas e fumaça (também de robôs muito feridos), clarões de luz aditiva nos tiros e explosões, tremor de câmera com a explosão de chefes e quando um robô chega à base, vinheta que fica vermelha e pulsa com a energia baixa (a cor também some um pouco) e granulado de filme. Respeita "reduzir movimento" e limita as partículas. Testes em `tests/32-efeitos-defesa.test.js`.

**Efeitos de realismo no Investidor (desde a 4.61.0):** `js/investidor/efeitos/` + fim de `css/investidor/jogo.css` — moedas que saltam ao tocar em Trabalhar, confete em conquista e aposentadoria, preço do mercado que pisca verde/vermelho, anel de luz ao comprar, brilho que passa no botão, gráfico com degradê, halo e ponto na ponta, cartões com profundidade, vinheta e grão de filme. Respeita "reduzir movimento" e limita as partículas vivas. Testes em `tests/31-efeitos-investidor.test.js`.

**Efeitos de realismo no Tiro (desde a 4.60.0):** `js/tiro/efeitos/` — fumaça que sobe do cano, fagulhas e cartuchos de latão que saltam, caem e quicam; brilho do cano com raio horizontal de lente; poeira que acende com o clarão; câmera com coice, passos, inclinação ao virar, tremor ao levar dano e tontura com vida baixa; granulado de filme e cor que some e ganha contraste com a vida baixa. Respeita "reduzir movimento". Testes em `tests/30-efeitos-tiro.test.js`.

**Efeitos de realismo no Labirinto (desde a 4.59.0):** `js/labirinto/efeitos/` — poeira flutuando que só brilha dentro do cone da lanterna (com paralaxe ao virar e escoando ao andar), brilho quente da lanterna e clarão vermelho do medo numa camada própria (`#labFxCanvas`), câmera com respiração, balanço dos passos (mais forte correndo), inclinação ao virar, tremor do medo e pancada no susto (respeita "reduzir movimento" do aparelho), granulado de filme de verdade, sombra no chão e cor que esfria e dessatura quando a criatura chega perto. A quantidade de poeira cai sozinha quando a qualidade automática baixa. Testes em `tests/29-efeitos-labirinto.test.js`.

**Tela de carregamento e pacotes (desde a 4.58.0):** o jogo tem mais de 200 arquivos e baixá-los todos de uma vez fazia alguns falharem (principalmente no celular). Uma tela com barra de progresso baixa o jogo, tenta de novo o que falhar e só então abre; se algo não chegar, mostra qual arquivo e um botão TENTAR DE NOVO. Desde a 4.58.1 o jogo é baixado em 8 pacotes (`pacotes/`, gerados por `npm run empacotar` — rode depois de mexer em qualquer `.js`), o que deixou o carregamento cerca de 4x mais rápido nos testes com rede lenta.

**Arquivos pequenos (desde a 4.57.1):** a meta é ~200 linhas por arquivo, com cabeçalho e comentário em cada função. Já divididos: `js/rua/desenho/` (22 arquivos, 4.57.1), `js/defesa/jogo/` (20 arquivos, 4.57.2) e `css/estilos/menus/` (13 arquivos, 4.57.3; a ordem em `index.html` é a ordem da cascata) e `js/tiro/jogo/` (13 arquivos, 4.57.4) e `js/labirinto/jogo/` (9 arquivos, 4.57.5) e `js/labirinto/quadros/` (12 arquivos, 4.57.6) e `js/labirinto/texturas/` (9 arquivos, 4.57.7) `js/tiro/dados/` (9 arquivos, 4.58.2) e `js/carros/estilos/` (7 arquivos, 4.58.3) e `js/defesa/especiais/` (7 arquivos, 4.58.4) e `js/investidor/jogo/` (10 arquivos, 4.58.5; as variáveis internas viraram globais com prefixo `inv_`) e `js/defesa/robos-desenho/` (7 arquivos, 4.58.6) e `js/tiro/mochila/` (6 arquivos, 4.58.7) e `js/labirinto/moveis/desenho.js` (agora em `geometria.js`, `superficie.js` e `desenho.js`, 4.58.8) e `js/tiro/inimigos/` (5 arquivos, 4.58.9). O `tests/21-estilos-de-carro.test.js` (1433 linhas) virou 10 arquivos `tests/21-*.test.js` por assunto, com os mesmos 72 testes (4.58.10). `js/defesa/torres-desenho/` (7 arquivos, 4.58.11) e `js/audio/motor/` (3 arquivos, 4.58.12). Os testes que procuram texto em código dividido usam `tests/helpers/ler-pasta.js`, e os testes ganharam um lote próprio no plano de envio ao GitHub.

**Botões organizados (desde a 4.46.4):** na escolha de jogos, o botão **Opções** agora fica sempre no canto de cima (antes ia para o fim da lista e sumia no celular deitado). Os painéis do tiro, do labirinto e da defesa ganharam **Som** e **Tela cheia** direto, sem precisar abrir Opções, e no celular deitado ficam em duas colunas, com o **Sair** sempre à vista. A pausa do tiro foi do rodapé (onde atrapalhava o joystick e os botões) para o alto, no meio da tela. Estilos no fim de `css/estilos/menus.css`; o botão rápido de som usa `data-botao-som` (`js/tela-inicial/opcoes.js`).

**Cura visível e mais fraca (desde a 4.46.3):** os robôs que recuperavam vida "do nada" eram curados por um curandeiro ou pelo chefe mestre (e o chefe gélido recompõe o escudo de tempos em tempos). Agora a cura é mais fraca (curandeiro 3% da vida a cada 1,5 s, mestre 2,5%) e quem foi curado mostra um **+ verde** subindo acima do robô; mate o curandeiro primeiro.

**Ataques mais lentos e raros (desde a 4.46.2):** o tanque agora atira a cada 4,2 s causando 18 de dano (era 2,6 s e 28), e o chefe a cada 3,4 s com 26 de dano (era 2,0 s e 42) e alcance 2,4. Uma torre de nível 1 aguenta cerca de 5 a 6 tiros do tanque, o que dá tempo das torres vencerem. Valores no campo `ataque` de `DEFESA_ROBOS` em `js/defesa/dados.js`.

**Equilíbrio dos robôs grandes (desde a 4.46.1):** o tanque (vida 240→170) e o chefe (1400→700) ficaram bem mais fracos, com menos blindagem (tanque 12%, chefe 10%, titã 20%) e prêmio maior (tanque 28, chefe 220) para pagar novas torres. Eles também crescem só metade do que os pequenos por onda e por fase (`defesaVidaDoRobo`), e o multiplicador de vida das fases baixou (1,15 / 1,3 / 1,5 / 1,75) e o das ondas ficou mais suave. Números em `js/defesa/dados.js`. Ajustado por conta, sem jogar partidas inteiras: se ainda estiver difícil ou fácil, é só mexer nesses valores.

**Robôs com aparência de aço (desde a 4.46.0):** só visual. As pernas dos robôs viraram pernas de aço articuladas (coxa, canela, pistão hidráulico, juntas parafusadas) terminando em **pinças** que abrem ao levantar o pé e fecham ao pisar. O tanque e o chefe ganharam garras grandes na frente, os voadores ganharam trem de pouso com pinças, e os corpos têm aro chanfrado, emenda do casco e rebites. Código em `js/defesa/robos-desenho.js` (`defesaPerna`, `defesaPinca`, `defesaOval`).

**Robôs grandes atacam as torres (desde a 4.45.0):** a partir da fase 2, o tanque e o chefe **param** quando há uma torre ao alcance e atiram nela de tempos em tempos, até a torre explodir ou o robô ser destruído (a mira vermelha tracejada mostra o tiro carregando). As torres agora têm integridade (100 no nível 1, +40 por nível), com barra de vida, fumaça e fogo quando estão quase caindo, e se consertam sozinhas ao vencer cada onda. Desde a 4.45.1, enquanto um robô grande segura o ataque chegam **reforços** (batedores e soldados, até 14 por onda) e a base paga **2 de sucata por segundo**, para sobrar dinheiro para novas torres (`reforcoIntervalo`, `reforcoMax` e `sucataPorSegundo` em `DEFESA_ATAQUE`). Na fase 1 nada muda. Números em `DEFESA_ATAQUE` e no campo `ataque` de `DEFESA_ROBOS` (`js/defesa/dados.js`); lógica em `js/defesa/especiais.js`.

**Robôs melhorados na defesa (desde a 4.44.0):** cinco robôs novos: **escudeiro** (escudo de energia que absorve dano primeiro), **curandeiro** (cura os robôs em volta), **fantasma** (some e reaparece, sem ser mirado enquanto invisível), **divisor** (solta dois filhotes ao morrer) e o **filhote**. Os atuais ganharam habilidades: tanque e chefe com blindagem, zangão que desvia de tiros, soldado que corre mais quando ferido. Cada fase tem um **chefe diferente** (Colosso desliga torres com pulso EMP, Invocador chama batedores, Gélido recompõe o escudo, Titã ignora lentidão e tem blindagem forte, Mestre combina EMP e cura); a partir da onda 10 vêm dois chefes. As ondas têm temas (blindada, especial, mista e enxame). Visual mais detalhado: antenas, listras, mochila, placas, fumaça, escudo, clarão ao ser atingido, faíscas quando ferido e destroços ao explodir. Números em `DEFESA_ROBOS`, `DEFESA_CHEFES` e `defesaMontarOnda` (`js/defesa/dados.js`); poderes em `js/defesa/especiais.js`.

**Mais torres e evolução na defesa (desde a 4.43.0):** quatro torres novas, 9 no total: **laser** (feixe contínuo que esquenta no mesmo alvo), **tesla** (raio em cadeia), **lança-chamas** (queima em cone) e **apoio** (aura que reforça as torres vizinhas). Toda torre ganha uma **habilidade no nível 2** (crítico, rajada, congelar, etc.) e, no nível 3, o jogador **escolhe entre dois ramos** (A ou B; teclas J e K, ou os botões da barra). Os ramos incluem minas no caminho (apoio Minador), veneno que deixa o robô frágil, ricochete, execução e mais. Ao tocar numa torre, a barra mostra dano, alcance, cadência e a habilidade. Visual das torres mais detalhado (placa no chão, luzes de nível, antena, faíscas, emblema do ramo, brilho ao melhorar). Números em `DEFESA_TORRES` e `DEFESA_HABILIDADES` (`js/defesa/dados.js`); comportamento em `js/defesa/especiais.js`.

**Visão inclinada na defesa (desde a 4.42.0):** o jogo de torres agora é visto "de frente", em câmera 3/4: o chão fica inclinado e torres e robôs são desenhados em pé, com sombra no chão, para enxergar melhor cada um. Os robôs andam com as pernas, os voadores flutuam e os mais fortes têm mais partes. Ao tocar numa torre, vale o desenho dela (não só a célula do chão). O ajuste fica em `DEFESA_VISTA` (`js/defesa/vista.js`; `inclinacao` 1 = vista de cima; em telas altas, como celular em pé, ela sobe sozinha desde a 4.42.1 para o mapa não ficar achatado). Arquivos: `vista.js`, `torres-desenho.js`, `robos-desenho.js`.

**Pulo no labirinto (desde a 4.41.0):** tecla **V** (ou botão PULAR no celular) pula. Dá para passar por cima de móveis baixos (caixote, cadeiras, estante tombada) e até pisar em cima deles; mesa, barril, armário e cama são altos demais. A câmera sobe junto (mais devagar, para não passar da altura da parede). Aterrissar faz barulho, que a criatura pode ouvir. Valores em `LAB.pulo` (`js/labirinto/dados.js`); a altura da câmera (`olho`) passa por `motor.js` e `moveis/desenho.js`.

**Foco em grandes (desde a 4.26.0):** na barra da torre selecionada, o botão FOCO EM GRANDES custa 80 de sucata (uma vez por torre, vale também depois de melhorar, e entra no valor de venda). Ligado, a torre mira primeiro os robôs grandes (tanque e chefe) e, se não houver nenhum no alcance, atira nos pequenos; depois de comprado, liga e desliga de graça (tecla G). A torre com foco ligado ganha uma mira vermelha em volta.

**Tiro mais nítido (desde a 4.27.0):** o 3D do jogo de tiro agora acompanha o tamanho real da tela (com o pixel do aparelho, até 720 de altura, antes eram 340 fixos). Paredes em telas largas usam colunas de 2 px para manter o desempenho, e há bruma no horizonte e vinheta nos cantos para dar profundidade. Se o aparelho engasgar, a resolução cai sozinha (até metade) e volta quando houver folga.

**Analógico fixo no tiro (desde a 4.27.1):** no celular, o analógico de andar agora fica sempre no mesmo lugar (canto esquerdo, acima do painel de vida), em vez de aparecer onde o dedo toca. Tocar nele anda; tocar e arrastar em qualquer outro ponto da tela gira a câmera, então os dois dedos não se atrapalham mais.

**Mochila de kits (desde a 4.28.0):** no tiro, quando você pega um kit de vida com a vida cheia, ele vai para a mochila (cabem 3, mostrados abaixo do placar) em vez de ficar no chão. Com a vida baixa, o kit cura na hora, como antes. Para usar um guardado, aperte H (ou o botão KIT no celular) quando a vida estiver abaixo do máximo: cura 25 e gasta um kit. Com a mochila cheia, o kit fica no chão.

**Mochila com itens (desde a 4.29.0):** a mochila do tiro agora guarda 5 tipos de item, soltos pelos inimigos: kit de vida (3), granada (4), bomba (2), faca de arremesso (6) e granada atordoante (3). Clique no ícone da mochila (ou tecla T) para abrir as opções; o jogo pausa e, ao escolher uma opção, o item é usado. Teclas diretas: H kit, G granada, B bomba, V faca, N atordoante. A granada é lançada em arco (mais longe se você olha para cima), quica e explode; a bomba é plantada à frente e explode depois de 3 segundos com raio maior; a faca voa reta e acerta o primeiro inimigo; o atordoante deixa os inimigos do raio parados por 4 segundos e ofusca você se estiver perto. Granada e bomba também ferem você se estiver no raio (metade do dano).

**Defesa sem encolher (desde a 4.29.1):** ao selecionar uma torre (melhorar, foco em grandes, vender), o mapa não encolhe mais nem fica achatado. O desenho se refaz sozinho sempre que o tamanho do campo mudar. **Desde a 4.29.2** a barra da torre flutua sobre o mapa (embaixo, ou em cima se a torre estiver na metade de baixo), sem reservar espaço nem deixar faixa preta.

**Opções em todos os jogos (desde a 4.30.0):** o botão OPÇÕES agora existe também na tela de escolha dos jogos e nos painéis iniciais/de pausa do tiro e da defesa. Fora da corrida a tela de opções mostra só o que vale para todos (som, tela cheia e idioma); partículas, modo de controle e unidades continuam só nas opções da corrida. O som desligado vale para os três jogos.
