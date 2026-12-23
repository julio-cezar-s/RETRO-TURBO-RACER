/* js/defesa/jogo.js
   DEFESA DE TORRES: robôs andam pelo caminho e o jogador constrói torres nos terrenos livres para destruí-los
   antes que cheguem à base. Contém o estado da partida, o laço de animação, o desenho (Canvas 2D, visto de cima),
   a entrada (toque, mouse e teclado) e as telas (início, pausa, fim).
   A tela de escolha (js/tela-inicial/menu.js) chama abrirDefesa(). Dados em js/defesa/dados.js.
*/

const defesaJogo = {
  estado: "parado", // parado | inicio | jogando | pausado | fim
  fase: 0,
  faseEscolhida: 0,
  liberadas: 0,
  vitoria: false,
  objetivo: 10,
  vidaFase: 1,
  emPe: false,
  colunas: DEFESA.colunas,
  linhas: DEFESA.linhas,
  caminho: null,
  celulasCaminho: new Set(),
  torres: [],
  robos: [],
  tiros: [],
  particulas: [],
  minas: [],
  raios: [],
  tirosInimigos: [],
  energia: DEFESA.energiaInicial,
  sucata: DEFESA.sucataInicial,
  onda: 0,
  ondaAtiva: false,
  auto: false,
  fila: [],
  tempoOnda: 0,
  abates: 0,
  velocidade: 1,
  compra: null,
  selecionada: null,
  hover: null,
  quadroPedido: 0,
  ultimoTempo: 0,
  relogio: 0,
  aviso: "",
  avisoTempo: 0,
  recorde: 0,
  novoRecorde: false,
  tam: { w: 640, h: 360, cel: 40, ox: 0, oy: 0, dpr: 1 },
  cacheHud: {},
  entradaLigada: false,
};

function defesaTelaAberta() {
  const tela = document.getElementById("defesaScreen");

  return Boolean(tela) && !tela.classList.contains("hidden");
}

function defesaEhToque() {
  try {
    return Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  } catch (erro) {
    return false;
  }
}

// ----- Recorde por fase (a melhor onda) e fases liberadas -----

function defesaChaveDoRecorde(fase) {
  return fase === 0 ? DEFESA.recordeChave : `${DEFESA.recordeChave}${fase + 1}`;
}

function defesaLerRecorde(fase = 0) {
  try {
    return Math.max(0, Number(localStorage.getItem(defesaChaveDoRecorde(fase))) || 0);
  } catch (erro) {
    return 0;
  }
}

function defesaGravarRecorde(onda, fase = 0) {
  try {
    localStorage.setItem(defesaChaveDoRecorde(fase), String(onda));
  } catch (erro) {
    // sem armazenamento: o recorde vale só nesta sessão
  }
}

function defesaLerLiberadas() {
  try {
    return Math.max(0, Math.min(DEFESA_FASES.length - 1, Number(localStorage.getItem(DEFESA.fasesChave)) || 0));
  } catch (erro) {
    return 0;
  }
}

function defesaGravarLiberadas(n) {
  try {
    localStorage.setItem(DEFESA.fasesChave, String(n));
  } catch (erro) {
    // sem armazenamento: vale só nesta sessão
  }
}

// ----- Som (sintetizado, sem arquivos; respeita a opção de som da corrida) -----

const defesaUltimoSom = {};

// Cada efeito tem um intervalo mínimo (ms) para o som não virar barulho quando há muita coisa acontecendo
const DEFESA_SONS = {
  // atiradora: tiro de laser leve e limpo
  atiradora: [60, () => { sonRuido({ dur: 0.03, volume: 0.25, tipo: "highpass", freq: 4000 }); sonTom({ freq: 1500, freqFim: 520, dur: 0.11, volume: 0.1, eco: 0.2 }); }],
  // metralhadora: estalos curtos de rajada
  metralhadora: [70, () => sonTiro({ peso: 0.45, corpo: 0.05, agudo: 3500, eco: 0.08 })],
  // canhão: estouro grave e demorado
  canhao: [120, () => sonExplosao({ peso: 0.9 })],
  // gelo: tilintar de cristal
  gelo: [90, () => { sonSino(2400, 0, 0.35, 0.07); sonSino(3200, 0.05, 0.3, 0.05); sonRuido({ dur: 0.12, volume: 0.08, tipo: "highpass", freq: 6000 }); }],
  // sniper: estampido forte com eco longo
  sniper: [150, () => sonTiro({ peso: 1.6, corpo: 0.28, agudo: 2600, eco: 0.55 })],
  // 4.43.0: torres especiais
  laser: [260, () => sonTom({ freq: 880, freqFim: 760, dur: 0.3, volume: 0.05, tipo: "sawtooth", filtro: 2400, eco: 0.1 })],
  tesla: [110, () => { sonRuido({ dur: 0.07, volume: 0.22, tipo: "highpass", freq: 3000 }); sonTom({ freq: 160, freqFim: 1700, dur: 0.12, volume: 0.07, tipo: "square", filtro: 3000, eco: 0.15 }); }],
  ataqueRobo: [160, () => { sonTom({ freq: 320, freqFim: 80, dur: 0.28, volume: 0.28, tipo: "sawtooth", filtro: 1600, eco: 0.1 }); sonRuido({ dur: 0.1, volume: 0.18, tipo: "lowpass", freq: 900 }); }],
  emp: [600, () => { sonTom({ freq: 90, freqFim: 40, dur: 0.6, volume: 0.35, eco: 0.3 }); sonRuido({ dur: 0.4, volume: 0.2, tipo: "bandpass", freq: 1200, freqFim: 200, q: 0.8 }); }],
  chama: [220, () => sonRuido({ dur: 0.28, volume: 0.16, tipo: "bandpass", freq: 700, freqFim: 350, q: 0.6, ataque: 0.03 })],
  impacto: [50, () => { sonRuido({ dur: 0.04, volume: 0.22, tipo: "bandpass", freq: 1700, q: 2 }); sonTom({ freq: 260, freqFim: 130, dur: 0.05, volume: 0.06 }); }],
  explosao: [45, () => sonExplosao({ peso: 0.55 })],
  explosaoGrande: [120, () => sonExplosao({ peso: 1.5 })],
  vazamento: [250, () => { sonTom({ freq: 440, dur: 0.22, volume: 0.13, tipo: "triangle", filtro: 1400, eco: 0.2 }); sonTom({ atraso: 0.22, freq: 330, dur: 0.3, volume: 0.13, tipo: "triangle", filtro: 1400, eco: 0.2 }); sonTom({ freq: 70, freqFim: 40, dur: 0.5, volume: 0.35 }); }],
  ondaInicia: [300, () => { sonTom({ freq: 131, freqFim: 138, dur: 0.9, volume: 0.2, tipo: "sawtooth", filtro: 520, ataque: 0.08, eco: 0.5 }); sonTom({ freq: 196, freqFim: 207, dur: 0.9, volume: 0.13, tipo: "sawtooth", filtro: 600, ataque: 0.08, eco: 0.5 }); }],
  chefeAlerta: [800, () => { for (let i = 0; i < 3; i += 1) { sonTom({ atraso: i * 0.34, freq: 75, freqFim: 38, dur: 0.35, volume: 0.45, eco: 0.2 }); sonRuido({ atraso: i * 0.34, dur: 0.15, volume: 0.15, tipo: "lowpass", freq: 300 }); } }],
  ondaVencida: [400, () => [523, 659, 784, 1047].forEach((f, i) => sonSino(f, i * 0.1, 0.8, 0.09))],
  construir: [80, () => { sonRuido({ dur: 0.09, volume: 0.35, tipo: "bandpass", freq: 900, q: 1 }); sonTom({ freq: 150, freqFim: 70, dur: 0.12, volume: 0.35 }); sonTom({ atraso: 0.04, freq: 1750, dur: 0.18, volume: 0.04, harm: 0.3, eco: 0.2 }); }],
  melhorar: [100, () => [523, 659, 880].forEach((f, i) => sonSino(f, i * 0.08, 0.5, 0.08))],
  vender: [100, () => { sonSino(1568, 0, 0.4, 0.08); sonSino(2093, 0.08, 0.5, 0.07); }],
  semSucata: [200, () => { sonTom({ freq: 170, freqFim: 120, dur: 0.18, volume: 0.25, tipo: "triangle", filtro: 600 }); sonRuido({ dur: 0.05, volume: 0.1, tipo: "lowpass", freq: 500 }); }],
  escolher: [40, () => { sonRuido({ dur: 0.02, volume: 0.15, tipo: "bandpass", freq: 2200, q: 2 }); sonTom({ freq: 1000, dur: 0.04, volume: 0.04 }); }],
  autoLigado: [150, () => { sonSino(660, 0, 0.4, 0.08); sonSino(990, 0.09, 0.5, 0.08); }],
  autoDesligado: [150, () => { sonSino(990, 0, 0.4, 0.08); sonSino(660, 0.09, 0.5, 0.08); }],
  velocidade: [60, () => { sonRuido({ dur: 0.02, volume: 0.15, tipo: "bandpass", freq: 2000, q: 2 }); sonTom({ freq: 800, freqFim: 900, dur: 0.05, volume: 0.04 }); }],
  comecar: [200, () => [330, 440, 554].forEach((f, i) => sonSino(f, i * 0.1, 0.7, 0.09))],
  fim: [500, () => { [294, 247, 220, 165].forEach((f, i) => sonSino(f, i * 0.3, 0.9, 0.11)); sonTom({ atraso: 0.9, freq: 70, freqFim: 38, dur: 0.8, volume: 0.35, eco: 0.4 }); }],
};

