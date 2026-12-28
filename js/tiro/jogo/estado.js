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
