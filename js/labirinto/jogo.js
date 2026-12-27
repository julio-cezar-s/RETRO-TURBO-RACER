/* js/labirinto/jogo.js
   PARTIDA DO LABIRINTO SOMBRIO: estado, laço de animação, jogador, itens, lanterna, criatura, HUD, sons e telas
   (início, pausa, vitória, derrota). A tela de escolha (js/tela-inicial/menu.js) chama abrirLabirinto().
   Objetivo: achar todas as chaves, voltar à porta de saída e escapar antes que a criatura te pegue.
*/

const labJogo = {
  estado: "parado",      // parado | inicio | jogando | pausado | susto | fim
  painel: "inicio",      // o que o painel mostra: inicio | pausa | vitoria | derrota
  nivel: 1, melhor: 0, mapa: null, tex: null, figuras: null,
  x: 1.5, y: 1.5, ang: 0,
  chaves: 0, chavesTotal: 3, bateria: 100, lanterna: true, folego: 100, exausto: false,
  monstro: null, rnd: null, tempo: 0, tempoDeNivel: 0,
  passo: 0, balanco: 0, ruido: 0, velocidade: 0,
  z: 0, vz: 0, noChao: true,
  iscas: 0, iscasNoAr: [],
  escondido: false, esconderijo: null, lanternaAntes: true, descanso: 0, fresta: 0, dicaDoEsconderijo: false,
  mensagem: null, susto: 0, batimento: 0, ambiente: 5, piscar: 1, piscarTempo: 0, perigo: 0,
  qualidade: 1, dpr: 1, largura: 320, altura: LAB.tela.alturaInterna,
  quadroPedido: 0, ultimoInstante: 0, resultado: null,
};

const LAB_CHAVE_RECORDE = "retroTurboLabirintoMelhor";

function labLerMelhor() {
  try {
    const n = Number(localStorage.getItem(LAB_CHAVE_RECORDE));

    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch (erro) {
    return 0;
  }
}

function labSalvarMelhor(n) {
  try {
    localStorage.setItem(LAB_CHAVE_RECORDE, String(Math.floor(n)));
  } catch (erro) {
    // sem armazenamento: vale só nesta sessão
  }
}

// ----- Sons (sintetizados; respeitam a opção de som do jogo) -----

function labSom(fazer) {
  try {
    fazer();
  } catch (erro) {
    // o som é um extra: nunca derruba o jogo
  }
}

function labSomPasso(correndo) {
  labSom(() => sonRuido({ dur: 0.07, volume: correndo ? 0.075 : 0.045, freq: correndo ? 320 : 240, freqFim: 120, q: 0.9 }));
}

function labSomBatida(forca) {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labBatida", { volume: 0.35 + forca * 0.65 })) return;
    sonTom({ freq: 60, freqFim: 38, dur: 0.14, volume: 0.1 + forca * 0.18, tipo: "sine" });
    sonTom({ atraso: 0.17, freq: 54, freqFim: 36, dur: 0.16, volume: 0.07 + forca * 0.14, tipo: "sine" });
  });
}

function labSomChave() {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labChave", { volume: 0.8 })) return;
    sonSino(880, 0, 0.7, 0.12);
    sonSino(1318, 0.09, 0.7, 0.09);
  });
}

function labSomPilha() {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labPilha", { volume: 0.7 })) return;
    sonTom({ freq: 420, freqFim: 760, dur: 0.12, volume: 0.1, tipo: "square" });
  });
}

function labSomLanterna() {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labLanterna", { volume: 0.5 })) return;
    sonTom({ freq: 900, freqFim: 560, dur: 0.035, volume: 0.06, tipo: "square" });
  });
}

function labSomRosnado() {
  labSom(() => sonVoz({ freq: 72, freqFim: 44, dur: 1, volume: 0.22, f1: 300, f2: 720, eco: 0.3 }));
}

function labSomPortaTrancada() {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labPortaTrancada", { volume: 0.7 })) return;
    sonTom({ freq: 150, freqFim: 90, dur: 0.12, volume: 0.12, tipo: "square" });
  });
}

