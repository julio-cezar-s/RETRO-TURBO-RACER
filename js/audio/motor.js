/* js/audio/motor.js
   Som do MOTOR do carro do jogador (4.4.0).

   Sintetizado com Web Audio, sem arquivo de áudio. Em vez de um tom "de videogame" que só
   desliza de grave para agudo, ele imita um motor de verdade:

   - 4 cilindros, 4 tempos: o motor "dispara" rotação/60 × 2 vezes por segundo. Essa frequência
     é a base do som; sobre ela vêm vários harmônicos (a forma de onda do escapamento);
   - uma segunda voz levemente desafinada e uma voz uma oitava abaixo dão a aspereza e o
     "ronco" irregular de um motor real; uma saturação suave dá o rosnado;
   - um filtro abre com a rotação e com a carga (acelerar abre o som, aliviar fecha);
   - ruído de admissão/escapamento e de vento (este cresce com a velocidade);
   - MARCHAS: a rotação sobe com a velocidade, cai quando a marcha troca (com o corte de
     aceleração de uma troca real) e volta a subir;
   - TURBO: o motor fica mais cheio e aparece o assobio da turbina; ao soltar, o "pshhh";
   - a rotação tem inércia (o motor não muda de nota instantaneamente) e uma leve oscilação
     aleatória, para nunca soar como um tom parado.

   Tudo respeita a opção de som do jogo (sintetizador.js: somLigado) e nunca mexe no estado da
   partida nem no Math.random do jogo (usa um sorteador próprio).
*/

// Números para calibrar o som (rotações em rpm, velocidades em km/h, tempos em segundos)
const AJUSTE_DO_MOTOR = {
  volume: 0.11,                 // volume geral do motor (0 a 1); os efeitos em arquivo não mudam
  cilindros: 4,                 // 4 tempos: dispara (cilindros / 2) vezes por rotação
  marchaLenta: 900,             // rotação do motor ao ligar
  rotacaoMaxima: 6800,          // rotação no limite de cada marcha
  // Velocidade (km/h) em que cada marcha chega à rotação máxima. A 2ª marcha cobre a corrida
  // normal (120 a 288 km/h): o som sobe sem parar com a velocidade. A 1ª só aparece em câmera
  // lenta e as últimas só com o turbo.
  marchas: [100, 300, 420, 560],
  descidaDeMarcha: 0.85,        // reduz a marcha abaixo desta fração do limite da marcha anterior
  inercia: { sobe: 0.16, desce: 0.24, troca: 0.09 },   // constante de tempo da rotação
  troca: { duracao: 0.22, corte: 0.5 },                // corte de aceleração numa troca
  harmonicos: 28,
  desafinacao: 13,              // centésimos de tom da segunda voz
  turbo: { volume: 0.04, grave: 1900, agudo: 4500, soltar: 0.35 },
};

// Estado do som do motor (a rotação sobrevive à pausa; reinicia a cada partida)
const somDoMotor = {
  no: null,               // grafo de áudio em funcionamento (null = motor desligado)
  rpm: 0,                 // rotação suavizada; 0 = ainda não ligou nesta partida
  marcha: -1,
  trocaRestante: 0,       // segundos que faltam da troca de marcha em curso
  turboAtivo: false,
  turboTempo: 0,          // há quanto tempo o turbo está ligado
  tremor: 0,              // oscilação aleatória suavizada, de -1 a 1
  semente: 0x2f6e2b1,
  indisponivel: false,    // algo falhou: o jogo segue sem som de motor
};

// ============================================================
// Funções puras (sem efeito colateral: fáceis de testar)
// ============================================================

// Escolhe a marcha pela velocidade, com histerese (não fica trocando de um lado para o outro)
function escolherMarcha(kmh, atual = 0) {
  const limites = AJUSTE_DO_MOTOR.marchas;
  let m = Math.max(0, Math.min(atual, limites.length - 1));

  while (m < limites.length - 1 && kmh > limites[m]) m++;
  while (m > 0 && kmh < limites[m - 1] * AJUSTE_DO_MOTOR.descidaDeMarcha) m--;

  return m;
}

