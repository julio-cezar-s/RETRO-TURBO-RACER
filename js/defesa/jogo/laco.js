/* js/defesa/jogo/laco.js
   DEFESA DE TORRES: o laço de animação: um quadro por vez, na velocidade escolhida.
*/

// ----- Laço -----

// Um quadro do laço de animação: avança a simulação (na velocidade escolhida) e desenha.
function defesaQuadro(agora) {
  const j = defesaJogo;

  j.quadroPedido = 0;

  if (!defesaTelaAberta() || j.estado === "parado") return;

  const real = j.ultimoTempo ? Math.min(0.1, (agora - j.ultimoTempo) / 1000) : 0;

  j.ultimoTempo = agora;
  j.relogioVisual = (j.relogioVisual || 0) + real;

  if (j.estado === "jogando") {
    const total = real * j.velocidade;
    const passos = Math.max(1, Math.ceil(total / 0.04));

    for (let i = 0; i < passos && j.estado === "jogando"; i += 1) defesaPasso(total / passos);
  }

  if (j.avisoTempo > 0) j.avisoTempo -= real;

  defesaDesenhar();
  defesaAtualizarHud();
  defesaIniciarLaco();
}

// Liga o laço de animação (requestAnimationFrame).
function defesaIniciarLaco() {
  if (defesaJogo.quadroPedido || typeof requestAnimationFrame !== "function") return;

  defesaJogo.quadroPedido = requestAnimationFrame(defesaQuadro);
}