function labSomAmbiente() {
  labSom(() => {
    if (Math.random() < 0.3 && typeof tocarAmostra === "function" && tocarAmostra("labGoteira", { volume: 0.25 })) return;

    if (Math.random() < 0.5) sonRuido({ dur: 0.5, volume: 0.03, freq: 500, freqFim: 140, q: 2, eco: 0.5 });
    else sonVoz({ freq: 90, freqFim: 70, dur: 1.2, volume: 0.05, f1: 260, f2: 520, eco: 0.5 });
  });
}

function labSomSusto() {
  labSom(() => {
    if (!(typeof tocarAmostra === "function" && tocarAmostra("labSusto", { volume: 1 }))) sonExplosao({ peso: 1.3 });
    sonVoz({ freq: 210, freqFim: 55, dur: 0.8, volume: 0.32, f1: 900, f2: 1800, eco: 0.2 });
  });
}

function labSomEsconder(entrando) {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra(entrando ? "labEsconder" : "labSair", { volume: 0.7 })) return;
    sonTom({ freq: entrando ? 110 : 140, freqFim: entrando ? 70 : 90, dur: 0.14, volume: 0.14, tipo: "square" });
  });
}

function labSomLancamento() {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labLancar", { volume: 0.5 })) return;
    sonRuido({ dur: 0.15, volume: 0.12, tipo: "bandpass", freq: 1800, freqFim: 700, q: 1.5 });
  });
}

// O objeto bate no chão: mais baixo quanto mais longe do jogador
function labSomIsca(distancia) {
  labSom(() => {
    const v = Math.max(0.2, 1 / (1 + distancia * 0.12));

    if (typeof tocarAmostra === "function" && tocarAmostra("labIsca", { volume: v })) return;
    sonTom({ freq: 900, freqFim: 500, dur: 0.2, volume: 0.15 * v, tipo: "triangle" });
    sonRuido({ dur: 0.2, volume: 0.2 * v, tipo: "highpass", freq: 2500 });
  });
}

function labSomPulo(subindo) {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra(subindo ? "labPulo" : "labPouso", { volume: subindo ? 0.35 : 0.5 })) return;
    sonTom({ freq: subindo ? 260 : 120, freqFim: subindo ? 420 : 70, dur: 0.09, volume: 0.07, tipo: "triangle" });
  });
}

function labSomVitoria() {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labVitoria", { volume: 0.8 })) return;
    [523, 659, 784, 1046].forEach((f, i) => sonSino(f, i * 0.14, 0.9, 0.1));
  });
}

// ----- Nível -----

function labNovoNivel(nivel) {
  const j = labJogo;
  const cfg = labConfigDoNivel(nivel);
  const semente = (Date.now() + nivel * 7919 + Math.floor(Math.random() * 1e6)) >>> 0;
  const mapa = labGerarMapa(cfg.celulas, semente, cfg.chaves, cfg.pilhas);

  j.nivel = nivel;
  j.mapa = mapa;
  j.rnd = labAleatorio(semente ^ 0x9e3779b9);
  j.x = mapa.inicio.x;
  j.y = mapa.inicio.y;

  // vira para onde o corredor está aberto
  let melhor = 0;
  let maior = -1;

  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    let d = 0;

    while (d < 12 && !labSolido(mapa, j.x + Math.cos(a) * (d + 0.5), j.y + Math.sin(a) * (d + 0.5))) d++;

    if (d > maior) {
      maior = d;
      melhor = a;
    }
  }

  j.ang = melhor;
  j.chaves = 0;
  j.chavesTotal = cfg.chaves;
  j.bateria = LAB.lanterna.bateriaMax;
  j.lanterna = true;
  j.folego = LAB.jogador.folegoMax;
  j.exausto = false;
  j.monstro = labNovoMonstro(mapa, cfg.fatorMonstro, j.rnd);
  j.tempoDeNivel = 0;
  j.susto = 0;
  j.ruido = 0;
  j.velocidade = 0;
  j.balanco = 0;
  j.perigo = 0;
  j.mensagem = null;
  j.z = 0;
  j.vz = 0;
  j.noChao = true;
  j.iscas = LAB.isca.quantidade;
  j.iscasNoAr = [];
  j.escondido = false;
  j.esconderijo = null;
  j.descanso = 0;
  j.fresta = 0;
  j.dicaDoEsconderijo = false;
  j.batimento = 0;
  j.ambiente = 4 + Math.random() * 4;
}

