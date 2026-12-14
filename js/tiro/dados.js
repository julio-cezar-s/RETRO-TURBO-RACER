/* js/tiro/dados.js
   JOGO DE TIRO EM PRIMEIRA PESSOA (4.16.0) — dados: constantes, mapa, texturas e desenhos dos inimigos.

   É um "raycaster" clássico: o mundo é uma grade, cada coluna da tela lança um raio e desenha a parede
   que ele encontra. Tudo é desenhado por código (nada de imagens), no Canvas 2D, e vive só em js/tiro/:
   não usa nada da corrida (só o idioma, o som e a tela de escolha). Nomes começam com TIRO/tiro.

   Arquivos: dados.js (este) · motor.js (desenho 3D) · inimigos.js (IA, ondas, itens) ·
             entrada.js (teclado, mouse e toque) · jogo.js (partida, arma, HUD e telas)
*/

const TIRO = {
  alturaInterna: 240,          // pixels de altura do desenho (o canvas é esticado, com visual retrô)
  larguraMinima: 160,
  larguraMaxima: 560,
  fovBase: 0.66,               // tamanho do plano da câmera (campo de visão ≈ 66°)
  alcanceDoRaio: 40,

  jogador: {
    raio: 0.22,
    velocidade: 3.1,           // células por segundo
    giroTeclas: 2.3,           // radianos por segundo
    sensibilidadeMouse: 0.0024,
    sensibilidadeToque: 0.0062,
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
    drone: { vida: 34, velocidade: 1.9, raio: 0.3, dano: 8, alcanceDoGolpe: 0.75, recargaDoGolpe: 0.8, pontos: 100, escala: 0.55, elevacao: 0.18 },
    atirador: { vida: 68, velocidade: 1.05, raio: 0.28, dano: 9, distanciaIdeal: 5, alcance: 9.5, preparo: 0.55, recarga: 1.7, precisao: 0.62, pontos: 220, escala: 0.8, elevacao: 0 },
  },

  morte: 0.45,                  // duração da animação de morte (s)
  chaveDoRecorde: "retroTiroRecorde",
};

// Arma inicial (compatibilidade): a pistola
TIRO.arma = TIRO.armas[0];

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

function tiroParedeEm(cx, cy) {
  if (cy < 0 || cy >= TIRO_MAPA.length || cx < 0 || cx >= TIRO_MAPA[0].length) return 1;

  return TIRO_TIPOS_DE_PAREDE[TIRO_MAPA[cy][cx]] || 0;
}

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

// ----- Texturas das paredes (desenhadas uma vez, 64 x 64) -----

const TIRO_TEXTURA = 64;
let tiroTexturas = null;

function tiroNovaTela(largura, altura) {
  const c = document.createElement("canvas");

  c.width = largura;
  c.height = altura;

  return c;
}

function tiroCriarTexturas() {
  if (tiroTexturas) return tiroTexturas;

  tiroTexturas = {};

  try {
    // 1 — tijolo avermelhado
    let c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
    let g = c.getContext("2d");

    g.fillStyle = "#4a2219";
    g.fillRect(0, 0, 64, 64);

    for (let linha = 0; linha < 8; linha++) {
      const deslocamento = linha % 2 ? 0 : 8;

      for (let b = -1; b < 5; b++) {
        const tom = 118 + ((linha * 31 + b * 17) % 5) * 12;

        g.fillStyle = `rgb(${tom + 40},${Math.round(tom * 0.38)},${Math.round(tom * 0.3)})`;
        g.fillRect(b * 16 + deslocamento + 1, linha * 8 + 1, 14, 6);
      }
    }

    tiroTexturas[1] = c;

    // 2 — painel técnico azul
    c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
    g = c.getContext("2d");
    g.fillStyle = "#17394a";
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#2c6f86";
    g.fillRect(3, 3, 58, 58);
    g.fillStyle = "#1a4c60";
    g.fillRect(8, 8, 48, 22);
    g.fillRect(8, 36, 20, 20);
    g.fillStyle = "#37f2ff";
    g.fillRect(34, 40, 22, 3);
    g.fillRect(34, 47, 14, 3);
    g.fillStyle = "#0a1c26";
    g.fillRect(0, 31, 64, 2);
    tiroTexturas[2] = c;

    // 3 — neon rosa
    c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
    g = c.getContext("2d");
    g.fillStyle = "#1a0a1c";
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#ff2e8a";
    g.fillRect(6, 0, 4, 64);
    g.fillRect(54, 0, 4, 64);
    g.fillStyle = "#ffd0e6";
    g.fillRect(7, 0, 2, 64);
    g.fillRect(55, 0, 2, 64);
    g.fillStyle = "#6a1a52";
    g.fillRect(14, 8, 36, 48);
    g.fillStyle = "#ff2e8a";
    g.fillRect(18, 28, 28, 3);
    tiroTexturas[3] = c;

    // 4 — metal com rebites
    c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
    g = c.getContext("2d");
    g.fillStyle = "#4b525e";
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#6b7380";
    g.fillRect(2, 2, 60, 28);
    g.fillRect(2, 34, 60, 28);
    g.fillStyle = "#c9d1dc";

    for (const [rx, ry] of [[5, 5], [57, 5], [5, 57], [57, 57], [5, 37], [57, 37]]) g.fillRect(rx, ry, 2, 2);

    g.fillStyle = "#2f343c";
    g.fillRect(0, 31, 64, 2);
    tiroTexturas[4] = c;
  } catch (erro) {
    tiroTexturas = {};     // sem textura: o motor usa cor lisa
  }

  return tiroTexturas;
}

