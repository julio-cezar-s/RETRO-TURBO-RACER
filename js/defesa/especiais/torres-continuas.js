/* js/defesa/especiais/torres-continuas.js
   DEFESA, TORRES ESPECIAIS (4.43.0): torres contínuas e de apoio (laser, lança-chamas) e as minas do ramo Minador.
*/

// ----- Torres contínuas e de apoio (laser, lança-chamas, apoio) -----
// Devolve true se a torre foi tratada aqui (o laço normal de tiros não deve rodar para ela)

function defesaTorreEspecial(t, atr, dt) {
  const dados = DEFESA_TORRES[t.tipo];

  if (dados.apoio) {
    t.pulso = (t.pulso || 0) + dt;
    defesaAtualizarMinador(t, atr, dt);

    return true;
  }

  if (t.tipo === "laser") {
    defesaAtualizarLaser(t, atr, dt);

    return true;
  }

  if (t.tipo === "chama") {
    defesaAtualizarChama(t, atr, dt);

    return true;
  }

  return false;
}

// Laser: feixe contínuo no mesmo alvo; o calor sobe e o dano cresce enquanto não troca de alvo
function defesaAtualizarLaser(t, atr, dt) {
  let alvo = t.alvoLaser;

  if (!alvo || alvo.morto || Math.hypot(alvo.x - t.x, alvo.y - t.y) > atr.alcance || (t.foco && !DEFESA_ROBOS[alvo.tipo].grande)) {
    const novo = defesaEscolherAlvo(t, atr.alcance);

    if (novo !== alvo) t.calor = 0;

    alvo = novo;
    t.alvoLaser = novo;
  }

  if (!alvo) {
    t.calor = Math.max(0, (t.calor || 0) - dt * 2);
    t.feixes = [];

    return;
  }

  t.calor = (t.calor || 0) + dt;

  const mult = 1 + Math.min(atr.rampaMax, t.calor * atr.aquece);
  const alvos = [alvo];

  if (atr.alvos > 1) {
    let outro = null;
    let dist = atr.alcance;

    for (const r of defesaJogo.robos) {
      if (r.morto || r === alvo) continue;

      const d = Math.hypot(r.x - t.x, r.y - t.y);

      if (d < dist) {
        dist = d;
        outro = r;
      }
    }

    if (outro) alvos.push(outro);
  }

  for (const r of alvos) defesaGolpe(r, atr, atr.dano * mult * dt, true);

  t.feixes = alvos.filter((r) => !r.morto);
  t.feixeForca = mult;
  t.ang = Math.atan2(alvo.y - t.y, alvo.x - t.x);
  defesaSom("laser");
}

// Lança-chamas: jato curto e frequente que queima os robôs em cone
function defesaAtualizarChama(t, atr, dt) {
  t.chamando = Math.max(0, (t.chamando || 0) - dt);

  if (t.recarga > 0) return;

  const alvo = defesaEscolherAlvo(t, atr.alcance);

  if (!alvo) {
    t.recarga = 0;

    return;
  }

  const j = defesaJogo;
  const ang = Math.atan2(alvo.y - t.y, alvo.x - t.x);

  t.ang = ang;
  t.chamando = 0.32;
  t.recarga = atr.intervalo;

  for (const r of j.robos) {
    if (r.morto) continue;

    const dx = r.x - t.x;
    const dy = r.y - t.y;

    if (Math.hypot(dx, dy) > atr.alcance) continue;

    const dif = Math.atan2(dy, dx) - ang;

    if (Math.abs(Math.atan2(Math.sin(dif), Math.cos(dif))) <= atr.cone) defesaGolpe(r, atr, atr.dano);
  }

  for (let i = 0; i < 5; i += 1) {
    const a = ang + (Math.random() - 0.5) * atr.cone * 1.4;
    const v = 2.2 + Math.random() * 2.2;

    j.particulas.push({
      x: t.x + Math.cos(ang) * 0.3, y: t.y + Math.sin(ang) * 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      vida: 0.3 + Math.random() * 0.25, total: 0.5,
      cor: atr.veneno ? (Math.random() < 0.5 ? "#7dff4a" : "#c4ff9a") : Math.random() < 0.5 ? "#ff7a2e" : "#ffd23f", tam: 1.8,
    });
  }

  defesaSom("chama");
}

// ----- Minas (apoio, ramo Minador) -----

// Torre minadora: de tempos em tempos joga uma mina perto do caminho
function defesaAtualizarMinador(t, atr, dt) {
  if (!atr.minaIntervalo) return;

  const j = defesaJogo;

  t.minaRelogio = (t.minaRelogio === undefined ? atr.minaIntervalo * 0.5 : t.minaRelogio) - dt;

  if (t.minaRelogio > 0) return;

  t.minaRelogio = atr.minaIntervalo;

  if (j.minas.filter((m) => m.dono === t).length >= 3) return;

  const opcoes = [];

  for (let d = 0.5; d < j.caminho.total - 0.5; d += 0.3) {
    const p = defesaPontoNoCaminho(j.caminho, d);

    if (Math.hypot(p.x - t.x, p.y - t.y) <= atr.alcance && !j.minas.some((m) => Math.hypot(m.x - p.x, m.y - p.y) < 0.5)) opcoes.push(p);
  }

  if (!opcoes.length) return;

  const p = opcoes[Math.floor(Math.random() * opcoes.length)];

  j.minas.push({ x: p.x, y: p.y, dano: atr.minaDano, raio: atr.minaRaio, dono: t, nasceu: j.relogio });
  defesaSom("construir");
}

// Minas no chão: explodem quando um robô passa e ferem os que estão em volta
function defesaAtualizarMinas() {
  const j = defesaJogo;

  if (!j.minas.length) return;

  for (const m of j.minas) {
    if (!j.robos.some((r) => !r.morto && !DEFESA_ROBOS[r.tipo].voa && Math.hypot(r.x - m.x, r.y - m.y) <= 0.38)) continue;

    for (const r of j.robos) {
      if (!r.morto && !DEFESA_ROBOS[r.tipo].voa && Math.hypot(r.x - m.x, r.y - m.y) <= m.raio) defesaGolpe(r, {}, m.dano);
    }

    m.explodiu = true;
    defesaEfeito(m.x, m.y, "#ffb27a", 12, 2.6);
    j.particulas.push({ x: m.x, y: m.y, vx: 0, vy: 0, vida: 0.4, total: 0.4, cor: "#ffb27a", anel: m.raio });
    defesaSom("explosao");
  }

  j.minas = j.minas.filter((m) => !m.explodiu);
}
