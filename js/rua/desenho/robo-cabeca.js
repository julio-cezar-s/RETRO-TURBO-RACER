/* js/rua/desenho/robo-cabeca.js
   CORRE-CORRE: o robô do mal, parte 3: cabeça com chifres, antena, sensores, visor de olhos vermelhos e mandíbula.
   Lê as variáveis da pose do objeto P (calculado em robo.js).
*/

// Cabeça: caixa chanfrada de aço, inclinada para o lado do jogador.
function ruaRoboCabeca(ctx, e, P) {
  const { u, bx, t, y0, olhar } = P;

  // cabeça: caixa chanfrada de aço, inclinada para o lado do jogador
  ctx.save();
  ctx.translate(bx, y0 - u * 2.35);
  ctx.rotate(olhar * 0.14 + Math.sin(t * 2) * 0.02);

  const hw = u * 0.4;
  const hh = u * 0.32;
  const cab = ctx.createLinearGradient(-hw, 0, hw, 0);

  cab.addColorStop(0, "#1b1d26");
  cab.addColorStop(0.35, "#6a7088");
  cab.addColorStop(1, "#1b1d26");
  ctx.fillStyle = cab;
  ctx.beginPath();
  ctx.moveTo(-hw + u * 0.1, -hh);
  ctx.lineTo(hw - u * 0.1, -hh);
  ctx.lineTo(hw, -hh + u * 0.1);
  ctx.lineTo(hw, hh - u * 0.06);
  ctx.lineTo(hw - u * 0.1, hh);
  ctx.lineTo(-hw + u * 0.1, hh);
  ctx.lineTo(-hw, hh - u * 0.06);
  ctx.lineTo(-hw, -hh + u * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#07080c";
  ctx.lineWidth = Math.max(1.5, u * 0.04);
  ctx.stroke();

  Object.assign(P, { hw, hh });
}

// Chifres e antena com parabólica.
function ruaRoboChifres(ctx, e, P) {
  const { u, t, hw, hh } = P;

  // chifres e antena com parabólica
  ctx.fillStyle = "#c9cde0";

  for (const dx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dx * hw * 0.7, -hh);
    ctx.lineTo(dx * hw * 0.95, -hh - u * 0.3);
    ctx.lineTo(dx * hw * 0.45, -hh);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = "#7a8098";
  ctx.lineWidth = Math.max(1.5, u * 0.04);
  ctx.beginPath();
  ctx.moveTo(0, -hh);
  ctx.lineTo(u * 0.05, -hh - u * 0.38);
  ctx.stroke();
  ctx.fillStyle = "#555a6e";
  ctx.beginPath();
  ctx.ellipse(u * 0.05, -hh - u * 0.4, u * 0.13, u * 0.05, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = Math.sin(t * 12) > 0 ? "#ff2a2a" : "#6a1010";
  ctx.beginPath();
  ctx.arc(u * 0.05, -hh - u * 0.46, u * 0.04, 0, Math.PI * 2);
  ctx.fill();
}

// Sensores laterais, visor com os olhos e a linha de varredura, rachaduras e mandíbula com dentes.
function ruaRoboRosto(ctx, e, P) {
  const { u, t, olhar, hw, hh } = P;

  // sensores laterais
  for (const dx of [-1, 1]) {
    ctx.fillStyle = "#2a2d38";
    ctx.fillRect(dx * hw - (dx > 0 ? 0 : u * 0.1), -u * 0.05, u * 0.1, u * 0.2);
    ctx.fillStyle = "#ff8a3a";
    ctx.fillRect(dx * hw - (dx > 0 ? 0 : u * 0.1) + u * 0.03, u * 0.0, u * 0.04, u * 0.1);
  }

  // visor escuro com os olhos e uma linha de varredura que vai e volta
  ctx.fillStyle = "#06070a";
  ruaRetangulo(ctx, -hw + u * 0.08, -u * 0.17, hw * 2 - u * 0.16, u * 0.22, u * 0.05);
  ctx.fill();
  ctx.fillStyle = "#ff2a2a";

  for (const dx of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dx * u * 0.17, -u * 0.06, u * 0.1, u * 0.055, dx * -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#fff3f0";

  for (const dx of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(dx * u * 0.17 + olhar * u * 0.03, -u * 0.06, u * 0.028, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "rgba(255,120,100,0.8)";
  ctx.fillRect(-hw + u * 0.1 + (Math.sin(t * 3) * 0.5 + 0.5) * (hw * 2 - u * 0.3), -u * 0.15, u * 0.025, u * 0.18);

  // rachaduras brilhantes e a mandíbula com dentes
  ctx.strokeStyle = "rgba(255,70,50,0.8)";
  ctx.lineWidth = Math.max(1, u * 0.025);
  ctx.beginPath();
  ctx.moveTo(-hw * 0.7, -hh + u * 0.03);
  ctx.lineTo(-hw * 0.55, -hh + u * 0.14);
  ctx.lineTo(-hw * 0.62, -hh + u * 0.2);
  ctx.stroke();

  const aberta = u * (0.02 + 0.02 * Math.sin(t * 6));

  ctx.fillStyle = "#0a0b10";
  ctx.fillRect(-hw * 0.7, u * 0.1, hw * 1.4, u * 0.14 + aberta);
  ctx.fillStyle = "#e3e6f2";

  for (let k = 0; k < 7; k += 1) {
    const x = -hw * 0.66 + k * (hw * 1.32 / 6);

    ctx.beginPath();
    ctx.moveTo(x - u * 0.035, u * 0.1);
    ctx.lineTo(x, u * 0.2 + aberta * 0.5);
    ctx.lineTo(x + u * 0.035, u * 0.1);
    ctx.closePath();
    ctx.fill();
  }

  ruaBrilho(0, -u * 0.06, u * 1.4, "255,40,40");
  ctx.restore();
}