// Rotação (rpm) do motor a uma velocidade numa marcha: proporcional à velocidade
function rotacaoDoMotor(kmh, marcha) {
  const a = AJUSTE_DO_MOTOR;
  const rpm = (a.rotacaoMaxima * Math.max(0, kmh)) / a.marchas[marcha];

  return Math.max(a.marchaLenta, Math.min(a.rotacaoMaxima * 1.02, rpm));
}

// Frequência (Hz) dos disparos dos cilindros: a nota base do motor
function frequenciaDeDisparo(rpm) {
  return (rpm / 60) * (AJUSTE_DO_MOTOR.cilindros / 2);
}

// 0 na marcha lenta, 1 na rotação máxima
function fracaoDeRotacao(rpm) {
  const a = AJUSTE_DO_MOTOR;
  return Math.max(0, Math.min(1, (rpm - a.marchaLenta) / (a.rotacaoMaxima - a.marchaLenta)));
}

// Sorteador próprio (xorshift): o motor não pode consumir o Math.random do jogo
function aleatorioDoMotor() {
  let x = somDoMotor.semente | 0;

  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  somDoMotor.semente = x;

  return (x >>> 0) / 4294967296;
}

// Harmônicos da forma de onda do motor: graves fortes, queda suave e um realce no meio
// (a "voz" do escapamento), com fases diferentes para a onda não ficar simétrica
function harmonicosDoMotor(quantidade = AJUSTE_DO_MOTOR.harmonicos) {
  const real = new Float32Array(quantidade + 1);
  const imag = new Float32Array(quantidade + 1);

  for (let n = 1; n <= quantidade; n++) {
    const base = n <= 4 ? [1, 0.82, 0.6, 0.5][n - 1] : 0.5 * Math.pow(4 / n, 1.15);
    const realce = 1 + 0.5 * Math.exp(-Math.pow((n - 7) / 2, 2));
    const amplitude = base * realce;
    const fase = n * 1.3;

    real[n] = amplitude * Math.sin(fase);
    imag[n] = amplitude * Math.cos(fase);
  }

  return { real, imag };
}

// Curva de saturação suave: arredonda os picos e dá o "rosnado" do motor
function curvaDeSaturacao(pontos = 1024) {
  const curva = new Float32Array(pontos);
  const divisor = Math.tanh(2.4);

  for (let i = 0; i < pontos; i++) {
    const x = (i * 2) / (pontos - 1) - 1;
    curva[i] = Math.tanh(x * 2.4) / divisor;
  }

  return curva;
}

// ============================================================
// Grafo de áudio
// ============================================================

function criarRuidoBranco(ac, segundos = 2) {
  const buffer = ac.createBuffer(1, Math.max(1, Math.floor(ac.sampleRate * segundos)), ac.sampleRate);
  const dados = buffer.getChannelData(0);

  for (let i = 0; i < dados.length; i++) dados[i] = aleatorioDoMotor() * 2 - 1;

  return buffer;
}

// "Pshhh" da válvula ao soltar o turbo: ruído que varre do agudo ao médio. Usa o sorteador do
// motor (e não o Math.random do jogo), para o som nunca alterar a sequência da partida.
function tocarAlivioDoTurbo(ac) {
  const duracao = 0.42;
  const agora = ac.currentTime;
  const buffer = criarRuidoBranco(ac, duracao);

  const ruido = ac.createBufferSource();
  ruido.buffer = buffer;

  const filtro = ac.createBiquadFilter();
  filtro.type = "bandpass";
  filtro.Q.value = 0.8;
  filtro.frequency.setValueAtTime(6200, agora);
  filtro.frequency.exponentialRampToValueAtTime(2000, agora + duracao);

  const ganho = ac.createGain();
  ganho.gain.setValueAtTime(0.0001, agora);
  ganho.gain.exponentialRampToValueAtTime(0.07, agora + duracao * 0.15);
  ganho.gain.exponentialRampToValueAtTime(0.0001, agora + duracao);

  ruido.connect(filtro).connect(ganho).connect(ac.destination);
  ruido.start(agora);
}

