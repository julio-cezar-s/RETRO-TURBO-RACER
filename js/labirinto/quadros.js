/* js/labirinto/quadros.js
   QUADROS NAS PAREDES do labirinto (4.56.0, refeitos em estilo de pintura a óleo na 4.56.1): retratos de pessoas antigas e
   pinturas de monstros, desenhados por código (nenhuma imagem). Cada quadro tem 80×100 pixels (moldura incluída), é pintado
   com o dobro da resolução e reduzido (suaviza as bordas) e entra no raycaster no lugar de um pedaço da parede (ver motor.js).
   Luz vinda de cima à esquerda, sombras suaves, grão de tela, rachaduras do verniz e escurecimento nos cantos.
   Os olhos vermelhos dos monstros são marcados com alfa 254 e aparecem no escuro, sem depender da lanterna.
*/

const LAB_QUADRO_W = 80;
const LAB_QUADRO_H = 100;
const LAB_QUADRO_X0 = 24;      // onde o quadro começa dentro da textura de parede de 128×128
const LAB_QUADRO_Y0 = 14;
const LAB_QUADROS_PESSOAS = 8;
const LAB_QUADROS_MONSTROS = 8;
const LAB_QUADROS_TOTAL = LAB_QUADROS_PESSOAS + LAB_QUADROS_MONSTROS;

// estado da animação do quadro que está sendo pintado: para onde olha, boca aberta (0 a 1) e tremor da cabeça
let qAnim = { olhar: 0, boca: 0, dx: 0, dy: 0, rot: 0 };

function qAleatorio(semente) {
  let s = (Math.imul(semente + 1, 2654435761) >>> 0) || 1;

  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;

    return s / 4294967296;
  };
}

const qRgb = (c, k = 1, a = 1) => `rgba(${Math.min(255, Math.round(c[0] * k))},${Math.min(255, Math.round(c[1] * k))},${Math.min(255, Math.round(c[2] * k))},${a})`;

// mancha macia (pincel sem borda): é o que dá volume ao rosto e às formas
function qSuave(g, x, y, rx, ry, cor, a, rot = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(rx, ry);

  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);

  gr.addColorStop(0, `rgba(${cor},${a})`);
  gr.addColorStop(0.55, `rgba(${cor},${a * 0.5})`);
  gr.addColorStop(1, `rgba(${cor},0)`);
  g.fillStyle = gr;
  g.beginPath();
  g.arc(0, 0, 1, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function qLinear(g, x0, y0, x1, y1, paradas) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);

  paradas.forEach(([p, c]) => gr.addColorStop(p, c));

  return gr;
}

// pinceladas finas dentro de uma caixa (cabelo, pelo, tecido)
function qFios(g, rnd, n, x0, y0, x1, y1, ang, abre, comp, tons, larg) {
  for (let i = 0; i < n; i++) {
    const x = x0 + rnd() * (x1 - x0);
    const y = y0 + rnd() * (y1 - y0);
    const a = ang + (rnd() - 0.5) * abre;
    const l = comp * (0.5 + rnd());

    g.strokeStyle = tons[Math.floor(rnd() * tons.length)];
    g.lineWidth = larg * (0.6 + rnd() * 0.8);
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a + 0.4) * l * 0.5, y + Math.sin(a + 0.4) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
}

function qMassa(g, rnd, caminho, base, tons, ang, abre, n, comp, larg) {
  g.save();
  caminho();
  g.fillStyle = base;
  g.fill();
  g.clip();
  qFios(g, rnd, n, 0, 0, LAB_QUADRO_W, LAB_QUADRO_H, ang, abre, comp, tons, larg);
  g.restore();
}

function qFundo(g, c1, c2, rnd) {
  g.fillStyle = qLinear(g, 0, 0, 0, LAB_QUADRO_H, [[0, qRgb(c1)], [1, qRgb(c2)]]);
  g.fillRect(0, 0, LAB_QUADRO_W, LAB_QUADRO_H);
  qSuave(g, 30, 30, 34, 40, `${c1[0] + 20},${c1[1] + 18},${c1[2] + 12}`, 0.35);

  // cortina ao fundo: faixas verticais muito suaves
  for (let i = 0; i < 10; i++) {
    g.fillStyle = `rgba(0,0,0,${0.05 + rnd() * 0.08})`;
    g.fillRect(rnd() * LAB_QUADRO_W, 0, 2 + rnd() * 5, LAB_QUADRO_H);
  }

  // daqui em diante tudo é o retratado: o tremor balança só ele (o fundo e a moldura ficam parados)
  if (qAnim.rot || qAnim.dx || qAnim.dy) {
    g.translate(40 + qAnim.dx, 84 + qAnim.dy);
    g.rotate(qAnim.rot);
    g.translate(-40, -84);
  }
}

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

