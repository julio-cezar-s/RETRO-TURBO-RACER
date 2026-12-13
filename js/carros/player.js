// =====================================================
// RETRO TURBO RACER
// Carro do jogador — posição projetada e desenho final (carros em carros/catalogo.js)
// =====================================================

// Caixa visual do carro, derivada da MESMA perspectiva da pista.
// A largura é uma fração da faixa (PLAYER_WORLD_WIDTH), então o carro
// tem sempre proporção coerente com o asfalto.
function obterCaixaDoJogador() {
  const s = projScale(PLAYER_Z);

  const w = projLen(PLAYER_WORLD_WIDTH, s);
  const h = w * 0.955;
  const cx = projX(player.worldX, s);

  return {
    x: cx - w / 2,
    y: PLAYER_GROUND_Y - h * 0.9,   // pneus tocam o asfalto em PLAYER_GROUND_Y
    w,
    h,
    cx,
  };
}

// Mantém player.x/y em sincronia com a posição projetada
function atualizarPosicaoDoJogador() {
  const caixa = obterCaixaDoJogador();

  player.x = caixa.cx - player.width / 2;
  player.y = caixa.y + caixa.h - player.height;
}

function drawPlayer() {
  const { x, y, w, h, cx } = obterCaixaDoJogador();

  const carro = carroComAparencia(carroAtual());
  const brilho = carro.paleta.lanterna.brilho;

  const vibracao = Math.sin(performance.now() / 26) * 0.35 * gameState.speedEffect;
  const turbo = gameState.isTurboActive;

  // Reflexo das lanternas e sombra no asfalto (sob o carro)
  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  const refl = ctx.createRadialGradient(cx, y + h * 1.02, 0, cx, y + h * 1.02, w * 0.62);
  refl.addColorStop(0, turbo ? "rgba(0,220,255,0.30)" : `rgba(${brilho},0.24)`);
  refl.addColorStop(1, `rgba(${brilho},0)`);
  ctx.fillStyle = refl;
  ctx.beginPath();
  ctx.ellipse(cx, y + h * 1.02, w * 0.62, h * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Neon da oficina (4.5.0): luz colorida embaixo do carro
  desenharNeonDoCarro(ctx, x, y, w, h, carro.neon, turbo);

  ctx.save();

  // Inclinação ao esterçar (rolagem) em torno do ponto de contato
  ctx.translate(cx, y + h * 0.9 + vibracao);
  ctx.rotate(player.steer * 0.05);
  ctx.translate(-cx, -(y + h * 0.9));

  // Óleo (4.7.0): o carro fica de lado na derrapagem e dá uma volta quando roda
  if (player.guinada) {
    ctx.translate(cx, y + h * 0.58);
    ctx.rotate(player.guinada);
    ctx.translate(-cx, -(y + h * 0.58));
  }

  // Curva (4.14.0): o carro gira um pouco e mostra a lateral do lado para onde vira
  const giro = player.visaoLateral || 0;

  if (Math.abs(giro) > 0.01) {
    const cosseno = Math.cos(giro);
    const centro = x + w / 2;

    desenharLateralDoCarro(ctx, x, y, w, h, carro, giro);

    // A traseira fica mais estreita (vista em ângulo), alinhada ao centro
    ctx.translate(centro, 0);
    ctx.scale(cosseno, 1);
    ctx.translate(-centro, 0);
  }

  desenharCarroCompleto(ctx, x, y, w, h, carro, turbo);

  ctx.restore();
}

// Desenha um carro inteiro (visto de trás) numa caixa x, y, w, h de qualquer canvas.
// Usado pelo jogo (drawPlayer) e pela prévia da tela de escolha de carro.
function desenharCarroCompleto(c, x, y, w, h, carro, turbo) {
  const l = carro.paleta.lanterna;

  // 1. Sombra, rodas e base inferior
  drawPlayerBase(c, x, y, w, h, carro);

  // 2. Carroceria, para-choque, difusor e acabamentos: cada estilo tem a sua (carros/estilos.js);
  //    sem estilo próprio (Rubro) vale o desenho original
  const estilo = estiloDoCarro(carro);

  if (estilo) {
    estilo.desenhar(c, x, y, w, h, carro, turbo);
  } else {
    drawPlayerBody(c, x, y, w, h, carro);
    drawPlayerRearDetails(c, x, y, w, h, carro);
  }

  // 4. Luzes: as lanternas brilham (mais forte no turbo)
  c.save();
  c.globalCompositeOperation = "lighter";

  const pontosDeLuz = estilo ? estilo.luzes : carro.lanternas === "redonda" ? [0.15, 0.275, 0.725, 0.85] : [0.24, 0.76];
  const reduzir = estilo ? estilo.brilho : pontosDeLuz.length > 2 ? 0.72 : 1;
  const luzY = estilo ? estilo.luzY : 0.672;

  pontosDeLuz.forEach((fx) => {
    const lx = x + w * fx;
    const ly = y + h * luzY;
    const raio = w * (turbo ? 0.34 : 0.26) * reduzir;

    const g = c.createRadialGradient(lx, ly, 0, lx, ly, raio);
    g.addColorStop(0, turbo ? `rgba(${l.brilhoTurbo},0.75)` : `rgba(${l.brilho},0.55)`);
    g.addColorStop(1, `rgba(${l.brilho},0)`);
    c.fillStyle = g;
    const meia = w * 0.36 * reduzir;
    c.fillRect(lx - meia, ly - meia, meia * 2, meia * 2);
  });

  c.restore();
}

// Posição (em pixels lógicos) das saídas de escape, para as chamas do turbo
function obterEscapesDoJogador() {
  const { x, y, w, h } = obterCaixaDoJogador();
  const estilo = estiloDoCarro(carroAtual());
  const pontos = estilo ? estilo.escapes : [[0.19, 0.93], [0.81, 0.93]];

  return pontos.map(([fx, fy]) => ({ x: x + w * fx, y: y + h * fy }));
}
