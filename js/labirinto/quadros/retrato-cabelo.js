/* js/labirinto/quadros/retrato-cabelo.js
   QUADROS NAS PAREDES: retratos, parte 3: cabelo da frente, chapéus e coroa, e a função que pinta o retrato inteiro chamando as partes
   de retrato-corpo.js e retrato-rosto.js na ordem.
*/

// Cabelo da frente, chapéus e coroa.
function qRetratoCabeloDaFrente(g, v, rnd, P) {
  const { c, fx, crianca, ry, rx, fy } = P;

  // cabelo da frente, chapéus e coroa
  const tomCab = [qRgb(c.cab, 0.55), qRgb(c.cab, 0.85), qRgb(c.cab, 1.25), qRgb(c.cab, 0.7)];

  if (c.estilo === "curto" || c.estilo === "longo") {
    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx - rx - 1, fy + 1); g.bezierCurveTo(fx - rx - 3, fy - ry - 1, fx - 6, fy - ry - 7, fx + 2, fy - ry - 6); g.bezierCurveTo(fx + 12, fy - ry - 6, fx + rx + 3, fy - ry + 1, fx + rx + 1, fy + 1); g.bezierCurveTo(fx + rx - 1, fy - 9, fx + 8, fy - ry + 1, fx + 1, fy - ry + 2); g.bezierCurveTo(fx - 5, fy - ry + 3, fx - rx + 2, fy - 8, fx - rx - 1, fy + 1); g.closePath(); }, qRgb(c.cab, 0.8), tomCab, -0.6, 1.2, crianca ? 140 : 110, 9, 0.5);
    qSuave(g, fx - 6, fy - ry - 2, 8, 3, "255,235,200", 0.18);
  } else if (c.estilo === "calvo") {
    for (const dx of [-1, 1]) {
      qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx + dx * (rx + 0.5), fy - 9); g.bezierCurveTo(fx + dx * (rx + 4), fy - 4, fx + dx * (rx + 3), fy + 6, fx + dx * (rx - 1), fy + 9); g.bezierCurveTo(fx + dx * (rx + 0.5), fy + 2, fx + dx * (rx - 0.5), fy - 4, fx + dx * (rx - 3), fy - 11); g.closePath(); }, qRgb(c.cab, 0.8), tomCab, Math.PI / 2, 0.6, 30, 5, 0.5);
    }

    qSuave(g, fx - 4, fy - ry + 5, 7, 5, "255,236,210", 0.4);
  } else if (c.estilo === "preso") {
    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx - rx, fy - 2); g.bezierCurveTo(fx - rx - 1, fy - ry - 3, fx + rx + 1, fy - ry - 3, fx + rx, fy - 2); g.bezierCurveTo(fx + rx - 3, fy - 10, fx + 4, fy - ry + 2, fx, fy - ry + 3); g.bezierCurveTo(fx - 4, fy - ry + 2, fx - rx + 3, fy - 10, fx - rx, fy - 2); g.closePath(); }, qRgb(c.cab, 0.85), tomCab, -1.3, 1.6, 70, 7, 0.5);
    g.fillStyle = qLinear(g, 20, 12, 60, 28, [[0, "rgb(238,236,228)"], [1, "rgb(150,146,136)"]]);
    g.beginPath(); g.ellipse(fx, 21, 17, 6.5, 0, Math.PI, Math.PI * 2); g.fill();
    qSuave(g, fx, 22, 17, 3, "70,66,60", 0.3);
  } else if (c.estilo === "peruca") {
    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx - rx - 3, fy + 4); g.bezierCurveTo(fx - rx - 8, fy - ry - 6, fx + rx + 8, fy - ry - 6, fx + rx + 3, fy + 4); g.bezierCurveTo(fx + rx - 2, fy - 6, fx + 6, fy - ry + 2, fx, fy - ry + 3); g.bezierCurveTo(fx - 6, fy - ry + 2, fx - rx + 2, fy - 6, fx - rx - 3, fy + 4); g.closePath(); }, "rgb(214,212,206)", ["rgb(150,148,142)", "rgb(250,248,242)", "rgb(190,188,182)"], -1.2, 2, 120, 8, 0.6);
    qSuave(g, fx - 5, fy - ry - 1, 9, 3, "255,255,255", 0.3);
  } else if (c.estilo === "quepe") {
    g.fillStyle = qLinear(g, 20, 14, 60, 30, [[0, "rgb(76,86,112)"], [1, "rgb(18,22,36)"]]);
    g.beginPath(); g.moveTo(fx - rx - 2, fy - 12); g.bezierCurveTo(fx - rx, fy - ry - 10, fx + rx, fy - ry - 10, fx + rx + 2, fy - 12); g.lineTo(fx + rx + 3, fy - 9); g.lineTo(fx - rx - 3, fy - 9); g.closePath(); g.fill();
    g.fillStyle = "rgb(18,18,24)"; g.beginPath(); g.ellipse(fx, fy - 9, rx + 5, 2.4, 0, 0, Math.PI); g.fill();
    g.fillStyle = qLinear(g, 30, 0, 50, 0, [[0, "rgb(240,208,100)"], [1, "rgb(130,96,28)"]]); g.beginPath(); g.arc(fx, fy - 15, 2.6, 0, Math.PI * 2); g.fill();
    qSuave(g, fx, fy - 8, rx, 3, "0,0,0", 0.55);
  } else if (c.estilo === "coroa") {
    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx - rx - 1, fy - 4); g.bezierCurveTo(fx - rx, fy - ry - 4, fx + rx, fy - ry - 4, fx + rx + 1, fy - 4); g.lineTo(fx + rx - 1, fy - 12); g.lineTo(fx - rx + 1, fy - 12); g.closePath(); }, qRgb(c.cab, 0.7), tomCab, -1.4, 1.2, 40, 5, 0.5);
    g.fillStyle = qLinear(g, 24, 0, 56, 0, [[0, "rgb(255,222,110)"], [0.5, "rgb(196,148,44)"], [1, "rgb(110,78,20)"]]);
    g.beginPath(); g.moveTo(fx - 14, fy - 14); g.lineTo(fx - 15, fy - 26); g.lineTo(fx - 8, fy - 20); g.lineTo(fx - 4, fy - 29); g.lineTo(fx, fy - 21); g.lineTo(fx + 4, fy - 29); g.lineTo(fx + 8, fy - 20); g.lineTo(fx + 15, fy - 26); g.lineTo(fx + 14, fy - 14); g.closePath(); g.fill();
    qSuave(g, fx, fy - 14, 15, 2, "60,36,6", 0.6);

    for (const [gx, gy, cor] of [[fx, fy - 17, "200,20,40"], [fx - 7, fy - 16, "30,70,200"], [fx + 7, fy - 16, "30,150,70"]]) { qSuave(g, gx, gy, 1.7, 1.7, cor, 1); qSuave(g, gx - 0.5, gy - 0.5, 0.6, 0.6, "255,255,255", 0.8); }
  }

  if (c.estilo === "curto" && crianca) qSuave(g, fx - 4, fy - ry, 7, 3, "255,235,200", 0.2);
}

// Pinta o retrato inteiro da pessoa v (0 a 7), de trás para a frente.
function qPintarPessoa(g, v, rnd) {
  const P = {};

  qRetratoPreparar(g, v, rnd, P);
  qRetratoCabeloDeTras(g, v, rnd, P);
  qRetratoOmbros(g, v, rnd, P);
  qRetratoPescoco(g, v, rnd, P);
  qRetratoGola(g, v, rnd, P);
  qRetratoCabeca(g, v, rnd, P);
  qRetratoBarba(g, v, rnd, P);
  qRetratoOlhos(g, v, rnd, P);
  qRetratoNariz(g, v, rnd, P);
  qRetratoBigode(g, v, rnd, P);
  qRetratoBoca(g, v, rnd, P);
  qRetratoCabeloDaFrente(g, v, rnd, P);
}
