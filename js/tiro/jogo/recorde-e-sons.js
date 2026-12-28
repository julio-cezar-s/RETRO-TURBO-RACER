/* js/tiro/jogo/recorde-e-sons.js
   JOGO DE TIRO: o recorde de pontos (guardado no aparelho, tolerante a falhas) e os sons sintetizados (sem arquivos de áudio),
   que respeitam a opção de som do jogo.
*/

// ----- Recorde (guardado no aparelho, tolerante a falhas) -----

// Lê o recorde de pontos do tiro guardado no aparelho (0 se não houver).
function tiroLerRecorde() {
  try {
    const n = Number(localStorage.getItem(TIRO.chaveDoRecorde));

    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch (erro) {
    return 0;
  }
}

// Grava os pontos como recorde se forem maiores que o anterior; devolve se bateu o recorde.
function tiroSalvarRecorde(pontos) {
  try {
    localStorage.setItem(TIRO.chaveDoRecorde, String(Math.floor(pontos)));
  } catch (erro) {
    // sem armazenamento: o recorde vale só nesta sessão
  }
}

// ----- Sons (sintetizados; respeitam a opção de som do jogo) -----

// Cada arma tem seu estampido (estalo + corpo + batida grave + eco de sala); veja sonTiro em js/audio/sintetizador.js
function tiroSomDeTiro(id = "pistola") {
  if (id === "escopeta") {
    sonTiro({ peso: 1.7, corpo: 0.32, agudo: 2200, eco: 0.4 });
    // bombeada: dois cliques metálicos e uma batidinha de madeira
    sonRuido({ atraso: 0.45, dur: 0.05, volume: 0.35, tipo: "bandpass", freq: 2600, q: 4 });
    sonTom({ atraso: 0.46, freq: 180, freqFim: 110, dur: 0.07, volume: 0.18 });
    sonRuido({ atraso: 0.6, dur: 0.06, volume: 0.4, tipo: "bandpass", freq: 2000, q: 4 });
    sonTom({ atraso: 0.61, freq: 220, freqFim: 130, dur: 0.08, volume: 0.2 });
  } else if (id === "submetralhadora") {
    sonTiro({ peso: 0.6, corpo: 0.09, agudo: 3800, eco: 0.12 });
  } else if (id === "plasma") {
    // arma de energia: estalo de ar, "wuum" que sobe e se espalha
    sonRuido({ dur: 0.3, volume: 0.35, tipo: "bandpass", freq: 3500, freqFim: 350, q: 1.2, eco: 0.35 });
    sonTom({ freq: 520, freqFim: 90, dur: 0.32, volume: 0.22, filtro: 1500, eco: 0.3 });
    sonTom({ freq: 70, freqFim: 45, dur: 0.4, volume: 0.35 });
  } else {
    sonTiro({ peso: 1, corpo: 0.2, agudo: 3000, eco: 0.3 });
  }
}

// Som curto de troca de arma.
function tiroSomDeTroca() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroTroca", { volume: 0.7 })) return;
  sonRuido({ dur: 0.07, volume: 0.25, tipo: "bandpass", freq: 1800, q: 1.5 });
  sonRuido({ atraso: 0.08, dur: 0.04, volume: 0.3, tipo: "bandpass", freq: 2800, q: 4 });
  sonTom({ atraso: 0.08, freq: 200, freqFim: 130, dur: 0.06, volume: 0.15 });
}

// Tiro de inimigo: mais baixo e abafado quanto mais longe ele está
function tiroSomDeTiroInimigo(distancia = 4) {
  const f = 1 / (1 + distancia * 0.35);

  sonRuido({ dur: 0.04, volume: 0.35 * f, tipo: "highpass", freq: 3500 - Math.min(2500, distancia * 250), ataque: 0.001 });
  sonRuido({ dur: 0.22, volume: 0.35 * f, tipo: "bandpass", freq: 1500 - Math.min(900, distancia * 80), freqFim: 500, q: 0.7, eco: 0.3 + Math.min(0.4, distancia * 0.04) });
  sonTom({ freq: 140, freqFim: 50, dur: 0.12, volume: 0.28 * f });
}

// Som de quando o jogador leva dano.
function tiroSomDeDano() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroDano", { volume: 0.9 })) {
    sonVoz({ atraso: 0.02, freq: 150, freqFim: 105, dur: 0.22, volume: 0.17, f1: 600, f2: 1100 });
    return;
  }

  sonTom({ freq: 85, freqFim: 38, dur: 0.3, volume: 0.5 });
  sonRuido({ dur: 0.18, volume: 0.3, tipo: "lowpass", freq: 600, freqFim: 200 });
  sonVoz({ atraso: 0.02, freq: 150, freqFim: 105, dur: 0.22, volume: 0.17, f1: 600, f2: 1100 });
}

