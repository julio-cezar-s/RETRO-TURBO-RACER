/* js/audio/sintetizador.js
   Sons SINTETIZADOS com Web Audio: não precisam de arquivo e servem aos
   avisos curtos do jogo (quase-colisão, combo). Os efeitos em arquivo
   (batida, freada, sirene) continuam em audio/gerenciador.js.

   Respeita a opção de som do jogo.
*/

let contextoDeAudio = null;

function somLigado() {
  if (typeof gerenciadorAudio === "undefined") return true;

  return !gerenciadorAudio.mudo && gerenciadorAudio.obterPreferenciaSom();
}

// Cria (uma vez) e devolve o contexto de áudio; null se não houver suporte
function obterContextoDeAudio() {
  const Contexto = window.AudioContext || window.webkitAudioContext;
  if (!Contexto) return null;

  contextoDeAudio = contextoDeAudio || new Contexto();

  if (contextoDeAudio.state === "suspended") contextoDeAudio.resume();

  return contextoDeAudio;
}

// Chamado dentro de um clique/toque (ex.: JOGAR): navegadores de celular só
// deixam o áudio sintetizado tocar depois de um gesto. Respeita a opção de som.
function liberarAudioSintetizado() {
  if (!somLigado()) return;

  try {
    obterContextoDeAudio();
    if (typeof prepararAmostras === "function") prepararAmostras();
  } catch (erro) {
    // Áudio indisponível: o jogo segue normalmente
  }
}

// Nota simples. atraso e duracao em segundos; freqFinal faz a nota deslizar.
function tocarNota({ freq, atraso = 0, duracao = 0.3, tipo = "triangle", volume = 0.14, freqFinal = null }) {
  if (!somLigado()) return;

  try {
    const ac = obterContextoDeAudio();
    if (!ac) return;

    const inicio = ac.currentTime + atraso;

    const osc = ac.createOscillator();
    osc.type = tipo;
    osc.frequency.setValueAtTime(freq, inicio);
    if (freqFinal) osc.frequency.exponentialRampToValueAtTime(freqFinal, inicio + duracao);

    const ganho = ac.createGain();
    ganho.gain.setValueAtTime(0.0001, inicio);
    ganho.gain.exponentialRampToValueAtTime(volume, inicio + 0.03);
    ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);

    osc.connect(ganho).connect(ac.destination);
    osc.start(inicio);
    osc.stop(inicio + duracao + 0.02);
  } catch (erro) {
    // Áudio indisponível: o jogo segue normalmente
  }
}

// Ruído filtrado varrendo de uma frequência a outra (vento, "whoosh")
function tocarRuidoVarrido({ de, ate, duracao = 0.28, volume = 0.16, q = 1.4 }) {
  if (!somLigado()) return;

  try {
    const ac = obterContextoDeAudio();
    if (!ac) return;

    const agora = ac.currentTime;
    const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * duracao), ac.sampleRate);
    const dados = buffer.getChannelData(0);

    for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;

    const ruido = ac.createBufferSource();
    ruido.buffer = buffer;

    const filtro = ac.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.Q.value = q;
    filtro.frequency.setValueAtTime(de, agora);
    filtro.frequency.exponentialRampToValueAtTime(ate, agora + duracao);

    const ganho = ac.createGain();
    ganho.gain.setValueAtTime(0.0001, agora);
    ganho.gain.exponentialRampToValueAtTime(volume, agora + duracao * 0.22);
    ganho.gain.exponentialRampToValueAtTime(0.0001, agora + duracao);

    ruido.connect(filtro).connect(ganho).connect(ac.destination);
    ruido.start(agora);
  } catch (erro) {
    // Áudio indisponível: o jogo segue normalmente
  }
}

/* ===== Efeitos mais naturais (4.25.0) =====
   Os efeitos dos jogos de tiro e de defesa não usam mais "bipes" de onda quadrada: são camadas de ruído filtrado
   (a pólvora, o impacto), batidas graves em onda senoidal (o "peso"), vozes com formantes e sinos suaves,
   tudo passando por um pouco de eco de sala e um compressor para não estourar. */

