/* js/labirinto/quadros/monstros-a.js
   QUADROS NAS PAREDES: os quatro primeiros monstros (carniçal, demônio, caveira e espectro). Cada função recebe o contexto de desenho
   (g) e o sorteio com semente (rnd).
*/

// Carniçal: pele cinza esticada sobre os ossos, olhos fundos, boca cheia de dentes finos.
function qMonstroCarnical(g, rnd) {
  // carniçal: pele cinza esticada sobre os ossos
  qMassa(g, rnd, () => { g.beginPath(); g.moveTo(24, 96); g.bezierCurveTo(22, 80, 30, 70, 34, 64); g.lineTo(46, 64); g.bezierCurveTo(50, 70, 58, 80, 56, 96); g.closePath(); }, "rgb(26,26,24)", ["rgba(80,80,74,0.5)", "rgba(10,10,10,0.7)"], 1.5, 0.5, 40, 12, 1);
  g.beginPath(); g.ellipse(40, 42, 15.5, 21, 0, 0, Math.PI * 2);
  g.fillStyle = qLinear(g, 24, 20, 58, 64, [[0, "rgb(150,160,138)"], [0.55, "rgb(100,110,92)"], [1, "rgb(58,68,54)"]]); g.fill();
  g.save(); g.beginPath(); g.ellipse(40, 42, 15.5, 21, 0, 0, Math.PI * 2); g.clip();
  qSuave(g, 27, 52, 6, 9, "10,14,10", 0.65); qSuave(g, 53, 52, 6, 9, "10,14,10", 0.65);
  qSuave(g, 33, 39, 6.5, 5, "4,6,4", 0.95); qSuave(g, 47, 39, 6.5, 5, "4,6,4", 0.95);
  qSuave(g, 36, 28, 9, 7, "230,236,214", 0.25);
  qFios(g, rnd, 60, 24, 22, 58, 64, 1.5, 1.2, 7, ["rgba(24,34,22,0.5)", "rgba(170,182,150,0.18)"], 0.5);
  g.restore();
  qOlhoVermelho(g, 33, 40, 1.9, 0.55, 0.25); qOlhoVermelho(g, 47, 40, 1.9, 0.55, -0.25);
  g.fillStyle = "rgba(6,8,6,0.9)"; g.beginPath(); g.moveTo(39, 47); g.lineTo(37.6, 54); g.lineTo(40, 53); g.lineTo(42.4, 54); g.lineTo(41, 47); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(28, 53); g.quadraticCurveTo(40, 68, 52, 53); g.quadraticCurveTo(40, 56, 28, 53); g.fillStyle = "rgb(8,2,2)"; g.fill();
  qDentes(g, 30, 50, 54, 9, 5, [226, 216, 180], rnd);
  qDentes(g, 31, 49, 60.6, 7, -3.8, [214, 204, 170], rnd);
  g.strokeStyle = "rgba(20,26,18,0.8)"; g.lineWidth = 0.6;

  for (let k = 0; k < 8; k++) { const x = 28 + rnd() * 24; g.beginPath(); g.moveTo(x, 24 + rnd() * 6); g.quadraticCurveTo(x + (rnd() - 0.5) * 6, 16, x + (rnd() - 0.5) * 14, 12 + rnd() * 6); g.stroke(); }
}

// Demônio de pele vermelha escura, chifres, sobrancelha pesada e presas.
function qMonstroDemonio(g, rnd) {
  // demônio de pele vermelha escura e chifres
  for (const dx of [-1, 1]) {
    g.beginPath(); g.moveTo(40 + dx * 11, 32); g.bezierCurveTo(40 + dx * 22, 30, 40 + dx * 26, 14, 40 + dx * 20, 6); g.bezierCurveTo(40 + dx * 19, 16, 40 + dx * 14, 22, 40 + dx * 7, 25); g.closePath();
    g.fillStyle = qLinear(g, 40 - dx * 8, 30, 40 + dx * 26, 6, [[0, "rgb(120,92,64)"], [0.5, "rgb(206,184,146)"], [1, "rgb(60,48,34)"]]); g.fill();
  }

  g.beginPath(); g.ellipse(40, 46, 17, 21, 0, 0, Math.PI * 2);
  g.fillStyle = qLinear(g, 24, 26, 56, 68, [[0, "rgb(168,52,38)"], [0.5, "rgb(124,32,26)"], [1, "rgb(70,16,14)"]]); g.fill();
  g.save(); g.beginPath(); g.ellipse(40, 46, 17, 21, 0, 0, Math.PI * 2); g.clip();
  qSuave(g, 33, 34, 9, 8, "255,150,110", 0.22); qSuave(g, 54, 50, 8, 20, "0,0,0", 0.5);
  qFios(g, rnd, 90, 24, 26, 58, 68, 0.6, 3, 5, ["rgba(20,0,0,0.35)", "rgba(220,90,60,0.16)"], 0.5);
  g.fillStyle = "rgba(24,2,2,0.8)"; g.beginPath(); g.moveTo(22, 36); g.quadraticCurveTo(40, 32, 58, 36); g.lineTo(58, 40); g.quadraticCurveTo(40, 38, 22, 40); g.closePath(); g.fill();
  g.restore();
  qOlhoVermelho(g, 32, 42, 2, 0.5, 0.35); qOlhoVermelho(g, 48, 42, 2, 0.5, -0.35);
  qSuave(g, 38.6, 52, 1, 1, "0,0,0", 0.8); qSuave(g, 41.4, 52, 1, 1, "0,0,0", 0.8);
  g.beginPath(); g.moveTo(29, 56); g.quadraticCurveTo(40, 68, 51, 56); g.quadraticCurveTo(40, 59, 29, 56); g.fillStyle = "rgb(12,0,0)"; g.fill();
  qDentes(g, 31, 49, 57, 6, 5.5, [232, 222, 190], rnd);
  qDentes(g, 33, 47, 62.4, 4, -4, [220, 208, 176], rnd);
}

