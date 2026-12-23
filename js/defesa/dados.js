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
  focoCusto: 80, // sucata para liberar o modo "foco em grandes" numa torre
  recordeChave: "retroTurboRacerDefesaRecorde",
  fasesChave: "retroTurboRacerDefesaFases",
  velocidades: [1, 2, 3],
};

// Fases: cada uma tem seu ambiente (tema visual), seu caminho (em células, na horizontal 12x8: começa fora da
// tela à esquerda e termina na base), a meta de ondas, a força dos robôs e a sucata inicial.
const DEFESA_FASES = [
  { id: "campo", tema: "campo", objetivo: 10, vida: 1.0, sucata: 150, caminho: [[-1, 1], [2, 1], [2, 5], [5, 5], [5, 2], [8, 2], [8, 6], [11, 6]] },
  { id: "deserto", tema: "deserto", objetivo: 12, vida: 1.15, sucata: 170, caminho: [[-1, 6], [3, 6], [3, 1], [6, 1], [6, 5], [9, 5], [9, 2], [11, 2]] },
  { id: "neve", tema: "neve", objetivo: 14, vida: 1.3, sucata: 190, caminho: [[-1, 0], [10, 0], [10, 3], [1, 3], [1, 6], [11, 6]] },
  { id: "vulcao", tema: "vulcao", objetivo: 16, vida: 1.5, sucata: 210, caminho: [[-1, 2], [2, 2], [2, 6], [4, 6], [4, 1], [7, 1], [7, 6], [9, 6], [9, 3], [11, 3]] },
  { id: "fabrica", tema: "fabrica", objetivo: 20, vida: 1.75, sucata: 240, caminho: [[-1, 4], [1, 4], [1, 1], [5, 1], [5, 6], [8, 6], [8, 1], [11, 1], [11, 5]] },
  // 4.47.0: três fases novas, mais longas e com robôs mais fortes
  { id: "pantano", tema: "pantano", objetivo: 22, vida: 1.9, sucata: 260, caminho: [[-1, 3], [2, 3], [2, 0], [4, 0], [4, 5], [6, 5], [6, 2], [9, 2], [9, 6], [11, 6]] },
  { id: "cidade", tema: "cidade", objetivo: 24, vida: 2.05, sucata: 280, caminho: [[-1, 1], [3, 1], [3, 4], [1, 4], [1, 7], [6, 7], [6, 3], [8, 3], [8, 0], [10, 0], [10, 5], [11, 5]] },
  { id: "espaco", tema: "espaco", objetivo: 26, vida: 2.2, sucata: 300, caminho: [[-1, 5], [1, 5], [1, 2], [4, 2], [4, 6], [7, 6], [7, 1], [10, 1], [10, 4], [11, 4]] },
];

// nivel 1: valores base; cada nível acima aumenta dano e alcance e acelera o tiro
const DEFESA_TORRES = {
  atiradora: { custo: 50, alcance: 2.6, intervalo: 0.7, dano: 11, vel: 9, cor: "#37f2ff", tecla: "1" },
  metralhadora: { custo: 90, alcance: 2.2, intervalo: 0.17, dano: 4, vel: 12, cor: "#ffd23f", tecla: "2" },
  canhao: { custo: 130, alcance: 2.8, intervalo: 1.6, dano: 30, vel: 5, cor: "#ff7a2e", tecla: "3", raio: 1.1 },
  gelo: { custo: 100, alcance: 2.3, intervalo: 0.9, dano: 3, vel: 8, cor: "#8fd9ff", tecla: "4", lento: 0.5, lentoTempo: 1.6 },
  sniper: { custo: 160, alcance: 5.6, intervalo: 2.2, dano: 100, vel: 22, cor: "#c77dff", tecla: "5" },
  // 4.43.0: laser contínuo (dano por segundo, esquenta no mesmo alvo), tesla (raio em cadeia), lança-chamas (queima em cone)
  // e apoio (aura que reforça as torres vizinhas; não atira)
  laser: { custo: 140, alcance: 3.0, intervalo: 0, dano: 16, vel: 0, cor: "#ff5ccf", tecla: "6", continuo: true, aquece: 0.5, rampaMax: 1.5, alvos: 1 },
  tesla: { custo: 150, alcance: 2.4, intervalo: 1.2, dano: 12, vel: 0, cor: "#6f7bff", tecla: "7", cadeia: 2, salto: 1.6 },
  chama: { custo: 120, alcance: 1.7, intervalo: 0.25, dano: 2.5, vel: 0, cor: "#ff4d2e", tecla: "8", continuo: true, queima: 7, queimaTempo: 2, cone: 0.62 },
  apoio: { custo: 110, alcance: 1.9, intervalo: 0, dano: 0, vel: 0, cor: "#4dffb0", tecla: "9", apoio: true, buffDano: 0.25, buffCadencia: 0.1 },
};

