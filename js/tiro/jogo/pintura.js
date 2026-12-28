/* js/tiro/jogo/pintura.js
   JOGO DE TIRO: HUD e arma são desenhados numa camada própria, em alta resolução (nítidos), por cima do mundo pixelado.
   Aqui: o texto e a placa do HUD e a pintura de cada arma (pistola, escopeta, submetralhadora e plasma).
*/

// ----- HUD e arma: desenhados numa camada própria, em alta resolução (nítidos), por cima do mundo pixelado -----

// Escreve texto no HUD com fonte, cor, alinhamento e sombra.
function tiroTexto(ctx, texto, x, y, tamanho, cor, alinhar = "left", espaco = 0) {
  ctx.font = `800 ${tamanho}px ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace`;
  ctx.textAlign = alinhar;
  ctx.textBaseline = "alphabetic";

  if ("letterSpacing" in ctx) ctx.letterSpacing = `${espaco}px`;

  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(2, tamanho / 6);
  ctx.strokeStyle = "rgba(0,0,0,0.65)";
  ctx.strokeText(texto, x, y);
  ctx.fillStyle = cor;
  ctx.fillText(texto, x, y);

  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
}

// Placa escura com borda, usada de fundo dos itens do HUD.
function tiroPlaca(ctx, x, y, w, h, raio = 8) {
  ctx.beginPath();
  ctx.moveTo(x + raio, y);
  ctx.arcTo(x + w, y, x + w, y + h, raio);
  ctx.arcTo(x + w, y + h, x, y + h, raio);
  ctx.arcTo(x, y + h, x, y, raio);
  ctx.arcTo(x, y, x + w, y, raio);
  ctx.closePath();
  ctx.fillStyle = "rgba(6,10,22,0.58)";
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(120,200,255,0.25)";
  ctx.stroke();
}

// Desenha a pistola vista de cima da mão, com metal, luz e sombra.
function tiroPintarPistola(ctx) {
  let g;

  g = ctx.createLinearGradient(-36, 0, 36, 0);
  g.addColorStop(0, "#232a38");
  g.addColorStop(0.45, "#5b667c");
  g.addColorStop(1, "#262d3b");
  ctx.fillStyle = g;
  ctx.fillRect(-36, -158, 72, 52);

  // corrediça em perspectiva (afunila para a frente)
  g = ctx.createLinearGradient(-26, 0, 26, 0);
  g.addColorStop(0, "#313a4b");
  g.addColorStop(0.5, "#8793aa");
  g.addColorStop(1, "#343d4f");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-30, -158);
  ctx.lineTo(30, -158);
  ctx.lineTo(15, -214);
  ctx.lineTo(-15, -214);
  ctx.closePath();
  ctx.fill();

  // faixa de energia
  ctx.fillStyle = "#00e5ff";
  ctx.shadowColor = "#00e5ff";
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(-3.5, -160);
  ctx.lineTo(3.5, -160);
  ctx.lineTo(1.6, -208);
  ctx.lineTo(-1.6, -208);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  // boca do cano
  ctx.fillStyle = "#10141c";
  ctx.beginPath();
  ctx.ellipse(0, -216, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#04060a";
  ctx.beginPath();
  ctx.ellipse(0, -216, 7, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // alça de mira e massa de mira
  ctx.fillStyle = "#0e1218";
  ctx.fillRect(-26, -166, 10, 8);
  ctx.fillRect(16, -166, 10, 8);
  ctx.fillRect(-2.5, -222, 5, 8);

  // brilho de borda
  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-30, -158);
  ctx.lineTo(-15, -214);
  ctx.stroke();

  return -222;
}

// Desenha a escopeta.
function tiroPintarEscopeta(ctx) {
  let g = ctx.createLinearGradient(-22, 0, 22, 0);

  // tubo do carregador (embaixo do cano)
  g.addColorStop(0, "#1c222d"); g.addColorStop(0.5, "#4a5568"); g.addColorStop(1, "#1c222d");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-24, -128); ctx.lineTo(24, -128); ctx.lineTo(13, -204); ctx.lineTo(-13, -204); ctx.closePath(); ctx.fill();

  // caixa da culatra
  g = ctx.createLinearGradient(-38, 0, 38, 0);
  g.addColorStop(0, "#232a38"); g.addColorStop(0.5, "#697590"); g.addColorStop(1, "#272e3c");
  ctx.fillStyle = g;
  ctx.fillRect(-38, -160, 76, 48);

  // cano
  g = ctx.createLinearGradient(-16, 0, 16, 0);
  g.addColorStop(0, "#2a3140"); g.addColorStop(0.5, "#aab4c8"); g.addColorStop(1, "#2d3545");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-18, -160); ctx.lineTo(18, -160); ctx.lineTo(10, -224); ctx.lineTo(-10, -224); ctx.closePath(); ctx.fill();

  // coronha de bomba (madeira)
  g = ctx.createLinearGradient(-34, 0, 34, 0);
  g.addColorStop(0, "#5a3319"); g.addColorStop(0.5, "#a86a38"); g.addColorStop(1, "#4d2c15");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-34, -112); ctx.lineTo(34, -112); ctx.lineTo(24, -172); ctx.lineTo(-24, -172); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(30,15,6,0.6)"; ctx.lineWidth = 2;

  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-30 + i * 2, -122 - i * 13); ctx.lineTo(30 - i * 2, -122 - i * 13); ctx.stroke(); }

  // boca larga e massa de mira
  ctx.fillStyle = "#0b0e14"; ctx.beginPath(); ctx.ellipse(0, -225, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e4a23a"; ctx.fillRect(-2.5, -233, 5, 8);
  ctx.strokeStyle = "rgba(255,255,255,0.3)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-18, -160); ctx.lineTo(-10, -224); ctx.stroke();

  return -230;
}

