/* js/defesa/especiais/robos-habilidades.js
   DEFESA, TORRES ESPECIAIS (4.43.0): habilidades dos robôs (cura, invisibilidade, poderes do chefe) e destroços quando um robô é destruído (4.44.0).
*/

// ----- Robôs: habilidades, destroços (4.44.0) -----

// Peças voando e fumaça quando um robô é destruído
function defesaDestroços(robo) {
  const j = defesaJogo;
  const grande = DEFESA_ROBOS[robo.tipo].grande;

  for (let i = 0; i < (grande ? 10 : 6); i += 1) {
    j.particulas.push({
      x: robo.x, y: robo.y, vx: (Math.random() - 0.5) * 3.2, vy: -1.2 - Math.random() * 2, g: 7,
      vida: 0.55 + Math.random() * 0.3, total: 0.85, cor: Math.random() < 0.5 ? "#3a4056" : "#8a93ab", tam: 1.3,
    });
  }

  j.particulas.push({ x: robo.x, y: robo.y, vx: 0, vy: -0.5, vida: 0.7, total: 0.7, cor: "#555a6a", tam: grande ? 4 : 2.4 });
}

// Cura, invisibilidade e poderes do chefe: rodam a cada quadro para cada robô
function defesaHabilidadesDoRobo(r, dt) {
  const j = defesaJogo;
  const modelo = DEFESA_ROBOS[r.tipo];

  r.relogioHab += dt;
  r.esquivou = Math.max(0, (r.esquivou || 0) - dt);

  // furtivo: some para as torres por um tempo e reaparece
  if (modelo.furtivo) {
    const ciclo = modelo.furtivo.oculto + modelo.furtivo.visivel;

    r.oculto = (r.relogioHab + r.fase) % ciclo < modelo.furtivo.oculto;
  }

  // curandeiro e chefe "mestre": pulso de cura
  const cura = modelo.cura || (r.hab.includes("cura") ? { raio: 2.0, taxa: 0.025, intervalo: 1.5 } : null);

  if (cura) {
    r.pulsoCura = (r.pulsoCura || 0) + dt;

    if (r.pulsoCura >= cura.intervalo) {
      r.pulsoCura = 0;
      r.curou = 0.5;

      for (const o of j.robos) {
        if (o.morto || o === r || o.vida >= o.vidaMax || Math.hypot(o.x - r.x, o.y - r.y) > cura.raio) continue;

        o.vida = Math.min(o.vidaMax, o.vida + o.vidaMax * cura.taxa);
        o.curado = 0.7;                               // mostra o "+" verde em quem foi curado (4.46.3)
        j.particulas.push({ x: o.x, y: o.y, vx: 0, vy: -0.8, vida: 0.5, total: 0.5, cor: "#7dffb0", tam: 1.5 });
      }
    }

    r.curou = Math.max(0, (r.curou || 0) - dt);
  }

  r.curado = Math.max(0, (r.curado || 0) - dt);

  if (!r.hab.length) return;

  // EMP: desliga as torres por perto por alguns segundos
  if (r.hab.includes("emp") && r.relogioHab > 5 && Math.floor(r.relogioHab / 7) !== Math.floor((r.relogioHab - dt) / 7)) {
    for (const t of j.torres) {
      if (Math.hypot(t.x - r.x, t.y - r.y) <= 2.4) t.desligada = 2.4;
    }

    j.particulas.push({ x: r.x, y: r.y, vx: 0, vy: 0, vida: 0.6, total: 0.6, cor: "#8fd9ff", anel: 2.4 });
    defesaSom("emp");
  }

  // invocador: chama dois batedores
  if (r.hab.includes("invocar") && Math.floor(r.relogioHab / 6) !== Math.floor((r.relogioHab - dt) / 6) && r.relogioHab > 3) {
    for (let i = 0; i < 2; i += 1) defesaCriarRobo("batedor", { d: Math.max(0, r.d - 0.4 - i * 0.4) });

    j.particulas.push({ x: r.x, y: r.y, vx: 0, vy: 0, vida: 0.5, total: 0.5, cor: "#ffb347", anel: 1.1 });
  }

  // gélido: o escudo se recompõe de tempos em tempos
  if (r.hab.includes("escudoRegen") && Math.floor(r.relogioHab / 8) !== Math.floor((r.relogioHab - dt) / 8) && r.relogioHab > 4) {
    r.escudo = r.escudoMax;
    r.flashEscudo = 0.4;
  }
}