function criarGrafoDoMotor(ac) {
  const a = AJUSTE_DO_MOTOR;
  const agora = ac.currentTime;
  const f0 = frequenciaDeDisparo(somDoMotor.rpm);

  // Saída geral (entra mudo e sobe, para não estalar)
  const saida = ac.createGain();
  saida.gain.value = 0;
  saida.connect(ac.destination);

  // Três vozes: principal, desafinada (aspereza) e uma oitava abaixo (ronco)
  const { real, imag } = harmonicosDoMotor();
  const onda = ac.createPeriodicWave(real, imag);

  const principal = ac.createOscillator();
  principal.setPeriodicWave(onda);
  principal.frequency.value = f0;

  const dupla = ac.createOscillator();
  dupla.setPeriodicWave(onda);
  dupla.frequency.value = f0;
  if (dupla.detune) dupla.detune.value = a.desafinacao;

  const grave = ac.createOscillator();
  grave.type = "triangle";
  grave.frequency.value = f0 * 0.5;

  const ganhoPrincipal = ac.createGain();
  const ganhoDupla = ac.createGain();
  const ganhoGrave = ac.createGain();
  ganhoPrincipal.gain.value = 0.55;
  ganhoDupla.gain.value = 0.36;
  ganhoGrave.gain.value = 0.3;

  const mistura = ac.createGain();
  const saturacao = ac.createWaveShaper();
  saturacao.curve = curvaDeSaturacao();

  const filtro = ac.createBiquadFilter();
  filtro.type = "lowpass";
  filtro.Q.value = 1.4;
  filtro.frequency.value = 400;

  const ganhoDoMotor = ac.createGain();
  ganhoDoMotor.gain.value = 0.6;

  principal.connect(ganhoPrincipal);
  dupla.connect(ganhoDupla);
  grave.connect(ganhoGrave);
  ganhoPrincipal.connect(mistura);
  ganhoDupla.connect(mistura);
  ganhoGrave.connect(mistura);
  mistura.connect(saturacao);
  saturacao.connect(filtro);
  filtro.connect(ganhoDoMotor);
  ganhoDoMotor.connect(saida);

  // Ruído de admissão/escapamento (faixa que sobe com a rotação) e de vento (cresce com a velocidade)
  const fonte = ac.createBufferSource();
  fonte.buffer = criarRuidoBranco(ac);
  fonte.loop = true;

  const filtroDoRuido = ac.createBiquadFilter();
  filtroDoRuido.type = "bandpass";
  filtroDoRuido.Q.value = 0.8;
  filtroDoRuido.frequency.value = 600;

  const ganhoDoRuido = ac.createGain();
  ganhoDoRuido.gain.value = 0;

  const filtroDoVento = ac.createBiquadFilter();
  filtroDoVento.type = "lowpass";
  filtroDoVento.Q.value = 0.5;
  filtroDoVento.frequency.value = 1100;

  const ganhoDoVento = ac.createGain();
  ganhoDoVento.gain.value = 0;

  fonte.connect(filtroDoRuido);
  filtroDoRuido.connect(ganhoDoRuido);
  ganhoDoRuido.connect(saida);
  fonte.connect(filtroDoVento);
  filtroDoVento.connect(ganhoDoVento);
  ganhoDoVento.connect(saida);

  // Assobio da turbina (só se ouve com o turbo ligado)
  const apito = ac.createOscillator();
  apito.type = "sine";
  apito.frequency.value = a.turbo.grave;

  const ganhoDoApito = ac.createGain();
  ganhoDoApito.gain.value = 0;

  apito.connect(ganhoDoApito);
  ganhoDoApito.connect(saida);

  const osciladores = [principal, dupla, grave, apito];

  osciladores.forEach((o) => o.start(agora));
  fonte.start(agora);

  return {
    ac, saida, principal, dupla, grave, filtro, ganhoDoMotor,
    filtroDoRuido, ganhoDoRuido, ganhoDoVento, apito, ganhoDoApito,
    fonte, osciladores,
  };
}

