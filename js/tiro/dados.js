/* js/tiro/dados.js
   JOGO DE TIRO EM PRIMEIRA PESSOA (4.16.0) — dados: constantes, mapa, texturas e desenhos dos inimigos.

   É um "raycaster" clássico: o mundo é uma grade, cada coluna da tela lança um raio e desenha a parede
   que ele encontra. Tudo é desenhado por código (nada de imagens), no Canvas 2D, e vive só em js/tiro/:
   não usa nada da corrida (só o idioma, o som e a tela de escolha). Nomes começam com TIRO/tiro.

   Arquivos: dados.js (este) · motor.js (desenho 3D) · inimigos.js (IA, ondas, itens) ·
             entrada.js (teclado, mouse e toque) · jogo.js (partida, arma, HUD e telas)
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
    mochilaMaxima: 3,            // kits de vida que cabem na mochila (guardados quando a vida está cheia)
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

// ----- Texturas das paredes, piso e teto (desenhadas uma vez, 128 x 128, com relevo e desgaste) -----

const TIRO_TEXTURA = 128;
let tiroTexturas = null;
let tiroTexturasDePiso = null;      // { piso: Uint8ClampedArray, teto: Uint8ClampedArray } (RGBA 128x128)

function tiroNovaTela(largura, altura) {
  const c = document.createElement("canvas");

  c.width = largura;
  c.height = altura;

  return c;
}

// Sorteio com semente: as texturas são sempre iguais
function tiroSorteio(semente) {
  let a = semente >>> 0;

  return () => {
    a = (a + 0x6d2b79f5) >>> 0;

    let t = a;

    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Grãos de sujeira/ruído por cima (claros e escuros)
function tiroGraos(g, sorteio, quantidade, forca, x0 = 0, y0 = 0, w = TIRO_TEXTURA, h = TIRO_TEXTURA) {
  for (let i = 0; i < quantidade; i++) {
    const claro = sorteio() > 0.5;

    g.fillStyle = claro ? `rgba(255,255,255,${(sorteio() * forca).toFixed(3)})` : `rgba(0,0,0,${(sorteio() * forca * 1.4).toFixed(3)})`;
    g.fillRect(x0 + sorteio() * w, y0 + sorteio() * h, 1 + sorteio() * 1.6, 1 + sorteio() * 1.6);
  }
}

// Escurece o alto e o pé da parede (oclusão ambiente): dá volume na junção com piso e teto
function tiroEscurecerBordas(g) {
  const gr = g.createLinearGradient(0, 0, 0, TIRO_TEXTURA);

  gr.addColorStop(0, "rgba(0,0,0,0.32)");
  gr.addColorStop(0.12, "rgba(0,0,0,0)");
  gr.addColorStop(0.8, "rgba(0,0,0,0)");
  gr.addColorStop(1, "rgba(0,0,0,0.42)");
  g.fillStyle = gr;
  g.fillRect(0, 0, TIRO_TEXTURA, TIRO_TEXTURA);
}

function tiroCriarTexturas() {
  if (tiroTexturas) return tiroTexturas;

  tiroTexturas = {};

  try {
    // 1 — tijolo à vista, com argamassa, rachaduras e manchas
    let c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
    let g = c.getContext("2d");
    let r = tiroSorteio(11);

    g.fillStyle = "#4a403b";
    g.fillRect(0, 0, 128, 128);
    tiroGraos(g, r, 500, 0.18);

    for (let linha = 0; linha < 8; linha++) {
      const deslocamento = linha % 2 ? 0 : 16;

      for (let b = -1; b < 5; b++) {
        const x = b * 32 + deslocamento + 1.5;
        const y = linha * 16 + 1.5;
        const tom = 0.82 + r() * 0.36;
        const gr = g.createLinearGradient(0, y, 0, y + 13);

        gr.addColorStop(0, `rgb(${Math.round(176 * tom)},${Math.round(82 * tom)},${Math.round(58 * tom)})`);
        gr.addColorStop(1, `rgb(${Math.round(130 * tom)},${Math.round(56 * tom)},${Math.round(40 * tom)})`);
        g.fillStyle = gr;
        g.fillRect(x, y, 29, 13);
        g.fillStyle = "rgba(255,210,170,0.28)";
        g.fillRect(x, y, 29, 1.4);
        g.fillStyle = "rgba(0,0,0,0.3)";
        g.fillRect(x, y + 11.6, 29, 1.4);
        tiroGraos(g, r, 22, 0.35, x, y, 29, 13);
      }
    }

    // mancha de umidade escorrendo e uma rachadura
    const mancha = g.createLinearGradient(0, 0, 0, 128);

    mancha.addColorStop(0, "rgba(0,0,0,0.25)");
    mancha.addColorStop(0.5, "rgba(0,0,0,0)");
    g.fillStyle = mancha;
    g.fillRect(70, 0, 26, 128);
    g.strokeStyle = "rgba(20,8,6,0.7)";
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(40, 34); g.lineTo(46, 46); g.lineTo(42, 58); g.lineTo(50, 70);
    g.stroke();
    tiroEscurecerBordas(g);
    tiroTexturas[1] = c;

    // 2 — painel técnico azul com tela, aletas e parafusos
    c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
    g = c.getContext("2d");
    r = tiroSorteio(22);
    g.fillStyle = "#12303e";
    g.fillRect(0, 0, 128, 128);
    tiroGraos(g, r, 300, 0.12);

    const placa = g.createLinearGradient(0, 4, 0, 124);

    placa.addColorStop(0, "#3a8aa6");
    placa.addColorStop(1, "#1f5368");
    g.fillStyle = placa;
    g.fillRect(5, 5, 118, 118);
    g.fillStyle = "rgba(255,255,255,0.25)";
    g.fillRect(5, 5, 118, 1.6);
    g.fillStyle = "rgba(0,0,0,0.35)";
    g.fillRect(5, 121.4, 118, 1.6);
    g.fillRect(63, 5, 2, 118);

    // tela
    g.fillStyle = "#05161d";
    g.fillRect(12, 14, 46, 38);
    g.fillStyle = "#0b3a48";
    g.fillRect(14, 16, 42, 34);
    g.strokeStyle = "#37f2ff";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(16, 42); g.lineTo(24, 32); g.lineTo(32, 38); g.lineTo(42, 22); g.lineTo(54, 30);
    g.stroke();
    g.fillStyle = "rgba(55,242,255,0.12)";

    for (let y = 16; y < 50; y += 3) g.fillRect(14, y, 42, 1);

    // aletas de ventilação
    for (let i = 0; i < 7; i++) {
      g.fillStyle = "#0a232d";
      g.fillRect(72, 16 + i * 8, 44, 4);
      g.fillStyle = "rgba(255,255,255,0.18)";
      g.fillRect(72, 20 + i * 8, 44, 1);
    }

    // luzes de status e parafusos
    g.fillStyle = "#37f27a"; g.fillRect(14, 64, 6, 6);
    g.fillStyle = "#ffd23f"; g.fillRect(24, 64, 6, 6);
    g.fillStyle = "#ff2e63"; g.fillRect(34, 64, 6, 6);
    g.fillStyle = "#0a232d"; g.fillRect(12, 80, 44, 36);
    g.fillStyle = "#37f2ff"; g.fillRect(16, 86, 34, 3); g.fillRect(16, 94, 22, 3); g.fillRect(16, 102, 28, 3);

    for (const [sx, sy] of [[9, 9], [119, 9], [9, 119], [119, 119]]) {
      g.fillStyle = "#cfe3ea"; g.beginPath(); g.arc(sx, sy, 2.2, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#44606b"; g.fillRect(sx - 1.5, sy - 0.4, 3, 0.8);
    }

    tiroGraos(g, r, 120, 0.2);
    tiroEscurecerBordas(g);
    tiroTexturas[2] = c;

    // 3 — painel com tubos de neon rosa (emissivos, com brilho em volta)
    c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
    g = c.getContext("2d");
    r = tiroSorteio(33);
    g.fillStyle = "#170a1d";
    g.fillRect(0, 0, 128, 128);
    tiroGraos(g, r, 300, 0.1);

    for (const nx of [20, 108]) {
      const halo = g.createLinearGradient(nx - 22, 0, nx + 22, 0);

      halo.addColorStop(0, "rgba(255,46,138,0)");
      halo.addColorStop(0.5, "rgba(255,46,138,0.5)");
      halo.addColorStop(1, "rgba(255,46,138,0)");
      g.fillStyle = halo;
      g.fillRect(nx - 22, 0, 44, 128);
      g.fillStyle = "#ff2e8a";
      g.fillRect(nx - 3, 0, 6, 128);
      g.fillStyle = "#ffe3f1";
      g.fillRect(nx - 1, 0, 2, 128);
    }

    g.fillStyle = "#2a1030";
    g.fillRect(36, 16, 56, 96);
    g.fillStyle = "#3d1844";
    g.fillRect(39, 19, 50, 90);
    g.fillStyle = "#ff2e8a";
    g.fillRect(44, 56, 40, 4);
    g.fillStyle = "rgba(255,46,138,0.35)";
    g.fillRect(44, 52, 40, 12);
    g.fillStyle = "#37f2ff";
    g.fillRect(48, 82, 32, 2);
    g.fillRect(48, 90, 20, 2);
    tiroGraos(g, r, 100, 0.2);
    tiroEscurecerBordas(g);
    tiroTexturas[3] = c;

    // 4 — chapas de metal escovado com rebites, arranhões e ferrugem
    c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
    g = c.getContext("2d");
    r = tiroSorteio(44);
    g.fillStyle = "#2c3038";
    g.fillRect(0, 0, 128, 128);

    for (const [py, ph] of [[3, 57], [68, 57]]) {
      const chapa = g.createLinearGradient(0, py, 0, py + ph);

      chapa.addColorStop(0, "#8a93a2");
      chapa.addColorStop(0.5, "#6a7280");
      chapa.addColorStop(1, "#555c69");
      g.fillStyle = chapa;
      g.fillRect(3, py, 122, ph);
      g.fillStyle = "rgba(255,255,255,0.3)";
      g.fillRect(3, py, 122, 1.4);
      g.fillStyle = "rgba(0,0,0,0.35)";
      g.fillRect(3, py + ph - 1.4, 122, 1.4);

      // escovado: linhas horizontais finas
      for (let i = 0; i < 90; i++) {
        g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)";
        g.fillRect(3 + r() * 100, py + r() * ph, 8 + r() * 30, 1);
      }

      // ferrugem pingando perto dos rebites
      const ferrugem = g.createLinearGradient(0, py, 0, py + ph);

      ferrugem.addColorStop(0, "rgba(140,70,30,0.35)");
      ferrugem.addColorStop(0.5, "rgba(140,70,30,0)");
      g.fillStyle = ferrugem;
      g.fillRect(14 + r() * 90, py, 10, ph);
    }

    for (const [rx, ry] of [[10, 10], [118, 10], [10, 55], [118, 55], [10, 75], [118, 75], [10, 120], [118, 120]]) {
      const rb = g.createRadialGradient(rx - 0.8, ry - 0.8, 0.3, rx, ry, 3.2);

      rb.addColorStop(0, "#f2f5fa");
      rb.addColorStop(1, "#4a505b");
      g.fillStyle = rb;
      g.beginPath(); g.arc(rx, ry, 3.2, 0, Math.PI * 2); g.fill();
    }

    g.strokeStyle = "rgba(255,255,255,0.18)";
    g.lineWidth = 0.8;

    for (let i = 0; i < 6; i++) {
      const sx = r() * 110;
      const sy = r() * 120;

      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 14 + r() * 16, sy + 4 + r() * 10); g.stroke();
    }

    tiroGraos(g, r, 260, 0.18);
    tiroEscurecerBordas(g);
    tiroTexturas[4] = c;
  } catch (erro) {
    tiroTexturas = {};     // sem textura: o motor usa cor lisa
  }

  return tiroTexturas;
}

// Piso (laje de concreto com juntas e manchas) e teto (placas com faixas de luz): lidos pixel a pixel pelo motor
function tiroCriarTexturasDePiso() {
  if (tiroTexturasDePiso) return tiroTexturasDePiso;

  tiroTexturasDePiso = {};

  try {
    let c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
    let g = c.getContext("2d");
    let r = tiroSorteio(55);

    g.fillStyle = "#3d414d";
    g.fillRect(0, 0, 128, 128);
    tiroGraos(g, r, 1400, 0.16);

    for (let i = 0; i < 6; i++) {
      const mancha = g.createRadialGradient(r() * 128, r() * 128, 2, r() * 128, r() * 128, 30);

      mancha.addColorStop(0, "rgba(0,0,0,0.12)");
      mancha.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = mancha;
      g.fillRect(0, 0, 128, 128);
    }

    g.fillStyle = "rgba(0,0,0,0.65)";
    g.fillRect(0, 0, 128, 2.5);
    g.fillRect(0, 0, 2.5, 128);
    g.fillStyle = "rgba(255,255,255,0.14)";
    g.fillRect(0, 2.5, 128, 1.2);
    g.fillRect(2.5, 0, 1.2, 128);
    tiroTexturasDePiso.piso = g.getImageData(0, 0, 128, 128).data;

    c = tiroNovaTela(TIRO_TEXTURA, TIRO_TEXTURA);
    g = c.getContext("2d");
    r = tiroSorteio(66);
    g.fillStyle = "#1d2132";
    g.fillRect(0, 0, 128, 128);
    tiroGraos(g, r, 700, 0.12);
    g.fillStyle = "rgba(0,0,0,0.7)";
    g.fillRect(0, 0, 128, 2.5);
    g.fillRect(0, 0, 2.5, 128);

    // luminária: faixa clara no meio da placa
    const luz = g.createLinearGradient(0, 40, 0, 88);

    luz.addColorStop(0, "#9fb8d6");
    luz.addColorStop(0.5, "#f2f8ff");
    luz.addColorStop(1, "#9fb8d6");
    g.fillStyle = luz;
    g.fillRect(24, 48, 80, 32);
    g.strokeStyle = "#0b0d16";
    g.lineWidth = 2;
    g.strokeRect(24, 48, 80, 32);
    tiroTexturasDePiso.teto = g.getImageData(0, 0, 128, 128).data;
  } catch (erro) {
    tiroTexturasDePiso = {};    // sem textura: o motor usa o degradê simples
  }

  return tiroTexturasDePiso;
}

// ----- Desenhos (sprites) dos inimigos e itens: pintados em 64 x 64 e guardados em 128 x 128, em cache -----

const TIRO_SPRITE = 128;
const tiroCacheDeSprites = new Map();

function tiroSprite(tipo, quadro, ferido, sombra = 0) {
  const chave = `${tipo}:${quadro}:${ferido ? 1 : 0}:${sombra}`;

  if (tiroCacheDeSprites.has(chave)) return tiroCacheDeSprites.get(chave);

  const c = tiroNovaTela(TIRO_SPRITE, TIRO_SPRITE);

  try {
    const g = c.getContext("2d");

    g.scale(TIRO_SPRITE / 64, TIRO_SPRITE / 64);

    // Quadro 4 = agachado: a mesma pessoa, mais baixa e um pouco mais larga, com os pés no chão
    const agachado = quadro === 4;

    if (agachado) {
      g.save();
      g.translate(-2, 64 * 0.36);
      g.scale(1.07, 0.64);
    }

    if (tipo === "drone") tiroPintarDrone(g, agachado ? 0 : quadro);
    else if (tipo === "atirador") tiroPintarAtirador(g, agachado ? 0 : quadro);
    else if (tipo === "municao") tiroPintarCaixaDeMunicao(g);
    else if (tipo === "vida") tiroPintarKitDeVida(g);

    if (agachado) g.restore();

    if (ferido) {
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = "rgba(255,255,255,0.7)";
      g.fillRect(0, 0, 64, 64);
      g.globalCompositeOperation = "source-over";
    }

    // Longe = mais escuro, na mesma cor da névoa do cenário
    if (sombra > 0) {
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = `rgba(5,8,18,${(sombra * 0.2).toFixed(2)})`;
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
