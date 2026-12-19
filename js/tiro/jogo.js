/* js/tiro/jogo.js
   PARTIDA DO TIRO: estado, laço de animação, arma, HUD (vida, munição, onda, placar, minimapa), som e as
   telas (início, pausa, fim). A tela de escolha (js/tela-inicial/menu.js) chama abrirTiro().
*/

const tiroJogo = {
  estado: "parado",      // parado | inicio | jogando | pausado | fim
  x: 1.5, y: 1.5, ang: 0,
  vida: 100, reserva: 0, municao: 0,
  pontos: 0, abates: 0, onda: 0, paraNascer: 0, tempoParaNascer: 0, pausaDeOnda: 1, avisoDeOnda: 0,
  inimigos: [], itens: [],
  passo: 0, andando: 0,
  tempoDeTiro: 0, recuo: 0, clarao: 0, recarregando: 0, semMunicao: 0,
  inclinacao: 0,
  arma: 0, armaVisual: 0, armaAnterior: 0, armasLiberadas: 1, estadoArmas: [], trocando: 0, avisoDeArma: 0, armaNova: 0,
  piscaDeDano: 0, acerto: 0, acertoFatal: false, dpr: 1, recorde: 0, largura: 320, altura: TIRO.alturaInterna,
  quadroPedido: 0, ultimoInstante: 0,
};

// ----- Recorde (guardado no aparelho, tolerante a falhas) -----

function tiroLerRecorde() {
  try {
    const n = Number(localStorage.getItem(TIRO.chaveDoRecorde));

    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch (erro) {
    return 0;
  }
}

function tiroSalvarRecorde(pontos) {
  try {
    localStorage.setItem(TIRO.chaveDoRecorde, String(Math.floor(pontos)));
  } catch (erro) {
    // sem armazenamento: o recorde vale só nesta sessão
  }
}

// ----- Sons (sintetizados; respeitam a opção de som do jogo) -----

// Cada arma tem seu estampido (estalo + corpo + batida grave + eco de sala); veja sonTiro em js/audio/sintetizador.js
function tiroSomDeTiro(id = "pistola") {
  if (id === "escopeta") {
    sonTiro({ peso: 1.7, corpo: 0.32, agudo: 2200, eco: 0.4 });
    // bombeada: dois cliques metálicos e uma batidinha de madeira
    sonRuido({ atraso: 0.45, dur: 0.05, volume: 0.35, tipo: "bandpass", freq: 2600, q: 4 });
    sonTom({ atraso: 0.46, freq: 180, freqFim: 110, dur: 0.07, volume: 0.18 });
    sonRuido({ atraso: 0.6, dur: 0.06, volume: 0.4, tipo: "bandpass", freq: 2000, q: 4 });
    sonTom({ atraso: 0.61, freq: 220, freqFim: 130, dur: 0.08, volume: 0.2 });
  } else if (id === "submetralhadora") {
    sonTiro({ peso: 0.6, corpo: 0.09, agudo: 3800, eco: 0.12 });
  } else if (id === "plasma") {
    // arma de energia: estalo de ar, "wuum" que sobe e se espalha
    sonRuido({ dur: 0.3, volume: 0.35, tipo: "bandpass", freq: 3500, freqFim: 350, q: 1.2, eco: 0.35 });
    sonTom({ freq: 520, freqFim: 90, dur: 0.32, volume: 0.22, filtro: 1500, eco: 0.3 });
    sonTom({ freq: 70, freqFim: 45, dur: 0.4, volume: 0.35 });
  } else {
    sonTiro({ peso: 1, corpo: 0.2, agudo: 3000, eco: 0.3 });
  }
}

function tiroSomDeTroca() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroTroca", { volume: 0.7 })) return;
  sonRuido({ dur: 0.07, volume: 0.25, tipo: "bandpass", freq: 1800, q: 1.5 });
  sonRuido({ atraso: 0.08, dur: 0.04, volume: 0.3, tipo: "bandpass", freq: 2800, q: 4 });
  sonTom({ atraso: 0.08, freq: 200, freqFim: 130, dur: 0.06, volume: 0.15 });
}

// Tiro de inimigo: mais baixo e abafado quanto mais longe ele está
function tiroSomDeTiroInimigo(distancia = 4) {
  const f = 1 / (1 + distancia * 0.35);

  sonRuido({ dur: 0.04, volume: 0.35 * f, tipo: "highpass", freq: 3500 - Math.min(2500, distancia * 250), ataque: 0.001 });
  sonRuido({ dur: 0.22, volume: 0.35 * f, tipo: "bandpass", freq: 1500 - Math.min(900, distancia * 80), freqFim: 500, q: 0.7, eco: 0.3 + Math.min(0.4, distancia * 0.04) });
  sonTom({ freq: 140, freqFim: 50, dur: 0.12, volume: 0.28 * f });
}

function tiroSomDeDano() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroDano", { volume: 0.9 })) {
    sonVoz({ atraso: 0.02, freq: 150, freqFim: 105, dur: 0.22, volume: 0.17, f1: 600, f2: 1100 });
    return;
  }

  sonTom({ freq: 85, freqFim: 38, dur: 0.3, volume: 0.5 });
  sonRuido({ dur: 0.18, volume: 0.3, tipo: "lowpass", freq: 600, freqFim: 200 });
  sonVoz({ atraso: 0.02, freq: 150, freqFim: 105, dur: 0.22, volume: 0.17, f1: 600, f2: 1100 });
}

// Acerto no inimigo: um "tec" seco, como o impacto de uma bala
function tiroSomDeAcerto() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroAcerto", { volume: 0.7, taxa: 0.95 + Math.random() * 0.15 })) return;
  sonRuido({ dur: 0.05, volume: 0.3, tipo: "bandpass", freq: 2200, q: 2 });
  sonTom({ freq: 1300, freqFim: 900, dur: 0.05, volume: 0.07 });
}

// Inimigo derrubado: gemido curto, corpo caindo e equipamento batendo no chão
function tiroSomDeMorte(tipo) {
  const agudo = tipo === "drone" ? 1.0 : 0.88;

  sonVoz({ freq: 170 * agudo, freqFim: 80 * agudo, dur: 0.38, volume: 0.2, f1: 650, f2: 1200 });
  sonRuido({ atraso: 0.22, dur: 0.2, volume: 0.45, tipo: "lowpass", freq: 700, freqFim: 150 });
  sonTom({ atraso: 0.22, freq: 80, freqFim: 40, dur: 0.22, volume: 0.4 });
  sonRuido({ atraso: 0.3, dur: 0.12, volume: 0.15, tipo: "bandpass", freq: 3000, q: 2 });
}

function tiroSomDeGolpe() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroGolpe", { volume: 0.9 })) return;
  sonRuido({ dur: 0.07, volume: 0.35, tipo: "bandpass", freq: 700, q: 1 });
  sonTom({ freq: 110, freqFim: 55, dur: 0.14, volume: 0.4 });
}

function tiroSomDeItem() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroItem", { volume: 0.7 })) return;
  sonSino(880, 0, 0.5, 0.09);
  sonSino(1318, 0.09, 0.6, 0.08);
}

