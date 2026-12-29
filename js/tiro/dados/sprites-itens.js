/* js/tiro/dados/sprites-itens.js
   TIRO: desenho dos itens de chão (caixa de munição e kit de vida).
*/

// Caixa de munição amarela (item de chão)
function tiroPintarCaixaDeMunicao(g) {
  g.fillStyle = "#3a3320";
  g.fillRect(14, 30, 36, 24);
  g.fillStyle = "#ffd23f";
  g.fillRect(16, 32, 32, 20);
  g.fillStyle = "#3a3320";

  for (let i = 0; i < 4; i++) g.fillRect(20 + i * 7, 36, 3, 12);

  g.fillStyle = "#ffffff";
  g.fillRect(16, 32, 32, 2);
}

// Kit de vida: caixa branca com cruz vermelha (item de chão)
function tiroPintarKitDeVida(g) {
  g.fillStyle = "#3a1a1a";
  g.fillRect(14, 28, 36, 26);
  g.fillStyle = "#f4f4f4";
  g.fillRect(16, 30, 32, 22);
  g.fillStyle = "#e0245e";
  g.fillRect(29, 33, 6, 16);
  g.fillRect(24, 38, 16, 6);
}
