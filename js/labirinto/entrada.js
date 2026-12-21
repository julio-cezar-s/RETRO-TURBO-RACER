/* js/labirinto/entrada.js
   CONTROLES DO LABIRINTO.
     Computador: W A S D andam · setas ←/→ (ou Q/E) giram · mouse olha (clique na tela para "prender" o mouse) ·
                 Shift corre · F liga/desliga a lanterna · Esc pausa.
     Celular:    analógico FIXO no canto esquerdo para andar · arrastar o resto da tela para olhar · botões LANTERNA e CORRER.
   Aqui só se lê os dispositivos e se preenche labEntrada; quem usa é jogo.js.
*/

const labEntrada = {
  frente: false, tras: false, esquerda: false, direita: false,
  giraEsquerda: false, giraDireita: false,
  correr: false,
  alternarLanterna: false,   // vira true por um quadro
  pular: false,              // V ou o botão PULAR (pula objetos baixos)
  isca: false,               // G ou o botão ISCA (joga um objeto que faz barulho)
  esconder: false,           // idem: ESPAÇO/C ou o botão (esconde e sai do esconderijo)
  olhar: 0,                  // giro acumulado (radianos) a aplicar no próximo quadro
  joyX: 0, joyY: 0,          // analógico de toque (-1 a 1)
};

const labToque = { joyId: null, joyOrigemX: 0, joyOrigemY: 0, olharId: null, olharUltimoX: 0 };
const LAB_RAIO_DO_ANALOGICO = 56;
let labEntradaLigada = false;

const LAB_TECLAS = {
  KeyW: "frente", ArrowUp: "frente",
  KeyS: "tras", ArrowDown: "tras",
  KeyA: "esquerda", KeyD: "direita",
  ArrowLeft: "giraEsquerda", KeyQ: "giraEsquerda",
  ArrowRight: "giraDireita", KeyE: "giraDireita",
  ShiftLeft: "correr", ShiftRight: "correr",
};

function labLimparEntrada() {
  for (const k of ["frente", "tras", "esquerda", "direita", "giraEsquerda", "giraDireita", "correr", "alternarLanterna", "esconder", "isca", "pular"]) labEntrada[k] = false;

  labEntrada.olhar = 0;
  labEntrada.joyX = 0;
  labEntrada.joyY = 0;
  labToque.joyId = null;
  labToque.olharId = null;
  labMostrarAnalogico(false);
}

function labNaPartida() {
  return typeof labJogo !== "undefined" && labJogo.estado === "jogando";
}

function labTeclaPressionada(e) {
  if (!labTelaAberta()) return;

  if (e.code === "Escape" && labNaPartida()) {
    labPausar();

    return;
  }

  if (!labNaPartida()) return;

  const acao = LAB_TECLAS[e.code];

  if (acao) {
    labEntrada[acao] = true;
    e.preventDefault();
    e.stopPropagation();
  } else if (e.code === "KeyF" && !e.repeat) {
    labEntrada.alternarLanterna = true;
  } else if (e.code === "KeyV" && !e.repeat) {
    labEntrada.pular = true;
  } else if (e.code === "KeyG" && !e.repeat) {
    labEntrada.isca = true;
  } else if ((e.code === "Space" || e.code === "KeyC") && !e.repeat) {
    labEntrada.esconder = true;
    e.preventDefault();
  }
}

function labTeclaSolta(e) {
  const acao = LAB_TECLAS[e.code];

  if (acao) labEntrada[acao] = false;
}

function labMostrarAnalogico(ativo) {
  const base = document.getElementById("labJoyBase");

  if (base) base.classList.toggle("ativo", Boolean(ativo));

  if (!ativo) labMoverBolaDoAnalogico(0, 0);
}

function labZonaDoAnalogico() {
  const base = document.getElementById("labJoyBase");

  if (!base || typeof base.getBoundingClientRect !== "function") return null;

  const r = base.getBoundingClientRect();

  if (!r.width) return null;

  return { x: r.left + r.width / 2, y: r.top + r.height / 2, raio: r.width * 0.8 };
}

function labMoverBolaDoAnalogico(dx, dy) {
  const bola = document.getElementById("labJoyBola");

  if (bola) bola.style.transform = `translate(${dx}px, ${dy}px)`;
}

