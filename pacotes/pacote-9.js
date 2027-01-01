//@@ARQUIVO js/rua/dados.js
/* js/rua/dados.js
   CORRE-CORRE (4.49.0): corrida infinita a pé em 3 pistas, vista por trás. Unidades em "metros" do mundo.
   O jogador fica no ponto 0 e a rua vem ao seu encontro; `dist` é quanto já correu e `s` a posição de cada coisa na rua.
*/

const RUA = {
  pistas: 3,
  larguraPista: 2.2,
  velocidadeInicial: 15,
  velocidadeMaxima: 36,
  ganhoDeVelocidade: 0.012,      // m/s a mais para cada metro corrido
  gravidade: 38,
  impulso: 11,                    // pico do pulo: impulso²/(2·gravidade) ≈ 1,6 m
  quedaRapida: 26,
  trocaDePista: 16,               // rapidez da troca de pista (maior = mais seca)
  corpo: { prof: 0.7, larg: 0.7, alt: 1.8, altDeslize: 0.7 },
  tempoDeslize: 0.75,             // quanto dura a deslizada (passa por baixo das barreiras)
  // 4.52.0: habilidades para pegar na estrada (duram `tempo` segundos; o escudo dura até aguentar uma batida ou o tempo acabar)
  itens: {
    escudo: { tempo: 14 },
    ima: { tempo: 9 },
    superpulo: { tempo: 10, fator: 1.35 },
    dobro: { tempo: 10 },
  },
  // 4.53.0: o robô do mal. A distância (gap) é em metros atrás do jogador; bateu uma vez, ele chega perto (2,2 m) e vai recuando de novo
  robo: { gapInicial: 9, gapTropeco: 2.2, gapPerigo: 4.2, recuo: 0.4, invulneravel: 1.4 },
  // 4.54.0: fases. A cada `faseMetros` a rua muda de cenário e de desafio; depois da última volta para a primeira, mais difícil
  faseMetros: 450,
  totalDeFases: 5,
  faseBonus: 100,
  cenaDeBatida: 1.35,            // segundos da cena de queda antes de aparecer a tela final (4.55.0)
  visao: 95,                      // até onde a rua é criada à frente
  distanciaFocal: 6,
  moeda: { pontos: 10 },
  chave: "retroTurboCorreCorreMelhor",
  // Obstáculos: altura, profundidade (ao longo da rua), largura e quanto se movem em direção ao jogador (pedestres andam)
  obstaculos: {
    lixeira: { alt: 0.85, prof: 0.9, larg: 0.85, vrel: 0, pulavel: true },
    pedestre: { alt: 1.8, prof: 0.6, larg: 0.7, vrel: 3.2, pulavel: false },
    poste: { alt: 4.2, prof: 0.5, larg: 0.45, vrel: 0, pulavel: false },
    carro: { alt: 1.75, prof: 4.4, larg: 1.85, vrel: 0, pulavel: false },
    caminhao: { alt: 3.4, prof: 9, larg: 2.05, vrel: 0, pulavel: false },
    // 4.51.0: barreira suspensa (passa deslizando por baixo), buraco (só pulando) e moto que vem rápido na sua direção
    barreira: { alt: 2.6, piso: 1.0, prof: 0.7, larg: 2.2, vrel: 0, pulavel: true },
    buraco: { alt: 0.18, prof: 1.8, larg: 1.9, vrel: 0, pulavel: true },
    moto: { alt: 1.25, prof: 1.8, larg: 0.8, vrel: 10, pulavel: false },
  },
};

