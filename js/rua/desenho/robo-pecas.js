/* js/rua/desenho/robo-pecas.js
   CORRE-CORRE: peças pequenas do robô do mal que persegue: placa de aço, parafuso e garra. As funções do corpo
   (robo-corpo.js, robo-tronco.js, robo-cabeca.js) usam essas peças.
*/

// Placa de aço com degradê, borda clara no alto e sombra embaixo.
function ruaPlaca(ctx, x, y, w, h, r, cor1, cor2) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);

  g.addColorStop(0, cor1);
  g.addColorStop(1, cor2);
  ctx.fillStyle = g;
  ruaRetangulo(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = "#07080c";
  ctx.lineWidth = Math.max(1, h * 0.03);
  ctx.stroke();
}

// Parafuso com brilho, usado nas placas do robô.
function ruaParafuso(ctx, x, y, r) {
  ctx.fillStyle = "#8b90a3";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2a2d38";
  ctx.fillRect(x - r * 0.7, y - r * 0.12, r * 1.4, r * 0.24);
}

// Garra com três dedos de dois gomos cada, que abrem e fecham
function ruaGarra(ctx, x, y, u, lado, abre) {
  ctx.strokeStyle = "#d4d8e6";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const k of [-1, 0, 1]) {
    const a1 = k * (0.35 + abre * 0.4) - Math.PI / 2;
    const a2 = a1 + k * 0.5 - lado * 0.2 - 0.35 * (1 - abre);
    const x1 = x + Math.cos(a1) * u * 0.26;
    const y1 = y + Math.sin(a1) * u * 0.26;
    const x2 = x1 + Math.cos(a2) * u * 0.22;
    const y2 = y1 + Math.sin(a2) * u * 0.22;

    ctx.lineWidth = Math.max(2, u * 0.1);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.lineWidth = Math.max(1.5, u * 0.07);
    ctx.strokeStyle = "#ff5a4a";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = "#d4d8e6";
  }

  ctx.fillStyle = "#3a3e4d";
  ctx.beginPath();
  ctx.arc(x, y, u * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#07080c";
  ctx.lineWidth = Math.max(1, u * 0.03);
  ctx.stroke();
}
