/* js/defesa/dados.js
   DADOS DA DEFESA DE TORRES: mapa, caminho dos robôs, torres, robôs e ondas.
   Tudo em "células": o tabuleiro é uma grade; o caminho passa por algumas células e só as outras recebem torres.
   Nada aqui mexe na tela; quem desenha e joga é js/defesa/jogo.js.
*/

const DEFESA = {
  colunas: 12,
  linhas: 8,
  energiaInicial: 20,
  sucataInicial: 150,
  venda: 0.7,
  recordeChave: "retroTurboRacerDefesaRecorde",
  velocidades: [1, 2, 3],
};

// Pontos do caminho (em células, na horizontal 12x8). Começa fora da tela à esquerda e sai pela direita.
const DEFESA_CAMINHO_BASE = [
  [-1, 1], [2, 1], [2, 5], [5, 5], [5, 2], [8, 2], [8, 6], [11, 6],
];

// nivel 1: valores base; cada nível acima aumenta dano e alcance e acelera o tiro
const DEFESA_TORRES = {
  atiradora: { custo: 50, alcance: 2.6, intervalo: 0.7, dano: 11, vel: 9, cor: "#37f2ff", tecla: "1" },
  metralhadora: { custo: 90, alcance: 2.2, intervalo: 0.17, dano: 4, vel: 12, cor: "#ffd23f", tecla: "2" },
  canhao: { custo: 130, alcance: 2.8, intervalo: 1.6, dano: 30, vel: 5, cor: "#ff7a2e", tecla: "3", raio: 1.1 },
  gelo: { custo: 100, alcance: 2.3, intervalo: 0.9, dano: 3, vel: 8, cor: "#8fd9ff", tecla: "4", lento: 0.5, lentoTempo: 1.6 },
  sniper: { custo: 160, alcance: 5.6, intervalo: 2.2, dano: 100, vel: 22, cor: "#c77dff", tecla: "5" },
};

const DEFESA_ORDEM_TORRES = ["atiradora", "metralhadora", "canhao", "gelo", "sniper"];
const DEFESA_NIVEL_MAX = 3;

// vel em células por segundo; vida = energia perdida se chegar à base; premio = sucata ao destruir
const DEFESA_ROBOS = {
  batedor: { vida: 30, vel: 1.7, premio: 6, dano: 1, raio: 0.26, cor: "#7dffb0", voa: true },
  zangao: { vida: 110, vel: 1.25, premio: 12, dano: 1, raio: 0.3, cor: "#ffcf4a", voa: true },
  soldado: { vida: 75, vel: 1.05, premio: 9, dano: 1, raio: 0.3, cor: "#ff9f43" },
  tanque: { vida: 240, vel: 0.62, premio: 18, dano: 2, raio: 0.38, cor: "#ff5470" },
  chefe: { vida: 1400, vel: 0.45, premio: 140, dano: 5, raio: 0.48, cor: "#c77dff" },
};

function defesaCustoDeMelhoria(tipo, nivel) {
  const base = DEFESA_TORRES[tipo].custo;

  return Math.round(base * (nivel === 1 ? 0.6 : 0.9));
}

function defesaAtributos(tipo, nivel) {
  const t = DEFESA_TORRES[tipo];
  const n = Math.max(1, Math.min(DEFESA_NIVEL_MAX, nivel)) - 1;

  return {
    alcance: t.alcance + 0.25 * n,
    intervalo: t.intervalo * Math.pow(0.88, n),
    dano: t.dano * (1 + 0.7 * n),
    raio: t.raio ? t.raio + 0.1 * n : 0,
    lento: t.lento ? Math.max(0.25, t.lento - 0.08 * n) : 0,
    lentoTempo: t.lentoTempo || 0,
  };
}

// Multiplicador de vida dos robôs por onda
function defesaVidaDaOnda(onda) {
  const n = Math.max(0, onda - 1);

  return 1 + 0.16 * n + 0.012 * n * n;
}

// Lista de robôs de uma onda: [{ tipo, atraso }] (atraso em segundos desde o início da onda)
function defesaMontarOnda(onda) {
  const lista = [];
  const total = 6 + onda * 2;
  const passo = Math.max(0.45, 1.0 - onda * 0.04);
  let t = 0;

  for (let i = 0; i < total; i += 1) {
    let tipo = "batedor";

    if (onda >= 2 && i % 3 === 1) tipo = "soldado";
    if (onda >= 3 && i % 4 === 2) tipo = "zangao";
    if (onda >= 4 && i % 5 === 4) tipo = "tanque";
    if (onda >= 7 && i % 4 === 3) tipo = "tanque";

    lista.push({ tipo, atraso: t });
    t += passo * (tipo === "tanque" ? 1.5 : 1);
  }

  if (onda % 5 === 0) lista.push({ tipo: "chefe", atraso: t + 1.5 });

  return lista;
}

// Caminho em células, já na orientação certa (em pé: troca colunas e linhas)
function defesaCaminhoPara(emPe) {
  return DEFESA_CAMINHO_BASE.map(([x, y]) => (emPe ? [y, x] : [x, y]));
}

// Células ocupadas pelo caminho, como conjunto de "x,y"
function defesaCelulasDoCaminho(pontos) {
  const ocupadas = new Set();

  for (let i = 0; i < pontos.length - 1; i += 1) {
    const [x0, y0] = pontos[i];
    const [x1, y1] = pontos[i + 1];
    const passos = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));

    for (let p = 0; p <= passos; p += 1) {
      const x = x0 + Math.sign(x1 - x0) * p;
      const y = y0 + Math.sign(y1 - y0) * p;

      ocupadas.add(`${x},${y}`);
    }
  }

  return ocupadas;
}

// Segmentos com comprimento acumulado (em células), usando o centro das células
function defesaMedirCaminho(pontos) {
  const segs = [];
  let acumulado = 0;

  for (let i = 0; i < pontos.length - 1; i += 1) {
    const x0 = pontos[i][0] + 0.5;
    const y0 = pontos[i][1] + 0.5;
    const x1 = pontos[i + 1][0] + 0.5;
    const y1 = pontos[i + 1][1] + 0.5;
    const comp = Math.hypot(x1 - x0, y1 - y0);

    segs.push({ x0, y0, x1, y1, comp, inicio: acumulado, ang: Math.atan2(y1 - y0, x1 - x0) });
    acumulado += comp;
  }

  return { segs, total: acumulado };
}

// Posição e direção após percorrer "d" células
function defesaPontoNoCaminho(caminho, d) {
  const { segs, total } = caminho;
  const dist = Math.max(0, Math.min(total, d));

  for (let i = 0; i < segs.length; i += 1) {
    const s = segs[i];

    if (dist <= s.inicio + s.comp || i === segs.length - 1) {
      const f = s.comp > 0 ? (dist - s.inicio) / s.comp : 0;

      return { x: s.x0 + (s.x1 - s.x0) * f, y: s.y0 + (s.y1 - s.y0) * f, ang: s.ang };
    }
  }

  return { x: segs[0].x0, y: segs[0].y0, ang: 0 };
}
