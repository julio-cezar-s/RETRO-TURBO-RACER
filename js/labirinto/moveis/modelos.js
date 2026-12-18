/* js/labirinto/moveis/modelos.js
   MODELOS 3D DOS MÓVEIS. Cada móvel é um conjunto de caixas (e, no barril, um cilindro) em unidades do mundo
   (a parede tem altura 1). Ficam parados no chão com um giro fixo: quem anda em volta vê os lados de verdade,
   não uma figura que gira junto com a câmera. O desenho é feito por moveis/desenho.js.
   Tipos: 0 cadeira · 1 cadeira caída · 2 mesa quebrada · 3 caixa · 4 barril.
   Caixa: { x0, x1, y0, y1, z0, z1, tex, tom }   (tex: 0 madeira clara, 1 madeira escura, 2 caixote, 3 barril)
*/

const LAB_ESCALA_DOS_MOVEIS = 1.3;
const LAB_RAIO_DOS_MOVEIS = [0.26, 0.32, 0.42, 0.26, 0.18];

// Caixa por centro (cx, cy), base (z0) e tamanho (sx, sy, sz), já com a escala dos móveis
function labCaixaDeMovel(cx, cy, z0, sx, sy, sz, tex, tom) {
  const e = LAB_ESCALA_DOS_MOVEIS;

  return {
    x0: (cx - sx / 2) * e, x1: (cx + sx / 2) * e,
    y0: (cy - sy / 2) * e, y1: (cy + sy / 2) * e,
    z0: z0 * e, z1: (z0 + sz) * e,
    tex: tex || 0, tom: tom || 1,
  };
}

function labCaixasDaCadeira() {
  const b = labCaixaDeMovel;
  const L = 0.025;
  const c = [];

  // pernas da frente (a da direita quebrou) e traseiras, que seguem até o alto do encosto
  c.push(b(-0.095, 0.095, 0, L, L, 0.2, 0, 0.95));
  c.push(b(0.095, 0.095, 0, L, L, 0.11, 0, 0.95));
  c.push(b(0.098, 0.097, 0.11, 0.013, 0.013, 0.03, 0, 1.3));
  c.push(b(-0.095, -0.095, 0, L, L, 0.43, 1, 0.9));
  c.push(b(0.095, -0.095, 0, L, L, 0.43, 1, 0.9));

  // assento, travessas das pernas, travessa de cima e ripas do encosto
  c.push(b(0, 0, 0.2, 0.23, 0.23, 0.025, 0, 1.05));
  c.push(b(0, 0.095, 0.07, 0.19, 0.013, 0.016, 1, 0.85));
  c.push(b(-0.095, 0, 0.07, 0.013, 0.19, 0.016, 1, 0.85));
  c.push(b(0.095, 0, 0.07, 0.013, 0.19, 0.016, 1, 0.85));
  c.push(b(0, -0.095, 0.385, 0.23, 0.022, 0.045, 0, 1));

  for (const x of [-0.055, 0, 0.055]) c.push(b(x, -0.095, 0.25, 0.02, 0.014, 0.13, 0, 0.95));

  return c;
}

// Cadeira tombada de costas: gira a cadeira em pé 90° em torno do eixo x
function labCaixasDaCadeiraCaida() {
  const e = LAB_ESCALA_DOS_MOVEIS;
  const folga = 0.1075 * e;

  return labCaixasDaCadeira().map((k) => ({
    x0: k.x0, x1: k.x1,
    y0: -k.z1, y1: -k.z0,
    z0: k.y0 + folga, z1: k.y1 + folga,
    tex: k.tex, tom: k.tom,
  }));
}

function labCaixasDaMesa() {
  const b = labCaixaDeMovel;
  const c = [];

  // tampo em duas partes: a da direita afundou e deixou uma fresta
  c.push(b(-0.15, 0, 0.325, 0.29, 0.36, 0.025, 0, 1.05));
  c.push(b(0.155, 0, 0.312, 0.29, 0.36, 0.025, 0, 1));

  // pernas (a da frente à direita quebrou) e travessas
  for (const [x, y, h] of [[-0.26, 0.15, 0.325], [-0.26, -0.15, 0.325], [0.26, -0.15, 0.325], [0.26, 0.15, 0.15]]) c.push(b(x, y, 0, 0.035, 0.035, h, 1, 0.95));

  c.push(b(0.262, 0.152, 0.15, 0.018, 0.018, 0.05, 0, 1.3));
  c.push(b(0, 0.15, 0.27, 0.5, 0.014, 0.05, 1, 0.85));
  c.push(b(0, -0.15, 0.27, 0.5, 0.014, 0.05, 1, 0.85));
  c.push(b(-0.26, 0, 0.27, 0.014, 0.3, 0.05, 1, 0.85));

  return c;
}

function labCaixasDaCaixa() {
  const b = labCaixaDeMovel;

  return [b(0, 0, 0, 0.26, 0.26, 0.26, 2, 1), b(0, 0, 0.26, 0.275, 0.275, 0.014, 2, 1.05)];
}

// Cada modelo: caixas, cilindro (só o barril), limites do volume e raio de colisão
function labMontarModelo(caixas, cilindro, tipo) {
  const m = { caixas, cilindro: cilindro || null, raio: LAB_RAIO_DOS_MOVEIS[tipo], x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z1: 0 };

  for (const k of caixas) {
    m.x0 = Math.min(m.x0, k.x0);
    m.x1 = Math.max(m.x1, k.x1);
    m.y0 = Math.min(m.y0, k.y0);
    m.y1 = Math.max(m.y1, k.y1);
    m.z1 = Math.max(m.z1, k.z1);
  }

  if (cilindro) {
    m.x0 = -cilindro.r;
    m.x1 = cilindro.r;
    m.y0 = -cilindro.r;
    m.y1 = cilindro.r;
    m.z1 = cilindro.h;
  }

  return m;
}

function labCriarModelosDeMoveis() {
  const e = LAB_ESCALA_DOS_MOVEIS;

  return [
    labMontarModelo(labCaixasDaCadeira(), null, 0),
    labMontarModelo(labCaixasDaCadeiraCaida(), null, 1),
    labMontarModelo(labCaixasDaMesa(), null, 2),
    labMontarModelo(labCaixasDaCaixa(), null, 3),
    labMontarModelo([], { r: 0.095 * e, h: 0.3 * e }, 4),
  ];
}
