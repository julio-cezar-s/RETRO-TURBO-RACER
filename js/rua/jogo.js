/* js/rua/jogo.js
   CORRE-CORRE (4.49.0): tela, laço de animação, controles (deslizar, setas), desenho em perspectiva, sons e painéis.
   As regras ficam em motor.js e os números em dados.js. A tela de escolha (js/tela-inicial/menu.js) chama abrirRua().
   Objetivo: correr sem parar por uma rua de 3 pistas, desviando de lixeiras, pedestres, postes, carros e caminhões.
*/

const ruaJogo = {
  estado: "parado",          // parado | inicio | jogando | pausado | fim
  e: null,                   // estado da partida (motor.js)
  melhor: 0, novoRecorde: false,
  largura: 360, altura: 640, dpr: 1, S: 60, horizonte: 200, chao: 540, cx: 180,
  toque: null, entradaLigada: false,
  quadroPedido: 0, ultimoInstante: 0, relogio: 0,
};

function ruaLerMelhor() {
  try {
    const n = Number(localStorage.getItem(RUA.chave));

    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch (erro) {
    return 0;
  }
}

function ruaSalvarMelhor(n) {
  try {
    localStorage.setItem(RUA.chave, String(Math.floor(n)));
  } catch (erro) {
    // sem armazenamento: vale só nesta sessão
  }
}

// ----- Sons (sintetizados; respeitam a opção de som do jogo) -----

function ruaSom(evento) {
  ruaFxEvento(evento);

  try {
    switch (evento) {
      case "pulo": sonTom({ freq: 330, freqFim: 600, dur: 0.12, volume: 0.07, tipo: "triangle" }); break;
      case "desliza": sonRuido({ dur: 0.22, volume: 0.07, freq: 900, freqFim: 250 }); break;
      case "fase": sonTom({ freq: 392, freqFim: 784, dur: 0.18, volume: 0.09, tipo: "triangle" }); sonTom({ freq: 587, freqFim: 1175, dur: 0.3, volume: 0.08, tipo: "triangle" }); break;
      case "item": sonTom({ freq: 520, freqFim: 1100, dur: 0.22, volume: 0.08, tipo: "triangle" }); break;
      case "escudo": sonTom({ freq: 700, freqFim: 120, dur: 0.3, volume: 0.1, tipo: "square" }); sonRuido({ dur: 0.18, volume: 0.1, freq: 2500, freqFim: 500 }); break;
      case "tropeco": sonTom({ freq: 220, freqFim: 70, dur: 0.35, volume: 0.15, tipo: "sawtooth" }); sonRuido({ dur: 0.25, volume: 0.12, freq: 900, freqFim: 200 }); break;
      case "pisada": sonTom({ freq: 70, freqFim: 40, dur: 0.14, volume: 0.13, tipo: "square" }); break;
      case "troca": sonRuido({ dur: 0.07, volume: 0.05, freq: 1800, freqFim: 600 }); break;
      case "moeda": sonTom({ freq: 900, freqFim: 1350, dur: 0.09, volume: 0.07, tipo: "square" }); break;
      case "batida": sonTom({ freq: 160, freqFim: 50, dur: 0.4, volume: 0.16, tipo: "sawtooth" }); sonRuido({ dur: 0.3, volume: 0.14, freq: 700, freqFim: 120 }); break;
      default: break;
    }
  } catch (erro) {
    // o som é um extra: nunca derruba o jogo
  }
}

// ----- Tamanho e projeção -----

function ruaAjustarTamanho() {
  const canvas = document.getElementById("ruaCanvas");
  const tela = document.getElementById("ruaScreen");

  if (!canvas || !tela) return;

  const larguraDaTela = tela.clientWidth || window.innerWidth || 640;
  const alturaDaTela = tela.clientHeight || window.innerHeight || 360;
  const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  const j = ruaJogo;

  canvas.width = Math.round(larguraDaTela * dpr);
  canvas.height = Math.round(alturaDaTela * dpr);
  j.largura = canvas.width;
  j.altura = canvas.height;
  j.dpr = dpr;
  j.cx = canvas.width / 2;
  j.horizonte = canvas.height * 0.33;
  j.chao = canvas.height * 0.86;
  j.S = Math.min(canvas.width * 0.125, canvas.height * 0.17);
}

// p = 1 junto do jogador e diminui com a distância
function ruaEscala(z) {
  return RUA.distanciaFocal / (Math.max(-RUA.distanciaFocal * 0.8, z) + RUA.distanciaFocal);
}

function ruaPonto(x, z) {
  const j = ruaJogo;
  const p = ruaEscala(z);

  return { x: j.cx + x * p * j.S, y: j.horizonte + (j.chao - j.horizonte) * p, p };
}

// ----- Controles -----

function ruaComando(acao) {
  const j = ruaJogo;

  if (j.estado !== "jogando" || !j.e) return;

  if (acao === "esquerda") ruaMudarPista(j.e, -1);
  else if (acao === "direita") ruaMudarPista(j.e, 1);
  else if (acao === "cima") ruaPular(j.e);
  else if (acao === "baixo") ruaAbaixar(j.e);
}

function ruaTecla(evento) {
  if (!ruaTelaAberta()) return;

  const k = evento.key;
  const mapa = { ArrowLeft: "esquerda", a: "esquerda", A: "esquerda", ArrowRight: "direita", d: "direita", D: "direita", ArrowUp: "cima", w: "cima", W: "cima", " ": "cima", ArrowDown: "baixo", s: "baixo", S: "baixo" };

  if (k === "p" || k === "P" || k === "Escape") {
    if (ruaJogo.estado === "jogando") ruaPausar();
    else if (ruaJogo.estado === "pausado") ruaRetomar();

    return;
  }

  if (!mapa[k] || ruaJogo.estado !== "jogando") return;

  ruaComando(mapa[k]);

  if (typeof evento.preventDefault === "function") evento.preventDefault();
}

function ruaLigarEntrada() {
  if (ruaJogo.entradaLigada) return;

  ruaJogo.entradaLigada = true;
  document.addEventListener("keydown", ruaTecla);

  const tela = document.getElementById("ruaScreen");

  if (!tela) return;

  // Deslizar o dedo: esquerda, direita, cima (pular) e baixo (cair rápido). Um toque rápido também pula
  const LIMITE = 26;

  tela.addEventListener("pointerdown", (ev) => {
    if (ruaJogo.estado !== "jogando") return;
    if (ev.target && ev.target.closest && ev.target.closest("button")) return;

    ruaJogo.toque = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, feito: false };
  });

  tela.addEventListener("pointermove", (ev) => {
    const t = ruaJogo.toque;

    if (!t || t.id !== ev.pointerId || t.feito) return;

    const dx = ev.clientX - t.x;
    const dy = ev.clientY - t.y;

    if (Math.abs(dx) < LIMITE && Math.abs(dy) < LIMITE) return;

    t.feito = true;
    ruaComando(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "esquerda" : "direita") : dy < 0 ? "cima" : "baixo");
  });

  for (const nome of ["pointerup", "pointercancel"]) {
    tela.addEventListener(nome, (ev) => {
      const t = ruaJogo.toque;

      if (t && t.id === ev.pointerId && !t.feito && nome === "pointerup") ruaComando("cima");

      ruaJogo.toque = null;
    });
  }
}