// Recarga em três tempos: solta o pente, encaixa outro, puxa o ferrolho
function tiroSomDeRecarga() {
  const total = tiroArmaAtual().recarga || 1;

  if (typeof tocarAmostra === "function" && tocarAmostra("tiroRecargaA", { volume: 0.7 })) {
    tocarAmostra("tiroRecargaB", { volume: 0.7, atraso: total * 0.6 });
    return;
  }

  sonRuido({ dur: 0.05, volume: 0.35, tipo: "bandpass", freq: 2400, q: 3 });
  sonTom({ freq: 160, freqFim: 100, dur: 0.07, volume: 0.15 });
  sonRuido({ atraso: total * 0.45, dur: 0.06, volume: 0.4, tipo: "bandpass", freq: 1800, q: 3 });
  sonTom({ atraso: total * 0.45, freq: 220, freqFim: 130, dur: 0.08, volume: 0.22 });
  sonRuido({ atraso: total * 0.85, dur: 0.07, volume: 0.4, tipo: "bandpass", freq: 2800, q: 4 });
  sonRuido({ atraso: total * 0.85 + 0.07, dur: 0.05, volume: 0.35, tipo: "bandpass", freq: 2000, q: 4 });
}

function tiroSomVazio() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroVazio", { volume: 0.6 })) return;
  sonRuido({ dur: 0.025, volume: 0.35, tipo: "bandpass", freq: 3200, q: 5 });
  sonTom({ freq: 150, freqFim: 100, dur: 0.04, volume: 0.1 });
}

// Passo: baque surdo do calcanhar e um leve arrastar, alternando o pé
function tiroSomDePasso(lado) {
  sonTom({ freq: lado ? 70 : 82, freqFim: 45, dur: 0.07, volume: 0.22 });
  sonRuido({ dur: 0.06, volume: 0.1, tipo: "lowpass", freq: lado ? 500 : 650, freqFim: 200 });
  sonRuido({ atraso: 0.03, dur: 0.05, volume: 0.03, tipo: "bandpass", freq: 1500, q: 1 });
}

// Início de onda: buzina grave e suave, com eco
function tiroSomDeOnda() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroOnda", { volume: 0.7 })) return;
  sonTom({ freq: 110, freqFim: 116, dur: 0.9, volume: 0.22, tipo: "sawtooth", filtro: 500, ataque: 0.08, eco: 0.5 });
  sonTom({ freq: 165, freqFim: 172, dur: 0.9, volume: 0.15, tipo: "sawtooth", filtro: 600, ataque: 0.08, eco: 0.5 });
}

function tiroSomDeFim() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroFimA", { volume: 0.8 })) {
    tocarAmostra("tiroFimB", { volume: 0.8, atraso: 0.5 });
    return;
  }

  [293, 247, 220, 165].forEach((f, i) => sonSino(f, i * 0.3, 0.9, 0.12));
  sonTom({ atraso: 0.9, freq: 70, freqFim: 40, dur: 0.8, volume: 0.35, eco: 0.4 });
}

// ----- Partida -----

function tiroNovaPartida() {
  const inicio = tiroPosicaoInicial();

  Object.assign(tiroJogo, {
    x: inicio.x, y: inicio.y, ang: 0,
    vida: TIRO.jogador.vidaMaxima,
    municao: TIRO.armas[0].carregador, reserva: TIRO.armas[0].reservaInicial,
    inclinacao: 0,
    arma: 0, armaVisual: 0, armaAnterior: 0, armasLiberadas: 1, trocando: 0, avisoDeArma: 0, armaNova: 0,
    estadoArmas: TIRO.armas.map((a) => ({ municao: a.carregador, reserva: a.reservaInicial })),
    pontos: 0, abates: 0, onda: 0, paraNascer: 0, tempoParaNascer: 0, pausaDeOnda: 1.2, avisoDeOnda: 0,
    inimigos: [], itens: [], mochila: tiroMochilaVazia(), avisoDeKit: 0, projeteis: [], explosoes: [], tremor: 0, brilho: 0, mochilaAberta: false,
    passo: 0, andando: 0,
    tempoDeTiro: 0, recuo: 0, clarao: 0, recarregando: 0, semMunicao: 0, piscaDeDano: 0, acerto: 0, acertoFatal: false,
    recorde: tiroLerRecorde(),
  });

  tiroLimparEntrada();
}

// ----- Armas -----

function tiroArmaAtual(jogo = tiroJogo) {
  return TIRO.armas[jogo.arma] || TIRO.armas[0];
}

// Guarda o pente e a reserva da arma em mãos na lista; e traz de volta
function tiroSalvarArma(jogo) {
  jogo.estadoArmas[jogo.arma] = { municao: jogo.municao, reserva: jogo.reserva };
}

function tiroCarregarArma(jogo) {
  const st = jogo.estadoArmas[jogo.arma];

  jogo.municao = st.municao;
  jogo.reserva = st.reserva;
}

// Libera as armas cujo desbloqueio já chegou (por onda) e avisa quando surge uma nova
function tiroLiberarArmas(jogo) {
  let n = jogo.armasLiberadas;

  while (n < TIRO.armas.length && TIRO.armas[n].desbloqueio <= jogo.onda) n += 1;

  if (n > jogo.armasLiberadas) {
    jogo.armasLiberadas = n;
    jogo.armaNova = n - 1;
    jogo.avisoDeArma = 3.2;
  }
}

function tiroTrocarArma(jogo, indice) {
  if (indice < 0 || indice >= jogo.armasLiberadas || indice === jogo.arma || jogo.trocando > 0) return;

  tiroSalvarArma(jogo);
  jogo.armaAnterior = jogo.arma;
  jogo.arma = indice;
  tiroCarregarArma(jogo);
  jogo.recarregando = 0;
  jogo.trocando = 0.32;
  jogo.tempoDeTiro = Math.max(jogo.tempoDeTiro, 0.32);
  jogo.recuo = 0;
  jogo.clarao = 0;
  tiroSomDeTroca();
}

function tiroIniciarRecarga() {
  const arma = tiroArmaAtual();
  const faltam = arma.carregador - tiroJogo.municao;

  if (tiroJogo.recarregando > 0 || tiroJogo.trocando > 0 || faltam <= 0 || tiroJogo.reserva <= 0) return;

  tiroJogo.recarregando = arma.recarga;
  tiroSomDeRecarga();
}

function tiroTerminarRecarga() {
  const faltam = tiroArmaAtual().carregador - tiroJogo.municao;
  const leva = Math.min(faltam, tiroJogo.reserva);

  tiroJogo.municao += leva;
  tiroJogo.reserva -= leva;
}

