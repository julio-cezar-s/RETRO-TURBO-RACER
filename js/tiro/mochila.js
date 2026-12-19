/* js/tiro/mochila.js
   MOCHILA DO TIRO (4.29.0): guarda o kit de vida e armas de arremesso, para usar quando quiser.
     kit         cura (vida) · só com a vida abaixo do máximo
     granada     é lançada em arco, quica e explode depois de um instante
     bomba       é plantada no chão à frente e explode depois de alguns segundos (explosão maior)
     faca        arremesso reto e rápido, acerta o primeiro inimigo no caminho
     atordoante  explode em clarão e barulho: os inimigos por perto ficam parados por alguns segundos
   Abrir a mochila (clique no ícone ou tecla T) pausa o jogo; escolher uma opção usa o item. Teclas diretas:
   H kit · G granada · B bomba · V faca · N atordoante.
   Itens da mochila: pegos do chão (soltos pelos inimigos). Só mochila, arremessos e explosões vivem aqui.
*/

const TIRO_MOCHILA = {
  kit: { maximo: 3 },
  granada: { maximo: 4, velocidade: 6, fusivel: 1.7, raio: 3.1, dano: 120 },
  bomba: { maximo: 2, fusivel: 3.2, raio: 4.3, dano: 240 },
  faca: { maximo: 6, velocidade: 26, alcance: 15, dano: 58 },
  atordoante: { maximo: 3, velocidade: 6, fusivel: 1.3, raio: 4.6, duracao: 4 },
  danoEmSi: 0.5,       // fração do dano das explosões que você também leva se estiver no raio
  gravidade: 9.5,
};

const TIRO_ITENS_DA_MOCHILA = ["kit", "granada", "bomba", "faca", "atordoante"];

function tiroMochilaVazia() {
  const m = {};

  for (const id of TIRO_ITENS_DA_MOCHILA) m[id] = 0;

  return m;
}

function tiroMochila(jogo) {
  if (!jogo.mochila || typeof jogo.mochila !== "object") jogo.mochila = tiroMochilaVazia();

  return jogo.mochila;
}

function tiroTotalNaMochila(jogo) {
  const m = tiroMochila(jogo);

  return TIRO_ITENS_DA_MOCHILA.reduce((soma, id) => soma + (m[id] || 0), 0);
}

// Guarda um item pego do chão; false se aquele item já está no máximo
function tiroGuardarNaMochila(jogo, id) {
  const m = tiroMochila(jogo);

  if (!TIRO_MOCHILA[id] || m[id] >= TIRO_MOCHILA[id].maximo) return false;

  m[id]++;
  jogo.avisoDeKit = 1.8;
  jogo.ultimoGuardado = id;

  return true;
}

// ----- Usar -----

// Devolve true se o item foi usado
function tiroUsarItem(jogo, id) {
  const m = tiroMochila(jogo);

  if (!TIRO_MOCHILA[id] || (m[id] || 0) <= 0 || jogo.vida <= 0) return false;

  if (id === "kit") return tiroUsarKit(jogo);

  tiroListaDeProjeteis(jogo);

  const dx = Math.cos(jogo.ang);
  const dy = Math.sin(jogo.ang);
  const p = TIRO_MOCHILA[id];

  if (id === "bomba") {
    // plantada no chão, logo à frente (ou nos pés, se houver parede colada)
    const livre = tiroPodeAndar(jogo.x + dx * 0.8, jogo.y + dy * 0.8, 0.15);

    jogo.projeteis.push({ tipo: "bomba", x: jogo.x + (livre ? dx * 0.8 : 0), y: jogo.y + (livre ? dy * 0.8 : 0), z: 0, vx: 0, vy: 0, vz: 0, fusivel: p.fusivel, bip: 0 });
    tiroSomDeBombaPlantada();
  } else if (id === "faca") {
    jogo.projeteis.push({ tipo: "faca", x: jogo.x + dx * 0.4, y: jogo.y + dy * 0.4, z: 0.5 + jogo.inclinacao * 0.5, vx: dx * p.velocidade, vy: dy * p.velocidade, vz: jogo.inclinacao * 14, percorrido: 0 });
    tiroSomDeArremesso(true);
  } else {
    // granada e atordoante: arco que sobe mais se você olha para cima
    jogo.projeteis.push({ tipo: id, x: jogo.x + dx * 0.4, y: jogo.y + dy * 0.4, z: 0.5, vx: dx * p.velocidade, vy: dy * p.velocidade, vz: 1.2 + jogo.inclinacao * 8, fusivel: p.fusivel });
    tiroSomDeArremesso(false);
  }

  m[id]--;
  jogo.recuo = Math.max(jogo.recuo, 0.35);

  return true;
}

