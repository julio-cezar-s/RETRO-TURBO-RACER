/* js/pulo/jogo.js
   PULO INFINITO (4.48.0): tela, laço de animação, controles, desenho, sons e painéis (início, pausa, fim).
   As regras ficam em motor.js e os números em dados.js. A tela de escolha (js/tela-inicial/menu.js) chama abrirPulo().
   Objetivo: subir o mais alto possível pulando de plataforma em plataforma, pegando moedas e itens e desviando dos robôs.
*/

const puloJogo = {
  estado: "parado",          // parado | inicio | jogando | pausado | fim
  e: null,                   // estado da partida (motor.js)
  melhor: 0, novoRecorde: false,
  esquerda: false, direita: false, ponteiros: new Map(),
  largura: 360, altura: 640, dpr: 1, escala: 1, margemX: 0,
  quadroPedido: 0, ultimoInstante: 0, estrelas: null,
};

function puloLerMelhor() {
  try {
    const n = Number(localStorage.getItem(PULO.chave));

    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch (erro) {
    return 0;
  }
}

function puloSalvarMelhor(n) {
  try {
    localStorage.setItem(PULO.chave, String(Math.floor(n)));
  } catch (erro) {
    // sem armazenamento: vale só nesta sessão
  }
}

// ----- Sons (sintetizados; respeitam a opção de som do jogo) -----

function puloSom(evento) {
  try {
    switch (evento) {
      case "pulo": sonTom({ freq: 360, freqFim: 620, dur: 0.11, volume: 0.07, tipo: "triangle" }); break;
      case "mola": sonTom({ freq: 260, freqFim: 980, dur: 0.22, volume: 0.1, tipo: "square" }); break;
      case "moeda": sonTom({ freq: 880, freqFim: 1320, dur: 0.1, volume: 0.07, tipo: "square" }); break;
      case "quebrou": sonRuido({ dur: 0.18, volume: 0.1, freq: 900, freqFim: 200 }); break;
      case "abate": sonTom({ freq: 420, freqFim: 120, dur: 0.18, volume: 0.1, tipo: "sawtooth" }); break;
      case "jetpack": sonRuido({ dur: 0.5, volume: 0.1, freq: 500, freqFim: 1400 }); break;
      case "escudo": sonTom({ freq: 520, freqFim: 1040, dur: 0.25, volume: 0.09, tipo: "sine" }); break;
      case "escudoQuebrou": sonTom({ freq: 700, freqFim: 200, dur: 0.2, volume: 0.09, tipo: "triangle" }); break;
      case "queda": sonTom({ freq: 420, freqFim: 70, dur: 0.6, volume: 0.12, tipo: "sawtooth" }); break;
      default: break;
    }
  } catch (erro) {
    // o som é um extra: nunca derruba o jogo
  }
}

// ----- Tamanho -----

function puloAjustarTamanho() {
  const canvas = document.getElementById("puloCanvas");
  const tela = document.getElementById("puloScreen");

  if (!canvas || !tela) return;

  const larguraDaTela = tela.clientWidth || window.innerWidth || 640;
  const alturaDaTela = tela.clientHeight || window.innerHeight || 360;
  const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  const j = puloJogo;

  canvas.width = Math.round(larguraDaTela * dpr);
  canvas.height = Math.round(alturaDaTela * dpr);
  j.largura = canvas.width;
  j.altura = canvas.height;
  j.dpr = dpr;
  // Em tela deitada vê-se menos do mundo na vertical, para o personagem e as plataformas ficarem maiores
  const alturaRef = canvas.width / canvas.height > 1.2 ? PULO.alturaBase * 0.78 : PULO.alturaBase;

  j.escala = Math.min(canvas.height / alturaRef, canvas.width / PULO.largura);
  j.margemX = (canvas.width - PULO.largura * j.escala) / 2;

  if (j.e) j.e.visivel = canvas.height / j.escala;
}

// ----- Desenho -----

function puloMisturar(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));

  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",")})`;
}

function puloCeu(metros) {
  const amb = PULO.ambientes;
  let i = 0;

  for (let k = 0; k < amb.length; k += 1) if (metros >= amb[k].de) i = k;

  const prox = amb[Math.min(amb.length - 1, i + 1)];
  const t = prox === amb[i] ? 0 : Math.min(1, (metros - amb[i].de) / Math.max(1, (prox.de - amb[i].de) * 0.6));

  return {
    topo: puloMisturar(amb[i].ceu[0], prox.ceu[0], t),
    base: puloMisturar(amb[i].ceu[1], prox.ceu[1], t),
    estrelas: amb[i].estrelas + (prox.estrelas - amb[i].estrelas) * t,
  };
}

function puloEstrelas() {
  if (!puloJogo.estrelas) {
    const r = puloAleatorio(777);

    puloJogo.estrelas = Array.from({ length: 90 }, () => ({ x: r(), y: r(), t: 0.5 + r() * 1.8, f: r() * 6.28, z: r() }));
  }

  return puloJogo.estrelas;
}

function puloRetangulo(ctx, x, y, w, h, r) {
  ctx.beginPath();

  if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function puloDesenharFundo(ctx, e, s) {
  const j = puloJogo;
  const metros = puloMetros(e);
  const ceu = puloCeu(metros);
  const grad = ctx.createLinearGradient(0, 0, 0, j.altura);

  grad.addColorStop(0, ceu.topo);
  grad.addColorStop(1, ceu.base);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, j.largura, j.altura);

  // Estrelas piscando, com um leve parallax
  if (ceu.estrelas > 0.02) {
    for (const st of puloEstrelas()) {
      const y = ((st.y * j.altura - e.cameraY * s * 0.06 * (0.4 + st.z)) % j.altura + j.altura) % j.altura;
      const piscar = 0.5 + 0.5 * Math.sin(e.tempo * st.t + st.f);

      ctx.fillStyle = `rgba(255,255,255,${(ceu.estrelas * (0.35 + 0.65 * piscar)).toFixed(3)})`;
      ctx.fillRect(st.x * j.largura, y, (1 + st.z * 1.6) * j.dpr, (1 + st.z * 1.6) * j.dpr);
    }
  }

  // Nuvens (de dia e de tarde) ou um planeta distante (no espaço)
  if (ceu.estrelas < 0.7) {
    ctx.fillStyle = `rgba(255,255,255,${(0.55 * (1 - ceu.estrelas)).toFixed(3)})`;

    for (let i = 0; i < 5; i += 1) {
      const x = ((i * 0.27 + 0.1) * j.largura + e.tempo * 6 * s * (0.5 + i * 0.2)) % (j.largura + 200 * s) - 100 * s;
      const y = (((i * 0.37 + 0.05) * j.altura - e.cameraY * s * 0.18) % j.altura + j.altura) % j.altura;

      ctx.beginPath();
      ctx.ellipse(x, y, 46 * s, 14 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 26 * s, y - 8 * s, 28 * s, 14 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (ceu.estrelas > 0.6) {
    const y = ((0.22 * j.altura - e.cameraY * s * 0.03) % (j.altura * 1.4));
    const r = 70 * s;
    const pl = ctx.createRadialGradient(j.largura * 0.78 - r * 0.3, y - r * 0.3, r * 0.1, j.largura * 0.78, y, r);

    pl.addColorStop(0, "rgba(190,150,255,0.55)");
    pl.addColorStop(1, "rgba(40,20,90,0.55)");
    ctx.fillStyle = pl;
    ctx.beginPath();
    ctx.arc(j.largura * 0.78, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function puloDesenharPlataforma(ctx, p, s, ex, ey, tempo) {
  const w = p.largura * s;
  const h = PULO.plataforma.altura * s;
  const x = ex(p.x) - w / 2;
  let y = ey(p.y);

  if (p.quebrada > 0) y += p.quebrada * p.quebrada * 60 * s;

  ctx.save();

  if (p.quebrada > 0) ctx.globalAlpha = Math.max(0, 1 - p.quebrada / 3);

  if (p.tipo === "nuvem") {
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, y + h * 0.5, w * 0.5, h * 0.7, 0, 0, Math.PI * 2);
    ctx.ellipse(x + w * 0.3, y + h * 0.2, w * 0.24, h * 0.8, 0, 0, Math.PI * 2);
    ctx.ellipse(x + w * 0.68, y + h * 0.15, w * 0.26, h * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const [topo, base, brilho] = p.tipo === "movel" ? ["#7cc4ff", "#2468b8", "#d6efff"] : p.tipo === "fragil" ? ["#d9a066", "#7a4a22", "#f2cfa0"] : ["#7dff9a", "#1f9a45", "#d9ffe3"];
    const g = ctx.createLinearGradient(0, y, 0, y + h);

    g.addColorStop(0, topo);
    g.addColorStop(1, base);
    ctx.fillStyle = g;
    puloRetangulo(ctx, x, y, w, h, h * 0.45);
    ctx.fill();
    ctx.fillStyle = brilho;
    ctx.globalAlpha = (ctx.globalAlpha || 1) * 0.6;
    ctx.fillRect(x + h * 0.4, y + h * 0.12, w - h * 0.8, Math.max(1, h * 0.14));
    ctx.globalAlpha = p.quebrada > 0 ? Math.max(0, 1 - p.quebrada / 3) : 1;

    if (p.tipo === "fragil") {
      ctx.strokeStyle = "#4a2a10";
      ctx.lineWidth = Math.max(1, s * 1.4);
      ctx.beginPath();
      ctx.moveTo(x + w * 0.3, y);
      ctx.lineTo(x + w * 0.38, y + h * 0.6);
      ctx.lineTo(x + w * 0.33, y + h);
      ctx.moveTo(x + w * 0.7, y);
      ctx.lineTo(x + w * 0.62, y + h * 0.5);
      ctx.stroke();
    } else if (p.tipo === "movel") {
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(tempo * 6);
      ctx.fillRect(x + w * 0.45, y + h * 0.35, w * 0.1, h * 0.3);
    }
  }

  ctx.restore();
}

function puloDesenharItem(ctx, it, s, ex, ey) {
  const x = ex(it.x);
  const y = ey(it.y);

  if (it.tipo === "mola") {
    const c = it.usada > 0 ? 0.45 : 1;
    const h = 14 * s * c;

    ctx.strokeStyle = "#ffe14a";
    ctx.lineWidth = Math.max(2, 3 * s);
    ctx.beginPath();
    ctx.moveTo(x - 9 * s, y);

    for (let k = 0; k < 4; k += 1) ctx.lineTo(x + (k % 2 ? -9 : 9) * s, y - h * (k + 1) / 4);

    ctx.stroke();
    ctx.fillStyle = "#ff5470";
    ctx.fillRect(x - 11 * s, y - h - 3 * s, 22 * s, 4 * s);
  } else if (it.tipo === "jetpack") {
    ctx.fillStyle = "#c9ced8";
    puloRetangulo(ctx, x - 10 * s, y - 16 * s, 20 * s, 30 * s, 5 * s);
    ctx.fill();
    ctx.fillStyle = "#ff5470";
    ctx.fillRect(x - 10 * s, y - 6 * s, 20 * s, 5 * s);
    ctx.fillStyle = "#ffb347";
    ctx.beginPath();
    ctx.moveTo(x - 6 * s, y + 14 * s);
    ctx.lineTo(x, y + 24 * s);
    ctx.lineTo(x + 6 * s, y + 14 * s);
    ctx.fill();
  } else {
    ctx.strokeStyle = "rgba(125,255,176,0.95)";
    ctx.fillStyle = "rgba(125,255,176,0.22)";
    ctx.lineWidth = Math.max(2, 2.4 * s);
    ctx.beginPath();
    ctx.arc(x, y, 14 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#7dffb0";
    ctx.beginPath();
    ctx.moveTo(x, y - 8 * s);
    ctx.lineTo(x + 7 * s, y - 4 * s);
    ctx.lineTo(x + 5 * s, y + 5 * s);
    ctx.lineTo(x, y + 9 * s);
    ctx.lineTo(x - 5 * s, y + 5 * s);
    ctx.lineTo(x - 7 * s, y - 4 * s);
    ctx.closePath();
    ctx.fill();
  }
}

function puloDesenharMoeda(ctx, m, s, ex, ey, tempo) {
  const x = ex(m.x);
  const y = ey(m.y);
  const larg = Math.max(0.15, Math.abs(Math.cos(tempo * 4 + m.x * 0.05)));

  ctx.fillStyle = "#ffd23f";
  ctx.strokeStyle = "#b8860b";
  ctx.lineWidth = Math.max(1, 1.6 * s);
  ctx.beginPath();
  ctx.ellipse(x, y, PULO.moeda.raio * s * larg, PULO.moeda.raio * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.fillRect(x - 1 * s, y - 6 * s, 2 * s * larg, 8 * s);
}

function puloDesenharRobo(ctx, r, s, ex, ey, tempo) {
  const x = ex(r.x);
  const y = ey(r.y + Math.sin(tempo * 3 + r.fase) * 6);
  const w = PULO.inimigo.largura * s;
  const h = PULO.inimigo.altura * s;

  // hélice no alto
  ctx.strokeStyle = "#cfd6e4";
  ctx.lineWidth = Math.max(2, 2.5 * s);
  const giro = Math.cos(tempo * 40 + r.fase) * w * 0.55;

  ctx.beginPath();
  ctx.moveTo(x - giro, y - h * 0.62);
  ctx.lineTo(x + giro, y - h * 0.62);
  ctx.moveTo(x, y - h * 0.62);
  ctx.lineTo(x, y - h * 0.42);
  ctx.stroke();

  const g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);

  g.addColorStop(0, "#ff7a8c");
  g.addColorStop(1, "#b3203a");
  ctx.fillStyle = g;
  puloRetangulo(ctx, x - w / 2, y - h / 2, w, h, h * 0.35);
  ctx.fill();
  ctx.strokeStyle = "#5a0f1e";
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.stroke();

  // olho
  ctx.fillStyle = "#1a1020";
  puloRetangulo(ctx, x - w * 0.34, y - h * 0.2, w * 0.68, h * 0.38, h * 0.18);
  ctx.fill();
  ctx.fillStyle = "#ffe14a";
  ctx.beginPath();
  ctx.arc(x + Math.sin(tempo * 2 + r.fase) * w * 0.14, y - h * 0.01, h * 0.1, 0, Math.PI * 2);
  ctx.fill();

  // pés
  ctx.fillStyle = "#5a0f1e";
  ctx.fillRect(x - w * 0.3, y + h * 0.48, w * 0.18, h * 0.14);
  ctx.fillRect(x + w * 0.12, y + h * 0.48, w * 0.18, h * 0.14);
}

function puloDesenharJogador(ctx, e, s, ex, ey) {
  const j = e.jogador;
  const J = PULO.jogador;
  const esticar = j.esticar;
  const w = J.largura * s * (1 - 0.12 * Math.abs(esticar));
  const h = J.altura * s * (1 + 0.16 * Math.abs(esticar));

  const desenhar = (cx) => {
    const y = ey(j.y);

    // mochila a jato e chama
    if (e.jetpack > 0) {
      ctx.fillStyle = "#c9ced8";
      puloRetangulo(ctx, cx - w * 0.78, y - h * 0.8, w * 0.34, h * 0.55, w * 0.1);
      ctx.fill();
      puloRetangulo(ctx, cx + w * 0.44, y - h * 0.8, w * 0.34, h * 0.55, w * 0.1);
      ctx.fill();
      ctx.fillStyle = "#ffb347";

      const f = (0.8 + 0.4 * Math.sin(e.tempo * 50)) * h * 0.55;

      for (const dx of [-0.61, 0.61]) {
        ctx.beginPath();
        ctx.moveTo(cx + w * (dx - 0.12), y - h * 0.25);
        ctx.lineTo(cx + w * dx, y - h * 0.25 + f);
        ctx.lineTo(cx + w * (dx + 0.12), y - h * 0.25);
        ctx.fill();
      }
    }

    // corpo (um carrinho retrô de pé, com visor)
    const g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);

    g.addColorStop(0, "#ffb02e");
    g.addColorStop(0.55, "#ffe27a");
    g.addColorStop(1, "#e6881a");
    ctx.fillStyle = g;
    puloRetangulo(ctx, cx - w / 2, y - h, w, h * 0.88, w * 0.36);
    ctx.fill();
    ctx.strokeStyle = "#8a4a08";
    ctx.lineWidth = Math.max(1, 1.6 * s);
    ctx.stroke();

    // faixa de corrida
    ctx.fillStyle = "#e0245e";
    ctx.fillRect(cx - w * 0.08, y - h * 0.98, w * 0.16, h * 0.8);

    // visor
    const olhar = j.olhaPara * w * 0.07;

    ctx.fillStyle = "#16222f";
    puloRetangulo(ctx, cx - w * 0.38 + olhar, y - h * 0.82, w * 0.76, h * 0.26, h * 0.12);
    ctx.fill();
    ctx.fillStyle = "#7df0ff";
    ctx.beginPath();
    ctx.arc(cx - w * 0.14 + olhar * 1.4, y - h * 0.69, h * 0.06, 0, Math.PI * 2);
    ctx.arc(cx + w * 0.14 + olhar * 1.4, y - h * 0.69, h * 0.06, 0, Math.PI * 2);
    ctx.fill();

    // rodas/pés
    ctx.fillStyle = "#1a1d26";
    const abre = esticar > 0 ? 0.08 : 0;

    puloRetangulo(ctx, cx - w * (0.44 + abre), y - h * 0.16, w * 0.3, h * 0.16, h * 0.07);
    ctx.fill();
    puloRetangulo(ctx, cx + w * (0.14 + abre), y - h * 0.16, w * 0.3, h * 0.16, h * 0.07);
    ctx.fill();

    // escudo
    if (e.escudo > 0) {
      const aviso = e.escudo < 3 && Math.floor(e.tempo * 8) % 2 === 0;

      ctx.strokeStyle = `rgba(125,255,176,${aviso ? 0.25 : 0.9})`;
      ctx.fillStyle = "rgba(125,255,176,0.16)";
      ctx.lineWidth = Math.max(2, 2.5 * s);
      ctx.beginPath();
      ctx.arc(cx, y - h * 0.5, h * 0.82, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  };

  const x = ex(j.x);

  desenhar(x);

  // perto da borda, o personagem aparece também do outro lado
  if (j.x < J.largura) desenhar(ex(j.x + PULO.largura));
  else if (j.x > PULO.largura - J.largura) desenhar(ex(j.x - PULO.largura));
}

function puloDesenharHud(ctx, e) {
  const jg = puloJogo;
  const u = jg.dpr;
  const x = 14 * u + (jg.margemX > 0 ? jg.margemX : 0);
  const pontos = puloPontos(e);

  ctx.save();
  ctx.textBaseline = "top";
  ctx.font = `bold ${Math.round(30 * u)}px monospace`;
  ctx.lineWidth = 5 * u;
  ctx.strokeStyle = "rgba(0,0,40,0.75)";
  ctx.strokeText(String(pontos), x, 10 * u);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(String(pontos), x, 10 * u);

  ctx.font = `bold ${Math.round(14 * u)}px monospace`;
  ctx.fillStyle = "#ffd23f";
  ctx.strokeText(`${puloMetros(e)} m   $ ${e.moedasColetadas}`, x, 46 * u);
  ctx.fillText(`${puloMetros(e)} m   $ ${e.moedasColetadas}`, x, 46 * u);

  // barras dos poderes ativos
  let by = 68 * u;

  for (const [valor, total, cor] of [[e.jetpack, PULO.jetpack.duracao, "#ffb347"], [e.escudo, PULO.escudo.duracao, "#7dffb0"]]) {
    if (valor <= 0) continue;

    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(x, by, 90 * u, 7 * u);
    ctx.fillStyle = cor;
    ctx.fillRect(x, by, 90 * u * (valor / total), 7 * u);
    by += 11 * u;
  }

  ctx.restore();
}

function puloDesenhar() {
  const canvas = document.getElementById("puloCanvas");
  const e = puloJogo.e;

  if (!canvas || !e) return;

  const ctx = canvas.getContext("2d");

  if (!ctx) return;

  const j = puloJogo;
  const s = j.escala;
  const ex = (x) => j.margemX + x * s;
  const ey = (y) => (y - e.cameraY) * s;

  puloDesenharFundo(ctx, e, s);

  // faixa de jogo (aparece quando a tela é mais larga que a pista)
  if (j.margemX > 2) {
    ctx.fillStyle = "rgba(0,0,30,0.28)";
    ctx.fillRect(0, 0, j.margemX, j.altura);
    ctx.fillRect(j.largura - j.margemX, 0, j.margemX, j.altura);
    ctx.fillStyle = "rgba(125,240,255,0.55)";
    ctx.fillRect(j.margemX - 1, 0, 2, j.altura);
    ctx.fillRect(j.largura - j.margemX - 1, 0, 2, j.altura);
  }

  for (const p of e.plataformas) puloDesenharPlataforma(ctx, p, s, ex, ey, e.tempo);
  for (const it of e.itens) puloDesenharItem(ctx, it, s, ex, ey);
  for (const m of e.moedas) puloDesenharMoeda(ctx, m, s, ex, ey, e.tempo);
  for (const r of e.inimigos) puloDesenharRobo(ctx, r, s, ex, ey, e.tempo);

  puloDesenharJogador(ctx, e, s, ex, ey);

  for (const q of e.particulas) {
    ctx.globalAlpha = Math.max(0, q.vida / q.total);
    ctx.fillStyle = q.cor;
    ctx.fillRect(ex(q.x) - 2 * s, ey(q.y) - 2 * s, 4 * s, 4 * s);
  }

  ctx.globalAlpha = 1;
  puloDesenharHud(ctx, e);
}

// ----- Controles -----

function puloDirecao() {
  return (puloJogo.direita ? 1 : 0) - (puloJogo.esquerda ? 1 : 0);
}

function puloAtualizarPonteiros() {
  let esq = false;
  let dir = false;

  for (const lado of puloJogo.ponteiros.values()) {
    if (lado < 0) esq = true;
    else dir = true;
  }

  puloJogo.tocouEsq = esq;
  puloJogo.tocouDir = dir;
}

function puloDirecaoTotal() {
  const j = puloJogo;

  return Math.max(-1, Math.min(1, puloDirecao() + (j.tocouDir ? 1 : 0) - (j.tocouEsq ? 1 : 0)));
}

function puloLimparEntrada() {
  const j = puloJogo;

  j.esquerda = false;
  j.direita = false;
  j.ponteiros.clear();
  j.tocouEsq = false;
  j.tocouDir = false;
}

function puloTecla(evento, apertou) {
  if (!puloTelaAberta()) return;

  const k = evento.key;

  if (k === "ArrowLeft" || k === "a" || k === "A") puloJogo.esquerda = apertou;
  else if (k === "ArrowRight" || k === "d" || k === "D") puloJogo.direita = apertou;
  else if (apertou && (k === "p" || k === "P" || k === "Escape")) {
    if (puloJogo.estado === "jogando") puloPausar();
    else if (puloJogo.estado === "pausado") puloRetomar();
  } else return;

  if (puloJogo.estado === "jogando" && typeof evento.preventDefault === "function") evento.preventDefault();
}

function puloLado(evento) {
  const canvas = document.getElementById("puloCanvas");
  const r = canvas && canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
  const meio = r ? r.left + r.width / 2 : (window.innerWidth || 640) / 2;

  return evento.clientX < meio ? -1 : 1;
}

function puloLigarEntrada() {
  if (puloJogo.entradaLigada) return;

  puloJogo.entradaLigada = true;
  document.addEventListener("keydown", (ev) => puloTecla(ev, true));
  document.addEventListener("keyup", (ev) => puloTecla(ev, false));

  const tela = document.getElementById("puloScreen");

  if (!tela) return;

  tela.addEventListener("pointerdown", (ev) => {
    if (puloJogo.estado !== "jogando") return;
    if (ev.target && ev.target.closest && ev.target.closest("button")) return;

    puloJogo.ponteiros.set(ev.pointerId, puloLado(ev));
    puloAtualizarPonteiros();
  });

  tela.addEventListener("pointermove", (ev) => {
    if (!puloJogo.ponteiros.has(ev.pointerId)) return;

    puloJogo.ponteiros.set(ev.pointerId, puloLado(ev));
    puloAtualizarPonteiros();
  });

  for (const nome of ["pointerup", "pointercancel", "pointerleave"]) {
    tela.addEventListener(nome, (ev) => {
      puloJogo.ponteiros.delete(ev.pointerId);
      puloAtualizarPonteiros();
    });
  }
}

// ----- Laço -----

function puloLaco(instante) {
  const j = puloJogo;

  if (j.estado !== "jogando") {
    j.quadroPedido = 0;

    return;
  }

  const dt = Math.min(0.033, Math.max(0, (instante - j.ultimoInstante) / 1000));

  j.ultimoInstante = instante;

  try {
    puloPasso(j.e, dt, puloDirecaoTotal());

    for (const ev of j.e.eventos) puloSom(ev);

    puloDesenhar();
  } catch (erro) {
    console.error(erro);
    j.estado = "pausado";
    puloMostrarPainel("pausa");

    return;
  }

  if (j.e.estado === "fim") {
    puloTerminar();

    return;
  }

  j.quadroPedido = requestAnimationFrame(puloLaco);
}

function puloIniciarLaco() {
  if (puloJogo.quadroPedido) cancelAnimationFrame(puloJogo.quadroPedido);

  puloJogo.ultimoInstante = performance.now();
  puloJogo.quadroPedido = requestAnimationFrame(puloLaco);
}

// ----- Telas: início, pausa e fim -----

function puloTelaAberta() {
  const tela = document.getElementById("puloScreen");

  return Boolean(tela) && !tela.classList.contains("hidden");
}

function puloEhToque() {
  try {
    return Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  } catch (erro) {
    return false;
  }
}

function puloMostrarPainel(modo) {
  const j = puloJogo;
  const painel = document.getElementById("puloPainel");

  if (!painel) return;

  painel.classList.toggle("hidden", modo === null);

  const mostrar = {
    puloSubtitulo: modo === "inicio",
    puloControles: modo === "inicio" || modo === "pausa",
    puloResultado: modo === "fim",
    puloComecarBtn: modo === "inicio",
    puloRetomarBtn: modo === "pausa",
    puloNovaBtn: modo === "pausa" || modo === "fim",
  };

  for (const [id, visivel] of Object.entries(mostrar)) document.getElementById(id)?.classList.toggle("hidden", !visivel);

  const titulo = document.getElementById("puloTitulo");

  if (titulo) {
    const [chave, texto] = modo === "fim" ? ["pulo.caiu", traduzir("pulo.caiu")] : modo === "pausa" ? ["tiro.pausado", traduzir("tiro.pausado")] : ["pulo.titulo", traduzir("pulo.titulo")];

    titulo.setAttribute("data-i18n", chave);
    titulo.textContent = texto;
  }

  const controles = document.getElementById("puloControles");

  if (controles) controles.textContent = puloEhToque() ? traduzir("pulo.controlesToque") : traduzir("pulo.controlesPc");

  const resultado = document.getElementById("puloResultado");

  if (resultado && j.e && modo === "fim") {
    const e = j.e;
    const linhas = [traduzir("pulo.resultado", { p: puloPontos(e), m: puloMetros(e), c: e.moedasColetadas, a: e.abates })];

    linhas.push(j.novoRecorde ? traduzir("pulo.novoRecorde", { n: j.melhor }) : traduzir("pulo.recorde", { n: j.melhor }));
    resultado.textContent = linhas.join(" ");
  }

  document.getElementById("puloPausaBtn")?.classList.toggle("hidden", modo !== null);

  const primeiro = document.getElementById(modo === "pausa" ? "puloRetomarBtn" : modo === "fim" ? "puloNovaBtn" : "puloComecarBtn");

  if (modo !== null && primeiro && typeof primeiro.focus === "function") primeiro.focus();
}

function puloComecar() {
  const j = puloJogo;

  puloAjustarTamanho();
  j.e = puloNovoEstado(Math.floor(Math.random() * 1e9));
  j.e.visivel = j.altura / Math.max(0.0001, j.escala);
  puloGerar(j.e);
  j.novoRecorde = false;
  puloLimparEntrada();
  j.estado = "jogando";
  puloMostrarPainel(null);

  try {
    liberarAudioSintetizado();
  } catch (erro) {
    // o som é um extra
  }

  puloIniciarLaco();
}

function puloPausar() {
  if (puloJogo.estado !== "jogando") return;

  puloJogo.estado = "pausado";
  puloLimparEntrada();
  puloMostrarPainel("pausa");
}

function puloRetomar() {
  if (puloJogo.estado !== "pausado") return;

  puloJogo.estado = "jogando";
  puloMostrarPainel(null);
  puloIniciarLaco();
}

function puloTerminar() {
  const j = puloJogo;
  const pontos = puloPontos(j.e);

  j.estado = "fim";
  puloLimparEntrada();
  puloSom("queda");

  if (pontos > j.melhor) {
    j.melhor = pontos;
    j.novoRecorde = pontos > 0;
    puloSalvarMelhor(pontos);
  }

  puloDesenhar();
  puloMostrarPainel("fim");
}

function abrirPulo() {
  const tela = document.getElementById("puloScreen");

  if (!tela) return;

  puloLigarEntrada();
  tela.classList.remove("hidden");
  puloJogo.melhor = puloLerMelhor();
  puloAjustarTamanho();
  puloJogo.e = puloNovoEstado(2026);
  puloJogo.e.visivel = puloJogo.altura / Math.max(0.0001, puloJogo.escala);
  puloGerar(puloJogo.e);
  puloJogo.estado = "inicio";
  puloDesenhar();
  puloMostrarPainel("inicio");
}

function fecharPulo() {
  const tela = document.getElementById("puloScreen");

  puloJogo.estado = "parado";

  if (puloJogo.quadroPedido) cancelAnimationFrame(puloJogo.quadroPedido);

  puloJogo.quadroPedido = 0;
  puloLimparEntrada();

  if (tela) tela.classList.add("hidden");
}

function iniciarPulo() {
  const ligar = (id, aoClicar) => document.getElementById(id)?.addEventListener("click", aoClicar);

  ligar("puloComecarBtn", puloComecar);
  ligar("puloRetomarBtn", puloRetomar);
  ligar("puloNovaBtn", puloComecar);
  ligar("puloPausaBtn", puloPausar);
  ligar("puloSairBtn", fecharPulo);

  window.addEventListener("resize", () => {
    if (!puloTelaAberta()) return;

    puloAjustarTamanho();

    if (puloJogo.estado !== "jogando") puloDesenhar();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) puloPausar();
  });

  if (typeof aoMudarIdioma === "function") {
    aoMudarIdioma(() => {
      if (puloTelaAberta() && puloJogo.estado !== "jogando") puloMostrarPainel(puloJogo.estado === "pausado" ? "pausa" : puloJogo.estado === "fim" ? "fim" : "inicio");
    });
  }
}
