/* js/tiro/jogo/partida.js
   JOGO DE TIRO: começar uma partida, escolher e trocar de arma e recarregar.
*/

// ----- Partida -----

// Zera o jogador, os inimigos, os itens e a onda e começa uma partida nova.
function tiroNovaPartida() {
  tiroEfeitosLimpar();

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
