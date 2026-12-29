/* js/labirinto/texturas/criatura-corpo.js
   LABIRINTO: figura da criatura (1/2): corpo, costelas, trapos e braços, cada parte numa função que desenha no canvas "g".
*/

// Corpo descarnado, cinza-pálido, com a silhueta das pernas
function labCriaturaCorpo(g) {
  // corpo descarnado, cinza-pálido, com costelas aparentes e trapos escuros
  const corpo = g.createLinearGradient(0, 40, 0, 256);

  corpo.addColorStop(0, "#9a9187");
  corpo.addColorStop(0.45, "#6d655e");
  corpo.addColorStop(1, "#2c2723");
  g.fillStyle = corpo;

  g.beginPath();
  g.moveTo(64, 58);
  g.bezierCurveTo(42, 66, 38, 96, 42, 130);
  g.bezierCurveTo(34, 170, 40, 210, 32, 252);
  g.lineTo(54, 252);
  g.lineTo(59, 190);
  g.lineTo(69, 190);
  g.lineTo(74, 252);
  g.lineTo(96, 252);
  g.bezierCurveTo(88, 210, 94, 170, 86, 130);
  g.bezierCurveTo(90, 96, 86, 66, 64, 58);
  g.closePath();
  g.fill();
}

// Costelas e veias vermelhas no tronco
function labCriaturaCostelas(g) {
  // costelas e veias
  g.strokeStyle = "rgba(25,15,15,0.75)";
  g.lineWidth = 2;

  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(64, 84 + i * 9);
    g.quadraticCurveTo(50, 88 + i * 9, 44, 82 + i * 9);
    g.moveTo(64, 84 + i * 9);
    g.quadraticCurveTo(78, 88 + i * 9, 84, 82 + i * 9);
    g.stroke();
  }

  g.strokeStyle = "rgba(120,20,25,0.6)";
  g.lineWidth = 1.2;

  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.moveTo(56 + i * 4, 66);
    g.bezierCurveTo(50 + i * 6, 100, 66 - i * 3, 130, 58 + i * 3, 170);
    g.stroke();
  }
}

// Trapos escuros da cintura para baixo
function labCriaturaTrapos(g) {
  // trapos da cintura para baixo
  g.fillStyle = "#17110f";
  g.beginPath();
  g.moveTo(38, 150);
  g.lineTo(92, 150);
  g.lineTo(96, 200);
  g.lineTo(88, 188);
  g.lineTo(82, 214);
  g.lineTo(72, 190);
  g.lineTo(62, 220);
  g.lineTo(54, 190);
  g.lineTo(44, 212);
  g.lineTo(36, 190);
  g.closePath();
  g.fill();
}

// Braços longos até os joelhos, com dedos em garra
function labCriaturaBracos(g) {
  // braços longos até os joelhos, dedos em garra
  g.lineCap = "round";

  for (const lado of [-1, 1]) {
    const x0 = 64 + lado * 26;

    g.strokeStyle = "#7d746b";
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(x0, 82);
    g.bezierCurveTo(64 + lado * 54, 120, 64 + lado * 52, 170, 64 + lado * 46, 214);
    g.stroke();

    g.strokeStyle = "#a79d90";
    g.lineWidth = 2.6;

    for (let d = -1; d <= 1; d++) {
      g.beginPath();
      g.moveTo(64 + lado * 46, 214);
      g.quadraticCurveTo(64 + lado * 46 + d * 6, 232, 64 + lado * 46 + d * 7 + lado * 2, 247);
      g.stroke();
    }
  }
}
