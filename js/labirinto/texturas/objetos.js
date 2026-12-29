/* js/labirinto/texturas/objetos.js
   LABIRINTO: figuras da chave dourada e da pilha da lanterna.
*/

// Chave dourada (64x64)
function labDesenharChave() {
  const c = document.createElement("canvas");

  c.width = 64;
  c.height = 64;

  const g = c.getContext("2d");
  const ouro = g.createLinearGradient(10, 10, 54, 54);

  ouro.addColorStop(0, "#fff3a6");
  ouro.addColorStop(0.5, "#e2b43a");
  ouro.addColorStop(1, "#8d6410");
  g.strokeStyle = ouro;
  g.fillStyle = ouro;
  g.lineWidth = 6;
  g.lineCap = "round";

  g.beginPath();
  g.arc(20, 22, 11, 0, Math.PI * 2);
  g.stroke();

  g.beginPath();
  g.moveTo(28, 30);
  g.lineTo(52, 54);
  g.stroke();

  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(42, 44);
  g.lineTo(50, 36);
  g.moveTo(48, 50);
  g.lineTo(56, 42);
  g.stroke();

  return labCanvasParaSprite(c, () => true);
}

// Pilha da lanterna (64x64)
function labDesenharPilha() {
  const c = document.createElement("canvas");

  c.width = 64;
  c.height = 64;

  const g = c.getContext("2d");

  g.fillStyle = "#2c8f3f";
  g.fillRect(20, 14, 24, 42);
  g.fillStyle = "#e9e6dc";
  g.fillRect(20, 14, 24, 10);
  g.fillStyle = "#c9c4b4";
  g.fillRect(28, 8, 8, 6);
  g.fillStyle = "#101010";
  g.fillRect(20, 34, 24, 5);
  g.fillStyle = "#9dffb0";
  g.fillRect(24, 28, 4, 24);

  return labCanvasParaSprite(c, () => true);
}
