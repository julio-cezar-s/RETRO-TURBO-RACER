/* js/labirinto/texturas/chao-teto.js
   LABIRINTO: texturas do chão (lajota suja) e do teto (concreto manchado).
*/

// Chão de lajotas gastas e sujas
function labTexChao() {
  return labFazerTextura((x, y) => {
    const lx = x & 31;
    const ly = y & 31;
    const ladrilho = (x >> 5) + (y >> 5) * 4;
    const grao = labFbm(x, y, 61);
    let f = 0.55 + labHash(ladrilho, 1, 61) * 0.35;

    f *= 0.55 + grao * 0.9;

    if (lx < 2 || ly < 2) f *= 0.4;
    else if (lx > 29 || ly > 29) f *= 0.8;

    // manchas escuras e poças
    const mancha = labFbm(x * 0.7, y * 0.7, 66);

    if (mancha > 0.62) f *= 0.55;

    return [88 * f, 84 * f, 80 * f];
  });
}

// Teto escuro e manchado
function labTexTeto() {
  return labFazerTextura((x, y) => {
    const grao = labFbm(x, y, 71);
    let f = 0.45 + grao * 0.8;
    let r = 70 * f;
    let g = 66 * f;
    let b = 62 * f;

    if ((y & 63) < 6) {
      const madeira = 0.5 + labRuido(x * 3, y, 32, 72) * 0.6;

      r = 70 * madeira;
      g = 44 * madeira;
      b = 26 * madeira;
    }

    if (labFbm(x * 0.8, y * 0.8, 74) > 0.64) {
      r *= 0.6;
      g *= 0.7;
      b *= 0.6;
    }

    return [r, g, b];
  });
}
