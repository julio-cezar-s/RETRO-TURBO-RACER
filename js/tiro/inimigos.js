/* js/tiro/inimigos.js
   INIMIGOS, ITENS E ONDAS. Duas pessoas:
     - CAPANGA ("drone" no código): rápido, fraco, corre em zigue-zague até você e bate de perto;
     - SOLDADO ("atirador"): lento, resistente, mantém distância, mira (um aviso de meio segundo) e atira.
   Eles são espertos (4.20.0): quando você atira perto deles, depois de um instante de reação eles se jogam para
   o lado ou se agacham (tiros altos passam por cima); trocam de lado enquanto andam. A esperteza cresce a cada onda.
   Cada onda traz mais inimigos. Ao morrer, às vezes soltam munição, kit de vida ou itens da mochila (granada, bomba, faca, atordoante).
*/

function tiroNovoInimigo(tipo, x, y) {
  const p = TIRO.inimigos[tipo];

  return {
    tipo,
    x,
    y,
    vida: p.vida,
    estado: "ativo",      // ativo | golpe | mirando | morrendo
    fase: Math.random() * 4,
    ferido: 0,
    espera: 0.5 + Math.random() * 0.6,
    tempoDeMiraOuGolpe: 0,
    tempoDeMorte: 0,
    lado: Math.random() < 0.5 ? -1 : 1,   // para onde o atirador "desvia" quando se afasta
    trocaLado: 1 + Math.random() * 1.5,   // tempo até trocar o lado do desvio (anda em zigue-zague)
    reacao: 0,                // atraso humano antes de reagir a um tiro na direção dele
    cooldownReacao: 0,        // não reage de novo logo em seguida
    esquiva: 0,               // tempo restante de um pulo rápido para o lado
    esqX: 0, esqY: 0,         // direção da esquiva
    agachado: 0,              // tempo restante agachado (fica mais baixo: tiros altos passam por cima)
    pretende: "",             // "esquiva" | "agacha": a reação já decidida, esperando o atraso
  };
}

// Tenta andar; desliza pelas paredes (eixos separados)
function tiroMoverCorpo(corpo, dx, dy, raio) {
  if (tiroPodeAndar(corpo.x + dx, corpo.y, raio)) corpo.x += dx;
  if (tiroPodeAndar(corpo.x, corpo.y + dy, raio)) corpo.y += dy;
}

// Esperteza: cresce a cada onda (capangas são mais "bobos" que soldados)
function tiroEsperteza(e, jogo) {
  const base = Math.min(0.85, 0.25 + Math.max(1, jogo.onda) * 0.07);

  return e.tipo === "drone" ? base * 0.7 : base;
}

// O jogador acabou de atirar: se a mira passa perto, o inimigo pode decidir se jogar para o lado ou se abaixar.
// "sorte" devolve um número entre 0 e 1 (injetável nos testes).
function tiroReagirAoTiro(e, jogo, sorte = Math.random) {
  if (e.estado === "morrendo" || e.reacao > 0 || e.cooldownReacao > 0 || e.esquiva > 0 || e.agachado > 0 || e.pretende) return false;

  const dx = Math.cos(jogo.ang);
  const dy = Math.sin(jogo.ang);
  const rx = e.x - jogo.x;
  const ry = e.y - jogo.y;
  const t = rx * dx + ry * dy;
  const lateral = Math.abs(rx * dy - ry * dx);
  const p = TIRO.inimigos[e.tipo];

  if (t < 0.6 || t > 11 || lateral > p.raio + 0.5 || !tiroTemVisao(e.x, e.y, jogo.x, jogo.y)) return false;
  if (e.estado === "golpe" || (e.estado === "mirando" && sorte() < 0.6)) return false;      // atacando: nem sempre desvia
  if (sorte() > tiroEsperteza(e, jogo)) return false;

  const abaixa = sorte() < (e.tipo === "drone" ? 0.15 : 0.45);

  e.pretende = abaixa ? "agacha" : "esquiva";
  e.reacao = 0.1 + sorte() * 0.14;

  return true;
}

