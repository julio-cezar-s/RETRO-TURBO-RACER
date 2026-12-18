/* js/labirinto/texturas.js
   TEXTURAS E FIGURAS (sprites) do labirinto, todas desenhadas por código (nenhum arquivo de imagem):
   tijolo, pedra, pedra úmida, tijolo com sangue, porta, chão e teto em 128×128 pixels, mais a criatura, a chave e a pilha.
   Cada textura é um Uint32Array (pixel = 0xAABBGGRR, o formato do ImageData). São criadas uma única vez, ao abrir o jogo.
*/

const LAB_TEX = 128;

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

function labFbm(x, y, s) {
  return labRuido(x, y, 32, s) * 0.45 + labRuido(x, y, 16, s + 1) * 0.3 + labRuido(x, y, 8, s + 2) * 0.17 + labRuido(x, y, 4, s + 3) * 0.08;
}

function labEmpacotar(r, g, b) {
  r = r < 0 ? 0 : r > 255 ? 255 : r | 0;
  g = g < 0 ? 0 : g > 255 ? 255 : g | 0;
  b = b < 0 ? 0 : b > 255 ? 255 : b | 0;

  return (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
}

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

function labTexPorta() {
  return labFazerTextura((x, y) => {
    const tabua = x >> 4;
    const lx = x & 15;
    const veio = labRuido(x * 4, y, 64, 51) * 0.6 + labRuido(x * 6, y * 0.4, 32, 52) * 0.4;
    let f = 0.7 + labHash(tabua, 2, 50) * 0.4;
    let r;
    let g;
    let b;

    f *= 0.65 + veio * 0.7;

    if (lx < 1 || lx > 14) f *= 0.4;

    r = 112 * f;
    g = 70 * f;
    b = 38 * f;

    // Faixas de ferro e rebites
    const faixa = (y > 18 && y < 32) || (y > 96 && y < 110);

    if (faixa) {
      const brilho = 0.55 + labRuido(x, y, 8, 53) * 0.6;

      r = 52 * brilho;
      g = 54 * brilho;
      b = 58 * brilho;

      if ((x % 16 === 8) && (y === 25 || y === 103)) {
        r = 130;
        g = 130;
        b = 135;
      }
    }

    // Placa da fechadura com um brilho dourado
    const dx = x - 64;
    const dy = y - 64;
    const d = Math.hypot(dx, dy);

    if (d < 13) {
      const brilho = 0.7 + (1 - d / 13) * 0.6;

      r = 190 * brilho;
      g = 150 * brilho;
      b = 50 * brilho;

      if (Math.hypot(dx, dy + 2) < 3.4 || (Math.abs(dx) < 1.8 && dy > 0 && dy < 9)) {
        r = 8;
        g = 6;
        b = 6;
      }
    }

    return [r, g, b];
  });
}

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

function labCriarTexturas() {
  return {
    paredes: [
      null,
      labTexTijolo([120, 62, 48], 11, false),
      labTexPedra(false),
      labTexPedra(true),
      labTexTijolo([112, 62, 50], 13, true),
      labTexPorta(),
    ],
    chao: labTexChao(),
    teto: labTexTeto(),
  };
}

// ----- Figuras (sprites): desenhadas num canvas escondido e guardadas como pixels -----

function labCanvasParaSprite(canvas, ehLuminoso) {
  const w = canvas.width;
  const h = canvas.height;
  const dados = canvas.getContext("2d").getImageData(0, 0, w, h).data;
  const px = new Uint32Array(dados.buffer.slice(0));
  const luz = new Uint8Array(w * h);

  for (let i = 0; i < px.length; i++) {
    const c = px[i];
    const r = c & 255;
    const g = (c >>> 8) & 255;
    const b = (c >>> 16) & 255;

    if (ehLuminoso(r, g, b)) luz[i] = 1;
  }

  return { w, h, px, luz };
}

function labDesenharCriatura() {
  const c = document.createElement("canvas");

  c.width = 128;
  c.height = 256;

  const g = c.getContext("2d");

  // corpo descarnado, cinza-pálido, com costelas aparentes e trapos escuros
  const corpo = g.createLinearGradient(0, 40, 0, 256);

  corpo.addColorStop(0, "#9a9187");
  corpo.addColorStop(0.45, "#6d655e");
  corpo.addColorStop(1, "#2c2723");
  g.fillStyle = corpo;

  g.beginPath();
  g.moveTo(64, 58);
  g.bezierCurveTo(42, 66, 38, 96, 42, 130);
  g.bezierCurveTo(34, 170, 40, 210, 32, 252);
  g.lineTo(54, 252);
  g.lineTo(59, 190);
  g.lineTo(69, 190);
  g.lineTo(74, 252);
  g.lineTo(96, 252);
  g.bezierCurveTo(88, 210, 94, 170, 86, 130);
  g.bezierCurveTo(90, 96, 86, 66, 64, 58);
  g.closePath();
  g.fill();

  // costelas e veias
  g.strokeStyle = "rgba(25,15,15,0.75)";
  g.lineWidth = 2;

  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(64, 84 + i * 9);
    g.quadraticCurveTo(50, 88 + i * 9, 44, 82 + i * 9);
    g.moveTo(64, 84 + i * 9);
    g.quadraticCurveTo(78, 88 + i * 9, 84, 82 + i * 9);
    g.stroke();
  }

  g.strokeStyle = "rgba(120,20,25,0.6)";
  g.lineWidth = 1.2;

  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.moveTo(56 + i * 4, 66);
    g.bezierCurveTo(50 + i * 6, 100, 66 - i * 3, 130, 58 + i * 3, 170);
    g.stroke();
  }

  // trapos da cintura para baixo
  g.fillStyle = "#17110f";
  g.beginPath();
  g.moveTo(38, 150);
  g.lineTo(92, 150);
  g.lineTo(96, 200);
  g.lineTo(88, 188);
  g.lineTo(82, 214);
  g.lineTo(72, 190);
  g.lineTo(62, 220);
  g.lineTo(54, 190);
  g.lineTo(44, 212);
  g.lineTo(36, 190);
  g.closePath();
  g.fill();

  // braços longos até os joelhos, dedos em garra
  g.lineCap = "round";

  for (const lado of [-1, 1]) {
    const x0 = 64 + lado * 26;

    g.strokeStyle = "#7d746b";
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(x0, 82);
    g.bezierCurveTo(64 + lado * 54, 120, 64 + lado * 52, 170, 64 + lado * 46, 214);
    g.stroke();

    g.strokeStyle = "#a79d90";
    g.lineWidth = 2.6;

    for (let d = -1; d <= 1; d++) {
      g.beginPath();
      g.moveTo(64 + lado * 46, 214);
      g.quadraticCurveTo(64 + lado * 46 + d * 6, 232, 64 + lado * 46 + d * 7 + lado * 2, 247);
      g.stroke();
    }
  }

  // cabeça alongada, branca-doentia
  const rosto = g.createRadialGradient(64, 38, 3, 64, 40, 36);

  rosto.addColorStop(0, "#e6e0d2");
  rosto.addColorStop(0.65, "#b3aa9b");
  rosto.addColorStop(1, "#5b524a");
  g.fillStyle = rosto;
  g.beginPath();
  g.ellipse(64, 40, 21, 35, -0.06, 0, Math.PI * 2);
  g.fill();

  // órbitas fundas
  g.fillStyle = "#0b0304";
  g.beginPath();
  g.ellipse(54, 34, 7.5, 10, -0.28, 0, Math.PI * 2);
  g.ellipse(74, 34, 7.5, 10, 0.28, 0, Math.PI * 2);
  g.fill();

  // boca escancarada com dentes
  g.fillStyle = "#1a0305";
  g.beginPath();
  g.moveTo(48, 54);
  g.quadraticCurveTo(64, 92, 80, 54);
  g.quadraticCurveTo(64, 62, 48, 54);
  g.fill();
  g.fillStyle = "#efe7d2";

  for (let i = 0; i < 7; i++) {
    const x = 50 + i * 4.6;

    g.beginPath();
    g.moveTo(x - 1.6, 56);
    g.lineTo(x + 1.6, 56);
    g.lineTo(x, 56 + 6 + (i % 2) * 3);
    g.fill();
  }

  // olhos acesos (vermelho vivo: marcados como luminosos) com brilho em volta
  const halo = g.createRadialGradient(54, 34, 1, 54, 34, 10);

  halo.addColorStop(0, "rgba(255,60,40,1)");
  halo.addColorStop(1, "rgba(255,60,40,0)");
  g.fillStyle = halo;
  g.beginPath();
  g.arc(54, 34, 10, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(74, 34, 10, 0, Math.PI * 2);
  g.fillStyle = (() => {
    const h2 = g.createRadialGradient(74, 34, 1, 74, 34, 10);

    h2.addColorStop(0, "rgba(255,60,40,1)");
    h2.addColorStop(1, "rgba(255,60,40,0)");

    return h2;
  })();
  g.fill();

  g.fillStyle = "#ff2a1a";
  g.beginPath();
  g.ellipse(54, 34, 3.6, 2.8, -0.28, 0, Math.PI * 2);
  g.ellipse(74, 34, 3.6, 2.8, 0.28, 0, Math.PI * 2);
  g.fill();

  // granulado de pele e sujeira
  const img = g.getImageData(0, 0, 128, 256);
  const d = img.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue;

    const ruido = 0.82 + Math.random() * 0.36;

    if (!(d[i] > 230 && d[i + 1] < 90)) {
      d[i] = Math.min(255, d[i] * ruido);
      d[i + 1] = Math.min(255, d[i + 1] * ruido);
      d[i + 2] = Math.min(255, d[i + 2] * ruido);
    }
  }

  g.putImageData(img, 0, 0);

  return labCanvasParaSprite(c, (r, gg, b) => r > 220 && gg < 90 && b < 70);
}

