// =====================================================
// RETRO TURBO RACER — LOOP PRINCIPAL
// Simulação em passo normalizado (dt = 1 equivale a 60 quadros/s) e
// renderização por profundidade com perspectiva compartilhada.
// =====================================================

// Quadros da animação de batida antes de exibir o Game Over
const QUADROS_DE_BATIDA = 55;

// =====================================================
// QUADRO
// =====================================================

// Ponto de entrada de cada quadro. Qualquer erro vira um aviso na tela e o
// jogo volta ao menu, em vez de ficar travado com a tela vazia.
function update(timestamp) {
  animationFrameId = requestAnimationFrame(update);

  try {
    executarQuadro(timestamp);
  } catch (erro) {
    tratarFalhaNoLoop(erro);
  }
}

function tratarFalhaNoLoop(erro) {
  pararLoop();

  gameState.isGameOver = true;
  gameState.isPaused = false;
  gameState.crashFrames = 0;
  if (typeof cancelarDirecaoPorToque === "function") cancelarDirecaoPorToque();

  if (typeof gerenciadorAudio !== "undefined") gerenciadorAudio.pararTudo();

  pauseScreen?.classList.add("hidden");
  gameOverScreen?.classList.add("hidden");
  document.getElementById("startScreen")?.classList.remove("hidden");

  mostrarErroNaTela("O jogo parou por causa de um erro", erro);
}

function executarQuadro(timestamp) {
  // Passo de tempo normalizado: o jogo roda igual em 60, 120 ou 144 Hz
  let dt = ultimoTimestamp ? (timestamp - ultimoTimestamp) / (1000 / 60) : 1;
  ultimoTimestamp = timestamp;
  dt = Math.max(0, Math.min(dt, 2.5));

  // ---------------------------------------------------
  // BATIDA / GAME OVER
  // ---------------------------------------------------
  if (gameState.isGameOver) {
    if (gameState.crashFrames > 0) {
      atualizarBatida(dt);
      renderizar();

      gameState.crashFrames -= dt;

      if (gameState.crashFrames <= 0) {
        mostrarGameOver();
        pararLoop();
      }
    } else {
      pararLoop();
    }

    return;
  }

  // ---------------------------------------------------
  // PAUSA: desenha o quadro uma vez e congela
  // ---------------------------------------------------
  if (gameState.isPaused) {
    if (!gameState.pausaDesenhada) {
      renderizar();
      gameState.pausaDesenhada = true;
    }

    return;
  }

  simular(dt, timestamp);

  // Mede a fluidez para baixar a resolução do canvas em aparelhos lentos
  if (typeof observarDesempenhoDoQuadro === "function") {
    observarDesempenhoDoQuadro(dt * (1000 / 60));
  }

  if (!gameState.isGameOver) {
    atualizarInterface();
  }

  renderizar();
}

// =====================================================
// SIMULAÇÃO
// =====================================================

