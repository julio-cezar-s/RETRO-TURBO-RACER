/* js/labirinto/texturas/montagem.js
   LABIRINTO: monta o conjunto de texturas e de figuras do jogo (paredes, chão, teto, quadros, móveis, criatura, chave e pilha) e converte um canvas em figura.
*/

// Cria todas as texturas do labirinto, uma única vez: paredes (índice = tipo da parede), chão, teto, quadros e madeiras dos móveis
function labCriarTexturas() {
  return {
    paredes: [
      null,
      labTexTijolo([120, 62, 48], 11, false),
      labTexPedra(false),
      labTexPedra(true),
      labTexTijolo([112, 62, 50], 13, true),
      labTexPorta(),
    ],
    chao: labTexChao(),
    teto: labTexTeto(),
    quadros: typeof labCriarQuadros === "function" ? labCriarQuadros() : [],
    madeiras: typeof labCriarTexturasDeMoveis === "function" ? labCriarTexturasDeMoveis() : [],
  };
}

// ----- Figuras (sprites): desenhadas num canvas escondido e guardadas como pixels -----

// Lê os pixels de um canvas e marca quais brilham no escuro (a função "ehLuminoso" decide por cor)
function labCanvasParaSprite(canvas, ehLuminoso) {
  const w = canvas.width;
  const h = canvas.height;
  const dados = canvas.getContext("2d").getImageData(0, 0, w, h).data;
  const px = new Uint32Array(dados.buffer.slice(0));
  const luz = new Uint8Array(w * h);

  for (let i = 0; i < px.length; i++) {
    const c = px[i];
    const r = c & 255;
    const g = (c >>> 8) & 255;
    const b = (c >>> 16) & 255;

    if (ehLuminoso(r, g, b)) luz[i] = 1;
  }

  return { w, h, px, luz };
}

// Cria todas as figuras do jogo (criatura, chave, pilha e rosto do susto), uma única vez
function labCriarFiguras() {
  return { criatura: labDesenharCriatura(), chave: labDesenharChave(), pilha: labDesenharPilha(), rosto: labDesenharRostoDoSusto() };
}