// Efeitos que têm arquivo gravado (audio/sons/); os tiros das torres seguem sintetizados
const DEFESA_AMOSTRAS = {
  impacto: { id: "defImpacto", volume: 0.5 },
  explosao: { id: "defExplosao", volume: 0.6, taxa: 1.15 },
  explosaoGrande: { id: "defExplosaoGrande", volume: 0.8 },
  vazamento: { id: "defVazamento", volume: 0.8 },
  ondaInicia: { id: "defOnda", volume: 0.7 },
  chefeAlerta: { id: "defChefe", volume: 0.9 },
  ondaVencida: { id: "defOndaVencida", volume: 0.8 },
  construir: { id: "defConstruir", volume: 0.8 },
  melhorar: { id: "defMelhorar", volume: 0.7 },
  vender: { id: "defVender", volume: 0.7 },
  semSucata: { id: "defSemSucata", volume: 0.6 },
  escolher: { id: "defEscolher", volume: 0.5 },
  autoLigado: { id: "defLigar", volume: 0.6 },
  autoDesligado: { id: "defDesligar", volume: 0.6 },
  velocidade: { id: "defVelocidade", volume: 0.5 },
  comecar: { id: "defComecar", volume: 0.7 },
  fim: { id: "defFim", volume: 0.8 },
  gelo: { id: "defGelo", volume: 0.35 },
};

function defesaSom(nome) {
  const efeito = DEFESA_SONS[nome];

  if (!efeito) return;

  const agora = Date.now();

  if (agora - (defesaUltimoSom[nome] || 0) < efeito[0]) return;

  defesaUltimoSom[nome] = agora;

  try {
    // Efeito gravado quando existe (e já carregou); senão, o sintetizado da tabela acima
    const gravado = DEFESA_AMOSTRAS[nome];

    if (gravado && typeof tocarAmostra === "function" && tocarAmostra(gravado.id, { volume: gravado.volume, taxa: gravado.taxa || 1 })) return;

    efeito[1]();
  } catch (erro) {
    // som é um extra
  }
}

// ----- Partida -----

function defesaNovaPartida(fase = defesaJogo.faseEscolhida) {
  const j = defesaJogo;
  const cfg = DEFESA_FASES[Math.max(0, Math.min(DEFESA_FASES.length - 1, fase))];
  const largura = Number(window.innerWidth) || 0;
  const altura = Number(window.innerHeight) || 0;

  j.emPe = altura > largura && largura > 0;
  j.colunas = j.emPe ? DEFESA.linhas : DEFESA.colunas;
  j.linhas = j.emPe ? DEFESA.colunas : DEFESA.linhas;

  j.fase = DEFESA_FASES.indexOf(cfg);
  j.objetivo = cfg.objetivo;
  j.vidaFase = cfg.vida;
  j.vitoria = false;

  const pontos = defesaCaminhoPara(j.emPe, j.fase);

  j.caminho = defesaMedirCaminho(pontos);
  j.celulasCaminho = defesaCelulasDoCaminho(pontos);
  j.torres = [];
  j.robos = [];
  j.tiros = [];
  j.particulas = [];
  j.minas = [];
  j.raios = [];
  j.tirosInimigos = [];
  j.energia = DEFESA.energiaInicial;
  j.sucata = cfg.sucata;
  j.onda = 0;
  j.ondaAtiva = false;
  j.auto = false;
  j.fila = [];
  j.tempoOnda = 0;
  j.reforcos = 0;
  j.reforcoRelogio = 0;
  j.sucataFracao = 0;
  j.abates = 0;
  j.compra = null;
  j.selecionada = null;
  j.hover = null;
  j.aviso = "";
  j.avisoTempo = 0;
  j.novoRecorde = false;
  j.recorde = defesaLerRecorde(j.fase);
  j.cacheHud = {};
}

function defesaCelulaLivre(col, linha) {
  const j = defesaJogo;

  if (col < 0 || linha < 0 || col >= j.colunas || linha >= j.linhas) return false;
  if (j.celulasCaminho.has(`${col},${linha}`)) return false;

  return !j.torres.some((t) => t.col === col && t.linha === linha);
}

function defesaTorreEm(col, linha) {
  return defesaJogo.torres.find((t) => t.col === col && t.linha === linha) || null;
}

function defesaAvisar(texto) {
  defesaJogo.aviso = texto;
  defesaJogo.avisoTempo = 1.8;
}

function defesaColocar(col, linha, tipo) {
  const j = defesaJogo;
  const dados = DEFESA_TORRES[tipo];

  if (!dados || !defesaCelulaLivre(col, linha)) return false;

  if (j.sucata < dados.custo) {
    {
      defesaAvisar(traduzir("defesa.semSucata"));
      defesaSom("semSucata");
    }
    return false;
  }

  const torre = { tipo, col, linha, x: col + 0.5, y: linha + 0.5, nivel: 1, recarga: 0.2, ang: -Math.PI / 2, investido: dados.custo, focoComprado: false, foco: false, ramo: null, contagem: 0, vida: defesaVidaDaTorre(1), vidaMax: defesaVidaDaTorre(1) };

  j.sucata -= dados.custo;
  j.torres.push(torre);
  defesaSom("construir");

  return true;
}

// No nível 2 a melhoria é uma escolha: ramo "a" ou "b" (especialização). Sem ramo informado, vale o "a".
function defesaMelhorar(torre, ramo = "a") {
  const j = defesaJogo;

  if (!torre || torre.nivel >= DEFESA_NIVEL_MAX) return false;

  const custo = defesaCustoDeMelhoria(torre.tipo, torre.nivel);

  if (j.sucata < custo) {
    {
      defesaAvisar(traduzir("defesa.semSucata"));
      defesaSom("semSucata");
    }
    return false;
  }

  j.sucata -= custo;
  torre.nivel += 1;
  torre.investido += custo;

  if (torre.nivel >= DEFESA_NIVEL_MAX) torre.ramo = ramo === "b" ? "b" : "a";

  torre.brilho = 0.7;
  torre.vidaMax = defesaVidaDaTorre(torre.nivel);
  torre.vida = torre.vidaMax;

  defesaSom("melhorar");

  return true;
}

// Modo "foco em grandes": paga-se uma vez por torre; depois liga e desliga de graça.
// Ligado, a torre mira primeiro os robôs grandes (tanque e chefe) e, se não houver nenhum no alcance, atira nos pequenos.
function defesaFoco(torre) {
  const j = defesaJogo;

  if (!torre || !j.torres.includes(torre)) return false;

  if (torre.focoComprado) {
    torre.foco = !torre.foco;
    defesaSom("escolher");

    return true;
  }

  if (j.sucata < DEFESA.focoCusto) {
    defesaAvisar(traduzir("defesa.semSucata"));
    defesaSom("semSucata");

    return false;
  }

  j.sucata -= DEFESA.focoCusto;
  torre.investido += DEFESA.focoCusto;
  torre.focoComprado = true;
  torre.foco = true;
  defesaSom("melhorar");

  return true;
}

function defesaVender(torre) {
  const j = defesaJogo;
  const indice = j.torres.indexOf(torre);

  if (indice < 0) return false;

  j.sucata += Math.floor(torre.investido * DEFESA.venda);
  j.torres.splice(indice, 1);
  j.minas = j.minas.filter((m) => m.dono !== torre);

  if (j.selecionada === torre) j.selecionada = null;

  defesaSom("vender");

  return true;
}

function defesaIniciarOnda() {
  const j = defesaJogo;

  if (j.ondaAtiva || j.estado !== "jogando") return false;

  j.onda += 1;
  j.fila = defesaMontarOnda(j.onda, j.fase);
  j.tempoOnda = 0;
  j.reforcos = 0;
  j.reforcoRelogio = 0;
  j.ondaAtiva = true;
  defesaSom("ondaInicia");
  if (j.onda % 5 === 0) defesaSom("chefeAlerta");

  return true;
}