// Inimigos atingidos por um raio saído da mira (desvio = ângulo extra). Mais perto primeiro; a parede
// bloqueia; sem "perfura" só o primeiro conta.
function tiroAcertosNoRaio(jogo, desvio = 0, alcance = Infinity, perfura = false, desvioV = 0) {
  const a = jogo.ang + desvio;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  // Inclinação do tiro: quanto ele sobe (ou desce) por unidade andada. O olho fica a meia altura da parede,
  // então o tiro bate no piso ou no teto a 0,5 / inclinação de distância.
  const inclina = (jogo.inclinacao || 0) + desvioV;
  let limite = Math.min(alcance, tiroDistanciaAteParede(jogo.x, jogo.y, dx, dy));

  if (Math.abs(inclina) > 1e-6) limite = Math.min(limite, 0.5 / Math.abs(inclina));

  const lista = [];

  for (const e of jogo.inimigos) {
    if (e.estado === "morrendo") continue;

    const rx = e.x - jogo.x;
    const ry = e.y - jogo.y;
    const t = rx * dx + ry * dy;       // quão à frente
    const lateral = Math.abs(rx * dy - ry * dx);

    if (t <= 0.1 || t >= limite || lateral >= TIRO.inimigos[e.tipo].raio + 0.06) continue;

    // Altura do tiro ao passar pelo inimigo contra o corpo dele (do pé à cabeça, com folga)
    const parametros = TIRO.inimigos[e.tipo];
    const pe = -0.5 + parametros.elevacao;
    const altura = inclina * t;
    const corpo = parametros.escala * (e.agachado > 0 ? 0.62 : 1);      // agachado: mais baixo

    if (altura < pe - 0.05 || altura > pe + corpo + 0.05) continue;

    lista.push({ e, t });
  }

  lista.sort((p, q) => p.t - q.t);

  return perfura ? lista : lista.slice(0, 1);
}

// Inimigo mais perto no centro da mira (mantido por compatibilidade)
function tiroAlvoDaMira(jogo) {
  const r = tiroAcertosNoRaio(jogo);

  return r.length ? r[0].e : null;
}

function tiroAtirar(jogo) {
  if (jogo.recarregando > 0 || jogo.tempoDeTiro > 0 || jogo.trocando > 0) return;

  const arma = tiroArmaAtual(jogo);

  if (jogo.municao <= 0) {
    if (jogo.semMunicao <= 0) {
      tiroSomVazio();
      jogo.semMunicao = 0.5;
    }

    tiroIniciarRecarga();

    return;
  }

  jogo.municao -= 1;
  jogo.tempoDeTiro = arma.cadencia;
  jogo.recuo = arma.coice;
  jogo.clarao = 0.07;
  jogo.disparouAgora = true;      // os inimigos perto da mira percebem o tiro e podem reagir
  tiroSomDeTiro(arma.id);

  let acertou = false;
  let matou = false;

  for (let i = 0; i < arma.balas; i++) {
    const desvio = (Math.random() * 2 - 1) * arma.espalhamento;

    const desvioV = (Math.random() * 2 - 1) * arma.espalhamento;

    for (const { e, t } of tiroAcertosNoRaio(jogo, desvio, arma.alcance, arma.perfura, desvioV)) {
      const queda = arma.alcance < 99 ? 1 - 0.55 * Math.min(1, t / arma.alcance) : 1;

      acertou = true;
      if (tiroDanoNoInimigo(jogo, e, arma.dano * queda)) matou = true;
    }
  }

  if (acertou) {
    jogo.acertoFatal = matou;
    jogo.acerto = 0.18;
    tiroSomDeAcerto();
  }
}

// ----- Atualização de um quadro -----

function tiroAtualizarJogador(jogo, dt) {
  const e = tiroEntrada;

  // Giro: teclas + mouse/toque
  let giro = ((e.giraDireita ? 1 : 0) - (e.giraEsquerda ? 1 : 0)) * TIRO.jogador.giroTeclas * dt + e.olhar;

  e.olhar = 0;
  jogo.ang += giro;

  // Olhar para cima e para baixo (mouse, arrastar o dedo, PgUp/PgDn; C recentraliza)
  const max = TIRO.jogador.inclinacaoMaxima;

  jogo.inclinacao += e.olharV + ((e.olhaCima ? 1 : 0) - (e.olhaBaixo ? 1 : 0)) * TIRO.jogador.giroVerticalTeclas * dt;
  jogo.inclinacao = Math.max(-max, Math.min(max, jogo.inclinacao));
  e.olharV = 0;

  if (e.centralizar) {
    jogo.inclinacao = 0;
    e.centralizar = false;
  }

  // Movimento: frente/trás e de lado, em relação à direção em que olha
  let frente = (e.frente ? 1 : 0) - (e.tras ? 1 : 0) - e.joyY;
  let lado = (e.direita ? 1 : 0) - (e.esquerda ? 1 : 0) + e.joyX;
  const tamanho = Math.hypot(frente, lado);

  if (tamanho > 1) {
    frente /= tamanho;
    lado /= tamanho;
  }

  const dx = Math.cos(jogo.ang) * frente + -Math.sin(jogo.ang) * lado;
  const dy = Math.sin(jogo.ang) * frente + Math.cos(jogo.ang) * lado;
  const passo = TIRO.jogador.velocidade * dt;

  if (tiroPodeAndar(jogo.x + dx * passo, jogo.y, TIRO.jogador.raio)) jogo.x += dx * passo;
  if (tiroPodeAndar(jogo.x, jogo.y + dy * passo, TIRO.jogador.raio)) jogo.y += dy * passo;

  jogo.andando = Math.min(1, tamanho);
  jogo.passo += dt * jogo.andando;

  // um passo a cada vez que o pé "bate" (mesmo ritmo do balanço da arma)
  const pe = Math.floor((jogo.passo * 9) / Math.PI);

  if (jogo.andando > 0.2 && pe !== jogo.ultimoPe) tiroSomDePasso(pe % 2);

  jogo.ultimoPe = pe;
}

function tiroAtualizarArma(jogo, dt) {
  jogo.tempoDeTiro = Math.max(0, jogo.tempoDeTiro - dt);
  jogo.recuo = Math.max(0, jogo.recuo - dt * 6);
  jogo.clarao = Math.max(0, jogo.clarao - dt);
  jogo.acerto = Math.max(0, jogo.acerto - dt);
  jogo.trocando = Math.max(0, jogo.trocando - dt);
  jogo.avisoDeArma = Math.max(0, jogo.avisoDeArma - dt);

  if (tiroEntrada.trocarPara >= 0) tiroTrocarArma(jogo, tiroEntrada.trocarPara);
  else if (tiroEntrada.proximaArma && jogo.armasLiberadas > 1) tiroTrocarArma(jogo, (jogo.arma + 1) % jogo.armasLiberadas);

  tiroEntrada.trocarPara = -1;
  tiroEntrada.proximaArma = false;
  jogo.semMunicao = Math.max(0, jogo.semMunicao - dt);

  if (jogo.recarregando > 0) {
    jogo.recarregando -= dt;

    if (jogo.recarregando <= 0) {
      jogo.recarregando = 0;
      tiroTerminarRecarga();
    }
  } else if (tiroEntrada.recarregar) {
    tiroIniciarRecarga();
  }

  tiroEntrada.recarregar = false;

  if (tiroEntrada.usar) tiroUsarItem(jogo, tiroEntrada.usar);

  tiroEntrada.usar = "";
  jogo.avisoDeKit = Math.max(0, (jogo.avisoDeKit || 0) - dt);

  if (tiroEntrada.atira && jogo.vida > 0) tiroAtirar(jogo);

  // Pente vazio e ainda tem reserva: recarrega sozinho
  if (jogo.municao <= 0 && jogo.recarregando <= 0 && jogo.reserva > 0 && jogo.tempoDeTiro <= 0) tiroIniciarRecarga();
}

