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
