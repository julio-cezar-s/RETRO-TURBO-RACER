/* js/rua/desenho/corredor-mochila-bracos.js
   CORRE-CORRE: o corredor, parte 3. Mochila, capuz e braços (que balançam ao correr). Lê as variáveis da pose do objeto P.
*/

// Mochila por cima das costas: bolso, zíper, fivela, faixa refletiva e alças nos ombros.
function ruaCorredorMochila(ctx, e, P) {
  const { u, ph, noAr, h, subida, OL, CONTORNO, bx, ombroY, topoY } = P;

  // mochila por cima das costas: bolso, zíper, fivela e faixa refletiva
  const atraso = noAr ? subida * u * 0.05 : Math.sin(ph - 0.9) * u * 0.035;
  const mt = ombroY + u * 0.14 - atraso;
  const mochila = ctx.createLinearGradient(bx - u * 0.27, 0, bx + u * 0.27, 0);

  mochila.addColorStop(0, "#d86400");
  mochila.addColorStop(0.35, "#ffa23c");
  mochila.addColorStop(1, "#c95a00");
  ctx.fillStyle = mochila;
  ruaRetangulo(ctx, bx - u * 0.27, mt, u * 0.54, h * 0.3, u * 0.1);
  ctx.fill();
  ctx.strokeStyle = CONTORNO;
  ctx.lineWidth = OL * 1.2;
  ctx.stroke();
  ctx.fillStyle = "#b45000";
  ruaRetangulo(ctx, bx - u * 0.2, mt + h * 0.14, u * 0.4, h * 0.13, u * 0.05);
  ctx.fill();
  ctx.strokeStyle = "#5d2a00";
  ctx.lineWidth = Math.max(1, u * 0.02);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx - u * 0.17, mt + h * 0.16);
  ctx.lineTo(bx + u * 0.17, mt + h * 0.16);
  ctx.stroke();
  ctx.fillStyle = "#f4f4f8";
  ctx.fillRect(bx - u * 0.27, mt + h * 0.09, u * 0.54, u * 0.03);
  ctx.fillStyle = "#3b3f4e";
  ctx.fillRect(bx - u * 0.025, mt + h * 0.15, u * 0.05, u * 0.05);
  ctx.fillStyle = "#ffd08a";
  ctx.fillRect(bx - u * 0.2, mt + u * 0.04, u * 0.06, h * 0.07);

  // alças da mochila sobre os ombros
  ctx.fillStyle = "#2b2f3d";
  ctx.fillRect(bx - u * 0.2, topoY + u * 0.01, u * 0.07, u * 0.16);
  ctx.fillRect(bx + u * 0.13, topoY + u * 0.01, u * 0.07, u * 0.16);
}

// Capuz com contorno e cordões soltos.
function ruaCorredorCapuz(ctx, e, P) {
  const { u, s, OL, CONTORNO, bx, topoY } = P;

  // capuz com contorno e cordões soltos
  ctx.fillStyle = "#0a7480";
  ctx.beginPath();
  ctx.ellipse(bx, topoY - u * 0.02, u * 0.25, u * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = CONTORNO;
  ctx.lineWidth = OL;
  ctx.stroke();
  ctx.strokeStyle = "#f4f4f8";
  ctx.lineWidth = Math.max(1, u * 0.025);

  for (const dx of [-0.07, 0.07]) {
    ctx.beginPath();
    ctx.moveTo(bx + dx * u, topoY + u * 0.04);
    ctx.quadraticCurveTo(bx + dx * u * 1.6 + s * u * 0.04, topoY + u * 0.14, bx + dx * u * 1.4 - s * u * 0.03, topoY + u * 0.22);
    ctx.stroke();
    ctx.fillStyle = "#f4f4f8";
    ctx.beginPath();
    ctx.arc(bx + dx * u * 1.4 - s * u * 0.03, topoY + u * 0.23, u * 0.02, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Braços: manga com contorno, faixa refletiva, punho e mão com dedos.
function ruaCorredorBracos(ctx, e, P) {
  const { u, s, noAr, h, subida, OL, CONTORNO, bx, topoY } = P;

  // braços: manga com contorno, faixa refletiva, punho e mão com dedos
  for (const [dx, fase] of [[-1, -1], [1, 1]]) {
    const f = noAr ? (dx < 0 ? -1 : 0.7) : s * fase;
    const ombX = bx + dx * u * 0.36;
    const ombY = topoY + u * 0.1;
    const cotX = ombX + dx * u * (0.2 + Math.max(0, f) * 0.04);
    const cotY = ombY + h * (0.17 - f * 0.05) - (noAr ? h * 0.1 + subida * h * 0.1 : 0);
    const mX = cotX + dx * u * (0.05 + (noAr ? 0.15 : 0)) - dx * f * u * 0.04;
    const mY = cotY - h * (0.02 + Math.max(0, f) * 0.2 + (noAr ? 0.14 : 0)) + Math.max(0, -f) * h * 0.1;

    ruaMembro(ctx, ombX, ombY, cotX, cotY, mX, mY, u * 0.17 + OL * 2, CONTORNO);
    ruaMembro(ctx, ombX, ombY, cotX, cotY, mX, mY, u * 0.17, "#0b8895");
    ruaMembro(ctx, ombX, ombY, cotX, cotY, mX, mY, u * 0.08, "#2fd3e4");
    ruaMembro(ctx, ombX + (cotX - ombX) * 0.35, ombY + (cotY - ombY) * 0.35, ombX + (cotX - ombX) * 0.5, ombY + (cotY - ombY) * 0.5, ombX + (cotX - ombX) * 0.5, ombY + (cotY - ombY) * 0.5, u * 0.18, "rgba(240,255,255,0.8)");

    // punho (elástico) e mão
    ctx.strokeStyle = "#0a6f7b";
    ctx.lineWidth = u * 0.045;
    ctx.beginPath();
    ctx.arc(mX, mY, u * 0.09, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#f1c27d";
    ctx.strokeStyle = CONTORNO;
    ctx.lineWidth = OL;
    ctx.beginPath();
    ctx.arc(mX, mY - u * 0.02, u * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(120,70,20,0.6)";
    ctx.lineWidth = Math.max(1, u * 0.018);

    for (const k of [-0.03, 0.01, 0.05]) {
      ctx.beginPath();
      ctx.moveTo(mX + k * u, mY - u * 0.03);
      ctx.lineTo(mX + k * u, mY - u * 0.08);
      ctx.stroke();
    }
  }
}
