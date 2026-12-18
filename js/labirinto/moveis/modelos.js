/* js/labirinto/moveis/modelos.js
   MODELOS 3D DOS MÓVEIS. Cada móvel é um conjunto de caixas (e, no barril, um cilindro) em unidades do mundo
   (a parede tem altura 1). Ficam parados no chão com um giro fixo: quem anda em volta vê os lados de verdade,
   não uma figura que gira junto com a câmera. O desenho é feito por moveis/desenho.js.
   Tipos: 0 cadeira · 1 cadeira caída · 2 mesa quebrada · 3 caixa · 4 barril · 5 estante caída · 6 armário sem porta · 7 cama.
   Caixa: { x0, x1, y0, y1, z0, z1, tex, tom }   (tex: 0 madeira clara, 1 madeira escura, 2 caixote, 3 barril, 4 couro vermelho, 5 couro verde, 6 tecido manchado)
*/

const LAB_ESCALA_DOS_MOVEIS = 1.3;
const LAB_RAIO_DOS_MOVEIS = [0.26, 0.32, 0.42, 0.26, 0.18, 0.46, 0.34, 0.48];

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


// Estante tombada de costas, aberta para cima, com livros nas divisões e alguns caídos no chão
function labCaixasDaEstante() {
  const b = labCaixaDeMovel;
  const c = [];

  c.push(b(0, 0, 0, 0.6, 0.38, 0.012, 1, 0.8));            // fundo (agora no chão)
  c.push(b(0, 0.19, 0, 0.6, 0.025, 0.12, 0, 0.95));        // laterais
  c.push(b(0, -0.19, 0, 0.6, 0.025, 0.12, 0, 0.95));
  c.push(b(0.3, 0, 0, 0.025, 0.38, 0.12, 0, 1));           // topo e base da estante
  c.push(b(-0.3, 0, 0, 0.025, 0.38, 0.12, 0, 1));

  for (const x of [-0.1, 0.1]) c.push(b(x, 0, 0.012, 0.02, 0.35, 0.1, 1, 0.9));   // prateleiras

  const livros = [
    [-0.23, -0.1, 0.03, 0.15, 0.085, 4], [-0.19, 0.05, 0.034, 0.16, 0.07, 5], [-0.22, 0.12, 0.03, 0.14, 0.09, 1],
    [0.0, -0.12, 0.03, 0.16, 0.08, 5], [0.03, 0.0, 0.034, 0.15, 0.1, 4], [0.0, 0.11, 0.03, 0.15, 0.075, 1],
    [0.2, -0.05, 0.03, 0.17, 0.09, 4], [0.22, 0.1, 0.03, 0.14, 0.08, 5],
  ];

  for (const [x, y, l, h, alt, tex] of livros) c.push(b(x, y, 0.012, l, h, alt, tex, 0.9));

  // livros e uma tábua soltos no chão, fora da estante
  c.push(b(0.38, -0.06, 0, 0.1, 0.14, 0.025, 4, 0.95));
  c.push(b(0.45, 0.1, 0, 0.13, 0.09, 0.022, 5, 0.9));
  c.push(b(-0.4, 0.16, 0, 0.16, 0.05, 0.015, 0, 0.9));

  return c;
}

// Armário em pé com a porta da direita arrancada; dá para ver a prateleira por dentro
function labCaixasDoArmario() {
  const b = labCaixaDeMovel;
  const c = [];

  c.push(b(0, 0, 0, 0.385, 0.22, 0.03, 1, 0.85));         // base
  c.push(b(0, 0, 0.665, 0.4, 0.23, 0.025, 0, 1));         // topo, um pouco saliente
  c.push(b(-0.18, 0, 0.03, 0.025, 0.22, 0.635, 0, 0.95));  // laterais
  c.push(b(0.18, 0, 0.03, 0.025, 0.22, 0.635, 0, 0.95));
  c.push(b(0, -0.1, 0.03, 0.34, 0.012, 0.635, 1, 0.8));    // fundo
  c.push(b(0, 0, 0.34, 0.335, 0.2, 0.015, 1, 0.9));        // prateleira
  c.push(b(-0.092, 0.105, 0.03, 0.17, 0.014, 0.635, 0, 1.05)); // porta que sobrou
  c.push(b(-0.03, 0.12, 0.34, 0.012, 0.03, 0.04, 1, 1.3));   // maçaneta
  c.push(b(0.06, 0.04, 0.355, 0.08, 0.12, 0.03, 6, 0.9));    // pano esquecido na prateleira

  return c;
}

function labCaixasDaCama() {
  const b = labCaixaDeMovel;
  const c = [];

  for (const [x, y] of [[-0.15, -0.28], [0.15, -0.28], [-0.15, 0.28], [0.15, 0.28]]) c.push(b(x, y, 0, 0.035, 0.035, 0.06, 1, 0.9));

  c.push(b(0, 0, 0.06, 0.34, 0.62, 0.04, 1, 0.95));        // estrado
  c.push(b(0, -0.3, 0.06, 0.36, 0.025, 0.26, 0, 0.95));    // cabeceira
  c.push(b(0, 0.3, 0.06, 0.36, 0.025, 0.12, 0, 0.95));     // pé da cama
  c.push(b(0, 0.02, 0.1, 0.31, 0.52, 0.07, 6, 1));         // colchão manchado
  c.push(b(0, -0.21, 0.17, 0.2, 0.12, 0.045, 6, 1.15));    // travesseiro
  c.push(b(0.015, 0.12, 0.17, 0.31, 0.3, 0.014, 5, 0.85)); // cobertor amassado
  c.push(b(0.17, 0.2, 0.1, 0.03, 0.2, 0.05, 5, 0.8));      // ponta do cobertor caída

  return c;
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
    labMontarModelo(labCaixasDaEstante(), null, 5),
    labMontarModelo(labCaixasDoArmario(), null, 6),
    labMontarModelo(labCaixasDaCama(), null, 7),
  ];
}
