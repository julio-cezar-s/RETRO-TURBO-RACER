// js/ecras/hud.js
// HUD desenhado no canvas: velocímetro analógico e indicador de turbo.
// Pontuação, distância e barra de turbo continuam no HTML (acessíveis).

const HUD_FONTE = '"Bahnschrift", "Arial Narrow", "Segoe UI", system-ui, sans-serif';
const ARCO_INICIO = Math.PI * 0.75;
const ARCO_FIM = Math.PI * 2.25;

// Em pé (vista estreita) cada unidade lógica vira ~2 pixels da tela: os medidores do canvas são
// desenhados menores (fator ESCALA_DO_HUD_EM_PE) em torno do próprio centro, para não cobrir a pista
const ESCALA_DO_HUD_EM_PE = 0.58;

function comEscalaEmTorno(cx, cy, fator, desenhar) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(fator, fator);
  ctx.translate(-cx, -cy);
  desenhar();
  ctx.restore();
}

function desenharHudNoCanvas() {
  if (VISTA.retrato) {
    const f = ESCALA_DO_HUD_EM_PE;

    comEscalaEmTorno(42, GAME_HEIGHT - 40, f, () => desenharVelocimetro(42, GAME_HEIGHT - 40, 46));
    comEscalaEmTorno(VISTA.largura - 52, GAME_HEIGHT - 52, f, () => desenharIndicadorTurbo(VISTA.largura - 52, GAME_HEIGHT - 52, 33));
  } else {
    desenharVelocimetro(60, GAME_HEIGHT - 56, 46);
    desenharIndicadorTurbo(VISTA.largura - 52, GAME_HEIGHT - 52, 33);
  }
  desenharIndicadorDeNivel();

  // Avisos de evento: pílulas pequenas e translúcidas empilhadas no alto, perto do horizonte (veja
  // desenharPilulaDeAviso). Só aparecem enquanto o evento está ativo e somem rápido.
  iniciarPilhaDeAvisos();
  desenharAvisoDeNivel();
  desenharAvisoDePista();
  desenharAvisoDeCarro();
  desenharAvisoDeMissao();
}

// Avisos de nível e de pista mais larga (um por pílula)
function desenharAvisoDeNivel() {
  if (gameState.nivelAviso <= 0 || gameState.nivel <= 1) return;

  const t = gameState.nivelAviso / AVISO_DE_NIVEL;

  desenharPilulaDeAviso({ cor: "#00e5ff", texto: traduzir("hud.nivel", { n: gameState.nivel }), progresso: t });
}

function desenharAvisoDePista() {
  if (gameState.avisoPista <= 0) return;

  const t = gameState.avisoPista / AVISO_DA_PISTA;

  desenharPilulaDeAviso({ cor: "#ffd23f", texto: traduzir("hud.pistaLarga", { n: gameState.avisoFaixas }), progresso: t });
}

// Etiqueta fixa com o nível atual (o aviso de subida de nível é uma pílula: desenharAvisoDeNivel)
function desenharIndicadorDeNivel() {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Etiqueta fixa, discreta. Em pé ela fica na mesma linha do painel de combo, logo à direita dele
  // (coluna do canto esquerdo: combo + nível, depois a etiqueta de sequência), longe do meio da pista
  const largura = VISTA.retrato ? 46 : 68;
  const altura = VISTA.retrato ? 13 : 16;
  const etiquetaX = VISTA.retrato ? 62 + largura / 2 : VISTA.largura / 2;
  const etiquetaY = VISTA.retrato ? 8 : 6;

  ctx.fillStyle = "rgba(6,12,24,0.45)";
  ctx.fillRect(etiquetaX - largura / 2, etiquetaY, largura, altura);
  ctx.fillStyle = "rgba(160,225,245,0.9)";
  ctx.font = `700 ${VISTA.retrato ? 8 : 9}px ${HUD_FONTE}`;
  ctx.fillText(traduzir("hud.nivel", { n: gameState.nivel }), etiquetaX, etiquetaY + altura / 2 + 0.5);

  ctx.restore();
}

function corDoMedidor(t) {
  // ciano → amarelo → magenta
  if (t < 0.55) return misturarCor("#00e5ff", "#ffd23f", t / 0.55);
  return misturarCor("#ffd23f", "#ff2e63", (t - 0.55) / 0.45);
}

// Cores padrão do disco; o indicador de turbo usa as suas (azul parado, laranja ativo)
const DISCO_PADRAO = { centro: "rgba(22,36,58,0.82)", borda: "rgba(4,8,18,0.88)", aro: "rgba(120,200,235,0.45)", aroLargura: 1 };

