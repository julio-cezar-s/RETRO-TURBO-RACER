/* js/labirinto/texturas/paredes.js
   LABIRINTO: texturas das paredes de tijolo (com ou sem sangue) e de pedra (seca ou úmida).
*/

// Parede de tijolo; "sangue" liga as manchas vermelhas escorrendo
function labTexTijolo(cor, semente, sangue) {
  return labFazerTextura((x, y) => {
    const linha = y >> 4;
    const xx = (x + (linha & 1 ? 16 : 0)) % LAB_TEX;
    const tijolo = (xx >> 5) + linha * 4;
    const lx = xx & 31;
    const ly = y & 15;
    const grao = labFbm(x, y, semente);
    let f;
    let r;
    let g;
    let b;

    if (lx < 2 || ly < 2) {
      f = 0.55 + grao * 0.5;
      r = 62 * f;
      g = 58 * f;
      b = 54 * f;
    } else {
      f = 0.72 + labHash(tijolo, 7, semente) * 0.5;
      f *= 0.7 + grao * 0.6;

      if (lx < 4 || ly < 4) f *= 0.86;
      if (lx > 28 || ly > 13) f *= 0.9;

      r = cor[0] * f;
      g = cor[1] * f;
      b = cor[2] * f;

      if (labHash(x, y, semente + 9) > 0.96) {
        r *= 0.7;
        g *= 0.7;
        b *= 0.7;
      }
    }

    if (sangue) {
      const comprimento = 20 + labHash(x >> 2, 3, semente) * 90;
      const sk = labHash(x >> 2, 11, semente);

      if (sk > 0.45 && y < comprimento) {
        const forca = Math.min(1, (comprimento - y) / 30 + 0.3) * (0.7 + grao * 0.5);

        r = r * (1 - forca) + 120 * forca;
        g = g * (1 - forca) + 8 * forca;
        b = b * (1 - forca) + 10 * forca;
      }
    }

    return [r, g, b];
  });
}

// Parede de pedra em blocos; "umida" deixa mais escura, com brilho e limo
function labTexPedra(umida) {
  return labFazerTextura((x, y) => {
    const linha = y >> 5;
    const xx = (x + (linha & 1 ? 32 : 0)) % LAB_TEX;
    const bloco = (xx >> 6) + linha * 2;
    const lx = xx & 63;
    const ly = y & 31;
    const grao = labFbm(x, y, 21);
    let f = 0.62 + labHash(bloco, 5, 21) * 0.28;
    let r;
    let g;
    let b;

    f *= 0.6 + grao * 0.8;

    if (lx < 2 || ly < 2) f *= 0.45;
    else if (lx < 4 || ly < 4) f *= 0.8;

    r = 104 * f;
    g = 106 * f;
    b = 112 * f;

    if (umida) {
      const veio = labRuido(x * 3, y, 32, 31);
      const escorre = Math.max(0, veio - 0.42) * 2.4 * (0.4 + y / LAB_TEX);
      const musgo = labFbm(x, y + 40, 41) > 0.58 ? 0.55 : 0;
      const m = Math.min(1, escorre * 0.8 + musgo);

      r = r * (1 - m * 0.5) - m * 12;
      g = g * (1 - m * 0.2) + m * 10;
      b = b * (1 - m * 0.45) - m * 8;
      r *= 1 - escorre * 0.35;
      g *= 1 - escorre * 0.25;
      b *= 1 - escorre * 0.25;
    }

    return [r, g, b];
  });
}
