/* js/defesa/robos-desenho/especiais.js
   Desenho dos robôs especiais: fantasma (manto sem pernas), divisor (duas metades) e filhote (cria do divisor).
*/

// Fantasma: espectro encapuzado, manto ondulando e olhos brilhando.
function defesaRoboFantasma(ctx, r, c) {
  const { t, rad, cor, olho, ex } = c;

  // espectro encapuzado: manto ondulando sem pernas e olhos brilhando
  const cy = -rad * 1.2 - Math.sin(t * 3 + r.fase) * rad * 0.1;

  ctx.fillStyle = defesaMisturar(cor, "#0b1020", 0.35);
  ctx.strokeStyle = cor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-rad * 0.55, cy + rad * 1.0);

  for (let i = 0; i <= 6; i += 1) {
    ctx.lineTo(-rad * 0.55 + (i / 6) * rad * 1.1, cy + rad * (0.95 + (i % 2 ? 0.28 : 0) + 0.08 * Math.sin(t * 8 + i)));
  }

  ctx.quadraticCurveTo(rad * 0.7, cy - rad * 0.2, rad * 0.05 * ex, cy - rad * 0.95);
  ctx.quadraticCurveTo(-rad * 0.7, cy - rad * 0.2, -rad * 0.55, cy + rad * 1.0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  defesaCirculo(ctx, rad * 0.05 * ex, cy - rad * 0.3, rad * 0.34, "#0b1020");
  defesaBrilho(ctx, rad * 0.05 * ex, cy - rad * 0.3, rad * 0.6, olho, 0.35);
  defesaCirculo(ctx, rad * (0.05 * ex - 0.12), cy - rad * 0.3, rad * 0.07, olho);
  defesaCirculo(ctx, rad * (0.05 * ex + 0.12), cy - rad * 0.3, rad * 0.07, olho);
}

// Divisor: duas metades coladas por uma fenda rosa que brilha, com quatro pés curtos.
function defesaRoboDivisor(ctx, r, c) {
  const { t, rad, cor, olho, passo, trote, ex } = c;

  // duas metades coladas por uma fenda rosa que brilha; quatro pés curtos
  const quadril = -rad * 0.55 - trote;
  const infla = 1 + 0.05 * Math.sin(t * 6 + r.fase);

  for (const lx of [-1, 1]) {
    const pe = Math.sin(passo + lx) * rad * 0.18;

    defesaPerna(ctx, lx * rad * 0.35, quadril, lx * rad * 0.4 + pe, 0, rad * 0.15, rad * 0.15, "#2a1a36");
  }

  defesaOval(ctx, -rad * 0.42, quadril - rad * 0.55, rad * 0.62 * infla, rad * 0.7 * infla, "#c24fa8", "#3a1030", 1.5);
  defesaOval(ctx, rad * 0.42, quadril - rad * 0.55, rad * 0.62 * infla, rad * 0.7 * infla, cor, "#3a1030", 1.5);
  defesaLinha(ctx, 0, quadril - rad * 1.2, 0, quadril - rad * 0.05, Math.max(1.5, rad * 0.07), "#fff0fb");
  defesaBrilho(ctx, 0, quadril - rad * 0.6, rad * 0.7, "#ff7ad9", 0.3 + 0.2 * Math.sin(t * 7));
  defesaOlho(ctx, rad * (0.5 * ex - 0.35 * (1 - ex)), quadril - rad * 0.7, rad * 0.14, olho);
  defesaOlho(ctx, rad * (0.8 * ex + 0.35 * (1 - ex)), quadril - rad * 0.7, rad * 0.14, olho);
}

// Filhote: cria miúda do divisor.
function defesaRoboFilhote(ctx, r, c) {
  const { rad, cor, olho, passo, trote, ex } = c;

  // cria miúda do divisor
  const quadril = -rad * 0.4 - trote;

  for (const lx of [-1, 1]) defesaPerna(ctx, lx * rad * 0.3, quadril, lx * rad * 0.3 + Math.sin(passo * 1.6 + lx) * rad * 0.3, 0, rad * 0.12, rad * 0.16, "#2a1a36");

  defesaOval(ctx, 0, quadril - rad * 0.55, rad * 0.8, rad * 0.75, cor, "#3a1030", 1.2);
  defesaOlho(ctx, rad * 0.3 * ex, quadril - rad * 0.65, rad * 0.2, olho);
}
