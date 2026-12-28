/* js/labirinto/jogo/sons.js
   LABIRINTO SOMBRIO: sons sintetizados (sem arquivos de áudio), que respeitam a opção de som do jogo.
*/

// ----- Sons (sintetizados; respeitam a opção de som do jogo) -----

// Roda um som sintetizado só se o som do jogo estiver ligado e o áudio disponível.
function labSom(fazer) {
  try {
    fazer();
  } catch (erro) {
    // o som é um extra: nunca derruba o jogo
  }
}

// Passo do jogador (mais rápido e forte quando corre).
function labSomPasso(correndo) {
  labSom(() => sonRuido({ dur: 0.07, volume: correndo ? 0.075 : 0.045, freq: correndo ? 320 : 240, freqFim: 120, q: 0.9 }));
}

// Batida numa parede ou móvel; a força muda o volume.
function labSomBatida(forca) {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labBatida", { volume: 0.35 + forca * 0.65 })) return;
    sonTom({ freq: 60, freqFim: 38, dur: 0.14, volume: 0.1 + forca * 0.18, tipo: "sine" });
    sonTom({ atraso: 0.17, freq: 54, freqFim: 36, dur: 0.16, volume: 0.07 + forca * 0.14, tipo: "sine" });
  });
}

// Som de pegar uma chave.
function labSomChave() {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labChave", { volume: 0.8 })) return;
    sonSino(880, 0, 0.7, 0.12);
    sonSino(1318, 0.09, 0.7, 0.09);
  });
}

// Som de pegar uma pilha.
function labSomPilha() {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labPilha", { volume: 0.7 })) return;
    sonTom({ freq: 420, freqFim: 760, dur: 0.12, volume: 0.1, tipo: "square" });
  });
}

// Clique de ligar e desligar a lanterna.
function labSomLanterna() {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labLanterna", { volume: 0.5 })) return;
    sonTom({ freq: 900, freqFim: 560, dur: 0.035, volume: 0.06, tipo: "square" });
  });
}

// Rosnado grave da criatura.
function labSomRosnado() {
  labSom(() => sonVoz({ freq: 72, freqFim: 44, dur: 1, volume: 0.22, f1: 300, f2: 720, eco: 0.3 }));
}

// Som da porta de saída trancada.
function labSomPortaTrancada() {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labPortaTrancada", { volume: 0.7 })) return;
    sonTom({ freq: 150, freqFim: 90, dur: 0.12, volume: 0.12, tipo: "square" });
  });
}

// Som ambiente baixo e arrepiante.
function labSomAmbiente() {
  labSom(() => {
    if (Math.random() < 0.3 && typeof tocarAmostra === "function" && tocarAmostra("labGoteira", { volume: 0.25 })) return;

    if (Math.random() < 0.5) sonRuido({ dur: 0.5, volume: 0.03, freq: 500, freqFim: 140, q: 2, eco: 0.5 });
    else sonVoz({ freq: 90, freqFim: 70, dur: 1.2, volume: 0.05, f1: 260, f2: 520, eco: 0.5 });
  });
}

// Som do susto quando a criatura te pega.
function labSomSusto() {
  labSom(() => {
    if (!(typeof tocarAmostra === "function" && tocarAmostra("labSusto", { volume: 1 }))) sonExplosao({ peso: 1.3 });
    sonVoz({ freq: 210, freqFim: 55, dur: 0.8, volume: 0.32, f1: 900, f2: 1800, eco: 0.2 });
  });
}

// Som de entrar ou sair de um esconderijo.
function labSomEsconder(entrando) {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra(entrando ? "labEsconder" : "labSair", { volume: 0.7 })) return;
    sonTom({ freq: entrando ? 110 : 140, freqFim: entrando ? 70 : 90, dur: 0.14, volume: 0.14, tipo: "square" });
  });
}

// Som de lançar uma isca.
function labSomLancamento() {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labLancar", { volume: 0.5 })) return;
    sonRuido({ dur: 0.15, volume: 0.12, tipo: "bandpass", freq: 1800, freqFim: 700, q: 1.5 });
  });
}

// O objeto bate no chão: mais baixo quanto mais longe do jogador
function labSomIsca(distancia) {
  labSom(() => {
    const v = Math.max(0.2, 1 / (1 + distancia * 0.12));

    if (typeof tocarAmostra === "function" && tocarAmostra("labIsca", { volume: v })) return;
    sonTom({ freq: 900, freqFim: 500, dur: 0.2, volume: 0.15 * v, tipo: "triangle" });
    sonRuido({ dur: 0.2, volume: 0.2 * v, tipo: "highpass", freq: 2500 });
  });
}

// Som de subir ou descer num pulo.
function labSomPulo(subindo) {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra(subindo ? "labPulo" : "labPouso", { volume: subindo ? 0.35 : 0.5 })) return;
    sonTom({ freq: subindo ? 260 : 120, freqFim: subindo ? 420 : 70, dur: 0.09, volume: 0.07, tipo: "triangle" });
  });
}

// Som de vitória ao escapar.
function labSomVitoria() {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labVitoria", { volume: 0.8 })) return;
    [523, 659, 784, 1046].forEach((f, i) => sonSino(f, i * 0.14, 0.9, 0.1));
  });
}
