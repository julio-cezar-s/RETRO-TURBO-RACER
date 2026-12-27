/* js/rua/desenho/corredor-cabeca.js
   CORRE-CORRE: o corredor, parte 4. Cabeça de costas com cabelo e boné, e os efeitos em volta (estrelinhas, escudo).
*/

// Cabeça de costas: pescoço, orelhas, cabelo com mechas e boné laranja com costuras, fivela e logotipo.
function ruaCorredorCabeca(ctx, e, P) {
  const { u, s, c, h, OL, CONTORNO, bx, topoY } = P;

  // cabeça de costas: pescoço, orelhas, cabelo com mechas e boné com costuras, fivela e logotipo
  const hx = bx + s * u * 0.03;
  const hy = topoY - h * 0.1 + c * u * 0.02;

  ctx.fillStyle = "#e3b06c";
  ctx.fillRect(hx - u * 0.07, hy + h * 0.06, u * 0.14, u * 0.1);

  for (const dx of [-1, 1]) {
    ctx.fillStyle = "#f1c27d";
    ctx.strokeStyle = CONTORNO;
    ctx.lineWidth = OL;
    ctx.beginPath();
    ctx.ellipse(hx + dx * h * 0.095, hy + h * 0.005, h * 0.022, h * 0.035, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // de costas a cabeça é cabelo
  ctx.fillStyle = "#3a2415";
  ctx.beginPath();
  ctx.arc(hx, hy, h * 0.095, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = CONTORNO;
  ctx.lineWidth = OL;
  ctx.stroke();

  // pontas do cabelo soltas atrás, voando
  ctx.fillStyle = "#2a1a10";
  ctx.beginPath();
  ctx.ellipse(hx + s * u * 0.05, hy + h * 0.085, h * 0.06, h * 0.03, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#6b4529";
  ctx.lineWidth = Math.max(1, u * 0.02);

  for (const k of [-0.05, 0, 0.05]) {
    ctx.beginPath();
    ctx.moveTo(hx + k * u, hy + h * 0.03);
    ctx.quadraticCurveTo(hx + k * u * 1.3 + s * u * 0.06, hy + h * 0.08, hx + k * u * 1.2 + s * u * 0.09, hy + h * 0.11);
    ctx.stroke();
  }

  // boné laranja
  ctx.fillStyle = "#ff8a1e";
  ctx.beginPath();
  ctx.arc(hx, hy - h * 0.02, h * 0.108, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = CONTORNO;
  ctx.lineWidth = OL;
  ctx.stroke();
  ctx.strokeStyle = "#c95f00";
  ctx.lineWidth = Math.max(1, u * 0.02);

  for (const k of [-0.5, 0, 0.5]) {
    ctx.beginPath();
    ctx.moveTo(hx, hy - h * 0.12);
    ctx.quadraticCurveTo(hx + k * h * 0.12, hy - h * 0.08, hx + k * h * 0.2, hy - h * 0.02);
    ctx.stroke();
  }

  ctx.fillStyle = "#c95f00";
  ctx.fillRect(hx - h * 0.11, hy - h * 0.027, h * 0.22, h * 0.022);
  ctx.fillStyle = "#3b3f4e";
  ctx.fillRect(hx - h * 0.04, hy - h * 0.006, h * 0.08, h * 0.022);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(hx, hy - h * 0.07, h * 0.022, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c95f00";
  ctx.beginPath();
  ctx.arc(hx, hy - h * 0.127, h * 0.012, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// Fecha as transformações e desenha os efeitos em volta: estrelinhas de quem apagou e bolha do escudo.
function ruaCorredorEfeitos(ctx, e, P) {
  const { queda, qy, base, u, h, bx, by } = P;

  ctx.restore();
  ctx.restore();

  // estrelinhas girando em volta de quem apagou
  if (queda && queda.t > 0.7) {
    ctx.fillStyle = "#ffe25a";

    for (let k = 0; k < 4; k += 1) {
      const ang = e.tempo * 5 + (k * Math.PI) / 2;
      const sx = bx + Math.cos(ang) * u * 0.55;
      const sy = base.y - qy * u - u * 0.5 + Math.sin(ang) * u * 0.14;

      ctx.beginPath();

      for (let v = 0; v < 10; v += 1) {
        const rr = v % 2 ? u * 0.05 : u * 0.12;
        const aa = (v * Math.PI) / 5 - Math.PI / 2;

        ctx.lineTo(sx + Math.cos(aa) * rr, sy + Math.sin(aa) * rr);
      }

      ctx.closePath();
      ctx.fill();
    }
  }

  // bolha do escudo (pisca quando está acabando)
  if (e.efeitos.escudo > 0 && (e.efeitos.escudo > 3 || Math.sin(e.tempo * 20) > 0)) {
    const cy = by - h * 0.5;
    const bolha = ctx.createRadialGradient(bx, cy, u * 0.3, bx, cy, u * 1.05);

    bolha.addColorStop(0, "rgba(90,200,255,0.05)");
    bolha.addColorStop(0.8, "rgba(90,200,255,0.25)");
    bolha.addColorStop(1, "rgba(160,230,255,0.7)");
    ctx.fillStyle = bolha;
    ctx.beginPath();
    ctx.ellipse(bx, cy, u * 0.95, h * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(220,245,255,0.85)";
    ctx.lineWidth = Math.max(1.5, u * 0.04);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath();
    ctx.ellipse(bx - u * 0.3, cy - h * 0.3, u * 0.12, u * 0.22, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}
