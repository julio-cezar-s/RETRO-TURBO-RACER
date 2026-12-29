/* js/labirinto/quadros/retrato-corpo.js
   QUADROS NAS PAREDES: retratos, parte 1: a ficha de cada uma das 8 pessoas (cor da pele, cabelo, roupa, idade) e o corpo: fundo,
   cabelo de trás, ombros, pescoço e golas. As partes passam as variáveis umas às outras pelo objeto P.
*/

// ---------------------------------------------------------------- retratos
const QUADROS_PESSOAS = [
  { pele: [214, 162, 124], cab: [68, 42, 24], idade: 0.3, sexo: "m", estilo: "curto", barba: "bigode", olho: [70, 90, 105], roupa: [[48, 66, 104], [12, 16, 30]], gola: "camisa", fundo: [[70, 62, 42], [12, 10, 7]] },
  { pele: [230, 186, 152], cab: [104, 52, 26], idade: 0.1, sexo: "f", estilo: "longo", barba: "", olho: [60, 100, 70], roupa: [[40, 96, 72], [8, 26, 20]], gola: "perolas", fundo: [[56, 50, 62], [9, 8, 12]] },
  { pele: [205, 156, 120], cab: [226, 224, 216], idade: 1, sexo: "m", estilo: "calvo", barba: "barba", olho: [92, 80, 62], roupa: [[52, 50, 54], [10, 10, 12]], gola: "camisa", fundo: [[62, 50, 36], [10, 8, 6]] },
  { pele: [222, 180, 150], cab: [214, 212, 206], idade: 0.9, sexo: "f", estilo: "preso", barba: "", olho: [90, 110, 130], roupa: [[92, 96, 108], [18, 20, 28]], gola: "renda", fundo: [[58, 62, 56], [8, 10, 9]] },
  { pele: [200, 148, 112], cab: [44, 30, 20], idade: 0.4, sexo: "m", estilo: "quepe", barba: "", olho: [76, 72, 60], roupa: [[84, 92, 118], [16, 18, 30]], gola: "militar", fundo: [[48, 54, 62], [8, 9, 12]] },
  { pele: [236, 194, 160], cab: [98, 64, 38], idade: 0, sexo: "m", estilo: "curto", barba: "", olho: [80, 100, 70], roupa: [[190, 184, 170], [48, 44, 40]], gola: "colete", fundo: [[66, 58, 40], [11, 9, 6]], crianca: true },
  { pele: [232, 198, 170], cab: [230, 228, 222], idade: 0.4, sexo: "m", estilo: "peruca", barba: "", olho: [70, 100, 130], roupa: [[130, 34, 48], [30, 6, 12]], gola: "renda", fundo: [[58, 44, 56], [10, 7, 10]] },
  { pele: [206, 160, 126], cab: [150, 146, 136], idade: 0.8, sexo: "m", estilo: "coroa", barba: "barba", olho: [88, 74, 56], roupa: [[150, 28, 36], [34, 4, 10]], gola: "arminho", fundo: [[70, 52, 34], [12, 8, 5]] },
];


// Medidas do rosto, cores e fundo do retrato (a partir da ficha da pessoa em QUADROS_PESSOAS).
function qRetratoPreparar(g, v, rnd, P) {
  const c = QUADROS_PESSOAS[v];
  const fx = 40;
  const crianca = !!c.crianca;
  const ry = crianca ? 16 : 19;
  const rx = crianca ? 14 : 13.5;
  const fy = crianca ? 49 : 44;
  const ey = fy - ry * 0.14;
  const ny = fy + ry * 0.27;
  const my = fy + ry * 0.62;
  const claro = (k) => qRgb(c.pele, k);
  const sombra = "70,36,24";
  const luz = "255,226,190";

  qFundo(g, c.fundo[0], c.fundo[1], rnd);

  Object.assign(P, { c, fx, crianca, ry, rx, fy, ey, ny, my, claro, sombra, luz });
}

// Cabelo comprido, preso ou peruca que fica atrás da cabeça.
function qRetratoCabeloDeTras(g, v, rnd, P) {
  const { c, fx } = P;

  // cabelo comprido ou volume atrás da cabeça
  if (c.estilo === "longo") {
    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(22, 44); g.bezierCurveTo(18, 14, 62, 14, 58, 44); g.bezierCurveTo(62, 62, 64, 76, 66, 94); g.lineTo(14, 94); g.bezierCurveTo(18, 76, 22, 62, 22, 44); g.closePath(); }, qRgb(c.cab, 0.55), [qRgb(c.cab, 0.35), qRgb(c.cab, 0.8), qRgb(c.cab, 1.15)], Math.PI / 2, 0.5, 260, 16, 0.6);
  } else if (c.estilo === "preso") {
    qMassa(g, rnd, () => { g.beginPath(); g.ellipse(fx, 27, 16, 11, 0, 0, Math.PI * 2); g.closePath(); }, qRgb(c.cab, 0.75), [qRgb(c.cab, 0.55), qRgb(c.cab, 1)], 0.2, 1.6, 90, 8, 0.6);
  } else if (c.estilo === "peruca") {
    for (const dx of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        qSuave(g, fx + dx * (17 + (k % 2) * 2), 42 + k * 6.5, 6, 4.5, "232,230,224", 0.95);
        qSuave(g, fx + dx * (18 + (k % 2) * 2) + 1.5, 43 + k * 6.5, 5, 3, "120,118,112", 0.35);
      }
    }
  }
}