// opcoes: variante (qual chefe), d (ponto do caminho onde nasce; os filhotes nascem onde o pai morreu)
function defesaCriarRobo(tipo, opcoes = {}) {
  const j = defesaJogo;
  const modelo = DEFESA_ROBOS[tipo];
  const chefe = tipo === "chefe" ? DEFESA_CHEFES[(opcoes.variante || 0) % DEFESA_CHEFES.length] : null;
  const vida = defesaVidaDoRobo(modelo.vida, modelo.grande, j.onda, j.vidaFase);
  const d = Math.max(0, Math.min(j.caminho.total - 0.01, opcoes.d || 0));
  const p = defesaPontoNoCaminho(j.caminho, d);

  const robo = {
    tipo, d, x: p.x, y: p.y, ang: p.ang, vida, vidaMax: vida, vel: modelo.vel,
    lentoTempo: 0, lentoFator: 1, morto: false, fase: Math.random() * 6,
    reducao: (chefe && chefe.reducao) || modelo.reducao || 0,
    esquiva: modelo.esquiva || 0,
    escudo: Math.round(vida * (modelo.escudo || (chefe && chefe.escudo) || 0)),
    hab: chefe ? chefe.hab : [],
    relogioHab: 0,
    cor: chefe ? chefe.cor : modelo.cor,
    chefeId: chefe ? chefe.id : null,
    flash: 0,
  };

  robo.escudoMax = robo.escudo;
  j.robos.push(robo);

  if (chefe) {
    defesaAvisar(traduzir("defesa.chefeAviso", { nome: defesaNomeDoChefe(chefe.id) }));
  }

  return robo;
}

function defesaNomeDoChefe(id) {
  const nomes = {
    colosso: traduzir("defesa.chefe.colosso"),
    invocador: traduzir("defesa.chefe.invocador"),
    gelido: traduzir("defesa.chefe.gelido"),
    titan: traduzir("defesa.chefe.titan"),
    mestre: traduzir("defesa.chefe.mestre"),
  };

  return nomes[id] || id;
}

function defesaEfeito(x, y, cor, qtd, forca) {
  for (let i = 0; i < qtd; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random()) * forca;

    defesaJogo.particulas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 0.35 + Math.random() * 0.3, total: 0.65, cor });
  }
}

function defesaDanificar(robo, dano) {
  const j = defesaJogo;

  if (robo.morto) return;

  let d = dano;

  if (robo.reducao) d *= 1 - robo.reducao;
  if (robo.vulnTempo > 0) d *= 1 + (robo.vuln || 0);

  // o escudo absorve primeiro
  if (robo.escudo > 0) {
    const absorvido = Math.min(robo.escudo, d);

    robo.escudo -= absorvido;
    d -= absorvido;
    if (dano >= 2) robo.flashEscudo = 0.15;
  }

  robo.vida -= d;

  if (dano >= 2) robo.flash = 0.1;

  if (robo.vida <= 0) {
    const modelo = DEFESA_ROBOS[robo.tipo];

    robo.morto = true;
    j.sucata += modelo.premio + defesaBonusDeAbate(robo);
    j.abates += 1;
    defesaEfeito(robo.x, robo.y, robo.cor || modelo.cor, 10, 2.2);
    defesaDestroços(robo);
    j.particulas.push({ x: robo.x, y: robo.y, vx: 0, vy: 0, vida: 0.45, total: 0.45, cor: "#ffd9a0", anel: 0.9 });
    defesaSom(robo.tipo === "chefe" ? "explosaoGrande" : "explosao");

    // divisor: solta filhotes onde morreu
    for (let i = 0; i < (modelo.divide || 0); i += 1) defesaCriarRobo("filhote", { d: robo.d + (i - 0.5) * 0.35 });
  }
}

// O alvo é o robô mais adiantado no caminho (o mais perigoso) dentro do alcance
function defesaEscolherAlvo(torre, alcance) {
  let melhor = null;
  let melhorGrande = null;

  for (const r of defesaJogo.robos) {
    if (r.morto || r.oculto) continue;
    if (Math.hypot(r.x - torre.x, r.y - torre.y) > alcance) continue;
    if (!melhor || r.d > melhor.d) melhor = r;
    if (torre.foco && DEFESA_ROBOS[r.tipo].grande && (!melhorGrande || r.d > melhorGrande.d)) melhorGrande = r;
  }

  return melhorGrande || melhor;
}

function defesaDisparar(torre, alvo, atr) {
  torre.ang = Math.atan2(alvo.y - torre.y, alvo.x - torre.x);
  torre.coice = 0.12;

  if (DEFESA_TORRES[torre.tipo].cadeia) {
    defesaDispararTesla(torre, alvo, atr);

    return;
  }

  defesaJogo.tiros.push(defesaMontarTiro(torre, alvo, atr));
  defesaSom(torre.tipo);
}

function defesaAcertar(tiro) {
  const j = defesaJogo;
  const atr = tiro.atr || {};

  if (tiro.raio > 0) {
    for (const r of j.robos) {
      if (r.morto || Math.hypot(r.x - tiro.x, r.y - tiro.y) > tiro.raio) continue;

      defesaGolpe(r, atr, tiro.dano);
      if (tiro.lento > 0) defesaLentidao(r, tiro.lento, tiro.lentoTempo);
    }

    defesaEfeito(tiro.x, tiro.y, tiro.cor, 14, 3);
    j.particulas.push({ x: tiro.x, y: tiro.y, vx: 0, vy: 0, vida: 0.4, total: 0.4, cor: tiro.cor, anel: tiro.raio });
    defesaSom(tiro.tipo === "canhao" ? "explosao" : "impacto");
    return;
  }

  if (tiro.alvo && !tiro.alvo.morto && tiro.alvo.esquiva && Math.random() < tiro.alvo.esquiva) {
    // errou: o robô desviou
    defesaEfeito(tiro.alvo.x, tiro.alvo.y, "#ffffff", 2, 1.5);
    tiro.alvo.esquivou = 0.25;
    return;
  }

  if (tiro.alvo && !tiro.alvo.morto) {
    defesaGolpe(tiro.alvo, atr, tiro.dano);

    if (tiro.lento > 0 && !tiro.alvo.morto) defesaLentidao(tiro.alvo, tiro.lento, tiro.lentoTempo);
    if (tiro.ricochete) defesaRicochete(tiro);
  }

  defesaEfeito(tiro.x, tiro.y, tiro.forte ? "#ffffff" : tiro.cor, tiro.forte ? 7 : 3, tiro.forte ? 2 : 1.2);
  defesaSom("impacto");
}

function defesaPasso(dt) {
  const j = defesaJogo;

  j.relogio += dt;

  if (j.ondaAtiva) {
    j.tempoOnda += dt;

    while (j.fila.length && j.fila[0].atraso <= j.tempoOnda) {
      const item = j.fila.shift();

      defesaCriarRobo(item.tipo, { variante: item.variante });
    }

    defesaReforcosDoCerco(dt);
  }

  for (const r of j.robos) {
    if (r.morto) continue;

    defesaAtualizarEstados(r, dt);
    defesaHabilidadesDoRobo(r, dt);

    if (r.morto) continue;

    const modeloR = DEFESA_ROBOS[r.tipo];
    const imune = r.hab.includes("imune");
    const fator = r.lentoTempo > 0 && !imune ? r.lentoFator : 1;
    const adrenalina = modeloR.adrenalina && r.vida < r.vidaMax * 0.5 ? 1.35 : 1;

    r.lentoTempo = Math.max(0, r.lentoTempo - dt);
    r.flash = Math.max(0, r.flash - dt);
    r.flashEscudo = Math.max(0, (r.flashEscudo || 0) - dt);
    const parado = defesaRoboAtaca(r, dt);        // tanque e chefe param para atirar numa torre

    r.d += parado ? 0 : r.vel * fator * adrenalina * dt;

    if (r.d >= j.caminho.total) {
      r.morto = true;
      r.chegou = true;
      j.energia = Math.max(0, j.energia - DEFESA_ROBOS[r.tipo].dano);
      defesaSom("vazamento");
      continue;
    }

    const p = defesaPontoNoCaminho(j.caminho, r.d);

    r.x = p.x;
    r.y = p.y;
    r.ang = p.ang;
  }

  for (const t of j.torres) {
    const atr = defesaAtributosDaTorre(t);

    if (t.desligada > 0) {
      t.desligada -= dt;
      t.feixes = [];
      continue;
    }

    t.recarga -= dt;
    t.coice = Math.max(0, (t.coice || 0) - dt);
    t.flashDano = Math.max(0, (t.flashDano || 0) - dt);
    t.brilho = Math.max(0, (t.brilho || 0) - dt);

    if (defesaTorreEspecial(t, atr, dt)) continue;

    if (t.recarga > 0) continue;

    const alvo = defesaEscolherAlvo(t, atr.alcance);

    if (!alvo) {
      t.recarga = 0;
      continue;
    }

    defesaDisparar(t, alvo, atr);
    t.recarga = atr.intervalo;
  }

  for (const tiro of j.tiros) {
    if (tiro.alvo && !tiro.alvo.morto) {
      tiro.alvoX = tiro.alvo.x;
      tiro.alvoY = tiro.alvo.y;
    }

    const dx = tiro.alvoX - tiro.x;
    const dy = tiro.alvoY - tiro.y;
    const dist = Math.hypot(dx, dy);
    const andar = tiro.vel * dt;

    if (dist <= andar + 0.08) {
      tiro.x = tiro.alvoX;
      tiro.y = tiro.alvoY;
      tiro.fim = true;
      defesaAcertar(tiro);
    } else {
      tiro.dirx = dx / dist;
      tiro.diry = dy / dist;
      tiro.x += tiro.dirx * andar;
      tiro.y += tiro.diry * andar;
    }
  }

  defesaAtualizarMinas();

  for (const rz of j.raios) rz.vida -= dt;
  for (const ti of j.tirosInimigos) ti.vida -= dt;

  j.tirosInimigos = j.tirosInimigos.filter((ti) => ti.vida > 0);

  j.raios = j.raios.filter((rz) => rz.vida > 0);

  for (const p of j.particulas) {
    p.vy += (p.g || 0) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vida -= dt;
  }

  j.tiros = j.tiros.filter((t) => !t.fim);
  j.robos = j.robos.filter((r) => !r.morto);
  j.particulas = j.particulas.filter((p) => p.vida > 0);

  if (j.energia <= 0) {
    defesaTerminar();
    return;
  }

  if (j.ondaAtiva && !j.fila.length && !j.robos.length) {
    const bonus = 20 + j.onda * 3;

    j.ondaAtiva = false;
    j.sucata += bonus;

    for (const t of j.torres) t.vida = t.vidaMax;     // as torres se consertam entre as ondas

    defesaAvisar(traduzir("defesa.ondaVencida", { n: j.onda, bonus }));
    defesaSom("ondaVencida");

    // Meta da fase cumprida: vitória
    if (j.onda >= j.objetivo) {
      defesaTerminar(true);
      return;
    }

    // Modo automático: a próxima onda já sai, sem pausa
    if (j.auto) defesaIniciarOnda();
  }
}

