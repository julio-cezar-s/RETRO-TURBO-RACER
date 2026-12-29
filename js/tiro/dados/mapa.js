/* js/tiro/dados/mapa.js
   TIRO: o mapa 24 x 24 (paredes, início do jogador) e as funções que respondem "tem parede aqui?", "dá para andar?", "qual a distância até a parede?" e "há visão livre?".
*/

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

// Tipo de parede (1 a 4) na célula (cx, cy) do mapa; 0 = livre; fora do mapa conta como parede
function tiroParedeEm(cx, cy) {
  if (cy < 0 || cy >= TIRO_MAPA.length || cx < 0 || cx >= TIRO_MAPA[0].length) return 1;

  return TIRO_TIPOS_DE_PAREDE[TIRO_MAPA[cy][cx]] || 0;
}

// Onde o jogador começa: o centro da célula marcada com S no mapa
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
