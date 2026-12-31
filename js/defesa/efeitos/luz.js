/* js/defesa/efeitos/luz.js
   EFEITOS DA DEFESA (4.62.0): desenho das marcas no chão, da fumaça, das brasas, dos clarões e da vinheta com alerta vermelho.
*/

// Marcas de queimado: elipse escura no chão com um miolo mais escuro, sumindo devagar.
function defesaFxDesenharMarcas(ctx) {
  const cel = defesaJogo.tam.cel;

  for (const m of defesaFx.marcas) {
    const f = Math.max(0, m.vida / m.total);
    const x = defesaTelaX(m.x);
    const y = defesaTelaY(m.y);
    const r = m.raio * cel;

    ctx.fillStyle = `rgba(8,6,6,${(0.34 * Math.min(1, f * 2)).toFixed(3)})`;
    defesaElipseNoChao(ctx, x, y, r);
    ctx.fill();
    ctx.fillStyle = `rgba(0,0,0,${(0.22 * Math.min(1, f * 2)).toFixed(3)})`;
    defesaElipseNoChao(ctx, x, y, r * 0.5);
    ctx.fill();

    // brasa que esfria no centro (só no começo)
    if (f > 0.85) {
      ctx.fillStyle = `rgba(255,120,40,${((f - 0.85) * 2.4).toFixed(3)})`;
      defesaElipseNoChao(ctx, x, y, r * 0.35);
      ctx.fill();
    }
  }
}

// Fumaça: bolinhas cinza que sobem, crescem e somem.
function defesaFxDesenharFumaca(ctx) {
  const cel = defesaJogo.tam.cel;

  for (const p of defesaFx.fumaca) {
    const f = Math.max(0, p.vida / p.total);
    const raio = cel * p.tam * (1.6 - f * 0.8);
    const x = defesaTelaX(p.x);
    const y = defesaTelaY(p.y) - p.z * cel;
    const g = ctx.createRadialGradient(x, y, 0, x, y, raio);

    g.addColorStop(0, `rgba(70,72,82,${(0.5 * f).toFixed(3)})`);
    g.addColorStop(1, "rgba(70,72,82,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, raio, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Brasas e clarões: luz aditiva (reaproveita defesaBrilho, que já soma cor).
function defesaFxDesenharLuz(ctx) {
  const cel = defesaJogo.tam.cel;

  for (const b of defesaFx.brasas) {
    const f = Math.max(0, b.vida / b.total);

    defesaBrilho(ctx, defesaTelaX(b.x), defesaTelaY(b.y) - b.z * cel, cel * 0.1 * (0.6 + f), "#ffb347", 0.9 * f);
  }

  for (const c of defesaFx.claroes) {
    const f = Math.max(0, c.vida / c.total);

    defesaBrilho(ctx, defesaTelaX(c.x), defesaTelaY(c.y) - c.z * cel, cel * c.raio * (0.7 + 0.3 * f), c.cor, 0.75 * f);
  }
}

// Vinheta (cantos mais escuros) que fica vermelha e pulsa quando a base está em perigo.
function defesaFxDesenharVinheta(ctx, w, h, perigo, tempo) {
  const pulso = perigo > 0 ? 0.65 + 0.35 * Math.sin(tempo * 5) : 0;
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);

  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(${Math.round(8 + 150 * perigo * pulso)},4,6,${(0.34 + 0.25 * perigo * pulso).toFixed(3)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}