function tiroListaDeProjeteis(jogo) {
  if (!jogo.projeteis) jogo.projeteis = [];
  if (!jogo.explosoes) jogo.explosoes = [];
}

// ----- Explosões -----

function tiroExplodir(jogo, proj) {
  const def = TIRO_MOCHILA[proj.tipo];
  const atordoa = proj.tipo === "atordoante";
  const raio = def.raio;

  tiroListaDeProjeteis(jogo);
  jogo.explosoes.push({ x: proj.x, y: proj.y, t: 0, duracao: atordoa ? 0.35 : 0.6, raio, tipo: atordoa ? "clarao" : "explosao" });
  tiroSomDeExplosao(proj.tipo);

  for (const e of jogo.inimigos) {
    if (e.estado === "morrendo") continue;

    const d = Math.hypot(e.x - proj.x, e.y - proj.y);

    if (d > raio || !tiroTemVisaoLivre(proj.x, proj.y, e.x, e.y)) continue;

    if (atordoa) {
      e.atordoado = def.duracao;
      e.estado = "ativo";
      e.pretende = "";
      e.reacao = 0;
    } else {
      tiroDanoNoInimigo(jogo, e, def.dano * (1 - 0.7 * (d / raio)));
    }
  }

  const dj = Math.hypot(jogo.x - proj.x, jogo.y - proj.y);

  if (dj <= raio) {
    if (atordoa) {
      jogo.brilho = Math.max(jogo.brilho || 0, Math.min(1, 1.2 - dj / raio * 0.6));
    } else if (tiroTemVisaoLivre(proj.x, proj.y, jogo.x, jogo.y)) {
      tiroDanoNoJogador(jogo, Math.round(def.dano * TIRO_MOCHILA.danoEmSi * (1 - 0.7 * (dj / raio))));
    }
  }

  if (!atordoa) jogo.tremor = Math.max(jogo.tremor || 0, Math.min(1, 1.4 - dj / (raio * 3)));
}

// Visão sem paredes entre dois pontos (a explosão não atravessa parede)
function tiroTemVisaoLivre(x0, y0, x1, y1) {
  return tiroTemVisao(x0, y0, x1, y1);
}

// ----- Movimento dos projéteis e das explosões -----

function tiroAtualizarMochila(jogo, dt) {
  tiroListaDeProjeteis(jogo);

  const restantes = [];

  for (const p of jogo.projeteis) {
    if (p.tipo === "faca") {
      if (!tiroAtualizarFaca(jogo, p, dt)) continue;
    } else if (p.tipo === "bomba") {
      p.fusivel -= dt;
      p.bip -= dt;

      if (p.bip <= 0) {
        p.bip = Math.max(0.12, p.fusivel / 6);
        tiroSomDeBip(p.fusivel < 1);
      }

      if (p.fusivel <= 0) {
        tiroExplodir(jogo, p);
        continue;
      }
    } else {
      // granada e atordoante: voo em arco, quica no chão e nas paredes
      p.fusivel -= dt;

      const nx = p.x + p.vx * dt;
      const ny = p.y + p.vy * dt;

      if (tiroPodeAndar(nx, p.y, 0.1)) p.x = nx;
      else p.vx *= -0.45;

      if (tiroPodeAndar(p.x, ny, 0.1)) p.y = ny;
      else p.vy *= -0.45;

      p.z += p.vz * dt;
      p.vz -= TIRO_MOCHILA.gravidade * dt;

      if (p.z <= 0) {
        p.z = 0;
        p.vz = Math.abs(p.vz) > 1.2 ? -p.vz * 0.38 : 0;
        p.vx *= 0.62;
        p.vy *= 0.62;
      }

      if (p.fusivel <= 0) {
        tiroExplodir(jogo, p);
        continue;
      }
    }

    restantes.push(p);
  }

  jogo.projeteis = restantes;

  for (const x of jogo.explosoes) x.t += dt;

  jogo.explosoes = jogo.explosoes.filter((x) => x.t < x.duracao);
  jogo.tremor = Math.max(0, (jogo.tremor || 0) - dt * 2.2);
  jogo.brilho = Math.max(0, (jogo.brilho || 0) - dt * 0.55);
}