// Rosto grande, só para o susto (desenhado uma vez e ampliado na tela)
function labDesenharRostoDoSusto() {
  const c = document.createElement("canvas");

  c.width = 512;
  c.height = 640;

  const g = c.getContext("2d");
  const pele = g.createRadialGradient(256, 280, 30, 256, 300, 330);

  pele.addColorStop(0, "#f0eadb");
  pele.addColorStop(0.6, "#bdb3a1");
  pele.addColorStop(1, "#3b322b");
  g.fillStyle = pele;
  g.beginPath();
  g.ellipse(256, 310, 190, 290, 0, 0, Math.PI * 2);
  g.fill();

  // rachaduras e veias
  g.lineWidth = 2;

  for (let i = 0; i < 26; i++) {
    g.strokeStyle = i % 3 ? "rgba(40,10,12,0.55)" : "rgba(130,15,25,0.7)";
    g.beginPath();

    let x = 90 + Math.random() * 330;
    let y = 40 + Math.random() * 520;

    g.moveTo(x, y);

    for (let k = 0; k < 6; k++) {
      x += (Math.random() - 0.5) * 50;
      y += 10 + Math.random() * 40;
      g.lineTo(x, y);
    }

    g.stroke();
  }

  // órbitas negras e fundas
  g.fillStyle = "#050001";

  for (const [x, rot] of [[170, -0.3], [342, 0.3]]) {
    g.beginPath();
    g.ellipse(x, 230, 62, 84, rot, 0, Math.PI * 2);
    g.fill();
  }

  // olhos em brasa
  for (const x of [170, 342]) {
    const brilho = g.createRadialGradient(x, 235, 2, x, 235, 70);

    brilho.addColorStop(0, "rgba(255,230,200,1)");
    brilho.addColorStop(0.18, "rgba(255,60,30,1)");
    brilho.addColorStop(1, "rgba(255,20,10,0)");
    g.fillStyle = brilho;
    g.beginPath();
    g.arc(x, 235, 70, 0, Math.PI * 2);
    g.fill();
  }

  // nariz: duas fendas
  g.fillStyle = "#1a0507";
  g.beginPath();
  g.ellipse(240, 345, 6, 16, 0.2, 0, Math.PI * 2);
  g.ellipse(272, 345, 6, 16, -0.2, 0, Math.PI * 2);
  g.fill();

  // boca escancarada, dentes tortos e baba
  g.fillStyle = "#0f0204";
  g.beginPath();
  g.moveTo(130, 420);
  g.quadraticCurveTo(256, 640, 382, 420);
  g.quadraticCurveTo(256, 470, 130, 420);
  g.fill();

  const dente = (x, y, h, l) => {
    g.fillStyle = "#f1e8cf";
    g.beginPath();
    g.moveTo(x - l, y);
    g.lineTo(x + l, y);
    g.lineTo(x + (Math.random() - 0.5) * 6, y + h);
    g.closePath();
    g.fill();
  };

  for (let i = 0; i < 11; i++) {
    const x = 146 + i * 22;
    const y = 424 + Math.sin((i / 10) * Math.PI) * 22;

    dente(x, y, 34 + Math.random() * 26, 8);
    dente(x + 4, 560 - Math.sin((i / 10) * Math.PI) * 78, -(26 + Math.random() * 22), 7);
  }

  g.strokeStyle = "rgba(220,230,210,0.55)";
  g.lineWidth = 3;

  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.moveTo(190 + i * 34, 470);
    g.lineTo(190 + i * 34 + (Math.random() - 0.5) * 10, 530 + Math.random() * 60);
    g.stroke();
  }

  // granulado
  const img = g.getImageData(0, 0, 512, 640);
  const d = img.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue;

    const r = 0.85 + Math.random() * 0.3;

    d[i] = Math.min(255, d[i] * r);
    d[i + 1] = Math.min(255, d[i + 1] * r);
    d[i + 2] = Math.min(255, d[i + 2] * r);
  }

  g.putImageData(img, 0, 0);

  return c;
}

