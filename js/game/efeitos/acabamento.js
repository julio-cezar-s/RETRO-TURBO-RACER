/* js/game/efeitos/acabamento.js
   EFEITOS DA CORRIDA (4.64.0): acabamento de imagem por cima da cena e por baixo do HUD: "fantasmas" de lente do sol,
   graduação de cor (quente, e fria no turbo) e granulado de filme.
*/

let corridaFxGrao = null;

// Cria a textura de ruído (uma vez). Devolve null se o canvas não for de verdade (testes).
function corridaFxGraoCriar(sorte = Math.random) {
  if (corridaFxGrao) return corridaFxGrao;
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
  corridaFxGrao = c;

  return c;
}

// "Fantasmas" da lente na linha entre o sol e o centro da tela.
function corridaFxDesenharLente() {
  const sol = posicaoDoSol();
  const vis = corridaFxVisibilidadeDoSol(sol, VISTA.largura, GAME_HEIGHT);

  if (vis < 0.03) return;

  const antes = ctx.globalCompositeOperation;

  ctx.globalCompositeOperation = "lighter";

  for (const f of corridaFxFantasmas(sol, { x: VISTA.largura / 2, y: GAME_HEIGHT / 2 }, GAME_HEIGHT)) {
    const g = ctx.createRadialGradient(f.x, f.y, f.raio * 0.2, f.x, f.y, f.raio);

    g.addColorStop(0, `rgba(${f.cor},0)`);
    g.addColorStop(0.8, `rgba(${f.cor},${(f.alfa * vis).toFixed(3)})`);
    g.addColorStop(1, `rgba(${f.cor},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(f.x - f.raio, f.y - f.raio, f.raio * 2, f.raio * 2);
  }

  ctx.globalCompositeOperation = antes;
}

// Graduação de cor (quente; fria no turbo) e granulado, em posição diferente a cada quadro.
function corridaFxDesenharAcabamento() {
  const w = VISTA.largura;
  const h = GAME_HEIGHT;
  const grad = corridaFxGradacao(corridaFx.zoomTurbo);

  if (grad.quente > 0) {
    ctx.fillStyle = `rgba(255,170,70,${grad.quente})`;
    ctx.fillRect(0, 0, w, h);
  }

  if (grad.frio > 0) {
    ctx.fillStyle = `rgba(0,160,255,${grad.frio})`;
    ctx.fillRect(0, 0, w, h);
  }

  const tile = corridaFxGraoCriar();

  if (!tile || typeof ctx.createPattern !== "function") return;

  const padrao = ctx.createPattern(tile, "repeat");

  if (!padrao) return;

  ctx.save();
  ctx.globalAlpha = CORRIDA_FX.alfaDoGrao;
  ctx.translate(-Math.floor(Math.random() * 128), -Math.floor(Math.random() * 128));
  ctx.fillStyle = padrao;
  ctx.fillRect(0, 0, w + 128, h + 128);
  ctx.restore();
}