const DEFESA_ORDEM_TORRES = ["atiradora", "metralhadora", "canhao", "gelo", "sniper", "laser", "tesla", "chama", "apoio"];
const DEFESA_NIVEL_MAX = 3;

// vel em células por segundo; vida = energia perdida se chegar à base; premio = sucata ao destruir
// Extras (4.44.0): reducao = parte do dano que a blindagem tira; esquiva = chance de desviar de tiro; adrenalina = corre mais
// quando está ferido; escudo = vida extra (fração da vida) que absorve primeiro; cura = cura os aliados em volta;
// furtivo = fica invisível para as torres por períodos; divide = quantos filhotes solta ao morrer.
const DEFESA_ROBOS = {
  batedor: { vida: 30, vel: 1.7, premio: 6, dano: 1, raio: 0.26, cor: "#7dffb0", voa: true },
  zangao: { vida: 110, vel: 1.25, premio: 12, dano: 1, raio: 0.3, cor: "#ffcf4a", voa: true, esquiva: 0.2 },
  soldado: { vida: 75, vel: 1.05, premio: 9, dano: 1, raio: 0.3, cor: "#ff9f43", adrenalina: true },
  tanque: { vida: 170, vel: 0.62, premio: 28, dano: 2, raio: 0.38, cor: "#ff5470", grande: true, reducao: 0.12, ataque: { dano: 18, intervalo: 4.2, alcance: 1.9 } },
  chefe: { vida: 700, vel: 0.45, premio: 220, dano: 5, raio: 0.48, cor: "#c77dff", grande: true, reducao: 0.1, ataque: { dano: 26, intervalo: 3.4, alcance: 2.4 } },
  escudeiro: { vida: 90, vel: 0.95, premio: 14, dano: 1, raio: 0.32, cor: "#5aa9ff", escudo: 0.9 },
  curandeiro: { vida: 70, vel: 0.9, premio: 16, dano: 1, raio: 0.3, cor: "#52e0b0", cura: { raio: 1.8, taxa: 0.03, intervalo: 1.5 } },
  fantasma: { vida: 85, vel: 1.35, premio: 15, dano: 1, raio: 0.3, cor: "#b8c0ff", furtivo: { oculto: 2.0, visivel: 1.6 } },
  divisor: { vida: 170, vel: 0.8, premio: 14, dano: 1, raio: 0.36, cor: "#ff7ad9", divide: 2 },
  filhote: { vida: 28, vel: 1.7, premio: 3, dano: 1, raio: 0.2, cor: "#ff9de6" },
};

// Ataque dos robôs grandes às torres (4.45.0): da fase 2 em diante (índice 1) tanque e chefe PARAM quando há uma torre ao alcance
// e atiram nela de tempos em tempos, até a torre explodir ou o robô ser destruído. Entre uma onda e outra as torres se consertam.
// Enquanto um robô grande segura a fila atirando numa torre (4.45.1) chegam reforços (batedores e soldados) e a base paga
// uma ajuda em sucata por segundo, para o jogador não ficar sem dinheiro para construir mais torres.
const DEFESA_ATAQUE = { faseMinima: 1, vidaBase: 100, vidaPorNivel: 40, danoPorFase: 0.1, reforcoIntervalo: 2.2, reforcoMax: 14, sucataPorSegundo: 2 };

function defesaVidaDaTorre(nivel) {
  return DEFESA_ATAQUE.vidaBase + DEFESA_ATAQUE.vidaPorNivel * (Math.max(1, nivel) - 1);
}