function tiroAtualizar(jogo, dt) {
  tiroAtualizarJogador(jogo, dt);
  tiroAtualizarArma(jogo, dt);
  tiroAtualizarInimigos(jogo, dt);
  tiroAtualizarItens(jogo);
  tiroAtualizarMochila(jogo, dt);
  tiroAtualizarOndas(jogo, dt);
  jogo.disparouAgora = false;

  jogo.piscaDeDano = Math.max(0, jogo.piscaDeDano - dt);
  jogo.avisoDeOnda = Math.max(0, jogo.avisoDeOnda - dt);

  if (jogo.vida <= 0) tiroTerminarPartida();
}

// ----- HUD e arma: desenhados numa camada própria, em alta resolução (nítidos), por cima do mundo pixelado -----

function tiroTexto(ctx, texto, x, y, tamanho, cor, alinhar = "left", espaco = 0) {
  ctx.font = `800 ${tamanho}px ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace`;
  ctx.textAlign = alinhar;
  ctx.textBaseline = "alphabetic";

  if ("letterSpacing" in ctx) ctx.letterSpacing = `${espaco}px`;

  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(2, tamanho / 6);
  ctx.strokeStyle = "rgba(0,0,0,0.65)";
  ctx.strokeText(texto, x, y);
  ctx.fillStyle = cor;
  ctx.fillText(texto, x, y);

  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
}

function tiroPlaca(ctx, x, y, w, h, raio = 8) {
  ctx.beginPath();
  ctx.moveTo(x + raio, y);
  ctx.arcTo(x + w, y, x + w, y + h, raio);
  ctx.arcTo(x + w, y + h, x, y + h, raio);
  ctx.arcTo(x, y + h, x, y, raio);
  ctx.arcTo(x, y, x + w, y, raio);
  ctx.closePath();
  ctx.fillStyle = "rgba(6,10,22,0.58)";
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(120,200,255,0.25)";
  ctx.stroke();
}

function tiroPintarPistola(ctx) {
  let g;

  g = ctx.createLinearGradient(-36, 0, 36, 0);
  g.addColorStop(0, "#232a38");
  g.addColorStop(0.45, "#5b667c");
  g.addColorStop(1, "#262d3b");
  ctx.fillStyle = g;
  ctx.fillRect(-36, -158, 72, 52);

  // corrediça em perspectiva (afunila para a frente)
  g = ctx.createLinearGradient(-26, 0, 26, 0);
  g.addColorStop(0, "#313a4b");
  g.addColorStop(0.5, "#8793aa");
  g.addColorStop(1, "#343d4f");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-30, -158);
  ctx.lineTo(30, -158);
  ctx.lineTo(15, -214);
  ctx.lineTo(-15, -214);
  ctx.closePath();
  ctx.fill();

  // faixa de energia
  ctx.fillStyle = "#00e5ff";
  ctx.shadowColor = "#00e5ff";
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(-3.5, -160);
  ctx.lineTo(3.5, -160);
  ctx.lineTo(1.6, -208);
  ctx.lineTo(-1.6, -208);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  // boca do cano
  ctx.fillStyle = "#10141c";
  ctx.beginPath();
  ctx.ellipse(0, -216, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#04060a";
  ctx.beginPath();
  ctx.ellipse(0, -216, 7, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // alça de mira e massa de mira
  ctx.fillStyle = "#0e1218";
  ctx.fillRect(-26, -166, 10, 8);
  ctx.fillRect(16, -166, 10, 8);
  ctx.fillRect(-2.5, -222, 5, 8);

  // brilho de borda
  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-30, -158);
  ctx.lineTo(-15, -214);
  ctx.stroke();

  return -222;
}

function tiroPintarEscopeta(ctx) {
  let g = ctx.createLinearGradient(-22, 0, 22, 0);

  // tubo do carregador (embaixo do cano)
  g.addColorStop(0, "#1c222d"); g.addColorStop(0.5, "#4a5568"); g.addColorStop(1, "#1c222d");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-24, -128); ctx.lineTo(24, -128); ctx.lineTo(13, -204); ctx.lineTo(-13, -204); ctx.closePath(); ctx.fill();

  // caixa da culatra
  g = ctx.createLinearGradient(-38, 0, 38, 0);
  g.addColorStop(0, "#232a38"); g.addColorStop(0.5, "#697590"); g.addColorStop(1, "#272e3c");
  ctx.fillStyle = g;
  ctx.fillRect(-38, -160, 76, 48);

  // cano
  g = ctx.createLinearGradient(-16, 0, 16, 0);
  g.addColorStop(0, "#2a3140"); g.addColorStop(0.5, "#aab4c8"); g.addColorStop(1, "#2d3545");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-18, -160); ctx.lineTo(18, -160); ctx.lineTo(10, -224); ctx.lineTo(-10, -224); ctx.closePath(); ctx.fill();

  // coronha de bomba (madeira)
  g = ctx.createLinearGradient(-34, 0, 34, 0);
  g.addColorStop(0, "#5a3319"); g.addColorStop(0.5, "#a86a38"); g.addColorStop(1, "#4d2c15");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-34, -112); ctx.lineTo(34, -112); ctx.lineTo(24, -172); ctx.lineTo(-24, -172); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(30,15,6,0.6)"; ctx.lineWidth = 2;

  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-30 + i * 2, -122 - i * 13); ctx.lineTo(30 - i * 2, -122 - i * 13); ctx.stroke(); }

  // boca larga e massa de mira
  ctx.fillStyle = "#0b0e14"; ctx.beginPath(); ctx.ellipse(0, -225, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e4a23a"; ctx.fillRect(-2.5, -233, 5, 8);
  ctx.strokeStyle = "rgba(255,255,255,0.3)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-18, -160); ctx.lineTo(-10, -224); ctx.stroke();

  return -230;
}