function qPintarPessoa(g, v, rnd) {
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

  // pescoço, com a sombra do queixo
  g.beginPath();
  g.moveTo(33, 54); g.lineTo(32, 70); g.bezierCurveTo(38, 74, 42, 74, 48, 70); g.lineTo(47, 54); g.closePath();
  g.fillStyle = claro(0.86);
  g.fill();
  qSuave(g, fx, fy + ry + 1, 11, 6, sombra, 0.75);
  qSuave(g, 46, 66, 5, 8, sombra, 0.4);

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

  // cabeça: base, luz e sombra
  g.beginPath(); g.ellipse(fx, fy, rx, ry, 0, 0, Math.PI * 2);
  g.fillStyle = qLinear(g, fx - rx, fy - ry, fx + rx, fy + ry, [[0, claro(1.08)], [0.55, claro(0.92)], [1, claro(0.6)]]);
  g.fill();
  g.beginPath(); g.ellipse(fx - rx + 0.8, fy + 2, 2.2, 3.6, 0, 0, Math.PI * 2); g.fillStyle = claro(0.85); g.fill();
  g.beginPath(); g.ellipse(fx + rx - 0.8, fy + 2, 2.2, 3.6, 0, 0, Math.PI * 2); g.fillStyle = claro(0.62); g.fill();
  g.save();
  g.beginPath(); g.ellipse(fx, fy, rx, ry, 0, 0, Math.PI * 2); g.clip();
  qSuave(g, fx - 5, fy - 7, 9, 11, luz, 0.38);
  qSuave(g, fx + 12, fy + 2, 7, 19, sombra, 0.55);
  qSuave(g, fx - 8, fy + 6, 4, 3.5, "196,92,84", c.sexo === "f" || crianca ? 0.3 : 0.15);
  qSuave(g, fx + 8, fy + 6, 4, 3.5, "196,92,84", 0.12);
  qSuave(g, fx, fy - ry + 1, 14, 5, sombra, 0.35);

  // rugas e marcas da idade
  if (c.idade > 0.25) {
    g.strokeStyle = `rgba(${sombra},${0.18 + c.idade * 0.25})`;
    g.lineWidth = 0.6;

    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(fx - 8, ey - 8 + k * 2.1); g.quadraticCurveTo(fx, ey - 9.4 + k * 2.1, fx + 8, ey - 8 + k * 2.1); g.stroke(); }

    for (const dx of [-1, 1]) {
      g.beginPath(); g.moveTo(fx + dx * 5, ny - 1); g.quadraticCurveTo(fx + dx * 8.5, ny + 4, fx + dx * 7.5, my + 1); g.stroke();
      g.beginPath(); g.moveTo(fx + dx * 10, ey); g.lineTo(fx + dx * 13, ey - 1.5); g.moveTo(fx + dx * 10, ey + 1); g.lineTo(fx + dx * 13, ey + 1.5); g.stroke();
      qSuave(g, fx + dx * 5.5, ey + 3.4, 4, 1.4, sombra, 0.2 + c.idade * 0.25);
    }
  }

  g.restore();

  // barba
  if (c.barba === "barba") {
    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx - 13.8, fy + 1); g.bezierCurveTo(fx - 14, fy + ry + 2, fx - 6, fy + ry + 10, fx, fy + ry + 10); g.bezierCurveTo(fx + 6, fy + ry + 10, fx + 14, fy + ry + 2, fx + 13.8, fy + 1); g.bezierCurveTo(fx + 12, my - 4, fx + 7, my - 4.5, fx, my - 3.5); g.bezierCurveTo(fx - 7, my - 4.5, fx - 12, my - 4, fx - 13.8, fy + 1); g.closePath(); }, qRgb(c.cab, 0.78), [qRgb(c.cab, 0.55), qRgb(c.cab, 1), qRgb(c.cab, 0.9)], Math.PI / 2, 0.7, 150, 7, 0.55);
    qSuave(g, fx + 8, fy + ry, 8, 9, "20,14,10", 0.35);
  }

  // olhos
  for (const dx of [-1, 1]) {
    const ex = fx + dx * 5.6;

    qSuave(g, ex, ey, 4.6, 2.9, sombra, 0.5);
    g.save();
    g.beginPath(); g.moveTo(ex - 3.1, ey + 0.2); g.quadraticCurveTo(ex, ey - 2.3, ex + 3.1, ey + 0.1); g.quadraticCurveTo(ex, ey + 1.6, ex - 3.1, ey + 0.2); g.closePath();
    g.fillStyle = "rgb(214,206,190)"; g.fill();
    g.clip();
    qSuave(g, ex, ey - 1.4, 3.4, 1.1, "30,16,10", 0.55);
    g.beginPath(); g.arc(ex + dx * -0.2 + qAnim.olhar * 1.2, ey - 0.1, 1.45, 0, Math.PI * 2);
    g.fillStyle = qLinear(g, ex, ey - 1.5, ex, ey + 1.5, [[0, qRgb(c.olho, 0.45)], [1, qRgb(c.olho, 1.1)]]); g.fill();
    g.beginPath(); g.arc(ex - dx * 0.2 + qAnim.olhar * 1.4, ey - 0.1, 0.7, 0, Math.PI * 2); g.fillStyle = "rgb(8,6,6)"; g.fill();
    g.restore();
    qSuave(g, ex - 0.6, ey - 0.7, 0.55, 0.55, "255,255,255", 0.85);
    g.strokeStyle = "rgba(34,18,12,0.8)"; g.lineWidth = 0.55;
    g.beginPath(); g.moveTo(ex - 3.1, ey + 0.2); g.quadraticCurveTo(ex, ey - 2.4, ex + 3.1, ey + 0.1); g.stroke();
    g.strokeStyle = `rgba(${sombra},0.35)`; g.beginPath(); g.moveTo(ex - 2.6, ey + 1.1); g.quadraticCurveTo(ex, ey + 1.9, ex + 2.6, ey + 1); g.stroke();

    // sobrancelha
    g.strokeStyle = qRgb(c.cab, c.cab[0] > 150 ? 0.7 : 0.8, c.sexo === "f" ? 0.75 : 0.9);
    g.lineWidth = c.sexo === "f" ? 0.8 : 1.3;
    g.beginPath(); g.moveTo(ex - 3.8 * dx * -1 * -1, ey - 4.2); g.quadraticCurveTo(ex, ey - 6 - (dx > 0 ? 0.4 : 0), ex + dx * 4.4, ey - 4.4 + 0.8); g.stroke();
  }

  // nariz
  g.strokeStyle = `rgba(${sombra},0.28)`; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(fx + 1.8, ey + 1); g.quadraticCurveTo(fx + 2.6, ny - 3, fx + 2.8, ny); g.stroke();
  qSuave(g, fx - 1, ny - 2, 1.2, 4, luz, 0.3);
  qSuave(g, fx, ny + 0.6, 3.2, 2, luz, 0.3);
  qSuave(g, fx + 1, ny + 2.3, 4.2, 1.5, sombra, 0.5);
  qSuave(g, fx - 1.7, ny + 1.8, 1, 0.8, "20,8,6", 0.75);
  qSuave(g, fx + 1.9, ny + 1.8, 1, 0.8, "20,8,6", 0.75);

  // bigode
  if (c.barba === "bigode") {
    for (const dx of [-1, 1]) {
      qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx, my - 3.4); g.bezierCurveTo(fx + dx * 4, my - 5.4, fx + dx * 8, my - 3.6, fx + dx * 9.4, my - 0.4); g.bezierCurveTo(fx + dx * 6, my - 2, fx + dx * 3, my - 2.2, fx, my - 2.2); g.closePath(); }, qRgb(c.cab, 0.8), [qRgb(c.cab, 0.5), qRgb(c.cab, 1.1)], dx > 0 ? 0.2 : Math.PI - 0.2, 0.5, 30, 5, 0.4);
    }
  }

  // boca
  const labio = c.sexo === "f" ? [176, 74, 80] : crianca ? [198, 104, 100] : [158, 90, 82];

  const ab = qAnim.boca;
  const dj = ab * 2.6;

  qSuave(g, fx, my + 2.6 + dj, 4.5, 1.6, sombra, 0.4);

  if (ab > 0) {
    g.beginPath(); g.ellipse(fx, my + 0.6 + ab * 1.3, 4.2, 0.5 + ab * 2.2, 0, 0, Math.PI * 2); g.fillStyle = "rgb(34,6,8)"; g.fill();
    g.fillStyle = "rgb(226,218,200)"; g.fillRect(fx - 3, my - 0.4, 6, 0.9);
  }

  g.beginPath(); g.moveTo(fx - 4.8, my); g.quadraticCurveTo(fx - 2, my - 1.9, fx, my - 1.4); g.quadraticCurveTo(fx + 2, my - 1.9, fx + 4.8, my); g.quadraticCurveTo(fx, my + 0.5, fx - 4.8, my); g.closePath();
  g.fillStyle = qRgb(labio, 0.8); g.fill();
  g.beginPath(); g.moveTo(fx - 4.3, my + 0.1 + dj * 0.5); g.quadraticCurveTo(fx, my + 3.1 + dj, fx + 4.3, my + 0.1 + dj * 0.5); g.quadraticCurveTo(fx, my + 0.9 + dj, fx - 4.3, my + 0.1 + dj * 0.5);
  g.fillStyle = qRgb(labio, 1.15); g.fill();
  qSuave(g, fx - 0.6, my + 1.5 + dj, 1.8, 0.6, "255,214,200", 0.4);
  g.strokeStyle = "rgba(44,18,14,0.85)"; g.lineWidth = 0.55;
  g.beginPath(); g.moveTo(fx - 5, my - 0.2); g.quadraticCurveTo(fx, my + 0.9 + (c.idade > 0.7 ? -0.3 : 0), fx + 5, my - 0.2); g.stroke();

  // cabelo da frente, chapéus e coroa
  const tomCab = [qRgb(c.cab, 0.55), qRgb(c.cab, 0.85), qRgb(c.cab, 1.25), qRgb(c.cab, 0.7)];

  if (c.estilo === "curto" || c.estilo === "longo") {
    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx - rx - 1, fy + 1); g.bezierCurveTo(fx - rx - 3, fy - ry - 1, fx - 6, fy - ry - 7, fx + 2, fy - ry - 6); g.bezierCurveTo(fx + 12, fy - ry - 6, fx + rx + 3, fy - ry + 1, fx + rx + 1, fy + 1); g.bezierCurveTo(fx + rx - 1, fy - 9, fx + 8, fy - ry + 1, fx + 1, fy - ry + 2); g.bezierCurveTo(fx - 5, fy - ry + 3, fx - rx + 2, fy - 8, fx - rx - 1, fy + 1); g.closePath(); }, qRgb(c.cab, 0.8), tomCab, -0.6, 1.2, crianca ? 140 : 110, 9, 0.5);
    qSuave(g, fx - 6, fy - ry - 2, 8, 3, "255,235,200", 0.18);
  } else if (c.estilo === "calvo") {
    for (const dx of [-1, 1]) {
      qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx + dx * (rx + 0.5), fy - 9); g.bezierCurveTo(fx + dx * (rx + 4), fy - 4, fx + dx * (rx + 3), fy + 6, fx + dx * (rx - 1), fy + 9); g.bezierCurveTo(fx + dx * (rx + 0.5), fy + 2, fx + dx * (rx - 0.5), fy - 4, fx + dx * (rx - 3), fy - 11); g.closePath(); }, qRgb(c.cab, 0.8), tomCab, Math.PI / 2, 0.6, 30, 5, 0.5);
    }

    qSuave(g, fx - 4, fy - ry + 5, 7, 5, "255,236,210", 0.4);
  } else if (c.estilo === "preso") {
    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx - rx, fy - 2); g.bezierCurveTo(fx - rx - 1, fy - ry - 3, fx + rx + 1, fy - ry - 3, fx + rx, fy - 2); g.bezierCurveTo(fx + rx - 3, fy - 10, fx + 4, fy - ry + 2, fx, fy - ry + 3); g.bezierCurveTo(fx - 4, fy - ry + 2, fx - rx + 3, fy - 10, fx - rx, fy - 2); g.closePath(); }, qRgb(c.cab, 0.85), tomCab, -1.3, 1.6, 70, 7, 0.5);
    g.fillStyle = qLinear(g, 20, 12, 60, 28, [[0, "rgb(238,236,228)"], [1, "rgb(150,146,136)"]]);
    g.beginPath(); g.ellipse(fx, 21, 17, 6.5, 0, Math.PI, Math.PI * 2); g.fill();
    qSuave(g, fx, 22, 17, 3, "70,66,60", 0.3);
  } else if (c.estilo === "peruca") {
    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx - rx - 3, fy + 4); g.bezierCurveTo(fx - rx - 8, fy - ry - 6, fx + rx + 8, fy - ry - 6, fx + rx + 3, fy + 4); g.bezierCurveTo(fx + rx - 2, fy - 6, fx + 6, fy - ry + 2, fx, fy - ry + 3); g.bezierCurveTo(fx - 6, fy - ry + 2, fx - rx + 2, fy - 6, fx - rx - 3, fy + 4); g.closePath(); }, "rgb(214,212,206)", ["rgb(150,148,142)", "rgb(250,248,242)", "rgb(190,188,182)"], -1.2, 2, 120, 8, 0.6);
    qSuave(g, fx - 5, fy - ry - 1, 9, 3, "255,255,255", 0.3);
  } else if (c.estilo === "quepe") {
    g.fillStyle = qLinear(g, 20, 14, 60, 30, [[0, "rgb(76,86,112)"], [1, "rgb(18,22,36)"]]);
    g.beginPath(); g.moveTo(fx - rx - 2, fy - 12); g.bezierCurveTo(fx - rx, fy - ry - 10, fx + rx, fy - ry - 10, fx + rx + 2, fy - 12); g.lineTo(fx + rx + 3, fy - 9); g.lineTo(fx - rx - 3, fy - 9); g.closePath(); g.fill();
    g.fillStyle = "rgb(18,18,24)"; g.beginPath(); g.ellipse(fx, fy - 9, rx + 5, 2.4, 0, 0, Math.PI); g.fill();
    g.fillStyle = qLinear(g, 30, 0, 50, 0, [[0, "rgb(240,208,100)"], [1, "rgb(130,96,28)"]]); g.beginPath(); g.arc(fx, fy - 15, 2.6, 0, Math.PI * 2); g.fill();
    qSuave(g, fx, fy - 8, rx, 3, "0,0,0", 0.55);
  } else if (c.estilo === "coroa") {
    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx - rx - 1, fy - 4); g.bezierCurveTo(fx - rx, fy - ry - 4, fx + rx, fy - ry - 4, fx + rx + 1, fy - 4); g.lineTo(fx + rx - 1, fy - 12); g.lineTo(fx - rx + 1, fy - 12); g.closePath(); }, qRgb(c.cab, 0.7), tomCab, -1.4, 1.2, 40, 5, 0.5);
    g.fillStyle = qLinear(g, 24, 0, 56, 0, [[0, "rgb(255,222,110)"], [0.5, "rgb(196,148,44)"], [1, "rgb(110,78,20)"]]);
    g.beginPath(); g.moveTo(fx - 14, fy - 14); g.lineTo(fx - 15, fy - 26); g.lineTo(fx - 8, fy - 20); g.lineTo(fx - 4, fy - 29); g.lineTo(fx, fy - 21); g.lineTo(fx + 4, fy - 29); g.lineTo(fx + 8, fy - 20); g.lineTo(fx + 15, fy - 26); g.lineTo(fx + 14, fy - 14); g.closePath(); g.fill();
    qSuave(g, fx, fy - 14, 15, 2, "60,36,6", 0.6);

    for (const [gx, gy, cor] of [[fx, fy - 17, "200,20,40"], [fx - 7, fy - 16, "30,70,200"], [fx + 7, fy - 16, "30,150,70"]]) { qSuave(g, gx, gy, 1.7, 1.7, cor, 1); qSuave(g, gx - 0.5, gy - 0.5, 0.6, 0.6, "255,255,255", 0.8); }
  }

  if (c.estilo === "curto" && crianca) qSuave(g, fx - 4, fy - ry, 7, 3, "255,235,200", 0.2);
}

