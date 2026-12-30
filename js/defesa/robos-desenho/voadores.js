/* js/defesa/robos-desenho/voadores.js
   Desenho dos robôs que voam: o batedor (drone) e o zangão (voador blindado). Recebem o contexto comum c montado em desenhar.js.
*/

// Batedor: drone com corpo redondo, dois rotores girando, pinças recolhidas e antena com luz.
function defesaRoboBatedor(ctx, r, c) {
  const { t, rad, cor, olho, altura, ex } = c;

  // drone: corpo redondo flutuando, dois rotores girando nos lados
  const cy = -altura - rad * 0.6;

  for (const lx of [-1, 1]) {
    const px = lx * rad * 0.95;
    const py = cy - rad * 0.2;
    const giro = Math.sin(t * 40 + lx) * 0.5 + 0.5;

    defesaLinha(ctx, 0, cy, px, py, rad * 0.14, "#2a3350");
    ctx.fillStyle = "rgba(190,215,255,0.25)";
    ctx.beginPath();
    ctx.ellipse(px, py - rad * 0.05, rad * 0.62, rad * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(235,244,255,${0.55 + giro * 0.4})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px - rad * 0.55 * (0.4 + giro * 0.6), py - rad * 0.05);
    ctx.lineTo(px + rad * 0.55 * (0.4 + giro * 0.6), py - rad * 0.05);
    ctx.stroke();
  }

  // pinças recolhidas embaixo, como o trem de pouso de um drone
  for (const lx of [-1, 1]) {
    defesaPerna(ctx, lx * rad * 0.3, cy + rad * 0.45, lx * rad * 0.55, cy + rad * 1.05 + Math.sin(t * 4 + lx) * rad * 0.06, rad * 0.14 * lx, rad * 0.1, "#1f2740", 0.25 + 0.2 * Math.sin(t * 5 + lx));
  }

  defesaCirculo(ctx, 0, cy, rad * 0.64, cor, "#14301f", 1.5);
  defesaOlho(ctx, rad * 0.3 * ex, cy - rad * 0.02, rad * 0.22, olho);

  // antena com luz piscando e um facho de busca para o chão
  defesaLinha(ctx, -rad * 0.2, cy - rad * 0.6, -rad * 0.45, cy - rad * 1.1, Math.max(1, rad * 0.06), "#9fb4d8");
  defesaCirculo(ctx, -rad * 0.45, cy - rad * 1.1, rad * 0.09, Math.sin(t * 9 + r.fase) > 0 ? "#ff5470" : "#5a2030");
  ctx.fillStyle = "rgba(255,255,200,0.1)";
  ctx.beginPath();
  ctx.moveTo(rad * 0.2, cy + rad * 0.5);
  ctx.lineTo(rad * 0.9, -altura * 0.1);
  ctx.lineTo(-rad * 0.3, -altura * 0.1);
  ctx.closePath();
  ctx.fill();
}

// Zangão: voador blindado com asas batendo, corpo em gota e ferrão brilhante.
function defesaRoboZangao(ctx, r, c) {
  const { t, rad, cor, olho, altura, ex } = c;

  // voador blindado: asas batendo, corpo em gota e ferrão
  const cy = -altura - rad * 0.55;
  const bate = Math.sin(t * 22 + r.fase);

  ctx.fillStyle = "rgba(190,220,255,0.45)";
  for (const [dx, esc] of [[-0.25, 0.8], [0.1, 1]]) {
    ctx.beginPath();
    ctx.ellipse(dx * rad, cy - rad * (0.55 + 0.15 * bate), rad * 0.9 * esc, rad * (0.22 + 0.2 * Math.abs(bate)), -0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  defesaLinha(ctx, -rad * 0.9, cy + rad * 0.05, -rad * 1.35, cy + rad * 0.25, rad * 0.16, "#2a3350");
  for (const lx of [-0.5, 0, 0.5]) {
    defesaPerna(ctx, lx * rad, cy + rad * 0.35, lx * rad * 1.2 + rad * 0.15, cy + rad * 1.0 + Math.sin(t * 6 + lx * 4) * rad * 0.07, rad * 0.1, rad * 0.09, "#3a2410", 0.3);
  }

  defesaOval(ctx, 0, cy, rad * 1.0, rad * 0.6, cor, "#3a2410", 1.5);
  defesaCirculo(ctx, rad * 0.55 * (ex ? 1 : 0.2), cy - rad * 0.05, rad * 0.3, "#2a3350");
  defesaOlho(ctx, rad * 0.62 * ex, cy - rad * 0.05, rad * 0.16, olho);

  // listras de alerta no abdômen e ponta do ferrão brilhando
  ctx.strokeStyle = "rgba(60,30,8,0.75)";
  ctx.lineWidth = Math.max(1.5, rad * 0.13);

  for (const dx of [-0.55, -0.15]) {
    ctx.beginPath();
    ctx.ellipse(dx * rad, cy, rad * 0.14, rad * 0.5, 0, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  }

  defesaBrilho(ctx, -rad * 1.38, cy + rad * 0.26, rad * 0.3, "#ff5470", 0.5 + 0.3 * Math.sin(t * 8));
}
