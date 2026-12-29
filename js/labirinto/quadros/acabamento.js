/* js/labirinto/quadros/acabamento.js
   QUADROS NAS PAREDES: o acabamento de todo quadro: verniz, grão, rachaduras, moldura de madeira e dourado, e os olhos que brilham.
*/

// ---------------------------------------------------------------- acabamento
function qAcabamento(g, rnd, monstro) {
  // verniz amarelado e escuro
  g.fillStyle = monstro ? "rgba(20,10,0,0.16)" : "rgba(60,34,8,0.2)";
  g.fillRect(0, 0, LAB_QUADRO_W, LAB_QUADRO_H);

  // grão da tela
  for (let k = 0; k < 1500; k++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(0,0,0,0.07)" : "rgba(255,240,210,0.05)";
    g.fillRect(rnd() * LAB_QUADRO_W, rnd() * LAB_QUADRO_H, 0.8, 0.8);
  }

  // rachaduras do verniz
  for (let k = 0; k < 9; k++) {
    let x = 6 + rnd() * 68;
    let y = 6 + rnd() * 88;

    g.strokeStyle = "rgba(0,0,0,0.28)"; g.lineWidth = 0.35;
    g.beginPath(); g.moveTo(x, y);

    for (let s = 0; s < 5; s++) { x += (rnd() - 0.5) * 7; y += rnd() * 5; g.lineTo(x, y); }

    g.stroke();
  }

  // manchas de umidade e poeira nos cantos
  qSuave(g, 6, 94, 24, 14, "20,14,6", 0.5);
  qSuave(g, 76, 8, 22, 14, "20,14,6", 0.4);
  qSuave(g, 60 + rnd() * 10, 80, 10, 7, "60,70,40", 0.12);
  qSuave(g, 40, 50, 60, 70, "0,0,0", 0);

  const vinheta = g.createRadialGradient(40, 46, 22, 40, 50, 62);

  vinheta.addColorStop(0, "rgba(0,0,0,0)");
  vinheta.addColorStop(1, "rgba(0,0,0,0.6)");
  g.fillStyle = vinheta;
  g.fillRect(0, 0, LAB_QUADRO_W, LAB_QUADRO_H);
}

// Moldura de madeira entalhada com filete dourado e rosetas nos cantos.
function qMoldura(g, rnd, monstro) {
  const W = LAB_QUADRO_W;
  const H = LAB_QUADRO_H;
  const m = 7;

  // madeira escura entalhada
  g.beginPath(); g.rect(0, 0, W, H); g.rect(m, m, W - 2 * m, H - 2 * m);
  g.fillStyle = qLinear(g, 0, 0, W, H, monstro ? [[0, "rgb(86,62,40)"], [0.5, "rgb(46,30,18)"], [1, "rgb(26,16,10)"]] : [[0, "rgb(196,152,66)"], [0.45, "rgb(120,82,30)"], [1, "rgb(52,32,12)"]]);
  g.fill("evenodd");
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.rect(m, m, W - 2 * m, H - 2 * m); g.clip("evenodd");

  for (let k = 0; k < 120; k++) {
    g.strokeStyle = rnd() < 0.5 ? "rgba(255,226,150,0.14)" : "rgba(0,0,0,0.2)"; g.lineWidth = 0.4;
    const y = rnd() * H;
    g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + (rnd() - 0.5) * 3); g.stroke();
  }

  g.restore();

  // relevo: luz no alto e à esquerda, sombra embaixo e à direita
  g.strokeStyle = "rgba(255,236,170,0.6)"; g.lineWidth = 0.8;
  g.beginPath(); g.moveTo(0.5, H - 0.5); g.lineTo(0.5, 0.5); g.lineTo(W - 0.5, 0.5); g.stroke();
  g.strokeStyle = "rgba(0,0,0,0.6)";
  g.beginPath(); g.moveTo(W - 0.5, 0.5); g.lineTo(W - 0.5, H - 0.5); g.lineTo(0.5, H - 0.5); g.stroke();

  // filete dourado junto à pintura
  g.strokeStyle = qLinear(g, 0, 0, W, H, [[0, "rgb(246,214,120)"], [0.5, "rgb(170,124,40)"], [1, "rgb(96,66,18)"]]); g.lineWidth = 1.6;
  g.strokeRect(m - 1, m - 1, W - 2 * m + 2, H - 2 * m + 2);
  g.strokeStyle = "rgba(0,0,0,0.65)"; g.lineWidth = 1.2;
  g.strokeRect(m + 0.8, m + 0.8, W - 2 * m - 1.6, H - 2 * m - 1.6);
  g.strokeStyle = "rgba(0,0,0,0.5)"; g.lineWidth = 0.8;
  g.strokeRect(3, 3, W - 6, H - 6);

  // rosetas nos cantos
  for (const [x, y] of [[3.6, 3.6], [W - 3.6, 3.6], [3.6, H - 3.6], [W - 3.6, H - 3.6]]) {
    qSuave(g, x, y, 3, 3, "230,190,90", monstro ? 0.55 : 0.9);
    qSuave(g, x - 0.5, y - 0.5, 1, 1, "255,246,200", 0.7);
  }

  // sujeira antiga na madeira
  qSuave(g, 10, H - 2, 20, 4, "0,0,0", 0.4);
}

// Marca os pixels de vermelho vivo dos monstros como luminosos (alfa 254).
function qFinalizar(px, monstro) {
  // olhos que brilham: pixels de vermelho vivo ganham alfa 254 (o motor desenha sem aplicar a luz)
  if (!monstro) return;

  for (let k = 0; k < px.length; k++) {
    const cor = px[k];
    const r = cor & 255;
    const gr = (cor >>> 8) & 255;
    const b = (cor >>> 16) & 255;

    if (r > 215 && gr < 95 && b < 85) px[k] = ((254 << 24) | (cor & 0xffffff)) >>> 0;
  }
}