// ---------------------------------------------------------------- monstros
function qOlhoVermelho(g, x, y, r, fenda = 0.7, inclina = 0) {
  x += qAnim.olhar * 0.8;
  qSuave(g, x, y, r * 3.4, r * 2.8, "200,20,10", 0.38);
  g.save();
  g.translate(x, y);
  g.rotate(inclina);
  g.beginPath(); g.ellipse(0, 0, r * 1.15, r * fenda, 0, 0, Math.PI * 2); g.fillStyle = "rgb(255,34,18)"; g.fill();
  g.beginPath(); g.ellipse(0, 0, r * 0.28, r * fenda * 0.9, 0, 0, Math.PI * 2); g.fillStyle = "rgb(30,0,0)"; g.fill();
  g.restore();
}

function qDentes(g, x0, x1, y, n, h, cor, rnd) {
  for (let k = 0; k < n; k++) {
    const x = x0 + ((x1 - x0) * (k + 0.5)) / n + (rnd() - 0.5) * 0.8;
    const hh = h * (0.7 + rnd() * 0.5);
    const larg = ((x1 - x0) / n) * 0.42;

    g.fillStyle = qLinear(g, x, y, x, y + hh, [[0, qRgb(cor, 0.95)], [1, qRgb(cor, h > 0 ? 0.45 : 1.1)]]);
    g.beginPath(); g.moveTo(x - larg, y); g.lineTo(x + (rnd() - 0.5) * 0.6, y + hh); g.lineTo(x + larg, y); g.closePath(); g.fill();
  }
}