function discoDoMedidor(cx, cy, r, cores = DISCO_PADRAO) {
  const g = ctx.createRadialGradient(cx, cy - r * 0.3, r * 0.1, cx, cy, r * 1.1);
  g.addColorStop(0, cores.centro);
  g.addColorStop(1, cores.borda);

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = cores.aro;
  ctx.lineWidth = cores.aroLargura;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
  ctx.stroke();
}

// =====================================================
// VELOCÍMETRO
// =====================================================

function desenharVelocimetro(cx, cy, r) {
  // O mostrador segue a unidade de velocidade escolhida (km/h ou mph), mas a velocidade real não muda
  const escala = mostradorDeVelocidade();
  const fator = fatorDaVelocidade();
  const velocidade = gameState.gameSpeed * KMH_PER_SPEED * fator;
  const t = Math.max(0, Math.min(1, velocidade / escala.maximo));
  const varredura = ARCO_FIM - ARCO_INICIO;

  ctx.save();

  discoDoMedidor(cx, cy, r);

  // Trilho
  ctx.lineCap = "butt";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(255,255,255,0.1)";
  ctx.beginPath();
  ctx.arc(cx, cy, r - 5, ARCO_INICIO, ARCO_FIM);
  ctx.stroke();

  // Preenchimento em segmentos coloridos
  const segmentos = 28;
  const cheios = Math.round(t * segmentos);

  for (let i = 0; i < cheios; i++) {
    const a0 = ARCO_INICIO + (i / segmentos) * varredura;
    const a1 = ARCO_INICIO + ((i + 0.82) / segmentos) * varredura;

    ctx.strokeStyle = corDoMedidor(i / segmentos);
    ctx.beginPath();
    ctx.arc(cx, cy, r - 5, a0, a1);
    ctx.stroke();
  }

  // Marcas e números
  ctx.fillStyle = "rgba(220,240,255,0.85)";
  ctx.strokeStyle = "rgba(220,240,255,0.55)";
  ctx.font = `700 7px ${HUD_FONTE}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (let v = 0; v <= escala.maximo; v += escala.passoMenor) {
    const ang = ARCO_INICIO + (v / escala.maximo) * varredura;
    const maior = v % escala.passoMaior === 0;
    const r0 = r - (maior ? 15 : 12);
    const r1 = r - 10;

    ctx.lineWidth = maior ? 1.2 : 0.7;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
    ctx.stroke();

    if (maior) {
      ctx.fillText(String(v), cx + Math.cos(ang) * (r - 24), cy + Math.sin(ang) * (r - 24));
    }
  }

  // Ponteiro
  const ang = ARCO_INICIO + t * varredura;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang);

  ctx.shadowColor = "rgba(255,46,99,0.9)";
  ctx.shadowBlur = 5;
  ctx.fillStyle = "#ff2e63";
  ctx.beginPath();
  ctx.moveTo(-6, -1.6);
  ctx.lineTo(r - 14, -0.6);
  ctx.lineTo(r - 14, 0.6);
  ctx.lineTo(-6, 1.6);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  // Cubo central
  ctx.fillStyle = "#10182a";
  ctx.strokeStyle = "#7fdcff";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Unidade
  ctx.fillStyle = "rgba(150,215,240,0.9)";
  ctx.font = `700 6.5px ${HUD_FONTE}`;
  ctx.fillText(rotuloDaVelocidade(), cx, cy + r * 0.52);

  ctx.restore();
}

// =====================================================
// INDICADOR DE TURBO
// =====================================================

// O indicador é também o botão de turbo (a área de toque invisível fica sobre ele): azul em repouso,
// laranja enquanto o turbo está ativo; volta ao azul sozinho quando o turbo termina.
const DISCO_TURBO = {
  parado: { centro: "rgba(16,72,128,0.9)", borda: "rgba(4,26,58,0.94)", aro: "rgba(0,229,255,0.8)", aroLargura: 1.6 },
  ativo: { centro: "rgba(205,104,12,0.94)", borda: "rgba(112,46,4,0.96)", aro: "rgba(255,179,71,0.98)", aroLargura: 2.4 },
};

function discoDoTurbo() {
  return gameState.isTurboActive ? DISCO_TURBO.ativo : DISCO_TURBO.parado;
}

function desenharIndicadorTurbo(cx, cy, r) {
  const energia = gameState.turboEnergy / 100;
  const ativo = gameState.isTurboActive;
  const vazio = gameState.turboEnergy <= 1;
  const pulso = 0.5 + 0.5 * Math.sin(performance.now() / 140);

  ctx.save();

  discoDoMedidor(cx, cy, r, discoDoTurbo());

  const varredura = ARCO_FIM - ARCO_INICIO;

  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255,255,255,0.1)";
  ctx.beginPath();
  ctx.arc(cx, cy, r - 4, ARCO_INICIO, ARCO_FIM);
  ctx.stroke();

  if (energia > 0.005) {
    const cor = ativo ? "#ffb347" : energia < 0.25 ? "#ff4a5e" : "#00e5ff";

    ctx.shadowColor = cor;
    ctx.shadowBlur = ativo ? 10 : 4;
    ctx.strokeStyle = cor;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 4, ARCO_INICIO, ARCO_INICIO + energia * varredura);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Chama
  const cor = vazio
    ? `rgba(255,74,94,${0.4 + pulso * 0.6})`
    : ativo ? "#ffd27a" : "#9fefff";

  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 15);
  ctx.bezierCurveTo(cx + 10, cy - 5, cx + 11, cy + 6, cx + 5, cy + 11);
  ctx.bezierCurveTo(cx + 3, cy + 7, cx + 1, cy + 6, cx, cy + 2);
  ctx.bezierCurveTo(cx - 1, cy + 6, cx - 3, cy + 7, cx - 5, cy + 11);
  ctx.bezierCurveTo(cx - 11, cy + 6, cx - 10, cy - 5, cx, cy - 15);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = ativo ? "#fff7da" : "rgba(12,20,36,0.85)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 5, 3, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rótulo
  ctx.fillStyle = "rgba(160,225,245,0.9)";
  ctx.font = `700 6.5px ${HUD_FONTE}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(traduzir(vazio ? "termos.turboVazio" : "termos.turbo"), cx, cy + r * 0.62);

  ctx.restore();
}


