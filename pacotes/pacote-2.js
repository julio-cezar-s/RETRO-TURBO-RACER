//@@ARQUIVO js/sistemas/odometro.js
/* =====================================================
   RETRO TURBO RACER — HODÔMETRO
   Calcula a distância percorrida em quilômetros.
===================================================== */

let distanciaPercorridaKm = 0;
let odometroUltimoTimestamp = null;

// Reinicia a distância no início de uma corrida.
function resetarOdometro() {
  distanciaPercorridaKm = 0;
  odometroUltimoTimestamp = null;

  atualizarExibicaoOdometro();
}

// Atualiza a distância usando a velocidade em km/h.
function atualizarOdometro(timestamp, velocidadeKmh) {
  if (!Number.isFinite(timestamp)) return;

  if (odometroUltimoTimestamp === null) {
    odometroUltimoTimestamp = timestamp;
    atualizarExibicaoOdometro();
    return;
  }

  let deltaSegundos = (timestamp - odometroUltimoTimestamp) / 1000;

  odometroUltimoTimestamp = timestamp;

  // Evita saltos grandes quando a aba fica inativa.
  deltaSegundos = Math.max(0, Math.min(deltaSegundos, 0.25));

  const velocidade = Math.max(0, velocidadeKmh);

  distanciaPercorridaKm += (velocidade * deltaSegundos) / 3600;

  atualizarExibicaoOdometro();
}

// Atualiza o valor mostrado no HUD.
function atualizarExibicaoOdometro() {
  const elemento = document.getElementById("distanceometer");

  if (!elemento) return;

  // A distância é guardada em km; a unidade segue a escolha do jogador e o separador decimal, o idioma
  elemento.textContent = formatarDistancia(distanciaPercorridaKm);
}

// Retorna a distância atual.
function obterDistanciaPercorrida() {
  return distanciaPercorridaKm;
}
//@@ARQUIVO js/sistemas/forca-lateral.js
/* js/sistemas/forca-lateral.js
   Força centrífuga: em curva, o carro tende a ser empurrado para fora.
   O jogador precisa corrigir com o volante, e quanto mais rápido o carro,
   mais forte o empurrão (limitado para continuar justo no turbo).
*/

const FORCA_LATERAL = {
  fator: 0.085,         // intensidade geral do empurrão
  velocidadeMax: 9,    // acima disso a força não cresce mais
};

// Quanto a pista curva exatamente sob o carro (+ direita, - esquerda)
function curvaturaSobOJogador() {
  return curvaturaEm(gameState.worldDistance + PLAYER_Z);
}

function aplicarForcaLateral(dt) {
  const velocidade = Math.min(gameState.gameSpeed, FORCA_LATERAL.velocidadeMax);

  // Curva para a direita empurra o carro para a esquerda (e vice-versa)
  player.worldX -= curvaturaSobOJogador() * velocidade * FORCA_LATERAL.fator * dt;
}
//@@ARQUIVO js/sistemas/derrapagem.js
/* js/sistemas/derrapagem.js
   Derrapagem ao passar numa mancha de óleo: por um instante o carro
   perde boa parte do controle, fica de lado (guinada) e é puxado para um dos lados.
   Duas manchas seguidas (a segunda dentro da janela de tempo da primeira) e o carro RODA:
   dá uma volta completa, com controle quase nulo e perdendo velocidade (4.7.0).
*/

const DERRAPAGEM = {
  duracao: 70,         // quadros
  empurrao: 0.011,     // deslocamento lateral por quadro (unidades de mundo)
  controle: 0.4,       // fração do controle que sobra durante a derrapagem
  angulo: 0.62,        // quanto o carro fica de lado na derrapagem (radianos, ~35°)
  janelaSeguida: 300,  // quadros: óleo de novo dentro desse tempo = o carro roda
  giroDuracao: 105,    // quadros que dura o giro completo
  giroControle: 0.12,  // controle que sobra enquanto roda
  giroEmpurrao: 0.017, // empurrão lateral durante o giro
  giroVelocidade: 0.82, // a velocidade base cai a 82% ao começar a rodar
};

function iniciarDerrapagem() {
  if (typeof quebrarSequencia === "function") quebrarSequencia();
  if (typeof penalizarCombo === "function") penalizarCombo("derrapagem");

  // Pneus melhores (oficina, 4.5.0) seguram mais: a derrapagem dura menos
  const aderencia = typeof efeitoDeUpgrade === "function" ? efeitoDeUpgrade("aderencia") : 1;

  // Segunda mancha seguida: o carro roda de vez
  const roda = player.oleoRecente > 0;

  player.rodando = roda;
  player.derrapagemTotal = (roda ? DERRAPAGEM.giroDuracao : DERRAPAGEM.duracao) * aderencia;
  player.derrapagem = player.derrapagemTotal;
  player.oleoRecente = DERRAPAGEM.janelaSeguida;

  if (roda && typeof gameState !== "undefined") {
    gameState.baseSpeed = Math.max(gameState.baseSpeed * DERRAPAGEM.giroVelocidade, 3);
  }

  // Escorrega para o lado em que há mais espaço (ou sorteia no centro)
  player.derrapagemDir = player.worldX > 0.4 ? -1
    : player.worldX < -0.4 ? 1
      : (Math.random() < 0.5 ? -1 : 1);

  // Sem som de freada na poça de óleo (3.9.0): a derrapagem é só visual
}

// Chamado a cada quadro. Devolve o fator de controle do jogador (0 a 1).
function atualizarDerrapagem(dt) {
  if (player.oleoRecente > 0) player.oleoRecente -= dt;

  if (player.derrapagem <= 0) {
    player.guinada = 0;
    player.rodando = false;
    return 1;
  }

  player.derrapagem -= dt;

  const total = player.derrapagemTotal || DERRAPAGEM.duracao;
  const t = Math.max(0, player.derrapagem / total);   // 1 no começo, 0 no fim
  const p = 1 - t;                                    // progresso, 0 a 1

  if (player.rodando) {
    // Roda uma volta inteira (começa e termina devagar), sem controle
    const suave = p * p * (3 - 2 * p);

    player.guinada = player.derrapagemDir * Math.PI * 2 * suave;
    player.worldX += player.derrapagemDir * DERRAPAGEM.giroEmpurrao * (0.35 + 0.65 * t) * dt;
    player.steer = 0;

    emitirFumacaDeDerrapagem();
    emitirFumacaDeDerrapagem();

    if (player.derrapagem <= 0) player.guinada = 0;

    return DERRAPAGEM.giroControle + (1 - DERRAPAGEM.giroControle) * p * p;
  }

  // Empurrão forte no começo, desvanece até o fim
  player.worldX += player.derrapagemDir * DERRAPAGEM.empurrao * t * dt;

  // Fica de lado rápido, balança e volta a endireitar no fim
  const entrada = Math.min(1, p * 6);

  player.guinada = player.derrapagemDir * DERRAPAGEM.angulo * entrada * Math.sqrt(t) *
    (0.85 + 0.15 * Math.sin(player.derrapagem * 0.5));

  if (player.derrapagem <= 0) player.guinada = 0;

  // Carro "rabeia": inclinação exagerada oscilando
  player.steer = player.derrapagemDir * Math.sin(player.derrapagem * 0.35) * 1.5 * t;

  emitirFumacaDeDerrapagem();

  return DERRAPAGEM.controle + (1 - DERRAPAGEM.controle) * (1 - t);
}

function emitirFumacaDeDerrapagem() {
  const caixa = obterCaixaDoJogador();

  [0.2, 0.8].forEach((lado) => {
    const vida = 22 + Math.random() * 10;

    criarParticula({
      x: caixa.x + caixa.w * lado,
      y: caixa.y + caixa.h * 0.9,
      vx: (Math.random() - 0.5) * 0.8,
      vy: -0.15 - Math.random() * 0.3,
      vida, vidaMax: vida,
      tamanho: 2.5,
      cresce: 0.28,
      cor: "#cfd2d8",
      tipo: "fumaca",
    });
  });
}
//@@ARQUIVO js/sistemas/pontos.js
/* js/sistemas/pontos.js
   Ponto de entrada ÚNICO para ganhar pontos. Pontuação com o tempo, bônus
   de desvio (combo/) e quase-colisões (quase-colisao/) passam por aqui, e
   por isso bônus globais — como o "PONTOS x2" dos power-ups — valem para
   todas as fontes sem cada sistema precisar saber deles.

   Devolve quanto foi ganho de fato (já com os bônus).
*/

function adicionarPontos(valor) {
  const bonus = typeof multiplicadorDePontosDosPowerUps === "function"
    ? multiplicadorDePontosDosPowerUps()
    : 1;

  const ganho = valor * bonus;

  gameState.score += ganho;

  // Carros são prêmios por pontuação (carros/desbloqueio.js)
  if (typeof verificarDesbloqueioDeCarro === "function") verificarDesbloqueioDeCarro(gameState.score);

  return ganho;
}
//@@ARQUIVO js/entities.js
// js/entities.js
// Retro Turbo Racer — dados e sistemas auxiliares: listas de entidades,
// opções de partículas e o sistema de partículas.

// =====================================================
// ELEMENTOS DO JOGO
// =====================================================

const obstacles = [];
const particles = [];

const MAX_PARTICULAS = 240;

// =====================================================
// OPÇÃO DE PARTÍCULAS (com cache)
// =====================================================

let cacheParticulas = { valor: true, lidoEm: -9999 };

function particulasAtivadas() {
  const agora = performance.now();

  if (agora - cacheParticulas.lidoEm > 400) {
    let valor = true;

    try {
      const opcoes = JSON.parse(localStorage.getItem("retroTurboOptions"));
      valor = opcoes?.particles !== false;
    } catch {
      valor = true;
    }

    cacheParticulas = { valor, lidoEm: agora };
  }

  return cacheParticulas.valor;
}

// Chamado pelas opções após salvar, para refletir a mudança na hora
function invalidarCacheOpcoes() {
  cacheParticulas.lidoEm = -9999;
}

// =====================================================
// CRIAÇÃO DE PARTÍCULAS
// =====================================================

function criarParticula(dados) {
  if (!particulasAtivadas()) return;
  if (particles.length >= MAX_PARTICULAS) particles.shift();

  particles.push({
    x: 0, y: 0, vx: 0, vy: 0,
    vida: 1, vidaMax: 1,
    tamanho: 2, cresce: 0,
    cor: "#00e5ff", tipo: "chama", gravidade: 0,
    ...dados,
  });
}

// Compatibilidade com a assinatura antiga: chama de turbo
function addParticle(x, y, color = "#00e5ff") {
  emitirChamaTurbo(x, y, color);
}

function emitirChamaTurbo(x, y, cor = "#00e5ff") {
  const vida = 14 + Math.random() * 8;

  criarParticula({
    x: x + (Math.random() - 0.5) * 3,
    y,
    vx: (Math.random() - 0.5) * 0.8,
    vy: 1.6 + Math.random() * 1.8,
    vida, vidaMax: vida,
    tamanho: 2 + Math.random() * 2.2,
    cresce: 0.22,
    cor,
    tipo: "chama",
  });

  // núcleo quente
  criarParticula({
    x, y,
    vx: (Math.random() - 0.5) * 0.4,
    vy: 1.2 + Math.random() * 1.2,
    vida: vida * 0.6, vidaMax: vida * 0.6,
    tamanho: 1.4 + Math.random(),
    cresce: 0.1,
    cor: "#fff3c2",
    tipo: "chama",
  });
}

function emitirExplosao(x, y) {
  for (let i = 0; i < 46; i++) {
    const ang = Math.random() * Math.PI * 2;
    const vel = 1 + Math.random() * 5;
    const vida = 22 + Math.random() * 26;

    criarParticula({
      x, y,
      vx: Math.cos(ang) * vel,
      vy: Math.sin(ang) * vel * 0.8 - 1,
      vida, vidaMax: vida,
      tamanho: 1 + Math.random() * 2.2,
      cresce: -0.02,
      cor: i % 3 === 0 ? "#fff1a8" : i % 3 === 1 ? "#ff9a2e" : "#ff4a2a",
      tipo: "fagulha",
      gravidade: 0.12,
    });
  }

  for (let i = 0; i < 18; i++) {
    const vida = 40 + Math.random() * 30;

    criarParticula({
      x: x + (Math.random() - 0.5) * 30,
      y: y + (Math.random() - 0.5) * 14,
      vx: (Math.random() - 0.5) * 1.3,
      vy: -0.4 - Math.random() * 1.2,
      vida, vidaMax: vida,
      tamanho: 5 + Math.random() * 7,
      cresce: 0.35,
      cor: "#2a2d34",
      tipo: "fumaca",
    });
  }
}

// =====================================================
// ATUALIZAÇÃO E DESENHO
// =====================================================

function atualizarParticulas(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravidade * dt;
    p.tamanho = Math.max(0.2, p.tamanho + p.cresce * dt);
    p.vida -= dt;

    if (p.vida <= 0 || p.y > GAME_HEIGHT + 20) {
      particles.splice(i, 1);
    }
  }
}

function desenharParticulas() {
  if (particles.length === 0) return;

  ctx.save();

  // Fumaça por baixo, brilho por cima
  ctx.globalCompositeOperation = "source-over";

  particles.forEach((p) => {
    if (p.tipo !== "fumaca") return;

    const t = p.vida / p.vidaMax;
    ctx.globalAlpha = Math.max(0, t) * 0.5;
    ctx.fillStyle = p.cor;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.tamanho, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.globalCompositeOperation = "lighter";

  particles.forEach((p) => {
    if (p.tipo === "fumaca") return;

    const t = Math.max(0, p.vida / p.vidaMax);
    ctx.globalAlpha = t * (p.tipo === "chama" ? 0.85 : 1);
    ctx.fillStyle = p.cor;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.tamanho, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}
//@@ARQUIVO js/input.js
/* =====================================================
   RETRO TURBO RACER — CONTROLES
   Teclado e botão de turbo. A direção por toque fica em controles/direcao-toque.js.
===================================================== */

const input = {
  left: false,
  right: false,
};

// Referência do botão de turbo
const turboBtn = document.getElementById("turboBtn");

// =====================================================
// CONTROLE DO TURBO
// =====================================================

function ativarTurbo() {
  if (typeof gameState === "undefined") return;

  if (gameState.turboEnergy > 0) {
    gameState.isTurboActive = true;
  }
}

function desativarTurbo() {
  if (typeof gameState !== "undefined") {
    gameState.isTurboActive = false;
  }
}

// =====================================================
// TECLADO
// =====================================================

window.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();

  if (["arrowleft", "arrowright", " ", "arrowup", "arrowdown"].includes(key)) {
    e.preventDefault();
  }

  if (key === "arrowleft" || key === "a") {
    input.left = true;
  }

  if (key === "arrowright" || key === "d") {
    input.right = true;
  }

  if (e.code === "Space" && !e.repeat) {
    ativarTurbo();
  }

  // Pausa: P ou Esc (somente com partida em andamento)
  if ((key === "p" || key === "escape") && !e.repeat) {
    if (typeof partidaAtiva === "function" && partidaAtiva()) {
      alternarPausa();
    }
  }
});

window.addEventListener("keyup", (e) => {
  const key = e.key.toLowerCase();

  // Sem isto, no Firefox o Espaço soltava e "clicava" no último botão com foco
  if ([" ", "arrowleft", "arrowright", "arrowup", "arrowdown"].includes(key)) {
    e.preventDefault();
  }

  if (key === "arrowleft" || key === "a") {
    input.left = false;
  }

  if (key === "arrowright" || key === "d") {
    input.right = false;
  }

  if (e.code === "Space") {
    desativarTurbo();
  }
});

// =====================================================
// PERDA DE FOCO DA JANELA
// =====================================================

window.addEventListener("blur", () => {
  input.left = false;
  input.right = false;
  desativarTurbo();
});

// =====================================================
// BOTÃO DE TURBO
// =====================================================

if (turboBtn) {
  turboBtn.style.touchAction = "none";

  turboBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();

    if (e.button !== undefined && e.button !== 0) return;

    ativarTurbo();

    if (turboBtn.setPointerCapture) {
      turboBtn.setPointerCapture(e.pointerId);
    }
  });

  const soltarTurbo = (e) => {
    e.preventDefault();
    desativarTurbo();
  };

  turboBtn.addEventListener("pointerup", soltarTurbo);
  turboBtn.addEventListener("pointercancel", soltarTurbo);

  turboBtn.addEventListener("lostpointercapture", () => {
    desativarTurbo();
  });
}

console.log("Controles do jogo carregados.");
//@@ARQUIVO js/controles/modo-de-controle.js
/* js/controles/modo-de-controle.js
   COMO O TOQUE DIRIGE: o jogador escolhe em Opções (e a escolha fica salva neste aparelho):
     - "tela"   → a tela toda é dividida ao meio, sem nada desenhado (o jeito de sempre)
     - "lado"   → o controle invisível fica só em UM lado da tela (esquerdo ou direito);
                  dentro dele, a parte esquerda vira para a esquerda e a direita, para a direita
     - "botoes" → dois botões visíveis (◀ ▶) num canto planejado, acima dos medidores,
                  do lado escolhido (não encosta no turbo nem no velocímetro)
   Este módulo só decide ONDE o toque vale e mostra/esconde os botões: quem escreve em
   input.left / input.right continua sendo js/controles/direcao-toque.js. Física, velocidade e
   sensibilidade da direção não mudam.
*/

const MODOS_DE_CONTROLE = ["tela", "lado", "botoes"];
const LADOS_DE_CONTROLE = ["esquerdo", "direito"];
const CHAVE_DO_CONTROLE = "retroTurboControle";

const controleToque = {
  modo: "tela",
  lado: "direito",   // o polegar direito é o mais comum; o turbo também fica à direita, mas acima
};

// ----- Guardar e ler (tolerante a armazenamento bloqueado ou com lixo) -----

function lerControleSalvo() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_DO_CONTROLE) || "{}");

    if (salvo && MODOS_DE_CONTROLE.includes(salvo.modo)) controleToque.modo = salvo.modo;
    if (salvo && LADOS_DE_CONTROLE.includes(salvo.lado)) controleToque.lado = salvo.lado;
  } catch (erro) {
    // Sem armazenamento: vale o padrão (tela toda)
  }
}

function salvarControle() {
  try {
    localStorage.setItem(CHAVE_DO_CONTROLE, JSON.stringify({ modo: controleToque.modo, lado: controleToque.lado }));
  } catch (erro) {
    // Navegação privada: a escolha vale só nesta sessão
  }
}

function modoDeControleAtual() {
  return controleToque.modo;
}

// ----- Zonas -----

// area: { inicio, largura } da tela do jogo. Devolve "esquerda", "direita" ou null (toque fora da zona).
function zonaDoToqueNoModo(x, area) {
  const meio = area.inicio + area.largura / 2;

  if (controleToque.modo === "tela") return x < meio ? "esquerda" : "direita";

  // Só botões: o resto da tela não dirige
  if (controleToque.modo === "botoes") return null;

  // Um lado: o toque só vale dentro da metade escolhida, que se divide de novo ao meio
  const esquerdo = controleToque.lado === "esquerdo";
  const inicio = esquerdo ? area.inicio : meio;
  const fim = esquerdo ? meio : area.inicio + area.largura;

  if (x < inicio || x >= fim) return null;

  return x < (inicio + fim) / 2 ? "esquerda" : "direita";
}

// ----- Botões visíveis e tela de opções -----

function textoDoModo() {
  if (controleToque.modo === "lado") return traduzir("opcoes.controleLado");
  if (controleToque.modo === "botoes") return traduzir("opcoes.controleBotoes");

  return traduzir("opcoes.controleTela");
}

function textoDoLado() {
  return traduzir(controleToque.lado === "esquerdo" ? "opcoes.ladoEsquerdo" : "opcoes.ladoDireito");
}

// Escreve o modo e o lado no container (o CSS mostra os botões e os posiciona) e atualiza os rótulos
function aplicarControleNaTela() {
  const container = document.getElementById("game-container");

  if (container) {
    container.setAttribute("data-controle", controleToque.modo);
    container.setAttribute("data-lado", controleToque.lado);
  }

  const botaoModo = document.getElementById("optionsControleBtn");
  const botaoLado = document.getElementById("optionsLadoBtn");

  if (botaoModo) botaoModo.textContent = textoDoModo();

  if (botaoLado) {
    botaoLado.textContent = textoDoLado();
    botaoLado.classList.toggle("hidden", controleToque.modo === "tela");   // sem lado a escolher
  }
}

function definirControle(modo, lado) {
  if (MODOS_DE_CONTROLE.includes(modo)) controleToque.modo = modo;
  if (LADOS_DE_CONTROLE.includes(lado)) controleToque.lado = lado;

  // Trocar de modo solta qualquer dedo que estivesse dirigindo
  if (typeof cancelarDirecaoPorToque === "function") cancelarDirecaoPorToque();

  salvarControle();
  aplicarControleNaTela();
}

function alternarModoDeControle() {
  const proximo = MODOS_DE_CONTROLE[(MODOS_DE_CONTROLE.indexOf(controleToque.modo) + 1) % MODOS_DE_CONTROLE.length];

  definirControle(proximo);
}

function alternarLadoDeControle() {
  definirControle(undefined, controleToque.lado === "esquerdo" ? "direito" : "esquerdo");
}

// Um botão visível pressionado vale como um dedo na zona dele; soltar é feito por direcao-toque.js
// (pointerup/touchend na janela, com o mesmo id), e pausa, fim de jogo e perda de foco também soltam.
function ligarBotaoDeDirecao(botao, zona) {
  if (!botao) return;

  const comecar = (id) => {
    if (typeof direcaoPorToqueDisponivel !== "function" || !direcaoPorToqueDisponivel()) return;

    direcaoToque.ativos.set(id, zona);
    aplicarDirecaoPorToque();
  };

  if (typeof window.PointerEvent !== "undefined") {
    botao.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      comecar(`p${e.pointerId}`);
    });
  } else {
    botao.addEventListener("touchstart", (e) => {
      e.preventDefault();
      Array.from(e.changedTouches || []).forEach((t) => comecar(`t${t.identifier}`));
    }, { passive: false });
  }

  botao.addEventListener("contextmenu", (e) => e.preventDefault());
}

// Chamado por inicio/pronto.js quando todos os scripts já carregaram
function iniciarControle() {
  lerControleSalvo();

  ligarBotaoDeDirecao(document.getElementById("botaoEsquerda"), "esquerda");
  ligarBotaoDeDirecao(document.getElementById("botaoDireita"), "direita");

  const botaoModo = document.getElementById("optionsControleBtn");
  const botaoLado = document.getElementById("optionsLadoBtn");

  if (botaoModo) botaoModo.addEventListener("click", alternarModoDeControle);
  if (botaoLado) botaoLado.addEventListener("click", alternarLadoDeControle);

  aplicarControleNaTela();

  // Trocar o idioma refaz os textos (a escolha fica)
  aoMudarIdioma(aplicarControleNaTela);
}
//@@ARQUIVO js/controles/direcao-toque.js
/* js/controles/direcao-toque.js
   DIREÇÃO POR TOQUE: a área do jogo é dividida ao meio, sem nada desenhado na tela.
     - dedo parado na metade esquerda  → o carro vira para a esquerda
     - dedo parado na metade direita   → o carro vira para a direita
     - dedo levantado                  → a direção para na hora
   Arrastar o dedo de uma metade para a outra troca a direção sem levantá-lo.
   Vários dedos ao mesmo tempo funcionam (dois lados juntos se anulam, como no teclado).

   Este módulo só escreve em input.left / input.right (os mesmos usados pelo teclado):
   a física, a velocidade e a sensibilidade da direção não mudam. O botão de turbo e os
   demais botões continuam recebendo os próprios toques: toque em botão não dirige.

   Os comandos são cancelados ao pausar, reiniciar, sair, bater (fim de jogo), perder o
   foco ou esconder a página — veja cancelarDirecaoPorToque().
   Usa Pointer Events; sem eles, cai para Touch Events. O mouse não dirige (o computador
   continua com o teclado).
*/

const direcaoToque = {
  ativos: new Map(),      // id do dedo → "esquerda" | "direita" | null (dedo fora da zona de controle)
  esquerda: false,        // o que o toque está mandando agora (para não apagar o que é do teclado)
  direita: false,
};

// ----- Zonas -----

// Faixa horizontal da área do jogo (o container cobre a tela toda)
function areaHorizontalDoJogo() {
  const container = document.getElementById("game-container");
  const caixa = container && container.getBoundingClientRect ? container.getBoundingClientRect() : null;

  if (caixa && caixa.width > 0) return { inicio: caixa.left, largura: caixa.width };

  return { inicio: 0, largura: window.innerWidth || 0 };
}

// Metade esquerda vira para a esquerda; do meio em diante, para a direita.
// O modo de controle escolhido em Opções (modo-de-controle.js) pode restringir isso a um lado
// da tela ou desligar o toque invisível (botões): nesses casos devolve null fora da zona.
function zonaDoToque(x) {
  const area = areaHorizontalDoJogo();

  if (typeof zonaDoToqueNoModo === "function") return zonaDoToqueNoModo(x, area);

  return x < area.inicio + area.largura / 2 ? "esquerda" : "direita";
}

// Só dirige com a partida rodando: não pausada, não encerrada e sem menu aberto
function direcaoPorToqueDisponivel() {
  if (typeof partidaAtiva !== "function" || typeof gameState === "undefined") return false;

  return partidaAtiva() && !gameState.isPaused && !gameState.isGameOver;
}

// Botões (turbo, pausa, tela cheia) e menus têm o próprio toque
function alvoTemToqueProprio(alvo) {
  return !!(alvo && alvo.closest && alvo.closest("button, .screen, .modal"));
}

// ----- Estado -----

