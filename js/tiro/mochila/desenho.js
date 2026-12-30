/* js/tiro/mochila/desenho.js
   Desenhos dos itens da mochila (64 x 64).
*/

// ----- Desenhos dos itens (64 x 64); devolve true se o tipo é da mochila -----

// Pinta o desenho 64x64 do item da mochila no canvas g; devolve true se o tipo é da mochila.
function tiroPintarItemDaMochila(g, tipo, quadro) {
  if (tipo === "granada") {
    g.fillStyle = "#1f2b17";
    g.beginPath();
    g.ellipse(32, 42, 13, 14, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#3d5a2a";
    g.beginPath();
    g.ellipse(30, 40, 11, 12, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(0,0,0,0.5)";
    g.lineWidth = 1;

    for (let i = -8; i <= 8; i += 6) {
      g.beginPath();
      g.moveTo(30 + i, 28);
      g.lineTo(30 + i, 52);
      g.stroke();
    }

    for (let j = 34; j <= 48; j += 7) {
      g.beginPath();
      g.moveTo(18, j);
      g.lineTo(42, j);
      g.stroke();
    }

    g.fillStyle = "#7d8590";
    g.fillRect(27, 24, 10, 6);
    g.fillStyle = "#b8bec8";
    g.fillRect(36, 23, 10, 3);
    g.strokeStyle = "#b8bec8";
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(25, 26, 4, 0, Math.PI * 2);
    g.stroke();

    return true;
  }

  if (tipo === "bomba") {
    g.fillStyle = "#2a2f1c";
    g.fillRect(12, 36, 40, 18);
    g.fillStyle = "#555e3a";
    g.fillRect(13, 37, 38, 6);
    g.fillStyle = "#0b0d08";
    g.fillRect(17, 44, 17, 7);
    g.fillStyle = quadro === 1 ? "#ff3b3b" : "#5a1414";
    g.fillRect(38, 45, 5, 5);
    g.fillStyle = "#37f27a";
    g.fillRect(45, 45, 3, 5);
    g.strokeStyle = "#e0b020";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(20, 36);
    g.lineTo(18, 30);
    g.lineTo(26, 28);
    g.stroke();
    g.strokeStyle = "#d04040";
    g.beginPath();
    g.moveTo(44, 36);
    g.lineTo(48, 29);
    g.stroke();

    return true;
  }

  if (tipo === "faca") {
    g.save();
    g.translate(32, 40);
    g.rotate(-0.7);
    g.fillStyle = "#5a3a22";
    g.fillRect(-20, -3, 14, 6);
    g.fillStyle = "#c9a227";
    g.fillRect(-7, -4, 3, 8);
    g.fillStyle = "#d9dee6";
    g.beginPath();
    g.moveTo(-4, -4);
    g.lineTo(18, -4);
    g.lineTo(24, 1);
    g.lineTo(-4, 4);
    g.closePath();
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.65)";
    g.fillRect(-3, -3, 20, 1.5);
    g.fillStyle = "rgba(60,70,85,0.6)";
    g.fillRect(-3, 1.5, 22, 2);
    g.restore();

    return true;
  }

  if (tipo === "atordoante") {
    g.fillStyle = "#3b4a63";
    g.fillRect(22, 28, 20, 26);
    g.fillStyle = "#59708f";
    g.fillRect(24, 28, 6, 26);
    g.fillStyle = "#f2c823";
    g.fillRect(22, 36, 20, 6);
    g.fillStyle = "#1a1f2a";
    g.fillRect(22, 36, 20, 1);
    g.fillRect(22, 41, 20, 1);
    g.fillStyle = "#7d8590";
    g.fillRect(27, 23, 10, 5);
    g.fillStyle = "#b8bec8";
    g.fillRect(36, 22, 9, 3);

    return true;
  }

  if (tipo === "explosao") {
    // quadros 0 a 5: bola de fogo que cresce, esfria e vira fumaça
    const f = Math.min(5, Math.max(0, quadro)) / 5;
    const r = 12 + f * 18;
    const grad = g.createRadialGradient(32, 32, 1, 32, 32, r);

    grad.addColorStop(0, `rgba(255,${240 - f * 60 | 0},${160 - f * 120 | 0},${1 - f * 0.4})`);
    grad.addColorStop(0.45, `rgba(255,${150 - f * 90 | 0},30,${0.9 - f * 0.45})`);
    grad.addColorStop(0.8, `rgba(${110 - f * 50 | 0},${50 - f * 20 | 0},30,${0.7 - f * 0.4})`);
    grad.addColorStop(1, "rgba(40,30,25,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(32, 32, r, 0, Math.PI * 2);
    g.fill();

    return true;
  }

  if (tipo === "clarao") {
    const f = Math.min(5, Math.max(0, quadro)) / 5;
    const grad = g.createRadialGradient(32, 32, 1, 32, 32, 30);

    grad.addColorStop(0, `rgba(255,255,255,${1 - f * 0.5})`);
    grad.addColorStop(0.35, `rgba(190,225,255,${0.8 - f * 0.5})`);
    grad.addColorStop(1, "rgba(120,180,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);

    return true;
  }

  return false;
}
