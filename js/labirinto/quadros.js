/* js/labirinto/quadros.js
   QUADROS NAS PAREDES do labirinto (4.56.0): retratos de pessoas antigas e pinturas de monstros, desenhados por código
   (nenhuma imagem). Cada quadro tem 64×80 pixels e entra no raycaster no lugar de um pedaço da parede (ver motor.js).
   Os olhos vermelhos brilhantes dos monstros são marcados com alfa 254 e aparecem no escuro, sem depender da lanterna.
*/

const LAB_QUADRO_W = 64;
const LAB_QUADRO_H = 80;
const LAB_QUADROS_PESSOAS = 8;
const LAB_QUADROS_MONSTROS = 8;
const LAB_QUADROS_TOTAL = LAB_QUADROS_PESSOAS + LAB_QUADROS_MONSTROS;

function labMoldura(g, cor1, cor2) {
  const grad = g.createLinearGradient(0, 0, LAB_QUADRO_W, LAB_QUADRO_H);

  grad.addColorStop(0, cor1);
  grad.addColorStop(0.5, cor2);
  grad.addColorStop(1, cor1);
  g.fillStyle = grad;
  g.fillRect(0, 0, LAB_QUADRO_W, LAB_QUADRO_H);

  // relevo da moldura
  g.strokeStyle = "rgba(255,240,190,0.55)";
  g.lineWidth = 1;
  g.strokeRect(1.5, 1.5, LAB_QUADRO_W - 3, LAB_QUADRO_H - 3);
  g.strokeStyle = "rgba(0,0,0,0.6)";
  g.strokeRect(4.5, 4.5, LAB_QUADRO_W - 9, LAB_QUADRO_H - 9);
  g.fillStyle = "rgba(0,0,0,0.35)";
  g.fillRect(0, LAB_QUADRO_H - 3, LAB_QUADRO_W, 3);
}

function labElipse(g, x, y, rx, ry, cor) {
  g.fillStyle = cor;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
}

function labOlhos(g, y, sep, rx, ry, corIris, brilho) {
  for (const dx of [-1, 1]) {
    labElipse(g, 32 + dx * sep, y, rx, ry, "#e8e4d2");
    labElipse(g, 32 + dx * sep, y, rx * 0.55, ry * 0.9, corIris);
    labElipse(g, 32 + dx * sep, y, rx * 0.25, ry * 0.5, "#050505");

    if (brilho) labElipse(g, 32 + dx * sep - 0.6, y - 0.6, 0.7, 0.7, "#ffffff");
  }
}

