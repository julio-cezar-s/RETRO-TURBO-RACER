/* js/defesa/jogo/desenho-base.js
   DEFESA DE TORRES: funções de desenho que as torres e os robôs usam: misturar cores, esferas com luz, círculos com volume, brilhos,
   olhos, sombra e tubos metálicos. A luz vem sempre do canto superior esquerdo.
*/

let defesaRotacao = 0;

// Mistura uma cor "#rrggbb" com outra na proporção f (0 a 1).
function defesaMisturar(hex, alvo, f) {
  const lerHex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const c = lerHex(hex);
  const d = lerHex(alvo);
  const m = c.map((v, i) => Math.round(v + (d[i] - v) * f));

  return `rgb(${m[0]},${m[1]},${m[2]})`;
}

// Converte "#rrggbb" e uma opacidade em texto "rgba(...)".
function defesaRgba(hex, alfa) {
  return `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${alfa})`;
}

// Esfera metálica: brilho no canto da luz e sombra do lado oposto
function defesaGradienteEsfera(ctx, x, y, r, cor) {
  const c = Math.cos(defesaRotacao);
  const sn = Math.sin(defesaRotacao);
  const ox = -0.35 * r;
  const oy = -0.4 * r;
  const lx = ox * c + oy * sn;
  const ly = -ox * sn + oy * c;
  const g = ctx.createRadialGradient(x + lx, y + ly, r * 0.08, x, y, r);

  g.addColorStop(0, defesaMisturar(cor, "#ffffff", 0.5));
  g.addColorStop(0.5, cor);
  g.addColorStop(1, defesaMisturar(cor, "#000000", 0.5));

  return g;
}

// Círculo com volume (e contorno opcional): é a peça básica dos desenhos de torres e robôs.
function defesaCirculo(ctx, x, y, r, cor, contorno = null, largura = 1) {
  const raio = Math.max(0.1, r);
  const sombreavel = raio > 2.5 && typeof cor === "string" && /^#[0-9a-f]{6}$/i.test(cor);

  ctx.fillStyle = sombreavel ? defesaGradienteEsfera(ctx, x, y, raio, cor) : cor;
  ctx.beginPath();
  ctx.arc(x, y, raio, 0, Math.PI * 2);
  ctx.fill();

  if (contorno) {
    ctx.strokeStyle = contorno;
    ctx.lineWidth = largura;
    ctx.stroke();
  }
}

// Brilho suave aditivo (olhos, tiros, clarões)
function defesaBrilho(ctx, x, y, r, hex, alfa = 0.8) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);

  g.addColorStop(0, defesaRgba(hex, alfa));
  g.addColorStop(1, defesaRgba(hex, 0));

  const antes = ctx.globalCompositeOperation;

  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = antes || "source-over";
}

// Olho brilhante dos robôs, com halo.
function defesaOlho(ctx, x, y, r, cor) {
  const hex = /^#[0-9a-f]{6}$/i.test(cor) ? cor : "#ff2e63";

  defesaBrilho(ctx, x, y, r * 3, hex, 0.55);
  defesaCirculo(ctx, x, y, r, cor);
  defesaCirculo(ctx, x - r * 0.3, y - r * 0.3, r * 0.3, "#ffffff");
}

// Sombra redonda macia no chão.
function defesaSombraSuave(ctx, x, y, r, alfa) {
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);

  g.addColorStop(0, `rgba(0,0,0,${alfa})`);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// Tubo metálico: contorno escuro, cor e um fio de luz por cima
function defesaLinha(ctx, x0, y0, x1, y1, largura, cor) {
  ctx.lineCap = "round";

  if (largura >= 3 && typeof cor === "string" && /^#[0-9a-f]{6}$/i.test(cor)) {
    ctx.strokeStyle = "rgba(5,8,16,0.85)";
    ctx.lineWidth = largura + 2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = cor;
    ctx.lineWidth = largura;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = defesaMisturar(cor, "#ffffff", 0.55);
    ctx.lineWidth = Math.max(1, largura * 0.22);
    ctx.beginPath();
    ctx.moveTo(x0, y0 - largura * 0.22);
    ctx.lineTo(x1, y1 - largura * 0.22);
    ctx.stroke();
  } else {
    ctx.strokeStyle = cor;
    ctx.lineWidth = largura;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  ctx.lineCap = "butt";
}
