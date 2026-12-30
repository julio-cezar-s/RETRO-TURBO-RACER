/* js/defesa/robos-desenho/chefe.js
   Desenho do chefe: mecha com seis patas, ombros com canhões e núcleo brilhante.
*/

// Chefe: mecha com seis patas, garras de aço, coroa de espinhos e linhas de energia na cor do chefe.
function defesaRoboChefe(ctx, r, c) {
  const { t, rad, frio, cor, olho, passo, trote, ex } = c;

  // chefe: mecha com seis patas, ombros com canhões e núcleo brilhante
  const quadril = -rad * 1.0 - trote;
  const pernas = (cp, lado2, esc) => {
    for (let i = 0; i < 3; i += 1) {
      const ph = passo * 0.7 + i * 2.1 + (lado2 > 0 ? 1.4 : 0);
      const hx = (i - 1) * rad * 0.75;

      defesaPerna(ctx, hx, quadril, hx + (i - 1) * rad * 0.35 * esc + Math.sin(ph) * rad * 0.35, -Math.max(0, Math.cos(ph)) * rad * 0.3, rad * 0.5 * esc, rad * 0.22, cp);
    }
  };

  pernas("#241540", -1, 1.1);
  defesaLinha(ctx, -rad * 0.2, quadril - rad * 1.55, rad * 1.1 * (ex ? 1 : 0.4), quadril - rad * 1.4, rad * 0.22, "#8e98b4");
  defesaOval(ctx, 0, quadril - rad * 0.55, rad * 1.0, rad * 0.95, cor, "#2a1450", 2.5);
  pernas("#3a2060", 1, 1.25);
  defesaOval(ctx, rad * 0.05 * ex, quadril - rad * 0.55, rad * 0.62, rad * 0.6, "#8a4ad0", "#2a1450", 2);
  defesaCirculo(ctx, rad * 0.05 * ex, quadril - rad * 0.55, rad * (0.3 + 0.05 * Math.sin(t * 6)), frio ? "#bff0ff" : "#ff5a7a");
  defesaLinha(ctx, rad * 0.2, quadril - rad * 1.2, rad * 1.25 * (ex ? 1 : 0.4), quadril - rad * 1.12, rad * 0.24, "#cfd8ee");
  // garras de aço nos braços, na frente do corpo
  for (const lado2 of [-1, 1]) {
    const ab = 0.5 + 0.5 * Math.sin(t * 2.4 + lado2 * 1.7 + r.fase);

    defesaPerna(ctx, rad * 0.45 * (ex ? 1 : 0.4), quadril - rad * 1.0, (ex ? 1.75 : 0.9) * rad, -rad * (0.7 + 0.1 * lado2), rad * 0.5 * lado2, rad * 0.22, lado2 < 0 ? "#241540" : "#3a2060", ab);
  }

  defesaCirculo(ctx, rad * 0.1 * ex, quadril - rad * 1.45, rad * 0.35, "#1a1030", "#4a2a80", 1.5);
  defesaOlho(ctx, rad * 0.16 * ex, quadril - rad * 1.45, rad * 0.12, olho);

  // coroa de espinhos na cor do chefe e linhas de energia pelo corpo
  for (let i = -2; i <= 2; i += 1) {
    const h = rad * (0.45 - Math.abs(i) * 0.08);

    ctx.fillStyle = cor;
    ctx.strokeStyle = "#1a1030";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rad * 0.1 * ex + i * rad * 0.16 - rad * 0.07, quadril - rad * 1.72);
    ctx.lineTo(rad * 0.1 * ex + i * rad * 0.16, quadril - rad * 1.72 - h);
    ctx.lineTo(rad * 0.1 * ex + i * rad * 0.16 + rad * 0.07, quadril - rad * 1.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.strokeStyle = defesaRgba(frio ? "#bff0ff" : cor, 0.5 + 0.3 * Math.sin(t * 4));
  ctx.lineWidth = Math.max(1, rad * 0.05);
  ctx.beginPath();
  ctx.arc(0, quadril - rad * 0.55, rad * 0.8, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
}