// Retratos de gente: busto com cabeça, cabelo, roupa e um detalhe que muda de quadro para quadro
function labPintarPessoa(g, v) {
  const peles = ["#d9a77a", "#e4b98f", "#c68a5e", "#e8c7a0", "#d3a074", "#efd0ad", "#c9946a", "#dba980"];
  const pele = peles[v];
  const fundos = [["#2b2a1f", "#0d0c08"], ["#1f2b2a", "#080d0d"], ["#33261c", "#0e0a07"], ["#26222e", "#0a080d"], ["#2a2a2a", "#0b0b0b"], ["#2d2a1c", "#0c0a06"], ["#24282f", "#080a0d"], ["#2f1f1f", "#0d0707"]];
  const bg = g.createRadialGradient(32, 30, 4, 32, 40, 48);

  bg.addColorStop(0, fundos[v][0]);
  bg.addColorStop(1, fundos[v][1]);
  g.fillStyle = bg;
  g.fillRect(5, 5, 54, 70);

  const roupa = ["#2a4a7a", "#8a1f2d", "#1c1c20", "#a02a2a", "#4d5260", "#3c7a4a", "#2c2c34", "#8a1428"][v];

  // cabelo de trás (mulher, nobre de peruca, senhora)
  if (v === 1) labElipse(g, 32, 40, 17, 24, "#6a2f14");
  if (v === 3) { labElipse(g, 32, 34, 17, 21, "#efeee8"); labElipse(g, 17, 46, 6, 8, "#efeee8"); labElipse(g, 47, 46, 6, 8, "#efeee8"); }

  // ombros e roupa
  g.fillStyle = roupa;
  g.beginPath();
  g.moveTo(6, 75);
  g.quadraticCurveTo(10, 56, 25, 52);
  g.lineTo(39, 52);
  g.quadraticCurveTo(54, 56, 58, 75);
  g.closePath();
  g.fill();
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fillRect(6, 66, 52, 9);

  // gola e pescoço
  g.fillStyle = pele;
  g.fillRect(27, 46, 10, 9);

  if (v === 3 || v === 6) {
    g.fillStyle = "#f2efe4";
    g.beginPath();
    g.moveTo(24, 52); g.lineTo(32, 64); g.lineTo(40, 52); g.lineTo(36, 51); g.lineTo(32, 56); g.lineTo(28, 51);
    g.closePath();
    g.fill();
  } else if (v === 7) {
    g.fillStyle = "#f4f1ea";
    g.fillRect(14, 56, 36, 7);
    g.fillStyle = "#222";

    for (let k = 0; k < 6; k++) g.fillRect(17 + k * 6, 58, 2, 2);
  } else if (v === 1) {
    g.fillStyle = "#f2f2ee";

    for (let k = 0; k < 7; k++) labElipse(g, 22 + k * 3, 54 + Math.abs(3 - k) * 0.8, 1.3, 1.3, "#f2f2ee");
  } else {
    g.fillStyle = "#e9e6da";
    g.fillRect(26, 52, 12, 3);
  }

  // cabeça
  const rx = v === 5 ? 12 : 10.5;
  const ry = v === 5 ? 12 : 14;

  labElipse(g, 32, 35, rx, ry, pele);
  labElipse(g, 21.5, 36, 2, 3.2, pele);
  labElipse(g, 42.5, 36, 2, 3.2, pele);
  g.fillStyle = "rgba(120,60,30,0.25)";
  g.beginPath();
  g.ellipse(32, 41, rx * 0.9, ry * 0.45, 0, 0, Math.PI);
  g.fill();

  // cabelo da frente, chapéu e coroa
  if (v === 0 || v === 5) { g.fillStyle = v === 0 ? "#4a2a14" : "#2a170c"; g.beginPath(); g.ellipse(32, 26, rx + 1, 8, 0, Math.PI, Math.PI * 2); g.fill(); }
  if (v === 1) { g.fillStyle = "#6a2f14"; g.beginPath(); g.ellipse(32, 25, rx + 1.5, 8, 0, Math.PI, Math.PI * 2); g.fill(); }
  if (v === 2) { g.fillStyle = "#d9d9d2"; g.fillRect(21, 31, 3, 10); g.fillRect(40, 31, 3, 10); }
  if (v === 4) { g.fillStyle = "#7b8190"; g.beginPath(); g.ellipse(32, 28, rx + 2, 11, 0, Math.PI, Math.PI * 2); g.fill(); g.fillRect(20, 28, 24, 3); g.fillStyle = "#464b59"; g.fillRect(31, 19, 2, 10); }
  if (v === 6) { g.fillStyle = "#f2efe6"; g.beginPath(); g.ellipse(32, 27, rx + 3, 11, 0, Math.PI, Math.PI * 2); g.fill(); g.fillRect(20, 27, 4, 14); g.fillRect(40, 27, 4, 14); }
  if (v === 7) {
    g.fillStyle = "#e0b43a";
    g.beginPath(); g.moveTo(21, 26); g.lineTo(21, 15); g.lineTo(26, 21); g.lineTo(32, 13); g.lineTo(38, 21); g.lineTo(43, 15); g.lineTo(43, 26); g.closePath(); g.fill();
    labElipse(g, 32, 24, 1.6, 1.6, "#c8142a");
    g.fillStyle = "#9a1a28"; g.fillRect(21, 26, 22, 3);
  }

  // rosto
  const iris = ["#3a5a7a", "#2c6a4a", "#5a3a20", "#3a6a9a", "#4a4a4a", "#5a7a3a", "#6a4a2a", "#2a4a5a"][v];

  labOlhos(g, v === 5 ? 36 : 34, 4.6, 2.6, 1.9, iris, true);
  g.strokeStyle = v === 2 || v === 6 ? "#cfcfc8" : "#3a2412";
  g.lineWidth = 1;

  for (const dx of [-1, 1]) {
    g.beginPath(); g.moveTo(32 + dx * 2, 30.5); g.lineTo(32 + dx * 7, 30 - (dx > 0 ? 0.5 : 0)); g.stroke();
  }

  g.strokeStyle = "rgba(100,50,25,0.7)";
  g.beginPath(); g.moveTo(32, 36); g.lineTo(31, 41); g.lineTo(33.5, 41.5); g.stroke();
  g.strokeStyle = v === 1 || v === 7 ? "#a0303a" : "#8a4a3a";
  g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(28.5, 45); g.quadraticCurveTo(32, v === 5 ? 47.5 : 46, 35.5, 45); g.stroke();

  if (v === 0) { g.fillStyle = "#3a2210"; g.fillRect(27, 43, 10, 1.6); }
  if (v === 2) { g.fillStyle = "#e6e6df"; g.beginPath(); g.ellipse(32, 45, 9, 8, 0, 0, Math.PI); g.fill(); g.fillRect(28, 43, 8, 2); }
  if (v === 7) { g.fillStyle = "#e6e6df"; g.beginPath(); g.ellipse(32, 46, 6, 4.5, 0, 0, Math.PI); g.fill(); }
  if (v === 5) { g.fillStyle = "#d02a4a"; g.fillRect(26, 51, 5, 3); g.fillRect(33, 51, 5, 3); labElipse(g, 32, 52.5, 1.6, 1.6, "#a01a38"); }

  if (v === 3) { g.strokeStyle = "#444"; g.lineWidth = 0.8; g.strokeRect(25.5, 31.5, 5.5, 4); g.strokeRect(33, 31.5, 5.5, 4); }
}