function tiroPintarSubmetralhadora(ctx) {
  let g = ctx.createLinearGradient(-32, 0, 32, 0);

  g.addColorStop(0, "#1f2a24"); g.addColorStop(0.5, "#56685c"); g.addColorStop(1, "#222e27");
  ctx.fillStyle = g;
  ctx.fillRect(-32, -156, 64, 56);

  // parte de cima, em perspectiva
  g = ctx.createLinearGradient(-26, 0, 26, 0);
  g.addColorStop(0, "#2b3a31"); g.addColorStop(0.5, "#8aa092"); g.addColorStop(1, "#2d3d33");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-28, -156); ctx.lineTo(28, -156); ctx.lineTo(13, -206); ctx.lineTo(-13, -206); ctx.closePath(); ctx.fill();

  // proteção do cano com furos
  ctx.fillStyle = "#171d19"; ctx.fillRect(-11, -222, 22, 18);
  ctx.fillStyle = "#050806";

  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(-5, -208 - i * 5, 2.2, 1.4, 0, 0, Math.PI * 2); ctx.ellipse(5, -208 - i * 5, 2.2, 1.4, 0, 0, Math.PI * 2); ctx.fill(); }

  ctx.fillStyle = "#04060a"; ctx.beginPath(); ctx.ellipse(0, -223, 8, 3, 0, 0, Math.PI * 2); ctx.fill();

  // listra laranja e mira de ponto vermelho
  ctx.fillStyle = "#ff8a1f"; ctx.fillRect(-30, -128, 60, 4);
  ctx.fillStyle = "#12161a"; ctx.fillRect(-9, -176, 18, 14);
  ctx.fillStyle = "#ff2e63"; ctx.shadowColor = "#ff2e63"; ctx.shadowBlur = 10; ctx.fillRect(-1.6, -171, 3.2, 3.2); ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-28, -156); ctx.lineTo(-13, -206); ctx.stroke();

  return -224;
}

function tiroPintarPlasma(ctx) {
  let g = ctx.createLinearGradient(-36, 0, 36, 0);

  g.addColorStop(0, "#241a33"); g.addColorStop(0.5, "#6a5a8c"); g.addColorStop(1, "#271c36");
  ctx.fillStyle = g;
  ctx.fillRect(-36, -158, 72, 52);

  // trilhos que se abrem para a frente
  g = ctx.createLinearGradient(-30, 0, 30, 0);
  g.addColorStop(0, "#3b2c52"); g.addColorStop(0.5, "#9a86c4"); g.addColorStop(1, "#3b2c52");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-32, -158); ctx.lineTo(-14, -158); ctx.lineTo(-10, -228); ctx.lineTo(-20, -228); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(32, -158); ctx.lineTo(14, -158); ctx.lineTo(10, -228); ctx.lineTo(20, -228); ctx.closePath(); ctx.fill();

  // núcleo de plasma entre os trilhos
  ctx.shadowColor = "#ff5cff"; ctx.shadowBlur = 18;
  const nuc = ctx.createLinearGradient(0, -158, 0, -228);

  nuc.addColorStop(0, "#ffd1ff"); nuc.addColorStop(1, "#b43cff");
  ctx.fillStyle = nuc;
  ctx.beginPath(); ctx.moveTo(-7, -158); ctx.lineTo(7, -158); ctx.lineTo(4, -226); ctx.lineTo(-4, -226); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;

  // anéis das bobinas
  ctx.strokeStyle = "#5ff2ff"; ctx.lineWidth = 3;

  for (const y of [-176, -194, -212]) { ctx.beginPath(); ctx.ellipse(0, y, 21 - (y + 176) / -4.5 * 0.5, 4, 0, 0, Math.PI * 2); ctx.stroke(); }

  ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-32, -158); ctx.lineTo(-20, -228); ctx.stroke();

  return -230;
}

function tiroDesenharArma(ctx, cw, ch, jogo) {
  const k = (ch * 0.46) / 230;                       // 230 unidades = altura da arma
  const balanco = Math.sin(jogo.passo * 9) * 5 * jogo.andando;
  const sobe = Math.abs(Math.cos(jogo.passo * 9)) * 4 * jogo.andando;
  const coice = Math.min(1.4, jogo.recuo);          // volta a 0 depois de cada tiro
  const recarga = jogo.recarregando > 0 ? Math.sin((1 - jogo.recarregando / tiroArmaAtual(jogo).recarga) * Math.PI) : 0;
  const troca = jogo.trocando > 0 ? Math.sin((jogo.trocando / 0.32) * Math.PI) : 0;   // desce e sobe

  // A arma desenhada só muda no meio da troca (quando está fora da tela)
  jogo.armaVisual = jogo.trocando > 0.16 ? jogo.armaAnterior : jogo.arma;

  ctx.save();
  ctx.translate(cw * 0.5 + balanco, ch + 6 * k + sobe + coice * 22 * k + recarga * 120 * k + troca * 260 * k);
  ctx.rotate((coice * -0.045) + recarga * 0.35);
  ctx.scale(k, k);

  // antebraço (manga)
  let g = ctx.createLinearGradient(-80, 0, 80, 0);

  g.addColorStop(0, "#1a2130");
  g.addColorStop(0.5, "#34415a");
  g.addColorStop(1, "#1a2130");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-86, 4);
  ctx.lineTo(-50, -70);
  ctx.lineTo(50, -70);
  ctx.lineTo(86, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#00e5ff";
  ctx.fillRect(-52, -70, 104, 4);

  // mão e empunhadura
  g = ctx.createLinearGradient(-44, 0, 44, 0);
  g.addColorStop(0, "#9a6444");
  g.addColorStop(0.5, "#dba37c");
  g.addColorStop(1, "#8d5a3c");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-46, -62);
  ctx.lineTo(-34, -112);
  ctx.lineTo(34, -112);
  ctx.lineTo(46, -62);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(60,30,18,0.55)";
  ctx.lineWidth = 2;

  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-40 + i * 3, -72 - i * 12);
    ctx.lineTo(40 - i * 3, -72 - i * 12);
    ctx.stroke();
  }

  // corpo da arma (cada uma tem o seu desenho)
  const pintores = { pistola: tiroPintarPistola, escopeta: tiroPintarEscopeta, submetralhadora: tiroPintarSubmetralhadora, plasma: tiroPintarPlasma };
  const arma = TIRO.armas[jogo.armaVisual] || TIRO.armas[0];
  const boca = (pintores[arma.id] || tiroPintarPistola)(ctx);

  // clarão do tiro: estrela + núcleo + feixe, na boca do cano
  if (jogo.clarao > 0) {
    const forca = Math.min(1, jogo.clarao / 0.07);
    const raio = 32 * arma.clarao * (0.7 + forca * 0.5);

    ctx.save();
    ctx.translate(0, boca);
    ctx.globalCompositeOperation = "lighter";

    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, raio * 1.5);

    halo.addColorStop(0, arma.cores[0]);
    halo.addColorStop(0.35, "rgba(255,150,40,0.55)");
    halo.addColorStop(1, "rgba(255,80,0,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(-raio * 1.5, -raio * 1.5, raio * 3, raio * 3);

    ctx.fillStyle = arma.cores[1];
    ctx.beginPath();

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.2;
      const r = i % 2 === 0 ? raio : raio * 0.32;

      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 1.25);
    }

    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 0, raio * 0.26, 0, Math.PI * 2);
    ctx.fill();

    // feixe indo para a frente
    ctx.fillStyle = "rgba(255,200,90,0.7)";
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(5, 0);
    ctx.lineTo(1.5, -raio * 1.6);
    ctx.lineTo(-1.5, -raio * 1.6);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  ctx.restore();
}

