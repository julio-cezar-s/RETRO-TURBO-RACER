/* js/tiro/entrada.js
   CONTROLES DO TIRO.
     Computador: W A S D andam · setas (ou Q/E) giram · mouse mira (clique na tela para "prender" o mouse) ·
                 clique ou Espaço atira · R recarrega · Esc pausa.
     Celular:    metade esquerda da tela = analógico invisível para andar (aparece onde o dedo toca) ·
                 metade direita = arrastar para mirar · botões FOGO e RECARGA.
   Aqui só se lê os dispositivos e se preenche tiroEntrada; quem usa é jogo.js.
*/

const tiroEntrada = {
  frente: false, tras: false, esquerda: false, direita: false,   // andar (esquerda/direita = de lado)
  giraEsquerda: false, giraDireita: false,
  atira: false,
  recarregar: false,           // vira true por um quadro
  trocarPara: -1,              // índice da arma pedida (tecla 1-4), por um quadro
  proximaArma: false,          // vira true por um quadro (botão ARMA, tecla F, roda do mouse)
  olhar: 0,                    // giro acumulado (radianos) a aplicar no próximo quadro
  olharV: 0,                   // inclinação acumulada (para cima = positivo) a aplicar no próximo quadro
  olhaCima: false, olhaBaixo: false, centralizar: false,
  joyX: 0, joyY: 0,            // analógico de toque (-1 a 1)
  mouseTravado: false,         // o mouse está "preso" na tela (pointer lock)
};

const tiroToque = { joyId: null, joyOrigemX: 0, joyOrigemY: 0, olharId: null, olharUltimoX: 0, olharUltimoY: 0 };
let tiroEntradaLigada = false;

function tiroLimparEntrada() {
  for (const k of ["frente", "tras", "esquerda", "direita", "giraEsquerda", "giraDireita", "atira", "recarregar", "proximaArma", "olhaCima", "olhaBaixo", "centralizar"]) tiroEntrada[k] = false;

  tiroEntrada.trocarPara = -1;

  tiroEntrada.olhar = 0;
  tiroEntrada.olharV = 0;
  tiroEntrada.joyX = 0;
  tiroEntrada.joyY = 0;
  tiroToque.joyId = null;
  tiroToque.olharId = null;
  tiroMostrarAnalogico(false);
}

const TIRO_TECLAS = {
  KeyW: "frente", ArrowUp: "frente",
  KeyS: "tras", ArrowDown: "tras",
  KeyA: "esquerda", KeyD: "direita",
  ArrowLeft: "giraEsquerda", KeyQ: "giraEsquerda",
  ArrowRight: "giraDireita", KeyE: "giraDireita",
  Space: "atira",
  PageUp: "olhaCima", PageDown: "olhaBaixo", KeyC: "centralizar",
};

function tiroNaPartida() {
  return typeof tiroJogo !== "undefined" && tiroJogo.estado === "jogando";
}

function tiroTeclaPressionada(e) {
  if (!tiroTelaAberta()) return;

  if (e.code === "Escape" && tiroNaPartida()) {
    tiroPausar();

    return;
  }

  if (!tiroNaPartida()) return;

  const acao = TIRO_TECLAS[e.code];

  if (acao) {
    tiroEntrada[acao] = true;
    e.preventDefault();
    e.stopPropagation();
  } else if (e.code === "KeyR") {
    tiroEntrada.recarregar = true;
  } else if (e.code === "KeyF") {
    tiroEntrada.proximaArma = true;
  } else if (/^Digit[1-9]$/.test(e.code)) {
    tiroEntrada.trocarPara = Number(e.code.slice(5)) - 1;
  }
}

function tiroTeclaSolta(e) {
  const acao = TIRO_TECLAS[e.code];

  if (acao) tiroEntrada[acao] = false;
}

function tiroMostrarAnalogico(visivel, x = 0, y = 0) {
  const base = document.getElementById("tiroJoyBase");

  if (!base) return;

  base.classList.toggle("hidden", !visivel);

  if (visivel) {
    base.style.left = `${x}px`;
    base.style.top = `${y}px`;
  }
}

function tiroMoverBolaDoAnalogico(dx, dy) {
  const bola = document.getElementById("tiroJoyBola");

  if (bola) bola.style.transform = `translate(${dx}px, ${dy}px)`;
}

const TIRO_RAIO_DO_ANALOGICO = 56;

function tiroToqueComeca(e) {
  if (!tiroNaPartida() || e.pointerType === "mouse") return;

  // Botões (fogo, recarga, pausa) têm o próprio tratamento
  if (e.target && typeof e.target.closest === "function" && e.target.closest("button")) return;

  const tela = document.getElementById("tiroScreen");
  const caixa = tela.getBoundingClientRect();
  const naEsquerda = e.clientX < caixa.left + caixa.width / 2;

  if (naEsquerda && tiroToque.joyId === null) {
    tiroToque.joyId = e.pointerId;
    tiroToque.joyOrigemX = e.clientX;
    tiroToque.joyOrigemY = e.clientY;
    tiroMostrarAnalogico(true, e.clientX - caixa.left, e.clientY - caixa.top);
    tiroMoverBolaDoAnalogico(0, 0);
  } else if (!naEsquerda && tiroToque.olharId === null) {
    tiroToque.olharId = e.pointerId;
    tiroToque.olharUltimoX = e.clientX;
    tiroToque.olharUltimoY = e.clientY;
  }

  e.preventDefault();
}