function sonSaida(ac) {
  if (ac.__saidaSom) return ac.__saidaSom;

  const compressor = ac.createDynamicsCompressor();

  compressor.threshold.value = -16;
  compressor.knee.value = 18;
  compressor.ratio.value = 6;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.22;
  compressor.connect(ac.destination);

  const mestre = ac.createGain();

  mestre.gain.value = 1.7;
  mestre.connect(compressor);

  // Eco de sala: resposta de impulso de ruído que vai sumindo
  const eco = ac.createConvolver();
  const amostras = Math.floor(ac.sampleRate * 1.3);
  const resposta = ac.createBuffer(2, amostras, ac.sampleRate);

  for (let canal = 0; canal < 2; canal++) {
    const dados = resposta.getChannelData(canal);

    for (let i = 0; i < amostras; i++) dados[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / amostras, 2.8);
  }

  eco.buffer = resposta;

  const retorno = ac.createGain();

  retorno.gain.value = 0.6;
  eco.connect(retorno);
  retorno.connect(mestre);

  ac.__saidaSom = { mestre, eco };

  return ac.__saidaSom;
}

function sonLigar(ac, no, eco) {
  const saida = sonSaida(ac);

  no.connect(saida.mestre);

  if (eco > 0) {
    const envio = ac.createGain();

    envio.gain.value = eco;
    no.connect(envio);
    envio.connect(saida.eco);
  }
}

function sonBufferDeRuido(ac) {
  if (ac.__ruidoBranco) return ac.__ruidoBranco;

  const amostras = Math.floor(ac.sampleRate * 2);
  const buffer = ac.createBuffer(1, amostras, ac.sampleRate);
  const dados = buffer.getChannelData(0);

  for (let i = 0; i < amostras; i++) dados[i] = Math.random() * 2 - 1;

  ac.__ruidoBranco = buffer;

  return buffer;
}

// Rajada de ruído filtrada com envelope (estalo, corpo do tiro, explosão, passo, clique...)
function sonRuido({ atraso = 0, dur = 0.2, volume = 0.3, tipo = "lowpass", freq = 2000, freqFim = null, q = 0.8, ataque = 0.002, eco = 0 }) {
  if (!somLigado()) return;

  try {
    const ac = obterContextoDeAudio();

    if (!ac) return;

    const t0 = ac.currentTime + atraso;
    const fonte = ac.createBufferSource();
    const filtro = ac.createBiquadFilter();
    const ganho = ac.createGain();

    fonte.buffer = sonBufferDeRuido(ac);
    filtro.type = tipo;
    filtro.Q.value = q;
    filtro.frequency.setValueAtTime(freq, t0);
    if (freqFim) filtro.frequency.exponentialRampToValueAtTime(freqFim, t0 + dur);

    ganho.gain.setValueAtTime(0.0001, t0);
    ganho.gain.linearRampToValueAtTime(volume, t0 + ataque);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    fonte.connect(filtro);
    filtro.connect(ganho);
    sonLigar(ac, ganho, eco);
    fonte.start(t0, Math.random() * 0.8);
    fonte.stop(t0 + dur + 0.05);
  } catch (erro) {
    // Áudio indisponível: o jogo segue normalmente
  }
}