function simular(dt, timestamp) {
  // ----- Turbo -----
  if (gameState.isTurboActive && gameState.turboEnergy > 0) {
    gameState.gameSpeed = gameState.baseSpeed * (1.8 + (efeitoDeUpgrade("forcaDoTurbo") - 1));
    gameState.turboEnergy -= 0.45 * efeitoDeUpgrade("consumoDoTurbo") * dt;

    obterEscapesDoJogador().forEach((escape) => {
      emitirChamaTurbo(escape.x, escape.y, Math.random() < 0.5 ? "#00e5ff" : "#4aa8ff");
    });

    if (gameState.turboEnergy <= 0) {
      gameState.turboEnergy = 0;
      gameState.isTurboActive = false;
    }
  } else {
    gameState.isTurboActive = false;
    gameState.gameSpeed = gameState.baseSpeed;

    gameState.turboEnergy += 0.18 * efeitoDeUpgrade("recargaDoTurbo") * dt;
  }

  gameState.turboEnergy = Math.max(0, Math.min(100, gameState.turboEnergy));

  // Recompensa de turbo (+30, 3.8.0): creditada uma vez, só depois do anúncio concluído
  if (typeof aplicarReservaDeTurbo === "function") aplicarReservaDeTurbo();

  // Câmera lenta (powerups/): o mundo inteiro desacelera
  gameState.gameSpeed *= fatorDeVelocidadeDosPowerUps();

  // Intensidade visual da velocidade (suavizada)
  const alvoVelocidade = Math.max(0, Math.min(1, (gameState.gameSpeed - 5) / 14));
  gameState.speedEffect += (alvoVelocidade - gameState.speedEffect) * 0.07 * dt;

  // ----- Hodômetro -----
  if (typeof atualizarOdometro === "function") {
    atualizarOdometro(timestamp, Math.floor(gameState.gameSpeed * KMH_PER_SPEED));
  }

  // ----- Mundo rola em direção à câmera -----
  const avanco = gameState.gameSpeed * WORLD_SPEED_FACTOR * dt;
  gameState.worldDistance += avanco;

  // ----- Estrada: o horizonte acompanha as curvas -----
  atualizarGiroDoHorizonte(dt);

  // ----- Pista: depois de uma certa distância ganha 5 faixas (pista/largura.js) -----
  atualizarLarguraDaPista(dt);

  // ----- Jogador: movimento lateral no mundo -----
  moverJogador(dt);

  // ----- Pontuação e velocidade progressiva -----
  // A pontuação que corre com o tempo é multiplicada pelo combo (combo/)
  adicionarPontos(0.5 * dt * multiplicadorDeCombo());
  gameState.baseSpeed = Math.min(
    gameState.baseSpeed + 0.001 * efeitoDeUpgrade("aceleracao") * dt,
    12 * efeitoDeUpgrade("velocidadeMaxima")
  );

  // ----- Dificuldade: o diretor decide o que surge na pista -----
  // (na câmera lenta o tempo do diretor também desacelera, mantendo o espaçamento)
  atualizarDiretor(dt * fatorDeVelocidadeDosPowerUps());

  // ----- Obstáculos: aproximação, comportamento e colisão -----
  atualizarObstaculos(dt, avanco);

  // ----- Power-ups: itens na pista, coleta e efeitos ativos -----
  atualizarGeracaoDePowerUps(dt);
  atualizarItensDePowerUp(dt, avanco);
  atualizarPowerUps(dt);
  atualizarFeedbackDePowerUps(dt);

  // ----- Quase-colisões: sequência e feedback na tela -----
  atualizarSequencia(dt);
  atualizarCombo(dt);
  atualizarFeedbackDeQuaseColisao(dt);
  atualizarAvisoDeCarro(dt);
  atualizarMissoes(dt);

  // ----- Partículas e sirene -----
  corridaFxPasso(dt);
  atualizarParticulas(dt);
  atualizarSirene(dt);

  // ----- Motor: o som acompanha a velocidade, as marchas e o turbo (audio/motor/) -----
  if (typeof atualizarSomDoMotor === "function") atualizarSomDoMotor(dt);
}

function moverJogador(dt) {
  // A conversão usa a câmera BASE (não o zoom da pista larga nem a vista em pé): a velocidade lateral
  // em unidades de mundo é sempre a mesma, em qualquer largura de pista ou formato de tela
  const pixelsPorUnidade = CAMERA_SCALE_BASE * projScale(PLAYER_Z);

  // player.speedX é em pixels por quadro na profundidade do jogador
  // Na derrapagem o controle cai (sistemas/derrapagem.js)
  const controle = atualizarDerrapagem(dt);
  const passo = (player.speedX * efeitoDeUpgrade("controleLateral") / pixelsPorUnidade) * dt * controle;

  if (input.left) player.worldX -= passo;
  if (input.right) player.worldX += passo;

  // Curvas empurram o carro para fora (força centrífuga)
  aplicarForcaLateral(dt);

  // Mantém o desenho inteiro dentro da pista
  const margem = 8 / pixelsPorUnidade;
  const limite = ROAD.half - PLAYER_WORLD_WIDTH / 2 - margem;

  player.worldX = Math.max(-limite, Math.min(limite, player.worldX));

  // Inclinação visual suavizada (durante a derrapagem ela é controlada por lá)
  if (player.derrapagem <= 0) {
    const alvo = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    player.steer += (alvo - player.steer) * 0.2 * dt;
  }

  atualizarVisaoLateral(dt);
  atualizarCameraPeloJogador();
  atualizarPosicaoDoJogador();
}

// =====================================================
// BATIDA E GAME OVER
// =====================================================

