/* js/defesa/torres-desenho/enfeites.js
   Enfeites e estados por cima da torre: antena, faíscas, emblema do ramo, foco, dano, vida e EMP.
*/

// Antena piscando (nível 2+), faíscas douradas (nível 3) e emblema do ramo escolhido.
function defesaTorreEnfeites(ctx, t, c) {
  const { k, n, tempo, ouro, cel, cx, cy } = c;

  // antena com luz piscando (nível 2 em diante) e faíscas douradas em órbita (nível 3)
  if (n >= 2 && t.tipo !== "gelo" && t.tipo !== "tesla") {
    defesaLinha(ctx, cx - cel * 0.2, cy - cel * 0.02, cx - cel * 0.26, cy - cel * 0.34, Math.max(1, cel * 0.02), "#9fb4d8");
    defesaCirculo(ctx, cx - cel * 0.26, cy - cel * 0.34, cel * 0.028, Math.sin(tempo * 5) > 0 ? "#ff5470" : "#5a2030");
  }

  if (n >= 3) {
    for (let i = 0; i < 2; i += 1) {
      const a = tempo * 2.2 + i * Math.PI;

      defesaBrilho(ctx, cx + Math.cos(a) * cel * 0.3, cy - cel * 0.1 + Math.sin(a) * cel * 0.3 * k, cel * 0.07, ouro, 0.9);
    }
  }

  // ramo escolhido no nível 3: emblema flutuando sobre a torre (triângulo = ramo A, losango = ramo B)
  if (t.ramo) {
    const ey = cy - cel * 0.66 + Math.sin(tempo * 2.5) * cel * 0.02;
    const er = cel * 0.065;

    defesaBrilho(ctx, cx, ey, cel * 0.2, ouro, 0.45);
    ctx.fillStyle = ouro;
    ctx.strokeStyle = "#3a2a08";
    ctx.lineWidth = 1;
    ctx.beginPath();

    if (t.ramo === "a") {
      ctx.moveTo(cx, ey - er);
      ctx.lineTo(cx + er, ey + er * 0.8);
      ctx.lineTo(cx - er, ey + er * 0.8);
    } else {
      ctx.moveTo(cx, ey - er);
      ctx.lineTo(cx + er * 0.8, ey);
      ctx.lineTo(cx, ey + er);
      ctx.lineTo(cx - er * 0.8, ey);
    }

    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

// Foco, clarão de dano, barra de integridade, fumaça/fogo e pulso EMP.
function defesaTorreEstados(ctx, t, c) {
  const { tempo, alturaPedestal, x, y, cel, cx, cy } = c;

  if (t.foco) {
    // mira vermelha no chão em volta da torre: está priorizando os robôs grandes
    ctx.strokeStyle = "rgba(255,70,90,0.9)";
    ctx.lineWidth = Math.max(1.5, cel * 0.04);
    ctx.setLineDash([cel * 0.1, cel * 0.08]);
    defesaElipseNoChao(ctx, x, y, cel * 0.46);
    ctx.stroke();
    ctx.setLineDash([]);
    defesaCirculo(ctx, x + cel * 0.3, y - alturaPedestal - cel * 0.3, cel * 0.06, "#ff465a");
  }

  // ataque de robô grande: clarão, barra de integridade, fumaça e fogo quando está quase caindo
  if (t.flashDano > 0) defesaBrilho(ctx, x, y - cel * 0.4, cel * 0.6, "#ff4d6d", 0.55 * (t.flashDano / 0.2));

  if (t.vida < t.vidaMax) {
    const frac = Math.max(0, t.vida / t.vidaMax);
    const larg = cel * 0.62;
    const by = cy - cel * 0.92;

    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(cx - larg / 2 - 1, by - 1, larg + 2, 6);
    ctx.fillStyle = frac > 0.5 ? "#7dffb0" : frac > 0.25 ? "#ffd23f" : "#ff5470";
    ctx.fillRect(cx - larg / 2, by, larg * frac, 4);

    if (frac < 0.5) {
      for (let i = 0; i < 2; i += 1) {
        const f = (tempo * 1.2 + i * 0.5) % 1;

        ctx.fillStyle = `rgba(55,55,65,${0.5 * (1 - f)})`;
        ctx.beginPath();
        ctx.arc(cx + Math.sin(tempo * 4 + i) * cel * 0.06, cy - cel * (0.1 + f * 0.5), cel * (0.05 + f * 0.1), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (frac < 0.25 && Math.sin(tempo * 20) > 0) defesaBrilho(ctx, cx + cel * 0.08, cy - cel * 0.05, cel * 0.2, "#ff9a3a", 0.8);
  }

  // desligada por pulso EMP: faíscas azuis e um "X" apagado
  if (t.desligada > 0) {
    defesaBrilho(ctx, x, y - cel * 0.4, cel * 0.5, "#8fd9ff", 0.3 + 0.2 * Math.sin(tempo * 30));
    ctx.strokeStyle = "rgba(190,230,255,0.9)";
    ctx.lineWidth = Math.max(1, cel * 0.02);

    for (let i = 0; i < 3; i += 1) {
      const a = Math.random() * Math.PI * 2;

      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * cel * 0.1, y - cel * 0.4 + Math.sin(a) * cel * 0.1);
      ctx.lineTo(x + Math.cos(a + 0.4) * cel * 0.3, y - cel * 0.4 + Math.sin(a + 0.4) * cel * 0.3);
      ctx.stroke();
    }
  }

}
