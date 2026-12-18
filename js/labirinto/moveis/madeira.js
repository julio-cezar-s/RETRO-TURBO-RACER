/* js/labirinto/moveis/madeira.js
   TEXTURAS DOS MÓVEIS (128×128, desenhadas por código): madeira clara, madeira escura, caixote de tábuas com
   diagonal e pregos, e as tábuas do barril. Usam o mesmo ruído do resto do labirinto (labRuido, em texturas.js).
*/

function labTexMadeira(base, semente) {
  return labFazerTextura((x, y) => {
    const veio = labRuido(x * 5, y, 64, semente) * 0.55 + labRuido(x * 11, y * 0.7, 32, semente + 1) * 0.45;
    const fio = labHash(x, y >> 3, semente + 2) > 0.93 ? 0.7 : 1;
    const f = (0.55 + veio * 0.9) * fio;

    return [base[0] * f, base[1] * f, base[2] * f];
  });
}

function labTexCaixote() {
  return labFazerTextura((x, y) => {
    const tabua = y >> 5;
    const ly = y & 31;
    const veio = labRuido(x * 2, y * 3, 64, 91) * 0.6 + labRuido(x * 6, y, 16, 92) * 0.4;
    let f = (0.55 + veio * 0.8) * (0.85 + labHash(tabua, 3, 90) * 0.3);

    if (ly < 2) f *= 0.3;
    else if (ly < 4) f *= 0.7;

    let r = 112 * f;
    let g = 76 * f;
    let b = 44 * f;

    // moldura e diagonal em tábuas mais escuras
    const borda = x < 9 || x > 118 || y < 9 || y > 118;
    const diagonal = Math.abs(x - y) < 8 || Math.abs(x + y - 127) < 8;

    if (borda || diagonal) {
      r *= 0.62;
      g *= 0.6;
      b *= 0.6;

      if (borda && (Math.abs(x - 4) < 2 || Math.abs(x - 123) < 2) && (Math.abs(y - 4) < 2 || Math.abs(y - 123) < 2 || Math.abs(y - 64) < 2)) {
        r = 170;
        g = 170;
        b = 175;
      }
    }

    return [r, g, b];
  });
}

function labTexBarril() {
  return labFazerTextura((x, y) => {
    const dogas = x % 16;
    const veio = labRuido(x, y * 0.5, 64, 95) * 0.6 + labRuido(x * 3, y * 0.4, 32, 96) * 0.4;
    let f = (0.5 + veio * 0.9) * (0.8 + labHash(x >> 4, 5, 94) * 0.4);

    if (dogas < 1 || dogas > 14) f *= 0.35;

    return [104 * f, 68 * f, 38 * f];
  });
}

function labTexCouro(base, semente) {
  return labFazerTextura((x, y) => {
    const f = 0.55 + labFbm(x, y, semente) * 0.9;
    const risco = labHash(x >> 1, y >> 4, semente) > 0.96 ? 0.7 : 1;

    return [base[0] * f * risco, base[1] * f * risco, base[2] * f * risco];
  });
}

// Tecido velho, bege e manchado (colchão e travesseiro)
function labTexTecido() {
  return labFazerTextura((x, y) => {
    const trama = ((x + y) & 3) === 0 ? 0.92 : 1;
    const mancha = labFbm(x * 0.8, y * 0.8, 97);
    const f = (0.6 + labFbm(x, y, 98) * 0.7) * trama * (mancha > 0.6 ? 0.55 : 1);

    return [150 * f, 138 * f, 112 * f];
  });
}

function labCriarTexturasDeMoveis() {
  return [labTexMadeira([118, 80, 48], 81), labTexMadeira([80, 52, 30], 83), labTexCaixote(), labTexBarril(), labTexCouro([110, 26, 26], 85), labTexCouro([36, 78, 48], 86), labTexTecido()];
}
