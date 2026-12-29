//@@ARQUIVO js/audio/gerenciador.js
// js/audio/gerenciador.js - Gerenciador de Efeitos Sonoros (arquivos de áudio)

// Volumes (0 a 1). Valores de 3.9.0: batida e freada mais suaves; a sirene nasce baixinha e sobe com a
// aproximação da viatura (veja volumeDaSirenePorDistancia).
const AJUSTE_DE_SOM = {
    batida: { volume: 0.4 },                                   // era 0.7
    // A freada só toca numa batida de verdade (nunca em poça de óleo nem em cone), curta e com fade
    freada: { volume: 0.18, duracaoMs: 900, fadeMs: 450 },     // era 0.5, o arquivo inteiro (2,4 s)
    sirene: {
        volumeMinimo: 0.03,        // viatura lá longe: quase inaudível
        volumeMaximo: 0.4,         // viatura emparelhando: o volume de antes
        curva: 2,                  // 2 = sobe devagar de longe e mais rápido de perto
        subida: 0.1,               // suavização por quadro (sem saltos de volume)
        descida: 0.16,             // ao passar pela viatura, o som some em ~0,3 s
    },
};

const gerenciadorAudio = {
    sons: {
        freada: new Audio('audio/freadaCarro.mp3'),
        policia: new Audio('audio/policia.mp3'),
        batida: new Audio('audio/batidaCarro.mp3')
    },

    mudo: false,
    sonsPausados: new Set(),
    temporizadores: new Map(),      // fades em andamento (nome do som → id)

    obterPreferenciaSom() {
        try {
            const opcoes = JSON.parse(
                localStorage.getItem('retroTurboOptions') || '{}'
            );
            return opcoes.sound !== false;
        } catch (erro) {
            return true;
        }
    },

    inicializar() {
        this.sons.freada.volume = AJUSTE_DE_SOM.freada.volume;
        this.sons.policia.volume = AJUSTE_DE_SOM.sirene.volumeMinimo;
        this.sons.batida.volume = AJUSTE_DE_SOM.batida.volume;

        this.mudo = !this.obterPreferenciaSom();
    },

    ativarMudo(ativar) {
        this.mudo = ativar;

        if (ativar) {
            if (typeof pararMotor === 'function') pararMotor({ reiniciar: true });
            this.cancelarFades();
            Object.values(this.sons).forEach(som => {
                som.pause();
                som.currentTime = 0;
            });

            this.sonsPausados.clear();
        }
    },

    tocar(nomeSom, loop = false) {
        if (this.mudo || !this.obterPreferenciaSom()) return;

        const som = this.sons[nomeSom];

        if (!som) return;

        som.loop = loop;
        som.currentTime = 0;

        som.play().catch(erro => {
            console.log('Áudio aguardando interação do usuário:', erro);
        });
    },

    // Toca um som por pouco tempo e o apaga com fade (a freada da batida: o arquivo tem 2,4 s)
    tocarCurto(nomeSom, { volume, duracaoMs, fadeMs }) {
        if (this.mudo || !this.obterPreferenciaSom()) return;

        const som = this.sons[nomeSom];
        if (!som) return;

        this.cancelarFade(nomeSom);
        som.volume = volume;
        this.tocar(nomeSom);

        const passo = 50;
        const inicioDoFade = Math.max(0, duracaoMs - fadeMs);
        let decorrido = 0;

        const id = setInterval(() => {
            decorrido += passo;

            if (decorrido >= duracaoMs) {
                this.cancelarFade(nomeSom);
                som.pause();
                som.currentTime = 0;
                som.volume = volume;
            } else if (decorrido > inicioDoFade) {
                som.volume = Math.max(0, volume * (1 - (decorrido - inicioDoFade) / fadeMs));
            }
        }, passo);

        this.temporizadores.set(nomeSom, id);
    },

    cancelarFade(nomeSom) {
        if (this.temporizadores.has(nomeSom)) {
            clearInterval(this.temporizadores.get(nomeSom));
            this.temporizadores.delete(nomeSom);
        }
    },

    cancelarFades() {
        [...this.temporizadores.keys()].forEach(n => this.cancelarFade(n));
    },

    parar(nomeSom) {
        const som = this.sons[nomeSom];
        this.cancelarFade(nomeSom);

        if (som) {
            som.pause();
            som.currentTime = 0;
            this.sonsPausados.delete(som);
        }
    },

    estaTocando(nomeSom) {
        const som = this.sons[nomeSom];
        return !!som && !som.paused && !som.ended;
    },

    pararTudo() {
        if (typeof pararMotor === 'function') pararMotor({ reiniciar: true });
        this.cancelarFades();

        Object.values(this.sons).forEach(som => {
            som.pause();
            som.currentTime = 0;
        });

        this.sonsPausados.clear();
    },

    pausarTudo() {
        if (typeof pausarMotor === 'function') pausarMotor();
        this.sonsPausados.clear();

        Object.values(this.sons).forEach(som => {
            if (!som.paused && !som.ended) {
                this.sonsPausados.add(som);
                som.pause();
            }
        });
    },

    retomarTudo() {
        if (this.mudo || !this.obterPreferenciaSom()) {
            this.sonsPausados.clear();
            return;
        }

        this.sonsPausados.forEach(som => {
            som.play().catch(erro => {
                console.log('Não foi possível retomar o áudio:', erro);
            });
        });

        this.sonsPausados.clear();
    }
};

// O carregador roda este arquivo depois do HTML pronto (o DOMContentLoaded já passou): nesse caso inicializa na hora
if (document.readyState === 'interactive' || document.readyState === 'complete') {
    gerenciadorAudio.inicializar();
} else {
    document.addEventListener('DOMContentLoaded', () => {
        gerenciadorAudio.inicializar();
    });
}

// Sirene da viatura: só inicia se ainda não estiver tocando, SEMPRE começando baixinha
function playPoliceSiren() {
    if (gerenciadorAudio.estaTocando('policia')) return;
    if (gerenciadorAudio.sonsPausados.size > 0) return;

    gerenciadorAudio.sons.policia.volume = AJUSTE_DE_SOM.sirene.volumeMinimo;
    gerenciadorAudio.tocar('policia', true);
}

function stopPoliceSiren() {
    gerenciadorAudio.parar('policia');
    gerenciadorAudio.sons.policia.volume = AJUSTE_DE_SOM.sirene.volumeMinimo;
}

// Volume da sirene conforme a distância da viatura: z = Z_FAR (acabou de surgir) → mínimo;
// z = PLAYER_Z (emparelhando com o jogador) → máximo. Função pura, sem efeito colateral.
function volumeDaSirenePorDistancia(z) {
    const a = AJUSTE_DE_SOM.sirene;
    const proximidade = Math.max(0, Math.min(1, (Z_FAR - z) / (Z_FAR - PLAYER_Z)));

    return a.volumeMinimo + (a.volumeMaximo - a.volumeMinimo) * Math.pow(proximidade, a.curva);
}

// Chamado a cada quadro: zMaisProxima = z da viatura mais próxima à frente (ou null se não há).
// O volume acompanha a distância com suavização; sem viatura, o som se apaga e para.
function atualizarVolumeDaSirene(zMaisProxima, dt = 1) {
    const som = gerenciadorAudio.sons.policia;
    const a = AJUSTE_DE_SOM.sirene;

    if (zMaisProxima === null) {
        if (!gerenciadorAudio.estaTocando('policia')) return;

        som.volume = Math.max(0, som.volume - som.volume * Math.min(1, a.descida * dt) - 0.002);
        if (som.volume <= 0.01) stopPoliceSiren();
        return;
    }

    const alvo = volumeDaSirenePorDistancia(zMaisProxima);
    const novo = som.volume + (alvo - som.volume) * Math.min(1, a.subida * dt);

    som.volume = Math.max(0, Math.min(1, novo));
}
//@@ARQUIVO js/audio/amostras.js
/* js/audio/amostras.js
   Efeitos sonoros GRAVADOS (arquivos em audio/sons/, licença CC0 — veja audio/sons/LICENCA-SONS.txt).

   Cada jogo chama tocarAmostra("id"); se o arquivo ainda não carregou (ou o navegador
   não consegue tocá-lo), devolve false e o jogo usa o som sintetizado de antes
   (audio/sintetizador.js). Assim nada fica mudo e nada quebra.

   Respeita a opção de som do jogo. Só carrega arquivos locais (funciona sem internet no Android).
*/

const PASTA_DE_AMOSTRAS = "audio/sons/";
const COPIAS_POR_AMOSTRA = 3;      // sons que se repetem (impacto, clique) podem tocar sobrepostos

// id do jogo -> nome do arquivo (sem .mp3)
const AMOSTRAS = {
  // Corrida
  comboDegrau1: "tone-step-1", comboDegrau2: "tone-step-2", comboDegrau3: "tone-step-3",
  comboDegrau4: "tone-step-4", comboDegrau5: "tone-step-5",
  comboPerdido: "notification-failure-fall",
  quaseColisaoVento: "whoosh-fast-medium", quaseColisaoDing: "tone-ding-high",
  powerNitro: "digital-power-up", powerEscudo: "shimmer-short-bright",
  powerLentidao: "digital-power-down", powerDobro: "money-coin-drop",
  escudoQuebrou: "foley-glass-touch",
  carroNovo: "notification-success-fanfare", missaoCumprida: "notification-success-ding-ding",

  // Tiro
  tiroTroca: "mechanical-latch-light", tiroGolpe: "impact-medium-hard", tiroDano: "impact-heavy-hard",
  tiroAcerto: "impact-light-hard", tiroItem: "notification-success-sparkle",
  tiroRecargaA: "mechanical-ratchet-light", tiroRecargaB: "mechanical-latch-heavy",
  tiroVazio: "click-latch-firm", tiroOnda: "boom-hit-soft",
  tiroFimA: "notification-failure-fall", tiroFimB: "bass-sub-drop-short",
  tiroArremesso: "swish-hard", tiroBomba: "click-snap-firm", tiroBip: "digital-blip-clear",
  tiroExplosao: "boom-hit-strong", tiroFacaNoAlvo: "impact-light-firm", tiroFacaNaParede: "click-snap-firm",

  // Defesa
  defImpacto: "impact-light-firm", defExplosao: "boom-hit-soft", defExplosaoGrande: "boom-hit-strong",
  defVazamento: "notification-failure-thud", defOnda: "boom-hit-soft", defChefe: "bass-rumble-short",
  defOndaVencida: "notification-success-chime", defConstruir: "mechanical-latch-heavy",
  defMelhorar: "notification-success-flourish", defVender: "money-coin-stack",
  defSemSucata: "notification-error-soft", defEscolher: "click-tap-firm",
  defLigar: "click-toggle-on-firm", defDesligar: "click-toggle-off-firm", defVelocidade: "click-rocker-firm",
  defComecar: "notification-success-clear", defFim: "notification-failure-fall", defGelo: "shimmer-short-sparkle",

  // Labirinto
  labChave: "notification-success-pluck", labPilha: "pop-large-in", labLanterna: "click-toggle-firm",
  labPortaTrancada: "mechanical-lock-heavy", labBatida: "impact-deep-soft", labSusto: "cinematic-slam-big",
  labPulo: "whoosh-fast-medium", labPouso: "impact-deep-soft",
  labLancar: "swish-hard", labIsca: "foley-glass-touch",
  labEsconder: "mechanical-latch-heavy", labSair: "mechanical-latch-light",
  labVitoria: "notification-success-fanfare", labGoteira: "props-drip",
};

// arquivo -> subpasta (avisos, impactos ou mecanismos)
const PASTA_DO_ARQUIVO = {
  "bass-rumble-short": "impactos",
  "bass-sub-drop-short": "impactos",
  "boom-hit-soft": "impactos",
  "boom-hit-strong": "impactos",
  "cinematic-slam-big": "impactos",
  "click-latch-firm": "mecanismos",
  "click-rocker-firm": "mecanismos",
  "click-snap-firm": "mecanismos",
  "click-tap-firm": "mecanismos",
  "click-toggle-firm": "mecanismos",
  "click-toggle-off-firm": "mecanismos",
  "click-toggle-on-firm": "mecanismos",
  "digital-blip-clear": "mecanismos",
  "digital-power-down": "mecanismos",
  "digital-power-up": "mecanismos",
  "foley-glass-touch": "impactos",
  "impact-deep-soft": "impactos",
  "impact-heavy-hard": "impactos",
  "impact-light-firm": "impactos",
  "impact-light-hard": "impactos",
  "impact-medium-hard": "impactos",
  "mechanical-latch-heavy": "mecanismos",
  "mechanical-latch-light": "mecanismos",
  "mechanical-lock-heavy": "mecanismos",
  "mechanical-ratchet-light": "mecanismos",
  "money-coin-drop": "avisos",
  "money-coin-stack": "avisos",
  "notification-error-soft": "avisos",
  "notification-failure-fall": "avisos",
  "notification-failure-thud": "avisos",
  "notification-success-chime": "avisos",
  "notification-success-clear": "avisos",
  "notification-success-ding-ding": "avisos",
  "notification-success-fanfare": "avisos",
  "notification-success-flourish": "avisos",
  "notification-success-pluck": "avisos",
  "notification-success-sparkle": "avisos",
  "pop-large-in": "mecanismos",
  "props-drip": "impactos",
  "shimmer-short-bright": "avisos",
  "shimmer-short-sparkle": "avisos",
  "swish-hard": "impactos",
  "tone-ding-high": "avisos",
  "tone-step-1": "avisos",
  "tone-step-2": "avisos",
  "tone-step-3": "avisos",
  "tone-step-4": "avisos",
  "tone-step-5": "avisos",
  "whoosh-fast-medium": "impactos",
};

const amostrasCarregadas = {};     // id -> { copias: [Audio], falhou: bool }

function carregarAmostra(id) {
  if (amostrasCarregadas[id]) return amostrasCarregadas[id];

  const registro = { copias: [], falhou: false };
  amostrasCarregadas[id] = registro;

  if (typeof Audio !== "function" || !AMOSTRAS[id]) {
    registro.falhou = true;
    return registro;
  }

  for (let i = 0; i < COPIAS_POR_AMOSTRA; i += 1) {
    try {
      const a = new Audio(`${PASTA_DE_AMOSTRAS}${PASTA_DO_ARQUIVO[AMOSTRAS[id]]}/${AMOSTRAS[id]}.mp3`);

      a.preload = "auto";
      a.preservesPitch = false;
      a.mozPreservesPitch = false;
      a.webkitPreservesPitch = false;
      if (typeof a.addEventListener === "function") a.addEventListener("error", () => { registro.falhou = true; });
      if (typeof a.load === "function") a.load();
      registro.copias.push(a);
    } catch (erro) {
      registro.falhou = true;
    }
  }

  return registro;
}

// Começa a baixar todos os arquivos (pequenos: ~350 KB no total); chamado no primeiro gesto do jogador
let carregamentoDasAmostrasIniciado = false;

function prepararAmostras() {
  if (carregamentoDasAmostrasIniciado) return;
  carregamentoDasAmostrasIniciado = true;

  try {
    Object.keys(AMOSTRAS).forEach(carregarAmostra);
  } catch (erro) {
    // sem áudio: os sons sintetizados continuam valendo
  }
}

