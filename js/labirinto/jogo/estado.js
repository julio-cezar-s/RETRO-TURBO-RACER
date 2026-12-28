/* js/labirinto/jogo/estado.js
   LABIRINTO SOMBRIO: o objeto labJogo com o estado da partida (jogador, criatura, chaves, pilhas, lanterna, medo, câmera) e o
   melhor nível guardado no aparelho. Todos os outros arquivos de js/labirinto/jogo/ leem e mudam este objeto.
   Objetivo do jogo: achar todas as chaves, voltar à porta de saída e escapar antes que a criatura te pegue.
*/

const labJogo = {
  estado: "parado",      // parado | inicio | jogando | pausado | susto | fim
  painel: "inicio",      // o que o painel mostra: inicio | pausa | vitoria | derrota
  nivel: 1, melhor: 0, mapa: null, tex: null, figuras: null,
  x: 1.5, y: 1.5, ang: 0,
  chaves: 0, chavesTotal: 3, bateria: 100, lanterna: true, folego: 100, exausto: false,
  monstro: null, rnd: null, tempo: 0, tempoDeNivel: 0,
  passo: 0, balanco: 0, ruido: 0, velocidade: 0,
  z: 0, vz: 0, noChao: true,
  iscas: 0, iscasNoAr: [],
  escondido: false, esconderijo: null, lanternaAntes: true, descanso: 0, fresta: 0, dicaDoEsconderijo: false,
  mensagem: null, susto: 0, batimento: 0, ambiente: 5, piscar: 1, piscarTempo: 0, perigo: 0,
  qualidade: 1, dpr: 1, largura: 320, altura: LAB.tela.alturaInterna,
  quadroPedido: 0, ultimoInstante: 0, resultado: null,
};

const LAB_CHAVE_RECORDE = "retroTurboLabirintoMelhor";

// Lê o melhor nível alcançado, guardado no aparelho (0 se nunca jogou).
function labLerMelhor() {
  try {
    const n = Number(localStorage.getItem(LAB_CHAVE_RECORDE));

    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch (erro) {
    return 0;
  }
}

// Grava o nível como melhor se for maior que o anterior.
function labSalvarMelhor(n) {
  try {
    localStorage.setItem(LAB_CHAVE_RECORDE, String(Math.floor(n)));
  } catch (erro) {
    // sem armazenamento: vale só nesta sessão
  }
}
