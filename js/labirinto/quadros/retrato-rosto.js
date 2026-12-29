/* js/labirinto/quadros/retrato-rosto.js
   QUADROS NAS PAREDES: retratos, parte 2: a cabeça e o rosto (cabeça, barba, olhos, nariz, bigode e boca). Lê as variáveis do objeto P.
*/

// Cabeça: base de cor, luz, sombra, bochechas e as rugas da idade.
function qRetratoCabeca(g, v, rnd, P) {
  const { c, fx, crianca, ry, rx, fy, ey, ny, my, claro, sombra, luz } = P;

  // cabeça: base, luz e sombra
  g.beginPath(); g.ellipse(fx, fy, rx, ry, 0, 0, Math.PI * 2);
  g.fillStyle = qLinear(g, fx - rx, fy - ry, fx + rx, fy + ry, [[0, claro(1.08)], [0.55, claro(0.92)], [1, claro(0.6)]]);
  g.fill();
  g.beginPath(); g.ellipse(fx - rx + 0.8, fy + 2, 2.2, 3.6, 0, 0, Math.PI * 2); g.fillStyle = claro(0.85); g.fill();
  g.beginPath(); g.ellipse(fx + rx - 0.8, fy + 2, 2.2, 3.6, 0, 0, Math.PI * 2); g.fillStyle = claro(0.62); g.fill();
  g.save();
  g.beginPath(); g.ellipse(fx, fy, rx, ry, 0, 0, Math.PI * 2); g.clip();
  qSuave(g, fx - 5, fy - 7, 9, 11, luz, 0.38);
  qSuave(g, fx + 12, fy + 2, 7, 19, sombra, 0.55);
  qSuave(g, fx - 8, fy + 6, 4, 3.5, "196,92,84", c.sexo === "f" || crianca ? 0.3 : 0.15);
  qSuave(g, fx + 8, fy + 6, 4, 3.5, "196,92,84", 0.12);
  qSuave(g, fx, fy - ry + 1, 14, 5, sombra, 0.35);

  // rugas e marcas da idade
  if (c.idade > 0.25) {
    g.strokeStyle = `rgba(${sombra},${0.18 + c.idade * 0.25})`;
    g.lineWidth = 0.6;

    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(fx - 8, ey - 8 + k * 2.1); g.quadraticCurveTo(fx, ey - 9.4 + k * 2.1, fx + 8, ey - 8 + k * 2.1); g.stroke(); }

    for (const dx of [-1, 1]) {
      g.beginPath(); g.moveTo(fx + dx * 5, ny - 1); g.quadraticCurveTo(fx + dx * 8.5, ny + 4, fx + dx * 7.5, my + 1); g.stroke();
      g.beginPath(); g.moveTo(fx + dx * 10, ey); g.lineTo(fx + dx * 13, ey - 1.5); g.moveTo(fx + dx * 10, ey + 1); g.lineTo(fx + dx * 13, ey + 1.5); g.stroke();
      qSuave(g, fx + dx * 5.5, ey + 3.4, 4, 1.4, sombra, 0.2 + c.idade * 0.25);
    }
  }

  g.restore();
}

// Barba cheia.
function qRetratoBarba(g, v, rnd, P) {
  const { c, fx, ry, fy, my } = P;

  // barba
  if (c.barba === "barba") {
    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx - 13.8, fy + 1); g.bezierCurveTo(fx - 14, fy + ry + 2, fx - 6, fy + ry + 10, fx, fy + ry + 10); g.bezierCurveTo(fx + 6, fy + ry + 10, fx + 14, fy + ry + 2, fx + 13.8, fy + 1); g.bezierCurveTo(fx + 12, my - 4, fx + 7, my - 4.5, fx, my - 3.5); g.bezierCurveTo(fx - 7, my - 4.5, fx - 12, my - 4, fx - 13.8, fy + 1); g.closePath(); }, qRgb(c.cab, 0.78), [qRgb(c.cab, 0.55), qRgb(c.cab, 1), qRgb(c.cab, 0.9)], Math.PI / 2, 0.7, 150, 7, 0.55);
    qSuave(g, fx + 8, fy + ry, 8, 9, "20,14,10", 0.35);
  }
}