function labGarantirRecursos() {
  if (!labJogo.tex) labJogo.tex = labCriarTexturas();
  if (!labJogo.figuras) labJogo.figuras = labCriarFiguras();
  if (!labJogo.modelosDeMoveis) labJogo.modelosDeMoveis = labCriarModelosDeMoveis();
}

// "texto" é uma função: o aviso é traduzido na hora de desenhar, então acompanha uma troca de idioma
function labAviso(texto, duracao) {
  labJogo.mensagem = { texto, resta: duracao || 2.6 };
}

// ----- Movimento e colisão -----

function labAlturaDoMovel(j, mv) {
  const modelo = j.modelosDeMoveis && j.modelosDeMoveis[mv.tipo];

  return modelo ? modelo.z1 : 0.6;
}

// Onde estão os pés: no chão, ou em cima do móvel baixo em que se pisa
function labChaoSobOsPes(j) {
  let chao = 0;

  for (const m of j.mapa.moveis) {
    const alt = labAlturaDoMovel(j, m);

    if (alt < 0.66 && Math.hypot(m.x - j.x, m.y - j.y) <= m.r + LAB.jogador.raio * 0.5) chao = Math.max(chao, alt);
  }

  return chao;
}

// Pulo (tecla V ou botão PULAR): física simples dos pés; a câmera sobe junto, mais devagar
function labAtualizarPulo(j, dt) {
  const cfg = LAB.pulo;
  const pede = labEntrada.pular;

  labEntrada.pular = false;

  if (j.escondido) {
    j.z = 0;
    j.vz = 0;
    j.noChao = true;

    return;
  }

  if (pede && j.noChao) {
    j.vz = cfg.impulso;
    j.noChao = false;
    labSomPulo(true);
  }

  const chao = labChaoSobOsPes(j);

  if (!j.noChao || j.z > chao + 0.001) {
    j.vz -= cfg.gravidade * dt;
    j.z += j.vz * dt;

    if (j.z <= chao) {
      const queda = -j.vz;

      j.z = chao;
      j.vz = 0;

      if (!j.noChao) {
        j.noChao = true;
        labSomPulo(false);
        if (queda > 1.5) j.ruidoDoPouso = 0.4;      // aterrissagem faz barulho (a criatura pode ouvir)
      }
    }
  } else {
    j.z = chao;
  }
}

function labMover(j, dx, dy) {
  const r = LAB.jogador.raio;
  // com os pés acima do topo do móvel (pulo) dá para passar por cima
  const semMovel = (x, y) => j.mapa.moveis.every((m) => Math.hypot(m.x - x, m.y - y) > m.r + r || j.z + LAB.pulo.toleranciaDeSubida >= labAlturaDoMovel(j, m));
  const livre = (x, y) => semMovel(x, y) && !labSolido(j.mapa, x - r, y - r) && !labSolido(j.mapa, x + r, y - r) && !labSolido(j.mapa, x - r, y + r) && !labSolido(j.mapa, x + r, y + r);

  if (livre(j.x + dx, j.y)) j.x += dx;
  if (livre(j.x, j.y + dy)) j.y += dy;
}