function labDesenharChave() {
  const c = document.createElement("canvas");

  c.width = 64;
  c.height = 64;

  const g = c.getContext("2d");
  const ouro = g.createLinearGradient(10, 10, 54, 54);

  ouro.addColorStop(0, "#fff3a6");
  ouro.addColorStop(0.5, "#e2b43a");
  ouro.addColorStop(1, "#8d6410");
  g.strokeStyle = ouro;
  g.fillStyle = ouro;
  g.lineWidth = 6;
  g.lineCap = "round";

  g.beginPath();
  g.arc(20, 22, 11, 0, Math.PI * 2);
  g.stroke();

  g.beginPath();
  g.moveTo(28, 30);
  g.lineTo(52, 54);
  g.stroke();

  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(42, 44);
  g.lineTo(50, 36);
  g.moveTo(48, 50);
  g.lineTo(56, 42);
  g.stroke();

  return labCanvasParaSprite(c, () => true);
}

function labDesenharPilha() {
  const c = document.createElement("canvas");

  c.width = 64;
  c.height = 64;

  const g = c.getContext("2d");

  g.fillStyle = "#2c8f3f";
  g.fillRect(20, 14, 24, 42);
  g.fillStyle = "#e9e6dc";
  g.fillRect(20, 14, 24, 10);
  g.fillStyle = "#c9c4b4";
  g.fillRect(28, 8, 8, 6);
  g.fillStyle = "#101010";
  g.fillRect(20, 34, 24, 5);
  g.fillStyle = "#9dffb0";
  g.fillRect(24, 28, 4, 24);

  return labCanvasParaSprite(c, () => true);
}

