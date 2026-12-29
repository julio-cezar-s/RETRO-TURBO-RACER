/* js/labirinto/texturas/base.js
   LABIRINTO: ferramentas das texturas: tamanho (128x128), ruído repetível, empacotar cor e criar uma textura a partir de uma função.
*/

const LAB_TEX = 128;

// Número pseudoaleatório fixo (0 a 1) para o ponto (x, y) e a semente s: o mesmo ponto sempre dá o mesmo valor
function labHash(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0;

  h = Math.imul(h ^ (h >>> 13), 1274126177);

  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Ruído de valor que se repete a cada 128 pixels (a textura emenda sem costura); "c" = tamanho da célula em pixels
function labRuido(x, y, c, s) {
  const n = LAB_TEX / c;
  const gx = x / c;
  const gy = y / c;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  let fx = gx - ix;
  let fy = gy - iy;

  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);

  const x0 = ((ix % n) + n) % n;
  const y0 = ((iy % n) + n) % n;
  const x1 = (x0 + 1) % n;
  const y1 = (y0 + 1) % n;
  const a = labHash(x0, y0, s);
  const b = labHash(x1, y0, s);
  const d = labHash(x0, y1, s);
  const e = labHash(x1, y1, s);

  return a + (b - a) * fx + (d - a) * fy + (a - b - d + e) * fx * fy;
}

// Ruído em camadas (grande + médio + fino) que dá o aspecto de pedra, sujeira e manchas
function labFbm(x, y, s) {
  return labRuido(x, y, 32, s) * 0.45 + labRuido(x, y, 16, s + 1) * 0.3 + labRuido(x, y, 8, s + 2) * 0.17 + labRuido(x, y, 4, s + 3) * 0.08;
}

// Junta r, g, b (0 a 255) num único número de pixel, cortando os valores que passam do limite
function labEmpacotar(r, g, b) {
  r = r < 0 ? 0 : r > 255 ? 255 : r | 0;
  g = g < 0 ? 0 : g > 255 ? 255 : g | 0;
  b = b < 0 ? 0 : b > 255 ? 255 : b | 0;

  return (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
}

// Cria uma textura 128x128: chama "funcao(x, y)" para cada pixel e guarda a cor devolvida [r, g, b]
function labFazerTextura(funcao) {
  const t = new Uint32Array(LAB_TEX * LAB_TEX);

  for (let y = 0; y < LAB_TEX; y++) {
    for (let x = 0; x < LAB_TEX; x++) {
      const c = funcao(x, y);

      t[y * LAB_TEX + x] = labEmpacotar(c[0], c[1], c[2]);
    }
  }

  return t;
}
