/* js/pista/largura.js
   A pista começa com 3 faixas e vai ganhando mais duas a cada ETAPA: 5 faixas e depois 7.

   Como funciona (4.8.0, 7 faixas na 4.9.0):
     - Passada a distância de uma etapa (FAIXAS.etapas), a pista alarga aos poucos
       (FAIXAS.transicao quadros por etapa): as bordas, o acostamento e o cenário se afastam
       do centro e surgem as divisórias novas.
     - A câmera "se afasta" na mesma proporção (CAMERA_SCALE diminui, FAIXAS.zoom), senão a pista
       nova não cabe na tela. Os carros ficam menores, mas a hitbox (em unidades de mundo) não muda.
     - LANE_COUNT só sobe quando a transição daquela etapa termina: até lá tudo que surge usa as
       faixas antigas, então nada aparece fora do asfalto.
     - Reiniciar a partida volta para 3 faixas.
*/

const FAIXAS = {
  maximo: 7,
  // Distância (unidades de mundo) em que cada etapa começa a alargar (o nível 4 começa em 450)
  etapas: [
    { faixas: 5, distancia: 400 },
    { faixas: 7, distancia: 1100 },
  ],
  maximoEmPe: 5,     // celular em pé (vista estreita): no máximo 5 faixas
  transicao: 260,    // quadros (≈ 4 s) para a pista ganhar as duas faixas de uma etapa
  // Escala da câmera para cada total de faixas (1 = a de 3 faixas)
  zoom: { 3: 1, 5: 0.76, 7: 0.57 },
};

const AVISO_DA_PISTA = 170;   // quadros que o aviso fica na tela

const larguraDaPista = {
  faixas: LANE_COUNT_BASE,   // largura atual em faixas, contínua (3 → 5 → 7)
  avisadas: LANE_COUNT_BASE, // maior total de faixas que já foi avisado
};

// 0 → 1 suave (começa e termina devagar)
function suavizarLargura(t) {
  return t * t * (3 - 2 * t);
}

// Largura "de exibição": cada etapa de 2 faixas abre devagar no começo e no fim
function larguraSuave() {
  const bruta = larguraDaPista.faixas - LANE_COUNT_BASE;
  const etapa = Math.min(Math.floor(bruta / 2), (FAIXAS.maximo - LANE_COUNT_BASE) / 2 - 1);
  const fracao = Math.min(1, bruta / 2 - etapa);

  return LANE_COUNT_BASE + 2 * etapa + 2 * suavizarLargura(fracao);
}

// Escala da câmera para uma largura em faixas (interpola entre os totais de FAIXAS.zoom)
function zoomParaLargura(faixas) {
  const totais = Object.keys(FAIXAS.zoom).map(Number).sort((a, b) => a - b);

  for (let i = 0; i < totais.length - 1; i++) {
    const a = totais[i];
    const b = totais[i + 1];

    if (faixas <= b) {
      const t = (faixas - a) / (b - a);
      return FAIXAS.zoom[a] + (FAIXAS.zoom[b] - FAIXAS.zoom[a]) * Math.max(0, t);
    }
  }

  return FAIXAS.zoom[totais[totais.length - 1]];
}

// Aplica a largura atual na geometria da pista, na câmera e na contagem de faixas
function aplicarLarguraDaPista() {
  const exibida = larguraSuave();
  const extra = (exibida - LANE_COUNT_BASE) / 2;
  const metade = ROAD_HALF_WIDTH + extra;

  ROAD.half = metade;
  ROAD.extra = extra;
  ROAD.edgeLineOuter = metade - 0.06;
  ROAD.edgeLineInner = metade - 0.13;
  ROAD.kerbOuter = metade + 0.14;
  ROAD.shoulderOuter = metade + 0.75;

  // Divisórias: ±0,5 sempre; ±1,5 aparece quando passa de 3 faixas, ±2,5 quando passa de 5
  const linhas = [-0.5, 0.5];

  for (let j = 1; larguraDaPista.faixas > LANE_COUNT_BASE + 2 * (j - 1); j++) {
    linhas.unshift(-(j + 0.5));
    linhas.push(j + 0.5);
  }

  ROAD.linhas = linhas;

  if (VISTA.retrato) {
    // Em pé: a escala é a que faz a pista (de ponta a ponta) preencher a largura da vista na profundidade
    // do jogador; assim o carro é o maior possível com 3, 5 ou 7 faixas
    const ajuste = (VISTA.largura * 1.04) / (2 * metade * projScale(PLAYER_Z));

    CAMERA_SCALE = Math.min(CAMERA_SCALE_BASE, ajuste);
  } else {
    CAMERA_SCALE = CAMERA_SCALE_BASE * zoomParaLargura(exibida);
  }

  // Só conta a faixa nova quando a etapa terminou (3, 5 ou 7)
  LANE_COUNT = LANE_COUNT_BASE + 2 * Math.floor((larguraDaPista.faixas - LANE_COUNT_BASE) / 2 + 1e-9);
}

// Total de faixas que a distância atual pede
function faixasPedidasPelaDistancia() {
  let alvo = LANE_COUNT_BASE;

  FAIXAS.etapas.forEach((e) => {
    // Em pé não cabe pista de 7 faixas: o limite é FAIXAS.maximoEmPe
    if (gameState.worldDistance >= e.distancia && (!VISTA.retrato || e.faixas <= FAIXAS.maximoEmPe)) alvo = e.faixas;
  });

  return alvo;
}

// Chamado a cada quadro de jogo
function atualizarLarguraDaPista(dt) {
  if (gameState.avisoPista > 0) gameState.avisoPista -= dt;

  const alvo = faixasPedidasPelaDistancia();

  if (larguraDaPista.faixas >= alvo) return;

  larguraDaPista.faixas = Math.min(alvo, larguraDaPista.faixas + (2 * dt) / FAIXAS.transicao);

  if (alvo > larguraDaPista.avisadas) {
    larguraDaPista.avisadas = alvo;
    gameState.avisoPista = AVISO_DA_PISTA;
    gameState.avisoFaixas = alvo;
  }

  aplicarLarguraDaPista();
}

// Nova partida: volta para as 3 faixas
function reiniciarLarguraDaPista() {
  larguraDaPista.faixas = LANE_COUNT_BASE;
  larguraDaPista.avisadas = LANE_COUNT_BASE;

  aplicarLarguraDaPista();
}
