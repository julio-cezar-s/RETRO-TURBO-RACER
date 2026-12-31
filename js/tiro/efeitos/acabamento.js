/* js/tiro/efeitos/acabamento.js
   EFEITOS DO TIRO (4.60.0): acabamento de imagem. Granulado de filme (textura de ruído que muda de lugar a cada quadro) e
   um filtro de cor no canvas 3D: com a vida baixa a cor some e o contraste sobe; ao levar dano a imagem "estoura" um instante.
*/

const TIRO_ACABAMENTO = { lado: 128, alfaDoGrao: 0.06, dessatura: 0.55, contraste: 0.2 };

let tiroGrao = null;
let tiroFiltroAtual = "";

// Cria a textura de ruído (uma vez). Devolve null se não houver canvas (testes).
function tiroGraoCriar(sorte = Math.random) {
  if (tiroGrao) return tiroGrao;
  if (typeof document === "undefined" || !document.createElement) return null;

  const lado = TIRO_ACABAMENTO.lado;
  const c = document.createElement("canvas");

  c.width = lado;
  c.height = lado;

  const g = c.getContext && c.getContext("2d");

  if (!g || !g.createImageData) return null;

  const img = g.createImageData(lado, lado);

  if (!img || !img.data) return null;   // canvas de mentira (testes)

  for (let i = 0; i < lado * lado; i++) {
    const v = Math.floor(sorte() * 256);

    img.data[i * 4] = v;
    img.data[i * 4 + 1] = v;
    img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }

  g.putImageData(img, 0, 0);
  tiroGrao = c;

  return c;
}

// Granulado por cima de tudo (menos o texto do HUD, que é desenhado depois).
function tiroGranuladoDesenhar(ctx, w, h, sorte = Math.random) {
  const r = tiroGraoCriar();

  if (!r) return;

  const escala = Math.max(1, Math.round(Math.max(w, h) / 640));
  const passo = TIRO_ACABAMENTO.lado * escala;
  const ox = -Math.floor(sorte() * passo);
  const oy = -Math.floor(sorte() * passo);

  ctx.globalAlpha = TIRO_ACABAMENTO.alfaDoGrao;

  for (let y = oy; y < h; y += passo) for (let x = ox; x < w; x += passo) ctx.drawImage(r, x, y, passo, passo);

  ctx.globalAlpha = 1;
}

// Filtro CSS do 3D conforme a vida (0 a 100) e o dano recente (0 a 1). "" = nenhum.
function tiroFiltroDaImagem(vida, dano) {
  const fraca = vida > 0 && vida < 40 ? 1 - vida / 40 : 0;
  const d = Math.max(0, Math.min(1, dano));

  if (fraca < 0.05 && d < 0.05) return "";

  const sat = 1 - TIRO_ACABAMENTO.dessatura * fraca + d * 0.3;
  const con = 1 + TIRO_ACABAMENTO.contraste * fraca + d * 0.25;

  return `saturate(${sat.toFixed(2)}) contrast(${con.toFixed(2)})`;
}

// Aplica o filtro só quando muda.
function tiroFiltroAplicar(camada, vida, dano) {
  const f = tiroFiltroDaImagem(Math.round(vida / 5) * 5, Math.round(dano * 5) / 5);

  if (f === tiroFiltroAtual || !camada || !camada.style) return;

  tiroFiltroAtual = f;
  camada.style.filter = f;
}
