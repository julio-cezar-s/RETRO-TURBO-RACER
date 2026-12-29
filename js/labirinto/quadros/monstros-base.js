/* js/labirinto/quadros/monstros-base.js
   QUADROS NAS PAREDES: peças dos monstros: o olho vermelho (que brilha no escuro) e a fileira de dentes.
*/

// Olho vermelho de monstro: halo, fenda e pupila; os pixels vivos brilham no escuro.
function qOlhoVermelho(g, x, y, r, fenda = 0.7, inclina = 0) {
  x += qAnim.olhar * 0.8;
  qSuave(g, x, y, r * 3.4, r * 2.8, "200,20,10", 0.38);
  g.save();
  g.translate(x, y);
  g.rotate(inclina);
  g.beginPath(); g.ellipse(0, 0, r * 1.15, r * fenda, 0, 0, Math.PI * 2); g.fillStyle = "rgb(255,34,18)"; g.fill();
  g.beginPath(); g.ellipse(0, 0, r * 0.28, r * fenda * 0.9, 0, 0, Math.PI * 2); g.fillStyle = "rgb(30,0,0)"; g.fill();
  g.restore();
}

// Fileira de dentes pontudos (altura negativa = dentes para cima).
function qDentes(g, x0, x1, y, n, h, cor, rnd) {
  for (let k = 0; k < n; k++) {
    const x = x0 + ((x1 - x0) * (k + 0.5)) / n + (rnd() - 0.5) * 0.8;
    const hh = h * (0.7 + rnd() * 0.5);
    const larg = ((x1 - x0) / n) * 0.42;

    g.fillStyle = qLinear(g, x, y, x, y + hh, [[0, qRgb(cor, 0.95)], [1, qRgb(cor, h > 0 ? 0.45 : 1.1)]]);
    g.beginPath(); g.moveTo(x - larg, y); g.lineTo(x + (rnd() - 0.5) * 0.6, y + hh); g.lineTo(x + larg, y); g.closePath(); g.fill();
  }
}
