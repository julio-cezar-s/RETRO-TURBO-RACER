/* js/tiro/efeitos/luz.js
   EFEITOS DO TIRO (4.60.0): luz desenhada por cima do mundo 3D e atrás da arma: poeira iluminada pelo clarão do tiro,
   fumaça que reflete a luz, fagulhas, cartuchos, o brilho do cano com um raio horizontal (como lente de câmera)
   e o clarão da explosão. Tudo em coordenadas do HUD.
*/

// Brilho do cano logo depois do tiro: núcleo quente, halo largo e um raio horizontal fino. clarao vai de 0.07 a 0.
function tiroLuzDoCano(ctx, cw, ch, clarao, plasma) {
  const t = Math.max(0, Math.min(1, clarao / 0.07));

  if (t <= 0) return;

  const x = cw / 2;
  const y = ch * 0.62;
  const cor = plasma ? "90, 200, 255" : "255, 200, 110";
  const halo = ctx.createRadialGradient(x, y, 2, x, y, ch * 0.42);

  halo.addColorStop(0, `rgba(${cor}, ${(0.55 * t).toFixed(3)})`);
  halo.addColorStop(0.25, `rgba(${cor}, ${(0.2 * t).toFixed(3)})`);
  halo.addColorStop(1, `rgba(${cor}, 0)`);
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, cw, ch);

  // raio horizontal (anamórfico)
  const raio = ctx.createLinearGradient(x - cw * 0.35, 0, x + cw * 0.35, 0);

  raio.addColorStop(0, `rgba(${cor}, 0)`);
  raio.addColorStop(0.5, `rgba(255, 255, 255, ${(0.55 * t).toFixed(3)})`);
  raio.addColorStop(1, `rgba(${cor}, 0)`);
  ctx.fillStyle = raio;
  ctx.fillRect(x - cw * 0.35, y - 1.5, cw * 0.7, 3);
}

// Grãos de poeira: ficam mais claros no clarão do tiro e na explosão. luz = brilho extra (0 a 1).
function tiroLuzPoeira(ctx, cw, ch, poeira, luz, u) {
  const base = 0.1 + luz * 0.7;

  ctx.fillStyle = "rgb(190, 220, 255)";

  for (const p of poeira) {
    const dx = (p.x - 0.5) * 2;
    const dy = (p.y - 0.5) * 2;
    const centro = 1 - Math.min(1, Math.sqrt(dx * dx + dy * dy) * 0.55);
    const alfa = base * (0.4 + centro * 0.6) * (0.5 + p.z * 0.6) * (0.75 + 0.25 * Math.sin(p.fase * 3));

    if (alfa < 0.03) continue;

    ctx.globalAlpha = Math.min(0.9, alfa);
    ctx.beginPath();
    ctx.arc(p.x * cw, p.y * ch, Math.max(0.6, (0.7 + p.z * 1.4) * u), 0, 6.283);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
}

// Fumaça: bolhas macias que sobem do cano, mais claras logo depois do tiro.
function tiroLuzFumaca(ctx, lista, luz) {
  for (const s of lista) {
    const vida = 1 - s.idade / s.vida;
    const alfa = Math.max(0, vida * vida) * (s.plasma ? 0.22 : 0.17) * (1 + luz * 1.5);

    if (alfa < 0.01) continue;

    const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
    const cor = s.plasma ? "120, 200, 255" : "190, 195, 210";

    g.addColorStop(0, `rgba(${cor}, ${Math.min(0.5, alfa).toFixed(3)})`);
    g.addColorStop(1, `rgba(${cor}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
  }
}

// Fagulhas: riscos curtos e brilhantes na direção do movimento.
function tiroLuzFagulhas(ctx, lista, u) {
  ctx.lineCap = "round";

  for (const f of lista) {
    const vida = 1 - f.idade / f.vida;

    if (vida <= 0) continue;

    ctx.globalAlpha = Math.min(1, vida * 1.4);
    ctx.strokeStyle = f.plasma ? "rgb(140, 220, 255)" : vida > 0.5 ? "rgb(255, 235, 170)" : "rgb(255, 150, 50)";
    ctx.lineWidth = Math.max(1, 1.6 * u * vida + 0.4);
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.lineTo(f.x - f.vx * 0.022, f.y - f.vy * 0.022);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
}

// Cartuchos de latão girando, com um brilho que acompanha a rotação; somem no fim.
function tiroLuzCartuchos(ctx, lista, u) {
  for (const c of lista) {
    const fim = c.idade > 1.1 ? Math.max(0, 1 - (c.idade - 1.1) / 0.5) : 1;

    ctx.save();
    ctx.globalAlpha = fim;
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);

    const w = 3.4 * u * c.tamanho;
    const h = 8 * u * c.tamanho;

    ctx.fillStyle = "#c9972e";
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = `rgba(255, 240, 190, ${(0.4 + 0.4 * Math.sin(c.rot * 2)).toFixed(3)})`;
    ctx.fillRect(-w / 2, -h / 2, w * 0.35, h);
    ctx.fillStyle = "#7c5a14";
    ctx.fillRect(-w / 2, h / 2 - h * 0.18, w, h * 0.18);
    ctx.restore();
  }
}