// Faca: voo reto; some ao bater na parede ou no primeiro inimigo. Devolve false quando termina.
function tiroAtualizarFaca(jogo, p, dt) {
  const def = TIRO_MOCHILA.faca;
  const passo = def.velocidade * dt;
  const sub = Math.max(1, Math.ceil(passo / 0.25));

  for (let i = 0; i < sub; i++) {
    p.x += (p.vx * dt) / sub;
    p.y += (p.vy * dt) / sub;
    p.z += (p.vz * dt) / sub;
    p.percorrido += passo / sub;

    if (!tiroPodeAndar(p.x, p.y, 0.03) || p.z < -0.05 || p.z > 1.3 || p.percorrido > def.alcance) {
      tiroSomDeFacaNaParede();

      return false;
    }

    for (const e of jogo.inimigos) {
      if (e.estado === "morrendo") continue;

      const alvo = TIRO.inimigos[e.tipo];

      if (Math.hypot(e.x - p.x, e.y - p.y) > alvo.raio + 0.12) continue;
      // agachado, a faca alta passa por cima
      if (e.agachado > 0 && p.z > 0.55) continue;

      const matou = tiroDanoNoInimigo(jogo, e, def.dano);

      jogo.acerto = 0.18;
      jogo.acertoFatal = matou;
      tiroSomDeFacaNoAlvo();

      return false;
    }
  }

  return true;
}

// ----- Sons (sintetizados, no mesmo estilo dos outros do tiro) -----

function tiroSomDeArremesso(faca) {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroArremesso", { volume: 0.7, taxa: faca ? 1.2 : 0.8 })) return;
  if (faca) {
    sonRuido({ dur: 0.18, volume: 0.22, tipo: "bandpass", freq: 3200, freqFim: 1400, q: 2 });
    sonTom({ freq: 1800, freqFim: 900, dur: 0.08, volume: 0.06 });
  } else {
    sonRuido({ dur: 0.22, volume: 0.2, tipo: "bandpass", freq: 900, freqFim: 400, q: 1.2 });
    sonTom({ atraso: 0.02, freq: 240, freqFim: 140, dur: 0.1, volume: 0.15 });
  }
}

function tiroSomDeBombaPlantada() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroBomba", { volume: 0.8 })) return;
  sonRuido({ dur: 0.05, volume: 0.3, tipo: "bandpass", freq: 1800, q: 3 });
  sonTom({ atraso: 0.05, freq: 160, freqFim: 90, dur: 0.12, volume: 0.25 });
  sonTom({ atraso: 0.2, freq: 1900, dur: 0.07, volume: 0.1 });
}

function tiroSomDeBip(rapido) {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroBip", { volume: 0.6, taxa: rapido ? 1.3 : 1 })) return;
  sonTom({ freq: rapido ? 2300 : 1800, dur: 0.06, volume: 0.1, ataque: 0.002 });
}

function tiroSomDeExplosao(tipo) {
  if (tipo === "atordoante") {
    // estalo agudo seguido de um zumbido que some
    sonRuido({ dur: 0.1, volume: 0.6, tipo: "highpass", freq: 2200, ataque: 0.001 });
    sonTom({ freq: 3400, freqFim: 2600, dur: 0.7, volume: 0.1, eco: 0.3 });
    sonTom({ freq: 120, freqFim: 60, dur: 0.2, volume: 0.35 });
  } else if (!(typeof tocarAmostra === "function" && tocarAmostra("tiroExplosao", { volume: tipo === "bomba" ? 1 : 0.8, taxa: tipo === "bomba" ? 0.8 : 1 }))) {
    sonExplosao({ peso: tipo === "bomba" ? 1.5 : 1 });
  }
}

function tiroSomDeFacaNoAlvo() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroFacaNoAlvo", { volume: 0.8 })) return;
  sonRuido({ dur: 0.05, volume: 0.35, tipo: "bandpass", freq: 1500, q: 2 });
  sonTom({ freq: 150, freqFim: 80, dur: 0.1, volume: 0.3 });
}

