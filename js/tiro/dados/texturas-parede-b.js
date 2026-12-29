/* js/tiro/dados/texturas-parede-b.js
   TIRO: texturas de parede (2/2): neon e metal, e a função que cria as quatro.
*/

// Textura 3: painel com tubos de neon rosa (emissivos, com brilho em volta)
function tiroTexturaNeon() {
  c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
  g = c.getContext("2d");
  r = tiroSorteio(33);
  g.fillStyle = "#170a1d";
  g.fillRect(0, 0, 128, 128);
  tiroGraos(g, r, 300, 0.1);

  for (const nx of [20, 108]) {
    const halo = g.createLinearGradient(nx - 22, 0, nx + 22, 0);

    halo.addColorStop(0, "rgba(255,46,138,0)");
    halo.addColorStop(0.5, "rgba(255,46,138,0.5)");
    halo.addColorStop(1, "rgba(255,46,138,0)");
    g.fillStyle = halo;
    g.fillRect(nx - 22, 0, 44, 128);
    g.fillStyle = "#ff2e8a";
    g.fillRect(nx - 3, 0, 6, 128);
    g.fillStyle = "#ffe3f1";
    g.fillRect(nx - 1, 0, 2, 128);
  }

  g.fillStyle = "#2a1030";
  g.fillRect(36, 16, 56, 96);
  g.fillStyle = "#3d1844";
  g.fillRect(39, 19, 50, 90);
  g.fillStyle = "#ff2e8a";
  g.fillRect(44, 56, 40, 4);
  g.fillStyle = "rgba(255,46,138,0.35)";
  g.fillRect(44, 52, 40, 12);
  g.fillStyle = "#37f2ff";
  g.fillRect(48, 82, 32, 2);
  g.fillRect(48, 90, 20, 2);
  tiroGraos(g, r, 100, 0.2);
  tiroEscurecerBordas(g);

  return c;
}

// Textura 4: chapas de metal escovado com rebites, arranhões e ferrugem
function tiroTexturaMetal() {
  c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
  g = c.getContext("2d");
  r = tiroSorteio(44);
  g.fillStyle = "#2c3038";
  g.fillRect(0, 0, 128, 128);

  for (const [py, ph] of [[3, 57], [68, 57]]) {
    const chapa = g.createLinearGradient(0, py, 0, py + ph);

    chapa.addColorStop(0, "#8a93a2");
    chapa.addColorStop(0.5, "#6a7280");
    chapa.addColorStop(1, "#555c69");
    g.fillStyle = chapa;
    g.fillRect(3, py, 122, ph);
    g.fillStyle = "rgba(255,255,255,0.3)";
    g.fillRect(3, py, 122, 1.4);
    g.fillStyle = "rgba(0,0,0,0.35)";
    g.fillRect(3, py + ph - 1.4, 122, 1.4);

    // escovado: linhas horizontais finas
    for (let i = 0; i < 90; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)";
      g.fillRect(3 + r() * 100, py + r() * ph, 8 + r() * 30, 1);
    }

    // ferrugem pingando perto dos rebites
    const ferrugem = g.createLinearGradient(0, py, 0, py + ph);

    ferrugem.addColorStop(0, "rgba(140,70,30,0.35)");
    ferrugem.addColorStop(0.5, "rgba(140,70,30,0)");
    g.fillStyle = ferrugem;
    g.fillRect(14 + r() * 90, py, 10, ph);
  }

  for (const [rx, ry] of [[10, 10], [118, 10], [10, 55], [118, 55], [10, 75], [118, 75], [10, 120], [118, 120]]) {
    const rb = g.createRadialGradient(rx - 0.8, ry - 0.8, 0.3, rx, ry, 3.2);

    rb.addColorStop(0, "#f2f5fa");
    rb.addColorStop(1, "#4a505b");
    g.fillStyle = rb;
    g.beginPath(); g.arc(rx, ry, 3.2, 0, Math.PI * 2); g.fill();
  }

  g.strokeStyle = "rgba(255,255,255,0.18)";
  g.lineWidth = 0.8;

  for (let i = 0; i < 6; i++) {
    const sx = r() * 110;
    const sy = r() * 120;

    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 14 + r() * 16, sy + 4 + r() * 10); g.stroke();
  }

  tiroGraos(g, r, 260, 0.18);
  tiroEscurecerBordas(g);

  return c;
}

// Cria (uma vez) as 4 texturas de parede, indexadas pelo tipo (1 tijolo, 2 painel, 3 neon, 4 metal)
function tiroCriarTexturas() {
  if (tiroTexturas) return tiroTexturas;

  tiroTexturas = {};

  try {
    tiroTexturas[1] = tiroTexturaTijolo();
    tiroTexturas[2] = tiroTexturaPainel();
    tiroTexturas[3] = tiroTexturaNeon();
    tiroTexturas[4] = tiroTexturaMetal();
  } catch (erro) {
    tiroTexturas = {};     // sem textura: o motor usa cor lisa
  }

  return tiroTexturas;
}
