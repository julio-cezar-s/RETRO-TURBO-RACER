/* js/tiro/jogo/laco.js
   JOGO DE TIRO: o laço de animação: um quadro por vez.
*/

// ----- Laço -----

// Um quadro do laço de animação: atualiza a simulação e desenha.
function tiroLaco(instante) {
  if (tiroJogo.estado !== "jogando") {
    tiroJogo.quadroPedido = 0;

    return;
  }

  const dt = Math.min(0.05, Math.max(0, (instante - tiroJogo.ultimoInstante) / 1000));

  tiroJogo.ultimoInstante = instante;

  try {
    tiroAjustarQualidade(instante);
    if (!tiroJogo.mochilaAberta) tiroAtualizar(tiroJogo, dt);

    tiroDesenharQuadro();
  } catch (erro) {
    // Um erro num quadro nunca deve travar a página: pausa o tiro e deixa a corrida intacta
    console.error(erro);
    tiroJogo.estado = "pausado";
    tiroMostrarPainel("pausa");

    return;
  }

  if (tiroJogo.estado === "jogando") tiroJogo.quadroPedido = requestAnimationFrame(tiroLaco);
}

// Liga o laço de animação.
function tiroIniciarLaco() {
  if (tiroJogo.quadroPedido) cancelAnimationFrame(tiroJogo.quadroPedido);

  tiroJogo.ultimoInstante = performance.now();
  tiroJogo.quadroPedido = requestAnimationFrame(tiroLaco);
}
