/* js/upgrades/parametros.js
   Oficina (4.5.0): só os NÚMEROS e o catálogo dos upgrades. Para calibrar o jogo, mexa aqui.

   - Upgrades de desempenho (motor, pneus, velocidade): 5 níveis cada, comprados com moedas,
     guardados POR CARRO. Os efeitos são pequenos e somam por nível (nível 0 = jogo de sempre).
     A hitbox (84% da largura visual) e a pontuação por quadro NÃO mudam com upgrades.
   - Aparência (pintura, rodas, neon): compras avulsas, também por carro.
   - Moedas: ganhas ao fim de cada partida (resumo no Game Over).

   Os nomes e as descrições ficam em js/idiomas/textos (chaves "oficina.*").
*/

const UPGRADES = {
  niveisMaximos: 5,

  // Moedas para chegar a cada nível (o primeiro custa 100, o quinto 900)
  custos: [100, 220, 380, 600, 900],

  // Efeito de CADA nível comprado. Fator final = 1 + nível × valor (veja efeitosDoCarro)
  tipos: {
    motor: {
      rotulo: "oficina.motor",
      ajuda: "oficina.motorAjuda",
      porNivel: {
        consumoDoTurbo: -0.07,      // o turbo gasta menos energia (nível 5: -35%)
        recargaDoTurbo: 0.12,       // e recarrega mais rápido (nível 5: +60%)
        somDoMotor: 0.05,           // o motor soa mais cheio e brilhante
      },
    },
    pneus: {
      rotulo: "oficina.pneus",
      ajuda: "oficina.pneusAjuda",
      porNivel: {
        controleLateral: 0.04,      // o carro responde mais rápido ao esterçar (nível 5: +20%)
        aderencia: -0.08,           // a derrapagem no óleo dura menos (nível 5: -40%)
      },
    },
    velocidade: {
      rotulo: "hud.velocidade",
      ajuda: "oficina.velocidadeAjuda",
      porNivel: {
        aceleracao: 0.1,            // a velocidade sobe mais depressa (nível 5: +50%)
        velocidadeMaxima: 0.04,     // e o limite é maior (nível 5: +20%, de 288 para 345 km/h)
        forcaDoTurbo: 0.02,         // o turbo empurra um pouco mais (nível 5: x1,9 em vez de x1,8)
        bonusDeMoedas: 0.04,        // carro mais rápido rende mais moedas (nível 5: +20%)
      },
    },
  },

  // Aparência: o primeiro item de cada lista já vem de graça e é o visual de sempre.
  //   pintura: cor = { h, s, escuro? } (montarPaleta, carros/catalogo.js); luzes = matiz das lanternas
  //   roda:    cor = faixa colorida nas laterais dos pneus
  //   neon:    rgb = luz embaixo do carro
  aparencia: {
    pintura: {
      rotulo: "oficina.cat.pintura",
      preco: 150,
      opcoes: [
        { id: "original", rotulo: "oficina.pintura.original", preco: 0 },
        { id: "gelo", rotulo: "oficina.pintura.gelo", cor: { h: 192, s: 88 }, luzes: 350 },
        { id: "lima", rotulo: "oficina.pintura.lima", cor: { h: 84, s: 92 }, luzes: 8 },
        { id: "laranja", rotulo: "oficina.pintura.laranja", cor: { h: 24, s: 100 }, luzes: 352 },
        { id: "rosa", rotulo: "oficina.pintura.rosa", cor: { h: 326, s: 86 }, luzes: 300 },
        { id: "perola", rotulo: "oficina.pintura.perola", cor: { h: 215, s: 8 }, luzes: 354 },
        { id: "grafite", rotulo: "oficina.pintura.grafite", cor: { h: 225, s: 10, escuro: true }, luzes: 28 },
      ],
    },
    roda: {
      rotulo: "oficina.cat.roda",
      preco: 200,
      opcoes: [
        { id: "padrao", rotulo: "oficina.roda.padrao", preco: 0 },
        { id: "branca", rotulo: "oficina.roda.branca", cor: "#f2f6ff" },
        { id: "vermelha", rotulo: "oficina.roda.vermelha", cor: "#ff3050" },
        { id: "ciano", rotulo: "oficina.roda.ciano", cor: "#19e6ff" },
        { id: "dourada", rotulo: "oficina.roda.dourada", cor: "#ffc933" },
      ],
    },
    neon: {
      rotulo: "oficina.cat.neon",
      preco: 300,
      opcoes: [
        { id: "nenhum", rotulo: "oficina.neon.nenhum", preco: 0 },
        { id: "ciano", rotulo: "oficina.neon.ciano", rgb: "0,229,255" },
        { id: "rosa", rotulo: "oficina.neon.rosa", rgb: "255,60,200" },
        { id: "verde", rotulo: "oficina.neon.verde", rgb: "60,255,120" },
        { id: "roxo", rotulo: "oficina.neon.roxo", rgb: "160,90,255" },
        { id: "dourado", rotulo: "oficina.neon.dourado", rgb: "255,200,60" },
      ],
    },
  },

  // Moedas ganhas por partida
  moedas: {
    pontosPorMoeda: 20,         // 1 moeda a cada 20 pontos (2000 pontos = 100 moedas)
    porMissao: 15,              // missão do dia cumprida na partida
  },
};

// Efeitos de um carro sem upgrade nenhum: o jogo de sempre
const EFEITOS_BASE = {
  consumoDoTurbo: 1,
  recargaDoTurbo: 1,
  somDoMotor: 1,
  controleLateral: 1,
  aderencia: 1,
  aceleracao: 1,
  velocidadeMaxima: 1,
  forcaDoTurbo: 1,
  bonusDeMoedas: 1,
};
