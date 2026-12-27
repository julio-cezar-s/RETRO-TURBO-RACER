/* js/rua/desenho/obstaculos-calcada.js
   CORRE-CORRE: obstáculos de calçada e rua pequenos. Lixeira, pedestre e poste. Cada função recebe o obstáculo (o), o
   estado (e), o ponto na tela (b), a largura e altura em pixels (w, h) e os pixels por metro (u).
*/

// Lixeira verde com nervuras, tampa com alça e rodinhas.
function ruaObstaculoLixeira(ctx, o, e, b, w, h, u) {
  const corpo = ctx.createLinearGradient(b.x - w / 2, 0, b.x + w / 2, 0);

  corpo.addColorStop(0, "#1f6b37");
  corpo.addColorStop(0.4, "#3bb066");
  corpo.addColorStop(1, "#1a5a2e");
  ctx.fillStyle = corpo;
  ctx.beginPath();
  ctx.moveTo(b.x - w * 0.46, b.y - h * 0.9);
  ctx.lineTo(b.x - w * 0.38, b.y - h * 0.05);
  ctx.lineTo(b.x + w * 0.38, b.y - h * 0.05);
  ctx.lineTo(b.x + w * 0.46, b.y - h * 0.9);
  ctx.closePath();
  ctx.fill();

  // nervuras, tampa com alça e rodinhas
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = Math.max(1, u * 0.03);

  for (const k of [-0.2, 0, 0.2]) {
    ctx.beginPath();
    ctx.moveTo(b.x + w * k, b.y - h * 0.85);
    ctx.lineTo(b.x + w * k * 0.9, b.y - h * 0.1);
    ctx.stroke();
  }

  ctx.fillStyle = "#17492a";
  ruaRetangulo(ctx, b.x - w * 0.54, b.y - h, w * 1.08, h * 0.14, h * 0.05);
  ctx.fill();
  ctx.fillStyle = "#2a8a4c";
  ctx.fillRect(b.x - w * 0.16, b.y - h * 1.08, w * 0.32, h * 0.09);
  ctx.fillStyle = "#101216";
  ctx.beginPath();
  ctx.arc(b.x - w * 0.3, b.y - h * 0.03, h * 0.06, 0, Math.PI * 2);
  ctx.arc(b.x + w * 0.3, b.y - h * 0.03, h * 0.06, 0, Math.PI * 2);
  ctx.fill();
}

// Pessoa andando na pista: pernas e braços balançam, camisa, calça, cabelo e pele variam com o número da cor.
function ruaObstaculoPedestre(ctx, o, e, b, w, h, u) {
  const passo = Math.sin(e.tempo * 9 + o.fase);
  const camisa = ["#e0245e", "#2d9cdb", "#f2994a", "#9b51e0", "#27ae60", "#eb5757"][o.cor];
  const calca = ["#2b2f44", "#4a3b2a", "#1f3a5a"][o.cor % 3];
  const pele = ["#f1c27d", "#c68642", "#8d5524", "#ffdbac"][(o.cor + 1) % 4];

  // pernas e sapatos
  ctx.fillStyle = calca;
  ctx.fillRect(b.x - w * 0.3 + passo * w * 0.1, b.y - h * 0.48, w * 0.26, h * 0.44);
  ctx.fillRect(b.x + w * 0.04 - passo * w * 0.1, b.y - h * 0.48, w * 0.26, h * 0.44);
  ctx.fillStyle = "#15171c";
  ctx.fillRect(b.x - w * 0.34 + passo * w * 0.1, b.y - h * 0.05, w * 0.32, h * 0.05);
  ctx.fillRect(b.x + w * 0.02 - passo * w * 0.1, b.y - h * 0.05, w * 0.32, h * 0.05);

  // braços balançando
  ctx.fillStyle = camisa;
  ctx.fillRect(b.x - w * 0.5, b.y - h * 0.82 + passo * h * 0.03, w * 0.14, h * 0.32);
  ctx.fillRect(b.x + w * 0.36, b.y - h * 0.82 - passo * h * 0.03, w * 0.14, h * 0.32);
  ctx.fillStyle = pele;
  ctx.fillRect(b.x - w * 0.5, b.y - h * 0.5 + passo * h * 0.03, w * 0.14, h * 0.06);
  ctx.fillRect(b.x + w * 0.36, b.y - h * 0.5 - passo * h * 0.03, w * 0.14, h * 0.06);

  // tronco com sombra e gola
  const tronco = ctx.createLinearGradient(b.x - w * 0.38, 0, b.x + w * 0.38, 0);

  tronco.addColorStop(0, camisa);
  tronco.addColorStop(1, "rgba(0,0,0,0.35)");
  ctx.fillStyle = camisa;
  ruaRetangulo(ctx, b.x - w * 0.38, b.y - h * 0.84, w * 0.76, h * 0.4, w * 0.12);
  ctx.fill();
  ctx.fillStyle = tronco;
  ctx.globalAlpha = 0.4;
  ctx.fill();
  ctx.globalAlpha = 1;

  // cabeça, cabelo e rosto
  ctx.fillStyle = pele;
  ctx.beginPath();
  ctx.arc(b.x, b.y - h * 0.92, h * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ["#2a1a10", "#6b4a2a", "#111", "#c9a227"][o.cor % 4];
  ctx.beginPath();
  ctx.arc(b.x, b.y - h * 0.945, h * 0.105, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1b1b1b";
  ctx.fillRect(b.x - h * 0.05, b.y - h * 0.93, h * 0.025, h * 0.025);
  ctx.fillRect(b.x + h * 0.025, b.y - h * 0.93, h * 0.025, h * 0.025);
}

// Poste de rua baixo, com a faixa refletiva, a barra de cima e o brilho da lâmpada à noite.
function ruaObstaculoPoste(ctx, o, e, b, w, h, u) {
  const haste = ctx.createLinearGradient(b.x - w / 2, 0, b.x + w / 2, 0);

  haste.addColorStop(0, "#2d303c");
  haste.addColorStop(0.5, "#6a6f80");
  haste.addColorStop(1, "#2d303c");
  ctx.fillStyle = haste;
  ctx.fillRect(b.x - w * 0.3, b.y - h, w * 0.6, h);
  ctx.fillStyle = "#e0245e";
  ctx.fillRect(b.x - w * 0.31, b.y - h * 0.5, w * 0.62, h * 0.05);
  ctx.fillStyle = "#ffe9a8";
  ctx.fillRect(b.x - w * 0.31, b.y - h * 0.42, w * 0.62, h * 0.025);
  ctx.fillStyle = "#3b3f4e";
  ctx.fillRect(b.x - w * 0.8, b.y - h, w * 1.6, h * 0.04);

  ruaBrilho(b.x, b.y - h, w * (2.4 + ruaNoite * 2), "255,238,170");
}
