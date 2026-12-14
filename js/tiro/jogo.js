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
  piscaDeDano: 0, recorde: 0, largura: 320, altura: TIRO.alturaInterna,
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

function tiroSomDeTiro() {
  tiroRuido(0.16, 0.28, 2600);
  tocarNota({ freq: 220, freqFinal: 70, duracao: 0.14, tipo: "square", volume: 0.12 });
}

function tiroSomDeTiroInimigo() {
  tocarNota({ freq: 520, freqFinal: 180, duracao: 0.16, tipo: "sawtooth", volume: 0.07 });
}

function tiroSomDeDano() {
  tocarNota({ freq: 150, freqFinal: 60, duracao: 0.22, tipo: "sawtooth", volume: 0.14 });
}

function tiroSomDeAcerto() {
  tocarNota({ freq: 880, freqFinal: 500, duracao: 0.07, tipo: "square", volume: 0.06 });
}

function tiroSomDeItem() {
  tocarNota({ freq: 520, duracao: 0.09, tipo: "triangle", volume: 0.1 });
  tocarNota({ freq: 780, atraso: 0.08, duracao: 0.12, tipo: "triangle", volume: 0.1 });
}

function tiroSomDeRecarga() {
  tocarNota({ freq: 300, freqFinal: 420, duracao: 0.08, tipo: "square", volume: 0.07 });
  tocarNota({ freq: 420, freqFinal: 300, atraso: 0.7, duracao: 0.08, tipo: "square", volume: 0.07 });
}

function tiroSomVazio() {
  tocarNota({ freq: 180, duracao: 0.04, tipo: "square", volume: 0.05 });
}

// ----- Partida -----

function tiroNovaPartida() {
  const inicio = tiroPosicaoInicial();

  Object.assign(tiroJogo, {
    x: inicio.x, y: inicio.y, ang: 0,
    vida: TIRO.jogador.vidaMaxima,
    municao: TIRO.arma.carregador, reserva: TIRO.arma.reservaInicial,
    pontos: 0, abates: 0, onda: 0, paraNascer: 0, tempoParaNascer: 0, pausaDeOnda: 1.2, avisoDeOnda: 0,
    inimigos: [], itens: [],
    passo: 0, andando: 0,
    tempoDeTiro: 0, recuo: 0, clarao: 0, recarregando: 0, semMunicao: 0, piscaDeDano: 0,
    recorde: tiroLerRecorde(),
  });

  tiroLimparEntrada();
}

// ----- Arma -----

function tiroIniciarRecarga() {
  const faltam = TIRO.arma.carregador - tiroJogo.municao;

  if (tiroJogo.recarregando > 0 || faltam <= 0 || tiroJogo.reserva <= 0) return;

  tiroJogo.recarregando = TIRO.arma.recarga;
  tiroSomDeRecarga();
}

function tiroTerminarRecarga() {
  const faltam = TIRO.arma.carregador - tiroJogo.municao;
  const leva = Math.min(faltam, tiroJogo.reserva);

  tiroJogo.municao += leva;
  tiroJogo.reserva -= leva;
}

// Inimigo mais perto no centro da mira, se a parede não estiver na frente
function tiroAlvoDaMira(jogo) {
  const dx = Math.cos(jogo.ang);
  const dy = Math.sin(jogo.ang);
  const paredeAte = tiroDistanciaAteParede(jogo.x, jogo.y, dx, dy);
  let melhor = null;
  let melhorT = Infinity;

  for (const e of jogo.inimigos) {
    if (e.estado === "morrendo") continue;

    const rx = e.x - jogo.x;
    const ry = e.y - jogo.y;
    const t = rx * dx + ry * dy;       // quão à frente
    const lateral = Math.abs(rx * dy - ry * dx);

    if (t > 0.1 && t < paredeAte && lateral < TIRO.inimigos[e.tipo].raio + 0.06 && t < melhorT) {
      melhor = e;
      melhorT = t;
    }
  }

  return melhor;
}

