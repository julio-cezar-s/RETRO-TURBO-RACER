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
    drone: { vida: 34, velocidade: 1.9, raio: 0.3, dano: 8, alcanceDoGolpe: 0.75, recargaDoGolpe: 0.8, pontos: 100, escala: 0.82, elevacao: 0 },
    atirador: { vida: 68, velocidade: 1.05, raio: 0.28, dano: 9, distanciaIdeal: 5, alcance: 9.5, preparo: 0.55, recarga: 1.7, precisao: 0.62, pontos: 220, escala: 0.86, elevacao: 0 },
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

// Os dois inimigos são pessoas, vistas de frente: o CAPANGA ("drone" no código) corre e bate; o SOLDADO
// ("atirador") mira de longe. Quadros: 0 e 1 = andando · 2 = ataque · 3 = caído.
function tiroPoligono(g, pontos, cor, contorno = "rgba(0,0,0,0.55)") {
  g.beginPath();
  pontos.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fillStyle = cor;
  g.fill();
  g.lineWidth = 1;
  g.strokeStyle = contorno;
  g.stroke();
}

function tiroPintarCabeca(g, cx, cy, quadro, soldado) {
  // pescoço e rosto
  g.fillStyle = "#c58f68";
  g.fillRect(cx - 2, cy + 6, 4, 4);
  g.fillStyle = "#e3b08a";
  g.beginPath();
  g.ellipse(cx, cy, 6.5, 7.5, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "rgba(120,60,30,0.25)";
  g.beginPath();
  g.ellipse(cx + 3, cy + 1, 3.5, 6.5, 0, 0, Math.PI * 2);
  g.fill();

  // sobrancelhas bravas, olhos e boca
  g.strokeStyle = "#2a1a12";
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(cx - 5, cy - 3.5); g.lineTo(cx - 1, cy - 1.5);
  g.moveTo(cx + 5, cy - 3.5); g.lineTo(cx + 1, cy - 1.5);
  g.stroke();
  g.fillStyle = quadro === 2 ? "#ffffff" : "#1b1b22";
  g.fillRect(cx - 4, cy - 1, 2.6, 2.4);
  g.fillRect(cx + 1.4, cy - 1, 2.6, 2.4);
  g.fillStyle = "#6b2420";
  g.fillRect(cx - 2, cy + 3.5, 4, quadro === 2 ? 2.6 : 1.2);

  if (soldado) {
    // capacete verde com viseira e jugular
    g.fillStyle = "#4b5d3a";
    g.beginPath();
    g.ellipse(cx, cy - 2.5, 8, 6.2, 0, Math.PI, 0);
    g.fill();
    g.fillStyle = "#33432a";
    g.fillRect(cx - 8.4, cy - 3, 16.8, 2.4);
    g.fillStyle = "#6f8457";
    g.beginPath();
    g.ellipse(cx - 2, cy - 5.5, 3.4, 1.4, -0.3, 0, Math.PI * 2);
    g.fill();
  } else {
    // touca preta e faixa vermelha
    g.fillStyle = "#23232c";
    g.beginPath();
    g.ellipse(cx, cy - 3, 7.4, 5.6, 0, Math.PI, 0);
    g.fill();
    g.fillStyle = "#c4252f";
    g.fillRect(cx - 7.2, cy - 3.6, 14.4, 2.2);
  }
}

function tiroPintarCaido(g, soldado) {
  // pessoa deitada no chão
  g.fillStyle = "rgba(0,0,0,0.35)";
  g.beginPath();
  g.ellipse(32, 58, 26, 4, 0, 0, Math.PI * 2);
  g.fill();
  tiroPoligono(g, [[16, 46], [46, 44], [50, 56], [16, 56]], soldado ? "#56683f" : "#a8262f");
  tiroPoligono(g, [[44, 47], [60, 50], [60, 56], [46, 56]], soldado ? "#3b4a2f" : "#2c3e6b");
  g.fillStyle = soldado ? "#14110d" : "#f2f2f2";
  g.fillRect(58, 52, 5, 4);
  g.fillStyle = "#e3b08a";
  g.beginPath();
  g.arc(11, 50, 7, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = soldado ? "#4b5d3a" : "#23232c";
  g.beginPath();
  g.arc(11, 47, 7, Math.PI, 0);
  g.fill();
  g.fillStyle = "#b01020";
  g.beginPath();
  g.arc(24, 51, 5, 0, Math.PI * 2);
  g.fill();
}

function tiroPintarDrone(g, quadro) {
  if (quadro === 3) return tiroPintarCaido(g, false);

  const passo = quadro === 1 ? 4 : 0;

  // pernas (jeans) e tênis
  tiroPoligono(g, [[23, 41], [32, 41], [31, 61 - passo], [22, 61 - passo]], "#2c3e6b");
  tiroPoligono(g, [[32, 41], [41, 41], [42, 61 + passo - 4], [33, 61 + passo - 4]], "#34497e");
  g.fillStyle = "#f2f2f2";
  g.fillRect(20, 60 - passo, 12, 3);
  g.fillRect(32, 57 + passo, 12, 3);

  // braços: em guarda; no ataque, os punhos vêm para cima de quem olha
  if (quadro === 2) {
    tiroPoligono(g, [[17, 22], [22, 24], [22, 33], [18, 33]], "#8e1d26");
    tiroPoligono(g, [[47, 22], [42, 24], [42, 33], [46, 33]], "#8e1d26");
    g.fillStyle = "#e3b08a";
    g.beginPath(); g.arc(20, 36, 6, 0, Math.PI * 2); g.arc(44, 36, 6, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(0,0,0,0.5)"; g.lineWidth = 1;
    g.beginPath(); g.arc(20, 36, 6, 0, Math.PI * 2); g.arc(44, 36, 6, 0, Math.PI * 2); g.stroke();
  } else {
    tiroPoligono(g, [[16, 22], [22, 23], [21, 38 - passo], [15, 37 - passo]], "#8e1d26");
    tiroPoligono(g, [[48, 22], [42, 23], [43, 36 + passo], [49, 35 + passo]], "#8e1d26");
    g.fillStyle = "#e3b08a";
    g.beginPath(); g.arc(18, 39 - passo, 3.4, 0, Math.PI * 2); g.arc(46, 38 + passo, 3.4, 0, Math.PI * 2); g.fill();
  }

  // moletom vermelho
  tiroPoligono(g, [[20, 21], [44, 21], [43, 42], [21, 42]], "#b3262e");
  g.fillStyle = "#8a1b23";
  g.fillRect(21, 36, 22, 6);
  g.fillStyle = "#e8c8c8";
  g.fillRect(31, 22, 1.4, 9);
  g.fillRect(34, 22, 1.4, 9);

  tiroPintarCabeca(g, 32, 11, quadro, false);
}

function tiroPintarAtirador(g, quadro) {
  if (quadro === 3) return tiroPintarCaido(g, true);

  const passo = quadro === 1 ? 3 : 0;

  // pernas de camuflado e coturnos
  tiroPoligono(g, [[23, 41], [32, 41], [31, 60 - passo], [22, 60 - passo]], "#3b4a2f");
  tiroPoligono(g, [[32, 41], [41, 41], [42, 60 + passo - 3], [33, 60 + passo - 3]], "#44563a");
  g.fillStyle = "#16130f";
  g.fillRect(20, 59 - passo, 13, 4);
  g.fillRect(32, 56 + passo, 13, 4);

  // colete
  tiroPoligono(g, [[19, 21], [45, 21], [44, 43], [20, 43]], "#56683f");
  tiroPoligono(g, [[24, 23], [40, 23], [39, 37], [25, 37]], "#6c8150");
  g.fillStyle = "#2b2a24";
  g.fillRect(20, 39, 24, 3);
  g.fillStyle = "#cfc27a";
  g.fillRect(27, 25, 4, 3);
  g.fillRect(33, 25, 4, 3);

  // braços esticados segurando o fuzil, que aponta para quem olha
  tiroPoligono(g, [[15, 22], [21, 23], [30, 34], [26, 38]], "#4b5d3a");
  tiroPoligono(g, [[49, 22], [43, 23], [36, 33], [40, 37]], "#4b5d3a");
  tiroPoligono(g, [[27, 26], [38, 26], [40, 40], [25, 40]], "#26282d");
  tiroPoligono(g, [[29, 28], [36, 28], [37, 38], [28, 38]], "#3c4048");
  g.fillStyle = "#e3b08a";
  g.beginPath(); g.arc(28, 37, 3, 0, Math.PI * 2); g.arc(37, 36, 3, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#07080a";
  g.beginPath(); g.arc(32.5, 29, 3.4, 0, Math.PI * 2); g.fill();

  tiroPintarCabeca(g, 32, 11, quadro, true);

  // clarão do tiro na boca do fuzil
  if (quadro === 2) {
    g.fillStyle = "#ffd23f";
    g.beginPath();

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = i % 2 === 0 ? 11 : 4;

      g.lineTo(32.5 + Math.cos(a) * r, 29 + Math.sin(a) * r);
    }

    g.closePath();
    g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath(); g.arc(32.5, 29, 3.4, 0, Math.PI * 2); g.fill();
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