// Toca uma amostra. Devolve true se tocou (ou foi agendada); false se o jogo deve usar o som sintetizado.
//   volume 0..1 · taxa = velocidade/tom (1 = normal) · atraso em segundos
function tocarAmostra(id, { volume = 1, taxa = 1, atraso = 0 } = {}) {
  if (typeof somLigado === "function" && !somLigado()) return true;      // som desligado: nada a tocar

  const registro = carregarAmostra(id);
  if (registro.falhou) return false;

  const pronta = registro.copias.find((a) => a.readyState >= 3);
  if (!pronta) return false;                                              // ainda carregando: usa o sintetizado

  const tocar = () => {
    try {
      const a = registro.copias.find((c) => c.paused || c.ended) || registro.copias[0];

      a.currentTime = 0;
      a.volume = Math.max(0, Math.min(1, volume));
      a.playbackRate = Math.max(0.25, Math.min(4, taxa));

      const p = a.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (erro) {
      // o som é um extra
    }
  };

  if (atraso > 0) setTimeout(tocar, atraso * 1000);
  else tocar();

  return true;
}
//@@ARQUIVO js/audio/sintetizador.js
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
//@@ARQUIVO js/audio/motor.js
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
//@@ARQUIVO js/tiro/dados/config.js
/* js/tiro/dados/config.js
   JOGO DE TIRO EM PRIMEIRA PESSOA (4.16.0) — dados (1/9): ajustes gerais (velocidades, vida, alcance) e a arma inicial.

   É um "raycaster" clássico: o mundo é uma grade, cada coluna da tela lança um raio e desenha a parede
   que ele encontra. Tudo é desenhado por código (nada de imagens), no Canvas 2D, e vive só em js/tiro/:
   não usa nada da corrida (só o idioma, o som e a tela de escolha). Nomes começam com TIRO/tiro.

   Os dados ficam na pasta js/tiro/dados/ (4.58.2): config · mapa · texturas-base · texturas-parede-a/b ·
   texturas-piso · sprites · sprites-pessoas · sprites-itens. Outros arquivos: motor.js (desenho 3D) ·
   inimigos.js (IA, ondas, itens) · entrada.js (teclado, mouse e toque) · jogo/ (partida, arma, HUD e telas)
*/

const TIRO = {
  alturaInterna: 340,          // altura mínima do desenho 3D (o canvas é esticado e suavizado)
  alturaMaxima: 720,           // teto de resolução: a altura segue a tela (e o pixel real do aparelho) até aqui
  qualidadeMinima: 0.5,        // o jogo baixa a resolução sozinho (até esta fração) se o aparelho engasgar
  larguraMinima: 190,
  larguraMaxima: 1280,
  fovBase: 0.66,               // tamanho do plano da câmera (campo de visão ≈ 66°)
  alcanceDoRaio: 40,

  jogador: {
    raio: 0.22,
    velocidade: 3.1,           // células por segundo
    giroTeclas: 2.3,           // radianos por segundo
    sensibilidadeMouse: 0.0024,
    sensibilidadeToque: 0.0062,
    sensibilidadeMouseV: 0.0012,   // olhar para cima/baixo (fração da altura da tela por pixel)
    sensibilidadeToqueV: 0.0030,
    giroVerticalTeclas: 0.9,
    inclinacaoMaxima: 0.5,          // quanto se pode olhar para cima/baixo (fração da altura da tela)
    vidaMaxima: 100,
  },

  // Armas: cada uma tem o seu pente e a sua reserva. Liberadas por onda (desbloqueio).
  armas: [
    { id: "pistola", chave: "tiro.armaPistola", desbloqueio: 1, carregador: 12, reservaInicial: 36, reservaMaxima: 96,
      cadencia: 0.26, dano: 34, recarga: 1.05, balas: 1, espalhamento: 0, alcance: 99, perfura: false,
      coice: 1, clarao: 1, cores: ["rgba(255,240,180,0.95)", "rgba(255,230,140,0.95)"] },
    { id: "escopeta", chave: "tiro.armaEscopeta", desbloqueio: 2, carregador: 6, reservaInicial: 12, reservaMaxima: 36,
      cadencia: 0.85, dano: 22, recarga: 1.7, balas: 7, espalhamento: 0.12, alcance: 8, perfura: false,
      coice: 2.2, clarao: 1.6, cores: ["rgba(255,210,150,0.95)", "rgba(255,170,70,0.95)"] },
    { id: "submetralhadora", chave: "tiro.armaSubmetralhadora", desbloqueio: 3, carregador: 30, reservaInicial: 60, reservaMaxima: 180,
      cadencia: 0.09, dano: 13, recarga: 1.5, balas: 1, espalhamento: 0.035, alcance: 99, perfura: false,
      coice: 0.45, clarao: 0.8, cores: ["rgba(255,250,200,0.95)", "rgba(255,220,100,0.95)"] },
    { id: "plasma", chave: "tiro.armaPlasma", desbloqueio: 5, carregador: 4, reservaInicial: 8, reservaMaxima: 24,
      cadencia: 1.0, dano: 120, recarga: 2.0, balas: 1, espalhamento: 0, alcance: 99, perfura: true,
      coice: 1.6, clarao: 1.5, cores: ["rgba(255,120,255,0.95)", "rgba(120,240,255,0.95)"] },
  ],

  ondas: {
    base: 3,
    porOnda: 2,
    vivosMaximo: 8,
    pausaEntreOndas: 3.2,
    distanciaMinimaDeNascimento: 7,
    intervaloDeNascimento: 0.9,
  },

  itens: {
    chanceDeSoltar: 0.3,
    municao: 12,
    vida: 25,
    raioDeColeta: 0.55,
  },

  inimigos: {
    drone: { vida: 34, velocidade: 1.9, raio: 0.3, dano: 8, alcanceDoGolpe: 0.75, recargaDoGolpe: 0.8, pontos: 100, escala: 0.82, elevacao: 0 },
    atirador: { vida: 68, velocidade: 1.05, raio: 0.28, dano: 9, distanciaIdeal: 5, alcance: 9.5, preparo: 0.55, recarga: 1.7, precisao: 0.62, pontos: 220, escala: 0.86, elevacao: 0 },
  },

  morte: 0.45,                  // duração da animação de morte (s)
  chaveDoRecorde: "retroTiroRecorde",
};

// Arma inicial (compatibilidade): a pistola
TIRO.arma = TIRO.armas[0];
//@@ARQUIVO js/tiro/dados/mapa.js
/* js/tiro/dados/mapa.js
   TIRO: o mapa 24 x 24 (paredes, início do jogador) e as funções que respondem "tem parede aqui?", "dá para andar?", "qual a distância até a parede?" e "há visão livre?".
*/

// Mapa 24 x 24. # tijolo · T painel técnico · N neon · M metal · . piso · S início do jogador
const TIRO_MAPA = [
  "########################",
  "#S.....................#",
  "#......................#",
  "#..TT..............TT..#",
  "#..TT..............TT..#",
  "#......MMM....MMM......#",
  "#......M........M......#",
  "#......M...NN...M......#",
  "#..........NN..........#",
  "#####..#..........#..###",
  "#......#...MM.....#....#",
  "#......N...MM.....N....#",
  "#..TT..#..........#.TT.#",
  "#..TT..#####..#####.TT.#",
  "#......................#",
  "#......................#",
  "#...MMM..........MMM...#",
  "#...M..............M...#",
  "#...M....TT..TT....M...#",
  "#........TT..TT........#",
  "#......................#",
  "#..N................N..#",
  "#......................#",
  "########################",
];

const TIRO_TIPOS_DE_PAREDE = { "#": 1, T: 2, N: 3, M: 4 };

// Cor (para o minimapa e quando a textura não existe) de cada tipo de parede
const TIRO_COR_DA_PAREDE = { 1: "#8a3b2e", 2: "#2c6f86", 3: "#d11b6a", 4: "#6b7380" };

// ----- Mapa -----

// Tipo de parede (1 a 4) na célula (cx, cy) do mapa; 0 = livre; fora do mapa conta como parede
function tiroParedeEm(cx, cy) {
  if (cy < 0 || cy >= TIRO_MAPA.length || cx < 0 || cx >= TIRO_MAPA[0].length) return 1;

  return TIRO_TIPOS_DE_PAREDE[TIRO_MAPA[cy][cx]] || 0;
}

// Onde o jogador começa: o centro da célula marcada com S no mapa
function tiroPosicaoInicial() {
  for (let y = 0; y < TIRO_MAPA.length; y++) {
    const x = TIRO_MAPA[y].indexOf("S");

    if (x >= 0) return { x: x + 0.5, y: y + 0.5 };
  }

  return { x: 1.5, y: 1.5 };
}

// Cabe um círculo de raio r em (x, y)? (testa a caixa em volta: simples e firme)
function tiroPodeAndar(x, y, r) {
  return !tiroParedeEm(Math.floor(x - r), Math.floor(y - r))
    && !tiroParedeEm(Math.floor(x + r), Math.floor(y - r))
    && !tiroParedeEm(Math.floor(x - r), Math.floor(y + r))
    && !tiroParedeEm(Math.floor(x + r), Math.floor(y + r));
}

// Distância até a primeira parede ao longo de (dx, dy) (vetor unitário), no máximo "maximo"
function tiroDistanciaAteParede(x, y, dx, dy, maximo = TIRO.alcanceDoRaio) {
  let mapaX = Math.floor(x);
  let mapaY = Math.floor(y);
  const deltaX = dx === 0 ? 1e30 : Math.abs(1 / dx);
  const deltaY = dy === 0 ? 1e30 : Math.abs(1 / dy);
  const passoX = dx < 0 ? -1 : 1;
  const passoY = dy < 0 ? -1 : 1;
  let ladoX = dx < 0 ? (x - mapaX) * deltaX : (mapaX + 1 - x) * deltaX;
  let ladoY = dy < 0 ? (y - mapaY) * deltaY : (mapaY + 1 - y) * deltaY;
  let distancia = 0;

  while (distancia < maximo) {
    if (ladoX < ladoY) {
      distancia = ladoX;
      ladoX += deltaX;
      mapaX += passoX;
    } else {
      distancia = ladoY;
      ladoY += deltaY;
      mapaY += passoY;
    }

    if (tiroParedeEm(mapaX, mapaY)) return Math.min(distancia, maximo);
  }

  return maximo;
}

// Há linha de visão livre entre dois pontos?
function tiroTemVisao(x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const d = Math.hypot(dx, dy);

  if (d < 1e-6) return true;

  return tiroDistanciaAteParede(x0, y0, dx / d, dy / d, d) >= d - 1e-6;
}
//@@ARQUIVO js/tiro/dados/texturas-base.js
/* js/tiro/dados/texturas-base.js
   TIRO: ferramentas das texturas (tamanho 128 x 128, canvas escondido, sorteio com semente, grãos de sujeira e sombra nas bordas).
*/

// ----- Texturas das paredes, piso e teto (desenhadas uma vez, 128 x 128, com relevo e desgaste) -----

const TIRO_TEXTURA = 128;
let tiroTexturas = null;
let tiroTexturasDePiso = null;      // { piso: Uint8ClampedArray, teto: Uint8ClampedArray } (RGBA 128x128)

// Cria um canvas escondido do tamanho pedido
function tiroNovaTela(largura, altura) {
  const c = document.createElement("canvas");

  c.width = largura;
  c.height = altura;

  return c;
}

// Sorteio com semente: as texturas são sempre iguais
function tiroSorteio(semente) {
  let a = semente >>> 0;

  return () => {
    a = (a + 0x6d2b79f5) >>> 0;

    let t = a;

    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Grãos de sujeira/ruído por cima (claros e escuros)
function tiroGraos(g, sorteio, quantidade, forca, x0 = 0, y0 = 0, w = TIRO_TEXTURA, h = TIRO_TEXTURA) {
  for (let i = 0; i < quantidade; i++) {
    const claro = sorteio() > 0.5;

    g.fillStyle = claro ? `rgba(255,255,255,${(sorteio() * forca).toFixed(3)})` : `rgba(0,0,0,${(sorteio() * forca * 1.4).toFixed(3)})`;
    g.fillRect(x0 + sorteio() * w, y0 + sorteio() * h, 1 + sorteio() * 1.6, 1 + sorteio() * 1.6);
  }
}

// Escurece o alto e o pé da parede (oclusão ambiente): dá volume na junção com piso e teto
function tiroEscurecerBordas(g) {
  const gr = g.createLinearGradient(0, 0, 0, TIRO_TEXTURA);

  gr.addColorStop(0, "rgba(0,0,0,0.32)");
  gr.addColorStop(0.12, "rgba(0,0,0,0)");
  gr.addColorStop(0.8, "rgba(0,0,0,0)");
  gr.addColorStop(1, "rgba(0,0,0,0.42)");
  g.fillStyle = gr;
  g.fillRect(0, 0, TIRO_TEXTURA, TIRO_TEXTURA);
}
//@@ARQUIVO js/tiro/dados/texturas-parede-a.js
/* js/tiro/dados/texturas-parede-a.js
   TIRO: texturas de parede (1/2): tijolo e painel técnico.
*/

// Textura 1: tijolo à vista, com argamassa, rachaduras e manchas
function tiroTexturaTijolo() {
  let c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
  let g = c.getContext("2d");
  let r = tiroSorteio(11);

  g.fillStyle = "#4a403b";
  g.fillRect(0, 0, 128, 128);
  tiroGraos(g, r, 500, 0.18);

  for (let linha = 0; linha < 8; linha++) {
    const deslocamento = linha % 2 ? 0 : 16;

    for (let b = -1; b < 5; b++) {
      const x = b * 32 + deslocamento + 1.5;
      const y = linha * 16 + 1.5;
      const tom = 0.82 + r() * 0.36;
      const gr = g.createLinearGradient(0, y, 0, y + 13);

      gr.addColorStop(0, `rgb(${Math.round(176 * tom)},${Math.round(82 * tom)},${Math.round(58 * tom)})`);
      gr.addColorStop(1, `rgb(${Math.round(130 * tom)},${Math.round(56 * tom)},${Math.round(40 * tom)})`);
      g.fillStyle = gr;
      g.fillRect(x, y, 29, 13);
      g.fillStyle = "rgba(255,210,170,0.28)";
      g.fillRect(x, y, 29, 1.4);
      g.fillStyle = "rgba(0,0,0,0.3)";
      g.fillRect(x, y + 11.6, 29, 1.4);
      tiroGraos(g, r, 22, 0.35, x, y, 29, 13);
    }
  }

  // mancha de umidade escorrendo e uma rachadura
  const mancha = g.createLinearGradient(0, 0, 0, 128);

  mancha.addColorStop(0, "rgba(0,0,0,0.25)");
  mancha.addColorStop(0.5, "rgba(0,0,0,0)");
  g.fillStyle = mancha;
  g.fillRect(70, 0, 26, 128);
  g.strokeStyle = "rgba(20,8,6,0.7)";
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(40, 34); g.lineTo(46, 46); g.lineTo(42, 58); g.lineTo(50, 70);
  g.stroke();
  tiroEscurecerBordas(g);

  return c;
}

// Textura 2: painel técnico azul com tela, aletas e parafusos
function tiroTexturaPainel() {
  c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
  g = c.getContext("2d");
  r = tiroSorteio(22);
  g.fillStyle = "#12303e";
  g.fillRect(0, 0, 128, 128);
  tiroGraos(g, r, 300, 0.12);

  const placa = g.createLinearGradient(0, 4, 0, 124);

  placa.addColorStop(0, "#3a8aa6");
  placa.addColorStop(1, "#1f5368");
  g.fillStyle = placa;
  g.fillRect(5, 5, 118, 118);
  g.fillStyle = "rgba(255,255,255,0.25)";
  g.fillRect(5, 5, 118, 1.6);
  g.fillStyle = "rgba(0,0,0,0.35)";
  g.fillRect(5, 121.4, 118, 1.6);
  g.fillRect(63, 5, 2, 118);

  // tela
  g.fillStyle = "#05161d";
  g.fillRect(12, 14, 46, 38);
  g.fillStyle = "#0b3a48";
  g.fillRect(14, 16, 42, 34);
  g.strokeStyle = "#37f2ff";
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(16, 42); g.lineTo(24, 32); g.lineTo(32, 38); g.lineTo(42, 22); g.lineTo(54, 30);
  g.stroke();
  g.fillStyle = "rgba(55,242,255,0.12)";

  for (let y = 16; y < 50; y += 3) g.fillRect(14, y, 42, 1);

  // aletas de ventilação
  for (let i = 0; i < 7; i++) {
    g.fillStyle = "#0a232d";
    g.fillRect(72, 16 + i * 8, 44, 4);
    g.fillStyle = "rgba(255,255,255,0.18)";
    g.fillRect(72, 20 + i * 8, 44, 1);
  }

  // luzes de status e parafusos
  g.fillStyle = "#37f27a"; g.fillRect(14, 64, 6, 6);
  g.fillStyle = "#ffd23f"; g.fillRect(24, 64, 6, 6);
  g.fillStyle = "#ff2e63"; g.fillRect(34, 64, 6, 6);
  g.fillStyle = "#0a232d"; g.fillRect(12, 80, 44, 36);
  g.fillStyle = "#37f2ff"; g.fillRect(16, 86, 34, 3); g.fillRect(16, 94, 22, 3); g.fillRect(16, 102, 28, 3);

  for (const [sx, sy] of [[9, 9], [119, 9], [9, 119], [119, 119]]) {
    g.fillStyle = "#cfe3ea"; g.beginPath(); g.arc(sx, sy, 2.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#44606b"; g.fillRect(sx - 1.5, sy - 0.4, 3, 0.8);
  }

  tiroGraos(g, r, 120, 0.2);
  tiroEscurecerBordas(g);

  return c;
}
//@@ARQUIVO js/tiro/dados/texturas-parede-b.js
/* js/tiro/dados/texturas-parede-b.js
   TIRO: texturas de parede (2/2): neon e metal, e a função que cria as quatro.
*/

// Textura 3: painel com tubos de neon rosa (emissivos, com brilho em volta)
function tiroTexturaNeon() {
  c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
  g = c.getContext("2d");
  r = tiroSorteio(33);
  g.fillStyle = "#170a1d";
  g.fillRect(0, 0, 128, 128);
  tiroGraos(g, r, 300, 0.1);

  for (const nx of [20, 108]) {
    const halo = g.createLinearGradient(nx - 22, 0, nx + 22, 0);

    halo.addColorStop(0, "rgba(255,46,138,0)");
    halo.addColorStop(0.5, "rgba(255,46,138,0.5)");
    halo.addColorStop(1, "rgba(255,46,138,0)");
    g.fillStyle = halo;
    g.fillRect(nx - 22, 0, 44, 128);
    g.fillStyle = "#ff2e8a";
    g.fillRect(nx - 3, 0, 6, 128);
    g.fillStyle = "#ffe3f1";
    g.fillRect(nx - 1, 0, 2, 128);
  }

  g.fillStyle = "#2a1030";
  g.fillRect(36, 16, 56, 96);
  g.fillStyle = "#3d1844";
  g.fillRect(39, 19, 50, 90);
  g.fillStyle = "#ff2e8a";
  g.fillRect(44, 56, 40, 4);
  g.fillStyle = "rgba(255,46,138,0.35)";
  g.fillRect(44, 52, 40, 12);
  g.fillStyle = "#37f2ff";
  g.fillRect(48, 82, 32, 2);
  g.fillRect(48, 90, 20, 2);
  tiroGraos(g, r, 100, 0.2);
  tiroEscurecerBordas(g);

  return c;
}

// Textura 4: chapas de metal escovado com rebites, arranhões e ferrugem
function tiroTexturaMetal() {
  c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
  g = c.getContext("2d");
  r = tiroSorteio(44);
  g.fillStyle = "#2c3038";
  g.fillRect(0, 0, 128, 128);

  for (const [py, ph] of [[3, 57], [68, 57]]) {
    const chapa = g.createLinearGradient(0, py, 0, py + ph);

    chapa.addColorStop(0, "#8a93a2");
    chapa.addColorStop(0.5, "#6a7280");
    chapa.addColorStop(1, "#555c69");
    g.fillStyle = chapa;
    g.fillRect(3, py, 122, ph);
    g.fillStyle = "rgba(255,255,255,0.3)";
    g.fillRect(3, py, 122, 1.4);
    g.fillStyle = "rgba(0,0,0,0.35)";
    g.fillRect(3, py + ph - 1.4, 122, 1.4);

    // escovado: linhas horizontais finas
    for (let i = 0; i < 90; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)";
      g.fillRect(3 + r() * 100, py + r() * ph, 8 + r() * 30, 1);
    }

    // ferrugem pingando perto dos rebites
    const ferrugem = g.createLinearGradient(0, py, 0, py + ph);

    ferrugem.addColorStop(0, "rgba(140,70,30,0.35)");
    ferrugem.addColorStop(0.5, "rgba(140,70,30,0)");
    g.fillStyle = ferrugem;
    g.fillRect(14 + r() * 90, py, 10, ph);
  }

  for (const [rx, ry] of [[10, 10], [118, 10], [10, 55], [118, 55], [10, 75], [118, 75], [10, 120], [118, 120]]) {
    const rb = g.createRadialGradient(rx - 0.8, ry - 0.8, 0.3, rx, ry, 3.2);

    rb.addColorStop(0, "#f2f5fa");
    rb.addColorStop(1, "#4a505b");
    g.fillStyle = rb;
    g.beginPath(); g.arc(rx, ry, 3.2, 0, Math.PI * 2); g.fill();
  }

  g.strokeStyle = "rgba(255,255,255,0.18)";
  g.lineWidth = 0.8;

  for (let i = 0; i < 6; i++) {
    const sx = r() * 110;
    const sy = r() * 120;

    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 14 + r() * 16, sy + 4 + r() * 10); g.stroke();
  }

  tiroGraos(g, r, 260, 0.18);
  tiroEscurecerBordas(g);

  return c;
}

// Cria (uma vez) as 4 texturas de parede, indexadas pelo tipo (1 tijolo, 2 painel, 3 neon, 4 metal)
function tiroCriarTexturas() {
  if (tiroTexturas) return tiroTexturas;

  tiroTexturas = {};

  try {
    tiroTexturas[1] = tiroTexturaTijolo();
    tiroTexturas[2] = tiroTexturaPainel();
    tiroTexturas[3] = tiroTexturaNeon();
    tiroTexturas[4] = tiroTexturaMetal();
  } catch (erro) {
    tiroTexturas = {};     // sem textura: o motor usa cor lisa
  }

  return tiroTexturas;
}
//@@ARQUIVO js/tiro/dados/texturas-piso.js
/* js/tiro/dados/texturas-piso.js
   TIRO: textura do piso (laje de concreto) e do teto (placas com faixas de luz).
*/

// Piso (laje de concreto com juntas e manchas) e teto (placas com faixas de luz): lidos pixel a pixel pelo motor
function tiroCriarTexturasDePiso() {
  if (tiroTexturasDePiso) return tiroTexturasDePiso;

  tiroTexturasDePiso = {};

  try {
    let c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
    let g = c.getContext("2d");
    let r = tiroSorteio(55);

    g.fillStyle = "#3d414d";
    g.fillRect(0, 0, 128, 128);
    tiroGraos(g, r, 1400, 0.16);

    for (let i = 0; i < 6; i++) {
      const mancha = g.createRadialGradient(r() * 128, r() * 128, 2, r() * 128, r() * 128, 30);

      mancha.addColorStop(0, "rgba(0,0,0,0.12)");
      mancha.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = mancha;
      g.fillRect(0, 0, 128, 128);
    }

    g.fillStyle = "rgba(0,0,0,0.65)";
    g.fillRect(0, 0, 128, 2.5);
    g.fillRect(0, 0, 2.5, 128);
    g.fillStyle = "rgba(255,255,255,0.14)";
    g.fillRect(0, 2.5, 128, 1.2);
    g.fillRect(2.5, 0, 1.2, 128);
    tiroTexturasDePiso.piso = g.getImageData(0, 0, 128, 128).data;

    c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
    g = c.getContext("2d");
    r = tiroSorteio(66);
    g.fillStyle = "#1d2132";
    g.fillRect(0, 0, 128, 128);
    tiroGraos(g, r, 700, 0.12);
    g.fillStyle = "rgba(0,0,0,0.7)";
    g.fillRect(0, 0, 128, 2.5);
    g.fillRect(0, 0, 2.5, 128);

    // luminária: faixa clara no meio da placa
    const luz = g.createLinearGradient(0, 40, 0, 88);

    luz.addColorStop(0, "#9fb8d6");
    luz.addColorStop(0.5, "#f2f8ff");
    luz.addColorStop(1, "#9fb8d6");
    g.fillStyle = luz;
    g.fillRect(24, 48, 80, 32);
    g.strokeStyle = "#0b0d16";
    g.lineWidth = 2;
    g.strokeRect(24, 48, 80, 32);
    tiroTexturasDePiso.teto = g.getImageData(0, 0, 128, 128).data;
  } catch (erro) {
    tiroTexturasDePiso = {};    // sem textura: o motor usa o degradê simples
  }

  return tiroTexturasDePiso;
}
//@@ARQUIVO js/tiro/dados/sprites.js
/* js/tiro/dados/sprites.js
   TIRO: desenho dos inimigos e itens em 128 x 128, guardado em cache.
*/

// ----- Desenhos (sprites) dos inimigos e itens: pintados em 64 x 64 e guardados em 128 x 128, em cache -----

const TIRO_SPRITE = 128;
const tiroCacheDeSprites = new Map();

// Devolve o desenho (canvas 128x128) de um inimigo ou item, pintando só na primeira vez (fica em cache)
function tiroSprite(tipo, quadro, ferido, sombra = 0) {
  const chave = `${tipo}:${quadro}:${ferido ? 1 : 0}:${sombra}`;

  if (tiroCacheDeSprites.has(chave)) return tiroCacheDeSprites.get(chave);

  const c = tiroNovaTela(TIRO_SPRITE, TIRO_SPRITE);

  try {
    const g = c.getContext("2d");

    g.scale(TIRO_SPRITE / 64, TIRO_SPRITE / 64);

    // Quadro 4 = agachado: a mesma pessoa, mais baixa e um pouco mais larga, com os pés no chão
    const agachado = quadro === 4;

    if (agachado) {
      g.save();
      g.translate(-2, 64 * 0.36);
      g.scale(1.07, 0.64);
    }

    if (tipo === "drone") tiroPintarDrone(g, agachado ? 0 : quadro);
    else if (tipo === "atirador") tiroPintarAtirador(g, agachado ? 0 : quadro);
    else if (tipo === "municao") tiroPintarCaixaDeMunicao(g);
    else if (tipo === "vida") tiroPintarKitDeVida(g);
    else tiroPintarItemDaMochila(g, tipo, quadro);

    if (agachado) g.restore();

    if (ferido) {
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = "rgba(255,255,255,0.7)";
      g.fillRect(0, 0, 64, 64);
      g.globalCompositeOperation = "source-over";
    }

    // Longe = mais escuro, na mesma cor da névoa do cenário
    if (sombra > 0) {
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = `rgba(5,8,18,${(sombra * 0.2).toFixed(2)})`;
      g.fillRect(0, 0, 64, 64);
      g.globalCompositeOperation = "source-over";
    }
  } catch (erro) {
    // sem desenho: o motor desenha um bloco liso
  }

  tiroCacheDeSprites.set(chave, c);

  return c;
}
//@@ARQUIVO js/tiro/dados/sprites-pessoas.js
/* js/tiro/dados/sprites-pessoas.js
   TIRO: desenho das pessoas (capanga e soldado): contorno, cabeça, corpo caído, capanga e soldado.
*/

// Os dois inimigos são pessoas, vistas de frente: o CAPANGA ("drone" no código) corre e bate; o SOLDADO
// ("atirador") mira de longe. Quadros: 0 e 1 = andando · 2 = ataque · 3 = caído.
function tiroPoligono(g, pontos, cor, contorno = "rgba(0,0,0,0.55)") {
  g.beginPath();
  pontos.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fillStyle = cor;
  g.fill();
  g.lineWidth = 1;
  g.strokeStyle = contorno;
  g.stroke();
}

function tiroPintarCabeca(g, cx, cy, quadro, soldado) {
  // pescoço e rosto
  g.fillStyle = "#c58f68";
  g.fillRect(cx - 2, cy + 6, 4, 4);
  g.fillStyle = "#e3b08a";
  g.beginPath();
  g.ellipse(cx, cy, 6.5, 7.5, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "rgba(120,60,30,0.25)";
  g.beginPath();
  g.ellipse(cx + 3, cy + 1, 3.5, 6.5, 0, 0, Math.PI * 2);
  g.fill();

  // sobrancelhas bravas, olhos e boca
  g.strokeStyle = "#2a1a12";
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(cx - 5, cy - 3.5); g.lineTo(cx - 1, cy - 1.5);
  g.moveTo(cx + 5, cy - 3.5); g.lineTo(cx + 1, cy - 1.5);
  g.stroke();
  g.fillStyle = quadro === 2 ? "#ffffff" : "#1b1b22";
  g.fillRect(cx - 4, cy - 1, 2.6, 2.4);
  g.fillRect(cx + 1.4, cy - 1, 2.6, 2.4);
  g.fillStyle = "#6b2420";
  g.fillRect(cx - 2, cy + 3.5, 4, quadro === 2 ? 2.6 : 1.2);

  if (soldado) {
    // capacete verde com viseira e jugular
    g.fillStyle = "#4b5d3a";
    g.beginPath();
    g.ellipse(cx, cy - 2.5, 8, 6.2, 0, Math.PI, 0);
    g.fill();
    g.fillStyle = "#33432a";
    g.fillRect(cx - 8.4, cy - 3, 16.8, 2.4);
    g.fillStyle = "#6f8457";
    g.beginPath();
    g.ellipse(cx - 2, cy - 5.5, 3.4, 1.4, -0.3, 0, Math.PI * 2);
    g.fill();
  } else {
    // touca preta e faixa vermelha
    g.fillStyle = "#23232c";
    g.beginPath();
    g.ellipse(cx, cy - 3, 7.4, 5.6, 0, Math.PI, 0);
    g.fill();
    g.fillStyle = "#c4252f";
    g.fillRect(cx - 7.2, cy - 3.6, 14.4, 2.2);
  }
}

function tiroPintarCaido(g, soldado) {
  // pessoa deitada no chão
  g.fillStyle = "rgba(0,0,0,0.35)";
  g.beginPath();
  g.ellipse(32, 58, 26, 4, 0, 0, Math.PI * 2);
  g.fill();
  tiroPoligono(g, [[16, 46], [46, 44], [50, 56], [16, 56]], soldado ? "#56683f" : "#a8262f");
  tiroPoligono(g, [[44, 47], [60, 50], [60, 56], [46, 56]], soldado ? "#3b4a2f" : "#2c3e6b");
  g.fillStyle = soldado ? "#14110d" : "#f2f2f2";
  g.fillRect(58, 52, 5, 4);
  g.fillStyle = "#e3b08a";
  g.beginPath();
  g.arc(11, 50, 7, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = soldado ? "#4b5d3a" : "#23232c";
  g.beginPath();
  g.arc(11, 47, 7, Math.PI, 0);
  g.fill();
  g.fillStyle = "#b01020";
  g.beginPath();
  g.arc(24, 51, 5, 0, Math.PI * 2);
  g.fill();
}

function tiroPintarDrone(g, quadro) {
  if (quadro === 3) return tiroPintarCaido(g, false);

  const passo = quadro === 1 ? 4 : 0;

  // pernas (jeans) e tênis
  tiroPoligono(g, [[23, 41], [32, 41], [31, 61 - passo], [22, 61 - passo]], "#2c3e6b");
  tiroPoligono(g, [[32, 41], [41, 41], [42, 61 + passo - 4], [33, 61 + passo - 4]], "#34497e");
  g.fillStyle = "#f2f2f2";
  g.fillRect(20, 60 - passo, 12, 3);
  g.fillRect(32, 57 + passo, 12, 3);

  // braços: em guarda; no ataque, os punhos vêm para cima de quem olha
  if (quadro === 2) {
    tiroPoligono(g, [[17, 22], [22, 24], [22, 33], [18, 33]], "#8e1d26");
    tiroPoligono(g, [[47, 22], [42, 24], [42, 33], [46, 33]], "#8e1d26");
    g.fillStyle = "#e3b08a";
    g.beginPath(); g.arc(20, 36, 6, 0, Math.PI * 2); g.arc(44, 36, 6, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(0,0,0,0.5)"; g.lineWidth = 1;
    g.beginPath(); g.arc(20, 36, 6, 0, Math.PI * 2); g.arc(44, 36, 6, 0, Math.PI * 2); g.stroke();
  } else {
    tiroPoligono(g, [[16, 22], [22, 23], [21, 38 - passo], [15, 37 - passo]], "#8e1d26");
    tiroPoligono(g, [[48, 22], [42, 23], [43, 36 + passo], [49, 35 + passo]], "#8e1d26");
    g.fillStyle = "#e3b08a";
    g.beginPath(); g.arc(18, 39 - passo, 3.4, 0, Math.PI * 2); g.arc(46, 38 + passo, 3.4, 0, Math.PI * 2); g.fill();
  }

  // moletom vermelho
  tiroPoligono(g, [[20, 21], [44, 21], [43, 42], [21, 42]], "#b3262e");
  g.fillStyle = "#8a1b23";
  g.fillRect(21, 36, 22, 6);
  g.fillStyle = "#e8c8c8";
  g.fillRect(31, 22, 1.4, 9);
  g.fillRect(34, 22, 1.4, 9);

  tiroPintarCabeca(g, 32, 11, quadro, false);
}

function tiroPintarAtirador(g, quadro) {
  if (quadro === 3) return tiroPintarCaido(g, true);

  const passo = quadro === 1 ? 3 : 0;

  // pernas de camuflado e coturnos
  tiroPoligono(g, [[23, 41], [32, 41], [31, 60 - passo], [22, 60 - passo]], "#3b4a2f");
  tiroPoligono(g, [[32, 41], [41, 41], [42, 60 + passo - 3], [33, 60 + passo - 3]], "#44563a");
  g.fillStyle = "#16130f";
  g.fillRect(20, 59 - passo, 13, 4);
  g.fillRect(32, 56 + passo, 13, 4);

  // colete
  tiroPoligono(g, [[19, 21], [45, 21], [44, 43], [20, 43]], "#56683f");
  tiroPoligono(g, [[24, 23], [40, 23], [39, 37], [25, 37]], "#6c8150");
  g.fillStyle = "#2b2a24";
  g.fillRect(20, 39, 24, 3);
  g.fillStyle = "#cfc27a";
  g.fillRect(27, 25, 4, 3);
  g.fillRect(33, 25, 4, 3);

  // braços esticados segurando o fuzil, que aponta para quem olha
  tiroPoligono(g, [[15, 22], [21, 23], [30, 34], [26, 38]], "#4b5d3a");
  tiroPoligono(g, [[49, 22], [43, 23], [36, 33], [40, 37]], "#4b5d3a");
  tiroPoligono(g, [[27, 26], [38, 26], [40, 40], [25, 40]], "#26282d");
  tiroPoligono(g, [[29, 28], [36, 28], [37, 38], [28, 38]], "#3c4048");
  g.fillStyle = "#e3b08a";
  g.beginPath(); g.arc(28, 37, 3, 0, Math.PI * 2); g.arc(37, 36, 3, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#07080a";
  g.beginPath(); g.arc(32.5, 29, 3.4, 0, Math.PI * 2); g.fill();

  tiroPintarCabeca(g, 32, 11, quadro, true);

  // clarão do tiro na boca do fuzil
  if (quadro === 2) {
    g.fillStyle = "#ffd23f";
    g.beginPath();

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = i % 2 === 0 ? 11 : 4;

      g.lineTo(32.5 + Math.cos(a) * r, 29 + Math.sin(a) * r);
    }

    g.closePath();
    g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath(); g.arc(32.5, 29, 3.4, 0, Math.PI * 2); g.fill();
  }
}
//@@ARQUIVO js/tiro/dados/sprites-itens.js
/* js/tiro/dados/sprites-itens.js
   TIRO: desenho dos itens de chão (caixa de munição e kit de vida).
*/

// Caixa de munição amarela (item de chão)
function tiroPintarCaixaDeMunicao(g) {
  g.fillStyle = "#3a3320";
  g.fillRect(14, 30, 36, 24);
  g.fillStyle = "#ffd23f";
  g.fillRect(16, 32, 32, 20);
  g.fillStyle = "#3a3320";

  for (let i = 0; i < 4; i++) g.fillRect(20 + i * 7, 36, 3, 12);

  g.fillStyle = "#ffffff";
  g.fillRect(16, 32, 32, 2);
}

// Kit de vida: caixa branca com cruz vermelha (item de chão)
function tiroPintarKitDeVida(g) {
  g.fillStyle = "#3a1a1a";
  g.fillRect(14, 28, 36, 26);
  g.fillStyle = "#f4f4f4";
  g.fillRect(16, 30, 32, 22);
  g.fillStyle = "#e0245e";
  g.fillRect(29, 33, 6, 16);
  g.fillRect(24, 38, 16, 6);
}
//@@ARQUIVO js/tiro/motor.js
/* js/tiro/motor.js
   MOTOR 3D (raycasting): desenha paredes, piso, teto e os "sprites" (inimigos e itens) de um ponto de vista
   em primeira pessoa. Só desenha: não muda o estado do jogo.
*/

let tiroProfundidade = [];    // distância da parede em cada coluna (para esconder sprites atrás delas)

function tiroDirecao(jogo) {
  return { x: Math.cos(jogo.ang), y: Math.sin(jogo.ang) };
}

// Plano da câmera (perpendicular à direção, para a direita). Telas estreitas (celular em pé) enxergam menos de lado.
function tiroPlano(jogo, largura, altura) {
  const proporcao = largura / altura;
  const comprimento = TIRO.fovBase * Math.max(0.5, Math.min(1.3, proporcao / 1.78));

  return { x: -Math.sin(jogo.ang) * comprimento, y: Math.cos(jogo.ang) * comprimento };
}

// Cor da névoa (azul-noite): paredes, piso, teto e inimigos distantes se misturam com ela
const TIRO_NEVOA = { r: 5, g: 8, b: 18 };

let tiroBufferDePiso = null;

// 41 degraus de sombra prontos (evita montar um texto de cor por coluna a cada quadro)
const tiroSombras = [];

for (let n = 0; n <= 40; n++) tiroSombras.push(`rgba(${TIRO_NEVOA.r},${TIRO_NEVOA.g},${TIRO_NEVOA.b},${(n / 40).toFixed(3)})`);

// Piso e teto texturizados, em perspectiva (lançamento de raios por linha), na metade da resolução e depois
// esticados e suavizados: barato e com visual de piso de verdade. Devolve false se o navegador não deixar.
function tiroDesenharPisoETeto(ctx, W, H, jogo, deslocamento) {
  const tex = tiroCriarTexturasDePiso();

  if (!tex.piso || !tex.teto) return false;

  const W2 = Math.ceil(W / 2);
  const H2 = Math.ceil(H / 2);

  if (!tiroBufferDePiso || tiroBufferDePiso.w !== W2 || tiroBufferDePiso.h !== H2) {
    const tela = tiroNovaTela(W2, H2);
    const c2 = tela.getContext("2d");
    const img = c2 && c2.createImageData ? c2.createImageData(W2, H2) : null;

    if (!img || !img.data) return false;

    tiroBufferDePiso = { w: W2, h: H2, tela, c2, img };
  }

  const { img, c2, tela } = tiroBufferDePiso;
  const d = img.data;
  const dir = tiroDirecao(jogo);
  const plano = tiroPlano(jogo, W, H);
  const esqX = dir.x - plano.x;
  const esqY = dir.y - plano.y;
  const difX = (dir.x + plano.x) - esqX;
  const difY = (dir.y + plano.y) - esqY;
  const meio = H / 2 + deslocamento;
  const flash = jogo.clarao > 0 ? (0.4 * jogo.clarao) / 0.07 : 0;
  const T = TIRO_TEXTURA;

  for (let y2 = 0; y2 < H2; y2++) {
    const p = y2 * 2 + 1 - meio;
    const ehPiso = p > 0;
    const ap = Math.abs(p);
    let desvio = y2 * W2 * 4;

    if (ap < 1.5) {
      for (let x2 = 0; x2 < W2; x2++, desvio += 4) {
        d[desvio] = 8; d[desvio + 1] = 11; d[desvio + 2] = 24; d[desvio + 3] = 255;
      }

      continue;
    }

    const dist = (0.5 * H) / ap;
    const passoX = (dist * difX) / W2;
    const passoY = (dist * difY) / W2;
    let fx = jogo.x + dist * esqX;
    let fy = jogo.y + dist * esqY;
    let luz = Math.max(0.05, 1 - dist / 15);

    luz = Math.min(1, luz + flash / (1 + dist * 0.5));

    if (!ehPiso) luz *= 0.92;

    const fr = TIRO_NEVOA.r * (1 - luz);
    const fg = TIRO_NEVOA.g * (1 - luz);
    const fb = TIRO_NEVOA.b * (1 - luz);
    const tabela = ehPiso ? tex.piso : tex.teto;

    for (let x2 = 0; x2 < W2; x2++, desvio += 4) {
      const tx = ((fx - Math.floor(fx)) * T) | 0;
      const ty = ((fy - Math.floor(fy)) * T) | 0;
      const i = (ty * T + tx) * 4;

      d[desvio] = tabela[i] * luz + fr;
      d[desvio + 1] = tabela[i + 1] * luz + fg;
      d[desvio + 2] = tabela[i + 2] * luz + fb;
      d[desvio + 3] = 255;
      fx += passoX;
      fy += passoY;
    }
  }

  c2.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(tela, 0, 0, W2, H2, 0, 0, W, H);

  return true;
}

function tiroDesenharCenario(ctx, W, H, jogo, deslocamento) {
  if (tiroDesenharPisoETeto(ctx, W, H, jogo, deslocamento)) return;

  // Sem permissão para ler pixels: teto e piso em degradê
  const meio = Math.round(H / 2 + deslocamento);
  const teto = ctx.createLinearGradient(0, 0, 0, meio);

  teto.addColorStop(0, "#05060f");
  teto.addColorStop(1, "#1b1d3a");
  ctx.fillStyle = teto;
  ctx.fillRect(0, 0, W, meio);

  const piso = ctx.createLinearGradient(0, meio, 0, H);

  piso.addColorStop(0, "#14152a");
  piso.addColorStop(1, "#33343f");
  ctx.fillStyle = piso;
  ctx.fillRect(0, meio, W, H - meio);
}

function tiroDesenharParedes(ctx, W, H, jogo, deslocamento) {
  const dir = tiroDirecao(jogo);
  const plano = tiroPlano(jogo, W, H);
  const texturas = tiroCriarTexturas();
  const flash = jogo.clarao > 0 ? (0.4 * jogo.clarao) / 0.07 : 0;

  ctx.imageSmoothingEnabled = true;
  tiroProfundidade.length = W;

  let ultimoNivel = -1;

  // Telas muito largas: colunas de 2 px (metade das chamadas de desenho, ainda o dobro da nitidez de antes)
  const faixa = W > 900 ? 2 : 1;

  for (let x = 0; x < W; x += faixa) {
    const camera = (2 * (x + faixa / 2)) / W - 1;
    const raioX = dir.x + plano.x * camera;
    const raioY = dir.y + plano.y * camera;

    let mapaX = Math.floor(jogo.x);
    let mapaY = Math.floor(jogo.y);
    const deltaX = raioX === 0 ? 1e30 : Math.abs(1 / raioX);
    const deltaY = raioY === 0 ? 1e30 : Math.abs(1 / raioY);
    const passoX = raioX < 0 ? -1 : 1;
    const passoY = raioY < 0 ? -1 : 1;
    let ladoX = raioX < 0 ? (jogo.x - mapaX) * deltaX : (mapaX + 1 - jogo.x) * deltaX;
    let ladoY = raioY < 0 ? (jogo.y - mapaY) * deltaY : (mapaY + 1 - jogo.y) * deltaY;
    let lado = 0;
    let tipo = 0;
    let passos = 0;

    while (!tipo && passos++ < 80) {
      if (ladoX < ladoY) {
        ladoX += deltaX;
        mapaX += passoX;
        lado = 0;
      } else {
        ladoY += deltaY;
        mapaY += passoY;
        lado = 1;
      }

      tipo = tiroParedeEm(mapaX, mapaY);
    }

    const perpendicular = Math.max(0.05, lado === 0 ? ladoX - deltaX : ladoY - deltaY);

    for (let k = 0; k < faixa; k++) tiroProfundidade[x + k] = perpendicular;

    const altura = H / perpendicular;
    const topo = Math.round((H - altura) / 2 + deslocamento);
    const textura = texturas[tipo];

    if (textura) {
      let ondeBateu = lado === 0 ? jogo.y + perpendicular * raioY : jogo.x + perpendicular * raioX;

      ondeBateu -= Math.floor(ondeBateu);

      let texX = Math.floor(ondeBateu * TIRO_TEXTURA);

      if ((lado === 0 && raioX > 0) || (lado === 1 && raioY < 0)) texX = TIRO_TEXTURA - texX - 1;

      ctx.drawImage(textura, texX, 0, 1, TIRO_TEXTURA, x, topo, faixa, Math.ceil(altura));
    } else {
      ctx.fillStyle = TIRO_COR_DA_PAREDE[tipo] || "#888";
      ctx.fillRect(x, topo, faixa, Math.ceil(altura));
    }

    // Sombra: mais longe = mais escuro; as paredes de lado ficam um pouco mais escuras
    let escuridao = Math.min(0.9, perpendicular / 15 + (lado ? 0.22 : 0));

    if (flash) escuridao *= 1 - Math.min(0.6, flash / (1 + perpendicular * 0.5));

    const nivel = (escuridao * 40) | 0;

    if (nivel > 0) {
      if (nivel !== ultimoNivel) {
        ctx.fillStyle = tiroSombras[nivel];
        ultimoNivel = nivel;
      }

      ctx.fillRect(x, topo, faixa, Math.ceil(altura));
    }
  }
}

// Lista de tudo o que é desenhado como sprite: inimigos (vivos e morrendo) e itens
function tiroListaDeSprites(jogo) {
  const lista = [];

  for (const i of jogo.itens) lista.push({ x: i.x, y: i.y, tipo: i.tipo, quadro: 0, ferido: false, escala: 0.4, elevacao: 0, alfa: 1 });

  for (const p of jogo.projeteis || []) {
    const faca = p.tipo === "faca";

    lista.push({ x: p.x, y: p.y, tipo: p.tipo, quadro: p.tipo === "bomba" && p.bip < 0.07 ? 1 : 0, ferido: false, escala: faca ? 0.32 : 0.3, elevacao: Math.max(0, p.z - 0.12), alfa: 1 });
  }

  for (const x of jogo.explosoes || []) {
    const f = x.t / x.duracao;

    lista.push({
      x: x.x, y: x.y, tipo: x.tipo, quadro: Math.min(5, Math.floor(f * 6)), ferido: false, luminoso: true,
      escala: x.raio * 1.15 * (0.35 + 0.65 * Math.min(1, x.t / 0.14)), elevacao: 0, alfa: f > 0.55 ? Math.max(0, 1 - (f - 0.55) / 0.45) : 1,
    });
  }

  for (const e of jogo.inimigos) {
    const parametros = TIRO.inimigos[e.tipo];
    const morrendo = e.estado === "morrendo";
    const progresso = morrendo ? Math.min(1, e.tempoDeMorte / TIRO.morte) : 0;
    let quadro = Math.floor(e.fase * 2) % 2;

    if (morrendo) quadro = 3;
    else if (e.estado === "golpe" || e.estado === "mirando") quadro = 2;
    else if (e.agachado > 0) quadro = 4;

    lista.push({
      x: e.x,
      y: e.y,
      tipo: e.tipo,
      quadro,
      ferido: e.ferido > 0 && !morrendo,
      escala: parametros.escala * (morrendo ? 1 - progresso * 0.5 : 1),
      elevacao: parametros.elevacao,
      alfa: morrendo ? 1 - progresso : 1,
    });
  }

  return lista;
}

function tiroDesenharSprites(ctx, W, H, jogo, deslocamento) {
  const dir = tiroDirecao(jogo);
  const plano = tiroPlano(jogo, W, H);
  const determinante = plano.x * dir.y - dir.x * plano.y;
  const lista = tiroListaDeSprites(jogo);

  if (!lista.length || Math.abs(determinante) < 1e-9) return;

  const inverso = 1 / determinante;

  for (const s of lista) {
    const relX = s.x - jogo.x;
    const relY = s.y - jogo.y;

    s.transformX = inverso * (dir.y * relX - dir.x * relY);
    s.transformY = inverso * (-plano.y * relX + plano.x * relY);
    s.distancia = relX * relX + relY * relY;
  }

  // Do mais longe para o mais perto
  lista.sort((a, b) => b.distancia - a.distancia);

  for (const s of lista) {
    if (s.transformY <= 0.15) continue;

    const telaX = Math.floor((W / 2) * (1 + s.transformX / s.transformY));
    const alturaCheia = H / s.transformY;
    const altura = Math.abs(alturaCheia * s.escala);
    const largura = altura;
    // pés no chão: a linha do chão fica a meia altura da parede abaixo do horizonte
    const chao = H / 2 + alturaCheia / 2 + deslocamento - alturaCheia * s.elevacao;
    const topo = Math.floor(chao - altura);
    const inicio = Math.max(0, Math.floor(telaX - largura / 2));
    const fim = Math.min(W - 1, Math.floor(telaX + largura / 2));

    if (fim < inicio) continue;

    const sombra = s.luminoso ? 0 : Math.min(4, Math.round(s.transformY / 3.5));
    const desenho = tiroSprite(s.tipo, s.quadro, s.ferido, sombra);

    ctx.imageSmoothingEnabled = true;

    // Sombra de contato no chão (só se o ponto dos pés não estiver atrás de uma parede)
    const colunaCentral = Math.max(0, Math.min(W - 1, telaX));

    if (!s.luminoso && s.transformY < tiroProfundidade[colunaCentral]) {
      ctx.fillStyle = `rgba(0,0,0,${(0.38 * s.alfa).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(telaX, chao - altura * 0.02, largura * 0.3, Math.max(1, altura * 0.045), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = s.alfa;
    // fogo e clarão somam luz ao cenário
    if (s.luminoso) ctx.globalCompositeOperation = "lighter";

    for (let coluna = inicio; coluna <= fim; coluna++) {
      if (s.transformY >= tiroProfundidade[coluna]) continue;

      const texX = Math.min(TIRO_SPRITE - 1, Math.floor(((coluna - (telaX - largura / 2)) * TIRO_SPRITE) / largura));

      ctx.drawImage(desenho, texX, 0, 1, TIRO_SPRITE, coluna, topo, 1, Math.ceil(altura));
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
}

// Acabamento da cena (cacheado por tamanho): bruma no horizonte, para as paredes distantes se fundirem com a
// névoa, e vinheta nos cantos, que dá profundidade e foco no centro.
let tiroAcabamento = null;

function tiroDesenharAcabamento(ctx, W, H, deslocamento) {
  if (!ctx.createLinearGradient || !ctx.createRadialGradient) return;

  if (!tiroAcabamento || tiroAcabamento.W !== W || tiroAcabamento.H !== H) {
    const vinheta = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.55);

    vinheta.addColorStop(0, "rgba(2,3,10,0)");
    vinheta.addColorStop(1, "rgba(2,3,10,0.55)");
    tiroAcabamento = { W, H, vinheta };
  }

  const meio = H / 2 + deslocamento;
  const faixa = H * 0.22;
  const bruma = ctx.createLinearGradient(0, meio - faixa, 0, meio + faixa);

  bruma.addColorStop(0, "rgba(14,20,44,0)");
  bruma.addColorStop(0.5, "rgba(14,20,44,0.16)");
  bruma.addColorStop(1, "rgba(14,20,44,0)");
  ctx.fillStyle = bruma;
  ctx.fillRect(0, meio - faixa, W, faixa * 2);
  ctx.fillStyle = tiroAcabamento.vinheta;
  ctx.fillRect(0, 0, W, H);
}

function tiroRenderizarMundo(ctx, W, H, jogo) {
  // Balanço de quem anda: sobe e desce um pouco
  // + olhar para cima/baixo (move o horizonte)
  const deslocamento = Math.sin(jogo.passo * 9) * Math.min(1, jogo.andando) * (H / 90) + (jogo.inclinacao || 0) * H
    + (jogo.tremor > 0 ? (Math.random() - 0.5) * jogo.tremor * H * 0.05 : 0);

  tiroDesenharCenario(ctx, W, H, jogo, deslocamento);
  tiroDesenharParedes(ctx, W, H, jogo, deslocamento);
  tiroDesenharSprites(ctx, W, H, jogo, deslocamento);
  tiroDesenharAcabamento(ctx, W, H, deslocamento);
}
//@@ARQUIVO js/tiro/inimigos.js
/* js/tiro/inimigos.js
   INIMIGOS, ITENS E ONDAS. Duas pessoas:
     - CAPANGA ("drone" no código): rápido, fraco, corre em zigue-zague até você e bate de perto;
     - SOLDADO ("atirador"): lento, resistente, mantém distância, mira (um aviso de meio segundo) e atira.
   Eles são espertos (4.20.0): quando você atira perto deles, depois de um instante de reação eles se jogam para
   o lado ou se agacham (tiros altos passam por cima); trocam de lado enquanto andam. A esperteza cresce a cada onda.
   Cada onda traz mais inimigos. Ao morrer, às vezes soltam munição, kit de vida ou itens da mochila (granada, bomba, faca, atordoante).
*/

function tiroNovoInimigo(tipo, x, y) {
  const p = TIRO.inimigos[tipo];

  return {
    tipo,
    x,
    y,
    vida: p.vida,
    estado: "ativo",      // ativo | golpe | mirando | morrendo
    fase: Math.random() * 4,
    ferido: 0,
    espera: 0.5 + Math.random() * 0.6,
    tempoDeMiraOuGolpe: 0,
    tempoDeMorte: 0,
    lado: Math.random() < 0.5 ? -1 : 1,   // para onde o atirador "desvia" quando se afasta
    trocaLado: 1 + Math.random() * 1.5,   // tempo até trocar o lado do desvio (anda em zigue-zague)
    reacao: 0,                // atraso humano antes de reagir a um tiro na direção dele
    cooldownReacao: 0,        // não reage de novo logo em seguida
    esquiva: 0,               // tempo restante de um pulo rápido para o lado
    esqX: 0, esqY: 0,         // direção da esquiva
    agachado: 0,              // tempo restante agachado (fica mais baixo: tiros altos passam por cima)
    pretende: "",             // "esquiva" | "agacha": a reação já decidida, esperando o atraso
  };
}

// Tenta andar; desliza pelas paredes (eixos separados)
function tiroMoverCorpo(corpo, dx, dy, raio) {
  if (tiroPodeAndar(corpo.x + dx, corpo.y, raio)) corpo.x += dx;
  if (tiroPodeAndar(corpo.x, corpo.y + dy, raio)) corpo.y += dy;
}

// Esperteza: cresce a cada onda (capangas são mais "bobos" que soldados)
function tiroEsperteza(e, jogo) {
  const base = Math.min(0.85, 0.25 + Math.max(1, jogo.onda) * 0.07);

  return e.tipo === "drone" ? base * 0.7 : base;
}

// O jogador acabou de atirar: se a mira passa perto, o inimigo pode decidir se jogar para o lado ou se abaixar.
// "sorte" devolve um número entre 0 e 1 (injetável nos testes).
function tiroReagirAoTiro(e, jogo, sorte = Math.random) {
  if (e.estado === "morrendo" || e.reacao > 0 || e.cooldownReacao > 0 || e.esquiva > 0 || e.agachado > 0 || e.pretende) return false;

  const dx = Math.cos(jogo.ang);
  const dy = Math.sin(jogo.ang);
  const rx = e.x - jogo.x;
  const ry = e.y - jogo.y;
  const t = rx * dx + ry * dy;
  const lateral = Math.abs(rx * dy - ry * dx);
  const p = TIRO.inimigos[e.tipo];

  if (t < 0.6 || t > 11 || lateral > p.raio + 0.5 || !tiroTemVisao(e.x, e.y, jogo.x, jogo.y)) return false;
  if (e.estado === "golpe" || (e.estado === "mirando" && sorte() < 0.6)) return false;      // atacando: nem sempre desvia
  if (sorte() > tiroEsperteza(e, jogo)) return false;

  const abaixa = sorte() < (e.tipo === "drone" ? 0.15 : 0.45);

  e.pretende = abaixa ? "agacha" : "esquiva";
  e.reacao = 0.1 + sorte() * 0.14;

  return true;
}

// Põe em prática a reação decidida: pulo rápido para o lado livre (afastando-se da linha da mira) ou agachar
function tiroExecutarReacao(e, jogo) {
  const decisao = e.pretende;

  e.pretende = "";
  e.cooldownReacao = 1.1 + Math.random() * 0.8;

  if (decisao === "agacha") {
    e.agachado = 0.8 + Math.random() * 0.5;
    if (e.estado === "mirando") e.estado = "ativo";

    return;
  }

  // esquiva: perpendicular à linha de tiro, preferindo o lado onde já está e que esteja livre
  const dx = Math.cos(jogo.ang);
  const dy = Math.sin(jogo.ang);
  const lateralComSinal = (e.x - jogo.x) * dy - (e.y - jogo.y) * dx;
  let lado = lateralComSinal >= 0 ? 1 : -1;
  const raio = TIRO.inimigos[e.tipo].raio;

  if (!tiroPodeAndar(e.x + dy * lado * 0.9, e.y - dx * lado * 0.9, raio)) lado = -lado;

  e.esqX = dy * lado;
  e.esqY = -dx * lado;
  e.esquiva = 0.32;
  e.lado = lado;
  if (e.estado === "mirando") e.estado = "ativo";
}

function tiroAtualizarInimigo(e, jogo, dt) {
  const p = TIRO.inimigos[e.tipo];

  e.cooldownReacao = Math.max(0, e.cooldownReacao - dt);
  e.trocaLado -= dt;

  e.ferido = Math.max(0, e.ferido - dt);

  if (e.estado === "morrendo") {
    e.tempoDeMorte += dt;

    return;
  }

  // Atordoado (granada atordoante): parado, sem atacar nem reagir
  if (e.atordoado > 0) {
    e.atordoado -= dt;
    e.estado = "ativo";
    e.agachado = 0;
    e.esquiva = 0;

    return;
  }

  e.fase += dt * (e.tipo === "drone" ? 6 : 4);
  e.espera = Math.max(0, e.espera - dt);

  // Reage a tiros na direção dele (atraso de reação, depois esquiva ou agacha)
  if (jogo.disparouAgora) tiroReagirAoTiro(e, jogo);

  if (e.reacao > 0) {
    e.reacao -= dt;

    if (e.reacao <= 0 && e.pretende) tiroExecutarReacao(e, jogo);
  }

  // Pulo rápido para o lado
  if (e.esquiva > 0) {
    e.esquiva -= dt;
    tiroMoverCorpo(e, e.esqX * 4.6 * dt, e.esqY * 4.6 * dt, p.raio);

    return;
  }

  // Agachado: baixo e quieto (só se arrasta de lado devagar); não ataca
  if (e.agachado > 0) {
    e.agachado -= dt;
    tiroMoverCorpo(e, -Math.sin(jogo.ang) * e.lado * 0.5 * dt, Math.cos(jogo.ang) * e.lado * 0.5 * dt, p.raio);

    return;
  }

  if (e.trocaLado <= 0) {
    e.trocaLado = 1.2 + Math.random() * 1.8;
    if (Math.random() < 0.7) e.lado = -e.lado;
  }

  const dx = jogo.x - e.x;
  const dy = jogo.y - e.y;
  const distancia = Math.hypot(dx, dy) || 0.0001;
  const ux = dx / distancia;
  const uy = dy / distancia;
  const visao = distancia < 10 && tiroTemVisao(e.x, e.y, jogo.x, jogo.y);

  if (e.tipo === "drone") {
    if (e.estado === "golpe") {
      e.tempoDeMiraOuGolpe -= dt;

      if (e.tempoDeMiraOuGolpe <= 0) e.estado = "ativo";

      return;
    }

    if (distancia <= p.alcanceDoGolpe && e.espera <= 0) {
      e.estado = "golpe";
      e.tempoDeMiraOuGolpe = 0.25;
      e.espera = p.recargaDoGolpe;
      tiroDanoNoJogador(jogo, p.dano);
      tiroSomDeGolpe();

      return;
    }

    if (distancia > p.alcanceDoGolpe * 0.8) {
      const passo = p.velocidade * dt;

      // com visão vai reto; sem visão contorna tentando os dois lados
      tiroMoverCorpo(e, ux * passo, uy * passo, p.raio);

      if (!visao) tiroMoverCorpo(e, -uy * e.lado * passo * 0.6, ux * e.lado * passo * 0.6, p.raio);
      // com o jogador à vista, corre em zigue-zague para ser mais difícil de acertar
      else if (distancia > 2) tiroMoverCorpo(e, -uy * Math.sin(e.fase * 1.1) * passo * 0.7, ux * Math.sin(e.fase * 1.1) * passo * 0.7, p.raio);
    }
  } else {
    // ATIRADOR
    if (e.estado === "mirando") {
      e.tempoDeMiraOuGolpe -= dt;

      if (e.tempoDeMiraOuGolpe <= 0) {
        e.estado = "ativo";
        e.espera = p.recarga;

        if (tiroTemVisao(e.x, e.y, jogo.x, jogo.y) && distancia < p.alcance + 2 && Math.random() < p.precisao) {
          tiroDanoNoJogador(jogo, p.dano);
        }

        tiroSomDeTiroInimigo(distancia);
      }

      return;
    }

    if (visao && distancia < p.alcance && e.espera <= 0) {
      e.estado = "mirando";
      e.tempoDeMiraOuGolpe = p.preparo;

      return;
    }

    const passo = p.velocidade * dt;

    if (distancia > p.distanciaIdeal + 1 || !visao) {
      tiroMoverCorpo(e, ux * passo, uy * passo, p.raio);

      if (!visao) tiroMoverCorpo(e, -uy * e.lado * passo * 0.6, ux * e.lado * passo * 0.6, p.raio);
    } else if (distancia < p.distanciaIdeal - 1) {
      tiroMoverCorpo(e, -ux * passo, -uy * passo, p.raio);
    } else {
      tiroMoverCorpo(e, -uy * e.lado * passo * 0.5, ux * e.lado * passo * 0.5, p.raio);   // desvia de lado
    }
  }
}

// Empurra inimigos que ficaram um em cima do outro (e do jogador)
function tiroSepararCorpos(jogo) {
  const vivos = jogo.inimigos.filter((e) => e.estado !== "morrendo");

  for (let i = 0; i < vivos.length; i++) {
    for (let j = i + 1; j < vivos.length; j++) {
      const a = vivos[i];
      const b = vivos[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const minimo = TIRO.inimigos[a.tipo].raio + TIRO.inimigos[b.tipo].raio;

      if (d > 0.0001 && d < minimo) {
        const empurra = (minimo - d) / 2;

        tiroMoverCorpo(a, (-dx / d) * empurra, (-dy / d) * empurra, TIRO.inimigos[a.tipo].raio);
        tiroMoverCorpo(b, (dx / d) * empurra, (dy / d) * empurra, TIRO.inimigos[b.tipo].raio);
      }
    }

    const e = vivos[i];
    const dx = e.x - jogo.x;
    const dy = e.y - jogo.y;
    const d = Math.hypot(dx, dy);
    const minimo = TIRO.inimigos[e.tipo].raio + TIRO.jogador.raio;

    if (d > 0.0001 && d < minimo) tiroMoverCorpo(e, (dx / d) * (minimo - d), (dy / d) * (minimo - d), TIRO.inimigos[e.tipo].raio);
  }
}

// O que um inimigo solta (munição e kit são os mais comuns; explosivos e facas, mais raros)
function tiroSortearItem(sorte = Math.random) {
  const r = sorte();

  if (r < 0.4) return "municao";
  if (r < 0.62) return "vida";
  if (r < 0.77) return "faca";
  if (r < 0.9) return "granada";
  if (r < 0.96) return "atordoante";

  return "bomba";
}

function tiroDanoNoJogador(jogo, dano) {
  if (jogo.vida <= 0) return;

  jogo.vida = Math.max(0, jogo.vida - dano);
  jogo.piscaDeDano = 0.45;
  tiroSomDeDano();
}

// Tira vida de um inimigo; devolve true se ele morreu com esse dano
function tiroDanoNoInimigo(jogo, e, dano) {
  if (e.estado === "morrendo") return false;

  e.vida -= dano;
  e.ferido = 0.12;

  if (e.vida > 0) return false;

  e.estado = "morrendo";
  e.tempoDeMorte = 0;
  tiroSomDeMorte(e.tipo);
  jogo.pontos += TIRO.inimigos[e.tipo].pontos + jogo.onda * 10;
  jogo.abates += 1;

  if (Math.random() < TIRO.itens.chanceDeSoltar) {
    jogo.itens.push({ tipo: tiroSortearItem(), x: e.x, y: e.y });
  }

  return true;
}

function tiroAtualizarInimigos(jogo, dt) {
  for (const e of jogo.inimigos) tiroAtualizarInimigo(e, jogo, dt);

  tiroSepararCorpos(jogo);
  jogo.inimigos = jogo.inimigos.filter((e) => e.estado !== "morrendo" || e.tempoDeMorte < TIRO.morte);
}

// ----- Itens -----

function tiroAtualizarItens(jogo) {
  const restantes = [];

  for (const item of jogo.itens) {
    if (Math.hypot(item.x - jogo.x, item.y - jogo.y) > TIRO.itens.raioDeColeta) {
      restantes.push(item);
      continue;
    }

    if (item.tipo === "municao") {
      // A caixa reabastece todas as armas liberadas (cada uma ganha pouco mais de um pente)
      tiroSalvarArma(jogo);

      let algum = false;

      for (let i = 0; i < jogo.armasLiberadas; i++) {
        const def = TIRO.armas[i];
        const st = jogo.estadoArmas[i];

        if (st.reserva < def.reservaMaxima) {
          st.reserva = Math.min(def.reservaMaxima, st.reserva + Math.ceil(def.carregador * 1.2));
          algum = true;
        }
      }

      tiroCarregarArma(jogo);

      if (!algum) {
        restantes.push(item);
        continue;
      }
    } else if (item.tipo === "vida") {
      if (jogo.vida >= TIRO.jogador.vidaMaxima) {
        // Vida cheia: o kit vai para a mochila, para usar depois (se ela estiver cheia, fica no chão)
        if (!tiroGuardarNaMochila(jogo, "kit")) {
          restantes.push(item);
          continue;
        }
      } else {
        jogo.vida = Math.min(TIRO.jogador.vidaMaxima, jogo.vida + TIRO.itens.vida);
      }
    } else if (!tiroGuardarNaMochila(jogo, item.tipo)) {
      // granada, bomba, faca, atordoante: vão para a mochila; com o item no máximo, ficam no chão
      restantes.push(item);
      continue;
    }

    tiroSomDeItem();
  }

  jogo.itens = restantes;
}

// Usa um kit guardado na mochila (só se a vida não estiver cheia). Devolve true se usou.
function tiroUsarKit(jogo) {
  const mochila = tiroMochila(jogo);

  if (mochila.kit <= 0 || jogo.vida <= 0 || jogo.vida >= TIRO.jogador.vidaMaxima) return false;

  mochila.kit--;
  jogo.vida = Math.min(TIRO.jogador.vidaMaxima, jogo.vida + TIRO.itens.vida);
  tiroSomDeItem();

  return true;
}

// ----- Ondas -----

function tiroTamanhoDaOnda(onda) {
  return TIRO.ondas.base + (onda - 1) * TIRO.ondas.porOnda;
}

// Um ponto de piso longe do jogador (e, de preferência, fora da vista dele)
function tiroPontoDeNascimento(jogo) {
  const candidatos = [];

  for (let y = 1; y < TIRO_MAPA.length - 1; y++) {
    for (let x = 1; x < TIRO_MAPA[0].length - 1; x++) {
      if (tiroParedeEm(x, y)) continue;

      const cx = x + 0.5;
      const cy = y + 0.5;

      if (Math.hypot(cx - jogo.x, cy - jogo.y) >= TIRO.ondas.distanciaMinimaDeNascimento) candidatos.push({ x: cx, y: cy });
    }
  }

  if (!candidatos.length) return { x: 1.5, y: 1.5 };

  const escondidos = candidatos.filter((c) => !tiroTemVisao(c.x, c.y, jogo.x, jogo.y));
  const lista = escondidos.length ? escondidos : candidatos;

  return lista[Math.floor(Math.random() * lista.length)];
}

function tiroIniciarOnda(jogo) {
  jogo.onda += 1;
  jogo.paraNascer = tiroTamanhoDaOnda(jogo.onda);
  jogo.tempoParaNascer = 0.6;
  jogo.avisoDeOnda = 2.4;
  tiroSomDeOnda();
  tiroLiberarArmas(jogo);
}

function tiroAtualizarOndas(jogo, dt) {
  const vivos = jogo.inimigos.filter((e) => e.estado !== "morrendo").length;

  if (jogo.paraNascer > 0) {
    jogo.tempoParaNascer -= dt;

    if (jogo.tempoParaNascer <= 0 && vivos < TIRO.ondas.vivosMaximo) {
      const ponto = tiroPontoDeNascimento(jogo);
      // A partir da onda 2 aparecem atiradores (1 a cada 3, mais nas ondas altas)
      const chanceDeAtirador = jogo.onda < 2 ? 0 : Math.min(0.55, 0.2 + jogo.onda * 0.05);

      jogo.inimigos.push(tiroNovoInimigo(Math.random() < chanceDeAtirador ? "atirador" : "drone", ponto.x, ponto.y));
      jogo.paraNascer -= 1;
      jogo.tempoParaNascer = TIRO.ondas.intervaloDeNascimento;
    }

    return;
  }

  if (vivos === 0) {
    jogo.pausaDeOnda -= dt;

    if (jogo.pausaDeOnda <= 0) {
      tiroIniciarOnda(jogo);
      jogo.pausaDeOnda = TIRO.ondas.pausaEntreOndas;
    }
  }
}
//@@ARQUIVO js/tiro/mochila.js
/* js/tiro/mochila.js
   MOCHILA DO TIRO (4.29.0): guarda o kit de vida e armas de arremesso, para usar quando quiser.
     kit         cura (vida) · só com a vida abaixo do máximo
     granada     é lançada em arco, quica e explode depois de um instante
     bomba       é plantada no chão à frente e explode depois de alguns segundos (explosão maior)
     faca        arremesso reto e rápido, acerta o primeiro inimigo no caminho
     atordoante  explode em clarão e barulho: os inimigos por perto ficam parados por alguns segundos
   Abrir a mochila (clique no ícone ou tecla T) pausa o jogo; escolher uma opção usa o item. Teclas diretas:
   H kit · G granada · B bomba · V faca · N atordoante.
   Itens da mochila: pegos do chão (soltos pelos inimigos). Só mochila, arremessos e explosões vivem aqui.
*/

const TIRO_MOCHILA = {
  kit: { maximo: 3 },
  granada: { maximo: 4, velocidade: 6, fusivel: 1.7, raio: 3.1, dano: 120 },
  bomba: { maximo: 2, fusivel: 3.2, raio: 4.3, dano: 240 },
  faca: { maximo: 6, velocidade: 26, alcance: 15, dano: 58 },
  atordoante: { maximo: 3, velocidade: 6, fusivel: 1.3, raio: 4.6, duracao: 4 },
  danoEmSi: 0.5,       // fração do dano das explosões que você também leva se estiver no raio
  gravidade: 9.5,
};

const TIRO_ITENS_DA_MOCHILA = ["kit", "granada", "bomba", "faca", "atordoante"];

function tiroMochilaVazia() {
  const m = {};

  for (const id of TIRO_ITENS_DA_MOCHILA) m[id] = 0;

  return m;
}

function tiroMochila(jogo) {
  if (!jogo.mochila || typeof jogo.mochila !== "object") jogo.mochila = tiroMochilaVazia();

  return jogo.mochila;
}

function tiroTotalNaMochila(jogo) {
  const m = tiroMochila(jogo);

  return TIRO_ITENS_DA_MOCHILA.reduce((soma, id) => soma + (m[id] || 0), 0);
}

// Guarda um item pego do chão; false se aquele item já está no máximo
function tiroGuardarNaMochila(jogo, id) {
  const m = tiroMochila(jogo);

  if (!TIRO_MOCHILA[id] || m[id] >= TIRO_MOCHILA[id].maximo) return false;

  m[id]++;
  jogo.avisoDeKit = 1.8;
  jogo.ultimoGuardado = id;

  return true;
}

// ----- Usar -----

// Devolve true se o item foi usado
function tiroUsarItem(jogo, id) {
  const m = tiroMochila(jogo);

  if (!TIRO_MOCHILA[id] || (m[id] || 0) <= 0 || jogo.vida <= 0) return false;

  if (id === "kit") return tiroUsarKit(jogo);

  tiroListaDeProjeteis(jogo);

  const dx = Math.cos(jogo.ang);
  const dy = Math.sin(jogo.ang);
  const p = TIRO_MOCHILA[id];

  if (id === "bomba") {
    // plantada no chão, logo à frente (ou nos pés, se houver parede colada)
    const livre = tiroPodeAndar(jogo.x + dx * 0.8, jogo.y + dy * 0.8, 0.15);

    jogo.projeteis.push({ tipo: "bomba", x: jogo.x + (livre ? dx * 0.8 : 0), y: jogo.y + (livre ? dy * 0.8 : 0), z: 0, vx: 0, vy: 0, vz: 0, fusivel: p.fusivel, bip: 0 });
    tiroSomDeBombaPlantada();
  } else if (id === "faca") {
    jogo.projeteis.push({ tipo: "faca", x: jogo.x + dx * 0.4, y: jogo.y + dy * 0.4, z: 0.5 + jogo.inclinacao * 0.5, vx: dx * p.velocidade, vy: dy * p.velocidade, vz: jogo.inclinacao * 14, percorrido: 0 });
    tiroSomDeArremesso(true);
  } else {
    // granada e atordoante: arco que sobe mais se você olha para cima
    jogo.projeteis.push({ tipo: id, x: jogo.x + dx * 0.4, y: jogo.y + dy * 0.4, z: 0.5, vx: dx * p.velocidade, vy: dy * p.velocidade, vz: 1.2 + jogo.inclinacao * 8, fusivel: p.fusivel });
    tiroSomDeArremesso(false);
  }

  m[id]--;
  jogo.recuo = Math.max(jogo.recuo, 0.35);

  return true;
}

function tiroListaDeProjeteis(jogo) {
  if (!jogo.projeteis) jogo.projeteis = [];
  if (!jogo.explosoes) jogo.explosoes = [];
}

// ----- Explosões -----

function tiroExplodir(jogo, proj) {
  const def = TIRO_MOCHILA[proj.tipo];
  const atordoa = proj.tipo === "atordoante";
  const raio = def.raio;

  tiroListaDeProjeteis(jogo);
  jogo.explosoes.push({ x: proj.x, y: proj.y, t: 0, duracao: atordoa ? 0.35 : 0.6, raio, tipo: atordoa ? "clarao" : "explosao" });
  tiroSomDeExplosao(proj.tipo);

  for (const e of jogo.inimigos) {
    if (e.estado === "morrendo") continue;

    const d = Math.hypot(e.x - proj.x, e.y - proj.y);

    if (d > raio || !tiroTemVisaoLivre(proj.x, proj.y, e.x, e.y)) continue;

    if (atordoa) {
      e.atordoado = def.duracao;
      e.estado = "ativo";
      e.pretende = "";
      e.reacao = 0;
    } else {
      tiroDanoNoInimigo(jogo, e, def.dano * (1 - 0.7 * (d / raio)));
    }
  }

  const dj = Math.hypot(jogo.x - proj.x, jogo.y - proj.y);

  if (dj <= raio) {
    if (atordoa) {
      jogo.brilho = Math.max(jogo.brilho || 0, Math.min(1, 1.2 - dj / raio * 0.6));
    } else if (tiroTemVisaoLivre(proj.x, proj.y, jogo.x, jogo.y)) {
      tiroDanoNoJogador(jogo, Math.round(def.dano * TIRO_MOCHILA.danoEmSi * (1 - 0.7 * (dj / raio))));
    }
  }

  if (!atordoa) jogo.tremor = Math.max(jogo.tremor || 0, Math.min(1, 1.4 - dj / (raio * 3)));
}

// Visão sem paredes entre dois pontos (a explosão não atravessa parede)
function tiroTemVisaoLivre(x0, y0, x1, y1) {
  return tiroTemVisao(x0, y0, x1, y1);
}

// ----- Movimento dos projéteis e das explosões -----

function tiroAtualizarMochila(jogo, dt) {
  tiroListaDeProjeteis(jogo);

  const restantes = [];

  for (const p of jogo.projeteis) {
    if (p.tipo === "faca") {
      if (!tiroAtualizarFaca(jogo, p, dt)) continue;
    } else if (p.tipo === "bomba") {
      p.fusivel -= dt;
      p.bip -= dt;

      if (p.bip <= 0) {
        p.bip = Math.max(0.12, p.fusivel / 6);
        tiroSomDeBip(p.fusivel < 1);
      }

      if (p.fusivel <= 0) {
        tiroExplodir(jogo, p);
        continue;
      }
    } else {
      // granada e atordoante: voo em arco, quica no chão e nas paredes
      p.fusivel -= dt;

      const nx = p.x + p.vx * dt;
      const ny = p.y + p.vy * dt;

      if (tiroPodeAndar(nx, p.y, 0.1)) p.x = nx;
      else p.vx *= -0.45;

      if (tiroPodeAndar(p.x, ny, 0.1)) p.y = ny;
      else p.vy *= -0.45;

      p.z += p.vz * dt;
      p.vz -= TIRO_MOCHILA.gravidade * dt;

      if (p.z <= 0) {
        p.z = 0;
        p.vz = Math.abs(p.vz) > 1.2 ? -p.vz * 0.38 : 0;
        p.vx *= 0.62;
        p.vy *= 0.62;
      }

      if (p.fusivel <= 0) {
        tiroExplodir(jogo, p);
        continue;
      }
    }

    restantes.push(p);
  }

  jogo.projeteis = restantes;

  for (const x of jogo.explosoes) x.t += dt;

  jogo.explosoes = jogo.explosoes.filter((x) => x.t < x.duracao);
  jogo.tremor = Math.max(0, (jogo.tremor || 0) - dt * 2.2);
  jogo.brilho = Math.max(0, (jogo.brilho || 0) - dt * 0.55);
}

// Faca: voo reto; some ao bater na parede ou no primeiro inimigo. Devolve false quando termina.
function tiroAtualizarFaca(jogo, p, dt) {
  const def = TIRO_MOCHILA.faca;
  const passo = def.velocidade * dt;
  const sub = Math.max(1, Math.ceil(passo / 0.25));

  for (let i = 0; i < sub; i++) {
    p.x += (p.vx * dt) / sub;
    p.y += (p.vy * dt) / sub;
    p.z += (p.vz * dt) / sub;
    p.percorrido += passo / sub;

    if (!tiroPodeAndar(p.x, p.y, 0.03) || p.z < -0.05 || p.z > 1.3 || p.percorrido > def.alcance) {
      tiroSomDeFacaNaParede();

      return false;
    }

    for (const e of jogo.inimigos) {
      if (e.estado === "morrendo") continue;

      const alvo = TIRO.inimigos[e.tipo];

      if (Math.hypot(e.x - p.x, e.y - p.y) > alvo.raio + 0.12) continue;
      // agachado, a faca alta passa por cima
      if (e.agachado > 0 && p.z > 0.55) continue;

      const matou = tiroDanoNoInimigo(jogo, e, def.dano);

      jogo.acerto = 0.18;
      jogo.acertoFatal = matou;
      tiroSomDeFacaNoAlvo();

      return false;
    }
  }

  return true;
}

// ----- Sons (sintetizados, no mesmo estilo dos outros do tiro) -----

function tiroSomDeArremesso(faca) {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroArremesso", { volume: 0.7, taxa: faca ? 1.2 : 0.8 })) return;
  if (faca) {
    sonRuido({ dur: 0.18, volume: 0.22, tipo: "bandpass", freq: 3200, freqFim: 1400, q: 2 });
    sonTom({ freq: 1800, freqFim: 900, dur: 0.08, volume: 0.06 });
  } else {
    sonRuido({ dur: 0.22, volume: 0.2, tipo: "bandpass", freq: 900, freqFim: 400, q: 1.2 });
    sonTom({ atraso: 0.02, freq: 240, freqFim: 140, dur: 0.1, volume: 0.15 });
  }
}

function tiroSomDeBombaPlantada() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroBomba", { volume: 0.8 })) return;
  sonRuido({ dur: 0.05, volume: 0.3, tipo: "bandpass", freq: 1800, q: 3 });
  sonTom({ atraso: 0.05, freq: 160, freqFim: 90, dur: 0.12, volume: 0.25 });
  sonTom({ atraso: 0.2, freq: 1900, dur: 0.07, volume: 0.1 });
}

function tiroSomDeBip(rapido) {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroBip", { volume: 0.6, taxa: rapido ? 1.3 : 1 })) return;
  sonTom({ freq: rapido ? 2300 : 1800, dur: 0.06, volume: 0.1, ataque: 0.002 });
}

function tiroSomDeExplosao(tipo) {
  if (tipo === "atordoante") {
    // estalo agudo seguido de um zumbido que some
    sonRuido({ dur: 0.1, volume: 0.6, tipo: "highpass", freq: 2200, ataque: 0.001 });
    sonTom({ freq: 3400, freqFim: 2600, dur: 0.7, volume: 0.1, eco: 0.3 });
    sonTom({ freq: 120, freqFim: 60, dur: 0.2, volume: 0.35 });
  } else if (!(typeof tocarAmostra === "function" && tocarAmostra("tiroExplosao", { volume: tipo === "bomba" ? 1 : 0.8, taxa: tipo === "bomba" ? 0.8 : 1 }))) {
    sonExplosao({ peso: tipo === "bomba" ? 1.5 : 1 });
  }
}

function tiroSomDeFacaNoAlvo() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroFacaNoAlvo", { volume: 0.8 })) return;
  sonRuido({ dur: 0.05, volume: 0.35, tipo: "bandpass", freq: 1500, q: 2 });
  sonTom({ freq: 150, freqFim: 80, dur: 0.1, volume: 0.3 });
}

function tiroSomDeFacaNaParede() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroFacaNaParede", { volume: 0.7, taxa: 1.3 })) return;
  sonRuido({ dur: 0.04, volume: 0.25, tipo: "highpass", freq: 3500 });
  sonTom({ freq: 2100, dur: 0.18, volume: 0.07, harm: 0.3, eco: 0.2 });
}

// ----- Desenhos dos itens (64 x 64); devolve true se o tipo é da mochila -----

function tiroPintarItemDaMochila(g, tipo, quadro) {
  if (tipo === "granada") {
    g.fillStyle = "#1f2b17";
    g.beginPath();
    g.ellipse(32, 42, 13, 14, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#3d5a2a";
    g.beginPath();
    g.ellipse(30, 40, 11, 12, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(0,0,0,0.5)";
    g.lineWidth = 1;

    for (let i = -8; i <= 8; i += 6) {
      g.beginPath();
      g.moveTo(30 + i, 28);
      g.lineTo(30 + i, 52);
      g.stroke();
    }

    for (let j = 34; j <= 48; j += 7) {
      g.beginPath();
      g.moveTo(18, j);
      g.lineTo(42, j);
      g.stroke();
    }

    g.fillStyle = "#7d8590";
    g.fillRect(27, 24, 10, 6);
    g.fillStyle = "#b8bec8";
    g.fillRect(36, 23, 10, 3);
    g.strokeStyle = "#b8bec8";
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(25, 26, 4, 0, Math.PI * 2);
    g.stroke();

    return true;
  }

  if (tipo === "bomba") {
    g.fillStyle = "#2a2f1c";
    g.fillRect(12, 36, 40, 18);
    g.fillStyle = "#555e3a";
    g.fillRect(13, 37, 38, 6);
    g.fillStyle = "#0b0d08";
    g.fillRect(17, 44, 17, 7);
    g.fillStyle = quadro === 1 ? "#ff3b3b" : "#5a1414";
    g.fillRect(38, 45, 5, 5);
    g.fillStyle = "#37f27a";
    g.fillRect(45, 45, 3, 5);
    g.strokeStyle = "#e0b020";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(20, 36);
    g.lineTo(18, 30);
    g.lineTo(26, 28);
    g.stroke();
    g.strokeStyle = "#d04040";
    g.beginPath();
    g.moveTo(44, 36);
    g.lineTo(48, 29);
    g.stroke();

    return true;
  }

  if (tipo === "faca") {
    g.save();
    g.translate(32, 40);
    g.rotate(-0.7);
    g.fillStyle = "#5a3a22";
    g.fillRect(-20, -3, 14, 6);
    g.fillStyle = "#c9a227";
    g.fillRect(-7, -4, 3, 8);
    g.fillStyle = "#d9dee6";
    g.beginPath();
    g.moveTo(-4, -4);
    g.lineTo(18, -4);
    g.lineTo(24, 1);
    g.lineTo(-4, 4);
    g.closePath();
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.65)";
    g.fillRect(-3, -3, 20, 1.5);
    g.fillStyle = "rgba(60,70,85,0.6)";
    g.fillRect(-3, 1.5, 22, 2);
    g.restore();

    return true;
  }

  if (tipo === "atordoante") {
    g.fillStyle = "#3b4a63";
    g.fillRect(22, 28, 20, 26);
    g.fillStyle = "#59708f";
    g.fillRect(24, 28, 6, 26);
    g.fillStyle = "#f2c823";
    g.fillRect(22, 36, 20, 6);
    g.fillStyle = "#1a1f2a";
    g.fillRect(22, 36, 20, 1);
    g.fillRect(22, 41, 20, 1);
    g.fillStyle = "#7d8590";
    g.fillRect(27, 23, 10, 5);
    g.fillStyle = "#b8bec8";
    g.fillRect(36, 22, 9, 3);

    return true;
  }

  if (tipo === "explosao") {
    // quadros 0 a 5: bola de fogo que cresce, esfria e vira fumaça
    const f = Math.min(5, Math.max(0, quadro)) / 5;
    const r = 12 + f * 18;
    const grad = g.createRadialGradient(32, 32, 1, 32, 32, r);

    grad.addColorStop(0, `rgba(255,${240 - f * 60 | 0},${160 - f * 120 | 0},${1 - f * 0.4})`);
    grad.addColorStop(0.45, `rgba(255,${150 - f * 90 | 0},30,${0.9 - f * 0.45})`);
    grad.addColorStop(0.8, `rgba(${110 - f * 50 | 0},${50 - f * 20 | 0},30,${0.7 - f * 0.4})`);
    grad.addColorStop(1, "rgba(40,30,25,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(32, 32, r, 0, Math.PI * 2);
    g.fill();

    return true;
  }

  if (tipo === "clarao") {
    const f = Math.min(5, Math.max(0, quadro)) / 5;
    const grad = g.createRadialGradient(32, 32, 1, 32, 32, 30);

    grad.addColorStop(0, `rgba(255,255,255,${1 - f * 0.5})`);
    grad.addColorStop(0.35, `rgba(190,225,255,${0.8 - f * 0.5})`);
    grad.addColorStop(1, "rgba(120,180,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);

    return true;
  }

  return false;
}

// ----- Tela da mochila: ícone clicável (abre o painel) e uma opção para cada item -----

function tiroMochilaAberta() {
  return Boolean(tiroJogo.mochilaAberta);
}

function tiroAtualizarPainelDaMochila() {
  const painel = document.getElementById("tiroMochilaPainel");

  if (!painel || typeof painel.querySelectorAll !== "function") return;

  const m = tiroMochila(tiroJogo);

  for (const botao of painel.querySelectorAll("[data-item]")) {
    const id = botao.dataset.item;
    const qtd = m[id] || 0;
    const curaInutil = id === "kit" && tiroJogo.vida >= TIRO.jogador.vidaMaxima;
    const qtdTexto = botao.querySelector(".tiro-mochila-qtd");

    if (qtdTexto) qtdTexto.textContent = `${qtd}/${TIRO_MOCHILA[id].maximo}`;

    botao.classList.toggle("vazio", qtd <= 0 || curaInutil);
    botao.disabled = qtd <= 0;
  }
}

function tiroAbrirMochila() {
  if (tiroJogo.estado !== "jogando" || tiroJogo.mochilaAberta) return;

  tiroJogo.mochilaAberta = true;
  tiroLimparEntrada();
  tiroEntrada.mouseTravado = false;      // soltar o mouse para clicar sem o jogo achar que foi uma pausa

  try {
    if (document.exitPointerLock) document.exitPointerLock();
  } catch (erro) {
    // nada a soltar
  }

  tiroAtualizarPainelDaMochila();
  document.getElementById("tiroMochilaPainel")?.classList.remove("hidden");
}

function tiroFecharMochila() {
  if (!tiroJogo.mochilaAberta) return;

  tiroJogo.mochilaAberta = false;
  tiroJogo.ultimoInstante = performance.now();
  document.getElementById("tiroMochilaPainel")?.classList.add("hidden");
}

function tiroAlternarMochila() {
  if (tiroJogo.mochilaAberta) tiroFecharMochila();
  else tiroAbrirMochila();
}

function tiroEscolherItemDaMochila(id) {
  if (!tiroJogo.mochilaAberta) return;

  if (tiroUsarItem(tiroJogo, id)) tiroFecharMochila();
  else tiroAtualizarPainelDaMochila();
}

function tiroLigarMochila() {
  const abrir = document.getElementById("tiroMochilaBtn");
  const painel = document.getElementById("tiroMochilaPainel");

  if (abrir) {
    abrir.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    abrir.addEventListener("click", (e) => {
      e.stopPropagation();
      tiroAlternarMochila();
    });
  }

  if (painel && typeof painel.querySelectorAll === "function") {
    painel.addEventListener("pointerdown", (e) => e.stopPropagation());

    for (const botao of painel.querySelectorAll("[data-item]")) {
      botao.addEventListener("click", (e) => {
        e.stopPropagation();
        tiroEscolherItemDaMochila(botao.dataset.item);
      });
    }

    const fechar = painel.querySelector("[data-fechar]");

    if (fechar) fechar.addEventListener("click", (e) => { e.stopPropagation(); tiroFecharMochila(); });
  }
}
//@@ARQUIVO js/tiro/entrada.js
/* js/tiro/entrada.js
   CONTROLES DO TIRO.
     Computador: W A S D andam · setas (ou Q/E) giram · mouse mira (clique na tela para "prender" o mouse) ·
                 clique ou Espaço atira · R recarrega · Esc pausa.
     Mochila:    T abre/fecha · H kit · G granada · B bomba · V faca · N atordoante (ou clique no ícone da mochila).
     Celular:    analógico FIXO no canto esquerdo (sempre no mesmo lugar) para andar · o resto da tela é para
                 arrastar e mirar/girar a câmera · botões FOGO, RECARGA e ARMA.
   Aqui só se lê os dispositivos e se preenche tiroEntrada; quem usa é jogo.js.
*/

const tiroEntrada = {
  frente: false, tras: false, esquerda: false, direita: false,   // andar (esquerda/direita = de lado)
  giraEsquerda: false, giraDireita: false,
  atira: false,
  recarregar: false,           // vira true por um quadro
  trocarPara: -1,              // índice da arma pedida (tecla 1-4), por um quadro
  proximaArma: false,          // vira true por um quadro (botão ARMA, tecla F, roda do mouse)
  usar: "",                    // item da mochila a usar no próximo quadro ("kit", "granada"...): botão KIT e teclas H G B V N
  olhar: 0,                    // giro acumulado (radianos) a aplicar no próximo quadro
  olharV: 0,                   // inclinação acumulada (para cima = positivo) a aplicar no próximo quadro
  olhaCima: false, olhaBaixo: false, centralizar: false,
  joyX: 0, joyY: 0,            // analógico de toque (-1 a 1)
  mouseTravado: false,         // o mouse está "preso" na tela (pointer lock)
};

const tiroToque = { joyId: null, joyOrigemX: 0, joyOrigemY: 0, olharId: null, olharUltimoX: 0, olharUltimoY: 0 };
let tiroEntradaLigada = false;

function tiroLimparEntrada() {
  for (const k of ["frente", "tras", "esquerda", "direita", "giraEsquerda", "giraDireita", "atira", "recarregar", "proximaArma", "olhaCima", "olhaBaixo", "centralizar"]) tiroEntrada[k] = false;

  tiroEntrada.trocarPara = -1;
  tiroEntrada.usar = "";

  tiroEntrada.olhar = 0;
  tiroEntrada.olharV = 0;
  tiroEntrada.joyX = 0;
  tiroEntrada.joyY = 0;
  tiroToque.joyId = null;
  tiroToque.olharId = null;
  tiroMostrarAnalogico(false);
}

const TIRO_TECLAS = {
  KeyW: "frente", ArrowUp: "frente",
  KeyS: "tras", ArrowDown: "tras",
  KeyA: "esquerda", KeyD: "direita",
  ArrowLeft: "giraEsquerda", KeyQ: "giraEsquerda",
  ArrowRight: "giraDireita", KeyE: "giraDireita",
  Space: "atira",
  PageUp: "olhaCima", PageDown: "olhaBaixo", KeyC: "centralizar",
};

const TIRO_TECLAS_DA_MOCHILA = { KeyH: "kit", KeyG: "granada", KeyB: "bomba", KeyV: "faca", KeyN: "atordoante" };

function tiroNaPartida() {
  return typeof tiroJogo !== "undefined" && tiroJogo.estado === "jogando";
}

function tiroTeclaPressionada(e) {
  if (!tiroTelaAberta()) return;

  if (e.code === "Escape" && tiroNaPartida()) {
    tiroPausar();

    return;
  }

  if (!tiroNaPartida()) return;

  const acao = TIRO_TECLAS[e.code];

  if (acao) {
    tiroEntrada[acao] = true;
    e.preventDefault();
    e.stopPropagation();
  } else if (e.code === "KeyR") {
    tiroEntrada.recarregar = true;
  } else if (e.code === "KeyF") {
    tiroEntrada.proximaArma = true;
  } else if (e.code === "KeyT") {
    tiroAlternarMochila();
  } else if (TIRO_TECLAS_DA_MOCHILA[e.code]) {
    tiroEntrada.usar = TIRO_TECLAS_DA_MOCHILA[e.code];
  } else if (/^Digit[1-9]$/.test(e.code)) {
    tiroEntrada.trocarPara = Number(e.code.slice(5)) - 1;
  }
}

function tiroTeclaSolta(e) {
  const acao = TIRO_TECLAS[e.code];

  if (acao) tiroEntrada[acao] = false;
}

// O analógico é fixo: aqui só se acende/apaga o destaque enquanto o dedo está nele
function tiroMostrarAnalogico(ativo) {
  const base = document.getElementById("tiroJoyBase");

  if (base) base.classList.toggle("ativo", Boolean(ativo));

  if (!ativo) tiroMoverBolaDoAnalogico(0, 0);
}

// Centro e raio de toque do analógico fixo (em pixels da página); null se ele não estiver na tela
function tiroZonaDoAnalogico() {
  const base = document.getElementById("tiroJoyBase");

  if (!base || typeof base.getBoundingClientRect !== "function") return null;

  const r = base.getBoundingClientRect();

  if (!r.width) return null;

  return { x: r.left + r.width / 2, y: r.top + r.height / 2, raio: r.width * 0.8 };
}

function tiroMoverBolaDoAnalogico(dx, dy) {
  const bola = document.getElementById("tiroJoyBola");

  if (bola) bola.style.transform = `translate(${dx}px, ${dy}px)`;
}

const TIRO_RAIO_DO_ANALOGICO = 56;

function tiroToqueComeca(e) {
  if (!tiroNaPartida() || e.pointerType === "mouse") return;

  // Botões (fogo, recarga, pausa) têm o próprio tratamento
  if (e.target && typeof e.target.closest === "function" && e.target.closest("button, #tiroMochilaPainel")) return;

  const zona = tiroZonaDoAnalogico();
  const noAnalogico = zona && Math.hypot(e.clientX - zona.x, e.clientY - zona.y) <= zona.raio;

  if (noAnalogico && tiroToque.joyId === null) {
    // andar: o centro do analógico é sempre o mesmo ponto da tela
    tiroToque.joyId = e.pointerId;
    tiroToque.joyOrigemX = zona.x;
    tiroToque.joyOrigemY = zona.y;
    tiroMostrarAnalogico(true);
    tiroToqueMove(e);
  } else if (!noAnalogico && tiroToque.olharId === null) {
    // qualquer outro ponto da tela: arrastar para olhar
    tiroToque.olharId = e.pointerId;
    tiroToque.olharUltimoX = e.clientX;
    tiroToque.olharUltimoY = e.clientY;
  }

  e.preventDefault();
}

function tiroToqueMove(e) {
  if (e.pointerId === tiroToque.joyId) {
    let dx = e.clientX - tiroToque.joyOrigemX;
    let dy = e.clientY - tiroToque.joyOrigemY;
    const d = Math.hypot(dx, dy);

    if (d > TIRO_RAIO_DO_ANALOGICO) {
      dx = (dx / d) * TIRO_RAIO_DO_ANALOGICO;
      dy = (dy / d) * TIRO_RAIO_DO_ANALOGICO;
    }

    tiroEntrada.joyX = dx / TIRO_RAIO_DO_ANALOGICO;
    tiroEntrada.joyY = dy / TIRO_RAIO_DO_ANALOGICO;
    tiroMoverBolaDoAnalogico(dx, dy);
  } else if (e.pointerId === tiroToque.olharId) {
    tiroEntrada.olhar += (e.clientX - tiroToque.olharUltimoX) * TIRO.jogador.sensibilidadeToque;
    tiroEntrada.olharV -= (e.clientY - tiroToque.olharUltimoY) * TIRO.jogador.sensibilidadeToqueV;
    tiroToque.olharUltimoX = e.clientX;
    tiroToque.olharUltimoY = e.clientY;
  }
}

function tiroToqueTermina(e) {
  if (e.pointerId === tiroToque.joyId) {
    tiroToque.joyId = null;
    tiroEntrada.joyX = 0;
    tiroEntrada.joyY = 0;
    tiroMostrarAnalogico(false);
  } else if (e.pointerId === tiroToque.olharId) {
    tiroToque.olharId = null;
  }
}

function tiroMouseMove(e) {
  if (!tiroNaPartida() || document.pointerLockElement !== document.getElementById("tiroCanvas")) return;

  tiroEntrada.olhar += (e.movementX || 0) * TIRO.jogador.sensibilidadeMouse;
  tiroEntrada.olharV -= (e.movementY || 0) * TIRO.jogador.sensibilidadeMouseV;
}

function tiroMouseBaixo(e) {
  if (!tiroNaPartida() || e.button !== 0 || e.pointerType === "touch") return;
  if (e.target && typeof e.target.closest === "function" && e.target.closest("button, #tiroMochilaPainel")) return;

  tiroEntrada.atira = true;

  const canvas = document.getElementById("tiroCanvas");

  try {
    if (canvas && document.pointerLockElement !== canvas && canvas.requestPointerLock) canvas.requestPointerLock();
  } catch (erro) {
    // sem "prender" o mouse: as setas continuam girando
  }
}

function tiroLigarBotao(id, aoApertar, aoSoltar) {
  const botao = document.getElementById(id);

  if (!botao) return;

  botao.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      botao.setPointerCapture(e.pointerId);
    } catch (erro) {
      // captura é um extra
    }

    if (tiroNaPartida()) aoApertar();
  });

  const soltar = () => aoSoltar && aoSoltar();

  botao.addEventListener("pointerup", soltar);
  botao.addEventListener("pointercancel", soltar);
  botao.addEventListener("contextmenu", (e) => e.preventDefault());
}

function tiroLigarEntrada() {
  if (tiroEntradaLigada) return;

  tiroEntradaLigada = true;

  window.addEventListener("keydown", tiroTeclaPressionada, true);
  window.addEventListener("keyup", tiroTeclaSolta, true);
  window.addEventListener("blur", () => {
    if (tiroNaPartida()) tiroPausar();
    tiroLimparEntrada();
  });

  const tela = document.getElementById("tiroScreen");

  if (tela) {
    tela.addEventListener("pointerdown", tiroToqueComeca);
    tela.addEventListener("pointerdown", tiroMouseBaixo);
    tela.addEventListener("pointermove", tiroToqueMove);
    tela.addEventListener("pointerup", (e) => {
      tiroToqueTermina(e);

      if (e.pointerType !== "touch") tiroEntrada.atira = false;
    });
    tela.addEventListener("pointercancel", tiroToqueTermina);
    tela.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  document.addEventListener("mousemove", tiroMouseMove);
  document.addEventListener("wheel", (e) => { if (tiroNaPartida()) tiroEntrada.proximaArma = true; }, { passive: true });
  document.addEventListener("pointerlockchange", () => {
    if (document.pointerLockElement) {
      tiroEntrada.mouseTravado = true;
    } else if (tiroEntrada.mouseTravado) {
      // Soltar o mouse (Esc) durante a partida = pausar
      tiroEntrada.mouseTravado = false;
      if (tiroNaPartida()) tiroPausar();
    }
  });

  tiroLigarBotao("tiroFogoBtn", () => { tiroEntrada.atira = true; }, () => { tiroEntrada.atira = false; });
  tiroLigarBotao("tiroArmaBtn", () => { tiroEntrada.proximaArma = true; });
  tiroLigarBotao("tiroKitBtn", () => { tiroEntrada.usar = "kit"; });
  tiroLigarMochila();
  tiroLigarBotao("tiroRecargaBtn", () => { tiroEntrada.recarregar = true; });
  tiroLigarBotao("tiroPausaBtn", () => tiroPausar());
}
//@@ARQUIVO js/tiro/jogo/estado.js
/* js/tiro/jogo/estado.js
   JOGO DE TIRO: o objeto tiroJogo com o estado da partida (jogador, inimigos, itens, ondas, armas, câmera).
   Todos os outros arquivos de js/tiro/jogo/ leem e mudam este objeto. Dados em js/tiro/dados.js e motor em js/tiro/motor.js.
*/

const tiroJogo = {
  estado: "parado",      // parado | inicio | jogando | pausado | fim
  x: 1.5, y: 1.5, ang: 0,
  vida: 100, reserva: 0, municao: 0,
  pontos: 0, abates: 0, onda: 0, paraNascer: 0, tempoParaNascer: 0, pausaDeOnda: 1, avisoDeOnda: 0,
  inimigos: [], itens: [],
  passo: 0, andando: 0,
  tempoDeTiro: 0, recuo: 0, clarao: 0, recarregando: 0, semMunicao: 0,
  inclinacao: 0,
  arma: 0, armaVisual: 0, armaAnterior: 0, armasLiberadas: 1, estadoArmas: [], trocando: 0, avisoDeArma: 0, armaNova: 0,
  piscaDeDano: 0, acerto: 0, acertoFatal: false, dpr: 1, recorde: 0, largura: 320, altura: TIRO.alturaInterna,
  quadroPedido: 0, ultimoInstante: 0,
};
//@@ARQUIVO js/tiro/jogo/recorde-e-sons.js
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
//@@ARQUIVO js/tiro/jogo/partida.js
/* js/tiro/jogo/partida.js
   JOGO DE TIRO: começar uma partida, escolher e trocar de arma e recarregar.
*/

// ----- Partida -----

// Zera o jogador, os inimigos, os itens e a onda e começa uma partida nova.
function tiroNovaPartida() {
  const inicio = tiroPosicaoInicial();

  Object.assign(tiroJogo, {
    x: inicio.x, y: inicio.y, ang: 0,
    vida: TIRO.jogador.vidaMaxima,
    municao: TIRO.armas[0].carregador, reserva: TIRO.armas[0].reservaInicial,
    inclinacao: 0,
    arma: 0, armaVisual: 0, armaAnterior: 0, armasLiberadas: 1, trocando: 0, avisoDeArma: 0, armaNova: 0,
    estadoArmas: TIRO.armas.map((a) => ({ municao: a.carregador, reserva: a.reservaInicial })),
    pontos: 0, abates: 0, onda: 0, paraNascer: 0, tempoParaNascer: 0, pausaDeOnda: 1.2, avisoDeOnda: 0,
    inimigos: [], itens: [], mochila: tiroMochilaVazia(), avisoDeKit: 0, projeteis: [], explosoes: [], tremor: 0, brilho: 0, mochilaAberta: false,
    passo: 0, andando: 0,
    tempoDeTiro: 0, recuo: 0, clarao: 0, recarregando: 0, semMunicao: 0, piscaDeDano: 0, acerto: 0, acertoFatal: false,
    recorde: tiroLerRecorde(),
  });

  tiroLimparEntrada();
}

// ----- Armas -----

// Dados da arma que o jogador está segurando.
function tiroArmaAtual(jogo = tiroJogo) {
  return TIRO.armas[jogo.arma] || TIRO.armas[0];
}

// Guarda o pente e a reserva da arma em mãos na lista; e traz de volta
function tiroSalvarArma(jogo) {
  jogo.estadoArmas[jogo.arma] = { municao: jogo.municao, reserva: jogo.reserva };
}

// Recupera a arma escolhida da última vez.
function tiroCarregarArma(jogo) {
  const st = jogo.estadoArmas[jogo.arma];

  jogo.municao = st.municao;
  jogo.reserva = st.reserva;
}

// Libera as armas cujo desbloqueio já chegou (por onda) e avisa quando surge uma nova
function tiroLiberarArmas(jogo) {
  let n = jogo.armasLiberadas;

  while (n < TIRO.armas.length && TIRO.armas[n].desbloqueio <= jogo.onda) n += 1;

  if (n > jogo.armasLiberadas) {
    jogo.armasLiberadas = n;
    jogo.armaNova = n - 1;
    jogo.avisoDeArma = 3.2;
  }
}

// Troca para a arma de índice dado, se estiver liberada.
function tiroTrocarArma(jogo, indice) {
  if (indice < 0 || indice >= jogo.armasLiberadas || indice === jogo.arma || jogo.trocando > 0) return;

  tiroSalvarArma(jogo);
  jogo.armaAnterior = jogo.arma;
  jogo.arma = indice;
  tiroCarregarArma(jogo);
  jogo.recarregando = 0;
  jogo.trocando = 0.32;
  jogo.tempoDeTiro = Math.max(jogo.tempoDeTiro, 0.32);
  jogo.recuo = 0;
  jogo.clarao = 0;
  tiroSomDeTroca();
}

// Começa a recarregar a arma (leva um tempo).
function tiroIniciarRecarga() {
  const arma = tiroArmaAtual();
  const faltam = arma.carregador - tiroJogo.municao;

  if (tiroJogo.recarregando > 0 || tiroJogo.trocando > 0 || faltam <= 0 || tiroJogo.reserva <= 0) return;

  tiroJogo.recarregando = arma.recarga;
  tiroSomDeRecarga();
}

// Termina a recarga e enche o pente com a munição da reserva.
function tiroTerminarRecarga() {
  const faltam = tiroArmaAtual().carregador - tiroJogo.municao;
  const leva = Math.min(faltam, tiroJogo.reserva);

  tiroJogo.municao += leva;
  tiroJogo.reserva -= leva;
}
//@@ARQUIVO js/tiro/jogo/disparo.js
/* js/tiro/jogo/disparo.js
   JOGO DE TIRO: o disparo: que inimigos um tiro acerta (com desvio, alcance e perfuração), o alvo da mira e o ato de atirar.
*/

// Inimigos atingidos por um raio saído da mira (desvio = ângulo extra). Mais perto primeiro; a parede
// bloqueia; sem "perfura" só o primeiro conta.
function tiroAcertosNoRaio(jogo, desvio = 0, alcance = Infinity, perfura = false, desvioV = 0) {
  const a = jogo.ang + desvio;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  // Inclinação do tiro: quanto ele sobe (ou desce) por unidade andada. O olho fica a meia altura da parede,
  // então o tiro bate no piso ou no teto a 0,5 / inclinação de distância.
  const inclina = (jogo.inclinacao || 0) + desvioV;
  let limite = Math.min(alcance, tiroDistanciaAteParede(jogo.x, jogo.y, dx, dy));

  if (Math.abs(inclina) > 1e-6) limite = Math.min(limite, 0.5 / Math.abs(inclina));

  const lista = [];

  for (const e of jogo.inimigos) {
    if (e.estado === "morrendo") continue;

    const rx = e.x - jogo.x;
    const ry = e.y - jogo.y;
    const t = rx * dx + ry * dy;       // quão à frente
    const lateral = Math.abs(rx * dy - ry * dx);

    if (t <= 0.1 || t >= limite || lateral >= TIRO.inimigos[e.tipo].raio + 0.06) continue;

    // Altura do tiro ao passar pelo inimigo contra o corpo dele (do pé à cabeça, com folga)
    const parametros = TIRO.inimigos[e.tipo];
    const pe = -0.5 + parametros.elevacao;
    const altura = inclina * t;
    const corpo = parametros.escala * (e.agachado > 0 ? 0.62 : 1);      // agachado: mais baixo

    if (altura < pe - 0.05 || altura > pe + corpo + 0.05) continue;

    lista.push({ e, t });
  }

  lista.sort((p, q) => p.t - q.t);

  return perfura ? lista : lista.slice(0, 1);
}

// Inimigo mais perto no centro da mira (mantido por compatibilidade)
function tiroAlvoDaMira(jogo) {
  const r = tiroAcertosNoRaio(jogo);

  return r.length ? r[0].e : null;
}

// Dispara a arma: gasta munição, resolve os acertos, dá coice e toca o som.
function tiroAtirar(jogo) {
  if (jogo.recarregando > 0 || jogo.tempoDeTiro > 0 || jogo.trocando > 0) return;

  const arma = tiroArmaAtual(jogo);

  if (jogo.municao <= 0) {
    if (jogo.semMunicao <= 0) {
      tiroSomVazio();
      jogo.semMunicao = 0.5;
    }

    tiroIniciarRecarga();

    return;
  }

  jogo.municao -= 1;
  jogo.tempoDeTiro = arma.cadencia;
  jogo.recuo = arma.coice;
  jogo.clarao = 0.07;
  jogo.disparouAgora = true;      // os inimigos perto da mira percebem o tiro e podem reagir
  tiroSomDeTiro(arma.id);

  let acertou = false;
  let matou = false;

  for (let i = 0; i < arma.balas; i++) {
    const desvio = (Math.random() * 2 - 1) * arma.espalhamento;

    const desvioV = (Math.random() * 2 - 1) * arma.espalhamento;

    for (const { e, t } of tiroAcertosNoRaio(jogo, desvio, arma.alcance, arma.perfura, desvioV)) {
      const queda = arma.alcance < 99 ? 1 - 0.55 * Math.min(1, t / arma.alcance) : 1;

      acertou = true;
      if (tiroDanoNoInimigo(jogo, e, arma.dano * queda)) matou = true;
    }
  }

  if (acertou) {
    jogo.acertoFatal = matou;
    jogo.acerto = 0.18;
    tiroSomDeAcerto();
  }
}
//@@ARQUIVO js/tiro/jogo/atualizar.js
/* js/tiro/jogo/atualizar.js
   JOGO DE TIRO: a atualização de um quadro: jogador (andar, girar, colisão), arma (cadência e recarga) e o passo completo.
*/

// ----- Atualização de um quadro -----

// Atualiza o jogador: andar, girar, colidir com paredes, pegar itens e balanço da câmera.
function tiroAtualizarJogador(jogo, dt) {
  const e = tiroEntrada;

  // Giro: teclas + mouse/toque
  let giro = ((e.giraDireita ? 1 : 0) - (e.giraEsquerda ? 1 : 0)) * TIRO.jogador.giroTeclas * dt + e.olhar;

  e.olhar = 0;
  jogo.ang += giro;

  // Olhar para cima e para baixo (mouse, arrastar o dedo, PgUp/PgDn; C recentraliza)
  const max = TIRO.jogador.inclinacaoMaxima;

  jogo.inclinacao += e.olharV + ((e.olhaCima ? 1 : 0) - (e.olhaBaixo ? 1 : 0)) * TIRO.jogador.giroVerticalTeclas * dt;
  jogo.inclinacao = Math.max(-max, Math.min(max, jogo.inclinacao));
  e.olharV = 0;

  if (e.centralizar) {
    jogo.inclinacao = 0;
    e.centralizar = false;
  }

  // Movimento: frente/trás e de lado, em relação à direção em que olha
  let frente = (e.frente ? 1 : 0) - (e.tras ? 1 : 0) - e.joyY;
  let lado = (e.direita ? 1 : 0) - (e.esquerda ? 1 : 0) + e.joyX;
  const tamanho = Math.hypot(frente, lado);

  if (tamanho > 1) {
    frente /= tamanho;
    lado /= tamanho;
  }

  const dx = Math.cos(jogo.ang) * frente + -Math.sin(jogo.ang) * lado;
  const dy = Math.sin(jogo.ang) * frente + Math.cos(jogo.ang) * lado;
  const passo = TIRO.jogador.velocidade * dt;

  if (tiroPodeAndar(jogo.x + dx * passo, jogo.y, TIRO.jogador.raio)) jogo.x += dx * passo;
  if (tiroPodeAndar(jogo.x, jogo.y + dy * passo, TIRO.jogador.raio)) jogo.y += dy * passo;

  jogo.andando = Math.min(1, tamanho);
  jogo.passo += dt * jogo.andando;

  // um passo a cada vez que o pé "bate" (mesmo ritmo do balanço da arma)
  const pe = Math.floor((jogo.passo * 9) / Math.PI);

  if (jogo.andando > 0.2 && pe !== jogo.ultimoPe) tiroSomDePasso(pe % 2);

  jogo.ultimoPe = pe;
}

// Atualiza a arma: cadência, recarga, coice e troca.
function tiroAtualizarArma(jogo, dt) {
  jogo.tempoDeTiro = Math.max(0, jogo.tempoDeTiro - dt);
  jogo.recuo = Math.max(0, jogo.recuo - dt * 6);
  jogo.clarao = Math.max(0, jogo.clarao - dt);
  jogo.acerto = Math.max(0, jogo.acerto - dt);
  jogo.trocando = Math.max(0, jogo.trocando - dt);
  jogo.avisoDeArma = Math.max(0, jogo.avisoDeArma - dt);

  if (tiroEntrada.trocarPara >= 0) tiroTrocarArma(jogo, tiroEntrada.trocarPara);
  else if (tiroEntrada.proximaArma && jogo.armasLiberadas > 1) tiroTrocarArma(jogo, (jogo.arma + 1) % jogo.armasLiberadas);

  tiroEntrada.trocarPara = -1;
  tiroEntrada.proximaArma = false;
  jogo.semMunicao = Math.max(0, jogo.semMunicao - dt);

  if (jogo.recarregando > 0) {
    jogo.recarregando -= dt;

    if (jogo.recarregando <= 0) {
      jogo.recarregando = 0;
      tiroTerminarRecarga();
    }
  } else if (tiroEntrada.recarregar) {
    tiroIniciarRecarga();
  }

  tiroEntrada.recarregar = false;

  if (tiroEntrada.usar) tiroUsarItem(jogo, tiroEntrada.usar);

  tiroEntrada.usar = "";
  jogo.avisoDeKit = Math.max(0, (jogo.avisoDeKit || 0) - dt);

  if (tiroEntrada.atira && jogo.vida > 0) tiroAtirar(jogo);

  // Pente vazio e ainda tem reserva: recarrega sozinho
  if (jogo.municao <= 0 && jogo.recarregando <= 0 && jogo.reserva > 0 && jogo.tempoDeTiro <= 0) tiroIniciarRecarga();
}

// Passo completo do jogo: jogador, arma, inimigos, tiros e ondas.
function tiroAtualizar(jogo, dt) {
  tiroAtualizarJogador(jogo, dt);
  tiroAtualizarArma(jogo, dt);
  tiroAtualizarInimigos(jogo, dt);
  tiroAtualizarItens(jogo);
  tiroAtualizarMochila(jogo, dt);
  tiroAtualizarOndas(jogo, dt);
  jogo.disparouAgora = false;

  jogo.piscaDeDano = Math.max(0, jogo.piscaDeDano - dt);
  jogo.avisoDeOnda = Math.max(0, jogo.avisoDeOnda - dt);

  if (jogo.vida <= 0) tiroTerminarPartida();
}
//@@ARQUIVO js/tiro/jogo/pintura.js
/* js/tiro/jogo/pintura.js
   JOGO DE TIRO: HUD e arma são desenhados numa camada própria, em alta resolução (nítidos), por cima do mundo pixelado.
   Aqui: o texto e a placa do HUD e a pintura de cada arma (pistola, escopeta, submetralhadora e plasma).
*/

// ----- HUD e arma: desenhados numa camada própria, em alta resolução (nítidos), por cima do mundo pixelado -----

// Escreve texto no HUD com fonte, cor, alinhamento e sombra.
function tiroTexto(ctx, texto, x, y, tamanho, cor, alinhar = "left", espaco = 0) {
  ctx.font = `800 ${tamanho}px ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace`;
  ctx.textAlign = alinhar;
  ctx.textBaseline = "alphabetic";

  if ("letterSpacing" in ctx) ctx.letterSpacing = `${espaco}px`;

  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(2, tamanho / 6);
  ctx.strokeStyle = "rgba(0,0,0,0.65)";
  ctx.strokeText(texto, x, y);
  ctx.fillStyle = cor;
  ctx.fillText(texto, x, y);

  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
}

// Placa escura com borda, usada de fundo dos itens do HUD.
function tiroPlaca(ctx, x, y, w, h, raio = 8) {
  ctx.beginPath();
  ctx.moveTo(x + raio, y);
  ctx.arcTo(x + w, y, x + w, y + h, raio);
  ctx.arcTo(x + w, y + h, x, y + h, raio);
  ctx.arcTo(x, y + h, x, y, raio);
  ctx.arcTo(x, y, x + w, y, raio);
  ctx.closePath();
  ctx.fillStyle = "rgba(6,10,22,0.58)";
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(120,200,255,0.25)";
  ctx.stroke();
}

// Desenha a pistola vista de cima da mão, com metal, luz e sombra.
function tiroPintarPistola(ctx) {
  let g;

  g = ctx.createLinearGradient(-36, 0, 36, 0);
  g.addColorStop(0, "#232a38");
  g.addColorStop(0.45, "#5b667c");
  g.addColorStop(1, "#262d3b");
  ctx.fillStyle = g;
  ctx.fillRect(-36, -158, 72, 52);

  // corrediça em perspectiva (afunila para a frente)
  g = ctx.createLinearGradient(-26, 0, 26, 0);
  g.addColorStop(0, "#313a4b");
  g.addColorStop(0.5, "#8793aa");
  g.addColorStop(1, "#343d4f");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-30, -158);
  ctx.lineTo(30, -158);
  ctx.lineTo(15, -214);
  ctx.lineTo(-15, -214);
  ctx.closePath();
  ctx.fill();

  // faixa de energia
  ctx.fillStyle = "#00e5ff";
  ctx.shadowColor = "#00e5ff";
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(-3.5, -160);
  ctx.lineTo(3.5, -160);
  ctx.lineTo(1.6, -208);
  ctx.lineTo(-1.6, -208);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  // boca do cano
  ctx.fillStyle = "#10141c";
  ctx.beginPath();
  ctx.ellipse(0, -216, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#04060a";
  ctx.beginPath();
  ctx.ellipse(0, -216, 7, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // alça de mira e massa de mira
  ctx.fillStyle = "#0e1218";
  ctx.fillRect(-26, -166, 10, 8);
  ctx.fillRect(16, -166, 10, 8);
  ctx.fillRect(-2.5, -222, 5, 8);

  // brilho de borda
  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-30, -158);
  ctx.lineTo(-15, -214);
  ctx.stroke();

  return -222;
}

// Desenha a escopeta.
function tiroPintarEscopeta(ctx) {
  let g = ctx.createLinearGradient(-22, 0, 22, 0);

  // tubo do carregador (embaixo do cano)
  g.addColorStop(0, "#1c222d"); g.addColorStop(0.5, "#4a5568"); g.addColorStop(1, "#1c222d");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-24, -128); ctx.lineTo(24, -128); ctx.lineTo(13, -204); ctx.lineTo(-13, -204); ctx.closePath(); ctx.fill();

  // caixa da culatra
  g = ctx.createLinearGradient(-38, 0, 38, 0);
  g.addColorStop(0, "#232a38"); g.addColorStop(0.5, "#697590"); g.addColorStop(1, "#272e3c");
  ctx.fillStyle = g;
  ctx.fillRect(-38, -160, 76, 48);

  // cano
  g = ctx.createLinearGradient(-16, 0, 16, 0);
  g.addColorStop(0, "#2a3140"); g.addColorStop(0.5, "#aab4c8"); g.addColorStop(1, "#2d3545");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-18, -160); ctx.lineTo(18, -160); ctx.lineTo(10, -224); ctx.lineTo(-10, -224); ctx.closePath(); ctx.fill();

  // coronha de bomba (madeira)
  g = ctx.createLinearGradient(-34, 0, 34, 0);
  g.addColorStop(0, "#5a3319"); g.addColorStop(0.5, "#a86a38"); g.addColorStop(1, "#4d2c15");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-34, -112); ctx.lineTo(34, -112); ctx.lineTo(24, -172); ctx.lineTo(-24, -172); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(30,15,6,0.6)"; ctx.lineWidth = 2;

  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-30 + i * 2, -122 - i * 13); ctx.lineTo(30 - i * 2, -122 - i * 13); ctx.stroke(); }

  // boca larga e massa de mira
  ctx.fillStyle = "#0b0e14"; ctx.beginPath(); ctx.ellipse(0, -225, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e4a23a"; ctx.fillRect(-2.5, -233, 5, 8);
  ctx.strokeStyle = "rgba(255,255,255,0.3)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-18, -160); ctx.lineTo(-10, -224); ctx.stroke();

  return -230;
}

// Desenha a submetralhadora.
function tiroPintarSubmetralhadora(ctx) {
  let g = ctx.createLinearGradient(-32, 0, 32, 0);

  g.addColorStop(0, "#1f2a24"); g.addColorStop(0.5, "#56685c"); g.addColorStop(1, "#222e27");
  ctx.fillStyle = g;
  ctx.fillRect(-32, -156, 64, 56);

  // parte de cima, em perspectiva
  g = ctx.createLinearGradient(-26, 0, 26, 0);
  g.addColorStop(0, "#2b3a31"); g.addColorStop(0.5, "#8aa092"); g.addColorStop(1, "#2d3d33");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-28, -156); ctx.lineTo(28, -156); ctx.lineTo(13, -206); ctx.lineTo(-13, -206); ctx.closePath(); ctx.fill();

  // proteção do cano com furos
  ctx.fillStyle = "#171d19"; ctx.fillRect(-11, -222, 22, 18);
  ctx.fillStyle = "#050806";

  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(-5, -208 - i * 5, 2.2, 1.4, 0, 0, Math.PI * 2); ctx.ellipse(5, -208 - i * 5, 2.2, 1.4, 0, 0, Math.PI * 2); ctx.fill(); }

  ctx.fillStyle = "#04060a"; ctx.beginPath(); ctx.ellipse(0, -223, 8, 3, 0, 0, Math.PI * 2); ctx.fill();

  // listra laranja e mira de ponto vermelho
  ctx.fillStyle = "#ff8a1f"; ctx.fillRect(-30, -128, 60, 4);
  ctx.fillStyle = "#12161a"; ctx.fillRect(-9, -176, 18, 14);
  ctx.fillStyle = "#ff2e63"; ctx.shadowColor = "#ff2e63"; ctx.shadowBlur = 10; ctx.fillRect(-1.6, -171, 3.2, 3.2); ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-28, -156); ctx.lineTo(-13, -206); ctx.stroke();

  return -224;
}

// Desenha o rifle de plasma, com núcleo brilhante.
function tiroPintarPlasma(ctx) {
  let g = ctx.createLinearGradient(-36, 0, 36, 0);

  g.addColorStop(0, "#241a33"); g.addColorStop(0.5, "#6a5a8c"); g.addColorStop(1, "#271c36");
  ctx.fillStyle = g;
  ctx.fillRect(-36, -158, 72, 52);

  // trilhos que se abrem para a frente
  g = ctx.createLinearGradient(-30, 0, 30, 0);
  g.addColorStop(0, "#3b2c52"); g.addColorStop(0.5, "#9a86c4"); g.addColorStop(1, "#3b2c52");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-32, -158); ctx.lineTo(-14, -158); ctx.lineTo(-10, -228); ctx.lineTo(-20, -228); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(32, -158); ctx.lineTo(14, -158); ctx.lineTo(10, -228); ctx.lineTo(20, -228); ctx.closePath(); ctx.fill();

  // núcleo de plasma entre os trilhos
  ctx.shadowColor = "#ff5cff"; ctx.shadowBlur = 18;
  const nuc = ctx.createLinearGradient(0, -158, 0, -228);

  nuc.addColorStop(0, "#ffd1ff"); nuc.addColorStop(1, "#b43cff");
  ctx.fillStyle = nuc;
  ctx.beginPath(); ctx.moveTo(-7, -158); ctx.lineTo(7, -158); ctx.lineTo(4, -226); ctx.lineTo(-4, -226); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;

  // anéis das bobinas
  ctx.strokeStyle = "#5ff2ff"; ctx.lineWidth = 3;

  for (const y of [-176, -194, -212]) { ctx.beginPath(); ctx.ellipse(0, y, 21 - (y + 176) / -4.5 * 0.5, 4, 0, 0, Math.PI * 2); ctx.stroke(); }

  ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-32, -158); ctx.lineTo(-20, -228); ctx.stroke();

  return -230;
}
//@@ARQUIVO js/tiro/jogo/arma-e-mira.js
/* js/tiro/jogo/arma-e-mira.js
   JOGO DE TIRO: a arma na parte de baixo da tela (balanço, coice, recarga, clarão) e a mira no centro.
*/

// Desenha a arma na parte de baixo da tela, com balanço, coice, recarga e clarão do disparo.
function tiroDesenharArma(ctx, cw, ch, jogo) {
  const k = (ch * 0.46) / 230;                       // 230 unidades = altura da arma
  const balanco = Math.sin(jogo.passo * 9) * 5 * jogo.andando;
  const sobe = Math.abs(Math.cos(jogo.passo * 9)) * 4 * jogo.andando;
  const coice = Math.min(1.4, jogo.recuo);          // volta a 0 depois de cada tiro
  const recarga = jogo.recarregando > 0 ? Math.sin((1 - jogo.recarregando / tiroArmaAtual(jogo).recarga) * Math.PI) : 0;
  const troca = jogo.trocando > 0 ? Math.sin((jogo.trocando / 0.32) * Math.PI) : 0;   // desce e sobe

  // A arma desenhada só muda no meio da troca (quando está fora da tela)
  jogo.armaVisual = jogo.trocando > 0.16 ? jogo.armaAnterior : jogo.arma;

  ctx.save();
  ctx.translate(cw * 0.5 + balanco, ch + 6 * k + sobe + coice * 22 * k + recarga * 120 * k + troca * 260 * k);
  ctx.rotate((coice * -0.045) + recarga * 0.35);
  ctx.scale(k, k);

  // antebraço (manga)
  let g = ctx.createLinearGradient(-80, 0, 80, 0);

  g.addColorStop(0, "#1a2130");
  g.addColorStop(0.5, "#34415a");
  g.addColorStop(1, "#1a2130");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-86, 4);
  ctx.lineTo(-50, -70);
  ctx.lineTo(50, -70);
  ctx.lineTo(86, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#00e5ff";
  ctx.fillRect(-52, -70, 104, 4);

  // mão e empunhadura
  g = ctx.createLinearGradient(-44, 0, 44, 0);
  g.addColorStop(0, "#9a6444");
  g.addColorStop(0.5, "#dba37c");
  g.addColorStop(1, "#8d5a3c");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-46, -62);
  ctx.lineTo(-34, -112);
  ctx.lineTo(34, -112);
  ctx.lineTo(46, -62);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(60,30,18,0.55)";
  ctx.lineWidth = 2;

  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-40 + i * 3, -72 - i * 12);
    ctx.lineTo(40 - i * 3, -72 - i * 12);
    ctx.stroke();
  }

  // corpo da arma (cada uma tem o seu desenho)
  const pintores = { pistola: tiroPintarPistola, escopeta: tiroPintarEscopeta, submetralhadora: tiroPintarSubmetralhadora, plasma: tiroPintarPlasma };
  const arma = TIRO.armas[jogo.armaVisual] || TIRO.armas[0];
  const boca = (pintores[arma.id] || tiroPintarPistola)(ctx);

  // clarão do tiro: estrela + núcleo + feixe, na boca do cano
  if (jogo.clarao > 0) {
    const forca = Math.min(1, jogo.clarao / 0.07);
    const raio = 32 * arma.clarao * (0.7 + forca * 0.5);

    ctx.save();
    ctx.translate(0, boca);
    ctx.globalCompositeOperation = "lighter";

    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, raio * 1.5);

    halo.addColorStop(0, arma.cores[0]);
    halo.addColorStop(0.35, "rgba(255,150,40,0.55)");
    halo.addColorStop(1, "rgba(255,80,0,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(-raio * 1.5, -raio * 1.5, raio * 3, raio * 3);

    ctx.fillStyle = arma.cores[1];
    ctx.beginPath();

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.2;
      const r = i % 2 === 0 ? raio : raio * 0.32;

      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 1.25);
    }

    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 0, raio * 0.26, 0, Math.PI * 2);
    ctx.fill();

    // feixe indo para a frente
    ctx.fillStyle = "rgba(255,200,90,0.7)";
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(5, 0);
    ctx.lineTo(1.5, -raio * 1.6);
    ctx.lineTo(-1.5, -raio * 1.6);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  ctx.restore();
}

// Desenha a mira no centro; fecha, abre e muda de cor conforme a situação.
function tiroDesenharMira(ctx, cw, ch, jogo) {
  const cx = cw / 2;
  const cy = ch / 2;
  const abre = 6 + Math.min(1.4, jogo.recuo) * 7;
  const cor = jogo.acerto > 0 ? "#ff4d6d" : "#ffffff";

  ctx.lineCap = "round";

  for (const passo of [3.5, 1.4]) {
    ctx.strokeStyle = passo > 2 ? "rgba(0,0,0,0.55)" : cor;
    ctx.lineWidth = passo;
    ctx.beginPath();
    ctx.moveTo(cx - abre - 8, cy); ctx.lineTo(cx - abre, cy);
    ctx.moveTo(cx + abre, cy); ctx.lineTo(cx + abre + 8, cy);
    ctx.moveTo(cx, cy - abre - 8); ctx.lineTo(cx, cy - abre);
    ctx.moveTo(cx, cy + abre); ctx.lineTo(cx, cy + abre + 8);
    ctx.stroke();
  }

  ctx.fillStyle = cor;
  ctx.fillRect(cx - 1, cy - 1, 2, 2);

  // marcador de acerto (X)
  if (jogo.acerto > 0) {
    const d = 10 + (0.18 - jogo.acerto) * 40;

    ctx.strokeStyle = jogo.acertoFatal ? "#ff2e63" : "#ffffff";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - d, cy - d); ctx.lineTo(cx - d * 0.45, cy - d * 0.45);
    ctx.moveTo(cx + d, cy - d); ctx.lineTo(cx + d * 0.45, cy - d * 0.45);
    ctx.moveTo(cx - d, cy + d); ctx.lineTo(cx - d * 0.45, cy + d * 0.45);
    ctx.moveTo(cx + d, cy + d); ctx.lineTo(cx + d * 0.45, cy + d * 0.45);
    ctx.stroke();
  }
}
//@@ARQUIVO js/tiro/jogo/hud-paineis.js
/* js/tiro/jogo/hud-paineis.js
   JOGO DE TIRO: pedaços do HUD: nome da arma, fila de armas, minimapa, placa da mochila (com o botão de toque por cima) e nome dos itens.
*/

// Nome traduzido de uma arma.
function tiroNomeDaArma(id) {
  const nomes = {
    pistola: traduzir("tiro.armaPistola"),
    escopeta: traduzir("tiro.armaEscopeta"),
    submetralhadora: traduzir("tiro.armaSubmetralhadora"),
    plasma: traduzir("tiro.armaPlasma"),
  };

  return nomes[id] || "";
}

// Fileira de quadradinhos 1-4 sob o minimapa: arma em mãos acesa, bloqueadas apagadas
function tiroDesenharSlots(ctx, cw, jogo, y) {
  const lado = 20;
  const folga = 5;
  const total = TIRO.armas.length * (lado + folga) - folga;
  let x = cw - total - 10;

  TIRO.armas.forEach((a, i) => {
    const livre = i < jogo.armasLiberadas;
    const atual = i === jogo.arma;

    ctx.fillStyle = atual ? "rgba(0,229,255,0.35)" : "rgba(6,10,22,0.58)";
    ctx.fillRect(x, y, lado, lado);
    ctx.lineWidth = atual ? 2 : 1;
    ctx.strokeStyle = atual ? "#00e5ff" : "rgba(120,200,255,0.25)";
    ctx.strokeRect(x, y, lado, lado);
    tiroTexto(ctx, String(i + 1), x + lado / 2, y + 15, 12, livre ? "#ffffff" : "rgba(255,255,255,0.25)", "center");
    x += lado + folga;
  });
}

// Desenha o minimapa com paredes, jogador e inimigos.
function tiroDesenharMinimapa(ctx, cw, jogo) {
  const celula = cw >= 520 ? 4 : 3;
  const largura = TIRO_MAPA[0].length * celula;
  const altura = TIRO_MAPA.length * celula;
  const x0 = cw - largura - 10;
  const y0 = 10;

  tiroPlaca(ctx, x0 - 4, y0 - 4, largura + 8, altura + 8, 6);

  for (let y = 0; y < TIRO_MAPA.length; y++) {
    for (let x = 0; x < TIRO_MAPA[0].length; x++) {
      const tipo = tiroParedeEm(x, y);

      if (!tipo) continue;

      ctx.fillStyle = TIRO_COR_DA_PAREDE[tipo];
      ctx.fillRect(x0 + x * celula, y0 + y * celula, celula, celula);
    }
  }

  ctx.fillStyle = "#ff2e63";

  for (const e of jogo.inimigos) {
    if (e.estado !== "morrendo") {
      ctx.beginPath();
      ctx.arc(x0 + e.x * celula, y0 + e.y * celula, celula * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const px = x0 + jogo.x * celula;
  const py = y0 + jogo.y * celula;

  ctx.fillStyle = "#00e5ff";
  ctx.beginPath();
  ctx.arc(px, py, celula * 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#00e5ff";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px + Math.cos(jogo.ang) * celula * 2.6, py + Math.sin(jogo.ang) * celula * 2.6);
  ctx.stroke();
}

// Desenha a placa da mochila no HUD (o botão de toque fica invisível por cima).
function tiroDesenharMochila(ctx, x, y, u, jogo) {
  const total = tiroTotalNaMochila(jogo);
  const w = 78 * u;
  const h = 30 * u;

  tiroPlaca(ctx, x, y, w, h);
  tiroPosicionarBotaoDaMochila(x, y, w, h);

  // mochilinha: corpo, bolso e alça (o clique de verdade é do botão HTML #tiroMochilaBtn, por cima)
  const bx = x + 10 * u;
  const by = y + 7 * u;

  ctx.strokeStyle = "rgba(190,215,255,0.9)";
  ctx.lineWidth = Math.max(1.5, 1.8 * u);
  ctx.beginPath();
  ctx.arc(bx + 7 * u, by + 1 * u, 4 * u, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = total > 0 ? "#3b6ea8" : "#2a3a52";
  ctx.fillRect(bx, by + 1 * u, 14 * u, 16 * u);
  ctx.fillStyle = total > 0 ? "#f4f4f4" : "#8a96a8";
  ctx.fillRect(bx + 3 * u, by + 7 * u, 8 * u, 7 * u);
  ctx.fillStyle = total > 0 ? "#e0245e" : "#5a3a48";
  ctx.fillRect(bx + 6.2 * u, by + 8 * u, 1.6 * u, 5 * u);
  ctx.fillRect(bx + 4.5 * u, by + 9.7 * u, 5 * u, 1.6 * u);

  tiroTexto(ctx, `x${total}`, x + w - 8 * u, y + 21 * u, 15 * u, total > 0 ? "#ffffff" : "rgba(180,210,255,0.6)", "right");

  if (jogo.avisoDeKit > 0) {
    const id = jogo.ultimoGuardado || "kit";

    ctx.globalAlpha = Math.min(1, jogo.avisoDeKit);
    tiroTexto(ctx, traduzir("tiro.guardado", { item: tiroNomeDoItem(id) }), x + w + 8 * u, y + 20 * u, 11 * u, "#7dffb0", "left", 1.2);
    ctx.globalAlpha = 1;
  }
}

// O botão HTML (clicável) fica exatamente por cima da placa desenhada; só mexe no estilo quando o tamanho muda
let tiroPosicaoDoBotaoDaMochila = "";

// Põe o botão invisível da mochila exatamente em cima da placa desenhada.
function tiroPosicionarBotaoDaMochila(x, y, w, h) {
  const botao = document.getElementById("tiroMochilaBtn");
  const dpr = tiroJogo.dpr || 1;

  if (!botao || !botao.style) return;

  const chave = [x, y, w, h, dpr].join(",");

  if (chave === tiroPosicaoDoBotaoDaMochila) return;

  tiroPosicaoDoBotaoDaMochila = chave;
  botao.style.left = `${x / dpr}px`;
  botao.style.top = `${y / dpr}px`;
  botao.style.width = `${w / dpr}px`;
  botao.style.height = `${h / dpr}px`;
}

// Nome traduzido de um item.
function tiroNomeDoItem(id) {
  if (id === "granada") return traduzir("tiro.itemGranada");
  if (id === "bomba") return traduzir("tiro.itemBomba");
  if (id === "faca") return traduzir("tiro.itemFaca");
  if (id === "atordoante") return traduzir("tiro.itemAtordoante");

  return traduzir("tiro.itemKit");
}
//@@ARQUIVO js/tiro/jogo/hud.js
/* js/tiro/jogo/hud.js
   JOGO DE TIRO: o HUD completo, os efeitos de tela (dano, vida baixa, aviso de onda) e o desenho de um quadro inteiro.
*/

// Desenha todo o HUD: vida, munição, pontos, onda, slots, minimapa e mochila.
function tiroDesenharHud(ctx, cw, ch, jogo) {
  const u = Math.max(0.85, Math.min(1.25, Math.min(cw, ch) / 440));
  const m = 10;

  // Placar e onda (alto, à esquerda)
  const larg = 118 * u;

  tiroPlaca(ctx, m, m, larg, 50 * u);
  tiroTexto(ctx, traduzir("tiro.placar"), m + 10, m + 16 * u, 10 * u, "rgba(180,210,255,0.85)", "left", 1.5);
  tiroTexto(ctx, String(jogo.pontos), m + 10, m + 40 * u, 22 * u, "#ffffff");
  tiroTexto(ctx, traduzir("tiro.onda", { n: Math.max(1, jogo.onda) }), m + larg - 8, m + 40 * u, 13 * u, "#37f2ff", "right");

  // Mochila (logo abaixo do placar): kits de vida guardados; H (ou o botão KIT) usa um quando a vida baixar
  tiroDesenharMochila(ctx, m, m + 56 * u, u, jogo);

  // Aviso de nova onda: pílula pequena no alto, no centro
  if (jogo.avisoDeOnda > 0 && jogo.onda > 1) {
    ctx.globalAlpha = Math.min(1, jogo.avisoDeOnda);
    tiroTexto(ctx, traduzir("tiro.onda", { n: jogo.onda }), cw / 2, 40 * u, 20 * u, "#ffd23f", "center", 2);
    ctx.globalAlpha = 1;
  }

  // Munição e vida (embaixo, à esquerda; os botões ficam à direita)
  const barra = Math.min(150 * u, cw * 0.36);
  const baixo = ch - m;
  const pouca = jogo.municao <= 3 && jogo.reserva <= 12;
  const texto = jogo.recarregando > 0 ? traduzir("tiro.recarregando") : `${jogo.municao} / ${jogo.reserva}`;

  tiroPlaca(ctx, m, baixo - 74 * u, barra + 20, 74 * u);
  tiroTexto(ctx, tiroNomeDaArma(tiroArmaAtual(jogo).id), m + 10, baixo - 56 * u, 10 * u, "rgba(180,210,255,0.85)", "left", 1.5);
  tiroTexto(ctx, texto, m + 10, baixo - 36 * u, (jogo.recarregando > 0 ? 15 : 22) * u, jogo.recarregando > 0 ? "#ffd23f" : pouca ? "#ff4d6d" : "#ffffff");
  tiroTexto(ctx, traduzir("tiro.municao"), m + 10 + barra, baixo - 36 * u, 9 * u, "rgba(180,210,255,0.7)", "right", 1.2);
  tiroTexto(ctx, traduzir("tiro.vida"), m + 10, baixo - 20 * u, 10 * u, "rgba(180,210,255,0.85)", "left", 1.5);

  const prop = Math.max(0, jogo.vida / TIRO.jogador.vidaMaxima);
  const yBarra = baixo - 14 * u;

  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(m + 10, yBarra, barra, 8 * u);
  ctx.fillStyle = prop > 0.35 ? "#37f27a" : "#ff2e63";
  ctx.fillRect(m + 10, yBarra, barra * prop, 8 * u);

  // Sem munição
  if (jogo.municao <= 0 && jogo.reserva <= 0) tiroTexto(ctx, traduzir("tiro.vazio"), cw / 2, ch * 0.7, 18 * u, "#ff4d6d", "center", 1.5);

  // Minimapa e quadros das armas
  const celulaMapa = cw >= 520 ? 4 : 3;

  if (cw >= 300) tiroDesenharMinimapa(ctx, cw, jogo);

  if (jogo.armasLiberadas > 1) tiroDesenharSlots(ctx, cw, jogo, 10 + TIRO_MAPA.length * (cw >= 300 ? celulaMapa : 0) + 14);

  // Arma nova liberada
  if (jogo.avisoDeArma > 0) {
    ctx.globalAlpha = Math.min(1, jogo.avisoDeArma);
    tiroTexto(ctx, traduzir("tiro.armaNova", { nome: tiroNomeDaArma(TIRO.armas[jogo.armaNova].id) }), cw / 2, ch * 0.2, 16 * u, "#7dffb0", "center", 1.5);
    tiroTexto(ctx, String(jogo.armaNova + 1), cw / 2, ch * 0.2 + 22 * u, 12 * u, "rgba(255,255,255,0.8)", "center");
    ctx.globalAlpha = 1;
  }
}

// Efeitos por cima da tela: clarão vermelho de dano, borda de vida baixa e aviso de onda.
function tiroDesenharEfeitos(ctx, cw, ch, jogo) {
  // Vinheta suave de lente: escurece os cantos e dá foco ao centro
  const vinheta = ctx.createRadialGradient(cw / 2, ch / 2, ch * 0.35, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);

  vinheta.addColorStop(0, "rgba(0,0,10,0)");
  vinheta.addColorStop(1, "rgba(0,0,10,0.5)");
  ctx.fillStyle = vinheta;
  ctx.fillRect(0, 0, cw, ch);

  // Luz quente do tiro iluminando o cenário
  if (jogo.clarao > 0) {
    const luz = ctx.createRadialGradient(cw / 2, ch * 0.78, 10, cw / 2, ch * 0.78, ch * 0.75);

    luz.addColorStop(0, `rgba(255,190,90,${(0.22 * jogo.clarao / 0.07).toFixed(3)})`);
    luz.addColorStop(1, "rgba(255,120,30,0)");
    ctx.fillStyle = luz;
    ctx.fillRect(0, 0, cw, ch);
  }

  // Clarão da granada atordoante (você perto) e fogo de explosão próxima
  if (jogo.brilho > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.92, jogo.brilho).toFixed(3)})`;
    ctx.fillRect(0, 0, cw, ch);
  }

  // Dano e vida baixa: bordas vermelhas
  const baixa = jogo.vida > 0 && jogo.vida < 30 ? 0.18 + Math.sin(jogo.passo * 0 + performance.now() / 220) * 0.06 : 0;
  const alfa = Math.max(Math.min(0.6, jogo.piscaDeDano * 1.3), baixa);

  if (alfa > 0) {
    const grad = ctx.createRadialGradient(cw / 2, ch / 2, ch * 0.25, cw / 2, ch / 2, ch * 0.85);

    grad.addColorStop(0, "rgba(255,0,40,0)");
    grad.addColorStop(1, `rgba(255,0,40,${alfa.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
  }
}

// Desenha um quadro completo: mundo em 3D, arma, HUD e efeitos.
function tiroDesenharQuadro() {
  const canvas = document.getElementById("tiroCanvas");

  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const { largura: W, altura: H } = tiroJogo;

  tiroRenderizarMundo(ctx, W, H, tiroJogo);

  const camada = document.getElementById("tiroHudCanvas");
  const hud = camada && camada.getContext ? camada.getContext("2d") : null;

  if (!hud) return;

  const dpr = tiroJogo.dpr || 1;
  const cw = camada.width / dpr;
  const ch = camada.height / dpr;

  hud.setTransform(dpr, 0, 0, dpr, 0, 0);
  hud.clearRect(0, 0, cw, ch);
  tiroDesenharEfeitos(hud, cw, ch, tiroJogo);
  tiroDesenharArma(hud, cw, ch, tiroJogo);
  tiroDesenharMira(hud, cw, ch, tiroJogo);
  tiroDesenharHud(hud, cw, ch, tiroJogo);
}
//@@ARQUIVO js/tiro/jogo/tamanho.js
/* js/tiro/jogo/tamanho.js
   JOGO DE TIRO: tamanho do desenho (altura fixa, largura segue a tela) e qualidade automática pela velocidade dos quadros.
*/

// ----- Tamanho do desenho: altura fixa, largura segue a proporção da tela -----

// Ajusta o tamanho do desenho: altura fixa e largura segue a proporção da tela.
function tiroAjustarTamanho() {
  const canvas = document.getElementById("tiroCanvas");
  const tela = document.getElementById("tiroScreen");

  if (!canvas || !tela) return;

  const larguraDaTela = tela.clientWidth || window.innerWidth || 640;
  const alturaDaTela = tela.clientHeight || window.innerHeight || 360;
  const proporcao = larguraDaTela / Math.max(1, alturaDaTela);

  // Resolução do 3D: segue o tamanho real da tela (com o pixel do aparelho), entre o mínimo e o teto, e a
  // "qualidade" (1 = cheia) cai sozinha se o aparelho não der conta (ver tiroAjustarQualidade).
  const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  const qualidade = tiroJogo.qualidade || 1;
  const alvo = alturaDaTela * Math.min(dpr, 1.5) * qualidade;
  const altura = Math.round(Math.max(TIRO.alturaInterna * Math.min(1, qualidade + 0.25), Math.min(TIRO.alturaMaxima, alvo)));

  tiroJogo.altura = altura;
  tiroJogo.largura = Math.max(TIRO.larguraMinima, Math.min(TIRO.larguraMaxima, Math.round(altura * proporcao)));
  canvas.width = tiroJogo.largura;
  canvas.height = tiroJogo.altura;

  // Camada do HUD e da arma: resolução real da tela (texto e arma nítidos)
  const camada = document.getElementById("tiroHudCanvas");

  tiroJogo.dpr = dpr;

  if (camada) {
    camada.width = Math.round(larguraDaTela * dpr);
    camada.height = Math.round(alturaDaTela * dpr);
  }
}

// Qualidade adaptativa: mede o tempo médio dos quadros; se passar de ~26 ms baixa a resolução do 3D, se sobrar
// folga por bastante tempo sobe de novo (nunca acima de 1).
function tiroAjustarQualidade(instante) {
  const j = tiroJogo;

  if (!j.medidaQuadros) j.medidaQuadros = { n: 0, soma: 0, ultimo: 0, calma: 0 };

  const m = j.medidaQuadros;
  const passou = m.ultimo ? instante - m.ultimo : 0;

  m.ultimo = instante;

  if (passou <= 0 || passou > 250) return;

  m.n++;
  m.soma += passou;

  if (m.n < 40) return;

  const media = m.soma / m.n;

  m.n = 0;
  m.soma = 0;

  const atual = j.qualidade || 1;
  let nova = atual;

  if (media > 26) {
    nova = Math.max(TIRO.qualidadeMinima, atual * 0.85);
    m.calma = 0;
  } else if (media < 17.5 && ++m.calma >= 5) {
    nova = Math.min(1, atual * 1.12);
    m.calma = 0;
  } else if (media >= 17.5) {
    m.calma = 0;
  }

  if (Math.abs(nova - atual) > 0.01) {
    j.qualidade = nova;
    tiroAjustarTamanho();
  }
}
//@@ARQUIVO js/tiro/jogo/laco.js
/* js/tiro/jogo/laco.js
   JOGO DE TIRO: o laço de animação: um quadro por vez.
*/

// ----- Laço -----

// Um quadro do laço de animação: atualiza a simulação e desenha.
function tiroLaco(instante) {
  if (tiroJogo.estado !== "jogando") {
    tiroJogo.quadroPedido = 0;

    return;
  }

  const dt = Math.min(0.05, Math.max(0, (instante - tiroJogo.ultimoInstante) / 1000));

  tiroJogo.ultimoInstante = instante;

  try {
    tiroAjustarQualidade(instante);
    if (!tiroJogo.mochilaAberta) tiroAtualizar(tiroJogo, dt);

    tiroDesenharQuadro();
  } catch (erro) {
    // Um erro num quadro nunca deve travar a página: pausa o tiro e deixa a corrida intacta
    console.error(erro);
    tiroJogo.estado = "pausado";
    tiroMostrarPainel("pausa");

    return;
  }

  if (tiroJogo.estado === "jogando") tiroJogo.quadroPedido = requestAnimationFrame(tiroLaco);
}

// Liga o laço de animação.
function tiroIniciarLaco() {
  if (tiroJogo.quadroPedido) cancelAnimationFrame(tiroJogo.quadroPedido);

  tiroJogo.ultimoInstante = performance.now();
  tiroJogo.quadroPedido = requestAnimationFrame(tiroLaco);
}
//@@ARQUIVO js/tiro/jogo/telas.js
/* js/tiro/jogo/telas.js
   JOGO DE TIRO: telas de início, pausa e fim; começar, pausar, retomar e terminar a partida; captura do mouse.
*/

// ----- Telas: início, pausa e fim -----

// A tela do tiro está aberta (visível)?
function tiroTelaAberta() {
  const tela = document.getElementById("tiroScreen");

  return Boolean(tela) && !tela.classList.contains("hidden");
}

// Mostra o painel de início, pausa ou fim (ou nenhum).
function tiroMostrarPainel(modo) {
  const painel = document.getElementById("tiroPainel");

  if (!painel) return;

  painel.classList.toggle("hidden", modo === null);

  const mostrar = {
    tiroSubtitulo: modo === "inicio",
    tiroControles: modo === "inicio" || modo === "pausa",
    tiroResultado: modo === "fim",
    tiroComecarBtn: modo === "inicio",
    tiroRetomarBtn: modo === "pausa",
    tiroNovaBtn: modo === "pausa" || modo === "fim",
  };

  for (const [id, visivel] of Object.entries(mostrar)) document.getElementById(id)?.classList.toggle("hidden", !visivel);

  const titulo = document.getElementById("tiroTitulo");

  if (titulo) {
    const chave = modo === "fim" ? "tiro.eliminado" : modo === "pausa" ? "tiro.pausado" : "tiro.titulo";
    const textos = { "tiro.eliminado": traduzir("tiro.eliminado"), "tiro.pausado": traduzir("tiro.pausado"), "tiro.titulo": traduzir("tiro.titulo") };

    titulo.setAttribute("data-i18n", chave);
    titulo.textContent = textos[chave];
  }

  const controles = document.getElementById("tiroControles");

  if (controles) controles.textContent = tiroEhToque() ? traduzir("tiro.controlesToque") : traduzir("tiro.controlesPc");

  document.getElementById("tiroPausaBtn")?.classList.toggle("hidden", modo !== null);
  document.getElementById("tiroMochilaBtn")?.classList.toggle("hidden", modo !== null);

  if (modo !== null) tiroFecharMochila();
  document.getElementById("tiroToque")?.classList.toggle("hidden", modo !== null);

  const primeiro = document.getElementById(modo === "pausa" ? "tiroRetomarBtn" : modo === "fim" ? "tiroNovaBtn" : "tiroComecarBtn");

  if (modo !== null && primeiro && typeof primeiro.focus === "function") primeiro.focus();
}

// Começa a partida a partir do painel de início.
function tiroComecar() {
  tiroNovaPartida();
  tiroAjustarTamanho();
  tiroJogo.estado = "jogando";
  tiroMostrarPainel(null);
  liberarAudioSintetizado();
  tiroIniciarLaco();
  tiroPedirMouse();
}

// Pede para o navegador prender o mouse (olhar com o mouse no computador).
function tiroPedirMouse() {
  const canvas = document.getElementById("tiroCanvas");

  // No celular não há mouse para prender
  if (tiroEhToque()) return;

  try {
    if (canvas && canvas.requestPointerLock) canvas.requestPointerLock();
  } catch (erro) {
    // sem pointer lock: setas e Q/E giram
  }
}

// O aparelho é de toque?
function tiroEhToque() {
  try {
    return Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  } catch (erro) {
    return false;
  }
}

// Pausa a partida.
function tiroPausar() {
  if (tiroJogo.estado !== "jogando") return;

  tiroJogo.estado = "pausado";
  tiroLimparEntrada();

  try {
    if (document.exitPointerLock) document.exitPointerLock();
  } catch (erro) {
    // nada a soltar
  }

  tiroMostrarPainel("pausa");
}

// Volta da pausa.
function tiroRetomar() {
  if (tiroJogo.estado !== "pausado") return;

  tiroJogo.estado = "jogando";
  tiroMostrarPainel(null);
  tiroIniciarLaco();
  tiroPedirMouse();
}

// Encerra a partida, grava o recorde e mostra o painel de fim.
function tiroTerminarPartida() {
  tiroJogo.estado = "fim";
  tiroSomDeFim();
  tiroLimparEntrada();

  try {
    if (document.exitPointerLock) document.exitPointerLock();
  } catch (erro) {
    // nada a soltar
  }

  if (tiroJogo.pontos > tiroJogo.recorde) {
    tiroJogo.recorde = tiroJogo.pontos;
    tiroSalvarRecorde(tiroJogo.recorde);
  }

  const resultado = document.getElementById("tiroResultado");

  if (resultado) {
    resultado.textContent = `${traduzir("tiro.resultado", { onda: Math.max(1, tiroJogo.onda), pontos: tiroJogo.pontos })} ${traduzir("tiro.recorde", { n: tiroJogo.recorde })}`;
  }

  tiroDesenharQuadro();
  tiroMostrarPainel("fim");
}
//@@ARQUIVO js/tiro/jogo/abrir.js
/* js/tiro/jogo/abrir.js
   JOGO DE TIRO: abrir e fechar a tela do tiro e a preparação feita uma vez ao carregar a página.
*/

// Abre a tela do tiro (chamada pela escolha de jogos).
function abrirTiro() {
  const tela = document.getElementById("tiroScreen");

  if (!tela) return;

  tiroLigarEntrada();
  tela.classList.remove("hidden");
  tiroAjustarTamanho();
  tiroNovaPartida();
  tiroJogo.estado = "inicio";
  tiroDesenharQuadro();
  tiroMostrarPainel("inicio");
  document.getElementById("tiroToque")?.classList.toggle("tiro-toque-visivel", tiroEhToque());
}

// Fecha a tela do tiro e volta à escolha de jogos.
function fecharTiro() {
  const tela = document.getElementById("tiroScreen");

  tiroJogo.estado = "parado";

  if (tiroJogo.quadroPedido) cancelAnimationFrame(tiroJogo.quadroPedido);

  tiroJogo.quadroPedido = 0;
  tiroLimparEntrada();

  try {
    if (document.exitPointerLock) document.exitPointerLock();
  } catch (erro) {
    // nada a soltar
  }

  if (tela) tela.classList.add("hidden");
}

// Prepara o tiro uma vez ao carregar a página: pega os elementos e liga os botões.
function iniciarTiro() {
  const ligar = (id, aoClicar) => document.getElementById(id)?.addEventListener("click", aoClicar);

  ligar("tiroComecarBtn", tiroComecar);
  ligar("tiroRetomarBtn", tiroRetomar);
  ligar("tiroNovaBtn", tiroComecar);
  ligar("tiroSairBtn", fecharTiro);

  window.addEventListener("resize", () => {
    if (!tiroTelaAberta()) return;

    tiroAjustarTamanho();
    tiroDesenharQuadro();
  });

  // Mudar de aba pausa (o laço também não roda com a aba escondida)
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) tiroPausar();
  });
}