function labAtualizar(j, dt) {
  const e = labEntrada;
  const cfg = LAB.jogador;

  j.tempo += dt;
  j.tempoDeNivel += dt;

  // giro
  j.ang += ((e.giraDireita ? 1 : 0) - (e.giraEsquerda ? 1 : 0)) * cfg.giroTeclas * dt + e.olhar;
  e.olhar = 0;

  // andar
  let frente = (e.frente ? 1 : 0) - (e.tras ? 1 : 0) - e.joyY;
  let lado = (e.direita ? 1 : 0) - (e.esquerda ? 1 : 0) + e.joyX;
  const mod = Math.hypot(frente, lado);

  if (mod > 1) {
    frente /= mod;
    lado /= mod;
  }

  if (j.escondido) {
    frente = 0;
    lado = 0;
  }

  labAtualizarPulo(j, dt);

  const querAndar = Math.hypot(frente, lado) > 0.12;

  if (j.exausto && j.folego >= cfg.folegoMinimoParaCorrer) j.exausto = false;

  const correndo = e.correr && querAndar && !j.exausto && j.folego > 0;
  const vel = correndo ? cfg.correr : cfg.andar;
  const dirX = Math.cos(j.ang);
  const dirY = Math.sin(j.ang);
  const dx = (dirX * frente - dirY * lado) * vel * dt;
  const dy = (dirY * frente + dirX * lado) * vel * dt;

  labMover(j, dx, dy);

  j.velocidade = querAndar ? vel * Math.min(1, Math.hypot(frente, lado)) : 0;
  j.ruidoDoPouso = Math.max(0, (j.ruidoDoPouso || 0) - dt);
  j.ruido = j.ruidoDoPouso > 0 ? 2 : !querAndar ? 0 : correndo ? 2 : 1;

  if (correndo) {
    j.folego = Math.max(0, j.folego - cfg.folegoGasto * dt);

    if (j.folego <= 0) {
      j.exausto = true;
      labAviso(() => traduzir("labirinto.semFolego"), 1.6);
    }
  } else {
    j.folego = Math.min(cfg.folegoMax, j.folego + cfg.folegoRecupera * dt * (querAndar ? 0.6 : 1));
  }

  // balanço da câmera e passos
  if (querAndar) {
    const antes = Math.sin(j.passo);

    j.passo += vel * dt * 2.7;

    if (antes < 0 && Math.sin(j.passo) >= 0) labSomPasso(correndo);
  }

  const alvoBalanco = querAndar ? Math.sin(j.passo) * (correndo ? 1 : 0.6) : 0;

  j.balanco += (alvoBalanco - j.balanco) * Math.min(1, dt * 10);

  // lanterna
  if (e.alternarLanterna) {
    e.alternarLanterna = false;

    if (j.escondido) {
      // escondido a lanterna fica apagada
    } else if (j.bateria > 0) {
      j.lanterna = !j.lanterna;
      labSomLanterna();
    } else {
      labAviso(() => traduzir("labirinto.semPilha"), 1.6);
    }
  }

  if (j.lanterna) {
    j.bateria = Math.max(0, j.bateria - LAB.lanterna.gasto * dt);

    if (j.bateria <= 0) {
      j.lanterna = false;
      labAviso(() => traduzir("labirinto.lanternaApagou"), 3);
      labSomLanterna();
    }
  }

  // itens
  for (const k of j.mapa.chaves) {
    if (!k.pego && Math.hypot(k.x - j.x, k.y - j.y) < LAB.itens.raioDePegar) {
      k.pego = true;
      j.chaves++;
      j.iscas = Math.min(LAB.isca.maximo, j.iscas + 1);
      labSomChave();
      labAviso(() => traduzir("labirinto.achouChave", { n: j.chaves, t: j.chavesTotal }), 2.6);

      if (j.chaves === j.chavesTotal) labAviso(() => traduzir("labirinto.todasChaves"), 3.4);
    }
  }

  for (const p of j.mapa.pilhas) {
    if (!p.pego && Math.hypot(p.x - j.x, p.y - j.y) < LAB.itens.raioDePegar) {
      p.pego = true;
      j.bateria = Math.min(LAB.lanterna.bateriaMax, j.bateria + LAB.lanterna.pilha);
      labSomPilha();
      labAviso(() => traduzir("labirinto.achouPilha"), 2);
    }
  }

  // porta de saída
  const porta = j.mapa.porta;

  if (porta && Math.hypot(porta.x - j.x, porta.y - j.y) < 1.35) {
    if (j.chaves >= j.chavesTotal) {
      labTerminar(true);

      return;
    }

    if (!j.avisoPorta || j.tempo - j.avisoPorta > 3) {
      j.avisoPorta = j.tempo;
      labSomPortaTrancada();
      labAviso(() => traduzir("labirinto.portaTrancada", { n: j.chavesTotal - j.chaves }), 2.6);
    }
  }

  labAtualizarEsconderijo(j, dt);
  labAtualizarIscas(j, dt);

  // criatura
  const m = j.monstro;
  const eventos = labAtualizarMonstro(m, j.mapa, j, dt, j.ruido, j.lanterna);

  for (const ev of eventos) {
    if (ev === "comecouCaca") {
      labSomRosnado();
      if (!j.escondido) labAviso(() => traduzir("labirinto.ouviu"), 2.4);
    } else if (ev === "perdeu" && j.escondido) {
      labAviso(() => traduzir("labirinto.perdeuRastro"), 3);
    } else if (ev === "descoberto") {
      labSomRosnado();
      labAviso(() => traduzir("labirinto.descoberto"), 3);
    }
  }

  const distancia = Math.hypot(m.x - j.x, m.y - j.y);
  const sensacao = Math.min(distancia, m.distanciaDeCaminho * 0.75);

  j.perigo += ((m.estado === "cacando" ? 1 : 0) * Math.max(0, 1 - sensacao / 14) + Math.max(0, 1 - sensacao / 8) * 0.6 - j.perigo) * Math.min(1, dt * 3);
  j.perigo = Math.max(0, Math.min(1, j.perigo));

  j.batimento -= dt;

  if (j.perigo > 0.08 && j.batimento <= 0) {
    labSomBatida(j.perigo);
    j.batimento = 1.15 - j.perigo * 0.7;
  }

  j.ambiente -= dt;

  if (j.ambiente <= 0) {
    labSomAmbiente();
    j.ambiente = 6 + Math.random() * 9;
  }

  // piscar da lanterna: pilha fraca ou criatura por perto
  j.piscarTempo -= dt;

  if (j.piscarTempo <= 0) {
    const fraca = j.bateria < LAB.lanterna.fracaAbaixoDe;
    const chance = (fraca ? 0.22 : 0) + j.perigo * 0.35 + 0.01;

    j.piscar = Math.random() < chance ? 0.15 + Math.random() * 0.4 : 1;
    j.piscarTempo = 0.05 + Math.random() * 0.12;
  }

  if (j.mensagem) {
    j.mensagem.resta -= dt;

    if (j.mensagem.resta <= 0) j.mensagem = null;
  }

  if (m.capturou) labIniciarSusto();
}