// ----- Avisos compactos -----
// Uma pílula pequena (uma linha, ~18 unidades de altura, fundo translúcido) no alto da vista: a área
// do céu/horizonte, longe do carro e dos obstáculos que importam. Vários avisos se empilham para baixo.
const PILULA = { altura: 18, passo: 21, topo: 24, topoEmPe: 70, alfaMaximo: 0.88, fonte: 10, fonteEmPe: 7.5 };

let pilhaDeAvisos = 0;

function iniciarPilhaDeAvisos() {
  pilhaDeAvisos = 0;
}

// progresso: 1 → 0 durante a vida do aviso (surge nos primeiros quadros, some no fim)
function desenharPilulaDeAviso({ cor, etiqueta = "", texto, progresso }) {
  const posicao = pilhaDeAvisos++;
  const passo = VISTA.retrato ? 17 : PILULA.passo;
  const topo = (VISTA.retrato ? PILULA.topoEmPe : PILULA.topo) + posicao * passo;
  const alfa = Math.max(0, Math.min(1, (1 - progresso) * 12, progresso * 8)) * PILULA.alfaMaximo;
  const desliz = (1 - Math.min(1, (1 - progresso) * 12)) * -6;

  if (alfa <= 0) return;

  ctx.save();
  ctx.globalAlpha = alfa;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  const folga = VISTA.largura - 12;
  let tamanho = VISTA.retrato ? PILULA.fonteEmPe : PILULA.fonte;
  const altura = VISTA.retrato ? 14 : PILULA.altura;

  ctx.font = `800 ${tamanho}px ${HUD_FONTE}`;
  let larguraEtiqueta = etiqueta ? ctx.measureText(etiqueta).width + 6 : 0;
  let larguraTexto = ctx.measureText(texto).width;

  // Em vista estreita etiqueta e texto encolhem juntos para caber
  if (larguraTexto + larguraEtiqueta + 14 > folga) {
    tamanho = Math.max(6, tamanho * (folga - 14) / (larguraTexto + larguraEtiqueta));
    ctx.font = `800 ${tamanho}px ${HUD_FONTE}`;
    larguraEtiqueta = etiqueta ? ctx.measureText(etiqueta).width + 6 : 0;
    larguraTexto = ctx.measureText(texto).width;
  }

  const largura = Math.min(folga, larguraEtiqueta + larguraTexto + 14);
  const x = (VISTA.largura - largura) / 2;
  const y = topo + desliz;

  ctx.fillStyle = "rgba(6,12,24,0.72)";
  ctx.strokeStyle = cor;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, largura, altura, altura / 2);
  ctx.fill();
  ctx.stroke();

  let cursor = x + 7;

  if (etiqueta) {
    ctx.fillStyle = cor;
    ctx.fillText(etiqueta, cursor, y + altura / 2 + 0.5);
    cursor += larguraEtiqueta;
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillText(texto, cursor, y + altura / 2 + 0.5);

  ctx.restore();
}
