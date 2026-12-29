/* js/labirinto/quadros/monstros-b.js
   QUADROS NAS PAREDES: os quatro últimos monstros (aranha, lobisomem, tentáculos e morto-vivo). Mesmos parâmetros de monstros-a.js.
*/

// Aranha enorme: pernas peludas, abdômen, oito olhos e as presas.
function qMonstroAranha(g, rnd) {
  // aranha enorme
  g.strokeStyle = "rgba(210,210,216,0.18)"; g.lineWidth = 0.4;

  for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(34 + k * 6, 100); g.stroke(); }

  for (const dx of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const y0 = 40 + k * 4;
      const jx = 40 + dx * (22 + k * 2);
      const jy = 14 + k * 8;

      g.lineCap = "round";
      g.strokeStyle = "rgb(18,12,10)"; g.lineWidth = 3.2;
      g.beginPath(); g.moveTo(40 + dx * 7, y0); g.quadraticCurveTo(40 + dx * 14, jy - 6, jx, jy); g.lineTo(40 + dx * 36, 70 + k * 6); g.stroke();
      g.strokeStyle = "rgba(190,150,110,0.35)"; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(40 + dx * 7 - 1, y0 - 1); g.quadraticCurveTo(40 + dx * 14 - 1, jy - 7, jx - 1, jy - 1); g.stroke();
    }
  }

  g.beginPath(); g.ellipse(40, 70, 18, 22, 0, 0, Math.PI * 2);
  g.fillStyle = qLinear(g, 22, 50, 58, 92, [[0, "rgb(98,70,50)"], [0.5, "rgb(46,30,22)"], [1, "rgb(8,5,4)"]]); g.fill();
  g.save(); g.beginPath(); g.ellipse(40, 70, 18, 22, 0, 0, Math.PI * 2); g.clip();
  qFios(g, rnd, 160, 20, 48, 60, 94, 1.6, 2.4, 5, ["rgba(190,150,100,0.35)", "rgba(10,6,4,0.6)"], 0.5);
  qSuave(g, 36, 62, 6, 8, "255,190,120", 0.18);
  g.restore();
  g.beginPath(); g.ellipse(40, 42, 12.5, 11, 0, 0, Math.PI * 2);
  g.fillStyle = qLinear(g, 28, 30, 52, 54, [[0, "rgb(112,82,58)"], [1, "rgb(16,10,8)"]]); g.fill();
  qFios(g, rnd, 60, 28, 32, 52, 53, 1.57, 1.8, 4, ["rgba(210,170,120,0.35)", "rgba(10,6,4,0.6)"], 0.5);
  qOlhoVermelho(g, 34.5, 39, 2.5, 0.85); qOlhoVermelho(g, 45.5, 39, 2.5, 0.85);
  qOlhoVermelho(g, 29.5, 42.5, 1.5, 0.85); qOlhoVermelho(g, 50.5, 42.5, 1.5, 0.85);

  for (const dx of [-1, 1]) { qOlhoVermelho(g, 38 + dx * 2, 44.4, 0.9, 0.85); qOlhoVermelho(g, 40 + dx * 7, 35.6, 0.9, 0.85); }

  for (const dx of [-1, 1]) {
    g.beginPath(); g.moveTo(40 + dx * 3, 48); g.quadraticCurveTo(40 + dx * 8, 54, 40 + dx * 4, 59); g.quadraticCurveTo(40 + dx * 4.6, 54, 40 + dx * 1, 49); g.closePath();
    g.fillStyle = qLinear(g, 40, 48, 40, 59, [[0, "rgb(70,44,30)"], [1, "rgb(224,208,170)"]]); g.fill();
  }
}

