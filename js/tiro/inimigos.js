/* js/tiro/inimigos.js
   INIMIGOS, ITENS E ONDAS. Dois robôs:
     - DRONE: rápido, fraco, voa até você e dá pancada de perto;
     - ATIRADOR: lento, resistente, mantém distância, mira (um aviso de meio segundo) e atira.
   Cada onda traz mais inimigos. Ao morrer, às vezes soltam munição ou kit de vida.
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
  };
}

// Tenta andar; desliza pelas paredes (eixos separados)
function tiroMoverCorpo(corpo, dx, dy, raio) {
  if (tiroPodeAndar(corpo.x + dx, corpo.y, raio)) corpo.x += dx;
  if (tiroPodeAndar(corpo.x, corpo.y + dy, raio)) corpo.y += dy;
}

function tiroAtualizarInimigo(e, jogo, dt) {
  const p = TIRO.inimigos[e.tipo];

  e.ferido = Math.max(0, e.ferido - dt);

  if (e.estado === "morrendo") {
    e.tempoDeMorte += dt;

    return;
  }

  e.fase += dt * (e.tipo === "drone" ? 6 : 4);
  e.espera = Math.max(0, e.espera - dt);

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

      return;
    }

    if (distancia > p.alcanceDoGolpe * 0.8) {
      const passo = p.velocidade * dt;

      // com visão vai reto; sem visão contorna tentando os dois lados
      tiroMoverCorpo(e, ux * passo, uy * passo, p.raio);

      if (!visao) tiroMoverCorpo(e, -uy * e.lado * passo * 0.6, ux * e.lado * passo * 0.6, p.raio);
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

        tiroSomDeTiroInimigo();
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
  jogo.pontos += TIRO.inimigos[e.tipo].pontos + jogo.onda * 10;
  jogo.abates += 1;

  if (Math.random() < TIRO.itens.chanceDeSoltar) {
    jogo.itens.push({ tipo: Math.random() < 0.6 ? "municao" : "vida", x: e.x, y: e.y });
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
    } else {
      if (jogo.vida >= TIRO.jogador.vidaMaxima) {
        restantes.push(item);
        continue;
      }

      jogo.vida = Math.min(TIRO.jogador.vidaMaxima, jogo.vida + TIRO.itens.vida);
    }

    tiroSomDeItem();
  }

  jogo.itens = restantes;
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
