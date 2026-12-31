/* js/labirinto/jogo/abrir.js
   LABIRINTO SOMBRIO: abrir e fechar a tela do labirinto e a preparação feita uma vez ao carregar a página.
*/

// Abre a tela do labirinto (chamada pela escolha de jogos).
function abrirLabirinto() {
  const tela = document.getElementById("labirintoScreen");

  if (!tela) return;

  labLigarEntrada();
  labGarantirRecursos();
  tela.classList.remove("hidden");
  labJogo.melhor = labLerMelhor();
  labJogo.nivel = 1;
  labNovoNivel(1);
  labAjustarTamanho();
  labJogo.estado = "inicio";
  labJogo.lanterna = true;
  labDesenharQuadro();
  labMostrarPainel("inicio");
  document.getElementById("labToque")?.classList.toggle("tiro-toque-visivel", labEhToque());
}

// Fecha a tela do labirinto e volta à escolha de jogos.
function fecharLabirinto() {
  const tela = document.getElementById("labirintoScreen");

  labJogo.estado = "parado";
  labEfeitosLimpar();

  if (labJogo.quadroPedido) cancelAnimationFrame(labJogo.quadroPedido);

  labJogo.quadroPedido = 0;
  labLimparEntrada();

  try {
    if (document.exitPointerLock) document.exitPointerLock();
  } catch (erro) {
    // nada a soltar
  }

  if (tela) tela.classList.add("hidden");
}

// Prepara o labirinto uma vez ao carregar a página: pega os elementos e liga os botões.
function iniciarLabirinto() {
  const ligar = (id, aoClicar) => document.getElementById(id)?.addEventListener("click", aoClicar);

  ligar("labComecarBtn", () => labComecarNivel(1));
  ligar("labRetomarBtn", labRetomar);
  ligar("labProximoBtn", () => labComecarNivel(labJogo.nivel + 1));
  ligar("labTentarBtn", () => labComecarNivel(labJogo.nivel));
  ligar("labNovaBtn", () => labComecarNivel(1));
  ligar("labSairBtn", fecharLabirinto);

  window.addEventListener("resize", () => {
    if (!labTelaAberta()) return;

    labAjustarTamanho();

    if (labJogo.estado !== "jogando") labDesenharQuadro();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) labPausar();
  });

  if (typeof aoMudarIdioma === "function") {
    aoMudarIdioma(() => {
      if (labTelaAberta() && labJogo.estado !== "jogando") labMostrarPainel(labJogo.estado === "pausado" ? "pausa" : labJogo.painel);
    });
  }
}
