/* js/carros/estilos/furtivo.js
   ESTILOS DE CARRO: FURTIVO, painéis angulares e lanterna em fenda.
   Facetas de tons diferentes, listra central em duas partes e escape hexagonal.
*/

// Contorno facetado e painéis (cada faceta com um tom diferente, como uma peça dobrada).
function carroFurtivoPaineis(c, x, y, w, h, carro, P) {
  const p = carro.paleta;
  const l = p.lanterna;
  const X = (f) => x + w * f;
  const Y = (f) => y + h * f;

  const contorno = [
    [0.29, 0.09], [0.71, 0.09], [0.87, 0.22], [0.995, 0.48], [0.975, 0.80],
    [0.90, 0.94], [0.10, 0.94], [0.025, 0.80], [0.005, 0.48], [0.13, 0.22],
  ];

  c.fillStyle = degradeDoCorpo(c, x, y, w, p);
  marcarPontos(c, x, y, w, h, contorno);
  c.fill();

  // Painéis: cada faceta com um tom diferente, como uma peça dobrada
  const facetas = [
    { cor: p.corpo[3], pts: [[0.29, 0.09], [0.71, 0.09], [0.60, 0.20], [0.40, 0.20]] },
    { cor: p.corpo[1], pts: [[0.29, 0.09], [0.40, 0.20], [0.17, 0.34], [0.13, 0.22]] },
    { cor: p.corpo[1], pts: [[0.71, 0.09], [0.87, 0.22], [0.83, 0.34], [0.60, 0.20]] },
    { cor: p.corpo[2], pts: [[0.13, 0.22], [0.17, 0.34], [0.03, 0.55], [0.005, 0.48]] },
    { cor: p.corpo[2], pts: [[0.87, 0.22], [0.995, 0.48], [0.97, 0.55], [0.83, 0.34]] },
    { cor: p.corpo[2], pts: [[0.40, 0.20], [0.60, 0.20], [0.83, 0.34], [0.17, 0.34]] },
  ];

  facetas.forEach((f) => {
    c.fillStyle = f.cor;
    marcarPontos(c, x, y, w, h, f.pts);
    c.fill();
  });

  c.strokeStyle = p.reflexoFinal;
  c.lineWidth = 1.2;

  facetas.forEach((f) => {
    marcarPontos(c, x, y, w, h, f.pts);
    c.stroke();
  });

  c.strokeStyle = p.contorno;
  c.lineWidth = 1.8;
  marcarPontos(c, x, y, w, h, contorno);
  c.stroke();

  Object.assign(P, { p, l, Y });
}

// Vidro (hexágono achatado), listra central e painel traseiro escuro.
function carroFurtivoCabine(c, x, y, w, h, carro, P) {
  const { p, Y } = P;

  // Vidro: um hexágono achatado
  c.fillStyle = degradeDoVidro(c, y, h, 0.19, 0.33);
  marcarPontos(c, x, y, w, h, [[0.36, 0.21], [0.64, 0.21], [0.76, 0.31], [0.24, 0.31]]);
  c.fill();

  c.strokeStyle = p.vidroBorda;
  c.lineWidth = 1.3;
  c.stroke();

  // Listra central em duas partes (teto e traseira)
  desenharListraDoCarro(c, x, Y(0.09), w, h * 0.11, carro.listra);
  desenharListraDoCarro(c, x, Y(0.34), w, h * 0.20, carro.listra);

  // Painel traseiro escuro
  c.fillStyle = "#07090d";
  marcarPontos(c, x, y, w, h, [[0.17, 0.54], [0.83, 0.54], [0.975, 0.80], [0.90, 0.94], [0.10, 0.94], [0.025, 0.80]]);
  c.fill();

  c.strokeStyle = p.corpo[2];
  c.lineWidth = 1.2;
  marcarPontos(c, x, y, w, h, [[0.17, 0.54], [0.83, 0.54], [0.975, 0.80], [0.90, 0.94], [0.10, 0.94], [0.025, 0.80]]);
  c.stroke();
}

// Lanterna em fenda (linha fina de ponta a ponta) e difusor em ponta com escape hexagonal.
function carroFurtivoTraseira(c, x, y, w, h, carro, P) {
  const { l, Y } = P;

  // Lanterna em fenda: uma linha fina de ponta a ponta, com um corte no meio
  const fenda = c.createLinearGradient(0, Y(0.575), 0, Y(0.625));

  fenda.addColorStop(0, l.grad[0]);
  fenda.addColorStop(0.4, l.grad[1]);
  fenda.addColorStop(1, l.grad[2]);
  c.fillStyle = fenda;

  marcarPontos(c, x, y, w, h, [[0.12, 0.60], [0.46, 0.575], [0.46, 0.612], [0.14, 0.632]]);
  c.fill();
  marcarPontos(c, x, y, w, h, [[0.88, 0.60], [0.54, 0.575], [0.54, 0.612], [0.86, 0.632]]);
  c.fill();

  c.fillStyle = l.led;
  marcarPontos(c, x, y, w, h, [[0.16, 0.603], [0.44, 0.583], [0.44, 0.592], [0.17, 0.612]]);
  c.fill();
  marcarPontos(c, x, y, w, h, [[0.84, 0.603], [0.56, 0.583], [0.56, 0.592], [0.83, 0.612]]);
  c.fill();

  // Difusor em ponta e um escape hexagonal no centro
  c.fillStyle = "#030509";
  marcarPontos(c, x, y, w, h, [[0.22, 0.80], [0.78, 0.80], [0.68, 0.985], [0.32, 0.985]]);
  c.fill();

  c.fillStyle = "#4b5260";
  marcarPontos(c, x, y, w, h, [[0.485, 0.82], [0.515, 0.82], [0.52, 0.975], [0.48, 0.975]]);
  c.fill();

  const ge = c.createLinearGradient(0, Y(0.83), 0, Y(0.90));

  ge.addColorStop(0, "#cfd6de");
  ge.addColorStop(0.5, "#454e5b");
  ge.addColorStop(1, "#07090d");
  c.fillStyle = ge;
  marcarPontos(c, x, y, w, h, [[0.43, 0.865], [0.46, 0.83], [0.54, 0.83], [0.57, 0.865], [0.54, 0.90], [0.46, 0.90]]);
  c.fill();

  c.fillStyle = "#04060a";
  marcarPontos(c, x, y, w, h, [[0.45, 0.865], [0.47, 0.842], [0.53, 0.842], [0.55, 0.865], [0.53, 0.888], [0.47, 0.888]]);
  c.fill();

  desenharPlacaDoEstilo(c, x, y, w, h, 0.42, 0.67, 0.16, 0.075);
}

// Desenha o carro de estilo furtivo (Noturno) dentro da caixa x, y, w, h
function desenharCarroFurtivo(c, x, y, w, h, carro) {
  const P = {};  // variáveis compartilhadas entre as partes do desenho

  carroFurtivoPaineis(c, x, y, w, h, carro, P);
  carroFurtivoCabine(c, x, y, w, h, carro, P);
  carroFurtivoTraseira(c, x, y, w, h, carro, P);
}