function labIniciarSusto() {
  const j = labJogo;

  j.estado = "susto";
  j.susto = 1.15;
  j.lanterna = true;
  j.ang = Math.atan2(j.monstro.y - j.y, j.monstro.x - j.x);
  labLimparEntrada();
  labSomSusto();

  try {
    if (document.exitPointerLock) document.exitPointerLock();
  } catch (erro) {
    // nada a soltar
  }
}

// ----- Desenho -----

function labLuzDaLanterna(j) {
  if (!j.lanterna) return 0.0;

  const carga = Math.min(1, 0.32 + (j.bateria / LAB.lanterna.bateriaMax) * 0.68);

  return carga * j.piscar;
}

function labDesenharQuadro() {
  const j = labJogo;
  const canvas = document.getElementById("labCanvas");

  if (!canvas || !j.mapa || !j.tex) return;

  labMotorPreparar(canvas, j.largura, j.altura);

  const figuras = [];
  const m = j.monstro;

  for (const k of j.mapa.chaves) {
    if (!k.pego) figuras.push({ x: k.x, y: k.y, fig: j.figuras.chave, alt: 0.2, z: 0.3 + Math.sin(j.tempo * 2.2 + k.x) * 0.03, brilho: 0.25 + Math.sin(j.tempo * 4) * 0.15 });
  }

  for (const p of j.mapa.pilhas) {
    if (!p.pego) figuras.push({ x: p.x, y: p.y, fig: j.figuras.pilha, alt: 0.18, z: 0.02, luminoso: false });
  }

  figuras.push(...labFigurasDasIscas(j));

  if (m) figuras.push({ x: m.x, y: m.y, fig: j.figuras.criatura, alt: 0.98 + Math.sin(j.tempo * 1.7) * 0.015, z: 0, claridade: j.estado === "susto" ? 0.5 : 0.1 });

  let balanco = j.balanco;
  let luz = labLuzDaLanterna(j);

  if (j.estado === "susto") {
    balanco = (Math.random() - 0.5) * 3.2;
    luz = Math.random() < 0.5 ? 1.6 : 0.5;
  }

  labRenderizar({ mapa: j.mapa, x: j.x, y: j.y, ang: j.ang, balanco, olho: 0.5 + j.z * LAB.pulo.efeitoNaCamera, lanterna: luz, tex: j.tex, figuras, moveis: j.mapa.moveis, modelosDeMoveis: j.modelosDeMoveis, tempo: j.tempo });

  labDesenharHud();
}