// Pinturas de monstros: os olhos vermelhos (#ff2a1a) viram pontos que brilham no escuro
function labPintarMonstro(g, v) {
  const bg = g.createRadialGradient(32, 38, 3, 32, 40, 48);
  const fundos = [["#1c2a1c", "#050805"], ["#3a1010", "#0c0303"], ["#26262e", "#06060a"], ["#12202e", "#03070c"], ["#1c1630", "#050309"], ["#22261a", "#070805"], ["#2a1030", "#08030a"], ["#2a2014", "#0a0705"]];

  bg.addColorStop(0, fundos[v][0]);
  bg.addColorStop(1, fundos[v][1]);
  g.fillStyle = bg;
  g.fillRect(5, 5, 54, 70);

  const olho = (x, y, r) => {
    labElipse(g, x, y, r * 1.8, r * 1.8, "rgba(255,40,20,0.25)");
    labElipse(g, x, y, r, r * 0.8, "#ff2a1a");
    labElipse(g, x, y, r * 0.35, r * 0.7, "#2a0000");
  };
  const dentes = (x0, x1, y, n, h, cor) => {
    g.fillStyle = cor;

    for (let k = 0; k < n; k++) {
      const x = x0 + ((x1 - x0) * (k + 0.5)) / n;

      g.beginPath(); g.moveTo(x - 1.6, y); g.lineTo(x, y + h); g.lineTo(x + 1.6, y); g.closePath(); g.fill();
    }
  };

  if (v === 0) {
    // ciclope
    labElipse(g, 32, 40, 21, 26, "#5e7a4a");
    labElipse(g, 32, 34, 12, 9, "#e8e0b0");
    olho(32, 34, 5);
    g.fillStyle = "#3a1a10"; g.fillRect(24, 22, 16, 3);
    g.fillStyle = "#1a0a0a"; g.beginPath(); g.ellipse(32, 55, 13, 8, 0, 0, Math.PI); g.fill();
    dentes(21, 43, 49, 7, 5, "#efe9cf");
    dentes(22, 42, 63, 6, -4, "#efe9cf");
    g.fillStyle = "#3a4a2a"; g.beginPath(); g.moveTo(14, 24); g.lineTo(8, 10); g.lineTo(20, 20); g.fill(); g.beginPath(); g.moveTo(50, 24); g.lineTo(56, 10); g.lineTo(44, 20); g.fill();
  } else if (v === 1) {
    // demônio
    labElipse(g, 32, 42, 19, 24, "#a02420");
    g.fillStyle = "#e8d8b0";
    g.beginPath(); g.moveTo(16, 28); g.quadraticCurveTo(8, 14, 14, 6); g.quadraticCurveTo(14, 18, 22, 24); g.fill();
    g.beginPath(); g.moveTo(48, 28); g.quadraticCurveTo(56, 14, 50, 6); g.quadraticCurveTo(50, 18, 42, 24); g.fill();
    olho(24, 35, 3.6);
    olho(40, 35, 3.6);
    g.strokeStyle = "#400808"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(18, 29); g.lineTo(28, 33); g.moveTo(46, 29); g.lineTo(36, 33); g.stroke();
    g.fillStyle = "#200404"; g.beginPath(); g.ellipse(32, 55, 11, 6, 0, 0, Math.PI); g.fill();
    dentes(22, 42, 53, 6, 7, "#f2ecd2");
  } else if (v === 2) {
    // caveira
    labElipse(g, 32, 34, 17, 20, "#d8d2b8");
    g.fillStyle = "#d8d2b8"; g.fillRect(23, 46, 18, 14);
    labElipse(g, 25, 34, 6, 7, "#0a0a0a"); labElipse(g, 39, 34, 6, 7, "#0a0a0a");
    olho(25, 35, 2.4); olho(39, 35, 2.4);
    g.fillStyle = "#1a1a1a"; g.beginPath(); g.moveTo(32, 40); g.lineTo(29, 47); g.lineTo(35, 47); g.closePath(); g.fill();
    g.fillStyle = "#14140f"; for (let k = 0; k < 6; k++) g.fillRect(24 + k * 3.2, 53, 1.2, 7);
    g.fillRect(23, 52.5, 18, 1);
    g.strokeStyle = "rgba(60,50,30,0.6)"; g.beginPath(); g.moveTo(40, 18); g.lineTo(36, 26); g.lineTo(39, 30); g.stroke();
  } else if (v === 3) {
    // fantasma
    const gr = g.createLinearGradient(0, 10, 0, 72);

    gr.addColorStop(0, "rgba(200,230,255,0.95)"); gr.addColorStop(1, "rgba(120,160,210,0.15)");
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(14, 70); g.lineTo(14, 32); g.quadraticCurveTo(14, 10, 32, 10); g.quadraticCurveTo(50, 10, 50, 32); g.lineTo(50, 70);
    for (let k = 0; k < 4; k++) g.quadraticCurveTo(46 - k * 8, 62 + (k % 2) * 6, 42 - k * 8 - 2, 70);
    g.closePath(); g.fill();
    labElipse(g, 25, 32, 4, 6, "#05070c"); labElipse(g, 39, 32, 4, 6, "#05070c");
    g.fillStyle = "#05070c"; g.beginPath(); g.ellipse(32, 47, 5, 8, 0, 0, Math.PI * 2); g.fill();
    olho(25, 33, 1.6); olho(39, 33, 1.6);
  } else if (v === 4) {
    // aranha gigante
    g.strokeStyle = "#0a0614"; g.lineWidth = 2.2;

    for (const dx of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        g.beginPath(); g.moveTo(32 + dx * 6, 36 + k * 2); g.quadraticCurveTo(32 + dx * 20, 16 + k * 9, 32 + dx * 25, 34 + k * 10); g.stroke();
      }
    }

    labElipse(g, 32, 54, 12, 14, "#1c1030"); labElipse(g, 32, 34, 10, 9, "#2a1844");
    g.fillStyle = "#6a2a8a"; g.beginPath(); g.moveTo(32, 46); g.lineTo(27, 58); g.lineTo(37, 58); g.fill();
    olho(27, 31, 2.1); olho(37, 31, 2.1);
    labElipse(g, 31, 36, 1.2, 1.2, "#ff2a1a"); labElipse(g, 33, 36, 1.2, 1.2, "#ff2a1a");
    labElipse(g, 28, 36, 1, 1, "#ff2a1a"); labElipse(g, 36, 36, 1, 1, "#ff2a1a");
    dentes(28, 36, 39, 2, 4, "#e8e0c0");
  } else if (v === 5) {
    // morto-vivo
    labElipse(g, 32, 40, 17, 23, "#6e8a62");
    g.fillStyle = "#2a2a22"; g.beginPath(); g.ellipse(32, 24, 17, 6, 0, Math.PI, Math.PI * 2); g.fill();
    for (let k = 0; k < 5; k++) g.fillRect(17 + k * 7, 22, 2, 7 + (k % 2) * 4);
    olho(25, 36, 3); olho(39, 38, 3.6);
    g.strokeStyle = "#2a3a28"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(22, 20); g.lineTo(30, 30); g.moveTo(40, 22); g.lineTo(44, 34); g.stroke();
    g.strokeStyle = "#1a1a14"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(24, 52); g.quadraticCurveTo(32, 56, 40, 51); g.stroke();
    for (let k = 0; k < 6; k++) g.fillRect(25 + k * 2.6, 51 + (k % 2), 1, 5);
    g.fillStyle = "rgba(120,0,0,0.6)"; g.fillRect(34, 56, 2, 8); g.fillRect(28, 58, 1.5, 5);
  } else if (v === 6) {
    // monstro de tentáculos e muitos olhos
    g.strokeStyle = "#5a2a6a"; g.lineWidth = 4;

    for (let k = 0; k < 6; k++) {
      g.beginPath(); g.moveTo(32, 50); g.quadraticCurveTo(10 + k * 9, 62 + (k % 2) * 6, 8 + k * 10, 74); g.stroke();
    }

    labElipse(g, 32, 36, 19, 20, "#7a3a8a");
    olho(32, 30, 5); olho(21, 38, 2.6); olho(43, 38, 2.6); olho(26, 46, 2); olho(38, 46, 2); olho(32, 41, 1.8);
    g.fillStyle = "#e0b0e8"; g.beginPath(); g.ellipse(32, 20, 5, 1.5, 0, 0, Math.PI * 2); g.fill();
  } else {
    // lobisomem
    labElipse(g, 32, 40, 21, 26, "#6a4a2a");
    g.fillStyle = "#4a3018"; g.beginPath(); g.moveTo(14, 28); g.lineTo(10, 8); g.lineTo(24, 22); g.fill(); g.beginPath(); g.moveTo(50, 28); g.lineTo(54, 8); g.lineTo(40, 22); g.fill();
    labElipse(g, 32, 50, 11, 12, "#8a6a42");
    olho(23, 33, 3.2); olho(41, 33, 3.2);
    g.fillStyle = "#0a0505"; g.beginPath(); g.moveTo(28, 44); g.lineTo(36, 44); g.lineTo(32, 49); g.fill();
    g.fillStyle = "#2a0606"; g.beginPath(); g.ellipse(32, 58, 9, 5, 0, 0, Math.PI); g.fill();
    dentes(24, 40, 56, 5, 6, "#f4efd8");
    dentes(25, 39, 63, 4, -4, "#f4efd8");
  }
}

