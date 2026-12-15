/* js/defesa/jogo.js
   DEFESA DE TORRES: robôs andam pelo caminho e o jogador constrói torres nos terrenos livres para destruí-los
   antes que cheguem à base. Contém o estado da partida, o laço de animação, o desenho (Canvas 2D, visto de cima),
   a entrada (toque, mouse e teclado) e as telas (início, pausa, fim).
   A tela de escolha (js/tela-inicial/menu.js) chama abrirDefesa(). Dados em js/defesa/dados.js.
*/

const defesaJogo = {
  estado: "parado", // parado | inicio | jogando | pausado | fim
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

// ----- Recorde (só a melhor onda) -----

function defesaLerRecorde() {
  try {
    return Math.max(0, Number(localStorage.getItem(DEFESA.recordeChave)) || 0);
  } catch (erro) {
    return 0;
  }
}

function defesaGravarRecorde(onda) {
  try {
    localStorage.setItem(DEFESA.recordeChave, String(onda));
  } catch (erro) {
    // sem armazenamento: o recorde vale só nesta sessão
  }
}

// ----- Som (curto; reaproveita o sintetizador da corrida) -----

function defesaSom(freq, duracao = 0.1, tipo = "square", volume = 0.05, freqFinal = null) {
  if (typeof tocarNota !== "function") return;

  try {
    tocarNota({ freq, duracao, tipo, volume, freqFinal });
  } catch (erro) {
    // som é um extra
  }
}

// ----- Partida -----

function defesaNovaPartida() {
  const j = defesaJogo;
  const largura = Number(window.innerWidth) || 0;
  const altura = Number(window.innerHeight) || 0;

  j.emPe = altura > largura && largura > 0;
  j.colunas = j.emPe ? DEFESA.linhas : DEFESA.colunas;
  j.linhas = j.emPe ? DEFESA.colunas : DEFESA.linhas;

  const pontos = defesaCaminhoPara(j.emPe);

  j.caminho = defesaMedirCaminho(pontos);
  j.celulasCaminho = defesaCelulasDoCaminho(pontos);
  j.torres = [];
  j.robos = [];
  j.tiros = [];
  j.particulas = [];
  j.energia = DEFESA.energiaInicial;
  j.sucata = DEFESA.sucataInicial;
  j.onda = 0;
  j.ondaAtiva = false;
  j.fila = [];
  j.tempoOnda = 0;
  j.abates = 0;
  j.compra = null;
  j.selecionada = null;
  j.hover = null;
  j.aviso = "";
  j.avisoTempo = 0;
  j.novoRecorde = false;
  j.recorde = defesaLerRecorde();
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
    defesaAvisar(traduzir("defesa.semSucata"));
    return false;
  }

  const torre = { tipo, col, linha, x: col + 0.5, y: linha + 0.5, nivel: 1, recarga: 0.2, ang: -Math.PI / 2, investido: dados.custo };

  j.sucata -= dados.custo;
  j.torres.push(torre);
  defesaSom(520, 0.08, "square", 0.05, 760);

  return true;
}

function defesaMelhorar(torre) {
  const j = defesaJogo;

  if (!torre || torre.nivel >= DEFESA_NIVEL_MAX) return false;

  const custo = defesaCustoDeMelhoria(torre.tipo, torre.nivel);

  if (j.sucata < custo) {
    defesaAvisar(traduzir("defesa.semSucata"));
    return false;
  }

  j.sucata -= custo;
  torre.nivel += 1;
  torre.investido += custo;
  defesaSom(660, 0.12, "triangle", 0.06, 990);

  return true;
}

function defesaVender(torre) {
  const j = defesaJogo;
  const indice = j.torres.indexOf(torre);

  if (indice < 0) return false;

  j.sucata += Math.floor(torre.investido * DEFESA.venda);
  j.torres.splice(indice, 1);

  if (j.selecionada === torre) j.selecionada = null;

  defesaSom(330, 0.1, "sawtooth", 0.04, 200);

  return true;
}

