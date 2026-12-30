/* js/defesa/torres-desenho/base.js
   Base de toda torre: sombra, placa de aço, anel de melhoria, pedestal e luzes de nível.
*/

// Desenha a parte de baixo da torre (do chão até o pedestal).
function defesaTorreBase(ctx, t, c) {
  const { k, n, tempo, cor, ouro, alturaPedestal, raio, x, y, cel } = c;

  // sombra no chão e aura do nível 3
  defesaNoChao(ctx, x, y, () => {
    defesaSombraSuave(ctx, cel * 0.07, cel * 0.1, cel * 0.6, 0.6);

    if (n >= 3) defesaCirculo(ctx, 0, 0, cel * (0.55 + 0.03 * Math.sin(tempo * 4)), "rgba(255,210,63,0.18)");
  });

  // placa de aço no chão, com a cor da torre na borda e rebites nos cantos
  defesaNoChao(ctx, x, y, () => {
    ctx.fillStyle = "#222b42";
    ctx.strokeStyle = defesaRgba(cor, 0.65);
    ctx.lineWidth = Math.max(1.5, cel * 0.035);
    ctx.beginPath();
    ctx.arc(0, 0, cel * 0.47, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, cel * 0.4, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + 0.3;

      defesaCirculo(ctx, Math.cos(a) * cel * 0.43, Math.sin(a) * cel * 0.43, cel * 0.018, "#9fb4d8");
    }
  });

  // melhoria recém-feita: anel de luz que sobe do chão
  if (t.brilho > 0) {
    const f = t.brilho / 0.7;

    ctx.strokeStyle = `rgba(255,236,150,${0.8 * f})`;
    ctx.lineWidth = Math.max(2, cel * 0.05);
    defesaElipseNoChao(ctx, x, y, cel * (0.3 + 0.5 * (1 - f)));
    ctx.stroke();
    defesaBrilho(ctx, x, y - cel * 0.45 * (1 - f), cel * (0.5 + 0.2 * f), "#ffe9a8", 0.55 * f);
  }

  // pedestal
  defesaCilindro(ctx, x, y, raio, alturaPedestal, n >= 3 ? "#2a2540" : "#1f2a44", n >= 3 ? ouro : cor, Math.max(1.5, cel * 0.04));

  if (n >= 2) {
    // faixa de blindagem com parafusos
    ctx.strokeStyle = n >= 3 ? ouro : "#9fb4d8";
    ctx.lineWidth = Math.max(1.5, cel * 0.03);
    ctx.beginPath();
    ctx.ellipse(x, y - alturaPedestal * 0.45, raio, raio * k, 0, 0, Math.PI);
    ctx.stroke();

    const parafusos = n >= 3 ? 7 : 4;

    for (let i = 0; i < parafusos; i += 1) {
      const a = (i + 0.5) / parafusos * Math.PI;

      defesaCirculo(ctx, x + Math.cos(a) * raio * 0.98, y - alturaPedestal * 0.45 + Math.sin(a) * raio * k * 0.98, cel * 0.025, n >= 3 ? ouro : "#cfd8ee");
    }
  }

  // luzes de estado no pedestal: uma por nível, piscando em sequência
  for (let i = 0; i < n; i += 1) {
    const a = Math.PI * (0.25 + 0.5 * (n === 1 ? 0.5 : i / (n - 1)));
    const acesa = Math.sin(tempo * 3 + i * 1.3) > -0.3;

    defesaCirculo(ctx, x + Math.cos(a) * raio * 1.0, y - alturaPedestal * 0.18 + Math.sin(a) * raio * k * 1.0, cel * 0.022, acesa ? (n >= 3 ? ouro : cor) : "#2a3350");
  }
}
