/* js/defesa/jogo/sons.js
   DEFESA DE TORRES: sons sintetizados (sem arquivos de áudio). Respeita a opção de som da corrida e limita a repetição de cada som.
*/

// ----- Som (sintetizado, sem arquivos; respeita a opção de som da corrida) -----

const defesaUltimoSom = {};

// Cada efeito tem um intervalo mínimo (ms) para o som não virar barulho quando há muita coisa acontecendo
const DEFESA_SONS = {
  // atiradora: tiro de laser leve e limpo
  atiradora: [60, () => { sonRuido({ dur: 0.03, volume: 0.25, tipo: "highpass", freq: 4000 }); sonTom({ freq: 1500, freqFim: 520, dur: 0.11, volume: 0.1, eco: 0.2 }); }],
  // metralhadora: estalos curtos de rajada
  metralhadora: [70, () => sonTiro({ peso: 0.45, corpo: 0.05, agudo: 3500, eco: 0.08 })],
  // canhão: estouro grave e demorado
  canhao: [120, () => sonExplosao({ peso: 0.9 })],
  // gelo: tilintar de cristal
  gelo: [90, () => { sonSino(2400, 0, 0.35, 0.07); sonSino(3200, 0.05, 0.3, 0.05); sonRuido({ dur: 0.12, volume: 0.08, tipo: "highpass", freq: 6000 }); }],
  // sniper: estampido forte com eco longo
  sniper: [150, () => sonTiro({ peso: 1.6, corpo: 0.28, agudo: 2600, eco: 0.55 })],
  // 4.43.0: torres especiais
  laser: [260, () => sonTom({ freq: 880, freqFim: 760, dur: 0.3, volume: 0.05, tipo: "sawtooth", filtro: 2400, eco: 0.1 })],
  tesla: [110, () => { sonRuido({ dur: 0.07, volume: 0.22, tipo: "highpass", freq: 3000 }); sonTom({ freq: 160, freqFim: 1700, dur: 0.12, volume: 0.07, tipo: "square", filtro: 3000, eco: 0.15 }); }],
  ataqueRobo: [160, () => { sonTom({ freq: 320, freqFim: 80, dur: 0.28, volume: 0.28, tipo: "sawtooth", filtro: 1600, eco: 0.1 }); sonRuido({ dur: 0.1, volume: 0.18, tipo: "lowpass", freq: 900 }); }],
  emp: [600, () => { sonTom({ freq: 90, freqFim: 40, dur: 0.6, volume: 0.35, eco: 0.3 }); sonRuido({ dur: 0.4, volume: 0.2, tipo: "bandpass", freq: 1200, freqFim: 200, q: 0.8 }); }],
  chama: [220, () => sonRuido({ dur: 0.28, volume: 0.16, tipo: "bandpass", freq: 700, freqFim: 350, q: 0.6, ataque: 0.03 })],
  impacto: [50, () => { sonRuido({ dur: 0.04, volume: 0.22, tipo: "bandpass", freq: 1700, q: 2 }); sonTom({ freq: 260, freqFim: 130, dur: 0.05, volume: 0.06 }); }],
  explosao: [45, () => sonExplosao({ peso: 0.55 })],
  explosaoGrande: [120, () => sonExplosao({ peso: 1.5 })],
  vazamento: [250, () => { sonTom({ freq: 440, dur: 0.22, volume: 0.13, tipo: "triangle", filtro: 1400, eco: 0.2 }); sonTom({ atraso: 0.22, freq: 330, dur: 0.3, volume: 0.13, tipo: "triangle", filtro: 1400, eco: 0.2 }); sonTom({ freq: 70, freqFim: 40, dur: 0.5, volume: 0.35 }); }],
  ondaInicia: [300, () => { sonTom({ freq: 131, freqFim: 138, dur: 0.9, volume: 0.2, tipo: "sawtooth", filtro: 520, ataque: 0.08, eco: 0.5 }); sonTom({ freq: 196, freqFim: 207, dur: 0.9, volume: 0.13, tipo: "sawtooth", filtro: 600, ataque: 0.08, eco: 0.5 }); }],
  chefeAlerta: [800, () => { for (let i = 0; i < 3; i += 1) { sonTom({ atraso: i * 0.34, freq: 75, freqFim: 38, dur: 0.35, volume: 0.45, eco: 0.2 }); sonRuido({ atraso: i * 0.34, dur: 0.15, volume: 0.15, tipo: "lowpass", freq: 300 }); } }],
  ondaVencida: [400, () => [523, 659, 784, 1047].forEach((f, i) => sonSino(f, i * 0.1, 0.8, 0.09))],
  construir: [80, () => { sonRuido({ dur: 0.09, volume: 0.35, tipo: "bandpass", freq: 900, q: 1 }); sonTom({ freq: 150, freqFim: 70, dur: 0.12, volume: 0.35 }); sonTom({ atraso: 0.04, freq: 1750, dur: 0.18, volume: 0.04, harm: 0.3, eco: 0.2 }); }],
  melhorar: [100, () => [523, 659, 880].forEach((f, i) => sonSino(f, i * 0.08, 0.5, 0.08))],
  vender: [100, () => { sonSino(1568, 0, 0.4, 0.08); sonSino(2093, 0.08, 0.5, 0.07); }],
  semSucata: [200, () => { sonTom({ freq: 170, freqFim: 120, dur: 0.18, volume: 0.25, tipo: "triangle", filtro: 600 }); sonRuido({ dur: 0.05, volume: 0.1, tipo: "lowpass", freq: 500 }); }],
  escolher: [40, () => { sonRuido({ dur: 0.02, volume: 0.15, tipo: "bandpass", freq: 2200, q: 2 }); sonTom({ freq: 1000, dur: 0.04, volume: 0.04 }); }],
  autoLigado: [150, () => { sonSino(660, 0, 0.4, 0.08); sonSino(990, 0.09, 0.5, 0.08); }],
  autoDesligado: [150, () => { sonSino(990, 0, 0.4, 0.08); sonSino(660, 0.09, 0.5, 0.08); }],
  velocidade: [60, () => { sonRuido({ dur: 0.02, volume: 0.15, tipo: "bandpass", freq: 2000, q: 2 }); sonTom({ freq: 800, freqFim: 900, dur: 0.05, volume: 0.04 }); }],
  comecar: [200, () => [330, 440, 554].forEach((f, i) => sonSino(f, i * 0.1, 0.7, 0.09))],
  fim: [500, () => { [294, 247, 220, 165].forEach((f, i) => sonSino(f, i * 0.3, 0.9, 0.11)); sonTom({ atraso: 0.9, freq: 70, freqFim: 38, dur: 0.8, volume: 0.35, eco: 0.4 }); }],
};