function qPintarMonstro(g, v, rnd) {
  const fundos = [[[32, 40, 34], [4, 6, 5]], [[56, 20, 16], [8, 2, 2]], [[34, 36, 44], [5, 5, 9]], [[26, 30, 38], [3, 4, 7]], [[40, 32, 28], [6, 4, 3]], [[42, 32, 22], [7, 5, 3]], [[40, 26, 50], [5, 3, 9]], [[34, 38, 26], [5, 6, 3]]];

  qFundo(g, fundos[v][0], fundos[v][1], rnd);

  if (v === 0) {
    // carniçal: pele cinza esticada sobre os ossos
    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(24, 96); g.bezierCurveTo(22, 80, 30, 70, 34, 64); g.lineTo(46, 64); g.bezierCurveTo(50, 70, 58, 80, 56, 96); g.closePath(); }, "rgb(26,26,24)", ["rgba(80,80,74,0.5)", "rgba(10,10,10,0.7)"], 1.5, 0.5, 40, 12, 1);
    g.beginPath(); g.ellipse(40, 42, 15.5, 21, 0, 0, Math.PI * 2);
    g.fillStyle = qLinear(g, 24, 20, 58, 64, [[0, "rgb(150,160,138)"], [0.55, "rgb(100,110,92)"], [1, "rgb(58,68,54)"]]); g.fill();
    g.save(); g.beginPath(); g.ellipse(40, 42, 15.5, 21, 0, 0, Math.PI * 2); g.clip();
    qSuave(g, 27, 52, 6, 9, "10,14,10", 0.65); qSuave(g, 53, 52, 6, 9, "10,14,10", 0.65);
    qSuave(g, 33, 39, 6.5, 5, "4,6,4", 0.95); qSuave(g, 47, 39, 6.5, 5, "4,6,4", 0.95);
    qSuave(g, 36, 28, 9, 7, "230,236,214", 0.25);
    qFios(g, rnd, 60, 24, 22, 58, 64, 1.5, 1.2, 7, ["rgba(24,34,22,0.5)", "rgba(170,182,150,0.18)"], 0.5);
    g.restore();
    qOlhoVermelho(g, 33, 40, 1.9, 0.55, 0.25); qOlhoVermelho(g, 47, 40, 1.9, 0.55, -0.25);
    g.fillStyle = "rgba(6,8,6,0.9)"; g.beginPath(); g.moveTo(39, 47); g.lineTo(37.6, 54); g.lineTo(40, 53); g.lineTo(42.4, 54); g.lineTo(41, 47); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(28, 53); g.quadraticCurveTo(40, 68, 52, 53); g.quadraticCurveTo(40, 56, 28, 53); g.fillStyle = "rgb(8,2,2)"; g.fill();
    qDentes(g, 30, 50, 54, 9, 5, [226, 216, 180], rnd);
    qDentes(g, 31, 49, 60.6, 7, -3.8, [214, 204, 170], rnd);
    g.strokeStyle = "rgba(20,26,18,0.8)"; g.lineWidth = 0.6;

    for (let k = 0; k < 8; k++) { const x = 28 + rnd() * 24; g.beginPath(); g.moveTo(x, 24 + rnd() * 6); g.quadraticCurveTo(x + (rnd() - 0.5) * 6, 16, x + (rnd() - 0.5) * 14, 12 + rnd() * 6); g.stroke(); }
  } else if (v === 1) {
    // demônio de pele vermelha escura e chifres
    for (const dx of [-1, 1]) {
      g.beginPath(); g.moveTo(40 + dx * 11, 32); g.bezierCurveTo(40 + dx * 22, 30, 40 + dx * 26, 14, 40 + dx * 20, 6); g.bezierCurveTo(40 + dx * 19, 16, 40 + dx * 14, 22, 40 + dx * 7, 25); g.closePath();
      g.fillStyle = qLinear(g, 40 - dx * 8, 30, 40 + dx * 26, 6, [[0, "rgb(120,92,64)"], [0.5, "rgb(206,184,146)"], [1, "rgb(60,48,34)"]]); g.fill();
    }

    g.beginPath(); g.ellipse(40, 46, 17, 21, 0, 0, Math.PI * 2);
    g.fillStyle = qLinear(g, 24, 26, 56, 68, [[0, "rgb(168,52,38)"], [0.5, "rgb(124,32,26)"], [1, "rgb(70,16,14)"]]); g.fill();
    g.save(); g.beginPath(); g.ellipse(40, 46, 17, 21, 0, 0, Math.PI * 2); g.clip();
    qSuave(g, 33, 34, 9, 8, "255,150,110", 0.22); qSuave(g, 54, 50, 8, 20, "0,0,0", 0.5);
    qFios(g, rnd, 90, 24, 26, 58, 68, 0.6, 3, 5, ["rgba(20,0,0,0.35)", "rgba(220,90,60,0.16)"], 0.5);
    g.fillStyle = "rgba(24,2,2,0.8)"; g.beginPath(); g.moveTo(22, 36); g.quadraticCurveTo(40, 32, 58, 36); g.lineTo(58, 40); g.quadraticCurveTo(40, 38, 22, 40); g.closePath(); g.fill();
    g.restore();
    qOlhoVermelho(g, 32, 42, 2, 0.5, 0.35); qOlhoVermelho(g, 48, 42, 2, 0.5, -0.35);
    qSuave(g, 38.6, 52, 1, 1, "0,0,0", 0.8); qSuave(g, 41.4, 52, 1, 1, "0,0,0", 0.8);
    g.beginPath(); g.moveTo(29, 56); g.quadraticCurveTo(40, 68, 51, 56); g.quadraticCurveTo(40, 59, 29, 56); g.fillStyle = "rgb(12,0,0)"; g.fill();
    qDentes(g, 31, 49, 57, 6, 5.5, [232, 222, 190], rnd);
    qDentes(g, 33, 47, 62.4, 4, -4, [220, 208, 176], rnd);
  } else if (v === 2) {
    // caveira envolta num capuz
    g.beginPath(); g.moveTo(8, 100); g.bezierCurveTo(10, 60, 14, 28, 40, 10); g.bezierCurveTo(66, 28, 70, 60, 72, 100); g.closePath();
    g.fillStyle = qLinear(g, 8, 10, 72, 100, [[0, "rgb(52,54,64)"], [1, "rgb(6,6,10)"]]); g.fill();
    qFios(g, rnd, 50, 8, 20, 72, 100, 1.5, 0.5, 26, ["rgba(110,112,126,0.22)", "rgba(0,0,0,0.5)"], 1.2);
    g.beginPath(); g.ellipse(40, 46, 19, 25, 0, 0, Math.PI * 2); g.fillStyle = "rgb(3,3,6)"; g.fill();
    g.beginPath(); g.ellipse(40, 43, 12.5, 15, 0, 0, Math.PI * 2);
    g.fillStyle = qLinear(g, 28, 28, 52, 58, [[0, "rgb(226,216,184)"], [0.6, "rgb(142,128,98)"], [1, "rgb(44,38,28)"]]); g.fill();
    g.fillStyle = qLinear(g, 32, 54, 48, 66, [[0, "rgb(190,178,146)"], [1, "rgb(60,52,38)"]]); g.fillRect(31, 54, 18, 11);
    qSuave(g, 28, 50, 4, 6, "30,24,16", 0.5); qSuave(g, 52, 50, 4, 6, "30,24,16", 0.5);
    g.fillStyle = "rgb(4,2,2)";
    g.beginPath(); g.ellipse(34, 42, 5, 5.8, -0.15, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(46, 42, 5, 5.8, 0.15, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(40, 49); g.lineTo(37.4, 56); g.lineTo(42.6, 56); g.closePath(); g.fill();
    qOlhoVermelho(g, 34, 43, 1.8, 0.8); qOlhoVermelho(g, 46, 43, 1.8, 0.8);
    g.fillStyle = "rgb(24,18,12)"; g.fillRect(31, 59, 18, 1.2);

    for (let k = 0; k < 8; k++) { g.fillStyle = "rgb(16,12,8)"; g.fillRect(32.2 + k * 2.2, 59, 0.5, 6); }

    g.strokeStyle = "rgba(30,24,14,0.7)"; g.lineWidth = 0.5; g.beginPath(); g.moveTo(44, 30); g.lineTo(41, 36); g.lineTo(43.5, 40); g.stroke();
  } else if (v === 3) {
    // espectro: só o capuz e dois olhos na escuridão
    g.beginPath(); g.moveTo(12, 100); g.bezierCurveTo(10, 56, 18, 20, 40, 12); g.bezierCurveTo(62, 20, 70, 56, 68, 100); g.closePath();
    g.fillStyle = qLinear(g, 10, 10, 70, 100, [[0, "rgb(46,50,60)"], [0.6, "rgb(14,16,22)"], [1, "rgb(2,2,4)"]]); g.fill();
    qFios(g, rnd, 70, 10, 14, 70, 100, 1.45, 0.4, 30, ["rgba(130,136,150,0.2)", "rgba(0,0,0,0.6)"], 1.4);
    g.beginPath(); g.ellipse(40, 44, 14, 20, 0, 0, Math.PI * 2); g.fillStyle = "rgb(1,1,2)"; g.fill();
    qSuave(g, 40, 44, 16, 22, "0,0,0", 0.9);
    qOlhoVermelho(g, 34, 42, 2.1, 0.38, 0.3); qOlhoVermelho(g, 46, 42, 2.1, 0.38, -0.3);
    qSuave(g, 40, 90, 34, 12, "150,160,176", 0.22); qSuave(g, 22, 80, 12, 6, "150,160,176", 0.12);
  } else if (v === 4) {
    // aranha enorme
    g.strokeStyle = "rgba(210,210,216,0.18)"; g.lineWidth = 0.4;

    for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(34 + k * 6, 100); g.stroke(); }

    for (const dx of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const y0 = 40 + k * 4;
        const jx = 40 + dx * (22 + k * 2);
        const jy = 14 + k * 8;

        g.lineCap = "round";
        g.strokeStyle = "rgb(18,12,10)"; g.lineWidth = 3.2;
        g.beginPath(); g.moveTo(40 + dx * 7, y0); g.quadraticCurveTo(40 + dx * 14, jy - 6, jx, jy); g.lineTo(40 + dx * 36, 70 + k * 6); g.stroke();
        g.strokeStyle = "rgba(190,150,110,0.35)"; g.lineWidth = 0.8;
        g.beginPath(); g.moveTo(40 + dx * 7 - 1, y0 - 1); g.quadraticCurveTo(40 + dx * 14 - 1, jy - 7, jx - 1, jy - 1); g.stroke();
      }
    }

    g.beginPath(); g.ellipse(40, 70, 18, 22, 0, 0, Math.PI * 2);
    g.fillStyle = qLinear(g, 22, 50, 58, 92, [[0, "rgb(98,70,50)"], [0.5, "rgb(46,30,22)"], [1, "rgb(8,5,4)"]]); g.fill();
    g.save(); g.beginPath(); g.ellipse(40, 70, 18, 22, 0, 0, Math.PI * 2); g.clip();
    qFios(g, rnd, 160, 20, 48, 60, 94, 1.6, 2.4, 5, ["rgba(190,150,100,0.35)", "rgba(10,6,4,0.6)"], 0.5);
    qSuave(g, 36, 62, 6, 8, "255,190,120", 0.18);
    g.restore();
    g.beginPath(); g.ellipse(40, 42, 12.5, 11, 0, 0, Math.PI * 2);
    g.fillStyle = qLinear(g, 28, 30, 52, 54, [[0, "rgb(112,82,58)"], [1, "rgb(16,10,8)"]]); g.fill();
    qFios(g, rnd, 60, 28, 32, 52, 53, 1.57, 1.8, 4, ["rgba(210,170,120,0.35)", "rgba(10,6,4,0.6)"], 0.5);
    qOlhoVermelho(g, 34.5, 39, 2.5, 0.85); qOlhoVermelho(g, 45.5, 39, 2.5, 0.85);
    qOlhoVermelho(g, 29.5, 42.5, 1.5, 0.85); qOlhoVermelho(g, 50.5, 42.5, 1.5, 0.85);

    for (const dx of [-1, 1]) { qOlhoVermelho(g, 38 + dx * 2, 44.4, 0.9, 0.85); qOlhoVermelho(g, 40 + dx * 7, 35.6, 0.9, 0.85); }

    for (const dx of [-1, 1]) {
      g.beginPath(); g.moveTo(40 + dx * 3, 48); g.quadraticCurveTo(40 + dx * 8, 54, 40 + dx * 4, 59); g.quadraticCurveTo(40 + dx * 4.6, 54, 40 + dx * 1, 49); g.closePath();
      g.fillStyle = qLinear(g, 40, 48, 40, 59, [[0, "rgb(70,44,30)"], [1, "rgb(224,208,170)"]]); g.fill();
    }
  } else if (v === 5) {
    // lobisomem
    for (const dx of [-1, 1]) {
      g.beginPath(); g.moveTo(40 + dx * 10, 30); g.lineTo(40 + dx * 17, 8); g.lineTo(40 + dx * 21, 36); g.closePath();
      g.fillStyle = qRgb([66, 46, 30]); g.fill();
      g.beginPath(); g.moveTo(40 + dx * 12, 30); g.lineTo(40 + dx * 17, 14); g.lineTo(40 + dx * 19, 33); g.closePath(); g.fillStyle = "rgba(24,10,8,0.8)"; g.fill();
    }

    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(12, 100); g.bezierCurveTo(14, 76, 24, 66, 32, 62); g.lineTo(48, 62); g.bezierCurveTo(56, 66, 66, 76, 68, 100); g.closePath(); }, "rgb(52,38,26)", ["rgba(120,92,62,0.6)", "rgba(10,6,4,0.7)"], 1.4, 0.8, 160, 9, 0.7);
    qMassa(g, rnd, () => { g.beginPath(); g.ellipse(40, 42, 17.5, 21, 0, 0, Math.PI * 2); }, "rgb(92,68,46)", ["rgba(160,124,86,0.7)", "rgba(30,20,12,0.8)", "rgba(70,50,34,0.8)"], 1.57, 3.4, 420, 7, 0.55);
    qSuave(g, 54, 46, 9, 22, "0,0,0", 0.5);
    qSuave(g, 40, 56, 9, 10, "168,138,100", 0.9);
    qFios(g, rnd, 80, 32, 48, 48, 64, 1.57, 1.4, 5, ["rgba(210,180,140,0.5)", "rgba(80,56,36,0.7)"], 0.5);
    g.fillStyle = "rgb(8,6,6)"; g.beginPath(); g.ellipse(40, 50, 3.6, 2.4, 0, 0, Math.PI * 2); g.fill(); qSuave(g, 39, 49.4, 1.2, 0.7, "255,255,255", 0.4);
    g.beginPath(); g.moveTo(31, 57); g.quadraticCurveTo(40, 68, 49, 57); g.quadraticCurveTo(40, 60, 31, 57); g.fillStyle = "rgb(30,4,4)"; g.fill();
    qDentes(g, 32.5, 47.5, 58, 6, 5, [236,226,196], rnd);
    qDentes(g, 34, 46, 63, 4, -3.6, [226,214,184], rnd);
    qSuave(g, 31, 38, 6, 3.5, "10,6,4", 0.8, 0.3); qSuave(g, 49, 38, 6, 3.5, "10,6,4", 0.8, -0.3);
    qOlhoVermelho(g, 32, 40, 1.7, 0.6, 0.3); qOlhoVermelho(g, 48, 40, 1.7, 0.6, -0.3);
  } else if (v === 6) {
    // horror de tentáculos e muitos olhos
    for (let k = 0; k < 7; k++) {
      const x0 = 24 + k * 5.4;
      const x1 = 6 + k * 11 + (rnd() - 0.5) * 6;

      g.lineCap = "round";
      g.strokeStyle = qLinear(g, x0, 56, x1, 100, [[0, "rgb(92,60,110)"], [1, "rgb(14,8,20)"]]); g.lineWidth = 5.4 - (k % 3) * 0.8;
      g.beginPath(); g.moveTo(x0, 56); g.bezierCurveTo(x0 + (k % 2 ? 14 : -14), 68, x1 - (k % 2 ? 12 : -12), 80, x1, 100); g.stroke();
      g.strokeStyle = "rgba(210,170,230,0.28)"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x0 - 1, 57); g.bezierCurveTo(x0 + (k % 2 ? 14 : -14) - 1, 68, x1 - (k % 2 ? 12 : -12) - 1, 80, x1 - 1, 100); g.stroke();
    }

    g.beginPath(); g.ellipse(40, 38, 19, 19, 0, 0, Math.PI * 2);
    g.fillStyle = qLinear(g, 24, 20, 58, 58, [[0, "rgb(142,98,160)"], [0.5, "rgb(84,50,100)"], [1, "rgb(18,8,26)"]]); g.fill();
    g.save(); g.beginPath(); g.ellipse(40, 38, 19, 19, 0, 0, Math.PI * 2); g.clip();
    qFios(g, rnd, 60, 22, 20, 58, 58, 0.5, 3, 5, ["rgba(30,10,40,0.35)", "rgba(210,170,230,0.16)"], 0.6);
    qSuave(g, 32, 26, 8, 5, "255,235,255", 0.35, -0.4); qSuave(g, 54, 46, 9, 20, "0,0,0", 0.5);
    g.restore();
    qOlhoVermelho(g, 40, 32, 3.4, 0.9); qOlhoVermelho(g, 29, 38, 1.8, 0.9); qOlhoVermelho(g, 51, 38, 1.8, 0.9);
    qOlhoVermelho(g, 33, 24, 1.2, 0.9); qOlhoVermelho(g, 47, 24, 1.2, 0.9); qOlhoVermelho(g, 34, 46, 1.4, 0.9); qOlhoVermelho(g, 46, 46, 1.4, 0.9);
    g.beginPath(); g.ellipse(40, 54, 8, 3, 0, 0, Math.PI * 2); g.fillStyle = "rgb(16,2,10)"; g.fill();
    qDentes(g, 33, 47, 52.8, 10, 3, [220, 210, 196], rnd);
    qDentes(g, 33, 47, 55.4, 10, -2.4, [220, 210, 196], rnd);
  } else {
    // morto-vivo apodrecido
    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(14, 100); g.bezierCurveTo(16, 80, 26, 70, 33, 65); g.lineTo(47, 65); g.bezierCurveTo(54, 70, 64, 80, 66, 100); g.closePath(); }, "rgb(40,38,30)", ["rgba(104,98,76,0.4)", "rgba(8,8,6,0.7)"], 1.2, 1.2, 60, 14, 1);
    g.fillStyle = "rgba(16,16,12,0.9)"; g.beginPath(); g.moveTo(30, 66); g.lineTo(34, 76); g.lineTo(38, 68); g.lineTo(40, 80); g.lineTo(44, 67); g.lineTo(50, 74); g.lineTo(50, 66); g.closePath(); g.fill();
    g.beginPath(); g.ellipse(40, 44, 14.5, 19.5, 0, 0, Math.PI * 2);
    g.fillStyle = qLinear(g, 26, 24, 54, 64, [[0, "rgb(146,150,118)"], [0.55, "rgb(108,112,86)"], [1, "rgb(64,68,50)"]]); g.fill();
    g.save(); g.beginPath(); g.ellipse(40, 44, 14.5, 19.5, 0, 0, Math.PI * 2); g.clip();
    qSuave(g, 36, 30, 9, 9, "230,230,190", 0.22); qSuave(g, 53, 48, 7, 20, "0,0,0", 0.5);
    qSuave(g, 30, 54, 5, 6, "70,74,40", 0.5); qSuave(g, 48, 32, 4, 5, "92,40,34", 0.55); qSuave(g, 44, 58, 6, 4, "50,20,16", 0.5);
    qFios(g, rnd, 70, 26, 24, 54, 64, 1.4, 2.4, 5, ["rgba(40,46,30,0.4)", "rgba(190,190,150,0.15)", "rgba(80,16,12,0.35)"], 0.5);
    // bochecha rasgada mostrando a mandíbula
    g.fillStyle = "rgb(18,4,4)"; g.beginPath(); g.moveTo(26, 52); g.lineTo(34, 54); g.lineTo(34, 62); g.lineTo(27, 60); g.closePath(); g.fill();
    g.restore();
    g.fillStyle = "rgb(214,204,170)"; for (let k = 0; k < 4; k++) g.fillRect(27.4 + k * 1.7, 55 + (k % 2) * 0.4, 1.1, 4.4);
    qSuave(g, 33, 40, 5.6, 4.4, "2,2,2", 0.95); qSuave(g, 47, 40, 5, 4, "6,4,2", 0.8);
    qOlhoVermelho(g, 47, 40, 1.6, 0.7);
    g.fillStyle = "rgba(8,6,6,0.9)"; g.beginPath(); g.moveTo(40, 46); g.lineTo(38.2, 53); g.lineTo(40, 52); g.lineTo(41.8, 53); g.closePath(); g.fill();
    g.strokeStyle = "rgba(14,6,4,0.9)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(34, 60); g.quadraticCurveTo(41, 62.5, 48, 59.5); g.stroke();
    g.strokeStyle = "rgba(90,8,8,0.55)"; g.lineWidth = 1;

    for (let k = 0; k < 4; k++) { const x = 34 + k * 4; g.beginPath(); g.moveTo(x, 60); g.lineTo(x + (rnd() - 0.5) * 2, 66 + rnd() * 8); g.stroke(); }

    g.strokeStyle = "rgba(26,22,16,0.8)"; g.lineWidth = 0.6;

    for (let k = 0; k < 9; k++) { const x = 27 + rnd() * 26; g.beginPath(); g.moveTo(x, 26 + rnd() * 3); g.quadraticCurveTo(x + (rnd() - 0.5) * 8, 20, x + (rnd() - 0.5) * 12, 14 + rnd() * 8); g.stroke(); }
  }
  // boca abrindo: o escuro por dentro aparece e a mandíbula desce
  const boca = [[40, 55, 16], [40, 57, 14], [40, 60, 12], null, null, [40, 58, 12], [40, 54, 12], [40, 60, 10]][v];

  if (boca && qAnim.boca > 0) {
    const [bx, by, bl] = boca;
    const d = qAnim.boca;
    const r2 = qAleatorio(v + 5);

    g.beginPath(); g.ellipse(bx, by + 2 + d * 2.4, bl * 0.42, d * 3.6, 0, 0, Math.PI * 2); g.fillStyle = "rgb(10,0,0)"; g.fill();
    qDentes(g, bx - bl * 0.3, bx + bl * 0.3, by, 6, 4.5, [228, 218, 186], r2);
    qDentes(g, bx - bl * 0.28, bx + bl * 0.28, by + 2 + d * 6, 5, -3.2, [214, 204, 172], r2);
  }
}

