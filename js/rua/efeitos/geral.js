/* js/rua/efeitos/geral.js
   EFEITOS DO CORRE-CORRE (4.63.0): liga os efeitos ao quadro. Ganchos:
   ruaFxCameraAplicar e ruaFxCena (js/rua/desenho/quadro.js, dentro da cena), ruaFxFinal (antes do HUD),
   ruaFxEvento (ruaSom, js/rua/jogo.js) e ruaFxLimpar (começar, abrir e fechar).
*/

// Passo de tempo real entre dois quadros (limitado, e zerado se o jogo não está rodando).
function ruaFxDt() {
  const agora = (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000;
  const dt = Math.max(0, Math.min(0.05, agora - (ruaFx.instante || agora)));

  ruaFx.instante = agora;
  ruaFx.tempo += dt;
  ruaFx.dt = dt;

  return dt;
}

// Câmera: zoom pela velocidade, inclinação na troca de pista e afundar no pouso (dentro do ctx.save do quadro).
function ruaFxCameraAplicar(ctx, e, dt) {
  if (efeitosDesligados()) return;

  if (ruaFxReduzir()) return;

  const j = e.jogador;
  const alvo = e.estado === "jogando" ? j.pista - j.x : 0;

  ruaFx.rot = ruaFxSuavizar(ruaFx.rot, alvo, dt, 8);

  const c = ruaFxCamera(e.vel, RUA.velocidadeInicial, RUA.velocidadeMaxima, ruaFx.rot, ruaFx.pouso);
  const W = ruaJogo.largura;
  const H = ruaJogo.altura;

  ctx.translate(W / 2, H / 2);
  ctx.rotate(c.rot);
  ctx.scale(c.zoom, c.zoom);
  ctx.translate(-W / 2, -H / 2 + c.dy * H);
}

// Dentro da cena: observa, atualiza e desenha a poeira e as faíscas.
function ruaFxCena(ctx, e) {
  if (efeitosDesligados()) {
    ruaFxLimpar();

    return;
  }

  const dt = ruaFx.dt || 0; // calculado uma vez por quadro em ruaFxDt (quadro.js)

  if (ruaJogo.estado === "jogando" && e.estado === "jogando") {
    ruaFxObservar(e, dt);
    ruaFxAtualizar(dt);
  } else if (ruaJogo.estado === "jogando") {
    ruaFxAtualizar(dt);
  }

  ruaFxDesenharParticulas(ctx, e);
}

// Por cima da cena, antes do HUD: reflexo do sol, graduação de cor e grão.
function ruaFxFinal(ctx, e) {
  if (efeitosDesligados()) return;

  const { largura: w, altura: h } = ruaJogo;

  ruaFxDesenharSol(ctx, ruaFxForcaDoSol(ruaCeu.sol, ruaCeu.noite, ruaCeu.chuva, ruaCeu.neve));
  ruaFxDesenharGradacao(ctx, w, h, ruaFxGradacao(ruaCeu.noite, ruaCeu.chuva, ruaCeu.neve));
  ruaFxDesenharGrao(ctx, w, h);
}

// Zera tudo (partida nova, abrir, fechar).
function ruaFxLimpar() {
  ruaFx.poeira.length = 0;
  ruaFx.faiscas.length = 0;
  ruaFx.pouso = 0;
  ruaFx.rot = 0;
  ruaFx.instante = 0;
  ruaFx.noChaoAnt = true;
  ruaFx.passoAnt = 0;
}