// Lobisomem: pelagem em pinceladas, focinho claro, orelhas pontudas e dentes.
function qMonstroLobisomem(g, rnd) {
  // lobisomem
  for (const dx of [-1, 1]) {
    g.beginPath(); g.moveTo(40 + dx * 10, 30); g.lineTo(40 + dx * 17, 8); g.lineTo(40 + dx * 21, 36); g.closePath();
    g.fillStyle = qRgb([66, 46, 30]); g.fill();
    g.beginPath(); g.moveTo(40 + dx * 12, 30); g.lineTo(40 + dx * 17, 14); g.lineTo(40 + dx * 19, 33); g.closePath(); g.fillStyle = "rgba(24,10,8,0.8)"; g.fill();
  }

  qMassa(g, rnd, () => { g.beginPath(); g.moveTo(12, 100); g.bezierCurveTo(14, 76, 24, 66, 32, 62); g.lineTo(48, 62); g.bezierCurveTo(56, 66, 66, 76, 68, 100); g.closePath(); }, "rgb(52,38,26)", ["rgba(120,92,62,0.6)", "rgba(10,6,4,0.7)"], 1.4, 0.8, 160, 9, 0.7);
  qMassa(g, rnd, () => { g.beginPath(); g.ellipse(40, 42, 17.5, 21, 0, 0, Math.PI * 2); }, "rgb(92,68,46)", ["rgba(160,124,86,0.7)", "rgba(30,20,12,0.8)", "rgba(70,50,34,0.8)"], 1.57, 3.4, 420, 7, 0.55);
  qSuave(g, 54, 46, 9, 22, "0,0,0", 0.5);
  qSuave(g, 40, 56, 9, 10, "168,138,100", 0.9);
  qFios(g, rnd, 80, 32, 48, 48, 64, 1.57, 1.4, 5, ["rgba(210,180,140,0.5)", "rgba(80,56,36,0.7)"], 0.5);
  g.fillStyle = "rgb(8,6,6)"; g.beginPath(); g.ellipse(40, 50, 3.6, 2.4, 0, 0, Math.PI * 2); g.fill(); qSuave(g, 39, 49.4, 1.2, 0.7, "255,255,255", 0.4);
  g.beginPath(); g.moveTo(31, 57); g.quadraticCurveTo(40, 68, 49, 57); g.quadraticCurveTo(40, 60, 31, 57); g.fillStyle = "rgb(30,4,4)"; g.fill();
  qDentes(g, 32.5, 47.5, 58, 6, 5, [236,226,196], rnd);
  qDentes(g, 34, 46, 63, 4, -3.6, [226,214,184], rnd);
  qSuave(g, 31, 38, 6, 3.5, "10,6,4", 0.8, 0.3); qSuave(g, 49, 38, 6, 3.5, "10,6,4", 0.8, -0.3);
  qOlhoVermelho(g, 32, 40, 1.7, 0.6, 0.3); qOlhoVermelho(g, 48, 40, 1.7, 0.6, -0.3);
}

// Horror de tentáculos com a cabeça cheia de olhos e uma boca em círculo de dentes.
function qMonstroTentaculos(g, rnd) {
  // horror de tentáculos e muitos olhos
  for (let k = 0; k < 7; k++) {
    const x0 = 24 + k * 5.4;
    const x1 = 6 + k * 11 + (rnd() - 0.5) * 6;

    g.lineCap = "round";
    g.strokeStyle = qLinear(g, x0, 56, x1, 100, [[0, "rgb(92,60,110)"], [1, "rgb(14,8,20)"]]); g.lineWidth = 5.4 - (k % 3) * 0.8;
    g.beginPath(); g.moveTo(x0, 56); g.bezierCurveTo(x0 + (k % 2 ? 14 : -14), 68, x1 - (k % 2 ? 12 : -12), 80, x1, 100); g.stroke();
    g.strokeStyle = "rgba(210,170,230,0.28)"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x0 - 1, 57); g.bezierCurveTo(x0 + (k % 2 ? 14 : -14) - 1, 68, x1 - (k % 2 ? 12 : -12) - 1, 80, x1 - 1, 100); g.stroke();
  }

  g.beginPath(); g.ellipse(40, 38, 19, 19, 0, 0, Math.PI * 2);
  g.fillStyle = qLinear(g, 24, 20, 58, 58, [[0, "rgb(142,98,160)"], [0.5, "rgb(84,50,100)"], [1, "rgb(18,8,26)"]]); g.fill();
  g.save(); g.beginPath(); g.ellipse(40, 38, 19, 19, 0, 0, Math.PI * 2); g.clip();
  qFios(g, rnd, 60, 22, 20, 58, 58, 0.5, 3, 5, ["rgba(30,10,40,0.35)", "rgba(210,170,230,0.16)"], 0.6);
  qSuave(g, 32, 26, 8, 5, "255,235,255", 0.35, -0.4); qSuave(g, 54, 46, 9, 20, "0,0,0", 0.5);
  g.restore();
  qOlhoVermelho(g, 40, 32, 3.4, 0.9); qOlhoVermelho(g, 29, 38, 1.8, 0.9); qOlhoVermelho(g, 51, 38, 1.8, 0.9);
  qOlhoVermelho(g, 33, 24, 1.2, 0.9); qOlhoVermelho(g, 47, 24, 1.2, 0.9); qOlhoVermelho(g, 34, 46, 1.4, 0.9); qOlhoVermelho(g, 46, 46, 1.4, 0.9);
  g.beginPath(); g.ellipse(40, 54, 8, 3, 0, 0, Math.PI * 2); g.fillStyle = "rgb(16,2,10)"; g.fill();
  qDentes(g, 33, 47, 52.8, 10, 3, [220, 210, 196], rnd);
  qDentes(g, 33, 47, 55.4, 10, -2.4, [220, 210, 196], rnd);
}

