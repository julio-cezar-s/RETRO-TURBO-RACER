/* js/tiro/jogo/abrir.js
   JOGO DE TIRO: abrir e fechar a tela do tiro e a preparação feita uma vez ao carregar a página.
*/

// Abre a tela do tiro (chamada pela escolha de jogos).
function abrirTiro() {
  const tela = document.getElementById("tiroScreen");

  if (!tela) return;

  tiroLigarEntrada();
  tela.classList.remove("hidden");
  tiroAjustarTamanho();
  tiroNovaPartida();
  tiroJogo.estado = "inicio";
  tiroDesenharQuadro();
  tiroMostrarPainel("inicio");
  document.getElementById("tiroToque")?.classList.toggle("tiro-toque-visivel", tiroEhToque());
}

// Fecha a tela do tiro e volta à escolha de jogos.
function fecharTiro() {
  const tela = document.getElementById("tiroScreen");

  tiroJogo.estado = "parado";
  tiroEfeitosLimpar();

  if (tiroJogo.quadroPedido) cancelAnimationFrame(tiroJogo.quadroPedido);

  tiroJogo.quadroPedido = 0;
  tiroLimparEntrada();

  try {
    if (document.exitPointerLock) document.exitPointerLock();
  } catch (erro) {
    // nada a soltar
  }

  if (tela) tela.classList.add("hidden");
}

// Prepara o tiro uma vez ao carregar a página: pega os elementos e liga os botões.
function iniciarTiro() {
  const ligar = (id, aoClicar) => document.getElementById(id)?.addEventListener("click", aoClicar);

  ligar("tiroComecarBtn", tiroComecar);
  ligar("tiroRetomarBtn", tiroRetomar);
  ligar("tiroNovaBtn", tiroComecar);
  ligar("tiroSairBtn", fecharTiro);

  window.addEventListener("resize", () => {
    if (!tiroTelaAberta()) return;

    tiroAjustarTamanho();
    tiroDesenharQuadro();
  });

  // Mudar de aba pausa (o laço também não roda com a aba escondida)
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) tiroPausar();
  });
}
