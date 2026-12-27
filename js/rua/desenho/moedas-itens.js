/* js/rua/desenho/moedas-itens.js
   CORRE-CORRE: coisas para pegar na pista. A moeda girando e as habilidades (escudo azul, ímã rosa, super pulo verde, dobro
   dourado) com seus ícones.
*/

// Moeda girando com brilho; some quando é coletada.
function ruaDesenharMoeda(ctx, m, e) {
  const z = m.s - e.dist;
  const b = ruaPonto(m.x === undefined ? ruaXDaPista(m.pista) : m.x, z);

  if (b.p < 0.05 || z < -2) return;

  const u = b.p * ruaJogo.S;
  const larg = Math.max(0.2, Math.abs(Math.cos(e.tempo * 5 + m.s)));
  const y = b.y - m.y * u;
  const halo = ctx.createRadialGradient(b.x, y, 0, b.x, y, u * 0.6);

  halo.addColorStop(0, "rgba(255,220,90,0.45)");
  halo.addColorStop(1, "rgba(255,220,90,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(b.x - u * 0.6, y - u * 0.6, u * 1.2, u * 1.2);

  const g = ctx.createLinearGradient(b.x - u * 0.3, y - u * 0.3, b.x + u * 0.3, y + u * 0.3);

  g.addColorStop(0, "#fff08a");
  g.addColorStop(1, "#e0a200");
  ctx.fillStyle = g;
  ctx.strokeStyle = "#a87400";
  ctx.lineWidth = Math.max(1, u * 0.06);
  ctx.beginPath();
  ctx.ellipse(b.x, y, u * 0.3 * larg, u * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(168,116,0,0.6)";
  ctx.fillRect(b.x - u * 0.03 * larg, y - u * 0.16, u * 0.06 * larg, u * 0.32);

  // brilhinho que pisca
  const brilha = Math.max(0, Math.sin(e.tempo * 6 + m.s * 3));

  if (brilha > 0.6) {
    ctx.strokeStyle = `rgba(255,255,255,${((brilha - 0.6) * 2.5).toFixed(3)})`;
    ctx.lineWidth = Math.max(1, u * 0.03);
    ctx.beginPath();
    ctx.moveTo(b.x + u * 0.2, y - u * 0.34);
    ctx.lineTo(b.x + u * 0.2, y - u * 0.14);
    ctx.moveTo(b.x + u * 0.1, y - u * 0.24);
    ctx.lineTo(b.x + u * 0.3, y - u * 0.24);
    ctx.stroke();
  }
}

// ----- Habilidades para pegar na estrada -----

const RUA_COR_ITEM = { escudo: "#2f9bff", ima: "#e0245e", superpulo: "#2fcf7a", dobro: "#ffb52e" };

// Desenha o ícone redondo de uma habilidade (usado na rua e na tela)
function ruaIconeItem(ctx, tipo, x, y, r) {
  const cor = RUA_COR_ITEM[tipo];
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);

  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.25, cor);
  g.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = g;
  ctx.globalAlpha = 0.6;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(1.5, r * 0.12);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#ffffff";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (tipo === "escudo") {
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.55);
    ctx.lineTo(x + r * 0.45, y - r * 0.32);
    ctx.quadraticCurveTo(x + r * 0.45, y + r * 0.35, x, y + r * 0.58);
    ctx.quadraticCurveTo(x - r * 0.45, y + r * 0.35, x - r * 0.45, y - r * 0.32);
    ctx.closePath();
    ctx.fill();
  } else if (tipo === "ima") {
    ctx.lineWidth = r * 0.26;
    ctx.beginPath();
    ctx.arc(x, y + r * 0.05, r * 0.36, Math.PI, 0);
    ctx.lineTo(x + r * 0.36, y + r * 0.4);
    ctx.moveTo(x - r * 0.36, y + r * 0.05);
    ctx.lineTo(x - r * 0.36, y + r * 0.4);
    ctx.stroke();
    ctx.fillStyle = "#ffe0e6";
    ctx.fillRect(x - r * 0.5, y + r * 0.28, r * 0.28, r * 0.2);
    ctx.fillRect(x + r * 0.22, y + r * 0.28, r * 0.28, r * 0.2);
  } else if (tipo === "superpulo") {
    ctx.lineWidth = r * 0.2;

    for (const dy of [-0.12, 0.26]) {
      ctx.beginPath();
      ctx.moveTo(x - r * 0.4, y + r * (dy + 0.2));
      ctx.lineTo(x, y + r * (dy - 0.18));
      ctx.lineTo(x + r * 0.4, y + r * (dy + 0.2));
      ctx.stroke();
    }
  } else {
    ctx.font = `bold ${Math.round(r * 1.05)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("x2", x, y + r * 0.05);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }
}

// Habilidade flutuando na pista, com sombra, brilho e ícone.
function ruaDesenharItem(ctx, it, e) {
  const z = it.s - e.dist;
  const b = ruaPonto(ruaXDaPista(it.pista), z);

  if (b.p < 0.05 || z < -2) return;

  const u = b.p * ruaJogo.S;
  const y = b.y - (it.y + Math.sin(e.tempo * 4 + it.s) * 0.12) * u;

  ruaSombra(ctx, b.x, b.y, u * 0.35);
  ruaBrilho(b.x, y, u * 1.1, "255,255,255");
  ruaIconeItem(ctx, it.tipo, b.x, y, u * 0.42);
}
