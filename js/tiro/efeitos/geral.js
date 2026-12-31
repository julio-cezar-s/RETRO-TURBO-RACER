/* js/tiro/efeitos/geral.js
   EFEITOS DO TIRO (4.60.0): o maestro. tiroEfeitosAtras (chamado em jogo/hud.js depois do 3D e antes da arma) atualiza tudo,
   detecta o disparo, desenha luz, poeira e fumaça e aplica a câmera e o filtro de cor. tiroEfeitosFrente desenha o que
   fica na frente da arma: fagulhas, cartuchos e granulado.
*/

const tiroFx = { poeira: [], fumaca: [], fagulhas: [], cartuchos: [], angAnt: null, instante: 0, giro: 0, clarao: 0, reduzir: null };

// O aparelho pediu para reduzir movimento? (lido uma vez)
function tiroFxReduzir() {
  if (tiroFx.reduzir === null) {
    try {
      tiroFx.reduzir = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (erro) {
      tiroFx.reduzir = false;
    }
  }

  return tiroFx.reduzir;
}

// Zera a memória e tira a câmera/filtro do lugar (ao sair ou reiniciar a partida).
function tiroEfeitosLimpar() {
  tiroFx.angAnt = null;
  tiroFx.giro = 0;
  tiroFx.clarao = 0;
  tiroFx.fumaca.length = 0;
  tiroFx.fagulhas.length = 0;
  tiroFx.cartuchos.length = 0;
  tiroFx.poeira.length = 0;
  tiroCameraAplicar([document.getElementById("tiroCanvas")], null);

  const c = document.getElementById("tiroCanvas");

  if (c && c.style) c.style.filter = "";
  tiroFiltroAplicar(null, 100, 0);
}

// Parte de trás: atualiza e desenha luz, poeira e fumaça; aplica câmera e cor.
function tiroEfeitosAtras(ctx, cw, ch, jogo) {
  const agora = (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000;
  const dt = Math.max(0.001, Math.min(0.05, agora - (tiroFx.instante || agora - 0.016)));
  const u = Math.max(0.85, Math.min(1.25, Math.min(cw, ch) / 440));

  tiroFx.instante = agora;

  // giro (rad/s), suavizado
  let dAng = 0;

  if (tiroFx.angAnt !== null) {
    dAng = Math.atan2(Math.sin(jogo.ang - tiroFx.angAnt), Math.cos(jogo.ang - tiroFx.angAnt));
    if (Math.abs(dAng) > 1) dAng = 0;
  }

  tiroFx.angAnt = jogo.ang;
  tiroFx.giro += (dAng / dt - tiroFx.giro) * Math.min(1, dt * 8);

  // disparo = o clarão subiu de um quadro para o outro
  const arma = tiroArmaAtual(jogo);

  if (jogo.clarao > tiroFx.clarao + 0.01) tiroFxDisparo(tiroFx, cw, ch, u, arma.id);

  tiroFx.clarao = jogo.clarao;

  tiroPoeiraPreparar(tiroFx.poeira, Math.round(TIRO_FX.poeira * Math.min(1, (jogo.qualidade || 1) + 0.15)));
  tiroPoeiraPasso(tiroFx.poeira, dt, dAng, Math.min(1, jogo.andando || 0));
  tiroFxPasso(tiroFx, dt);

  const luz = Math.min(1, jogo.clarao / 0.07 * 0.6 + (jogo.brilho || 0));

  tiroLuzPoeira(ctx, cw, ch, tiroFx.poeira, luz, u);
  tiroLuzFumaca(ctx, tiroFx.fumaca, luz);
  tiroLuzDoCano(ctx, cw, ch, jogo.clarao, arma.id === "plasma");

  // câmera e cor no canvas 3D
  const imagem = document.getElementById("tiroCanvas");
  const pose = tiroCameraPose({ tempo: agora, recuo: jogo.recuo || 0, passo: jogo.passo, andando: Math.min(1, jogo.andando || 0), giro: tiroFx.giro, dano: jogo.piscaDeDano || 0, vida: jogo.vida, reduzir: tiroFxReduzir() });

  tiroCameraAplicar([imagem], pose);
  tiroFiltroAplicar(imagem, jogo.vida, jogo.piscaDeDano || 0);
}

// Parte da frente: fagulhas, cartuchos e granulado.
function tiroEfeitosFrente(ctx, cw, ch) {
  const u = Math.max(0.85, Math.min(1.25, Math.min(cw, ch) / 440));

  tiroLuzCartuchos(ctx, tiroFx.cartuchos, u);
  tiroLuzFagulhas(ctx, tiroFx.fagulhas, u);
  tiroGranuladoDesenhar(ctx, cw, ch);
}
