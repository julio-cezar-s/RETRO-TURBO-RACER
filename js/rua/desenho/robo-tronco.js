/* js/rua/desenho/robo-tronco.js
   CORRE-CORRE: o robô do mal, parte 2: tronco de aço com listras de perigo, grade, núcleo de energia, costuras e pescoço.
   Lê as variáveis da pose do objeto P (calculado em robo.js).
*/

// Tronco: placa principal, listras de perigo na barriga e grade de ventilação com brilho vermelho.
function ruaRoboTronco(ctx, e, P) {
  const { u, bx, y0, pulso } = P;

  // tronco: placa principal, divisões, parafusos, riscos e amassados
  ruaPlaca(ctx, bx - u * 0.62, y0 - u * 2.0, u * 1.24, u * 1.05, u * 0.12, "#5d6379", "#1b1d26");
  ruaPlaca(ctx, bx - u * 0.5, y0 - u * 1.12, u * 1.0, u * 0.28, u * 0.06, "#40445a", "#14151c");

  // listras de perigo na barriga
  ctx.save();
  ctx.beginPath();
  ctx.rect(bx - u * 0.5, y0 - u * 1.12, u * 1.0, u * 0.28);
  ctx.clip();
  ctx.fillStyle = "#d9a300";

  for (let k = -2; k < 9; k += 1) {
    const x0 = bx - u * 0.5 + k * u * 0.2;

    ctx.beginPath();
    ctx.moveTo(x0, y0 - u * 0.84);
    ctx.lineTo(x0 + u * 0.1, y0 - u * 0.84);
    ctx.lineTo(x0 + u * 0.2, y0 - u * 1.12);
    ctx.lineTo(x0 + u * 0.1, y0 - u * 1.12);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  // grade de ventilação com brilho vermelho dentro
  ctx.fillStyle = "#0a0b10";
  ruaRetangulo(ctx, bx - u * 0.42, y0 - u * 1.92, u * 0.84, u * 0.26, u * 0.04);
  ctx.fill();

  for (let k = 0; k < 6; k += 1) {
    ctx.fillStyle = `rgba(255,${60 + k * 8},40,${(0.35 + 0.35 * pulso).toFixed(3)})`;
    ctx.fillRect(bx - u * 0.38, y0 - u * 1.9 + k * u * 0.04, u * 0.76, u * 0.022);
  }
}

// Núcleo de energia: aro com gomos que giram e luz no meio.
function ruaRoboNucleo(ctx, e, P) {
  const { u, bx, t, y0, pulso } = P;

  // núcleo de energia: aro com gomos que giram e luz no meio
  const nx = bx;
  const ny = y0 - u * 1.4;

  ctx.fillStyle = "#0a0b10";
  ctx.beginPath();
  ctx.arc(nx, ny, u * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ff4a3a";
  ctx.lineWidth = Math.max(2, u * 0.06);

  for (let k = 0; k < 6; k += 1) {
    const a = t * 2.2 + k * (Math.PI / 3);

    ctx.beginPath();
    ctx.arc(nx, ny, u * 0.21, a, a + 0.62);
    ctx.stroke();
  }

  ctx.fillStyle = `rgb(255,${Math.round(70 + 70 * pulso)},60)`;
  ctx.beginPath();
  ctx.arc(nx, ny, u * (0.11 + 0.03 * pulso), 0, Math.PI * 2);
  ctx.fill();
  ruaBrilho(nx, ny, u * (1.1 + 0.4 * pulso), "255,50,50");
}

// Costuras, parafusos e arranhões brilhantes do peito.
function ruaRoboCosturas(ctx, e, P) {
  const { u, bx, y0 } = P;

  // costuras, parafusos e arranhões brilhantes
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.lineWidth = Math.max(1, u * 0.03);
  ctx.beginPath();
  ctx.moveTo(bx - u * 0.3, y0 - u * 1.66);
  ctx.lineTo(bx - u * 0.3, y0 - u * 1.15);
  ctx.moveTo(bx + u * 0.3, y0 - u * 1.66);
  ctx.lineTo(bx + u * 0.3, y0 - u * 1.15);
  ctx.stroke();

  for (const [px, py] of [[-0.55, -1.94], [0.55, -1.94], [-0.55, -1.0], [0.55, -1.0]]) ruaParafuso(ctx, bx + px * u, y0 + py * u, u * 0.04);

  ctx.strokeStyle = "rgba(220,225,240,0.35)";
  ctx.lineWidth = Math.max(1, u * 0.02);

  for (let k = 0; k < 5; k += 1) {
    const sx = bx - u * 0.55 + ruaRuido(k + 21) * u * 1.1;
    const sy = y0 - u * (1.9 - ruaRuido(k + 33) * 0.7);

    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + u * 0.12, sy + u * 0.08);
    ctx.stroke();
  }
}

// Pescoço com cabos.
function ruaRoboPescoco(ctx, e, P) {
  const { u, bx, y0 } = P;

  // pescoço com cabos
  ctx.fillStyle = "#15161d";
  ctx.fillRect(bx - u * 0.17, y0 - u * 2.12, u * 0.34, u * 0.16);
  ctx.strokeStyle = "#ff4a3a";
  ctx.lineWidth = Math.max(1, u * 0.025);

  for (const k of [-0.1, 0, 0.1]) {
    ctx.beginPath();
    ctx.moveTo(bx + k * u, y0 - u * 2.1);
    ctx.lineTo(bx + k * u * 1.4, y0 - u * 1.96);
    ctx.stroke();
  }
}