function defesaIniciarOnda() {
  const j = defesaJogo;

  if (j.ondaAtiva || j.estado !== "jogando") return false;

  j.onda += 1;
  j.fila = defesaMontarOnda(j.onda);
  j.tempoOnda = 0;
  j.ondaAtiva = true;
  defesaSom(220, 0.25, "sawtooth", 0.06, 330);

  return true;
}

function defesaCriarRobo(tipo) {
  const j = defesaJogo;
  const modelo = DEFESA_ROBOS[tipo];
  const vida = Math.round(modelo.vida * defesaVidaDaOnda(j.onda));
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
    defesaSom(180, 0.09, "square", 0.04, 90);
  }
}

// O alvo é o robô mais adiantado no caminho (o mais perigoso) dentro do alcance
function defesaEscolherAlvo(torre, alcance) {
  let melhor = null;

  for (const r of defesaJogo.robos) {
    if (r.morto) continue;
    if (Math.hypot(r.x - torre.x, r.y - torre.y) > alcance) continue;
    if (!melhor || r.d > melhor.d) melhor = r;
  }

  return melhor;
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

  if (torre.tipo === "sniper") defesaSom(900, 0.14, "sawtooth", 0.05, 200);
  else if (torre.tipo === "canhao") defesaSom(140, 0.16, "square", 0.06, 60);
}

function defesaAcertar(tiro) {
  const j = defesaJogo;

  if (tiro.raio > 0) {
    for (const r of j.robos) {
      if (!r.morto && Math.hypot(r.x - tiro.x, r.y - tiro.y) <= tiro.raio) defesaDanificar(r, tiro.dano);
    }

    defesaEfeito(tiro.x, tiro.y, tiro.cor, 14, 3);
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
      defesaSom(120, 0.3, "sawtooth", 0.07, 60);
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
      tiro.x += (dx / dist) * andar;
      tiro.y += (dy / dist) * andar;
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
    defesaSom(660, 0.2, "triangle", 0.06, 880);
  }
}

function defesaTerminar() {
  const j = defesaJogo;

  j.estado = "fim";

  // A onda em que caiu não conta como vencida
  const alcancada = Math.max(0, j.onda - 1);

  if (alcancada > j.recorde) {
    j.recorde = alcancada;
    j.novoRecorde = true;
    defesaGravarRecorde(alcancada);
  }

  defesaMostrarPainel("fim");
}

// ----- Tamanho e desenho -----

function defesaAjustarTamanho() {
  const canvas = document.getElementById("defesaCanvas");

  if (!canvas) return;

  const j = defesaJogo;
  const dpr = Math.min(2, Number(window.devicePixelRatio) || 1);
  const w = canvas.clientWidth || 640;
  const h = canvas.clientHeight || 360;
  const cel = Math.max(8, Math.floor(Math.min(w / j.colunas, h / j.linhas)));

  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  j.tam = { w, h, cel, ox: Math.floor((w - cel * j.colunas) / 2), oy: Math.floor((h - cel * j.linhas) / 2), dpr };
}

