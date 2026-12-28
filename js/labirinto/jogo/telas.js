/* js/labirinto/jogo/telas.js
   LABIRINTO SOMBRIO: telas de início, pausa, vitória e derrota; começar nível, pausar, retomar e terminar; captura do mouse.
*/

// ----- Telas: início, pausa e fim -----

// A tela do labirinto está aberta (visível)?
function labTelaAberta() {
  const tela = document.getElementById("labirintoScreen");

  return Boolean(tela) && !tela.classList.contains("hidden");
}

// O aparelho é de toque?
function labEhToque() {
  try {
    return Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  } catch (erro) {
    return false;
  }
}

// Mostra o painel de início, pausa, vitória ou derrota (ou nenhum).
function labMostrarPainel(modo) {
  const j = labJogo;
  const painel = document.getElementById("labPainel");

  if (!painel) return;

  if (modo !== null) j.painel = modo;

  painel.classList.toggle("hidden", modo === null);

  const mostrar = {
    labSubtitulo: modo === "inicio",
    labControles: modo === "inicio" || modo === "pausa",
    labResultado: modo === "vitoria" || modo === "derrota",
    labComecarBtn: modo === "inicio",
    labRetomarBtn: modo === "pausa",
    labProximoBtn: modo === "vitoria",
    labTentarBtn: modo === "derrota",
    labNovaBtn: modo === "pausa" || modo === "vitoria",
  };

  for (const [id, visivel] of Object.entries(mostrar)) document.getElementById(id)?.classList.toggle("hidden", !visivel);

  const titulo = document.getElementById("labTitulo");

  if (titulo) {
    const titulos = {
      vitoria: ["labirinto.escapou", traduzir("labirinto.escapou")],
      derrota: ["labirinto.pego", traduzir("labirinto.pego")],
      pausa: ["tiro.pausado", traduzir("tiro.pausado")],
      inicio: ["labirinto.titulo", traduzir("labirinto.titulo")],
    };
    const [chave, texto] = titulos[modo] || titulos.inicio;

    titulo.setAttribute("data-i18n", chave);
    titulo.textContent = texto;
  }

  const controles = document.getElementById("labControles");

  if (controles) controles.textContent = labEhToque() ? traduzir("labirinto.controlesToque") : traduzir("labirinto.controlesPc");

  const resultado = document.getElementById("labResultado");

  if (resultado && j.resultado) {
    resultado.textContent = modo === "vitoria"
      ? traduzir("labirinto.resultadoVitoria", { n: j.resultado.nivel, t: labFormatarTempo(j.resultado.tempo) })
      : traduzir("labirinto.resultadoDerrota", { n: j.resultado.nivel, r: j.melhor });
  }

  document.getElementById("labPausaBtn")?.classList.toggle("hidden", modo !== null);
  document.getElementById("labToque")?.classList.toggle("hidden", modo !== null);

  const primeiro = document.getElementById(modo === "pausa" ? "labRetomarBtn" : modo === "vitoria" ? "labProximoBtn" : modo === "derrota" ? "labTentarBtn" : "labComecarBtn");

  if (modo !== null && primeiro && typeof primeiro.focus === "function") primeiro.focus();
}

// Formata segundos como minutos:segundos.
function labFormatarTempo(s) {
  const t = Math.max(0, Math.floor(s));

  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

// Pede para o navegador prender o mouse (olhar com o mouse no computador).
function labPedirMouse() {
  const canvas = document.getElementById("labCanvas");

  if (labEhToque()) return;

  try {
    if (canvas && canvas.requestPointerLock) canvas.requestPointerLock();
  } catch (erro) {
    // sem pointer lock: setas e Q/E giram
  }
}

// Começa o nível dado a partir do painel.
function labComecarNivel(nivel) {
  labGarantirRecursos();
  labNovoNivel(nivel);
  labAjustarTamanho();
  labJogo.estado = "jogando";
  labMostrarPainel(null);

  try {
    liberarAudioSintetizado();
  } catch (erro) {
    // o som é um extra
  }

  labAviso(() => (nivel === 1 ? traduzir("labirinto.dicaInicio", { n: labJogo.chavesTotal }) : traduzir("labirinto.dicaNivel", { n: labJogo.chavesTotal })), 4);
  labIniciarLaco();
  labPedirMouse();
}

// Pausa a partida.
function labPausar() {
  if (labJogo.estado !== "jogando") return;

  labJogo.estado = "pausado";
  labLimparEntrada();

  try {
    if (document.exitPointerLock) document.exitPointerLock();
  } catch (erro) {
    // nada a soltar
  }

  labMostrarPainel("pausa");
}

// Volta da pausa.
function labRetomar() {
  if (labJogo.estado !== "pausado") return;

  labJogo.estado = "jogando";
  labMostrarPainel(null);
  labIniciarLaco();
  labPedirMouse();
}

// Encerra a partida (vitória ou derrota), grava o melhor nível e mostra o painel de fim.
function labTerminar(vitoria, jaNoSusto) {
  const j = labJogo;

  j.estado = "fim";
  labLimparEntrada();

  try {
    if (document.exitPointerLock) document.exitPointerLock();
  } catch (erro) {
    // nada a soltar
  }

  j.resultado = { nivel: j.nivel, tempo: j.tempoDeNivel };

  if (vitoria) {
    labSomVitoria();

    if (j.nivel > j.melhor) {
      j.melhor = j.nivel;
      labSalvarMelhor(j.melhor);
    }
  }

  labDesenharQuadro();
  labMostrarPainel(vitoria ? "vitoria" : "derrota");
}
