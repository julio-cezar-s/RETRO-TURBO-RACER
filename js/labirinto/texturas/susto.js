/* js/labirinto/texturas/susto.js
   LABIRINTO: rosto grande do susto (512x640): pele, rachaduras, órbitas, olhos em brasa, nariz, boca com dentes e granulado.
*/

// Pele pálida do rosto grande (oval com degradê)
function labSustoPele(g) {
  const pele = g.createRadialGradient(256, 280, 30, 256, 300, 330);

  pele.addColorStop(0, "#f0eadb");
  pele.addColorStop(0.6, "#bdb3a1");
  pele.addColorStop(1, "#3b322b");
  g.fillStyle = pele;
  g.beginPath();
  g.ellipse(256, 310, 190, 290, 0, 0, Math.PI * 2);
  g.fill();
}

// Rachaduras e veias espalhadas
function labSustoRachaduras(g) {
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
}

// Órbitas negras e fundas
function labSustoOrbitas(g) {
  // órbitas negras e fundas
  g.fillStyle = "#050001";

  for (const [x, rot] of [[170, -0.3], [342, 0.3]]) {
    g.beginPath();
    g.ellipse(x, 230, 62, 84, rot, 0, Math.PI * 2);
    g.fill();
  }
}

// Olhos em brasa
function labSustoOlhos(g) {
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
}

// Nariz: duas fendas
function labSustoNariz(g) {
  // nariz: duas fendas
  g.fillStyle = "#1a0507";
  g.beginPath();
  g.ellipse(240, 345, 6, 16, 0.2, 0, Math.PI * 2);
  g.ellipse(272, 345, 6, 16, -0.2, 0, Math.PI * 2);
  g.fill();
}

// Boca escancarada, dentes tortos e baba
function labSustoBoca(g) {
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
}

// Granulado (muda um pouco o tom de cada pixel)
function labSustoGranulado(g) {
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
}

// Rosto grande, só para o susto (desenhado uma vez e ampliado na tela)
function labDesenharRostoDoSusto() {
  const c = document.createElement("canvas");

  c.width = 512;
  c.height = 640;


  const g = c.getContext("2d");

  labSustoPele(g);
  labSustoRachaduras(g);
  labSustoOrbitas(g);
  labSustoOlhos(g);
  labSustoNariz(g);
  labSustoBoca(g);
  labSustoGranulado(g);

  return c;
}