function tiroToqueMove(e) {
  if (e.pointerId === tiroToque.joyId) {
    let dx = e.clientX - tiroToque.joyOrigemX;
    let dy = e.clientY - tiroToque.joyOrigemY;
    const d = Math.hypot(dx, dy);

    if (d > TIRO_RAIO_DO_ANALOGICO) {
      dx = (dx / d) * TIRO_RAIO_DO_ANALOGICO;
      dy = (dy / d) * TIRO_RAIO_DO_ANALOGICO;
    }

    tiroEntrada.joyX = dx / TIRO_RAIO_DO_ANALOGICO;
    tiroEntrada.joyY = dy / TIRO_RAIO_DO_ANALOGICO;
    tiroMoverBolaDoAnalogico(dx, dy);
  } else if (e.pointerId === tiroToque.olharId) {
    tiroEntrada.olhar += (e.clientX - tiroToque.olharUltimoX) * TIRO.jogador.sensibilidadeToque;
    tiroEntrada.olharV -= (e.clientY - tiroToque.olharUltimoY) * TIRO.jogador.sensibilidadeToqueV;
    tiroToque.olharUltimoX = e.clientX;
    tiroToque.olharUltimoY = e.clientY;
  }
}

function tiroToqueTermina(e) {
  if (e.pointerId === tiroToque.joyId) {
    tiroToque.joyId = null;
    tiroEntrada.joyX = 0;
    tiroEntrada.joyY = 0;
    tiroMostrarAnalogico(false);
  } else if (e.pointerId === tiroToque.olharId) {
    tiroToque.olharId = null;
  }
}

function tiroMouseMove(e) {
  if (!tiroNaPartida() || document.pointerLockElement !== document.getElementById("tiroCanvas")) return;

  tiroEntrada.olhar += (e.movementX || 0) * TIRO.jogador.sensibilidadeMouse;
  tiroEntrada.olharV -= (e.movementY || 0) * TIRO.jogador.sensibilidadeMouseV;
}

function tiroMouseBaixo(e) {
  if (!tiroNaPartida() || e.button !== 0 || e.pointerType === "touch") return;
  if (e.target && typeof e.target.closest === "function" && e.target.closest("button")) return;

  tiroEntrada.atira = true;

  const canvas = document.getElementById("tiroCanvas");

  try {
    if (canvas && document.pointerLockElement !== canvas && canvas.requestPointerLock) canvas.requestPointerLock();
  } catch (erro) {
    // sem "prender" o mouse: as setas continuam girando
  }
}

function tiroLigarBotao(id, aoApertar, aoSoltar) {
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

    if (tiroNaPartida()) aoApertar();
  });

  const soltar = () => aoSoltar && aoSoltar();

  botao.addEventListener("pointerup", soltar);
  botao.addEventListener("pointercancel", soltar);
  botao.addEventListener("contextmenu", (e) => e.preventDefault());
}

function tiroLigarEntrada() {
  if (tiroEntradaLigada) return;

  tiroEntradaLigada = true;

  window.addEventListener("keydown", tiroTeclaPressionada, true);
  window.addEventListener("keyup", tiroTeclaSolta, true);
  window.addEventListener("blur", () => {
    if (tiroNaPartida()) tiroPausar();
    tiroLimparEntrada();
  });

  const tela = document.getElementById("tiroScreen");

  if (tela) {
    tela.addEventListener("pointerdown", tiroToqueComeca);
    tela.addEventListener("pointerdown", tiroMouseBaixo);
    tela.addEventListener("pointermove", tiroToqueMove);
    tela.addEventListener("pointerup", (e) => {
      tiroToqueTermina(e);

      if (e.pointerType !== "touch") tiroEntrada.atira = false;
    });
    tela.addEventListener("pointercancel", tiroToqueTermina);
    tela.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  document.addEventListener("mousemove", tiroMouseMove);
  document.addEventListener("wheel", (e) => { if (tiroNaPartida()) tiroEntrada.proximaArma = true; }, { passive: true });
  document.addEventListener("pointerlockchange", () => {
    if (document.pointerLockElement) {
      tiroEntrada.mouseTravado = true;
    } else if (tiroEntrada.mouseTravado) {
      // Soltar o mouse (Esc) durante a partida = pausar
      tiroEntrada.mouseTravado = false;
      if (tiroNaPartida()) tiroPausar();
    }
  });

  tiroLigarBotao("tiroFogoBtn", () => { tiroEntrada.atira = true; }, () => { tiroEntrada.atira = false; });
  tiroLigarBotao("tiroArmaBtn", () => { tiroEntrada.proximaArma = true; });
  tiroLigarBotao("tiroRecargaBtn", () => { tiroEntrada.recarregar = true; });
  tiroLigarBotao("tiroPausaBtn", () => tiroPausar());
}