function defesaTerminar(venceu = false) {
  const j = defesaJogo;

  j.estado = "fim";
  j.vitoria = venceu;
  j.auto = false;
  defesaSom(venceu ? "ondaVencida" : "fim");

  // Perdendo, a onda em que caiu não conta como vencida
  const alcancada = venceu ? j.onda : Math.max(0, j.onda - 1);

  if (alcancada > j.recorde) {
    j.recorde = alcancada;
    j.novoRecorde = true;
    defesaGravarRecorde(alcancada, j.fase);
  }

  j.faseNova = false;

  if (venceu && j.fase < DEFESA_FASES.length - 1 && j.liberadas < j.fase + 1) {
    j.liberadas = j.fase + 1;
    j.faseNova = true;
    defesaGravarLiberadas(j.liberadas);
  }

  j.faseEscolhida = j.fase;
  defesaMostrarPainel("fim");
}

// Ambientes (um por fase): cores do chão, das plataformas e do caminho, enfeites e efeito de clima
const DEFESA_TEMAS = {
  campo: {
    chao: ["#27502f", "#173a25"], manchas: ["rgba(110,190,90,0.16)", "rgba(8,30,16,0.22)"],
    folhas: ["rgba(120,200,95,0.35)", "rgba(30,85,45,0.45)", "rgba(180,220,110,0.28)"],
    pedra: ["#6a7a72", "#46544f", "#2f3a38"], caminho: ["#2a2118", "#5b4731", "#7a6244", "#86704f"], trilha: "rgba(40,28,16,0.35)",
    cascalho: ["rgba(255,235,200,0.22)", "rgba(30,20,10,0.3)"], decor: "arvore", vinheta: "rgba(0,0,10,0.5)", luz: "rgba(255,240,200,0.1)", clima: "nada",
  },
  deserto: {
    chao: ["#dcb86e", "#b98a46"], manchas: ["rgba(255,228,160,0.28)", "rgba(120,70,20,0.2)"],
    folhas: ["rgba(255,236,176,0.3)", "rgba(150,100,40,0.35)", "rgba(255,255,255,0.16)"],
    pedra: ["#cdb088", "#a4855c", "#6e5538"], caminho: ["#3b2a18", "#6e5236", "#8a6a42", "#957550"], trilha: "rgba(50,32,14,0.3)",
    cascalho: ["rgba(255,240,200,0.3)", "rgba(60,40,20,0.3)"], decor: "cacto", vinheta: "rgba(60,20,0,0.45)", luz: "rgba(255,220,150,0.16)", clima: "poeira", dunas: true,
  },
  neve: {
    chao: ["#e8f1f8", "#bdd3e3"], manchas: ["rgba(255,255,255,0.45)", "rgba(110,150,195,0.22)"],
    folhas: ["rgba(255,255,255,0.75)", "rgba(150,190,220,0.4)", "rgba(200,225,245,0.55)"],
    pedra: ["#a6bccc", "#778fa4", "#52687b"], caminho: ["#33445a", "#62788f", "#8da3b9", "#a3b7ca"], trilha: "rgba(40,60,90,0.3)",
    cascalho: ["rgba(255,255,255,0.45)", "rgba(40,60,90,0.3)"], decor: "pinheiro", vinheta: "rgba(0,25,60,0.42)", luz: "rgba(220,240,255,0.14)", clima: "neve", gelo: true,
  },
  vulcao: {
    chao: ["#3d2622", "#1c1110"], manchas: ["rgba(170,70,30,0.22)", "rgba(0,0,0,0.38)"],
    folhas: ["rgba(255,120,40,0.22)", "rgba(0,0,0,0.5)", "rgba(130,64,44,0.35)"],
    pedra: ["#62504b", "#3f312e", "#261b19"], caminho: ["#150906", "#3a2018", "#5a372b", "#6c4234"], trilha: "rgba(10,4,2,0.4)",
    cascalho: ["rgba(255,150,70,0.28)", "rgba(0,0,0,0.4)"], decor: "lava", vinheta: "rgba(40,0,0,0.58)", luz: "rgba(255,120,40,0.12)", clima: "brasa", rachaduras: true, brilhoCaminho: true,
  },
  fabrica: {
    chao: ["#2d3342", "#1a1f2b"], manchas: ["rgba(120,140,180,0.12)", "rgba(0,0,0,0.3)"],
    folhas: ["rgba(160,180,220,0.12)", "rgba(0,0,0,0.3)", "rgba(60,200,255,0.14)"],
    pedra: ["#5d6879", "#404959", "#272d39"], caminho: ["#0c0f16", "#c9a227", "#394150", "#4b5668"], trilha: "rgba(80,220,255,0.28)",
    cascalho: ["rgba(80,220,255,0.28)", "rgba(0,0,0,0.38)"], decor: "antena", vinheta: "rgba(0,0,25,0.52)", luz: "rgba(120,200,255,0.1)", clima: "faisca", placas: true,
  },
  // 4.47.0: pântano (lama e esporos), cidade em ruínas (concreto e postes) e espaço (rochas roxas e estrelas)
  pantano: {
    chao: ["#2c3b25", "#141f14"], manchas: ["rgba(120,170,60,0.2)", "rgba(0,12,6,0.4)"],
    folhas: ["rgba(150,210,70,0.3)", "rgba(20,60,35,0.5)", "rgba(110,160,60,0.3)"],
    pedra: ["#5f6b55", "#3c4636", "#222a20"], caminho: ["#0f140b", "#3a3220", "#544a2c", "#665a36"], trilha: "rgba(10,18,6,0.4)",
    cascalho: ["rgba(190,230,120,0.2)", "rgba(10,16,6,0.4)"], decor: "junco", vinheta: "rgba(0,18,6,0.55)", luz: "rgba(170,255,120,0.08)", clima: "brasa", corClima: "#9dff5a",
  },
  cidade: {
    chao: ["#4a4d55", "#2a2c33"], manchas: ["rgba(190,195,210,0.12)", "rgba(0,0,0,0.32)"],
    folhas: ["rgba(200,205,220,0.12)", "rgba(0,0,0,0.3)", "rgba(240,190,60,0.1)"],
    pedra: ["#7b7f8b", "#555963", "#30333b"], caminho: ["#0e0f13", "#22242b", "#30333c", "#3d414c"], trilha: "rgba(240,200,60,0.4)",
    cascalho: ["rgba(220,224,235,0.22)", "rgba(0,0,0,0.38)"], decor: "poste", vinheta: "rgba(8,8,20,0.55)", luz: "rgba(255,210,120,0.08)", clima: "poeira", placas: true, rachaduras: true,
  },
  espaco: {
    chao: ["#2a2145", "#120d24"], manchas: ["rgba(150,110,230,0.16)", "rgba(0,0,10,0.4)"],
    folhas: ["rgba(190,160,255,0.16)", "rgba(0,0,0,0.4)", "rgba(90,220,255,0.12)"],
    pedra: ["#6b6190", "#463e66", "#2a2440"], caminho: ["#08060f", "#2d2347", "#463a6b", "#5b4d85"], trilha: "rgba(170,140,255,0.35)",
    cascalho: ["rgba(200,180,255,0.28)", "rgba(0,0,0,0.4)"], decor: "cristal", vinheta: "rgba(4,0,22,0.58)", luz: "rgba(180,140,255,0.1)", clima: "estrelas", rachaduras: true,
  },
};