// Olhos: sombra da órbita, olho, íris que acompanha o olhar, pupila, brilho e sobrancelha.
function qRetratoOlhos(g, v, rnd, P) {
  const { c, fx, ey, sombra } = P;

  // olhos
  for (const dx of [-1, 1]) {
    const ex = fx + dx * 5.6;

    qSuave(g, ex, ey, 4.6, 2.9, sombra, 0.5);
    g.save();
    g.beginPath(); g.moveTo(ex - 3.1, ey + 0.2); g.quadraticCurveTo(ex, ey - 2.3, ex + 3.1, ey + 0.1); g.quadraticCurveTo(ex, ey + 1.6, ex - 3.1, ey + 0.2); g.closePath();
    g.fillStyle = "rgb(214,206,190)"; g.fill();
    g.clip();
    qSuave(g, ex, ey - 1.4, 3.4, 1.1, "30,16,10", 0.55);
    g.beginPath(); g.arc(ex + dx * -0.2 + qAnim.olhar * 1.2, ey - 0.1, 1.45, 0, Math.PI * 2);
    g.fillStyle = qLinear(g, ex, ey - 1.5, ex, ey + 1.5, [[0, qRgb(c.olho, 0.45)], [1, qRgb(c.olho, 1.1)]]); g.fill();
    g.beginPath(); g.arc(ex - dx * 0.2 + qAnim.olhar * 1.4, ey - 0.1, 0.7, 0, Math.PI * 2); g.fillStyle = "rgb(8,6,6)"; g.fill();
    g.restore();
    qSuave(g, ex - 0.6, ey - 0.7, 0.55, 0.55, "255,255,255", 0.85);
    g.strokeStyle = "rgba(34,18,12,0.8)"; g.lineWidth = 0.55;
    g.beginPath(); g.moveTo(ex - 3.1, ey + 0.2); g.quadraticCurveTo(ex, ey - 2.4, ex + 3.1, ey + 0.1); g.stroke();
    g.strokeStyle = `rgba(${sombra},0.35)`; g.beginPath(); g.moveTo(ex - 2.6, ey + 1.1); g.quadraticCurveTo(ex, ey + 1.9, ex + 2.6, ey + 1); g.stroke();

    // sobrancelha
    g.strokeStyle = qRgb(c.cab, c.cab[0] > 150 ? 0.7 : 0.8, c.sexo === "f" ? 0.75 : 0.9);
    g.lineWidth = c.sexo === "f" ? 0.8 : 1.3;
    g.beginPath(); g.moveTo(ex - 3.8 * dx * -1 * -1, ey - 4.2); g.quadraticCurveTo(ex, ey - 6 - (dx > 0 ? 0.4 : 0), ex + dx * 4.4, ey - 4.4 + 0.8); g.stroke();
  }
}

// Nariz: ponte, ponta com luz, narinas e sombra embaixo.
function qRetratoNariz(g, v, rnd, P) {
  const { fx, ey, ny, sombra, luz } = P;

  // nariz
  g.strokeStyle = `rgba(${sombra},0.28)`; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(fx + 1.8, ey + 1); g.quadraticCurveTo(fx + 2.6, ny - 3, fx + 2.8, ny); g.stroke();
  qSuave(g, fx - 1, ny - 2, 1.2, 4, luz, 0.3);
  qSuave(g, fx, ny + 0.6, 3.2, 2, luz, 0.3);
  qSuave(g, fx + 1, ny + 2.3, 4.2, 1.5, sombra, 0.5);
  qSuave(g, fx - 1.7, ny + 1.8, 1, 0.8, "20,8,6", 0.75);
  qSuave(g, fx + 1.9, ny + 1.8, 1, 0.8, "20,8,6", 0.75);
}

// Bigode.
function qRetratoBigode(g, v, rnd, P) {
  const { c, fx, my } = P;

  // bigode
  if (c.barba === "bigode") {
    for (const dx of [-1, 1]) {
      qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx, my - 3.4); g.bezierCurveTo(fx + dx * 4, my - 5.4, fx + dx * 8, my - 3.6, fx + dx * 9.4, my - 0.4); g.bezierCurveTo(fx + dx * 6, my - 2, fx + dx * 3, my - 2.2, fx, my - 2.2); g.closePath(); }, qRgb(c.cab, 0.8), [qRgb(c.cab, 0.5), qRgb(c.cab, 1.1)], dx > 0 ? 0.2 : Math.PI - 0.2, 0.5, 30, 5, 0.4);
    }
  }
}

// Boca: lábios, a abertura escura e os dentes quando a boca está aberta, e a linha da boca.
function qRetratoBoca(g, v, rnd, P) {
  const { c, fx, crianca, my, sombra } = P;

  // boca
  const labio = c.sexo === "f" ? [176, 74, 80] : crianca ? [198, 104, 100] : [158, 90, 82];

  const ab = qAnim.boca;
  const dj = ab * 2.6;

  qSuave(g, fx, my + 2.6 + dj, 4.5, 1.6, sombra, 0.4);

  if (ab > 0) {
    g.beginPath(); g.ellipse(fx, my + 0.6 + ab * 1.3, 4.2, 0.5 + ab * 2.2, 0, 0, Math.PI * 2); g.fillStyle = "rgb(34,6,8)"; g.fill();
    g.fillStyle = "rgb(226,218,200)"; g.fillRect(fx - 3, my - 0.4, 6, 0.9);
  }

  g.beginPath(); g.moveTo(fx - 4.8, my); g.quadraticCurveTo(fx - 2, my - 1.9, fx, my - 1.4); g.quadraticCurveTo(fx + 2, my - 1.9, fx + 4.8, my); g.quadraticCurveTo(fx, my + 0.5, fx - 4.8, my); g.closePath();
  g.fillStyle = qRgb(labio, 0.8); g.fill();
  g.beginPath(); g.moveTo(fx - 4.3, my + 0.1 + dj * 0.5); g.quadraticCurveTo(fx, my + 3.1 + dj, fx + 4.3, my + 0.1 + dj * 0.5); g.quadraticCurveTo(fx, my + 0.9 + dj, fx - 4.3, my + 0.1 + dj * 0.5);
  g.fillStyle = qRgb(labio, 1.15); g.fill();
  qSuave(g, fx - 0.6, my + 1.5 + dj, 1.8, 0.6, "255,214,200", 0.4);
  g.strokeStyle = "rgba(44,18,14,0.85)"; g.lineWidth = 0.55;
  g.beginPath(); g.moveTo(fx - 5, my - 0.2); g.quadraticCurveTo(fx, my + 0.9 + (c.idade > 0.7 ? -0.3 : 0), fx + 5, my - 0.2); g.stroke();
}
