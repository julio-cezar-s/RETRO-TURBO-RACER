/* js/tiro/dados/texturas-parede-a.js
   TIRO: texturas de parede (1/2): tijolo e painel técnico.
*/

// Textura 1: tijolo à vista, com argamassa, rachaduras e manchas
function tiroTexturaTijolo() {
  let c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
  let g = c.getContext("2d");
  let r = tiroSorteio(11);

  g.fillStyle = "#4a403b";
  g.fillRect(0, 0, 128, 128);
  tiroGraos(g, r, 500, 0.18);

  for (let linha = 0; linha < 8; linha++) {
    const deslocamento = linha % 2 ? 0 : 16;

    for (let b = -1; b < 5; b++) {
      const x = b * 32 + deslocamento + 1.5;
      const y = linha * 16 + 1.5;
      const tom = 0.82 + r() * 0.36;
      const gr = g.createLinearGradient(0, y, 0, y + 13);

      gr.addColorStop(0, `rgb(${Math.round(176 * tom)},${Math.round(82 * tom)},${Math.round(58 * tom)})`);
      gr.addColorStop(1, `rgb(${Math.round(130 * tom)},${Math.round(56 * tom)},${Math.round(40 * tom)})`);
      g.fillStyle = gr;
      g.fillRect(x, y, 29, 13);
      g.fillStyle = "rgba(255,210,170,0.28)";
      g.fillRect(x, y, 29, 1.4);
      g.fillStyle = "rgba(0,0,0,0.3)";
      g.fillRect(x, y + 11.6, 29, 1.4);
      tiroGraos(g, r, 22, 0.35, x, y, 29, 13);
    }
  }

  // mancha de umidade escorrendo e uma rachadura
  const mancha = g.createLinearGradient(0, 0, 0, 128);

  mancha.addColorStop(0, "rgba(0,0,0,0.25)");
  mancha.addColorStop(0.5, "rgba(0,0,0,0)");
  g.fillStyle = mancha;
  g.fillRect(70, 0, 26, 128);
  g.strokeStyle = "rgba(20,8,6,0.7)";
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(40, 34); g.lineTo(46, 46); g.lineTo(42, 58); g.lineTo(50, 70);
  g.stroke();
  tiroEscurecerBordas(g);

  return c;
}

// Textura 2: painel técnico azul com tela, aletas e parafusos
function tiroTexturaPainel() {
  c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
  g = c.getContext("2d");
  r = tiroSorteio(22);
  g.fillStyle = "#12303e";
  g.fillRect(0, 0, 128, 128);
  tiroGraos(g, r, 300, 0.12);

  const placa = g.createLinearGradient(0, 4, 0, 124);

  placa.addColorStop(0, "#3a8aa6");
  placa.addColorStop(1, "#1f5368");
  g.fillStyle = placa;
  g.fillRect(5, 5, 118, 118);
  g.fillStyle = "rgba(255,255,255,0.25)";
  g.fillRect(5, 5, 118, 1.6);
  g.fillStyle = "rgba(0,0,0,0.35)";
  g.fillRect(5, 121.4, 118, 1.6);
  g.fillRect(63, 5, 2, 118);

  // tela
  g.fillStyle = "#05161d";
  g.fillRect(12, 14, 46, 38);
  g.fillStyle = "#0b3a48";
  g.fillRect(14, 16, 42, 34);
  g.strokeStyle = "#37f2ff";
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(16, 42); g.lineTo(24, 32); g.lineTo(32, 38); g.lineTo(42, 22); g.lineTo(54, 30);
  g.stroke();
  g.fillStyle = "rgba(55,242,255,0.12)";

  for (let y = 16; y < 50; y += 3) g.fillRect(14, y, 42, 1);

  // aletas de ventilação
  for (let i = 0; i < 7; i++) {
    g.fillStyle = "#0a232d";
    g.fillRect(72, 16 + i * 8, 44, 4);
    g.fillStyle = "rgba(255,255,255,0.18)";
    g.fillRect(72, 20 + i * 8, 44, 1);
  }

  // luzes de status e parafusos
  g.fillStyle = "#37f27a"; g.fillRect(14, 64, 6, 6);
  g.fillStyle = "#ffd23f"; g.fillRect(24, 64, 6, 6);
  g.fillStyle = "#ff2e63"; g.fillRect(34, 64, 6, 6);
  g.fillStyle = "#0a232d"; g.fillRect(12, 80, 44, 36);
  g.fillStyle = "#37f2ff"; g.fillRect(16, 86, 34, 3); g.fillRect(16, 94, 22, 3); g.fillRect(16, 102, 28, 3);

  for (const [sx, sy] of [[9, 9], [119, 9], [9, 119], [119, 119]]) {
    g.fillStyle = "#cfe3ea"; g.beginPath(); g.arc(sx, sy, 2.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#44606b"; g.fillRect(sx - 1.5, sy - 0.4, 3, 0.8);
  }

  tiroGraos(g, r, 120, 0.2);
  tiroEscurecerBordas(g);

  return c;
}
