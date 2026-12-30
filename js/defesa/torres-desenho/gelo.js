/* js/defesa/torres-desenho/gelo.js
   Torre de gelo: cristal flutuante com estilhaços em órbita.
*/

// Cristal de gelo flutuando sobre o pedestal, com estilhaços girando em volta.
function defesaTorreGelo(ctx, t, c) {
  const { k, n, tempo, cor, cel, cx, cy } = c;

  // cristal de gelo flutuando sobre o pedestal, com estilhaços girando em volta
  const alt = cel * (0.3 + 0.05 * n);
  const largura = alt * 0.55;
  const flutua = Math.sin(tempo * 2.2) * cel * 0.02;
  const topoY = cy - alt * 1.1 + flutua;
  const baseY = cy + alt * 0.1 + flutua;
  const cacos = n === 1 ? 0 : n === 2 ? 3 : 5;

  const orbita = (frente) => {
    for (let i = 0; i < cacos; i += 1) {
      const a = tempo * (n >= 3 ? 1.6 : 0.8) + (i / cacos) * Math.PI * 2;

      if ((Math.sin(a) >= 0) !== frente) continue;

      defesaCirculo(ctx, cx + Math.cos(a) * cel * 0.3, cy - alt * 0.4 + Math.sin(a) * cel * 0.3 * k + flutua, cel * 0.05, n >= 3 ? "#ffffff" : cor);
    }
  };

  defesaBrilho(ctx, cx, cy - alt * 0.5, cel * (0.45 + 0.05 * n), "#8fd9ff", 0.35);
  orbita(false);

  const g = ctx.createLinearGradient(cx - largura, 0, cx + largura, 0);

  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.5, "#bfeeff");
  g.addColorStop(1, "#5aa8d6");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx, topoY);
  ctx.lineTo(cx + largura, (topoY + baseY) / 2);
  ctx.lineTo(cx, baseY);
  ctx.lineTo(cx - largura, (topoY + baseY) / 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = cor;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.beginPath();
  ctx.moveTo(cx, topoY);
  ctx.lineTo(cx, baseY);
  ctx.moveTo(cx - largura, (topoY + baseY) / 2);
  ctx.lineTo(cx + largura, (topoY + baseY) / 2);
  ctx.stroke();
  orbita(true);
}
