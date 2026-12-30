/* js/defesa/robos-desenho/andadores.js
   Desenho dos robôs que andam: soldado (bípede), tanque (aranha pesada) e os de apoio (escudeiro e curandeiro).
*/

// Soldado: bípede com pernas alternando, tronco, cabeça com visor e braço armado.
function defesaRoboSoldado(ctx, r, c) {
  const { rad, cor, olho, passo, trote, ex } = c;

  // bípede: pernas alternando, tronco, cabeça com visor e braço armado
  const s = Math.sin(passo);
  const quadril = -rad * 0.95 - trote;

  for (const [fase, cp] of [[-1, "#1f2740"], [1, "#2a3350"]]) {
    const levanta = Math.max(0, Math.cos(passo * fase)) * rad * 0.3;

    defesaPerna(ctx, fase * rad * 0.05, quadril, s * fase * rad * 0.7, -levanta, rad * 0.28, rad * 0.2, cp);
  }

  defesaLinha(ctx, rad * 0.15, quadril - rad * 0.45, rad * 0.95 * (ex ? 1 : 0.4), quadril - rad * 0.2, rad * 0.16, "#3a4566");
  defesaLinha(ctx, rad * 0.5 * (ex ? 1 : 0.4), quadril - rad * 0.22, rad * 1.1 * (ex ? 1 : 0.4), quadril - rad * 0.2, rad * 0.1, "#cfd8ee");
  defesaOval(ctx, 0, quadril - rad * 0.55, rad * 0.6, rad * 0.7, cor, "#4a2a0c", 1.5);
  defesaOval(ctx, rad * 0.05 * ex, quadril - rad * 0.5, rad * 0.32, rad * 0.4, "#c97a2e");
  defesaCirculo(ctx, rad * 0.1 * ex, quadril - rad * 1.45, rad * 0.4, "#6b7388", "#2a3350", 1.5);
  defesaOlho(ctx, rad * 0.3 * ex, quadril - rad * 1.45, rad * 0.17, olho);

  // crista do capacete, mochila e ombreira
  defesaLinha(ctx, rad * 0.05 * ex, quadril - rad * 1.8, -rad * 0.2, quadril - rad * 1.65, rad * 0.1, "#ff5470");
  defesaOval(ctx, -rad * 0.5, quadril - rad * 0.65, rad * 0.2, rad * 0.4, "#4a5575", "#1f2740", 1);
  defesaOval(ctx, rad * 0.25 * ex, quadril - rad * 0.95, rad * 0.22, rad * 0.16, "#c97a2e", "#4a2a0c", 1);
}

// Tanque: aranha pesada com oito pernas, corpo oval, torre e duas garras grandes.
function defesaRoboTanque(ctx, r, c) {
  const { t, rad, cor, olho, passo, lado, trote, ex } = c;

  // aranha pesada: quatro pernas de cada lado, corpo oval e torre
  const quadril = -rad * 0.85 - trote;
  const pernas = (cp, lado2, esc) => {
    for (let i = 0; i < 4; i += 1) {
      const fase = Math.sin(passo * 0.9 + i * 1.6 + (lado2 > 0 ? 1.2 : 0));
      const hx = (i - 1.5) * rad * 0.5;
      const levanta = Math.max(0, Math.cos(passo * 0.9 + i * 1.6 + (lado2 > 0 ? 1.2 : 0))) * rad * 0.22;

      defesaPerna(ctx, hx, quadril, hx + (i - 1.5) * rad * 0.3 * esc + fase * rad * 0.28, -levanta, rad * 0.4 * esc, rad * 0.15, cp);
    }
  };

  pernas("#2e0e16", -1, 1.1);                            // pernas do lado de lá
  defesaOval(ctx, 0, quadril - rad * 0.1, rad * 1.05, rad * 0.62, cor, "#4a1520", 2);
  pernas("#4a1520", 1, 1.25);                            // pernas do lado de cá, na frente do corpo

  // duas garras grandes na frente, abrindo e fechando como as de um caranguejo
  for (const [lado2, dyp] of [[-1, -0.2], [1, 0.05]]) {
    const ab = 0.55 + 0.45 * Math.sin(t * 3.2 + lado2 * 1.4 + r.fase);
    const gx = (ex ? 1.55 : 0.5) * rad;

    defesaPerna(ctx, rad * 0.75 * (ex ? 1 : 0.5), quadril - rad * (0.25 - dyp), gx, -rad * (0.55 - dyp * 0.6) - Math.abs(Math.sin(passo)) * rad * 0.08, rad * 0.35 * lado2, rad * 0.17, lado2 < 0 ? "#2e0e16" : "#5a1a28", ab);
  }
  defesaOval(ctx, -rad * 0.1, quadril - rad * 0.62, rad * 0.45, rad * 0.32, "#7a2335", "#2a0c14", 1.5);
  defesaLinha(ctx, rad * 0.1, quadril - rad * 0.65, rad * 1.0 * (ex ? 1 : 0.4), quadril - rad * 0.58, rad * 0.16, "#cfd8ee");
  defesaOlho(ctx, rad * 0.62 * ex, quadril - rad * 0.2, rad * 0.14, olho);

  // placas laterais, rebites e fumaça do escapamento
  defesaOval(ctx, 0, quadril - rad * 0.02, rad * 0.78, rad * 0.14, "#7a2335", "#2a0c14", 1);

  for (let i = -2; i <= 2; i += 1) defesaCirculo(ctx, i * rad * 0.33, quadril - rad * 0.02, rad * 0.04, "#cfd8ee");

  for (let i = 0; i < 2; i += 1) {
    const f = (t * 1.1 + i * 0.5 + r.fase) % 1;

    ctx.fillStyle = `rgba(70,70,80,${0.4 * (1 - f)})`;
    ctx.beginPath();
    ctx.arc(-rad * 1.1 - f * rad * 0.4, quadril - rad * (0.5 + f * 0.8), rad * (0.1 + f * 0.2), 0, Math.PI * 2);
    ctx.fill();
  }
}

