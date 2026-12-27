/* js/rua/desenho/robo-corpo.js
   CORRE-CORRE: o robô do mal, parte 1: fumaça dos escapamentos, pernas hidráulicas e braços com canhão e garra.
   Lê as variáveis da pose do objeto P (calculado em robo.js).
*/

// Fumaça escura saindo dos escapamentos nas costas.
function ruaRoboFumaca(ctx, e, P) {
  const { u, bx, t, y0 } = P;

  // fumaça escura saindo dos escapamentos nas costas
  for (const dx of [-1, 1]) {
    for (let k = 0; k < 5; k += 1) {
      const idade = ((t * 0.9 + k / 5 + (dx > 0 ? 0.3 : 0)) % 1);
      const fx = bx + dx * u * (0.62 + idade * 0.35) + Math.sin(t * 3 + k) * u * 0.05;
      const fy = y0 - u * (2.2 + idade * 1.1);

      ctx.fillStyle = `rgba(30,30,38,${(0.5 * (1 - idade)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(fx, fy, u * (0.07 + idade * 0.2), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Pernas: coxa, pistão hidráulico, joelho, canela e pé com placas.
function ruaRoboPernas(ctx, e, P) {
  const { u, bx, passo, y0 } = P;

  // pernas: coxa, pistão hidráulico, joelho, canela e pé com placas
  for (const dx of [-1, 1]) {
    const lev = Math.max(0, passo * dx) * u * 0.18;
    const lx = bx + dx * u * 0.34;

    ruaPlaca(ctx, lx - u * 0.17, y0 - u * 1.05 - lev, u * 0.34, u * 0.5, u * 0.06, "#4b5064", "#1d1f29");
    ctx.fillStyle = "#b7bccd";
    ctx.fillRect(lx + dx * u * 0.2, y0 - u * 1.0 - lev, u * 0.05, u * 0.42);
    ctx.fillStyle = "#2a2d38";
    ctx.beginPath();
    ctx.arc(lx, y0 - u * 0.55 - lev, u * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff3b2f";
    ctx.beginPath();
    ctx.arc(lx, y0 - u * 0.55 - lev, u * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ruaPlaca(ctx, lx - u * 0.15, y0 - u * 0.5 - lev, u * 0.3, u * 0.4, u * 0.05, "#3c4052", "#17181f");
    ruaPlaca(ctx, lx - u * 0.26, y0 - u * 0.12 - lev, u * 0.52, u * 0.12, u * 0.04, "#555a6e", "#1a1c24");
    ctx.fillStyle = "#d9a300";
    ctx.fillRect(lx - u * 0.22, y0 - u * 0.07 - lev, u * 0.44, u * 0.03);
  }
}

// Braços: ombro redondo, cilindro hidráulico, braço, cotovelo, antebraço com canhão e garra.
function ruaRoboBracos(ctx, e, P) {
  const { R, u, bx, t, passo, y0 } = P;

  // braços: ombro redondo, cilindro hidráulico, braço, cotovelo, antebraço com canhão e garra
  for (const dx of [-1, 1]) {
    const sx = bx + dx * u * 0.72;
    const sy = y0 - u * 1.95;
    const balanco = passo * dx * u * 0.12;
    const cx = sx + dx * u * 0.16;
    const cy = sy + u * 0.55 + balanco;
    const mx = cx - dx * u * 0.05;
    const my = cy - u * 0.5;
    const abre = 0.5 + 0.5 * Math.sin(R.fase * 2 + dx);

    ctx.strokeStyle = "#2f3342";
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(3, u * 0.26);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.strokeStyle = "#5a6076";
    ctx.lineWidth = Math.max(1.5, u * 0.1);
    ctx.beginPath();
    ctx.moveTo(sx - dx * u * 0.03, sy);
    ctx.lineTo(cx - dx * u * 0.03, cy);
    ctx.stroke();
    ctx.strokeStyle = "#b7bccd";
    ctx.lineWidth = Math.max(1, u * 0.05);
    ctx.beginPath();
    ctx.moveTo(sx - dx * u * 0.25, sy + u * 0.1);
    ctx.lineTo(cx - dx * u * 0.22, cy - u * 0.2);
    ctx.stroke();

    // cotovelo e antebraço
    ctx.fillStyle = "#1d1f29";
    ctx.beginPath();
    ctx.arc(cx, cy, u * 0.19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff3b2f";
    ctx.beginPath();
    ctx.arc(cx, cy, u * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#383c4d";
    ctx.lineWidth = Math.max(3, u * 0.24);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(mx, my);
    ctx.stroke();
    ctx.fillStyle = "#d9a300";
    ctx.fillRect(mx - u * 0.12, my + u * 0.1, u * 0.24, u * 0.05);

    ruaGarra(ctx, mx, my - u * 0.04, u, dx, abre);

    // faíscas na garra de vez em quando
    if (Math.sin(t * 7 + dx * 2) > 0.8) {
      ctx.fillStyle = "#ffd36a";

      for (let k = 0; k < 4; k += 1) ctx.fillRect(mx + (ruaRuido(k + Math.floor(t * 14)) - 0.5) * u * 0.6, my - u * 0.3 - ruaRuido(k + 9) * u * 0.3, Math.max(1.5, u * 0.03), Math.max(1.5, u * 0.03));
    }

    // ombro: bola de aço com espinhos
    ruaPlaca(ctx, sx - u * 0.26, sy - u * 0.24, u * 0.52, u * 0.4, u * 0.14, "#5a6076", "#1d1f29");
    ctx.fillStyle = "#c9cde0";

    for (const k of [-0.13, 0.13]) {
      ctx.beginPath();
      ctx.moveTo(sx + k * u - u * 0.06, sy - u * 0.24);
      ctx.lineTo(sx + k * u + dx * u * 0.03, sy - u * 0.62);
      ctx.lineTo(sx + k * u + u * 0.06, sy - u * 0.24);
      ctx.closePath();
      ctx.fill();
    }

    ruaParafuso(ctx, sx - u * 0.12, sy - u * 0.05, u * 0.035);
    ruaParafuso(ctx, sx + u * 0.12, sy - u * 0.05, u * 0.035);
  }
}