// Acerto no inimigo: um "tec" seco, como o impacto de uma bala
function tiroSomDeAcerto() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroAcerto", { volume: 0.7, taxa: 0.95 + Math.random() * 0.15 })) return;
  sonRuido({ dur: 0.05, volume: 0.3, tipo: "bandpass", freq: 2200, q: 2 });
  sonTom({ freq: 1300, freqFim: 900, dur: 0.05, volume: 0.07 });
}

// Inimigo derrubado: gemido curto, corpo caindo e equipamento batendo no chão
function tiroSomDeMorte(tipo) {
  const agudo = tipo === "drone" ? 1.0 : 0.88;

  sonVoz({ freq: 170 * agudo, freqFim: 80 * agudo, dur: 0.38, volume: 0.2, f1: 650, f2: 1200 });
  sonRuido({ atraso: 0.22, dur: 0.2, volume: 0.45, tipo: "lowpass", freq: 700, freqFim: 150 });
  sonTom({ atraso: 0.22, freq: 80, freqFim: 40, dur: 0.22, volume: 0.4 });
  sonRuido({ atraso: 0.3, dur: 0.12, volume: 0.15, tipo: "bandpass", freq: 3000, q: 2 });
}

// Som do golpe dos inimigos de perto.
function tiroSomDeGolpe() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroGolpe", { volume: 0.9 })) return;
  sonRuido({ dur: 0.07, volume: 0.35, tipo: "bandpass", freq: 700, q: 1 });
  sonTom({ freq: 110, freqFim: 55, dur: 0.14, volume: 0.4 });
}

// Som ao pegar um item.
function tiroSomDeItem() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroItem", { volume: 0.7 })) return;
  sonSino(880, 0, 0.5, 0.09);
  sonSino(1318, 0.09, 0.6, 0.08);
}

// Recarga em três tempos: solta o pente, encaixa outro, puxa o ferrolho
function tiroSomDeRecarga() {
  const total = tiroArmaAtual().recarga || 1;

  if (typeof tocarAmostra === "function" && tocarAmostra("tiroRecargaA", { volume: 0.7 })) {
    tocarAmostra("tiroRecargaB", { volume: 0.7, atraso: total * 0.6 });
    return;
  }

  sonRuido({ dur: 0.05, volume: 0.35, tipo: "bandpass", freq: 2400, q: 3 });
  sonTom({ freq: 160, freqFim: 100, dur: 0.07, volume: 0.15 });
  sonRuido({ atraso: total * 0.45, dur: 0.06, volume: 0.4, tipo: "bandpass", freq: 1800, q: 3 });
  sonTom({ atraso: total * 0.45, freq: 220, freqFim: 130, dur: 0.08, volume: 0.22 });
  sonRuido({ atraso: total * 0.85, dur: 0.07, volume: 0.4, tipo: "bandpass", freq: 2800, q: 4 });
  sonRuido({ atraso: total * 0.85 + 0.07, dur: 0.05, volume: 0.35, tipo: "bandpass", freq: 2000, q: 4 });
}

// Clique de arma sem munição.
function tiroSomVazio() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroVazio", { volume: 0.6 })) return;
  sonRuido({ dur: 0.025, volume: 0.35, tipo: "bandpass", freq: 3200, q: 5 });
  sonTom({ freq: 150, freqFim: 100, dur: 0.04, volume: 0.1 });
}

// Passo: baque surdo do calcanhar e um leve arrastar, alternando o pé
function tiroSomDePasso(lado) {
  sonTom({ freq: lado ? 70 : 82, freqFim: 45, dur: 0.07, volume: 0.22 });
  sonRuido({ dur: 0.06, volume: 0.1, tipo: "lowpass", freq: lado ? 500 : 650, freqFim: 200 });
  sonRuido({ atraso: 0.03, dur: 0.05, volume: 0.03, tipo: "bandpass", freq: 1500, q: 1 });
}

// Início de onda: buzina grave e suave, com eco
function tiroSomDeOnda() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroOnda", { volume: 0.7 })) return;
  sonTom({ freq: 110, freqFim: 116, dur: 0.9, volume: 0.22, tipo: "sawtooth", filtro: 500, ataque: 0.08, eco: 0.5 });
  sonTom({ freq: 165, freqFim: 172, dur: 0.9, volume: 0.15, tipo: "sawtooth", filtro: 600, ataque: 0.08, eco: 0.5 });
}

// Som de fim de partida.
function tiroSomDeFim() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroFimA", { volume: 0.8 })) {
    tocarAmostra("tiroFimB", { volume: 0.8, atraso: 0.5 });
    return;
  }

  [293, 247, 220, 165].forEach((f, i) => sonSino(f, i * 0.3, 0.9, 0.12));
  sonTom({ atraso: 0.9, freq: 70, freqFim: 40, dur: 0.8, volume: 0.35, eco: 0.4 });
}