function tiroDesenharMira(ctx, cw, ch, jogo) {
  const cx = cw / 2;
  const cy = ch / 2;
  const abre = 6 + Math.min(1.4, jogo.recuo) * 7;
  const cor = jogo.acerto > 0 ? "#ff4d6d" : "#ffffff";

  ctx.lineCap = "round";

  for (const passo of [3.5, 1.4]) {
    ctx.strokeStyle = passo > 2 ? "rgba(0,0,0,0.55)" : cor;
    ctx.lineWidth = passo;
    ctx.beginPath();
    ctx.moveTo(cx - abre - 8, cy); ctx.lineTo(cx - abre, cy);
    ctx.moveTo(cx + abre, cy); ctx.lineTo(cx + abre + 8, cy);
    ctx.moveTo(cx, cy - abre - 8); ctx.lineTo(cx, cy - abre);
    ctx.moveTo(cx, cy + abre); ctx.lineTo(cx, cy + abre + 8);
    ctx.stroke();
  }

  ctx.fillStyle = cor;
  ctx.fillRect(cx - 1, cy - 1, 2, 2);

  // marcador de acerto (X)
  if (jogo.acerto > 0) {
    const d = 10 + (0.18 - jogo.acerto) * 40;

    ctx.strokeStyle = jogo.acertoFatal ? "#ff2e63" : "#ffffff";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - d, cy - d); ctx.lineTo(cx - d * 0.45, cy - d * 0.45);
    ctx.moveTo(cx + d, cy - d); ctx.lineTo(cx + d * 0.45, cy - d * 0.45);
    ctx.moveTo(cx - d, cy + d); ctx.lineTo(cx - d * 0.45, cy + d * 0.45);
    ctx.moveTo(cx + d, cy + d); ctx.lineTo(cx + d * 0.45, cy + d * 0.45);
    ctx.stroke();
  }
}

function tiroNomeDaArma(id) {
  const nomes = {
    pistola: traduzir("tiro.armaPistola"),
    escopeta: traduzir("tiro.armaEscopeta"),
    submetralhadora: traduzir("tiro.armaSubmetralhadora"),
    plasma: traduzir("tiro.armaPlasma"),
  };

  return nomes[id] || "";
}

// Fileira de quadradinhos 1-4 sob o minimapa: arma em mãos acesa, bloqueadas apagadas
function tiroDesenharSlots(ctx, cw, jogo, y) {
  const lado = 20;
  const folga = 5;
  const total = TIRO.armas.length * (lado + folga) - folga;
  let x = cw - total - 10;

  TIRO.armas.forEach((a, i) => {
    const livre = i < jogo.armasLiberadas;
    const atual = i === jogo.arma;

    ctx.fillStyle = atual ? "rgba(0,229,255,0.35)" : "rgba(6,10,22,0.58)";
    ctx.fillRect(x, y, lado, lado);
    ctx.lineWidth = atual ? 2 : 1;
    ctx.strokeStyle = atual ? "#00e5ff" : "rgba(120,200,255,0.25)";
    ctx.strokeRect(x, y, lado, lado);
    tiroTexto(ctx, String(i + 1), x + lado / 2, y + 15, 12, livre ? "#ffffff" : "rgba(255,255,255,0.25)", "center");
    x += lado + folga;
  });
}

