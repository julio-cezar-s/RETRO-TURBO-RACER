// js/missoes/parametros.js
// MISSÕES DIÁRIAS (4.3.0): só os números. Todo dia o jogo sorteia 3 missões deste conjunto
// (uma fácil, uma média, uma difícil), sempre as mesmas para o mesmo dia.
//
// Cada missão olha um contador que o jogo já mantém; nada aqui mexe na física, na pontuação
// nem nos power-ups.
//
//   porPartida: true  → vale o melhor valor de UMA partida (pontos, nível, combo)
//   porPartida: false → soma as partidas do dia (desvios, power-ups, quase-colisões, tempo, partidas)
//   rotulo: chave do texto da missão (js/idiomas/textos); {n} = a meta
//   metas: [fácil, média, difícil]
//   escala: divisor só para mostrar o progresso (tempo é guardado em segundos e mostrado em minutos)

const MISSOES = {
  quantidade: 3,

  tipos: {
    pontos:   { rotulo: "missoes.pontos", porPartida: true,  escala: 1,  metas: [1000, 2500, 5000] },
    nivel:    { rotulo: "missoes.nivel", porPartida: true,  escala: 1,  metas: [3, 5, 7] },
    combo:    { rotulo: "missoes.combo", porPartida: true,  escala: 1,  metas: [2, 3, 5] },
    desvios:  { rotulo: "missoes.desvios", porPartida: false, escala: 1,  metas: [25, 60, 120] },
    powerups: { rotulo: "missoes.powerups", porPartida: false, escala: 1,  metas: [2, 5, 9] },
    quase:    { rotulo: "missoes.quase", porPartida: false, escala: 1,  metas: [5, 15, 30] },
    tempo:    { rotulo: "missoes.tempo", porPartida: false, escala: 60, metas: [120, 300, 600] },     // segundos
    partidas: { rotulo: "missoes.partidas", porPartida: false, escala: 1,  metas: [2, 4, 6] },
  },

  // Estrelas ganhas por missão, conforme a dificuldade (fácil, média, difícil)
  estrelas: [1, 2, 3],

  avisoEmQuadros: 260,        // tempo do aviso na tela (~4 s)
  salvarACadaQuadros: 120,    // com a partida rolando, o progresso é gravado a cada ~2 s
};
