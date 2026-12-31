/* js/labirinto/efeitos/acabamento.js
   EFEITOS DO LABIRINTO (4.59.0): acabamento de imagem. Granulado de filme de verdade (uma textura de ruído que se mexe
   a cada quadro, no lugar dos 40 pontinhos de antes), correção de cor que esfria e dessatura quando o perigo sobe,
   e uma sombra suave embaixo da tela (o "chão" escuro perto dos pés).
*/

const LAB_ACABAMENTO = {
  ladoDoRuido: 128,       // a textura de ruído é de 128 x 128 px
  alfaDoGrao: 0.07,       // força do granulado (0 a 1)
  dessatura: 0.4,         // quanto a cor some no perigo máximo
  contraste: 0.18,        // contraste extra no perigo máximo
};

let labGraoDeFilme = null;       // canvas com o ruído (criado uma vez)
let labFiltroAtual = "";

// Cria a textura de ruído em tons de cinza, uma vez só. Devolve null se não houver canvas (testes).
function labGraoCriar(sorte = Math.random) {
  if (labGraoDeFilme) return labGraoDeFilme;
  if (typeof document === "undefined" || !document.createElement) return null;

  const lado = LAB_ACABAMENTO.ladoDoRuido;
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
  labGraoDeFilme = c;

  return c;
}

// Granulado: repete o ruído por cima da imagem, mudando de posição a cada quadro.
function labGranuladoDesenhar(g, w, h, alfa = LAB_ACABAMENTO.alfaDoGrao, sorte = Math.random) {
  const r = labGraoCriar();

  if (!r) return;

  const lado = LAB_ACABAMENTO.ladoDoRuido;
  const escala = Math.max(1, Math.round(Math.max(w, h) / 640));
  const passo = lado * escala;
  const ox = -Math.floor(sorte() * passo);
  const oy = -Math.floor(sorte() * passo);

  g.globalAlpha = alfa;

  for (let y = oy; y < h; y += passo) for (let x = ox; x < w; x += passo) g.drawImage(r, x, y, passo, passo);

  g.globalAlpha = 1;
}

// Filtro CSS da imagem 3D conforme o perigo (0 a 1): esfria, dessatura e aumenta o contraste. "" = sem filtro.
function labFiltroDaImagem(perigo) {
  const p = Math.max(0, Math.min(1, perigo));

  if (p < 0.05) return "";

  return `saturate(${(1 - LAB_ACABAMENTO.dessatura * p).toFixed(2)}) contrast(${(1 + LAB_ACABAMENTO.contraste * p).toFixed(2)})`;
}

// Aplica o filtro só quando muda (mudar o estilo todo quadro custa caro em aparelhos fracos).
function labFiltroAplicar(camada, perigo) {
  const f = labFiltroDaImagem(Math.round(perigo * 10) / 10);

  if (f === labFiltroAtual || !camada || !camada.style) return;

  labFiltroAtual = f;
  camada.style.filter = f;
}

// Sombra suave embaixo da tela: dá peso ao chão perto dos pés.
function labSombraDoChao(g, w, h) {
  const grad = g.createLinearGradient(0, h * 0.72, 0, h);

  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(0,0,0,0.38)");
  g.fillStyle = grad;
  g.fillRect(0, h * 0.72, w, h * 0.28);
}