// ----- Laço -----

function ruaLaco(instante) {
  const j = ruaJogo;

  if (j.estado !== "jogando") {
    j.quadroPedido = 0;

    return;
  }

  const dt = Math.min(0.033, Math.max(0, (instante - j.ultimoInstante) / 1000));

  j.ultimoInstante = instante;

  try {
    ruaPasso(j.e, dt);

    // depois de bater, mostra a queda em câmera lenta antes da tela final
    if (j.e.estado === "fim" && ruaAnimaFim(j.e, dt)) {
      j.e.eventos = [];
      ruaTerminar();

      return;
    }

    for (const ev of j.e.eventos) ruaSom(ev);

    j.e.eventos = [];
    ruaDesenhar();
  } catch (erro) {
    console.error(erro);
    j.estado = "pausado";
    ruaMostrarPainel("pausa");

    return;
  }

  j.quadroPedido = requestAnimationFrame(ruaLaco);
}

function ruaIniciarLaco() {
  if (ruaJogo.quadroPedido) cancelAnimationFrame(ruaJogo.quadroPedido);

  ruaJogo.ultimoInstante = performance.now();
  ruaJogo.quadroPedido = requestAnimationFrame(ruaLaco);
}

// ----- Telas: início, pausa e fim -----

function ruaTelaAberta() {
  const tela = document.getElementById("ruaScreen");

  return Boolean(tela) && !tela.classList.contains("hidden");
}

function ruaEhToque() {
  try {
    return Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  } catch (erro) {
    return false;
  }
}