// ---------------------------------------------------------------- acabamento
function qAcabamento(g, rnd, monstro) {
  // verniz amarelado e escuro
  g.fillStyle = monstro ? "rgba(20,10,0,0.16)" : "rgba(60,34,8,0.2)";
  g.fillRect(0, 0, LAB_QUADRO_W, LAB_QUADRO_H);

  // grão da tela
  for (let k = 0; k < 1500; k++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(0,0,0,0.07)" : "rgba(255,240,210,0.05)";
    g.fillRect(rnd() * LAB_QUADRO_W, rnd() * LAB_QUADRO_H, 0.8, 0.8);
  }

  // rachaduras do verniz
  for (let k = 0; k < 9; k++) {
    let x = 6 + rnd() * 68;
    let y = 6 + rnd() * 88;

    g.strokeStyle = "rgba(0,0,0,0.28)"; g.lineWidth = 0.35;
    g.beginPath(); g.moveTo(x, y);

    for (let s = 0; s < 5; s++) { x += (rnd() - 0.5) * 7; y += rnd() * 5; g.lineTo(x, y); }

    g.stroke();
  }

  // manchas de umidade e poeira nos cantos
  qSuave(g, 6, 94, 24, 14, "20,14,6", 0.5);
  qSuave(g, 76, 8, 22, 14, "20,14,6", 0.4);
  qSuave(g, 60 + rnd() * 10, 80, 10, 7, "60,70,40", 0.12);
  qSuave(g, 40, 50, 60, 70, "0,0,0", 0);

  const vinheta = g.createRadialGradient(40, 46, 22, 40, 50, 62);

  vinheta.addColorStop(0, "rgba(0,0,0,0)");
  vinheta.addColorStop(1, "rgba(0,0,0,0.6)");
  g.fillStyle = vinheta;
  g.fillRect(0, 0, LAB_QUADRO_W, LAB_QUADRO_H);
}