// Junta todos os dedos e escreve em input só quando algo do toque mudou
function aplicarDirecaoPorToque() {
  const zonas = Array.from(direcaoToque.ativos.values());
  const esquerda = zonas.includes("esquerda");
  const direita = zonas.includes("direita");

  if (esquerda !== direcaoToque.esquerda) {
    direcaoToque.esquerda = esquerda;
    input.left = esquerda;
  }

  if (direita !== direcaoToque.direita) {
    direcaoToque.direita = direita;
    input.right = direita;
  }
}

// Novo dedo. Devolve true se ele passou a dirigir (para o chamador bloquear rolagem e zoom).
function iniciarToqueDeDirecao(id, x, alvo) {
  if (!direcaoPorToqueDisponivel() || alvoTemToqueProprio(alvo)) return false;

  const zona = zonaDoToque(x);

  if (!zona) return false;    // fora da zona de controle: toque comum, não dirige

  direcaoToque.ativos.set(id, zona);
  aplicarDirecaoPorToque();

  return true;
}

// Dedo que andou: pode ter trocado de metade
function moverToqueDeDirecao(id, x) {
  if (!direcaoToque.ativos.has(id)) return false;

  // Se a partida parou (pausa, fim de jogo) enquanto o dedo estava na tela, solta tudo
  if (!direcaoPorToqueDisponivel()) {
    cancelarDirecaoPorToque();
    return false;
  }

  const zona = zonaDoToque(x);

  if (zona) {
    direcaoToque.ativos.set(id, zona);
  } else if (typeof modoDeControleAtual === "function" && modoDeControleAtual() === "lado") {
    direcaoToque.ativos.set(id, null);   // saiu da zona de controle: a direção para (e volta se ele voltar)
  } else {
    return false;                     // botões: o dedo segue mandando o que o botão mandou
  }

  aplicarDirecaoPorToque();

  return true;
}

// Dedo levantado (ou toque cancelado pelo sistema): sempre solta, em qualquer estado do jogo
function soltarToqueDeDirecao(id) {
  if (!direcaoToque.ativos.delete(id)) return false;

  aplicarDirecaoPorToque();

  return true;
}

// Solta todos os dedos e para a direção. Chamado ao pausar, reiniciar, sair, bater,
// perder o foco e esconder a página.
function cancelarDirecaoPorToque() {
  direcaoToque.ativos.clear();
  aplicarDirecaoPorToque();
}

// ----- Ligação com os eventos do navegador -----

function ligarPointerEvents(container) {
  const ehToque = (e) => e.pointerType !== "mouse";
  const idDe = (e) => `p${e.pointerId}`;

  container.addEventListener("pointerdown", (e) => {
    if (!ehToque(e)) return;

    if (iniciarToqueDeDirecao(idDe(e), e.clientX, e.target)) e.preventDefault();
  });

  container.addEventListener("pointermove", (e) => {
    if (!ehToque(e)) return;

    if (moverToqueDeDirecao(idDe(e), e.clientX)) e.preventDefault();
  });

  // Na janela e na fase de captura: levantar o dedo fora do canvas (ou fora da página) também solta
  const soltar = (e) => { soltarToqueDeDirecao(idDe(e)); };

  window.addEventListener("pointerup", soltar, true);
  window.addEventListener("pointercancel", soltar, true);
}

function ligarTouchEvents(container) {
  const cadaToque = (e, funcao) => {
    Array.from(e.changedTouches || []).forEach((t) => funcao(`t${t.identifier}`, t));
  };

  container.addEventListener("touchstart", (e) => {
    let dirigiu = false;

    cadaToque(e, (id, t) => { dirigiu = iniciarToqueDeDirecao(id, t.clientX, t.target) || dirigiu; });
    if (dirigiu) e.preventDefault();
  }, { passive: false });

  container.addEventListener("touchmove", (e) => {
    let dirigiu = false;

    cadaToque(e, (id, t) => { dirigiu = moverToqueDeDirecao(id, t.clientX) || dirigiu; });
    if (dirigiu) e.preventDefault();      // sem rolagem durante a corrida
  }, { passive: false });

  const soltar = (e) => { cadaToque(e, (id) => soltarToqueDeDirecao(id)); };

  window.addEventListener("touchend", soltar, true);
  window.addEventListener("touchcancel", soltar, true);
}

// Liga tudo. modo: "pointer" ou "toque" (Touch Events, quando não há Pointer Events)
function ligarDirecaoPorToque(modo) {
  const container = document.getElementById("game-container");

  if (!container) return;

  if (modo === "pointer") ligarPointerEvents(container);
  else ligarTouchEvents(container);

  // Pressão longa não abre menu de contexto, e o gesto de pinça do Safari não dá zoom na corrida
  container.addEventListener("contextmenu", (e) => {
    if (direcaoToque.ativos.size > 0 || direcaoPorToqueDisponivel()) e.preventDefault();
  });

  ["gesturestart", "gesturechange"].forEach((nome) => {
    container.addEventListener(nome, (e) => {
      if (direcaoPorToqueDisponivel()) e.preventDefault();
    });
  });

  // Perda de foco: nenhum dedo fica "preso" dirigindo
  window.addEventListener("blur", cancelarDirecaoPorToque);
  window.addEventListener("pagehide", cancelarDirecaoPorToque);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelarDirecaoPorToque();
  });
}

ligarDirecaoPorToque(typeof window.PointerEvent !== "undefined" ? "pointer" : "toque");
//@@ARQUIVO js/missoes/parametros.js
// js/missoes/parametros.js
// MISSÕES DIÁRIAS (4.3.0): só os números. Todo dia o jogo sorteia 3 missões deste conjunto
// (uma fácil, uma média, uma difícil), sempre as mesmas para o mesmo dia.
//
// Cada missão olha um contador que o jogo já mantém; nada aqui mexe na física, na pontuação
// nem nos power-ups.
//
//   porPartida: true  → vale o melhor valor de UMA partida (pontos, nível, combo)
//   porPartida: false → soma as partidas do dia (desvios, power-ups, quase-colisões, tempo, partidas)
//   rotulo: chave do texto da missão (js/idiomas/textos); {n} = a meta
//   metas: [fácil, média, difícil]
//   escala: divisor só para mostrar o progresso (tempo é guardado em segundos e mostrado em minutos)

const MISSOES = {
  quantidade: 3,

  tipos: {
    pontos:   { rotulo: "missoes.pontos", porPartida: true,  escala: 1,  metas: [1000, 2500, 5000] },
    nivel:    { rotulo: "missoes.nivel", porPartida: true,  escala: 1,  metas: [3, 5, 7] },
    combo:    { rotulo: "missoes.combo", porPartida: true,  escala: 1,  metas: [2, 3, 5] },
    desvios:  { rotulo: "missoes.desvios", porPartida: false, escala: 1,  metas: [25, 60, 120] },
    powerups: { rotulo: "missoes.powerups", porPartida: false, escala: 1,  metas: [2, 5, 9] },
    quase:    { rotulo: "missoes.quase", porPartida: false, escala: 1,  metas: [5, 15, 30] },
    tempo:    { rotulo: "missoes.tempo", porPartida: false, escala: 60, metas: [120, 300, 600] },     // segundos
    partidas: { rotulo: "missoes.partidas", porPartida: false, escala: 1,  metas: [2, 4, 6] },
  },

  // Estrelas ganhas por missão, conforme a dificuldade (fácil, média, difícil)
  estrelas: [1, 2, 3],

  avisoEmQuadros: 180,        // tempo do aviso na tela (~3 s)
  salvarACadaQuadros: 120,    // com a partida rolando, o progresso é gravado a cada ~2 s
};
//@@ARQUIVO js/missoes/estado.js
// js/missoes/estado.js
// Missões do dia, estrelas e dias seguidos, salvos no navegador (chave retroTurboMissions).
//
// O dia é o do relógio do aparelho. Ao virar o dia as missões são sorteadas de novo (com uma
// semente feita da data: mesmo dia → mesmas missões); estrelas e dias seguidos continuam.
// Dias seguidos = dias consecutivos em que as 3 missões foram cumpridas.

const CHAVE_DAS_MISSOES = "retroTurboMissions";

