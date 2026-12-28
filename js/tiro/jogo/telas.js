/* js/tiro/jogo/telas.js
   JOGO DE TIRO: telas de início, pausa e fim; começar, pausar, retomar e terminar a partida; captura do mouse.
*/

// ----- Telas: início, pausa e fim -----

// A tela do tiro está aberta (visível)?
function tiroTelaAberta() {
  const tela = document.getElementById("tiroScreen");

  return Boolean(tela) && !tela.classList.contains("hidden");
}

// Mostra o painel de início, pausa ou fim (ou nenhum).
function tiroMostrarPainel(modo) {
  const painel = document.getElementById("tiroPainel");

  if (!painel) return;

  painel.classList.toggle("hidden", modo === null);

  const mostrar = {
    tiroSubtitulo: modo === "inicio",
    tiroControles: modo === "inicio" || modo === "pausa",
    tiroResultado: modo === "fim",
    tiroComecarBtn: modo === "inicio",
    tiroRetomarBtn: modo === "pausa",
    tiroNovaBtn: modo === "pausa" || modo === "fim",
  };

  for (const [id, visivel] of Object.entries(mostrar)) document.getElementById(id)?.classList.toggle("hidden", !visivel);

  const titulo = document.getElementById("tiroTitulo");

  if (titulo) {
    const chave = modo === "fim" ? "tiro.eliminado" : modo === "pausa" ? "tiro.pausado" : "tiro.titulo";
    const textos = { "tiro.eliminado": traduzir("tiro.eliminado"), "tiro.pausado": traduzir("tiro.pausado"), "tiro.titulo": traduzir("tiro.titulo") };

    titulo.setAttribute("data-i18n", chave);
    titulo.textContent = textos[chave];
  }

  const controles = document.getElementById("tiroControles");

  if (controles) controles.textContent = tiroEhToque() ? traduzir("tiro.controlesToque") : traduzir("tiro.controlesPc");

  document.getElementById("tiroPausaBtn")?.classList.toggle("hidden", modo !== null);
  document.getElementById("tiroMochilaBtn")?.classList.toggle("hidden", modo !== null);

  if (modo !== null) tiroFecharMochila();
  document.getElementById("tiroToque")?.classList.toggle("hidden", modo !== null);

  const primeiro = document.getElementById(modo === "pausa" ? "tiroRetomarBtn" : modo === "fim" ? "tiroNovaBtn" : "tiroComecarBtn");

  if (modo !== null && primeiro && typeof primeiro.focus === "function") primeiro.focus();
}

// Começa a partida a partir do painel de início.
function tiroComecar() {
  tiroNovaPartida();
  tiroAjustarTamanho();
  tiroJogo.estado = "jogando";
  tiroMostrarPainel(null);
  liberarAudioSintetizado();
  tiroIniciarLaco();
  tiroPedirMouse();
}

// Pede para o navegador prender o mouse (olhar com o mouse no computador).
function tiroPedirMouse() {
  const canvas = document.getElementById("tiroCanvas");

  // No celular não há mouse para prender
  if (tiroEhToque()) return;

  try {
    if (canvas && canvas.requestPointerLock) canvas.requestPointerLock();
  } catch (erro) {
    // sem pointer lock: setas e Q/E giram
  }
}

// O aparelho é de toque?
function tiroEhToque() {
  try {
    return Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  } catch (erro) {
    return false;
  }
}

// Pausa a partida.
function tiroPausar() {
  if (tiroJogo.estado !== "jogando") return;

  tiroJogo.estado = "pausado";
  tiroLimparEntrada();

  try {
    if (document.exitPointerLock) document.exitPointerLock();
  } catch (erro) {
    // nada a soltar
  }

  tiroMostrarPainel("pausa");
}

// Volta da pausa.
function tiroRetomar() {
  if (tiroJogo.estado !== "pausado") return;

  tiroJogo.estado = "jogando";
  tiroMostrarPainel(null);
  tiroIniciarLaco();
  tiroPedirMouse();
}

// Encerra a partida, grava o recorde e mostra o painel de fim.
function tiroTerminarPartida() {
  tiroJogo.estado = "fim";
  tiroSomDeFim();
  tiroLimparEntrada();

  try {
    if (document.exitPointerLock) document.exitPointerLock();
  } catch (erro) {
    // nada a soltar
  }

  if (tiroJogo.pontos > tiroJogo.recorde) {
    tiroJogo.recorde = tiroJogo.pontos;
    tiroSalvarRecorde(tiroJogo.recorde);
  }

  const resultado = document.getElementById("tiroResultado");

  if (resultado) {
    resultado.textContent = `${traduzir("tiro.resultado", { onda: Math.max(1, tiroJogo.onda), pontos: tiroJogo.pontos })} ${traduzir("tiro.recorde", { n: tiroJogo.recorde })}`;
  }

  tiroDesenharQuadro();
  tiroMostrarPainel("fim");
}
