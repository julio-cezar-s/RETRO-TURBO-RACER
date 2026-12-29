/* js/tiro/dados/texturas-piso.js
   TIRO: textura do piso (laje de concreto) e do teto (placas com faixas de luz).
*/

// Piso (laje de concreto com juntas e manchas) e teto (placas com faixas de luz): lidos pixel a pixel pelo motor
function tiroCriarTexturasDePiso() {
  if (tiroTexturasDePiso) return tiroTexturasDePiso;

  tiroTexturasDePiso = {};

  try {
    let c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
    let g = c.getContext("2d");
    let r = tiroSorteio(55);

    g.fillStyle = "#3d414d";
    g.fillRect(0, 0, 128, 128);
    tiroGraos(g, r, 1400, 0.16);

    for (let i = 0; i < 6; i++) {
      const mancha = g.createRadialGradient(r() * 128, r() * 128, 2, r() * 128, r() * 128, 30);

      mancha.addColorStop(0, "rgba(0,0,0,0.12)");
      mancha.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = mancha;
      g.fillRect(0, 0, 128, 128);
    }

    g.fillStyle = "rgba(0,0,0,0.65)";
    g.fillRect(0, 0, 128, 2.5);
    g.fillRect(0, 0, 2.5, 128);
    g.fillStyle = "rgba(255,255,255,0.14)";
    g.fillRect(0, 2.5, 128, 1.2);
    g.fillRect(2.5, 0, 1.2, 128);
    tiroTexturasDePiso.piso = g.getImageData(0, 0, 128, 128).data;

    c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
    g = c.getContext("2d");
    r = tiroSorteio(66);
    g.fillStyle = "#1d2132";
    g.fillRect(0, 0, 128, 128);
    tiroGraos(g, r, 700, 0.12);
    g.fillStyle = "rgba(0,0,0,0.7)";
    g.fillRect(0, 0, 128, 2.5);
    g.fillRect(0, 0, 2.5, 128);

    // luminária: faixa clara no meio da placa
    const luz = g.createLinearGradient(0, 40, 0, 88);

    luz.addColorStop(0, "#9fb8d6");
    luz.addColorStop(0.5, "#f2f8ff");
    luz.addColorStop(1, "#9fb8d6");
    g.fillStyle = luz;
    g.fillRect(24, 48, 80, 32);
    g.strokeStyle = "#0b0d16";
    g.lineWidth = 2;
    g.strokeRect(24, 48, 80, 32);
    tiroTexturasDePiso.teto = g.getImageData(0, 0, 128, 128).data;
  } catch (erro) {
    tiroTexturasDePiso = {};    // sem textura: o motor usa o degradê simples
  }

  return tiroTexturasDePiso;
}
