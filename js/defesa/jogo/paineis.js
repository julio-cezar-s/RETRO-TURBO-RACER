/* js/defesa/jogo/paineis.js
   DEFESA DE TORRES: telas de início, pausa, fim e escolha de fase; começar, pausar e retomar.
*/

// ----- Painéis -----

// Mostra o painel de início, pausa, fim ou escolha de fase (ou nenhum).
function defesaMostrarPainel(modo) {
  const j = defesaJogo;
  const painel = document.getElementById("defesaPainel");
  const mostrar = (id, sim) => document.getElementById(id)?.classList.toggle("hidden", !sim);

  if (!painel) return;

  painel.classList.toggle("hidden", modo === "nenhum");

  const titulo = document.getElementById("defesaTitulo");
  const subtitulo = document.getElementById("defesaSubtitulo");
  const resultado = document.getElementById("defesaResultado");

  if (titulo) {
    titulo.textContent = modo === "fim" ? (j.vitoria ? traduzir("defesa.venceu") : traduzir("defesa.fim")) : modo === "pausa" ? traduzir("defesa.pausado") : traduzir("defesa.titulo");
  }
  if (subtitulo) subtitulo.classList.toggle("hidden", modo !== "inicio");

  if (resultado) {
    const mostrarResultado = modo === "fim" || modo === "inicio";
    const alcancada = Math.max(0, j.onda - 1);
    let texto = "";

    if (modo === "fim") {
      texto = j.vitoria ? traduzir("defesa.resultadoVenceu", { n: j.onda, abates: j.abates }) : traduzir("defesa.resultado", { onda: alcancada, abates: j.abates });
      texto += `\n${traduzir("defesa.recorde", { n: j.recorde })}`;
      if (j.novoRecorde) texto += `\n${traduzir("defesa.novoRecorde")}`;
      if (j.faseNova) texto += `\n${traduzir("defesa.faseLiberada")}`;
    } else if (j.recorde > 0) {
      texto = traduzir("defesa.recorde", { n: j.recorde });
    }

    resultado.textContent = texto;
    resultado.classList.toggle("hidden", !mostrarResultado || !texto);
  }

  const controles = document.getElementById("defesaControles");

  if (controles) {
    controles.textContent = `${defesaEhToque() ? traduzir("defesa.controlesToque") : traduzir("defesa.controlesTeclado")} ${traduzir("defesa.dicaAuto")}`;
    controles.classList.toggle("hidden", modo !== "inicio");
  }

  const objetivo = document.getElementById("defesaObjetivo");

  if (objetivo) {
    objetivo.textContent = traduzir("defesa.objetivo", { n: DEFESA_FASES[j.faseEscolhida].objetivo });
    objetivo.classList.toggle("hidden", modo !== "inicio");
  }

  mostrar("defesaFases", modo === "inicio" || modo === "fim");
  defesaAtualizarFases();
  mostrar("defesaProximaBtn", modo === "fim" && j.vitoria && j.fase < DEFESA_FASES.length - 1);
  mostrar("defesaComecarBtn", modo === "inicio");
  mostrar("defesaRetomarBtn", modo === "pausa");
  mostrar("defesaNovaBtn", modo === "pausa" || modo === "fim");
  mostrar("defesaSairBtn", true);
}

// Nome traduzido da fase de índice i.
function defesaNomeDaFase(i) {
  return [
    traduzir("defesa.faseCampo"),
    traduzir("defesa.faseDeserto"),
    traduzir("defesa.faseNeve"),
    traduzir("defesa.faseVulcao"),
    traduzir("defesa.faseFabrica"),
  ][i];
}

// Atualiza a lista de fases: quais estão liberadas e o recorde de cada uma.
function defesaAtualizarFases() {
  const j = defesaJogo;

  document.querySelectorAll("[data-fase]").forEach((botao) => {
    const i = Number(botao.getAttribute("data-fase"));
    const bloqueada = i > j.liberadas;

    botao.disabled = bloqueada;
    botao.classList.toggle("bloqueada", bloqueada);
    botao.classList.toggle("escolhida", i === j.faseEscolhida);

    const num = typeof botao.querySelector === "function" ? botao.querySelector(".defesa-fase-num") : null;

    if (num) num.textContent = String(i + 1);
  });
}

// Escolher fase: só as liberadas; no início mostra o ambiente escolhido atrás do painel
function defesaEscolherFase(i) {
  const j = defesaJogo;

  if (!(i >= 0 && i <= j.liberadas) || i >= DEFESA_FASES.length) return false;
  if (j.estado !== "inicio" && j.estado !== "fim") return false;

  j.faseEscolhida = i;

  if (j.estado === "inicio") {
    defesaNovaPartida(i);
    defesaAjustarTamanho();
    defesaDesenhar();
    defesaMostrarPainel("inicio");
  } else {
    defesaAtualizarFases();
  }

  defesaSom("escolher");

  return true;
}

// Começa uma partida nova a partir do painel de início.
function defesaComecar() {
  const j = defesaJogo;

  defesaNovaPartida();
  defesaAjustarTamanho();
  j.estado = "jogando";
  defesaMostrarPainel("nenhum");
  defesaAtualizarHud();
  defesaIniciarLaco();

  try {
    if (typeof liberarAudioSintetizado === "function") liberarAudioSintetizado();
  } catch (erro) {
    // sem áudio
  }

  defesaSom("comecar");
}

// Pausa a partida e mostra o painel de pausa.
function defesaPausar() {
  if (defesaJogo.estado !== "jogando") return;

  defesaJogo.estado = "pausado";
  defesaMostrarPainel("pausa");
}

// Volta da pausa.
function defesaRetomar() {
  if (defesaJogo.estado !== "pausado") return;

  defesaJogo.estado = "jogando";
  defesaJogo.ultimoTempo = 0;
  defesaMostrarPainel("nenhum");
}
