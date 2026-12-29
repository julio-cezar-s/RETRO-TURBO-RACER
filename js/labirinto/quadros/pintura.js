/* js/labirinto/quadros/pintura.js
   QUADROS NAS PAREDES: pintar um quadro inteiro (retrato ou monstro, parado ou com a pose da animação) e criar os 16 quadros parados.
*/

let qCanvasGrande = null;

// pinta o quadro n (com ou sem animação) e devolve os pixels
function labPintarQuadro(i, anim) {
  const S = 2;

  if (!qCanvasGrande) {
    qCanvasGrande = document.createElement("canvas");
    qCanvasGrande.width = LAB_QUADRO_W * S;
    qCanvasGrande.height = LAB_QUADRO_H * S;
  }

  qAnim = anim || { olhar: 0, boca: 0, dx: 0, dy: 0, rot: 0 };

  const monstro = i >= LAB_QUADROS_PESSOAS;
  const rnd = qAleatorio(i * 977 + 31);
  const g = qCanvasGrande.getContext("2d");

  g.setTransform(S, 0, 0, S, 0, 0);
  g.clearRect(0, 0, LAB_QUADRO_W, LAB_QUADRO_H);
  g.save();
  g.beginPath();
  g.rect(7, 7, LAB_QUADRO_W - 14, LAB_QUADRO_H - 14);
  g.clip();

  if (monstro) qPintarMonstro(g, i - LAB_QUADROS_PESSOAS, rnd);
  else qPintarPessoa(g, i, rnd);

  g.restore();
  g.save();
  g.beginPath();
  g.rect(7, 7, LAB_QUADRO_W - 14, LAB_QUADRO_H - 14);
  g.clip();
  qAcabamento(g, rnd, monstro);
  g.restore();
  qMoldura(g, rnd, monstro);

  // reduz para o tamanho final (a redução suaviza as bordas)
  const c = document.createElement("canvas");

  c.width = LAB_QUADRO_W;
  c.height = LAB_QUADRO_H;

  const h = c.getContext("2d");

  h.imageSmoothingEnabled = true;
  h.imageSmoothingQuality = "high";
  h.drawImage(qCanvasGrande, 0, 0, LAB_QUADRO_W, LAB_QUADRO_H);

  const px = labCanvasParaSprite(c, () => false).px;

  qFinalizar(px, monstro);
  qAnim = { olhar: 0, boca: 0, dx: 0, dy: 0, rot: 0 };

  return px;
}

// Pinta os 16 quadros parados (8 retratos e 8 monstros).
function labCriarQuadros() {
  const quadros = [];

  for (let i = 0; i < LAB_QUADROS_TOTAL; i++) quadros.push(labPintarQuadro(i, null));

  return quadros;
}

// quais quadros podem ganhar vida: 3 retratos (mulher, velho, nobre) e todos os monstros
