/* js/defesa/efeitos/acabamento.js
   EFEITOS DA DEFESA (4.62.0): acabamento de imagem. Granulado de filme, tremor da câmera (transformação CSS no canvas) e
   filtro de cor quando a base está em perigo.
*/

const DEFESA_ACABAMENTO = { lado: 128, alfaDoGrao: 0.05 };

let defesaFxGrao = null;
let defesaFxFiltroAtual = "";

// Cria a textura de ruído (uma vez). Devolve null se não houver canvas de verdade (testes).
function defesaFxGraoCriar(sorte = Math.random) {
  if (defesaFxGrao) return defesaFxGrao;
  if (typeof document === "undefined" || !document.createElement) return null;

  const lado = DEFESA_ACABAMENTO.lado;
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
  defesaFxGrao = c;

  return c;
}

// Granulado por cima da cena, em posição diferente a cada quadro.
function defesaFxDesenharGrao(ctx, w, h) {
  const tile = defesaFxGraoCriar();

  if (!tile || typeof ctx.createPattern !== "function") return;

  const padrao = ctx.createPattern(tile, "repeat");

  if (!padrao) return;

  ctx.save();
  ctx.globalAlpha = DEFESA_ACABAMENTO.alfaDoGrao;
  ctx.translate(-Math.floor(Math.random() * 128), -Math.floor(Math.random() * 128));
  ctx.fillStyle = padrao;
  ctx.fillRect(0, 0, w + 128, h + 128);
  ctx.restore();
}

// Aplica o tremor (e uma leve ampliação que esconde as bordas) ao canvas. pose null = tudo no lugar.
function defesaFxAplicarCamera(canvas, pose) {
  if (!canvas || !canvas.style) return;

  canvas.style.transform = pose && (pose.x || pose.y || pose.rot) ? `translate(${pose.x.toFixed(2)}px,${pose.y.toFixed(2)}px) rotate(${pose.rot.toFixed(3)}deg) scale(1.02)` : "";
}

// Aplica o filtro de cor só quando ele muda.
function defesaFxAplicarFiltro(canvas, filtro) {
  if (!canvas || !canvas.style || filtro === defesaFxFiltroAtual) return;

  defesaFxFiltroAtual = filtro;
  canvas.style.filter = filtro;
}