function tiroAtirar(jogo) {
  if (jogo.recarregando > 0 || jogo.tempoDeTiro > 0) return;

  if (jogo.municao <= 0) {
    if (jogo.semMunicao <= 0) {
      tiroSomVazio();
      jogo.semMunicao = 0.5;
    }

    tiroIniciarRecarga();

    return;
  }

  jogo.municao -= 1;
  jogo.tempoDeTiro = TIRO.arma.cadencia;
  jogo.recuo = 1;
  jogo.clarao = 0.07;
  tiroSomDeTiro();

  const alvo = tiroAlvoDaMira(jogo);

  if (alvo) {
    tiroDanoNoInimigo(jogo, alvo, TIRO.arma.dano);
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
}

function tiroAtualizarArma(jogo, dt) {
  jogo.tempoDeTiro = Math.max(0, jogo.tempoDeTiro - dt);
  jogo.recuo = Math.max(0, jogo.recuo - dt * 6);
  jogo.clarao = Math.max(0, jogo.clarao - dt);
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

  jogo.piscaDeDano = Math.max(0, jogo.piscaDeDano - dt);
  jogo.avisoDeOnda = Math.max(0, jogo.avisoDeOnda - dt);

  if (jogo.vida <= 0) tiroTerminarPartida();
}

// ----- HUD -----

function tiroDesenharArma(ctx, W, H, jogo) {
  const escala = H / 240;
  const balanco = Math.sin(jogo.passo * 9) * 3 * escala * jogo.andando;
  const recuo = jogo.recuo * 12 * escala;
  const recarga = jogo.recarregando > 0 ? Math.sin((1 - jogo.recarregando / TIRO.arma.recarga) * Math.PI) * 40 * escala : 0;
  const cx = W / 2 + 54 * escala + balanco;
  const base = H + 4 * escala - recuo + recarga + Math.abs(balanco) * 0.6;

  ctx.save();
  ctx.translate(cx, base);
  ctx.scale(escala, escala);

  // cano e corpo
  ctx.fillStyle = "#2a2f3a";
  ctx.fillRect(-14, -118, 28, 70);
  ctx.fillStyle = "#4d5667";
  ctx.fillRect(-10, -118, 8, 70);
  ctx.fillStyle = "#14171d";
  ctx.fillRect(-14, -118, 28, 6);

  // corpo
  ctx.fillStyle = "#3a4150";
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.lineTo(-24, -58);
  ctx.lineTo(24, -58);
  ctx.lineTo(34, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#00e5ff";
  ctx.fillRect(-4, -50, 8, 26);
  ctx.fillStyle = "#1c2028";
  ctx.fillRect(-34, -6, 68, 6);

  // mão
  ctx.fillStyle = "#c98a63";
  ctx.fillRect(-22, -22, 44, 26);

  // clarão do tiro
  if (jogo.clarao > 0) {
    ctx.fillStyle = "#fff3a6";
    ctx.beginPath();
    ctx.arc(0, -126, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff9d2e";
    ctx.beginPath();
    ctx.arc(0, -126, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function tiroDesenharMira(ctx, W, H) {
  const cx = Math.round(W / 2);
  const cy = Math.round(H / 2);

  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.fillRect(cx - 1, cy - 6, 2, 4);
  ctx.fillRect(cx - 1, cy + 3, 2, 4);
  ctx.fillRect(cx - 6, cy - 1, 4, 2);
  ctx.fillRect(cx + 3, cy - 1, 4, 2);
}

function tiroDesenharMinimapa(ctx, W, jogo) {
  const celula = W >= 320 ? 3 : 2;
  const largura = TIRO_MAPA[0].length * celula;
  const altura = TIRO_MAPA.length * celula;
  const x0 = W - largura - 4;
  const y0 = 4;

  ctx.fillStyle = "rgba(4,8,16,0.55)";
  ctx.fillRect(x0 - 1, y0 - 1, largura + 2, altura + 2);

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
    if (e.estado !== "morrendo") ctx.fillRect(x0 + e.x * celula - 1, y0 + e.y * celula - 1, 2, 2);
  }

  ctx.fillStyle = "#00e5ff";
  ctx.fillRect(x0 + jogo.x * celula - 1, y0 + jogo.y * celula - 1, 3, 3);
  ctx.fillRect(x0 + (jogo.x + Math.cos(jogo.ang) * 1.6) * celula, y0 + (jogo.y + Math.sin(jogo.ang) * 1.6) * celula, 1, 1);
}

function tiroDesenharHud(ctx, W, H, jogo) {
  const fonte = Math.max(8, Math.round(Math.min(H / 20, W / 17)));
  const margem = Math.round(H / 40) + 2;

  ctx.font = `700 ${fonte}px monospace`;
  ctx.textBaseline = "alphabetic";

  // Vida (barra embaixo à esquerda)
  const larguraBarra = Math.round(W * 0.3);
  const alturaBarra = Math.round(fonte * 0.7);
  const yBarra = H - margem - alturaBarra;
  const proporcao = Math.max(0, jogo.vida / TIRO.jogador.vidaMaxima);

  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.fillText(traduzir("tiro.vida"), margem, yBarra - 3);
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(margem, yBarra, larguraBarra, alturaBarra);
  ctx.fillStyle = proporcao > 0.35 ? "#37f27a" : "#ff2e63";
  ctx.fillRect(margem + 1, yBarra + 1, Math.max(0, Math.round((larguraBarra - 2) * proporcao)), alturaBarra - 2);

  // Munição (embaixo à direita, acima dos botões de toque)
  // Em tela estreita (celular em pé) vai para o alto, longe dos botões de toque
  const estreita = W < 260;
  const yMunicao = estreita ? margem + fonte : H - margem - 2;
  const yRotulo = estreita ? margem + fonte * 2.1 : H - margem - fonte - 2;

  ctx.textAlign = "right";
  ctx.fillStyle = jogo.recarregando > 0 ? "#ffd23f" : "#ffffff";
  ctx.fillText(jogo.recarregando > 0 ? traduzir("tiro.recarregando") : `${jogo.municao} / ${jogo.reserva}`, W - margem, yMunicao);
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.fillText(traduzir("tiro.municao"), W - margem, yRotulo);

  // Placar e onda (no alto, à esquerda)
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(`${traduzir("tiro.placar")} ${jogo.pontos}`, margem, margem + fonte);
  ctx.fillStyle = "#37f2ff";
  ctx.fillText(traduzir("tiro.onda", { n: Math.max(1, jogo.onda) }), margem, margem + fonte * 2.1);

  // Faixa de aviso de nova onda, no alto e pequena (não cobre o centro)
  if (jogo.avisoDeOnda > 0 && jogo.onda > 1) {
    ctx.globalAlpha = Math.min(1, jogo.avisoDeOnda);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd23f";
    ctx.fillText(traduzir("tiro.onda", { n: jogo.onda }), W / 2, margem + fonte * 1.6);
    ctx.globalAlpha = 1;
  }

  // Sem munição
  if (jogo.municao <= 0 && jogo.reserva <= 0) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#ff2e63";
    ctx.fillText(traduzir("tiro.vazio"), W / 2, H * 0.72);
  }

  // Dano: borda vermelha
  if (jogo.piscaDeDano > 0) {
    const alfa = Math.min(0.55, jogo.piscaDeDano * 1.2);
    const grad = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.85);

    grad.addColorStop(0, "rgba(255,0,40,0)");
    grad.addColorStop(1, `rgba(255,0,40,${alfa.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  if (W >= 200) tiroDesenharMinimapa(ctx, W, jogo);
}

function tiroDesenharQuadro() {
  const canvas = document.getElementById("tiroCanvas");

  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const { largura: W, altura: H } = tiroJogo;

  ctx.imageSmoothingEnabled = false;
  tiroRenderizarMundo(ctx, W, H, tiroJogo);
  tiroDesenharArma(ctx, W, H, tiroJogo);
  tiroDesenharMira(ctx, W, H);
  tiroDesenharHud(ctx, W, H, tiroJogo);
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