function labToqueComeca(e) {
  if (!labNaPartida() || e.pointerType === "mouse") return;

  if (e.target && typeof e.target.closest === "function" && e.target.closest("button")) return;

  const zona = labZonaDoAnalogico();
  const noAnalogico = zona && Math.hypot(e.clientX - zona.x, e.clientY - zona.y) <= zona.raio;

  if (noAnalogico && labToque.joyId === null) {
    labToque.joyId = e.pointerId;
    labToque.joyOrigemX = zona.x;
    labToque.joyOrigemY = zona.y;
    labMostrarAnalogico(true);
    labToqueMove(e);
  } else if (!noAnalogico && labToque.olharId === null) {
    labToque.olharId = e.pointerId;
    labToque.olharUltimoX = e.clientX;
  }

  e.preventDefault();
}

function labToqueMove(e) {
  if (e.pointerId === labToque.joyId) {
    let dx = e.clientX - labToque.joyOrigemX;
    let dy = e.clientY - labToque.joyOrigemY;
    const d = Math.hypot(dx, dy);

    if (d > LAB_RAIO_DO_ANALOGICO) {
      dx = (dx / d) * LAB_RAIO_DO_ANALOGICO;
      dy = (dy / d) * LAB_RAIO_DO_ANALOGICO;
    }

    labEntrada.joyX = dx / LAB_RAIO_DO_ANALOGICO;
    labEntrada.joyY = dy / LAB_RAIO_DO_ANALOGICO;
    labMoverBolaDoAnalogico(dx, dy);
  } else if (e.pointerId === labToque.olharId) {
    labEntrada.olhar += (e.clientX - labToque.olharUltimoX) * LAB.jogador.sensibilidadeToque;
    labToque.olharUltimoX = e.clientX;
  }
}

function labToqueTermina(e) {
  if (e.pointerId === labToque.joyId) {
    labToque.joyId = null;
    labEntrada.joyX = 0;
    labEntrada.joyY = 0;
    labMostrarAnalogico(false);
  } else if (e.pointerId === labToque.olharId) {
    labToque.olharId = null;
  }
}

function labMouseMove(e) {
  if (!labNaPartida() || document.pointerLockElement !== document.getElementById("labCanvas")) return;

  labEntrada.olhar += (e.movementX || 0) * LAB.jogador.sensibilidadeMouse;
}

function labMouseBaixo(e) {
  if (!labNaPartida() || e.button !== 0 || e.pointerType === "touch") return;
  if (e.target && typeof e.target.closest === "function" && e.target.closest("button")) return;

  const canvas = document.getElementById("labCanvas");

  try {
    if (canvas && document.pointerLockElement !== canvas && canvas.requestPointerLock) canvas.requestPointerLock();
  } catch (erro) {
    // sem "prender" o mouse: as setas continuam girando
  }
}

function labLigarBotao(id, aoApertar, aoSoltar) {
  const botao = document.getElementById(id);

  if (!botao) return;

  botao.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      botao.setPointerCapture(e.pointerId);
    } catch (erro) {
      // captura é um extra
    }

    if (labNaPartida()) aoApertar();
  });

  const soltar = () => aoSoltar && aoSoltar();

  botao.addEventListener("pointerup", soltar);
  botao.addEventListener("pointercancel", soltar);
  botao.addEventListener("contextmenu", (e) => e.preventDefault());
}

function labLigarEntrada() {
  if (labEntradaLigada) return;

  labEntradaLigada = true;

  window.addEventListener("keydown", labTeclaPressionada, true);
  window.addEventListener("keyup", labTeclaSolta, true);
  window.addEventListener("blur", () => {
    if (labNaPartida()) labPausar();
    labLimparEntrada();
  });

  const tela = document.getElementById("labirintoScreen");

  if (tela) {
    tela.addEventListener("pointerdown", labToqueComeca);
    tela.addEventListener("pointerdown", labMouseBaixo);
    tela.addEventListener("pointermove", labToqueMove);
    tela.addEventListener("pointerup", labToqueTermina);
    tela.addEventListener("pointercancel", labToqueTermina);
    tela.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  document.addEventListener("mousemove", labMouseMove);

  labLigarBotao("labLanternaBtn", () => { labEntrada.alternarLanterna = true; });
  labLigarBotao("labPularBtn", () => { labEntrada.pular = true; });
  labLigarBotao("labIscaBtn", () => { labEntrada.isca = true; });
  labLigarBotao("labEsconderBtn", () => { labEntrada.esconder = true; });
  labLigarBotao("labCorrerBtn", () => { labEntrada.correr = true; }, () => { labEntrada.correr = false; });
  labLigarBotao("labPausaBtn", () => labPausar());
}
