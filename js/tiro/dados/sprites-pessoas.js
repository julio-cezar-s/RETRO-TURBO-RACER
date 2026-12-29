/* js/tiro/dados/sprites-pessoas.js
   TIRO: desenho das pessoas (capanga e soldado): contorno, cabeça, corpo caído, capanga e soldado.
*/

// Os dois inimigos são pessoas, vistas de frente: o CAPANGA ("drone" no código) corre e bate; o SOLDADO
// ("atirador") mira de longe. Quadros: 0 e 1 = andando · 2 = ataque · 3 = caído.
function tiroPoligono(g, pontos, cor, contorno = "rgba(0,0,0,0.55)") {
  g.beginPath();
  pontos.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fillStyle = cor;
  g.fill();
  g.lineWidth = 1;
  g.strokeStyle = contorno;
  g.stroke();
}

function tiroPintarCabeca(g, cx, cy, quadro, soldado) {
  // pescoço e rosto
  g.fillStyle = "#c58f68";
  g.fillRect(cx - 2, cy + 6, 4, 4);
  g.fillStyle = "#e3b08a";
  g.beginPath();
  g.ellipse(cx, cy, 6.5, 7.5, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "rgba(120,60,30,0.25)";
  g.beginPath();
  g.ellipse(cx + 3, cy + 1, 3.5, 6.5, 0, 0, Math.PI * 2);
  g.fill();

  // sobrancelhas bravas, olhos e boca
  g.strokeStyle = "#2a1a12";
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(cx - 5, cy - 3.5); g.lineTo(cx - 1, cy - 1.5);
  g.moveTo(cx + 5, cy - 3.5); g.lineTo(cx + 1, cy - 1.5);
  g.stroke();
  g.fillStyle = quadro === 2 ? "#ffffff" : "#1b1b22";
  g.fillRect(cx - 4, cy - 1, 2.6, 2.4);
  g.fillRect(cx + 1.4, cy - 1, 2.6, 2.4);
  g.fillStyle = "#6b2420";
  g.fillRect(cx - 2, cy + 3.5, 4, quadro === 2 ? 2.6 : 1.2);

  if (soldado) {
    // capacete verde com viseira e jugular
    g.fillStyle = "#4b5d3a";
    g.beginPath();
    g.ellipse(cx, cy - 2.5, 8, 6.2, 0, Math.PI, 0);
    g.fill();
    g.fillStyle = "#33432a";
    g.fillRect(cx - 8.4, cy - 3, 16.8, 2.4);
    g.fillStyle = "#6f8457";
    g.beginPath();
    g.ellipse(cx - 2, cy - 5.5, 3.4, 1.4, -0.3, 0, Math.PI * 2);
    g.fill();
  } else {
    // touca preta e faixa vermelha
    g.fillStyle = "#23232c";
    g.beginPath();
    g.ellipse(cx, cy - 3, 7.4, 5.6, 0, Math.PI, 0);
    g.fill();
    g.fillStyle = "#c4252f";
    g.fillRect(cx - 7.2, cy - 3.6, 14.4, 2.2);
  }
}

function tiroPintarCaido(g, soldado) {
  // pessoa deitada no chão
  g.fillStyle = "rgba(0,0,0,0.35)";
  g.beginPath();
  g.ellipse(32, 58, 26, 4, 0, 0, Math.PI * 2);
  g.fill();
  tiroPoligono(g, [[16, 46], [46, 44], [50, 56], [16, 56]], soldado ? "#56683f" : "#a8262f");
  tiroPoligono(g, [[44, 47], [60, 50], [60, 56], [46, 56]], soldado ? "#3b4a2f" : "#2c3e6b");
  g.fillStyle = soldado ? "#14110d" : "#f2f2f2";
  g.fillRect(58, 52, 5, 4);
  g.fillStyle = "#e3b08a";
  g.beginPath();
  g.arc(11, 50, 7, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = soldado ? "#4b5d3a" : "#23232c";
  g.beginPath();
  g.arc(11, 47, 7, Math.PI, 0);
  g.fill();
  g.fillStyle = "#b01020";
  g.beginPath();
  g.arc(24, 51, 5, 0, Math.PI * 2);
  g.fill();
}

function tiroPintarDrone(g, quadro) {
  if (quadro === 3) return tiroPintarCaido(g, false);

  const passo = quadro === 1 ? 4 : 0;

  // pernas (jeans) e tênis
  tiroPoligono(g, [[23, 41], [32, 41], [31, 61 - passo], [22, 61 - passo]], "#2c3e6b");
  tiroPoligono(g, [[32, 41], [41, 41], [42, 61 + passo - 4], [33, 61 + passo - 4]], "#34497e");
  g.fillStyle = "#f2f2f2";
  g.fillRect(20, 60 - passo, 12, 3);
  g.fillRect(32, 57 + passo, 12, 3);

  // braços: em guarda; no ataque, os punhos vêm para cima de quem olha
  if (quadro === 2) {
    tiroPoligono(g, [[17, 22], [22, 24], [22, 33], [18, 33]], "#8e1d26");
    tiroPoligono(g, [[47, 22], [42, 24], [42, 33], [46, 33]], "#8e1d26");
    g.fillStyle = "#e3b08a";
    g.beginPath(); g.arc(20, 36, 6, 0, Math.PI * 2); g.arc(44, 36, 6, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(0,0,0,0.5)"; g.lineWidth = 1;
    g.beginPath(); g.arc(20, 36, 6, 0, Math.PI * 2); g.arc(44, 36, 6, 0, Math.PI * 2); g.stroke();
  } else {
    tiroPoligono(g, [[16, 22], [22, 23], [21, 38 - passo], [15, 37 - passo]], "#8e1d26");
    tiroPoligono(g, [[48, 22], [42, 23], [43, 36 + passo], [49, 35 + passo]], "#8e1d26");
    g.fillStyle = "#e3b08a";
    g.beginPath(); g.arc(18, 39 - passo, 3.4, 0, Math.PI * 2); g.arc(46, 38 + passo, 3.4, 0, Math.PI * 2); g.fill();
  }

  // moletom vermelho
  tiroPoligono(g, [[20, 21], [44, 21], [43, 42], [21, 42]], "#b3262e");
  g.fillStyle = "#8a1b23";
  g.fillRect(21, 36, 22, 6);
  g.fillStyle = "#e8c8c8";
  g.fillRect(31, 22, 1.4, 9);
  g.fillRect(34, 22, 1.4, 9);

  tiroPintarCabeca(g, 32, 11, quadro, false);
}

function tiroPintarAtirador(g, quadro) {
  if (quadro === 3) return tiroPintarCaido(g, true);

  const passo = quadro === 1 ? 3 : 0;

  // pernas de camuflado e coturnos
  tiroPoligono(g, [[23, 41], [32, 41], [31, 60 - passo], [22, 60 - passo]], "#3b4a2f");
  tiroPoligono(g, [[32, 41], [41, 41], [42, 60 + passo - 3], [33, 60 + passo - 3]], "#44563a");
  g.fillStyle = "#16130f";
  g.fillRect(20, 59 - passo, 13, 4);
  g.fillRect(32, 56 + passo, 13, 4);

  // colete
  tiroPoligono(g, [[19, 21], [45, 21], [44, 43], [20, 43]], "#56683f");
  tiroPoligono(g, [[24, 23], [40, 23], [39, 37], [25, 37]], "#6c8150");
  g.fillStyle = "#2b2a24";
  g.fillRect(20, 39, 24, 3);
  g.fillStyle = "#cfc27a";
  g.fillRect(27, 25, 4, 3);
  g.fillRect(33, 25, 4, 3);

  // braços esticados segurando o fuzil, que aponta para quem olha
  tiroPoligono(g, [[15, 22], [21, 23], [30, 34], [26, 38]], "#4b5d3a");
  tiroPoligono(g, [[49, 22], [43, 23], [36, 33], [40, 37]], "#4b5d3a");
  tiroPoligono(g, [[27, 26], [38, 26], [40, 40], [25, 40]], "#26282d");
  tiroPoligono(g, [[29, 28], [36, 28], [37, 38], [28, 38]], "#3c4048");
  g.fillStyle = "#e3b08a";
  g.beginPath(); g.arc(28, 37, 3, 0, Math.PI * 2); g.arc(37, 36, 3, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#07080a";
  g.beginPath(); g.arc(32.5, 29, 3.4, 0, Math.PI * 2); g.fill();

  tiroPintarCabeca(g, 32, 11, quadro, true);

  // clarão do tiro na boca do fuzil
  if (quadro === 2) {
    g.fillStyle = "#ffd23f";
    g.beginPath();

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = i % 2 === 0 ? 11 : 4;

      g.lineTo(32.5 + Math.cos(a) * r, 29 + Math.sin(a) * r);
    }

    g.closePath();
    g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath(); g.arc(32.5, 29, 3.4, 0, Math.PI * 2); g.fill();
  }
}