function qMoldura(g, rnd, monstro) {
  const W = LAB_QUADRO_W;
  const H = LAB_QUADRO_H;
  const m = 7;

  // madeira escura entalhada
  g.beginPath(); g.rect(0, 0, W, H); g.rect(m, m, W - 2 * m, H - 2 * m);
  g.fillStyle = qLinear(g, 0, 0, W, H, monstro ? [[0, "rgb(86,62,40)"], [0.5, "rgb(46,30,18)"], [1, "rgb(26,16,10)"]] : [[0, "rgb(196,152,66)"], [0.45, "rgb(120,82,30)"], [1, "rgb(52,32,12)"]]);
  g.fill("evenodd");
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.rect(m, m, W - 2 * m, H - 2 * m); g.clip("evenodd");

  for (let k = 0; k < 120; k++) {
    g.strokeStyle = rnd() < 0.5 ? "rgba(255,226,150,0.14)" : "rgba(0,0,0,0.2)"; g.lineWidth = 0.4;
    const y = rnd() * H;
    g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + (rnd() - 0.5) * 3); g.stroke();
  }

  g.restore();

  // relevo: luz no alto e à esquerda, sombra embaixo e à direita
  g.strokeStyle = "rgba(255,236,170,0.6)"; g.lineWidth = 0.8;
  g.beginPath(); g.moveTo(0.5, H - 0.5); g.lineTo(0.5, 0.5); g.lineTo(W - 0.5, 0.5); g.stroke();
  g.strokeStyle = "rgba(0,0,0,0.6)";
  g.beginPath(); g.moveTo(W - 0.5, 0.5); g.lineTo(W - 0.5, H - 0.5); g.lineTo(0.5, H - 0.5); g.stroke();

  // filete dourado junto à pintura
  g.strokeStyle = qLinear(g, 0, 0, W, H, [[0, "rgb(246,214,120)"], [0.5, "rgb(170,124,40)"], [1, "rgb(96,66,18)"]]); g.lineWidth = 1.6;
  g.strokeRect(m - 1, m - 1, W - 2 * m + 2, H - 2 * m + 2);
  g.strokeStyle = "rgba(0,0,0,0.65)"; g.lineWidth = 1.2;
  g.strokeRect(m + 0.8, m + 0.8, W - 2 * m - 1.6, H - 2 * m - 1.6);
  g.strokeStyle = "rgba(0,0,0,0.5)"; g.lineWidth = 0.8;
  g.strokeRect(3, 3, W - 6, H - 6);

  // rosetas nos cantos
  for (const [x, y] of [[3.6, 3.6], [W - 3.6, 3.6], [3.6, H - 3.6], [W - 3.6, H - 3.6]]) {
    qSuave(g, x, y, 3, 3, "230,190,90", monstro ? 0.55 : 0.9);
    qSuave(g, x - 0.5, y - 0.5, 1, 1, "255,246,200", 0.7);
  }

  // sujeira antiga na madeira
  qSuave(g, 10, H - 2, 20, 4, "0,0,0", 0.4);
}