function defesaTemaAtual() {
  return DEFESA_TEMAS[DEFESA_FASES[defesaJogo.fase].tema];
}

// Enfeite de canto de célula, de acordo com o ambiente
function defesaPintarEnfeite(c, tema, px, py, cel, rnd) {
  const r = cel * (0.13 + rnd() * 0.07);

  if (tema.decor === "arvore") {
    if (rnd() > 0.45) {
      defesaSombraSuave(c, px + r * 0.5, py + r * 0.7, r * 1.6, 0.45);

      const copa = c.createRadialGradient(px - r * 0.3, py - r * 0.4, r * 0.1, px, py, r);

      copa.addColorStop(0, "#5fae5a");
      copa.addColorStop(0.6, "#2c7a3d");
      copa.addColorStop(1, "#154a26");
      c.fillStyle = copa;
      c.beginPath();
      c.arc(px, py, r, 0, Math.PI * 2);
      c.fill();
    } else {
      defesaPintarRocha(c, px, py, cel * 0.07, "#c2c7c9", "#5d6366");
    }
  } else if (tema.decor === "cacto") {
    if (rnd() > 0.4) {
      defesaSombraSuave(c, px + 3, py + 4, cel * 0.12, 0.4);
      defesaLinha(c, px, py - cel * 0.12, px, py + cel * 0.1, cel * 0.07, "#3f8a45");
      defesaLinha(c, px, py - cel * 0.02, px + cel * 0.07, py - cel * 0.06, cel * 0.04, "#3f8a45");
      defesaCirculo(c, px, py - cel * 0.13, cel * 0.04, "#e86a8a");
    } else {
      defesaPintarRocha(c, px, py, cel * 0.08, "#d9c09a", "#7e6244");
    }
  } else if (tema.decor === "pinheiro") {
    if (rnd() > 0.4) {
      defesaSombraSuave(c, px + 3, py + 4, cel * 0.14, 0.35);

      for (let k = 0; k < 3; k += 1) {
        const w = cel * (0.13 - k * 0.025);
        const y = py + cel * 0.05 - k * cel * 0.07;

        c.fillStyle = k === 2 ? "#e9f3fa" : "#245a43";
        c.beginPath();
        c.moveTo(px, y - cel * 0.1);
        c.lineTo(px + w, y + cel * 0.04);
        c.lineTo(px - w, y + cel * 0.04);
        c.closePath();
        c.fill();
      }
    } else {
      defesaPintarRocha(c, px, py, cel * 0.07, "#eef5fa", "#7f95a8");
    }
  } else if (tema.decor === "lava") {
    defesaPintarRocha(c, px, py, cel * (0.06 + rnd() * 0.04), "#6d5750", "#1d1411");
    defesaBrilho(c, px, py, cel * 0.16, "#ff6a1e", 0.35);
  } else if (tema.decor === "junco") {
    // pântano: tufo de juncos com uma bolha brilhante
    c.strokeStyle = "#5c7a34";
    c.lineWidth = Math.max(1.5, cel * 0.02);

    for (let k = -1; k <= 1; k += 1) {
      c.beginPath();
      c.moveTo(px + k * r * 0.4, py + r * 0.4);
      c.lineTo(px + k * r * 0.7, py - r * (0.7 + rnd() * 0.5));
      c.stroke();
    }

    defesaBrilho(c, px + r * 0.5, py + r * 0.3, r * 0.5, "#9dff5a", 0.3);
  } else if (tema.decor === "poste") {
    // cidade: base de concreto e poste com luz âmbar
    defesaPintarRocha(c, px, py, cel * 0.06, "#8a8e99", "#2b2e36");
    c.fillStyle = "#1a1c22";
    c.fillRect(px - 1, py - cel * 0.16, 2, cel * 0.16);
    defesaBrilho(c, px, py - cel * 0.17, cel * 0.12, "#ffc24a", 0.55);
  } else if (tema.decor === "cristal") {
    // espaço: cristal roxo que brilha
    defesaSombraSuave(c, px + 2, py + 3, r * 1.6, 0.4);
    c.fillStyle = rnd() > 0.5 ? "#a77bff" : "#5fd9ff";
    c.beginPath();
    c.moveTo(px, py - r * 1.3);
    c.lineTo(px + r * 0.5, py);
    c.lineTo(px, py + r * 0.4);
    c.lineTo(px - r * 0.5, py);
    c.closePath();
    c.fill();
    defesaBrilho(c, px, py - r * 0.4, r * 1.2, "#b89bff", 0.3);
  } else {
    // antena / luminária da fábrica
    defesaCirculo(c, px, py, cel * 0.06, "#4d596d", "#10141c", 1);
    defesaBrilho(c, px, py, cel * 0.14, rnd() > 0.5 ? "#38d9ff" : "#ff3fa4", 0.5);
    defesaCirculo(c, px, py, cel * 0.025, "#ffffff");
  }
}

function defesaPintarRocha(c, px, py, r, luz, sombra) {
  defesaSombraSuave(c, px + 2, py + 3, r * 2, 0.4);

  const rocha = c.createRadialGradient(px - r * 0.3, py - r * 0.3, 1, px, py, r);

  rocha.addColorStop(0, luz);
  rocha.addColorStop(1, sombra);
  c.fillStyle = rocha;
  c.beginPath();
  c.arc(px, py, r, 0, Math.PI * 2);
  c.fill();
}

