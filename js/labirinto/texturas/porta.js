/* js/labirinto/texturas/porta.js
   LABIRINTO: textura da porta de saída (madeira com ferragens e fechadura).
*/

// Porta de madeira reforçada com tiras de ferro, usada como saída do nível
function labTexPorta() {
  return labFazerTextura((x, y) => {
    const tabua = x >> 4;
    const lx = x & 15;
    const veio = labRuido(x * 4, y, 64, 51) * 0.6 + labRuido(x * 6, y * 0.4, 32, 52) * 0.4;
    let f = 0.7 + labHash(tabua, 2, 50) * 0.4;
    let r;
    let g;
    let b;

    f *= 0.65 + veio * 0.7;

    if (lx < 1 || lx > 14) f *= 0.4;

    r = 112 * f;
    g = 70 * f;
    b = 38 * f;

    // Faixas de ferro e rebites
    const faixa = (y > 18 && y < 32) || (y > 96 && y < 110);

    if (faixa) {
      const brilho = 0.55 + labRuido(x, y, 8, 53) * 0.6;

      r = 52 * brilho;
      g = 54 * brilho;
      b = 58 * brilho;

      if ((x % 16 === 8) && (y === 25 || y === 103)) {
        r = 130;
        g = 130;
        b = 135;
      }
    }

    // Placa da fechadura com um brilho dourado
    const dx = x - 64;
    const dy = y - 64;
    const d = Math.hypot(dx, dy);

    if (d < 13) {
      const brilho = 0.7 + (1 - d / 13) * 0.6;

      r = 190 * brilho;
      g = 150 * brilho;
      b = 50 * brilho;

      if (Math.hypot(dx, dy + 2) < 3.4 || (Math.abs(dx) < 1.8 && dy > 0 && dy < 9)) {
        r = 8;
        g = 6;
        b = 6;
      }
    }

    return [r, g, b];
  });
}
