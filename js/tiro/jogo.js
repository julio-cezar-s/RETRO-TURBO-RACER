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

function tiroRuido(duracao, volume, filtro) {
  if (typeof somLigado === "function" && !somLigado()) return;

  try {
    const ac = obterContextoDeAudio();

    if (!ac) return;

    const amostras = Math.max(1, Math.floor(ac.sampleRate * duracao));
    const buffer = ac.createBuffer(1, amostras, ac.sampleRate);
    const dados = buffer.getChannelData(0);

    for (let i = 0; i < amostras; i++) dados[i] = (Math.random() * 2 - 1) * (1 - i / amostras);

    const fonte = ac.createBufferSource();
    const passa = ac.createBiquadFilter();
    const ganho = ac.createGain();

    fonte.buffer = buffer;
    passa.type = "lowpass";
    passa.frequency.value = filtro;
    ganho.gain.value = volume;
    fonte.connect(passa);
    passa.connect(ganho);
    ganho.connect(ac.destination);
    fonte.start();
  } catch (erro) {
    // áudio indisponível: o jogo segue mudo
  }
}

function tiroNota(opcoes) {
  if (typeof tocarNota === "function") tocarNota(opcoes);
}

// Cada arma tem seu estampido: ruído (a pólvora) + um corpo grave + detalhes (bomba da escopeta, estalo, zumbido do plasma)
function tiroSomDeTiro(id = "pistola") {
  if (id === "escopeta") {
    tiroRuido(0.34, 0.5, 1600);
    tiroRuido(0.12, 0.35, 5000);
    tiroNota({ freq: 120, freqFinal: 38, duracao: 0.3, tipo: "sawtooth", volume: 0.2 });
    // bombeada: duas batidas metálicas depois do tiro
    tiroNota({ freq: 700, freqFinal: 400, atraso: 0.42, duracao: 0.04, tipo: "square", volume: 0.06 });
    tiroNota({ freq: 520, freqFinal: 300, atraso: 0.55, duracao: 0.05, tipo: "square", volume: 0.07 });
  } else if (id === "submetralhadora") {
    tiroRuido(0.1, 0.26, 3600);
    tiroNota({ freq: 300, freqFinal: 100, duracao: 0.07, tipo: "square", volume: 0.08 });
    tiroNota({ freq: 1800, freqFinal: 900, duracao: 0.025, tipo: "square", volume: 0.03 });
  } else if (id === "plasma") {
    tiroNota({ freq: 1200, freqFinal: 120, duracao: 0.38, tipo: "sawtooth", volume: 0.13 });
    tiroNota({ freq: 280, freqFinal: 1000, atraso: 0.02, duracao: 0.24, tipo: "triangle", volume: 0.09 });
    tiroNota({ freq: 80, freqFinal: 50, duracao: 0.4, tipo: "sine", volume: 0.16 });
    tiroRuido(0.2, 0.1, 6000);
  } else {
    tiroRuido(0.18, 0.34, 2800);
    tiroRuido(0.06, 0.2, 6000);
    tiroNota({ freq: 210, freqFinal: 65, duracao: 0.16, tipo: "square", volume: 0.13 });
  }
}

function tiroSomDeTroca() {
  tiroRuido(0.05, 0.12, 2500);
  tiroNota({ freq: 260, freqFinal: 380, duracao: 0.07, tipo: "square", volume: 0.05 });
  tiroNota({ freq: 400, freqFinal: 520, atraso: 0.09, duracao: 0.05, tipo: "square", volume: 0.05 });
}

// Tiro de inimigo: mais baixo e abafado quanto mais longe ele está
function tiroSomDeTiroInimigo(distancia = 4) {
  const f = 1 / (1 + distancia * 0.35);

  tiroRuido(0.14, 0.3 * f, 1800);
  tiroNota({ freq: 520, freqFinal: 160, duracao: 0.16, tipo: "sawtooth", volume: 0.09 * f });
}

function tiroSomDeDano() {
  tiroRuido(0.12, 0.3, 700);
  tiroNota({ freq: 150, freqFinal: 55, duracao: 0.26, tipo: "sawtooth", volume: 0.16 });
  tiroNota({ freq: 70, freqFinal: 45, duracao: 0.3, tipo: "sine", volume: 0.18 });
}

function tiroSomDeAcerto() {
  tiroRuido(0.05, 0.18, 1400);
  tiroNota({ freq: 880, freqFinal: 500, duracao: 0.07, tipo: "square", volume: 0.06 });
}

// Inimigo derrubado: grunhido curto que cai e uma batida no chão
function tiroSomDeMorte(tipo) {
  const grave = tipo === "drone" ? 1 : 1.25;

  tiroNota({ freq: 260 * grave, freqFinal: 70, duracao: 0.4, tipo: "sawtooth", volume: 0.1 });
  tiroRuido(0.14, 0.25, 900);
  tiroNota({ freq: 90, freqFinal: 45, atraso: 0.28, duracao: 0.18, tipo: "sine", volume: 0.15 });
  tiroRuido(0.1, 0.22, 500);
}

