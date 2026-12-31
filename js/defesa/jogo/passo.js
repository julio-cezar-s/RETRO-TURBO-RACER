/* js/defesa/jogo/passo.js
   DEFESA DE TORRES: o passo da simulação (tudo que acontece a cada fração de segundo) e o fim da partida.
*/

// Avança a simulação por dt segundos: ondas, robôs, torres, tiros, habilidades e fim de partida.
function defesaPasso(dt) {
  const j = defesaJogo;

  j.relogio += dt;

  if (j.ondaAtiva) {
    j.tempoOnda += dt;

    while (j.fila.length && j.fila[0].atraso <= j.tempoOnda) {
      const item = j.fila.shift();

      defesaCriarRobo(item.tipo, { variante: item.variante });
    }

    defesaReforcosDoCerco(dt);
  }

  for (const r of j.robos) {
    if (r.morto) continue;

    defesaAtualizarEstados(r, dt);
    defesaHabilidadesDoRobo(r, dt);

    if (r.morto) continue;

    const modeloR = DEFESA_ROBOS[r.tipo];
    const imune = r.hab.includes("imune");
    const fator = r.lentoTempo > 0 && !imune ? r.lentoFator : 1;
    const adrenalina = modeloR.adrenalina && r.vida < r.vidaMax * 0.5 ? 1.35 : 1;

    r.lentoTempo = Math.max(0, r.lentoTempo - dt);
    r.flash = Math.max(0, r.flash - dt);
    r.flashEscudo = Math.max(0, (r.flashEscudo || 0) - dt);
    const parado = defesaRoboAtaca(r, dt);        // tanque e chefe param para atirar numa torre

    r.d += parado ? 0 : r.vel * fator * adrenalina * dt;

    if (r.d >= j.caminho.total) {
      r.morto = true;
      r.chegou = true;
      j.energia = Math.max(0, j.energia - DEFESA_ROBOS[r.tipo].dano);
      defesaSom("vazamento");
      defesaFxVazamento(DEFESA_ROBOS[r.tipo].dano);
      continue;
    }

    const p = defesaPontoNoCaminho(j.caminho, r.d);

    r.x = p.x;
    r.y = p.y;
    r.ang = p.ang;
  }

  for (const t of j.torres) {
    const atr = defesaAtributosDaTorre(t);

    if (t.desligada > 0) {
      t.desligada -= dt;
      t.feixes = [];
      continue;
    }

    t.recarga -= dt;
    t.coice = Math.max(0, (t.coice || 0) - dt);
    t.flashDano = Math.max(0, (t.flashDano || 0) - dt);
    t.brilho = Math.max(0, (t.brilho || 0) - dt);

    if (defesaTorreEspecial(t, atr, dt)) continue;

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
      tiro.dirx = dx / dist;
      tiro.diry = dy / dist;
      tiro.x += tiro.dirx * andar;
      tiro.y += tiro.diry * andar;
    }
  }

  defesaAtualizarMinas();

  for (const rz of j.raios) rz.vida -= dt;
  for (const ti of j.tirosInimigos) ti.vida -= dt;

  j.tirosInimigos = j.tirosInimigos.filter((ti) => ti.vida > 0);

  j.raios = j.raios.filter((rz) => rz.vida > 0);

  for (const p of j.particulas) {
    p.vy += (p.g || 0) * dt;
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

    for (const t of j.torres) t.vida = t.vidaMax;     // as torres se consertam entre as ondas

    defesaAvisar(traduzir("defesa.ondaVencida", { n: j.onda, bonus }));
    defesaSom("ondaVencida");

    // Meta da fase cumprida: vitória
    if (j.onda >= j.objetivo) {
      defesaTerminar(true);
      return;
    }

    // Modo automático: a próxima onda já sai, sem pausa
    if (j.auto) defesaIniciarOnda();
  }
}

// Encerra a partida (vitória ou derrota), grava recorde e libera a próxima fase.
function defesaTerminar(venceu = false) {
  const j = defesaJogo;

  j.estado = "fim";
  j.vitoria = venceu;
  j.auto = false;
  defesaSom(venceu ? "ondaVencida" : "fim");

  // Perdendo, a onda em que caiu não conta como vencida
  const alcancada = venceu ? j.onda : Math.max(0, j.onda - 1);

  if (alcancada > j.recorde) {
    j.recorde = alcancada;
    j.novoRecorde = true;
    defesaGravarRecorde(alcancada, j.fase);
  }

  j.faseNova = false;

  if (venceu && j.fase < DEFESA_FASES.length - 1 && j.liberadas < j.fase + 1) {
    j.liberadas = j.fase + 1;
    j.faseNova = true;
    defesaGravarLiberadas(j.liberadas);
  }

  j.faseEscolhida = j.fase;
  defesaMostrarPainel("fim");
}

// Ambientes (um por fase): cores do chão, das plataformas e do caminho, enfeites e efeito de clima