function ruaMostrarPainel(modo) {
  const j = ruaJogo;
  const painel = document.getElementById("ruaPainel");

  if (!painel) return;

  painel.classList.toggle("hidden", modo === null);

  const mostrar = {
    ruaSubtitulo: modo === "inicio",
    ruaControles: modo === "inicio" || modo === "pausa",
    ruaResultado: modo === "fim",
    ruaComecarBtn: modo === "inicio",
    ruaRetomarBtn: modo === "pausa",
    ruaNovaBtn: modo === "pausa" || modo === "fim",
  };

  for (const [id, visivel] of Object.entries(mostrar)) document.getElementById(id)?.classList.toggle("hidden", !visivel);

  const titulo = document.getElementById("ruaTitulo");

  if (titulo) {
    const [chave, texto] = modo === "fim" ? ["rua.bateu", traduzir("rua.bateu")] : modo === "pausa" ? ["tiro.pausado", traduzir("tiro.pausado")] : ["rua.titulo", traduzir("rua.titulo")];

    titulo.setAttribute("data-i18n", chave);
    titulo.textContent = texto;
  }

  const controles = document.getElementById("ruaControles");

  if (controles) controles.textContent = ruaEhToque() ? traduzir("rua.controlesToque") : traduzir("rua.controlesPc");

  const resultado = document.getElementById("ruaResultado");

  if (resultado && j.e && modo === "fim") {
    const e = j.e;
    const quem = { lixeira: "rua.bateuLixeira", pedestre: "rua.bateuPedestre", poste: "rua.bateuPoste", carro: "rua.bateuCarro", caminhao: "rua.bateuCaminhao", barreira: "rua.bateuBarreira", buraco: "rua.bateuBuraco", moto: "rua.bateuMoto", robo: "rua.bateuRobo" };
    const textos = {
      "rua.bateuLixeira": traduzir("rua.bateuLixeira"),
      "rua.bateuPedestre": traduzir("rua.bateuPedestre"),
      "rua.bateuPoste": traduzir("rua.bateuPoste"),
      "rua.bateuCarro": traduzir("rua.bateuCarro"),
      "rua.bateuCaminhao": traduzir("rua.bateuCaminhao"),
      "rua.bateuBarreira": traduzir("rua.bateuBarreira"),
      "rua.bateuBuraco": traduzir("rua.bateuBuraco"),
      "rua.bateuMoto": traduzir("rua.bateuMoto"),
      "rua.bateuRobo": traduzir("rua.bateuRobo"),
    };
    const linhas = [textos[quem[e.batida]] || "", traduzir("rua.resultado", { p: ruaPontos(e), m: Math.floor(e.dist), c: e.moedasColetadas })];

    linhas.push(j.novoRecorde ? traduzir("rua.novoRecorde", { n: j.melhor }) : traduzir("rua.recorde", { n: j.melhor }));
    resultado.textContent = linhas.join(" ").trim();
  }

  document.getElementById("ruaPausaBtn")?.classList.toggle("hidden", modo !== null);

  const primeiro = document.getElementById(modo === "pausa" ? "ruaRetomarBtn" : modo === "fim" ? "ruaNovaBtn" : "ruaComecarBtn");

  if (modo !== null && primeiro && typeof primeiro.focus === "function") primeiro.focus();
}

function ruaComecar() {
  const j = ruaJogo;

  ruaAjustarTamanho();
  j.e = ruaNovoEstado(Math.floor(Math.random() * 1e9));
  ruaFxLimpar();
  j.novoRecorde = false;
  j.toque = null;
  j.estado = "jogando";
  ruaMostrarPainel(null);

  try {
    liberarAudioSintetizado();
  } catch (erro) {
    // o som é um extra
  }

  ruaIniciarLaco();
}

function ruaPausar() {
  if (ruaJogo.estado !== "jogando") return;

  ruaJogo.estado = "pausado";
  ruaJogo.toque = null;
  ruaMostrarPainel("pausa");
}

function ruaRetomar() {
  if (ruaJogo.estado !== "pausado") return;

  ruaJogo.estado = "jogando";
  ruaMostrarPainel(null);
  ruaIniciarLaco();
}

function ruaTerminar() {
  const j = ruaJogo;
  const pontos = ruaPontos(j.e);

  j.estado = "fim";
  j.toque = null;

  if (pontos > j.melhor) {
    j.melhor = pontos;
    j.novoRecorde = pontos > 0;
    ruaSalvarMelhor(pontos);
  }

  ruaDesenhar();
  ruaMostrarPainel("fim");
}

function abrirRua() {
  const tela = document.getElementById("ruaScreen");

  if (!tela) return;

  ruaLigarEntrada();
  tela.classList.remove("hidden");
  ruaJogo.melhor = ruaLerMelhor();
  ruaAjustarTamanho();
  ruaJogo.e = ruaNovoEstado(2026);
  ruaFxLimpar();
  ruaJogo.estado = "inicio";
  ruaDesenhar();
  ruaMostrarPainel("inicio");
}

function fecharRua() {
  const tela = document.getElementById("ruaScreen");

  ruaJogo.estado = "parado";

  if (ruaJogo.quadroPedido) cancelAnimationFrame(ruaJogo.quadroPedido);

  ruaJogo.quadroPedido = 0;
  ruaJogo.toque = null;
  ruaFxLimpar();

  if (tela) tela.classList.add("hidden");
}

function iniciarRua() {
  const ligar = (id, aoClicar) => document.getElementById(id)?.addEventListener("click", aoClicar);

  ligar("ruaComecarBtn", ruaComecar);
  ligar("ruaRetomarBtn", ruaRetomar);
  ligar("ruaNovaBtn", ruaComecar);
  ligar("ruaPausaBtn", ruaPausar);
  ligar("ruaSairBtn", fecharRua);

  window.addEventListener("resize", () => {
    if (!ruaTelaAberta()) return;

    ruaAjustarTamanho();

    if (ruaJogo.estado !== "jogando") ruaDesenhar();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) ruaPausar();
  });

  if (typeof aoMudarIdioma === "function") {
    aoMudarIdioma(() => {
      if (ruaTelaAberta() && ruaJogo.estado !== "jogando") ruaMostrarPainel(ruaJogo.estado === "pausado" ? "pausa" : ruaJogo.estado === "fim" ? "fim" : "inicio");
    });
  }
}
