/* js/sistemas/derrapagem.js
   Derrapagem ao passar numa mancha de óleo: por um instante o carro
   perde boa parte do controle, fica de lado (guinada) e é puxado para um dos lados.
   Duas manchas seguidas (a segunda dentro da janela de tempo da primeira) e o carro RODA:
   dá uma volta completa, com controle quase nulo e perdendo velocidade (4.7.0).
*/

const DERRAPAGEM = {
  duracao: 70,         // quadros
  empurrao: 0.011,     // deslocamento lateral por quadro (unidades de mundo)
  controle: 0.4,       // fração do controle que sobra durante a derrapagem
  angulo: 0.62,        // quanto o carro fica de lado na derrapagem (radianos, ~35°)
  janelaSeguida: 300,  // quadros: óleo de novo dentro desse tempo = o carro roda
  giroDuracao: 105,    // quadros que dura o giro completo
  giroControle: 0.12,  // controle que sobra enquanto roda
  giroEmpurrao: 0.017, // empurrão lateral durante o giro
  giroVelocidade: 0.82, // a velocidade base cai a 82% ao começar a rodar
};

function iniciarDerrapagem() {
  if (typeof quebrarSequencia === "function") quebrarSequencia();
  if (typeof penalizarCombo === "function") penalizarCombo("derrapagem");

  // Pneus melhores (oficina, 4.5.0) seguram mais: a derrapagem dura menos
  const aderencia = typeof efeitoDeUpgrade === "function" ? efeitoDeUpgrade("aderencia") : 1;

  // Segunda mancha seguida: o carro roda de vez
  const roda = player.oleoRecente > 0;

  player.rodando = roda;
  player.derrapagemTotal = (roda ? DERRAPAGEM.giroDuracao : DERRAPAGEM.duracao) * aderencia;
  player.derrapagem = player.derrapagemTotal;
  player.oleoRecente = DERRAPAGEM.janelaSeguida;

  if (roda && typeof gameState !== "undefined") {
    gameState.baseSpeed = Math.max(gameState.baseSpeed * DERRAPAGEM.giroVelocidade, 3);
  }

  // Escorrega para o lado em que há mais espaço (ou sorteia no centro)
  player.derrapagemDir = player.worldX > 0.4 ? -1
    : player.worldX < -0.4 ? 1
      : (Math.random() < 0.5 ? -1 : 1);

  // Sem som de freada na poça de óleo (3.9.0): a derrapagem é só visual
}

// Chamado a cada quadro. Devolve o fator de controle do jogador (0 a 1).
function atualizarDerrapagem(dt) {
  if (player.oleoRecente > 0) player.oleoRecente -= dt;

  if (player.derrapagem <= 0) {
    player.guinada = 0;
    player.rodando = false;
    return 1;
  }

  player.derrapagem -= dt;

  const total = player.derrapagemTotal || DERRAPAGEM.duracao;
  const t = Math.max(0, player.derrapagem / total);   // 1 no começo, 0 no fim
  const p = 1 - t;                                    // progresso, 0 a 1

  if (player.rodando) {
    // Roda uma volta inteira (começa e termina devagar), sem controle
    const suave = p * p * (3 - 2 * p);

    player.guinada = player.derrapagemDir * Math.PI * 2 * suave;
    player.worldX += player.derrapagemDir * DERRAPAGEM.giroEmpurrao * (0.35 + 0.65 * t) * dt;
    player.steer = 0;

    emitirFumacaDeDerrapagem();
    emitirFumacaDeDerrapagem();

    if (player.derrapagem <= 0) player.guinada = 0;

    return DERRAPAGEM.giroControle + (1 - DERRAPAGEM.giroControle) * p * p;
  }

  // Empurrão forte no começo, desvanece até o fim
  player.worldX += player.derrapagemDir * DERRAPAGEM.empurrao * t * dt;

  // Fica de lado rápido, balança e volta a endireitar no fim
  const entrada = Math.min(1, p * 6);

  player.guinada = player.derrapagemDir * DERRAPAGEM.angulo * entrada * Math.sqrt(t) *
    (0.85 + 0.15 * Math.sin(player.derrapagem * 0.5));

  if (player.derrapagem <= 0) player.guinada = 0;

  // Carro "rabeia": inclinação exagerada oscilando
  player.steer = player.derrapagemDir * Math.sin(player.derrapagem * 0.35) * 1.5 * t;

  emitirFumacaDeDerrapagem();

  return DERRAPAGEM.controle + (1 - DERRAPAGEM.controle) * (1 - t);
}

function emitirFumacaDeDerrapagem() {
  const caixa = obterCaixaDoJogador();

  [0.2, 0.8].forEach((lado) => {
    const vida = 22 + Math.random() * 10;

    criarParticula({
      x: caixa.x + caixa.w * lado,
      y: caixa.y + caixa.h * 0.9,
      vx: (Math.random() - 0.5) * 0.8,
      vy: -0.15 - Math.random() * 0.3,
      vida, vidaMax: vida,
      tamanho: 2.5,
      cresce: 0.28,
      cor: "#cfd2d8",
      tipo: "fumaca",
    });
  });
}
