/* js/defesa/torres-desenho/cano.js
   Cano de torre projetado na tela.
*/

// Cano: de (x, y) para a direção (dx, dy) já projetada na tela; `lado` desloca o cano para o lado (canos paralelos)
function defesaCanoEmPe(ctx, x, y, ang, comp, largura, cor, recuo, lado = 0) {
  const k = DEFESA_VISTA.inclinacao;
  const dx = Math.cos(ang);
  const dy = Math.sin(ang) * k;
  const px = -Math.sin(ang) * lado;
  const py = Math.cos(ang) * k * lado;
  const x0 = x + px - dx * recuo;
  const y0 = y + py - dy * recuo;

  defesaLinha(ctx, x0, y0, x0 + dx * comp, y0 + dy * comp, largura, cor);

  return { x: x0 + dx * comp, y: y0 + dy * comp };
}
