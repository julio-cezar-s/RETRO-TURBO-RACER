/* js/rua/desenho/robo.js
   CORRE-CORRE: o robô do mal que persegue (visto de frente, logo atrás do jogador). Prepara a pose e chama as partes de
   robo-corpo.js, robo-tronco.js e robo-cabeca.js, de trás para a frente.
*/

// Calcula a pose do robô (posição, passo, balanço, para onde olha, pulso de luz) e a sombra no chão.
function ruaRoboPreparar(ctx, e, P) {
  const j = ruaJogo;
  const R = e.robo;
  const b = ruaPonto(R.x, -R.gap);
  const u = b.p * j.S * 0.62;       // menor que o tamanho real para não tapar o corredor
  const bx = b.x;
  const chao = b.y - b.p * j.S * 0.55;
  const t = e.tempo;
  const passo = Math.sin(R.fase);
  const bob = Math.abs(Math.cos(R.fase)) * u * 0.08;
  const y0 = chao - bob;
  const olhar = Math.max(-1, Math.min(1, ((e.jogador.x - 1) * RUA.larguraPista - R.x) / 2));   // a cabeça gira para o jogador
  const pulso = 0.6 + 0.4 * Math.sin(t * 9);

  ruaSombra(ctx, bx, chao, u * 1.0);

  Object.assign(P, { R, u, bx, t, passo, y0, olhar, pulso });
}

// Desenha o robô inteiro. P guarda as variáveis calculadas na preparação para as partes seguintes.
function ruaDesenharRobo(ctx, e) {
  const P = {};

  ruaRoboPreparar(ctx, e, P);
  ruaRoboFumaca(ctx, e, P);
  ruaRoboPernas(ctx, e, P);
  ruaRoboBracos(ctx, e, P);
  ruaRoboTronco(ctx, e, P);
  ruaRoboNucleo(ctx, e, P);
  ruaRoboCosturas(ctx, e, P);
  ruaRoboPescoco(ctx, e, P);
  ruaRoboCabeca(ctx, e, P);
  ruaRoboChifres(ctx, e, P);
  ruaRoboRosto(ctx, e, P);
}
