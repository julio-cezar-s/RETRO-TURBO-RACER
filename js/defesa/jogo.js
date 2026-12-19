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
  j.energia = DEFESA.energiaInicial;
  j.sucata = cfg.sucata;
  j.onda = 0;
  j.ondaAtiva = false;
  j.auto = false;
  j.fila = [];
  j.tempoOnda = 0;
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

  const torre = { tipo, col, linha, x: col + 0.5, y: linha + 0.5, nivel: 1, recarga: 0.2, ang: -Math.PI / 2, investido: dados.custo, focoComprado: false, foco: false };

  j.sucata -= dados.custo;
  j.torres.push(torre);
  defesaSom("construir");

  return true;
}

function defesaMelhorar(torre) {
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

  if (j.selecionada === torre) j.selecionada = null;

  defesaSom("vender");

  return true;
}

function defesaIniciarOnda() {
  const j = defesaJogo;

  if (j.ondaAtiva || j.estado !== "jogando") return false;

  j.onda += 1;
  j.fila = defesaMontarOnda(j.onda);
  j.tempoOnda = 0;
  j.ondaAtiva = true;
  defesaSom("ondaInicia");
  if (j.onda % 5 === 0) defesaSom("chefeAlerta");

  return true;
}

function defesaCriarRobo(tipo) {
  const j = defesaJogo;
  const modelo = DEFESA_ROBOS[tipo];
  const vida = Math.round(modelo.vida * defesaVidaDaOnda(j.onda) * j.vidaFase);
  const p = defesaPontoNoCaminho(j.caminho, 0);

  j.robos.push({
    tipo, d: 0, x: p.x, y: p.y, ang: p.ang, vida, vidaMax: vida, vel: modelo.vel,
    lentoTempo: 0, lentoFator: 1, morto: false, fase: Math.random() * 6,
  });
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

  robo.vida -= dano;

  if (robo.vida <= 0) {
    robo.morto = true;
    j.sucata += DEFESA_ROBOS[robo.tipo].premio;
    j.abates += 1;
    defesaEfeito(robo.x, robo.y, DEFESA_ROBOS[robo.tipo].cor, 10, 2.2);
    j.particulas.push({ x: robo.x, y: robo.y, vx: 0, vy: 0, vida: 0.45, total: 0.45, cor: "#ffd9a0", anel: 0.9 });
    defesaSom(robo.tipo === "chefe" ? "explosaoGrande" : "explosao");
  }
}

// O alvo é o robô mais adiantado no caminho (o mais perigoso) dentro do alcance
function defesaEscolherAlvo(torre, alcance) {
  let melhor = null;
  let melhorGrande = null;

  for (const r of defesaJogo.robos) {
    if (r.morto) continue;
    if (Math.hypot(r.x - torre.x, r.y - torre.y) > alcance) continue;
    if (!melhor || r.d > melhor.d) melhor = r;
    if (torre.foco && DEFESA_ROBOS[r.tipo].grande && (!melhorGrande || r.d > melhorGrande.d)) melhorGrande = r;
  }

  return melhorGrande || melhor;
}

function defesaDisparar(torre, alvo, atr) {
  const dados = DEFESA_TORRES[torre.tipo];

  torre.ang = Math.atan2(alvo.y - torre.y, alvo.x - torre.x);
  torre.coice = 0.12;
  defesaJogo.tiros.push({
    x: torre.x + Math.cos(torre.ang) * 0.35,
    y: torre.y + Math.sin(torre.ang) * 0.35,
    alvo, alvoX: alvo.x, alvoY: alvo.y,
    vel: dados.vel, dano: atr.dano, raio: atr.raio, lento: atr.lento, lentoTempo: atr.lentoTempo,
    cor: dados.cor, tipo: torre.tipo,
  });

  defesaSom(torre.tipo);
}

function defesaAcertar(tiro) {
  const j = defesaJogo;

  if (tiro.raio > 0) {
    for (const r of j.robos) {
      if (!r.morto && Math.hypot(r.x - tiro.x, r.y - tiro.y) <= tiro.raio) defesaDanificar(r, tiro.dano);
    }

    defesaEfeito(tiro.x, tiro.y, tiro.cor, 14, 3);
    j.particulas.push({ x: tiro.x, y: tiro.y, vx: 0, vy: 0, vida: 0.4, total: 0.4, cor: tiro.cor, anel: tiro.raio });
    defesaSom("explosao");
    return;
  }

  if (tiro.alvo && !tiro.alvo.morto) {
    defesaDanificar(tiro.alvo, tiro.dano);

    if (tiro.lento > 0) {
      tiro.alvo.lentoFator = tiro.lento;
      tiro.alvo.lentoTempo = tiro.lentoTempo;
    }
  }

  defesaEfeito(tiro.x, tiro.y, tiro.cor, 3, 1.2);
  defesaSom("impacto");
}