// "2026-12-05" no relógio local
function chaveDoDia(data = new Date()) {
  const dois = (n) => String(n).padStart(2, "0");
  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`;
}

function chaveDeOntem(data = new Date()) {
  const ontem = new Date(data.getFullYear(), data.getMonth(), data.getDate() - 1);
  return chaveDoDia(ontem);
}

// Sorteio com semente (mulberry32), independente de Math.random
function sorteadorComSemente(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);

  let estado = h >>> 0;

  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function embaralharComSemente(lista, sorteio) {
  const copia = [...lista];

  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(sorteio() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }

  return copia;
}

// As missões de um dia: tipos diferentes, com as dificuldades fácil, média e difícil misturadas
function sortearMissoesDoDia(dia) {
  const sorteio = sorteadorComSemente(`retro-turbo-racer:${dia}`);
  const tipos = embaralharComSemente(Object.keys(MISSOES.tipos), sorteio).slice(0, MISSOES.quantidade);
  const niveis = embaralharComSemente([0, 1, 2], sorteio);

  return tipos
    .map((id, i) => ({
      id,
      nivel: niveis[i],
      meta: MISSOES.tipos[id].metas[niveis[i]],
      estrelas: MISSOES.estrelas[niveis[i]],
      progresso: 0,
      concluida: false,
    }))
    .sort((a, b) => a.nivel - b.nivel);
}

// Estado vivo
const missoes = {
  dia: "",
  lista: [],
  estrelas: 0,
  sequencia: 0,
  ultimoDiaCompleto: null,
};

function missaoValida(m) {
  return m && MISSOES.tipos[m.id] && Number.isFinite(m.meta) && Number.isFinite(m.progresso) && typeof m.concluida === "boolean"
    && [0, 1, 2].includes(m.nivel);
}

function lerMissoesSalvas() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_DAS_MISSOES));

    if (salvo && typeof salvo === "object") {
      missoes.estrelas = Number.isFinite(salvo.estrelas) ? Math.max(0, Math.floor(salvo.estrelas)) : 0;
      missoes.sequencia = Number.isFinite(salvo.sequencia) ? Math.max(0, Math.floor(salvo.sequencia)) : 0;
      missoes.ultimoDiaCompleto = typeof salvo.ultimoDiaCompleto === "string" ? salvo.ultimoDiaCompleto : null;

      if (typeof salvo.dia === "string" && Array.isArray(salvo.lista) && salvo.lista.length === MISSOES.quantidade && salvo.lista.every(missaoValida)) {
        missoes.dia = salvo.dia;
        missoes.lista = salvo.lista;
      }
    }
  } catch (erro) {
    // sem nada salvo (ou armazenamento bloqueado): começa do zero
  }
}

function salvarMissoes() {
  try {
    localStorage.setItem(CHAVE_DAS_MISSOES, JSON.stringify({
      dia: missoes.dia,
      lista: missoes.lista,
      estrelas: missoes.estrelas,
      sequencia: missoes.sequencia,
      ultimoDiaCompleto: missoes.ultimoDiaCompleto,
    }));
  } catch (erro) {
    // sem armazenamento: as missões valem só nesta sessão
  }
}

// Garante as missões do dia de hoje (sorteia se o dia virou). Retorna true se sorteou novas.
function garantirMissoesDeHoje(agora = new Date()) {
  const hoje = chaveDoDia(agora);

  if (missoes.dia === hoje && missoes.lista.length === MISSOES.quantidade) return false;

  missoes.dia = hoje;
  missoes.lista = sortearMissoesDoDia(hoje);
  // Não grava aqui: o sorteio é sempre o mesmo para o mesmo dia; só o progresso precisa ser salvo

  return true;
}

// Dias seguidos que valem hoje: a sequência se perde se ontem não foi completo
function sequenciaAtual(agora = new Date()) {
  const ultimo = missoes.ultimoDiaCompleto;

  return ultimo === chaveDoDia(agora) || ultimo === chaveDeOntem(agora) ? missoes.sequencia : 0;
}

function missoesConcluidas() {
  return missoes.lista.filter((m) => m.concluida).length;
}

lerMissoesSalvas();
garantirMissoesDeHoje();
//@@ARQUIVO js/missoes/progresso.js
// js/missoes/progresso.js
// Acompanha as missões do dia durante a partida (4.3.0).
//
// Sem mexer nos sistemas do jogo: a cada quadro este arquivo só LÊ os contadores que já existem
// (pontuação, nível, combo, desvios, power-ups, quase-colisões). Missões "numa partida" guardam o
// melhor valor da partida; as demais acumulam o que aconteceu durante o dia, em várias partidas.
//
// Ao cumprir uma missão: ganha estrelas, aparece o aviso na tela e toca um som. Cumprindo as 3 do
// dia, a sequência de dias seguidos sobe (uma vez por dia).
//
// Quem chama: game/reset.js (reiniciarMissoesDaPartida), game/loop.js (atualizarMissoes),
// ecras/hud.js (desenharAvisoDeMissao) e ecras/resumo.js (resumoDeMissoes).

// Leitura dos contadores atuais do jogo, um por tipo de missão
const LEITORES_DE_MISSAO = {
  pontos: () => Math.floor(gameState.score),
  nivel: () => gameState.nivel,
  combo: () => combo.melhorDegrau + 1,
  desvios: () => combo.totalDeDesvios,
  powerups: () => powerUps.coletados,
  quase: () => quase.total,
};

const avisoDeMissao = {
  quadros: 0,
  id: "",
  todas: false,
};

const filaDeAvisosDeMissao = [];

// Último valor lido de cada contador acumulado (para somar só o que é novo)
const contadoresVistos = {};
let quadrosDesdeOUltimoSalvamento = 0;
let missoesCumpridasNaPartida = 0;

function reiniciarLeituraDosContadores() {
  Object.keys(LEITORES_DE_MISSAO).forEach((id) => { contadoresVistos[id] = 0; });
}

// Início de cada partida: confere o dia (meia-noite virou?) e conta a partida
function reiniciarMissoesDaPartida() {
  garantirMissoesDeHoje();
  reiniciarLeituraDosContadores();

  missoesCumpridasNaPartida = 0;
  quadrosDesdeOUltimoSalvamento = 0;
  avisoDeMissao.quadros = 0;
  avisoDeMissao.id = "";
  avisoDeMissao.todas = false;
  filaDeAvisosDeMissao.length = 0;

  somarProgresso("partidas", 1);
  salvarMissoes();
}

function somarProgresso(id, quantidade) {
  missoes.lista.forEach((m) => {
    if (m.id === id && !m.concluida) definirProgresso(m, m.progresso + quantidade);
  });
}

function definirProgresso(missao, valor) {
  const novo = Math.min(missao.meta, Math.max(missao.progresso, valor));
  missao.progresso = novo;

  if (novo >= missao.meta) concluirMissao(missao);
}

function concluirMissao(missao) {
  if (missao.concluida) return;

  missao.concluida = true;
  missoes.estrelas += missao.estrelas;
  missoesCumpridasNaPartida++;

  const todas = missoesConcluidas() === missoes.lista.length;

  if (todas) {
    const hoje = chaveDoDia();

    if (missoes.ultimoDiaCompleto !== hoje) {
      missoes.sequencia = missoes.ultimoDiaCompleto === chaveDeOntem() ? missoes.sequencia + 1 : 1;
      missoes.ultimoDiaCompleto = hoje;
    }
  }

  filaDeAvisosDeMissao.push({ id: missao.id, todas });
  salvarMissoes();

  if (typeof tocarSomDeMissao === "function") tocarSomDeMissao();
}

// Chamada a cada quadro simulado (dt em quadros de 60/s)
function atualizarMissoes(dt) {
  garantirMissoesDeHoje();

  missoes.lista.forEach((m) => {
    if (m.concluida) return;

    const tipo = MISSOES.tipos[m.id];

    // Tempo: soma segundos de corrida (não conta enquanto o carro está batido)
    if (m.id === "tempo") {
      if (!gameState.isGameOver) definirProgresso(m, m.progresso + dt / 60);
      return;
    }

    const leitor = LEITORES_DE_MISSAO[m.id];
    if (!leitor) return;

    const atual = leitor();

    if (tipo.porPartida) {
      definirProgresso(m, atual);
    } else {
      const novo = atual - (contadoresVistos[m.id] || 0);
      if (novo > 0) definirProgresso(m, m.progresso + novo);
    }
  });

  Object.keys(LEITORES_DE_MISSAO).forEach((id) => { contadoresVistos[id] = LEITORES_DE_MISSAO[id](); });

  // Aviso na tela: um de cada vez
  if (avisoDeMissao.quadros > 0) avisoDeMissao.quadros -= dt;

  if (avisoDeMissao.quadros <= 0 && filaDeAvisosDeMissao.length > 0) {
    const proximo = filaDeAvisosDeMissao.shift();

    avisoDeMissao.id = proximo.id;
    avisoDeMissao.todas = proximo.todas;
    avisoDeMissao.quadros = MISSOES.avisoEmQuadros;
  }

  quadrosDesdeOUltimoSalvamento += dt;

  if (quadrosDesdeOUltimoSalvamento >= MISSOES.salvarACadaQuadros) {
    quadrosDesdeOUltimoSalvamento = 0;
    salvarMissoes();
  }
}

// Fim da partida (batida): leitura final e gravação
function finalizarMissoesDaPartida() {
  atualizarMissoes(0);
  salvarMissoes();
}

// Duas notas curtas, diferentes da fanfarra do carro
function tocarSomDeMissao() {
  if (typeof tocarAmostra === "function" && tocarAmostra("missaoCumprida", { volume: 0.8 })) return;
  if (typeof tocarNota !== "function") return;

  [659.25, 880].forEach((freq, i) => {
    tocarNota({ freq, atraso: i * 0.12, duracao: i === 1 ? 0.32 : 0.14, volume: 0.1, tipo: "triangle" });
  });
}

// Linha no resumo do Game Over
function resumoDeMissoes() {
  return missoesCumpridasNaPartida > 0 ? traduzir("missoes.resumo", { n: missoesCumpridasNaPartida }) : "";
}

// Pílula verde com a missão cumprida (ecras/hud.js: desenharPilulaDeAviso)
function desenharAvisoDeMissao() {
  if (avisoDeMissao.quadros <= 0) return;

  const missao = missoes.lista.find((m) => m.id === avisoDeMissao.id);
  const texto = traduzir(missao ? MISSOES.tipos[missao.id].rotulo : "missoes.aviso", { n: missao ? missao.meta / MISSOES.tipos[missao.id].escala : "" });

  desenharPilulaDeAviso({
    cor: "#4dff88",
    etiqueta: traduzir(avisoDeMissao.todas ? "missoes.todas" : "missoes.aviso"),
    texto,
    progresso: avisoDeMissao.quadros / MISSOES.avisoEmQuadros,
  });
}
//@@ARQUIVO js/carros/catalogo.js
// js/carros/catalogo.js
// Catálogo dos carros do jogador e escolha salva.
//
// Os carros diferem só no VISUAL (estilo de carroceria, cores, aerofólio, listras, lanternas). Todos têm o
// mesmo tamanho, a mesma hitbox (84% da largura visual) e o mesmo comportamento:
// física, velocidade, turbo e pontuação não dependem do carro escolhido.
//
// Os carros são PRÊMIOS por pontuação: o Rubro já vem liberado e os demais abrem na ordem
// da lista, um de cada vez, quando uma partida chega à meta ("pontos") do próximo carro
// bloqueado (regras em carros/desbloqueio.js; as metas ficam aqui, em cada carro).
//
// O nome de cada carro fica em js/idiomas/textos (chave "rotulo"). Para criar um carro
// novo: acrescente um item em CARROS_JOGADOR e as três traduções "carros.<id>".

const CHAVE_DO_CARRO = "retroTurboCar";
const CHAVE_DOS_CARROS_LIBERADOS = "retroTurboCarsUnlocked";
const CARRO_PADRAO = "rubro";

// -----------------------------------------------------
// CORES
// -----------------------------------------------------

// HSL → "r,g,b" (para os brilhos rgba das lanternas)
function hslParaRgb(h, s, l) {
  const sat = s / 100;
  const luz = l / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = sat * Math.min(luz, 1 - luz);
  const f = (n) => luz - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255)).join(",");
}

const hsl = (h, s, l) => `hsl(${h}, ${s}%, ${l}%)`;
const hsla = (h, s, l, a) => `hsla(${h}, ${s}%, ${l}%, ${a})`;

// O Rubro é o supercarro original: as cores ficam escritas à mão para não mudarem nunca
const PALETA_RUBRO = {
  corpo: ["#650015", "#a60027", "#ed123e", "#ff526b", "#ff7182"],
  contorno: "#500013",
  lateral: ["#4c0011", "#a60028", "#ef1745"],
  tampa: ["#ff526d", "#d90836", "#8d0023"],
  reflexoTampa: "rgba(255, 180, 190, 0.38)",
  vidroBorda: "#430e21",
  fundoBase: "#4c0012",
  fundoParachoque: "#5b0018",
  reflexoFinal: "rgba(255, 180, 195, 0.48)",
  lanterna: {
    caixa: "#37000e",
    grad: ["#ffb0bd", "#ff244b", "#a90029"],
    led: "#fff0f2",
    brilho: "255,40,70",
    brilhoTurbo: "255,120,150",
  },
};

// Demais carros: a mesma "escada" de claridade do Rubro, com outro matiz.
// cor = { h, s, escuro }; luzes = matiz das lanternas (vermelho, laranja, magenta...)
function montarPaleta(cor, luzes) {
  const { h, s } = cor;
  const l = cor.escuro
    ? { corpo: [4, 8, 14, 24, 32], lateral: [3, 9, 20], tampa: [26, 14, 8], contorno: 22, fundo: 7, parachoque: 12, reflexo: 70 }
    : { corpo: [20, 33, 50, 66, 72], lateral: [15, 33, 52], tampa: [66, 44, 28], contorno: 16, fundo: 15, parachoque: 18, reflexo: 85 };

  return {
    corpo: l.corpo.map((v) => hsl(h, s, v)),
    contorno: hsl(h, s, l.contorno),
    lateral: l.lateral.map((v) => hsl(h, s, v)),
    tampa: l.tampa.map((v) => hsl(h, s, v)),
    reflexoTampa: hsla(h, s, l.reflexo, 0.38),
    vidroBorda: hsl(h, Math.min(s, 55), 16),
    fundoBase: hsl(h, s, l.fundo),
    fundoParachoque: hsl(h, s, l.parachoque),
    reflexoFinal: hsla(h, s, l.reflexo, 0.48),
    lanterna: {
      caixa: hsl(luzes, 100, 11),
      grad: [hsl(luzes, 100, 84), hsl(luzes, 100, 57), hsl(luzes, 100, 33)],
      led: hsl(luzes, 100, 97),
      brilho: hslParaRgb(luzes, 100, 58),
      brilhoTurbo: hslParaRgb(luzes, 100, 75),
    },
  };
}

// -----------------------------------------------------
// CATÁLOGO
// -----------------------------------------------------
//   aerofolio: "asa" | "duplo" | "baixo" | "nenhum"
//   estilo:    "esportivo" (desenho original) | "classico" | "cunha" | "muscular" | "hiper" | "furtivo" (carros/estilos.js)
//   lanternas: "classica" | "redonda" | "barra"
//   listra:    null | { tipo: "central" | "dupla", cor }
//   pontos:    meta para ganhar o carro, numa só partida (0 = já vem liberado)

const CARROS_JOGADOR = [
  {
    id: "rubro", rotulo: "carros.rubro",
    estilo: "esportivo",
    pontos: 0,
    paleta: PALETA_RUBRO,
    aerofolio: "asa", lanternas: "classica", listra: null,
  },
  {
    id: "cobalto", rotulo: "carros.cobalto",
    estilo: "classico",
    pontos: 1500,
    paleta: montarPaleta({ h: 214, s: 92 }, 352),
    aerofolio: "duplo", lanternas: "classica", listra: { tipo: "central", cor: "#f4f8ff" },
  },
  {
    id: "solar", rotulo: "carros.solar",
    estilo: "cunha",
    pontos: 3500,
    paleta: montarPaleta({ h: 46, s: 100 }, 354),
    aerofolio: "baixo", lanternas: "barra", listra: { tipo: "dupla", cor: "#14161d" },
  },
  {
    id: "viper", rotulo: "carros.viper",
    estilo: "muscular",
    pontos: 6000,
    paleta: montarPaleta({ h: 138, s: 85 }, 24),
    aerofolio: "asa", lanternas: "redonda", listra: { tipo: "dupla", cor: "#e9fff0" },
  },
  {
    id: "fantasma", rotulo: "carros.fantasma",
    estilo: "hiper",
    pontos: 9000,
    paleta: montarPaleta({ h: 272, s: 78 }, 300),
    aerofolio: "nenhum", lanternas: "barra", listra: null,
  },
  {
    id: "noturno", rotulo: "carros.noturno",
    estilo: "furtivo",
    pontos: 13000,
    paleta: montarPaleta({ h: 220, s: 14, escuro: true }, 28),
    aerofolio: "baixo", lanternas: "redonda", listra: { tipo: "central", cor: "#ff8a1f" },
  },
];

function listarCarros() {
  return CARROS_JOGADOR;
}

function buscarCarro(id) {
  return CARROS_JOGADOR.find((carro) => carro.id === id) || null;
}

// -----------------------------------------------------
// CARROS LIBERADOS (prêmios por pontuação)
// -----------------------------------------------------

function lerCarrosLiberados() {
  const liberados = new Set([CARRO_PADRAO]);

  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE_DOS_CARROS_LIBERADOS));

    if (Array.isArray(lista)) lista.filter(buscarCarro).forEach((id) => liberados.add(id));
  } catch (erro) {
    // sem lista salva (ou armazenamento bloqueado): só o carro padrão
  }

  return liberados;
}

const idsLiberados = lerCarrosLiberados();

function carroLiberado(id) {
  return idsLiberados.has(id);
}

// O próximo carro a conquistar: o primeiro da lista que ainda está bloqueado (null = todos liberados)
function proximoCarroParaLiberar() {
  return CARROS_JOGADOR.find((carro) => !idsLiberados.has(carro.id)) || null;
}

function liberarCarro(id) {
  if (!buscarCarro(id)) return false;

  idsLiberados.add(id);

  try {
    localStorage.setItem(CHAVE_DOS_CARROS_LIBERADOS, JSON.stringify([...idsLiberados]));
  } catch (erro) {
    // sem armazenamento: o carro vale só nesta sessão
  }

  return true;
}

// -----------------------------------------------------
// ESCOLHA SALVA
// -----------------------------------------------------

function lerCarroSalvo() {
  try {
    const salvo = localStorage.getItem(CHAVE_DO_CARRO);
    return buscarCarro(salvo) && carroLiberado(salvo) ? salvo : CARRO_PADRAO;
  } catch (erro) {
    // Armazenamento bloqueado (navegação privada): vale o padrão nesta sessão
    return CARRO_PADRAO;
  }
}

let idDoCarroEscolhido = lerCarroSalvo();

function carroAtual() {
  return buscarCarro(idDoCarroEscolhido) || buscarCarro(CARRO_PADRAO);
}

// Escolhe o carro e grava. Retorna false se o id não existir ou o carro ainda estiver
// bloqueado (a escolha não muda).
function definirCarro(id) {
  if (!buscarCarro(id) || !carroLiberado(id)) return false;

  idDoCarroEscolhido = id;

  try {
    localStorage.setItem(CHAVE_DO_CARRO, id);
  } catch (erro) {
    // sem armazenamento: a escolha vale só nesta sessão
  }

  return true;
}
//@@ARQUIVO js/carros/desbloqueio.js
// js/carros/desbloqueio.js
// Carros como prêmio de pontuação (4.2.0).
//
// Regra: o próximo carro bloqueado (o primeiro da lista em carros/catalogo.js) abre quando a
// pontuação de UMA partida chega à meta dele ("pontos"). Só um carro abre por partida: se a
// meta seguinte também já tiver sido batida, ela fica para a próxima partida. O carro abre na
// hora (aviso na tela e som), fica salvo no navegador e aparece liberado na tela de escolha.
//
// Quem chama: sistemas/pontos.js (a cada ganho de pontos), game/loop.js e game/reset.js.

const AVISO_DE_CARRO = 180;     // quadros do aviso na tela (~3 s)

const avisoDeCarro = {
  quadros: 0,
  id: "",
};

// Carro conquistado na partida em andamento (null = nenhum ainda)
let carroConquistadoNaPartida = null;

function reiniciarDesbloqueioDaPartida() {
  carroConquistadoNaPartida = null;
  avisoDeCarro.quadros = 0;
  avisoDeCarro.id = "";
}

// Chamada a cada ganho de pontos. Retorna o carro recém-liberado, ou null.
function verificarDesbloqueioDeCarro(pontos) {
  if (carroConquistadoNaPartida) return null;

  const proximo = proximoCarroParaLiberar();
  if (!proximo || pontos < proximo.pontos) return null;

  liberarCarro(proximo.id);
  carroConquistadoNaPartida = proximo.id;

  avisoDeCarro.id = proximo.id;
  avisoDeCarro.quadros = AVISO_DE_CARRO;

  if (typeof tocarSomDeCarroNovo === "function") tocarSomDeCarroNovo();

  return proximo;
}

function atualizarAvisoDeCarro(dt) {
  if (avisoDeCarro.quadros > 0) avisoDeCarro.quadros -= dt;
}

// Fanfarra curta e ascendente (sintetizada, como os sons do combo)
function tocarSomDeCarroNovo() {
  if (typeof tocarAmostra === "function" && tocarAmostra("carroNovo", { volume: 0.8 })) return;
  if (typeof tocarNota !== "function") return;

  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    tocarNota({ freq, atraso: i * 0.1, duracao: i === 3 ? 0.42 : 0.18, volume: 0.12, tipo: "square" });
  });
}

// Linha no resumo do Game Over
function resumoDeCarroNovo() {
  const carro = buscarCarro(carroConquistadoNaPartida);

  return carro ? traduzir("carros.resumo", { nome: traduzir(carro.rotulo) }) : "";
}

// Pílula dourada com o carro novo (ecras/hud.js: desenharPilulaDeAviso)
function desenharAvisoDeCarro() {
  if (avisoDeCarro.quadros <= 0) return;

  const carro = buscarCarro(avisoDeCarro.id);
  if (!carro) return;

  desenharPilulaDeAviso({
    cor: "#ffd23f",
    etiqueta: traduzir("carros.novo"),
    texto: traduzir(carro.rotulo),
    progresso: avisoDeCarro.quadros / AVISO_DE_CARRO,
  });
}
//@@ARQUIVO js/upgrades/parametros.js
/* js/upgrades/parametros.js
   Oficina (4.5.0): só os NÚMEROS e o catálogo dos upgrades. Para calibrar o jogo, mexa aqui.

   - Upgrades de desempenho (motor, pneus, velocidade): 5 níveis cada, comprados com moedas,
     guardados POR CARRO. Os efeitos são pequenos e somam por nível (nível 0 = jogo de sempre).
     A hitbox (84% da largura visual) e a pontuação por quadro NÃO mudam com upgrades.
   - Aparência (pintura, rodas, neon): compras avulsas, também por carro.
   - Moedas: ganhas ao fim de cada partida (resumo no Game Over).

   Os nomes e as descrições ficam em js/idiomas/textos (chaves "oficina.*").
*/

const UPGRADES = {
  niveisMaximos: 5,

  // Moedas para chegar a cada nível (o primeiro custa 100, o quinto 900)
  custos: [100, 220, 380, 600, 900],

  // Efeito de CADA nível comprado. Fator final = 1 + nível × valor (veja efeitosDoCarro)
  tipos: {
    motor: {
      rotulo: "oficina.motor",
      ajuda: "oficina.motorAjuda",
      porNivel: {
        consumoDoTurbo: -0.07,      // o turbo gasta menos energia (nível 5: -35%)
        recargaDoTurbo: 0.12,       // e recarrega mais rápido (nível 5: +60%)
        somDoMotor: 0.05,           // o motor soa mais cheio e brilhante
      },
    },
    pneus: {
      rotulo: "oficina.pneus",
      ajuda: "oficina.pneusAjuda",
      porNivel: {
        controleLateral: 0.04,      // o carro responde mais rápido ao esterçar (nível 5: +20%)
        aderencia: -0.08,           // a derrapagem no óleo dura menos (nível 5: -40%)
      },
    },
    velocidade: {
      rotulo: "hud.velocidade",
      ajuda: "oficina.velocidadeAjuda",
      porNivel: {
        aceleracao: 0.1,            // a velocidade sobe mais depressa (nível 5: +50%)
        velocidadeMaxima: 0.04,     // e o limite é maior (nível 5: +20%, de 288 para 345 km/h)
        forcaDoTurbo: 0.02,         // o turbo empurra um pouco mais (nível 5: x1,9 em vez de x1,8)
        bonusDeMoedas: 0.04,        // carro mais rápido rende mais moedas (nível 5: +20%)
      },
    },
  },

  // Aparência: o primeiro item de cada lista já vem de graça e é o visual de sempre.
  //   pintura: cor = { h, s, escuro? } (montarPaleta, carros/catalogo.js); luzes = matiz das lanternas
  //   roda:    cor = faixa colorida nas laterais dos pneus
  //   neon:    rgb = luz embaixo do carro
  aparencia: {
    pintura: {
      rotulo: "oficina.cat.pintura",
      preco: 150,
      opcoes: [
        { id: "original", rotulo: "oficina.pintura.original", preco: 0 },
        { id: "gelo", rotulo: "oficina.pintura.gelo", cor: { h: 192, s: 88 }, luzes: 350 },
        { id: "lima", rotulo: "oficina.pintura.lima", cor: { h: 84, s: 92 }, luzes: 8 },
        { id: "laranja", rotulo: "oficina.pintura.laranja", cor: { h: 24, s: 100 }, luzes: 352 },
        { id: "rosa", rotulo: "oficina.pintura.rosa", cor: { h: 326, s: 86 }, luzes: 300 },
        { id: "perola", rotulo: "oficina.pintura.perola", cor: { h: 215, s: 8 }, luzes: 354 },
        { id: "grafite", rotulo: "oficina.pintura.grafite", cor: { h: 225, s: 10, escuro: true }, luzes: 28 },
      ],
    },
    roda: {
      rotulo: "oficina.cat.roda",
      preco: 200,
      opcoes: [
        { id: "padrao", rotulo: "oficina.roda.padrao", preco: 0 },
        { id: "branca", rotulo: "oficina.roda.branca", cor: "#f2f6ff" },
        { id: "vermelha", rotulo: "oficina.roda.vermelha", cor: "#ff3050" },
        { id: "ciano", rotulo: "oficina.roda.ciano", cor: "#19e6ff" },
        { id: "dourada", rotulo: "oficina.roda.dourada", cor: "#ffc933" },
      ],
    },
    neon: {
      rotulo: "oficina.cat.neon",
      preco: 300,
      opcoes: [
        { id: "nenhum", rotulo: "oficina.neon.nenhum", preco: 0 },
        { id: "ciano", rotulo: "oficina.neon.ciano", rgb: "0,229,255" },
        { id: "rosa", rotulo: "oficina.neon.rosa", rgb: "255,60,200" },
        { id: "verde", rotulo: "oficina.neon.verde", rgb: "60,255,120" },
        { id: "roxo", rotulo: "oficina.neon.roxo", rgb: "160,90,255" },
        { id: "dourado", rotulo: "oficina.neon.dourado", rgb: "255,200,60" },
      ],
    },
  },

  // Moedas ganhas por partida
  moedas: {
    pontosPorMoeda: 20,         // 1 moeda a cada 20 pontos (2000 pontos = 100 moedas)
    porMissao: 15,              // missão do dia cumprida na partida
  },
};

// Efeitos de um carro sem upgrade nenhum: o jogo de sempre
const EFEITOS_BASE = {
  consumoDoTurbo: 1,
  recargaDoTurbo: 1,
  somDoMotor: 1,
  controleLateral: 1,
  aderencia: 1,
  aceleracao: 1,
  velocidadeMaxima: 1,
  forcaDoTurbo: 1,
  bonusDeMoedas: 1,
};
//@@ARQUIVO js/upgrades/estado.js
/* js/upgrades/estado.js
   Oficina (4.5.0): moedas e upgrades de cada carro, salvos no navegador (chave retroTurboGarage).

   Formato salvo:
     { moedas: 120, carros: { rubro: { motor: 2, pneus: 0, velocidade: 1,
                                       pintura: "gelo", roda: "padrao", neon: "nenhum",
                                       comprados: { pintura: ["original", "gelo"], roda: [...], neon: [...] } } } }

   Tudo o que vem do armazenamento é conferido: valores quebrados voltam ao padrão, nunca travam o jogo.
   Os efeitos nos sistemas do jogo são lidos por efeitoDeUpgrade(nome) (carro escolhido no momento).
*/

const CHAVE_DA_OFICINA = "retroTurboGarage";

const CATEGORIAS_DE_APARENCIA = ["pintura", "roda", "neon"];
const TIPOS_DE_UPGRADE = ["motor", "pneus", "velocidade"];

const oficina = { moedas: 0, carros: {} };

function opcoesDaAparencia(categoria) {
  return UPGRADES.aparencia[categoria]?.opcoes || [];
}

function opcaoDeAparencia(categoria, id) {
  return opcoesDaAparencia(categoria).find((o) => o.id === id) || null;
}

function dadosPadraoDoCarro() {
  const dados = { motor: 0, pneus: 0, velocidade: 0, comprados: {} };

  CATEGORIAS_DE_APARENCIA.forEach((cat) => {
    const primeira = opcoesDaAparencia(cat)[0].id;

    dados[cat] = primeira;
    dados.comprados[cat] = [primeira];
  });

  return dados;
}

// Conserta o que veio do armazenamento (número fora da faixa, opção que não existe, lista quebrada...)
function sanearDadosDoCarro(bruto) {
  const dados = dadosPadraoDoCarro();
  if (!bruto || typeof bruto !== "object") return dados;

  TIPOS_DE_UPGRADE.forEach((tipo) => {
    const n = Math.floor(Number(bruto[tipo]));

    if (Number.isFinite(n)) dados[tipo] = Math.max(0, Math.min(UPGRADES.niveisMaximos, n));
  });

  CATEGORIAS_DE_APARENCIA.forEach((cat) => {
    const lista = Array.isArray(bruto.comprados?.[cat]) ? bruto.comprados[cat] : [];

    lista.filter((id) => opcaoDeAparencia(cat, id)).forEach((id) => {
      if (!dados.comprados[cat].includes(id)) dados.comprados[cat].push(id);
    });

    if (opcaoDeAparencia(cat, bruto[cat]) && dados.comprados[cat].includes(bruto[cat])) dados[cat] = bruto[cat];
  });

  return dados;
}

function lerOficina() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_DA_OFICINA));
    if (!salvo || typeof salvo !== "object") return;

    const moedas = Math.floor(Number(salvo.moedas));
    oficina.moedas = Number.isFinite(moedas) && moedas > 0 ? moedas : 0;

    Object.keys(salvo.carros || {}).forEach((id) => {
      if (buscarCarro(id)) oficina.carros[id] = sanearDadosDoCarro(salvo.carros[id]);
    });
  } catch (erro) {
    // Sem dados salvos (ou armazenamento bloqueado): oficina zerada nesta sessão
  }
}

function salvarOficina() {
  try {
    localStorage.setItem(CHAVE_DA_OFICINA, JSON.stringify(oficina));
  } catch (erro) {
    // Sem armazenamento: vale só nesta sessão
  }
}

lerOficina();

// -----------------------------------------------------
// MOEDAS
// -----------------------------------------------------

function moedasDisponiveis() {
  return oficina.moedas;
}

function ganharMoedas(quantidade) {
  const n = Math.floor(quantidade);
  if (!(n > 0)) return 0;

  oficina.moedas += n;
  salvarOficina();

  return n;
}

// -----------------------------------------------------
// DADOS DE CADA CARRO
// -----------------------------------------------------

function dadosDoCarro(id = idDoCarroEscolhido) {
  if (!buscarCarro(id)) return dadosPadraoDoCarro();

  if (!oficina.carros[id]) oficina.carros[id] = dadosPadraoDoCarro();

  return oficina.carros[id];
}

// -----------------------------------------------------
// UPGRADES DE DESEMPENHO
// -----------------------------------------------------

function nivelDoUpgrade(id, tipo) {
  return TIPOS_DE_UPGRADE.includes(tipo) ? dadosDoCarro(id)[tipo] : 0;
}

// Preço do próximo nível; null se já está no máximo (ou o tipo não existe)
function custoDoProximoNivel(id, tipo) {
  if (!TIPOS_DE_UPGRADE.includes(tipo)) return null;

  const nivel = nivelDoUpgrade(id, tipo);

  return nivel >= UPGRADES.niveisMaximos ? null : UPGRADES.custos[nivel];
}

// Compra o próximo nível. Devolve { ok, motivo }: motivo = "invalido" | "maximo" | "saldo"
function melhorarUpgrade(id, tipo) {
  if (!buscarCarro(id) || !carroLiberado(id) || !TIPOS_DE_UPGRADE.includes(tipo)) return { ok: false, motivo: "invalido" };

  const custo = custoDoProximoNivel(id, tipo);

  if (custo === null) return { ok: false, motivo: "maximo" };
  if (oficina.moedas < custo) return { ok: false, motivo: "saldo" };

  oficina.moedas -= custo;
  dadosDoCarro(id)[tipo] += 1;
  salvarOficina();

  return { ok: true, nivel: dadosDoCarro(id)[tipo] };
}

// Fatores de jogo de um carro: 1 + nível × efeito de cada upgrade. Sem upgrades = EFEITOS_BASE.
function efeitosDoCarro(id) {
  const efeitos = { ...EFEITOS_BASE };

  TIPOS_DE_UPGRADE.forEach((tipo) => {
    const nivel = nivelDoUpgrade(id, tipo);
    const porNivel = UPGRADES.tipos[tipo].porNivel;

    Object.keys(porNivel).forEach((nome) => {
      efeitos[nome] += nivel * porNivel[nome];
    });
  });

  return efeitos;
}

// Fator em vigor para o carro ESCOLHIDO (é o que os sistemas do jogo consultam)
function efeitoDeUpgrade(nome) {
  const valor = efeitosDoCarro(idDoCarroEscolhido)[nome];

  return Number.isFinite(valor) ? valor : 1;
}

// -----------------------------------------------------
// APARÊNCIA
// -----------------------------------------------------

function aparenciaComprada(id, categoria, opcao) {
  return dadosDoCarro(id).comprados[categoria]?.includes(opcao) === true;
}

function aparenciaEmUso(id, categoria) {
  return dadosDoCarro(id)[categoria];
}

// Preço de uma opção: 0 se já é do jogador ou é de graça
function precoDaAparencia(id, categoria, opcao) {
  const o = opcaoDeAparencia(categoria, opcao);

  if (!o || aparenciaComprada(id, categoria, opcao)) return 0;

  return o.preco !== undefined ? o.preco : UPGRADES.aparencia[categoria].preco;
}

// Compra uma opção de aparência (não a coloca no carro). Devolve { ok, motivo }
function comprarAparencia(id, categoria, opcao) {
  if (!buscarCarro(id) || !carroLiberado(id) || !CATEGORIAS_DE_APARENCIA.includes(categoria) || !opcaoDeAparencia(categoria, opcao)) {
    return { ok: false, motivo: "invalido" };
  }

  if (aparenciaComprada(id, categoria, opcao)) return { ok: false, motivo: "ja" };

  const preco = precoDaAparencia(id, categoria, opcao);

  if (oficina.moedas < preco) return { ok: false, motivo: "saldo" };

  oficina.moedas -= preco;
  dadosDoCarro(id).comprados[categoria].push(opcao);
  salvarOficina();

  return { ok: true };
}

// Coloca no carro uma opção JÁ COMPRADA
function usarAparencia(id, categoria, opcao) {
  if (!buscarCarro(id) || !CATEGORIAS_DE_APARENCIA.includes(categoria) || !aparenciaComprada(id, categoria, opcao)) {
    return { ok: false, motivo: "invalido" };
  }

  dadosDoCarro(id)[categoria] = opcao;
  salvarOficina();

  return { ok: true };
}

// -----------------------------------------------------
// MOEDAS DA PARTIDA
// -----------------------------------------------------

let moedasPagasNaPartida = 0;      // já creditadas nesta partida (a continuação não paga duas vezes)

function reiniciarMoedasDaPartida() {
  moedasPagasNaPartida = 0;
}

// Total que a partida em andamento já vale (cresce com pontos e missões cumpridas)
function moedasDaPartida() {
  const m = UPGRADES.moedas;
  const missoesCumpridas = typeof missoesCumpridasNaPartida === "number" ? missoesCumpridasNaPartida : 0;
  const base = Math.floor(gameState.score / m.pontosPorMoeda) + missoesCumpridas * m.porMissao;

  return Math.floor(base * efeitoDeUpgrade("bonusDeMoedas"));
}

// Credita o que ainda não foi pago. Pode ser chamada várias vezes (batida, continuar e bater de
// novo, sair para o menu): paga só a diferença. Devolve quantas moedas entraram agora.
function concederMoedasDaPartida() {
  const devido = moedasDaPartida() - moedasPagasNaPartida;
  if (devido <= 0) return 0;

  moedasPagasNaPartida += devido;
  ganharMoedas(devido);

  return devido;
}

// Linha no resumo do Game Over
function resumoDeMoedas() {
  return moedasPagasNaPartida > 0 ? traduzir("oficina.resumo", { n: moedasPagasNaPartida }) : "";
}
//@@ARQUIVO js/upgrades/aparencia.js
/* js/upgrades/aparencia.js
   Oficina (4.5.0): o visual do carro com pintura, rodas e neon escolhidos.

   carroComAparencia(carro) devolve o MESMO objeto de carro do catálogo, só que com a paleta da
   pintura escolhida e com "rodas" e "neon" preenchidos. Quem desenha (desenharCarroCompleto) não
   precisa saber de upgrades: recebe um carro e pronto. O resultado é guardado em cache, então
   chamar a cada quadro não custa nada.
*/

const cacheDeAparencia = new Map();

// escolha opcional: { pintura, roda, neon } (a tela da oficina usa para mostrar antes de comprar);
// sem ela vale o que está em uso no carro.
function carroComAparencia(carro, escolha = null) {
  const dados = dadosDoCarro(carro.id);
  const pintura = escolha?.pintura ?? dados.pintura;
  const roda = escolha?.roda ?? dados.roda;
  const neon = escolha?.neon ?? dados.neon;

  const chave = `${carro.id}|${pintura}|${roda}|${neon}`;

  if (cacheDeAparencia.has(chave)) return cacheDeAparencia.get(chave);

  const op = opcaoDeAparencia("pintura", pintura);
  const paleta = op && op.cor ? montarPaleta(op.cor, op.luzes) : carro.paleta;

  const visual = {
    ...carro,
    paleta,
    rodas: opcaoDeAparencia("roda", roda)?.cor || null,
    neon: opcaoDeAparencia("neon", neon)?.rgb || null,
  };

  cacheDeAparencia.set(chave, visual);

  return visual;
}

// Luz do neon embaixo do carro: um brilho largo no asfalto e uma faixa mais forte rente ao chão.
// (x, y, w, h) é a caixa do carro, a mesma de desenharCarroCompleto.
function desenharNeonDoCarro(c, x, y, w, h, rgb, turbo = false) {
  if (!rgb) return;

  const cx = x + w / 2;
  const cy = y + h * 0.93;
  const forca = turbo ? 1.25 : 1;

  c.save();
  c.globalCompositeOperation = "lighter";

  const halo = c.createRadialGradient(cx, cy, 0, cx, cy, w * 0.78);
  halo.addColorStop(0, `rgba(${rgb},${0.55 * forca})`);
  halo.addColorStop(0.55, `rgba(${rgb},${0.2 * forca})`);
  halo.addColorStop(1, `rgba(${rgb},0)`);

  c.fillStyle = halo;
  c.beginPath();
  c.ellipse(cx, cy, w * 0.78, h * 0.15, 0, 0, Math.PI * 2);
  c.fill();

  // Faixa de luz rente ao chão, sob o para-choque
  c.fillStyle = `rgba(${rgb},${0.65 * forca})`;
  c.beginPath();
  c.roundRect(x + w * 0.14, y + h * 0.955, w * 0.72, Math.max(1.5, h * 0.022), h * 0.011);
  c.fill();

  c.restore();
}

// Faixa colorida nas laterais de um pneu (wx = canto esquerdo do pneu), por cima do desenho padrão
function desenharFaixaDaRoda(c, wx, y, w, h, cor) {
  if (!cor) return;

  c.save();
  c.strokeStyle = cor;
  c.lineWidth = Math.max(1.2, w * 0.011);
  c.shadowColor = cor;
  c.shadowBlur = w * 0.05;
  c.lineCap = "round";

  [0.016, 0.154].forEach((fx) => {
    c.beginPath();
    c.moveTo(wx + w * fx, y + h * 0.5);
    c.lineTo(wx + w * fx, y + h * 0.84);
    c.stroke();
  });

  c.restore();
}
//@@ARQUIVO js/carros/estilos.js
// =====================================================
// RETRO TURBO RACER
// Estilos de carroceria dos carros do jogador (4.6.0)
// =====================================================
//
// Cada carro tem um "estilo" (carros/catalogo.js) com uma carroceria PRÓPRIA, vista de trás:
//
//   esportivo  Rubro      o desenho original (player-carroceria.js e player-detalhes.js, intocados)
//   classico   Cobalto    coupé clássico: quadris arredondados, cabine alta, parachoque cromado, lanternas redondas
//   cunha      Solar      supercarro em cunha: baixo, de arestas vivas, tampa do motor com venezianas, lanternas em Y
//   muscular   Viper      muscle car: ombros largos, vidro traseiro reto, painel preto com 4 lanternas, escapes grossos
//   hiper      Fantasma   hiper-esportivo: formas curvas, metade de baixo em carbono, espinha central e barra de luz
//   furtivo    Noturno    furtivo facetado: painéis angulares, lanterna em fenda e escape central
//
// São formas ORIGINAIS (nenhuma marca, logotipo ou modelo real é copiado). Todos cabem na mesma caixa
// do carro (x, y, w, h), então a hitbox (84% da largura) e a física NÃO mudam com o estilo.
// A paleta (carro.paleta) continua mandando nas cores: a pintura da oficina vale para todos os estilos.
//
// Cada estilo desenha o carro SEM as rodas/sombra (drawPlayerBase, que é comum) e informa onde ficam
// as lanternas (para o brilho) e os escapes (para as chamas do turbo), em frações da caixa.

// -----------------------------------------------------
// FERRAMENTAS COMUNS
// -----------------------------------------------------

function marcarPontos(c, x, y, w, h, pontos) {
  c.beginPath();

  pontos.forEach(([fx, fy], i) => {
    if (i === 0) c.moveTo(x + w * fx, y + h * fy);
    else c.lineTo(x + w * fx, y + h * fy);
  });

  c.closePath();
}

// Degradê horizontal do corpo: escuro nas bordas e claro no centro (o mesmo do Rubro)
function degradeDoCorpo(c, x, y, w, p) {
  const g = c.createLinearGradient(x, y, x + w, y);

  g.addColorStop(0, p.corpo[0]);
  g.addColorStop(0.10, p.corpo[1]);
  g.addColorStop(0.24, p.corpo[2]);
  g.addColorStop(0.42, p.corpo[3]);
  g.addColorStop(0.50, p.corpo[4]);
  g.addColorStop(0.58, p.corpo[3]);
  g.addColorStop(0.76, p.corpo[2]);
  g.addColorStop(0.90, p.corpo[1]);
  g.addColorStop(1, p.corpo[0]);

  return g;
}

function degradeDoVidro(c, y, h, de, ate) {
  const g = c.createLinearGradient(0, y + h * de, 0, y + h * ate);

  g.addColorStop(0, "#263f55");
  g.addColorStop(0.3, "#0d2639");
  g.addColorStop(1, "#02080f");

  return g;
}

function degradeDeCromo(c, x, y0, y1) {
  const g = c.createLinearGradient(x, y0, x, y1);

  g.addColorStop(0, "#f7fafd");
  g.addColorStop(0.35, "#9ea8b6");
  g.addColorStop(0.6, "#4b5361");
  g.addColorStop(1, "#c9d1db");

  return g;
}

function desenharPlacaDoEstilo(c, x, y, w, h, fx, fy, fw, fh) {
  c.fillStyle = "#11151d";
  c.beginPath();
  c.roundRect(x + w * fx, y + h * fy, w * fw, h * fh, 2);
  c.fill();

  c.fillStyle = "#aeb8c5";
  c.fillRect(x + w * (fx + fw * 0.2), y + h * (fy + fh * 0.5), w * fw * 0.6, h * 0.012);
}

function desenharEscapeRedondo(c, cx, cy, raio) {
  const g = c.createRadialGradient(cx - raio * 0.3, cy - raio * 0.3, 0, cx, cy, raio);

  g.addColorStop(0, "#dfe5ec");
  g.addColorStop(0.55, "#4a5361");
  g.addColorStop(1, "#0b0e14");

  c.fillStyle = g;
  c.beginPath();
  c.arc(cx, cy, raio, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = "#05070b";
  c.beginPath();
  c.arc(cx, cy, raio * 0.66, 0, Math.PI * 2);
  c.fill();

  c.strokeStyle = "#d3dae2";
  c.lineWidth = 0.8;
  c.beginPath();
  c.arc(cx, cy, raio, 0, Math.PI * 2);
  c.stroke();
}

function desenharLuzRedonda(c, cx, cy, raio, l) {
  c.fillStyle = l.caixa;
  c.beginPath();
  c.arc(cx, cy, raio * 1.22, 0, Math.PI * 2);
  c.fill();

  const g = c.createRadialGradient(cx - raio * 0.3, cy - raio * 0.3, 0, cx, cy, raio);

  g.addColorStop(0, l.grad[0]);
  g.addColorStop(0.45, l.grad[1]);
  g.addColorStop(1, l.grad[2]);
  c.fillStyle = g;
  c.beginPath();
  c.arc(cx, cy, raio, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = l.led;
  c.beginPath();
  c.arc(cx - raio * 0.25, cy - raio * 0.3, raio * 0.22, 0, Math.PI * 2);
  c.fill();
}

// -----------------------------------------------------
// CLÁSSICO — coupé dos anos 60/70
// -----------------------------------------------------

function desenharCarroClassico(c, x, y, w, h, carro) {
  const p = carro.paleta;
  const l = p.lanterna;
  const X = (f) => x + w * f;
  const Y = (f) => y + h * f;
  const corpo = degradeDoCorpo(c, x, y, w, p);

  // Quadris largos e arredondados (as rodas aparecem por baixo)
  c.fillStyle = corpo;
  c.beginPath();
  c.moveTo(X(0.20), Y(0.40));
  c.bezierCurveTo(X(0.08), Y(0.42), X(0.02), Y(0.52), X(0.02), Y(0.64));
  c.lineTo(X(0.03), Y(0.74));
  c.quadraticCurveTo(X(0.04), Y(0.79), X(0.11), Y(0.79));
  c.lineTo(X(0.89), Y(0.79));
  c.quadraticCurveTo(X(0.96), Y(0.79), X(0.97), Y(0.74));
  c.lineTo(X(0.98), Y(0.64));
  c.bezierCurveTo(X(0.98), Y(0.52), X(0.92), Y(0.42), X(0.80), Y(0.40));
  c.closePath();
  c.fill();

  c.strokeStyle = p.contorno;
  c.lineWidth = 1.8;
  c.stroke();

  // Cabine alta e arredondada
  c.fillStyle = corpo;
  c.beginPath();
  c.moveTo(X(0.21), Y(0.46));
  c.bezierCurveTo(X(0.21), Y(0.17), X(0.29), Y(0.035), X(0.5), Y(0.035));
  c.bezierCurveTo(X(0.71), Y(0.035), X(0.79), Y(0.17), X(0.79), Y(0.46));
  c.closePath();
  c.fill();

  c.beginPath();
  c.moveTo(X(0.21), Y(0.44));
  c.bezierCurveTo(X(0.21), Y(0.17), X(0.29), Y(0.035), X(0.5), Y(0.035));
  c.bezierCurveTo(X(0.71), Y(0.035), X(0.79), Y(0.17), X(0.79), Y(0.44));
  c.stroke();

  // Faixa de corrida no teto
  desenharListraDoCarro(c, x, Y(0.04), w, h * 0.06, carro.listra);

  // Vidro traseiro grande e curvo, com moldura cromada
  c.fillStyle = degradeDoVidro(c, y, h, 0.09, 0.42);
  c.beginPath();
  c.moveTo(X(0.265), Y(0.41));
  c.bezierCurveTo(X(0.265), Y(0.19), X(0.33), Y(0.095), X(0.5), Y(0.095));
  c.bezierCurveTo(X(0.67), Y(0.095), X(0.735), Y(0.19), X(0.735), Y(0.41));
  c.quadraticCurveTo(X(0.5), Y(0.44), X(0.265), Y(0.41));
  c.closePath();
  c.fill();

  c.strokeStyle = "#cfd6df";
  c.lineWidth = 1.6;
  c.stroke();

  c.fillStyle = "rgba(105, 178, 218, 0.3)";
  c.beginPath();
  c.moveTo(X(0.31), Y(0.2));
  c.quadraticCurveTo(X(0.36), Y(0.13), X(0.45), Y(0.12));
  c.lineTo(X(0.38), Y(0.33));
  c.lineTo(X(0.30), Y(0.34));
  c.closePath();
  c.fill();

  // Reflexo no alto dos quadris e tampa do porta-malas
  c.strokeStyle = p.reflexoFinal;
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(X(0.06), Y(0.60));
  c.quadraticCurveTo(X(0.07), Y(0.47), X(0.17), Y(0.43));
  c.moveTo(X(0.94), Y(0.60));
  c.quadraticCurveTo(X(0.93), Y(0.47), X(0.83), Y(0.43));
  c.stroke();

  c.fillStyle = p.reflexoTampa;
  c.fillRect(X(0.24), Y(0.465), w * 0.52, h * 0.014);

  desenharListraDoCarro(c, x, Y(0.48), w, h * 0.10, carro.listra);

  c.fillStyle = degradeDeCromo(c, X(0.5), Y(0.50), Y(0.54));
  c.beginPath();
  c.roundRect(X(0.45), Y(0.50), w * 0.10, h * 0.022, 2);
  c.fill();

  // Fundo escuro sob os quadris
  c.fillStyle = "#07090e";
  c.beginPath();
  c.moveTo(X(0.12), Y(0.79));
  c.lineTo(X(0.88), Y(0.79));
  c.lineTo(X(0.84), Y(0.88));
  c.lineTo(X(0.16), Y(0.88));
  c.closePath();
  c.fill();

  // Escapes cromados redondos
  desenharEscapeRedondo(c, X(0.30), Y(0.865), w * 0.036);
  desenharEscapeRedondo(c, X(0.70), Y(0.865), w * 0.036);

  // Para-choque cromado com para-choquinhos verticais
  c.fillStyle = degradeDeCromo(c, X(0.5), Y(0.715), Y(0.785));
  c.beginPath();
  c.roundRect(X(0.04), Y(0.715), w * 0.92, h * 0.065, h * 0.03);
  c.fill();

  c.strokeStyle = "#3a414d";
  c.lineWidth = 1;
  c.stroke();

  [0.19, 0.81].forEach((fx) => {
    c.fillStyle = degradeDeCromo(c, X(fx), Y(0.69), Y(0.80));
    c.beginPath();
    c.roundRect(X(fx) - w * 0.016, Y(0.69), w * 0.032, h * 0.115, 3);
    c.fill();
    c.stroke();
  });

  // Placa
  desenharPlacaDoEstilo(c, x, y, w, h, 0.405, 0.605, 0.19, 0.088);

  // Lanternas redondas grandes, com aro cromado, e luz de ré pequena
  [0.14, 0.86].forEach((fx) => {
    const cx = X(fx);
    const cy = Y(0.605);

    desenharLuzRedonda(c, cx, cy, w * 0.058, l);

    c.strokeStyle = "#d9e0e8";
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(cx, cy, w * 0.072, 0, Math.PI * 2);
    c.stroke();
  });

  [0.265, 0.735].forEach((fx) => {
    c.fillStyle = "#e9eef5";
    c.beginPath();
    c.arc(X(fx), Y(0.605), w * 0.02, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = "#8a94a3";
    c.lineWidth = 0.8;
    c.stroke();
  });
}

// -----------------------------------------------------
// CUNHA — supercarro baixo, de arestas vivas
// -----------------------------------------------------

function desenharCarroEmCunha(c, x, y, w, h, carro) {
  const p = carro.paleta;
  const l = p.lanterna;
  const X = (f) => x + w * f;
  const Y = (f) => y + h * f;

  c.fillStyle = degradeDoCorpo(c, x, y, w, p);
  marcarPontos(c, x, y, w, h, [
    [0.33, 0.07], [0.67, 0.07], [0.79, 0.17], [0.97, 0.34], [0.995, 0.60],
    [0.96, 0.80], [0.88, 0.93], [0.12, 0.93], [0.04, 0.80], [0.005, 0.60], [0.03, 0.34], [0.21, 0.17],
  ]);
  c.fill();

  c.strokeStyle = p.contorno;
  c.lineWidth = 1.8;
  c.stroke();

  // Arestas: o "vinco" que vai do teto aos cantos
  c.strokeStyle = p.reflexoFinal;
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(X(0.33), Y(0.075));
  c.lineTo(X(0.12), Y(0.30));
  c.lineTo(X(0.05), Y(0.62));
  c.moveTo(X(0.67), Y(0.075));
  c.lineTo(X(0.88), Y(0.30));
  c.lineTo(X(0.95), Y(0.62));
  c.stroke();

  // Entradas de ar laterais (triângulos pretos nos ombros)
  c.fillStyle = "#06080c";
  marcarPontos(c, x, y, w, h, [[0.075, 0.33], [0.215, 0.24], [0.20, 0.52], [0.085, 0.56]]);
  c.fill();
  marcarPontos(c, x, y, w, h, [[0.925, 0.33], [0.785, 0.24], [0.80, 0.52], [0.915, 0.56]]);
  c.fill();

  // Janelinha traseira
  c.fillStyle = degradeDoVidro(c, y, h, 0.09, 0.2);
  marcarPontos(c, x, y, w, h, [[0.36, 0.095], [0.64, 0.095], [0.70, 0.17], [0.30, 0.17]]);
  c.fill();

  c.strokeStyle = p.vidroBorda;
  c.lineWidth = 1.2;
  c.stroke();

  // Tampa do motor com venezianas
  c.fillStyle = "#07090d";
  marcarPontos(c, x, y, w, h, [[0.29, 0.20], [0.71, 0.20], [0.80, 0.52], [0.20, 0.52]]);
  c.fill();

  c.strokeStyle = p.corpo[2];
  c.lineWidth = Math.max(1.1, h * 0.012);

  for (let i = 0; i < 6; i++) {
    const fy = 0.235 + i * 0.05;
    const meia = 0.17 + (fy - 0.2) * 0.30;

    c.beginPath();
    c.moveTo(X(0.5 - meia), Y(fy));
    c.lineTo(X(0.5 + meia), Y(fy));
    c.stroke();
  }

  // Nervura central na cor do carro, com a listra por cima
  c.fillStyle = p.corpo[3];
  marcarPontos(c, x, y, w, h, [[0.485, 0.20], [0.515, 0.20], [0.525, 0.52], [0.475, 0.52]]);
  c.fill();

  desenharListraDoCarro(c, x, Y(0.07), w, h * 0.10, carro.listra);
  desenharListraDoCarro(c, x, Y(0.20), w, h * 0.32, carro.listra);

  // Painel traseiro preto com saídas de ar hexagonais
  c.fillStyle = "#07090d";
  marcarPontos(c, x, y, w, h, [[0.06, 0.58], [0.94, 0.58], [0.96, 0.78], [0.04, 0.78]]);
  c.fill();

  c.fillStyle = "#1d2230";
  [0.43, 0.57].forEach((fx) => {
    marcarPontos(c, x, y, w, h, [[fx - 0.04, 0.70], [fx - 0.02, 0.665], [fx + 0.02, 0.665], [fx + 0.04, 0.70], [fx + 0.02, 0.735], [fx - 0.02, 0.735]]);
    c.fill();
  });

  // Lanternas angulares em "Y"
  const gl = c.createLinearGradient(0, Y(0.57), 0, Y(0.72));

  gl.addColorStop(0, l.grad[0]);
  gl.addColorStop(0.3, l.grad[1]);
  gl.addColorStop(1, l.grad[2]);
  c.fillStyle = gl;

  [1, -1].forEach((lado) => {
    const P = (fx, fy) => [lado === 1 ? fx : 1 - fx, fy];

    marcarPontos(c, x, y, w, h, [P(0.08, 0.60), P(0.40, 0.585), P(0.40, 0.625), P(0.12, 0.645)]);
    c.fill();

    marcarPontos(c, x, y, w, h, [P(0.22, 0.625), P(0.30, 0.625), P(0.36, 0.735), P(0.30, 0.735)]);
    c.fill();

    c.fillStyle = l.led;
    marcarPontos(c, x, y, w, h, [P(0.11, 0.607), P(0.38, 0.595), P(0.38, 0.605), P(0.115, 0.618)]);
    c.fill();
    c.fillStyle = gl;
  });

  // Difusor em degraus com aletas
  c.fillStyle = "#030509";
  marcarPontos(c, x, y, w, h, [[0.10, 0.80], [0.90, 0.80], [0.80, 0.985], [0.20, 0.985]]);
  c.fill();

  c.fillStyle = "#4b5260";
  [0.28, 0.38, 0.62, 0.72].forEach((fx) => {
    marcarPontos(c, x, y, w, h, [[fx - 0.008, 0.83], [fx + 0.008, 0.83], [fx + 0.012, 0.975], [fx - 0.012, 0.975]]);
    c.fill();
  });

  // Dois escapes centrais, um sobre o outro lado a lado
  desenharEscapeRedondo(c, X(0.435), Y(0.865), w * 0.04);
  desenharEscapeRedondo(c, X(0.565), Y(0.865), w * 0.04);

  desenharPlacaDoEstilo(c, x, y, w, h, 0.43, 0.745, 0.14, 0.06);
}

// -----------------------------------------------------
// MUSCULAR — muscle car largo e quadrado
// -----------------------------------------------------

function desenharCarroMuscular(c, x, y, w, h, carro) {
  const p = carro.paleta;
  const l = p.lanterna;
  const X = (f) => x + w * f;
  const Y = (f) => y + h * f;
  const corpo = degradeDoCorpo(c, x, y, w, p);

  // Ombros largos e quadrados
  c.fillStyle = corpo;
  c.beginPath();
  c.moveTo(X(0.10), Y(0.40));
  c.lineTo(X(0.90), Y(0.40));
  c.quadraticCurveTo(X(0.99), Y(0.42), X(0.99), Y(0.54));
  c.lineTo(X(0.985), Y(0.80));
  c.quadraticCurveTo(X(0.98), Y(0.88), X(0.92), Y(0.89));
  c.lineTo(X(0.08), Y(0.89));
  c.quadraticCurveTo(X(0.02), Y(0.88), X(0.015), Y(0.80));
  c.lineTo(X(0.01), Y(0.54));
  c.quadraticCurveTo(X(0.01), Y(0.42), X(0.10), Y(0.40));
  c.closePath();
  c.fill();

  c.strokeStyle = p.contorno;
  c.lineWidth = 1.8;
  c.stroke();

  // Cabine baixa de teto reto
  c.fillStyle = corpo;
  marcarPontos(c, x, y, w, h, [[0.20, 0.42], [0.25, 0.115], [0.75, 0.115], [0.80, 0.42]]);
  c.fill();

  c.strokeStyle = p.contorno;
  c.beginPath();
  c.moveTo(X(0.20), Y(0.42));
  c.lineTo(X(0.25), Y(0.115));
  c.lineTo(X(0.75), Y(0.115));
  c.lineTo(X(0.80), Y(0.42));
  c.stroke();

  // Listras dobradas sobre teto e traseira
  desenharListraDoCarro(c, x, Y(0.12), w, h * 0.05, carro.listra);

  // Vidro traseiro largo e quase reto
  c.fillStyle = degradeDoVidro(c, y, h, 0.17, 0.42);
  marcarPontos(c, x, y, w, h, [[0.285, 0.185], [0.715, 0.185], [0.765, 0.395], [0.235, 0.395]]);
  c.fill();

  c.strokeStyle = p.vidroBorda;
  c.lineWidth = 1.5;
  c.stroke();

  c.fillStyle = "rgba(105, 178, 218, 0.3)";
  marcarPontos(c, x, y, w, h, [[0.31, 0.205], [0.43, 0.205], [0.37, 0.37], [0.27, 0.37]]);
  c.fill();

  // Rabo de pato e tampa do porta-malas
  c.fillStyle = "#12151c";
  marcarPontos(c, x, y, w, h, [[0.07, 0.395], [0.93, 0.395], [0.96, 0.44], [0.04, 0.44]]);
  c.fill();

  c.fillStyle = p.corpo[3];
  c.fillRect(X(0.10), Y(0.40), w * 0.80, h * 0.008);

  c.fillStyle = p.reflexoTampa;
  c.fillRect(X(0.10), Y(0.455), w * 0.80, h * 0.014);

  desenharListraDoCarro(c, x, Y(0.44), w, h * 0.11, carro.listra);

  // Painel preto com as quatro lanternas redondas
  c.fillStyle = "#08090d";
  c.beginPath();
  c.roundRect(X(0.05), Y(0.545), w * 0.90, h * 0.17, h * 0.02);
  c.fill();

  [0.15, 0.275, 0.725, 0.85].forEach((fx) => desenharLuzRedonda(c, X(fx), Y(0.63), w * 0.048, l));

  desenharPlacaDoEstilo(c, x, y, w, h, 0.405, 0.575, 0.19, 0.088);

  // Para-choque grosso com entrada de ar central
  const gb = c.createLinearGradient(0, Y(0.73), 0, Y(0.89));

  gb.addColorStop(0, p.fundoParachoque);
  gb.addColorStop(0.4, "#262a34");
  gb.addColorStop(1, "#06070b");
  c.fillStyle = gb;
  c.beginPath();
  c.roundRect(X(0.04), Y(0.73), w * 0.92, h * 0.15, h * 0.03);
  c.fill();

  c.fillStyle = "#030409";
  c.fillRect(X(0.36), Y(0.775), w * 0.28, h * 0.06);

  c.strokeStyle = "#4b5260";
  c.lineWidth = 1;

  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.moveTo(X(0.37), Y(0.79 + i * 0.012));
    c.lineTo(X(0.63), Y(0.79 + i * 0.012));
    c.stroke();
  }

  // Escapes grossos nas pontas
  desenharEscapeRedondo(c, X(0.235), Y(0.87), w * 0.05);
  desenharEscapeRedondo(c, X(0.765), Y(0.87), w * 0.05);
}

// -----------------------------------------------------
// HIPER — formas curvas, metade de baixo em carbono, espinha central
// -----------------------------------------------------

function desenharCarroHiper(c, x, y, w, h, carro) {
  const p = carro.paleta;
  const l = p.lanterna;
  const X = (f) => x + w * f;
  const Y = (f) => y + h * f;

  // Carroceria toda curva
  const corpoPath = () => {
    c.beginPath();
    c.moveTo(X(0.30), Y(0.045));
    c.bezierCurveTo(X(0.40), Y(0.02), X(0.60), Y(0.02), X(0.70), Y(0.045));
    c.bezierCurveTo(X(0.84), Y(0.09), X(0.95), Y(0.22), X(0.985), Y(0.46));
    c.bezierCurveTo(X(1.0), Y(0.62), X(0.99), Y(0.78), X(0.93), Y(0.89));
    c.quadraticCurveTo(X(0.88), Y(0.95), X(0.80), Y(0.95));
    c.lineTo(X(0.20), Y(0.95));
    c.quadraticCurveTo(X(0.12), Y(0.95), X(0.07), Y(0.89));
    c.bezierCurveTo(X(0.01), Y(0.78), X(0.0), Y(0.62), X(0.015), Y(0.46));
    c.bezierCurveTo(X(0.05), Y(0.22), X(0.16), Y(0.09), X(0.30), Y(0.045));
    c.closePath();
  };

  c.fillStyle = degradeDoCorpo(c, x, y, w, p);
  corpoPath();
  c.fill();

  // Metade de baixo em carbono escuro (dois tons)
  c.save();
  corpoPath();
  c.clip();

  const carbono = c.createLinearGradient(0, Y(0.50), 0, Y(0.95));

  carbono.addColorStop(0, "#1b1e27");
  carbono.addColorStop(0.5, "#0d0f15");
  carbono.addColorStop(1, "#050609");
  c.fillStyle = carbono;

  c.beginPath();
  c.moveTo(X(-0.02), Y(0.54));
  c.quadraticCurveTo(X(0.5), Y(0.60), X(1.02), Y(0.54));
  c.lineTo(X(1.02), Y(1.0));
  c.lineTo(X(-0.02), Y(1.0));
  c.closePath();
  c.fill();

  // Trama do carbono
  c.strokeStyle = "rgba(255,255,255,0.045)";
  c.lineWidth = 1;

  for (let i = -8; i < 14; i++) {
    c.beginPath();
    c.moveTo(X(i * 0.08), Y(0.5));
    c.lineTo(X(i * 0.08 + 0.4), Y(1.0));
    c.stroke();
  }

  c.restore();

  c.strokeStyle = p.contorno;
  c.lineWidth = 1.8;
  corpoPath();
  c.stroke();

  // Vidro pequeno e oval
  c.fillStyle = degradeDoVidro(c, y, h, 0.09, 0.32);
  c.beginPath();
  c.moveTo(X(0.34), Y(0.10));
  c.quadraticCurveTo(X(0.5), Y(0.07), X(0.66), Y(0.10));
  c.lineTo(X(0.75), Y(0.29));
  c.quadraticCurveTo(X(0.5), Y(0.33), X(0.25), Y(0.29));
  c.closePath();
  c.fill();

  c.strokeStyle = p.vidroBorda;
  c.lineWidth = 1.4;
  c.stroke();

  c.fillStyle = "rgba(105, 178, 218, 0.3)";
  c.beginPath();
  c.moveTo(X(0.35), Y(0.13));
  c.lineTo(X(0.45), Y(0.115));
  c.lineTo(X(0.40), Y(0.25));
  c.lineTo(X(0.31), Y(0.255));
  c.closePath();
  c.fill();

  // Reflexos nos ombros
  c.strokeStyle = p.reflexoFinal;
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(X(0.08), Y(0.42));
  c.quadraticCurveTo(X(0.13), Y(0.22), X(0.28), Y(0.12));
  c.moveTo(X(0.92), Y(0.42));
  c.quadraticCurveTo(X(0.87), Y(0.22), X(0.72), Y(0.12));
  c.stroke();

  // Espinha central: a nervura na cor do carro, do teto ao rabo
  const espinha = c.createLinearGradient(X(0.46), 0, X(0.54), 0);

  espinha.addColorStop(0, p.corpo[2]);
  espinha.addColorStop(0.5, p.corpo[4]);
  espinha.addColorStop(1, p.corpo[2]);
  c.fillStyle = espinha;

  c.beginPath();
  c.moveTo(X(0.475), Y(0.30));
  c.lineTo(X(0.525), Y(0.30));
  c.lineTo(X(0.54), Y(0.93));
  c.lineTo(X(0.46), Y(0.93));
  c.closePath();
  c.fill();

  desenharListraDoCarro(c, x, Y(0.30), w, h * 0.2, carro.listra);

  // Barra de luz contínua, de ponta a ponta
  c.fillStyle = l.caixa;
  c.beginPath();
  c.roundRect(X(0.05), Y(0.545), w * 0.90, h * 0.05, h * 0.025);
  c.fill();

  const barra = c.createLinearGradient(0, Y(0.55), 0, Y(0.59));

  barra.addColorStop(0, l.grad[0]);
  barra.addColorStop(0.4, l.grad[1]);
  barra.addColorStop(1, l.grad[2]);
  c.fillStyle = barra;
  c.beginPath();
  c.roundRect(X(0.065), Y(0.552), w * 0.87, h * 0.036, h * 0.018);
  c.fill();

  c.fillStyle = l.led;
  c.fillRect(X(0.10), Y(0.563), w * 0.80, h * 0.007);

  // A espinha cruza a barra
  c.fillStyle = espinha;
  c.fillRect(X(0.47), Y(0.54), w * 0.06, h * 0.06);

  // Placa em cima da espinha
  desenharPlacaDoEstilo(c, x, y, w, h, 0.42, 0.635, 0.16, 0.075);

  // Escapes: um oval grande no centro e dois menores
  const ge = c.createLinearGradient(0, Y(0.80), 0, Y(0.92));

  ge.addColorStop(0, "#cfd6de");
  ge.addColorStop(0.4, "#444d5a");
  ge.addColorStop(1, "#07090d");
  c.fillStyle = ge;
  c.beginPath();
  c.roundRect(X(0.30), Y(0.80), w * 0.40, h * 0.105, h * 0.04);
  c.fill();

  c.fillStyle = "#04060a";
  c.beginPath();
  c.roundRect(X(0.32), Y(0.815), w * 0.36, h * 0.075, h * 0.03);
  c.fill();

  [0.375, 0.458, 0.542, 0.625].forEach((fx) => desenharEscapeRedondo(c, X(fx), Y(0.8525), w * 0.028));
}

// -----------------------------------------------------
// FURTIVO — painéis angulares e lanterna em fenda
// -----------------------------------------------------

function desenharCarroFurtivo(c, x, y, w, h, carro) {
  const p = carro.paleta;
  const l = p.lanterna;
  const X = (f) => x + w * f;
  const Y = (f) => y + h * f;

  const contorno = [
    [0.29, 0.09], [0.71, 0.09], [0.87, 0.22], [0.995, 0.48], [0.975, 0.80],
    [0.90, 0.94], [0.10, 0.94], [0.025, 0.80], [0.005, 0.48], [0.13, 0.22],
  ];

  c.fillStyle = degradeDoCorpo(c, x, y, w, p);
  marcarPontos(c, x, y, w, h, contorno);
  c.fill();

  // Painéis: cada faceta com um tom diferente, como uma peça dobrada
  const facetas = [
    { cor: p.corpo[3], pts: [[0.29, 0.09], [0.71, 0.09], [0.60, 0.20], [0.40, 0.20]] },
    { cor: p.corpo[1], pts: [[0.29, 0.09], [0.40, 0.20], [0.17, 0.34], [0.13, 0.22]] },
    { cor: p.corpo[1], pts: [[0.71, 0.09], [0.87, 0.22], [0.83, 0.34], [0.60, 0.20]] },
    { cor: p.corpo[2], pts: [[0.13, 0.22], [0.17, 0.34], [0.03, 0.55], [0.005, 0.48]] },
    { cor: p.corpo[2], pts: [[0.87, 0.22], [0.995, 0.48], [0.97, 0.55], [0.83, 0.34]] },
    { cor: p.corpo[2], pts: [[0.40, 0.20], [0.60, 0.20], [0.83, 0.34], [0.17, 0.34]] },
  ];

  facetas.forEach((f) => {
    c.fillStyle = f.cor;
    marcarPontos(c, x, y, w, h, f.pts);
    c.fill();
  });

  c.strokeStyle = p.reflexoFinal;
  c.lineWidth = 1.2;

  facetas.forEach((f) => {
    marcarPontos(c, x, y, w, h, f.pts);
    c.stroke();
  });

  c.strokeStyle = p.contorno;
  c.lineWidth = 1.8;
  marcarPontos(c, x, y, w, h, contorno);
  c.stroke();

  // Vidro: um hexágono achatado
  c.fillStyle = degradeDoVidro(c, y, h, 0.19, 0.33);
  marcarPontos(c, x, y, w, h, [[0.36, 0.21], [0.64, 0.21], [0.76, 0.31], [0.24, 0.31]]);
  c.fill();

  c.strokeStyle = p.vidroBorda;
  c.lineWidth = 1.3;
  c.stroke();

  // Listra central em duas partes (teto e traseira)
  desenharListraDoCarro(c, x, Y(0.09), w, h * 0.11, carro.listra);
  desenharListraDoCarro(c, x, Y(0.34), w, h * 0.20, carro.listra);

  // Painel traseiro escuro
  c.fillStyle = "#07090d";
  marcarPontos(c, x, y, w, h, [[0.17, 0.54], [0.83, 0.54], [0.975, 0.80], [0.90, 0.94], [0.10, 0.94], [0.025, 0.80]]);
  c.fill();

  c.strokeStyle = p.corpo[2];
  c.lineWidth = 1.2;
  marcarPontos(c, x, y, w, h, [[0.17, 0.54], [0.83, 0.54], [0.975, 0.80], [0.90, 0.94], [0.10, 0.94], [0.025, 0.80]]);
  c.stroke();

  // Lanterna em fenda: uma linha fina de ponta a ponta, com um corte no meio
  const fenda = c.createLinearGradient(0, Y(0.575), 0, Y(0.625));

  fenda.addColorStop(0, l.grad[0]);
  fenda.addColorStop(0.4, l.grad[1]);
  fenda.addColorStop(1, l.grad[2]);
  c.fillStyle = fenda;

  marcarPontos(c, x, y, w, h, [[0.12, 0.60], [0.46, 0.575], [0.46, 0.612], [0.14, 0.632]]);
  c.fill();
  marcarPontos(c, x, y, w, h, [[0.88, 0.60], [0.54, 0.575], [0.54, 0.612], [0.86, 0.632]]);
  c.fill();

  c.fillStyle = l.led;
  marcarPontos(c, x, y, w, h, [[0.16, 0.603], [0.44, 0.583], [0.44, 0.592], [0.17, 0.612]]);
  c.fill();
  marcarPontos(c, x, y, w, h, [[0.84, 0.603], [0.56, 0.583], [0.56, 0.592], [0.83, 0.612]]);
  c.fill();

  // Difusor em ponta e um escape hexagonal no centro
  c.fillStyle = "#030509";
  marcarPontos(c, x, y, w, h, [[0.22, 0.80], [0.78, 0.80], [0.68, 0.985], [0.32, 0.985]]);
  c.fill();

  c.fillStyle = "#4b5260";
  marcarPontos(c, x, y, w, h, [[0.485, 0.82], [0.515, 0.82], [0.52, 0.975], [0.48, 0.975]]);
  c.fill();

  const ge = c.createLinearGradient(0, Y(0.83), 0, Y(0.90));

  ge.addColorStop(0, "#cfd6de");
  ge.addColorStop(0.5, "#454e5b");
  ge.addColorStop(1, "#07090d");
  c.fillStyle = ge;
  marcarPontos(c, x, y, w, h, [[0.43, 0.865], [0.46, 0.83], [0.54, 0.83], [0.57, 0.865], [0.54, 0.90], [0.46, 0.90]]);
  c.fill();

  c.fillStyle = "#04060a";
  marcarPontos(c, x, y, w, h, [[0.45, 0.865], [0.47, 0.842], [0.53, 0.842], [0.55, 0.865], [0.53, 0.888], [0.47, 0.888]]);
  c.fill();

  desenharPlacaDoEstilo(c, x, y, w, h, 0.42, 0.67, 0.16, 0.075);
}

// -----------------------------------------------------
// TABELA DE ESTILOS
// -----------------------------------------------------
//   luzes:   posições (fração da largura) onde as lanternas brilham, e luzY (fração da altura)
//   escapes: onde saem as chamas do turbo (fração da caixa)
// O estilo "esportivo" (Rubro) não está aqui: usa as funções originais de player-carroceria.js.

const ESTILOS_DE_CARRO = {
  classico: {
    desenhar: desenharCarroClassico,
    luzes: [0.14, 0.86], luzY: 0.605, brilho: 0.9,
    escapes: [[0.30, 0.90], [0.70, 0.90]],
  },
  cunha: {
    desenhar: desenharCarroEmCunha,
    luzes: [0.22, 0.78], luzY: 0.615, brilho: 1,
    escapes: [[0.435, 0.90], [0.565, 0.90]],
  },
  muscular: {
    desenhar: desenharCarroMuscular,
    luzes: [0.15, 0.275, 0.725, 0.85], luzY: 0.63, brilho: 0.72,
    escapes: [[0.235, 0.91], [0.765, 0.91]],
  },
  hiper: {
    desenhar: desenharCarroHiper,
    luzes: [0.2, 0.5, 0.8], luzY: 0.57, brilho: 0.8,
    escapes: [[0.39, 0.90], [0.61, 0.90]],
  },
  furtivo: {
    desenhar: desenharCarroFurtivo,
    luzes: [0.25, 0.75], luzY: 0.60, brilho: 1,
    escapes: [[0.47, 0.90], [0.53, 0.90]],
  },
};

// O estilo do carro, ou null para o desenho original (Rubro)
function estiloDoCarro(carro) {
  return (carro && ESTILOS_DE_CARRO[carro.estilo]) || null;
}
//@@ARQUIVO js/carros/player-detalhes.js
// =====================================================
// RETRO TURBO RACER
// Detalhes, rodas e acabamentos do jogador
// =====================================================

function drawPlayerBase(c, x, y, w, h, carro) {
  const p = carro.paleta;

  // -----------------------------------------------------
  // SOMBRA
  // -----------------------------------------------------

  const shadow = c.createRadialGradient(
    x + w * 0.5, y + h * 0.88, 2,
    x + w * 0.5, y + h * 0.88, w * 0.58
  );

  shadow.addColorStop(0, "rgba(0,0,0,0.65)");
  shadow.addColorStop(1, "rgba(0,0,0,0)");

  c.fillStyle = shadow;

  c.beginPath();
  c.ellipse(
    x + w * 0.5,
    y + h * 0.88,
    w * 0.58,
    h * 0.11,
    0, 0, Math.PI * 2
  );
  c.fill();

  // -----------------------------------------------------
  // RODAS TRASEIRAS
  // -----------------------------------------------------

  function drawWheel(wx) {
    const wheelGradient = c.createLinearGradient(
      wx, y + h * 0.48,
      wx + w * 0.16, y + h * 0.48
    );

    wheelGradient.addColorStop(0, "#030407");
    wheelGradient.addColorStop(0.45, "#252a32");
    wheelGradient.addColorStop(0.75, "#090b10");
    wheelGradient.addColorStop(1, "#020305");

    c.fillStyle = wheelGradient;

    c.beginPath();
    c.roundRect(
      wx, y + h * 0.47,
      w * 0.17, h * 0.40,
      w * 0.035
    );
    c.fill();

    c.strokeStyle = "#414751";
    c.lineWidth = 1;
    c.stroke();

    // Faixa colorida da oficina (4.5.0)
    if (carro.rodas && typeof desenharFaixaDaRoda === "function") desenharFaixaDaRoda(c, wx, y, w, h, carro.rodas);

    // Sulcos externos
    c.strokeStyle = "#080a0e";
    c.beginPath();

    c.moveTo(
      wx + w * 0.035,
      y + h * 0.52
    );

    c.lineTo(
      wx + w * 0.035,
      y + h * 0.82
    );

    c.moveTo(
      wx + w * 0.135,
      y + h * 0.52
    );

    c.lineTo(
      wx + w * 0.135,
      y + h * 0.82
    );

    c.stroke();
  }

  drawWheel(x + w * 0.015);
  drawWheel(x + w * 0.815);

  // -----------------------------------------------------
  // DIFUSOR E FUNDO DA CARROCERIA
  // -----------------------------------------------------

  const lowerGradient = c.createLinearGradient(
    x, y + h * 0.65,
    x, y + h
  );

  lowerGradient.addColorStop(0, p.fundoBase);
  lowerGradient.addColorStop(0.5, "#181a22");
  lowerGradient.addColorStop(1, "#050609");

  c.fillStyle = lowerGradient;

  c.beginPath();
  c.moveTo(x + w * 0.12, y + h * 0.43);
  c.lineTo(x + w * 0.88, y + h * 0.43);
  c.lineTo(x + w * 0.99, y + h * 0.82);
  c.lineTo(x + w * 0.89, y + h * 0.97);
  c.lineTo(x + w * 0.11, y + h * 0.97);
  c.lineTo(x + w * 0.01, y + h * 0.82);
  c.closePath();
  c.fill();
}


// =====================================================
// DETALHES TRASEIROS
// =====================================================

function drawPlayerRearDetails(c, x, y, w, h, carro) {
  const p = carro.paleta;

  // -----------------------------------------------------
  // PARA-CHOQUE ESPORTIVO
  // -----------------------------------------------------

  const bumperGradient = c.createLinearGradient(
    x, y + h * 0.74,
    x, y + h * 0.91
  );

  bumperGradient.addColorStop(0, p.fundoParachoque);
  bumperGradient.addColorStop(0.35, "#252832");
  bumperGradient.addColorStop(0.7, "#11141c");
  bumperGradient.addColorStop(1, "#050609");

  c.fillStyle = bumperGradient;

  c.beginPath();
  c.moveTo(x + w * 0.055, y + h * 0.745);
  c.quadraticCurveTo(
    x + w * 0.5, y + h * 0.79,
    x + w * 0.945, y + h * 0.745
  );
  c.lineTo(x + w * 0.97, y + h * 0.87);
  c.lineTo(x + w * 0.86, y + h * 0.94);
  c.lineTo(x + w * 0.14, y + h * 0.94);
  c.lineTo(x + w * 0.03, y + h * 0.87);
  c.closePath();
  c.fill();

  // Filete metálico
  c.strokeStyle = "#717987";
  c.lineWidth = 1;

  c.beginPath();
  c.moveTo(x + w * 0.10, y + h * 0.79);
  c.quadraticCurveTo(
    x + w * 0.5, y + h * 0.82,
    x + w * 0.90, y + h * 0.79
  );
  c.stroke();

  // -----------------------------------------------------
  // DIFUSOR TRASEIRO
  // -----------------------------------------------------

  c.fillStyle = "#030509";

  c.beginPath();
  c.moveTo(x + w * 0.27, y + h * 0.86);
  c.lineTo(x + w * 0.73, y + h * 0.86);
  c.lineTo(x + w * 0.66, y + h * 0.98);
  c.lineTo(x + w * 0.34, y + h * 0.98);
  c.closePath();
  c.fill();

  // Aletas
  c.fillStyle = "#555e6c";

  c.beginPath();
  c.moveTo(x + w * 0.37, y + h * 0.88);
  c.lineTo(x + w * 0.40, y + h * 0.88);
  c.lineTo(x + w * 0.39, y + h * 0.96);
  c.lineTo(x + w * 0.36, y + h * 0.96);
  c.closePath();
  c.fill();

  c.beginPath();
  c.moveTo(x + w * 0.485, y + h * 0.88);
  c.lineTo(x + w * 0.515, y + h * 0.88);
  c.lineTo(x + w * 0.515, y + h * 0.96);
  c.lineTo(x + w * 0.485, y + h * 0.96);
  c.closePath();
  c.fill();

  c.beginPath();
  c.moveTo(x + w * 0.60, y + h * 0.88);
  c.lineTo(x + w * 0.63, y + h * 0.88);
  c.lineTo(x + w * 0.64, y + h * 0.96);
  c.lineTo(x + w * 0.61, y + h * 0.96);
  c.closePath();
  c.fill();

  // -----------------------------------------------------
  // ESCAPAMENTOS METÁLICOS
  // -----------------------------------------------------

  function drawExhaust(ex) {
    const exhaustGradient = c.createLinearGradient(
      ex, y + h * 0.88,
      ex, y + h * 0.95
    );

    exhaustGradient.addColorStop(0, "#c4ccd5");
    exhaustGradient.addColorStop(0.4, "#424b58");
    exhaustGradient.addColorStop(1, "#090c12");

    c.fillStyle = exhaustGradient;

    c.beginPath();
    c.roundRect(
      ex,
      y + h * 0.885,
      w * 0.12,
      h * 0.065,
      2
    );
    c.fill();

    c.fillStyle = "#05070b";
    c.fillRect(
      ex + w * 0.018,
      y + h * 0.90,
      w * 0.084,
      h * 0.035
    );

    c.strokeStyle = "#d3dae2";
    c.lineWidth = 0.8;

    c.strokeRect(
      ex,
      y + h * 0.885,
      w * 0.12,
      h * 0.065
    );
  }

  drawExhaust(x + w * 0.13);
  drawExhaust(x + w * 0.75);

  // -----------------------------------------------------
  // REFLEXOS FINAIS DA CARROCERIA
  // -----------------------------------------------------

  c.strokeStyle = p.reflexoFinal;
  c.lineWidth = 1.2;

  c.beginPath();
  c.moveTo(x + w * 0.12, y + h * 0.30);
  c.quadraticCurveTo(
    x + w * 0.15, y + h * 0.22,
    x + w * 0.27, y + h * 0.16
  );
  c.stroke();

  c.beginPath();
  c.moveTo(x + w * 0.88, y + h * 0.30);
  c.quadraticCurveTo(
    x + w * 0.85, y + h * 0.22,
    x + w * 0.73, y + h * 0.16
  );
  c.stroke();
}
//@@ARQUIVO js/carros/player-carroceria.js
// =====================================================
// RETRO TURBO RACER
// Carroceria do jogador
// =====================================================

function drawPlayerBody(c, x, y, w, h, carro) {
  const p = carro.paleta;

  // -----------------------------------------------------
  // CARROCERIA PRINCIPAL — SILHUETA LARGA
  // -----------------------------------------------------

  const bodyGradient = c.createLinearGradient(
    x, y, x + w, y
  );

  bodyGradient.addColorStop(0, p.corpo[0]);
  bodyGradient.addColorStop(0.10, p.corpo[1]);
  bodyGradient.addColorStop(0.24, p.corpo[2]);
  bodyGradient.addColorStop(0.42, p.corpo[3]);
  bodyGradient.addColorStop(0.50, p.corpo[4]);
  bodyGradient.addColorStop(0.58, p.corpo[3]);
  bodyGradient.addColorStop(0.76, p.corpo[2]);
  bodyGradient.addColorStop(0.90, p.corpo[1]);
  bodyGradient.addColorStop(1, p.corpo[0]);

  c.fillStyle = bodyGradient;

  c.beginPath();
  c.moveTo(x + w * 0.27, y + h * 0.035);
  c.lineTo(x + w * 0.73, y + h * 0.035);
  c.lineTo(x + w * 0.84, y + h * 0.12);
  c.lineTo(x + w * 0.94, y + h * 0.27);
  c.lineTo(x + w * 0.985, y + h * 0.62);
  c.lineTo(x + w * 0.97, y + h * 0.83);
  c.lineTo(x + w * 0.87, y + h * 0.96);
  c.lineTo(x + w * 0.13, y + h * 0.96);
  c.lineTo(x + w * 0.03, y + h * 0.83);
  c.lineTo(x + w * 0.015, y + h * 0.62);
  c.lineTo(x + w * 0.06, y + h * 0.27);
  c.lineTo(x + w * 0.16, y + h * 0.12);
  c.closePath();
  c.fill();

  c.strokeStyle = p.contorno;
  c.lineWidth = 1.8;
  c.stroke();

  // -----------------------------------------------------
  // VOLUME DAS LATERAIS
  // -----------------------------------------------------

  const sideGradient = c.createLinearGradient(
    x, y, x + w * 0.23, y
  );

  sideGradient.addColorStop(0, p.lateral[0]);
  sideGradient.addColorStop(0.5, p.lateral[1]);
  sideGradient.addColorStop(1, p.lateral[2]);

  c.fillStyle = sideGradient;

  c.beginPath();
  c.moveTo(x + w * 0.16, y + h * 0.15);
  c.lineTo(x + w * 0.27, y + h * 0.10);
  c.lineTo(x + w * 0.22, y + h * 0.48);
  c.lineTo(x + w * 0.13, y + h * 0.83);
  c.lineTo(x + w * 0.045, y + h * 0.80);
  c.lineTo(x + w * 0.07, y + h * 0.36);
  c.closePath();
  c.fill();

  c.save();
  c.translate(x + w, 0);
  c.scale(-1, 1);

  c.fillStyle = sideGradient;

  c.beginPath();
  c.moveTo(w * 0.16, y + h * 0.15);
  c.lineTo(w * 0.27, y + h * 0.10);
  c.lineTo(w * 0.22, y + h * 0.48);
  c.lineTo(w * 0.13, y + h * 0.83);
  c.lineTo(w * 0.045, y + h * 0.80);
  c.lineTo(w * 0.07, y + h * 0.36);
  c.closePath();
  c.fill();

  c.restore();

  // Listra de corrida no teto (o vidro e o aerofólio ficam por cima)
  desenharListraDoCarro(c, x, y + h * 0.036, w, h * 0.07, carro.listra);

  // -----------------------------------------------------
  // CABINE E VIDRO TRASEIRO
  // -----------------------------------------------------

  const glassGradient = c.createLinearGradient(
    x, y + h * 0.13,
    x, y + h * 0.43
  );

  glassGradient.addColorStop(0, "#263f55");
  glassGradient.addColorStop(0.25, "#0d2639");
  glassGradient.addColorStop(0.7, "#06131f");
  glassGradient.addColorStop(1, "#02080f");

  c.fillStyle = glassGradient;

  c.beginPath();
  c.moveTo(x + w * 0.285, y + h * 0.12);
  c.quadraticCurveTo(
    x + w * 0.5, y + h * 0.055,
    x + w * 0.715, y + h * 0.12
  );
  c.lineTo(x + w * 0.83, y + h * 0.39);
  c.quadraticCurveTo(
    x + w * 0.5, y + h * 0.45,
    x + w * 0.17, y + h * 0.39
  );
  c.closePath();
  c.fill();

  c.strokeStyle = p.vidroBorda;
  c.lineWidth = 1.5;
  c.stroke();

  // Reflexos do vidro
  c.fillStyle = "rgba(105, 178, 218, 0.35)";

  c.beginPath();
  c.moveTo(x + w * 0.32, y + h * 0.16);
  c.lineTo(x + w * 0.46, y + h * 0.13);
  c.lineTo(x + w * 0.39, y + h * 0.33);
  c.lineTo(x + w * 0.25, y + h * 0.34);
  c.closePath();
  c.fill();

  c.fillStyle = "rgba(255,255,255,0.12)";
  c.fillRect(
    x + w * 0.56,
    y + h * 0.17,
    w * 0.17,
    h * 0.018
  );

  // Coluna central
  c.fillStyle = "#07111c";
  c.fillRect(
    x + w * 0.492,
    y + h * 0.13,
    w * 0.016,
    h * 0.27
  );

  desenharAerofolioDoCarro(c, x, y, w, h, carro);

  // -----------------------------------------------------
  // TAMPA TRASEIRA E REFLEXOS
  // -----------------------------------------------------

  const trunkGradient = c.createLinearGradient(
    x, y + h * 0.40,
    x, y + h * 0.61
  );

  trunkGradient.addColorStop(0, p.tampa[0]);
  trunkGradient.addColorStop(0.45, p.tampa[1]);
  trunkGradient.addColorStop(1, p.tampa[2]);

  c.fillStyle = trunkGradient;

  c.beginPath();
  c.moveTo(x + w * 0.13, y + h * 0.42);
  c.quadraticCurveTo(
    x + w * 0.5, y + h * 0.47,
    x + w * 0.87, y + h * 0.42
  );
  c.lineTo(x + w * 0.94, y + h * 0.62);
  c.lineTo(x + w * 0.06, y + h * 0.62);
  c.closePath();
  c.fill();

  c.fillStyle = p.reflexoTampa;
  c.fillRect(
    x + w * 0.18,
    y + h * 0.46,
    w * 0.64,
    h * 0.018
  );

  // Listra de corrida na tampa do porta-malas
  desenharListraDoCarro(c, x, y + h * 0.43, w, h * 0.19, carro.listra);

  desenharLanternasDoCarro(c, x, y, w, h, carro);

  // -----------------------------------------------------
  // PLACA TRASEIRA
  // -----------------------------------------------------

  c.fillStyle = "#11151d";

  c.beginPath();
  c.roundRect(
    x + w * 0.405,
    y + h * 0.635,
    w * 0.19,
    h * 0.09,
    2
  );
  c.fill();

  c.fillStyle = "#aeb8c5";
  c.fillRect(
    x + w * 0.445,
    y + h * 0.67,
    w * 0.11,
    h * 0.012
  );
}


// =====================================================
// VARIAÇÕES DOS CARROS (aerofólio, listras e lanternas)
// =====================================================

// O Rubro usa exatamente o desenho original; os outros mudam só estes detalhes.

function desenharAerofolioDoCarro(c, x, y, w, h, carro) {
  const p = carro.paleta;

  if (carro.aerofolio === "nenhum") {
    // Rabo de pato: pequena borda na cor do carro, sem asa
    c.fillStyle = p.corpo[2];

    c.beginPath();
    c.moveTo(x + w * 0.20, y + h * 0.112);
    c.lineTo(x + w * 0.80, y + h * 0.112);
    c.lineTo(x + w * 0.85, y + h * 0.15);
    c.lineTo(x + w * 0.15, y + h * 0.15);
    c.closePath();
    c.fill();

    c.fillStyle = p.corpo[4];
    c.fillRect(x + w * 0.22, y + h * 0.116, w * 0.56, h * 0.01);
    return;
  }

  if (carro.aerofolio === "baixo") {
    // Aerofólio baixo, colado ao porta-malas
    c.fillStyle = "#171a22";

    c.beginPath();
    c.moveTo(x + w * 0.13, y + h * 0.12);
    c.lineTo(x + w * 0.87, y + h * 0.12);
    c.lineTo(x + w * 0.93, y + h * 0.15);
    c.lineTo(x + w * 0.07, y + h * 0.15);
    c.closePath();
    c.fill();

    c.fillStyle = p.corpo[3];
    c.fillRect(x + w * 0.15, y + h * 0.123, w * 0.70, h * 0.01);
    return;
  }

  // "asa" (original) e "duplo" (original com uma lâmina a mais)
  if (carro.aerofolio === "duplo") {
    c.fillStyle = "#171a22";

    c.beginPath();
    c.moveTo(x + w * 0.10, y + h * 0.065);
    c.lineTo(x + w * 0.90, y + h * 0.065);
    c.lineTo(x + w * 0.93, y + h * 0.095);
    c.lineTo(x + w * 0.07, y + h * 0.095);
    c.closePath();
    c.fill();

    c.fillStyle = p.corpo[3];
    c.fillRect(x + w * 0.12, y + h * 0.068, w * 0.76, h * 0.01);

    // Placas laterais
    c.fillStyle = "#242832";
    c.fillRect(x + w * 0.065, y + h * 0.062, w * 0.02, h * 0.10);
    c.fillRect(x + w * 0.915, y + h * 0.062, w * 0.02, h * 0.10);
  }

  c.fillStyle = "#171a22";

  c.beginPath();
  c.moveTo(x + w * 0.08, y + h * 0.105);
  c.lineTo(x + w * 0.92, y + h * 0.105);
  c.lineTo(x + w * 0.96, y + h * 0.15);
  c.lineTo(x + w * 0.04, y + h * 0.15);
  c.closePath();
  c.fill();

  c.fillStyle = "#737b88";
  c.fillRect(x + w * 0.12, y + h * 0.108, w * 0.76, h * 0.012);

  // Suportes
  c.fillStyle = "#242832";
  c.fillRect(x + w * 0.20, y + h * 0.14, w * 0.035, h * 0.075);
  c.fillRect(x + w * 0.765, y + h * 0.14, w * 0.035, h * 0.075);
}

// Listra de corrida numa faixa vertical (teto ou porta-malas): yTopo e altura da faixa
function desenharListraDoCarro(c, x, yTopo, w, altura, listra) {
  if (!listra) return;

  c.fillStyle = listra.cor;

  if (listra.tipo === "dupla") {
    c.fillRect(x + w * 0.425, yTopo, w * 0.05, altura);
    c.fillRect(x + w * 0.525, yTopo, w * 0.05, altura);
  } else {
    c.fillRect(x + w * 0.44, yTopo, w * 0.12, altura);
  }
}

function desenharLanternasDoCarro(c, x, y, w, h, carro) {
  const l = carro.paleta.lanterna;

  if (carro.lanternas === "redonda") {
    // Duas lanternas redondas de cada lado (estilo muscle car)
    [0.15, 0.275, 0.725, 0.85].forEach((fx) => {
      const cx = x + w * fx;
      const cy = y + h * 0.678;
      const raio = w * 0.05;

      c.fillStyle = l.caixa;
      c.beginPath();
      c.arc(cx, cy, raio * 1.22, 0, Math.PI * 2);
      c.fill();

      const g = c.createRadialGradient(cx - raio * 0.3, cy - raio * 0.3, 0, cx, cy, raio);
      g.addColorStop(0, l.grad[0]);
      g.addColorStop(0.45, l.grad[1]);
      g.addColorStop(1, l.grad[2]);
      c.fillStyle = g;
      c.beginPath();
      c.arc(cx, cy, raio, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = l.led;
      c.beginPath();
      c.arc(cx - raio * 0.25, cy - raio * 0.3, raio * 0.22, 0, Math.PI * 2);
      c.fill();
    });

    return;
  }

  // "classica" (original) e "barra" (original com faixa de LED ligando as lanternas)
  c.fillStyle = l.caixa;
  c.fillRect(x + w * 0.055, y + h * 0.625, w * 0.37, h * 0.105);
  c.fillRect(x + w * 0.575, y + h * 0.625, w * 0.37, h * 0.105);

  const lightGradient = c.createLinearGradient(x, y + h * 0.63, x, y + h * 0.72);

  lightGradient.addColorStop(0, l.grad[0]);
  lightGradient.addColorStop(0.25, l.grad[1]);
  lightGradient.addColorStop(1, l.grad[2]);

  c.fillStyle = lightGradient;

  c.beginPath();
  c.roundRect(x + w * 0.075, y + h * 0.635, w * 0.33, h * 0.075, h * 0.025);
  c.fill();

  c.beginPath();
  c.roundRect(x + w * 0.595, y + h * 0.635, w * 0.33, h * 0.075, h * 0.025);
  c.fill();

  // Faixa de LED
  c.fillStyle = l.led;
  c.fillRect(x + w * 0.105, y + h * 0.65, w * 0.27, h * 0.012);
  c.fillRect(x + w * 0.625, y + h * 0.65, w * 0.27, h * 0.012);

  if (carro.lanternas === "barra") {
    // Barra de LED contínua sob o porta-malas, de ponta a ponta
    c.fillStyle = l.grad[1];
    c.fillRect(x + w * 0.07, y + h * 0.608, w * 0.86, h * 0.014);

    c.fillStyle = l.led;
    c.fillRect(x + w * 0.10, y + h * 0.612, w * 0.80, h * 0.005);
  }
}
//@@ARQUIVO js/carros/visao-lateral.js
/* js/carros/visao-lateral.js
   O carro MOSTRA O LADO ao fazer a curva (4.14.0): ao esterçar (ou quando a curva da pista o empurra),
   ele gira um pouco, como se virasse a frente para dentro da curva. Visto de trás, isso mostra a
   lateral do lado para onde ele vira (curva à direita → lateral direita) e estreita a traseira.
   É só visual: a hitbox, a física e a velocidade não dependem disso.
*/

const VISAO_LATERAL = {
  maxima: 0.45,        // giro máximo (rad ≈ 26°)
  porVolante: 0.42,    // quanto o volante (-1 a 1) gira o carro
  porCurva: 14,        // quanto a curvatura da pista sob o carro o gira
  suavidade: 0.14,     // por quadro (60 fps): vai e volta sem tranco
  profundidade: 0.62,  // comprimento do carro em larguras (quanto de lateral aparece)
};

// Chamada uma vez por quadro (game/loop.js)
function atualizarVisaoLateral(dt) {
  // Na derrapagem do óleo quem gira o carro é a guinada
  const alvo = player.derrapagem > 0 ? 0 : Math.max(
    -VISAO_LATERAL.maxima,
    Math.min(VISAO_LATERAL.maxima, player.steer * VISAO_LATERAL.porVolante + curvaturaSobOJogador() * VISAO_LATERAL.porCurva),
  );

  player.visaoLateral += (alvo - player.visaoLateral) * Math.min(1, VISAO_LATERAL.suavidade * dt);

  if (Math.abs(player.visaoLateral) < 0.002 && alvo === 0) player.visaoLateral = 0;
}

// Lateral do carro (um paralelogramo em perspectiva, mais baixo e estreito na ponta de trás para a frente),
// desenhada ANTES da traseira, que a cobre na aresta de encontro. lado: +1 direita, -1 esquerda.
function desenharLateralDoCarro(c, x, y, w, h, carro, giro) {
  const lado = Math.sign(giro);
  const seno = Math.sin(Math.abs(giro));
  const largura = w * VISAO_LATERAL.profundidade * seno;

  if (largura < 0.6) return;

  const p = carro.paleta;
  const borda = lado > 0 ? x + w * 0.97 : x + w * 0.03;       // aresta da traseira onde a lateral começa
  const ponta = borda + lado * largura;                         // aresta distante (frente do carro)
  const encolhe = Math.min(0.3, seno * 0.75);                   // a frente é mais longe: menor e mais alta

  const topoPerto = y + h * 0.3;
  const baixoPerto = y + h * 0.9;
  const topoLonge = topoPerto + (baixoPerto - topoPerto) * encolhe * 0.9;
  const baixoLonge = baixoPerto - (baixoPerto - topoPerto) * encolhe * 0.7;

  c.save();

  // Lateral da carroceria: escura perto do chão e clara no ombro (mesma "escada" de cores da pintura)
  const g = c.createLinearGradient(0, topoPerto, 0, baixoPerto);
  g.addColorStop(0, p.lateral[2]);
  g.addColorStop(0.5, p.lateral[1]);
  g.addColorStop(1, p.lateral[0]);

  c.fillStyle = g;
  c.strokeStyle = p.contorno || p.lateral[0];
  c.lineWidth = Math.max(1, w * 0.012);
  c.beginPath();
  c.moveTo(borda, topoPerto);
  c.lineTo(ponta, topoLonge);
  c.lineTo(ponta, baixoLonge);
  c.lineTo(borda, baixoPerto);
  c.closePath();
  c.fill();
  c.stroke();

  // Janela lateral (faixa escura) e linha de ombro (brilho)
  c.fillStyle = p.vidroBorda;
  c.beginPath();
  c.moveTo(borda + lado * largura * 0.08, topoPerto + (baixoPerto - topoPerto) * 0.1);
  c.lineTo(borda + lado * largura * 0.86, topoLonge + (baixoLonge - topoLonge) * 0.1);
  c.lineTo(borda + lado * largura * 0.86, topoLonge + (baixoLonge - topoLonge) * 0.34);
  c.lineTo(borda + lado * largura * 0.08, topoPerto + (baixoPerto - topoPerto) * 0.36);
  c.closePath();
  c.fill();

  c.strokeStyle = p.reflexoTampa;
  c.lineWidth = Math.max(1, w * 0.014);
  c.beginPath();
  c.moveTo(borda + lado * largura * 0.04, topoPerto + (baixoPerto - topoPerto) * 0.5);
  c.lineTo(borda + lado * largura * 0.92, topoLonge + (baixoLonge - topoLonge) * 0.5);
  c.stroke();

  // Roda: duas elipses (pneu e aro) na parte de baixo da lateral, achatadas pelo ângulo
  const rx = largura * 0.2;
  const ry = (baixoPerto - topoPerto) * 0.3;
  const rodaX = borda + lado * largura * 0.52;
  const rodaY = baixoPerto - (baixoPerto - baixoLonge) * 0.52 - ry * 0.25;

  c.fillStyle = "#14161c";
  c.beginPath();
  c.ellipse(rodaX, rodaY, Math.max(1, rx), ry, 0, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = carro.rodas || "#9aa4b2";
  c.beginPath();
  c.ellipse(rodaX, rodaY, Math.max(0.6, rx * 0.5), ry * 0.55, 0, 0, Math.PI * 2);
  c.fill();

  c.restore();
}
//@@ARQUIVO js/carros/player.js
// =====================================================
// RETRO TURBO RACER
// Carro do jogador — posição projetada e desenho final (carros em carros/catalogo.js)
// =====================================================

// Caixa visual do carro, derivada da MESMA perspectiva da pista.
// A largura é uma fração da faixa (PLAYER_WORLD_WIDTH), então o carro
// tem sempre proporção coerente com o asfalto.
function obterCaixaDoJogador() {
  const s = projScale(PLAYER_Z);

  const w = projLen(PLAYER_WORLD_WIDTH, s);
  const h = w * 0.955;
  const cx = projX(player.worldX, s);

  return {
    x: cx - w / 2,
    y: PLAYER_GROUND_Y - h * 0.9,   // pneus tocam o asfalto em PLAYER_GROUND_Y
    w,
    h,
    cx,
  };
}

// Mantém player.x/y em sincronia com a posição projetada
function atualizarPosicaoDoJogador() {
  const caixa = obterCaixaDoJogador();

  player.x = caixa.cx - player.width / 2;
  player.y = caixa.y + caixa.h - player.height;
}

function drawPlayer() {
  const { x, y, w, h, cx } = obterCaixaDoJogador();

  const carro = carroComAparencia(carroAtual());
  const brilho = carro.paleta.lanterna.brilho;

  const vibracao = Math.sin(performance.now() / 26) * 0.35 * gameState.speedEffect;
  const turbo = gameState.isTurboActive;

  // Reflexo das lanternas e sombra no asfalto (sob o carro)
  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  const refl = ctx.createRadialGradient(cx, y + h * 1.02, 0, cx, y + h * 1.02, w * 0.62);
  refl.addColorStop(0, turbo ? "rgba(0,220,255,0.30)" : `rgba(${brilho},0.24)`);
  refl.addColorStop(1, `rgba(${brilho},0)`);
  ctx.fillStyle = refl;
  ctx.beginPath();
  ctx.ellipse(cx, y + h * 1.02, w * 0.62, h * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Neon da oficina (4.5.0): luz colorida embaixo do carro
  desenharNeonDoCarro(ctx, x, y, w, h, carro.neon, turbo);

  ctx.save();

  // Inclinação ao esterçar (rolagem) em torno do ponto de contato
  ctx.translate(cx, y + h * 0.9 + vibracao);
  ctx.rotate(player.steer * 0.05);
  ctx.translate(-cx, -(y + h * 0.9));

  // Óleo (4.7.0): o carro fica de lado na derrapagem e dá uma volta quando roda
  if (player.guinada) {
    ctx.translate(cx, y + h * 0.58);
    ctx.rotate(player.guinada);
    ctx.translate(-cx, -(y + h * 0.58));
  }

  // Curva (4.14.0): o carro gira um pouco e mostra a lateral do lado para onde vira
  const giro = player.visaoLateral || 0;

  if (Math.abs(giro) > 0.01) {
    const cosseno = Math.cos(giro);
    const centro = x + w / 2;

    desenharLateralDoCarro(ctx, x, y, w, h, carro, giro);

    // A traseira fica mais estreita (vista em ângulo), alinhada ao centro
    ctx.translate(centro, 0);
    ctx.scale(cosseno, 1);
    ctx.translate(-centro, 0);
  }

  desenharCarroCompleto(ctx, x, y, w, h, carro, turbo);

  ctx.restore();
}

// Desenha um carro inteiro (visto de trás) numa caixa x, y, w, h de qualquer canvas.
// Usado pelo jogo (drawPlayer) e pela prévia da tela de escolha de carro.
function desenharCarroCompleto(c, x, y, w, h, carro, turbo) {
  const l = carro.paleta.lanterna;

  // 1. Sombra, rodas e base inferior
  drawPlayerBase(c, x, y, w, h, carro);

  // 2. Carroceria, para-choque, difusor e acabamentos: cada estilo tem a sua (carros/estilos.js);
  //    sem estilo próprio (Rubro) vale o desenho original
  const estilo = estiloDoCarro(carro);

  if (estilo) {
    estilo.desenhar(c, x, y, w, h, carro, turbo);
  } else {
    drawPlayerBody(c, x, y, w, h, carro);
    drawPlayerRearDetails(c, x, y, w, h, carro);
  }

  // 4. Luzes: as lanternas brilham (mais forte no turbo)
  c.save();
  c.globalCompositeOperation = "lighter";

  const pontosDeLuz = estilo ? estilo.luzes : carro.lanternas === "redonda" ? [0.15, 0.275, 0.725, 0.85] : [0.24, 0.76];
  const reduzir = estilo ? estilo.brilho : pontosDeLuz.length > 2 ? 0.72 : 1;
  const luzY = estilo ? estilo.luzY : 0.672;

  pontosDeLuz.forEach((fx) => {
    const lx = x + w * fx;
    const ly = y + h * luzY;
    const raio = w * (turbo ? 0.34 : 0.26) * reduzir;

    const g = c.createRadialGradient(lx, ly, 0, lx, ly, raio);
    g.addColorStop(0, turbo ? `rgba(${l.brilhoTurbo},0.75)` : `rgba(${l.brilho},0.55)`);
    g.addColorStop(1, `rgba(${l.brilho},0)`);
    c.fillStyle = g;
    const meia = w * 0.36 * reduzir;
    c.fillRect(lx - meia, ly - meia, meia * 2, meia * 2);
  });

  c.restore();
}

// Posição (em pixels lógicos) das saídas de escape, para as chamas do turbo
function obterEscapesDoJogador() {
  const { x, y, w, h } = obterCaixaDoJogador();
  const estilo = estiloDoCarro(carroAtual());
  const pontos = estilo ? estilo.escapes : [[0.19, 0.93], [0.81, 0.93]];

  return pontos.map(([fx, fy]) => ({ x: x + w * fx, y: y + h * fy }));
}
//@@ARQUIVO js/obstaculos/tipos.js
/* js/obstaculos/tipos.js
   CATÁLOGO de tudo que pode aparecer na pista além do jogador.
   É só dados: para criar um obstáculo novo, descreva-o aqui, escreva o
   desenho em obstaculos/desenho/ e use-o num padrão em dificuldade/padroes.js.

   Campos:
     largura       largura visual em unidades de faixa (hitbox = largura × hitbox)
     proporcao     altura ÷ largura do desenho
     profundidade  meia-soma de profundidade usada na colisão (em z)
     hitbox        fração da largura visual que realmente colide
     duro          true = pode fechar uma faixa (conta para "nunca bloquear tudo")
     efeito        o que acontece ao encostar: "batida" | "tropeco" | "derrapagem"
     velocidade    [mín, máx] multiplicador de aproximação (1 = parado no asfalto)
     chao          true = marca pintada no asfalto (desenhada sob o carro)
*/

// Profundidade em que os obstáculos surgem (na névoa, ao longe)
const ENEMY_Z_SPAWN = 9;

const enemyColors = [
  "#e53935",
  "#1e7be0",
  "#eef1f4",
  "#2b3340",
  "#f5a60f",
  "#8e35c4",
  "#17a673",
];

const coresDeCaminhao = ["#c8372d", "#2d6fb5", "#e0a526", "#3a8a4f"];

const TIPOS_DE_OBSTACULO = {
  // ----- Veículos comuns -----
  civilian: {
    largura: ENEMY_WORLD_WIDTH, proporcao: 0.9, profundidade: 0.15,
    hitbox: HITBOX_WIDTH_FACTOR, duro: true, efeito: "batida",
    velocidade: [0.75, 1.2],
  },

  police: {
    largura: POLICE_WORLD_WIDTH, proporcao: 0.9, profundidade: 0.15,
    hitbox: HITBOX_WIDTH_FACTOR, duro: true, efeito: "batida",
    velocidade: [0.75, 1.2],
  },

  // ----- Caminhão de carga larga: ocupa duas faixas, é lento -----
  truck: {
    largura: 1.5, proporcao: 0.66, profundidade: 0.22,
    hitbox: HITBOX_WIDTH_FACTOR, duro: true, efeito: "batida",
    velocidade: [0.6, 0.75],
  },

  // ----- Moto: estreita, rápida e costuma costurar entre faixas -----
  motorcycle: {
    largura: 0.3, proporcao: 1.55, profundidade: 0.12,
    hitbox: HITBOX_WIDTH_FACTOR, duro: true, efeito: "batida",
    velocidade: [1.3, 1.6],
  },

  // ----- Cone: não destrói, mas faz o carro perder ritmo -----
  cone: {
    largura: 0.2, proporcao: 1.15, profundidade: 0.08,
    hitbox: HITBOX_WIDTH_FACTOR, duro: false, efeito: "tropeco",
    velocidade: [1, 1],
  },

  // ----- Mancha de óleo: o carro perde o controle por um instante -----
  oil: {
    largura: 0.95, proporcao: 0, profundidade: 0.4,
    hitbox: 1, duro: false, efeito: "derrapagem",
    velocidade: [1, 1], chao: true,
  },

  // ----- Barreira de obras: fecha uma faixa de vez -----
  barrier: {
    largura: 0.85, proporcao: 0.5, profundidade: 0.15,
    hitbox: HITBOX_WIDTH_FACTOR, duro: true, efeito: "batida",
    velocidade: [1, 1],
  },
};

// Definição de um obstáculo em jogo (tipo desconhecido vira carro comum)
function tipoDe(obstaculo) {
  return TIPOS_DE_OBSTACULO[obstaculo.type] || TIPOS_DE_OBSTACULO.civilian;
}
//@@ARQUIVO js/obstaculos/criacao.js
/* js/obstaculos/criacao.js
   Cria obstáculos na pista a partir do catálogo (tipos.js).
   Quem decide QUANDO e O QUE criar é a pasta dificuldade/.
*/

// Posição lateral do centro de uma faixa (0, 1, 2 → -1, 0, +1)
function xDaFaixa(faixa) {
  return faixa - (LANE_COUNT - 1) / 2;
}

// Profundidade de surgimento: cresce com a velocidade para o jogador ter
// sempre ~1,2 s entre ver um obstáculo e chegar nele (mínimo ENEMY_Z_SPAWN).
const TEMPO_DE_REACAO = 1.2;   // segundos

function zDeSurgimento() {
  const porQuadro = gameState.baseSpeed * WORLD_SPEED_FACTOR;

  return Math.max(ENEMY_Z_SPAWN, PLAYER_Z + TEMPO_DE_REACAO * 60 * porQuadro);
}

// opcoes: faixa | x   posição (x em unidades de mundo tem prioridade)
//         velocidade  multiplicador de aproximação (senão sorteia do tipo)
//         cor         cor da carroceria (senão sorteia)
//         comportamento "trocaDeFaixa" | "zigue" | null
//         alvoForcado   a troca de faixa vai em direção ao jogador
function criarObstaculo(tipo, opcoes = {}) {
  const def = TIPOS_DE_OBSTACULO[tipo];

  const x = opcoes.x !== undefined ? opcoes.x : xDaFaixa(opcoes.faixa);
  const [vMin, vMax] = def.velocidade;

  const paleta = tipo === "truck" ? coresDeCaminhao : enemyColors;

  const zInicial = zDeSurgimento();

  const obstaculo = {
    type: tipo,

    lane: opcoes.faixa !== undefined ? opcoes.faixa : Math.round(x + (LANE_COUNT - 1) / 2),
    worldX: x,
    baseX: x,

    z: zInicial,
    prevZ: zInicial,
    zSurgimento: zInicial,   // onde surgiu (controla o fade-in)

    worldWidth: def.largura,
    speedMult: opcoes.velocidade !== undefined
      ? opcoes.velocidade
      : vMin + Math.random() * (vMax - vMin),

    color: opcoes.cor
      || (tipo === "police" ? "#f1f3f6" : paleta[Math.floor(Math.random() * paleta.length)]),

    comportamento: opcoes.comportamento || null,
    alvoForcado: !!opcoes.alvoForcado,
    estado: null,          // usado pelos comportamentos
    sinal: 0,              // pisca aceso (-1 esquerda, +1 direita)
    tempo: 0,
    fase: Math.random() * Math.PI * 2,

    atingido: false,
    chao: !!def.chao,
  };

  obstacles.push(obstaculo);

  return obstaculo;
}
//@@ARQUIVO js/obstaculos/faixas.js
/* js/obstaculos/faixas.js
   Consultas sobre quais faixas estão ocupadas. Usadas pelo diretor
   (para nunca fechar a pista inteira) e pelos comportamentos
   (para só trocar de faixa quando há espaço).
*/

// Faixas (0, 1, 2) tocadas por algo centrado em x com a largura dada
function faixasCobertas(x, largura) {
  const faixas = [];

  for (let faixa = 0; faixa < LANE_COUNT; faixa++) {
    // meia largura do objeto + meia largura do carro do jogador (84%)
    const alcance = largura / 2 + (PLAYER_WORLD_WIDTH * HITBOX_WIDTH_FACTOR) / 2;

    if (Math.abs(xDaFaixa(faixa) - x) < alcance) faixas.push(faixa);
  }

  return faixas;
}

// Conjunto de faixas fechadas por obstáculos DUROS entre zMin e zMax
function faixasBloqueadasEm(zMin, zMax, ignorar = null) {
  const bloqueadas = new Set();

  obstacles.forEach((o) => {
    if (o === ignorar) return;
    if (!tipoDe(o).duro) return;
    if (o.z < zMin || o.z > zMax) return;

    faixasCobertas(o.worldX, o.worldWidth).forEach((f) => bloqueadas.add(f));
  });

  return bloqueadas;
}

// Faixa em que o jogador está agora (0, 1 ou 2)
function faixaDoJogador() {
  const f = Math.round(player.worldX + (LANE_COUNT - 1) / 2);

  return Math.max(0, Math.min(LANE_COUNT - 1, f));
}
//@@ARQUIVO js/obstaculos/comportamentos.js
/* js/obstaculos/comportamentos.js
   Como cada obstáculo se move DENTRO da pista (além de se aproximar):
     "trocaDeFaixa"  pisca, espera e troca de faixa com aviso
     "zigue"         costura de um lado para o outro (motos)

   A troca de faixa é sempre justa: só começa se houver tempo para o
   jogador reagir depois que ela terminar.
*/

const ZIGUE = { amplitude: 0.28, velocidade: 0.045 };

// Fases da troca de faixa, em quadros (60 = 1 s)
const TROCA = {
  sinal: 22,              // pisca-alerta antes de se mover
  movimento: 26,          // duração do deslocamento lateral
  tempoMinimo: 88,        // quadros até chegar ao jogador, para valer a pena
};

function atualizarComportamento(o, dt) {
  if (o.comportamento === "trocaDeFaixa") atualizarTrocaDeFaixa(o, dt);
  else if (o.comportamento === "zigue") atualizarZigue(o, dt);
}

// =====================================================
// ZIGUE-ZAGUE (motos)
// =====================================================

function atualizarZigue(o, dt) {
  o.tempo += dt;

  const limite = ROAD.half - o.worldWidth / 2 - 0.1;
  const x = o.baseX + Math.sin(o.fase + o.tempo * ZIGUE.velocidade) * ZIGUE.amplitude;

  o.worldX = Math.max(-limite, Math.min(limite, x));
}

// =====================================================
// TROCA DE FAIXA
// =====================================================

function atualizarTrocaDeFaixa(o, dt) {
  if (!o.estado) o.estado = iniciarTroca(o);

  const e = o.estado;

  if (e.fase === "fim") return;

  e.t += dt;

  if (e.fase === "sinal") {
    if (e.t >= TROCA.sinal) {
      e.fase = "movimento";
      e.t = 0;
      e.de = o.worldX;
    }

    return;
  }

  // movimento: desliza suavemente até a faixa de destino
  const k = suavizar(0, 1, e.t / TROCA.movimento);

  o.worldX = e.de + (e.para - e.de) * k;
  o.baseX = o.worldX;

  if (e.t >= TROCA.movimento) {
    e.fase = "fim";
    o.sinal = 0;
    o.lane = Math.round(o.worldX + (LANE_COUNT - 1) / 2);
  }
}

// Decide se (e para onde) o carro vai trocar de faixa
function iniciarTroca(o) {
  const cancelada = { fase: "fim", t: 0 };

  // Quadros que faltam para chegar ao jogador, sem turbo
  const porQuadro = gameState.baseSpeed * WORLD_SPEED_FACTOR * o.speedMult;
  const quadrosAteOJogador = (o.z - PLAYER_Z) / porQuadro;

  if (quadrosAteOJogador < TROCA.tempoMinimo) return cancelada;

  const alvo = escolherFaixaAlvo(o);
  if (alvo === null) return cancelada;

  const para = xDaFaixa(alvo);
  o.sinal = Math.sign(para - o.worldX);

  return { fase: "sinal", t: 0, de: o.worldX, para };
}

// Faixa vizinha livre (ou a do jogador, no caso da "cortada")
function escolherFaixaAlvo(o) {
  const atual = Math.max(0, Math.min(LANE_COUNT - 1, Math.round(o.worldX + (LANE_COUNT - 1) / 2)));   // a pista pode ter alargado desde que o carro surgiu
  const vizinhas = [atual - 1, atual + 1].filter((f) => f >= 0 && f < LANE_COUNT);

  let candidatas = vizinhas;

  if (o.alvoForcado) {
    const doJogador = faixaDoJogador();
    if (vizinhas.includes(doJogador)) candidatas = [doJogador];
  }

  // Só troca se a faixa de destino estiver vazia (sem carro por perto)
  // e se isso não fechar a pista inteira.
  const livres = candidatas.filter((faixa) => {
    const bloqueadas = faixasBloqueadasEm(o.z - 2.4, o.z + 2.4, o);

    if (bloqueadas.has(faixa)) return false;

    bloqueadas.add(faixa);
    return bloqueadas.size < LANE_COUNT;
  });

  if (!livres.length) return null;

  return livres[Math.floor(Math.random() * livres.length)];
}
//@@ARQUIVO js/obstaculos/colisao.js
/* js/obstaculos/colisao.js
   Colisão entre o jogador e os obstáculos, no espaço do mundo:
     - horizontal: hitbox = fração da largura visual de cada um
                   (84% para veículos — valor já testado, não alterar)
     - profundidade: varredura entre o z anterior e o atual, para nunca
                     "atravessar" um obstáculo em alta velocidade
*/

function verificarColisao(obstaculo) {
  const def = tipoDe(obstaculo);

  const nasProfundidades =
    obstaculo.z <= PLAYER_Z + def.profundidade &&
    obstaculo.prevZ >= PLAYER_Z - def.profundidade;

  if (!nasProfundidades) return false;

  const distancia = Math.abs(obstaculo.worldX - player.worldX);

  return distancia < distanciaDeContato(obstaculo);
}

// Distância lateral (centro a centro) abaixo da qual as hitboxes se tocam.
// Também é a base da quase-colisão (quase-colisao/deteccao.js).
function distanciaDeContato(obstaculo) {
  const larguraJogador = PLAYER_WORLD_WIDTH * HITBOX_WIDTH_FACTOR;
  const larguraObstaculo = obstaculo.worldWidth * tipoDe(obstaculo).hitbox;

  return (larguraJogador + larguraObstaculo) / 2;
}

// O obstáculo já passou por completo pela profundidade do jogador?
// (usado por quase-colisao/ e combo/ para saber que o obstáculo foi "desviado")
function jaPassouDoJogador(obstaculo) {
  return obstaculo.z < PLAYER_Z - tipoDe(obstaculo).profundidade;
}

// Aplica o efeito do tipo. Devolve:
//   "fim"      a partida acabou (batida)
//   "remover"  o obstáculo some (ex.: cone derrubado)
//   null       segue normalmente
function tratarColisao(obstaculo) {
  switch (tipoDe(obstaculo).efeito) {
    case "batida":
      // Escudo (powerups/): absorve a batida e o obstáculo é removido
      if (typeof tentarAbsorverBatida === "function" && tentarAbsorverBatida(obstaculo)) {
        return "remover";
      }

      iniciarBatida(obstaculo);
      return "fim";

    case "tropeco":
      aplicarTropeco(obstaculo);
      return "remover";

    case "derrapagem":
      obstaculo.atingido = true;   // só derrapa uma vez por mancha
      iniciarDerrapagem();
      return null;
  }

  return null;
}
//@@ARQUIVO js/obstaculos/efeitos.js
/* js/obstaculos/efeitos.js
   Efeitos de encostar em obstáculos que NÃO encerram a partida.
   (A derrapagem do óleo fica em sistemas/derrapagem.js.)
*/

const TROPECO = {
  perdaDeVelocidade: 0.6,   // tirado da velocidade-base (nunca abaixo de 5)
  perdaDeTurbo: 14,         // pontos de energia
};

// Cone derrubado: o carro perde ritmo e energia de turbo
function aplicarTropeco(cone) {
  if (typeof quebrarSequencia === "function") quebrarSequencia();
  if (typeof penalizarCombo === "function") penalizarCombo("tropeco");

  gameState.baseSpeed = Math.max(5, gameState.baseSpeed - TROPECO.perdaDeVelocidade);
  gameState.turboEnergy = Math.max(0, gameState.turboEnergy - TROPECO.perdaDeTurbo);
  gameState.tremor = Math.max(gameState.tremor, 3);

  const s = projScale(cone.z);
  emitirDestrocosDeCone(projX(cone.worldX, s), projY(s));

  // Sem som de freada no cone (3.9.0): o impacto é só visual
}

function emitirDestrocosDeCone(x, y) {
  for (let i = 0; i < 16; i++) {
    const vida = 18 + Math.random() * 14;

    criarParticula({
      x, y,
      vx: (Math.random() - 0.5) * 5,
      vy: -1 - Math.random() * 3.5,
      vida, vidaMax: vida,
      tamanho: 1.4 + Math.random() * 1.6,
      cresce: -0.03,
      cor: i % 3 === 0 ? "#ffffff" : "#ff7a1a",
      tipo: "fagulha",
      gravidade: 0.22,
    });
  }
}
//@@ARQUIVO js/obstaculos/movimento.js
/* js/obstaculos/movimento.js
   Atualiza todos os obstáculos a cada quadro: aproximação em z,
   comportamento próprio (troca de faixa, zigue-zague), colisão e remoção.
*/

function atualizarObstaculos(dt, avanco) {
  ajustarVelocidadeDosSeguidores();

  for (let i = obstacles.length - 1; i >= 0; i--) {
    const obstaculo = obstacles[i];

    // Aproximação em profundidade (em z, não em pixels)
    obstaculo.prevZ = obstaculo.z;
    obstaculo.z -= avanco * obstaculo.speedMult;

    atualizarComportamento(obstaculo, dt);

    if (!obstaculo.atingido && verificarColisao(obstaculo)) {
      const resultado = tratarColisao(obstaculo);

      if (resultado === "fim") return;

      if (resultado === "remover") {
        obstacles.splice(i, 1);
        continue;
      }
    }

    // Passou raspando? (quase-colisao/)
    if (typeof observarQuaseColisao === "function") observarQuaseColisao(obstaculo);

    // Desviou sem encostar? (combo/)
    if (typeof observarDesvio === "function") observarDesvio(obstaculo);

    // Remove o que já passou pela câmera
    if (obstaculo.z < Z_MIN_DRAW - 0.1) {
      obstacles.splice(i, 1);
    }
  }
}

// Um veículo mais rápido nunca atravessa o que está na frente dele na
// mesma faixa: ele diminui até igualar a velocidade do líder.
function ajustarVelocidadeDosSeguidores() {
  for (const seguidor of obstacles) {
    if (!tipoDe(seguidor).duro) continue;

    for (const lider of obstacles) {
      if (lider === seguidor || !tipoDe(lider).duro) continue;

      const aFrente = lider.z < seguidor.z;
      const perto = seguidor.z - lider.z < 1.8;
      const mesmaFaixa = Math.abs(seguidor.worldX - lider.worldX)
        < (seguidor.worldWidth + lider.worldWidth) / 2 + 0.05;

      if (aFrente && perto && mesmaFaixa && seguidor.speedMult > lider.speedMult) {
        seguidor.speedMult = lider.speedMult;
      }
    }
  }
}
//@@ARQUIVO js/obstaculos/desenho/carro.js
// js/obstaculos/desenho/carro.js
// Desenho dos carros inimigos (civis e viaturas), vistos de frente:
// volumes, vidro refletindo o céu, faróis acesos e giroflex da viatura.
// Quando o carro vai trocar de faixa, o pisca do lado correspondente acende.

// Carro visto de frente com volumes, vidro refletindo o céu e faróis acesos
function desenharCarroFrontal(x, y, w, h, o) {
  const policia = o.type === "police";
  const base = o.color;
  const pt = (a, b) => [x + w * a, y + h * b];

  function poli(pontos, estilo) {
    ctx.fillStyle = estilo;
    ctx.beginPath();
    pontos.forEach(([a, b], i) => {
      const [px, py] = pt(a, b);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
  }

  // Sombra no asfalto
  ctx.fillStyle = "rgba(0,0,0,0.42)";
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + h * 0.94, w * 0.62, h * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Versão simplificada para carros muito distantes
  if (w < 16) {
    ctx.fillStyle = escurecerCor(base, 0.45);
    ctx.fillRect(x + w * 0.04, y + h * 0.4, w * 0.92, h * 0.52);
    ctx.fillStyle = base;
    ctx.fillRect(x + w * 0.1, y + h * 0.2, w * 0.8, h * 0.5);
    ctx.fillStyle = "#10263a";
    ctx.fillRect(x + w * 0.22, y + h * 0.24, w * 0.56, h * 0.2);
    ctx.fillStyle = "#fff4b8";
    ctx.fillRect(x + w * 0.08, y + h * 0.58, w * 0.2, h * 0.08);
    ctx.fillRect(x + w * 0.72, y + h * 0.58, w * 0.2, h * 0.08);
    return;
  }

  const contorno = Math.max(0.6, w * 0.014);

  // Pneus dianteiros
  [0.015, 0.825].forEach((px) => {
    const g = ctx.createLinearGradient(x + w * px, 0, x + w * (px + 0.16), 0);
    g.addColorStop(0, "#050608");
    g.addColorStop(0.5, "#2b3039");
    g.addColorStop(1, "#050608");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(x + w * px, y + h * 0.55, w * 0.16, h * 0.38, w * 0.03);
    ctx.fill();
  });

  // Saia/para-choque inferior
  const saia = ctx.createLinearGradient(0, y + h * 0.6, 0, y + h * 0.96);
  saia.addColorStop(0, escurecerCor(base, 0.5));
  saia.addColorStop(1, "#0b0d12");
  poli([[0.05, 0.62], [0.95, 0.62], [0.98, 0.88], [0.9, 0.95], [0.1, 0.95], [0.02, 0.88]], saia);

  // Carroceria: gradiente horizontal dá volume arredondado
  const corpo = ctx.createLinearGradient(x, 0, x + w, 0);
  corpo.addColorStop(0, escurecerCor(base, 0.5));
  corpo.addColorStop(0.18, escurecerCor(base, 0.12));
  corpo.addColorStop(0.55, clarearCor(base, 0.2));
  corpo.addColorStop(0.82, base);
  corpo.addColorStop(1, escurecerCor(base, 0.45));

  const carroceria = [
    [0.2, 0.1], [0.8, 0.1], [0.9, 0.28], [0.98, 0.5],
    [0.99, 0.78], [0.92, 0.86], [0.08, 0.86], [0.01, 0.78],
    [0.02, 0.5], [0.1, 0.28],
  ];

  poli(carroceria, corpo);

  ctx.strokeStyle = "rgba(6,8,12,0.65)";
  ctx.lineWidth = contorno;
  ctx.stroke();

  // Capô (superfície inclinada voltada para cima: mais clara)
  const capo = ctx.createLinearGradient(0, y + h * 0.46, 0, y + h * 0.7);
  capo.addColorStop(0, clarearCor(base, 0.38));
  capo.addColorStop(1, clarearCor(base, 0.05));
  poli([[0.17, 0.47], [0.83, 0.47], [0.93, 0.68], [0.07, 0.68]], capo);

  // Vinco central e brilho especular do capô
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = Math.max(0.6, w * 0.012);
  ctx.beginPath();
  let [a1, b1] = pt(0.26, 0.5);
  let [a2, b2] = pt(0.2, 0.64);
  ctx.moveTo(a1, b1); ctx.lineTo(a2, b2);
  [a1, b1] = pt(0.74, 0.5);
  [a2, b2] = pt(0.8, 0.64);
  ctx.moveTo(a1, b1); ctx.lineTo(a2, b2);
  ctx.stroke();

  // Faixa preta de capô na viatura
  if (policia) {
    poli([[0.3, 0.47], [0.7, 0.47], [0.78, 0.68], [0.22, 0.68]], "#14161c");
  }

  // Cabine (estrutura) e teto
  poli([[0.22, 0.12], [0.78, 0.12], [0.88, 0.5], [0.12, 0.5]], escurecerCor(base, 0.28));
  poli([[0.27, 0.07], [0.73, 0.07], [0.78, 0.14], [0.22, 0.14]], clarearCor(base, 0.35));

  // Para-brisa com reflexo do céu
  const vidro = ctx.createLinearGradient(0, y + h * 0.16, 0, y + h * 0.48);
  vidro.addColorStop(0, "#5f9fc8");
  vidro.addColorStop(0.45, "#1d4565");
  vidro.addColorStop(1, "#091522");
  poli([[0.27, 0.17], [0.73, 0.17], [0.84, 0.47], [0.16, 0.47]], vidro);

  poli([[0.3, 0.19], [0.5, 0.19], [0.4, 0.46], [0.2, 0.46]], "rgba(255,255,255,0.16)");
  poli([[0.58, 0.19], [0.64, 0.19], [0.58, 0.46], [0.52, 0.46]], "rgba(255,255,255,0.08)");

  // Retrovisor e coluna
  ctx.fillStyle = escurecerCor(base, 0.3);
  ctx.fillRect(x + w * 0.02, y + h * 0.38, w * 0.1, h * 0.07);
  ctx.fillRect(x + w * 0.88, y + h * 0.38, w * 0.1, h * 0.07);

  // Faróis: moldura, luz e brilho
  const farol = (fx) => {
    poli([[fx, 0.56], [fx + 0.28, 0.58], [fx + 0.26, 0.69], [fx - 0.01, 0.67]], "#232831");
    poli([[fx + 0.02, 0.58], [fx + 0.25, 0.6], [fx + 0.23, 0.66], [fx + 0.01, 0.65]], "#fff6c6");
  };

  farol(0.07);
  poli([[0.65, 0.58], [0.93, 0.56], [0.94, 0.67], [0.67, 0.69]], "#232831");
  poli([[0.67, 0.6], [0.91, 0.58], [0.92, 0.65], [0.69, 0.66]], "#fff6c6");

  // Brilho aditivo dos faróis (mostra que estão acesos)
  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  [[0.2, 0.63], [0.8, 0.63]].forEach(([fx, fy]) => {
    const [cx, cy] = pt(fx, fy);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.22);
    g.addColorStop(0, "rgba(255,240,180,0.55)");
    g.addColorStop(1, "rgba(255,240,180,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - w * 0.22, cy - w * 0.22, w * 0.44, w * 0.44);
  });

  ctx.restore();

  // Grade frontal
  poli([[0.36, 0.66], [0.64, 0.66], [0.66, 0.79], [0.34, 0.79]], "#0a0c11");

  ctx.strokeStyle = "#5a636f";
  ctx.lineWidth = Math.max(0.5, w * 0.008);
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const [gx1, gy1] = pt(0.37, 0.69 + i * 0.035);
    const [gx2] = pt(0.63, 0);
    ctx.moveTo(gx1, gy1);
    ctx.lineTo(gx2, gy1);
  }
  ctx.stroke();

  // Emblema
  ctx.fillStyle = "#dfe6ee";
  ctx.beginPath();
  ctx.arc(x + w * 0.5, y + h * 0.66, Math.max(0.8, w * 0.018), 0, Math.PI * 2);
  ctx.fill();

  // Entrada de ar inferior e placa
  poli([[0.2, 0.84], [0.8, 0.84], [0.74, 0.92], [0.26, 0.92]], "#07080c");
  ctx.fillStyle = "#e9edf2";
  ctx.fillRect(x + w * 0.41, y + h * 0.8, w * 0.18, h * 0.07);
  ctx.fillStyle = "#3a4a63";
  ctx.fillRect(x + w * 0.43, y + h * 0.83, w * 0.14, h * 0.012);

  // Luzes de neblina
  ctx.fillStyle = "#ffd96a";
  ctx.fillRect(x + w * 0.12, y + h * 0.82, w * 0.07, h * 0.035);
  ctx.fillRect(x + w * 0.81, y + h * 0.82, w * 0.07, h * 0.035);

  // Brilho da lateral iluminada pelo sol (direita)
  ctx.fillStyle = "rgba(255,244,220,0.13)";
  ctx.beginPath();
  ctx.moveTo(x + w * 0.9, y + h * 0.3);
  ctx.lineTo(x + w * 0.985, y + h * 0.52);
  ctx.lineTo(x + w * 0.99, y + h * 0.76);
  ctx.lineTo(x + w * 0.93, y + h * 0.6);
  ctx.closePath();
  ctx.fill();

  if (o.sinal) desenharPisca(x, y, w, h, o.sinal);

  if (policia) desenharGiroflex(x, y, w, h);
}

// Barra de luz da viatura: alterna vermelho/azul
function desenharGiroflex(x, y, w, h) {
  const fase = Math.floor(performance.now() / 160) % 2 === 0;

  ctx.fillStyle = "#12151c";
  ctx.fillRect(x + w * 0.3, y + h * 0.045, w * 0.4, h * 0.075);

  ctx.fillStyle = fase ? "#ff2640" : "#6b1420";
  ctx.fillRect(x + w * 0.32, y + h * 0.055, w * 0.17, h * 0.055);
  ctx.fillStyle = fase ? "#10305a" : "#2aa3ff";
  ctx.fillRect(x + w * 0.51, y + h * 0.055, w * 0.17, h * 0.055);

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  const lx = fase ? x + w * 0.4 : x + w * 0.6;
  const cor = fase ? "255,38,64" : "42,163,255";
  const g = ctx.createRadialGradient(lx, y + h * 0.08, 0, lx, y + h * 0.08, w * 0.42);
  g.addColorStop(0, `rgba(${cor},0.65)`);
  g.addColorStop(1, `rgba(${cor},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(lx - w * 0.42, y + h * 0.08 - w * 0.42, w * 0.84, w * 0.84);

  ctx.restore();

  // Faixa branca da lateral
  ctx.fillStyle = "rgba(20,24,34,0.9)";
  ctx.fillRect(x + w * 0.12, y + h * 0.7, w * 0.76, h * 0.03);
}

// Pisca-alerta: avisa para qual lado o carro vai trocar de faixa
// (+1 = direita da tela, -1 = esquerda). Pisca ~3 vezes por segundo.
function desenharPisca(x, y, w, h, lado) {
  const aceso = Math.floor(performance.now() / 160) % 2 === 0;
  if (!aceso) return;

  const px = lado > 0 ? x + w * 0.86 : x + w * 0.02;
  const py = y + h * 0.5;

  ctx.fillStyle = "#ffb020";
  ctx.fillRect(px, py, w * 0.12, h * 0.08);

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  const g = ctx.createRadialGradient(px + w * 0.06, py + h * 0.04, 0,
    px + w * 0.06, py + h * 0.04, w * 0.3);
  g.addColorStop(0, "rgba(255,176,32,0.8)");
  g.addColorStop(1, "rgba(255,176,32,0)");
  ctx.fillStyle = g;
  ctx.fillRect(px - w * 0.25, py - w * 0.25, w * 0.62, w * 0.62);

  ctx.restore();
}
//@@ARQUIVO js/obstaculos/desenho/caminhao.js
// js/obstaculos/desenho/caminhao.js
// Caminhão de CARGA LARGA visto de frente: cabine estreita à frente e uma
// carga mais larga que ela, com listras de alerta e giroflex âmbar.

function desenharCaminhaoFrontal(x, y, w, h, o) {
  const pt = (a, b) => [x + w * a, y + h * b];

  function poli(pontos, estilo) {
    ctx.fillStyle = estilo;
    ctx.beginPath();
    pontos.forEach(([a, b], i) => {
      const [px, py] = pt(a, b);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
  }

  // Sombra larga
  ctx.fillStyle = "rgba(0,0,0,0.42)";
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + h * 0.95, w * 0.58, h * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();

  // ----- Carga (atrás da cabine, mais larga que ela) -----
  const carga = ctx.createLinearGradient(x, 0, x + w, 0);
  carga.addColorStop(0, "#3d4854");
  carga.addColorStop(0.5, "#7d8b99");
  carga.addColorStop(1, "#4a5662");
  poli([[0.0, 0.1], [1.0, 0.1], [1.0, 0.62], [0.0, 0.62]], carga);

  // Topo iluminado
  poli([[0.0, 0.1], [1.0, 0.1], [0.99, 0.15], [0.01, 0.15]], "rgba(255,255,255,0.28)");

  // Listras de alerta nas pontas da carga
  desenharListrasDeAlerta(x, y + h * 0.1, w * 0.1, h * 0.52);
  desenharListrasDeAlerta(x + w * 0.9, y + h * 0.1, w * 0.1, h * 0.52);

  // Faixa amarela com o aviso de carga larga
  poli([[0.12, 0.15], [0.88, 0.15], [0.88, 0.3], [0.12, 0.3]], "#f7c61a");

  if (w > 95) {
    ctx.fillStyle = "#14161c";
    ctx.font = `900 ${Math.round(h * 0.11)}px "Courier New", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(traduzir("cenario.cargaLarga"), x + w * 0.5, y + h * 0.225);
  } else {
    ctx.fillStyle = "#14161c";
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(x + w * (0.15 + i * 0.12), y + h * 0.15, w * 0.05, h * 0.15);
    }
  }

  // Bandeirinhas vermelhas nas extremidades
  ctx.fillStyle = "#e0242d";
  ctx.fillRect(x - w * 0.015, y + h * 0.02, w * 0.07, h * 0.1);
  ctx.fillRect(x + w * 0.945, y + h * 0.02, w * 0.07, h * 0.1);

  // ----- Rodas dianteiras (grandes) -----
  [0.16, 0.74].forEach((px) => {
    const g = ctx.createLinearGradient(x + w * px, 0, x + w * (px + 0.1), 0);
    g.addColorStop(0, "#050608");
    g.addColorStop(0.5, "#2c323b");
    g.addColorStop(1, "#050608");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(x + w * px, y + h * 0.6, w * 0.1, h * 0.34, w * 0.015);
    ctx.fill();
  });

  // ----- Cabine -----
  const base = o.color;
  const corpo = ctx.createLinearGradient(x + w * 0.24, 0, x + w * 0.76, 0);
  corpo.addColorStop(0, escurecerCor(base, 0.45));
  corpo.addColorStop(0.5, clarearCor(base, 0.12));
  corpo.addColorStop(1, escurecerCor(base, 0.35));

  poli([[0.25, 0.34], [0.75, 0.34], [0.78, 0.9], [0.22, 0.9]], corpo);

  ctx.strokeStyle = "rgba(6,8,12,0.65)";
  ctx.lineWidth = Math.max(0.8, w * 0.006);
  ctx.stroke();

  // Teto
  poli([[0.27, 0.3], [0.73, 0.3], [0.75, 0.36], [0.25, 0.36]], clarearCor(base, 0.3));

  // Para-brisa
  const vidro = ctx.createLinearGradient(0, y + h * 0.4, 0, y + h * 0.62);
  vidro.addColorStop(0, "#6aa7cf");
  vidro.addColorStop(1, "#0b1a29");
  poli([[0.29, 0.39], [0.71, 0.39], [0.72, 0.62], [0.28, 0.62]], vidro);
  poli([[0.32, 0.4], [0.46, 0.4], [0.4, 0.61], [0.3, 0.61]], "rgba(255,255,255,0.18)");

  // Grade cromada
  poli([[0.32, 0.67], [0.68, 0.67], [0.69, 0.84], [0.31, 0.84]], "#c9d1da");
  ctx.fillStyle = "#1b2027";
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(x + w * 0.33, y + h * (0.69 + i * 0.035), w * 0.34, h * 0.016);
  }

  // Faróis
  [[0.23, 0.68, 0.09], [0.68, 0.68, 0.09]].forEach(([fx, fy, fw]) => {
    ctx.fillStyle = "#232831";
    ctx.fillRect(x + w * fx, y + h * fy, w * fw, h * 0.11);
    ctx.fillStyle = "#fff6c6";
    ctx.fillRect(x + w * (fx + 0.01), y + h * (fy + 0.015), w * (fw - 0.02), h * 0.08);
  });

  // Para-choque
  poli([[0.21, 0.85], [0.79, 0.85], [0.8, 0.94], [0.2, 0.94]], "#262b33");
  poli([[0.22, 0.86], [0.78, 0.86], [0.78, 0.885], [0.22, 0.885]], "#aeb8c3");

  // Luzes de gabarito no teto da cabine
  ctx.fillStyle = "#ffb020";
  [0.3, 0.42, 0.5, 0.58, 0.7].forEach((px) => {
    ctx.fillRect(x + w * px - w * 0.008, y + h * 0.31, w * 0.016, h * 0.025);
  });

  // Brilho do farol (aditivo)
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  [0.27, 0.73].forEach((fx) => {
    const cx = x + w * fx;
    const cy = y + h * 0.73;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.13);
    g.addColorStop(0, "rgba(255,240,180,0.55)");
    g.addColorStop(1, "rgba(255,240,180,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - w * 0.13, cy - w * 0.13, w * 0.26, w * 0.26);
  });

  // Giroflex âmbar nos cantos da carga
  const fase = Math.floor(performance.now() / 220) % 2 === 0;
  [[0.03, 0.06, fase], [0.97, 0.06, !fase]].forEach(([fx, fy, aceso]) => {
    if (!aceso) return;
    const cx = x + w * fx;
    const cy = y + h * fy;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.14);
    g.addColorStop(0, "rgba(255,176,32,0.9)");
    g.addColorStop(1, "rgba(255,176,32,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - w * 0.14, cy - w * 0.14, w * 0.28, w * 0.28);
  });

  ctx.restore();
}

// Listras diagonais amarelas e pretas (sinalização de carga)
function desenharListrasDeAlerta(x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.fillStyle = "#f7c61a";
  ctx.fillRect(x, y, w, h);

  ctx.fillStyle = "#14161c";
  const passo = Math.max(3, w * 0.55);

  for (let i = -h; i < w + h; i += passo * 2) {
    ctx.beginPath();
    ctx.moveTo(x + i, y + h);
    ctx.lineTo(x + i + passo, y + h);
    ctx.lineTo(x + i + passo + h, y);
    ctx.lineTo(x + i + h, y);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}
//@@ARQUIVO js/obstaculos/desenho/moto.js
// js/obstaculos/desenho/moto.js
// Moto vista de frente: pneu, farol aceso, carenagem, guidão e piloto.

function desenharMotoFrontal(x, y, w, h, o) {
  const cx = x + w / 2;

  // Sombra
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath();
  ctx.ellipse(cx, y + h * 0.94, w * 0.55, h * 0.04, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pneu dianteiro
  const pneu = ctx.createLinearGradient(cx - w * 0.14, 0, cx + w * 0.14, 0);
  pneu.addColorStop(0, "#050608");
  pneu.addColorStop(0.5, "#323842");
  pneu.addColorStop(1, "#050608");
  ctx.fillStyle = pneu;
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.14, y + h * 0.58, w * 0.28, h * 0.36, w * 0.1);
  ctx.fill();

  // Garfo
  ctx.strokeStyle = "#aeb8c3";
  ctx.lineWidth = Math.max(1, w * 0.06);
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.14, y + h * 0.42);
  ctx.lineTo(cx - w * 0.12, y + h * 0.7);
  ctx.moveTo(cx + w * 0.14, y + h * 0.42);
  ctx.lineTo(cx + w * 0.12, y + h * 0.7);
  ctx.stroke();

  // Corpo do piloto (jaqueta com faixa)
  const jaqueta = ctx.createLinearGradient(cx - w * 0.3, 0, cx + w * 0.3, 0);
  jaqueta.addColorStop(0, "#14181f");
  jaqueta.addColorStop(0.6, "#2d3541");
  jaqueta.addColorStop(1, "#14181f");
  ctx.fillStyle = jaqueta;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.3, y + h * 0.36);
  ctx.quadraticCurveTo(cx, y + h * 0.1, cx + w * 0.3, y + h * 0.36);
  ctx.lineTo(cx + w * 0.22, y + h * 0.5);
  ctx.lineTo(cx - w * 0.22, y + h * 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = o.color;
  ctx.fillRect(cx - w * 0.28, y + h * 0.32, w * 0.56, h * 0.03);

  // Capacete
  const capacete = ctx.createRadialGradient(cx - w * 0.06, y + h * 0.07, 1, cx, y + h * 0.1, w * 0.3);
  capacete.addColorStop(0, clarearCor(o.color, 0.5));
  capacete.addColorStop(1, escurecerCor(o.color, 0.3));
  ctx.fillStyle = capacete;
  ctx.beginPath();
  ctx.arc(cx, y + h * 0.1, w * 0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#0b1622";
  ctx.fillRect(cx - w * 0.15, y + h * 0.085, w * 0.3, h * 0.04);

  // Carenagem e farol
  ctx.fillStyle = escurecerCor(o.color, 0.1);
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.2, y + h * 0.52);
  ctx.lineTo(cx + w * 0.2, y + h * 0.52);
  ctx.lineTo(cx + w * 0.13, y + h * 0.66);
  ctx.lineTo(cx - w * 0.13, y + h * 0.66);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#fff6c6";
  ctx.beginPath();
  ctx.arc(cx, y + h * 0.56, w * 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Guidão, manoplas e retrovisores
  ctx.strokeStyle = "#1b2027";
  ctx.lineWidth = Math.max(1, w * 0.05);
  ctx.beginPath();
  ctx.moveTo(x + w * 0.04, y + h * 0.4);
  ctx.lineTo(x + w * 0.96, y + h * 0.4);
  ctx.stroke();

  ctx.fillStyle = "#aeb8c3";
  ctx.fillRect(x, y + h * 0.33, w * 0.1, h * 0.04);
  ctx.fillRect(x + w * 0.9, y + h * 0.33, w * 0.1, h * 0.04);

  // Brilho do farol
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const g = ctx.createRadialGradient(cx, y + h * 0.56, 0, cx, y + h * 0.56, w * 0.6);
  g.addColorStop(0, "rgba(255,240,180,0.6)");
  g.addColorStop(1, "rgba(255,240,180,0)");
  ctx.fillStyle = g;
  ctx.fillRect(cx - w * 0.6, y + h * 0.56 - w * 0.6, w * 1.2, w * 1.2);
  ctx.restore();
}
//@@ARQUIVO js/obstaculos/desenho/cone.js
// js/obstaculos/desenho/cone.js
// Cone de sinalização laranja com duas faixas refletivas.

function desenharCone(x, y, w, h, o) {
  const chao = y + h * 0.92;

  // Sombra
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(x + w * 0.45, chao + h * 0.02, w * 0.6, h * 0.05, 0, 0, Math.PI * 2);
  ctx.fill();

  // Base quadrada
  ctx.fillStyle = "#1f242c";
  ctx.fillRect(x, chao - h * 0.1, w, h * 0.12);

  // Corpo (trapézio com sombreado lateral)
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, "#c24a0c");
  g.addColorStop(0.55, "#ff8a2a");
  g.addColorStop(1, "#d9560f");
  ctx.fillStyle = g;

  ctx.beginPath();
  ctx.moveTo(x + w * 0.42, y);
  ctx.lineTo(x + w * 0.58, y);
  ctx.lineTo(x + w * 0.88, chao - h * 0.1);
  ctx.lineTo(x + w * 0.12, chao - h * 0.1);
  ctx.closePath();
  ctx.fill();

  // Faixas brancas (seguem a largura do cone naquela altura)
  const faixa = (t0, t1) => {
    const larg = (t) => 0.16 + 0.72 * t;   // fração da largura em cada altura t (0 topo, 1 base)
    const topo = y + (chao - h * 0.1 - y) * t0;
    const base = y + (chao - h * 0.1 - y) * t1;

    ctx.fillStyle = "#f4f4ee";
    ctx.beginPath();
    ctx.moveTo(x + w * (0.5 - larg(t0) / 2), topo);
    ctx.lineTo(x + w * (0.5 + larg(t0) / 2), topo);
    ctx.lineTo(x + w * (0.5 + larg(t1) / 2), base);
    ctx.lineTo(x + w * (0.5 - larg(t1) / 2), base);
    ctx.closePath();
    ctx.fill();
  };

  faixa(0.3, 0.46);
  faixa(0.58, 0.74);

  // Realce de luz
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5, y);
  ctx.lineTo(x + w * 0.58, y);
  ctx.lineTo(x + w * 0.74, chao - h * 0.1);
  ctx.lineTo(x + w * 0.6, chao - h * 0.1);
  ctx.closePath();
  ctx.fill();
}
//@@ARQUIVO js/obstaculos/desenho/barreira.js
// js/obstaculos/desenho/barreira.js
// Barreira de obras (new jersey) com listras vermelhas e luz piscante.

function desenharBarreira(x, y, w, h, o) {
  const chao = y + h * 0.92;
  const topo = y + h * 0.08;
  const pt = (a, b) => [x + w * a, topo + (chao - topo) * b];

  // Sombra
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, chao + h * 0.03, w * 0.58, h * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();

  // Perfil do bloco: base larga que afina em cima
  const formato = [[0.02, 1], [0.0, 0.55], [0.1, 0.2], [0.18, 0], [0.82, 0], [0.9, 0.2], [1.0, 0.55], [0.98, 1]];

  const concreto = ctx.createLinearGradient(x, 0, x + w, 0);
  concreto.addColorStop(0, "#9aa0a8");
  concreto.addColorStop(0.55, "#e6e8ea");
  concreto.addColorStop(1, "#aab0b7");
  ctx.fillStyle = concreto;
  ctx.beginPath();
  formato.forEach(([a, b], i) => {
    const [px, py] = pt(a, b);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fill();

  // Listras vermelhas diagonais na parte de cima
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + w * 0.04, topo, w * 0.92, (chao - topo) * 0.62);
  ctx.clip();

  ctx.fillStyle = "#d62840";
  const passo = w * 0.16;

  for (let i = -2; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(x + passo * i, topo + (chao - topo) * 0.62);
    ctx.lineTo(x + passo * i + passo * 0.5, topo + (chao - topo) * 0.62);
    ctx.lineTo(x + passo * i + passo * 1.2, topo);
    ctx.lineTo(x + passo * i + passo * 0.7, topo);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  // Contorno
  ctx.strokeStyle = "rgba(20,24,30,0.55)";
  ctx.lineWidth = Math.max(0.8, w * 0.012);
  ctx.beginPath();
  formato.forEach(([a, b], i) => {
    const [px, py] = pt(a, b);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();

  // Luz âmbar piscante no topo
  const aceso = Math.floor(performance.now() / 280) % 2 === 0;
  const lx = x + w * 0.5;
  const ly = topo - h * 0.04;

  ctx.fillStyle = aceso ? "#ffb020" : "#7a5410";
  ctx.beginPath();
  ctx.arc(lx, ly, Math.max(1.2, w * 0.05), 0, Math.PI * 2);
  ctx.fill();

  if (aceso) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, w * 0.28);
    g.addColorStop(0, "rgba(255,176,32,0.8)");
    g.addColorStop(1, "rgba(255,176,32,0)");
    ctx.fillStyle = g;
    ctx.fillRect(lx - w * 0.28, ly - w * 0.28, w * 0.56, w * 0.56);
    ctx.restore();
  }
}
//@@ARQUIVO js/obstaculos/desenho/oleo.js
// js/obstaculos/desenho/oleo.js
// Mancha de óleo: marca no asfalto, desenhada como uma forma suave
// projetada pela perspectiva (por isso acompanha curvas e morros).

const OLEO_PROFUNDIDADE = 0.34;   // meia extensão da mancha em z
const OLEO_PONTOS = 28;

function desenharManchaDeOleo(o, s) {
  const raioX = o.worldWidth / 2;

  // Contorno orgânico: variação lenta do raio (estável por mancha)
  const contorno = (escala, giro = 0) => {
    const pontos = [];

    for (let i = 0; i < OLEO_PONTOS; i++) {
      const ang = (i / OLEO_PONTOS) * Math.PI * 2 + giro;
      const irregular = 1
        + 0.1 * Math.sin(ang * 2 + o.fase)
        + 0.06 * Math.sin(ang * 3 + o.fase * 2);

      const wx = o.worldX + Math.cos(ang) * raioX * irregular * escala;
      const z = o.z + Math.sin(ang) * OLEO_PROFUNDIDADE * irregular * escala;
      const sz = projScale(Math.max(z, 0.4));

      pontos.push([projX(wx, sz), projY(sz)]);
    }

    return pontos;
  };

  // Curva fechada suave passando entre os pontos
  const tracar = (pontos) => {
    const n = pontos.length;
    const meio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

    const inicio = meio(pontos[n - 1], pontos[0]);

    ctx.beginPath();
    ctx.moveTo(inicio[0], inicio[1]);

    for (let i = 0; i < n; i++) {
      const fim = meio(pontos[i], pontos[(i + 1) % n]);
      ctx.quadraticCurveTo(pontos[i][0], pontos[i][1], fim[0], fim[1]);
    }

    ctx.closePath();
  };

  // Mancha escura
  tracar(contorno(1));
  ctx.fillStyle = "rgba(6,8,12,0.9)";
  ctx.fill();

  // Brilho molhado, deslocado para o lado do sol
  tracar(contorno(0.62, 0.3).map(([px, py]) => [px + projLen(0.05, s), py - projLen(0.012, s)]));
  ctx.fillStyle = "rgba(70,84,110,0.45)";
  ctx.fill();

  // Película de óleo: reflexos coloridos suaves
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";

  [[190, 0.8, 0.0], [285, 0.68, 0.7], [330, 0.56, 1.4]].forEach(([matiz, escala, giro]) => {
    const pontos = contorno(escala, giro).slice(0, 9);

    ctx.strokeStyle = `hsla(${matiz},85%,60%,0.22)`;
    ctx.lineWidth = Math.max(1, projLen(0.035, s));
    ctx.beginPath();
    pontos.forEach(([px, py], k) => {
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  });

  ctx.restore();
}
//@@ARQUIVO js/obstaculos/desenho.js
/* js/obstaculos/desenho.js
   Ponto único de desenho dos obstáculos. Calcula posição e tamanho pela
   perspectiva central e entrega para a função do tipo, em obstaculos/desenho/.

   Convenção de todas as funções de desenho: recebem (x, y, w, h, obstaculo),
   onde (x, y) é o canto superior esquerdo da caixa e o contato com o chão
   fica em y + h * 0.92.
*/

function drawObstacle(obstaculo) {
  const def = tipoDe(obstaculo);
  const s = projScale(obstaculo.z);

  // Surge suavemente da névoa
  const zSurgimento = obstaculo.zSurgimento || ENEMY_Z_SPAWN;
  const surgimento = Math.min(1, (zSurgimento - obstaculo.z) / 2.2);

  if (surgimento <= 0) return;

  ctx.save();
  ctx.globalAlpha *= surgimento;

  if (def.chao) {
    desenharManchaDeOleo(obstaculo, s);
    ctx.restore();
    return;
  }

  const w = projLen(obstaculo.worldWidth, s);
  const h = w * def.proporcao;

  if (w >= 2) {
    const x = projX(obstaculo.worldX, s) - w / 2;
    const y = projY(s) - h * 0.92;

    switch (obstaculo.type) {
      case "truck": desenharCaminhaoFrontal(x, y, w, h, obstaculo); break;
      case "motorcycle": desenharMotoFrontal(x, y, w, h, obstaculo); break;
      case "cone": desenharCone(x, y, w, h, obstaculo); break;
      case "barrier": desenharBarreira(x, y, w, h, obstaculo); break;
      default: desenharCarroFrontal(x, y, w, h, obstaculo);
    }
  }

  ctx.restore();
}
//@@ARQUIVO js/combo/parametros.js
/* js/combo/parametros.js
   AJUSTES do COMBO de pontuação. É aqui que se calibra o ritmo da escada.

   O combo é um multiplicador que vale para a PARTIDA TODA e cresce a cada
   obstáculo desviado sem encostar. Ele multiplica:
     - a pontuação que corre com o tempo (0,5 por quadro)
     - o bônus de cada desvio

   (As quase-colisões têm a sua própria SEQUÊNCIA, de curta duração, em
   quase-colisao/. As duas se somam, mas são coisas diferentes.)

   Tudo que NÃO bate conta como desvio: carro, caminhão, moto, barreira,
   cone e mancha de óleo que passaram sem tocar o jogador.
   Bater em carro/caminhão/moto/barreira encerra a partida, então o combo
   só perde força ao tropeçar num cone ou derrapar no óleo.
*/

const COMBO = {
  // Sequência de desvios necessária para cada multiplicador (x1, x2, x3 ...)
  degraus: [0, 6, 14, 26, 42, 64, 90, 120],

  // Pontos base de cada desvio (× peso do tipo × multiplicador do combo)
  bonusPorDesvio: 10,

  // Quanto cada tipo vale na sequência. Veículos difíceis valem mais;
  // cones e óleo valem pouco para fileiras deles não inflarem o combo.
  pesoDoDesvio: {
    civilian: 1,
    police: 1,
    truck: 2,
    motorcycle: 2,
    barrier: 1,
    cone: 0.25,
    oil: 0.5,
  },

  // Fração da sequência perdida em cada erro (1 = zera tudo, 0.5 = metade)
  penalidade: {
    tropeco: 0.5,       // bateu num cone
    derrapagem: 0.5,    // passou no óleo
  },
};

// Duração (em quadros) das animações do painel
const COMBO_ANIMACAO = {
  pulso: 24,       // painel "pulsa" ao subir de multiplicador
  aviso: 80,       // texto "COMBO x4!" abaixo do painel
  perda: 50,       // painel treme em vermelho ao perder
};
//@@ARQUIVO js/combo/deteccao.js
/* js/combo/deteccao.js
   Detecta o DESVIO: o obstáculo passou pelo jogador sem encostar.
   Chamado pelo movimento a cada quadro, para cada obstáculo; cada um
   conta uma única vez.
*/

function observarDesvio(obstaculo) {
  if (obstaculo.desviado || obstaculo.atingido) return;
  if (!jaPassouDoJogador(obstaculo)) return;

  obstaculo.desviado = true;

  registrarDesvio(obstaculo);
}
//@@ARQUIVO js/combo/pontuacao.js
/* js/combo/pontuacao.js
   Estado e regras do COMBO de pontuação.

   Cada desvio soma à sequência (com o peso do tipo) e paga um bônus já
   multiplicado. Ao atingir um degrau, o multiplicador sobe. Erros leves
   (cone, óleo) tiram parte da sequência — o multiplicador pode cair.
*/

const combo = {
  sequencia: 0,         // desvios acumulados (ponderados pelo tipo)
  degrau: 0,            // 0 = x1, 1 = x2, ...
  melhorDegrau: 0,
  totalDeDesvios: 0,
  pontosDeDesvios: 0,   // bônus ganhos só com desvios

  // Animações do painel (quadros restantes)
  pulso: 0,
  aviso: 0,
  avisoChave: "",          // chave do texto do aviso (traduzido ao desenhar)
  avisoMultiplicador: 1,   // valor que entra no texto ({n})
  avisoPerda: false,
  perda: 0,
};

function reiniciarCombo() {
  combo.sequencia = 0;
  combo.degrau = 0;
  combo.melhorDegrau = 0;
  combo.totalDeDesvios = 0;
  combo.pontosDeDesvios = 0;
  combo.pulso = 0;
  combo.aviso = 0;
  combo.avisoChave = "";
  combo.avisoMultiplicador = 1;
  combo.avisoPerda = false;
  combo.perda = 0;
}

function multiplicadorDeCombo() {
  return combo.degrau + 1;
}

// Qual degrau uma dada sequência alcança
function degrauDaSequencia(sequencia) {
  let degrau = 0;

  COMBO.degraus.forEach((minimo, i) => {
    if (sequencia >= minimo) degrau = i;
  });

  return degrau;
}

function registrarDesvio(obstaculo) {
  const peso = COMBO.pesoDoDesvio[obstaculo.type] ?? 1;

  // Bônus calculado com o multiplicador de ANTES deste desvio
  const base = Math.round(COMBO.bonusPorDesvio * peso * multiplicadorDeCombo());

  // Entra pela pontuação central (bônus globais, como PONTOS x2, valem aqui também)
  const pontos = adicionarPontos(base);

  combo.sequencia += peso;
  combo.totalDeDesvios++;
  combo.pontosDeDesvios += pontos;

  const novoDegrau = degrauDaSequencia(combo.sequencia);

  if (novoDegrau > combo.degrau) {
    combo.degrau = novoDegrau;
    combo.melhorDegrau = Math.max(combo.melhorDegrau, novoDegrau);

    combo.pulso = COMBO_ANIMACAO.pulso;
    combo.aviso = COMBO_ANIMACAO.aviso;
    combo.avisoChave = "combo.subiu";
    combo.avisoMultiplicador = multiplicadorDeCombo();
    combo.avisoPerda = false;

    if (typeof tocarSomDeCombo === "function") tocarSomDeCombo(novoDegrau);
  }
}

// motivo: "tropeco" | "derrapagem" (ver COMBO.penalidade)
function penalizarCombo(motivo) {
  if (combo.sequencia <= 0) return;

  const fracao = COMBO.penalidade[motivo] ?? 1;
  const degrauAntes = combo.degrau;

  combo.sequencia = Math.floor(combo.sequencia * (1 - fracao));
  combo.degrau = degrauDaSequencia(combo.sequencia);

  combo.perda = COMBO_ANIMACAO.perda;

  if (combo.degrau < degrauAntes) {
    combo.aviso = COMBO_ANIMACAO.aviso;
    combo.avisoChave = combo.degrau === 0 ? "combo.perdido" : "combo.caiu";
    combo.avisoMultiplicador = multiplicadorDeCombo();
    combo.avisoPerda = true;

    if (typeof tocarSomDePerdaDeCombo === "function") tocarSomDePerdaDeCombo();
  }
}

// Chamado a cada quadro: só anima o painel
function atualizarCombo(dt) {
  combo.pulso = Math.max(0, combo.pulso - dt);
  combo.aviso = Math.max(0, combo.aviso - dt);
  combo.perda = Math.max(0, combo.perda - dt);
}

// Linha para a tela de Game Over (vazia se não houve nenhum desvio)
function resumoDeCombo() {
  if (combo.totalDeDesvios === 0) return "";

  return traduzir("resumo.combo", {
    melhor: combo.melhorDegrau + 1,
    desvios: combo.totalDeDesvios,
    pontos: combo.pontosDeDesvios,
  });
}
//@@ARQUIVO js/combo/hud.js
/* js/combo/hud.js
   Painel do COMBO no canto superior esquerdo do canvas:
   multiplicador atual, barra de progresso até o próximo degrau e avisos
   ao subir ou perder. Pulsa ao subir e treme em vermelho ao perder.
*/

// Cor de cada multiplicador (x1 ... x8): do frio ao quente
const CORES_DO_COMBO = [
  "#9fefff", "#37f2ff", "#7dffb0", "#ffd23f", "#ff8a2a", "#ff5a4a", "#ff2e63", "#d36bff",
];

function desenharPainelDeCombo() {
  const x = 8;
  const y = 8;
  const largura = 104;
  const altura = 38;

  const cor = CORES_DO_COMBO[Math.min(combo.degrau, CORES_DO_COMBO.length - 1)];
  const noMaximo = combo.degrau >= COMBO.degraus.length - 1;

  // Progresso até o próximo degrau
  const minimo = COMBO.degraus[combo.degrau];
  const proximo = noMaximo ? minimo : COMBO.degraus[combo.degrau + 1];
  const progresso = noMaximo ? 1 : (combo.sequencia - minimo) / (proximo - minimo);

  const escala = 1 + 0.3 * (combo.pulso / COMBO_ANIMACAO.pulso);
  const tremor = combo.perda > 0
    ? Math.sin(combo.perda * 1.7) * 2.2 * (combo.perda / COMBO_ANIMACAO.perda)
    : 0;

  ctx.save();

  // Fica discreto enquanto não há sequência
  ctx.globalAlpha = combo.sequencia > 0 ? (VISTA.retrato ? 0.85 : 1) : (VISTA.retrato ? 0.4 : 0.6);

  ctx.translate(x + largura / 2 + tremor, y + altura / 2);
  ctx.scale(escala, escala);
  ctx.translate(-largura / 2, -altura / 2);

  // Painel
  ctx.fillStyle = "rgba(6,12,24,0.72)";
  ctx.fillRect(0, 0, largura, altura);

  ctx.fillStyle = combo.perda > 0 ? "#ff4a5e" : cor;
  ctx.fillRect(0, 0, 3, altura);

  // Rótulo e multiplicador
  ctx.textBaseline = "middle";

  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(160,225,245,0.9)";
  ctx.font = `700 8px ${HUD_FONTE}`;
  ctx.fillText(traduzir("hud.combo"), 10, 9);

  ctx.fillStyle = "rgba(160,225,245,0.65)";
  ctx.font = `700 7px ${HUD_FONTE}`;
  ctx.fillText(
    noMaximo ? traduzir("hud.comboMaximo") : `${Math.floor(combo.sequencia)}/${proximo}`,
    10, 20
  );

  ctx.textAlign = "right";
  ctx.shadowColor = cor;
  ctx.shadowBlur = noMaximo ? 10 : 5;
  ctx.fillStyle = cor;
  ctx.font = `900 22px ${HUD_FONTE}`;
  ctx.fillText(`x${multiplicadorDeCombo()}`, largura - 8, 15);
  ctx.shadowBlur = 0;

  // Barra de progresso
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fillRect(8, altura - 9, largura - 16, 4);
  ctx.fillStyle = cor;
  ctx.fillRect(8, altura - 9, (largura - 16) * Math.max(0, Math.min(1, progresso)), 4);

  ctx.restore();

  desenharAvisoDeCombo(x + largura / 2, y + altura + 12, cor);
}

// "COMBO x4!" ao subir; "COMBO PERDIDO" ao cair
function desenharAvisoDeCombo(cx, cy, cor) {
  if (combo.aviso <= 0) return;

  const t = combo.aviso / COMBO_ANIMACAO.aviso;

  ctx.save();
  ctx.globalAlpha = Math.min(1, t * 3);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 13px ${HUD_FONTE}`;
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(8,12,24,0.9)";

  const texto = traduzir(combo.avisoChave, { n: combo.avisoMultiplicador });
  const sobe = (1 - t) * -6;

  ctx.strokeText(texto, cx, cy + sobe);
  ctx.fillStyle = combo.avisoPerda ? "#ff4a5e" : cor;
  ctx.fillText(texto, cx, cy + sobe);

  ctx.restore();
}
//@@ARQUIVO js/combo/som.js
/* js/combo/som.js
   Sons do COMBO, sintetizados (audio/sintetizador.js):
     - subir de multiplicador: dois toques ascendentes, mais agudos a cada degrau
     - perder: queda de tom
*/

function tocarSomDeCombo(degrau) {
  // Sons gravados: cada degrau sobe um tom (a pasta audio/sons tem 5 degraus)
  if (typeof tocarAmostra === "function" && tocarAmostra(`comboDegrau${Math.max(1, Math.min(5, degrau))}`, { volume: 0.8 })) return;

  // Sobe um tom (2 semitons) por degrau
  const base = 392 * Math.pow(2, (degrau * 2) / 12);

  tocarNota({ freq: base, duracao: 0.16, volume: 0.12, tipo: "square" });
  tocarNota({ freq: base * 1.5, atraso: 0.09, duracao: 0.24, volume: 0.12, tipo: "square" });
}

function tocarSomDePerdaDeCombo() {
  if (typeof tocarAmostra === "function" && tocarAmostra("comboPerdido", { volume: 0.7 })) return;

  tocarNota({ freq: 330, freqFinal: 110, duracao: 0.32, volume: 0.13, tipo: "sawtooth" });
}