function qFinalizar(px, monstro) {
  // olhos que brilham: pixels de vermelho vivo ganham alfa 254 (o motor desenha sem aplicar a luz)
  if (!monstro) return;

  for (let k = 0; k < px.length; k++) {
    const cor = px[k];
    const r = cor & 255;
    const gr = (cor >>> 8) & 255;
    const b = (cor >>> 16) & 255;

    if (r > 215 && gr < 95 && b < 85) px[k] = ((254 << 24) | (cor & 0xffffff)) >>> 0;
  }
}

let qCanvasGrande = null;

// pinta o quadro n (com ou sem animação) e devolve os pixels
function labPintarQuadro(i, anim) {
  const S = 2;

  if (!qCanvasGrande) {
    qCanvasGrande = document.createElement("canvas");
    qCanvasGrande.width = LAB_QUADRO_W * S;
    qCanvasGrande.height = LAB_QUADRO_H * S;
  }

  qAnim = anim || { olhar: 0, boca: 0, dx: 0, dy: 0, rot: 0 };

  const monstro = i >= LAB_QUADROS_PESSOAS;
  const rnd = qAleatorio(i * 977 + 31);
  const g = qCanvasGrande.getContext("2d");

  g.setTransform(S, 0, 0, S, 0, 0);
  g.clearRect(0, 0, LAB_QUADRO_W, LAB_QUADRO_H);
  g.save();
  g.beginPath();
  g.rect(7, 7, LAB_QUADRO_W - 14, LAB_QUADRO_H - 14);
  g.clip();

  if (monstro) qPintarMonstro(g, i - LAB_QUADROS_PESSOAS, rnd);
  else qPintarPessoa(g, i, rnd);

  g.restore();
  g.save();
  g.beginPath();
  g.rect(7, 7, LAB_QUADRO_W - 14, LAB_QUADRO_H - 14);
  g.clip();
  qAcabamento(g, rnd, monstro);
  g.restore();
  qMoldura(g, rnd, monstro);

  // reduz para o tamanho final (a redução suaviza as bordas)
  const c = document.createElement("canvas");

  c.width = LAB_QUADRO_W;
  c.height = LAB_QUADRO_H;

  const h = c.getContext("2d");

  h.imageSmoothingEnabled = true;
  h.imageSmoothingQuality = "high";
  h.drawImage(qCanvasGrande, 0, 0, LAB_QUADRO_W, LAB_QUADRO_H);

  const px = labCanvasParaSprite(c, () => false).px;

  qFinalizar(px, monstro);
  qAnim = { olhar: 0, boca: 0, dx: 0, dy: 0, rot: 0 };

  return px;
}