// Envelhece: poeira, rachaduras, escurecimento nos cantos
function labEnvelhecerQuadro(g, semente) {
  g.fillStyle = "rgba(10,6,0,0.18)";
  g.fillRect(5, 5, 54, 70);
  g.strokeStyle = "rgba(230,220,190,0.22)";
  g.lineWidth = 0.7;

  for (let k = 0; k < 5; k++) {
    const x = 7 + labHash(k, semente, 3) * 50;
    const y = 7 + labHash(k, semente, 4) * 60;

    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (labHash(k, semente, 5) - 0.5) * 12, y + labHash(k, semente, 6) * 10);
    g.stroke();
  }

  const canto = g.createRadialGradient(32, 40, 18, 32, 40, 50);

  canto.addColorStop(0, "rgba(0,0,0,0)");
  canto.addColorStop(1, "rgba(0,0,0,0.45)");
  g.fillStyle = canto;
  g.fillRect(5, 5, 54, 70);
}

function labCriarQuadros() {
  const quadros = [];

  for (let i = 0; i < LAB_QUADROS_TOTAL; i++) {
    const c = document.createElement("canvas");

    c.width = LAB_QUADRO_W;
    c.height = LAB_QUADRO_H;

    const g = c.getContext("2d");
    const monstro = i >= LAB_QUADROS_PESSOAS;

    labMoldura(g, monstro ? "#4a3220" : "#6a4a1c", monstro ? "#8a6a3a" : "#d2ae52");
    g.save();
    g.beginPath();
    g.rect(5, 5, 54, 70);
    g.clip();

    if (monstro) labPintarMonstro(g, i - LAB_QUADROS_PESSOAS);
    else labPintarPessoa(g, i);

    labEnvelhecerQuadro(g, i);
    g.restore();

    const sprite = labCanvasParaSprite(c, () => false);
    const px = sprite.px;

    // olhos que brilham: pixels bem vermelhos ganham alfa 254 (o motor desenha sem aplicar a luz)
    if (monstro) {
      for (let k = 0; k < px.length; k++) {
        const cor = px[k];
        const r = cor & 255;
        const gr = (cor >>> 8) & 255;
        const b = (cor >>> 16) & 255;

        if (r > 190 && gr < 90 && b < 80) px[k] = ((254 << 24) | (cor & 0xffffff)) >>> 0;
      }
    }

    quadros.push(px);
  }

  return quadros;
}

// Escolhe onde pendurar os quadros: paredes que dão para um corredor ou sala, longe do início e dos móveis
function labColocarQuadros(mapa, semente) {
  const rnd = labAleatorio((semente * 7919 + 4242) >>> 0);
  const tam = mapa.tam;
  const q = new Int16Array(tam * tam * 4);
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
        feitos.push([x, y]);
        break;
      }
    }
  }

  mapa.quadros = q;
  mapa.totalDeQuadros = feitos.length;
}