let labVinhetaCache = { w: 0, h: 0, grad: null };

function labDesenharHud() {
  const j = labJogo;
  const camada = document.getElementById("labHudCanvas");

  if (!camada || !camada.getContext) return;

  const g = camada.getContext("2d");
  const dpr = j.dpr;
  const cw = camada.width / dpr;
  const ch = camada.height / dpr;

  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, cw, ch);

  // vinheta escura nas bordas (mais forte com a lanterna apagada)
  if (labVinhetaCache.w !== cw || labVinhetaCache.h !== ch) {
    const grad = g.createRadialGradient(cw / 2, ch * 0.54, Math.min(cw, ch) * 0.28, cw / 2, ch * 0.54, Math.hypot(cw, ch) * 0.58);

    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(0,0,0,0.5)");
    labVinhetaCache = { w: cw, h: ch, grad };
  }

  g.fillStyle = labVinhetaCache.grad;
  g.fillRect(0, 0, cw, ch);

  labDesenharFresta(g, cw, ch, j);

  // pulso vermelho do medo (acompanha o batimento)
  const pulso = j.perigo * (0.35 + 0.65 * Math.max(0, Math.sin(j.tempo * (5 + j.perigo * 7))));

  if (pulso > 0.02) {
    const v = g.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.25, cw / 2, ch / 2, Math.hypot(cw, ch) * 0.6);

    v.addColorStop(0, "rgba(120,0,0,0)");
    v.addColorStop(1, `rgba(150,0,0,${(pulso * 0.55).toFixed(3)})`);
    g.fillStyle = v;
    g.fillRect(0, 0, cw, ch);
  }

  if (j.estado === "susto") {
    // o rosto enche a tela, treme e pisca em vermelho
    const t = Math.max(0, Math.min(1, 1 - j.susto / 1.15));
    const rosto = j.figuras && j.figuras.rosto;

    if (rosto && Math.random() > 0.12) {
      const altura = ch * (0.7 + t * 0.9);
      const largura = altura * (rosto.width / rosto.height);
      const tremor = 6 + t * 14;

      g.globalAlpha = Math.min(1, t * 6);
      g.drawImage(rosto, cw / 2 - largura / 2 + (Math.random() - 0.5) * tremor, ch * 0.48 - altura / 2 + (Math.random() - 0.5) * tremor, largura, altura);
      g.globalAlpha = 1;
    }

    g.fillStyle = `rgba(170,0,0,${(0.18 + Math.random() * 0.3).toFixed(2)})`;
    g.fillRect(0, 0, cw, ch);

    return;
  }

  // granulado de filme (muito leve)
  g.fillStyle = "rgba(255,255,255,0.025)";

  for (let i = 0; i < 40; i++) g.fillRect(Math.random() * cw, Math.random() * ch, 1.5, 1.5);

  const fonte = "ui-monospace, Menlo, Consolas, monospace";
  const pad = 12;
  const largBarra = Math.min(150, cw * 0.32);

  g.textBaseline = "top";
  g.textAlign = "left";
  g.font = `bold 13px ${fonte}`;
  g.fillStyle = "rgba(230,220,200,0.9)";
  g.fillText(traduzir("hud.nivel", { n: j.nivel }), pad, pad);

  const barra = (y, valor, cor, rotulo) => {
    g.fillStyle = "rgba(0,0,0,0.55)";
    g.fillRect(pad, y, largBarra, 8);
    g.fillStyle = cor;
    g.fillRect(pad, y, largBarra * Math.max(0, Math.min(1, valor)), 8);
    g.strokeStyle = "rgba(255,255,255,0.25)";
    g.strokeRect(pad + 0.5, y + 0.5, largBarra - 1, 7);
    g.font = `11px ${fonte}`;
    g.fillStyle = "rgba(230,220,200,0.75)";
    g.fillText(rotulo, pad + largBarra + 8, y - 1);
  };

  barra(pad + 22, j.bateria / LAB.lanterna.bateriaMax, j.bateria < LAB.lanterna.fracaAbaixoDe ? "#d9482b" : "#e8c95a", traduzir("labirinto.lanterna"));
  barra(pad + 38, j.folego / LAB.jogador.folegoMax, j.exausto ? "#b03a2e" : "#6bb0d6", traduzir("labirinto.folego"));

  g.fillStyle = "rgba(230,220,200,0.8)";
  g.font = `11px ${fonte}`;
  g.fillText(traduzir("labirinto.iscas", { n: j.iscas }), pad, pad + 54);

  // chaves
  const total = j.chavesTotal;
  const x0 = cw / 2 - (total * 26) / 2;

  for (let i = 0; i < total; i++) {
    const cx = x0 + i * 26 + 13;
    const cy = pad + 10;
    const ativa = i < j.chaves;

    g.strokeStyle = ativa ? "#f2c94c" : "rgba(255,255,255,0.28)";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(cx - 4, cy, 4.5, 0, Math.PI * 2);
    g.moveTo(cx, cy);
    g.lineTo(cx + 9, cy);
    g.moveTo(cx + 6, cy);
    g.lineTo(cx + 6, cy + 4);
    g.moveTo(cx + 9, cy);
    g.lineTo(cx + 9, cy + 3);
    g.stroke();
  }

  g.lineWidth = 1;

  // mensagem
  if (j.mensagem) {
    const alfa = Math.min(1, j.mensagem.resta / 0.5);

    g.textAlign = "center";
    g.font = `bold ${cw < 520 ? 15 : 18}px ${fonte}`;
    g.fillStyle = `rgba(0,0,0,${(0.6 * alfa).toFixed(2)})`;
    g.fillText(j.mensagem.texto(), cw / 2 + 1, ch * 0.2 + 1);
    g.fillStyle = `rgba(245,235,210,${alfa.toFixed(2)})`;
    g.fillText(j.mensagem.texto(), cw / 2, ch * 0.2);
  }
}

