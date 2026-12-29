/* js/labirinto/texturas/criatura-rosto.js
   LABIRINTO: figura da criatura (2/2): cabeça, órbitas, boca, olhos, granulado e a função que monta tudo.
*/

// Cabeça alongada, branca-doentia
function labCriaturaCabeca(g) {
  // cabeça alongada, branca-doentia
  const rosto = g.createRadialGradient(64, 38, 3, 64, 40, 36);

  rosto.addColorStop(0, "#e6e0d2");
  rosto.addColorStop(0.65, "#b3aa9b");
  rosto.addColorStop(1, "#5b524a");
  g.fillStyle = rosto;
  g.beginPath();
  g.ellipse(64, 40, 21, 35, -0.06, 0, Math.PI * 2);
  g.fill();
}

// Órbitas fundas dos olhos
function labCriaturaOrbitas(g) {
  // órbitas fundas
  g.fillStyle = "#0b0304";
  g.beginPath();
  g.ellipse(54, 34, 7.5, 10, -0.28, 0, Math.PI * 2);
  g.ellipse(74, 34, 7.5, 10, 0.28, 0, Math.PI * 2);
  g.fill();
}

// Boca escancarada com dentes
function labCriaturaBoca(g) {
  // boca escancarada com dentes
  g.fillStyle = "#1a0305";
  g.beginPath();
  g.moveTo(48, 54);
  g.quadraticCurveTo(64, 92, 80, 54);
  g.quadraticCurveTo(64, 62, 48, 54);
  g.fill();
  g.fillStyle = "#efe7d2";

  for (let i = 0; i < 7; i++) {
    const x = 50 + i * 4.6;

    g.beginPath();
    g.moveTo(x - 1.6, 56);
    g.lineTo(x + 1.6, 56);
    g.lineTo(x, 56 + 6 + (i % 2) * 3);
    g.fill();
  }
}

// Olhos acesos (vermelho vivo, marcados como luminosos) com brilho em volta
function labCriaturaOlhos(g) {
  // olhos acesos (vermelho vivo: marcados como luminosos) com brilho em volta
  const halo = g.createRadialGradient(54, 34, 1, 54, 34, 10);

  halo.addColorStop(0, "rgba(255,60,40,1)");
  halo.addColorStop(1, "rgba(255,60,40,0)");
  g.fillStyle = halo;
  g.beginPath();
  g.arc(54, 34, 10, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(74, 34, 10, 0, Math.PI * 2);
  g.fillStyle = (() => {
    const h2 = g.createRadialGradient(74, 34, 1, 74, 34, 10);

    h2.addColorStop(0, "rgba(255,60,40,1)");
    h2.addColorStop(1, "rgba(255,60,40,0)");

    return h2;
  })();
  g.fill();

  g.fillStyle = "#ff2a1a";
  g.beginPath();
  g.ellipse(54, 34, 3.6, 2.8, -0.28, 0, Math.PI * 2);
  g.ellipse(74, 34, 3.6, 2.8, 0.28, 0, Math.PI * 2);
  g.fill();
}

// Granulado de pele e sujeira (muda um pouco o tom de cada pixel)
function labCriaturaGranulado(g) {
  // granulado de pele e sujeira
  const img = g.getImageData(0, 0, 128, 256);
  const d = img.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue;

    const ruido = 0.82 + Math.random() * 0.36;

    if (!(d[i] > 230 && d[i + 1] < 90)) {
      d[i] = Math.min(255, d[i] * ruido);
      d[i + 1] = Math.min(255, d[i + 1] * ruido);
      d[i + 2] = Math.min(255, d[i + 2] * ruido);
    }
  }

  g.putImageData(img, 0, 0);
}

// Desenha a criatura (128x256) num canvas escondido, parte por parte, e devolve a figura com os olhos luminosos
function labDesenharCriatura() {
  const c = document.createElement("canvas");

  c.width = 128;
  c.height = 256;

  const g = c.getContext("2d");

  labCriaturaCorpo(g);
  labCriaturaCostelas(g);
  labCriaturaTrapos(g);
  labCriaturaBracos(g);
  labCriaturaCabeca(g);
  labCriaturaOrbitas(g);
  labCriaturaBoca(g);
  labCriaturaOlhos(g);
  labCriaturaGranulado(g);

  return labCanvasParaSprite(c, (r, gg, b) => r > 220 && gg < 90 && b < 70);
}
