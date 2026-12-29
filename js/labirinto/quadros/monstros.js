/* js/labirinto/quadros/monstros.js
   QUADROS NAS PAREDES: pinta um monstro: o fundo, o desenho do monstro e, quando a boca da animação está aberta, o escuro por dentro e a mandíbula.
*/

// Monstro v (0 a 7) -> função que o pinta
const QUADROS_MONSTRO_PINTORES = [qMonstroCarnical, qMonstroDemonio, qMonstroCaveira, qMonstroEspectro, qMonstroAranha, qMonstroLobisomem, qMonstroTentaculos, qMonstroMortoVivo];

// Pinta o monstro v (0 a 7): fundo, desenho e a boca abrindo (animação dos quadros vivos).
function qPintarMonstro(g, v, rnd) {
  const fundos = [[[32, 40, 34], [4, 6, 5]], [[56, 20, 16], [8, 2, 2]], [[34, 36, 44], [5, 5, 9]], [[26, 30, 38], [3, 4, 7]], [[40, 32, 28], [6, 4, 3]], [[42, 32, 22], [7, 5, 3]], [[40, 26, 50], [5, 3, 9]], [[34, 38, 26], [5, 6, 3]]];

  qFundo(g, fundos[v][0], fundos[v][1], rnd);

  QUADROS_MONSTRO_PINTORES[v](g, rnd);
  // boca abrindo: o escuro por dentro aparece e a mandíbula desce
  const boca = [[40, 55, 16], [40, 57, 14], [40, 60, 12], null, null, [40, 58, 12], [40, 54, 12], [40, 60, 10]][v];

  if (boca && qAnim.boca > 0) {
    const [bx, by, bl] = boca;
    const d = qAnim.boca;
    const r2 = qAleatorio(v + 5);

    g.beginPath(); g.ellipse(bx, by + 2 + d * 2.4, bl * 0.42, d * 3.6, 0, 0, Math.PI * 2); g.fillStyle = "rgb(10,0,0)"; g.fill();
    qDentes(g, bx - bl * 0.3, bx + bl * 0.3, by, 6, 4.5, [228, 218, 186], r2);
    qDentes(g, bx - bl * 0.28, bx + bl * 0.28, by + 2 + d * 6, 5, -3.2, [214, 204, 172], r2);
  }
}