// Morto-vivo apodrecido: pele manchada, bochecha rasgada mostrando a mandíbula, um olho vermelho.
function qMonstroMortoVivo(g, rnd) {
  // morto-vivo apodrecido
  qMassa(g, rnd, () => { g.beginPath(); g.moveTo(14, 100); g.bezierCurveTo(16, 80, 26, 70, 33, 65); g.lineTo(47, 65); g.bezierCurveTo(54, 70, 64, 80, 66, 100); g.closePath(); }, "rgb(40,38,30)", ["rgba(104,98,76,0.4)", "rgba(8,8,6,0.7)"], 1.2, 1.2, 60, 14, 1);
  g.fillStyle = "rgba(16,16,12,0.9)"; g.beginPath(); g.moveTo(30, 66); g.lineTo(34, 76); g.lineTo(38, 68); g.lineTo(40, 80); g.lineTo(44, 67); g.lineTo(50, 74); g.lineTo(50, 66); g.closePath(); g.fill();
  g.beginPath(); g.ellipse(40, 44, 14.5, 19.5, 0, 0, Math.PI * 2);
  g.fillStyle = qLinear(g, 26, 24, 54, 64, [[0, "rgb(146,150,118)"], [0.55, "rgb(108,112,86)"], [1, "rgb(64,68,50)"]]); g.fill();
  g.save(); g.beginPath(); g.ellipse(40, 44, 14.5, 19.5, 0, 0, Math.PI * 2); g.clip();
  qSuave(g, 36, 30, 9, 9, "230,230,190", 0.22); qSuave(g, 53, 48, 7, 20, "0,0,0", 0.5);
  qSuave(g, 30, 54, 5, 6, "70,74,40", 0.5); qSuave(g, 48, 32, 4, 5, "92,40,34", 0.55); qSuave(g, 44, 58, 6, 4, "50,20,16", 0.5);
  qFios(g, rnd, 70, 26, 24, 54, 64, 1.4, 2.4, 5, ["rgba(40,46,30,0.4)", "rgba(190,190,150,0.15)", "rgba(80,16,12,0.35)"], 0.5);
  // bochecha rasgada mostrando a mandíbula
  g.fillStyle = "rgb(18,4,4)"; g.beginPath(); g.moveTo(26, 52); g.lineTo(34, 54); g.lineTo(34, 62); g.lineTo(27, 60); g.closePath(); g.fill();
  g.restore();
  g.fillStyle = "rgb(214,204,170)"; for (let k = 0; k < 4; k++) g.fillRect(27.4 + k * 1.7, 55 + (k % 2) * 0.4, 1.1, 4.4);
  qSuave(g, 33, 40, 5.6, 4.4, "2,2,2", 0.95); qSuave(g, 47, 40, 5, 4, "6,4,2", 0.8);
  qOlhoVermelho(g, 47, 40, 1.6, 0.7);
  g.fillStyle = "rgba(8,6,6,0.9)"; g.beginPath(); g.moveTo(40, 46); g.lineTo(38.2, 53); g.lineTo(40, 52); g.lineTo(41.8, 53); g.closePath(); g.fill();
  g.strokeStyle = "rgba(14,6,4,0.9)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(34, 60); g.quadraticCurveTo(41, 62.5, 48, 59.5); g.stroke();
  g.strokeStyle = "rgba(90,8,8,0.55)"; g.lineWidth = 1;

  for (let k = 0; k < 4; k++) { const x = 34 + k * 4; g.beginPath(); g.moveTo(x, 60); g.lineTo(x + (rnd() - 0.5) * 2, 66 + rnd() * 8); g.stroke(); }

  g.strokeStyle = "rgba(26,22,16,0.8)"; g.lineWidth = 0.6;

  for (let k = 0; k < 9; k++) { const x = 27 + rnd() * 26; g.beginPath(); g.moveTo(x, 26 + rnd() * 3); g.quadraticCurveTo(x + (rnd() - 0.5) * 8, 20, x + (rnd() - 0.5) * 12, 14 + rnd() * 8); g.stroke(); }
}