function tiroSomDeFacaNaParede() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroFacaNaParede", { volume: 0.7, taxa: 1.3 })) return;
  sonRuido({ dur: 0.04, volume: 0.25, tipo: "highpass", freq: 3500 });
  sonTom({ freq: 2100, dur: 0.18, volume: 0.07, harm: 0.3, eco: 0.2 });
}

// ----- Desenhos dos itens (64 x 64); devolve true se o tipo é da mochila -----

function tiroPintarItemDaMochila(g, tipo, quadro) {
  if (tipo === "granada") {
    g.fillStyle = "#1f2b17";
    g.beginPath();
    g.ellipse(32, 42, 13, 14, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#3d5a2a";
    g.beginPath();
    g.ellipse(30, 40, 11, 12, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(0,0,0,0.5)";
    g.lineWidth = 1;

    for (let i = -8; i <= 8; i += 6) {
      g.beginPath();
      g.moveTo(30 + i, 28);
      g.lineTo(30 + i, 52);
      g.stroke();
    }

    for (let j = 34; j <= 48; j += 7) {
      g.beginPath();
      g.moveTo(18, j);
      g.lineTo(42, j);
      g.stroke();
    }

    g.fillStyle = "#7d8590";
    g.fillRect(27, 24, 10, 6);
    g.fillStyle = "#b8bec8";
    g.fillRect(36, 23, 10, 3);
    g.strokeStyle = "#b8bec8";
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(25, 26, 4, 0, Math.PI * 2);
    g.stroke();

    return true;
  }

  if (tipo === "bomba") {
    g.fillStyle = "#2a2f1c";
    g.fillRect(12, 36, 40, 18);
    g.fillStyle = "#555e3a";
    g.fillRect(13, 37, 38, 6);
    g.fillStyle = "#0b0d08";
    g.fillRect(17, 44, 17, 7);
    g.fillStyle = quadro === 1 ? "#ff3b3b" : "#5a1414";
    g.fillRect(38, 45, 5, 5);
    g.fillStyle = "#37f27a";
    g.fillRect(45, 45, 3, 5);
    g.strokeStyle = "#e0b020";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(20, 36);
    g.lineTo(18, 30);
    g.lineTo(26, 28);
    g.stroke();
    g.strokeStyle = "#d04040";
    g.beginPath();
    g.moveTo(44, 36);
    g.lineTo(48, 29);
    g.stroke();

    return true;
  }

  if (tipo === "faca") {
    g.save();
    g.translate(32, 40);
    g.rotate(-0.7);
    g.fillStyle = "#5a3a22";
    g.fillRect(-20, -3, 14, 6);
    g.fillStyle = "#c9a227";
    g.fillRect(-7, -4, 3, 8);
    g.fillStyle = "#d9dee6";
    g.beginPath();
    g.moveTo(-4, -4);
    g.lineTo(18, -4);
    g.lineTo(24, 1);
    g.lineTo(-4, 4);
    g.closePath();
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.65)";
    g.fillRect(-3, -3, 20, 1.5);
    g.fillStyle = "rgba(60,70,85,0.6)";
    g.fillRect(-3, 1.5, 22, 2);
    g.restore();

    return true;
  }

  if (tipo === "atordoante") {
    g.fillStyle = "#3b4a63";
    g.fillRect(22, 28, 20, 26);
    g.fillStyle = "#59708f";
    g.fillRect(24, 28, 6, 26);
    g.fillStyle = "#f2c823";
    g.fillRect(22, 36, 20, 6);
    g.fillStyle = "#1a1f2a";
    g.fillRect(22, 36, 20, 1);
    g.fillRect(22, 41, 20, 1);
    g.fillStyle = "#7d8590";
    g.fillRect(27, 23, 10, 5);
    g.fillStyle = "#b8bec8";
    g.fillRect(36, 22, 9, 3);

    return true;
  }

  if (tipo === "explosao") {
    // quadros 0 a 5: bola de fogo que cresce, esfria e vira fumaça
    const f = Math.min(5, Math.max(0, quadro)) / 5;
    const r = 12 + f * 18;
    const grad = g.createRadialGradient(32, 32, 1, 32, 32, r);

    grad.addColorStop(0, `rgba(255,${240 - f * 60 | 0},${160 - f * 120 | 0},${1 - f * 0.4})`);
    grad.addColorStop(0.45, `rgba(255,${150 - f * 90 | 0},30,${0.9 - f * 0.45})`);
    grad.addColorStop(0.8, `rgba(${110 - f * 50 | 0},${50 - f * 20 | 0},30,${0.7 - f * 0.4})`);
    grad.addColorStop(1, "rgba(40,30,25,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(32, 32, r, 0, Math.PI * 2);
    g.fill();

    return true;
  }

  if (tipo === "clarao") {
    const f = Math.min(5, Math.max(0, quadro)) / 5;
    const grad = g.createRadialGradient(32, 32, 1, 32, 32, 30);

    grad.addColorStop(0, `rgba(255,255,255,${1 - f * 0.5})`);
    grad.addColorStop(0.35, `rgba(190,225,255,${0.8 - f * 0.5})`);
    grad.addColorStop(1, "rgba(120,180,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);

    return true;
  }

  return false;
}

// ----- Tela da mochila: ícone clicável (abre o painel) e uma opção para cada item -----

function tiroMochilaAberta() {
  return Boolean(tiroJogo.mochilaAberta);
}

function tiroAtualizarPainelDaMochila() {
  const painel = document.getElementById("tiroMochilaPainel");

  if (!painel || typeof painel.querySelectorAll !== "function") return;

  const m = tiroMochila(tiroJogo);

  for (const botao of painel.querySelectorAll("[data-item]")) {
    const id = botao.dataset.item;
    const qtd = m[id] || 0;
    const curaInutil = id === "kit" && tiroJogo.vida >= TIRO.jogador.vidaMaxima;
    const qtdTexto = botao.querySelector(".tiro-mochila-qtd");

    if (qtdTexto) qtdTexto.textContent = `${qtd}/${TIRO_MOCHILA[id].maximo}`;

    botao.classList.toggle("vazio", qtd <= 0 || curaInutil);
    botao.disabled = qtd <= 0;
  }
}

function tiroAbrirMochila() {
  if (tiroJogo.estado !== "jogando" || tiroJogo.mochilaAberta) return;

  tiroJogo.mochilaAberta = true;
  tiroLimparEntrada();
  tiroEntrada.mouseTravado = false;      // soltar o mouse para clicar sem o jogo achar que foi uma pausa

  try {
    if (document.exitPointerLock) document.exitPointerLock();
  } catch (erro) {
    // nada a soltar
  }

  tiroAtualizarPainelDaMochila();
  document.getElementById("tiroMochilaPainel")?.classList.remove("hidden");
}

function tiroFecharMochila() {
  if (!tiroJogo.mochilaAberta) return;

  tiroJogo.mochilaAberta = false;
  tiroJogo.ultimoInstante = performance.now();
  document.getElementById("tiroMochilaPainel")?.classList.add("hidden");
}

function tiroAlternarMochila() {
  if (tiroJogo.mochilaAberta) tiroFecharMochila();
  else tiroAbrirMochila();
}

function tiroEscolherItemDaMochila(id) {
  if (!tiroJogo.mochilaAberta) return;

  if (tiroUsarItem(tiroJogo, id)) tiroFecharMochila();
  else tiroAtualizarPainelDaMochila();
}

function tiroLigarMochila() {
  const abrir = document.getElementById("tiroMochilaBtn");
  const painel = document.getElementById("tiroMochilaPainel");

  if (abrir) {
    abrir.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    abrir.addEventListener("click", (e) => {
      e.stopPropagation();
      tiroAlternarMochila();
    });
  }

  if (painel && typeof painel.querySelectorAll === "function") {
    painel.addEventListener("pointerdown", (e) => e.stopPropagation());

    for (const botao of painel.querySelectorAll("[data-item]")) {
      botao.addEventListener("click", (e) => {
        e.stopPropagation();
        tiroEscolherItemDaMochila(botao.dataset.item);
      });
    }

    const fechar = painel.querySelector("[data-fechar]");

    if (fechar) fechar.addEventListener("click", (e) => { e.stopPropagation(); tiroFecharMochila(); });
  }
}