function iniciarBatida(obstacle) {
  gameState.isGameOver = true;
  gameState.isTurboActive = false;
  if (typeof cancelarDirecaoPorToque === "function") cancelarDirecaoPorToque();
  gameState.crashFrames = QUADROS_DE_BATIDA;
  gameState.flash = 1;
  gameState.tremor = 7;

  const caixa = obterCaixaDoJogador();
  emitirExplosao(caixa.cx, caixa.y + caixa.h * 0.25);

  if (typeof stopPoliceSiren === "function") stopPoliceSiren();
  if (typeof pararMotor === "function") pararMotor({ reiniciar: true, queda: true });

  // Batida: o impacto em volume moderado + um chiado curto de freada (só aqui: óleo e cone não freiam)
  if (typeof gerenciadorAudio !== "undefined") {
    gerenciadorAudio.tocarCurto("freada", AJUSTE_DE_SOM.freada);
    gerenciadorAudio.tocar("batida");
  }

  if (typeof checkAndSaveRecord === "function") {
    checkAndSaveRecord(gameState.score);
  }

  finalizarMissoesDaPartida();

  // Oficina: a partida rende moedas (resumo no Game Over)
  concederMoedasDaPartida();

  if (typeof registrarBatidaParaContinuacao === "function") registrarBatidaParaContinuacao(gameState.score);

  // Remove o carro atingido da vista para não atravessar o jogador
  const indice = obstacles.indexOf(obstacle);
  if (indice >= 0) obstacles.splice(indice, 1);
}

function atualizarBatida(dt) {
  // Desacelera até parar e deixa efeitos terminarem
  gameState.gameSpeed *= Math.pow(0.94, dt);
  gameState.worldDistance += gameState.gameSpeed * WORLD_SPEED_FACTOR * dt;
  gameState.speedEffect *= Math.pow(0.9, dt);
  gameState.flash = Math.max(0, gameState.flash - 0.06 * dt);
  gameState.tremor = Math.max(0, gameState.tremor - 0.18 * dt);

  corridaFxPasso(dt);
  atualizarParticulas(dt);
  atualizarFeedbackDeQuaseColisao(dt);
  atualizarFeedbackDePowerUps(dt);
  atualizarAvisoDeCarro(dt);
  atualizarMissoes(dt);
  atualizarCombo(dt);
}

function mostrarGameOver() {
  if (finalScoreElement) {
    finalScoreElement.textContent = Math.floor(gameState.score)
      .toString()
      .padStart(5, "0");
  }

  if (finalExtrasElement) finalExtrasElement.textContent = resumoDaPartida();

  if (gameOverScreen) gameOverScreen.classList.remove("hidden");

  // Recompensa de continuar (3.8.0): oferecida só agora, com o Game Over na tela
  if (typeof oferecerContinuacao === "function") oferecerContinuacao();
}

// =====================================================
// SIRENE DA VIATURA
// =====================================================

// A sirene nasce baixinha quando a viatura surge lá longe e vai subindo à medida que ela se aproxima
function atualizarSirene(dt = 1) {
  let zMaisProxima = null;

  obstacles.forEach((o) => {
    if (o.type === "police" && o.z > PLAYER_Z && (zMaisProxima === null || o.z < zMaisProxima)) zMaisProxima = o.z;
  });

  if (zMaisProxima !== null && typeof playPoliceSiren === "function") playPoliceSiren();
  if (typeof atualizarVolumeDaSirene === "function") atualizarVolumeDaSirene(zMaisProxima, dt);
}

// =====================================================
// INTERFACE (HTML)
// =====================================================

const ultimoHud = { score: "", speed: "", turbo: -1 };

function atualizarInterface() {
  const pontos = Math.floor(gameState.score).toString().padStart(5, "0");

  if (scoreElement && ultimoHud.score !== pontos) {
    scoreElement.textContent = pontos;
    ultimoHud.score = pontos;
  }

  const velocidade = Math.floor(gameState.gameSpeed * KMH_PER_SPEED);

  // O número mostrado já está na unidade escolhida (km/h ou mph)
  const velocidadeMostrada = converterVelocidade(velocidade);

  if (speedometerElement && ultimoHud.speed !== velocidadeMostrada) {
    speedometerElement.innerHTML = htmlDaVelocidade(velocidade);
    ultimoHud.speed = velocidadeMostrada;
  }

  const energiaTurbo = Math.round(gameState.turboEnergy);

  if (ultimoHud.turbo !== energiaTurbo) {
    if (turboBar) turboBar.style.width = `${energiaTurbo}%`;
    if (turboPercentage) turboPercentage.textContent = `${energiaTurbo}%`;
    ultimoHud.turbo = energiaTurbo;
  }

  if (typeof turboBtn !== "undefined" && turboBtn) {
    // aria-disabled (e não disabled): a área continua sendo "botão" para o toque, que nunca dirige
    const vazio = gameState.turboEnergy <= 0;

    turboBtn.setAttribute("aria-disabled", vazio ? "true" : "false");
    turboBtn.classList.toggle("turbo-empty", vazio);
  }
}