// Tom suave (batida grave, sino, estalo de interface). "harm" soma um parcial de sino; "filtro" abafa timbres ásperos.
function sonTom({ atraso = 0, freq, freqFim = null, dur = 0.2, volume = 0.2, tipo = "sine", ataque = 0.004, filtro = null, eco = 0, harm = 0 }) {
  if (!somLigado()) return;

  try {
    const ac = obterContextoDeAudio();

    if (!ac) return;

    const t0 = ac.currentTime + atraso;
    const ganho = ac.createGain();
    const osciladores = [[freq, freqFim, 1]];

    if (harm > 0) osciladores.push([freq * 2.76, freqFim ? freqFim * 2.76 : null, harm]);

    ganho.gain.setValueAtTime(0.0001, t0);
    ganho.gain.linearRampToValueAtTime(volume, t0 + ataque);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    let destino = ganho;

    if (filtro) {
      const passa = ac.createBiquadFilter();

      passa.type = "lowpass";
      passa.frequency.value = filtro;
      passa.connect(ganho);
      destino = passa;
    }

    for (const [f0, f1, peso] of osciladores) {
      const osc = ac.createOscillator();
      const nivel = ac.createGain();

      osc.type = tipo;
      osc.frequency.setValueAtTime(f0, t0);
      if (f1) osc.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      nivel.gain.value = peso;
      osc.connect(nivel);
      nivel.connect(destino);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    }

    sonLigar(ac, ganho, eco);
  } catch (erro) {
    // Áudio indisponível: o jogo segue normalmente
  }
}

// Voz humana simples: onda "dente de serra" passando por dois formantes (como a boca em "uh", "ah")
function sonVoz({ atraso = 0, freq = 130, freqFim = 90, dur = 0.3, volume = 0.2, f1 = 520, f2 = 1400, eco = 0.1 }) {
  if (!somLigado()) return;

  try {
    const ac = obterContextoDeAudio();

    if (!ac) return;

    const t0 = ac.currentTime + atraso;
    const osc = ac.createOscillator();
    const ganho = ac.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(freqFim, t0 + dur);
    ganho.gain.setValueAtTime(0.0001, t0);
    ganho.gain.linearRampToValueAtTime(volume, t0 + 0.03);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    for (const [f, peso] of [[f1, 1], [f2, 0.5]]) {
      const passa = ac.createBiquadFilter();
      const nivel = ac.createGain();

      passa.type = "bandpass";
      passa.frequency.value = f;
      passa.Q.value = 5;
      nivel.gain.value = peso;
      osc.connect(passa);
      passa.connect(nivel);
      nivel.connect(ganho);
    }

    sonLigar(ac, ganho, eco);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch (erro) {
    // Áudio indisponível: o jogo segue normalmente
  }
}

// Sino suave (confirmações, fanfarra): tom puro com parcial de sino e cauda longa
function sonSino(freq, atraso = 0, dur = 0.7, volume = 0.1) {
  sonTom({ atraso, freq, dur, volume, harm: 0.25, ataque: 0.003, eco: 0.35 });
}

// Tiro de arma de fogo em camadas: estalo seco, corpo, batida grave e a "cauda" da sala
function sonTiro({ peso = 1, corpo = 0.2, agudo = 3000, eco = 0.3, atraso = 0 }) {
  sonRuido({ atraso, dur: 0.035, volume: 0.55, tipo: "highpass", freq: agudo, q: 0.5, ataque: 0.0008 });
  sonRuido({ atraso, dur: corpo, volume: 0.45 * peso, tipo: "bandpass", freq: 1900, freqFim: 650, q: 0.7, eco });
  sonTom({ atraso, freq: 170 / Math.sqrt(peso), freqFim: 48, dur: 0.1 + corpo * 0.5, volume: 0.42 * peso });
  sonRuido({ atraso: atraso + 0.02, dur: 0.45 + corpo, volume: 0.1 * peso, tipo: "lowpass", freq: 900, freqFim: 250, eco: eco * 2 });
}

// Explosão: estouro de ruído que escurece, batida profunda e retumbar
function sonExplosao({ peso = 1, atraso = 0 }) {
  sonRuido({ atraso, dur: 0.12, volume: 0.5 * peso, tipo: "highpass", freq: 1800, ataque: 0.001 });
  sonRuido({ atraso, dur: 0.35 + 0.35 * peso, volume: 0.6 * peso, tipo: "lowpass", freq: 3000, freqFim: 140, q: 0.6, eco: 0.35 });
  sonTom({ atraso, freq: 95, freqFim: 30, dur: 0.3 + 0.35 * peso, volume: 0.5 * peso });
}