// Põe em prática a reação decidida: pulo rápido para o lado livre (afastando-se da linha da mira) ou agachar
function tiroExecutarReacao(e, jogo) {
  const decisao = e.pretende;

  e.pretende = "";
  e.cooldownReacao = 1.1 + Math.random() * 0.8;

  if (decisao === "agacha") {
    e.agachado = 0.8 + Math.random() * 0.5;
    if (e.estado === "mirando") e.estado = "ativo";

    return;
  }

  // esquiva: perpendicular à linha de tiro, preferindo o lado onde já está e que esteja livre
  const dx = Math.cos(jogo.ang);
  const dy = Math.sin(jogo.ang);
  const lateralComSinal = (e.x - jogo.x) * dy - (e.y - jogo.y) * dx;
  let lado = lateralComSinal >= 0 ? 1 : -1;
  const raio = TIRO.inimigos[e.tipo].raio;

  if (!tiroPodeAndar(e.x + dy * lado * 0.9, e.y - dx * lado * 0.9, raio)) lado = -lado;

  e.esqX = dy * lado;
  e.esqY = -dx * lado;
  e.esquiva = 0.32;
  e.lado = lado;
  if (e.estado === "mirando") e.estado = "ativo";
}

function tiroAtualizarInimigo(e, jogo, dt) {
  const p = TIRO.inimigos[e.tipo];

  e.cooldownReacao = Math.max(0, e.cooldownReacao - dt);
  e.trocaLado -= dt;

  e.ferido = Math.max(0, e.ferido - dt);

  if (e.estado === "morrendo") {
    e.tempoDeMorte += dt;

    return;
  }

  // Atordoado (granada atordoante): parado, sem atacar nem reagir
  if (e.atordoado > 0) {
    e.atordoado -= dt;
    e.estado = "ativo";
    e.agachado = 0;
    e.esquiva = 0;

    return;
  }

  e.fase += dt * (e.tipo === "drone" ? 6 : 4);
  e.espera = Math.max(0, e.espera - dt);

  // Reage a tiros na direção dele (atraso de reação, depois esquiva ou agacha)
  if (jogo.disparouAgora) tiroReagirAoTiro(e, jogo);

  if (e.reacao > 0) {
    e.reacao -= dt;

    if (e.reacao <= 0 && e.pretende) tiroExecutarReacao(e, jogo);
  }

  // Pulo rápido para o lado
  if (e.esquiva > 0) {
    e.esquiva -= dt;
    tiroMoverCorpo(e, e.esqX * 4.6 * dt, e.esqY * 4.6 * dt, p.raio);

    return;
  }

  // Agachado: baixo e quieto (só se arrasta de lado devagar); não ataca
  if (e.agachado > 0) {
    e.agachado -= dt;
    tiroMoverCorpo(e, -Math.sin(jogo.ang) * e.lado * 0.5 * dt, Math.cos(jogo.ang) * e.lado * 0.5 * dt, p.raio);

    return;
  }

  if (e.trocaLado <= 0) {
    e.trocaLado = 1.2 + Math.random() * 1.8;
    if (Math.random() < 0.7) e.lado = -e.lado;
  }

  const dx = jogo.x - e.x;
  const dy = jogo.y - e.y;
  const distancia = Math.hypot(dx, dy) || 0.0001;
  const ux = dx / distancia;
  const uy = dy / distancia;
  const visao = distancia < 10 && tiroTemVisao(e.x, e.y, jogo.x, jogo.y);

  if (e.tipo === "drone") {
    if (e.estado === "golpe") {
      e.tempoDeMiraOuGolpe -= dt;

      if (e.tempoDeMiraOuGolpe <= 0) e.estado = "ativo";

      return;
    }

    if (distancia <= p.alcanceDoGolpe && e.espera <= 0) {
      e.estado = "golpe";
      e.tempoDeMiraOuGolpe = 0.25;
      e.espera = p.recargaDoGolpe;
      tiroDanoNoJogador(jogo, p.dano);
      tiroSomDeGolpe();

      return;
    }

    if (distancia > p.alcanceDoGolpe * 0.8) {
      const passo = p.velocidade * dt;

      // com visão vai reto; sem visão contorna tentando os dois lados
      tiroMoverCorpo(e, ux * passo, uy * passo, p.raio);

      if (!visao) tiroMoverCorpo(e, -uy * e.lado * passo * 0.6, ux * e.lado * passo * 0.6, p.raio);
      // com o jogador à vista, corre em zigue-zague para ser mais difícil de acertar
      else if (distancia > 2) tiroMoverCorpo(e, -uy * Math.sin(e.fase * 1.1) * passo * 0.7, ux * Math.sin(e.fase * 1.1) * passo * 0.7, p.raio);
    }
  } else {
    // ATIRADOR
    if (e.estado === "mirando") {
      e.tempoDeMiraOuGolpe -= dt;

      if (e.tempoDeMiraOuGolpe <= 0) {
        e.estado = "ativo";
        e.espera = p.recarga;

        if (tiroTemVisao(e.x, e.y, jogo.x, jogo.y) && distancia < p.alcance + 2 && Math.random() < p.precisao) {
          tiroDanoNoJogador(jogo, p.dano);
        }

        tiroSomDeTiroInimigo(distancia);
      }

      return;
    }

    if (visao && distancia < p.alcance && e.espera <= 0) {
      e.estado = "mirando";
      e.tempoDeMiraOuGolpe = p.preparo;

      return;
    }

    const passo = p.velocidade * dt;

    if (distancia > p.distanciaIdeal + 1 || !visao) {
      tiroMoverCorpo(e, ux * passo, uy * passo, p.raio);

      if (!visao) tiroMoverCorpo(e, -uy * e.lado * passo * 0.6, ux * e.lado * passo * 0.6, p.raio);
    } else if (distancia < p.distanciaIdeal - 1) {
      tiroMoverCorpo(e, -ux * passo, -uy * passo, p.raio);
    } else {
      tiroMoverCorpo(e, -uy * e.lado * passo * 0.5, ux * e.lado * passo * 0.5, p.raio);   // desvia de lado
    }
  }
}

