/* js/rua/desenho/obstaculos-pista.js
   CORRE-CORRE: obstáculos de pista que pedem um movimento certo: a barreira alta (desliza por baixo), o buraco (pula por cima)
   e a moto rápida (troca de pista). Mesmos parâmetros dos outros arquivos de obstáculos.
*/

// Barreira alta de obra (passa-se por baixo deslizando): vigas, listras de perigo e luz de aviso.
function ruaObstaculoBarreira(ctx, o, e, b, w, h, u) {
  // barreira de obra suspensa: faixa listrada entre dois suportes; passa-se deslizando por baixo
  const piso = o.piso * u;
  const topo = o.alt * u;

  ctx.fillStyle = "#3b3f4e";
  ctx.fillRect(b.x - w * 0.5, b.y - topo, w * 0.07, topo);
  ctx.fillRect(b.x + w * 0.43, b.y - topo, w * 0.07, topo);
  ctx.fillStyle = "#ffcc1a";
  ctx.fillRect(b.x - w * 0.5, b.y - topo, w, topo - piso);
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x - w * 0.5, b.y - topo, w, topo - piso);
  ctx.clip();
  ctx.fillStyle = "#1c1d22";

  for (let k = -2; k < 10; k += 1) {
    const x0 = b.x - w * 0.5 + k * w * 0.2;

    ctx.beginPath();
    ctx.moveTo(x0, b.y - piso);
    ctx.lineTo(x0 + w * 0.1, b.y - piso);
    ctx.lineTo(x0 + w * 0.1 + (topo - piso) * 0.5, b.y - topo);
    ctx.lineTo(x0 + (topo - piso) * 0.5, b.y - topo);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  for (const dx of [-0.3, 0.3]) {
    const lx = b.x + w * dx;
    const piscando = Math.sin(e.tempo * 8 + (dx > 0 ? 3 : 0)) > 0;

    ctx.fillStyle = piscando ? "#ff7a1a" : "#7a3a10";
    ctx.beginPath();
    ctx.arc(lx, b.y - topo - u * 0.08, u * 0.1, 0, Math.PI * 2);
    ctx.fill();

    if (piscando) ruaBrilho(lx, b.y - topo - u * 0.08, u * 0.8, "255,140,40");
  }
}

// Buraco no asfalto (pula-se por cima): borda quebrada, fundo escuro e pedrinhas.
function ruaObstaculoBuraco(ctx, o, e, b, w, h, u) {
  const z = o.s - e.dist;
  const x = ruaXDaPista(o.pista);

  const fundo = ruaPonto(x, z + o.prof / 2);
  const rx = w * 0.5;
  const ry = Math.max(2, (b.y - fundo.y) * 0.5 + u * 0.05);

  ctx.fillStyle = "#6e7180";
  ctx.beginPath();
  ctx.ellipse(b.x, (b.y + fundo.y) / 2, rx * 1.08, ry * 1.2, 0, 0, Math.PI * 2);
  ctx.fill();

  const g = ctx.createRadialGradient(b.x, (b.y + fundo.y) / 2, 0, b.x, (b.y + fundo.y) / 2, rx);

  g.addColorStop(0, "#050507");
  g.addColorStop(1, "#1a1b22");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(b.x, (b.y + fundo.y) / 2, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // cones de aviso nas pontas
  for (const dx of [-0.55, 0.55]) {
    const cx = b.x + w * dx;

    ctx.fillStyle = "#ff6a1a";
    ctx.beginPath();
    ctx.moveTo(cx - u * 0.13, b.y);
    ctx.lineTo(cx + u * 0.13, b.y);
    ctx.lineTo(cx, b.y - u * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - u * 0.09, b.y - u * 0.3, u * 0.18, u * 0.07);
  }
}

// Moto rápida vista de trás: rodas, corpo, piloto de capacete e farol.
function ruaObstaculoMoto(ctx, o, e, b, w, h, u) {
  // moto de frente: roda, farol forte, guidão, corpo e o piloto inclinado
  ruaRoda(ctx, b.x, b.y - h * 0.18, h * 0.2);
  ctx.fillStyle = "#c91f3a";
  ruaRetangulo(ctx, b.x - w * 0.22, b.y - h * 0.62, w * 0.44, h * 0.4, w * 0.1);
  ctx.fill();
  ctx.fillStyle = "#1b1d27";
  ctx.fillRect(b.x - w * 0.62, b.y - h * 0.72, w * 1.24, h * 0.07);
  ctx.fillStyle = "#2b3350";
  ruaRetangulo(ctx, b.x - w * 0.3, b.y - h * 1.02, w * 0.6, h * 0.42, w * 0.12);
  ctx.fill();
  ctx.fillStyle = "#f1c27d";
  ctx.beginPath();
  ctx.arc(b.x, b.y - h * 1.1, h * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e0e3ee";
  ctx.beginPath();
  ctx.arc(b.x, b.y - h * 1.13, h * 0.15, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff6c8";
  ctx.beginPath();
  ctx.arc(b.x, b.y - h * 0.55, h * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ruaBrilho(b.x, b.y - h * 0.55, w * (1.2 + ruaNoite), "255,250,210");
}