// Fundo realista, de acordo com o ambiente da fase. Pintado uma vez e guardado.
function defesaPintarFundo(c, cel, j) {
  const tema = defesaTemaAtual();
  const W = cel * j.colunas;
  const H = cel * j.linhas;
  let semente = 1234567 + j.fase * 7919;
  const rnd = () => {
    semente = (semente + 0x6d2b79f5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);

    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const base = c.createLinearGradient(0, 0, W, H);

  base.addColorStop(0, tema.chao[0]);
  base.addColorStop(1, tema.chao[1]);
  c.fillStyle = base;
  c.fillRect(0, 0, W, H);

  // manchas grandes claras e escuras
  for (let i = 0; i < 40; i += 1) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = cel * (0.8 + rnd() * 1.6);
    const gg = c.createRadialGradient(x, y, 0, x, y, r);

    gg.addColorStop(0, rnd() > 0.5 ? tema.manchas[0] : tema.manchas[1]);
    gg.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = gg;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // dunas de areia em ondas suaves
  if (tema.dunas) {
    for (let i = 0; i < 9; i += 1) {
      const y = rnd() * H;

      c.strokeStyle = i % 2 ? "rgba(255,240,190,0.22)" : "rgba(120,70,20,0.16)";
      c.lineWidth = cel * 0.12;
      c.beginPath();
      c.moveTo(0, y);

      for (let x = 0; x <= W; x += cel * 0.5) c.lineTo(x, y + Math.sin(x / (cel * 1.4) + i) * cel * 0.25);

      c.stroke();
    }
  }

  // placas de gelo
  if (tema.gelo) {
    for (let i = 0; i < 12; i += 1) {
      const x = rnd() * W;
      const y = rnd() * H;
      const g = c.createRadialGradient(x, y, 0, x, y, cel * 0.8);

      g.addColorStop(0, "rgba(150,210,255,0.35)");
      g.addColorStop(1, "rgba(150,210,255,0)");
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(x, y, cel * 0.8, cel * 0.4, rnd() * 3, 0, Math.PI * 2);
      c.fill();
    }
  }

  // piso de chapas metálicas
  if (tema.placas) {
    c.strokeStyle = "rgba(0,0,0,0.35)";
    c.lineWidth = 1;

    for (let x = 0; x <= W; x += cel / 2) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, H);
      c.stroke();
    }

    for (let y = 0; y <= H; y += cel / 2) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(W, y);
      c.stroke();
    }

    c.strokeStyle = "rgba(160,190,230,0.08)";

    for (let x = 1; x <= W; x += cel / 2) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, H);
      c.stroke();
    }

    for (let i = 0; i < 160; i += 1) defesaCirculo(c, Math.round(rnd() * (W / (cel / 2))) * (cel / 2) + 3, Math.round(rnd() * (H / (cel / 2))) * (cel / 2) + 3, 1.2, "rgba(190,205,230,0.25)");
  }

  // rachaduras de lava brilhando
  if (tema.rachaduras) {
    for (let i = 0; i < 26; i += 1) {
      let x = rnd() * W;
      let y = rnd() * H;

      c.strokeStyle = "rgba(255,110,30,0.55)";
      c.lineWidth = 1.5 + rnd() * 1.5;
      c.lineJoin = "round";
      c.beginPath();
      c.moveTo(x, y);

      for (let k = 0; k < 5; k += 1) {
        x += (rnd() - 0.5) * cel * 0.7;
        y += (rnd() - 0.3) * cel * 0.6;
        c.lineTo(x, y);
      }

      c.stroke();
      c.strokeStyle = "rgba(255,230,120,0.5)";
      c.lineWidth = 0.7;
      c.stroke();
    }
  }

  // detalhes do chão
  const folhas = Math.round((W * H) / 70);

  for (let i = 0; i < folhas; i += 1) {
    const x = rnd() * W;
    const y = rnd() * H;
    const tom = rnd();

    c.strokeStyle = tom < 0.4 ? tema.folhas[0] : tom < 0.8 ? tema.folhas[1] : tema.folhas[2];
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (rnd() - 0.5) * 3, y - 2 - rnd() * 4);
    c.stroke();
  }

  // bases de construção: plataformas em relevo
  for (let y = 0; y < j.linhas; y += 1) {
    for (let x = 0; x < j.colunas; x += 1) {
      if (j.celulasCaminho.has(`${x},${y}`)) continue;

      const cx = (x + 0.5) * cel;
      const cy = (y + 0.5) * cel;
      const r = cel * 0.43;
      const sombra = c.createRadialGradient(cx + 2, cy + 3, r * 0.6, cx + 2, cy + 3, r * 1.15);

      sombra.addColorStop(0, "rgba(0,0,0,0.4)");
      sombra.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = sombra;
      c.beginPath();
      c.arc(cx + 2, cy + 3, r * 1.15, 0, Math.PI * 2);
      c.fill();

      const pedra = c.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);

      pedra.addColorStop(0, tema.pedra[0]);
      pedra.addColorStop(0.7, tema.pedra[1]);
      pedra.addColorStop(1, tema.pedra[2]);
      c.fillStyle = pedra;
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "rgba(255,255,255,0.18)";
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(cx, cy, r - 1, Math.PI * 0.95, Math.PI * 1.7);
      c.stroke();
      c.strokeStyle = "rgba(0,0,0,0.4)";
      c.beginPath();
      c.arc(cx, cy, r - 1, Math.PI * -0.05, Math.PI * 0.7);
      c.stroke();

      for (let k = 0; k < 6; k += 1) {
        const a = rnd() * Math.PI * 2;
        const d = rnd() * r * 0.8;

        c.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.18)";
        c.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.5, 1.5);
      }
    }
  }

  // caminho
  const { segs } = j.caminho;
  const traco = (largura, cor) => {
    c.strokeStyle = cor;
    c.lineWidth = largura;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.beginPath();

    segs.forEach((sg, i) => {
      if (i === 0) c.moveTo(sg.x0 * cel, sg.y0 * cel);

      c.lineTo(sg.x1 * cel, sg.y1 * cel);
    });

    c.stroke();
  };

  if (tema.brilhoCaminho) traco(cel * 1.35, "rgba(255,90,20,0.2)");

  traco(cel * 1.12, "rgba(0,0,0,0.3)");
  traco(cel * 1.02, tema.caminho[0]);
  traco(cel * 0.94, tema.caminho[1]);
  traco(cel * 0.78, tema.caminho[2]);
  traco(cel * 0.5, tema.caminho[3]);

  // trilhas e cascalho
  for (const desvio of [-0.2, 0.2]) {
    c.strokeStyle = tema.trilha;
    c.lineWidth = Math.max(1.5, cel * 0.07);
    c.beginPath();

    segs.forEach((sg, i) => {
      const nx = -Math.sin(sg.ang) * desvio * cel;
      const ny = Math.cos(sg.ang) * desvio * cel;

      if (i === 0) c.moveTo(sg.x0 * cel + nx, sg.y0 * cel + ny);

      c.lineTo(sg.x1 * cel + nx, sg.y1 * cel + ny);
    });

    c.stroke();
  }

  for (const sg of segs) {
    const n = Math.round(sg.comp * cel * 0.9);

    for (let i = 0; i < n; i += 1) {
      const f = rnd();
      const off = (rnd() - 0.5) * cel * 0.9;
      const px = (sg.x0 + (sg.x1 - sg.x0) * f) * cel - Math.sin(sg.ang) * off;
      const py = (sg.y0 + (sg.y1 - sg.y0) * f) * cel + Math.cos(sg.ang) * off;

      c.fillStyle = rnd() > 0.5 ? tema.cascalho[0] : tema.cascalho[1];
      c.fillRect(px, py, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
    }
  }

  // enfeites nos cantos que não encostam no caminho
  for (let y = 1; y < j.linhas; y += 1) {
    for (let x = 1; x < j.colunas; x += 1) {
      const ocupado = [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]].some(([a, b]) => j.celulasCaminho.has(`${a},${b}`));

      if (ocupado || rnd() > 0.35) continue;

      defesaPintarEnfeite(c, tema, x * cel, y * cel, cel, rnd);
    }
  }

  // vinheta e luz do ambiente
  const vinheta = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);

  vinheta.addColorStop(0, "rgba(0,0,0,0)");
  vinheta.addColorStop(1, tema.vinheta);
  c.fillStyle = vinheta;
  c.fillRect(0, 0, W, H);

  const luz = c.createLinearGradient(0, 0, W, H);

  luz.addColorStop(0, tema.luz);
  luz.addColorStop(0.5, "rgba(255,255,255,0)");
  luz.addColorStop(1, "rgba(0,0,30,0.12)");
  c.fillStyle = luz;
  c.fillRect(0, 0, W, H);
}

