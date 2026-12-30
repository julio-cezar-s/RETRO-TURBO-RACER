/* js/defesa/robos-desenho/pecas.js
   PEÇAS DE AÇO dos robôs: pinça, perna articulada e corpo oval (usadas pelos desenhos de cada tipo).
*/

// Pinça de aço: duas garras curvas que se abrem e fecham (abre: 0 = fechada, 1 = bem aberta)
function defesaPinca(ctx, x, y, ang, tam, abre, largura, aco) {
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  const px = -dy;
  const py = dx;

  ctx.lineCap = "round";

  for (const lado of [-1, 1]) {
    const bx = x + px * lado * largura * 0.3;
    const by = y + py * lado * largura * 0.3;
    const cx = x + dx * tam * 0.55 + px * lado * tam * (0.3 + 0.35 * abre);
    const cy = y + dy * tam * 0.55 + py * lado * tam * (0.3 + 0.35 * abre);
    const tx = x + dx * tam + px * lado * tam * (0.04 + 0.3 * abre);
    const ty = y + dy * tam + py * lado * tam * (0.04 + 0.3 * abre);

    for (const [w, c] of [[largura * 0.8 + 2, "#0b0f1a"], [largura * 0.8, aco], [Math.max(1, largura * 0.18), "rgba(255,255,255,0.55)"]]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(cx, cy, tx, ty);
      ctx.stroke();
    }

    defesaCirculo(ctx, tx, ty, Math.max(1, largura * 0.2), "#f4f8ff");     // ponta afiada brilhando
  }

  ctx.lineCap = "butt";
}

// Perna de aço articulada: coxa, canela com pistão hidráulico, junta parafusada e pinça no lugar do pé.
// A pinça abre quando o pé está levantado e fecha ao pisar (a não ser que "abre" seja informado).
function defesaPerna(ctx, x0, y0, x1, y1, dobra, largura, cor, abre) {
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const comp = Math.hypot(dx, dy) || 1;
  const jx = mx - (dy / comp) * dobra;
  const jy = my + (dx / comp) * dobra;
  const aco = defesaMisturar(cor, "#b4bfd6", 0.55);
  const escuro = defesaMisturar(cor, "#0b0f1a", 0.3);

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // pistão hidráulico acompanhando a perna
  const nx = -(jy - y0);
  const ny = jx - x0;
  const nc = Math.hypot(nx, ny) || 1;
  const off = largura * 0.85;

  ctx.strokeStyle = "rgba(10,14,24,0.85)";
  ctx.lineWidth = Math.max(1.5, largura * 0.32);
  ctx.beginPath();
  ctx.moveTo(x0 + (jx - x0) * 0.25 + (nx / nc) * off, y0 + (jy - y0) * 0.25 + (ny / nc) * off);
  ctx.lineTo(jx + (x1 - jx) * 0.35 + (nx / nc) * off * 0.4, jy + (y1 - jy) * 0.35 + (ny / nc) * off * 0.4);
  ctx.stroke();
  ctx.strokeStyle = "rgba(220,230,255,0.7)";
  ctx.lineWidth = Math.max(1, largura * 0.12);
  ctx.stroke();

  // coxa (mais grossa) e canela (mais fina), cada uma com contorno, aço e brilho
  for (const [ax, ay, bx, by, w] of [[x0, y0, jx, jy, largura], [jx, jy, x1, y1, largura * 0.78]]) {
    for (const [ww, c] of [[w + 2.5, "rgba(5,8,16,0.9)"], [w, escuro], [w * 0.66, aco], [Math.max(1, w * 0.18), "rgba(255,255,255,0.45)"]]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = ww;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
  }

  ctx.lineCap = "butt";

  // junta do joelho e do quadril com parafuso
  for (const [jx0, jy0, r] of [[jx, jy, largura * 0.85], [x0, y0, largura * 0.8]]) {
    defesaCirculo(ctx, jx0, jy0, r, aco, "#0b0f1a", 1.2);
    defesaCirculo(ctx, jx0, jy0, r * 0.42, "#2a3350");
    defesaCirculo(ctx, jx0 - r * 0.15, jy0 - r * 0.15, r * 0.14, "#f4f8ff");
  }

  const levanta = Math.max(0, Math.min(1, -y1 / Math.max(1, largura * 3)));
  const angCanela = Math.atan2(y1 - jy, x1 - jx);

  defesaPinca(ctx, x1, y1, Math.atan2(Math.sin(angCanela) + 0.25, Math.cos(angCanela) + 0.35), largura * 3.2, abre === undefined ? 0.2 + levanta * 0.8 : abre, largura, aco);
}

// Corpo oval de aço: luz do alto, aro chanfrado, linha de junção do casco e rebites
function defesaOval(ctx, x, y, rx, ry, cor, contorno, linha = 1.5) {
  const g = ctx.createRadialGradient(x - rx * 0.35, y - ry * 0.45, Math.min(rx, ry) * 0.1, x, y, Math.max(rx, ry));

  g.addColorStop(0, defesaMisturar(cor, "#ffffff", 0.5));
  g.addColorStop(0.5, cor);
  g.addColorStop(1, defesaMisturar(cor, "#000000", 0.5));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  if (contorno) {
    ctx.strokeStyle = contorno;
    ctx.lineWidth = linha;
    ctx.stroke();
  }

  if (Math.min(rx, ry) < 4) return;

  // brilho no aro de cima e sombra no de baixo
  ctx.lineWidth = Math.max(1, Math.min(rx, ry) * 0.09);
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.9, ry * 0.9, 0, Math.PI * 1.05, Math.PI * 1.75);
  ctx.stroke();
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.9, ry * 0.9, 0, Math.PI * 0.05, Math.PI * 0.75);
  ctx.stroke();

  // emenda do casco e rebites
  if (rx > 9) {
    ctx.strokeStyle = "rgba(0,0,0,0.3)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, y + ry * 0.1, rx * 0.97, ry * 0.5, 0, Math.PI * 0.08, Math.PI * 0.92);
    ctx.stroke();

    for (const a of [0.2, 0.5, 0.8]) defesaCirculo(ctx, x + Math.cos(Math.PI * a) * rx * 0.78, y + Math.sin(Math.PI * a) * ry * 0.78, Math.max(0.8, rx * 0.035), "#cfd8ee");
  }
}
