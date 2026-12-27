/* js/rua/dados.js
   CORRE-CORRE (4.49.0): corrida infinita a pé em 3 pistas, vista por trás. Unidades em "metros" do mundo.
   O jogador fica no ponto 0 e a rua vem ao seu encontro; `dist` é quanto já correu e `s` a posição de cada coisa na rua.
*/

const RUA = {
  pistas: 3,
  larguraPista: 2.2,
  velocidadeInicial: 15,
  velocidadeMaxima: 36,
  ganhoDeVelocidade: 0.012,      // m/s a mais para cada metro corrido
  gravidade: 38,
  impulso: 11,                    // pico do pulo: impulso²/(2·gravidade) ≈ 1,6 m
  quedaRapida: 26,
  trocaDePista: 16,               // rapidez da troca de pista (maior = mais seca)
  corpo: { prof: 0.7, larg: 0.7, alt: 1.8, altDeslize: 0.7 },
  tempoDeslize: 0.75,             // quanto dura a deslizada (passa por baixo das barreiras)
  // 4.52.0: habilidades para pegar na estrada (duram `tempo` segundos; o escudo dura até aguentar uma batida ou o tempo acabar)
  itens: {
    escudo: { tempo: 14 },
    ima: { tempo: 9 },
    superpulo: { tempo: 10, fator: 1.35 },
    dobro: { tempo: 10 },
  },
  // 4.53.0: o robô do mal. A distância (gap) é em metros atrás do jogador; bateu uma vez, ele chega perto (2,2 m) e vai recuando de novo
  robo: { gapInicial: 9, gapTropeco: 2.2, gapPerigo: 4.2, recuo: 0.4, invulneravel: 1.4 },
  // 4.54.0: fases. A cada `faseMetros` a rua muda de cenário e de desafio; depois da última volta para a primeira, mais difícil
  faseMetros: 450,
  totalDeFases: 5,
  faseBonus: 100,
  cenaDeBatida: 1.35,            // segundos da cena de queda antes de aparecer a tela final (4.55.0)
  visao: 95,                      // até onde a rua é criada à frente
  distanciaFocal: 6,
  moeda: { pontos: 10 },
  chave: "retroTurboCorreCorreMelhor",
  // Obstáculos: altura, profundidade (ao longo da rua), largura e quanto se movem em direção ao jogador (pedestres andam)
  obstaculos: {
    lixeira: { alt: 0.85, prof: 0.9, larg: 0.85, vrel: 0, pulavel: true },
    pedestre: { alt: 1.8, prof: 0.6, larg: 0.7, vrel: 3.2, pulavel: false },
    poste: { alt: 4.2, prof: 0.5, larg: 0.45, vrel: 0, pulavel: false },
    carro: { alt: 1.75, prof: 4.4, larg: 1.85, vrel: 0, pulavel: false },
    caminhao: { alt: 3.4, prof: 9, larg: 2.05, vrel: 0, pulavel: false },
    // 4.51.0: barreira suspensa (passa deslizando por baixo), buraco (só pulando) e moto que vem rápido na sua direção
    barreira: { alt: 2.6, piso: 1.0, prof: 0.7, larg: 2.2, vrel: 0, pulavel: true },
    buraco: { alt: 0.18, prof: 1.8, larg: 1.9, vrel: 0, pulavel: true },
    moto: { alt: 1.25, prof: 1.8, larg: 0.8, vrel: 10, pulavel: false },
  },
};

// Gerador de números aleatórios com semente (mulberry32): a mesma semente cria a mesma rua
function ruaAleatorio(semente) {
  let a = semente >>> 0;

  return function proximo() {
    a = (a + 0x6d2b79f5) >>> 0;

    let t = a;

    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