// Desenha a submetralhadora.
function tiroPintarSubmetralhadora(ctx) {
  let g = ctx.createLinearGradient(-32, 0, 32, 0);

  g.addColorStop(0, "#1f2a24"); g.addColorStop(0.5, "#56685c"); g.addColorStop(1, "#222e27");
  ctx.fillStyle = g;
  ctx.fillRect(-32, -156, 64, 56);

  // parte de cima, em perspectiva
  g = ctx.createLinearGradient(-26, 0, 26, 0);
  g.addColorStop(0, "#2b3a31"); g.addColorStop(0.5, "#8aa092"); g.addColorStop(1, "#2d3d33");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-28, -156); ctx.lineTo(28, -156); ctx.lineTo(13, -206); ctx.lineTo(-13, -206); ctx.closePath(); ctx.fill();

  // proteção do cano com furos
  ctx.fillStyle = "#171d19"; ctx.fillRect(-11, -222, 22, 18);
  ctx.fillStyle = "#050806";

  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(-5, -208 - i * 5, 2.2, 1.4, 0, 0, Math.PI * 2); ctx.ellipse(5, -208 - i * 5, 2.2, 1.4, 0, 0, Math.PI * 2); ctx.fill(); }

  ctx.fillStyle = "#04060a"; ctx.beginPath(); ctx.ellipse(0, -223, 8, 3, 0, 0, Math.PI * 2); ctx.fill();

  // listra laranja e mira de ponto vermelho
  ctx.fillStyle = "#ff8a1f"; ctx.fillRect(-30, -128, 60, 4);
  ctx.fillStyle = "#12161a"; ctx.fillRect(-9, -176, 18, 14);
  ctx.fillStyle = "#ff2e63"; ctx.shadowColor = "#ff2e63"; ctx.shadowBlur = 10; ctx.fillRect(-1.6, -171, 3.2, 3.2); ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-28, -156); ctx.lineTo(-13, -206); ctx.stroke();

  return -224;
}

// Desenha o rifle de plasma, com núcleo brilhante.
function tiroPintarPlasma(ctx) {
  let g = ctx.createLinearGradient(-36, 0, 36, 0);

  g.addColorStop(0, "#241a33"); g.addColorStop(0.5, "#6a5a8c"); g.addColorStop(1, "#271c36");
  ctx.fillStyle = g;
  ctx.fillRect(-36, -158, 72, 52);

  // trilhos que se abrem para a frente
  g = ctx.createLinearGradient(-30, 0, 30, 0);
  g.addColorStop(0, "#3b2c52"); g.addColorStop(0.5, "#9a86c4"); g.addColorStop(1, "#3b2c52");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-32, -158); ctx.lineTo(-14, -158); ctx.lineTo(-10, -228); ctx.lineTo(-20, -228); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(32, -158); ctx.lineTo(14, -158); ctx.lineTo(10, -228); ctx.lineTo(20, -228); ctx.closePath(); ctx.fill();

  // núcleo de plasma entre os trilhos
  ctx.shadowColor = "#ff5cff"; ctx.shadowBlur = 18;
  const nuc = ctx.createLinearGradient(0, -158, 0, -228);

  nuc.addColorStop(0, "#ffd1ff"); nuc.addColorStop(1, "#b43cff");
  ctx.fillStyle = nuc;
  ctx.beginPath(); ctx.moveTo(-7, -158); ctx.lineTo(7, -158); ctx.lineTo(4, -226); ctx.lineTo(-4, -226); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;

  // anéis das bobinas
  ctx.strokeStyle = "#5ff2ff"; ctx.lineWidth = 3;

  for (const y of [-176, -194, -212]) { ctx.beginPath(); ctx.ellipse(0, y, 21 - (y + 176) / -4.5 * 0.5, 4, 0, 0, Math.PI * 2); ctx.stroke(); }

  ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-32, -158); ctx.lineTo(-20, -228); ctx.stroke();

  return -230;
}
