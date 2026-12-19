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
