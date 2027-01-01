/* js/game/efeitos/geral.js
   EFEITOS DA CORRIDA (4.64.0): liga os efeitos ao loop. Ganchos em js/game/loop.js:
   corridaFxPasso (em simular e atualizarBatida), corridaFxCameraAplicar (início do mundo em renderizar),
   corridaFxFinal (depois da atmosfera, antes do HUD) e corridaFxLimpar (js/game/reset.js).
*/

// Câmera: zoom pela velocidade e pelo turbo, inclinação ao esterçar e trepidação da estrada (dentro de ctx.save do mundo).
function corridaFxCameraAplicar() {
  if (efeitosDesligados()) return;

  if (corridaFxReduzir()) return;

  const c = corridaFxCamera(corridaFx.rapidez, corridaFx.zoomTurbo, corridaFx.steer, corridaFx.tempo);
  const W = VISTA.largura;
  const H = GAME_HEIGHT;

  ctx.translate(W / 2 + c.dx, H / 2 + c.dy);
  ctx.rotate(c.rot);
  ctx.scale(c.zoom, c.zoom);
  ctx.translate(-W / 2, -H / 2);
}

// Por cima da cena: lente do sol, cor e grão.
function corridaFxFinal() {
  if (efeitosDesligados()) return;

  corridaFxDesenharLente();
  corridaFxDesenharAcabamento();
}

// Zera o estado (partida nova).
function corridaFxLimpar() {
  corridaFx.zoomTurbo = 0;
  corridaFx.rapidez = 0;
  corridaFx.steer = 0;
  corridaFx.sobra = 0;
}
