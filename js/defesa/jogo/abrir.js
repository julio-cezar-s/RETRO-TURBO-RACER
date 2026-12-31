/* js/defesa/jogo/abrir.js
   DEFESA DE TORRES: abrir e fechar a tela da defesa e a preparação feita uma vez ao carregar a página.
*/

// ----- Abrir, fechar, iniciar -----

// Abre a tela da defesa (chamada pela escolha de jogos) e mostra o painel inicial.
function abrirDefesa() {
  const tela = document.getElementById("defesaScreen");

  if (!tela) return;

  defesaLigarEntrada();
  defesaPreencherLoja();
  tela.classList.remove("hidden");
  defesaJogo.liberadas = defesaLerLiberadas();
  defesaJogo.faseEscolhida = Math.min(defesaJogo.faseEscolhida, defesaJogo.liberadas);
  defesaNovaPartida();
  defesaAjustarTamanho();
  defesaJogo.estado = "inicio";
  defesaMostrarPainel("inicio");
  defesaAtualizarHud();
  defesaDesenhar();
  defesaIniciarLaco();
}

// Fecha a tela da defesa e volta à escolha de jogos.
function fecharDefesa() {
  const tela = document.getElementById("defesaScreen");

  defesaJogo.estado = "parado";

  if (defesaJogo.quadroPedido && typeof cancelAnimationFrame === "function") cancelAnimationFrame(defesaJogo.quadroPedido);

  defesaJogo.quadroPedido = 0;
  defesaFxLimpar();

  if (tela) tela.classList.add("hidden");
}

// Prepara a defesa uma vez ao carregar a página: pega os elementos da tela e liga os botões.
function iniciarDefesa() {
  const ligar = (id, aoClicar) => document.getElementById(id)?.addEventListener("click", aoClicar);

  ligar("defesaComecarBtn", defesaComecar);
  ligar("defesaRetomarBtn", defesaRetomar);
  ligar("defesaNovaBtn", defesaComecar);
  ligar("defesaSairBtn", fecharDefesa);
  ligar("defesaProximaBtn", () => {
    defesaJogo.faseEscolhida = Math.min(DEFESA_FASES.length - 1, defesaJogo.fase + 1);
    defesaComecar();
  });

  document.querySelectorAll("[data-fase]").forEach((botao) => {
    botao.addEventListener("click", () => defesaEscolherFase(Number(botao.getAttribute("data-fase"))));
  });
  ligar("defesaPausaBtn", defesaPausar);
  ligar("defesaVelBtn", defesaAlternarVelocidade);
  ligar("defesaOndaBtn", () => {
    // O clique que termina um arrasto para cima já ligou o automático: não conta como toque
    if (defesaJogo.arrastouParaCima) {
      defesaJogo.arrastouParaCima = false;
      return;
    }

    defesaToqueNoBotaoDeOnda();
  });

  const ondaBtn = document.getElementById("defesaOndaBtn");

  if (ondaBtn) {
    let inicioY = null;

    ondaBtn.addEventListener("pointerdown", (evento) => {
      inicioY = evento.clientY;
      defesaJogo.arrastouParaCima = false;
      defesaMostrarDicaAuto(!defesaJogo.auto && defesaJogo.estado === "jogando");

      try {
        if (ondaBtn.setPointerCapture) ondaBtn.setPointerCapture(evento.pointerId);
      } catch (erro) {
        // sem captura: o arrasto ainda funciona dentro do botão
      }
    });

    ondaBtn.addEventListener("pointerup", (evento) => {
      defesaMostrarDicaAuto(false);

      if (inicioY !== null && inicioY - evento.clientY > 36 && !defesaJogo.auto) {
        defesaJogo.arrastouParaCima = defesaLigarAuto();
      }

      inicioY = null;
    });

    ondaBtn.addEventListener("pointercancel", () => {
      defesaMostrarDicaAuto(false);
      inicioY = null;
    });
  }
  ligar("defesaMelhorarBtn", () => defesaMelhorar(defesaJogo.selecionada));
  ligar("defesaRamoABtn", () => defesaMelhorar(defesaJogo.selecionada, "a"));
  ligar("defesaRamoBBtn", () => defesaMelhorar(defesaJogo.selecionada, "b"));
  ligar("defesaFocoBtn", () => defesaFoco(defesaJogo.selecionada));
  ligar("defesaVenderBtn", () => defesaVender(defesaJogo.selecionada));

  document.querySelectorAll("[data-torre]").forEach((botao) => {
    botao.addEventListener("click", () => defesaEscolherTorre(botao.getAttribute("data-torre")));
  });

  const reajustar = () => {
    if (!defesaTelaAberta()) return;

    defesaAjustarTamanho();
    defesaDesenhar();
  };

  window.addEventListener("resize", reajustar);

  // Qualquer mudança no tamanho do campo (barra da torre, barra do navegador, teclado) refaz o desenho na
  // medida certa, em vez de esticar a imagem antiga.
  const campo = document.querySelector(".defesa-campo");

  if (campo && typeof ResizeObserver === "function") new ResizeObserver(reajustar).observe(campo);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) defesaPausar();
  });
}