// Clima animado do ambiente (neve, poeira, brasas, faíscas), calculado só pelo relógio
function defesaDesenharClima(ctx) {
  const j = defesaJogo;
  const clima = defesaTemaAtual().clima;

  if (clima === "nada") return;

  const { cel, ox, oy } = j.tam;
  const W = cel * j.colunas;
  const H = cel * j.linhas * DEFESA_VISTA.inclinacao;
  const t = j.relogioVisual || 0;
  const frac = (v) => v - Math.floor(v);

  for (let i = 0; i < 70; i += 1) {
    const a = frac(Math.sin(i * 12.9898) * 43758.5453);
    const b = frac(Math.sin(i * 78.233) * 12345.6789);
    const z = frac(Math.sin(i * 39.346) * 9876.5432);

    if (clima === "neve") {
      const x = frac(a + Math.sin(t * 0.7 + i) * 0.02) * W;
      const y = frac(b + (t * (0.05 + z * 0.06))) * H;

      ctx.fillStyle = `rgba(255,255,255,${0.45 + z * 0.4})`;
      ctx.beginPath();
      ctx.arc(ox + x, oy + y, 1 + z * 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (clima === "brasa") {
      const x = frac(a + Math.sin(t * 0.9 + i) * 0.03) * W;
      const y = (1 - frac(b + t * (0.05 + z * 0.07))) * H;

      defesaBrilho(ctx, ox + x, oy + y, 3 + z * 4, defesaTemaAtual().corClima || "#ff8a2a", 0.7 * (0.4 + z * 0.6));
    } else if (clima === "poeira") {
      const x = frac(a + t * (0.03 + z * 0.04)) * W;
      const y = frac(b + Math.sin(t * 0.5 + i) * 0.03) * H;

      ctx.fillStyle = `rgba(255,225,170,${0.12 + z * 0.14})`;
      ctx.beginPath();
      ctx.arc(ox + x, oy + y, 1 + z * 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (clima === "estrelas") {
      const piscar = 0.4 + 0.6 * Math.sin(t * (1 + z * 2.5) + i);

      ctx.fillStyle = `rgba(235,235,255,${Math.max(0, 0.65 * piscar)})`;
      ctx.beginPath();
      ctx.arc(ox + a * W, oy + b * H, 0.8 + z * 1.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (i < 30) {
      const piscar = 0.5 + 0.5 * Math.sin(t * (1.5 + z * 3) + i);

      defesaBrilho(ctx, ox + a * W, oy + b * H, 4 + z * 3, z > 0.5 ? "#38d9ff" : "#ff3fa4", 0.5 * piscar);
    }
  }
}

let defesaFundoCache = { chave: "", tela: null };

function defesaFundo() {
  const j = defesaJogo;
  const { cel, dpr } = j.tam;
  const chave = `${cel}|${j.colunas}|${j.linhas}|${dpr}|${j.fase}`;

  if (defesaFundoCache.chave === chave) return defesaFundoCache.tela;

  let tela = null;

  try {
    tela = document.createElement("canvas");
    tela.width = Math.round(cel * j.colunas * dpr);
    tela.height = Math.round(cel * j.linhas * dpr);

    const c = tela.getContext("2d");

    if (!c) {
      tela = null;
    } else {
      c.scale(dpr, dpr);
      defesaPintarFundo(c, cel, j);
    }
  } catch (erro) {
    tela = null;
  }

  defesaFundoCache = { chave, tela };

  return tela;
}

// Rotação atual do desenho (para a luz vir sempre do canto superior esquerdo, mesmo em peças giradas)
let defesaRotacao = 0;

function defesaMisturar(hex, alvo, f) {
  const lerHex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const c = lerHex(hex);
  const d = lerHex(alvo);
  const m = c.map((v, i) => Math.round(v + (d[i] - v) * f));

  return `rgb(${m[0]},${m[1]},${m[2]})`;
}

function defesaRgba(hex, alfa) {
  return `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${alfa})`;
}

// Esfera metálica: brilho no canto da luz e sombra do lado oposto
function defesaGradienteEsfera(ctx, x, y, r, cor) {
  const c = Math.cos(defesaRotacao);
  const sn = Math.sin(defesaRotacao);
  const ox = -0.35 * r;
  const oy = -0.4 * r;
  const lx = ox * c + oy * sn;
  const ly = -ox * sn + oy * c;
  const g = ctx.createRadialGradient(x + lx, y + ly, r * 0.08, x, y, r);

  g.addColorStop(0, defesaMisturar(cor, "#ffffff", 0.5));
  g.addColorStop(0.5, cor);
  g.addColorStop(1, defesaMisturar(cor, "#000000", 0.5));

  return g;
}

function defesaCirculo(ctx, x, y, r, cor, contorno = null, largura = 1) {
  const raio = Math.max(0.1, r);
  const sombreavel = raio > 2.5 && typeof cor === "string" && /^#[0-9a-f]{6}$/i.test(cor);

  ctx.fillStyle = sombreavel ? defesaGradienteEsfera(ctx, x, y, raio, cor) : cor;
  ctx.beginPath();
  ctx.arc(x, y, raio, 0, Math.PI * 2);
  ctx.fill();

  if (contorno) {
    ctx.strokeStyle = contorno;
    ctx.lineWidth = largura;
    ctx.stroke();
  }
}

// Brilho suave aditivo (olhos, tiros, clarões)
function defesaBrilho(ctx, x, y, r, hex, alfa = 0.8) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);

  g.addColorStop(0, defesaRgba(hex, alfa));
  g.addColorStop(1, defesaRgba(hex, 0));

  const antes = ctx.globalCompositeOperation;

  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = antes || "source-over";
}

function defesaOlho(ctx, x, y, r, cor) {
  const hex = /^#[0-9a-f]{6}$/i.test(cor) ? cor : "#ff2e63";

  defesaBrilho(ctx, x, y, r * 3, hex, 0.55);
  defesaCirculo(ctx, x, y, r, cor);
  defesaCirculo(ctx, x - r * 0.3, y - r * 0.3, r * 0.3, "#ffffff");
}

function defesaSombraSuave(ctx, x, y, r, alfa) {
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);

  g.addColorStop(0, `rgba(0,0,0,${alfa})`);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// Tubo metálico: contorno escuro, cor e um fio de luz por cima
function defesaLinha(ctx, x0, y0, x1, y1, largura, cor) {
  ctx.lineCap = "round";

  if (largura >= 3 && typeof cor === "string" && /^#[0-9a-f]{6}$/i.test(cor)) {
    ctx.strokeStyle = "rgba(5,8,16,0.85)";
    ctx.lineWidth = largura + 2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = cor;
    ctx.lineWidth = largura;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = defesaMisturar(cor, "#ffffff", 0.55);
    ctx.lineWidth = Math.max(1, largura * 0.22);
    ctx.beginPath();
    ctx.moveTo(x0, y0 - largura * 0.22);
    ctx.lineTo(x1, y1 - largura * 0.22);
    ctx.stroke();
  } else {
    ctx.strokeStyle = cor;
    ctx.lineWidth = largura;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  ctx.lineCap = "butt";
}
// ----- HUD em HTML -----

function defesaDefinirTexto(id, texto) {
  const cache = defesaJogo.cacheHud;

  if (cache[id] === texto) return;

  cache[id] = texto;

  const el = document.getElementById(id);

  if (el) el.textContent = texto;
}

function defesaNomeDaTorre(tipo) {
  const nomes = {
    atiradora: traduzir("defesa.torreAtiradora"),
    metralhadora: traduzir("defesa.torreMetralhadora"),
    canhao: traduzir("defesa.torreCanhao"),
    gelo: traduzir("defesa.torreGelo"),
    sniper: traduzir("defesa.torreSniper"),
    laser: traduzir("defesa.torreLaser"),
    tesla: traduzir("defesa.torreTesla"),
    chama: traduzir("defesa.torreChama"),
    apoio: traduzir("defesa.torreApoio"),
  };

  return nomes[tipo] || tipo;
}

function defesaAtualizarHud() {
  const j = defesaJogo;

  defesaDefinirTexto("defesaEnergia", String(j.energia));
  defesaDefinirTexto("defesaSucata", String(Math.floor(j.sucata)));
  defesaDefinirTexto("defesaOnda", `${j.onda}/${j.objetivo}`);
  defesaDefinirTexto("defesaVelBtn", `x${j.velocidade}`);
  defesaDefinirTexto(
    "defesaOndaBtn",
    j.auto ? traduzir("defesa.auto", { n: j.onda }) : j.ondaAtiva ? traduzir("defesa.emAndamento") : traduzir("defesa.iniciarOnda", { n: j.onda + 1 }),
  );

  const ondaBtn = document.getElementById("defesaOndaBtn");

  if (ondaBtn) {
    ondaBtn.classList.toggle("em-curso", j.ondaAtiva && !j.auto);
    ondaBtn.classList.toggle("auto", j.auto);
  }

  document.querySelectorAll("[data-torre]").forEach((botao) => {
    const tipo = botao.getAttribute("data-torre");
    const dados = DEFESA_TORRES[tipo];

    if (!dados) return;

    botao.classList.toggle("selecionada", j.compra === tipo);
    botao.classList.toggle("sem-sucata", j.sucata < dados.custo);
  });

  const aviso = document.getElementById("defesaAviso");

  if (aviso) {
    aviso.classList.toggle("hidden", !(j.avisoTempo > 0 && j.aviso));
    defesaDefinirTexto("defesaAviso", j.aviso);
  }

  defesaAtualizarSelecao();
}

function defesaAtualizarSelecao() {
  const j = defesaJogo;
  const caixa = document.getElementById("defesaSelecao");
  const t = j.selecionada;

  if (!caixa) return;

  caixa.classList.toggle("hidden", !t);

  if (!t) return;

  // A barra flutua sobre o mapa, no lado oposto ao da torre (para nunca escondê-la)
  caixa.classList.toggle("em-cima", t.y >= j.linhas / 2);

  defesaDefinirTexto("defesaSelNome", `${defesaNomeDaTorre(t.tipo)} · ${traduzir("defesa.nivel", { n: t.nivel })}`);

  const custo = defesaCustoDeMelhoria(t.tipo, t.nivel);
  const melhorar = document.getElementById("defesaMelhorarBtn");
  const escolhendo = t.nivel === DEFESA_NIVEL_MAX - 1;   // nível 2: a melhoria é escolher o ramo

  defesaDefinirTexto("defesaMelhorarBtn", t.nivel >= DEFESA_NIVEL_MAX ? traduzir("defesa.nivelMax") : traduzir("defesa.melhorar", { custo }));

  if (melhorar) {
    melhorar.classList.toggle("hidden", escolhendo);
    melhorar.disabled = t.nivel >= DEFESA_NIVEL_MAX;
    melhorar.classList.toggle("sem-sucata", t.nivel < DEFESA_NIVEL_MAX && j.sucata < custo);
  }

  for (const ramo of ["a", "b"]) {
    const botao = document.getElementById(ramo === "a" ? "defesaRamoABtn" : "defesaRamoBBtn");

    if (!botao) continue;

    botao.classList.toggle("hidden", !escolhendo);
    botao.classList.toggle("sem-sucata", escolhendo && j.sucata < custo);

    if (escolhendo) defesaDefinirTexto(botao.id, traduzir("defesa.ramoBtn", { letra: ramo.toUpperCase(), nome: defesaTextoRamo(t.tipo, ramo).nome, custo }));
  }

  defesaDefinirTexto("defesaSelStats", `${defesaEstatisticas(t)}  ${traduzir("defesa.statsIntegridade", { v: Math.ceil(t.vida), m: t.vidaMax })}`);
  defesaDefinirTexto("defesaSelHab", defesaDescricaoDaTorre(t));

  const foco = document.getElementById("defesaFocoBtn");

  defesaDefinirTexto("defesaFocoBtn", !t.focoComprado ? traduzir("defesa.foco", { custo: DEFESA.focoCusto }) : t.foco ? traduzir("defesa.focoLigado") : traduzir("defesa.focoDesligado"));

  if (foco) {
    foco.classList.toggle("ativo", Boolean(t.foco));
    foco.classList.toggle("sem-sucata", !t.focoComprado && j.sucata < DEFESA.focoCusto);
  }

  defesaDefinirTexto("defesaVenderBtn", traduzir("defesa.vender", { valor: Math.floor(t.investido * DEFESA.venda) }));
}

function defesaPreencherLoja() {
  document.querySelectorAll("[data-torre]").forEach((botao) => {
    const dados = DEFESA_TORRES[botao.getAttribute("data-torre")];
    const achar = (seletor) => (typeof botao.querySelector === "function" ? botao.querySelector(seletor) : null);
    const custo = achar(".defesa-custo");
    const pip = achar(".defesa-pip");

    if (!dados) return;

    if (custo) custo.textContent = String(dados.custo);
    if (pip && pip.style) pip.style.background = dados.cor;
  });
}

// ----- Painéis -----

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

function defesaNomeDaFase(i) {
  return [
    traduzir("defesa.faseCampo"),
    traduzir("defesa.faseDeserto"),
    traduzir("defesa.faseNeve"),
    traduzir("defesa.faseVulcao"),
    traduzir("defesa.faseFabrica"),
  ][i];
}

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

function defesaPausar() {
  if (defesaJogo.estado !== "jogando") return;

  defesaJogo.estado = "pausado";
  defesaMostrarPainel("pausa");
}

function defesaRetomar() {
  if (defesaJogo.estado !== "pausado") return;

  defesaJogo.estado = "jogando";
  defesaJogo.ultimoTempo = 0;
  defesaMostrarPainel("nenhum");
}

// ----- Laço -----

function defesaQuadro(agora) {
  const j = defesaJogo;

  j.quadroPedido = 0;

  if (!defesaTelaAberta() || j.estado === "parado") return;

  const real = j.ultimoTempo ? Math.min(0.1, (agora - j.ultimoTempo) / 1000) : 0;

  j.ultimoTempo = agora;
  j.relogioVisual = (j.relogioVisual || 0) + real;

  if (j.estado === "jogando") {
    const total = real * j.velocidade;
    const passos = Math.max(1, Math.ceil(total / 0.04));

    for (let i = 0; i < passos && j.estado === "jogando"; i += 1) defesaPasso(total / passos);
  }

  if (j.avisoTempo > 0) j.avisoTempo -= real;

  defesaDesenhar();
  defesaAtualizarHud();
  defesaIniciarLaco();
}

function defesaIniciarLaco() {
  if (defesaJogo.quadroPedido || typeof requestAnimationFrame !== "function") return;

  defesaJogo.quadroPedido = requestAnimationFrame(defesaQuadro);
}

function defesaToqueNaCelula(col, linha) {
  const j = defesaJogo;

  if (j.estado !== "jogando") return;

  const torre = defesaTorreEm(col, linha);

  if (torre) {
    j.selecionada = j.selecionada === torre ? null : torre;
    j.compra = null;
    return;
  }

  if (j.compra) {
    defesaColocar(col, linha, j.compra);
    return;
  }

  j.selecionada = null;
}

function defesaEscolherTorre(tipo) {
  const j = defesaJogo;

  if (j.estado !== "jogando" || !DEFESA_TORRES[tipo]) return;

  j.compra = j.compra === tipo ? null : tipo;
  j.selecionada = null;
  defesaSom("escolher");
}

// Teclado: U melhora; no nível 2 é preciso escolher o ramo com J (A) ou K (B)
function defesaMelhorarPorTecla(torre, ramo, simples) {
  if (!torre) return;

  const escolhendo = torre.nivel === DEFESA_NIVEL_MAX - 1;

  if (simples && escolhendo) {
    defesaAvisar(traduzir("defesa.escolhaRamo"));
    defesaSom("semSucata");

    return;
  }

  if (!simples && !escolhendo) return;

  defesaMelhorar(torre, ramo);
}

// Modo automático: as ondas se encadeiam sem parar até o jogador tocar no botão de novo
function defesaLigarAuto() {
  const j = defesaJogo;

  if (j.estado !== "jogando") return false;

  j.auto = true;
  defesaSom("autoLigado");
  defesaIniciarOnda();

  return true;
}

function defesaDesligarAuto() {
  if (defesaJogo.auto) defesaSom("autoDesligado");

  defesaJogo.auto = false;
}

// Toque simples no botão: inicia a onda, ou desliga o automático se estiver ligado
function defesaToqueNoBotaoDeOnda() {
  if (defesaJogo.auto) defesaDesligarAuto();
  else defesaIniciarOnda();
}

// Letreiro LED com seta para cima, enquanto o botão da onda está pressionado: ensina o arrasto
function defesaMostrarDicaAuto(mostrar) {
  const dica = document.getElementById("defesaDicaAuto");
  const botao = document.getElementById("defesaOndaBtn");

  if (!dica) return;

  if (mostrar) dica.classList.remove("hidden");

  if (mostrar && botao && typeof botao.getBoundingClientRect === "function" && dica.style) {
    const caixa = botao.getBoundingClientRect();

    // sem esconder o letreiro nas bordas da tela: centraliza no botão e encosta nas laterais se preciso
    const metade = (dica.offsetWidth || 130) / 2 + 8;
    const largura = Number(window.innerWidth) || 0;
    let centro = caixa.left + caixa.width / 2;

    if (largura > metade * 2) centro = Math.max(metade, Math.min(largura - metade, centro));

    dica.style.left = `${centro}px`;
    dica.style.bottom = `${(Number(window.innerHeight) || 0) - caixa.top + 10}px`;
  }

  dica.classList.toggle("hidden", !mostrar);
}

function defesaAlternarVelocidade() {
  const j = defesaJogo;
  const i = DEFESA.velocidades.indexOf(j.velocidade);

  j.velocidade = DEFESA.velocidades[(i + 1) % DEFESA.velocidades.length];
  defesaSom("velocidade");
}

function defesaTecla(evento) {
  if (!defesaTelaAberta()) return;

  const tecla = evento.key;
  const j = defesaJogo;

  if (tecla === "Escape" || tecla === "p" || tecla === "P") {
    if (j.estado === "jogando") defesaPausar();
    else if (j.estado === "pausado") defesaRetomar();

    return;
  }

  if (j.estado !== "jogando") return;

  const tipo = DEFESA_ORDEM_TORRES.find((t) => DEFESA_TORRES[t].tecla === tecla);

  if (tipo) defesaEscolherTorre(tipo);
  else if (tecla === " " || tecla === "Enter") defesaIniciarOnda();
  else if (tecla === "u" || tecla === "U") defesaMelhorarPorTecla(j.selecionada, "a", true);
  else if (tecla === "j" || tecla === "J") defesaMelhorarPorTecla(j.selecionada, "a", false);
  else if (tecla === "k" || tecla === "K") defesaMelhorarPorTecla(j.selecionada, "b", false);
  else if (tecla === "g" || tecla === "G") defesaFoco(j.selecionada);
  else if (tecla === "Delete" || tecla === "Backspace") defesaVender(j.selecionada);
  else if (tecla === "f" || tecla === "F") defesaAlternarVelocidade();
  else if (tecla === "a" || tecla === "A") (j.auto ? defesaDesligarAuto() : defesaLigarAuto());
  else return;

  if (evento.preventDefault) evento.preventDefault();
}

function defesaLigarEntrada() {
  const j = defesaJogo;

  if (j.entradaLigada) return;

  j.entradaLigada = true;

  const canvas = document.getElementById("defesaCanvas");

  if (canvas) {
    canvas.addEventListener("pointerdown", (evento) => {
      const c = defesaCelulaDoPonteiro(evento);

      j.hover = c;

      if (c) defesaToqueNaCelula(c.col, c.linha);
    });

    canvas.addEventListener("pointermove", (evento) => {
      if (evento.pointerType === "touch") return;

      j.hover = defesaCelulaDoPonteiro(evento);
    });

    canvas.addEventListener("pointerleave", () => {
      j.hover = null;
    });
  }

  document.addEventListener("keydown", defesaTecla);
}

// ----- Abrir, fechar, iniciar -----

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

function fecharDefesa() {
  const tela = document.getElementById("defesaScreen");

  defesaJogo.estado = "parado";

  if (defesaJogo.quadroPedido && typeof cancelAnimationFrame === "function") cancelAnimationFrame(defesaJogo.quadroPedido);

  defesaJogo.quadroPedido = 0;

  if (tela) tela.classList.add("hidden");
}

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