function defesaPasso(dt) {
  const j = defesaJogo;

  j.relogio += dt;

  if (j.ondaAtiva) {
    j.tempoOnda += dt;

    while (j.fila.length && j.fila[0].atraso <= j.tempoOnda) defesaCriarRobo(j.fila.shift().tipo);
  }

  for (const r of j.robos) {
    if (r.morto) continue;

    const fator = r.lentoTempo > 0 ? r.lentoFator : 1;

    r.lentoTempo = Math.max(0, r.lentoTempo - dt);
    r.d += r.vel * fator * dt;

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
    const atr = defesaAtributos(t.tipo, t.nivel);

    t.recarga -= dt;
    t.coice = Math.max(0, (t.coice || 0) - dt);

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

  for (const p of j.particulas) {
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

// ----- Tamanho e desenho -----

function defesaAjustarTamanho() {
  const canvas = document.getElementById("defesaCanvas");

  if (!canvas) return;

  const j = defesaJogo;
  // supersampling: no mínimo 2x (imagem mais nítida e suave), até 3x em telas muito densas
  const dpr = Math.max(2, Math.min(3, Number(window.devicePixelRatio) || 1));
  const w = canvas.clientWidth || 640;
  const h = canvas.clientHeight || 360;
  const cel = Math.max(8, Math.floor(Math.min(w / j.colunas, h / j.linhas)));

  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  j.tam = { w, h, cel, ox: Math.floor((w - cel * j.colunas) / 2), oy: Math.floor((h - cel * j.linhas) / 2), dpr };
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
  const H = cel * j.linhas;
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

      defesaBrilho(ctx, ox + x, oy + y, 3 + z * 4, "#ff8a2a", 0.7 * (0.4 + z * 0.6));
    } else if (clima === "poeira") {
      const x = frac(a + t * (0.03 + z * 0.04)) * W;
      const y = frac(b + Math.sin(t * 0.5 + i) * 0.03) * H;

      ctx.fillStyle = `rgba(255,225,170,${0.12 + z * 0.14})`;
      ctx.beginPath();
      ctx.arc(ox + x, oy + y, 1 + z * 2.5, 0, Math.PI * 2);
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

function defesaDesenharCenario(ctx) {
  const j = defesaJogo;
  const { cel, ox, oy } = j.tam;
  const { segs } = j.caminho;
  const fundo = defesaFundo();

  if (fundo) {
    ctx.drawImage(fundo, ox, oy, cel * j.colunas, cel * j.linhas);
  } else {
    ctx.fillStyle = "#183324";
    ctx.fillRect(ox, oy, cel * j.colunas, cel * j.linhas);
  }

  // Base: cúpula de energia com brilho pulsante
  const fim = segs[segs.length - 1];
  const bx = ox + fim.x1 * cel;
  const by = oy + fim.y1 * cel;
  const pulso = 0.5 + 0.5 * Math.sin(j.relogio * 3);

  defesaSombraSuave(ctx, bx + 3, by + 4, cel * 0.6, 0.5);
  defesaCirculo(ctx, bx, by, cel * 0.42, "#2a3350", "#9fb4d8", Math.max(2, cel * 0.05));
  defesaCirculo(ctx, bx, by, cel * 0.3, "#0e1424", "#37f2ff", Math.max(1.5, cel * 0.04));
  defesaBrilho(ctx, bx, by, cel * (0.75 + pulso * 0.1), "#37f2ff", 0.35 + pulso * 0.25);
  defesaCirculo(ctx, bx, by, cel * 0.16, "#37f2ff");

  // Entrada: seta vermelha onde os robôs surgem
  const ini = segs[0];
  const sx = ox + (ini.x0 + Math.cos(ini.ang) * 1.5) * cel;
  const sy = oy + (ini.y0 + Math.sin(ini.ang) * 1.5) * cel;
  const ang = ini.ang;

  ctx.fillStyle = `rgba(255,84,112,${0.5 + pulso * 0.3})`;
  ctx.beginPath();
  ctx.moveTo(sx + Math.cos(ang) * cel * 0.3, sy + Math.sin(ang) * cel * 0.3);
  ctx.lineTo(sx + Math.cos(ang + 2.4) * cel * 0.3, sy + Math.sin(ang + 2.4) * cel * 0.3);
  ctx.lineTo(sx + Math.cos(ang - 2.4) * cel * 0.3, sy + Math.sin(ang - 2.4) * cel * 0.3);
  ctx.closePath();
  ctx.fill();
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

// Cano arredondado a partir do centro, na direção atual (já rotacionada)
function defesaCano(ctx, desloc, comp, largura, cor, recuo) {
  defesaLinha(ctx, -recuo, desloc, comp - recuo, desloc, largura, cor);
}

// A torre muda de aparência a cada nível: 1 simples, 2 blindada com cano reforçado, 3 dourada com brilho
function defesaDesenharTorre(ctx, t, x, y, cel, alpha = 1) {
  const dados = DEFESA_TORRES[t.tipo];
  const n = t.nivel || 1;
  const tempo = defesaJogo.relogio;
  const recuo = (t.coice || 0) * cel * 0.6;
  const cor = dados.cor;
  const ouro = "#ffd23f";

  ctx.globalAlpha = alpha;

  // sombra e aura do nível 3
  defesaSombraSuave(ctx, x + cel * 0.06, y + cel * 0.1, cel * 0.5, 0.55);

  if (n >= 3) {
    defesaCirculo(ctx, x, y, cel * (0.5 + 0.03 * Math.sin(tempo * 4)), "rgba(255,210,63,0.16)");
  }

  // base redonda
  defesaCirculo(ctx, x, y, cel * 0.38, n >= 3 ? "#2a2540" : "#1a2238", n >= 3 ? ouro : cor, Math.max(1.5, cel * 0.05));

  if (n >= 2) {
    // anel de blindagem com parafusos
    defesaCirculo(ctx, x, y, cel * 0.3, "rgba(255,255,255,0.06)", n >= 3 ? ouro : "#9fb4d8", 1.5);

    const parafusos = n >= 3 ? 8 : 4;

    for (let i = 0; i < parafusos; i += 1) {
      const a = (i / parafusos) * Math.PI * 2 + Math.PI / 4;

      defesaCirculo(ctx, x + Math.cos(a) * cel * 0.34, y + Math.sin(a) * cel * 0.34, cel * 0.035, n >= 3 ? ouro : "#cfd8ee");
    }
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t.ang);
  defesaRotacao = t.ang;

  if (t.tipo === "atiradora") {
    const larg = cel * (0.1 + 0.02 * n);

    defesaCano(ctx, 0, cel * (0.34 + 0.05 * n), larg, cor, recuo);

    if (n >= 2) {
      defesaCano(ctx, -cel * 0.12, cel * 0.26, larg * 0.6, "#cfd8ee", recuo);
      defesaCano(ctx, cel * 0.12, cel * 0.26, larg * 0.6, "#cfd8ee", recuo);
    }

    if (n >= 3) defesaCirculo(ctx, cel * 0.42 - recuo, 0, cel * 0.07, ouro);
    defesaCirculo(ctx, 0, 0, cel * 0.15, "#0b1020", cor, 1.5);
  } else if (t.tipo === "metralhadora") {
    const canos = n + 1;

    for (let i = 0; i < canos; i += 1) defesaCano(ctx, (i - (canos - 1) / 2) * cel * 0.1, cel * 0.34, cel * 0.06, i % 2 ? "#cfd8ee" : cor, recuo);

    defesaCirculo(ctx, -cel * 0.05, 0, cel * (0.14 + 0.02 * n), "#0b1020", cor, 1.5);

    if (n >= 2) defesaCirculo(ctx, -cel * 0.16, cel * 0.12, cel * 0.07, "#cfd8ee");
    if (n >= 3) defesaCirculo(ctx, -cel * 0.16, -cel * 0.12, cel * 0.07, ouro);
  } else if (t.tipo === "canhao") {
    defesaCano(ctx, 0, cel * (0.3 + 0.04 * n), cel * (0.2 + 0.02 * n), cor, recuo);
    defesaCirculo(ctx, cel * (0.3 + 0.04 * n) - recuo, 0, cel * 0.12, "#2a1608", "#ffb27a", 1.5);

    if (n >= 2) defesaCirculo(ctx, cel * 0.1 - recuo, 0, cel * 0.13, "rgba(255,255,255,0.15)", "#cfd8ee", 2);
    if (n >= 3) {
      defesaCano(ctx, -cel * 0.2, cel * 0.2, cel * 0.1, ouro, recuo);
      defesaCano(ctx, cel * 0.2, cel * 0.2, cel * 0.1, ouro, recuo);
    }

    defesaCirculo(ctx, -cel * 0.04, 0, cel * 0.16, "#0b1020", cor, 1.5);
  } else if (t.tipo === "sniper") {
    defesaCano(ctx, 0, cel * (0.46 + 0.06 * n), cel * 0.07, cor, recuo);
    defesaCirculo(ctx, cel * 0.1, -cel * 0.1, cel * 0.06, "#0b1020", "#cfd8ee", 1.5);

    if (n >= 2) defesaLinha(ctx, cel * 0.2, 0, cel * 0.05, cel * 0.2, 2, "#cfd8ee");
    if (n >= 2) defesaLinha(ctx, cel * 0.2, 0, cel * 0.05, -cel * 0.2, 2, "#cfd8ee");

    if (n >= 3) {
      ctx.strokeStyle = "rgba(255,60,60,0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cel * 0.6, 0);
      ctx.lineTo(cel * 1.8, 0);
      ctx.stroke();
    }

    defesaCirculo(ctx, -cel * 0.04, 0, cel * 0.14, "#0b1020", cor, 1.5);
  }

  ctx.restore();
  defesaRotacao = 0;

  // clarão na boca do cano logo depois do tiro
  if (t.coice > 0 && t.tipo !== "gelo") {
    const f = Math.min(1, t.coice / 0.12);

    defesaBrilho(ctx, x + Math.cos(t.ang) * cel * 0.55, y + Math.sin(t.ang) * cel * 0.55, cel * (0.18 + 0.22 * f), "#ffe9a8", 0.9 * f);
  }

  if (t.tipo === "gelo") {
    // cristal de gelo: cresce e ganha estilhaços que giram em volta
    const h = cel * (0.2 + 0.04 * n);

    ctx.fillStyle = "#d9f6ff";
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x + h * 0.55, y);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x - h * 0.55, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = cor;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const cacos = n === 1 ? 0 : n === 2 ? 3 : 5;

    for (let i = 0; i < cacos; i += 1) {
      const a = tempo * (n >= 3 ? 1.6 : 0.8) + (i / cacos) * Math.PI * 2;

      defesaCirculo(ctx, x + Math.cos(a) * cel * 0.3, y + Math.sin(a) * cel * 0.3, cel * 0.05, n >= 3 ? "#ffffff" : cor);
    }
  } else {
    defesaCirculo(ctx, x, y, cel * 0.06, n >= 3 ? ouro : "#e8f0ff");
  }

  if (t.foco) {
    // mira vermelha em volta da torre: está priorizando os robôs grandes
    ctx.strokeStyle = "rgba(255,70,90,0.9)";
    ctx.lineWidth = Math.max(1.5, cel * 0.04);
    ctx.setLineDash([cel * 0.1, cel * 0.08]);
    ctx.beginPath();
    ctx.arc(x, y, cel * 0.46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    defesaCirculo(ctx, x + cel * 0.32, y - cel * 0.32, cel * 0.07, "#ff465a");
  }

  ctx.globalAlpha = 1;
}

// Perna articulada: do quadril ao pé, com o joelho dobrado para o lado
function defesaPerna(ctx, x0, y0, x1, y1, dobra, largura, cor) {
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const comp = Math.hypot(dx, dy) || 1;
  const jx = mx - (dy / comp) * dobra;
  const jy = my + (dx / comp) * dobra;

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const [w, c] of [[largura + 2, "rgba(5,8,16,0.8)"], [largura, cor], [Math.max(1, largura * 0.25), "rgba(255,255,255,0.28)"]]) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(jx, jy);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  ctx.lineCap = "butt";
  defesaCirculo(ctx, x1, y1, largura * 0.75, cor);
  defesaCirculo(ctx, x0, y0, largura * 0.8, cor);
}

function defesaDesenharRobo(ctx, r, cel, ox, oy) {
  const modelo = DEFESA_ROBOS[r.tipo];
  const t = defesaJogo.relogio;
  const x = ox + r.x * cel;
  const y = oy + r.y * cel;
  const rad = modelo.raio * cel;
  const frio = r.lentoTempo > 0;
  const cor = modelo.cor;
  const olho = frio ? "#bff0ff" : "#ff2e63";
  const passo = r.d * 3.2 + r.fase;

  // sombra no chão (mais afastada e pequena para quem voa)
  if (modelo.voa) defesaSombraSuave(ctx, x + rad * 0.5, y + rad * 1.2, rad * 0.9, 0.3);
  else defesaSombraSuave(ctx, x + rad * 0.15, y + rad * 0.25, rad * 1.5, 0.5);

  ctx.save();
  ctx.translate(x, y + (modelo.voa ? -rad * 0.5 + Math.sin(t * 5 + r.fase) * rad * 0.15 : 0));
  ctx.rotate(r.ang);
  defesaRotacao = r.ang;

  if (r.tipo === "batedor") {
    // drone: quatro hélices girando em volta de um corpo redondo
    for (const [px, py] of [[0.8, 0.8], [0.8, -0.8], [-0.8, 0.8], [-0.8, -0.8]]) {
      defesaLinha(ctx, 0, 0, px * rad, py * rad, rad * 0.14, "#2a3350");
      defesaCirculo(ctx, px * rad, py * rad, rad * 0.45, "rgba(180,210,255,0.18)");

      const a = t * 30 + px * 3 + py;

      defesaLinha(ctx, px * rad - Math.cos(a) * rad * 0.45, py * rad - Math.sin(a) * rad * 0.45, px * rad + Math.cos(a) * rad * 0.45, py * rad + Math.sin(a) * rad * 0.45, 1.5, "rgba(230,240,255,0.85)");
    }

    defesaCirculo(ctx, 0, 0, rad * 0.62, cor, "#14301f", 1.5);
    defesaOlho(ctx, rad * 0.3, 0, rad * 0.22, olho);
  } else if (r.tipo === "zangao") {
    // voador blindado: asas batendo e corpo em gota
    const bate = Math.sin(t * 22 + r.fase);

    ctx.fillStyle = "rgba(190,220,255,0.45)";
    for (const lado of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(-rad * 0.1, lado * rad * (0.95 + 0.15 * bate), rad * 0.95, rad * 0.38, lado * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.ellipse(0, 0, rad * 1.0, rad * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#3a2410";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    defesaCirculo(ctx, rad * 0.55, 0, rad * 0.3, "#2a3350");
    defesaOlho(ctx, rad * 0.62, 0, rad * 0.16, olho);
    defesaLinha(ctx, -rad * 0.9, 0, -rad * 1.3, 0, rad * 0.16, "#2a3350");
  } else if (r.tipo === "soldado") {
    // bípede: pernas alternando, tronco redondo, cabeça com visor e braço armado
    const s = Math.sin(passo);

    defesaPerna(ctx, 0, -rad * 0.35, s * rad * 0.9, -rad * 0.55, -rad * 0.3, rad * 0.2, "#2a3350");
    defesaPerna(ctx, 0, rad * 0.35, -s * rad * 0.9, rad * 0.55, rad * 0.3, rad * 0.2, "#2a3350");
    defesaLinha(ctx, rad * 0.1, rad * 0.45, rad * 0.9, rad * 0.5, rad * 0.16, "#3a4566");
    defesaLinha(ctx, rad * 0.5, rad * 0.5, rad * 1.05, rad * 0.5, rad * 0.1, "#cfd8ee");
    defesaCirculo(ctx, -rad * 0.05, 0, rad * 0.72, cor, "#4a2a0c", 1.5);
    defesaCirculo(ctx, rad * 0.1, 0, rad * 0.4, "#c97a2e");
    defesaOlho(ctx, rad * 0.32, 0, rad * 0.2, olho);
  } else if (r.tipo === "tanque") {
    // aranha pesada: quatro pernas de cada lado, corpo oval e torre
    for (let i = 0; i < 4; i += 1) {
      const fase = Math.sin(passo * 0.9 + i * 1.6);
      const px = (i - 1.5) * rad * 0.55;

      defesaPerna(ctx, px, -rad * 0.4, px + fase * rad * 0.35, -rad * 1.2, -rad * 0.35, rad * 0.14, "#4a1520");
      defesaPerna(ctx, px, rad * 0.4, px - fase * rad * 0.35, rad * 1.2, rad * 0.35, rad * 0.14, "#4a1520");
    }

    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.ellipse(0, 0, rad * 1.0, rad * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#4a1520";
    ctx.lineWidth = 2;
    ctx.stroke();
    defesaCirculo(ctx, -rad * 0.1, 0, rad * 0.42, "#7a2335", "#2a0c14", 1.5);
    defesaLinha(ctx, rad * 0.1, 0, rad * 0.95, 0, rad * 0.16, "#cfd8ee");
    defesaOlho(ctx, rad * 0.6, 0, rad * 0.14, olho);
  } else {
    // chefe: mecha com seis patas, placas de blindagem, canhões nos ombros e núcleo brilhante
    for (let i = 0; i < 3; i += 1) {
      const fase = Math.sin(passo * 0.7 + i * 2.1);
      const px = (i - 1) * rad * 0.7;

      defesaPerna(ctx, px, -rad * 0.5, px + fase * rad * 0.4, -rad * 1.3, -rad * 0.4, rad * 0.2, "#3a2060");
      defesaPerna(ctx, px, rad * 0.5, px - fase * rad * 0.4, rad * 1.3, rad * 0.4, rad * 0.2, "#3a2060");
    }

    defesaLinha(ctx, rad * 0.1, -rad * 0.6, rad * 1.2, -rad * 0.6, rad * 0.22, "#cfd8ee");
    defesaLinha(ctx, rad * 0.1, rad * 0.6, rad * 1.2, rad * 0.6, rad * 0.22, "#cfd8ee");
    defesaCirculo(ctx, 0, 0, rad * 0.95, cor, "#2a1450", 2.5);
    defesaCirculo(ctx, -rad * 0.15, 0, rad * 0.62, "#8a4ad0", "#2a1450", 2);
    defesaCirculo(ctx, -rad * 0.15, 0, rad * (0.3 + 0.05 * Math.sin(t * 6)), frio ? "#bff0ff" : "#ff5a7a");
    defesaCirculo(ctx, rad * 0.62, 0, rad * 0.2, "#1a1030");
    defesaOlho(ctx, rad * 0.66, 0, rad * 0.1, olho);
  }

  ctx.restore();
  defesaRotacao = 0;

  // robô muito ferido solta fumaça
  if (r.vida / r.vidaMax < 0.4) {
    for (let k = 0; k < 2; k += 1) {
      const f = (t * 1.3 + r.fase + k * 0.5) % 1;

      ctx.fillStyle = `rgba(60,60,70,${0.45 * (1 - f)})`;
      ctx.beginPath();
      ctx.arc(x + Math.sin(t * 6 + k) * rad * 0.4, y - rad * (0.5 + f * 1.3) + (modelo.voa ? -rad * 0.5 : 0), rad * (0.18 + f * 0.3), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (frio) {
    ctx.strokeStyle = "rgba(143,217,255,0.9)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y + (modelo.voa ? -rad * 0.5 : 0), rad * 1.25, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (r.vida < r.vidaMax) {
    const larg = Math.max(rad * 2, cel * 0.5);
    const topo = y - rad * (modelo.voa ? 2.1 : 1.6);

    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(x - larg / 2, topo, larg, 4);
    ctx.fillStyle = r.vida / r.vidaMax > 0.4 ? "#7dffb0" : "#ff5470";
    ctx.fillRect(x - larg / 2, topo, larg * Math.max(0, r.vida / r.vidaMax), 4);
  }
}

function defesaDesenhar() {
  const canvas = document.getElementById("defesaCanvas");
  const ctx = canvas ? canvas.getContext("2d") : null;

  if (!ctx || !defesaJogo.caminho) return;

  const j = defesaJogo;
  const { w, h, cel, ox, oy, dpr } = j.tam;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#0a0f1c";
  ctx.fillRect(0, 0, w, h);
  defesaDesenharCenario(ctx);

  // Alcance da torre selecionada
  if (j.selecionada) {
    const t = j.selecionada;
    const atr = defesaAtributos(t.tipo, t.nivel);

    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ox + t.x * cel, oy + t.y * cel, atr.alcance * cel, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  for (const t of j.torres) defesaDesenharTorre(ctx, t, ox + t.x * cel, oy + t.y * cel, cel);

  if (j.selecionada) {
    ctx.strokeStyle = "#ffd23f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ox + j.selecionada.x * cel, oy + j.selecionada.y * cel, cel * 0.46, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (const r of j.robos) defesaDesenharRobo(ctx, r, cel, ox, oy);

  for (const tiro of j.tiros) {
    const tx = ox + tiro.x * cel;
    const ty = oy + tiro.y * cel;
    const rastro = Math.min(cel * 0.5, cel * 0.04 * tiro.vel);
    const gr = ctx.createLinearGradient(tx, ty, tx - (tiro.dirx || 0) * rastro, ty - (tiro.diry || 0) * rastro);

    gr.addColorStop(0, defesaRgba(tiro.cor, 0.9));
    gr.addColorStop(1, defesaRgba(tiro.cor, 0));
    ctx.strokeStyle = gr;
    ctx.lineWidth = Math.max(2, cel * (tiro.raio > 0 ? 0.1 : 0.055));
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - (tiro.dirx || 0) * rastro, ty - (tiro.diry || 0) * rastro);
    ctx.stroke();
    ctx.lineCap = "butt";
    defesaBrilho(ctx, tx, ty, cel * (tiro.raio > 0 ? 0.3 : 0.2), tiro.cor, 0.8);
    defesaCirculo(ctx, tx, ty, Math.max(2, cel * (tiro.raio > 0 ? 0.08 : 0.045)), "#ffffff");
  }

  for (const p of j.particulas) {
    const f = Math.max(0, p.vida / p.total);

    if (p.anel) {
      ctx.strokeStyle = defesaRgba(p.cor, 0.7 * f);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ox + p.x * cel, oy + p.y * cel, cel * p.anel * (1 - f * 0.8), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      defesaBrilho(ctx, ox + p.x * cel, oy + p.y * cel, 3 + 5 * f, p.cor, 0.9 * f);
    }
  }

  ctx.globalAlpha = 1;
  defesaDesenharClima(ctx);

  // Fantasma da torre que está sendo comprada (mouse)
  if (j.compra && j.hover) {
    const livre = defesaCelulaLivre(j.hover.col, j.hover.linha);
    const ok = livre && j.sucata >= DEFESA_TORRES[j.compra].custo;
    const atr = defesaAtributos(j.compra, 1);
    const gx = ox + (j.hover.col + 0.5) * cel;
    const gy = oy + (j.hover.linha + 0.5) * cel;

    ctx.fillStyle = ok ? "rgba(255,255,255,0.1)" : "rgba(255,84,112,0.12)";
    ctx.beginPath();
    ctx.arc(gx, gy, atr.alcance * cel, 0, Math.PI * 2);
    ctx.fill();

    if (livre) defesaDesenharTorre(ctx, { tipo: j.compra, nivel: 1, ang: -Math.PI / 2 }, gx, gy, cel, ok ? 0.7 : 0.35);
  }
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

  defesaDefinirTexto("defesaMelhorarBtn", t.nivel >= DEFESA_NIVEL_MAX ? traduzir("defesa.nivelMax") : traduzir("defesa.melhorar", { custo }));

  if (melhorar) {
    melhorar.disabled = t.nivel >= DEFESA_NIVEL_MAX;
    melhorar.classList.toggle("sem-sucata", t.nivel < DEFESA_NIVEL_MAX && j.sucata < custo);
  }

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

// ----- Entrada -----

function defesaCelulaDoPonteiro(evento) {
  const canvas = document.getElementById("defesaCanvas");

  if (!canvas || !canvas.getBoundingClientRect) return null;

  const caixa = canvas.getBoundingClientRect();
  const { cel, ox, oy } = defesaJogo.tam;
  const px = (evento.clientX - caixa.left) * (caixa.width ? defesaJogo.tam.w / caixa.width : 1);
  const py = (evento.clientY - caixa.top) * (caixa.height ? defesaJogo.tam.h / caixa.height : 1);
  const col = Math.floor((px - ox) / cel);
  const linha = Math.floor((py - oy) / cel);

  if (col < 0 || linha < 0 || col >= defesaJogo.colunas || linha >= defesaJogo.linhas) return null;

  return { col, linha };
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
  else if (tecla === "u" || tecla === "U") defesaMelhorar(j.selecionada);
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
