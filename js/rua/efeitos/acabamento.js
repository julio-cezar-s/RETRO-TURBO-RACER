/* js/rua/efeitos/acabamento.js
   EFEITOS DO CORRE-CORRE (4.63.0): acabamento de imagem. Reflexo do sol (brilho e "fantasmas" de lente), graduação de cor
   (quente de dia, fria à noite e na chuva) e granulado de filme. Tudo é desenhado por cima da cena e por baixo do HUD.
*/

let ruaFxGrao = null;

// Cria a textura de ruído (uma vez). Devolve null se o canvas não for de verdade (testes).
function ruaFxGraoCriar(sorte = Math.random) {
  if (ruaFxGrao) return ruaFxGrao;
  if (typeof document === "undefined" || !document.createElement) return null;

  const lado = 128;
  const c = document.createElement("canvas");

  c.width = lado;
  c.height = lado;

  const g = c.getContext && c.getContext("2d");
  const img = g && g.createImageData ? g.createImageData(lado, lado) : null;

  if (!img || !img.data) return null;

  for (let i = 0; i < lado * lado; i++) {
    const v = Math.floor(sorte() * 256);

    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }

  g.putImageData(img, 0, 0);
  ruaFxGrao = c;

  return c;
}

// Reflexo do sol: brilho quente no céu e três "fantasmas" da lente alinhados com o centro da tela.
function ruaFxDesenharSol(ctx, forca) {
  if (forca < 0.03) return;

  const j = ruaJogo;
  const W = j.largura;
  const H = j.altura;
  const sx = W * 0.7;
  const sy = j.horizonte - H * ruaCeu.solAlt;
  const antes = ctx.globalCompositeOperation;

  ctx.globalCompositeOperation = "lighter";

  const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, H * 0.55);

  g.addColorStop(0, `rgba(255,236,190,${(0.28 * forca).toFixed(3)})`);
  g.addColorStop(1, "rgba(255,220,160,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // fantasmas na linha do sol ao centro da tela
  const alvo = { x: W / 2, y: H / 2 };
  const fantasmas = [{ t: 0.35, r: 0.05, a: 0.16, c: "255,200,120" }, { t: 0.6, r: 0.08, a: 0.1, c: "140,200,255" }, { t: 0.95, r: 0.12, a: 0.07, c: "255,160,200" }];

  for (const f of fantasmas) {
    const x = sx + (alvo.x - sx) * f.t * 1.6;
    const y = sy + (alvo.y - sy) * f.t * 1.6;
    const r = H * f.r;
    const gg = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);

    gg.addColorStop(0, `rgba(${f.c},0)`);
    gg.addColorStop(0.8, `rgba(${f.c},${(f.a * forca).toFixed(3)})`);
    gg.addColorStop(1, `rgba(${f.c},0)`);
    ctx.fillStyle = gg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  ctx.globalCompositeOperation = antes;
}

// Graduação de cor: uma cor quente (de dia) e uma fria (noite/chuva/neve) por cima de tudo, bem leve.
function ruaFxDesenharGradacao(ctx, w, h, grad) {
  if (grad.quente > 0) {
    ctx.fillStyle = `rgba(255,170,70,${grad.quente})`;
    ctx.fillRect(0, 0, w, h);
  }

  if (grad.frio > 0) {
    ctx.fillStyle = `rgba(40,80,170,${grad.frio})`;
    ctx.fillRect(0, 0, w, h);
  }
}

// Granulado de filme em posição diferente a cada quadro.
function ruaFxDesenharGrao(ctx, w, h) {
  const tile = ruaFxGraoCriar();

  if (!tile || typeof ctx.createPattern !== "function") return;

  const padrao = ctx.createPattern(tile, "repeat");

  if (!padrao) return;

  ctx.save();
  ctx.globalAlpha = RUA_FX.alfaDoGrao;
  ctx.translate(-Math.floor(Math.random() * 128), -Math.floor(Math.random() * 128));
  ctx.fillStyle = padrao;
  ctx.fillRect(0, 0, w + 128, h + 128);
  ctx.restore();
}
