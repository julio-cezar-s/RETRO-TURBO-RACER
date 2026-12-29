/* js/defesa/especiais/cerco.js
   DEFESA, TORRES ESPECIAIS (4.43.0): robôs grandes atacam as torres (4.45.0): o ataque, o dano e a destruição da torre, a mira e os tiros dos robôs e os reforços do cerco.
*/

// ----- Robôs grandes atacam as torres (4.45.0) -----

// Devolve true enquanto o robô está parado atirando numa torre
function defesaRoboAtaca(r, dt) {
  const j = defesaJogo;
  const ataque = DEFESA_ROBOS[r.tipo].ataque;

  r.disparou = Math.max(0, (r.disparou || 0) - dt);

  if (!ataque || j.fase < DEFESA_ATAQUE.faseMinima) return false;

  let alvo = r.alvoTorre;

  if (!alvo || alvo.destruida || Math.hypot(alvo.x - r.x, alvo.y - r.y) > ataque.alcance) {
    let dist = ataque.alcance;

    alvo = null;

    for (const t of j.torres) {
      const d = Math.hypot(t.x - r.x, t.y - r.y);

      if (d < dist) {
        dist = d;
        alvo = t;
      }
    }

    if (alvo !== r.alvoTorre) r.carga = ataque.intervalo * 0.4;    // começa já meio carregado

    r.alvoTorre = alvo;
  }

  if (!alvo) {
    r.atacando = false;

    return false;
  }

  r.atacando = true;
  r.mira = Math.atan2(alvo.y - r.y, alvo.x - r.x);
  r.carga = (r.carga || 0) + dt;

  if (r.carga >= ataque.intervalo) {
    r.carga = 0;
    r.disparou = 0.25;
    defesaDanificarTorre(alvo, ataque.dano * (1 + DEFESA_ATAQUE.danoPorFase * j.fase), r);
  }

  return true;
}

// Um robô acerta a torre: tira vida, mostra o tiro, avisa o jogador e destrói a torre se a vida acabar
function defesaDanificarTorre(t, dano, origem) {
  const j = defesaJogo;

  if (t.destruida) return;

  t.vida -= dano;
  t.flashDano = 0.2;
  j.tirosInimigos.push({ x0: origem.x, y0: origem.y, x1: t.x, y1: t.y, vida: 0.25, total: 0.25, voa: Boolean(DEFESA_ROBOS[origem.tipo].voa), chefe: origem.tipo === "chefe" });
  defesaSom("ataqueRobo");

  if (t.vida <= 0) {
    defesaDestruirTorre(t);

    return;
  }

  if (!j.avisoAtaque || j.relogio - j.avisoAtaque > 6) {
    j.avisoAtaque = j.relogio;
    defesaAvisar(traduzir("defesa.torreAtacada"));
  }
}

// Destrói a torre: sai do jogo com explosão e fumaça (e leva suas minas junto)
function defesaDestruirTorre(t) {
  const j = defesaJogo;
  const cor = DEFESA_TORRES[t.tipo].cor;

  t.destruida = true;
  j.torres = j.torres.filter((o) => o !== t);
  j.minas = j.minas.filter((m) => m.dono !== t);

  if (j.selecionada === t) j.selecionada = null;

  defesaEfeito(t.x, t.y, cor, 16, 3);
  j.particulas.push({ x: t.x, y: t.y, vx: 0, vy: 0, vida: 0.5, total: 0.5, cor: "#ffd9a0", anel: 1.3 });

  for (let i = 0; i < 10; i += 1) {
    j.particulas.push({
      x: t.x, y: t.y, vx: (Math.random() - 0.5) * 3.6, vy: -1.5 - Math.random() * 2.2, g: 7,
      vida: 0.6 + Math.random() * 0.4, total: 1, cor: Math.random() < 0.5 ? "#3a4056" : cor, tam: 1.4,
    });
  }

  j.particulas.push({ x: t.x, y: t.y, vx: 0, vy: -0.5, vida: 0.9, total: 0.9, cor: "#555a6a", tam: 4 });
  defesaSom("explosaoGrande");
  defesaAvisar(traduzir("defesa.torreDestruida"));
}

// Mira vermelha do robô que está carregando o tiro e o tiro em si
function defesaDesenharAtaquesDosRobos(ctx) {
  const j = defesaJogo;
  const { cel } = j.tam;
  const alturaRobo = (r) => cel * DEFESA_ROBOS[r.tipo].raio * (DEFESA_ROBOS[r.tipo].voa ? 2.2 : 1.5);

  for (const r of j.robos) {
    if (r.morto || !r.atacando || !r.alvoTorre) continue;

    const ataque = DEFESA_ROBOS[r.tipo].ataque;
    const f = Math.min(1, (r.carga || 0) / ataque.intervalo);

    ctx.strokeStyle = `rgba(255,70,100,${0.2 + 0.6 * f})`;
    ctx.lineWidth = Math.max(1, cel * (0.012 + 0.025 * f));
    ctx.setLineDash([cel * 0.1, cel * 0.08]);
    ctx.beginPath();
    ctx.moveTo(defesaTelaX(r.x), defesaTelaY(r.y) - alturaRobo(r));
    ctx.lineTo(defesaTelaX(r.alvoTorre.x), defesaTelaY(r.alvoTorre.y) - cel * 0.4);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  for (const ti of j.tirosInimigos) {
    const f = Math.max(0, ti.vida / ti.total);
    const x0 = defesaTelaX(ti.x0);
    const y0 = defesaTelaY(ti.y0) - cel * (ti.chefe ? 0.8 : 0.5);
    const x1 = defesaTelaX(ti.x1);
    const y1 = defesaTelaY(ti.y1) - cel * 0.4;

    ctx.lineCap = "round";
    ctx.strokeStyle = `rgba(255,60,90,${0.35 * f})`;
    ctx.lineWidth = cel * (ti.chefe ? 0.2 : 0.14);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,230,200,${f})`;
    ctx.lineWidth = cel * 0.045;
    ctx.stroke();
    ctx.lineCap = "butt";
    defesaBrilho(ctx, x1, y1, cel * (0.35 + 0.25 * (1 - f)), "#ff4d6d", 0.8 * f);
  }
}

// Enquanto algum robô grande está parado atirando numa torre: chegam reforços e a base ajuda com sucata
function defesaReforcosDoCerco(dt) {
  const j = defesaJogo;

  if (!j.robos.some((r) => !r.morto && r.atacando)) {
    j.reforcoRelogio = 0;

    return;
  }

  j.sucataFracao = (j.sucataFracao || 0) + dt * DEFESA_ATAQUE.sucataPorSegundo;

  while (j.sucataFracao >= 1) {
    j.sucataFracao -= 1;
    j.sucata += 1;
  }

  j.reforcoRelogio = (j.reforcoRelogio || 0) + dt;

  if (j.reforcoRelogio >= DEFESA_ATAQUE.reforcoIntervalo && (j.reforcos || 0) < DEFESA_ATAQUE.reforcoMax) {
    j.reforcoRelogio = 0;
    j.reforcos = (j.reforcos || 0) + 1;
    defesaCriarRobo(j.reforcos % 3 === 0 && j.onda >= 4 ? "soldado" : "batedor");
  }
}