// ----- Móveis jogados pelas salas (cadeiras, mesa, caixa, barril): desenhados por código como as outras figuras -----

function labFazerMovel(w, h, desenhar, alt) {
  const c = document.createElement("canvas");

  c.width = w;
  c.height = h;

  const g = c.getContext("2d");

  desenhar(g, w, h);

  const img = g.getImageData(0, 0, w, h);
  const d = img.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue;

    const ruido = 0.78 + Math.random() * 0.4;

    d[i] = Math.min(255, d[i] * ruido);
    d[i + 1] = Math.min(255, d[i + 1] * ruido);
    d[i + 2] = Math.min(255, d[i + 2] * ruido);
  }

  g.putImageData(img, 0, 0);

  const fig = labCanvasParaSprite(c, () => false);

  fig.alt = alt;

  return fig;
}

function labMadeira(g, x0, y0, x1, y1) {
  const m = g.createLinearGradient(x0, y0, x1, y1);

  m.addColorStop(0, "#7a5230");
  m.addColorStop(1, "#3d2615");

  return m;
}

function labDesenharCadeira(g, w, h) {
  g.fillStyle = labMadeira(g, 0, 0, w, h);
  g.strokeStyle = "#241408";
  g.lineWidth = 1.5;

  // encosto com ripas
  g.fillRect(14, 4, 36, 4);
  g.fillRect(14, 4, 4, 44);
  g.fillRect(46, 4, 4, 44);

  for (const x of [24, 32, 40]) g.fillRect(x, 8, 3, 38);

  // assento e pernas (uma quebrada)
  g.beginPath();
  g.moveTo(8, 48);
  g.lineTo(56, 48);
  g.lineTo(60, 58);
  g.lineTo(4, 58);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillRect(10, 58, 5, 34);
  g.fillRect(49, 58, 5, 34);
  g.fillRect(18, 58, 4, 28);
  g.beginPath();
  g.moveTo(42, 58);
  g.lineTo(47, 58);
  g.lineTo(46, 74);
  g.lineTo(41, 80);
  g.closePath();
  g.fill();
}