// Caveira envolta num capuz escuro, com o brilho vermelho nas órbitas.
function qMonstroCaveira(g, rnd) {
  // caveira envolta num capuz
  g.beginPath(); g.moveTo(8, 100); g.bezierCurveTo(10, 60, 14, 28, 40, 10); g.bezierCurveTo(66, 28, 70, 60, 72, 100); g.closePath();
  g.fillStyle = qLinear(g, 8, 10, 72, 100, [[0, "rgb(52,54,64)"], [1, "rgb(6,6,10)"]]); g.fill();
  qFios(g, rnd, 50, 8, 20, 72, 100, 1.5, 0.5, 26, ["rgba(110,112,126,0.22)", "rgba(0,0,0,0.5)"], 1.2);
  g.beginPath(); g.ellipse(40, 46, 19, 25, 0, 0, Math.PI * 2); g.fillStyle = "rgb(3,3,6)"; g.fill();
  g.beginPath(); g.ellipse(40, 43, 12.5, 15, 0, 0, Math.PI * 2);
  g.fillStyle = qLinear(g, 28, 28, 52, 58, [[0, "rgb(226,216,184)"], [0.6, "rgb(142,128,98)"], [1, "rgb(44,38,28)"]]); g.fill();
  g.fillStyle = qLinear(g, 32, 54, 48, 66, [[0, "rgb(190,178,146)"], [1, "rgb(60,52,38)"]]); g.fillRect(31, 54, 18, 11);
  qSuave(g, 28, 50, 4, 6, "30,24,16", 0.5); qSuave(g, 52, 50, 4, 6, "30,24,16", 0.5);
  g.fillStyle = "rgb(4,2,2)";
  g.beginPath(); g.ellipse(34, 42, 5, 5.8, -0.15, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(46, 42, 5, 5.8, 0.15, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(40, 49); g.lineTo(37.4, 56); g.lineTo(42.6, 56); g.closePath(); g.fill();
  qOlhoVermelho(g, 34, 43, 1.8, 0.8); qOlhoVermelho(g, 46, 43, 1.8, 0.8);
  g.fillStyle = "rgb(24,18,12)"; g.fillRect(31, 59, 18, 1.2);

  for (let k = 0; k < 8; k++) { g.fillStyle = "rgb(16,12,8)"; g.fillRect(32.2 + k * 2.2, 59, 0.5, 6); }

  g.strokeStyle = "rgba(30,24,14,0.7)"; g.lineWidth = 0.5; g.beginPath(); g.moveTo(44, 30); g.lineTo(41, 36); g.lineTo(43.5, 40); g.stroke();
}

// Espectro: só o capuz e dois olhos vermelhos na escuridão, com névoa embaixo.
function qMonstroEspectro(g, rnd) {
  // espectro: só o capuz e dois olhos na escuridão
  g.beginPath(); g.moveTo(12, 100); g.bezierCurveTo(10, 56, 18, 20, 40, 12); g.bezierCurveTo(62, 20, 70, 56, 68, 100); g.closePath();
  g.fillStyle = qLinear(g, 10, 10, 70, 100, [[0, "rgb(46,50,60)"], [0.6, "rgb(14,16,22)"], [1, "rgb(2,2,4)"]]); g.fill();
  qFios(g, rnd, 70, 10, 14, 70, 100, 1.45, 0.4, 30, ["rgba(130,136,150,0.2)", "rgba(0,0,0,0.6)"], 1.4);
  g.beginPath(); g.ellipse(40, 44, 14, 20, 0, 0, Math.PI * 2); g.fillStyle = "rgb(1,1,2)"; g.fill();
  qSuave(g, 40, 44, 16, 22, "0,0,0", 0.9);
  qOlhoVermelho(g, 34, 42, 2.1, 0.38, 0.3); qOlhoVermelho(g, 46, 42, 2.1, 0.38, -0.3);
  qSuave(g, 40, 90, 34, 12, "150,160,176", 0.22); qSuave(g, 22, 80, 12, 6, "150,160,176", 0.12);
}