// ============================================================
// Controle (chamado pelo jogo)
// ============================================================

// Chamado a cada quadro da partida (game/loop.js). Liga o motor sozinho na primeira vez e
// o desliga se o som for desativado.
function atualizarSomDoMotor(dt = 1) {
  const m = somDoMotor;
  if (m.indisponivel) return;

  if (!somLigado()) {
    if (m.no) pararMotor({ reiniciar: true });
    return;
  }

  try {
    const ac = obterContextoDeAudio();

    if (!ac) {
      m.indisponivel = true;
      return;
    }

    const a = AJUSTE_DO_MOTOR;
    const seg = Math.max(0, dt) / 60;
    const kmh = gameState.gameSpeed * KMH_PER_SPEED;
    const turbo = !!gameState.isTurboActive;

    // Ligando o motor: sai da marcha lenta e "acelera" até a rotação da pista
    if (m.rpm <= 0) {
      m.rpm = a.marchaLenta;
      m.marcha = -1;
    }

    if (m.marcha < 0) {
      m.marcha = escolherMarcha(kmh, 1);
      m.trocaRestante = 0;
    }

    if (!m.no) m.no = criarGrafoDoMotor(ac);

    // ----- Marcha e rotação -----
    const nova = escolherMarcha(kmh, m.marcha);

    if (nova !== m.marcha) {
      m.marcha = nova;
      m.trocaRestante = a.troca.duracao;
    }

    const alvo = rotacaoDoMotor(kmh, m.marcha);
    const constante = alvo > m.rpm ? a.inercia.sobe : (m.trocaRestante > 0 ? a.inercia.troca : a.inercia.desce);

    m.rpm += (alvo - m.rpm) * (1 - Math.exp(-seg / constante));

    // Oscilação aleatória suave: o motor nunca fica num tom perfeitamente parado
    m.tremor += ((aleatorioDoMotor() * 2 - 1) - m.tremor) * Math.min(1, 0.2 * dt);

    // ----- Troca de marcha: alivia a aceleração e o som afunda por um instante -----
    let corte = 1;

    if (m.trocaRestante > 0) {
      const andamento = 1 - m.trocaRestante / a.troca.duracao;

      corte = 1 - a.troca.corte * Math.sin(Math.PI * andamento);
      m.trocaRestante = Math.max(0, m.trocaRestante - seg);
    }

    // ----- Turbo: o motor "enche" e a turbina assobia; ao soltar, o alívio de pressão -----
    if (turbo) m.turboTempo += seg;

    if (m.turboAtivo && !turbo) {
      if (m.turboTempo > a.turbo.soltar) {
        tocarAlivioDoTurbo(ac);
      }

      m.turboTempo = 0;
    }

    m.turboAtivo = turbo;

    // ----- Parâmetros do som -----
    const fracao = fracaoDeRotacao(m.rpm);
    const carga = (turbo ? 1 : 0.55 + 0.45 * fracao) * (m.trocaRestante > 0 ? 0.4 : 1);
    const t = ac.currentTime;
    const f0 = frequenciaDeDisparo(m.rpm) * (1 + m.tremor * 0.004);
    const no = m.no;

    no.principal.frequency.setTargetAtTime(f0, t, 0.03);
    no.dupla.frequency.setTargetAtTime(f0, t, 0.03);
    no.grave.frequency.setTargetAtTime(f0 * 0.5, t, 0.03);

    // O filtro abre com a rotação e com a carga: o som fica mais brilhante ao acelerar
    // Upgrade de motor (oficina, 4.5.0): o som fica mais cheio e brilhante
    const melhoria = typeof efeitoDeUpgrade === "function" ? efeitoDeUpgrade("somDoMotor") : 1;
    const corteDoFiltro = (380 + 2700 * Math.pow(fracao, 0.9) * (0.45 + 0.55 * carga)) * melhoria;

    no.filtro.frequency.setTargetAtTime(corteDoFiltro, t, 0.05);
    no.ganhoDoMotor.gain.setTargetAtTime((0.55 + 0.45 * carga) * corte, t, 0.04);

    no.filtroDoRuido.frequency.setTargetAtTime(350 + m.rpm * 0.28, t, 0.06);
    no.ganhoDoRuido.gain.setTargetAtTime(0.1 * carga * (0.3 + 0.7 * fracao) * corte, t, 0.06);

    const vento = Math.min(1, kmh / 520);

    no.ganhoDoVento.gain.setTargetAtTime(0.2 * vento * vento, t, 0.1);

    no.apito.frequency.setTargetAtTime(a.turbo.grave + (a.turbo.agudo - a.turbo.grave) * fracao, t, 0.08);
    no.ganhoDoApito.gain.setTargetAtTime(turbo ? a.turbo.volume : 0, t, turbo ? 0.25 : 0.18);

    // Volume geral, com "chave de segurança": se o jogo parar de chamar esta função (aba em
    // segundo plano, erro, pausa por outro caminho), o motor se apaga sozinho em meio segundo
    no.saida.gain.cancelScheduledValues(t);
    no.saida.gain.setTargetAtTime(a.volume * melhoria * (turbo ? 1.12 : 1), t, 0.05);
    no.saida.gain.setTargetAtTime(0, t + 0.5, 0.12);
  } catch (erro) {
    // Áudio indisponível: o jogo segue normalmente, sem som de motor
    m.indisponivel = true;
    descartarGrafoDoMotor();
  }
}

