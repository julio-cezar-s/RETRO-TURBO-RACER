/* js/pulo/dados.js
   PULO INFINITO (4.48.0): constantes do jogo de plataforma vertical. Tudo em "unidades do mundo": o jogo tem sempre
   360 de largura e a altura visível varia com a tela. O eixo y cresce para BAIXO; subir é diminuir y.
*/

const PULO = {
  largura: 360,                 // largura da pista de jogo (o personagem atravessa uma borda e aparece na outra)
  alturaBase: 640,              // altura visível de referência
  gravidade: 1500,
  impulso: 760,                 // velocidade do pulo normal
  impulsoMola: 1180,
  impulsoNuvem: 700,
  velocidadeLateral: 300,
  aceleracaoLateral: 2600,
  quedaMaxima: 1300,
  jogador: { largura: 34, altura: 42 },
  plataforma: { largura: 74, altura: 14, larguraMovel: 66 },
  jetpack: { duracao: 3.4, velocidade: 880 },
  escudo: { duracao: 12 },
  moeda: { pontos: 10, raio: 11 },
  inimigo: { largura: 40, altura: 34, pontos: 50, aparecerAPartir: 700 },
  geracao: { distanciaAFrente: 900, folgaMin: 58, folgaMax: 150, folgaPorAltura: 0.012 },
  chave: "retroTurboPuloMelhor",
  // Ambientes que mudam com a altura (em metros): o céu escurece até o espaço
  ambientes: [
    { de: 0, ceu: ["#4aa8ff", "#bfe9ff"], estrelas: 0, nome: "dia" },
    { de: 250, ceu: ["#ff8a4a", "#ffd68a"], estrelas: 0.1, nome: "tarde" },
    { de: 600, ceu: ["#2a1a5e", "#a24b9c"], estrelas: 0.5, nome: "noite" },
    { de: 1100, ceu: ["#05030f", "#1a1050"], estrelas: 1, nome: "espaco" },
  ],
};

// Gerador de números aleatórios com semente (mulberry32): a mesma semente cria a mesma subida
function puloAleatorio(semente) {
  let a = semente >>> 0;

  return function proximo() {
    a = (a + 0x6d2b79f5) >>> 0;

    let t = a;

    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function puloAmbienteDaAltura(metros) {
  let atual = PULO.ambientes[0];

  for (const a of PULO.ambientes) if (metros >= a.de) atual = a;

  return atual;
}