// Escudeiro (painel de energia) e curandeiro (cruz e mochila com antena).
function defesaRoboApoio(ctx, r, c) {
  const { t, rad, frio, cor, olho, passo, trote, ex } = c;

  // bípedes de apoio: o escudeiro leva um painel de energia, o curandeiro uma cruz e uma mochila com antena
  const s = Math.sin(passo);
  const quadril = -rad * 0.95 - trote;
  const medico = r.tipo === "curandeiro";

  for (const [fase, cp] of [[-1, "#1f2740"], [1, "#2a3350"]]) {
    const levanta = Math.max(0, Math.cos(passo * fase)) * rad * 0.28;

    defesaPerna(ctx, fase * rad * 0.05, quadril, s * fase * rad * 0.65, -levanta, rad * 0.28, rad * 0.19, cp);
  }

  if (medico) {
    defesaLinha(ctx, -rad * 0.35, quadril - rad * 0.7, -rad * 0.6, quadril - rad * 1.5, Math.max(1, rad * 0.06), "#9fb4d8");
    defesaCirculo(ctx, -rad * 0.6, quadril - rad * 1.5, rad * 0.09, Math.sin(t * 6) > 0 ? "#7dffb0" : "#1f5a40");
  }

  defesaOval(ctx, 0, quadril - rad * 0.55, rad * 0.58, rad * 0.68, medico ? "#e9fff6" : cor, medico ? "#1f5a40" : "#14305a", 1.5);

  if (medico) {
    defesaLinha(ctx, 0, quadril - rad * 0.8, 0, quadril - rad * 0.3, rad * 0.14, "#2fcf8a");
    defesaLinha(ctx, -rad * 0.25, quadril - rad * 0.55, rad * 0.25, quadril - rad * 0.55, rad * 0.14, "#2fcf8a");
  }

  defesaCirculo(ctx, rad * 0.1 * ex, quadril - rad * 1.45, rad * 0.38, medico ? "#f4fffb" : "#6b7388", medico ? "#2fcf8a" : "#14305a", 1.5);
  defesaOlho(ctx, rad * 0.28 * ex, quadril - rad * 1.45, rad * 0.16, medico ? (frio ? "#bff0ff" : "#2fcf8a") : olho);

  if (!medico) {
    // painel de energia: fica opaco com o escudo cheio e some conforme ele acaba
    const forca = r.escudoMax ? Math.max(0, r.escudo / r.escudoMax) : 0;
    const px = rad * 0.95 * ex;

    defesaBrilho(ctx, px, quadril - rad * 0.75, rad * 1.1, r.flashEscudo > 0 ? "#ffffff" : "#5aa9ff", 0.15 + 0.35 * forca);
    ctx.fillStyle = `rgba(110,185,255,${0.15 + 0.5 * forca})`;
    ctx.strokeStyle = r.flashEscudo > 0 ? "#ffffff" : `rgba(190,225,255,${0.4 + 0.5 * forca})`;
    ctx.lineWidth = Math.max(1.5, rad * 0.08);
    ctx.beginPath();
    ctx.ellipse(px, quadril - rad * 0.75, rad * 0.3, rad * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.25 * forca})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, quadril - rad * 1.6);
    ctx.lineTo(px, quadril - rad * 0.1);
    ctx.stroke();
  }
}