function labDesenharCadeiraCaida(g, w, h) {
  g.save();
  g.translate(0, h);
  g.rotate(-Math.PI / 2);
  g.scale(h / 96, w / 64);
  labDesenharCadeira(g, 64, 96);
  g.restore();
}

function labDesenharMesa(g, w, h) {
  g.fillStyle = labMadeira(g, 0, 0, w, h);
  g.strokeStyle = "#241408";
  g.lineWidth = 2;
  g.fillRect(10, 22, 7, 50);
  g.fillRect(w - 17, 22, 7, 50);
  g.beginPath();
  g.moveTo(34, 26);
  g.lineTo(41, 26);
  g.lineTo(40, 52);
  g.lineTo(32, 62);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(2, 22);
  g.lineTo(w - 2, 14);
  g.lineTo(w, 26);
  g.lineTo(4, 34);
  g.closePath();
  g.fill();
  g.stroke();

  // tábua rachada
  g.strokeStyle = "#140a04";
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(w * 0.55, 15);
  g.lineTo(w * 0.5, 22);
  g.lineTo(w * 0.57, 28);
  g.stroke();
}

function labDesenharCaixa(g, w, h) {
  g.fillStyle = labMadeira(g, 0, 0, w, h);
  g.fillRect(4, 8, w - 8, h - 12);
  g.strokeStyle = "#20120a";
  g.lineWidth = 3;
  g.strokeRect(4, 8, w - 8, h - 12);

  for (let y = 24; y < h - 8; y += 16) {
    g.beginPath();
    g.moveTo(4, y);
    g.lineTo(w - 4, y);
    g.stroke();
  }

  g.beginPath();
  g.moveTo(4, 8);
  g.lineTo(w - 4, h - 4);
  g.moveTo(w - 4, 8);
  g.lineTo(4, h - 4);
  g.lineWidth = 4;
  g.stroke();

  g.fillStyle = "#9a9a9a";

  for (const [x, y] of [[10, 14], [w - 12, 14], [10, h - 10], [w - 12, h - 10]]) {
    g.beginPath();
    g.arc(x, y, 2, 0, Math.PI * 2);
    g.fill();
  }
}

function labDesenharBarril(g, w, h) {
  const corpo = g.createLinearGradient(0, 0, w, 0);

  corpo.addColorStop(0, "#2d1a0d");
  corpo.addColorStop(0.45, "#7b5230");
  corpo.addColorStop(1, "#2a180c");
  g.fillStyle = corpo;
  g.beginPath();
  g.moveTo(10, 10);
  g.quadraticCurveTo(-2, h / 2, 10, h - 8);
  g.lineTo(w - 10, h - 8);
  g.quadraticCurveTo(w + 2, h / 2, w - 10, 10);
  g.closePath();
  g.fill();
  g.strokeStyle = "#3a3a3d";
  g.lineWidth = 4;

  for (const y of [20, 38, 56, 72]) {
    g.beginPath();
    g.moveTo(5 + Math.abs(y - h / 2) * 0.1, y);
    g.lineTo(w - 5 - Math.abs(y - h / 2) * 0.1, y);
    g.stroke();
  }

  g.fillStyle = "#1c1008";
  g.beginPath();
  g.ellipse(w / 2, 10, w / 2 - 10, 5, 0, 0, Math.PI * 2);
  g.fill();
}

function labCriarMoveis() {
  return [
    labFazerMovel(64, 96, labDesenharCadeira, 0.6),
    labFazerMovel(96, 64, labDesenharCadeiraCaida, 0.34),
    labFazerMovel(96, 72, labDesenharMesa, 0.55),
    labFazerMovel(72, 72, labDesenharCaixa, 0.42),
    labFazerMovel(64, 88, labDesenharBarril, 0.55),
  ];
}

function labCriarFiguras() {
  return { criatura: labDesenharCriatura(), chave: labDesenharChave(), pilha: labDesenharPilha(), rosto: labDesenharRostoDoSusto(), moveis: labCriarMoveis() };
}