// ----- Tamanho do desenho: acompanha a tela, com limite; a qualidade cai sozinha se o aparelho não der conta -----

function labAjustarTamanho() {
  const canvas = document.getElementById("labCanvas");
  const tela = document.getElementById("labirintoScreen");

  if (!canvas || !tela) return;

  const larguraDaTela = tela.clientWidth || window.innerWidth || 640;
  const alturaDaTela = tela.clientHeight || window.innerHeight || 360;
  const proporcao = larguraDaTela / Math.max(1, alturaDaTela);
  const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  const q = labJogo.qualidade || 1;
  const alvo = alturaDaTela * Math.min(dpr, 1.5) * q;
  const altura = Math.round(Math.max(LAB.tela.alturaInterna * Math.min(1, q + 0.25), Math.min(LAB.tela.alturaMaxima, alvo)));

  labJogo.altura = altura;
  labJogo.largura = Math.max(200, Math.min(LAB.tela.larguraMaxima, Math.round(altura * proporcao)));
  labJogo.dpr = dpr;

  const camada = document.getElementById("labHudCanvas");

  if (camada) {
    camada.width = Math.round(larguraDaTela * dpr);
    camada.height = Math.round(alturaDaTela * dpr);
  }

  labVinhetaCache = { w: 0, h: 0, grad: null };
}