function labCriarQuadros() {
  const quadros = [];

  for (let i = 0; i < LAB_QUADROS_TOTAL; i++) quadros.push(labPintarQuadro(i, null));

  return quadros;
}

// quais quadros podem ganhar vida: 3 retratos (mulher, velho, nobre) e todos os monstros
function labQuadroPodeSerVivo(tipo) {
  return tipo === 1 || tipo === 2 || tipo === 6 || tipo >= LAB_QUADROS_PESSOAS;
}

// os 6 passos do "tremor" (o 0 é a pose calma): cabeça balança, boca abre e fecha
const LAB_QUADRO_PASSOS = [
  { boca: 0, dx: 0, dy: 0, rot: 0 },
  { boca: 0.55, dx: -0.9, dy: 0.4, rot: -0.035 },
  { boca: 1, dx: 0.8, dy: -0.3, rot: 0.03 },
  { boca: 0.35, dx: -0.7, dy: 0.5, rot: -0.04 },
  { boca: 0.9, dx: 1, dy: -0.4, rot: 0.035 },
  { boca: 0.2, dx: -0.5, dy: 0.2, rot: -0.025 },
];

const labQuadroAnimado = { quadrosPorCena: new Map(), tempo: -1, mapa: null, novosNestaCena: 0 };

// Pixels do quadro que está na face `qi` da parede, com os olhos virados para o jogador e, de perto, boca e cabeça mexendo.
// Os quadros vivos são pintados sob demanda (no máximo 1 nova pose por imagem) e guardados.
function labQuadroDaParede(mapa, tex, tipo, qi, p) {
  const parado = tex.quadros[tipo];

  if (!mapa.quadrosVivos || !mapa.quadrosVivos[qi] || p.tempo === undefined) return parado;

  const c = labQuadroAnimado;

  if (c.tempo !== p.tempo || c.mapa !== mapa) {
    c.tempo = p.tempo;
    c.mapa = mapa;
    c.quadrosPorCena.clear();
    c.novosNestaCena = 0;
  }

  if (c.quadrosPorCena.has(qi)) return c.quadrosPorCena.get(qi);

  const tam = mapa.tam;
  const face = qi % 4;
  const cel = (qi - face) / 4;
  const cx = (cel % tam) + 0.5 + (face === 0 ? -0.5 : face === 1 ? 0.5 : 0);
  const cy = ((cel / tam) | 0) + 0.5 + (face === 2 ? -0.5 : face === 3 ? 0.5 : 0);
  const dx = p.x - cx;
  const dy = p.y - cy;
  const dist = Math.hypot(dx, dy);
  let r = parado;

  if (dist < 9) {
    // eixo da largura do quadro, visto de frente (o mesmo sentido em que a textura é lida)
    const u = face === 0 ? -dy : face === 1 ? dy : face === 2 ? dx : -dx;
    const olhar = u / (dist || 1) > 0.3 ? 1 : u / (dist || 1) < -0.3 ? -1 : 0;
    const passo = dist < 6 ? 1 + (Math.floor(p.tempo * 9 + cel * 0.37) % 5) : 0;
    const chave = `${tipo}|${olhar}|${passo}`;
    const cache = tex.quadrosVivos || (tex.quadrosVivos = new Map());

    r = cache.get(chave);

    if (!r && c.novosNestaCena < 1) {
      c.novosNestaCena++;
      r = labPintarQuadro(tipo, { olhar, ...LAB_QUADRO_PASSOS[passo] });
      cache.set(chave, r);
    }

    if (!r) r = cache.get(`${tipo}|${olhar}|0`) || parado;
  }

  c.quadrosPorCena.set(qi, r);

  return r;
}

// Escolhe onde pendurar os quadros: paredes que dão para um corredor ou sala, longe do início e dos móveis
function labColocarQuadros(mapa, semente) {
  const rnd = labAleatorio((semente * 7919 + 4242) >>> 0);
  const tam = mapa.tam;
  const q = new Int16Array(tam * tam * 4);
  const vivos = new Uint8Array(tam * tam * 4);
  const feitos = [];
  const dirs = [[-1, 0, 0], [1, 0, 1], [0, -1, 2], [0, 1, 3]];     // face 0: aberta para oeste (-x) ... 3: aberta para sul (+y)

  for (let y = 1; y < tam - 1; y++) {
    for (let x = 1; x < tam - 1; x++) {
      const i = y * tam + x;

      if (mapa.tiles[i] !== 1 || !mapa.tipos[i] || mapa.tipos[i] === 5) continue;

      for (const [dx, dy, face] of dirs) {
        const nx = x + dx;
        const ny = y + dy;

        if (mapa.tiles[ny * tam + nx] !== 0) continue;
        if (rnd() > 0.13) continue;
        if (Math.abs(nx + 0.5 - mapa.inicio.x) + Math.abs(ny + 0.5 - mapa.inicio.y) < 4) continue;
        if (feitos.some(([fx, fy]) => Math.abs(fx - x) + Math.abs(fy - y) < 4)) continue;

        // não pendura onde há móvel encostado
        const cx = x + 0.5 + dx * 0.5;
        const cy = y + 0.5 + dy * 0.5;

        if (mapa.moveis.some((mv) => Math.hypot(mv.x - cx, mv.y - cy) < 1.1)) continue;

        const monstro = rnd() < 0.45;
        const tipo = monstro ? LAB_QUADROS_PESSOAS + Math.floor(rnd() * LAB_QUADROS_MONSTROS) : Math.floor(rnd() * LAB_QUADROS_PESSOAS);

        q[i * 4 + face] = tipo + 1;
        if (labQuadroPodeSerVivo(tipo) && rnd() < 0.55) vivos[i * 4 + face] = 1;
        feitos.push([x, y]);
        break;
      }
    }
  }

  mapa.quadros = q;
  mapa.quadrosVivos = vivos;
  mapa.totalDeQuadros = feitos.length;
}
