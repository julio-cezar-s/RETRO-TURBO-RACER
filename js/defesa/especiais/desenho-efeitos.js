/* js/defesa/especiais/desenho-efeitos.js
   DEFESA, TORRES ESPECIAIS (4.43.0): desenho dos efeitos no mapa: minas e ondas de apoio (no chão) e feixes do laser e raios da tesla (no alto).
*/

// ----- Desenho dos efeitos -----

// No chão (antes das torres e dos robôs): minas e ondas de apoio
function defesaDesenharEfeitosSolo(ctx) {
  const j = defesaJogo;
  const { cel } = j.tam;

  for (const t of j.torres) {
    if (!DEFESA_TORRES[t.tipo].apoio) continue;

    const atr = defesaAtributos(t.tipo, t.nivel, t.ramo);
    const f = ((t.pulso || 0) * 0.45) % 1;

    ctx.strokeStyle = defesaRgba(DEFESA_TORRES.apoio.cor, 0.5 * (1 - f));
    ctx.lineWidth = Math.max(1.5, cel * 0.04);
    defesaElipseNoChao(ctx, defesaTelaX(t.x), defesaTelaY(t.y), atr.alcance * cel * (0.25 + 0.75 * f));
    ctx.stroke();
  }

  for (const m of j.minas) {
    const x = defesaTelaX(m.x);
    const y = defesaTelaY(m.y);
    const pisca = Math.sin((j.relogio - m.nasceu) * 7) > 0.2;

    defesaNoChao(ctx, x, y, () => {
      defesaSombraSuave(ctx, 0, 1, cel * 0.22, 0.5);
      defesaCirculo(ctx, 0, 0, cel * 0.15, "#2a2f3f", "#7d879f", Math.max(1.5, cel * 0.03));
      defesaCirculo(ctx, 0, 0, cel * 0.08, "#161a26");
    });
    defesaCirculo(ctx, x, y - cel * 0.03, cel * 0.035, pisca ? "#ff3b3b" : "#5a1a1a");
    if (pisca) defesaBrilho(ctx, x, y - cel * 0.03, cel * 0.14, "#ff3b3b", 0.55);
  }
}

// No alto (depois dos robôs): feixes do laser e raios da tesla
function defesaDesenharEfeitosAlto(ctx) {
  const j = defesaJogo;
  const { cel } = j.tam;
  const alturaRobo = (r) => cel * DEFESA_ROBOS[r.tipo].raio * (DEFESA_ROBOS[r.tipo].voa ? 2.2 : 1.4);

  for (const t of j.torres) {
    if (t.tipo !== "laser" || !t.feixes || !t.feixes.length) continue;

    const x0 = defesaTelaX(t.x);
    const y0 = defesaTelaY(t.y) - cel * (0.3 + 0.035 * (t.nivel - 1)) - cel * 0.12;
    const forca = Math.min(1, (t.feixeForca || 1) / 3);
    const cor = DEFESA_TORRES.laser.cor;

    for (const r of t.feixes) {
      const x1 = defesaTelaX(r.x);
      const y1 = defesaTelaY(r.y) - alturaRobo(r);
      const pulso = 0.85 + 0.15 * Math.sin(j.relogio * 40);

      ctx.lineCap = "round";
      ctx.strokeStyle = defesaRgba(cor, 0.28);
      ctx.lineWidth = cel * (0.14 + 0.1 * forca) * pulso;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.strokeStyle = defesaRgba(cor, 0.9);
      ctx.lineWidth = cel * (0.05 + 0.04 * forca);
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(1, cel * 0.02);
      ctx.stroke();
      ctx.lineCap = "butt";
      defesaBrilho(ctx, x1, y1, cel * (0.2 + 0.2 * forca), cor, 0.8);
      defesaCirculo(ctx, x1, y1, cel * 0.04, "#ffffff");
    }
  }

  defesaDesenharAtaquesDosRobos(ctx);

  for (const raio of j.raios) {
    const f = Math.max(0, raio.vida / raio.total);
    const pts = raio.pontos.map((p) => ({
      x: defesaTelaX(p.x),
      y: defesaTelaY(p.y) - (p.torre ? cel * 0.55 : alturaRobo(p.robo)),
    }));

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (const [largura, cor] of [[cel * 0.12, defesaRgba(raio.cor, 0.3 * f)], [cel * 0.04, defesaRgba(raio.cor, 0.95 * f)], [Math.max(1, cel * 0.015), `rgba(255,255,255,${f})`]]) {
      ctx.strokeStyle = cor;
      ctx.lineWidth = largura;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);

      for (let i = 1; i < pts.length; i += 1) {
        const a = pts[i - 1];
        const b = pts[i];
        const passos = 6;
        const nx = -(b.y - a.y);
        const ny = b.x - a.x;
        const comp = Math.hypot(nx, ny) || 1;

        for (let s = 1; s < passos; s += 1) {
          const u = s / passos;
          const tremor = (Math.random() - 0.5) * cel * 0.22;

          ctx.lineTo(a.x + (b.x - a.x) * u + (nx / comp) * tremor, a.y + (b.y - a.y) * u + (ny / comp) * tremor);
        }

        ctx.lineTo(b.x, b.y);
      }

      ctx.stroke();
    }

    ctx.lineCap = "butt";

    for (const p of pts.slice(1)) defesaBrilho(ctx, p.x, p.y, cel * 0.22, raio.cor, 0.7 * f);
  }
}
