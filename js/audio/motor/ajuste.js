/* js/audio/motor/ajuste.js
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

   Dividido em 3 arquivos (4.58.12): ajuste.js (números e funções puras), grafo.js (grafo de áudio) e controle.js (ligar, pausar, parar).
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
