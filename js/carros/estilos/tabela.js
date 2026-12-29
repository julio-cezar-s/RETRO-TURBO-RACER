/* js/carros/estilos/tabela.js
   ESTILOS DE CARRO: a tabela que liga cada estilo à sua função de desenho, às lanternas e aos escapes.
   Carrega depois dos desenhos (a tabela guarda as funções).
*/

//   luzes:   posições (fração da largura) onde as lanternas brilham, e luzY (fração da altura)
//   escapes: onde saem as chamas do turbo (fração da caixa)
// O estilo "esportivo" (Rubro) não está aqui: usa as funções originais de player-carroceria.js.

const ESTILOS_DE_CARRO = {
  classico: {
    desenhar: desenharCarroClassico,
    luzes: [0.14, 0.86], luzY: 0.605, brilho: 0.9,
    escapes: [[0.30, 0.90], [0.70, 0.90]],
  },
  cunha: {
    desenhar: desenharCarroEmCunha,
    luzes: [0.22, 0.78], luzY: 0.615, brilho: 1,
    escapes: [[0.435, 0.90], [0.565, 0.90]],
  },
  muscular: {
    desenhar: desenharCarroMuscular,
    luzes: [0.15, 0.275, 0.725, 0.85], luzY: 0.63, brilho: 0.72,
    escapes: [[0.235, 0.91], [0.765, 0.91]],
  },
  hiper: {
    desenhar: desenharCarroHiper,
    luzes: [0.2, 0.5, 0.8], luzY: 0.57, brilho: 0.8,
    escapes: [[0.39, 0.90], [0.61, 0.90]],
  },
  furtivo: {
    desenhar: desenharCarroFurtivo,
    luzes: [0.25, 0.75], luzY: 0.60, brilho: 1,
    escapes: [[0.47, 0.90], [0.53, 0.90]],
  },
};

// O estilo do carro, ou null para o desenho original (Rubro)
function estiloDoCarro(carro) {
  return (carro && ESTILOS_DE_CARRO[carro.estilo]) || null;
}