function tiroSomDeGolpe() {
  tiroRuido(0.1, 0.3, 600);
  tiroNota({ freq: 130, freqFinal: 60, duracao: 0.14, tipo: "square", volume: 0.1 });
}

function tiroSomDeItem() {
  tiroNota({ freq: 520, duracao: 0.09, tipo: "triangle", volume: 0.1 });
  tiroNota({ freq: 780, atraso: 0.08, duracao: 0.12, tipo: "triangle", volume: 0.1 });
  tiroNota({ freq: 1040, atraso: 0.16, duracao: 0.14, tipo: "triangle", volume: 0.08 });
}

// Recarga em três tempos: tira o pente, coloca outro, puxa o ferrolho
function tiroSomDeRecarga() {
  const total = tiroArmaAtual().recarga || 1;

  tiroRuido(0.06, 0.2, 2200);
  tiroNota({ freq: 300, freqFinal: 200, duracao: 0.06, tipo: "square", volume: 0.07 });
  tiroNota({ freq: 420, freqFinal: 520, atraso: total * 0.45, duracao: 0.07, tipo: "square", volume: 0.08 });
  tiroRuido(0.05, 0.2, 2600);
  tiroNota({ freq: 600, freqFinal: 330, atraso: total * 0.85, duracao: 0.06, tipo: "square", volume: 0.08 });
}

function tiroSomVazio() {
  tiroRuido(0.03, 0.12, 3000);
  tiroNota({ freq: 180, duracao: 0.04, tipo: "square", volume: 0.05 });
}

// Passo do jogador: baque surdo curto, alternando o tom entre os pés
function tiroSomDePasso(lado) {
  tiroRuido(0.05, 0.09, lado ? 420 : 520);
  tiroNota({ freq: lado ? 75 : 90, freqFinal: 45, duracao: 0.06, tipo: "sine", volume: 0.07 });
}

function tiroSomDeOnda() {
  tiroNota({ freq: 98, freqFinal: 110, duracao: 0.7, tipo: "sawtooth", volume: 0.1 });
  tiroNota({ freq: 147, freqFinal: 165, duracao: 0.7, tipo: "sawtooth", volume: 0.07 });
  tiroNota({ freq: 196, atraso: 0.35, duracao: 0.5, tipo: "triangle", volume: 0.06 });
}

function tiroSomDeFim() {
  [330, 262, 220, 165].forEach((f, i) => tiroNota({ freq: f, freqFinal: f * 0.9, atraso: i * 0.3, duracao: 0.45, tipo: "sawtooth", volume: 0.09 }));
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
    inimigos: [], itens: [],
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

  if (tiroEntrada.atira && jogo.vida > 0) tiroAtirar(jogo);

  // Pente vazio e ainda tem reserva: recarrega sozinho
  if (jogo.municao <= 0 && jogo.recarregando <= 0 && jogo.reserva > 0 && jogo.tempoDeTiro <= 0) tiroIniciarRecarga();
}

function tiroAtualizar(jogo, dt) {
  tiroAtualizarJogador(jogo, dt);
  tiroAtualizarArma(jogo, dt);
  tiroAtualizarInimigos(jogo, dt);
  tiroAtualizarItens(jogo);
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

function tiroDesenharHud(ctx, cw, ch, jogo) {
  const u = Math.max(0.85, Math.min(1.25, Math.min(cw, ch) / 440));
  const m = 10;

  // Placar e onda (alto, à esquerda)
  const larg = 118 * u;

  tiroPlaca(ctx, m, m, larg, 50 * u);
  tiroTexto(ctx, traduzir("tiro.placar"), m + 10, m + 16 * u, 10 * u, "rgba(180,210,255,0.85)", "left", 1.5);
  tiroTexto(ctx, String(jogo.pontos), m + 10, m + 40 * u, 22 * u, "#ffffff");
  tiroTexto(ctx, traduzir("tiro.onda", { n: Math.max(1, jogo.onda) }), m + larg - 8, m + 40 * u, 13 * u, "#37f2ff", "right");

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

  tiroJogo.altura = TIRO.alturaInterna;
  tiroJogo.largura = Math.max(TIRO.larguraMinima, Math.min(TIRO.larguraMaxima, Math.round(TIRO.alturaInterna * proporcao)));
  canvas.width = tiroJogo.largura;
  canvas.height = tiroJogo.altura;

  // Camada do HUD e da arma: resolução real da tela (texto e arma nítidos)
  const camada = document.getElementById("tiroHudCanvas");
  const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));

  tiroJogo.dpr = dpr;

  if (camada) {
    camada.width = Math.round(larguraDaTela * dpr);
    camada.height = Math.round(alturaDaTela * dpr);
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
    tiroAtualizar(tiroJogo, dt);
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