function defesaDesenharCenario(ctx) {
  const j = defesaJogo;
  const { cel, ox, oy } = j.tam;

  for (let y = 0; y < j.linhas; y += 1) {
    for (let x = 0; x < j.colunas; x += 1) {
      const caminho = j.celulasCaminho.has(`${x},${y}`);
      const ruido = (x * 7 + y * 13 + x * y) % 3;

      ctx.fillStyle = caminho ? "#2b3448" : ["#1d3b2a", "#1f4030", "#1a3626"][ruido];
      ctx.fillRect(ox + x * cel, oy + y * cel, cel, cel);

      if (caminho) {
        ctx.fillStyle = "rgba(255,255,255,0.05)";
        ctx.fillRect(ox + x * cel + 2, oy + y * cel + 2, cel - 4, cel - 4);
      } else if (ruido === 0) {
        ctx.fillStyle = "rgba(120,220,140,0.12)";
        ctx.fillRect(ox + x * cel + cel * 0.2, oy + y * cel + cel * 0.6, cel * 0.12, cel * 0.12);
      }
    }
  }

  // Linha tracejada no meio do caminho
  const { segs } = j.caminho;

  ctx.strokeStyle = "rgba(255,210,63,0.35)";
  ctx.lineWidth = Math.max(1, cel * 0.05);
  ctx.setLineDash([cel * 0.2, cel * 0.2]);
  ctx.beginPath();

  segs.forEach((s, i) => {
    if (i === 0) ctx.moveTo(ox + s.x0 * cel, oy + s.y0 * cel);

    ctx.lineTo(ox + s.x1 * cel, oy + s.y1 * cel);
  });

  ctx.stroke();
  ctx.setLineDash([]);

  // Base: no fim do caminho
  const fim = segs[segs.length - 1];
  const bx = ox + fim.x1 * cel;
  const by = oy + fim.y1 * cel;
  const pulso = 0.5 + 0.5 * Math.sin(j.relogio * 3);

  ctx.fillStyle = "#0e1424";
  ctx.fillRect(bx - cel * 0.42, by - cel * 0.42, cel * 0.84, cel * 0.84);
  ctx.strokeStyle = "#37f2ff";
  ctx.lineWidth = Math.max(2, cel * 0.07);
  ctx.strokeRect(bx - cel * 0.42, by - cel * 0.42, cel * 0.84, cel * 0.84);
  ctx.fillStyle = `rgba(55,242,255,${0.5 + pulso * 0.4})`;
  ctx.beginPath();
  ctx.arc(bx, by, cel * 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Entrada: seta onde os robôs surgem
  const ini = segs[0];
  ctx.fillStyle = "rgba(255,84,112,0.55)";
  ctx.beginPath();

  const sx = ox + (ini.x0 + Math.cos(ini.ang) * 1.5) * cel;
  const sy = oy + (ini.y0 + Math.sin(ini.ang) * 1.5) * cel;
  const a = ini.ang;

  ctx.moveTo(sx + Math.cos(a) * cel * 0.3, sy + Math.sin(a) * cel * 0.3);
  ctx.lineTo(sx + Math.cos(a + 2.4) * cel * 0.3, sy + Math.sin(a + 2.4) * cel * 0.3);
  ctx.lineTo(sx + Math.cos(a - 2.4) * cel * 0.3, sy + Math.sin(a - 2.4) * cel * 0.3);
  ctx.closePath();
  ctx.fill();
}

function defesaDesenharTorre(ctx, t, x, y, cel, alpha = 1) {
  const dados = DEFESA_TORRES[t.tipo];
  const lado = cel * 0.78;
  const coice = (t.coice || 0) * cel * 0.6;

  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#151c2e";
  ctx.fillRect(x - lado / 2, y - lado / 2, lado, lado);
  ctx.strokeStyle = dados.cor;
  ctx.lineWidth = Math.max(1.5, cel * 0.05);
  ctx.strokeRect(x - lado / 2, y - lado / 2, lado, lado);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t.ang);
  ctx.fillStyle = dados.cor;

  if (t.tipo === "atiradora") {
    ctx.fillRect(-coice, -cel * 0.06, cel * 0.38, cel * 0.12);
  } else if (t.tipo === "metralhadora") {
    ctx.fillRect(-coice, -cel * 0.13, cel * 0.34, cel * 0.07);
    ctx.fillRect(-coice, cel * 0.06, cel * 0.34, cel * 0.07);
  } else if (t.tipo === "canhao") {
    ctx.fillRect(-coice, -cel * 0.12, cel * 0.36, cel * 0.24);
  } else if (t.tipo === "sniper") {
    ctx.fillRect(-coice, -cel * 0.04, cel * 0.5, cel * 0.08);
  }

  ctx.restore();

  ctx.fillStyle = t.tipo === "gelo" ? "#d9f6ff" : "#0b1020";
  ctx.beginPath();

  if (t.tipo === "gelo") {
    ctx.moveTo(x, y - cel * 0.2);
    ctx.lineTo(x + cel * 0.16, y);
    ctx.lineTo(x, y + cel * 0.2);
    ctx.lineTo(x - cel * 0.16, y);
    ctx.closePath();
  } else {
    ctx.arc(x, y, cel * 0.14, 0, Math.PI * 2);
  }

  ctx.fill();

  // Pontos de nível
  ctx.fillStyle = "#ffd23f";

  for (let i = 0; i < t.nivel; i += 1) ctx.fillRect(x - lado / 2 + 2 + i * cel * 0.12, y + lado / 2 - cel * 0.12, cel * 0.08, cel * 0.08);

  ctx.globalAlpha = 1;
}