// Apaga o motor. reiniciar: a próxima partida liga do zero (marcha lenta → rotação da pista).
// queda: o motor "morre" (batida): a rotação despenca enquanto o som some.
function pararMotor({ reiniciar = false, queda = false } = {}) {
  const m = somDoMotor;
  const no = m.no;

  m.no = null;
  m.turboAtivo = false;
  m.turboTempo = 0;
  m.trocaRestante = 0;

  if (reiniciar) {
    m.rpm = 0;
    m.marcha = -1;
  }

  if (!no) return;

  try {
    const t = no.ac.currentTime;
    const fim = t + (queda ? 0.7 : 0.1);

    no.saida.gain.cancelScheduledValues(t);
    no.saida.gain.setTargetAtTime(0, t, queda ? 0.14 : 0.025);

    if (queda) {
      no.principal.frequency.setTargetAtTime(14, t, 0.22);
      no.dupla.frequency.setTargetAtTime(14, t, 0.22);
      no.grave.frequency.setTargetAtTime(7, t, 0.22);
      no.filtro.frequency.setTargetAtTime(220, t, 0.15);
    }

    no.osciladores.forEach((o) => o.stop(fim));
    no.fonte.stop(fim);
  } catch (erro) {
    // Nada a fazer: o grafo já era
  }
}

// Pausa: derruba o grafo, mas guarda a rotação para retomar de onde estava
function pausarMotor() {
  pararMotor({ reiniciar: false });
}

// Ao continuar, o próximo quadro da partida liga o motor de novo (atualizarSomDoMotor)
function retomarMotor() {
  // Nada a fazer: atualizarSomDoMotor recria o grafo na rotação guardada
}

// Falha no meio do caminho: solta o que foi criado, sem som
function descartarGrafoDoMotor() {
  const no = somDoMotor.no;
  somDoMotor.no = null;

  if (!no) return;

  try {
    no.saida.gain.value = 0;
    no.osciladores.forEach((o) => o.stop());
    no.fonte.stop();
  } catch (erro) {
    // Já parado
  }
}