// Efeitos que têm arquivo gravado (audio/sons/); os tiros das torres seguem sintetizados
const DEFESA_AMOSTRAS = {
  impacto: { id: "defImpacto", volume: 0.5 },
  explosao: { id: "defExplosao", volume: 0.6, taxa: 1.15 },
  explosaoGrande: { id: "defExplosaoGrande", volume: 0.8 },
  vazamento: { id: "defVazamento", volume: 0.8 },
  ondaInicia: { id: "defOnda", volume: 0.7 },
  chefeAlerta: { id: "defChefe", volume: 0.9 },
  ondaVencida: { id: "defOndaVencida", volume: 0.8 },
  construir: { id: "defConstruir", volume: 0.8 },
  melhorar: { id: "defMelhorar", volume: 0.7 },
  vender: { id: "defVender", volume: 0.7 },
  semSucata: { id: "defSemSucata", volume: 0.6 },
  escolher: { id: "defEscolher", volume: 0.5 },
  autoLigado: { id: "defLigar", volume: 0.6 },
  autoDesligado: { id: "defDesligar", volume: 0.6 },
  velocidade: { id: "defVelocidade", volume: 0.5 },
  comecar: { id: "defComecar", volume: 0.7 },
  fim: { id: "defFim", volume: 0.8 },
  gelo: { id: "defGelo", volume: 0.35 },
};

// Toca um som do jogo pelo nome (com limite de repetição para não estourar o áudio); respeita a opção de som.
function defesaSom(nome) {
  const efeito = DEFESA_SONS[nome];

  if (!efeito) return;

  const agora = Date.now();

  if (agora - (defesaUltimoSom[nome] || 0) < efeito[0]) return;

  defesaUltimoSom[nome] = agora;

  try {
    // Efeito gravado quando existe (e já carregou); senão, o sintetizado da tabela acima
    const gravado = DEFESA_AMOSTRAS[nome];

    if (gravado && typeof tocarAmostra === "function" && tocarAmostra(gravado.id, { volume: gravado.volume, taxa: gravado.taxa || 1 })) return;

    efeito[1]();
  } catch (erro) {
    // som é um extra
  }
}
