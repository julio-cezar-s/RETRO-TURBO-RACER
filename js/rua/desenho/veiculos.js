/* js/rua/desenho/veiculos.js
   CORRE-CORRE: os dois veículos grandes, o carro e o caminhão, vistos de trás, com rodas, lataria, vidros, faróis e placa.
   Mesmos parâmetros dos outros arquivos de obstáculos.
*/

// Carro visto de trás: rodas, lataria com degradê, cabine, para-brisa com reflexo, espelhos, lanternas e placa.
function ruaObstaculoCarro(ctx, o, e, b, w, h, u) {
  const cor = ["#d6314a", "#2d7dd2", "#f2b134", "#35b36b", "#8e5bd9", "#e8e8ee"][o.cor];

  ruaRoda(ctx, b.x - w * 0.31, b.y - h * 0.1, h * 0.1);
  ruaRoda(ctx, b.x + w * 0.31, b.y - h * 0.1, h * 0.1);
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(b.x - w * 0.46, b.y - h * 0.2, w * 0.92, h * 0.12);

  const lataria = ctx.createLinearGradient(0, b.y - h * 0.65, 0, b.y - h * 0.1);

  lataria.addColorStop(0, cor);
  lataria.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx.fillStyle = cor;
  ruaRetangulo(ctx, b.x - w / 2, b.y - h * 0.62, w, h * 0.5, w * 0.1);
  ctx.fill();
  ctx.fillStyle = lataria;
  ctx.globalAlpha = 0.45;
  ctx.fill();
  ctx.globalAlpha = 1;

  // cabine, para-brisa com reflexo e espelhos
  ctx.fillStyle = cor;
  ruaRetangulo(ctx, b.x - w * 0.4, b.y - h, w * 0.8, h * 0.46, w * 0.14);
  ctx.fill();

  const vidro = ctx.createLinearGradient(b.x - w * 0.3, b.y - h * 0.95, b.x + w * 0.3, b.y - h * 0.6);

  vidro.addColorStop(0, "#9ec9ff");
  vidro.addColorStop(0.45, "#223552");
  vidro.addColorStop(1, "#0f1a2c");
  ctx.fillStyle = vidro;
  ruaRetangulo(ctx, b.x - w * 0.33, b.y - h * 0.94, w * 0.66, h * 0.33, w * 0.08);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.moveTo(b.x - w * 0.2, b.y - h * 0.94);
  ctx.lineTo(b.x - w * 0.05, b.y - h * 0.94);
  ctx.lineTo(b.x - w * 0.18, b.y - h * 0.62);
  ctx.lineTo(b.x - w * 0.3, b.y - h * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = cor;
  ctx.fillRect(b.x - w * 0.56, b.y - h * 0.7, w * 0.1, h * 0.07);
  ctx.fillRect(b.x + w * 0.46, b.y - h * 0.7, w * 0.1, h * 0.07);

  // faróis com brilho, grade e placa
  for (const dx of [-0.36, 0.36]) {
    const fx = b.x + w * dx;
    ruaBrilho(fx, b.y - h * 0.4, w * (0.3 + ruaNoite * 0.5), "255,250,210");
    ctx.fillStyle = "#fff6c8";
    ruaRetangulo(ctx, fx - w * 0.1, b.y - h * 0.46, w * 0.2, h * 0.1, h * 0.03);
    ctx.fill();
  }

  ctx.fillStyle = "#14161c";
  ctx.fillRect(b.x - w * 0.2, b.y - h * 0.42, w * 0.4, h * 0.12);
  ctx.fillStyle = "#f4f1da";
  ctx.fillRect(b.x - w * 0.11, b.y - h * 0.24, w * 0.22, h * 0.07);
  ctx.fillStyle = "#14161c";
  ctx.fillRect(b.x - w * 0.5, b.y - h * 0.14, w, h * 0.06);
}

// Caminhão: cabine com para-brisa e carroceria comprida ao fundo.
function ruaObstaculoCaminhao(ctx, o, e, b, w, h, u) {
  const j = ruaJogo;
  const z = o.s - e.dist;
  const x = ruaXDaPista(o.pista);

  // caminhão: cabine com para-brisa e a carroceria comprida ao fundo
  const fundo = ruaPonto(x, z + o.prof / 2);
  const wf = o.larg * fundo.p * j.S;
  const hf = o.alt * fundo.p * j.S;
  const cor = ["#d6314a", "#2d7dd2", "#f2b134", "#35b36b", "#8e5bd9", "#555a66"][o.cor];

  // teto da carroceria
  ctx.fillStyle = "#cfd3de";
  ruaPoligono(ctx, [{ x: b.x - w / 2, y: b.y - h * 0.95 }, { x: fundo.x - wf / 2, y: fundo.y - hf }, { x: fundo.x + wf / 2, y: fundo.y - hf }, { x: b.x + w / 2, y: b.y - h * 0.95 }]);
  ctx.fill();

  ruaRoda(ctx, b.x - w * 0.33, b.y - h * 0.08, h * 0.08);
  ruaRoda(ctx, b.x + w * 0.33, b.y - h * 0.08, h * 0.08);
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(b.x - w * 0.46, b.y - h * 0.16, w * 0.92, h * 0.1);

  // frente
  const frente = ctx.createLinearGradient(0, b.y - h * 0.95, 0, b.y);

  frente.addColorStop(0, cor);
  frente.addColorStop(1, "rgba(0,0,0,0.5)");
  ctx.fillStyle = cor;
  ruaRetangulo(ctx, b.x - w / 2, b.y - h * 0.95, w, h * 0.9, w * 0.05);
  ctx.fill();
  ctx.fillStyle = frente;
  ctx.globalAlpha = 0.35;
  ctx.fill();
  ctx.globalAlpha = 1;

  const vidro = ctx.createLinearGradient(b.x - w * 0.4, b.y - h * 0.85, b.x + w * 0.4, b.y - h * 0.5);

  vidro.addColorStop(0, "#a8d0ff");
  vidro.addColorStop(0.4, "#243756");
  vidro.addColorStop(1, "#0e1829");
  ctx.fillStyle = vidro;
  ruaRetangulo(ctx, b.x - w * 0.4, b.y - h * 0.86, w * 0.8, h * 0.32, w * 0.05);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  ctx.beginPath();
  ctx.moveTo(b.x - w * 0.28, b.y - h * 0.86);
  ctx.lineTo(b.x - w * 0.1, b.y - h * 0.86);
  ctx.lineTo(b.x - w * 0.24, b.y - h * 0.54);
  ctx.lineTo(b.x - w * 0.4, b.y - h * 0.54);
  ctx.closePath();
  ctx.fill();

  // grade, faróis, para-choque e placa
  ctx.fillStyle = "#14161c";
  ctx.fillRect(b.x - w * 0.3, b.y - h * 0.46, w * 0.6, h * 0.22);

  for (let k = 0; k < 5; k += 1) {
    ctx.fillStyle = "#8d93a3";
    ctx.fillRect(b.x - w * 0.27, b.y - h * 0.44 + k * h * 0.04, w * 0.54, h * 0.012);
  }

  for (const dx of [-0.42, 0.42]) {
    const fx = b.x + w * dx;
    ruaBrilho(fx, b.y - h * 0.36, w * (0.3 + ruaNoite * 0.5), "255,250,210");
    ctx.fillStyle = "#fff6c8";
    ruaRetangulo(ctx, fx - w * 0.07, b.y - h * 0.42, w * 0.14, h * 0.1, h * 0.03);
    ctx.fill();
  }

  ctx.fillStyle = "#c9ccd6";
  ctx.fillRect(b.x - w * 0.5, b.y - h * 0.2, w, h * 0.09);
  ctx.fillStyle = "#f4f1da";
  ctx.fillRect(b.x - w * 0.1, b.y - h * 0.18, w * 0.2, h * 0.05);
}