// Velocidade e distância do HUD em HTML, nas unidades escolhidas
function atualizarUnidadesNoHud() {
  ultimoHud.speed = "";
  atualizarInterface();

  if (typeof atualizarExibicaoOdometro === "function") atualizarExibicaoOdometro();
}

// Trocar o idioma ou uma unidade no meio da partida (pelo menu de pausa): refaz os textos
// que o JavaScript escreve e redesenha o canvas, sem reiniciar nada
aoMudarIdioma(() => {
  atualizarUnidadesNoHud();

  if (finalExtrasElement && gameOverScreen && !gameOverScreen.classList.contains("hidden")) {
    finalExtrasElement.textContent = resumoDaPartida();
  }

  if (typeof redesenharSeParado === "function") redesenharSeParado();
});

// =====================================================
// RENDERIZAÇÃO
// =====================================================

function renderizar() {
  // Tremor de câmera (batida): medido para a resolução original de 1,5, então
  // acompanha a resolução atual do canvas e o balanço visual não muda
  const fatorDeTremor = RENDER_SCALE / 1.5;
  const tx = gameState.tremor ? (Math.random() - 0.5) * gameState.tremor * fatorDeTremor : 0;
  const ty = gameState.tremor ? (Math.random() - 0.5) * gameState.tremor * fatorDeTremor : 0;

  ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, tx, ty);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";

  atualizarCameraPeloJogador();

  // Curvas e morros visíveis neste quadro
  atualizarPerfil();

  // Câmera da corrida (zoom, inclinação, trepidação): só o mundo; o HUD fica parado
  ctx.save();
  corridaFxCameraAplicar();

  // Em pé o mundo todo sobe VISTA.subida unidades (o carro fica mais alto): o topo ganha uma faixa de céu
  if (VISTA.subida > 0) {
    desenharTopoDoCeuEmPe();
    ctx.save();
    ctx.translate(0, -VISTA.subida);
  }

  // Cenário base (céu, terreno, acostamento, asfalto)
  drawTrack();

  // Objetos 3D ordenados por profundidade: o jogador entra no meio da lista
  const cena = coletarObjetosDaCena(obstacles);

  desenharObjetos(cena, "tras");
  drawPlayer();
  desenharAuraDoJogador();
  desenharObjetos(cena, "frente");

  desenharParticulas();

  // Atmosfera e HUD por cima de tudo
  drawHorizonAtmosphere();
  drawSunBloom();
  if (VISTA.subida > 0) ctx.restore();
  ctx.restore();
  drawSpeedLines();
  drawVignette();
  corridaFxFinal();
  desenharEfeitoDeTelaDePowerUps();

  desenharHudNoCanvas();
  desenharHudDePowerUps();
  if (VISTA.retrato) comEscalaEmTorno(6, 6, 0.5, desenharPainelDeCombo);   // em pé: painel pequeno, no canto, fora do caminho dos carros
  else desenharPainelDeCombo();
  desenharMedidorDeSequencia();
  // Os textos nascem junto do carro (coordenadas do mundo): em pé acompanham a subida do mundo
  ctx.save();
  ctx.translate(0, -VISTA.subida);
  desenharFeedbackDeQuaseColisao();
  desenharFeedbackDePowerUps();
  ctx.restore();

  if (gameState.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${gameState.flash * 0.7})`;
    ctx.fillRect(0, 0, VISTA.largura, GAME_HEIGHT);
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// Primeiro quadro estático (cena visível atrás do menu inicial).
// Chamado por inicio/pronto.js quando todos os scripts já carregaram.
function iniciarCena() {
  reiniciarTracado();
  atualizarCameraPeloJogador();
  atualizarPosicaoDoJogador();
  renderizar();
}
