/* js/labirinto/dados.js
   LABIRINTO SOMBRIO (4.33.0): constantes do jogo de terror em primeira pessoa.
   Um labirinto gerado a cada nível, com corredores estreitos (1 bloco) e largos (3 blocos), três chaves para achar,
   uma lanterna que gasta pilha e uma criatura que patrulha e caça pelo som e pela visão.
*/

const LAB = {
  tela: {
    alturaInterna: 300,       // altura mínima do desenho 3D (pixels)
    alturaMaxima: 640,        // e a máxima: o 3D acompanha o tamanho da tela até aqui
    larguraMaxima: 1100,
    qualidadeMinima: 0.55,    // a qualidade adaptativa nunca desce abaixo disto
    campoDeVisao: 0.68,       // comprimento do "plano da câmera" (≈ 68° de abertura)
  },
  mapa: {
    passo: 4,                 // cada célula do labirinto ocupa 4 blocos (3 de sala + 1 de parede)
    chanceSalaLarga: 0.38,    // célula em forma de sala 3×3
    chancePassagemLarga: 0.3, // passagem de 3 blocos de largura (0.75 se as duas salas são largas)
    chanceLaco: 0.1,          // caminhos extras (o labirinto deixa de ser "perfeito")
    celulasNivel1: 7,
    celulasMaximas: 15,
  },
  jogador: {
    raio: 0.24,
    andar: 2.45,
    correr: 4.1,
    giroTeclas: 2.3,          // rad/s
    sensibilidadeMouse: 0.0023,
    sensibilidadeToque: 0.0052,
    folegoMax: 100,
    folegoGasto: 28,
    folegoRecupera: 15,
    folegoMinimoParaCorrer: 12,
  },
  lanterna: {
    bateriaMax: 100,
    gasto: 1.55,              // % por segundo com a lanterna ligada
    pilha: 45,                // % recuperados por pilha
    fracaAbaixoDe: 22,        // % em que a luz começa a piscar
  },
  monstro: {
    patrulha: 1.3,
    cacada: 2.3,
    aumentoPorNivel: 0.13,    // +13% de velocidade por nível
    audicaoParado: 2.5,       // alcance (em blocos de caminho) com que ele ouve o jogador
    audicaoAndando: 5.5,
    audicaoCorrendo: 10,
    visao: 11,
    visaoSemLanterna: 6,
    perdeDepois: 6,           // segundos caçando sem sentir o jogador até desistir
    captura: 0.62,
    atualizaCaminho: 0.3,     // segundos entre cálculos do mapa de distâncias
  },
  itens: {
    chaves: 3,
    raioDePegar: 0.55,
  },
};

// Dificuldade pelo nível: labirinto maior, criatura mais rápida, uma chave a mais a partir do nível 4
function labConfigDoNivel(nivel) {
  return {
    celulas: Math.min(LAB.mapa.celulasMaximas, LAB.mapa.celulasNivel1 + (nivel - 1)),
    chaves: LAB.itens.chaves + (nivel >= 4 ? 1 : 0),
    pilhas: Math.max(3, Math.floor((LAB.mapa.celulasNivel1 + nivel) * 0.55)),
    fatorMonstro: 1 + LAB.monstro.aumentoPorNivel * (nivel - 1),
  };
}
