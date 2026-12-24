/* js/pulo/motor.js
   PULO INFINITO: regras do jogo, sem desenho e sem tela (por isso dá para testar). O estado é um objeto simples;
   puloNovoEstado() cria a partida, puloPasso() avança o tempo e puloGerar() cria plataformas conforme se sobe.
*/

function puloNovoEstado(semente = 12345) {
  const e = {
    rnd: puloAleatorio(semente),
    tempo: 0,
    jogador: { x: PULO.largura / 2, y: 0, vx: 0, vy: -PULO.impulso, olhaPara: 1, esticar: 0, morto: false },
    plataformas: [],
    moedas: [],
    itens: [],
    inimigos: [],
    particulas: [],
    cameraY: -PULO.alturaBase * 0.6,    // y do topo da tela
    visivel: PULO.alturaBase,           // altura visível (a tela atualiza)
    topoGerado: 0,
    ultimaFragil: false,
    maisAlto: 0,                         // menor y alcançado (subir = diminuir)
    moedasColetadas: 0,
    abates: 0,
    jetpack: 0,
    escudo: 0,
    estado: "jogando",                   // jogando | fim
    eventos: [],                         // sons e efeitos a tocar neste quadro: "pulo", "mola", "moeda", ...
    saltos: 0,
  };

  // Chão inicial largo, para o primeiro pulo nunca falhar
  e.plataformas.push({ x: PULO.largura / 2, y: 40, tipo: "normal", largura: PULO.largura * 0.6, vivo: true, base: PULO.largura / 2, fase: 0 });
  e.jogador.y = 40 - 1;
  e.topoGerado = 40;
  e.maisAlto = e.jogador.y;
  puloGerar(e);

  return e;
}

function puloMetros(e) {
  return Math.max(0, Math.floor((40 - e.maisAlto) / 10));
}

function puloPontos(e) {
  return puloMetros(e) + e.moedasColetadas * PULO.moeda.pontos + e.abates * PULO.inimigo.pontos;
}

// Cria plataformas (e o que vai nelas) até uma boa distância acima da tela
function puloGerar(e) {
  const g = PULO.geracao;
  const limite = e.cameraY - g.distanciaAFrente;

  while (e.topoGerado > limite) {
    const altura = Math.max(0, 40 - e.topoGerado);
    const folgaMax = Math.min(g.folgaMax, g.folgaMin + 40 + altura * g.folgaPorAltura);
    const folga = g.folgaMin + e.rnd() * (folgaMax - g.folgaMin);

    e.topoGerado -= folga;

    let tipo = "normal";
    const sorteio = e.rnd();
    const pFragil = Math.min(0.3, altura / 7000);
    const pMovel = Math.min(0.32, altura / 4500);
    const pNuvem = Math.min(0.2, altura / 9000);

    if (!e.ultimaFragil) {
      if (sorteio < pFragil) tipo = "fragil";
      else if (sorteio < pFragil + pMovel) tipo = "movel";
      else if (sorteio < pFragil + pMovel + pNuvem) tipo = "nuvem";
    }

    // Depois de uma frágil a próxima é sempre firme e mais perto, para nunca faltar um apoio
    if (e.ultimaFragil) e.topoGerado += folga * 0.35;

    const largura = tipo === "movel" ? PULO.plataforma.larguraMovel : PULO.plataforma.largura;
    const margem = largura / 2 + 6;
    const x = margem + e.rnd() * (PULO.largura - margem * 2);
    const plat = { x, y: e.topoGerado, tipo, largura, vivo: true, base: x, fase: e.rnd() * 6.28, quebrada: 0 };

    e.plataformas.push(plat);
    e.ultimaFragil = tipo === "fragil";

    // O que fica em cima da plataforma
    if (tipo === "normal" || tipo === "movel") {
      const r = e.rnd();

      if (r < 0.07) e.itens.push({ tipo: "mola", plat, dx: (e.rnd() - 0.5) * 30, y: plat.y, vivo: true });
      else if (r < 0.07 + (altura > 400 ? 0.012 : 0)) e.itens.push({ tipo: "jetpack", plat, dx: 0, y: plat.y - 18, vivo: true });
      else if (r < 0.095 + (altura > 200 ? 0.012 : 0)) e.itens.push({ tipo: "escudo", plat, dx: 0, y: plat.y - 18, vivo: true });
      else if (r < 0.4) e.moedas.push({ x: plat.x + (e.rnd() - 0.5) * 30, y: plat.y - 34 - e.rnd() * 30, vivo: true });
    }

    // Robôs voadores aparecem mais com a altura
    if (altura > PULO.inimigo.aparecerAPartir && e.rnd() < Math.min(0.14, 0.03 + altura / 40000)) {
      const dir = e.rnd() < 0.5 ? -1 : 1;

      e.inimigos.push({ x: e.rnd() * PULO.largura, y: plat.y - 85 - e.rnd() * 40, dir, vel: 55 + e.rnd() * 45, vivo: true, fase: e.rnd() * 6.28 });
    }
  }
}