// Chefes: um por fase (o ramo do chefe segue a fase). hab: habilidades que ele usa durante a luta.
//   emp = desliga as torres por perto; invocar = chama batedores; escudoRegen = escudo que se recompõe; imune = ignora lentidão;
//   cura = cura os robôs em volta
const DEFESA_CHEFES = [
  { id: "colosso", cor: "#c77dff", hab: ["emp"] },
  { id: "invocador", cor: "#ffb347", hab: ["invocar"] },
  { id: "gelido", cor: "#7fd9ff", hab: ["escudoRegen"], escudo: 0.3 },
  { id: "titan", cor: "#ff6a3d", hab: ["imune"], reducao: 0.2 },
  { id: "mestre", cor: "#ff5ccf", hab: ["emp", "cura"] },
];

function defesaCustoDeMelhoria(tipo, nivel) {
  const base = DEFESA_TORRES[tipo].custo;

  return Math.round(base * (nivel === 1 ? 0.6 : 0.9));
}

// Habilidade do nível 2 de cada torre e as duas especializações do nível 3 (ramos "a" e "b").
// Cada pacote altera os atributos: xNome multiplica, maisNome soma, qualquer outro campo é definido.
const DEFESA_HABILIDADES = {
  atiradora: { n2: { critico: 0.2 }, a: { xIntervalo: 0.6 }, b: { xDano: 1.3, ricochete: 0.6 } },
  metralhadora: { n2: { rajadaN: 8, rajadaMult: 3 }, a: { xIntervalo: 0.55, rajadaN: 5 }, b: { queima: 4, queimaTempo: 2 } },
  canhao: { n2: { lento: 0.6, lentoTempo: 1.2 }, a: { maisRaio: 0.5, xDano: 0.9 }, b: { xDano: 1.8, xIntervalo: 1.3, maisAlcance: 0.8 } },
  gelo: { n2: { congelaCada: 5 }, a: { raio: 1.0 }, b: { bonusLento: 6 } },
  sniper: { n2: { bonusGrande: 1.5 }, a: { xDano: 1.4, bonusGrande: 2.2, maisAlcance: 1.0 }, b: { execucao: 0.25 } },
  laser: { n2: { aquece: 1.0 }, a: { alvos: 2 }, b: { aquece: 2.4, rampaMax: 3.5 } },
  tesla: { n2: { cadeia: 4 }, a: { cadeia: 7, salto: 2.0, semQueda: true }, b: { xDano: 2, atordoa: 0.45 } },
  chama: { n2: { queima: 11, queimaTempo: 2.5 }, a: { maisAlcance: 0.6, xDano: 1.5, queima: 16 }, b: { veneno: true, queima: 9, queimaTempo: 5, vulnerabilidade: 0.25 } },
  apoio: { n2: { maisAlcance: 0.5, buffDano: 0.35 }, a: { minaIntervalo: 5, minaDano: 40, minaRaio: 0.9 }, b: { buffDano: 0.6, buffCadencia: 0.25, bonusSucata: 2 } },
};

function defesaAplicarPacote(atr, pacote) {
  if (!pacote) return;

  for (const [chave, valor] of Object.entries(pacote)) {
    if (chave.startsWith("x") && chave.length > 1 && chave[1] === chave[1].toUpperCase()) {
      const campo = chave[1].toLowerCase() + chave.slice(2);

      atr[campo] = (atr[campo] || 0) * valor;
    } else if (chave.startsWith("mais") && chave.length > 4) {
      const campo = chave[4].toLowerCase() + chave.slice(5);

      atr[campo] = (atr[campo] || 0) + valor;
    } else {
      atr[chave] = valor;
    }
  }
}

