/* js/rua/desenho/corredor-pernas-tronco.js
   CORRE-CORRE: o corredor, parte 2. Pernas (calça, joelheira, tênis) e o moletom do tronco. Lê as variáveis da pose do
   objeto P (calculado em corredor-pose.js).
*/

// Pernas: calça com listra e joelheira, meia, tênis com cadarço e sola.
function ruaCorredorPernas(ctx, e, P) {
  const { u, s, noAr, h, OL, CONTORNO, bx, by, quadril } = P;

  // pernas: calça com listra e joelheira, meia, tênis com cadarço e sola
  for (const [dx, fase] of [[-0.16, 1], [0.16, -1]]) {
    const f = noAr ? (dx < 0 ? 0.9 : -0.5) : s * fase;           // -1 apoiada atrás ... 1 levantada
    const levanta = Math.max(0, f);
    const empurra = Math.max(0, -f);
    const hx = bx + dx * u;
    const hy = quadril.y;
    const joelhoX = hx + dx * u * (0.4 + levanta * 0.3);
    const joelhoY = hy + h * (0.24 - levanta * 0.12);
    const peX = hx + dx * u * (0.25 + levanta * 0.15);
    const peY = by - levanta * h * 0.26 - (noAr && dx < 0 ? h * 0.2 : 0);
    const pe = { x: peX, y: Math.min(by, peY) };
    const tx = pe.x;
    const ty = pe.y - u * 0.08;

    ruaMembro(ctx, hx, hy, joelhoX, joelhoY, tx, ty, u * 0.2 + OL * 2, CONTORNO);
    ruaMembro(ctx, hx, hy, joelhoX, joelhoY, tx, ty, u * 0.2, "#2a3358");
    ruaMembro(ctx, hx, hy, joelhoX, joelhoY, tx, ty, u * 0.1, "#46559a");
    ruaMembro(ctx, hx + dx * u * 0.08, hy, joelhoX + dx * u * 0.07, joelhoY, tx + dx * u * 0.05, ty, Math.max(1, u * 0.025), "#e8eefc");

    // joelheira
    ctx.fillStyle = "#1b2140";
    ctx.strokeStyle = CONTORNO;
    ctx.lineWidth = OL;
    ctx.beginPath();
    ctx.arc(joelhoX, joelhoY, u * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // meia branca com listra
    ruaMembro(ctx, tx, ty, tx, ty + u * 0.01, tx, ty + u * 0.05, u * 0.15, "#f2f4fa");

    // tênis: quando a perna empurra o chão a sola aparece, quando levanta a ponta desce
    ctx.save();
    ctx.translate(pe.x, pe.y);
    ctx.rotate(empurra * 0.5 * -Math.sign(dx) * 0.4 - levanta * 0.25);
    ruaRetangulo(ctx, -u * 0.17, -u * 0.12, u * 0.34, u * (0.15 + empurra * 0.04), u * 0.07);
    ctx.fillStyle = "#fbfbfd";
    ctx.fill();
    ctx.strokeStyle = CONTORNO;
    ctx.lineWidth = OL;
    ctx.stroke();
    ctx.fillStyle = "#e0245e";
    ruaRetangulo(ctx, -u * 0.17, -u * 0.12, u * 0.34, u * 0.06, u * 0.05);
    ctx.fill();
    ctx.strokeStyle = "#9aa3bd";
    ctx.lineWidth = Math.max(1, u * 0.02);

    for (const k of [-0.05, 0.02, 0.09]) {
      ctx.beginPath();
      ctx.moveTo(-u * 0.07, -u * 0.04 + k * u * 0.4);
      ctx.lineTo(u * 0.07, -u * 0.04 + k * u * 0.4);
      ctx.stroke();
    }

    ctx.fillStyle = "#14161d";
    ctx.fillRect(-u * 0.18, u * 0.02 + empurra * u * 0.02, u * 0.36, u * 0.045);
    ctx.fillStyle = "#e0245e";
    ctx.fillRect(-u * 0.18, u * 0.065 + empurra * u * 0.02, u * 0.36, u * 0.015);
    ctx.restore();
  }
}

// Moletom: tronco com contorno, brilho, dobras, barra elástica, zíper, costura e faixas refletivas.
function ruaCorredorTronco(ctx, e, P) {
  const { u, s, c, h, frente, OL, CONTORNO, bx, quadril, ombroY } = P;

  // moletom: tronco com contorno, brilho, dobras, barra elástica e zíper
  const topoY = ombroY - u * 0.02 * (frente * 4);
  const tronco = ctx.createLinearGradient(bx - u * 0.38, 0, bx + u * 0.38, 0);

  tronco.addColorStop(0, "#0b8895");
  tronco.addColorStop(0.3, "#38e6f5");
  tronco.addColorStop(0.7, "#27c5d6");
  tronco.addColorStop(1, "#0b8895");
  ctx.beginPath();
  ctx.moveTo(bx - u * 0.36 + s * u * 0.02, topoY);
  ctx.quadraticCurveTo(bx, topoY - u * 0.1, bx + u * 0.36 + s * u * 0.02, topoY);
  ctx.lineTo(bx + u * 0.3, quadril.y + u * 0.08);
  ctx.quadraticCurveTo(bx, quadril.y + u * 0.18 + c * u * 0.02, bx - u * 0.3, quadril.y + u * 0.08);
  ctx.closePath();
  ctx.fillStyle = tronco;
  ctx.fill();
  ctx.strokeStyle = CONTORNO;
  ctx.lineWidth = OL * 1.3;
  ctx.stroke();

  // barra elástica na cintura
  ctx.fillStyle = "#0a6f7b";
  ruaRetangulo(ctx, bx - u * 0.3, quadril.y + u * 0.01, u * 0.6, u * 0.1, u * 0.04);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,40,50,0.6)";
  ctx.lineWidth = Math.max(1, u * 0.02);

  for (let k = 1; k < 8; k += 1) {
    ctx.beginPath();
    ctx.moveTo(bx - u * 0.3 + k * u * 0.075, quadril.y + u * 0.02);
    ctx.lineTo(bx - u * 0.3 + k * u * 0.075, quadril.y + u * 0.1);
    ctx.stroke();
  }

  // costura central, dobras e faixas refletivas nas costas
  ctx.strokeStyle = "rgba(0,70,80,0.45)";
  ctx.lineWidth = Math.max(1, u * 0.03);
  ctx.beginPath();
  ctx.moveTo(bx + s * u * 0.04, topoY + h * 0.06);
  ctx.lineTo(bx + s * u * 0.03, quadril.y);
  ctx.moveTo(bx - u * 0.22, quadril.y - h * 0.1);
  ctx.quadraticCurveTo(bx, quadril.y - h * 0.04 + c * u * 0.03, bx + u * 0.22, quadril.y - h * 0.1);
  ctx.stroke();
  ctx.fillStyle = "rgba(235,255,255,0.85)";
  ctx.fillRect(bx - u * 0.33, topoY + h * 0.2, u * 0.66, u * 0.05);
  ctx.fillRect(bx - u * 0.32, topoY + h * 0.27, u * 0.64, u * 0.03);

  Object.assign(P, { topoY });
}