function puloXDaPlataforma(p, tempo) {
  return p.tipo === "movel" ? p.base + Math.sin(tempo * 1.25 + p.fase) * (PULO.largura / 2 - p.largura / 2 - 8) : p.x;
}

// Diferença horizontal considerando que a pista dá a volta (o jogador sai por um lado e volta pelo outro)
function puloDX(a, b) {
  let d = a - b;

  if (d > PULO.largura / 2) d -= PULO.largura;
  else if (d < -PULO.largura / 2) d += PULO.largura;

  return d;
}

function puloParticula(e, x, y, cor, n = 6, forca = 120) {
  for (let i = 0; i < n; i += 1) {
    const a = e.rnd() * Math.PI * 2;

    e.particulas.push({ x, y, vx: Math.cos(a) * forca * e.rnd(), vy: Math.sin(a) * forca * e.rnd() - 30, vida: 0.5, total: 0.5, cor });
  }
}

function puloMorrer(e) {
  if (e.jogador.morto) return;

  e.jogador.morto = true;
  e.estado = "fim";
  e.eventos.push("queda");
}

// Avança o jogo; `direcao` vai de -1 (esquerda) a 1 (direita)
function puloPasso(e, dt, direcao = 0) {
  if (e.estado !== "jogando") return;

  const j = e.jogador;
  const J = PULO.jogador;

  e.tempo += dt;
  e.eventos = [];

  // Movimento lateral com um pouco de inércia
  const alvo = direcao * PULO.velocidadeLateral;
  const passo = PULO.aceleracaoLateral * dt;

  j.vx += Math.max(-passo, Math.min(passo, alvo - j.vx));

  if (direcao !== 0) j.olhaPara = direcao;

  j.x += j.vx * dt;

  if (j.x < 0) j.x += PULO.largura;
  else if (j.x >= PULO.largura) j.x -= PULO.largura;

  // Vertical
  const yAntes = j.y;

  if (e.jetpack > 0) {
    e.jetpack = Math.max(0, e.jetpack - dt);
    j.vy = -PULO.jetpack.velocidade;

    if (Math.floor(e.tempo * 30) % 2 === 0) puloParticula(e, j.x, j.y, "#ffb347", 1, 60);
  } else {
    j.vy = Math.min(PULO.quedaMaxima, j.vy + PULO.gravidade * dt);
  }

  j.y += j.vy * dt;
  j.esticar = Math.max(-1, Math.min(1, j.vy / 900));

  if (e.escudo > 0) e.escudo = Math.max(0, e.escudo - dt);

  // Plataformas: só se pousa vindo de cima
  if (j.vy > 0) {
    for (const p of e.plataformas) {
      if (!p.vivo || p.tipo === "fragil" && p.quebrada > 0) continue;

      const px = puloXDaPlataforma(p, e.tempo);

      p.x = px;

      const topo = p.y;

      if (yAntes <= topo + 2 && j.y >= topo && Math.abs(puloDX(j.x, px)) < p.largura / 2 + J.largura * 0.3) {
        if (p.tipo === "fragil") {
          p.quebrada = 0.01;
          e.eventos.push("quebrou");
          puloParticula(e, px, topo, "#b9824a", 8, 90);
          break;
        }

        j.y = topo;
        j.vy = -(p.tipo === "nuvem" ? PULO.impulsoNuvem : PULO.impulso);
        e.saltos += 1;
        e.eventos.push("pulo");
        puloParticula(e, j.x, topo, "#ffffff", 4, 70);

        if (p.tipo === "nuvem") p.vivo = false;

        break;
      }
    }
  }

  for (const p of e.plataformas) {
    if (p.tipo === "movel") p.x = puloXDaPlataforma(p, e.tempo);
    if (p.quebrada > 0) p.quebrada += dt * 3;
  }

  // Itens (a mola e as coisas que acompanham a plataforma em que estão)
  for (const it of e.itens) {
    if (!it.vivo) continue;

    it.x = it.plat.x + it.dx;

    if (!it.plat.vivo) {
      it.vivo = false;
      continue;
    }

    if (it.tipo === "mola") {
      if (j.vy > 0 && yAntes <= it.y + 2 && j.y >= it.y - 8 && Math.abs(puloDX(j.x, it.x)) < 20) {
        j.y = it.y - 8;
        j.vy = -PULO.impulsoMola;
        e.eventos.push("mola");
        it.usada = 0.3;
        puloParticula(e, it.x, it.y, "#ffe14a", 8, 130);
      }

      if (it.usada > 0) it.usada -= dt;
    } else if (Math.abs(puloDX(j.x, it.x)) < 26 && Math.abs(j.y - J.altura / 2 - it.y) < 34) {
      it.vivo = false;

      if (it.tipo === "jetpack") {
        e.jetpack = PULO.jetpack.duracao;
        e.eventos.push("jetpack");
      } else {
        e.escudo = PULO.escudo.duracao;
        e.eventos.push("escudo");
      }

      puloParticula(e, it.x, it.y, "#7dffb0", 10, 140);
    }
  }

  // Moedas
  for (const m of e.moedas) {
    if (!m.vivo) continue;

    if (Math.abs(puloDX(j.x, m.x)) < J.largura / 2 + PULO.moeda.raio && Math.abs(j.y - J.altura / 2 - m.y) < J.altura / 2 + PULO.moeda.raio) {
      m.vivo = false;
      e.moedasColetadas += 1;
      e.eventos.push("moeda");
      puloParticula(e, m.x, m.y, "#ffd23f", 5, 90);
    }
  }

  // Robôs: pisar em cima derrota; encostar do lado machuca (o escudo ou o jetpack protegem)
  for (const r of e.inimigos) {
    if (!r.vivo) continue;

    r.x += r.dir * r.vel * dt;

    if (r.x < 20) { r.x = 20; r.dir = 1; }
    if (r.x > PULO.largura - 20) { r.x = PULO.largura - 20; r.dir = -1; }

    const I = PULO.inimigo;
    const dx = Math.abs(puloDX(j.x, r.x));
    const meioJ = j.y - J.altura / 2;
    const meioR = r.y + Math.sin(e.tempo * 3 + r.fase) * 6;

    if (dx < (I.largura + J.largura) / 2 - 6 && Math.abs(meioJ - meioR) < (I.altura + J.altura) / 2 - 4) {
      const pisou = j.vy > 0 && yAntes <= meioR - I.altura / 2 + 6;

      if (pisou) {
        r.vivo = false;
        j.vy = -PULO.impulso;
        e.abates += 1;
        e.eventos.push("abate");
        puloParticula(e, r.x, meioR, "#ff5470", 12, 160);
      } else if (e.jetpack > 0) {
        r.vivo = false;
        e.abates += 1;
        e.eventos.push("abate");
        puloParticula(e, r.x, meioR, "#ff5470", 12, 160);
      } else if (e.escudo > 0) {
        r.vivo = false;
        e.escudo = 0;
        e.eventos.push("escudoQuebrou");
        puloParticula(e, r.x, meioR, "#7dffb0", 12, 160);
      } else {
        puloMorrer(e);
        return;
      }
    }
  }

  if (j.y < e.maisAlto) e.maisAlto = j.y;

  // Câmera: só sobe, acompanhando o jogador acima do meio da tela
  const alvoCamera = j.y - e.visivel * 0.42;

  if (alvoCamera < e.cameraY) e.cameraY = alvoCamera;

  puloGerar(e);

  // Faxina do que ficou para trás
  const fundo = e.cameraY + e.visivel + 120;

  e.plataformas = e.plataformas.filter((p) => p.y < fundo && p.vivo && !(p.quebrada > 3));
  e.moedas = e.moedas.filter((m) => m.vivo && m.y < fundo);
  e.itens = e.itens.filter((i) => i.vivo && i.y < fundo);
  e.inimigos = e.inimigos.filter((r) => r.vivo && r.y < fundo);

  for (const q of e.particulas) {
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.vy += 300 * dt;
    q.vida -= dt;
  }

  e.particulas = e.particulas.filter((q) => q.vida > 0);

  // Caiu abaixo da tela: acabou
  if (j.y > e.cameraY + e.visivel + 60) puloMorrer(e);
}