// Gerador de números aleatórios com semente (mulberry32): a mesma semente cria a mesma rua
function ruaAleatorio(semente) {
  let a = semente >>> 0;

  return function proximo() {
    a = (a + 0x6d2b79f5) >>> 0;

    let t = a;

    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
//@@ARQUIVO js/rua/efeitos/calculo.js
/* js/rua/efeitos/calculo.js
   EFEITOS DO CORRE-CORRE (4.63.0): contas puras (sem desenhar), por isso fáceis de testar. O desenho está em particulas.js e
   acabamento.js; geral.js liga tudo ao quadro de js/rua/desenho/quadro.js.
*/

// ----- Ajustes -----

const RUA_FX = {
  tetoPoeira: 70, // nuvens de poeira vivas ao mesmo tempo
  tetoFaiscas: 60, // brilhos de moeda e de itens
  zoomMaximo: 0.04, // zoom extra na velocidade máxima (efeito de "esticar" a visão)
  inclinacaoMaxima: 0.022, // radianos (~1,2°) ao trocar de pista
  mergulhoDoPouso: 0.024, // fração da altura da tela que a câmera afunda ao pousar
  alfaDoGrao: 0.05,
  reduzido: 0.25, // com "reduzir movimento" sobra 25% das partículas e a câmera fica parada
};

// ----- Funções -----

// Quantas partículas valem a pena: respeita o teto, o que já está vivo e o "reduzir movimento".
function ruaFxQuantidade(pedido, vivas, teto, reduzido) {
  const alvo = Math.round(pedido * (reduzido ? RUA_FX.reduzido : 1));

  return Math.max(0, Math.min(alvo, teto - vivas));
}

// Aproxima um valor do alvo de forma suave (independe da taxa de quadros).
function ruaFxSuavizar(atual, alvo, dt, taxa) {
  return atual + (alvo - atual) * Math.min(1, Math.max(0, dt * taxa));
}

// Cor (r,g,b) da poeira: molhada na chuva, branca na neve, areia no resto.
function ruaFxCorDaPoeira(chuva, neve) {
  if (neve > 0.5) return "235,242,250";
  if (chuva > 0.5) return "140,155,175";

  return "196,176,140";
}

// Posição da câmera: zoom que cresce com a velocidade, inclinação para o lado da troca de pista e afundamento no pouso.
// lateral = pista alvo - posição atual (em pistas); pouso = 0..1 (1 = acabou de pousar).
function ruaFxCamera(vel, velInicial, velMaxima, lateral, pouso) {
  const faixa = Math.max(1e-6, velMaxima - velInicial);
  const rapidez = Math.max(0, Math.min(1, ((Number.isFinite(vel) ? vel : velInicial) - velInicial) / faixa));
  const lado = Math.max(-1, Math.min(1, Number(lateral) || 0));
  const dip = Math.max(0, Math.min(1, Number(pouso) || 0));

  return { zoom: 1 + RUA_FX.zoomMaximo * rapidez, rot: lado * RUA_FX.inclinacaoMaxima, dy: dip * RUA_FX.mergulhoDoPouso };
}

// Nuvem de poeira: sai em leque para trás/lados e sobe um pouco. Valores em "alturas de corredor" (1 = a altura da tela / 40).
function ruaFxPoeira(n, forca, sorte) {
  const lista = [];

  for (let i = 0; i < n; i++) {
    const lado = (sorte() - 0.5) * 2;

    lista.push({ vx: lado * (0.6 + sorte()) * forca, vy: (0.25 + sorte() * 0.6) * forca, vida: 0.35 + sorte() * 0.4, tam: 0.8 + sorte() * 1.1 });
  }

  return lista;
}

// Faíscas douradas de moeda: estouram em círculo e sobem.
function ruaFxFaiscas(n, sorte) {
  const lista = [];

  for (let i = 0; i < n; i++) {
    const a = (i / Math.max(1, n)) * Math.PI * 2 + sorte() * 0.5;
    const v = 0.9 + sorte() * 1.1;

    lista.push({ vx: Math.cos(a) * v, vy: Math.sin(a) * v + 0.6, vida: 0.3 + sorte() * 0.25, tam: 0.7 + sorte() * 0.6 });
  }

  return lista;
}

// Força do reflexo do sol (0 a 1): só de dia, com céu limpo.
function ruaFxForcaDoSol(sol, noite, chuva, neve) {
  const f = (Number(sol) || 0) * (1 - Math.max(0, Math.min(1, noite))) * (1 - Math.max(Number(chuva) || 0, Number(neve) || 0) * 0.85);

  return Math.max(0, Math.min(1, f));
}

// Cor da graduação por cima da cena: quente de dia, azulada à noite, esverdeada na chuva. Devolve { cor, alfa }.
function ruaFxGradacao(noite, chuva, neve) {
  const n = Math.max(0, Math.min(1, noite));
  const c = Math.max(0, Math.min(1, chuva));
  const v = Math.max(0, Math.min(1, neve));
  const quente = (1 - n) * (1 - c) * (1 - v);
  const frio = Math.max(n, c * 0.7, v * 0.6);

  return { quente: Number((0.07 * quente).toFixed(3)), frio: Number((0.09 * frio).toFixed(3)) };
}

// Avança uma lista de partículas em "unidades de tela" (vx, vy, vida); devolve só as vivas.
function ruaFxAvancar(lista, dt, gravidade, arrasto) {
  for (const p of lista) {
    p.vy -= gravidade * dt;
    p.vx *= Math.max(0, 1 - arrasto * dt);
    p.x += p.vx * dt;
    p.y = Math.max(0, p.y + p.vy * dt);
    p.vida -= dt;
  }

  return lista.filter((p) => p.vida > 0 && Number.isFinite(p.x) && Number.isFinite(p.y));
}
//@@ARQUIVO js/rua/efeitos/particulas.js
/* js/rua/efeitos/particulas.js
   EFEITOS DO CORRE-CORRE (4.63.0): poeira dos pés (passos, troca de pista, deslize, pouso, batida) e faíscas de moedas e itens.
   As partículas são guardadas em "unidades" relativas ao corredor e desenhadas em pixels no quadro, na posição dele.
*/

const ruaFx = {
  poeira: [],
  faiscas: [],
  pouso: 0, // 1 logo depois de pousar, cai até 0 (afunda a câmera)
  rot: 0, // inclinação suavizada da câmera
  instante: 0,
  tempo: 0,
  dt: 0,
  passoAnt: 0,
  noChaoAnt: true,
  reduzir: null,
};

// Efeitos suaves? (opção "Efeitos visuais" ou pedido do aparelho; ver js/tela-inicial/efeitos-visuais.js)
function ruaFxReduzir() {
  return efeitosReduzido();
}

// Solta n nuvens de poeira junto ao corredor. dx desloca para o lado (em unidades), forca escala a velocidade.
function ruaFxSoltarPoeira(n, forca, dx = 0, cor = null) {
  const e = ruaJogo.e;
  const quant = ruaFxQuantidade(n, ruaFx.poeira.length, RUA_FX.tetoPoeira, ruaFxReduzir());
  const rgb = cor || (e && typeof ruaCeu !== "undefined" && ruaCeu ? ruaFxCorDaPoeira(ruaCeu.chuva, ruaCeu.neve) : "196,176,140");

  ruaFxPoeira(quant, forca, Math.random).forEach((p) => ruaFx.poeira.push({ x: dx, y: 0.05, vx: p.vx, vy: p.vy, vida: p.vida, total: p.vida, tam: p.tam, rgb }));
}

// Faíscas douradas (moeda) ou azuladas (item/escudo).
function ruaFxSoltarFaiscas(n, rgb, altura) {
  const quant = ruaFxQuantidade(n, ruaFx.faiscas.length, RUA_FX.tetoFaiscas, ruaFxReduzir());

  ruaFxFaiscas(quant, Math.random).forEach((p) => ruaFx.faiscas.push({ x: 0, y: altura, vx: p.vx, vy: p.vy, vida: p.vida, total: p.vida, tam: p.tam, rgb }));
}

// Chamado por ruaSom (js/rua/jogo.js) a cada acontecimento do motor.
function ruaFxEvento(evento) {
  if (efeitosDesligados()) return;

  switch (evento) {
    case "pulo": ruaFxSoltarPoeira(6, 1.1); break;
    case "troca": ruaFxSoltarPoeira(4, 1.3, (ruaJogo.e && ruaJogo.e.jogador.pista - ruaJogo.e.jogador.x > 0 ? -1 : 1) * 0.4); break;
    case "desliza": ruaFxSoltarPoeira(9, 1.6); break;
    case "moeda": ruaFxSoltarFaiscas(7, "255,214,80", 1.0); break;
    case "item": ruaFxSoltarFaiscas(12, "120,220,255", 1.0); break;
    case "escudo": ruaFxSoltarFaiscas(14, "94,200,255", 1.0); break;
    case "batida": ruaFxSoltarPoeira(18, 2.4); break;
    default: break;
  }
}

// Observa o jogador a cada quadro: pouso (poeira + afundar da câmera) e passos (poeirinha leve).
function ruaFxObservar(e, dt) {
  const j = e.jogador;

  if (j.noChao && !ruaFx.noChaoAnt) {
    ruaFxSoltarPoeira(7, 1.4);
    ruaFx.pouso = 1;
  }

  ruaFx.noChaoAnt = j.noChao;

  const passo = Math.floor(j.passo * 0.5);

  if (j.noChao && passo !== ruaFx.passoAnt && e.vel > 20) ruaFxSoltarPoeira(1, 0.55);

  ruaFx.passoAnt = passo;
  ruaFx.pouso = Math.max(0, ruaFx.pouso - dt * 5);
}

// Atualiza as listas.
function ruaFxAtualizar(dt) {
  ruaFx.poeira = ruaFxAvancar(ruaFx.poeira, dt, -0.2, 1.5);
  ruaFx.faiscas = ruaFxAvancar(ruaFx.faiscas, dt, 2.2, 1.2);
}

// Desenha poeira e faíscas na posição do corredor (dentro do quadro da cena).
function ruaFxDesenharParticulas(ctx, e) {
  const j = ruaJogo;
  const base = ruaPonto((e.jogador.x - 1) * RUA.larguraPista, 0);
  const u = j.S * 0.5; // unidade em pixels

  for (const p of ruaFx.poeira) {
    const f = Math.max(0, p.vida / p.total);
    const r = u * p.tam * (0.35 + (1 - f) * 0.65);
    const x = base.x + p.x * u;
    const y = base.y - p.y * u;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);

    g.addColorStop(0, `rgba(${p.rgb},${(0.42 * f).toFixed(3)})`);
    g.addColorStop(1, `rgba(${p.rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const antes = ctx.globalCompositeOperation;

  ctx.globalCompositeOperation = "lighter";

  for (const p of ruaFx.faiscas) {
    const f = Math.max(0, p.vida / p.total);
    const r = u * 0.28 * p.tam * (0.5 + f);
    const x = base.x + p.x * u;
    const y = base.y - p.y * u * 1.1;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);

    g.addColorStop(0, `rgba(${p.rgb},${(0.95 * f).toFixed(3)})`);
    g.addColorStop(1, `rgba(${p.rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  ctx.globalCompositeOperation = antes;
}
//@@ARQUIVO js/rua/efeitos/acabamento.js
/* js/rua/efeitos/acabamento.js
   EFEITOS DO CORRE-CORRE (4.63.0): acabamento de imagem. Reflexo do sol (brilho e "fantasmas" de lente), graduação de cor
   (quente de dia, fria à noite e na chuva) e granulado de filme. Tudo é desenhado por cima da cena e por baixo do HUD.
*/

let ruaFxGrao = null;

// Cria a textura de ruído (uma vez). Devolve null se o canvas não for de verdade (testes).
function ruaFxGraoCriar(sorte = Math.random) {
  if (ruaFxGrao) return ruaFxGrao;
  if (typeof document === "undefined" || !document.createElement) return null;

  const lado = 128;
  const c = document.createElement("canvas");

  c.width = lado;
  c.height = lado;

  const g = c.getContext && c.getContext("2d");
  const img = g && g.createImageData ? g.createImageData(lado, lado) : null;

  if (!img || !img.data) return null;

  for (let i = 0; i < lado * lado; i++) {
    const v = Math.floor(sorte() * 256);

    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }

  g.putImageData(img, 0, 0);
  ruaFxGrao = c;

  return c;
}

// Reflexo do sol: brilho quente no céu e três "fantasmas" da lente alinhados com o centro da tela.
function ruaFxDesenharSol(ctx, forca) {
  if (forca < 0.03) return;

  const j = ruaJogo;
  const W = j.largura;
  const H = j.altura;
  const sx = W * 0.7;
  const sy = j.horizonte - H * ruaCeu.solAlt;
  const antes = ctx.globalCompositeOperation;

  ctx.globalCompositeOperation = "lighter";

  const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, H * 0.55);

  g.addColorStop(0, `rgba(255,236,190,${(0.28 * forca).toFixed(3)})`);
  g.addColorStop(1, "rgba(255,220,160,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // fantasmas na linha do sol ao centro da tela
  const alvo = { x: W / 2, y: H / 2 };
  const fantasmas = [{ t: 0.35, r: 0.05, a: 0.16, c: "255,200,120" }, { t: 0.6, r: 0.08, a: 0.1, c: "140,200,255" }, { t: 0.95, r: 0.12, a: 0.07, c: "255,160,200" }];

  for (const f of fantasmas) {
    const x = sx + (alvo.x - sx) * f.t * 1.6;
    const y = sy + (alvo.y - sy) * f.t * 1.6;
    const r = H * f.r;
    const gg = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);

    gg.addColorStop(0, `rgba(${f.c},0)`);
    gg.addColorStop(0.8, `rgba(${f.c},${(f.a * forca).toFixed(3)})`);
    gg.addColorStop(1, `rgba(${f.c},0)`);
    ctx.fillStyle = gg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  ctx.globalCompositeOperation = antes;
}

// Graduação de cor: uma cor quente (de dia) e uma fria (noite/chuva/neve) por cima de tudo, bem leve.
function ruaFxDesenharGradacao(ctx, w, h, grad) {
  if (grad.quente > 0) {
    ctx.fillStyle = `rgba(255,170,70,${grad.quente})`;
    ctx.fillRect(0, 0, w, h);
  }

  if (grad.frio > 0) {
    ctx.fillStyle = `rgba(40,80,170,${grad.frio})`;
    ctx.fillRect(0, 0, w, h);
  }
}

// Granulado de filme em posição diferente a cada quadro.
function ruaFxDesenharGrao(ctx, w, h) {
  const tile = ruaFxGraoCriar();

  if (!tile || typeof ctx.createPattern !== "function") return;

  const padrao = ctx.createPattern(tile, "repeat");

  if (!padrao) return;

  ctx.save();
  ctx.globalAlpha = RUA_FX.alfaDoGrao;
  ctx.translate(-Math.floor(Math.random() * 128), -Math.floor(Math.random() * 128));
  ctx.fillStyle = padrao;
  ctx.fillRect(0, 0, w + 128, h + 128);
  ctx.restore();
}
//@@ARQUIVO js/rua/efeitos/geral.js
/* js/rua/efeitos/geral.js
   EFEITOS DO CORRE-CORRE (4.63.0): liga os efeitos ao quadro. Ganchos:
   ruaFxCameraAplicar e ruaFxCena (js/rua/desenho/quadro.js, dentro da cena), ruaFxFinal (antes do HUD),
   ruaFxEvento (ruaSom, js/rua/jogo.js) e ruaFxLimpar (começar, abrir e fechar).
*/

// Passo de tempo real entre dois quadros (limitado, e zerado se o jogo não está rodando).
function ruaFxDt() {
  const agora = (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000;
  const dt = Math.max(0, Math.min(0.05, agora - (ruaFx.instante || agora)));

  ruaFx.instante = agora;
  ruaFx.tempo += dt;
  ruaFx.dt = dt;

  return dt;
}

// Câmera: zoom pela velocidade, inclinação na troca de pista e afundar no pouso (dentro do ctx.save do quadro).
function ruaFxCameraAplicar(ctx, e, dt) {
  if (efeitosDesligados()) return;

  if (ruaFxReduzir()) return;

  const j = e.jogador;
  const alvo = e.estado === "jogando" ? j.pista - j.x : 0;

  ruaFx.rot = ruaFxSuavizar(ruaFx.rot, alvo, dt, 8);

  const c = ruaFxCamera(e.vel, RUA.velocidadeInicial, RUA.velocidadeMaxima, ruaFx.rot, ruaFx.pouso);
  const W = ruaJogo.largura;
  const H = ruaJogo.altura;

  ctx.translate(W / 2, H / 2);
  ctx.rotate(c.rot);
  ctx.scale(c.zoom, c.zoom);
  ctx.translate(-W / 2, -H / 2 + c.dy * H);
}

// Dentro da cena: observa, atualiza e desenha a poeira e as faíscas.
function ruaFxCena(ctx, e) {
  if (efeitosDesligados()) {
    ruaFxLimpar();

    return;
  }

  const dt = ruaFx.dt || 0; // calculado uma vez por quadro em ruaFxDt (quadro.js)

  if (ruaJogo.estado === "jogando" && e.estado === "jogando") {
    ruaFxObservar(e, dt);
    ruaFxAtualizar(dt);
  } else if (ruaJogo.estado === "jogando") {
    ruaFxAtualizar(dt);
  }

  ruaFxDesenharParticulas(ctx, e);
}

// Por cima da cena, antes do HUD: reflexo do sol, graduação de cor e grão.
function ruaFxFinal(ctx, e) {
  if (efeitosDesligados()) return;

  const { largura: w, altura: h } = ruaJogo;

  ruaFxDesenharSol(ctx, ruaFxForcaDoSol(ruaCeu.sol, ruaCeu.noite, ruaCeu.chuva, ruaCeu.neve));
  ruaFxDesenharGradacao(ctx, w, h, ruaFxGradacao(ruaCeu.noite, ruaCeu.chuva, ruaCeu.neve));
  ruaFxDesenharGrao(ctx, w, h);
}

// Zera tudo (partida nova, abrir, fechar).
function ruaFxLimpar() {
  ruaFx.poeira.length = 0;
  ruaFx.faiscas.length = 0;
  ruaFx.pouso = 0;
  ruaFx.rot = 0;
  ruaFx.instante = 0;
  ruaFx.noChaoAnt = true;
  ruaFx.passoAnt = 0;
}
//@@ARQUIVO js/rua/motor.js
/* js/rua/motor.js
   CORRE-CORRE: regras do jogo, sem desenho e sem tela (por isso dá para testar).
   ruaNovoEstado() cria a partida; ruaPasso() avança o tempo; ruaMudarPista(), ruaPular() e ruaAbaixar() são os comandos.
*/

function ruaXDaPista(pista) {
  return (pista - 1) * RUA.larguraPista;
}

function ruaNovoEstado(semente = 4321) {
  const e = {
    rnd: ruaAleatorio(semente),
    tempo: 0,
    dist: 0,
    vel: RUA.velocidadeInicial,
    jogador: { x: 1, pista: 1, y: 0, vy: 0, noChao: true, morto: false, passo: 0, desliza: 0 },
    obstaculos: [],
    moedas: [],
    itens: [],                    // habilidades espalhadas pela rua
    efeitos: { escudo: 0, ima: 0, superpulo: 0, dobro: 0 },
    bonusDobro: 0,
    bonusFase: 0,
    impacto: { tremor: 0, flash: 0, cor: "255,40,40", t: 0, lado: 1 },   // efeitos físicos de bater: tremor de tela, clarão e a queda do corredor
    faseNum: 1,                   // fase atual (1, 2, 3...); o tipo de cenário é (faseNum - 1) % totalDeFases
    faseAviso: 3.2,               // tempo restante do aviso de fase na tela
    robo: { ativo: true, gap: RUA.robo.gapInicial, x: 0, tropeco: 0, fase: 0 },   // o robô do mal que persegue
    fronteira: 28,                // até onde a rua já foi criada
    livre: 1,                     // pista livre do último trecho
    moedasColetadas: 0,
    estado: "jogando",            // jogando | fim
    batida: null,                 // o que bateu no jogador
    eventos: [],
    particulas: [],
  };

  ruaGerar(e);

  return e;
}

function ruaPontos(e) {
  return Math.floor(e.dist) + e.moedasColetadas * RUA.moeda.pontos + (e.bonusDobro || 0) + (e.bonusFase || 0);
}

function ruaMudarPista(e, direcao) {
  if (e.estado !== "jogando") return false;

  const nova = Math.max(0, Math.min(RUA.pistas - 1, e.jogador.pista + direcao));

  if (nova === e.jogador.pista) return false;

  e.jogador.pista = nova;
  e.eventos.push("troca");

  return true;
}

function ruaPular(e) {
  const j = e.jogador;

  if (e.estado !== "jogando" || !j.noChao) return false;

  j.vy = RUA.impulso * (e.efeitos.superpulo > 0 ? RUA.itens.superpulo.fator : 1);
  j.noChao = false;
  j.desliza = 0;
  e.eventos.push("pulo");

  return true;
}

// Para baixo: no ar, cai rápido; no chão, desliza e passa por baixo das barreiras suspensas
function ruaAbaixar(e) {
  const j = e.jogador;

  if (e.estado !== "jogando") return false;

  if (j.noChao) {
    j.desliza = RUA.tempoDeslize;
    e.eventos.push("desliza");

    return true;
  }

  j.vy = Math.min(j.vy, -RUA.quedaRapida);

  return true;
}

function ruaAlturaDoCorpo(e) {
  return e.jogador.desliza > 0 ? RUA.corpo.altDeslize : RUA.corpo.alt;
}

function ruaPoeObstaculo(e, tipo, pista, s) {
  const m = RUA.obstaculos[tipo];

  e.obstaculos.push({ tipo, pista, s, prof: m.prof, larg: m.larg, alt: m.alt, piso: m.piso || 0, vrel: m.vrel, vivo: true, cor: Math.floor(e.rnd() * 6), fase: e.rnd() * 6.28 });
}

function ruaPoeItem(e, tipo, pista, s) {
  e.itens.push({ tipo, pista, s, y: 1.1, vivo: true });
}

function ruaPoeMoedas(e, pista, s0, n, alto = 0.9) {
  for (let i = 0; i < n; i += 1) e.moedas.push({ pista, s: s0 + i * 1.6, y: alto, vivo: true });
}

// Cria "trechos" de rua à frente. Cada trecho deixa sempre ao menos uma pista passável perto da pista livre anterior
function ruaGerar(e) {
  while (e.fronteira < e.dist + RUA.visao) {
    const s = e.fronteira;
    const fase = Math.floor(s / RUA.faseMetros) % RUA.totalDeFases;        // 0 centro, 1 pôr do sol, 2 noite, 3 chuva, 4 neve
    const volta = Math.floor(s / (RUA.faseMetros * RUA.totalDeFases));
    const dificuldade = Math.min(1, e.dist / 1500 + volta * 0.15);
    const maisMoto = fase === 2 ? 0.1 : 0;            // à noite vêm mais motos
    const maisBuraco = fase === 3 ? 0.1 : 0;          // na chuva a rua tem mais buracos
    const maisGente = fase === 1 ? 0.25 : 0;          // no fim da tarde a rua está cheia de gente
    const vizinhas = [e.livre - 1, e.livre, e.livre + 1].filter((p) => p >= 0 && p < RUA.pistas);
    const livre = vizinhas[Math.floor(e.rnd() * vizinhas.length)];
    const bloqueadas = [0, 1, 2].filter((p) => p !== livre);
    const sorteio = e.rnd();
    let ocupou = 7;

    const especial = e.rnd();

    if (s < 40) {
      // começo calmo: só uma lixeira ou nada
      if (sorteio < 0.6) ruaPoeObstaculo(e, "lixeira", bloqueadas[Math.floor(e.rnd() * 2)], s);
    } else if (s > 120 && especial < 0.1 + dificuldade * 0.08) {
      // túnel: barreira nas 3 pistas (deslize por baixo) e logo depois uma fileira de lixeiras (pule)
      for (const p of [0, 1, 2]) ruaPoeObstaculo(e, "barreira", p, s);

      for (const p of [0, 1, 2]) ruaPoeMoedas(e, p, s - 3, 3, 0.4);

      for (const p of [0, 1, 2]) if (p !== livre || e.rnd() < 0.7) ruaPoeObstaculo(e, "lixeira", p, s + 9);

      ocupou = 14;
    } else if (s > 120 && especial < 0.2 + maisBuraco + dificuldade * 0.1) {
      // buracos na rua: só pulando
      for (const p of bloqueadas) if (e.rnd() < 0.8) ruaPoeObstaculo(e, "buraco", p, s);

      ruaPoeMoedas(e, livre, s - 2, 4);
      ruaPoeMoedas(e, bloqueadas[0], s - 1.2, 3, 1.5);
      ocupou = 7;
    } else if (s > 150 && especial < 0.28 + maisBuraco + maisMoto + dificuldade * 0.12) {
      // moto vindo rápido na sua direção (duas, quando já está bem difícil)
      const pistas = [0, 1, 2].sort(() => e.rnd() - 0.5);

      ruaPoeObstaculo(e, "moto", pistas[0], s + 12);

      if (dificuldade > 0.5) ruaPoeObstaculo(e, "moto", pistas[1], s + 18);

      ruaPoeMoedas(e, pistas[2], s, 4);
      ocupou = dificuldade > 0.5 ? 24 : 18;      // espaço para a moto passar sem se misturar com o trecho seguinte
    } else if (sorteio < 0.22) {
      // fileira de lixeiras: dá para pular todas
      for (const p of [0, 1, 2]) if (e.rnd() < 0.8 || p === livre) ruaPoeObstaculo(e, "lixeira", p, s);

      ruaPoeMoedas(e, livre, s - 3, 3, 1.6);
    } else if (sorteio < 0.5) {
      // duas pistas fechadas por carros ou postes
      const sorte = dificuldade > 0.3 ? ["carro", "poste", "carro", "caminhao"] : ["carro", "poste"];

      for (const p of bloqueadas) ruaPoeObstaculo(e, sorte[Math.floor(e.rnd() * sorte.length)], p, s);

      ruaPoeMoedas(e, livre, s - 2, 5);
      ocupou = 10;
    } else if (sorteio < 0.72) {
      // pedestres atravessando o caminho
      for (const p of bloqueadas) if (e.rnd() < 0.5 + maisGente + dificuldade * 0.4) ruaPoeObstaculo(e, "pedestre", p, s + e.rnd() * 6);

      ruaPoeMoedas(e, livre, s - 2, 4);
    } else if (sorteio < 0.88 && dificuldade > 0.05) {
      // caminhão comprido numa pista e moedas nas outras
      ruaPoeObstaculo(e, "caminhao", bloqueadas[0], s + 4);
      ruaPoeObstaculo(e, "lixeira", bloqueadas[1], s);
      ruaPoeMoedas(e, livre, s - 2, 6);
      ocupou = 14;
    } else {
      // só moedas, com um arco por cima de uma lixeira
      ruaPoeObstaculo(e, "lixeira", livre, s + 3);
      ruaPoeMoedas(e, livre, s, 3, 1.1);
      ruaPoeMoedas(e, livre, s + 2.4, 1, 1.9);
      ruaPoeMoedas(e, livre, s + 4, 3, 1.1);
      ocupou = 8;
    }

    // de vez em quando deixa uma habilidade na pista livre, um pouco antes do trecho
    if (s > 60 && e.rnd() < 0.2) {
      const tipos = ["escudo", "ima", "superpulo", "dobro"];

      ruaPoeItem(e, tipos[Math.floor(e.rnd() * tipos.length)], livre, s - 5);
    }

    e.livre = livre;
    e.fronteira += ocupou + 6 + e.rnd() * 5 + Math.max(0, 8 - dificuldade * 8);
  }
}

function ruaParticula(e, x, y, cor, n = 6, forca = 1, tam = 6) {
  for (let i = 0; i < n; i += 1) {
    const a = e.rnd() * Math.PI * 2;
    const vida = 0.5 + (forca - 1) * 0.35;

    e.particulas.push({ x, y, vx: Math.cos(a) * 2 * forca * e.rnd(), vy: 1 + Math.abs(Math.sin(a)) * 3 * forca * e.rnd(), vida, total: vida, cor, tam });
  }
}

// Bateu: tremor de tela, clarão colorido (a duração é em segundos)
function ruaImpacto(e, forca, cor) {
  e.impacto.tremor = forca;
  e.impacto.tremorTotal = forca;
  e.impacto.flash = Math.min(1, 0.5 + forca * 0.5);
  e.impacto.cor = cor;
}

function ruaFacilita(x) {
  return 1 - (1 - x) * (1 - x);
}

// Posição do corredor derrubado em cada instante da cena de batida: é jogado para trás, gira no ar, quica e fica caído de lado
function ruaQueda(e) {
  const tt = e.impacto.t;
  const lado = e.impacto.lado;
  const voo = tt < 0.8 ? Math.max(0, 2.6 * tt * (0.8 - tt) * 2.2) : Math.max(0, 0.45 * Math.sin((tt - 0.8) * 10) * Math.exp(-(tt - 0.8) * 4));

  return {
    t: tt,
    y: voo,
    z: -0.9 * ruaFacilita(Math.min(1, tt / 0.7)),
    rot: lado * (Math.PI / 2 + Math.PI * 2 * (1 - ruaFacilita(Math.min(1, tt / 0.9)))),
    lado,
  };
}

// Anima a cena depois da batida (o jogo já acabou, mas a tela só vira "fim" depois de mostrar a queda em câmera lenta)
function ruaAnimaFim(e, dt) {
  const im = e.impacto;
  const lento = im.t < 0.5 ? 0.35 : 0.7;
  const d = dt * lento;

  im.t += dt;
  im.tremor = Math.max(0, im.tremor - dt);
  im.flash = Math.max(0, im.flash - dt * 1.6);
  e.tempo += d;
  e.dist += (e.velFim || 0) * Math.pow(Math.max(0, 1 - im.t / 0.3), 2) * d;

  if (e.batida === "robo") e.robo.gap = Math.max(0.7, e.robo.gap - 7 * dt);

  for (const q of e.particulas) {
    q.x += q.vx * d;
    q.y = Math.max(0, q.y + q.vy * d);
    q.vy -= 9 * d;
    q.vida -= d;
  }

  e.particulas = e.particulas.filter((q) => q.vida > 0);

  return im.t >= RUA.cenaDeBatida;
}

function ruaPasso(e, dt) {
  if (e.estado !== "jogando") return;

  const j = e.jogador;

  e.tempo += dt;
  e.vel = Math.min(RUA.velocidadeMaxima, RUA.velocidadeInicial + e.dist * RUA.ganhoDeVelocidade);
  e.dist += e.vel * dt;
  j.passo += e.vel * dt * 0.55;
  j.desliza = Math.max(0, j.desliza - dt);
  j.sacode = Math.max(0, (j.sacode || 0) - dt);
  e.impacto.tremor = Math.max(0, e.impacto.tremor - dt);
  e.impacto.flash = Math.max(0, e.impacto.flash - dt * 2.2);
  e.faseAviso = Math.max(0, e.faseAviso - dt);

  // mudou de fase: prêmio em pontos, aviso na tela e um escudo de presente logo à frente
  const faseAgora = Math.floor(e.dist / RUA.faseMetros) + 1;

  if (faseAgora > e.faseNum) {
    e.faseNum = faseAgora;
    e.faseAviso = 3.2;
    e.bonusFase += RUA.faseBonus;
    e.eventos.push("fase");
    ruaPoeItem(e, "escudo", 1, e.dist + 28);
  }

  // Pista (movimento suave) e pulo
  // fase de neve (5ª): o chão é escorregadio e a troca de pista fica mais lenta
  const gelo = (e.faseNum - 1) % RUA.totalDeFases === 4 ? 0.62 : 1;

  j.x += (j.pista - j.x) * Math.min(1, dt * RUA.trocaDePista * gelo);

  if (!j.noChao) {
    j.vy -= RUA.gravidade * dt;
    j.y += j.vy * dt;

    if (j.y <= 0) {
      j.y = 0;
      j.vy = 0;
      j.noChao = true;
    }
  }

  // Obstáculos: os pedestres vêm andando na sua direção
  const xj = (j.x - 1) * RUA.larguraPista;

  for (const o of e.obstaculos) {
    if (!o.vivo) continue;

    o.s -= o.vrel * dt;

    const dentroDaRua = o.s - o.prof / 2 < e.dist + RUA.corpo.prof / 2 && o.s + o.prof / 2 > e.dist - RUA.corpo.prof / 2;
    const lateral = Math.abs(xj - ruaXDaPista(o.pista)) < (o.larg + RUA.corpo.larg) / 2 - 0.22;

    if (dentroDaRua && lateral && j.y < o.alt - 0.12 && j.y + ruaAlturaDoCorpo(e) > o.piso + 0.1) {
      if (e.efeitos.escudo > 0) {
        // o escudo aguenta uma batida: estoura e leva o obstáculo junto
        e.efeitos.escudo = 0;
        o.vivo = false;
        e.eventos.push("escudo");
        ruaParticula(e, xj, j.y + 1, "#5ec8ff", 16);

        continue;
      }

      if (e.robo.tropeco > 0) continue;          // acabou de tropeçar: ainda está se levantando

      if (e.robo.ativo && e.robo.gap > RUA.robo.gapPerigo) {
        // primeira batida: tropeça, o robô chega bem perto e o jogador fica um instante invulnerável
        e.robo.gap = RUA.robo.gapTropeco;
        e.robo.tropeco = RUA.robo.invulneravel;
        e.eventos.push("tropeco");
        ruaParticula(e, xj, j.y + 1, "#ff9a3c", 14, 1.6, 7);
        ruaParticula(e, xj, j.y + 0.6, "#ffffff", 8, 1.2, 5);
        ruaParticula(e, xj, j.y + 0.4, "#8d93a3", 10, 1.8, 8);
        ruaImpacto(e, 0.5, "255,150,60");
        j.sacode = 0.6;

        continue;
      }

      e.batida = e.robo.ativo ? "robo" : o.tipo;
      e.estado = "fim";
      j.morto = true;
      e.eventos.push("batida");
      ruaParticula(e, xj, j.y + 1, "#ff5470", 18, 1.8, 7);
      ruaParticula(e, xj, j.y + 0.8, "#ffd23f", 14, 2.2, 6);
      ruaParticula(e, xj, j.y + 0.4, "#8d93a3", 16, 2.4, 9);
      ruaImpacto(e, 1, "255,30,30");
      e.impacto.lado = xj < 0 ? -1 : xj > 0 ? 1 : (e.rnd() < 0.5 ? -1 : 1);
      e.velFim = e.vel;

      return;
    }
  }

  // o robô do mal: segue o jogador de lado a lado, recua aos poucos e faz barulho de passos quando está perto
  const robo = e.robo;
  const antes = Math.floor(robo.fase / Math.PI);

  robo.tropeco = Math.max(0, robo.tropeco - dt);
  robo.gap = Math.min(RUA.robo.gapInicial, robo.gap + RUA.robo.recuo * dt);
  robo.x += (xj - robo.x) * Math.min(1, dt * 3.2);
  robo.fase += dt * e.vel * 0.5;

  if (robo.ativo && robo.gap < 5.5 && Math.floor(robo.fase / Math.PI) !== antes) e.eventos.push("pisada");

  // efeitos das habilidades: contam o tempo; o ímã puxa as moedas que estão logo à frente
  for (const k of Object.keys(e.efeitos)) e.efeitos[k] = Math.max(0, e.efeitos[k] - dt);

  for (const m of e.moedas) {
    if (!m.vivo) continue;

    if (e.efeitos.ima > 0 && m.s - e.dist > -1 && m.s - e.dist < 11) m.atraida = true;

    if (m.atraida) {
      const k = Math.min(1, dt * 9);

      if (m.x === undefined) m.x = ruaXDaPista(m.pista);

      m.s += (e.dist + 0.2 - m.s) * k;
      m.x += (xj - m.x) * k;
      m.y += (j.y + 0.9 - m.y) * k;
    }

    const cx = m.x === undefined ? ruaXDaPista(m.pista) : m.x;

    if (Math.abs(m.s - e.dist) < 0.8 && Math.abs(xj - cx) < RUA.larguraPista * 0.45 && m.y >= j.y - 0.3 && m.y <= j.y + RUA.corpo.alt + 0.2) {
      m.vivo = false;
      e.moedasColetadas += 1;

      if (e.efeitos.dobro > 0) e.bonusDobro += RUA.moeda.pontos;

      e.eventos.push("moeda");
      ruaParticula(e, cx, m.y, e.efeitos.dobro > 0 ? "#ffffff" : "#ffd23f", 4);
    }
  }

  for (const it of e.itens) {
    if (!it.vivo) continue;

    if (Math.abs(it.s - e.dist) < 0.9 && Math.abs(xj - ruaXDaPista(it.pista)) < RUA.larguraPista * 0.5 && it.y >= j.y - 0.4 && it.y <= j.y + RUA.corpo.alt + 0.4) {
      it.vivo = false;
      e.efeitos[it.tipo] = RUA.itens[it.tipo].tempo;
      e.eventos.push("item");
      ruaParticula(e, ruaXDaPista(it.pista), it.y, "#ffffff", 10);
    }
  }

  ruaGerar(e);

  e.obstaculos = e.obstaculos.filter((o) => o.vivo && o.s + o.prof / 2 > e.dist - 6);
  e.moedas = e.moedas.filter((m) => m.vivo && m.s > e.dist - 4);
  e.itens = e.itens.filter((it) => it.vivo && it.s > e.dist - 4);

  for (const q of e.particulas) {
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.vy -= 9 * dt;
    q.vida -= dt;
  }

  e.particulas = e.particulas.filter((q) => q.vida > 0);
}
//@@ARQUIVO js/rua/desenho/base.js
/* js/rua/desenho/base.js
   CORRE-CORRE: base do desenho em perspectiva. Números "aleatórios" fixos, as cores do céu de cada fase (dia, pôr do sol,
   noite, chuva, neve), a lista de brilhos da noite e as funções que todo o resto usa (perspectiva, retângulo, sombra).
   Usa o estado do motor (e) e as medidas de ruaJogo (jogo.js). A resolução segue a tela (até 3x) para o desenho ficar nítido.
*/

// Número "aleatório" fixo a partir de um inteiro: o cenário é sempre igual no mesmo ponto da rua
function ruaRuido(n) {
  let t = (Math.imul(n | 0, 0x45d9f3b) ^ 0x9e3779b9) >>> 0;

  t = Math.imul(t ^ (t >>> 16), 0x45d9f3b) >>> 0;

  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
}

// Dia e noite: a cada ~700 m o céu vai do dia à noite e volta (0 = dia, 1 = noite)
let ruaNoite = 0;

// Cenários das fases (cada um dura RUA.faseMetros; nos últimos metros um se mistura com o próximo)
const RUA_FASES_CEU = [
  { top: "#2f6fd1", mid: "#8cc3f0", bot: "#ffe2b0", noite: 0, sol: 1, solAlt: 0.1, chuva: 0, neve: 0 },          // centro, de dia
  { top: "#5a3d9a", mid: "#ee6a3c", bot: "#ffc266", noite: 0.18, sol: 1, solAlt: 0.015, chuva: 0, neve: 0 },      // pôr do sol
  { top: "#070c26", mid: "#1d2a66", bot: "#6a4f86", noite: 1, sol: 0, solAlt: 0.1, chuva: 0, neve: 0 },          // noite
  { top: "#2e3850", mid: "#56637c", bot: "#8d98ad", noite: 0.42, sol: 0, solAlt: 0.1, chuva: 1, neve: 0 },       // chuva
  { top: "#8aa3c2", mid: "#c3d2e3", bot: "#eef3f8", noite: 0.08, sol: 0.35, solAlt: 0.08, chuva: 0, neve: 1 },   // neve
];

let ruaCeu = RUA_FASES_CEU[0];

// Mistura duas cores "#rrggbb" (t = 0 dá a primeira, t = 1 dá a segunda) e devolve "#rrggbb".
function ruaMisturaHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));

  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

// Cores do céu, do sol e da cidade da fase atual, já misturadas com a próxima fase nos últimos metros e com a noite.
function ruaCeuDaFase(e) {
  const idx = Math.floor(e.dist / RUA.faseMetros);
  const a = RUA_FASES_CEU[idx % RUA.totalDeFases];
  const b = RUA_FASES_CEU[(idx + 1) % RUA.totalDeFases];
  const resto = e.dist - idx * RUA.faseMetros;
  const t = Math.max(0, Math.min(1, (resto - (RUA.faseMetros - 90)) / 90));      // mistura nos últimos 90 m da fase
  const num = (x, y) => x + (y - x) * t;

  return {
    top: ruaMisturaHex(a.top, b.top, t),
    mid: ruaMisturaHex(a.mid, b.mid, t),
    bot: ruaMisturaHex(a.bot, b.bot, t),
    noite: num(a.noite, b.noite),
    sol: num(a.sol, b.sol),
    solAlt: num(a.solAlt, b.solAlt),
    chuva: num(a.chuva, b.chuva),
    neve: num(a.neve, b.neve),
  };
}

// Nome (traduzido) da fase de índice dado, usado no banner que aparece ao mudar de fase.
function ruaNomeDaFase(indice) {
  switch (indice % 5) {
    case 0: return traduzir("rua.fase1");
    case 1: return traduzir("rua.fase2");
    case 2: return traduzir("rua.fase3");
    case 3: return traduzir("rua.fase4");
    default: return traduzir("rua.fase5");
  }
}
let ruaBrilhos = [];

// Mistura duas cores "r,g,b" (texto) com o peso t e devolve "r,g,b".
function ruaMisturar(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));

  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",")})`;
}

// Guarda um brilho (poste, farol, moeda) para ser desenhado depois da camada escura da noite, com luz aditiva.
function ruaBrilho(x, y, r, cor) {
  ruaBrilhos.push({ x, y, r, cor });
}

// Fator de perspectiva (0 a 1) para uma distância z à frente do corredor: perto = 1, longe = quase 0.
function ruaEscala(z) {
  return RUA.distanciaFocal / (Math.max(-RUA.distanciaFocal * 0.8, z) + RUA.distanciaFocal);
}

// Converte uma posição da rua (x lateral em metros, z à frente) em pixel da tela; devolve {x, y, p} com p = escala.
function ruaPonto(x, z) {
  const j = ruaJogo;
  const p = ruaEscala(z);

  return { x: j.cx + x * p * j.S, y: j.horizonte + (j.chao - j.horizonte) * p, p };
}

// Monta o caminho de um retângulo com cantos arredondados (só o caminho: quem chama usa fill ou stroke).
function ruaRetangulo(ctx, x, y, w, h, r) {
  ctx.beginPath();

  if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

// Monta o caminho de um polígono a partir de uma lista de pontos {x, y}.
function ruaPoligono(ctx, pontos) {
  ctx.beginPath();
  ctx.moveTo(pontos[0].x, pontos[0].y);

  for (let i = 1; i < pontos.length; i += 1) ctx.lineTo(pontos[i].x, pontos[i].y);

  ctx.closePath();
}

// Sombra oval no chão embaixo de um objeto.
function ruaSombra(ctx, x, y, w) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, w));

  g.addColorStop(0, "rgba(0,0,0,0.5)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(1, w), Math.max(1, w * 0.3), 0, 0, Math.PI * 2);
  ctx.fill();
}
//@@ARQUIVO js/rua/desenho/ceu.js
/* js/rua/desenho/ceu.js
   CORRE-CORRE: o céu. Degradê da fase, sol ou lua, estrelas, nuvens e a cidade ao longe, com paralaxe (quanto mais longe,
   mais devagar se move).
*/

// ----- Céu, sol, nuvens e a cidade ao longe -----

// Céu em degradê, sol ou lua, estrelas, nuvens e a silhueta da cidade ao longe, com paralaxe.
function ruaDesenharCeu(ctx, e) {
  const j = ruaJogo;
  const W = j.largura;
  const H = j.altura;
  const ceu = ctx.createLinearGradient(0, 0, 0, j.horizonte);

  const n = ruaNoite;

  ceu.addColorStop(0, ruaCeu.top);
  ceu.addColorStop(0.55, ruaCeu.mid);
  ceu.addColorStop(1, ruaCeu.bot);
  ctx.fillStyle = ceu;
  ctx.fillRect(0, 0, W, j.horizonte + 2);

  // estrelas que piscam à noite
  if (n > 0.05) {
    for (let i = 0; i < 70; i += 1) {
      const pisca = 0.5 + 0.5 * Math.sin(e.tempo * (1 + ruaRuido(i + 700) * 3) + i);

      ctx.fillStyle = `rgba(255,255,255,${(n * (1 - ruaCeu.chuva) * (0.3 + 0.7 * pisca)).toFixed(3)})`;
      ctx.fillRect(ruaRuido(i + 300) * W, ruaRuido(i + 400) * j.horizonte * 0.8, j.dpr * (1 + ruaRuido(i) * 1.2), j.dpr * (1 + ruaRuido(i) * 1.2));
    }

    // lua
    const lx = W * 0.25;
    const ly = H * 0.12;

    ctx.fillStyle = `rgba(245,248,255,${n.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(lx, ly, H * 0.03, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ruaMisturar("#070c26", "#1d2a66", 0.5);
    ctx.globalAlpha = n;
    ctx.beginPath();
    ctx.arc(lx + H * 0.012, ly - H * 0.006, H * 0.026, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // passarinhos cruzando o céu de dia
  if (n < 0.6 && ruaCeu.chuva + ruaCeu.neve < 0.3) {
    ctx.strokeStyle = `rgba(40,50,80,${(0.7 * (1 - n)).toFixed(3)})`;
    ctx.lineWidth = Math.max(1, j.dpr * 1.3);

    for (let i = 0; i < 4; i += 1) {
      const bx = ((e.tempo * (25 + i * 6) * j.dpr + i * W * 0.3) % (W * 1.2)) - W * 0.1;
      const by = H * (0.1 + i * 0.035) + Math.sin(e.tempo * 2 + i) * H * 0.01;
      const asa = Math.sin(e.tempo * 9 + i * 2) * H * 0.008;

      ctx.beginPath();
      ctx.moveTo(bx - H * 0.012, by - asa);
      ctx.quadraticCurveTo(bx - H * 0.004, by + H * 0.004, bx, by);
      ctx.quadraticCurveTo(bx + H * 0.004, by + H * 0.004, bx + H * 0.012, by - asa);
      ctx.stroke();
    }
  }

  // sol com brilho
  ctx.globalAlpha = Math.max(0, (1 - n) * ruaCeu.sol);
  const sx = W * 0.7;
  const sy = j.horizonte - H * ruaCeu.solAlt;
  const brilho = ctx.createRadialGradient(sx, sy, 0, sx, sy, H * 0.3);

  brilho.addColorStop(0, "rgba(255,250,220,0.95)");
  brilho.addColorStop(0.18, "rgba(255,236,170,0.55)");
  brilho.addColorStop(1, "rgba(255,220,150,0)");
  ctx.fillStyle = brilho;
  ctx.fillRect(0, 0, W, j.horizonte + 2);
  ctx.fillStyle = "#fffbe8";
  ctx.beginPath();
  ctx.arc(sx, sy, H * 0.035, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // nuvens macias que andam devagar
  ctx.fillStyle = `rgba(${Math.round(255 - n * 150)},${Math.round(255 - n * 140)},${Math.round(255 - n * 100)},0.7)`;

  for (let i = 0; i < 6; i += 1) {
    const x = ((ruaRuido(i + 5) * W * 1.4 + e.tempo * (5 + i * 2) * j.dpr) % (W * 1.4)) - W * 0.2;
    const y = H * (0.04 + ruaRuido(i + 50) * 0.16);
    const r = H * (0.018 + ruaRuido(i + 90) * 0.02);

    ctx.beginPath();
    ctx.ellipse(x, y, r * 3.2, r, 0, 0, Math.PI * 2);
    ctx.ellipse(x + r * 1.6, y - r * 0.5, r * 2.2, r * 1.1, 0, 0, Math.PI * 2);
    ctx.ellipse(x - r * 1.5, y - r * 0.2, r * 1.8, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // duas camadas de cidade distante, com névoa
  for (const [camada, cor, escala] of [[0, ruaMisturar("#8d9bc2", "#232b57", n), 0.1], [1, ruaMisturar("#6b7aa6", "#161c42", n), 0.15]]) {
    ctx.fillStyle = cor;

    for (let i = 0; i < 26; i += 1) {
      const h = H * (0.03 + ruaRuido(i * 3 + camada * 100) * escala);
      const larg = W / 26 + 2;
      const x = ((i * W) / 26 - e.dist * (camada ? 0.9 : 0.4) * j.dpr * 0.1 % (W / 26)) ;

      ctx.fillRect(x, j.horizonte - h, larg, h + 2);

      if (ruaRuido(i * 7 + camada) > 0.7) ctx.fillRect(x + larg * 0.4, j.horizonte - h - H * 0.012, larg * 0.12, H * 0.012);
    }
  }
}
//@@ARQUIVO js/rua/desenho/chao.js
/* js/rua/desenho/chao.js
   CORRE-CORRE: o chão em perspectiva. Asfalto, faixas das 3 pistas, calçadas dos dois lados, meio-fio, faixa de pedestres,
   tampas de bueiro e as marcas que passam sob o corredor.
*/

// ----- Chão: calçadas, asfalto, faixas, marcas -----

// Chão em perspectiva: asfalto, faixas das pistas, calçadas, meio-fio, faixa de pedestres e tampas de bueiro.
function ruaDesenharChao(ctx, e) {
  const j = ruaJogo;
  const W = j.largura;
  const H = j.altura;
  const L = RUA.larguraPista;
  const longe = RUA.visao * 4;
  const meia = L * 1.5;

  // calçadas (a faixa inteira); o asfalto vem por cima
  const calcada = ctx.createLinearGradient(0, j.horizonte, 0, H);

  calcada.addColorStop(0, ruaMisturaHex("#a5a8b4", "#f2f6fb", ruaCeu.neve));
  calcada.addColorStop(1, ruaMisturaHex("#8a8d99", "#dfe6ee", ruaCeu.neve));
  ctx.fillStyle = calcada;
  ctx.fillRect(0, j.horizonte, W, H - j.horizonte);

  // juntas das lajes da calçada
  ctx.strokeStyle = "rgba(60,64,80,0.35)";
  ctx.lineWidth = Math.max(1, j.dpr);

  for (let k = 0; k < 30; k += 1) {
    const s = Math.floor(e.dist / 2) * 2 + k * 2 - e.dist;

    if (s < -1) continue;

    for (const lado of [-1, 1]) {
      const a = ruaPonto(lado * (meia + 0.4), s);
      const b = ruaPonto(lado * (meia + 9), s);

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  const fE = ruaPonto(-meia, longe);
  const fD = ruaPonto(meia, longe);
  const bE = ruaPonto(-meia, -RUA.distanciaFocal * 0.78);
  const bD = ruaPonto(meia, -RUA.distanciaFocal * 0.78);
  const asfalto = ctx.createLinearGradient(0, j.horizonte, 0, H);

  asfalto.addColorStop(0, "#4a4d58");
  asfalto.addColorStop(1, "#2c2e36");
  ctx.fillStyle = asfalto;
  ruaPoligono(ctx, [fE, fD, bD, bE]);
  ctx.fill();

  // trilhas mais escuras onde passam os pneus, em cada pista
  ctx.fillStyle = "rgba(0,0,0,0.12)";

  for (let pista = 0; pista < RUA.pistas; pista += 1) {
    for (const lado of [-0.45, 0.45]) {
      const x = ruaXDaPista(pista) + lado;
      const a = ruaPonto(x - 0.18, longe);
      const b = ruaPonto(x + 0.18, longe);
      const c = ruaPonto(x + 0.18, -RUA.distanciaFocal * 0.78);
      const d = ruaPonto(x - 0.18, -RUA.distanciaFocal * 0.78);

      ruaPoligono(ctx, [a, b, c, d]);
      ctx.fill();
    }
  }

  // guias (meio-fio) claras com sombra
  for (const lado of [-1, 1]) {
    const f = ruaPonto(lado * meia, longe);
    const b = ruaPonto(lado * meia, -RUA.distanciaFocal * 0.78);
    const f2 = ruaPonto(lado * (meia + 0.35), longe);
    const b2 = ruaPonto(lado * (meia + 0.35), -RUA.distanciaFocal * 0.78);

    ctx.fillStyle = "#d6d9e2";
    ruaPoligono(ctx, [f, f2, b2, b]);
    ctx.fill();
  }

  // rachaduras, bueiros e remendos fixos na rua
  const primeira = Math.floor(e.dist / 9) - 1;

  for (let n = primeira + 12; n >= primeira; n -= 1) {
    const z = n * 9 - e.dist;

    if (z < -2) continue;

    const r = ruaRuido(n * 11 + 3);
    const x = (ruaRuido(n * 5) - 0.5) * L * 2.6;
    const a = ruaPonto(x, z);

    if (r > 0.78) {
      // bueiro
      ctx.fillStyle = "rgba(15,16,20,0.75)";
      ctx.beginPath();
      ctx.ellipse(a.x, a.y, 0.45 * a.p * j.S, 0.45 * a.p * j.S * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (r > 0.5) {
      // remendo de asfalto
      const b = ruaPonto(x + 1.2, z + 1.6);

      ctx.fillStyle = "rgba(20,22,28,0.35)";
      ruaPoligono(ctx, [a, ruaPonto(x + 1.2, z), b, ruaPonto(x, z + 1.6)]);
      ctx.fill();
    }
  }

  // faixa de pedestres de tempos em tempos
  const faixa = Math.floor(e.dist / 140) - 0;

  for (let n = faixa; n <= faixa + 1; n += 1) {
    const z0 = n * 140 + 60 - e.dist;

    if (z0 < -3 || z0 > longe / 2) continue;

    ctx.fillStyle = "rgba(245,245,250,0.85)";

    for (let k = 0; k < 11; k += 1) {
      const x = -meia + (k + 0.5) * (meia * 2) / 11;
      const a = ruaPonto(x - 0.22, z0);
      const b = ruaPonto(x + 0.22, z0);
      const c = ruaPonto(x + 0.22, z0 + 2.4);
      const d = ruaPonto(x - 0.22, z0 + 2.4);

      ruaPoligono(ctx, [a, b, c, d]);
      ctx.fill();
    }
  }

  // faixas tracejadas entre as pistas
  ctx.fillStyle = "rgba(255,255,255,0.8)";

  const passo = 5;
  const inicio = Math.floor(e.dist / passo) * passo;

  for (let k = 0; k < 30; k += 1) {
    const s0 = inicio + k * passo - e.dist;
    const s1 = s0 + passo * 0.45;

    if (s1 < -2) continue;

    for (const lado of [-0.5, 0.5]) {
      const x = lado * L * 2;

      ruaPoligono(ctx, [ruaPonto(x - 0.07, s0), ruaPonto(x + 0.07, s0), ruaPonto(x + 0.07, s1), ruaPonto(x - 0.07, s1)]);
      ctx.fill();
    }
  }
}
//@@ARQUIVO js/rua/desenho/beira-da-rua.js
/* js/rua/desenho/beira-da-rua.js
   CORRE-CORRE: o que fica na beira da rua. Prédios, postes de luz, hidrantes, bancos, placas e árvores, sempre na mesma
   posição da rua (a posição vem de ruaRuido, por isso o cenário se repete igual a cada volta).
*/

// ----- Coisas na beira da rua (postes, árvores, prédios), na posição fixa da rua -----

// Prédio na beira da rua: fachada, janelas acesas ou apagadas, toldo e porta; muda a cada número n.
function ruaDesenharPredio(ctx, n, lado, z) {
  const j = ruaJogo;
  const h = 8 + Math.floor(ruaRuido(n * 3 + (lado > 0 ? 1 : 2)) * 12);
  const x = lado * (RUA.larguraPista * 1.5 + 3.2 + ruaRuido(n * 7) * 0.8);
  const base = ruaPonto(x, z);

  if (base.p < 0.035) return;

  const u = base.p * j.S;
  const larg = 6.5 * u;
  const alt = h * u;
  const x0 = lado < 0 ? base.x - larg : base.x;
  const tons = [[122, 92, 138], [92, 122, 138], [138, 106, 92], [92, 138, 114], [138, 138, 92], [106, 92, 138], [150, 90, 90]];
  const [r, g, b] = tons[Math.floor(ruaRuido(n * 13 + (lado > 0 ? 7 : 0)) * tons.length)];
  const face = ctx.createLinearGradient(x0, 0, x0 + larg, 0);

  face.addColorStop(lado < 0 ? 0 : 1, `rgb(${r * 0.7 | 0},${g * 0.7 | 0},${b * 0.7 | 0})`);
  face.addColorStop(lado < 0 ? 1 : 0, `rgb(${r},${g},${b})`);
  ctx.fillStyle = face;
  ctx.fillRect(x0, base.y - alt, larg, alt);

  // platibanda no alto
  ctx.fillStyle = `rgb(${r * 0.55 | 0},${g * 0.55 | 0},${b * 0.55 | 0})`;
  ctx.fillRect(x0 - larg * 0.02, base.y - alt, larg * 1.04, alt * 0.03);

  // janelas, algumas acesas
  const colunas = 3;
  const linhas = Math.max(2, h - 2);

  for (let c = 0; c < colunas; c += 1) {
    for (let l = 0; l < linhas; l += 1) {
      const acesa = ruaRuido(n * 31 + c * 7 + l * 3 + (lado > 0 ? 100 : 0)) > 0.65 - ruaNoite * 0.5;
      const wx = x0 + larg * (0.1 + c * 0.3);
      const wy = base.y - alt * (0.1 + (l + 1) / (linhas + 0.6) * 0.86) ;

      ctx.fillStyle = acesa ? "#ffe9a8" : "#2a3350";
      ctx.fillRect(wx, wy, larg * 0.2, alt * 0.04);
      ctx.fillStyle = "rgba(255,255,255,0.15)";
      ctx.fillRect(wx, wy, larg * 0.2, alt * 0.012);
    }
  }

  // loja no térreo: toldo colorido e vitrine acesa
  const toldo = ["#e0245e", "#2d9cdb", "#f2994a", "#27ae60", "#9b51e0"][Math.floor(ruaRuido(n * 17) * 5)];

  ctx.fillStyle = "#1c2236";
  ctx.fillRect(x0 + larg * 0.08, base.y - u * 2.2, larg * 0.84, u * 2.2);
  ctx.fillStyle = "rgba(255,225,150,0.6)";
  ctx.fillRect(x0 + larg * 0.12, base.y - u * 1.9, larg * 0.76, u * 1.3);
  ctx.fillStyle = toldo;
  ctx.fillRect(x0 + larg * 0.04, base.y - u * 2.45, larg * 0.92, u * 0.4);
  ctx.fillStyle = "rgba(255,255,255,0.35)";

  for (let k = 0; k < 6; k += 1) ctx.fillRect(x0 + larg * (0.04 + k * 0.1533), base.y - u * 2.45, larg * 0.0766, u * 0.4);
}

// Poste de luz da calçada, com a lâmpada brilhando à noite.
function ruaDesenharPosteLateral(ctx, lado, z) {
  const j = ruaJogo;
  const base = ruaPonto(lado * (RUA.larguraPista * 1.5 + 0.9), z);

  if (base.p < 0.04) return;

  const u = base.p * j.S;
  const alt = 5.2 * u;

  ruaSombra(ctx, base.x, base.y, u * 0.5);
  ctx.fillStyle = "#3b3f4e";
  ctx.fillRect(base.x - u * 0.06, base.y - alt, u * 0.12, alt);

  // braço curvo apontando para a rua e a lâmpada
  ctx.strokeStyle = "#3b3f4e";
  ctx.lineWidth = Math.max(1.5, u * 0.1);
  ctx.beginPath();
  ctx.moveTo(base.x, base.y - alt);
  ctx.quadraticCurveTo(base.x, base.y - alt - u * 0.5, base.x - lado * u * 0.9, base.y - alt - u * 0.35);
  ctx.stroke();

  const lx = base.x - lado * u * 0.9;
  const ly = base.y - alt - u * 0.3;
  ruaBrilho(lx, ly, u * (1.1 + ruaNoite * 2.2), "255,240,180");
  // cone de luz no chão à noite
  if (ruaNoite > 0.15) ruaBrilho(lx, base.y, u * 1.6, "255,230,150");
  ctx.fillStyle = "#fffbe0";
  ctx.fillRect(lx - u * 0.18, ly - u * 0.04, u * 0.36, u * 0.1);
}

// Itens de calçada que se repetem pelo cenário: hidrante, banco, placa de rua e lixeira.
function ruaDesenharMobiliario(ctx, lado, z, n) {
  const j = ruaJogo;
  const tipo = Math.floor(ruaRuido(n * 19) * 3);
  const base = ruaPonto(lado * (RUA.larguraPista * 1.5 + 1.5), z);

  if (base.p < 0.05) return;

  const u = base.p * j.S;

  ruaSombra(ctx, base.x, base.y, u * 0.6);

  if (tipo === 0) {
    // hidrante
    ctx.fillStyle = "#d62f2f";
    ruaRetangulo(ctx, base.x - u * 0.13, base.y - u * 0.55, u * 0.26, u * 0.55, u * 0.05);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(base.x, base.y - u * 0.55, u * 0.15, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(base.x - u * 0.22, base.y - u * 0.4, u * 0.44, u * 0.1);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(base.x - u * 0.08, base.y - u * 0.5, u * 0.05, u * 0.4);
  } else if (tipo === 1) {
    // banco de praça
    ctx.fillStyle = "#6b4a2a";
    ctx.fillRect(base.x - u * 0.55, base.y - u * 0.5, u * 1.1, u * 0.1);
    ctx.fillRect(base.x - u * 0.55, base.y - u * 0.3, u * 1.1, u * 0.1);
    ctx.fillStyle = "#3b3f4e";
    ctx.fillRect(base.x - u * 0.5, base.y - u * 0.5, u * 0.07, u * 0.5);
    ctx.fillRect(base.x + u * 0.43, base.y - u * 0.5, u * 0.07, u * 0.5);
    ctx.fillStyle = "#8a6339";
    ctx.fillRect(base.x - u * 0.55, base.y - u * 0.82, u * 1.1, u * 0.2);
  } else {
    // placa de rua
    ctx.fillStyle = "#555a69";
    ctx.fillRect(base.x - u * 0.04, base.y - u * 2.2, u * 0.08, u * 2.2);
    ctx.fillStyle = ["#2d7dd2", "#27ae60", "#e0245e"][n % 3];
    ruaRetangulo(ctx, base.x - u * 0.38, base.y - u * 2.45, u * 0.76, u * 0.5, u * 0.06);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.fillRect(base.x - u * 0.28, base.y - u * 2.28, u * 0.56, u * 0.07);
    ctx.fillRect(base.x - u * 0.2, base.y - u * 2.16, u * 0.4, u * 0.05);
  }
}

// Árvore da calçada com tronco, copa em camadas e sombra.
function ruaDesenharArvore(ctx, lado, z, n) {
  const j = ruaJogo;
  const base = ruaPonto(lado * (RUA.larguraPista * 1.5 + 1.8), z);

  if (base.p < 0.04) return;

  const u = base.p * j.S;
  const copa = (1.1 + ruaRuido(n) * 0.5) * u;

  ruaSombra(ctx, base.x, base.y, u * 0.9);
  ctx.fillStyle = "#5b3f2a";
  ctx.fillRect(base.x - u * 0.12, base.y - u * 2.2, u * 0.24, u * 2.2);

  for (const [dx, dy, r, cor] of [[-0.5, -2.9, 0.95, "#2f7d3a"], [0.5, -2.8, 0.9, "#2a7034"], [0, -3.6, 1, "#3a9347"], [-0.2, -3.2, 0.8, "#46a856"]]) {
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.arc(base.x + dx * copa, base.y + dy * u, r * copa, 0, Math.PI * 2);
    ctx.fill();
  }
}
//@@ARQUIVO js/rua/desenho/obstaculos-calcada.js
/* js/rua/desenho/obstaculos-calcada.js
   CORRE-CORRE: obstáculos de calçada e rua pequenos. Lixeira, pedestre e poste. Cada função recebe o obstáculo (o), o
   estado (e), o ponto na tela (b), a largura e altura em pixels (w, h) e os pixels por metro (u).
*/

// Lixeira verde com nervuras, tampa com alça e rodinhas.
function ruaObstaculoLixeira(ctx, o, e, b, w, h, u) {
  const corpo = ctx.createLinearGradient(b.x - w / 2, 0, b.x + w / 2, 0);

  corpo.addColorStop(0, "#1f6b37");
  corpo.addColorStop(0.4, "#3bb066");
  corpo.addColorStop(1, "#1a5a2e");
  ctx.fillStyle = corpo;
  ctx.beginPath();
  ctx.moveTo(b.x - w * 0.46, b.y - h * 0.9);
  ctx.lineTo(b.x - w * 0.38, b.y - h * 0.05);
  ctx.lineTo(b.x + w * 0.38, b.y - h * 0.05);
  ctx.lineTo(b.x + w * 0.46, b.y - h * 0.9);
  ctx.closePath();
  ctx.fill();

  // nervuras, tampa com alça e rodinhas
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = Math.max(1, u * 0.03);

  for (const k of [-0.2, 0, 0.2]) {
    ctx.beginPath();
    ctx.moveTo(b.x + w * k, b.y - h * 0.85);
    ctx.lineTo(b.x + w * k * 0.9, b.y - h * 0.1);
    ctx.stroke();
  }

  ctx.fillStyle = "#17492a";
  ruaRetangulo(ctx, b.x - w * 0.54, b.y - h, w * 1.08, h * 0.14, h * 0.05);
  ctx.fill();
  ctx.fillStyle = "#2a8a4c";
  ctx.fillRect(b.x - w * 0.16, b.y - h * 1.08, w * 0.32, h * 0.09);
  ctx.fillStyle = "#101216";
  ctx.beginPath();
  ctx.arc(b.x - w * 0.3, b.y - h * 0.03, h * 0.06, 0, Math.PI * 2);
  ctx.arc(b.x + w * 0.3, b.y - h * 0.03, h * 0.06, 0, Math.PI * 2);
  ctx.fill();
}

// Pessoa andando na pista: pernas e braços balançam, camisa, calça, cabelo e pele variam com o número da cor.
function ruaObstaculoPedestre(ctx, o, e, b, w, h, u) {
  const passo = Math.sin(e.tempo * 9 + o.fase);
  const camisa = ["#e0245e", "#2d9cdb", "#f2994a", "#9b51e0", "#27ae60", "#eb5757"][o.cor];
  const calca = ["#2b2f44", "#4a3b2a", "#1f3a5a"][o.cor % 3];
  const pele = ["#f1c27d", "#c68642", "#8d5524", "#ffdbac"][(o.cor + 1) % 4];

  // pernas e sapatos
  ctx.fillStyle = calca;
  ctx.fillRect(b.x - w * 0.3 + passo * w * 0.1, b.y - h * 0.48, w * 0.26, h * 0.44);
  ctx.fillRect(b.x + w * 0.04 - passo * w * 0.1, b.y - h * 0.48, w * 0.26, h * 0.44);
  ctx.fillStyle = "#15171c";
  ctx.fillRect(b.x - w * 0.34 + passo * w * 0.1, b.y - h * 0.05, w * 0.32, h * 0.05);
  ctx.fillRect(b.x + w * 0.02 - passo * w * 0.1, b.y - h * 0.05, w * 0.32, h * 0.05);

  // braços balançando
  ctx.fillStyle = camisa;
  ctx.fillRect(b.x - w * 0.5, b.y - h * 0.82 + passo * h * 0.03, w * 0.14, h * 0.32);
  ctx.fillRect(b.x + w * 0.36, b.y - h * 0.82 - passo * h * 0.03, w * 0.14, h * 0.32);
  ctx.fillStyle = pele;
  ctx.fillRect(b.x - w * 0.5, b.y - h * 0.5 + passo * h * 0.03, w * 0.14, h * 0.06);
  ctx.fillRect(b.x + w * 0.36, b.y - h * 0.5 - passo * h * 0.03, w * 0.14, h * 0.06);

  // tronco com sombra e gola
  const tronco = ctx.createLinearGradient(b.x - w * 0.38, 0, b.x + w * 0.38, 0);

  tronco.addColorStop(0, camisa);
  tronco.addColorStop(1, "rgba(0,0,0,0.35)");
  ctx.fillStyle = camisa;
  ruaRetangulo(ctx, b.x - w * 0.38, b.y - h * 0.84, w * 0.76, h * 0.4, w * 0.12);
  ctx.fill();
  ctx.fillStyle = tronco;
  ctx.globalAlpha = 0.4;
  ctx.fill();
  ctx.globalAlpha = 1;

  // cabeça, cabelo e rosto
  ctx.fillStyle = pele;
  ctx.beginPath();
  ctx.arc(b.x, b.y - h * 0.92, h * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ["#2a1a10", "#6b4a2a", "#111", "#c9a227"][o.cor % 4];
  ctx.beginPath();
  ctx.arc(b.x, b.y - h * 0.945, h * 0.105, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1b1b1b";
  ctx.fillRect(b.x - h * 0.05, b.y - h * 0.93, h * 0.025, h * 0.025);
  ctx.fillRect(b.x + h * 0.025, b.y - h * 0.93, h * 0.025, h * 0.025);
}

// Poste de rua baixo, com a faixa refletiva, a barra de cima e o brilho da lâmpada à noite.
function ruaObstaculoPoste(ctx, o, e, b, w, h, u) {
  const haste = ctx.createLinearGradient(b.x - w / 2, 0, b.x + w / 2, 0);

  haste.addColorStop(0, "#2d303c");
  haste.addColorStop(0.5, "#6a6f80");
  haste.addColorStop(1, "#2d303c");
  ctx.fillStyle = haste;
  ctx.fillRect(b.x - w * 0.3, b.y - h, w * 0.6, h);
  ctx.fillStyle = "#e0245e";
  ctx.fillRect(b.x - w * 0.31, b.y - h * 0.5, w * 0.62, h * 0.05);
  ctx.fillStyle = "#ffe9a8";
  ctx.fillRect(b.x - w * 0.31, b.y - h * 0.42, w * 0.62, h * 0.025);
  ctx.fillStyle = "#3b3f4e";
  ctx.fillRect(b.x - w * 0.8, b.y - h, w * 1.6, h * 0.04);

  ruaBrilho(b.x, b.y - h, w * (2.4 + ruaNoite * 2), "255,238,170");
}
//@@ARQUIVO js/rua/desenho/obstaculos-pista.js
/* js/rua/desenho/obstaculos-pista.js
   CORRE-CORRE: obstáculos de pista que pedem um movimento certo: a barreira alta (desliza por baixo), o buraco (pula por cima)
   e a moto rápida (troca de pista). Mesmos parâmetros dos outros arquivos de obstáculos.
*/

// Barreira alta de obra (passa-se por baixo deslizando): vigas, listras de perigo e luz de aviso.
function ruaObstaculoBarreira(ctx, o, e, b, w, h, u) {
  // barreira de obra suspensa: faixa listrada entre dois suportes; passa-se deslizando por baixo
  const piso = o.piso * u;
  const topo = o.alt * u;

  ctx.fillStyle = "#3b3f4e";
  ctx.fillRect(b.x - w * 0.5, b.y - topo, w * 0.07, topo);
  ctx.fillRect(b.x + w * 0.43, b.y - topo, w * 0.07, topo);
  ctx.fillStyle = "#ffcc1a";
  ctx.fillRect(b.x - w * 0.5, b.y - topo, w, topo - piso);
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x - w * 0.5, b.y - topo, w, topo - piso);
  ctx.clip();
  ctx.fillStyle = "#1c1d22";

  for (let k = -2; k < 10; k += 1) {
    const x0 = b.x - w * 0.5 + k * w * 0.2;

    ctx.beginPath();
    ctx.moveTo(x0, b.y - piso);
    ctx.lineTo(x0 + w * 0.1, b.y - piso);
    ctx.lineTo(x0 + w * 0.1 + (topo - piso) * 0.5, b.y - topo);
    ctx.lineTo(x0 + (topo - piso) * 0.5, b.y - topo);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  for (const dx of [-0.3, 0.3]) {
    const lx = b.x + w * dx;
    const piscando = Math.sin(e.tempo * 8 + (dx > 0 ? 3 : 0)) > 0;

    ctx.fillStyle = piscando ? "#ff7a1a" : "#7a3a10";
    ctx.beginPath();
    ctx.arc(lx, b.y - topo - u * 0.08, u * 0.1, 0, Math.PI * 2);
    ctx.fill();

    if (piscando) ruaBrilho(lx, b.y - topo - u * 0.08, u * 0.8, "255,140,40");
  }
}

// Buraco no asfalto (pula-se por cima): borda quebrada, fundo escuro e pedrinhas.
function ruaObstaculoBuraco(ctx, o, e, b, w, h, u) {
  const z = o.s - e.dist;
  const x = ruaXDaPista(o.pista);

  const fundo = ruaPonto(x, z + o.prof / 2);
  const rx = w * 0.5;
  const ry = Math.max(2, (b.y - fundo.y) * 0.5 + u * 0.05);

  ctx.fillStyle = "#6e7180";
  ctx.beginPath();
  ctx.ellipse(b.x, (b.y + fundo.y) / 2, rx * 1.08, ry * 1.2, 0, 0, Math.PI * 2);
  ctx.fill();

  const g = ctx.createRadialGradient(b.x, (b.y + fundo.y) / 2, 0, b.x, (b.y + fundo.y) / 2, rx);

  g.addColorStop(0, "#050507");
  g.addColorStop(1, "#1a1b22");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(b.x, (b.y + fundo.y) / 2, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // cones de aviso nas pontas
  for (const dx of [-0.55, 0.55]) {
    const cx = b.x + w * dx;

    ctx.fillStyle = "#ff6a1a";
    ctx.beginPath();
    ctx.moveTo(cx - u * 0.13, b.y);
    ctx.lineTo(cx + u * 0.13, b.y);
    ctx.lineTo(cx, b.y - u * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - u * 0.09, b.y - u * 0.3, u * 0.18, u * 0.07);
  }
}

// Moto rápida vista de trás: rodas, corpo, piloto de capacete e farol.
function ruaObstaculoMoto(ctx, o, e, b, w, h, u) {
  // moto de frente: roda, farol forte, guidão, corpo e o piloto inclinado
  ruaRoda(ctx, b.x, b.y - h * 0.18, h * 0.2);
  ctx.fillStyle = "#c91f3a";
  ruaRetangulo(ctx, b.x - w * 0.22, b.y - h * 0.62, w * 0.44, h * 0.4, w * 0.1);
  ctx.fill();
  ctx.fillStyle = "#1b1d27";
  ctx.fillRect(b.x - w * 0.62, b.y - h * 0.72, w * 1.24, h * 0.07);
  ctx.fillStyle = "#2b3350";
  ruaRetangulo(ctx, b.x - w * 0.3, b.y - h * 1.02, w * 0.6, h * 0.42, w * 0.12);
  ctx.fill();
  ctx.fillStyle = "#f1c27d";
  ctx.beginPath();
  ctx.arc(b.x, b.y - h * 1.1, h * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e0e3ee";
  ctx.beginPath();
  ctx.arc(b.x, b.y - h * 1.13, h * 0.15, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff6c8";
  ctx.beginPath();
  ctx.arc(b.x, b.y - h * 0.55, h * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ruaBrilho(b.x, b.y - h * 0.55, w * (1.2 + ruaNoite), "255,250,210");
}
//@@ARQUIVO js/rua/desenho/veiculos.js
/* js/rua/desenho/veiculos.js
   CORRE-CORRE: os dois veículos grandes, o carro e o caminhão, vistos de trás, com rodas, lataria, vidros, faróis e placa.
   Mesmos parâmetros dos outros arquivos de obstáculos.
*/

// Carro visto de trás: rodas, lataria com degradê, cabine, para-brisa com reflexo, espelhos, lanternas e placa.
function ruaObstaculoCarro(ctx, o, e, b, w, h, u) {
  const cor = ["#d6314a", "#2d7dd2", "#f2b134", "#35b36b", "#8e5bd9", "#e8e8ee"][o.cor];

  ruaRoda(ctx, b.x - w * 0.31, b.y - h * 0.1, h * 0.1);
  ruaRoda(ctx, b.x + w * 0.31, b.y - h * 0.1, h * 0.1);
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(b.x - w * 0.46, b.y - h * 0.2, w * 0.92, h * 0.12);

  const lataria = ctx.createLinearGradient(0, b.y - h * 0.65, 0, b.y - h * 0.1);

  lataria.addColorStop(0, cor);
  lataria.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx.fillStyle = cor;
  ruaRetangulo(ctx, b.x - w / 2, b.y - h * 0.62, w, h * 0.5, w * 0.1);
  ctx.fill();
  ctx.fillStyle = lataria;
  ctx.globalAlpha = 0.45;
  ctx.fill();
  ctx.globalAlpha = 1;

  // cabine, para-brisa com reflexo e espelhos
  ctx.fillStyle = cor;
  ruaRetangulo(ctx, b.x - w * 0.4, b.y - h, w * 0.8, h * 0.46, w * 0.14);
  ctx.fill();

  const vidro = ctx.createLinearGradient(b.x - w * 0.3, b.y - h * 0.95, b.x + w * 0.3, b.y - h * 0.6);

  vidro.addColorStop(0, "#9ec9ff");
  vidro.addColorStop(0.45, "#223552");
  vidro.addColorStop(1, "#0f1a2c");
  ctx.fillStyle = vidro;
  ruaRetangulo(ctx, b.x - w * 0.33, b.y - h * 0.94, w * 0.66, h * 0.33, w * 0.08);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.moveTo(b.x - w * 0.2, b.y - h * 0.94);
  ctx.lineTo(b.x - w * 0.05, b.y - h * 0.94);
  ctx.lineTo(b.x - w * 0.18, b.y - h * 0.62);
  ctx.lineTo(b.x - w * 0.3, b.y - h * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = cor;
  ctx.fillRect(b.x - w * 0.56, b.y - h * 0.7, w * 0.1, h * 0.07);
  ctx.fillRect(b.x + w * 0.46, b.y - h * 0.7, w * 0.1, h * 0.07);

  // faróis com brilho, grade e placa
  for (const dx of [-0.36, 0.36]) {
    const fx = b.x + w * dx;
    ruaBrilho(fx, b.y - h * 0.4, w * (0.3 + ruaNoite * 0.5), "255,250,210");
    ctx.fillStyle = "#fff6c8";
    ruaRetangulo(ctx, fx - w * 0.1, b.y - h * 0.46, w * 0.2, h * 0.1, h * 0.03);
    ctx.fill();
  }

  ctx.fillStyle = "#14161c";
  ctx.fillRect(b.x - w * 0.2, b.y - h * 0.42, w * 0.4, h * 0.12);
  ctx.fillStyle = "#f4f1da";
  ctx.fillRect(b.x - w * 0.11, b.y - h * 0.24, w * 0.22, h * 0.07);
  ctx.fillStyle = "#14161c";
  ctx.fillRect(b.x - w * 0.5, b.y - h * 0.14, w, h * 0.06);
}

// Caminhão: cabine com para-brisa e carroceria comprida ao fundo.
function ruaObstaculoCaminhao(ctx, o, e, b, w, h, u) {
  const j = ruaJogo;
  const z = o.s - e.dist;
  const x = ruaXDaPista(o.pista);

  // caminhão: cabine com para-brisa e a carroceria comprida ao fundo
  const fundo = ruaPonto(x, z + o.prof / 2);
  const wf = o.larg * fundo.p * j.S;
  const hf = o.alt * fundo.p * j.S;
  const cor = ["#d6314a", "#2d7dd2", "#f2b134", "#35b36b", "#8e5bd9", "#555a66"][o.cor];

  // teto da carroceria
  ctx.fillStyle = "#cfd3de";
  ruaPoligono(ctx, [{ x: b.x - w / 2, y: b.y - h * 0.95 }, { x: fundo.x - wf / 2, y: fundo.y - hf }, { x: fundo.x + wf / 2, y: fundo.y - hf }, { x: b.x + w / 2, y: b.y - h * 0.95 }]);
  ctx.fill();

  ruaRoda(ctx, b.x - w * 0.33, b.y - h * 0.08, h * 0.08);
  ruaRoda(ctx, b.x + w * 0.33, b.y - h * 0.08, h * 0.08);
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(b.x - w * 0.46, b.y - h * 0.16, w * 0.92, h * 0.1);

  // frente
  const frente = ctx.createLinearGradient(0, b.y - h * 0.95, 0, b.y);

  frente.addColorStop(0, cor);
  frente.addColorStop(1, "rgba(0,0,0,0.5)");
  ctx.fillStyle = cor;
  ruaRetangulo(ctx, b.x - w / 2, b.y - h * 0.95, w, h * 0.9, w * 0.05);
  ctx.fill();
  ctx.fillStyle = frente;
  ctx.globalAlpha = 0.35;
  ctx.fill();
  ctx.globalAlpha = 1;

  const vidro = ctx.createLinearGradient(b.x - w * 0.4, b.y - h * 0.85, b.x + w * 0.4, b.y - h * 0.5);

  vidro.addColorStop(0, "#a8d0ff");
  vidro.addColorStop(0.4, "#243756");
  vidro.addColorStop(1, "#0e1829");
  ctx.fillStyle = vidro;
  ruaRetangulo(ctx, b.x - w * 0.4, b.y - h * 0.86, w * 0.8, h * 0.32, w * 0.05);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  ctx.beginPath();
  ctx.moveTo(b.x - w * 0.28, b.y - h * 0.86);
  ctx.lineTo(b.x - w * 0.1, b.y - h * 0.86);
  ctx.lineTo(b.x - w * 0.24, b.y - h * 0.54);
  ctx.lineTo(b.x - w * 0.4, b.y - h * 0.54);
  ctx.closePath();
  ctx.fill();

  // grade, faróis, para-choque e placa
  ctx.fillStyle = "#14161c";
  ctx.fillRect(b.x - w * 0.3, b.y - h * 0.46, w * 0.6, h * 0.22);

  for (let k = 0; k < 5; k += 1) {
    ctx.fillStyle = "#8d93a3";
    ctx.fillRect(b.x - w * 0.27, b.y - h * 0.44 + k * h * 0.04, w * 0.54, h * 0.012);
  }

  for (const dx of [-0.42, 0.42]) {
    const fx = b.x + w * dx;
    ruaBrilho(fx, b.y - h * 0.36, w * (0.3 + ruaNoite * 0.5), "255,250,210");
    ctx.fillStyle = "#fff6c8";
    ruaRetangulo(ctx, fx - w * 0.07, b.y - h * 0.42, w * 0.14, h * 0.1, h * 0.03);
    ctx.fill();
  }

  ctx.fillStyle = "#c9ccd6";
  ctx.fillRect(b.x - w * 0.5, b.y - h * 0.2, w, h * 0.09);
  ctx.fillStyle = "#f4f1da";
  ctx.fillRect(b.x - w * 0.1, b.y - h * 0.18, w * 0.2, h * 0.05);
}
//@@ARQUIVO js/rua/desenho/obstaculos.js
/* js/rua/desenho/obstaculos.js
   CORRE-CORRE: obstáculos, parte 1. A roda (usada pelos veículos), a função que escolhe o desenho de cada tipo de obstáculo
   e a tabela que liga o tipo ao seu desenho. Os desenhos em si ficam em obstaculos-calcada.js, obstaculos-pista.js e veiculos.js.
*/

// Roda de veículo vista de frente: pneu escuro e calota.
function ruaRoda(ctx, x, y, r) {
  ctx.fillStyle = "#111318";
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.42, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#8d93a3";
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.1, r * 0.17, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
}


// Desenha um obstáculo na posição certa da perspectiva: sombra no chão e depois o desenho do seu tipo.
// Cada desenho recebe b (ponto na tela), w e h (largura e altura em pixels) e u (pixels por metro).
function ruaDesenharObstaculo(ctx, o, e) {
  const j = ruaJogo;
  const z = o.s - e.dist;
  const x = ruaXDaPista(o.pista);
  const b = ruaPonto(x, z - o.prof / 2);
  const u = b.p * j.S;
  const w = o.larg * u;
  const h = o.alt * u;

  if (b.p < 0.04) return;      // longe demais: nem aparece ainda

  ruaSombra(ctx, b.x, b.y, w * 0.75);

  const desenho = RUA_DESENHO_DO_OBSTACULO[o.tipo] || ruaObstaculoCaminhao;

  desenho(ctx, o, e, b, w, h, u);
}

// Tipo do obstáculo -> função que o desenha (o caminhão é o desenho padrão)
const RUA_DESENHO_DO_OBSTACULO = {
  lixeira: ruaObstaculoLixeira,
  pedestre: ruaObstaculoPedestre,
  poste: ruaObstaculoPoste,
  carro: ruaObstaculoCarro,
  barreira: ruaObstaculoBarreira,
  buraco: ruaObstaculoBuraco,
  moto: ruaObstaculoMoto,
  caminhao: ruaObstaculoCaminhao,
};
//@@ARQUIVO js/rua/desenho/moedas-itens.js
/* js/rua/desenho/moedas-itens.js
   CORRE-CORRE: coisas para pegar na pista. A moeda girando e as habilidades (escudo azul, ímã rosa, super pulo verde, dobro
   dourado) com seus ícones.
*/

// Moeda girando com brilho; some quando é coletada.
function ruaDesenharMoeda(ctx, m, e) {
  const z = m.s - e.dist;
  const b = ruaPonto(m.x === undefined ? ruaXDaPista(m.pista) : m.x, z);

  if (b.p < 0.05 || z < -2) return;

  const u = b.p * ruaJogo.S;
  const larg = Math.max(0.2, Math.abs(Math.cos(e.tempo * 5 + m.s)));
  const y = b.y - m.y * u;
  const halo = ctx.createRadialGradient(b.x, y, 0, b.x, y, u * 0.6);

  halo.addColorStop(0, "rgba(255,220,90,0.45)");
  halo.addColorStop(1, "rgba(255,220,90,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(b.x - u * 0.6, y - u * 0.6, u * 1.2, u * 1.2);

  const g = ctx.createLinearGradient(b.x - u * 0.3, y - u * 0.3, b.x + u * 0.3, y + u * 0.3);

  g.addColorStop(0, "#fff08a");
  g.addColorStop(1, "#e0a200");
  ctx.fillStyle = g;
  ctx.strokeStyle = "#a87400";
  ctx.lineWidth = Math.max(1, u * 0.06);
  ctx.beginPath();
  ctx.ellipse(b.x, y, u * 0.3 * larg, u * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(168,116,0,0.6)";
  ctx.fillRect(b.x - u * 0.03 * larg, y - u * 0.16, u * 0.06 * larg, u * 0.32);

  // brilhinho que pisca
  const brilha = Math.max(0, Math.sin(e.tempo * 6 + m.s * 3));

  if (brilha > 0.6) {
    ctx.strokeStyle = `rgba(255,255,255,${((brilha - 0.6) * 2.5).toFixed(3)})`;
    ctx.lineWidth = Math.max(1, u * 0.03);
    ctx.beginPath();
    ctx.moveTo(b.x + u * 0.2, y - u * 0.34);
    ctx.lineTo(b.x + u * 0.2, y - u * 0.14);
    ctx.moveTo(b.x + u * 0.1, y - u * 0.24);
    ctx.lineTo(b.x + u * 0.3, y - u * 0.24);
    ctx.stroke();
  }
}

// ----- Habilidades para pegar na estrada -----

const RUA_COR_ITEM = { escudo: "#2f9bff", ima: "#e0245e", superpulo: "#2fcf7a", dobro: "#ffb52e" };

// Desenha o ícone redondo de uma habilidade (usado na rua e na tela)
function ruaIconeItem(ctx, tipo, x, y, r) {
  const cor = RUA_COR_ITEM[tipo];
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);

  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.25, cor);
  g.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = g;
  ctx.globalAlpha = 0.6;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(1.5, r * 0.12);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#ffffff";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (tipo === "escudo") {
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.55);
    ctx.lineTo(x + r * 0.45, y - r * 0.32);
    ctx.quadraticCurveTo(x + r * 0.45, y + r * 0.35, x, y + r * 0.58);
    ctx.quadraticCurveTo(x - r * 0.45, y + r * 0.35, x - r * 0.45, y - r * 0.32);
    ctx.closePath();
    ctx.fill();
  } else if (tipo === "ima") {
    ctx.lineWidth = r * 0.26;
    ctx.beginPath();
    ctx.arc(x, y + r * 0.05, r * 0.36, Math.PI, 0);
    ctx.lineTo(x + r * 0.36, y + r * 0.4);
    ctx.moveTo(x - r * 0.36, y + r * 0.05);
    ctx.lineTo(x - r * 0.36, y + r * 0.4);
    ctx.stroke();
    ctx.fillStyle = "#ffe0e6";
    ctx.fillRect(x - r * 0.5, y + r * 0.28, r * 0.28, r * 0.2);
    ctx.fillRect(x + r * 0.22, y + r * 0.28, r * 0.28, r * 0.2);
  } else if (tipo === "superpulo") {
    ctx.lineWidth = r * 0.2;

    for (const dy of [-0.12, 0.26]) {
      ctx.beginPath();
      ctx.moveTo(x - r * 0.4, y + r * (dy + 0.2));
      ctx.lineTo(x, y + r * (dy - 0.18));
      ctx.lineTo(x + r * 0.4, y + r * (dy + 0.2));
      ctx.stroke();
    }
  } else {
    ctx.font = `bold ${Math.round(r * 1.05)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("x2", x, y + r * 0.05);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }
}

// Habilidade flutuando na pista, com sombra, brilho e ícone.
function ruaDesenharItem(ctx, it, e) {
  const z = it.s - e.dist;
  const b = ruaPonto(ruaXDaPista(it.pista), z);

  if (b.p < 0.05 || z < -2) return;

  const u = b.p * ruaJogo.S;
  const y = b.y - (it.y + Math.sin(e.tempo * 4 + it.s) * 0.12) * u;

  ruaSombra(ctx, b.x, b.y, u * 0.35);
  ruaBrilho(b.x, y, u * 1.1, "255,255,255");
  ruaIconeItem(ctx, it.tipo, b.x, y, u * 0.42);
}
//@@ARQUIVO js/rua/desenho/corredor-pose.js
/* js/rua/desenho/corredor-pose.js
   CORRE-CORRE: o corredor (visto de costas), parte 1. A perna/braço de duas partes, a poeira dos pés, o cálculo da pose do
   quadro (passada, quique, inclinação, queda, deslize) e as transformações do corpo. As partes seguintes ficam em
   corredor-pernas-tronco.js, corredor-mochila-bracos.js e corredor-cabeca.js; corredor.js junta tudo.
   As variáveis calculadas aqui passam de uma parte para outra pelo objeto P.
*/

// Perna ou braço com duas partes (articulação no meio) e contorno escuro.
function ruaMembro(ctx, x0, y0, x1, y1, x2, y2, larg, cor) {
  ctx.strokeStyle = cor;
  ctx.lineWidth = larg;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// Nuvenzinhas de poeira atrás dos pés quando o corredor está correndo no chão.
function ruaDesenharPoeira(ctx, e, base, u) {
  const q = e.jogador;

  if (!q.noChao || e.estado !== "jogando") return;

  const ph = q.passo * 2.2;

  for (let k = 0; k < 7; k += 1) {
    const idade = (((ph / Math.PI) + k / 7 * 2) % 2) / 2;       // 0 recém-saída, 1 sumindo
    const lado = k % 2 ? 1 : -1;
    const px = base.x + lado * u * (0.2 + idade * 0.5);
    const py = base.y - u * (0.05 + idade * 0.35);
    const r = u * (0.07 + idade * 0.16);

    ctx.fillStyle = `rgba(215,205,190,${(0.5 * (1 - idade)).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
}


// Calcula a pose do quadro (passada, quique, inclinação, queda) e desenha o anel no chão e as auras das habilidades.
function ruaCorredorPreparar(ctx, e, P) {
  const j = ruaJogo;
  const q = e.jogador;
  const queda = e.estado === "fim" ? ruaQueda(e) : null;          // cena de batida: o corredor é jogado para trás e cai
  const qy = queda ? queda.y : q.y;
  const base = ruaPonto((q.x - 1) * RUA.larguraPista, queda ? queda.z : 0);
  const u = j.S;
  const parado = j.estado === "inicio";
  const ph = parado ? e.tempo * 9 : queda ? e.tempo * 22 : q.passo * 2.2;
  const s = Math.sin(ph);
  const c = Math.cos(ph);
  const noAr = queda ? true : !q.noChao;
  const h = RUA.corpo.alt * u;
  const quique = noAr ? 0 : Math.abs(c) * u * 0.09;            // sobe e desce a cada passada
  const lado = Math.max(-1, Math.min(1, (q.pista - q.x)));      // inclina na direção da troca de pista
  const inclina = lado * 0.22 + (noAr ? 0 : s * 0.05) + Math.sin(e.tempo * 40) * 0.16 * Math.min(1, (q.sacode || 0) / 0.3);
  const frente = noAr ? 0.18 : 0.12 + Math.min(0.1, (e.vel - 15) / 200);
  const subida = noAr ? Math.max(-1, Math.min(1, q.vy / 11)) : 0;
  const OL = Math.max(1.5, u * 0.035);                          // espessura do contorno escuro
  const CONTORNO = "#07131d";

  // marcador no chão: anel que deixa o corredor fácil de achar no meio do trânsito
  const anel = 0.55 + 0.15 * Math.sin(e.tempo * 5);

  ctx.strokeStyle = `rgba(80,235,255,${anel.toFixed(3)})`;
  ctx.lineWidth = Math.max(1.5, u * 0.05);
  ctx.beginPath();
  ctx.ellipse(base.x, base.y, u * 0.62, u * 0.19, 0, 0, Math.PI * 2);
  ctx.stroke();

  ruaSombra(ctx, base.x, base.y, u * 0.55 * (1 - Math.min(0.6, qy / 3)));
  ruaDesenharPoeira(ctx, e, base, u);

  // auras das habilidades ativas (atrás do corredor)
  const centroY = base.y - qy * u - h * 0.5;

  ruaBrilho(base.x, centroY, u * 0.95, "90,230,255");

  if (e.efeitos.dobro > 0) ruaBrilho(base.x, centroY, u * 1.5, "255,200,60");
  if (e.efeitos.superpulo > 0) ruaBrilho(base.x, base.y - qy * u, u * (noAr ? 1.8 : 1.1), "60,255,140");
  if (e.efeitos.ima > 0) {
    ctx.strokeStyle = `rgba(255,70,110,${(0.35 + 0.25 * Math.sin(e.tempo * 8)).toFixed(3)})`;
    ctx.lineWidth = Math.max(1.5, u * 0.06);

    for (let k = 0; k < 3; k += 1) {
      const t = ((e.tempo * 1.4 + k / 3) % 1);

      ctx.beginPath();
      ctx.arc(base.x, centroY, u * (0.5 + t * 1.6), 0, Math.PI * 2);
      ctx.globalAlpha = 1 - t;
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
  }

  const bx = base.x;
  const by = base.y - qy * u - quique;
  const quadril = { x: bx, y: by - h * 0.5 };
  const ombroY = by - h * 0.82;

  Object.assign(P, { q, queda, qy, base, u, ph, s, c, noAr, h, lado, inclina, frente, subida, OL, CONTORNO, bx, by, quadril, ombroY });
}

// Abre as transformações do corpo: um pouco maior que a caixa de colisão, caído na batida, deslizando, tronco inclinado.
function ruaCorredorTransformar(ctx, e, P) {
  const { q, queda, base, h, lado, inclina, bx, by, quadril } = P;

  // o corredor é desenhado um pouco maior do que a caixa de colisão, para ser bem visível
  ctx.save();
  ctx.translate(base.x, base.y);
  ctx.scale(1.18, 1.18);
  ctx.translate(-base.x, -base.y);

  // caído: gira em volta do quadril até ficar deitado de lado
  if (queda) {
    const gy = by - h * 0.5;

    ctx.translate(bx, gy);
    ctx.rotate(queda.rot);
    ctx.translate(-bx, -gy);
  }

  // deslizando: o corpo encolhe e se joga para trás, quase deitado
  const desliza = q.desliza > 0 ? Math.min(1, q.desliza / 0.12, (RUA.tempoDeslize - q.desliza) / 0.08 + 0.2) : 0;

  ctx.save();

  if (desliza > 0) {
    ctx.translate(bx, base.y);
    ctx.scale(1, 1 - 0.45 * desliza);
    ctx.translate(-bx, -base.y);
  }

  // todo o tronco gira um pouco em volta do quadril
  ctx.save();
  ctx.translate(quadril.x, quadril.y);
  ctx.rotate(inclina);
  ctx.translate(-quadril.x, -quadril.y);
}
//@@ARQUIVO js/rua/desenho/corredor-pernas-tronco.js
/* js/rua/desenho/corredor-pernas-tronco.js
   CORRE-CORRE: o corredor, parte 2. Pernas (calça, joelheira, tênis) e o moletom do tronco. Lê as variáveis da pose do
   objeto P (calculado em corredor-pose.js).
*/

// Pernas: calça com listra e joelheira, meia, tênis com cadarço e sola.
function ruaCorredorPernas(ctx, e, P) {
  const { u, s, noAr, h, OL, CONTORNO, bx, by, quadril } = P;

  // pernas: calça com listra e joelheira, meia, tênis com cadarço e sola
  for (const [dx, fase] of [[-0.16, 1], [0.16, -1]]) {
    const f = noAr ? (dx < 0 ? 0.9 : -0.5) : s * fase;           // -1 apoiada atrás ... 1 levantada
    const levanta = Math.max(0, f);
    const empurra = Math.max(0, -f);
    const hx = bx + dx * u;
    const hy = quadril.y;
    const joelhoX = hx + dx * u * (0.4 + levanta * 0.3);
    const joelhoY = hy + h * (0.24 - levanta * 0.12);
    const peX = hx + dx * u * (0.25 + levanta * 0.15);
    const peY = by - levanta * h * 0.26 - (noAr && dx < 0 ? h * 0.2 : 0);
    const pe = { x: peX, y: Math.min(by, peY) };
    const tx = pe.x;
    const ty = pe.y - u * 0.08;

    ruaMembro(ctx, hx, hy, joelhoX, joelhoY, tx, ty, u * 0.2 + OL * 2, CONTORNO);
    ruaMembro(ctx, hx, hy, joelhoX, joelhoY, tx, ty, u * 0.2, "#2a3358");
    ruaMembro(ctx, hx, hy, joelhoX, joelhoY, tx, ty, u * 0.1, "#46559a");
    ruaMembro(ctx, hx + dx * u * 0.08, hy, joelhoX + dx * u * 0.07, joelhoY, tx + dx * u * 0.05, ty, Math.max(1, u * 0.025), "#e8eefc");

    // joelheira
    ctx.fillStyle = "#1b2140";
    ctx.strokeStyle = CONTORNO;
    ctx.lineWidth = OL;
    ctx.beginPath();
    ctx.arc(joelhoX, joelhoY, u * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // meia branca com listra
    ruaMembro(ctx, tx, ty, tx, ty + u * 0.01, tx, ty + u * 0.05, u * 0.15, "#f2f4fa");

    // tênis: quando a perna empurra o chão a sola aparece, quando levanta a ponta desce
    ctx.save();
    ctx.translate(pe.x, pe.y);
    ctx.rotate(empurra * 0.5 * -Math.sign(dx) * 0.4 - levanta * 0.25);
    ruaRetangulo(ctx, -u * 0.17, -u * 0.12, u * 0.34, u * (0.15 + empurra * 0.04), u * 0.07);
    ctx.fillStyle = "#fbfbfd";
    ctx.fill();
    ctx.strokeStyle = CONTORNO;
    ctx.lineWidth = OL;
    ctx.stroke();
    ctx.fillStyle = "#e0245e";
    ruaRetangulo(ctx, -u * 0.17, -u * 0.12, u * 0.34, u * 0.06, u * 0.05);
    ctx.fill();
    ctx.strokeStyle = "#9aa3bd";
    ctx.lineWidth = Math.max(1, u * 0.02);

    for (const k of [-0.05, 0.02, 0.09]) {
      ctx.beginPath();
      ctx.moveTo(-u * 0.07, -u * 0.04 + k * u * 0.4);
      ctx.lineTo(u * 0.07, -u * 0.04 + k * u * 0.4);
      ctx.stroke();
    }

    ctx.fillStyle = "#14161d";
    ctx.fillRect(-u * 0.18, u * 0.02 + empurra * u * 0.02, u * 0.36, u * 0.045);
    ctx.fillStyle = "#e0245e";
    ctx.fillRect(-u * 0.18, u * 0.065 + empurra * u * 0.02, u * 0.36, u * 0.015);
    ctx.restore();
  }
}

// Moletom: tronco com contorno, brilho, dobras, barra elástica, zíper, costura e faixas refletivas.
function ruaCorredorTronco(ctx, e, P) {
  const { u, s, c, h, frente, OL, CONTORNO, bx, quadril, ombroY } = P;

  // moletom: tronco com contorno, brilho, dobras, barra elástica e zíper
  const topoY = ombroY - u * 0.02 * (frente * 4);
  const tronco = ctx.createLinearGradient(bx - u * 0.38, 0, bx + u * 0.38, 0);

  tronco.addColorStop(0, "#0b8895");
  tronco.addColorStop(0.3, "#38e6f5");
  tronco.addColorStop(0.7, "#27c5d6");
  tronco.addColorStop(1, "#0b8895");
  ctx.beginPath();
  ctx.moveTo(bx - u * 0.36 + s * u * 0.02, topoY);
  ctx.quadraticCurveTo(bx, topoY - u * 0.1, bx + u * 0.36 + s * u * 0.02, topoY);
  ctx.lineTo(bx + u * 0.3, quadril.y + u * 0.08);
  ctx.quadraticCurveTo(bx, quadril.y + u * 0.18 + c * u * 0.02, bx - u * 0.3, quadril.y + u * 0.08);
  ctx.closePath();
  ctx.fillStyle = tronco;
  ctx.fill();
  ctx.strokeStyle = CONTORNO;
  ctx.lineWidth = OL * 1.3;
  ctx.stroke();

  // barra elástica na cintura
  ctx.fillStyle = "#0a6f7b";
  ruaRetangulo(ctx, bx - u * 0.3, quadril.y + u * 0.01, u * 0.6, u * 0.1, u * 0.04);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,40,50,0.6)";
  ctx.lineWidth = Math.max(1, u * 0.02);

  for (let k = 1; k < 8; k += 1) {
    ctx.beginPath();
    ctx.moveTo(bx - u * 0.3 + k * u * 0.075, quadril.y + u * 0.02);
    ctx.lineTo(bx - u * 0.3 + k * u * 0.075, quadril.y + u * 0.1);
    ctx.stroke();
  }

  // costura central, dobras e faixas refletivas nas costas
  ctx.strokeStyle = "rgba(0,70,80,0.45)";
  ctx.lineWidth = Math.max(1, u * 0.03);
  ctx.beginPath();
  ctx.moveTo(bx + s * u * 0.04, topoY + h * 0.06);
  ctx.lineTo(bx + s * u * 0.03, quadril.y);
  ctx.moveTo(bx - u * 0.22, quadril.y - h * 0.1);
  ctx.quadraticCurveTo(bx, quadril.y - h * 0.04 + c * u * 0.03, bx + u * 0.22, quadril.y - h * 0.1);
  ctx.stroke();
  ctx.fillStyle = "rgba(235,255,255,0.85)";
  ctx.fillRect(bx - u * 0.33, topoY + h * 0.2, u * 0.66, u * 0.05);
  ctx.fillRect(bx - u * 0.32, topoY + h * 0.27, u * 0.64, u * 0.03);

  Object.assign(P, { topoY });
}
//@@ARQUIVO js/rua/desenho/corredor-mochila-bracos.js
/* js/rua/desenho/corredor-mochila-bracos.js
   CORRE-CORRE: o corredor, parte 3. Mochila, capuz e braços (que balançam ao correr). Lê as variáveis da pose do objeto P.
*/

// Mochila por cima das costas: bolso, zíper, fivela, faixa refletiva e alças nos ombros.
function ruaCorredorMochila(ctx, e, P) {
  const { u, ph, noAr, h, subida, OL, CONTORNO, bx, ombroY, topoY } = P;

  // mochila por cima das costas: bolso, zíper, fivela e faixa refletiva
  const atraso = noAr ? subida * u * 0.05 : Math.sin(ph - 0.9) * u * 0.035;
  const mt = ombroY + u * 0.14 - atraso;
  const mochila = ctx.createLinearGradient(bx - u * 0.27, 0, bx + u * 0.27, 0);

  mochila.addColorStop(0, "#d86400");
  mochila.addColorStop(0.35, "#ffa23c");
  mochila.addColorStop(1, "#c95a00");
  ctx.fillStyle = mochila;
  ruaRetangulo(ctx, bx - u * 0.27, mt, u * 0.54, h * 0.3, u * 0.1);
  ctx.fill();
  ctx.strokeStyle = CONTORNO;
  ctx.lineWidth = OL * 1.2;
  ctx.stroke();
  ctx.fillStyle = "#b45000";
  ruaRetangulo(ctx, bx - u * 0.2, mt + h * 0.14, u * 0.4, h * 0.13, u * 0.05);
  ctx.fill();
  ctx.strokeStyle = "#5d2a00";
  ctx.lineWidth = Math.max(1, u * 0.02);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx - u * 0.17, mt + h * 0.16);
  ctx.lineTo(bx + u * 0.17, mt + h * 0.16);
  ctx.stroke();
  ctx.fillStyle = "#f4f4f8";
  ctx.fillRect(bx - u * 0.27, mt + h * 0.09, u * 0.54, u * 0.03);
  ctx.fillStyle = "#3b3f4e";
  ctx.fillRect(bx - u * 0.025, mt + h * 0.15, u * 0.05, u * 0.05);
  ctx.fillStyle = "#ffd08a";
  ctx.fillRect(bx - u * 0.2, mt + u * 0.04, u * 0.06, h * 0.07);

  // alças da mochila sobre os ombros
  ctx.fillStyle = "#2b2f3d";
  ctx.fillRect(bx - u * 0.2, topoY + u * 0.01, u * 0.07, u * 0.16);
  ctx.fillRect(bx + u * 0.13, topoY + u * 0.01, u * 0.07, u * 0.16);
}

// Capuz com contorno e cordões soltos.
function ruaCorredorCapuz(ctx, e, P) {
  const { u, s, OL, CONTORNO, bx, topoY } = P;

  // capuz com contorno e cordões soltos
  ctx.fillStyle = "#0a7480";
  ctx.beginPath();
  ctx.ellipse(bx, topoY - u * 0.02, u * 0.25, u * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = CONTORNO;
  ctx.lineWidth = OL;
  ctx.stroke();
  ctx.strokeStyle = "#f4f4f8";
  ctx.lineWidth = Math.max(1, u * 0.025);

  for (const dx of [-0.07, 0.07]) {
    ctx.beginPath();
    ctx.moveTo(bx + dx * u, topoY + u * 0.04);
    ctx.quadraticCurveTo(bx + dx * u * 1.6 + s * u * 0.04, topoY + u * 0.14, bx + dx * u * 1.4 - s * u * 0.03, topoY + u * 0.22);
    ctx.stroke();
    ctx.fillStyle = "#f4f4f8";
    ctx.beginPath();
    ctx.arc(bx + dx * u * 1.4 - s * u * 0.03, topoY + u * 0.23, u * 0.02, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Braços: manga com contorno, faixa refletiva, punho e mão com dedos.
function ruaCorredorBracos(ctx, e, P) {
  const { u, s, noAr, h, subida, OL, CONTORNO, bx, topoY } = P;

  // braços: manga com contorno, faixa refletiva, punho e mão com dedos
  for (const [dx, fase] of [[-1, -1], [1, 1]]) {
    const f = noAr ? (dx < 0 ? -1 : 0.7) : s * fase;
    const ombX = bx + dx * u * 0.36;
    const ombY = topoY + u * 0.1;
    const cotX = ombX + dx * u * (0.2 + Math.max(0, f) * 0.04);
    const cotY = ombY + h * (0.17 - f * 0.05) - (noAr ? h * 0.1 + subida * h * 0.1 : 0);
    const mX = cotX + dx * u * (0.05 + (noAr ? 0.15 : 0)) - dx * f * u * 0.04;
    const mY = cotY - h * (0.02 + Math.max(0, f) * 0.2 + (noAr ? 0.14 : 0)) + Math.max(0, -f) * h * 0.1;

    ruaMembro(ctx, ombX, ombY, cotX, cotY, mX, mY, u * 0.17 + OL * 2, CONTORNO);
    ruaMembro(ctx, ombX, ombY, cotX, cotY, mX, mY, u * 0.17, "#0b8895");
    ruaMembro(ctx, ombX, ombY, cotX, cotY, mX, mY, u * 0.08, "#2fd3e4");
    ruaMembro(ctx, ombX + (cotX - ombX) * 0.35, ombY + (cotY - ombY) * 0.35, ombX + (cotX - ombX) * 0.5, ombY + (cotY - ombY) * 0.5, ombX + (cotX - ombX) * 0.5, ombY + (cotY - ombY) * 0.5, u * 0.18, "rgba(240,255,255,0.8)");

    // punho (elástico) e mão
    ctx.strokeStyle = "#0a6f7b";
    ctx.lineWidth = u * 0.045;
    ctx.beginPath();
    ctx.arc(mX, mY, u * 0.09, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#f1c27d";
    ctx.strokeStyle = CONTORNO;
    ctx.lineWidth = OL;
    ctx.beginPath();
    ctx.arc(mX, mY - u * 0.02, u * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(120,70,20,0.6)";
    ctx.lineWidth = Math.max(1, u * 0.018);

    for (const k of [-0.03, 0.01, 0.05]) {
      ctx.beginPath();
      ctx.moveTo(mX + k * u, mY - u * 0.03);
      ctx.lineTo(mX + k * u, mY - u * 0.08);
      ctx.stroke();
    }
  }
}
//@@ARQUIVO js/rua/desenho/corredor-cabeca.js
/* js/rua/desenho/corredor-cabeca.js
   CORRE-CORRE: o corredor, parte 4. Cabeça de costas com cabelo e boné, e os efeitos em volta (estrelinhas, escudo).
*/

// Cabeça de costas: pescoço, orelhas, cabelo com mechas e boné laranja com costuras, fivela e logotipo.
function ruaCorredorCabeca(ctx, e, P) {
  const { u, s, c, h, OL, CONTORNO, bx, topoY } = P;

  // cabeça de costas: pescoço, orelhas, cabelo com mechas e boné com costuras, fivela e logotipo
  const hx = bx + s * u * 0.03;
  const hy = topoY - h * 0.1 + c * u * 0.02;

  ctx.fillStyle = "#e3b06c";
  ctx.fillRect(hx - u * 0.07, hy + h * 0.06, u * 0.14, u * 0.1);

  for (const dx of [-1, 1]) {
    ctx.fillStyle = "#f1c27d";
    ctx.strokeStyle = CONTORNO;
    ctx.lineWidth = OL;
    ctx.beginPath();
    ctx.ellipse(hx + dx * h * 0.095, hy + h * 0.005, h * 0.022, h * 0.035, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // de costas a cabeça é cabelo
  ctx.fillStyle = "#3a2415";
  ctx.beginPath();
  ctx.arc(hx, hy, h * 0.095, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = CONTORNO;
  ctx.lineWidth = OL;
  ctx.stroke();

  // pontas do cabelo soltas atrás, voando
  ctx.fillStyle = "#2a1a10";
  ctx.beginPath();
  ctx.ellipse(hx + s * u * 0.05, hy + h * 0.085, h * 0.06, h * 0.03, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#6b4529";
  ctx.lineWidth = Math.max(1, u * 0.02);

  for (const k of [-0.05, 0, 0.05]) {
    ctx.beginPath();
    ctx.moveTo(hx + k * u, hy + h * 0.03);
    ctx.quadraticCurveTo(hx + k * u * 1.3 + s * u * 0.06, hy + h * 0.08, hx + k * u * 1.2 + s * u * 0.09, hy + h * 0.11);
    ctx.stroke();
  }

  // boné laranja
  ctx.fillStyle = "#ff8a1e";
  ctx.beginPath();
  ctx.arc(hx, hy - h * 0.02, h * 0.108, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = CONTORNO;
  ctx.lineWidth = OL;
  ctx.stroke();
  ctx.strokeStyle = "#c95f00";
  ctx.lineWidth = Math.max(1, u * 0.02);

  for (const k of [-0.5, 0, 0.5]) {
    ctx.beginPath();
    ctx.moveTo(hx, hy - h * 0.12);
    ctx.quadraticCurveTo(hx + k * h * 0.12, hy - h * 0.08, hx + k * h * 0.2, hy - h * 0.02);
    ctx.stroke();
  }

  ctx.fillStyle = "#c95f00";
  ctx.fillRect(hx - h * 0.11, hy - h * 0.027, h * 0.22, h * 0.022);
  ctx.fillStyle = "#3b3f4e";
  ctx.fillRect(hx - h * 0.04, hy - h * 0.006, h * 0.08, h * 0.022);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(hx, hy - h * 0.07, h * 0.022, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c95f00";
  ctx.beginPath();
  ctx.arc(hx, hy - h * 0.127, h * 0.012, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// Fecha as transformações e desenha os efeitos em volta: estrelinhas de quem apagou e bolha do escudo.
function ruaCorredorEfeitos(ctx, e, P) {
  const { queda, qy, base, u, h, bx, by } = P;

  ctx.restore();
  ctx.restore();

  // estrelinhas girando em volta de quem apagou
  if (queda && queda.t > 0.7) {
    ctx.fillStyle = "#ffe25a";

    for (let k = 0; k < 4; k += 1) {
      const ang = e.tempo * 5 + (k * Math.PI) / 2;
      const sx = bx + Math.cos(ang) * u * 0.55;
      const sy = base.y - qy * u - u * 0.5 + Math.sin(ang) * u * 0.14;

      ctx.beginPath();

      for (let v = 0; v < 10; v += 1) {
        const rr = v % 2 ? u * 0.05 : u * 0.12;
        const aa = (v * Math.PI) / 5 - Math.PI / 2;

        ctx.lineTo(sx + Math.cos(aa) * rr, sy + Math.sin(aa) * rr);
      }

      ctx.closePath();
      ctx.fill();
    }
  }

  // bolha do escudo (pisca quando está acabando)
  if (e.efeitos.escudo > 0 && (e.efeitos.escudo > 3 || Math.sin(e.tempo * 20) > 0)) {
    const cy = by - h * 0.5;
    const bolha = ctx.createRadialGradient(bx, cy, u * 0.3, bx, cy, u * 1.05);

    bolha.addColorStop(0, "rgba(90,200,255,0.05)");
    bolha.addColorStop(0.8, "rgba(90,200,255,0.25)");
    bolha.addColorStop(1, "rgba(160,230,255,0.7)");
    ctx.fillStyle = bolha;
    ctx.beginPath();
    ctx.ellipse(bx, cy, u * 0.95, h * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(220,245,255,0.85)";
    ctx.lineWidth = Math.max(1.5, u * 0.04);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath();
    ctx.ellipse(bx - u * 0.3, cy - h * 0.3, u * 0.12, u * 0.22, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}
//@@ARQUIVO js/rua/desenho/corredor.js
/* js/rua/desenho/corredor.js
   CORRE-CORRE: o corredor completo. Chama, de trás para a frente, as partes desenhadas em corredor-pose.js,
   corredor-pernas-tronco.js, corredor-mochila-bracos.js e corredor-cabeca.js.
*/

// Desenha o corredor (visto de costas, com esqueleto: coxa, joelho, canela, ombro, cotovelo). P guarda as variáveis
// calculadas em cada parte para as partes seguintes.
function ruaDesenharCorredor(ctx, e) {
  const P = {};

  ruaCorredorPreparar(ctx, e, P);
  ruaCorredorTransformar(ctx, e, P);
  ruaCorredorPernas(ctx, e, P);
  ruaCorredorTronco(ctx, e, P);
  ruaCorredorMochila(ctx, e, P);
  ruaCorredorCapuz(ctx, e, P);
  ruaCorredorBracos(ctx, e, P);
  ruaCorredorCabeca(ctx, e, P);
  ruaCorredorEfeitos(ctx, e, P);
}
//@@ARQUIVO js/rua/desenho/robo-pecas.js
/* js/rua/desenho/robo-pecas.js
   CORRE-CORRE: peças pequenas do robô do mal que persegue: placa de aço, parafuso e garra. As funções do corpo
   (robo-corpo.js, robo-tronco.js, robo-cabeca.js) usam essas peças.
*/

// Placa de aço com degradê, borda clara no alto e sombra embaixo.
function ruaPlaca(ctx, x, y, w, h, r, cor1, cor2) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);

  g.addColorStop(0, cor1);
  g.addColorStop(1, cor2);
  ctx.fillStyle = g;
  ruaRetangulo(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = "#07080c";
  ctx.lineWidth = Math.max(1, h * 0.03);
  ctx.stroke();
}

// Parafuso com brilho, usado nas placas do robô.
function ruaParafuso(ctx, x, y, r) {
  ctx.fillStyle = "#8b90a3";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2a2d38";
  ctx.fillRect(x - r * 0.7, y - r * 0.12, r * 1.4, r * 0.24);
}

// Garra com três dedos de dois gomos cada, que abrem e fecham
function ruaGarra(ctx, x, y, u, lado, abre) {
  ctx.strokeStyle = "#d4d8e6";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const k of [-1, 0, 1]) {
    const a1 = k * (0.35 + abre * 0.4) - Math.PI / 2;
    const a2 = a1 + k * 0.5 - lado * 0.2 - 0.35 * (1 - abre);
    const x1 = x + Math.cos(a1) * u * 0.26;
    const y1 = y + Math.sin(a1) * u * 0.26;
    const x2 = x1 + Math.cos(a2) * u * 0.22;
    const y2 = y1 + Math.sin(a2) * u * 0.22;

    ctx.lineWidth = Math.max(2, u * 0.1);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.lineWidth = Math.max(1.5, u * 0.07);
    ctx.strokeStyle = "#ff5a4a";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = "#d4d8e6";
  }

  ctx.fillStyle = "#3a3e4d";
  ctx.beginPath();
  ctx.arc(x, y, u * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#07080c";
  ctx.lineWidth = Math.max(1, u * 0.03);
  ctx.stroke();
}
//@@ARQUIVO js/rua/desenho/robo-corpo.js
/* js/rua/desenho/robo-corpo.js
   CORRE-CORRE: o robô do mal, parte 1: fumaça dos escapamentos, pernas hidráulicas e braços com canhão e garra.
   Lê as variáveis da pose do objeto P (calculado em robo.js).
*/

// Fumaça escura saindo dos escapamentos nas costas.
function ruaRoboFumaca(ctx, e, P) {
  const { u, bx, t, y0 } = P;

  // fumaça escura saindo dos escapamentos nas costas
  for (const dx of [-1, 1]) {
    for (let k = 0; k < 5; k += 1) {
      const idade = ((t * 0.9 + k / 5 + (dx > 0 ? 0.3 : 0)) % 1);
      const fx = bx + dx * u * (0.62 + idade * 0.35) + Math.sin(t * 3 + k) * u * 0.05;
      const fy = y0 - u * (2.2 + idade * 1.1);

      ctx.fillStyle = `rgba(30,30,38,${(0.5 * (1 - idade)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(fx, fy, u * (0.07 + idade * 0.2), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Pernas: coxa, pistão hidráulico, joelho, canela e pé com placas.
function ruaRoboPernas(ctx, e, P) {
  const { u, bx, passo, y0 } = P;

  // pernas: coxa, pistão hidráulico, joelho, canela e pé com placas
  for (const dx of [-1, 1]) {
    const lev = Math.max(0, passo * dx) * u * 0.18;
    const lx = bx + dx * u * 0.34;

    ruaPlaca(ctx, lx - u * 0.17, y0 - u * 1.05 - lev, u * 0.34, u * 0.5, u * 0.06, "#4b5064", "#1d1f29");
    ctx.fillStyle = "#b7bccd";
    ctx.fillRect(lx + dx * u * 0.2, y0 - u * 1.0 - lev, u * 0.05, u * 0.42);
    ctx.fillStyle = "#2a2d38";
    ctx.beginPath();
    ctx.arc(lx, y0 - u * 0.55 - lev, u * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff3b2f";
    ctx.beginPath();
    ctx.arc(lx, y0 - u * 0.55 - lev, u * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ruaPlaca(ctx, lx - u * 0.15, y0 - u * 0.5 - lev, u * 0.3, u * 0.4, u * 0.05, "#3c4052", "#17181f");
    ruaPlaca(ctx, lx - u * 0.26, y0 - u * 0.12 - lev, u * 0.52, u * 0.12, u * 0.04, "#555a6e", "#1a1c24");
    ctx.fillStyle = "#d9a300";
    ctx.fillRect(lx - u * 0.22, y0 - u * 0.07 - lev, u * 0.44, u * 0.03);
  }
}

// Braços: ombro redondo, cilindro hidráulico, braço, cotovelo, antebraço com canhão e garra.
function ruaRoboBracos(ctx, e, P) {
  const { R, u, bx, t, passo, y0 } = P;

  // braços: ombro redondo, cilindro hidráulico, braço, cotovelo, antebraço com canhão e garra
  for (const dx of [-1, 1]) {
    const sx = bx + dx * u * 0.72;
    const sy = y0 - u * 1.95;
    const balanco = passo * dx * u * 0.12;
    const cx = sx + dx * u * 0.16;
    const cy = sy + u * 0.55 + balanco;
    const mx = cx - dx * u * 0.05;
    const my = cy - u * 0.5;
    const abre = 0.5 + 0.5 * Math.sin(R.fase * 2 + dx);

    ctx.strokeStyle = "#2f3342";
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(3, u * 0.26);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.strokeStyle = "#5a6076";
    ctx.lineWidth = Math.max(1.5, u * 0.1);
    ctx.beginPath();
    ctx.moveTo(sx - dx * u * 0.03, sy);
    ctx.lineTo(cx - dx * u * 0.03, cy);
    ctx.stroke();
    ctx.strokeStyle = "#b7bccd";
    ctx.lineWidth = Math.max(1, u * 0.05);
    ctx.beginPath();
    ctx.moveTo(sx - dx * u * 0.25, sy + u * 0.1);
    ctx.lineTo(cx - dx * u * 0.22, cy - u * 0.2);
    ctx.stroke();

    // cotovelo e antebraço
    ctx.fillStyle = "#1d1f29";
    ctx.beginPath();
    ctx.arc(cx, cy, u * 0.19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff3b2f";
    ctx.beginPath();
    ctx.arc(cx, cy, u * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#383c4d";
    ctx.lineWidth = Math.max(3, u * 0.24);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(mx, my);
    ctx.stroke();
    ctx.fillStyle = "#d9a300";
    ctx.fillRect(mx - u * 0.12, my + u * 0.1, u * 0.24, u * 0.05);

    ruaGarra(ctx, mx, my - u * 0.04, u, dx, abre);

    // faíscas na garra de vez em quando
    if (Math.sin(t * 7 + dx * 2) > 0.8) {
      ctx.fillStyle = "#ffd36a";

      for (let k = 0; k < 4; k += 1) ctx.fillRect(mx + (ruaRuido(k + Math.floor(t * 14)) - 0.5) * u * 0.6, my - u * 0.3 - ruaRuido(k + 9) * u * 0.3, Math.max(1.5, u * 0.03), Math.max(1.5, u * 0.03));
    }

    // ombro: bola de aço com espinhos
    ruaPlaca(ctx, sx - u * 0.26, sy - u * 0.24, u * 0.52, u * 0.4, u * 0.14, "#5a6076", "#1d1f29");
    ctx.fillStyle = "#c9cde0";

    for (const k of [-0.13, 0.13]) {
      ctx.beginPath();
      ctx.moveTo(sx + k * u - u * 0.06, sy - u * 0.24);
      ctx.lineTo(sx + k * u + dx * u * 0.03, sy - u * 0.62);
      ctx.lineTo(sx + k * u + u * 0.06, sy - u * 0.24);
      ctx.closePath();
      ctx.fill();
    }

    ruaParafuso(ctx, sx - u * 0.12, sy - u * 0.05, u * 0.035);
    ruaParafuso(ctx, sx + u * 0.12, sy - u * 0.05, u * 0.035);
  }
}
//@@ARQUIVO js/rua/desenho/robo-tronco.js
/* js/rua/desenho/robo-tronco.js
   CORRE-CORRE: o robô do mal, parte 2: tronco de aço com listras de perigo, grade, núcleo de energia, costuras e pescoço.
   Lê as variáveis da pose do objeto P (calculado em robo.js).
*/

// Tronco: placa principal, listras de perigo na barriga e grade de ventilação com brilho vermelho.
function ruaRoboTronco(ctx, e, P) {
  const { u, bx, y0, pulso } = P;

  // tronco: placa principal, divisões, parafusos, riscos e amassados
  ruaPlaca(ctx, bx - u * 0.62, y0 - u * 2.0, u * 1.24, u * 1.05, u * 0.12, "#5d6379", "#1b1d26");
  ruaPlaca(ctx, bx - u * 0.5, y0 - u * 1.12, u * 1.0, u * 0.28, u * 0.06, "#40445a", "#14151c");

  // listras de perigo na barriga
  ctx.save();
  ctx.beginPath();
  ctx.rect(bx - u * 0.5, y0 - u * 1.12, u * 1.0, u * 0.28);
  ctx.clip();
  ctx.fillStyle = "#d9a300";

  for (let k = -2; k < 9; k += 1) {
    const x0 = bx - u * 0.5 + k * u * 0.2;

    ctx.beginPath();
    ctx.moveTo(x0, y0 - u * 0.84);
    ctx.lineTo(x0 + u * 0.1, y0 - u * 0.84);
    ctx.lineTo(x0 + u * 0.2, y0 - u * 1.12);
    ctx.lineTo(x0 + u * 0.1, y0 - u * 1.12);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  // grade de ventilação com brilho vermelho dentro
  ctx.fillStyle = "#0a0b10";
  ruaRetangulo(ctx, bx - u * 0.42, y0 - u * 1.92, u * 0.84, u * 0.26, u * 0.04);
  ctx.fill();

  for (let k = 0; k < 6; k += 1) {
    ctx.fillStyle = `rgba(255,${60 + k * 8},40,${(0.35 + 0.35 * pulso).toFixed(3)})`;
    ctx.fillRect(bx - u * 0.38, y0 - u * 1.9 + k * u * 0.04, u * 0.76, u * 0.022);
  }
}

// Núcleo de energia: aro com gomos que giram e luz no meio.
function ruaRoboNucleo(ctx, e, P) {
  const { u, bx, t, y0, pulso } = P;

  // núcleo de energia: aro com gomos que giram e luz no meio
  const nx = bx;
  const ny = y0 - u * 1.4;

  ctx.fillStyle = "#0a0b10";
  ctx.beginPath();
  ctx.arc(nx, ny, u * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ff4a3a";
  ctx.lineWidth = Math.max(2, u * 0.06);

  for (let k = 0; k < 6; k += 1) {
    const a = t * 2.2 + k * (Math.PI / 3);

    ctx.beginPath();
    ctx.arc(nx, ny, u * 0.21, a, a + 0.62);
    ctx.stroke();
  }

  ctx.fillStyle = `rgb(255,${Math.round(70 + 70 * pulso)},60)`;
  ctx.beginPath();
  ctx.arc(nx, ny, u * (0.11 + 0.03 * pulso), 0, Math.PI * 2);
  ctx.fill();
  ruaBrilho(nx, ny, u * (1.1 + 0.4 * pulso), "255,50,50");
}

// Costuras, parafusos e arranhões brilhantes do peito.
function ruaRoboCosturas(ctx, e, P) {
  const { u, bx, y0 } = P;

  // costuras, parafusos e arranhões brilhantes
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.lineWidth = Math.max(1, u * 0.03);
  ctx.beginPath();
  ctx.moveTo(bx - u * 0.3, y0 - u * 1.66);
  ctx.lineTo(bx - u * 0.3, y0 - u * 1.15);
  ctx.moveTo(bx + u * 0.3, y0 - u * 1.66);
  ctx.lineTo(bx + u * 0.3, y0 - u * 1.15);
  ctx.stroke();

  for (const [px, py] of [[-0.55, -1.94], [0.55, -1.94], [-0.55, -1.0], [0.55, -1.0]]) ruaParafuso(ctx, bx + px * u, y0 + py * u, u * 0.04);

  ctx.strokeStyle = "rgba(220,225,240,0.35)";
  ctx.lineWidth = Math.max(1, u * 0.02);

  for (let k = 0; k < 5; k += 1) {
    const sx = bx - u * 0.55 + ruaRuido(k + 21) * u * 1.1;
    const sy = y0 - u * (1.9 - ruaRuido(k + 33) * 0.7);

    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + u * 0.12, sy + u * 0.08);
    ctx.stroke();
  }
}

// Pescoço com cabos.
function ruaRoboPescoco(ctx, e, P) {
  const { u, bx, y0 } = P;

  // pescoço com cabos
  ctx.fillStyle = "#15161d";
  ctx.fillRect(bx - u * 0.17, y0 - u * 2.12, u * 0.34, u * 0.16);
  ctx.strokeStyle = "#ff4a3a";
  ctx.lineWidth = Math.max(1, u * 0.025);

  for (const k of [-0.1, 0, 0.1]) {
    ctx.beginPath();
    ctx.moveTo(bx + k * u, y0 - u * 2.1);
    ctx.lineTo(bx + k * u * 1.4, y0 - u * 1.96);
    ctx.stroke();
  }
}
//@@ARQUIVO js/rua/desenho/robo-cabeca.js
/* js/rua/desenho/robo-cabeca.js
   CORRE-CORRE: o robô do mal, parte 3: cabeça com chifres, antena, sensores, visor de olhos vermelhos e mandíbula.
   Lê as variáveis da pose do objeto P (calculado em robo.js).
*/

// Cabeça: caixa chanfrada de aço, inclinada para o lado do jogador.
function ruaRoboCabeca(ctx, e, P) {
  const { u, bx, t, y0, olhar } = P;

  // cabeça: caixa chanfrada de aço, inclinada para o lado do jogador
  ctx.save();
  ctx.translate(bx, y0 - u * 2.35);
  ctx.rotate(olhar * 0.14 + Math.sin(t * 2) * 0.02);

  const hw = u * 0.4;
  const hh = u * 0.32;
  const cab = ctx.createLinearGradient(-hw, 0, hw, 0);

  cab.addColorStop(0, "#1b1d26");
  cab.addColorStop(0.35, "#6a7088");
  cab.addColorStop(1, "#1b1d26");
  ctx.fillStyle = cab;
  ctx.beginPath();
  ctx.moveTo(-hw + u * 0.1, -hh);
  ctx.lineTo(hw - u * 0.1, -hh);
  ctx.lineTo(hw, -hh + u * 0.1);
  ctx.lineTo(hw, hh - u * 0.06);
  ctx.lineTo(hw - u * 0.1, hh);
  ctx.lineTo(-hw + u * 0.1, hh);
  ctx.lineTo(-hw, hh - u * 0.06);
  ctx.lineTo(-hw, -hh + u * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#07080c";
  ctx.lineWidth = Math.max(1.5, u * 0.04);
  ctx.stroke();

  Object.assign(P, { hw, hh });
}

// Chifres e antena com parabólica.
function ruaRoboChifres(ctx, e, P) {
  const { u, t, hw, hh } = P;

  // chifres e antena com parabólica
  ctx.fillStyle = "#c9cde0";

  for (const dx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dx * hw * 0.7, -hh);
    ctx.lineTo(dx * hw * 0.95, -hh - u * 0.3);
    ctx.lineTo(dx * hw * 0.45, -hh);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = "#7a8098";
  ctx.lineWidth = Math.max(1.5, u * 0.04);
  ctx.beginPath();
  ctx.moveTo(0, -hh);
  ctx.lineTo(u * 0.05, -hh - u * 0.38);
  ctx.stroke();
  ctx.fillStyle = "#555a6e";
  ctx.beginPath();
  ctx.ellipse(u * 0.05, -hh - u * 0.4, u * 0.13, u * 0.05, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = Math.sin(t * 12) > 0 ? "#ff2a2a" : "#6a1010";
  ctx.beginPath();
  ctx.arc(u * 0.05, -hh - u * 0.46, u * 0.04, 0, Math.PI * 2);
  ctx.fill();
}

// Sensores laterais, visor com os olhos e a linha de varredura, rachaduras e mandíbula com dentes.
function ruaRoboRosto(ctx, e, P) {
  const { u, t, olhar, hw, hh } = P;

  // sensores laterais
  for (const dx of [-1, 1]) {
    ctx.fillStyle = "#2a2d38";
    ctx.fillRect(dx * hw - (dx > 0 ? 0 : u * 0.1), -u * 0.05, u * 0.1, u * 0.2);
    ctx.fillStyle = "#ff8a3a";
    ctx.fillRect(dx * hw - (dx > 0 ? 0 : u * 0.1) + u * 0.03, u * 0.0, u * 0.04, u * 0.1);
  }

  // visor escuro com os olhos e uma linha de varredura que vai e volta
  ctx.fillStyle = "#06070a";
  ruaRetangulo(ctx, -hw + u * 0.08, -u * 0.17, hw * 2 - u * 0.16, u * 0.22, u * 0.05);
  ctx.fill();
  ctx.fillStyle = "#ff2a2a";

  for (const dx of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dx * u * 0.17, -u * 0.06, u * 0.1, u * 0.055, dx * -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#fff3f0";

  for (const dx of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(dx * u * 0.17 + olhar * u * 0.03, -u * 0.06, u * 0.028, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "rgba(255,120,100,0.8)";
  ctx.fillRect(-hw + u * 0.1 + (Math.sin(t * 3) * 0.5 + 0.5) * (hw * 2 - u * 0.3), -u * 0.15, u * 0.025, u * 0.18);

  // rachaduras brilhantes e a mandíbula com dentes
  ctx.strokeStyle = "rgba(255,70,50,0.8)";
  ctx.lineWidth = Math.max(1, u * 0.025);
  ctx.beginPath();
  ctx.moveTo(-hw * 0.7, -hh + u * 0.03);
  ctx.lineTo(-hw * 0.55, -hh + u * 0.14);
  ctx.lineTo(-hw * 0.62, -hh + u * 0.2);
  ctx.stroke();

  const aberta = u * (0.02 + 0.02 * Math.sin(t * 6));

  ctx.fillStyle = "#0a0b10";
  ctx.fillRect(-hw * 0.7, u * 0.1, hw * 1.4, u * 0.14 + aberta);
  ctx.fillStyle = "#e3e6f2";

  for (let k = 0; k < 7; k += 1) {
    const x = -hw * 0.66 + k * (hw * 1.32 / 6);

    ctx.beginPath();
    ctx.moveTo(x - u * 0.035, u * 0.1);
    ctx.lineTo(x, u * 0.2 + aberta * 0.5);
    ctx.lineTo(x + u * 0.035, u * 0.1);
    ctx.closePath();
    ctx.fill();
  }

  ruaBrilho(0, -u * 0.06, u * 1.4, "255,40,40");
  ctx.restore();
}
//@@ARQUIVO js/rua/desenho/robo.js
/* js/rua/desenho/robo.js
   CORRE-CORRE: o robô do mal que persegue (visto de frente, logo atrás do jogador). Prepara a pose e chama as partes de
   robo-corpo.js, robo-tronco.js e robo-cabeca.js, de trás para a frente.
*/

// Calcula a pose do robô (posição, passo, balanço, para onde olha, pulso de luz) e a sombra no chão.
function ruaRoboPreparar(ctx, e, P) {
  const j = ruaJogo;
  const R = e.robo;
  const b = ruaPonto(R.x, -R.gap);
  const u = b.p * j.S * 0.62;       // menor que o tamanho real para não tapar o corredor
  const bx = b.x;
  const chao = b.y - b.p * j.S * 0.55;
  const t = e.tempo;
  const passo = Math.sin(R.fase);
  const bob = Math.abs(Math.cos(R.fase)) * u * 0.08;
  const y0 = chao - bob;
  const olhar = Math.max(-1, Math.min(1, ((e.jogador.x - 1) * RUA.larguraPista - R.x) / 2));   // a cabeça gira para o jogador
  const pulso = 0.6 + 0.4 * Math.sin(t * 9);

  ruaSombra(ctx, bx, chao, u * 1.0);

  Object.assign(P, { R, u, bx, t, passo, y0, olhar, pulso });
}

// Desenha o robô inteiro. P guarda as variáveis calculadas na preparação para as partes seguintes.
function ruaDesenharRobo(ctx, e) {
  const P = {};

  ruaRoboPreparar(ctx, e, P);
  ruaRoboFumaca(ctx, e, P);
  ruaRoboPernas(ctx, e, P);
  ruaRoboBracos(ctx, e, P);
  ruaRoboTronco(ctx, e, P);
  ruaRoboNucleo(ctx, e, P);
  ruaRoboCosturas(ctx, e, P);
  ruaRoboPescoco(ctx, e, P);
  ruaRoboCabeca(ctx, e, P);
  ruaRoboChifres(ctx, e, P);
  ruaRoboRosto(ctx, e, P);
}
//@@ARQUIVO js/rua/desenho/efeitos.js
/* js/rua/desenho/efeitos.js
   CORRE-CORRE: efeitos que cobrem a tela. Clarão e tremor da batida, borda vermelha de perigo, aviso de fase, chuva,
   neve e a camada escura da noite com os brilhos por cima.
*/

// Efeitos de tela: clarão e tremor da batida, borda vermelha de perigo e aviso de fase.
function ruaDesenharEfeitos(ctx, e) {
  const j = ruaJogo;
  const W = j.largura;
  const H = j.altura;

  // linhas de velocidade nas bordas quando está rápido
  const rapidez = Math.max(0, (e.vel - 24) / 12);

  if (rapidez > 0 && e.estado === "jogando") {
    ctx.strokeStyle = `rgba(255,255,255,${(0.35 * rapidez).toFixed(3)})`;
    ctx.lineWidth = Math.max(1, j.dpr * 1.4);

    for (let i = 0; i < 14; i += 1) {
      const lado = i % 2 ? 1 : -1;
      const x = W / 2 + lado * (W * (0.3 + ruaRuido(i + Math.floor(e.tempo * 20)) * 0.25));
      const y0 = j.horizonte + ruaRuido(i * 3 + Math.floor(e.tempo * 20)) * (H - j.horizonte) * 0.7;

      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x + lado * W * 0.05, y0 + H * 0.12);
      ctx.stroke();
    }
  }

  // aviso do robô: as bordas ficam vermelhas e pulsam quando ele está chegando perto
  if (e.robo.ativo && e.robo.gap < 6.5 && e.estado === "jogando") {
    const perigo = (6.5 - e.robo.gap) / 6.5;
    const alerta = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);

    alerta.addColorStop(0, "rgba(255,0,0,0)");
    alerta.addColorStop(1, `rgba(255,20,20,${(perigo * (0.35 + 0.15 * Math.sin(e.tempo * 10))).toFixed(3)})`);
    ctx.fillStyle = alerta;
    ctx.fillRect(0, 0, W, H);
  }

  // névoa leve perto do horizonte e vinheta suave
  const nevoa = ctx.createLinearGradient(0, j.horizonte - H * 0.02, 0, j.horizonte + H * 0.12);

  const rgb = [1, 3, 5].map((i) => parseInt(ruaCeu.bot.slice(i, i + 2), 16)).join(",");
  const forcaNevoa = 0.35 + 0.3 * Math.max(ruaCeu.chuva, ruaCeu.neve);

  nevoa.addColorStop(0, `rgba(${rgb},0)`);
  nevoa.addColorStop(0.3, `rgba(${rgb},${forcaNevoa.toFixed(3)})`);
  nevoa.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = nevoa;
  ctx.fillRect(0, j.horizonte - H * 0.02, W, H * 0.14);

  const vinheta = ctx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.8);

  vinheta.addColorStop(0, "rgba(0,0,0,0)");
  vinheta.addColorStop(1, "rgba(5,6,20,0.38)");
  ctx.fillStyle = vinheta;
  ctx.fillRect(0, 0, W, H);
}

// Chuva (riscos e brilho de molhado) e neve (flocos), conforme a fase
function ruaDesenharClima(ctx, e) {
  const j = ruaJogo;
  const W = j.largura;
  const H = j.altura;
  const d = j.dpr;

  if (ruaCeu.chuva > 0.02) {
    const molhado = ctx.createLinearGradient(0, j.horizonte, 0, H);

    molhado.addColorStop(0, "rgba(170,190,225,0)");
    molhado.addColorStop(1, `rgba(170,190,225,${(0.16 * ruaCeu.chuva).toFixed(3)})`);
    ctx.fillStyle = molhado;
    ctx.fillRect(0, j.horizonte, W, H - j.horizonte);
    ctx.fillStyle = `rgba(20,30,60,${(0.18 * ruaCeu.chuva).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = `rgba(200,220,255,${(0.45 * ruaCeu.chuva).toFixed(3)})`;
    ctx.lineWidth = Math.max(1, d);
    ctx.beginPath();

    for (let i = 0; i < 110; i += 1) {
      const vel = (900 + ruaRuido(i + 800) * 700) * d;
      const x = ((ruaRuido(i) * W * 1.3 - e.tempo * 60 * d + W * 2) % (W * 1.3)) - W * 0.1;
      const y = ((ruaRuido(i + 50) * H + e.tempo * vel) % (H + 60 * d)) - 30 * d;
      const len = (14 + ruaRuido(i + 90) * 18) * d;

      ctx.moveTo(x, y);
      ctx.lineTo(x - len * 0.18, y + len);
    }

    ctx.stroke();

    // respingos no chão
    ctx.strokeStyle = `rgba(210,225,255,${(0.35 * ruaCeu.chuva).toFixed(3)})`;

    for (let i = 0; i < 14; i += 1) {
      const t = (e.tempo * 2.2 + ruaRuido(i + 300)) % 1;
      const x = W * (0.22 + ruaRuido(i + 310) * 0.56);
      const y = j.horizonte + (H - j.horizonte) * (0.25 + ruaRuido(i + 320) * 0.7);

      ctx.globalAlpha = 1 - t;
      ctx.beginPath();
      ctx.ellipse(x, y, (4 + t * 14) * d, (1.5 + t * 4) * d, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
  }

  if (ruaCeu.neve > 0.02) {
    ctx.fillStyle = `rgba(255,255,255,${(0.85 * ruaCeu.neve).toFixed(3)})`;

    for (let i = 0; i < 130; i += 1) {
      const tam = (1.2 + ruaRuido(i + 400) * 2.6) * d;
      const x = ((ruaRuido(i + 410) * W + Math.sin(e.tempo * 1.3 + i) * 22 * d - e.tempo * 14 * d + W * 3) % (W * 1.1)) - W * 0.05;
      const y = ((ruaRuido(i + 420) * H + e.tempo * (50 + ruaRuido(i + 430) * 90) * d) % (H + 20 * d)) - 10 * d;

      ctx.beginPath();
      ctx.arc(x, y, tam, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
//@@ARQUIVO js/rua/desenho/hud.js
/* js/rua/desenho/hud.js
   CORRE-CORRE: o painel por cima do jogo. Pontos, metros, moedas, barras das habilidades ativas e o banner de fase.
*/

// Painel por cima do jogo: pontos, metros, moedas, barras das habilidades e aviso de fase.
function ruaDesenharHud(ctx, e) {
  const j = ruaJogo;
  const u = j.dpr;
  const x = 14 * u;
  const texto = String(ruaPontos(e));

  ctx.save();
  ctx.textBaseline = "top";
  ctx.font = `bold ${Math.round(30 * u)}px monospace`;
  ctx.lineWidth = 5 * u;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(0,0,40,0.75)";
  ctx.strokeText(texto, x, 10 * u);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(texto, x, 10 * u);
  ctx.font = `bold ${Math.round(14 * u)}px monospace`;

  const linha = `${Math.floor(e.dist)} m   $ ${e.moedasColetadas}`;

  ctx.strokeText(linha, x, 46 * u);
  ctx.fillStyle = "#ffd23f";
  ctx.fillText(linha, x, 46 * u);
  ctx.restore();

  // fase atual no alto da tela e o aviso grande quando começa uma fase nova
  const nome = traduzir("rua.faseNumero", { n: e.faseNum }) + " · " + ruaNomeDaFase(e.faseNum - 1);

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.lineJoin = "round";
  ctx.font = `bold ${Math.round(12 * u)}px monospace`;
  ctx.lineWidth = 4 * u;
  ctx.strokeStyle = "rgba(0,0,40,0.75)";
  ctx.strokeText(nome, ruaJogo.largura / 2, 10 * u);
  ctx.fillStyle = "#9ff0ff";
  ctx.fillText(nome, ruaJogo.largura / 2, 10 * u);

  if (e.faseAviso > 0) {
    const a = Math.min(1, e.faseAviso / 0.7, (3.2 - e.faseAviso) / 0.25 + 0.2);
    const y = ruaJogo.altura * 0.22 - (1 - Math.min(1, (3.2 - e.faseAviso) / 0.35)) * 20 * u;

    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.font = `bold ${Math.round(34 * u)}px monospace`;
    ctx.lineWidth = 7 * u;
    ctx.strokeText(traduzir("rua.faseNumero", { n: e.faseNum }), ruaJogo.largura / 2, y);
    ctx.fillStyle = "#ffe25a";
    ctx.fillText(traduzir("rua.faseNumero", { n: e.faseNum }), ruaJogo.largura / 2, y);
    ctx.font = `bold ${Math.round(20 * u)}px monospace`;
    ctx.lineWidth = 5 * u;
    ctx.strokeText(ruaNomeDaFase(e.faseNum - 1), ruaJogo.largura / 2, y + 40 * u);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(ruaNomeDaFase(e.faseNum - 1), ruaJogo.largura / 2, y + 40 * u);

    if (e.faseNum > 1) {
      ctx.font = `bold ${Math.round(14 * u)}px monospace`;
      ctx.lineWidth = 4 * u;
      ctx.strokeText("+" + RUA.faseBonus, ruaJogo.largura / 2, y + 68 * u);
      ctx.fillStyle = "#6dffa8";
      ctx.fillText("+" + RUA.faseBonus, ruaJogo.largura / 2, y + 68 * u);
    }
  }

  ctx.restore();

  // habilidades ativas: ícone e barrinha com o tempo que falta
  let k = 0;

  for (const tipo of ["escudo", "ima", "superpulo", "dobro"]) {
    const resta = e.efeitos[tipo];

    if (resta <= 0) continue;

    const total = RUA.itens[tipo].tempo;
    const cx = (30 + k * 52) * u;
    const cy = 86 * u;

    ruaIconeItem(ctx, tipo, cx, cy, 17 * u);
    ctx.fillStyle = "rgba(0,0,30,0.6)";
    ctx.fillRect(cx - 17 * u, cy + 21 * u, 34 * u, 5 * u);
    ctx.fillStyle = RUA_COR_ITEM[tipo];
    ctx.fillRect(cx - 17 * u, cy + 21 * u, 34 * u * Math.min(1, resta / total), 5 * u);
    k += 1;
  }
}
//@@ARQUIVO js/rua/desenho/quadro.js
/* js/rua/desenho/quadro.js
   CORRE-CORRE: o quadro completo. Prepara a tela (resolução, tremor de câmera) e desenha as camadas de trás para a frente:
   céu, chão, cenário da beira da rua, moedas, itens, obstáculos, robô, corredor, clima e HUD.
*/

// Quadro completo: prepara a tela e chama, de trás para a frente, céu, chão, cenário, obstáculos, robô, corredor, clima e HUD.
function ruaDesenhar() {
  const canvas = document.getElementById("ruaCanvas");
  const e = ruaJogo.e;

  if (!canvas || !e) return;

  const ctx = canvas.getContext("2d");

  if (!ctx) return;

  if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";

  ctx.save();

  // câmera balança de leve a cada passada (e treme quando está muito rápido)
  const veloz = Math.max(0, (e.vel - 22) / 14);
  const bal = e.estado === "jogando" ? Math.sin(e.jogador.passo * 4.4) * ruaJogo.S * 0.012 : 0;
  const im = e.impacto;
  const forcaTremor = im.tremor > 0 ? Math.min(1, im.tremor / (im.tremorTotal || 0.5)) : 0;
  const tremor = veloz * ruaJogo.S * 0.008 * Math.sin(e.tempo * 53) + forcaTremor * ruaJogo.S * 0.14 * Math.sin(e.tempo * 90);
  const tremorY = forcaTremor * ruaJogo.S * 0.1 * Math.cos(e.tempo * 77);

  ruaCeu = ruaCeuDaFase(e);
  ruaNoite = ruaCeu.noite;
  ruaBrilhos = [];
  if (im.flash > 0.02) {
    // golpe de câmera: dá um zoom rápido no centro
    const z = 1 + 0.05 * im.flash;

    ctx.translate(ruaJogo.largura / 2, ruaJogo.altura / 2);
    ctx.scale(z, z);
    ctx.translate(-ruaJogo.largura / 2, -ruaJogo.altura / 2);
  }

  ctx.translate(tremor, bal + tremorY);
  const dtFx = ruaFxDt();

  ruaFxCameraAplicar(ctx, e, dtFx);
  ruaDesenharCeu(ctx, e);
  ruaDesenharChao(ctx, e);

  // tudo que tem profundidade, do mais longe para o mais perto (o corredor fica em z = 0)
  const itens = [];
  const passo = 14;
  const primeiro = Math.floor(e.dist / passo) - 1;

  for (let n = primeiro; n <= primeiro + Math.ceil(RUA.visao / passo) + 2; n += 1) {
    const z = n * passo - e.dist;

    itens.push({ z, f: () => ruaDesenharPredio(ctx, n, -1, z) });
    itens.push({ z, f: () => ruaDesenharPredio(ctx, n, 1, z) });
  }

  const pp = 18;
  const pPrimeiro = Math.floor(e.dist / pp) - 1;

  for (let n = pPrimeiro; n <= pPrimeiro + Math.ceil(RUA.visao / pp) + 1; n += 1) {
    const z = n * pp - e.dist;

    itens.push({ z: z - 0.5, f: () => ruaDesenharPosteLateral(ctx, n % 2 ? 1 : -1, z) });
    itens.push({ z: z + 8, f: () => ruaDesenharArvore(ctx, n % 2 ? -1 : 1, z + 8, n) });
    itens.push({ z: z + 13, f: () => ruaDesenharMobiliario(ctx, n % 2 ? 1 : -1, z + 13, n) });
  }

  for (const o of e.obstaculos) itens.push({ z: o.s - e.dist, f: () => ruaDesenharObstaculo(ctx, o, e) });
  for (const it of e.itens) itens.push({ z: it.s - e.dist, f: () => ruaDesenharItem(ctx, it, e) });
  for (const m of e.moedas) itens.push({ z: m.s - e.dist, f: () => ruaDesenharMoeda(ctx, m, e) });

  // tropeçou: o corredor pisca por um instante
  itens.push({ z: e.estado === "fim" ? ruaQueda(e).z : 0, f: () => {
    if (e.robo.tropeco > 0 && Math.sin(e.tempo * 36) > 0) ctx.globalAlpha = 0.4;

    ruaDesenharCorredor(ctx, e);
    ctx.globalAlpha = 1;
  } });

  if (e.robo.ativo && e.robo.gap < 4.5) itens.push({ z: 0.4, f: () => ruaDesenharRobo(ctx, e) });
  itens.sort((a, b) => b.z - a.z);

  for (const it of itens) if (it.z > -RUA.corpo.prof * 3 - 6) it.f();

  for (const q of e.particulas) {
    const b = ruaPonto(q.x, 0);

    ctx.globalAlpha = Math.max(0, q.vida / q.total);
    ctx.fillStyle = q.cor;
    const t = (q.tam || 6) * ruaJogo.dpr * 0.6;

    ctx.fillRect(b.x - t / 2, b.y - q.y * ruaJogo.S - t / 2, t, t);
  }

  ctx.globalAlpha = 1;
  ruaFxCena(ctx, e);

  // escurece a cena à noite e depois acende as luzes por cima
  if (ruaNoite > 0.02) {
    ctx.fillStyle = `rgba(8,12,50,${(0.5 * ruaNoite).toFixed(3)})`;
    ctx.fillRect(-20, -20, ruaJogo.largura + 40, ruaJogo.altura + 40);
  }

  const forca = 0.45 + 0.55 * ruaNoite;
  const antes = ctx.globalCompositeOperation;

  ctx.globalCompositeOperation = "lighter";

  for (const br of ruaBrilhos) {
    const g = ctx.createRadialGradient(br.x, br.y, 0, br.x, br.y, br.r);

    g.addColorStop(0, `rgba(${br.cor},${(0.75 * forca).toFixed(3)})`);
    g.addColorStop(1, `rgba(${br.cor},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(br.x - br.r, br.y - br.r, br.r * 2, br.r * 2);
  }

  ctx.globalCompositeOperation = antes;
  ctx.restore();
  ruaDesenharClima(ctx, e);
  ruaDesenharEfeitos(ctx, e);

  // clarão da batida e escurecimento nas bordas enquanto o corredor cai
  const imp = e.impacto;

  if (imp.flash > 0.02) {
    ctx.fillStyle = `rgba(${imp.cor},${(0.5 * imp.flash).toFixed(3)})`;
    ctx.fillRect(0, 0, ruaJogo.largura, ruaJogo.altura);
  }

  if (e.estado === "fim") {
    const W2 = ruaJogo.largura;
    const H2 = ruaJogo.altura;
    const esc = ctx.createRadialGradient(W2 / 2, H2 * 0.6, Math.min(W2, H2) * 0.15, W2 / 2, H2 * 0.6, Math.max(W2, H2) * 0.75);

    esc.addColorStop(0, "rgba(0,0,0,0)");
    esc.addColorStop(1, `rgba(40,0,10,${(0.65 * Math.min(1, imp.t / 0.6)).toFixed(3)})`);
    ctx.fillStyle = esc;
    ctx.fillRect(0, 0, W2, H2);
  }
  ruaFxFinal(ctx, e);
  ruaDesenharHud(ctx, e);
}
//@@ARQUIVO js/rua/jogo.js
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
//@@ARQUIVO js/inicio/atualizacao.js
/* js/inicio/atualizacao.js
   Aviso de NOVA VERSÃO. De tempos em tempos o jogo carrega ultima-versao.js (por <script>, sem
   rede "de programa": nada de fetch) e compara com VERSAO_DO_JOGO. Se houver versão mais nova,
   aparece uma janelinha; "Atualizar agora" recarrega a página já com os arquivos novos.

   O progresso NÃO é apagado: moedas, carros, recordes, missões e opções ficam no localStorage do
   navegador, que a recarga não toca. Este arquivo nunca escreve nem apaga nada lá.

   Sem internet (ou no app Android, que não tem o marcador) o carregamento falha em silêncio.
*/

const ATUALIZACAO = {
  intervaloMs: 10 * 60 * 1000,     // confere de novo a cada 10 min
  parametro: "atualizado",         // ?atualizado=4.38.0 faz o navegador buscar o index.html novo
};

const estadoDaAtualizacao = { avisada: "", adiada: "", janela: null, verificando: false };

// "4.10.0" > "4.9.2"? compara número a número
function versaoEhMaisNova(nova, atual) {
  const a = String(nova).split(".").map((n) => parseInt(n, 10) || 0);
  const b = String(atual).split(".").map((n) => parseInt(n, 10) || 0);

  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  }

  return false;
}

// Só interrompe o jogador na escolha de jogos (nunca no meio de uma partida)
function jogadorEstaNoHub() {
  const hub = document.getElementById("hubScreen");

  return !!hub && !hub.classList.contains("hidden");
}

function recarregarComVersaoNova(versao) {
  try {
    const url = new URL(window.location.href);

    url.searchParams.set(ATUALIZACAO.parametro, versao);
    window.location.replace(url.toString());
  } catch (erro) {
    window.location.reload();
  }
}

function fecharAvisoDeAtualizacao() {
  if (estadoDaAtualizacao.janela) estadoDaAtualizacao.janela.remove();
  estadoDaAtualizacao.janela = null;
}

function mostrarAvisoDeAtualizacao(versao) {
  if (estadoDaAtualizacao.janela) return;

  const fundo = document.createElement("div");
  const caixa = document.createElement("div");
  const titulo = document.createElement("h2");
  const texto = document.createElement("p");
  const botoes = document.createElement("div");
  const atualizar = document.createElement("button");
  const depois = document.createElement("button");

  fundo.className = "atualizacao-fundo";
  caixa.className = "atualizacao-caixa";
  caixa.setAttribute("role", "alertdialog");
  caixa.setAttribute("aria-live", "polite");
  botoes.className = "atualizacao-botoes";
  atualizar.type = "button";
  depois.type = "button";
  atualizar.className = "atualizacao-atualizar";
  depois.className = "atualizacao-depois";

  const escrever = () => {
    titulo.textContent = traduzir("atualizacao.titulo");
    texto.textContent = traduzir("atualizacao.texto", { versao });
    atualizar.textContent = traduzir("atualizacao.botao");
    depois.textContent = traduzir("atualizacao.depois");
  };

  escrever();
  if (typeof aoMudarIdioma === "function") aoMudarIdioma(() => { if (estadoDaAtualizacao.janela) escrever(); });

  atualizar.addEventListener("click", () => recarregarComVersaoNova(versao));
  depois.addEventListener("click", () => {
    estadoDaAtualizacao.adiada = versao;
    fecharAvisoDeAtualizacao();
  });

  botoes.append(atualizar, depois);
  caixa.append(titulo, texto, botoes);
  fundo.append(caixa);
  document.body.append(fundo);
  estadoDaAtualizacao.janela = fundo;
  estadoDaAtualizacao.avisada = versao;
}

// Carrega o marcador e, se houver versão mais nova, avisa
function verificarAtualizacao() {
  try {
    conferirNovaVersao();
  } catch (erro) {
    estadoDaAtualizacao.verificando = false;     // o aviso é um extra: nunca derruba o jogo
  }
}

function conferirNovaVersao() {
  const e = estadoDaAtualizacao;

  if (e.verificando || e.janela) return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return;

  e.verificando = true;

  const marcador = document.createElement("script");

  marcador.src = `ultima-versao.js?t=${Date.now()}`;
  marcador.onload = () => {
    e.verificando = false;
    marcador.remove();

    const nova = window.ULTIMA_VERSAO_DO_JOGO;

    if (!nova || !versaoEhMaisNova(nova, VERSAO_DO_JOGO)) return;
    if (e.adiada === nova) return;                 // o jogador disse "Depois": só volta a avisar na próxima visita
    if (!jogadorEstaNoHub()) return;               // não interrompe partida; tenta de novo na próxima checagem

    mostrarAvisoDeAtualizacao(nova);
  };
  marcador.onerror = () => {
    e.verificando = false;
    marcador.remove();
  };

  const destino = document.head || document.body;

  if (!destino) {
    e.verificando = false;
    return;
  }

  destino.append(marcador);
}

function iniciarAtualizacao() {
  // Tira o "?atualizado=..." do endereço (o progresso não depende dele)
  try {
    const url = new URL(window.location.href);

    if (url.searchParams.has(ATUALIZACAO.parametro)) {
      url.searchParams.delete(ATUALIZACAO.parametro);
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
  } catch (erro) {
    // endereço estranho: segue
  }

  const primeira = setTimeout(verificarAtualizacao, 2500);
  const periodica = setInterval(verificarAtualizacao, ATUALIZACAO.intervaloMs);

  // (nos testes, em Node, os temporizadores não podem segurar o processo aberto)
  [primeira, periodica].forEach((t) => { if (t && typeof t.unref === "function") t.unref(); });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) verificarAtualizacao();
  });
}
//@@ARQUIVO js/inicio/pronto.js
/* js/inicio/pronto.js
   ÚLTIMO script a carregar: se chegou aqui, todos os outros já rodaram.
   Prepara a cena inicial e libera o botão JOGAR (antes disso o menu fica
   inerte, mostrando "Carregando…").
*/

function prepararJogo() {
  try {
    // Algum arquivo falhou: mantém o menu bloqueado e explica
    if (falhasDoJogo.length) {
      const aviso = document.getElementById("carregamentoAviso");
      if (aviso) {
        // A chave fica no elemento: se o idioma mudar, o texto acompanha
        aviso.setAttribute("data-i18n", "carregamento.falha");
        aviso.textContent = traduzir("carregamento.falha");
      }
      return;
    }

    const rotuloVersao = document.getElementById("versaoDoJogo");
    const mostrarVersao = () => {
      if (rotuloVersao) rotuloVersao.textContent = traduzir("menu.versao", { versao: VERSAO_DO_JOGO });
    };

    mostrarVersao();
    aoMudarIdioma(mostrarVersao);
    atualizarUnidadesNoHud();

    if (typeof iniciarOpcoes === "function") iniciarOpcoes();
    if (typeof iniciarControle === "function") iniciarControle();
    if (typeof iniciarTiro === "function") iniciarTiro();
    if (typeof iniciarDefesa === "function") iniciarDefesa();
    if (typeof iniciarInvestidor === "function") iniciarInvestidor();
    if (typeof iniciarLabirinto === "function") iniciarLabirinto();
    if (typeof iniciarRua === "function") iniciarRua();
    if (typeof iniciarAtualizacao === "function") iniciarAtualizacao();
    if (typeof iniciarHub === "function") iniciarHub();
    if (typeof iniciarSelecaoDeCarro === "function") iniciarSelecaoDeCarro();
    if (typeof iniciarMissoes === "function") iniciarMissoes();
    if (typeof iniciarOficina === "function") iniciarOficina();
    if (typeof iniciarLayout === "function") iniciarLayout();
    if (typeof iniciarCena === "function") iniciarCena();

    window.jogoPronto = true;
    document.body.classList.remove("carregando");
  } catch (erro) {
    mostrarErroNaTela(traduzir("erro.preparar"), erro);
  }
}

prepararJogo();