function defesaAtributos(tipo, nivel, ramo = null) {
  const t = DEFESA_TORRES[tipo];
  const n = Math.max(1, Math.min(DEFESA_NIVEL_MAX, nivel)) - 1;

  const atr = {
    alcance: t.alcance + 0.25 * n,
    intervalo: t.intervalo * Math.pow(0.88, n),
    dano: t.dano * (1 + 0.7 * n),
    raio: t.raio ? t.raio + 0.1 * n : 0,
    lento: t.lento ? Math.max(0.25, t.lento - 0.08 * n) : 0,
    lentoTempo: t.lentoTempo || 0,
    aquece: t.aquece || 0,
    rampaMax: t.rampaMax || 0,
    alvos: t.alvos || 1,
    cadeia: t.cadeia || 0,
    salto: t.salto || 0,
    queima: t.queima || 0,
    queimaTempo: t.queimaTempo || 0,
    cone: t.cone || 0,
    buffDano: t.buffDano || 0,
    buffCadencia: t.buffCadencia || 0,
  };

  if (t.apoio) {
    atr.dano = 0;
    atr.intervalo = 0;
  }

  const hab = DEFESA_HABILIDADES[tipo];

  if (hab && n >= 1) defesaAplicarPacote(atr, hab.n2);
  if (hab && n >= 2 && (ramo === "a" || ramo === "b")) defesaAplicarPacote(atr, hab[ramo]);

  return atr;
}

// Multiplicador de vida dos robôs por onda
// Os robôs grandes (tanque e chefe) crescem só metade do que os pequenos por onda e fase: eram vida demais para as torres (4.46.1)
function defesaVidaDoRobo(vidaBase, grande, onda, vidaFase) {
  const mult = defesaVidaDaOnda(onda) * vidaFase;

  return Math.round(vidaBase * (grande ? 1 + (mult - 1) * 0.5 : mult));
}

function defesaVidaDaOnda(onda) {
  const n = Math.max(0, onda - 1);

  return 1 + 0.15 * n + 0.008 * n * n;
}

// Lista de robôs de uma onda: [{ tipo, atraso, variante? }] (atraso em segundos desde o início da onda)
// Ondas 1 e 2 são simples; da 3 em diante cada onda tem um tema: blindada, especial, mista ou enxame.
function defesaMontarOnda(onda, fase = 0) {
  const lista = [];
  const total = 6 + onda * 2;
  const passo = Math.max(0.45, 1.0 - onda * 0.04);
  let t = 0;

  const tema = onda < 3 ? "inicio" : ["enxame", "mista", "blindada", "especial"][onda % 4];
  const quantidade = tema === "enxame" ? Math.round(total * 1.6) : tema === "blindada" ? Math.round(total * 0.8) : total;
  const intervalo = tema === "enxame" ? passo * 0.55 : passo;

  for (let i = 0; i < quantidade; i += 1) {
    let tipo = "batedor";

    if (tema === "enxame") {
      if (i % 4 === 3 && onda >= 3) tipo = "zangao";
      if (i % 9 === 8 && onda >= 6) tipo = "soldado";
    } else if (tema === "blindada") {
      tipo = ["soldado", "escudeiro", "tanque"][i % 3];
      if (onda < 4 && tipo === "tanque") tipo = "soldado";
    } else if (tema === "especial") {
      const ciclo = ["soldado", "divisor", "fantasma", "zangao", "curandeiro"];

      tipo = ciclo[i % ciclo.length];
      if (tipo === "curandeiro" && onda < 5) tipo = "soldado";
      if ((tipo === "fantasma" || tipo === "divisor") && onda < 4) tipo = "batedor";
    } else {
      if (onda >= 2 && i % 3 === 1) tipo = "soldado";
      if (onda >= 3 && i % 4 === 2) tipo = "zangao";
      if (onda >= 4 && i % 5 === 4) tipo = "tanque";
      if (onda >= 7 && i % 4 === 3) tipo = "tanque";
      if (tema === "mista" && onda >= 4 && i % 7 === 5) tipo = "escudeiro";
    }

    lista.push({ tipo, atraso: t });
    t += intervalo * (tipo === "tanque" ? 1.5 : 1);
  }

  if (onda % 5 === 0) {
    lista.push({ tipo: "chefe", atraso: t + 1.5, variante: fase % DEFESA_CHEFES.length });

    // a partir da onda 10 vem um segundo chefe, de outro tipo
    if (onda >= 10) lista.push({ tipo: "chefe", atraso: t + 7, variante: (fase + 1) % DEFESA_CHEFES.length });
  }

  return lista;
}

// Caminho em células, já na orientação certa (em pé: troca colunas e linhas)
function defesaCaminhoPara(emPe, fase = 0) {
  const cfg = DEFESA_FASES[Math.max(0, Math.min(DEFESA_FASES.length - 1, fase))];

  return cfg.caminho.map(([x, y]) => (emPe ? [y, x] : [x, y]));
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