function tiroDesenharMinimapa(ctx, cw, jogo) {
  const celula = cw >= 520 ? 4 : 3;
  const largura = TIRO_MAPA[0].length * celula;
  const altura = TIRO_MAPA.length * celula;
  const x0 = cw - largura - 10;
  const y0 = 10;

  tiroPlaca(ctx, x0 - 4, y0 - 4, largura + 8, altura + 8, 6);

  for (let y = 0; y < TIRO_MAPA.length; y++) {
    for (let x = 0; x < TIRO_MAPA[0].length; x++) {
      const tipo = tiroParedeEm(x, y);

      if (!tipo) continue;

      ctx.fillStyle = TIRO_COR_DA_PAREDE[tipo];
      ctx.fillRect(x0 + x * celula, y0 + y * celula, celula, celula);
    }
  }

  ctx.fillStyle = "#ff2e63";

  for (const e of jogo.inimigos) {
    if (e.estado !== "morrendo") {
      ctx.beginPath();
      ctx.arc(x0 + e.x * celula, y0 + e.y * celula, celula * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const px = x0 + jogo.x * celula;
  const py = y0 + jogo.y * celula;

  ctx.fillStyle = "#00e5ff";
  ctx.beginPath();
  ctx.arc(px, py, celula * 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#00e5ff";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px + Math.cos(jogo.ang) * celula * 2.6, py + Math.sin(jogo.ang) * celula * 2.6);
  ctx.stroke();
}

function tiroDesenharMochila(ctx, x, y, u, jogo) {
  const total = tiroTotalNaMochila(jogo);
  const w = 78 * u;
  const h = 30 * u;

  tiroPlaca(ctx, x, y, w, h);
  tiroPosicionarBotaoDaMochila(x, y, w, h);

  // mochilinha: corpo, bolso e alça (o clique de verdade é do botão HTML #tiroMochilaBtn, por cima)
  const bx = x + 10 * u;
  const by = y + 7 * u;

  ctx.strokeStyle = "rgba(190,215,255,0.9)";
  ctx.lineWidth = Math.max(1.5, 1.8 * u);
  ctx.beginPath();
  ctx.arc(bx + 7 * u, by + 1 * u, 4 * u, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = total > 0 ? "#3b6ea8" : "#2a3a52";
  ctx.fillRect(bx, by + 1 * u, 14 * u, 16 * u);
  ctx.fillStyle = total > 0 ? "#f4f4f4" : "#8a96a8";
  ctx.fillRect(bx + 3 * u, by + 7 * u, 8 * u, 7 * u);
  ctx.fillStyle = total > 0 ? "#e0245e" : "#5a3a48";
  ctx.fillRect(bx + 6.2 * u, by + 8 * u, 1.6 * u, 5 * u);
  ctx.fillRect(bx + 4.5 * u, by + 9.7 * u, 5 * u, 1.6 * u);

  tiroTexto(ctx, `x${total}`, x + w - 8 * u, y + 21 * u, 15 * u, total > 0 ? "#ffffff" : "rgba(180,210,255,0.6)", "right");

  if (jogo.avisoDeKit > 0) {
    const id = jogo.ultimoGuardado || "kit";

    ctx.globalAlpha = Math.min(1, jogo.avisoDeKit);
    tiroTexto(ctx, traduzir("tiro.guardado", { item: tiroNomeDoItem(id) }), x + w + 8 * u, y + 20 * u, 11 * u, "#7dffb0", "left", 1.2);
    ctx.globalAlpha = 1;
  }
}

// O botão HTML (clicável) fica exatamente por cima da placa desenhada; só mexe no estilo quando o tamanho muda
let tiroPosicaoDoBotaoDaMochila = "";

function tiroPosicionarBotaoDaMochila(x, y, w, h) {
  const botao = document.getElementById("tiroMochilaBtn");
  const dpr = tiroJogo.dpr || 1;

  if (!botao || !botao.style) return;

  const chave = [x, y, w, h, dpr].join(",");

  if (chave === tiroPosicaoDoBotaoDaMochila) return;

  tiroPosicaoDoBotaoDaMochila = chave;
  botao.style.left = `${x / dpr}px`;
  botao.style.top = `${y / dpr}px`;
  botao.style.width = `${w / dpr}px`;
  botao.style.height = `${h / dpr}px`;
}

function tiroNomeDoItem(id) {
  if (id === "granada") return traduzir("tiro.itemGranada");
  if (id === "bomba") return traduzir("tiro.itemBomba");
  if (id === "faca") return traduzir("tiro.itemFaca");
  if (id === "atordoante") return traduzir("tiro.itemAtordoante");

  return traduzir("tiro.itemKit");
}

function tiroDesenharHud(ctx, cw, ch, jogo) {
  const u = Math.max(0.85, Math.min(1.25, Math.min(cw, ch) / 440));
  const m = 10;

  // Placar e onda (alto, à esquerda)
  const larg = 118 * u;

  tiroPlaca(ctx, m, m, larg, 50 * u);
  tiroTexto(ctx, traduzir("tiro.placar"), m + 10, m + 16 * u, 10 * u, "rgba(180,210,255,0.85)", "left", 1.5);
  tiroTexto(ctx, String(jogo.pontos), m + 10, m + 40 * u, 22 * u, "#ffffff");
  tiroTexto(ctx, traduzir("tiro.onda", { n: Math.max(1, jogo.onda) }), m + larg - 8, m + 40 * u, 13 * u, "#37f2ff", "right");

  // Mochila (logo abaixo do placar): kits de vida guardados; H (ou o botão KIT) usa um quando a vida baixar
  tiroDesenharMochila(ctx, m, m + 56 * u, u, jogo);

  // Aviso de nova onda: pílula pequena no alto, no centro
  if (jogo.avisoDeOnda > 0 && jogo.onda > 1) {
    ctx.globalAlpha = Math.min(1, jogo.avisoDeOnda);
    tiroTexto(ctx, traduzir("tiro.onda", { n: jogo.onda }), cw / 2, 40 * u, 20 * u, "#ffd23f", "center", 2);
    ctx.globalAlpha = 1;
  }

  // Munição e vida (embaixo, à esquerda; os botões ficam à direita)
  const barra = Math.min(150 * u, cw * 0.36);
  const baixo = ch - m;
  const pouca = jogo.municao <= 3 && jogo.reserva <= 12;
  const texto = jogo.recarregando > 0 ? traduzir("tiro.recarregando") : `${jogo.municao} / ${jogo.reserva}`;

  tiroPlaca(ctx, m, baixo - 74 * u, barra + 20, 74 * u);
  tiroTexto(ctx, tiroNomeDaArma(tiroArmaAtual(jogo).id), m + 10, baixo - 56 * u, 10 * u, "rgba(180,210,255,0.85)", "left", 1.5);
  tiroTexto(ctx, texto, m + 10, baixo - 36 * u, (jogo.recarregando > 0 ? 15 : 22) * u, jogo.recarregando > 0 ? "#ffd23f" : pouca ? "#ff4d6d" : "#ffffff");
  tiroTexto(ctx, traduzir("tiro.municao"), m + 10 + barra, baixo - 36 * u, 9 * u, "rgba(180,210,255,0.7)", "right", 1.2);
  tiroTexto(ctx, traduzir("tiro.vida"), m + 10, baixo - 20 * u, 10 * u, "rgba(180,210,255,0.85)", "left", 1.5);

  const prop = Math.max(0, jogo.vida / TIRO.jogador.vidaMaxima);
  const yBarra = baixo - 14 * u;

  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(m + 10, yBarra, barra, 8 * u);
  ctx.fillStyle = prop > 0.35 ? "#37f27a" : "#ff2e63";
  ctx.fillRect(m + 10, yBarra, barra * prop, 8 * u);

  // Sem munição
  if (jogo.municao <= 0 && jogo.reserva <= 0) tiroTexto(ctx, traduzir("tiro.vazio"), cw / 2, ch * 0.7, 18 * u, "#ff4d6d", "center", 1.5);

  // Minimapa e quadros das armas
  const celulaMapa = cw >= 520 ? 4 : 3;

  if (cw >= 300) tiroDesenharMinimapa(ctx, cw, jogo);

  if (jogo.armasLiberadas > 1) tiroDesenharSlots(ctx, cw, jogo, 10 + TIRO_MAPA.length * (cw >= 300 ? celulaMapa : 0) + 14);

  // Arma nova liberada
  if (jogo.avisoDeArma > 0) {
    ctx.globalAlpha = Math.min(1, jogo.avisoDeArma);
    tiroTexto(ctx, traduzir("tiro.armaNova", { nome: tiroNomeDaArma(TIRO.armas[jogo.armaNova].id) }), cw / 2, ch * 0.2, 16 * u, "#7dffb0", "center", 1.5);
    tiroTexto(ctx, String(jogo.armaNova + 1), cw / 2, ch * 0.2 + 22 * u, 12 * u, "rgba(255,255,255,0.8)", "center");
    ctx.globalAlpha = 1;
  }
}

function tiroDesenharEfeitos(ctx, cw, ch, jogo) {
  // Vinheta suave de lente: escurece os cantos e dá foco ao centro
  const vinheta = ctx.createRadialGradient(cw / 2, ch / 2, ch * 0.35, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);

  vinheta.addColorStop(0, "rgba(0,0,10,0)");
  vinheta.addColorStop(1, "rgba(0,0,10,0.5)");
  ctx.fillStyle = vinheta;
  ctx.fillRect(0, 0, cw, ch);

  // Luz quente do tiro iluminando o cenário
  if (jogo.clarao > 0) {
    const luz = ctx.createRadialGradient(cw / 2, ch * 0.78, 10, cw / 2, ch * 0.78, ch * 0.75);

    luz.addColorStop(0, `rgba(255,190,90,${(0.22 * jogo.clarao / 0.07).toFixed(3)})`);
    luz.addColorStop(1, "rgba(255,120,30,0)");
    ctx.fillStyle = luz;
    ctx.fillRect(0, 0, cw, ch);
  }

  // Clarão da granada atordoante (você perto) e fogo de explosão próxima
  if (jogo.brilho > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.92, jogo.brilho).toFixed(3)})`;
    ctx.fillRect(0, 0, cw, ch);
  }

  // Dano e vida baixa: bordas vermelhas
  const baixa = jogo.vida > 0 && jogo.vida < 30 ? 0.18 + Math.sin(jogo.passo * 0 + performance.now() / 220) * 0.06 : 0;
  const alfa = Math.max(Math.min(0.6, jogo.piscaDeDano * 1.3), baixa);

  if (alfa > 0) {
    const grad = ctx.createRadialGradient(cw / 2, ch / 2, ch * 0.25, cw / 2, ch / 2, ch * 0.85);

    grad.addColorStop(0, "rgba(255,0,40,0)");
    grad.addColorStop(1, `rgba(255,0,40,${alfa.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
  }
}

function tiroDesenharQuadro() {
  const canvas = document.getElementById("tiroCanvas");

  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const { largura: W, altura: H } = tiroJogo;

  tiroRenderizarMundo(ctx, W, H, tiroJogo);

  const camada = document.getElementById("tiroHudCanvas");
  const hud = camada && camada.getContext ? camada.getContext("2d") : null;

  if (!hud) return;

  const dpr = tiroJogo.dpr || 1;
  const cw = camada.width / dpr;
  const ch = camada.height / dpr;

  hud.setTransform(dpr, 0, 0, dpr, 0, 0);
  hud.clearRect(0, 0, cw, ch);
  tiroDesenharEfeitos(hud, cw, ch, tiroJogo);
  tiroDesenharArma(hud, cw, ch, tiroJogo);
  tiroDesenharMira(hud, cw, ch, tiroJogo);
  tiroDesenharHud(hud, cw, ch, tiroJogo);
}

// ----- Tamanho do desenho: altura fixa, largura segue a proporção da tela -----

function tiroAjustarTamanho() {
  const canvas = document.getElementById("tiroCanvas");
  const tela = document.getElementById("tiroScreen");

  if (!canvas || !tela) return;

  const larguraDaTela = tela.clientWidth || window.innerWidth || 640;
  const alturaDaTela = tela.clientHeight || window.innerHeight || 360;
  const proporcao = larguraDaTela / Math.max(1, alturaDaTela);

  // Resolução do 3D: segue o tamanho real da tela (com o pixel do aparelho), entre o mínimo e o teto, e a
  // "qualidade" (1 = cheia) cai sozinha se o aparelho não der conta (ver tiroAjustarQualidade).
  const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  const qualidade = tiroJogo.qualidade || 1;
  const alvo = alturaDaTela * Math.min(dpr, 1.5) * qualidade;
  const altura = Math.round(Math.max(TIRO.alturaInterna * Math.min(1, qualidade + 0.25), Math.min(TIRO.alturaMaxima, alvo)));

  tiroJogo.altura = altura;
  tiroJogo.largura = Math.max(TIRO.larguraMinima, Math.min(TIRO.larguraMaxima, Math.round(altura * proporcao)));
  canvas.width = tiroJogo.largura;
  canvas.height = tiroJogo.altura;

  // Camada do HUD e da arma: resolução real da tela (texto e arma nítidos)
  const camada = document.getElementById("tiroHudCanvas");

  tiroJogo.dpr = dpr;

  if (camada) {
    camada.width = Math.round(larguraDaTela * dpr);
    camada.height = Math.round(alturaDaTela * dpr);
  }
}

// Qualidade adaptativa: mede o tempo médio dos quadros; se passar de ~26 ms baixa a resolução do 3D, se sobrar
// folga por bastante tempo sobe de novo (nunca acima de 1).
function tiroAjustarQualidade(instante) {
  const j = tiroJogo;

  if (!j.medidaQuadros) j.medidaQuadros = { n: 0, soma: 0, ultimo: 0, calma: 0 };

  const m = j.medidaQuadros;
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
    nova = Math.max(TIRO.qualidadeMinima, atual * 0.85);
    m.calma = 0;
  } else if (media < 17.5 && ++m.calma >= 5) {
    nova = Math.min(1, atual * 1.12);
    m.calma = 0;
  } else if (media >= 17.5) {
    m.calma = 0;
  }

  if (Math.abs(nova - atual) > 0.01) {
    j.qualidade = nova;
    tiroAjustarTamanho();
  }
}

// ----- Laço -----

function tiroLaco(instante) {
  if (tiroJogo.estado !== "jogando") {
    tiroJogo.quadroPedido = 0;

    return;
  }

  const dt = Math.min(0.05, Math.max(0, (instante - tiroJogo.ultimoInstante) / 1000));

  tiroJogo.ultimoInstante = instante;

  try {
    tiroAjustarQualidade(instante);
    if (!tiroJogo.mochilaAberta) tiroAtualizar(tiroJogo, dt);

    tiroDesenharQuadro();
  } catch (erro) {
    // Um erro num quadro nunca deve travar a página: pausa o tiro e deixa a corrida intacta
    console.error(erro);
    tiroJogo.estado = "pausado";
    tiroMostrarPainel("pausa");

    return;
  }

  if (tiroJogo.estado === "jogando") tiroJogo.quadroPedido = requestAnimationFrame(tiroLaco);
}

function tiroIniciarLaco() {
  if (tiroJogo.quadroPedido) cancelAnimationFrame(tiroJogo.quadroPedido);

  tiroJogo.ultimoInstante = performance.now();
  tiroJogo.quadroPedido = requestAnimationFrame(tiroLaco);
}

// ----- Telas: início, pausa e fim -----

function tiroTelaAberta() {
  const tela = document.getElementById("tiroScreen");

  return Boolean(tela) && !tela.classList.contains("hidden");
}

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

function tiroComecar() {
  tiroNovaPartida();
  tiroAjustarTamanho();
  tiroJogo.estado = "jogando";
  tiroMostrarPainel(null);
  liberarAudioSintetizado();
  tiroIniciarLaco();
  tiroPedirMouse();
}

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

function tiroEhToque() {
  try {
    return Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  } catch (erro) {
    return false;
  }
}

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

function tiroRetomar() {
  if (tiroJogo.estado !== "pausado") return;

  tiroJogo.estado = "jogando";
  tiroMostrarPainel(null);
  tiroIniciarLaco();
  tiroPedirMouse();
}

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

function abrirTiro() {
  const tela = document.getElementById("tiroScreen");

  if (!tela) return;

  tiroLigarEntrada();
  tela.classList.remove("hidden");
  tiroAjustarTamanho();
  tiroNovaPartida();
  tiroJogo.estado = "inicio";
  tiroDesenharQuadro();
  tiroMostrarPainel("inicio");
  document.getElementById("tiroToque")?.classList.toggle("tiro-toque-visivel", tiroEhToque());
}

function fecharTiro() {
  const tela = document.getElementById("tiroScreen");

  tiroJogo.estado = "parado";

  if (tiroJogo.quadroPedido) cancelAnimationFrame(tiroJogo.quadroPedido);

  tiroJogo.quadroPedido = 0;
  tiroLimparEntrada();

  try {
    if (document.exitPointerLock) document.exitPointerLock();
  } catch (erro) {
    // nada a soltar
  }

  if (tela) tela.classList.add("hidden");
}

function iniciarTiro() {
  const ligar = (id, aoClicar) => document.getElementById(id)?.addEventListener("click", aoClicar);

  ligar("tiroComecarBtn", tiroComecar);
  ligar("tiroRetomarBtn", tiroRetomar);
  ligar("tiroNovaBtn", tiroComecar);
  ligar("tiroSairBtn", fecharTiro);

  window.addEventListener("resize", () => {
    if (!tiroTelaAberta()) return;

    tiroAjustarTamanho();
    tiroDesenharQuadro();
  });

  // Mudar de aba pausa (o laço também não roda com a aba escondida)
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) tiroPausar();
  });
}
