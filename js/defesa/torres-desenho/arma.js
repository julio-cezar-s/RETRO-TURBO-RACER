/* js/defesa/torres-desenho/arma.js
   Torres com cano: atiradora, metralhadora, canhão e sniper.
*/

// Cabeça e canos que apontam para o alvo, com o clarão da boca do cano.
function defesaTorreArma(ctx, t, c) {
  const { k, n, recuo, cor, ouro, ang, paraTras, x, y, cel, cx, cy } = c;

  const cabeca = cel * ({ atiradora: 0.17, metralhadora: 0.17, canhao: 0.2, sniper: 0.15 }[t.tipo] + 0.015 * n);
  let ponta = { x: cx, y: cy };

  const canos = () => {
    if (t.tipo === "atiradora") {
      ponta = defesaCanoEmPe(ctx, cx, cy, ang, cel * (0.34 + 0.05 * n), cel * (0.1 + 0.02 * n), cor, recuo);

      if (n >= 2) {
        defesaCanoEmPe(ctx, cx, cy, ang, cel * 0.26, cel * 0.06, "#cfd8ee", recuo, -cel * 0.12);
        defesaCanoEmPe(ctx, cx, cy, ang, cel * 0.26, cel * 0.06, "#cfd8ee", recuo, cel * 0.12);
      }

      if (n >= 3) defesaCirculo(ctx, ponta.x, ponta.y, cel * 0.06, ouro);
    } else if (t.tipo === "metralhadora") {
      const qtd = n + 1;

      for (let i = 0; i < qtd; i += 1) {
        ponta = defesaCanoEmPe(ctx, cx, cy, ang, cel * 0.36, cel * 0.065, i % 2 ? "#cfd8ee" : cor, recuo, (i - (qtd - 1) / 2) * cel * 0.1);
      }
    } else if (t.tipo === "canhao") {
      ponta = defesaCanoEmPe(ctx, cx, cy, ang, cel * (0.3 + 0.04 * n), cel * (0.2 + 0.02 * n), cor, recuo);
      defesaCirculo(ctx, ponta.x, ponta.y, cel * 0.1, "#2a1608", "#ffb27a", 1.5);

      if (n >= 3) {
        defesaCanoEmPe(ctx, cx, cy, ang, cel * 0.22, cel * 0.1, ouro, recuo, -cel * 0.2);
        defesaCanoEmPe(ctx, cx, cy, ang, cel * 0.22, cel * 0.1, ouro, recuo, cel * 0.2);
      }
    } else if (t.tipo === "sniper") {
      ponta = defesaCanoEmPe(ctx, cx, cy, ang, cel * (0.46 + 0.06 * n), cel * 0.07, cor, recuo);

      if (n >= 3) {
        ctx.strokeStyle = "rgba(255,60,60,0.4)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ponta.x, ponta.y);
        ctx.lineTo(ponta.x + Math.cos(ang) * cel * 1.4, ponta.y + Math.sin(ang) * k * cel * 1.4);
        ctx.stroke();
      }
    }
  };

  if (paraTras) canos();

  defesaCirculo(ctx, cx, cy, cabeca, "#141b30", cor, 1.5);
  defesaCirculo(ctx, cx - cabeca * 0.2, cy - cabeca * 0.25, cabeca * 0.5, defesaMisturar(cor, "#1b2440", 0.4));

  if (t.tipo === "sniper") {
    // luneta no alto da cabeça
    defesaLinha(ctx, cx - cabeca * 0.7, cy - cabeca * 1.05, cx + cabeca * 0.7, cy - cabeca * 1.05, cel * 0.07, "#cfd8ee");
    defesaCirculo(ctx, cx + cabeca * 0.75, cy - cabeca * 1.05, cel * 0.04, "#0b1020", "#cfd8ee", 1);
  }

  if (n >= 2 && t.tipo !== "sniper") defesaCirculo(ctx, cx - cabeca * 0.95, cy - cabeca * 0.2, cel * 0.05, n >= 3 ? ouro : "#cfd8ee");

  if (!paraTras) canos();

  // clarão na boca do cano logo depois do tiro
  if (t.coice > 0) {
    const f = Math.min(1, t.coice / 0.12);

    defesaBrilho(ctx, ponta.x + Math.cos(ang) * cel * 0.1, ponta.y + Math.sin(ang) * k * cel * 0.1, cel * (0.18 + 0.22 * f), "#ffe9a8", 0.9 * f);
  }
}