function labAjustarQualidade(instante) {
  const j = labJogo;

  if (!j.medida) j.medida = { n: 0, soma: 0, ultimo: 0, calma: 0 };

  const m = j.medida;
  const passou = m.ultimo ? instante - m.ultimo : 0;

  m.ultimo = instante;

  if (passou <= 0 || passou > 250) return;

  m.n++;
  m.soma += passou;

  if (m.n < 40) return;

  const media = m.soma / m.n;

  m.n = 0;
  m.soma = 0;

  const atual = j.qualidade || 1;
  let nova = atual;

  if (media > 26) {
    nova = Math.max(LAB.tela.qualidadeMinima, atual * 0.85);
    m.calma = 0;
  } else if (media < 17.5 && ++m.calma >= 5) {
    nova = Math.min(1, atual * 1.12);
    m.calma = 0;
  } else if (media >= 17.5) {
    m.calma = 0;
  }

  if (Math.abs(nova - atual) > 0.01) {
    j.qualidade = nova;
    labAjustarTamanho();
  }
}

// ----- Laço -----

function labLaco(instante) {
  const j = labJogo;

  if (j.estado !== "jogando" && j.estado !== "susto") {
    j.quadroPedido = 0;

    return;
  }

  const dt = Math.min(0.05, Math.max(0, (instante - j.ultimoInstante) / 1000));

  j.ultimoInstante = instante;

  try {
    labAjustarQualidade(instante);

    if (j.estado === "jogando") {
      labAtualizar(j, dt);
    } else {
      j.tempo += dt;
      j.susto -= dt;

      if (j.susto <= 0) {
        labTerminar(false, true);
      }
    }

    labDesenharQuadro();
  } catch (erro) {
    console.error(erro);
    j.estado = "pausado";
    labMostrarPainel("pausa");

    return;
  }

  if (j.estado === "jogando" || j.estado === "susto") j.quadroPedido = requestAnimationFrame(labLaco);
}

function labIniciarLaco() {
  if (labJogo.quadroPedido) cancelAnimationFrame(labJogo.quadroPedido);

  labJogo.ultimoInstante = performance.now();
  labJogo.quadroPedido = requestAnimationFrame(labLaco);
}

// ----- Telas: início, pausa e fim -----

function labTelaAberta() {
  const tela = document.getElementById("labirintoScreen");

  return Boolean(tela) && !tela.classList.contains("hidden");
}

function labEhToque() {
  try {
    return Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  } catch (erro) {
    return false;
  }
}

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

function labFormatarTempo(s) {
  const t = Math.max(0, Math.floor(s));

  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

function labPedirMouse() {
  const canvas = document.getElementById("labCanvas");

  if (labEhToque()) return;

  try {
    if (canvas && canvas.requestPointerLock) canvas.requestPointerLock();
  } catch (erro) {
    // sem pointer lock: setas e Q/E giram
  }
}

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

function labRetomar() {
  if (labJogo.estado !== "pausado") return;

  labJogo.estado = "jogando";
  labMostrarPainel(null);
  labIniciarLaco();
  labPedirMouse();
}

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

function fecharLabirinto() {
  const tela = document.getElementById("labirintoScreen");

  labJogo.estado = "parado";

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