// Ombros e roupa, com pregas e luz do lado esquerdo.
function qRetratoOmbros(g, v, rnd, P) {
  const { c, luz } = P;

  // ombros e roupa
  g.save();
  g.beginPath();
  g.moveTo(4, 100); g.bezierCurveTo(6, 80, 20, 70, 32, 67); g.lineTo(48, 67); g.bezierCurveTo(60, 70, 74, 80, 76, 100); g.closePath();
  g.fillStyle = qLinear(g, 8, 70, 70, 100, [[0, qRgb(c.roupa[0])], [1, qRgb(c.roupa[1])]]);
  g.fill();
  g.clip();
  qFios(g, rnd, 70, 4, 66, 76, 100, 1.4, 1.0, 20, [qRgb(c.roupa[0], 1.3, 0.35), qRgb(c.roupa[1], 0.5, 0.5)], 1.1);
  qSuave(g, 14, 82, 12, 10, luz, 0.14);
  g.restore();
}

// Pescoço, com a sombra do queixo.
function qRetratoPescoco(g, v, rnd, P) {
  const { fx, ry, fy, claro, sombra } = P;

  // pescoço, com a sombra do queixo
  g.beginPath();
  g.moveTo(33, 54); g.lineTo(32, 70); g.bezierCurveTo(38, 74, 42, 74, 48, 70); g.lineTo(47, 54); g.closePath();
  g.fillStyle = claro(0.86);
  g.fill();
  qSuave(g, fx, fy + ry + 1, 11, 6, sombra, 0.75);
  qSuave(g, 46, 66, 5, 8, sombra, 0.4);
}

// Golas e colares: camisa, renda, arminho, pérolas ou farda.
function qRetratoGola(g, v, rnd, P) {
  const { c } = P;

  // golas e colares
  if (c.gola === "camisa" || c.gola === "colete") {
    g.fillStyle = qLinear(g, 30, 66, 50, 78, [[0, "rgb(236,232,220)"], [1, "rgb(150,144,134)"]]);
    g.beginPath(); g.moveTo(32, 66); g.lineTo(40, 82); g.lineTo(48, 66); g.lineTo(44, 64); g.lineTo(40, 70); g.lineTo(36, 64); g.closePath(); g.fill();
    if (c.gola === "colete") { g.fillStyle = "rgba(60,44,30,0.9)"; g.beginPath(); g.moveTo(24, 100); g.lineTo(32, 78); g.lineTo(40, 88); g.lineTo(48, 78); g.lineTo(56, 100); g.closePath(); g.fill(); }
  } else if (c.gola === "renda" || c.gola === "arminho") {
    const tom = c.gola === "arminho" ? "238,236,230" : "226,222,212";

    for (let k = 0; k < 13; k++) {
      qSuave(g, 22 + k * 3.1, 70 + Math.abs(6 - k) * 0.9, 3.4, 3, tom, 0.95);
    }

    qSuave(g, 40, 74, 18, 5, "90,86,80", 0.25);

    if (c.gola === "arminho") for (let k = 0; k < 9; k++) { g.fillStyle = "rgba(20,16,14,0.8)"; g.fillRect(24 + k * 4.2, 70 + (k % 3) * 2, 0.9, 2.4); }
  } else if (c.gola === "perolas") {
    for (let k = 0; k < 11; k++) {
      const t = k / 10;
      const px = 28 + t * 24;
      const py = 64 + Math.sin(t * Math.PI) * 8;

      qSuave(g, px, py, 1.9, 1.9, "238,234,226", 1);
      qSuave(g, px - 0.5, py - 0.5, 0.8, 0.8, "255,255,255", 0.9);
    }
  } else if (c.gola === "militar") {
    g.fillStyle = "rgb(30,34,48)"; g.fillRect(31, 62, 18, 9);
    qSuave(g, 40, 66, 9, 3, "0,0,0", 0.5);

    for (let k = 0; k < 3; k++) { qSuave(g, 40, 76 + k * 7, 1.8, 1.8, "224,184,70", 1); qSuave(g, 39.5, 75.5 + k * 7, 0.7, 0.7, "255,244,190", 0.9); }

    g.fillStyle = qLinear(g, 8, 72, 22, 80, [[0, "rgb(214,176,70)"], [1, "rgb(120,90,26)"]]);
    g.beginPath(); g.moveTo(8, 76); g.lineTo(24, 70); g.lineTo(26, 76); g.lineTo(10, 82); g.closePath(); g.fill();
  }
}
