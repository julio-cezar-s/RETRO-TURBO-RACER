/* js/defesa/efeitos/geral.js
   EFEITOS DA DEFESA (4.62.0): liga os efeitos ao desenho da defesa. Ganchos:
   defesaFxSolo (js/defesa/vista.js, antes de torres e robôs), defesaFxAlto (fim de defesaDesenhar),
   defesaFxRoboExplodiu (js/defesa/jogo/robos.js), defesaFxVazamento (js/defesa/jogo/passo.js) e defesaFxLimpar (partida nova e fechar).
*/

// Marcas de queimado no chão (por baixo de torres e robôs).
function defesaFxSolo(ctx) {
  if (efeitosDesligados()) return;

  defesaFxDesenharMarcas(ctx);
}

// Tudo que fica por cima: atualiza, desenha fumaça, luz, vinheta e grão; aplica câmera e cor.
function defesaFxAlto(ctx) {
  if (efeitosDesligados()) {
    defesaFxLimpar();

    return;
  }

  const j = defesaJogo;
  const agora = (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000;
  const dt = Math.max(0, Math.min(0.05, agora - (defesaFx.instante || agora)));
  const canvas = document.getElementById("defesaCanvas");
  const { w, h } = j.tam;

  defesaFx.instante = agora;
  defesaFx.tempo += dt;

  if (j.estado === "jogando") {
    defesaFxObservar(j, dt);
    defesaFxAtualizar(dt);
  }

  const perigo = defesaFxPerigo(j.energia, DEFESA.energiaInicial);

  defesaFxDesenharFumaca(ctx);
  defesaFxDesenharLuz(ctx);
  defesaFxDesenharVinheta(ctx, w, h, perigo, defesaFx.tempo);
  defesaFxDesenharGrao(ctx, w, h);

  defesaFxAplicarCamera(canvas, defesaFxReduzir() ? null : defesaFxTremor(defesaFx.trauma, defesaFx.tempo));
  defesaFxAplicarFiltro(canvas, defesaFxFiltro(perigo));
}

// Zera tudo e põe câmera e filtro no lugar (partida nova ou ao sair).
function defesaFxLimpar() {
  defesaFx.marcas.length = 0;
  defesaFx.brasas.length = 0;
  defesaFx.fumaca.length = 0;
  defesaFx.claroes.length = 0;
  defesaFx.vistos = new WeakSet();
  defesaFx.trauma = 0;
  defesaFx.instante = 0;

  const canvas = document.getElementById("defesaCanvas");

  defesaFxAplicarCamera(canvas, null);
  defesaFxAplicarFiltro(canvas, "");
}
