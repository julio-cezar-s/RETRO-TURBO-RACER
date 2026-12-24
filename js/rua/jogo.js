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
  try {
    switch (evento) {
      case "pulo": sonTom({ freq: 330, freqFim: 600, dur: 0.12, volume: 0.07, tipo: "triangle" }); break;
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
  const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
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

// ----- Desenho -----

function ruaRetangulo(ctx, x, y, w, h, r) {
  ctx.beginPath();

  if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function ruaDesenharCenario(ctx, e) {
  const j = ruaJogo;
  const W = j.largura;
  const H = j.altura;
  const ceu = ctx.createLinearGradient(0, 0, 0, j.horizonte);

  ceu.addColorStop(0, "#3a7bd5");
  ceu.addColorStop(1, "#ffd9a0");
  ctx.fillStyle = ceu;
  ctx.fillRect(0, 0, W, j.horizonte + 2);

  // sol baixo e silhueta distante da cidade
  ctx.fillStyle = "rgba(255,240,200,0.8)";
  ctx.beginPath();
  ctx.arc(W * 0.72, j.horizonte - H * 0.07, H * 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6c7aa0";

  for (let i = 0; i < 16; i += 1) {
    const h = H * (0.04 + ((i * 37) % 11) / 11 * 0.09);

    ctx.fillRect((i / 16) * W, j.horizonte - h, W / 16 + 1, h + 2);
  }

  // calçadas e rua
  ctx.fillStyle = "#8d8f98";
  ctx.fillRect(0, j.horizonte, W, H - j.horizonte);

  const lE = ruaPonto(-RUA.larguraPista * 1.5, 0);
  const lD = ruaPonto(RUA.larguraPista * 1.5, 0);
  const fE = ruaPonto(-RUA.larguraPista * 1.5, RUA.visao * 3);
  const fD = ruaPonto(RUA.larguraPista * 1.5, RUA.visao * 3);

  // pista de asfalto (do longe até além da tela, embaixo)
  const baixoE = { x: j.cx + (lE.x - j.cx) * 3, y: H };
  const baixoD = { x: j.cx + (lD.x - j.cx) * 3, y: H };

  ctx.fillStyle = "#33353d";
  ctx.beginPath();
  ctx.moveTo(fE.x, fE.y);
  ctx.lineTo(fD.x, fD.y);
  ctx.lineTo(baixoD.x, baixoD.y);
  ctx.lineTo(baixoE.x, baixoE.y);
  ctx.closePath();
  ctx.fill();

  // guias da calçada
  ctx.strokeStyle = "#c9ccd6";
  ctx.lineWidth = Math.max(2, j.dpr * 2);
  ctx.beginPath();
  ctx.moveTo(fE.x, fE.y);
  ctx.lineTo(baixoE.x, baixoE.y);
  ctx.moveTo(fD.x, fD.y);
  ctx.lineTo(baixoD.x, baixoD.y);
  ctx.stroke();

  // faixas tracejadas que correm em direção ao jogador
  ctx.fillStyle = "rgba(255,255,255,0.7)";

  const passoFaixa = 5;
  const inicio = Math.floor(e.dist / passoFaixa) * passoFaixa;

  for (let k = 0; k < 24; k += 1) {
    const s0 = inicio + k * passoFaixa - e.dist;
    const s1 = s0 + passoFaixa * 0.45;

    if (s1 < -2) continue;

    for (const lado of [-0.5, 0.5]) {
      const x = lado * RUA.larguraPista * 2;
      const a = ruaPonto(x - 0.06, s0);
      const b = ruaPonto(x + 0.06, s0);
      const c = ruaPonto(x + 0.06, s1);
      const d = ruaPonto(x - 0.06, s1);

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.closePath();
      ctx.fill();
    }
  }
}

// Prédios dos dois lados, na posição fixa da rua (por isso passam correndo)
function ruaDesenharPredios(ctx, e) {
  const passo = 14;
  const primeiro = Math.floor(e.dist / passo) - 1;
  const cores = ["#7a5c8a", "#5c7a8a", "#8a6a5c", "#5c8a72", "#8a8a5c", "#6a5c8a"];

  for (let n = primeiro + Math.ceil(RUA.visao / passo) + 1; n >= primeiro; n -= 1) {
    const z = n * passo - e.dist;

    if (z < -passo) continue;

    for (const lado of [-1, 1]) {
      const h = 7 + ((n * 7 + (lado > 0 ? 3 : 0)) % 9);
      const x = lado * (RUA.larguraPista * 1.5 + 2.6 + (n % 3) * 0.4);
      const base = ruaPonto(x, z);
      const largura = 5 * base.p * ruaJogo.S;
      const altura = h * base.p * ruaJogo.S;
      const cor = cores[(n + (lado > 0 ? 2 : 0)) % cores.length];

      if (base.p < 0.04) continue;

      ctx.fillStyle = cor;
      ctx.fillRect(lado < 0 ? base.x - largura : base.x, base.y - altura, largura, altura);
      ctx.fillStyle = "rgba(255,235,160,0.55)";

      const cols = 3;
      const lin = Math.max(2, Math.floor(h / 1.8));

      for (let c = 0; c < cols; c += 1) {
        for (let l = 0; l < lin; l += 1) {
          if ((n * 13 + c * 5 + l * 3) % 4 === 0) continue;

          ctx.fillRect((lado < 0 ? base.x - largura : base.x) + largura * (0.12 + c * 0.3), base.y - altura + altura * (0.08 + l / (lin + 0.4)), largura * 0.16, altura * 0.07);
        }
      }
    }
  }
}

function ruaSombra(ctx, x, y, w, p) {
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(x, y, w, Math.max(2, w * 0.28), 0, 0, Math.PI * 2);
  ctx.fill();
}

function ruaDesenharObstaculo(ctx, o, e) {
  const j = ruaJogo;
  const z = o.s - e.dist;
  const x = ruaXDaPista(o.pista);
  const b = ruaPonto(x, z - o.prof / 2);          // face de frente (a que vem na sua direção)
  const u = b.p * j.S;                            // pixels por metro nessa profundidade
  const w = o.larg * u;
  const h = o.alt * u;

  if (b.p < 0.04) return;

  ruaSombra(ctx, b.x, b.y, w * 0.6, b.p);

  if (o.tipo === "lixeira") {
    ctx.fillStyle = "#2f8f4e";
    ruaRetangulo(ctx, b.x - w / 2, b.y - h, w, h, w * 0.12);
    ctx.fill();
    ctx.fillStyle = "#1f6b37";
    ctx.fillRect(b.x - w * 0.56, b.y - h, w * 1.12, h * 0.14);
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(b.x - w * 0.3, b.y - h * 0.75, w * 0.08, h * 0.6);
  } else if (o.tipo === "pedestre") {
    const passo = Math.sin(e.tempo * 9 + o.fase) * w * 0.18;
    const camisa = ["#e0245e", "#2d9cdb", "#f2994a", "#9b51e0", "#27ae60", "#eb5757"][o.cor];

    ctx.fillStyle = "#2b2f44";
    ctx.fillRect(b.x - w * 0.28 + passo, b.y - h * 0.46, w * 0.24, h * 0.46);
    ctx.fillRect(b.x + w * 0.04 - passo, b.y - h * 0.46, w * 0.24, h * 0.46);
    ctx.fillStyle = camisa;
    ruaRetangulo(ctx, b.x - w * 0.36, b.y - h * 0.82, w * 0.72, h * 0.4, w * 0.12);
    ctx.fill();
    ctx.fillStyle = "#f1c27d";
    ctx.beginPath();
    ctx.arc(b.x, b.y - h * 0.91, h * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3b2a20";
    ctx.beginPath();
    ctx.arc(b.x, b.y - h * 0.94, h * 0.1, Math.PI, Math.PI * 2);
    ctx.fill();
  } else if (o.tipo === "poste") {
    ctx.fillStyle = "#4b4f5c";
    ctx.fillRect(b.x - w * 0.35, b.y - h, w * 0.7, h);
    ctx.fillStyle = "#ffe08a";
    ctx.beginPath();
    ctx.arc(b.x, b.y - h, w * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e0245e";
    ctx.fillRect(b.x - w * 0.36, b.y - h * 0.45, w * 0.72, h * 0.05);
  } else if (o.tipo === "carro") {
    const cor = ["#d6314a", "#2d7dd2", "#f2b134", "#35b36b", "#8e5bd9", "#e8e8ee"][o.cor];

    ctx.fillStyle = cor;
    ruaRetangulo(ctx, b.x - w / 2, b.y - h * 0.62, w, h * 0.62, w * 0.08);
    ctx.fill();
    ruaRetangulo(ctx, b.x - w * 0.38, b.y - h, w * 0.76, h * 0.5, w * 0.12);
    ctx.fill();
    ctx.fillStyle = "#15202e";
    ruaRetangulo(ctx, b.x - w * 0.32, b.y - h * 0.94, w * 0.64, h * 0.36, w * 0.08);
    ctx.fill();
    ctx.fillStyle = "#fff3b0";
    ctx.fillRect(b.x - w * 0.44, b.y - h * 0.4, w * 0.2, h * 0.12);
    ctx.fillRect(b.x + w * 0.24, b.y - h * 0.4, w * 0.2, h * 0.12);
    ctx.fillStyle = "#1a1a1a";
    ctx.fillRect(b.x - w * 0.4, b.y - h * 0.08, w * 0.8, h * 0.08);
  } else {
    // caminhão: cabine na frente e a carroceria comprida ao fundo
    const fundo = ruaPonto(x, z + o.prof / 2);
    const wf = o.larg * fundo.p * j.S;
    const hf = o.alt * fundo.p * j.S;

    ctx.fillStyle = "#e8e8ee";
    ctx.beginPath();
    ctx.moveTo(b.x - w / 2, b.y - h * 0.9);
    ctx.lineTo(fundo.x - wf / 2, fundo.y - hf * 0.95);
    ctx.lineTo(fundo.x + wf / 2, fundo.y - hf * 0.95);
    ctx.lineTo(b.x + w / 2, b.y - h * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = ["#d6314a", "#2d7dd2", "#f2b134", "#35b36b", "#8e5bd9", "#555a66"][o.cor];
    ruaRetangulo(ctx, b.x - w / 2, b.y - h * 0.9, w, h * 0.9, w * 0.05);
    ctx.fill();
    ctx.fillStyle = "#15202e";
    ruaRetangulo(ctx, b.x - w * 0.4, b.y - h * 0.82, w * 0.8, h * 0.3, w * 0.06);
    ctx.fill();
    ctx.fillStyle = "#fff3b0";
    ctx.fillRect(b.x - w * 0.42, b.y - h * 0.3, w * 0.16, h * 0.1);
    ctx.fillRect(b.x + w * 0.26, b.y - h * 0.3, w * 0.16, h * 0.1);
    ctx.fillStyle = "#1a1a1a";
    ctx.fillRect(b.x - w * 0.48, b.y - h * 0.07, w * 0.96, h * 0.07);
  }
}

function ruaDesenharMoeda(ctx, m, e) {
  const z = m.s - e.dist;
  const b = ruaPonto(ruaXDaPista(m.pista), z);

  if (b.p < 0.05 || z < -2) return;

  const u = b.p * ruaJogo.S;
  const larg = Math.max(0.2, Math.abs(Math.cos(e.tempo * 5 + m.s)));
  const y = b.y - m.y * u;

  ctx.fillStyle = "#ffd23f";
  ctx.strokeStyle = "#b8860b";
  ctx.lineWidth = Math.max(1, u * 0.06);
  ctx.beginPath();
  ctx.ellipse(b.x, y, u * 0.3 * larg, u * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function ruaDesenharCorredor(ctx, e) {
  const j = ruaJogo;
  const q = e.jogador;
  const base = ruaPonto((q.x - 1) * RUA.larguraPista, 0);
  const u = j.S;
  const alto = q.y * u;
  const bx = base.x;
  const by = base.y - alto;
  const parado = j.estado === "inicio";
  const ciclo = parado ? 0 : Math.sin(q.passo * 3.1);
  const braco = ciclo * u * 0.28;
  const perna = q.noChao ? ciclo * u * 0.3 : u * 0.22;
  const h = RUA.corpo.alt * u;

  ruaSombra(ctx, base.x, base.y, u * 0.45 * (1 - Math.min(0.6, q.y / 3)), 1);

  // pernas
  ctx.fillStyle = "#2a3150";
  ctx.fillRect(bx - u * 0.26 + perna * 0.3, by - h * 0.46, u * 0.22, h * 0.46 - (q.noChao ? Math.max(0, -ciclo) * u * 0.18 : u * 0.1));
  ctx.fillRect(bx + u * 0.04 - perna * 0.3, by - h * 0.46, u * 0.22, h * 0.46 - (q.noChao ? Math.max(0, ciclo) * u * 0.18 : 0));
  ctx.fillStyle = "#f2f2f2";
  ctx.fillRect(bx - u * 0.28 + perna * 0.3, by - u * 0.07 - (q.noChao ? Math.max(0, -ciclo) * u * 0.18 : u * 0.1), u * 0.26, u * 0.07);
  ctx.fillRect(bx + u * 0.02 - perna * 0.3, by - u * 0.07 - (q.noChao ? Math.max(0, ciclo) * u * 0.18 : 0), u * 0.26, u * 0.07);

  // braços
  ctx.fillStyle = "#0e9aa8";
  ctx.fillRect(bx - u * 0.46, by - h * 0.82 + braco * 0.3, u * 0.14, h * 0.3);
  ctx.fillRect(bx + u * 0.32, by - h * 0.82 - braco * 0.3, u * 0.14, h * 0.3);

  // tronco (moletom) e mochila
  const g = ctx.createLinearGradient(bx - u * 0.35, 0, bx + u * 0.35, 0);

  g.addColorStop(0, "#0e9aa8");
  g.addColorStop(0.5, "#33e0f0");
  g.addColorStop(1, "#0e9aa8");
  ctx.fillStyle = g;
  ruaRetangulo(ctx, bx - u * 0.36, by - h * 0.86, u * 0.72, h * 0.44, u * 0.14);
  ctx.fill();
  ctx.fillStyle = "#ffd23f";
  ruaRetangulo(ctx, bx - u * 0.22, by - h * 0.82, u * 0.44, h * 0.3, u * 0.08);
  ctx.fill();

  // cabeça (de costas) com cabelo e boné
  ctx.fillStyle = "#f1c27d";
  ctx.beginPath();
  ctx.arc(bx, by - h * 0.93, h * 0.095, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff8a1e";
  ctx.beginPath();
  ctx.arc(bx, by - h * 0.95, h * 0.1, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(bx - h * 0.1, by - h * 0.95, h * 0.2, h * 0.03);
}

function ruaDesenharHud(ctx, e) {
  const j = ruaJogo;
  const u = j.dpr;
  const x = 14 * u;
  const texto = String(ruaPontos(e));

  ctx.save();
  ctx.textBaseline = "top";
  ctx.font = `bold ${Math.round(30 * u)}px monospace`;
  ctx.lineWidth = 5 * u;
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
}

function ruaDesenhar() {
  const canvas = document.getElementById("ruaCanvas");
  const e = ruaJogo.e;

  if (!canvas || !e) return;

  const ctx = canvas.getContext("2d");

  if (!ctx) return;

  ruaDesenharCenario(ctx, e);
  ruaDesenharPredios(ctx, e);

  // do mais longe para o mais perto (o jogador fica no meio da fila, junto de z = 0)
  const itens = [];

  for (const o of e.obstaculos) itens.push({ z: o.s - e.dist, f: () => ruaDesenharObstaculo(ctx, o, e) });
  for (const m of e.moedas) itens.push({ z: m.s - e.dist, f: () => ruaDesenharMoeda(ctx, m, e) });

  itens.push({ z: 0, f: () => ruaDesenharCorredor(ctx, e) });
  itens.sort((a, b) => b.z - a.z);

  for (const it of itens) if (it.z > -RUA.corpo.prof * 3) it.f();

  for (const q of e.particulas) {
    const b = ruaPonto(q.x, 0);

    ctx.globalAlpha = Math.max(0, q.vida / q.total);
    ctx.fillStyle = q.cor;
    ctx.fillRect(b.x - 3, b.y - q.y * ruaJogo.S - 3, 6, 6);
  }

  ctx.globalAlpha = 1;
  ruaDesenharHud(ctx, e);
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

    for (const ev of j.e.eventos) ruaSom(ev);

    j.e.eventos = [];
    ruaDesenhar();
  } catch (erro) {
    console.error(erro);
    j.estado = "pausado";
    ruaMostrarPainel("pausa");

    return;
  }

  if (j.e.estado === "fim") {
    ruaTerminar();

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
    const quem = { lixeira: "rua.bateuLixeira", pedestre: "rua.bateuPedestre", poste: "rua.bateuPoste", carro: "rua.bateuCarro", caminhao: "rua.bateuCaminhao" };
    const textos = {
      "rua.bateuLixeira": traduzir("rua.bateuLixeira"),
      "rua.bateuPedestre": traduzir("rua.bateuPedestre"),
      "rua.bateuPoste": traduzir("rua.bateuPoste"),
      "rua.bateuCarro": traduzir("rua.bateuCarro"),
      "rua.bateuCaminhao": traduzir("rua.bateuCaminhao"),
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
  ruaSom("batida");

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