// ----- Desenhos (sprites) dos inimigos e itens, 64 x 64, em cache -----

const TIRO_SPRITE = 64;
const tiroCacheDeSprites = new Map();

function tiroSprite(tipo, quadro, ferido) {
  const chave = `${tipo}:${quadro}:${ferido ? 1 : 0}`;

  if (tiroCacheDeSprites.has(chave)) return tiroCacheDeSprites.get(chave);

  const c = tiroNovaTela(TIRO_SPRITE, TIRO_SPRITE);

  try {
    const g = c.getContext("2d");

    if (tipo === "drone") tiroPintarDrone(g, quadro);
    else if (tipo === "atirador") tiroPintarAtirador(g, quadro);
    else if (tipo === "municao") tiroPintarCaixaDeMunicao(g);
    else if (tipo === "vida") tiroPintarKitDeVida(g);

    if (ferido) {
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = "rgba(255,255,255,0.7)";
      g.fillRect(0, 0, 64, 64);
      g.globalCompositeOperation = "source-over";
    }
  } catch (erro) {
    // sem desenho: o motor desenha um bloco liso
  }

  tiroCacheDeSprites.set(chave, c);

  return c;
}

function tiroPintarDrone(g, quadro) {
  const bobo = quadro === 1 ? 2 : 0;

  if (quadro === 3) {
    // morte: faíscas
    g.fillStyle = "#ffd23f";

    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;

      g.fillRect(32 + Math.cos(a) * 16 - 2, 32 + Math.sin(a) * 16 - 2, 4, 4);
    }

    g.fillStyle = "#ff7a2f";
    g.beginPath();
    g.arc(32, 32, 9, 0, Math.PI * 2);
    g.fill();

    return;
  }

  // aletas
  g.fillStyle = "#0d6e7a";
  g.fillRect(6, 24 + bobo, 12, 6);
  g.fillRect(46, 24 - bobo + 2, 12, 6);

  // corpo
  g.fillStyle = "#12333b";
  g.beginPath();
  g.arc(32, 32, 20, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#1fd6e8";
  g.beginPath();
  g.arc(32, 30, 17, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#7af4ff";
  g.beginPath();
  g.arc(27, 24, 6, 0, Math.PI * 2);
  g.fill();

  // olho (vermelho; mais brilhante no golpe)
  g.fillStyle = quadro === 2 ? "#ffffff" : "#ff2e63";
  g.beginPath();
  g.arc(32, 32, 7, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#220008";
  g.beginPath();
  g.arc(32, 32, 3, 0, Math.PI * 2);
  g.fill();

  // propulsor
  g.fillStyle = "#ffb52e";
  g.fillRect(27, 50 + bobo, 10, 6);
}

function tiroPintarAtirador(g, quadro) {
  if (quadro === 3) {
    g.fillStyle = "#ff7a2f";
    g.beginPath();
    g.arc(32, 36, 15, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#ffd23f";

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;

      g.fillRect(32 + Math.cos(a) * 22 - 2, 36 + Math.sin(a) * 22 - 2, 4, 4);
    }

    return;
  }

  const passo = quadro === 1 ? 3 : 0;

  // pernas
  g.fillStyle = "#3a2a52";
  g.fillRect(21, 42, 8, 20 - passo);
  g.fillRect(35, 42, 8, 17 + passo);
  g.fillStyle = "#1a1228";
  g.fillRect(19, 59 - passo, 12, 4);
  g.fillRect(33, 56 + passo, 12, 4);

  // tronco
  g.fillStyle = "#a21d7a";
  g.fillRect(17, 20, 30, 24);
  g.fillStyle = "#d83aa3";
  g.fillRect(19, 22, 26, 8);
  g.fillStyle = "#6c1252";
  g.fillRect(17, 38, 30, 4);

  // cabeça e visor
  g.fillStyle = "#4c5566";
  g.fillRect(22, 4, 20, 17);
  g.fillStyle = quadro === 2 ? "#ffffff" : "#ffd23f";
  g.fillRect(25, 10, 14, 5);

  // braço com a arma (aponta para a frente)
  g.fillStyle = "#2c3340";
  g.fillRect(40, 26, 16, 8);
  g.fillStyle = "#8a93a3";
  g.fillRect(52, 28, 10, 4);

  if (quadro === 2) {
    g.fillStyle = "#ffd23f";
    g.beginPath();
    g.arc(60, 30, 5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#ff7a2f";
    g.beginPath();
    g.arc(60, 30, 2.5, 0, Math.PI * 2);
    g.fill();
  }
}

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

function tiroPintarKitDeVida(g) {
  g.fillStyle = "#3a1a1a";
  g.fillRect(14, 28, 36, 26);
  g.fillStyle = "#f4f4f4";
  g.fillRect(16, 30, 32, 22);
  g.fillStyle = "#e0245e";
  g.fillRect(29, 33, 6, 16);
  g.fillRect(24, 38, 16, 6);
}
