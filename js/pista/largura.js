/* js/pista/largura.js
   A pista começa com 3 faixas e, depois de uma certa distância, ganha mais duas (5 no total).

   Como funciona (4.8.0):
     - Passada a distância FAIXAS.distancia, a pista alarga aos poucos (FAIXAS.transicao quadros):
       as bordas, o acostamento e o cenário se afastam do centro e surgem as divisórias novas.
     - A câmera "se afasta" na mesma proporção (CAMERA_SCALE diminui), senão a pista nova não cabe
       na tela. Os carros ficam um pouco menores, mas a hitbox (em unidades de mundo) não muda.
     - LANE_COUNT só vira 5 quando a transição termina: até lá tudo que surge usa as 3 faixas,
       então nada aparece fora do asfalto.
     - Reiniciar a partida volta para 3 faixas.
*/

const FAIXAS = {
  maximo: 5,
  distancia: 400,    // unidades de mundo percorridas até começar a alargar (nível 4 começa em 450)
  transicao: 260,    // quadros (≈ 4 s) para a pista chegar nas 5 faixas
  zoom: 0.76,        // escala da câmera com 5 faixas (1 = a de 3 faixas)
};

const AVISO_DA_PISTA = 170;   // quadros que o aviso fica na tela

const larguraDaPista = {
  progresso: 0,      // 0 = 3 faixas, 1 = 5 faixas
  avisou: false,
};

// 0 → 1 suave (começa e termina devagar)
function suavizarLargura(t) {
  return t * t * (3 - 2 * t);
}

// Aplica o progresso atual na geometria da pista, na câmera e na contagem de faixas
function aplicarLarguraDaPista() {
  const t = suavizarLargura(larguraDaPista.progresso);
  const extra = ((FAIXAS.maximo - LANE_COUNT_BASE) / 2) * t;
  const metade = ROAD_HALF_WIDTH + extra;

  ROAD.half = metade;
  ROAD.extra = extra;
  ROAD.edgeLineOuter = metade - 0.06;
  ROAD.edgeLineInner = metade - 0.13;
  ROAD.kerbOuter = metade + 0.14;
  ROAD.shoulderOuter = metade + 0.75;

  ROAD.linhas = larguraDaPista.progresso > 0 ? [-1.5, -0.5, 0.5, 1.5] : [-0.5, 0.5];

  CAMERA_SCALE = CAMERA_SCALE_BASE * (1 - (1 - FAIXAS.zoom) * t);
  LANE_COUNT = larguraDaPista.progresso >= 1 ? FAIXAS.maximo : LANE_COUNT_BASE;
}

// Chamado a cada quadro de jogo
function atualizarLarguraDaPista(dt) {
  if (gameState.avisoPista > 0) gameState.avisoPista -= dt;

  if (gameState.worldDistance < FAIXAS.distancia || larguraDaPista.progresso >= 1) return;

  larguraDaPista.progresso = Math.min(1, larguraDaPista.progresso + dt / FAIXAS.transicao);

  if (!larguraDaPista.avisou) {
    larguraDaPista.avisou = true;
    if (typeof mostrarAvisoDaPista === "function") mostrarAvisoDaPista();
  }

  aplicarLarguraDaPista();
}

// Mostra o aviso no HUD (ecras/hud.js desenha)
function mostrarAvisoDaPista() {
  gameState.avisoPista = AVISO_DA_PISTA;
}

// Nova partida: volta para as 3 faixas
function reiniciarLarguraDaPista() {
  larguraDaPista.progresso = 0;
  larguraDaPista.avisou = false;

  aplicarLarguraDaPista();
}
