/* js/rua/desenho/corredor.js
   CORRE-CORRE: o corredor completo. Chama, de trás para a frente, as partes desenhadas em corredor-pose.js,
   corredor-pernas-tronco.js, corredor-mochila-bracos.js e corredor-cabeca.js.
*/

// Desenha o corredor (visto de costas, com esqueleto: coxa, joelho, canela, ombro, cotovelo). P guarda as variáveis
// calculadas em cada parte para as partes seguintes.
function ruaDesenharCorredor(ctx, e) {
  const P = {};

  ruaCorredorPreparar(ctx, e, P);
  ruaCorredorTransformar(ctx, e, P);
  ruaCorredorPernas(ctx, e, P);
  ruaCorredorTronco(ctx, e, P);
  ruaCorredorMochila(ctx, e, P);
  ruaCorredorCapuz(ctx, e, P);
  ruaCorredorBracos(ctx, e, P);
  ruaCorredorCabeca(ctx, e, P);
  ruaCorredorEfeitos(ctx, e, P);
}
