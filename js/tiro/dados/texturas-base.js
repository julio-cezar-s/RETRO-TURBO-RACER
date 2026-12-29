/* js/tiro/dados/texturas-base.js
   TIRO: ferramentas das texturas (tamanho 128 x 128, canvas escondido, sorteio com semente, grãos de sujeira e sombra nas bordas).
*/

// ----- Texturas das paredes, piso e teto (desenhadas uma vez, 128 x 128, com relevo e desgaste) -----

const TIRO_TEXTURA = 128;
let tiroTexturas = null;
let tiroTexturasDePiso = null;      // { piso: Uint8ClampedArray, teto: Uint8ClampedArray } (RGBA 128x128)

// Cria um canvas escondido do tamanho pedido
function tiroNovaTela(largura, altura) {
  const c = document.createElement("canvas");

  c.width = largura;
  c.height = altura;

  return c;
}

// Sorteio com semente: as texturas são sempre iguais
function tiroSorteio(semente) {
  let a = semente >>> 0;

  return () => {
    a = (a + 0x6d2b79f5) >>> 0;

    let t = a;

    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Grãos de sujeira/ruído por cima (claros e escuros)
function tiroGraos(g, sorteio, quantidade, forca, x0 = 0, y0 = 0, w = TIRO_TEXTURA, h = TIRO_TEXTURA) {
  for (let i = 0; i < quantidade; i++) {
    const claro = sorteio() > 0.5;

    g.fillStyle = claro ? `rgba(255,255,255,${(sorteio() * forca).toFixed(3)})` : `rgba(0,0,0,${(sorteio() * forca * 1.4).toFixed(3)})`;
    g.fillRect(x0 + sorteio() * w, y0 + sorteio() * h, 1 + sorteio() * 1.6, 1 + sorteio() * 1.6);
  }
}

// Escurece o alto e o pé da parede (oclusão ambiente): dá volume na junção com piso e teto
function tiroEscurecerBordas(g) {
  const gr = g.createLinearGradient(0, 0, 0, TIRO_TEXTURA);

  gr.addColorStop(0, "rgba(0,0,0,0.32)");
  gr.addColorStop(0.12, "rgba(0,0,0,0)");
  gr.addColorStop(0.8, "rgba(0,0,0,0)");
  gr.addColorStop(1, "rgba(0,0,0,0.42)");
  g.fillStyle = gr;
  g.fillRect(0, 0, TIRO_TEXTURA, TIRO_TEXTURA);
}
