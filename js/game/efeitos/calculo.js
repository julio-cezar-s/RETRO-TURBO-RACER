/* js/game/efeitos/calculo.js
   EFEITOS DA CORRIDA (4.64.0): contas puras (sem desenhar), por isso fáceis de testar. O desenho está em particulas.js e
   acabamento.js; geral.js liga tudo ao loop de js/game/loop.js.
*/

// ----- Ajustes -----

const CORRIDA_FX = {
  zoomBase: 0.03, // sempre ampliado um pouco: esconde as bordas quando a câmera inclina ou treme
  zoomDaVelocidade: 0.03, // zoom extra na velocidade máxima
  zoomDoTurbo: 0.03, // zoom extra com o turbo ligado
  inclinacao: 0.011, // radianos (~0,6°) ao esterçar
  vibracao: 0.9, // px de trepidação da estrada na velocidade máxima
  poeiraPorSegundo: 26, // nuvens por segundo na velocidade máxima
  alfaDoGrao: 0.045,
  reduzido: 0.25, // com "reduzir movimento" sobra 25% da poeira e a câmera fica parada
};

// ----- Funções -----

// Quantas partículas valem a pena com "reduzir movimento".
function corridaFxQuantidade(pedido, reduzido) {
  return Math.max(0, Math.round(pedido * (reduzido ? CORRIDA_FX.reduzido : 1)));
}

// Aproxima um valor do alvo de forma suave (dt em quadros de 1/60 s; independe da taxa de quadros).
function corridaFxSuavizar(atual, alvo, dt, taxa) {
  return atual + (alvo - atual) * Math.min(1, Math.max(0, dt * taxa));
}

// Posição da câmera: zoom (velocidade + turbo), inclinação para o lado do volante e trepidação da estrada.
// rapidez e turbo vão de 0 a 1; steer de -1 a 1; t é o tempo em segundos.
function corridaFxCamera(rapidez, turbo, steer, t) {
  const r = Math.max(0, Math.min(1, Number(rapidez) || 0));
  const tb = Math.max(0, Math.min(1, Number(turbo) || 0));
  const s = Math.max(-1, Math.min(1, Number(steer) || 0));
  const v = CORRIDA_FX.vibracao * r * r;

  return {
    zoom: 1 + CORRIDA_FX.zoomBase + CORRIDA_FX.zoomDaVelocidade * r + CORRIDA_FX.zoomDoTurbo * tb,
    rot: s * CORRIDA_FX.inclinacao * (0.4 + 0.6 * r),
    dx: v * 0.5 * Math.sin(t * 53 + 0.3),
    dy: v * Math.sin(t * 71 + 1.1),
  };
}

// Quantas nuvens de poeira nascem neste intervalo (dt em segundos); cresce com o quadrado da velocidade.
function corridaFxPoeiraNoIntervalo(rapidez, dt, sobra) {
  const r = Math.max(0, Math.min(1, Number(rapidez) || 0));
  const total = (sobra || 0) + CORRIDA_FX.poeiraPorSegundo * r * r * Math.max(0, dt);
  const n = Math.floor(total);

  return { n, sobra: total - n };
}

// Uma nuvem de poeira saindo de um pneu traseiro. lado: -1 esquerdo, +1 direito; steer joga a poeira para fora da curva.
function corridaFxNuvem(lado, steer, rapidez, sorte) {
  return {
    dx: lado * (0.4 + sorte() * 0.8),
    vx: lado * (0.25 + sorte() * 0.5) + (Number(steer) || 0) * -0.35,
    vy: 0.5 + sorte() * 0.6 + rapidez * 0.6,
    vida: 16 + sorte() * 12,
    tamanho: 1.8 + sorte() * 1.8,
  };
}

// Posições dos "fantasmas" de lente entre o sol e o centro da tela. Cada um: { x, y, raio (0-1 da altura), alfa, cor }.
function corridaFxFantasmas(sol, centro, altura) {
  const base = [{ t: 0.4, r: 0.05, a: 0.14, c: "255,200,120" }, { t: 0.75, r: 0.08, a: 0.09, c: "140,200,255" }, { t: 1.2, r: 0.12, a: 0.06, c: "255,160,200" }];

  return base.map((f) => ({ x: sol.x + (centro.x - sol.x) * f.t, y: sol.y + (centro.y - sol.y) * f.t, raio: f.r * altura, alfa: f.a, cor: f.c }));
}

// Quão visível está o sol (0 a 1): some quando sai da tela pelos lados ou por cima.
function corridaFxVisibilidadeDoSol(sol, largura, altura) {
  const fx = Math.max(0, Math.min(1, Math.min(sol.x, largura - sol.x) / (largura * 0.15)));
  const fy = Math.max(0, Math.min(1, (sol.y + altura * 0.1) / (altura * 0.15)));

  return fx * fy;
}

// Graduação de cor por cima da cena: quente no normal, fria no turbo. Só números (o desenho monta a cor).
function corridaFxGradacao(turbo) {
  const t = Math.max(0, Math.min(1, Number(turbo) || 0));

  return { quente: Number((0.06 * (1 - t)).toFixed(3)), frio: Number((0.07 * t).toFixed(3)) };
}