function defesaDesenharRobo(ctx, r, cel, ox, oy) {
  const modelo = DEFESA_ROBOS[r.tipo];
  const x = ox + r.x * cel;
  const y = oy + r.y * cel;
  const rad = modelo.raio * cel;
  const bal = Math.sin(defesaJogo.relogio * 10 + r.fase) * rad * 0.06;

  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.arc(x + rad * 0.2, y + rad * 0.3, rad * 1.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y + bal);
  ctx.rotate(r.ang);

  ctx.fillStyle = "#1a2133";
  ctx.fillRect(-rad, -rad * 1.05, rad * 2, rad * 0.4);
  ctx.fillRect(-rad, rad * 0.65, rad * 2, rad * 0.4);
  ctx.fillStyle = modelo.cor;
  ctx.fillRect(-rad * 0.85, -rad * 0.7, rad * 1.7, rad * 1.4);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(-rad * 0.85, rad * 0.1, rad * 1.7, rad * 0.6);
  ctx.fillStyle = r.lentoTempo > 0 ? "#bff0ff" : "#ff2e63";
  ctx.fillRect(rad * 0.2, -rad * 0.35, rad * 0.5, rad * 0.7);

  if (r.tipo === "tanque" || r.tipo === "chefe") {
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.arc(-rad * 0.2, 0, rad * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  if (r.tipo === "chefe") {
    ctx.fillStyle = modelo.cor;
    for (let i = -1; i <= 1; i += 1) ctx.fillRect(-rad * 1.1, i * rad * 0.5 - rad * 0.08, rad * 0.3, rad * 0.16);
  } else if (r.tipo === "batedor") {
    ctx.fillStyle = "#fff";
    ctx.fillRect(-rad * 0.6, -rad * 0.95, rad * 0.1, rad * 0.35);
  }

  ctx.restore();

  if (r.lentoTempo > 0) {
    ctx.strokeStyle = "rgba(143,217,255,0.9)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, rad * 1.15, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (r.vida < r.vidaMax) {
    const larg = Math.max(rad * 2, cel * 0.5);

    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(x - larg / 2, y - rad * 1.5, larg, 4);
    ctx.fillStyle = r.vida / r.vidaMax > 0.4 ? "#7dffb0" : "#ff5470";
    ctx.fillRect(x - larg / 2, y - rad * 1.5, larg * Math.max(0, r.vida / r.vidaMax), 4);
  }
}

function defesaDesenhar() {
  const canvas = document.getElementById("defesaCanvas");
  const ctx = canvas ? canvas.getContext("2d") : null;

  if (!ctx || !defesaJogo.caminho) return;

  const j = defesaJogo;
  const { w, h, cel, ox, oy, dpr } = j.tam;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
    ctx.strokeRect(ox + j.selecionada.col * cel + 1, oy + j.selecionada.linha * cel + 1, cel - 2, cel - 2);
  }

  for (const r of j.robos) defesaDesenharRobo(ctx, r, cel, ox, oy);

  for (const tiro of j.tiros) {
    ctx.fillStyle = tiro.cor;
    ctx.beginPath();
    ctx.arc(ox + tiro.x * cel, oy + tiro.y * cel, Math.max(2, cel * (tiro.raio > 0 ? 0.12 : 0.07)), 0, Math.PI * 2);
    ctx.fill();
  }

  for (const p of j.particulas) {
    ctx.globalAlpha = Math.max(0, p.vida / p.total);
    ctx.fillStyle = p.cor;
    ctx.fillRect(ox + p.x * cel - 2, oy + p.y * cel - 2, 4, 4);
  }

  ctx.globalAlpha = 1;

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
  defesaDefinirTexto("defesaOnda", String(j.onda));
  defesaDefinirTexto("defesaVelBtn", `x${j.velocidade}`);
  defesaDefinirTexto("defesaOndaBtn", j.ondaAtiva ? traduzir("defesa.emAndamento") : traduzir("defesa.iniciarOnda", { n: j.onda + 1 }));

  const ondaBtn = document.getElementById("defesaOndaBtn");

  if (ondaBtn) ondaBtn.disabled = j.ondaAtiva || j.estado !== "jogando";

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

  defesaDefinirTexto("defesaSelNome", `${defesaNomeDaTorre(t.tipo)} · ${traduzir("defesa.nivel", { n: t.nivel })}`);

  const custo = defesaCustoDeMelhoria(t.tipo, t.nivel);
  const melhorar = document.getElementById("defesaMelhorarBtn");

  defesaDefinirTexto("defesaMelhorarBtn", t.nivel >= DEFESA_NIVEL_MAX ? traduzir("defesa.nivelMax") : traduzir("defesa.melhorar", { custo }));

  if (melhorar) {
    melhorar.disabled = t.nivel >= DEFESA_NIVEL_MAX;
    melhorar.classList.toggle("sem-sucata", t.nivel < DEFESA_NIVEL_MAX && j.sucata < custo);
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

  if (titulo) titulo.textContent = modo === "fim" ? traduzir("defesa.fim") : modo === "pausa" ? traduzir("defesa.pausado") : traduzir("defesa.titulo");
  if (subtitulo) subtitulo.classList.toggle("hidden", modo !== "inicio");

  if (resultado) {
    const mostrarResultado = modo === "fim" || modo === "inicio";
    const alcancada = Math.max(0, j.onda - 1);
    let texto = "";

    if (modo === "fim") {
      texto = traduzir("defesa.resultado", { onda: alcancada, abates: j.abates });
      texto += `\n${traduzir("defesa.recorde", { n: j.recorde })}`;
      if (j.novoRecorde) texto += `\n${traduzir("defesa.novoRecorde")}`;
    } else if (j.recorde > 0) {
      texto = traduzir("defesa.recorde", { n: j.recorde });
    }

    resultado.textContent = texto;
    resultado.classList.toggle("hidden", !mostrarResultado || !texto);
  }

  const controles = document.getElementById("defesaControles");

  if (controles) {
    controles.textContent = defesaEhToque() ? traduzir("defesa.controlesToque") : traduzir("defesa.controlesTeclado");
    controles.classList.toggle("hidden", modo !== "inicio");
  }

  mostrar("defesaComecarBtn", modo === "inicio");
  mostrar("defesaRetomarBtn", modo === "pausa");
  mostrar("defesaNovaBtn", modo === "pausa" || modo === "fim");
  mostrar("defesaSairBtn", true);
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
}

function defesaAlternarVelocidade() {
  const j = defesaJogo;
  const i = DEFESA.velocidades.indexOf(j.velocidade);

  j.velocidade = DEFESA.velocidades[(i + 1) % DEFESA.velocidades.length];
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
  else if (tecla === "Delete" || tecla === "Backspace") defesaVender(j.selecionada);
  else if (tecla === "f" || tecla === "F") defesaAlternarVelocidade();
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
  ligar("defesaPausaBtn", defesaPausar);
  ligar("defesaVelBtn", defesaAlternarVelocidade);
  ligar("defesaOndaBtn", defesaIniciarOnda);
  ligar("defesaMelhorarBtn", () => defesaMelhorar(defesaJogo.selecionada));
  ligar("defesaVenderBtn", () => defesaVender(defesaJogo.selecionada));

  document.querySelectorAll("[data-torre]").forEach((botao) => {
    botao.addEventListener("click", () => defesaEscolherTorre(botao.getAttribute("data-torre")));
  });

  window.addEventListener("resize", () => {
    if (!defesaTelaAberta()) return;

    defesaAjustarTamanho();
    defesaDesenhar();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) defesaPausar();
  });
}