// Empurra inimigos que ficaram um em cima do outro (e do jogador)
function tiroSepararCorpos(jogo) {
  const vivos = jogo.inimigos.filter((e) => e.estado !== "morrendo");

  for (let i = 0; i < vivos.length; i++) {
    for (let j = i + 1; j < vivos.length; j++) {
      const a = vivos[i];
      const b = vivos[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const minimo = TIRO.inimigos[a.tipo].raio + TIRO.inimigos[b.tipo].raio;

      if (d > 0.0001 && d < minimo) {
        const empurra = (minimo - d) / 2;

        tiroMoverCorpo(a, (-dx / d) * empurra, (-dy / d) * empurra, TIRO.inimigos[a.tipo].raio);
        tiroMoverCorpo(b, (dx / d) * empurra, (dy / d) * empurra, TIRO.inimigos[b.tipo].raio);
      }
    }

    const e = vivos[i];
    const dx = e.x - jogo.x;
    const dy = e.y - jogo.y;
    const d = Math.hypot(dx, dy);
    const minimo = TIRO.inimigos[e.tipo].raio + TIRO.jogador.raio;

    if (d > 0.0001 && d < minimo) tiroMoverCorpo(e, (dx / d) * (minimo - d), (dy / d) * (minimo - d), TIRO.inimigos[e.tipo].raio);
  }
}

// O que um inimigo solta (munição e kit são os mais comuns; explosivos e facas, mais raros)
function tiroSortearItem(sorte = Math.random) {
  const r = sorte();

  if (r < 0.4) return "municao";
  if (r < 0.62) return "vida";
  if (r < 0.77) return "faca";
  if (r < 0.9) return "granada";
  if (r < 0.96) return "atordoante";

  return "bomba";
}

function tiroDanoNoJogador(jogo, dano) {
  if (jogo.vida <= 0) return;

  jogo.vida = Math.max(0, jogo.vida - dano);
  jogo.piscaDeDano = 0.45;
  tiroSomDeDano();
}

// Tira vida de um inimigo; devolve true se ele morreu com esse dano
function tiroDanoNoInimigo(jogo, e, dano) {
  if (e.estado === "morrendo") return false;

  e.vida -= dano;
  e.ferido = 0.12;

  if (e.vida > 0) return false;

  e.estado = "morrendo";
  e.tempoDeMorte = 0;
  tiroSomDeMorte(e.tipo);
  jogo.pontos += TIRO.inimigos[e.tipo].pontos + jogo.onda * 10;
  jogo.abates += 1;

  if (Math.random() < TIRO.itens.chanceDeSoltar) {
    jogo.itens.push({ tipo: tiroSortearItem(), x: e.x, y: e.y });
  }

  return true;
}

function tiroAtualizarInimigos(jogo, dt) {
  for (const e of jogo.inimigos) tiroAtualizarInimigo(e, jogo, dt);

  tiroSepararCorpos(jogo);
  jogo.inimigos = jogo.inimigos.filter((e) => e.estado !== "morrendo" || e.tempoDeMorte < TIRO.morte);
}

// ----- Itens -----

function tiroAtualizarItens(jogo) {
  const restantes = [];

  for (const item of jogo.itens) {
    if (Math.hypot(item.x - jogo.x, item.y - jogo.y) > TIRO.itens.raioDeColeta) {
      restantes.push(item);
      continue;
    }

    if (item.tipo === "municao") {
      // A caixa reabastece todas as armas liberadas (cada uma ganha pouco mais de um pente)
      tiroSalvarArma(jogo);

      let algum = false;

      for (let i = 0; i < jogo.armasLiberadas; i++) {
        const def = TIRO.armas[i];
        const st = jogo.estadoArmas[i];

        if (st.reserva < def.reservaMaxima) {
          st.reserva = Math.min(def.reservaMaxima, st.reserva + Math.ceil(def.carregador * 1.2));
          algum = true;
        }
      }

      tiroCarregarArma(jogo);

      if (!algum) {
        restantes.push(item);
        continue;
      }
    } else if (item.tipo === "vida") {
      if (jogo.vida >= TIRO.jogador.vidaMaxima) {
        // Vida cheia: o kit vai para a mochila, para usar depois (se ela estiver cheia, fica no chão)
        if (!tiroGuardarNaMochila(jogo, "kit")) {
          restantes.push(item);
          continue;
        }
      } else {
        jogo.vida = Math.min(TIRO.jogador.vidaMaxima, jogo.vida + TIRO.itens.vida);
      }
    } else if (!tiroGuardarNaMochila(jogo, item.tipo)) {
      // granada, bomba, faca, atordoante: vão para a mochila; com o item no máximo, ficam no chão
      restantes.push(item);
      continue;
    }

    tiroSomDeItem();
  }

  jogo.itens = restantes;
}

// Usa um kit guardado na mochila (só se a vida não estiver cheia). Devolve true se usou.
function tiroUsarKit(jogo) {
  const mochila = tiroMochila(jogo);

  if (mochila.kit <= 0 || jogo.vida <= 0 || jogo.vida >= TIRO.jogador.vidaMaxima) return false;

  mochila.kit--;
  jogo.vida = Math.min(TIRO.jogador.vidaMaxima, jogo.vida + TIRO.itens.vida);
  tiroSomDeItem();

  return true;
}

// ----- Ondas -----

function tiroTamanhoDaOnda(onda) {
  return TIRO.ondas.base + (onda - 1) * TIRO.ondas.porOnda;
}

// Um ponto de piso longe do jogador (e, de preferência, fora da vista dele)
function tiroPontoDeNascimento(jogo) {
  const candidatos = [];

  for (let y = 1; y < TIRO_MAPA.length - 1; y++) {
    for (let x = 1; x < TIRO_MAPA[0].length - 1; x++) {
      if (tiroParedeEm(x, y)) continue;

      const cx = x + 0.5;
      const cy = y + 0.5;

      if (Math.hypot(cx - jogo.x, cy - jogo.y) >= TIRO.ondas.distanciaMinimaDeNascimento) candidatos.push({ x: cx, y: cy });
    }
  }

  if (!candidatos.length) return { x: 1.5, y: 1.5 };

  const escondidos = candidatos.filter((c) => !tiroTemVisao(c.x, c.y, jogo.x, jogo.y));
  const lista = escondidos.length ? escondidos : candidatos;

  return lista[Math.floor(Math.random() * lista.length)];
}

function tiroIniciarOnda(jogo) {
  jogo.onda += 1;
  jogo.paraNascer = tiroTamanhoDaOnda(jogo.onda);
  jogo.tempoParaNascer = 0.6;
  jogo.avisoDeOnda = 2.4;
  tiroSomDeOnda();
  tiroLiberarArmas(jogo);
}

function tiroAtualizarOndas(jogo, dt) {
  const vivos = jogo.inimigos.filter((e) => e.estado !== "morrendo").length;

  if (jogo.paraNascer > 0) {
    jogo.tempoParaNascer -= dt;

    if (jogo.tempoParaNascer <= 0 && vivos < TIRO.ondas.vivosMaximo) {
      const ponto = tiroPontoDeNascimento(jogo);
      // A partir da onda 2 aparecem atiradores (1 a cada 3, mais nas ondas altas)
      const chanceDeAtirador = jogo.onda < 2 ? 0 : Math.min(0.55, 0.2 + jogo.onda * 0.05);

      jogo.inimigos.push(tiroNovoInimigo(Math.random() < chanceDeAtirador ? "atirador" : "drone", ponto.x, ponto.y));
      jogo.paraNascer -= 1;
      jogo.tempoParaNascer = TIRO.ondas.intervaloDeNascimento;
    }

    return;
  }

  if (vivos === 0) {
    jogo.pausaDeOnda -= dt;

    if (jogo.pausaDeOnda <= 0) {
      tiroIniciarOnda(jogo);
      jogo.pausaDeOnda = TIRO.ondas.pausaEntreOndas;
    }
  }
}
