/* js/tiro/inimigos/atualizar.js
   Atualização de cada inimigo por quadro e separação dos corpos.
*/

// Atualiza um inimigo a cada quadro: reação, movimento, mira, tiro, ataque e animação.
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
