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
