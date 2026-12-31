//@@ARQUIVO js/defesa/dados.js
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
//@@ARQUIVO js/defesa/especiais/atributos-e-dano.js
/* js/defesa/especiais/atributos-e-dano.js
   DEFESA, TORRES ESPECIAIS (4.43.0): atributos da torre em jogo (nível + ramo + reforço de apoio) e dano/estados dos robôs: lentidão, queima, golpe, fogo/veneno e bônus de abate. Os números de cada habilidade ficam em DEFESA_HABILIDADES (dados.js); aqui só o comportamento.
*/

// ----- Atributos em jogo (nível + ramo + reforço das torres de apoio por perto) -----

// Números da torre agora: nível + ramo, mais o reforço (dano e cadência) das torres de apoio por perto
function defesaAtributosDaTorre(t) {
  const atr = defesaAtributos(t.tipo, t.nivel, t.ramo);

  if (DEFESA_TORRES[t.tipo].apoio) return atr;

  let buffDano = 0;
  let buffCad = 0;

  for (const o of defesaJogo.torres) {
    if (o === t || !DEFESA_TORRES[o.tipo].apoio || o.desligada > 0) continue;

    const a = defesaAtributos(o.tipo, o.nivel, o.ramo);

    if (Math.hypot(o.x - t.x, o.y - t.y) <= a.alcance) {
      buffDano = Math.max(buffDano, a.buffDano);
      buffCad = Math.max(buffCad, a.buffCadencia);
    }
  }

  atr.dano *= 1 + buffDano;
  if (atr.intervalo > 0) atr.intervalo /= 1 + buffCad;
  atr.reforco = buffDano > 0 || buffCad > 0;

  return atr;
}

// ----- Dano e estados dos robôs -----

// Deixa o robô mais lento (fator < 1) por um tempo; vale a lentidão mais forte
function defesaLentidao(robo, fator, tempo) {
  robo.lentoFator = robo.lentoTempo > 0 ? Math.min(robo.lentoFator, fator) : fator;
  robo.lentoTempo = Math.max(robo.lentoTempo, tempo);
}

// Põe o robô para queimar (ou envenenado): dano por segundo durante um tempo
function defesaQueimar(robo, atr) {
  robo.queimaDps = Math.max(robo.queimaTempo > 0 ? robo.queimaDps || 0 : 0, atr.queima);
  robo.queimaTempo = Math.max(robo.queimaTempo || 0, atr.queimaTempo || 2);
  robo.veneno = Boolean(atr.veneno);
}

// Um golpe: aplica os bônus da torre (grandes, lentos, execução) e os efeitos (queima, vulnerabilidade, atordoar)
function defesaGolpe(robo, atr, dano, semQueima = false) {
  if (!robo || robo.morto) return;

  let d = dano;

  if (atr.bonusGrande && DEFESA_ROBOS[robo.tipo].grande) d *= atr.bonusGrande;
  if (atr.bonusLento && robo.lentoTempo > 0) d *= atr.bonusLento;
  if (atr.execucao && robo.tipo !== "chefe" && robo.vida - d <= robo.vidaMax * atr.execucao) d = robo.vida + 1;

  defesaDanificar(robo, d);

  if (robo.morto) return;

  if (atr.queima && !semQueima) defesaQueimar(robo, atr);

  if (atr.vulnerabilidade) {
    robo.vuln = atr.vulnerabilidade;
    robo.vulnTempo = atr.queimaTempo || 3;
  }

  if (atr.atordoa) defesaLentidao(robo, 0.12, atr.atordoa);
}

// Fogo, veneno e fraqueza: andam sozinhos a cada quadro
function defesaAtualizarEstados(r, dt) {
  if (r.vulnTempo > 0) r.vulnTempo -= dt;

  if (r.queimaTempo > 0) {
    r.queimaTempo -= dt;
    defesaDanificar(r, (r.queimaDps || 0) * dt);

    if (!r.morto && Math.random() < dt * 9) {
      defesaJogo.particulas.push({
        x: r.x + (Math.random() - 0.5) * 0.3, y: r.y, vx: 0, vy: -0.5, vida: 0.4, total: 0.4,
        cor: r.veneno ? "#7dff4a" : Math.random() < 0.5 ? "#ff7a2e" : "#ffd23f", tam: 1.1,
      });
    }
  }
}

// Sucata extra por abater um robô, vinda das torres com bônus de abate
function defesaBonusDeAbate(robo) {
  let bonus = 0;

  for (const o of defesaJogo.torres) {
    if (!DEFESA_TORRES[o.tipo].apoio) continue;

    const a = defesaAtributos(o.tipo, o.nivel, o.ramo);

    if (a.bonusSucata && Math.hypot(o.x - robo.x, o.y - robo.y) <= a.alcance) bonus = Math.max(bonus, a.bonusSucata);
  }

  return bonus;
}
//@@ARQUIVO js/defesa/especiais/tiros.js
/* js/defesa/especiais/tiros.js
   DEFESA, TORRES ESPECIAIS (4.43.0): tiros com efeitos extra (montar o tiro, ricochete) e o raio em cadeia da tesla.
*/

// ----- Tiros com efeitos extra -----

// Monta o tiro de uma torre contra um alvo, já com os efeitos extra da habilidade e do ramo
function defesaMontarTiro(torre, alvo, atr) {
  const dados = DEFESA_TORRES[torre.tipo];
  let dano = atr.dano;
  let forte = false;
  let lento = atr.lento;
  let lentoTempo = atr.lentoTempo;

  torre.contagem = (torre.contagem || 0) + 1;

  if (atr.critico && Math.random() < atr.critico) {
    dano *= 2;
    forte = true;
  }

  if (atr.rajadaN && torre.contagem % atr.rajadaN === 0) {
    dano *= atr.rajadaMult || 3;
    forte = true;
  }

  if (atr.congelaCada && torre.contagem % atr.congelaCada === 0) {
    lento = 0.05;
    lentoTempo = 0.8;
    forte = true;
  }

  return {
    x: torre.x + Math.cos(torre.ang) * 0.35,
    y: torre.y + Math.sin(torre.ang) * 0.35,
    alvo, alvoX: alvo.x, alvoY: alvo.y,
    vel: dados.vel, dano, raio: atr.raio, lento, lentoTempo,
    cor: dados.cor, tipo: torre.tipo, atr, forte, ricochete: atr.ricochete || 0,
  };
}

// Ricochete: o tiro salta para o robô mais perto do que foi atingido
function defesaRicochete(tiro) {
  let melhor = null;
  let dist = 1.7;

  for (const r of defesaJogo.robos) {
    if (r.morto || r === tiro.alvo) continue;

    const d = Math.hypot(r.x - tiro.x, r.y - tiro.y);

    if (d < dist) {
      dist = d;
      melhor = r;
    }
  }

  if (!melhor) return;

  defesaJogo.tiros.push({
    x: tiro.x, y: tiro.y, alvo: melhor, alvoX: melhor.x, alvoY: melhor.y, vel: 13,
    dano: tiro.dano * tiro.ricochete, raio: 0, lento: 0, lentoTempo: 0, cor: tiro.cor, tipo: tiro.tipo, atr: {}, ricochete: 0,
  });
}

// ----- Tesla: raio em cadeia -----

// Raio da tesla: acerta o alvo e salta em cadeia para os robôs mais próximos
function defesaDispararTesla(t, alvo, atr) {
  const j = defesaJogo;
  const lista = [alvo];
  let atual = alvo;

  for (let i = 0; i < atr.cadeia; i += 1) {
    let prox = null;
    let dist = atr.salto;

    for (const r of j.robos) {
      if (r.morto || lista.includes(r)) continue;

      const d = Math.hypot(r.x - atual.x, r.y - atual.y);

      if (d < dist) {
        dist = d;
        prox = r;
      }
    }

    if (!prox) break;

    lista.push(prox);
    atual = prox;
  }

  const pontos = [{ x: t.x, y: t.y, torre: true }, ...lista.map((r) => ({ x: r.x, y: r.y, robo: r }))];

  lista.forEach((r, i) => defesaGolpe(r, atr, atr.dano * (atr.semQueda ? 1 : Math.pow(0.85, i))));

  t.ang = Math.atan2(alvo.y - t.y, alvo.x - t.x);
  t.coice = 0.14;
  j.raios.push({ pontos, cor: DEFESA_TORRES.tesla.cor, vida: 0.22, total: 0.22 });
  defesaSom("tesla");
}
//@@ARQUIVO js/defesa/especiais/torres-continuas.js
/* js/defesa/especiais/torres-continuas.js
   DEFESA, TORRES ESPECIAIS (4.43.0): torres contínuas e de apoio (laser, lança-chamas) e as minas do ramo Minador.
*/

// ----- Torres contínuas e de apoio (laser, lança-chamas, apoio) -----
// Devolve true se a torre foi tratada aqui (o laço normal de tiros não deve rodar para ela)

function defesaTorreEspecial(t, atr, dt) {
  const dados = DEFESA_TORRES[t.tipo];

  if (dados.apoio) {
    t.pulso = (t.pulso || 0) + dt;
    defesaAtualizarMinador(t, atr, dt);

    return true;
  }

  if (t.tipo === "laser") {
    defesaAtualizarLaser(t, atr, dt);

    return true;
  }

  if (t.tipo === "chama") {
    defesaAtualizarChama(t, atr, dt);

    return true;
  }

  return false;
}

// Laser: feixe contínuo no mesmo alvo; o calor sobe e o dano cresce enquanto não troca de alvo
function defesaAtualizarLaser(t, atr, dt) {
  let alvo = t.alvoLaser;

  if (!alvo || alvo.morto || Math.hypot(alvo.x - t.x, alvo.y - t.y) > atr.alcance || (t.foco && !DEFESA_ROBOS[alvo.tipo].grande)) {
    const novo = defesaEscolherAlvo(t, atr.alcance);

    if (novo !== alvo) t.calor = 0;

    alvo = novo;
    t.alvoLaser = novo;
  }

  if (!alvo) {
    t.calor = Math.max(0, (t.calor || 0) - dt * 2);
    t.feixes = [];

    return;
  }

  t.calor = (t.calor || 0) + dt;

  const mult = 1 + Math.min(atr.rampaMax, t.calor * atr.aquece);
  const alvos = [alvo];

  if (atr.alvos > 1) {
    let outro = null;
    let dist = atr.alcance;

    for (const r of defesaJogo.robos) {
      if (r.morto || r === alvo) continue;

      const d = Math.hypot(r.x - t.x, r.y - t.y);

      if (d < dist) {
        dist = d;
        outro = r;
      }
    }

    if (outro) alvos.push(outro);
  }

  for (const r of alvos) defesaGolpe(r, atr, atr.dano * mult * dt, true);

  t.feixes = alvos.filter((r) => !r.morto);
  t.feixeForca = mult;
  t.ang = Math.atan2(alvo.y - t.y, alvo.x - t.x);
  defesaSom("laser");
}

// Lança-chamas: jato curto e frequente que queima os robôs em cone
function defesaAtualizarChama(t, atr, dt) {
  t.chamando = Math.max(0, (t.chamando || 0) - dt);

  if (t.recarga > 0) return;

  const alvo = defesaEscolherAlvo(t, atr.alcance);

  if (!alvo) {
    t.recarga = 0;

    return;
  }

  const j = defesaJogo;
  const ang = Math.atan2(alvo.y - t.y, alvo.x - t.x);

  t.ang = ang;
  t.chamando = 0.32;
  t.recarga = atr.intervalo;

  for (const r of j.robos) {
    if (r.morto) continue;

    const dx = r.x - t.x;
    const dy = r.y - t.y;

    if (Math.hypot(dx, dy) > atr.alcance) continue;

    const dif = Math.atan2(dy, dx) - ang;

    if (Math.abs(Math.atan2(Math.sin(dif), Math.cos(dif))) <= atr.cone) defesaGolpe(r, atr, atr.dano);
  }

  for (let i = 0; i < 5; i += 1) {
    const a = ang + (Math.random() - 0.5) * atr.cone * 1.4;
    const v = 2.2 + Math.random() * 2.2;

    j.particulas.push({
      x: t.x + Math.cos(ang) * 0.3, y: t.y + Math.sin(ang) * 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      vida: 0.3 + Math.random() * 0.25, total: 0.5,
      cor: atr.veneno ? (Math.random() < 0.5 ? "#7dff4a" : "#c4ff9a") : Math.random() < 0.5 ? "#ff7a2e" : "#ffd23f", tam: 1.8,
    });
  }

  defesaSom("chama");
}

// ----- Minas (apoio, ramo Minador) -----

// Torre minadora: de tempos em tempos joga uma mina perto do caminho
function defesaAtualizarMinador(t, atr, dt) {
  if (!atr.minaIntervalo) return;

  const j = defesaJogo;

  t.minaRelogio = (t.minaRelogio === undefined ? atr.minaIntervalo * 0.5 : t.minaRelogio) - dt;

  if (t.minaRelogio > 0) return;

  t.minaRelogio = atr.minaIntervalo;

  if (j.minas.filter((m) => m.dono === t).length >= 3) return;

  const opcoes = [];

  for (let d = 0.5; d < j.caminho.total - 0.5; d += 0.3) {
    const p = defesaPontoNoCaminho(j.caminho, d);

    if (Math.hypot(p.x - t.x, p.y - t.y) <= atr.alcance && !j.minas.some((m) => Math.hypot(m.x - p.x, m.y - p.y) < 0.5)) opcoes.push(p);
  }

  if (!opcoes.length) return;

  const p = opcoes[Math.floor(Math.random() * opcoes.length)];

  j.minas.push({ x: p.x, y: p.y, dano: atr.minaDano, raio: atr.minaRaio, dono: t, nasceu: j.relogio });
  defesaSom("construir");
}

// Minas no chão: explodem quando um robô passa e ferem os que estão em volta
function defesaAtualizarMinas() {
  const j = defesaJogo;

  if (!j.minas.length) return;

  for (const m of j.minas) {
    if (!j.robos.some((r) => !r.morto && !DEFESA_ROBOS[r.tipo].voa && Math.hypot(r.x - m.x, r.y - m.y) <= 0.38)) continue;

    for (const r of j.robos) {
      if (!r.morto && !DEFESA_ROBOS[r.tipo].voa && Math.hypot(r.x - m.x, r.y - m.y) <= m.raio) defesaGolpe(r, {}, m.dano);
    }

    m.explodiu = true;
    defesaEfeito(m.x, m.y, "#ffb27a", 12, 2.6);
    j.particulas.push({ x: m.x, y: m.y, vx: 0, vy: 0, vida: 0.4, total: 0.4, cor: "#ffb27a", anel: m.raio });
    defesaSom("explosao");
  }

  j.minas = j.minas.filter((m) => !m.explodiu);
}
//@@ARQUIVO js/defesa/especiais/desenho-efeitos.js
/* js/defesa/especiais/desenho-efeitos.js
   DEFESA, TORRES ESPECIAIS (4.43.0): desenho dos efeitos no mapa: minas e ondas de apoio (no chão) e feixes do laser e raios da tesla (no alto).
*/

// ----- Desenho dos efeitos -----

// No chão (antes das torres e dos robôs): minas e ondas de apoio
function defesaDesenharEfeitosSolo(ctx) {
  const j = defesaJogo;
  const { cel } = j.tam;

  for (const t of j.torres) {
    if (!DEFESA_TORRES[t.tipo].apoio) continue;

    const atr = defesaAtributos(t.tipo, t.nivel, t.ramo);
    const f = ((t.pulso || 0) * 0.45) % 1;

    ctx.strokeStyle = defesaRgba(DEFESA_TORRES.apoio.cor, 0.5 * (1 - f));
    ctx.lineWidth = Math.max(1.5, cel * 0.04);
    defesaElipseNoChao(ctx, defesaTelaX(t.x), defesaTelaY(t.y), atr.alcance * cel * (0.25 + 0.75 * f));
    ctx.stroke();
  }

  for (const m of j.minas) {
    const x = defesaTelaX(m.x);
    const y = defesaTelaY(m.y);
    const pisca = Math.sin((j.relogio - m.nasceu) * 7) > 0.2;

    defesaNoChao(ctx, x, y, () => {
      defesaSombraSuave(ctx, 0, 1, cel * 0.22, 0.5);
      defesaCirculo(ctx, 0, 0, cel * 0.15, "#2a2f3f", "#7d879f", Math.max(1.5, cel * 0.03));
      defesaCirculo(ctx, 0, 0, cel * 0.08, "#161a26");
    });
    defesaCirculo(ctx, x, y - cel * 0.03, cel * 0.035, pisca ? "#ff3b3b" : "#5a1a1a");
    if (pisca) defesaBrilho(ctx, x, y - cel * 0.03, cel * 0.14, "#ff3b3b", 0.55);
  }
}

// No alto (depois dos robôs): feixes do laser e raios da tesla
function defesaDesenharEfeitosAlto(ctx) {
  const j = defesaJogo;
  const { cel } = j.tam;
  const alturaRobo = (r) => cel * DEFESA_ROBOS[r.tipo].raio * (DEFESA_ROBOS[r.tipo].voa ? 2.2 : 1.4);

  for (const t of j.torres) {
    if (t.tipo !== "laser" || !t.feixes || !t.feixes.length) continue;

    const x0 = defesaTelaX(t.x);
    const y0 = defesaTelaY(t.y) - cel * (0.3 + 0.035 * (t.nivel - 1)) - cel * 0.12;
    const forca = Math.min(1, (t.feixeForca || 1) / 3);
    const cor = DEFESA_TORRES.laser.cor;

    for (const r of t.feixes) {
      const x1 = defesaTelaX(r.x);
      const y1 = defesaTelaY(r.y) - alturaRobo(r);
      const pulso = 0.85 + 0.15 * Math.sin(j.relogio * 40);

      ctx.lineCap = "round";
      ctx.strokeStyle = defesaRgba(cor, 0.28);
      ctx.lineWidth = cel * (0.14 + 0.1 * forca) * pulso;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.strokeStyle = defesaRgba(cor, 0.9);
      ctx.lineWidth = cel * (0.05 + 0.04 * forca);
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(1, cel * 0.02);
      ctx.stroke();
      ctx.lineCap = "butt";
      defesaBrilho(ctx, x1, y1, cel * (0.2 + 0.2 * forca), cor, 0.8);
      defesaCirculo(ctx, x1, y1, cel * 0.04, "#ffffff");
    }
  }

  defesaDesenharAtaquesDosRobos(ctx);

  for (const raio of j.raios) {
    const f = Math.max(0, raio.vida / raio.total);
    const pts = raio.pontos.map((p) => ({
      x: defesaTelaX(p.x),
      y: defesaTelaY(p.y) - (p.torre ? cel * 0.55 : alturaRobo(p.robo)),
    }));

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (const [largura, cor] of [[cel * 0.12, defesaRgba(raio.cor, 0.3 * f)], [cel * 0.04, defesaRgba(raio.cor, 0.95 * f)], [Math.max(1, cel * 0.015), `rgba(255,255,255,${f})`]]) {
      ctx.strokeStyle = cor;
      ctx.lineWidth = largura;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);

      for (let i = 1; i < pts.length; i += 1) {
        const a = pts[i - 1];
        const b = pts[i];
        const passos = 6;
        const nx = -(b.y - a.y);
        const ny = b.x - a.x;
        const comp = Math.hypot(nx, ny) || 1;

        for (let s = 1; s < passos; s += 1) {
          const u = s / passos;
          const tremor = (Math.random() - 0.5) * cel * 0.22;

          ctx.lineTo(a.x + (b.x - a.x) * u + (nx / comp) * tremor, a.y + (b.y - a.y) * u + (ny / comp) * tremor);
        }

        ctx.lineTo(b.x, b.y);
      }

      ctx.stroke();
    }

    ctx.lineCap = "butt";

    for (const p of pts.slice(1)) defesaBrilho(ctx, p.x, p.y, cel * 0.22, raio.cor, 0.7 * f);
  }
}
//@@ARQUIVO js/defesa/especiais/textos-e-estatisticas.js
/* js/defesa/especiais/textos-e-estatisticas.js
   DEFESA, TORRES ESPECIAIS (4.43.0): estatísticas e textos da barra da torre: números, nomes e descrições das habilidades e dos ramos.
*/

// ----- Estatísticas e textos da barra da torre -----

// Número com no máximo uma casa decimal, para os textos
function defesaNumero(v) {
  return String(Math.round(v * 10) / 10);
}

// Linha de números da torre na barra (dano, alcance, cadência), conforme o tipo de torre
function defesaEstatisticas(t) {
  const atr = defesaAtributosDaTorre(t);
  const dados = DEFESA_TORRES[t.tipo];

  if (dados.apoio) {
    return traduzir("defesa.statsApoio", { dano: Math.round(atr.buffDano * 100), cad: Math.round(atr.buffCadencia * 100), alc: defesaNumero(atr.alcance) });
  }

  if (t.tipo === "laser") return traduzir("defesa.statsContinuo", { dano: defesaNumero(atr.dano), alc: defesaNumero(atr.alcance) });
  if (t.tipo === "chama") return traduzir("defesa.statsContinuo", { dano: defesaNumero(atr.dano / atr.intervalo + atr.queima), alc: defesaNumero(atr.alcance) });

  return traduzir("defesa.statsTiro", { dano: defesaNumero(atr.dano), alc: defesaNumero(atr.alcance), cad: defesaNumero(1 / atr.intervalo) });
}

// Textos das habilidades e dos ramos ("Nome|descrição"); chamadas literais para o teste de idiomas achar cada chave
const DEFESA_TEXTOS_HAB = {
  atiradora: () => traduzir("defesa.hab.atiradora"),
  metralhadora: () => traduzir("defesa.hab.metralhadora"),
  canhao: () => traduzir("defesa.hab.canhao"),
  gelo: () => traduzir("defesa.hab.gelo"),
  sniper: () => traduzir("defesa.hab.sniper"),
  laser: () => traduzir("defesa.hab.laser"),
  tesla: () => traduzir("defesa.hab.tesla"),
  chama: () => traduzir("defesa.hab.chama"),
  apoio: () => traduzir("defesa.hab.apoio"),
};

const DEFESA_TEXTOS_RAMO = {
  atiradora: { a: () => traduzir("defesa.ramo.atiradora.a"), b: () => traduzir("defesa.ramo.atiradora.b") },
  metralhadora: { a: () => traduzir("defesa.ramo.metralhadora.a"), b: () => traduzir("defesa.ramo.metralhadora.b") },
  canhao: { a: () => traduzir("defesa.ramo.canhao.a"), b: () => traduzir("defesa.ramo.canhao.b") },
  gelo: { a: () => traduzir("defesa.ramo.gelo.a"), b: () => traduzir("defesa.ramo.gelo.b") },
  sniper: { a: () => traduzir("defesa.ramo.sniper.a"), b: () => traduzir("defesa.ramo.sniper.b") },
  laser: { a: () => traduzir("defesa.ramo.laser.a"), b: () => traduzir("defesa.ramo.laser.b") },
  tesla: { a: () => traduzir("defesa.ramo.tesla.a"), b: () => traduzir("defesa.ramo.tesla.b") },
  chama: { a: () => traduzir("defesa.ramo.chama.a"), b: () => traduzir("defesa.ramo.chama.b") },
  apoio: { a: () => traduzir("defesa.ramo.apoio.a"), b: () => traduzir("defesa.ramo.apoio.b") },
};

// Separa um texto "Nome|descrição" em { nome, desc }
function defesaDividirTexto(texto) {
  const [nome, desc] = String(texto).split("|");

  return { nome, desc: desc || "" };
}

// Nome e descrição da habilidade da torre (já no idioma escolhido)
function defesaTextoHab(tipo) {
  return defesaDividirTexto(DEFESA_TEXTOS_HAB[tipo]());
}

// Nome e descrição de um ramo da torre (já no idioma escolhido)
function defesaTextoRamo(tipo, ramo) {
  return defesaDividirTexto(DEFESA_TEXTOS_RAMO[tipo][ramo]());
}

// Linha de habilidades da torre: a do nível 2, a do ramo escolhido ou as duas opções do ramo
function defesaDescricaoDaTorre(t) {
  const partes = [];

  if (t.nivel >= 2) {
    const h = defesaTextoHab(t.tipo);

    partes.push(`${h.nome}: ${h.desc}`);
  }

  if (t.ramo) {
    const r = defesaTextoRamo(t.tipo, t.ramo);

    partes.push(`${r.nome}: ${r.desc}`);
  } else if (t.nivel === 2) {
    const a = defesaTextoRamo(t.tipo, "a");
    const b = defesaTextoRamo(t.tipo, "b");

    partes.push(`A) ${a.nome}: ${a.desc}  B) ${b.nome}: ${b.desc}`);
  }

  return partes.join(" · ");
}
//@@ARQUIVO js/defesa/especiais/robos-habilidades.js
/* js/defesa/especiais/robos-habilidades.js
   DEFESA, TORRES ESPECIAIS (4.43.0): habilidades dos robôs (cura, invisibilidade, poderes do chefe) e destroços quando um robô é destruído (4.44.0).
*/

// ----- Robôs: habilidades, destroços (4.44.0) -----

// Peças voando e fumaça quando um robô é destruído
function defesaDestroços(robo) {
  const j = defesaJogo;
  const grande = DEFESA_ROBOS[robo.tipo].grande;

  for (let i = 0; i < (grande ? 10 : 6); i += 1) {
    j.particulas.push({
      x: robo.x, y: robo.y, vx: (Math.random() - 0.5) * 3.2, vy: -1.2 - Math.random() * 2, g: 7,
      vida: 0.55 + Math.random() * 0.3, total: 0.85, cor: Math.random() < 0.5 ? "#3a4056" : "#8a93ab", tam: 1.3,
    });
  }

  j.particulas.push({ x: robo.x, y: robo.y, vx: 0, vy: -0.5, vida: 0.7, total: 0.7, cor: "#555a6a", tam: grande ? 4 : 2.4 });
}

// Cura, invisibilidade e poderes do chefe: rodam a cada quadro para cada robô
function defesaHabilidadesDoRobo(r, dt) {
  const j = defesaJogo;
  const modelo = DEFESA_ROBOS[r.tipo];

  r.relogioHab += dt;
  r.esquivou = Math.max(0, (r.esquivou || 0) - dt);

  // furtivo: some para as torres por um tempo e reaparece
  if (modelo.furtivo) {
    const ciclo = modelo.furtivo.oculto + modelo.furtivo.visivel;

    r.oculto = (r.relogioHab + r.fase) % ciclo < modelo.furtivo.oculto;
  }

  // curandeiro e chefe "mestre": pulso de cura
  const cura = modelo.cura || (r.hab.includes("cura") ? { raio: 2.0, taxa: 0.025, intervalo: 1.5 } : null);

  if (cura) {
    r.pulsoCura = (r.pulsoCura || 0) + dt;

    if (r.pulsoCura >= cura.intervalo) {
      r.pulsoCura = 0;
      r.curou = 0.5;

      for (const o of j.robos) {
        if (o.morto || o === r || o.vida >= o.vidaMax || Math.hypot(o.x - r.x, o.y - r.y) > cura.raio) continue;

        o.vida = Math.min(o.vidaMax, o.vida + o.vidaMax * cura.taxa);
        o.curado = 0.7;                               // mostra o "+" verde em quem foi curado (4.46.3)
        j.particulas.push({ x: o.x, y: o.y, vx: 0, vy: -0.8, vida: 0.5, total: 0.5, cor: "#7dffb0", tam: 1.5 });
      }
    }

    r.curou = Math.max(0, (r.curou || 0) - dt);
  }

  r.curado = Math.max(0, (r.curado || 0) - dt);

  if (!r.hab.length) return;

  // EMP: desliga as torres por perto por alguns segundos
  if (r.hab.includes("emp") && r.relogioHab > 5 && Math.floor(r.relogioHab / 7) !== Math.floor((r.relogioHab - dt) / 7)) {
    for (const t of j.torres) {
      if (Math.hypot(t.x - r.x, t.y - r.y) <= 2.4) t.desligada = 2.4;
    }

    j.particulas.push({ x: r.x, y: r.y, vx: 0, vy: 0, vida: 0.6, total: 0.6, cor: "#8fd9ff", anel: 2.4 });
    defesaSom("emp");
  }

  // invocador: chama dois batedores
  if (r.hab.includes("invocar") && Math.floor(r.relogioHab / 6) !== Math.floor((r.relogioHab - dt) / 6) && r.relogioHab > 3) {
    for (let i = 0; i < 2; i += 1) defesaCriarRobo("batedor", { d: Math.max(0, r.d - 0.4 - i * 0.4) });

    j.particulas.push({ x: r.x, y: r.y, vx: 0, vy: 0, vida: 0.5, total: 0.5, cor: "#ffb347", anel: 1.1 });
  }

  // gélido: o escudo se recompõe de tempos em tempos
  if (r.hab.includes("escudoRegen") && Math.floor(r.relogioHab / 8) !== Math.floor((r.relogioHab - dt) / 8) && r.relogioHab > 4) {
    r.escudo = r.escudoMax;
    r.flashEscudo = 0.4;
  }
}
//@@ARQUIVO js/defesa/especiais/cerco.js
/* js/defesa/especiais/cerco.js
   DEFESA, TORRES ESPECIAIS (4.43.0): robôs grandes atacam as torres (4.45.0): o ataque, o dano e a destruição da torre, a mira e os tiros dos robôs e os reforços do cerco.
*/

// ----- Robôs grandes atacam as torres (4.45.0) -----

// Devolve true enquanto o robô está parado atirando numa torre
function defesaRoboAtaca(r, dt) {
  const j = defesaJogo;
  const ataque = DEFESA_ROBOS[r.tipo].ataque;

  r.disparou = Math.max(0, (r.disparou || 0) - dt);

  if (!ataque || j.fase < DEFESA_ATAQUE.faseMinima) return false;

  let alvo = r.alvoTorre;

  if (!alvo || alvo.destruida || Math.hypot(alvo.x - r.x, alvo.y - r.y) > ataque.alcance) {
    let dist = ataque.alcance;

    alvo = null;

    for (const t of j.torres) {
      const d = Math.hypot(t.x - r.x, t.y - r.y);

      if (d < dist) {
        dist = d;
        alvo = t;
      }
    }

    if (alvo !== r.alvoTorre) r.carga = ataque.intervalo * 0.4;    // começa já meio carregado

    r.alvoTorre = alvo;
  }

  if (!alvo) {
    r.atacando = false;

    return false;
  }

  r.atacando = true;
  r.mira = Math.atan2(alvo.y - r.y, alvo.x - r.x);
  r.carga = (r.carga || 0) + dt;

  if (r.carga >= ataque.intervalo) {
    r.carga = 0;
    r.disparou = 0.25;
    defesaDanificarTorre(alvo, ataque.dano * (1 + DEFESA_ATAQUE.danoPorFase * j.fase), r);
  }

  return true;
}

// Um robô acerta a torre: tira vida, mostra o tiro, avisa o jogador e destrói a torre se a vida acabar
function defesaDanificarTorre(t, dano, origem) {
  const j = defesaJogo;

  if (t.destruida) return;

  t.vida -= dano;
  t.flashDano = 0.2;
  j.tirosInimigos.push({ x0: origem.x, y0: origem.y, x1: t.x, y1: t.y, vida: 0.25, total: 0.25, voa: Boolean(DEFESA_ROBOS[origem.tipo].voa), chefe: origem.tipo === "chefe" });
  defesaSom("ataqueRobo");

  if (t.vida <= 0) {
    defesaDestruirTorre(t);

    return;
  }

  if (!j.avisoAtaque || j.relogio - j.avisoAtaque > 6) {
    j.avisoAtaque = j.relogio;
    defesaAvisar(traduzir("defesa.torreAtacada"));
  }
}

// Destrói a torre: sai do jogo com explosão e fumaça (e leva suas minas junto)
function defesaDestruirTorre(t) {
  const j = defesaJogo;
  const cor = DEFESA_TORRES[t.tipo].cor;

  t.destruida = true;
  j.torres = j.torres.filter((o) => o !== t);
  j.minas = j.minas.filter((m) => m.dono !== t);

  if (j.selecionada === t) j.selecionada = null;

  defesaEfeito(t.x, t.y, cor, 16, 3);
  j.particulas.push({ x: t.x, y: t.y, vx: 0, vy: 0, vida: 0.5, total: 0.5, cor: "#ffd9a0", anel: 1.3 });

  for (let i = 0; i < 10; i += 1) {
    j.particulas.push({
      x: t.x, y: t.y, vx: (Math.random() - 0.5) * 3.6, vy: -1.5 - Math.random() * 2.2, g: 7,
      vida: 0.6 + Math.random() * 0.4, total: 1, cor: Math.random() < 0.5 ? "#3a4056" : cor, tam: 1.4,
    });
  }

  j.particulas.push({ x: t.x, y: t.y, vx: 0, vy: -0.5, vida: 0.9, total: 0.9, cor: "#555a6a", tam: 4 });
  defesaSom("explosaoGrande");
  defesaAvisar(traduzir("defesa.torreDestruida"));
}

// Mira vermelha do robô que está carregando o tiro e o tiro em si
function defesaDesenharAtaquesDosRobos(ctx) {
  const j = defesaJogo;
  const { cel } = j.tam;
  const alturaRobo = (r) => cel * DEFESA_ROBOS[r.tipo].raio * (DEFESA_ROBOS[r.tipo].voa ? 2.2 : 1.5);

  for (const r of j.robos) {
    if (r.morto || !r.atacando || !r.alvoTorre) continue;

    const ataque = DEFESA_ROBOS[r.tipo].ataque;
    const f = Math.min(1, (r.carga || 0) / ataque.intervalo);

    ctx.strokeStyle = `rgba(255,70,100,${0.2 + 0.6 * f})`;
    ctx.lineWidth = Math.max(1, cel * (0.012 + 0.025 * f));
    ctx.setLineDash([cel * 0.1, cel * 0.08]);
    ctx.beginPath();
    ctx.moveTo(defesaTelaX(r.x), defesaTelaY(r.y) - alturaRobo(r));
    ctx.lineTo(defesaTelaX(r.alvoTorre.x), defesaTelaY(r.alvoTorre.y) - cel * 0.4);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  for (const ti of j.tirosInimigos) {
    const f = Math.max(0, ti.vida / ti.total);
    const x0 = defesaTelaX(ti.x0);
    const y0 = defesaTelaY(ti.y0) - cel * (ti.chefe ? 0.8 : 0.5);
    const x1 = defesaTelaX(ti.x1);
    const y1 = defesaTelaY(ti.y1) - cel * 0.4;

    ctx.lineCap = "round";
    ctx.strokeStyle = `rgba(255,60,90,${0.35 * f})`;
    ctx.lineWidth = cel * (ti.chefe ? 0.2 : 0.14);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,230,200,${f})`;
    ctx.lineWidth = cel * 0.045;
    ctx.stroke();
    ctx.lineCap = "butt";
    defesaBrilho(ctx, x1, y1, cel * (0.35 + 0.25 * (1 - f)), "#ff4d6d", 0.8 * f);
  }
}

// Enquanto algum robô grande está parado atirando numa torre: chegam reforços e a base ajuda com sucata
function defesaReforcosDoCerco(dt) {
  const j = defesaJogo;

  if (!j.robos.some((r) => !r.morto && r.atacando)) {
    j.reforcoRelogio = 0;

    return;
  }

  j.sucataFracao = (j.sucataFracao || 0) + dt * DEFESA_ATAQUE.sucataPorSegundo;

  while (j.sucataFracao >= 1) {
    j.sucataFracao -= 1;
    j.sucata += 1;
  }

  j.reforcoRelogio = (j.reforcoRelogio || 0) + dt;

  if (j.reforcoRelogio >= DEFESA_ATAQUE.reforcoIntervalo && (j.reforcos || 0) < DEFESA_ATAQUE.reforcoMax) {
    j.reforcoRelogio = 0;
    j.reforcos = (j.reforcos || 0) + 1;
    defesaCriarRobo(j.reforcos % 3 === 0 && j.onda >= 4 ? "soldado" : "batedor");
  }
}
//@@ARQUIVO js/defesa/efeitos/calculo.js
/* js/defesa/efeitos/calculo.js
   EFEITOS DA DEFESA (4.62.0): contas puras (sem desenhar), por isso fáceis de testar. O desenho está em particulas.js, luz.js e
   acabamento.js; geral.js liga tudo ao laço da defesa.
*/

// ----- Ajustes -----

const DEFESA_FX = {
  tetoFumaca: 70, // fumaça viva ao mesmo tempo
  tetoBrasas: 90,
  tetoMarcas: 36, // marcas de queimado no chão
  tetoClaroes: 30,
  vidaDaMarca: 22, // segundos até a marca de queimado sumir
  quedaDoTremor: 1.7, // trauma perdido por segundo
  amplitudeDoTremor: 7, // px no trauma máximo
  inclinacaoDoTremor: 0.7, // graus no trauma máximo
  perigoAbaixoDe: 0.4, // fração de energia a partir da qual a tela fica em alerta
  reduzido: 0.25, // com "reduzir movimento" sobra 25% das partículas
};

// ----- Funções -----

// Quantas partículas valem a pena: respeita o teto, o que já está vivo e o "reduzir movimento".
function defesaFxQuantidade(pedido, vivas, teto, reduzido) {
  const alvo = Math.round(pedido * (reduzido ? DEFESA_FX.reduzido : 1));

  return Math.max(0, Math.min(alvo, teto - vivas));
}

// Quanto trauma (0 a 1) um acontecimento causa na câmera.
function defesaFxTraumaDe(tipo, dano) {
  if (tipo === "vazamento") return Math.min(1, 0.45 + 0.1 * (Number(dano) || 0));
  if (tipo === "chefe") return 0.6;
  if (tipo === "grande") return 0.28;

  return 0.04;
}

// Tremor da câmera: força cresce com o quadrado do trauma; o "ruído" são senos de frequências diferentes (sem sorteio).
function defesaFxTremor(trauma, t) {
  const f = Math.max(0, Math.min(1, trauma)) ** 2;

  return {
    x: f * DEFESA_FX.amplitudeDoTremor * 0.5 * (Math.sin(t * 41) + Math.sin(t * 67 + 1.3)),
    y: f * DEFESA_FX.amplitudeDoTremor * 0.5 * (Math.sin(t * 47 + 0.7) + Math.sin(t * 59 + 2.1)),
    rot: f * DEFESA_FX.inclinacaoDoTremor * Math.sin(t * 31 + 0.4),
  };
}

// Perigo da base (0 = tranquilo, 1 = quase caindo), a partir da energia que sobra.
function defesaFxPerigo(energia, maxima) {
  if (!(maxima > 0)) return 0;

  const frac = Math.max(0, Math.min(1, energia / maxima));

  return Math.max(0, Math.min(1, (DEFESA_FX.perigoAbaixoDe - frac) / DEFESA_FX.perigoAbaixoDe));
}

// Filtro de cor do canvas: com a base em perigo a cor some um pouco e o contraste sobe. Quantizado de 0,05 em 0,05
// para o navegador só refazer o filtro quando a mudança for visível. Texto vazio = sem filtro.
function defesaFxFiltro(perigo) {
  const p = Math.round(Math.max(0, Math.min(1, perigo)) * 20) / 20;

  if (p <= 0) return "";

  return `saturate(${(1 - 0.35 * p).toFixed(2)}) contrast(${(1 + 0.14 * p).toFixed(2)})`;
}

// Dados de uma explosão de robô: brasas em leque, fumaça e a marca no chão. Valores em "células" do mapa.
function defesaFxExplosao(grande, sorte) {
  const nBrasas = grande ? 16 : 7;
  const nFumaca = grande ? 6 : 2;
  const brasas = [];
  const fumacas = [];

  for (let i = 0; i < nBrasas; i++) {
    const a = sorte() * Math.PI * 2;
    const v = (0.5 + sorte()) * (grande ? 2.4 : 1.5);

    brasas.push({ vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: 1.2 + sorte() * 1.6, vida: 0.5 + sorte() * 0.5 });
  }

  for (let i = 0; i < nFumaca; i++) {
    fumacas.push({ vx: (sorte() - 0.5) * 0.35, vy: (sorte() - 0.5) * 0.2, vz: 0.35 + sorte() * 0.3, vida: 0.9 + sorte() * 0.8, tam: (grande ? 0.5 : 0.3) + sorte() * 0.2 });
  }

  return { brasas, fumacas, marca: { raio: (grande ? 0.9 : 0.45) + sorte() * 0.2, vida: DEFESA_FX.vidaDaMarca } };
}

// Avança uma lista de partículas: z sobe/cai (g em células/s²), x/y andam, a vida desce; devolve só as vivas.
function defesaFxAvancar(lista, dt, g) {
  for (const p of lista) {
    p.vz -= (g || 0) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z = Math.max(0, p.z + p.vz * dt);
    p.vida -= dt;
  }

  return lista.filter((p) => p.vida > 0 && Number.isFinite(p.x) && Number.isFinite(p.y));
}
//@@ARQUIVO js/defesa/efeitos/particulas.js
/* js/defesa/efeitos/particulas.js
   EFEITOS DA DEFESA (4.62.0): marcas de queimado no chão, brasas, fumaça (de explosões e de robôs muito feridos) e clarões
   de luz. Tudo é guardado em células do mapa (x, y) mais uma altura z, e desenhado pela vista inclinada do jogo.
*/

const defesaFx = {
  marcas: [],
  brasas: [],
  fumaca: [],
  claroes: [],
  vistos: new WeakSet(),
  trauma: 0,
  instante: 0,
  tempo: 0,
  reduzir: null,
};

// O aparelho pediu para reduzir movimento? (lido uma vez)
function defesaFxReduzir() {
  if (defesaFx.reduzir === null) {
    try {
      defesaFx.reduzir = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (erro) {
      defesaFx.reduzir = false;
    }
  }

  return defesaFx.reduzir;
}

// Um robô explodiu: brasas, fumaça, marca de queimado, clarão e tranco na câmera.
function defesaFxRoboExplodiu(robo, grande) {
  const dados = defesaFxExplosao(grande, Math.random);
  const red = defesaFxReduzir();
  const nB = defesaFxQuantidade(dados.brasas.length, defesaFx.brasas.length, DEFESA_FX.tetoBrasas, red);
  const nF = defesaFxQuantidade(dados.fumacas.length, defesaFx.fumaca.length, DEFESA_FX.tetoFumaca, red);

  dados.brasas.slice(0, nB).forEach((b) => defesaFx.brasas.push({ x: robo.x, y: robo.y, z: 0.25, vx: b.vx, vy: b.vy, vz: b.vz, vida: b.vida, total: b.vida }));
  dados.fumacas.slice(0, nF).forEach((f) => defesaFx.fumaca.push({ x: robo.x, y: robo.y, z: 0.3, vx: f.vx, vy: f.vy, vz: f.vz, vida: f.vida, total: f.vida, tam: f.tam }));

  defesaFx.marcas.push({ x: robo.x, y: robo.y, raio: dados.marca.raio, vida: dados.marca.vida, total: dados.marca.vida });
  if (defesaFx.marcas.length > DEFESA_FX.tetoMarcas) defesaFx.marcas.shift();

  defesaFxClarao(robo.x, robo.y, 0.4, grande ? 1.6 : 0.9, "#ffb25a", grande ? 0.28 : 0.16);
  defesaFx.trauma = Math.min(1, defesaFx.trauma + defesaFxTraumaDe(robo.tipo === "chefe" ? "chefe" : grande ? "grande" : "comum", 0));
}

// Um robô chegou à base: tranco forte na câmera (o alerta vermelho vem da energia que sobra).
function defesaFxVazamento(dano) {
  defesaFx.trauma = Math.min(1, defesaFx.trauma + defesaFxTraumaDe("vazamento", dano));
}

// Clarão de luz aditiva (tiros, explosões) por um instante.
function defesaFxClarao(x, y, z, raio, cor, vida) {
  if (defesaFx.claroes.length >= DEFESA_FX.tetoClaroes) defesaFx.claroes.shift();

  defesaFx.claroes.push({ x, y, z, raio, cor, vida, total: vida });
}

// Percorre robôs e tiros: fumaça de robô ferido e um clarão para cada tiro novo (sem precisar mexer no código do combate).
function defesaFxObservar(j, dt) {
  const red = defesaFxReduzir();

  for (const t of j.tiros) {
    if (defesaFx.vistos.has(t)) continue;

    defesaFx.vistos.add(t);
    defesaFxClarao(t.x, t.y, 0.5, 0.55, t.cor || "#ffffff", 0.09);
  }

  for (const r of j.robos) {
    if (r.morto || !(r.vidaMax > 0) || r.vida > r.vidaMax * 0.4) continue;

    r.fxFumaca = (r.fxFumaca || 0) - dt;

    if (r.fxFumaca > 0) continue;

    r.fxFumaca = red ? 0.7 : 0.18;

    if (defesaFxQuantidade(1, defesaFx.fumaca.length, DEFESA_FX.tetoFumaca, false) > 0) {
      defesaFx.fumaca.push({ x: r.x, y: r.y, z: 0.45, vx: (Math.random() - 0.5) * 0.15, vy: 0, vz: 0.5, vida: 0.8, total: 0.8, tam: 0.22 });
    }
  }
}

// Atualiza todas as listas.
function defesaFxAtualizar(dt) {
  defesaFx.marcas = defesaFxAvancar(defesaFx.marcas.map((m) => Object.assign(m, { vx: 0, vy: 0, vz: 0, z: 0 })), dt, 0);
  defesaFx.brasas = defesaFxAvancar(defesaFx.brasas, dt, 5);
  defesaFx.fumaca = defesaFxAvancar(defesaFx.fumaca, dt, -0.15);
  defesaFx.claroes = defesaFxAvancar(defesaFx.claroes.map((c) => Object.assign(c, { vx: 0, vy: 0, vz: 0 })), dt, 0);
  defesaFx.trauma = Math.max(0, defesaFx.trauma - DEFESA_FX.quedaDoTremor * dt);
}
//@@ARQUIVO js/defesa/efeitos/luz.js
/* js/defesa/efeitos/luz.js
   EFEITOS DA DEFESA (4.62.0): desenho das marcas no chão, da fumaça, das brasas, dos clarões e da vinheta com alerta vermelho.
*/

// Marcas de queimado: elipse escura no chão com um miolo mais escuro, sumindo devagar.
function defesaFxDesenharMarcas(ctx) {
  const cel = defesaJogo.tam.cel;

  for (const m of defesaFx.marcas) {
    const f = Math.max(0, m.vida / m.total);
    const x = defesaTelaX(m.x);
    const y = defesaTelaY(m.y);
    const r = m.raio * cel;

    ctx.fillStyle = `rgba(8,6,6,${(0.34 * Math.min(1, f * 2)).toFixed(3)})`;
    defesaElipseNoChao(ctx, x, y, r);
    ctx.fill();
    ctx.fillStyle = `rgba(0,0,0,${(0.22 * Math.min(1, f * 2)).toFixed(3)})`;
    defesaElipseNoChao(ctx, x, y, r * 0.5);
    ctx.fill();

    // brasa que esfria no centro (só no começo)
    if (f > 0.85) {
      ctx.fillStyle = `rgba(255,120,40,${((f - 0.85) * 2.4).toFixed(3)})`;
      defesaElipseNoChao(ctx, x, y, r * 0.35);
      ctx.fill();
    }
  }
}

// Fumaça: bolinhas cinza que sobem, crescem e somem.
function defesaFxDesenharFumaca(ctx) {
  const cel = defesaJogo.tam.cel;

  for (const p of defesaFx.fumaca) {
    const f = Math.max(0, p.vida / p.total);
    const raio = cel * p.tam * (1.6 - f * 0.8);
    const x = defesaTelaX(p.x);
    const y = defesaTelaY(p.y) - p.z * cel;
    const g = ctx.createRadialGradient(x, y, 0, x, y, raio);

    g.addColorStop(0, `rgba(70,72,82,${(0.5 * f).toFixed(3)})`);
    g.addColorStop(1, "rgba(70,72,82,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, raio, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Brasas e clarões: luz aditiva (reaproveita defesaBrilho, que já soma cor).
function defesaFxDesenharLuz(ctx) {
  const cel = defesaJogo.tam.cel;

  for (const b of defesaFx.brasas) {
    const f = Math.max(0, b.vida / b.total);

    defesaBrilho(ctx, defesaTelaX(b.x), defesaTelaY(b.y) - b.z * cel, cel * 0.1 * (0.6 + f), "#ffb347", 0.9 * f);
  }

  for (const c of defesaFx.claroes) {
    const f = Math.max(0, c.vida / c.total);

    defesaBrilho(ctx, defesaTelaX(c.x), defesaTelaY(c.y) - c.z * cel, cel * c.raio * (0.7 + 0.3 * f), c.cor, 0.75 * f);
  }
}

// Vinheta (cantos mais escuros) que fica vermelha e pulsa quando a base está em perigo.
function defesaFxDesenharVinheta(ctx, w, h, perigo, tempo) {
  const pulso = perigo > 0 ? 0.65 + 0.35 * Math.sin(tempo * 5) : 0;
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);

  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(${Math.round(8 + 150 * perigo * pulso)},4,6,${(0.34 + 0.25 * perigo * pulso).toFixed(3)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}
//@@ARQUIVO js/defesa/efeitos/acabamento.js
/* js/defesa/efeitos/acabamento.js
   EFEITOS DA DEFESA (4.62.0): acabamento de imagem. Granulado de filme, tremor da câmera (transformação CSS no canvas) e
   filtro de cor quando a base está em perigo.
*/

const DEFESA_ACABAMENTO = { lado: 128, alfaDoGrao: 0.05 };

let defesaFxGrao = null;
let defesaFxFiltroAtual = "";

// Cria a textura de ruído (uma vez). Devolve null se não houver canvas de verdade (testes).
function defesaFxGraoCriar(sorte = Math.random) {
  if (defesaFxGrao) return defesaFxGrao;
  if (typeof document === "undefined" || !document.createElement) return null;

  const lado = DEFESA_ACABAMENTO.lado;
  const c = document.createElement("canvas");

  c.width = lado;
  c.height = lado;

  const g = c.getContext && c.getContext("2d");
  const img = g && g.createImageData ? g.createImageData(lado, lado) : null;

  if (!img || !img.data) return null;

  for (let i = 0; i < lado * lado; i++) {
    const v = Math.floor(sorte() * 256);

    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }

  g.putImageData(img, 0, 0);
  defesaFxGrao = c;

  return c;
}

// Granulado por cima da cena, em posição diferente a cada quadro.
function defesaFxDesenharGrao(ctx, w, h) {
  const tile = defesaFxGraoCriar();

  if (!tile || typeof ctx.createPattern !== "function") return;

  const padrao = ctx.createPattern(tile, "repeat");

  if (!padrao) return;

  ctx.save();
  ctx.globalAlpha = DEFESA_ACABAMENTO.alfaDoGrao;
  ctx.translate(-Math.floor(Math.random() * 128), -Math.floor(Math.random() * 128));
  ctx.fillStyle = padrao;
  ctx.fillRect(0, 0, w + 128, h + 128);
  ctx.restore();
}

// Aplica o tremor (e uma leve ampliação que esconde as bordas) ao canvas. pose null = tudo no lugar.
function defesaFxAplicarCamera(canvas, pose) {
  if (!canvas || !canvas.style) return;

  canvas.style.transform = pose && (pose.x || pose.y || pose.rot) ? `translate(${pose.x.toFixed(2)}px,${pose.y.toFixed(2)}px) rotate(${pose.rot.toFixed(3)}deg) scale(1.02)` : "";
}

// Aplica o filtro de cor só quando ele muda.
function defesaFxAplicarFiltro(canvas, filtro) {
  if (!canvas || !canvas.style || filtro === defesaFxFiltroAtual) return;

  defesaFxFiltroAtual = filtro;
  canvas.style.filter = filtro;
}
//@@ARQUIVO js/defesa/efeitos/geral.js
/* js/defesa/efeitos/geral.js
   EFEITOS DA DEFESA (4.62.0): liga os efeitos ao desenho da defesa. Ganchos:
   defesaFxSolo (js/defesa/vista.js, antes de torres e robôs), defesaFxAlto (fim de defesaDesenhar),
   defesaFxRoboExplodiu (js/defesa/jogo/robos.js), defesaFxVazamento (js/defesa/jogo/passo.js) e defesaFxLimpar (partida nova e fechar).
*/

// Marcas de queimado no chão (por baixo de torres e robôs).
function defesaFxSolo(ctx) {
  defesaFxDesenharMarcas(ctx);
}

// Tudo que fica por cima: atualiza, desenha fumaça, luz, vinheta e grão; aplica câmera e cor.
function defesaFxAlto(ctx) {
  const j = defesaJogo;
  const agora = (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000;
  const dt = Math.max(0, Math.min(0.05, agora - (defesaFx.instante || agora)));
  const canvas = document.getElementById("defesaCanvas");
  const { w, h } = j.tam;

  defesaFx.instante = agora;
  defesaFx.tempo += dt;

  if (j.estado === "jogando") {
    defesaFxObservar(j, dt);
    defesaFxAtualizar(dt);
  }

  const perigo = defesaFxPerigo(j.energia, DEFESA.energiaInicial);

  defesaFxDesenharFumaca(ctx);
  defesaFxDesenharLuz(ctx);
  defesaFxDesenharVinheta(ctx, w, h, perigo, defesaFx.tempo);
  defesaFxDesenharGrao(ctx, w, h);

  defesaFxAplicarCamera(canvas, defesaFxReduzir() ? null : defesaFxTremor(defesaFx.trauma, defesaFx.tempo));
  defesaFxAplicarFiltro(canvas, defesaFxFiltro(perigo));
}

// Zera tudo e põe câmera e filtro no lugar (partida nova ou ao sair).
function defesaFxLimpar() {
  defesaFx.marcas.length = 0;
  defesaFx.brasas.length = 0;
  defesaFx.fumaca.length = 0;
  defesaFx.claroes.length = 0;
  defesaFx.vistos = new WeakSet();
  defesaFx.trauma = 0;
  defesaFx.instante = 0;

  const canvas = document.getElementById("defesaCanvas");

  defesaFxAplicarCamera(canvas, null);
  defesaFxAplicarFiltro(canvas, "");
}
//@@ARQUIVO js/defesa/jogo/estado.js
/* js/defesa/jogo/estado.js
   DEFESA DE TORRES: estado da partida (dinheiro, vida da base, torres, robôs, tiros, ondas, velocidade) guardado em defesaJogo,
   mais duas perguntas simples sobre a tela. Todos os outros arquivos de js/defesa/jogo/ leem e mudam este objeto.
   A tela de escolha (js/tela-inicial/menu.js) chama abrirDefesa(). Dados em js/defesa/dados.js.
*/

const defesaJogo = {
  estado: "parado", // parado | inicio | jogando | pausado | fim
  fase: 0,
  faseEscolhida: 0,
  liberadas: 0,
  vitoria: false,
  objetivo: 10,
  vidaFase: 1,
  emPe: false,
  colunas: DEFESA.colunas,
  linhas: DEFESA.linhas,
  caminho: null,
  celulasCaminho: new Set(),
  torres: [],
  robos: [],
  tiros: [],
  particulas: [],
  minas: [],
  raios: [],
  tirosInimigos: [],
  energia: DEFESA.energiaInicial,
  sucata: DEFESA.sucataInicial,
  onda: 0,
  ondaAtiva: false,
  auto: false,
  fila: [],
  tempoOnda: 0,
  abates: 0,
  velocidade: 1,
  compra: null,
  selecionada: null,
  hover: null,
  quadroPedido: 0,
  ultimoTempo: 0,
  relogio: 0,
  aviso: "",
  avisoTempo: 0,
  recorde: 0,
  novoRecorde: false,
  tam: { w: 640, h: 360, cel: 40, ox: 0, oy: 0, dpr: 1 },
  cacheHud: {},
  entradaLigada: false,
};

// A tela da defesa está aberta (visível)?
function defesaTelaAberta() {
  const tela = document.getElementById("defesaScreen");

  return Boolean(tela) && !tela.classList.contains("hidden");
}

// O aparelho é de toque (celular/tablet)? Muda dicas e tamanhos de botões.
function defesaEhToque() {
  try {
    return Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  } catch (erro) {
    return false;
  }
}
//@@ARQUIVO js/defesa/jogo/recordes.js
/* js/defesa/jogo/recordes.js
   DEFESA DE TORRES: recorde de cada fase (a melhor onda alcançada) e quantas fases já foram liberadas, no localStorage.
*/

// ----- Recorde por fase (a melhor onda) e fases liberadas -----

// Chave do localStorage onde fica o recorde (melhor onda) de uma fase.
function defesaChaveDoRecorde(fase) {
  return fase === 0 ? DEFESA.recordeChave : `${DEFESA.recordeChave}${fase + 1}`;
}

// Lê o recorde (melhor onda alcançada) da fase; 0 se nunca jogou.
function defesaLerRecorde(fase = 0) {
  try {
    return Math.max(0, Number(localStorage.getItem(defesaChaveDoRecorde(fase))) || 0);
  } catch (erro) {
    return 0;
  }
}

// Grava a onda como recorde da fase se for maior que a anterior e diz se bateu o recorde.
function defesaGravarRecorde(onda, fase = 0) {
  try {
    localStorage.setItem(defesaChaveDoRecorde(fase), String(onda));
  } catch (erro) {
    // sem armazenamento: o recorde vale só nesta sessão
  }
}

// Lê quantas fases já foram liberadas (a primeira sempre está).
function defesaLerLiberadas() {
  try {
    return Math.max(0, Math.min(DEFESA_FASES.length - 1, Number(localStorage.getItem(DEFESA.fasesChave)) || 0));
  } catch (erro) {
    return 0;
  }
}

// Grava o número de fases liberadas.
function defesaGravarLiberadas(n) {
  try {
    localStorage.setItem(DEFESA.fasesChave, String(n));
  } catch (erro) {
    // sem armazenamento: vale só nesta sessão
  }
}
//@@ARQUIVO js/defesa/jogo/sons.js
/* js/defesa/jogo/sons.js
   DEFESA DE TORRES: sons sintetizados (sem arquivos de áudio). Respeita a opção de som da corrida e limita a repetição de cada som.
*/

// ----- Som (sintetizado, sem arquivos; respeita a opção de som da corrida) -----

const defesaUltimoSom = {};

// Cada efeito tem um intervalo mínimo (ms) para o som não virar barulho quando há muita coisa acontecendo
const DEFESA_SONS = {
  // atiradora: tiro de laser leve e limpo
  atiradora: [60, () => { sonRuido({ dur: 0.03, volume: 0.25, tipo: "highpass", freq: 4000 }); sonTom({ freq: 1500, freqFim: 520, dur: 0.11, volume: 0.1, eco: 0.2 }); }],
  // metralhadora: estalos curtos de rajada
  metralhadora: [70, () => sonTiro({ peso: 0.45, corpo: 0.05, agudo: 3500, eco: 0.08 })],
  // canhão: estouro grave e demorado
  canhao: [120, () => sonExplosao({ peso: 0.9 })],
  // gelo: tilintar de cristal
  gelo: [90, () => { sonSino(2400, 0, 0.35, 0.07); sonSino(3200, 0.05, 0.3, 0.05); sonRuido({ dur: 0.12, volume: 0.08, tipo: "highpass", freq: 6000 }); }],
  // sniper: estampido forte com eco longo
  sniper: [150, () => sonTiro({ peso: 1.6, corpo: 0.28, agudo: 2600, eco: 0.55 })],
  // 4.43.0: torres especiais
  laser: [260, () => sonTom({ freq: 880, freqFim: 760, dur: 0.3, volume: 0.05, tipo: "sawtooth", filtro: 2400, eco: 0.1 })],
  tesla: [110, () => { sonRuido({ dur: 0.07, volume: 0.22, tipo: "highpass", freq: 3000 }); sonTom({ freq: 160, freqFim: 1700, dur: 0.12, volume: 0.07, tipo: "square", filtro: 3000, eco: 0.15 }); }],
  ataqueRobo: [160, () => { sonTom({ freq: 320, freqFim: 80, dur: 0.28, volume: 0.28, tipo: "sawtooth", filtro: 1600, eco: 0.1 }); sonRuido({ dur: 0.1, volume: 0.18, tipo: "lowpass", freq: 900 }); }],
  emp: [600, () => { sonTom({ freq: 90, freqFim: 40, dur: 0.6, volume: 0.35, eco: 0.3 }); sonRuido({ dur: 0.4, volume: 0.2, tipo: "bandpass", freq: 1200, freqFim: 200, q: 0.8 }); }],
  chama: [220, () => sonRuido({ dur: 0.28, volume: 0.16, tipo: "bandpass", freq: 700, freqFim: 350, q: 0.6, ataque: 0.03 })],
  impacto: [50, () => { sonRuido({ dur: 0.04, volume: 0.22, tipo: "bandpass", freq: 1700, q: 2 }); sonTom({ freq: 260, freqFim: 130, dur: 0.05, volume: 0.06 }); }],
  explosao: [45, () => sonExplosao({ peso: 0.55 })],
  explosaoGrande: [120, () => sonExplosao({ peso: 1.5 })],
  vazamento: [250, () => { sonTom({ freq: 440, dur: 0.22, volume: 0.13, tipo: "triangle", filtro: 1400, eco: 0.2 }); sonTom({ atraso: 0.22, freq: 330, dur: 0.3, volume: 0.13, tipo: "triangle", filtro: 1400, eco: 0.2 }); sonTom({ freq: 70, freqFim: 40, dur: 0.5, volume: 0.35 }); }],
  ondaInicia: [300, () => { sonTom({ freq: 131, freqFim: 138, dur: 0.9, volume: 0.2, tipo: "sawtooth", filtro: 520, ataque: 0.08, eco: 0.5 }); sonTom({ freq: 196, freqFim: 207, dur: 0.9, volume: 0.13, tipo: "sawtooth", filtro: 600, ataque: 0.08, eco: 0.5 }); }],
  chefeAlerta: [800, () => { for (let i = 0; i < 3; i += 1) { sonTom({ atraso: i * 0.34, freq: 75, freqFim: 38, dur: 0.35, volume: 0.45, eco: 0.2 }); sonRuido({ atraso: i * 0.34, dur: 0.15, volume: 0.15, tipo: "lowpass", freq: 300 }); } }],
  ondaVencida: [400, () => [523, 659, 784, 1047].forEach((f, i) => sonSino(f, i * 0.1, 0.8, 0.09))],
  construir: [80, () => { sonRuido({ dur: 0.09, volume: 0.35, tipo: "bandpass", freq: 900, q: 1 }); sonTom({ freq: 150, freqFim: 70, dur: 0.12, volume: 0.35 }); sonTom({ atraso: 0.04, freq: 1750, dur: 0.18, volume: 0.04, harm: 0.3, eco: 0.2 }); }],
  melhorar: [100, () => [523, 659, 880].forEach((f, i) => sonSino(f, i * 0.08, 0.5, 0.08))],
  vender: [100, () => { sonSino(1568, 0, 0.4, 0.08); sonSino(2093, 0.08, 0.5, 0.07); }],
  semSucata: [200, () => { sonTom({ freq: 170, freqFim: 120, dur: 0.18, volume: 0.25, tipo: "triangle", filtro: 600 }); sonRuido({ dur: 0.05, volume: 0.1, tipo: "lowpass", freq: 500 }); }],
  escolher: [40, () => { sonRuido({ dur: 0.02, volume: 0.15, tipo: "bandpass", freq: 2200, q: 2 }); sonTom({ freq: 1000, dur: 0.04, volume: 0.04 }); }],
  autoLigado: [150, () => { sonSino(660, 0, 0.4, 0.08); sonSino(990, 0.09, 0.5, 0.08); }],
  autoDesligado: [150, () => { sonSino(990, 0, 0.4, 0.08); sonSino(660, 0.09, 0.5, 0.08); }],
  velocidade: [60, () => { sonRuido({ dur: 0.02, volume: 0.15, tipo: "bandpass", freq: 2000, q: 2 }); sonTom({ freq: 800, freqFim: 900, dur: 0.05, volume: 0.04 }); }],
  comecar: [200, () => [330, 440, 554].forEach((f, i) => sonSino(f, i * 0.1, 0.7, 0.09))],
  fim: [500, () => { [294, 247, 220, 165].forEach((f, i) => sonSino(f, i * 0.3, 0.9, 0.11)); sonTom({ atraso: 0.9, freq: 70, freqFim: 38, dur: 0.8, volume: 0.35, eco: 0.4 }); }],
};

// Efeitos que têm arquivo gravado (audio/sons/); os tiros das torres seguem sintetizados
const DEFESA_AMOSTRAS = {
  impacto: { id: "defImpacto", volume: 0.5 },
  explosao: { id: "defExplosao", volume: 0.6, taxa: 1.15 },
  explosaoGrande: { id: "defExplosaoGrande", volume: 0.8 },
  vazamento: { id: "defVazamento", volume: 0.8 },
  ondaInicia: { id: "defOnda", volume: 0.7 },
  chefeAlerta: { id: "defChefe", volume: 0.9 },
  ondaVencida: { id: "defOndaVencida", volume: 0.8 },
  construir: { id: "defConstruir", volume: 0.8 },
  melhorar: { id: "defMelhorar", volume: 0.7 },
  vender: { id: "defVender", volume: 0.7 },
  semSucata: { id: "defSemSucata", volume: 0.6 },
  escolher: { id: "defEscolher", volume: 0.5 },
  autoLigado: { id: "defLigar", volume: 0.6 },
  autoDesligado: { id: "defDesligar", volume: 0.6 },
  velocidade: { id: "defVelocidade", volume: 0.5 },
  comecar: { id: "defComecar", volume: 0.7 },
  fim: { id: "defFim", volume: 0.8 },
  gelo: { id: "defGelo", volume: 0.35 },
};

// Toca um som do jogo pelo nome (com limite de repetição para não estourar o áudio); respeita a opção de som.
function defesaSom(nome) {
  const efeito = DEFESA_SONS[nome];

  if (!efeito) return;

  const agora = Date.now();

  if (agora - (defesaUltimoSom[nome] || 0) < efeito[0]) return;

  defesaUltimoSom[nome] = agora;

  try {
    // Efeito gravado quando existe (e já carregou); senão, o sintetizado da tabela acima
    const gravado = DEFESA_AMOSTRAS[nome];

    if (gravado && typeof tocarAmostra === "function" && tocarAmostra(gravado.id, { volume: gravado.volume, taxa: gravado.taxa || 1 })) return;

    efeito[1]();
  } catch (erro) {
    // som é um extra
  }
}
//@@ARQUIVO js/defesa/jogo/partida.js
/* js/defesa/jogo/partida.js
   DEFESA DE TORRES: começar uma partida e consultas básicas do mapa (célula livre, torre numa célula, aviso na tela).
*/

// ----- Partida -----

// Zera o estado e começa uma partida nova na fase escolhida: dinheiro, vida da base, caminho e terreno.
function defesaNovaPartida(fase = defesaJogo.faseEscolhida) {
  const j = defesaJogo;
  const cfg = DEFESA_FASES[Math.max(0, Math.min(DEFESA_FASES.length - 1, fase))];
  const largura = Number(window.innerWidth) || 0;
  const altura = Number(window.innerHeight) || 0;

  j.emPe = altura > largura && largura > 0;
  j.colunas = j.emPe ? DEFESA.linhas : DEFESA.colunas;
  j.linhas = j.emPe ? DEFESA.colunas : DEFESA.linhas;

  j.fase = DEFESA_FASES.indexOf(cfg);
  j.objetivo = cfg.objetivo;
  j.vidaFase = cfg.vida;
  j.vitoria = false;

  const pontos = defesaCaminhoPara(j.emPe, j.fase);

  j.caminho = defesaMedirCaminho(pontos);
  j.celulasCaminho = defesaCelulasDoCaminho(pontos);
  j.torres = [];
  j.robos = [];
  j.tiros = [];
  j.particulas = [];
  defesaFxLimpar();
  j.minas = [];
  j.raios = [];
  j.tirosInimigos = [];
  j.energia = DEFESA.energiaInicial;
  j.sucata = cfg.sucata;
  j.onda = 0;
  j.ondaAtiva = false;
  j.auto = false;
  j.fila = [];
  j.tempoOnda = 0;
  j.reforcos = 0;
  j.reforcoRelogio = 0;
  j.sucataFracao = 0;
  j.abates = 0;
  j.compra = null;
  j.selecionada = null;
  j.hover = null;
  j.aviso = "";
  j.avisoTempo = 0;
  j.novoRecorde = false;
  j.recorde = defesaLerRecorde(j.fase);
  j.cacheHud = {};
}

// A célula (coluna, linha) está dentro do mapa, fora do caminho e sem torre?
function defesaCelulaLivre(col, linha) {
  const j = defesaJogo;

  if (col < 0 || linha < 0 || col >= j.colunas || linha >= j.linhas) return false;
  if (j.celulasCaminho.has(`${col},${linha}`)) return false;

  return !j.torres.some((t) => t.col === col && t.linha === linha);
}

// Devolve a torre que ocupa a célula, ou null.
function defesaTorreEm(col, linha) {
  return defesaJogo.torres.find((t) => t.col === col && t.linha === linha) || null;
}

// Mostra um aviso curto na tela (ex.: "dinheiro insuficiente").
function defesaAvisar(texto) {
  defesaJogo.aviso = texto;
  defesaJogo.avisoTempo = 1.8;
}
//@@ARQUIVO js/defesa/jogo/torres.js
/* js/defesa/jogo/torres.js
   DEFESA DE TORRES: ações do jogador sobre as torres: comprar e colocar, melhorar (com os dois ramos do nível 2), ligar o foco
   em robôs grandes e vender.
*/

// Compra e coloca uma torre do tipo escolhido na célula, se houver dinheiro e a célula estiver livre.
function defesaColocar(col, linha, tipo) {
  const j = defesaJogo;
  const dados = DEFESA_TORRES[tipo];

  if (!dados || !defesaCelulaLivre(col, linha)) return false;

  if (j.sucata < dados.custo) {
    {
      defesaAvisar(traduzir("defesa.semSucata"));
      defesaSom("semSucata");
    }
    return false;
  }

  const torre = { tipo, col, linha, x: col + 0.5, y: linha + 0.5, nivel: 1, recarga: 0.2, ang: -Math.PI / 2, investido: dados.custo, focoComprado: false, foco: false, ramo: null, contagem: 0, vida: defesaVidaDaTorre(1), vidaMax: defesaVidaDaTorre(1) };

  j.sucata -= dados.custo;
  j.torres.push(torre);
  defesaSom("construir");

  return true;
}

// No nível 2 a melhoria é uma escolha: ramo "a" ou "b" (especialização). Sem ramo informado, vale o "a".
function defesaMelhorar(torre, ramo = "a") {
  const j = defesaJogo;

  if (!torre || torre.nivel >= DEFESA_NIVEL_MAX) return false;

  const custo = defesaCustoDeMelhoria(torre.tipo, torre.nivel);

  if (j.sucata < custo) {
    {
      defesaAvisar(traduzir("defesa.semSucata"));
      defesaSom("semSucata");
    }
    return false;
  }

  j.sucata -= custo;
  torre.nivel += 1;
  torre.investido += custo;

  if (torre.nivel >= DEFESA_NIVEL_MAX) torre.ramo = ramo === "b" ? "b" : "a";

  torre.brilho = 0.7;
  torre.vidaMax = defesaVidaDaTorre(torre.nivel);
  torre.vida = torre.vidaMax;

  defesaSom("melhorar");

  return true;
}

// Modo "foco em grandes": paga-se uma vez por torre; depois liga e desliga de graça.
// Ligado, a torre mira primeiro os robôs grandes (tanque e chefe) e, se não houver nenhum no alcance, atira nos pequenos.
function defesaFoco(torre) {
  const j = defesaJogo;

  if (!torre || !j.torres.includes(torre)) return false;

  if (torre.focoComprado) {
    torre.foco = !torre.foco;
    defesaSom("escolher");

    return true;
  }

  if (j.sucata < DEFESA.focoCusto) {
    defesaAvisar(traduzir("defesa.semSucata"));
    defesaSom("semSucata");

    return false;
  }

  j.sucata -= DEFESA.focoCusto;
  torre.investido += DEFESA.focoCusto;
  torre.focoComprado = true;
  torre.foco = true;
  defesaSom("melhorar");

  return true;
}

// Vende a torre e devolve parte do dinheiro gasto nela.
function defesaVender(torre) {
  const j = defesaJogo;
  const indice = j.torres.indexOf(torre);

  if (indice < 0) return false;

  j.sucata += Math.floor(torre.investido * DEFESA.venda);
  j.torres.splice(indice, 1);
  j.minas = j.minas.filter((m) => m.dono !== torre);

  if (j.selecionada === torre) j.selecionada = null;

  defesaSom("vender");

  return true;
}
//@@ARQUIVO js/defesa/jogo/robos.js
/* js/defesa/jogo/robos.js
   DEFESA DE TORRES: ondas e robôs: iniciar a onda, criar cada tipo de robô, nomes dos chefes, efeitos de partículas e o dano.
*/

// Começa a próxima onda de robôs.
function defesaIniciarOnda() {
  const j = defesaJogo;

  if (j.ondaAtiva || j.estado !== "jogando") return false;

  j.onda += 1;
  j.fila = defesaMontarOnda(j.onda, j.fase);
  j.tempoOnda = 0;
  j.reforcos = 0;
  j.reforcoRelogio = 0;
  j.ondaAtiva = true;
  defesaSom("ondaInicia");
  if (j.onda % 5 === 0) defesaSom("chefeAlerta");

  return true;
}

// opcoes: variante (qual chefe), d (ponto do caminho onde nasce; os filhotes nascem onde o pai morreu)
function defesaCriarRobo(tipo, opcoes = {}) {
  const j = defesaJogo;
  const modelo = DEFESA_ROBOS[tipo];
  const chefe = tipo === "chefe" ? DEFESA_CHEFES[(opcoes.variante || 0) % DEFESA_CHEFES.length] : null;
  const vida = defesaVidaDoRobo(modelo.vida, modelo.grande, j.onda, j.vidaFase);
  const d = Math.max(0, Math.min(j.caminho.total - 0.01, opcoes.d || 0));
  const p = defesaPontoNoCaminho(j.caminho, d);

  const robo = {
    tipo, d, x: p.x, y: p.y, ang: p.ang, vida, vidaMax: vida, vel: modelo.vel,
    lentoTempo: 0, lentoFator: 1, morto: false, fase: Math.random() * 6,
    reducao: (chefe && chefe.reducao) || modelo.reducao || 0,
    esquiva: modelo.esquiva || 0,
    escudo: Math.round(vida * (modelo.escudo || (chefe && chefe.escudo) || 0)),
    hab: chefe ? chefe.hab : [],
    relogioHab: 0,
    cor: chefe ? chefe.cor : modelo.cor,
    chefeId: chefe ? chefe.id : null,
    flash: 0,
  };

  robo.escudoMax = robo.escudo;
  j.robos.push(robo);

  if (chefe) {
    defesaAvisar(traduzir("defesa.chefeAviso", { nome: defesaNomeDoChefe(chefe.id) }));
  }

  return robo;
}

// Nome traduzido do chefe de uma onda.
function defesaNomeDoChefe(id) {
  const nomes = {
    colosso: traduzir("defesa.chefe.colosso"),
    invocador: traduzir("defesa.chefe.invocador"),
    gelido: traduzir("defesa.chefe.gelido"),
    titan: traduzir("defesa.chefe.titan"),
    mestre: traduzir("defesa.chefe.mestre"),
  };

  return nomes[id] || id;
}

// Solta partículas (faíscas, fumaça) numa posição.
function defesaEfeito(x, y, cor, qtd, forca) {
  for (let i = 0; i < qtd; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random()) * forca;

    defesaJogo.particulas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 0.35 + Math.random() * 0.3, total: 0.65, cor });
  }
}

// Tira vida do robô (considerando escudo e armadura), cria efeitos e trata a morte e a recompensa.
function defesaDanificar(robo, dano) {
  const j = defesaJogo;

  if (robo.morto) return;

  let d = dano;

  if (robo.reducao) d *= 1 - robo.reducao;
  if (robo.vulnTempo > 0) d *= 1 + (robo.vuln || 0);

  // o escudo absorve primeiro
  if (robo.escudo > 0) {
    const absorvido = Math.min(robo.escudo, d);

    robo.escudo -= absorvido;
    d -= absorvido;
    if (dano >= 2) robo.flashEscudo = 0.15;
  }

  robo.vida -= d;

  if (dano >= 2) robo.flash = 0.1;

  if (robo.vida <= 0) {
    const modelo = DEFESA_ROBOS[robo.tipo];

    robo.morto = true;
    j.sucata += modelo.premio + defesaBonusDeAbate(robo);
    j.abates += 1;
    defesaEfeito(robo.x, robo.y, robo.cor || modelo.cor, 10, 2.2);
    defesaDestroços(robo);
    j.particulas.push({ x: robo.x, y: robo.y, vx: 0, vy: 0, vida: 0.45, total: 0.45, cor: "#ffd9a0", anel: 0.9 });
    defesaSom(robo.tipo === "chefe" ? "explosaoGrande" : "explosao");
    defesaFxRoboExplodiu(robo, Boolean(modelo.grande) || robo.tipo === "chefe");

    // divisor: solta filhotes onde morreu
    for (let i = 0; i < (modelo.divide || 0); i += 1) defesaCriarRobo("filhote", { d: robo.d + (i - 0.5) * 0.35 });
  }
}

// O alvo é o robô mais adiantado no caminho (o mais perigoso) dentro do alcance
//@@ARQUIVO js/defesa/jogo/combate.js
/* js/defesa/jogo/combate.js
   DEFESA DE TORRES: combate das torres: escolher o alvo mais perigoso, disparar e resolver o acerto dos tiros.
*/

// Escolhe o alvo da torre dentro do alcance.
function defesaEscolherAlvo(torre, alcance) {
  let melhor = null;
  let melhorGrande = null;

  for (const r of defesaJogo.robos) {
    if (r.morto || r.oculto) continue;
    if (Math.hypot(r.x - torre.x, r.y - torre.y) > alcance) continue;
    if (!melhor || r.d > melhor.d) melhor = r;
    if (torre.foco && DEFESA_ROBOS[r.tipo].grande && (!melhorGrande || r.d > melhorGrande.d)) melhorGrande = r;
  }

  return melhorGrande || melhor;
}

// Faz a torre atirar no alvo: vira o cano, dá o coice e cria o tiro.
function defesaDisparar(torre, alvo, atr) {
  torre.ang = Math.atan2(alvo.y - torre.y, alvo.x - torre.x);
  torre.coice = 0.12;

  if (DEFESA_TORRES[torre.tipo].cadeia) {
    defesaDispararTesla(torre, alvo, atr);

    return;
  }

  defesaJogo.tiros.push(defesaMontarTiro(torre, alvo, atr));
  defesaSom(torre.tipo);
}

// Resolve o que acontece quando um tiro chega: dano, área, gelo, veneno e efeitos.
function defesaAcertar(tiro) {
  const j = defesaJogo;
  const atr = tiro.atr || {};

  if (tiro.raio > 0) {
    for (const r of j.robos) {
      if (r.morto || Math.hypot(r.x - tiro.x, r.y - tiro.y) > tiro.raio) continue;

      defesaGolpe(r, atr, tiro.dano);
      if (tiro.lento > 0) defesaLentidao(r, tiro.lento, tiro.lentoTempo);
    }

    defesaEfeito(tiro.x, tiro.y, tiro.cor, 14, 3);
    j.particulas.push({ x: tiro.x, y: tiro.y, vx: 0, vy: 0, vida: 0.4, total: 0.4, cor: tiro.cor, anel: tiro.raio });
    defesaSom(tiro.tipo === "canhao" ? "explosao" : "impacto");
    return;
  }

  if (tiro.alvo && !tiro.alvo.morto && tiro.alvo.esquiva && Math.random() < tiro.alvo.esquiva) {
    // errou: o robô desviou
    defesaEfeito(tiro.alvo.x, tiro.alvo.y, "#ffffff", 2, 1.5);
    tiro.alvo.esquivou = 0.25;
    return;
  }

  if (tiro.alvo && !tiro.alvo.morto) {
    defesaGolpe(tiro.alvo, atr, tiro.dano);

    if (tiro.lento > 0 && !tiro.alvo.morto) defesaLentidao(tiro.alvo, tiro.lento, tiro.lentoTempo);
    if (tiro.ricochete) defesaRicochete(tiro);
  }

  defesaEfeito(tiro.x, tiro.y, tiro.forte ? "#ffffff" : tiro.cor, tiro.forte ? 7 : 3, tiro.forte ? 2 : 1.2);
  defesaSom("impacto");
}
//@@ARQUIVO js/defesa/jogo/passo.js
/* js/defesa/jogo/passo.js
   DEFESA DE TORRES: o passo da simulação (tudo que acontece a cada fração de segundo) e o fim da partida.
*/

// Avança a simulação por dt segundos: ondas, robôs, torres, tiros, habilidades e fim de partida.
function defesaPasso(dt) {
  const j = defesaJogo;

  j.relogio += dt;

  if (j.ondaAtiva) {
    j.tempoOnda += dt;

    while (j.fila.length && j.fila[0].atraso <= j.tempoOnda) {
      const item = j.fila.shift();

      defesaCriarRobo(item.tipo, { variante: item.variante });
    }

    defesaReforcosDoCerco(dt);
  }

  for (const r of j.robos) {
    if (r.morto) continue;

    defesaAtualizarEstados(r, dt);
    defesaHabilidadesDoRobo(r, dt);

    if (r.morto) continue;

    const modeloR = DEFESA_ROBOS[r.tipo];
    const imune = r.hab.includes("imune");
    const fator = r.lentoTempo > 0 && !imune ? r.lentoFator : 1;
    const adrenalina = modeloR.adrenalina && r.vida < r.vidaMax * 0.5 ? 1.35 : 1;

    r.lentoTempo = Math.max(0, r.lentoTempo - dt);
    r.flash = Math.max(0, r.flash - dt);
    r.flashEscudo = Math.max(0, (r.flashEscudo || 0) - dt);
    const parado = defesaRoboAtaca(r, dt);        // tanque e chefe param para atirar numa torre

    r.d += parado ? 0 : r.vel * fator * adrenalina * dt;

    if (r.d >= j.caminho.total) {
      r.morto = true;
      r.chegou = true;
      j.energia = Math.max(0, j.energia - DEFESA_ROBOS[r.tipo].dano);
      defesaSom("vazamento");
      defesaFxVazamento(DEFESA_ROBOS[r.tipo].dano);
      continue;
    }

    const p = defesaPontoNoCaminho(j.caminho, r.d);

    r.x = p.x;
    r.y = p.y;
    r.ang = p.ang;
  }

  for (const t of j.torres) {
    const atr = defesaAtributosDaTorre(t);

    if (t.desligada > 0) {
      t.desligada -= dt;
      t.feixes = [];
      continue;
    }

    t.recarga -= dt;
    t.coice = Math.max(0, (t.coice || 0) - dt);
    t.flashDano = Math.max(0, (t.flashDano || 0) - dt);
    t.brilho = Math.max(0, (t.brilho || 0) - dt);

    if (defesaTorreEspecial(t, atr, dt)) continue;

    if (t.recarga > 0) continue;

    const alvo = defesaEscolherAlvo(t, atr.alcance);

    if (!alvo) {
      t.recarga = 0;
      continue;
    }

    defesaDisparar(t, alvo, atr);
    t.recarga = atr.intervalo;
  }

  for (const tiro of j.tiros) {
    if (tiro.alvo && !tiro.alvo.morto) {
      tiro.alvoX = tiro.alvo.x;
      tiro.alvoY = tiro.alvo.y;
    }

    const dx = tiro.alvoX - tiro.x;
    const dy = tiro.alvoY - tiro.y;
    const dist = Math.hypot(dx, dy);
    const andar = tiro.vel * dt;

    if (dist <= andar + 0.08) {
      tiro.x = tiro.alvoX;
      tiro.y = tiro.alvoY;
      tiro.fim = true;
      defesaAcertar(tiro);
    } else {
      tiro.dirx = dx / dist;
      tiro.diry = dy / dist;
      tiro.x += tiro.dirx * andar;
      tiro.y += tiro.diry * andar;
    }
  }

  defesaAtualizarMinas();

  for (const rz of j.raios) rz.vida -= dt;
  for (const ti of j.tirosInimigos) ti.vida -= dt;

  j.tirosInimigos = j.tirosInimigos.filter((ti) => ti.vida > 0);

  j.raios = j.raios.filter((rz) => rz.vida > 0);

  for (const p of j.particulas) {
    p.vy += (p.g || 0) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vida -= dt;
  }

  j.tiros = j.tiros.filter((t) => !t.fim);
  j.robos = j.robos.filter((r) => !r.morto);
  j.particulas = j.particulas.filter((p) => p.vida > 0);

  if (j.energia <= 0) {
    defesaTerminar();
    return;
  }

  if (j.ondaAtiva && !j.fila.length && !j.robos.length) {
    const bonus = 20 + j.onda * 3;

    j.ondaAtiva = false;
    j.sucata += bonus;

    for (const t of j.torres) t.vida = t.vidaMax;     // as torres se consertam entre as ondas

    defesaAvisar(traduzir("defesa.ondaVencida", { n: j.onda, bonus }));
    defesaSom("ondaVencida");

    // Meta da fase cumprida: vitória
    if (j.onda >= j.objetivo) {
      defesaTerminar(true);
      return;
    }

    // Modo automático: a próxima onda já sai, sem pausa
    if (j.auto) defesaIniciarOnda();
  }
}

// Encerra a partida (vitória ou derrota), grava recorde e libera a próxima fase.
function defesaTerminar(venceu = false) {
  const j = defesaJogo;

  j.estado = "fim";
  j.vitoria = venceu;
  j.auto = false;
  defesaSom(venceu ? "ondaVencida" : "fim");

  // Perdendo, a onda em que caiu não conta como vencida
  const alcancada = venceu ? j.onda : Math.max(0, j.onda - 1);

  if (alcancada > j.recorde) {
    j.recorde = alcancada;
    j.novoRecorde = true;
    defesaGravarRecorde(alcancada, j.fase);
  }

  j.faseNova = false;

  if (venceu && j.fase < DEFESA_FASES.length - 1 && j.liberadas < j.fase + 1) {
    j.liberadas = j.fase + 1;
    j.faseNova = true;
    defesaGravarLiberadas(j.liberadas);
  }

  j.faseEscolhida = j.fase;
  defesaMostrarPainel("fim");
}

// Ambientes (um por fase): cores do chão, das plataformas e do caminho, enfeites e efeito de clima
//@@ARQUIVO js/defesa/jogo/temas.js
/* js/defesa/jogo/temas.js
   DEFESA DE TORRES: temas visuais das fases (campo, deserto, gelo, fábrica, lava...): cores, enfeites, clima e luz.
*/

const DEFESA_TEMAS = {
  campo: {
    chao: ["#27502f", "#173a25"], manchas: ["rgba(110,190,90,0.16)", "rgba(8,30,16,0.22)"],
    folhas: ["rgba(120,200,95,0.35)", "rgba(30,85,45,0.45)", "rgba(180,220,110,0.28)"],
    pedra: ["#6a7a72", "#46544f", "#2f3a38"], caminho: ["#2a2118", "#5b4731", "#7a6244", "#86704f"], trilha: "rgba(40,28,16,0.35)",
    cascalho: ["rgba(255,235,200,0.22)", "rgba(30,20,10,0.3)"], decor: "arvore", vinheta: "rgba(0,0,10,0.5)", luz: "rgba(255,240,200,0.1)", clima: "nada",
  },
  deserto: {
    chao: ["#dcb86e", "#b98a46"], manchas: ["rgba(255,228,160,0.28)", "rgba(120,70,20,0.2)"],
    folhas: ["rgba(255,236,176,0.3)", "rgba(150,100,40,0.35)", "rgba(255,255,255,0.16)"],
    pedra: ["#cdb088", "#a4855c", "#6e5538"], caminho: ["#3b2a18", "#6e5236", "#8a6a42", "#957550"], trilha: "rgba(50,32,14,0.3)",
    cascalho: ["rgba(255,240,200,0.3)", "rgba(60,40,20,0.3)"], decor: "cacto", vinheta: "rgba(60,20,0,0.45)", luz: "rgba(255,220,150,0.16)", clima: "poeira", dunas: true,
  },
  neve: {
    chao: ["#e8f1f8", "#bdd3e3"], manchas: ["rgba(255,255,255,0.45)", "rgba(110,150,195,0.22)"],
    folhas: ["rgba(255,255,255,0.75)", "rgba(150,190,220,0.4)", "rgba(200,225,245,0.55)"],
    pedra: ["#a6bccc", "#778fa4", "#52687b"], caminho: ["#33445a", "#62788f", "#8da3b9", "#a3b7ca"], trilha: "rgba(40,60,90,0.3)",
    cascalho: ["rgba(255,255,255,0.45)", "rgba(40,60,90,0.3)"], decor: "pinheiro", vinheta: "rgba(0,25,60,0.42)", luz: "rgba(220,240,255,0.14)", clima: "neve", gelo: true,
  },
  vulcao: {
    chao: ["#3d2622", "#1c1110"], manchas: ["rgba(170,70,30,0.22)", "rgba(0,0,0,0.38)"],
    folhas: ["rgba(255,120,40,0.22)", "rgba(0,0,0,0.5)", "rgba(130,64,44,0.35)"],
    pedra: ["#62504b", "#3f312e", "#261b19"], caminho: ["#150906", "#3a2018", "#5a372b", "#6c4234"], trilha: "rgba(10,4,2,0.4)",
    cascalho: ["rgba(255,150,70,0.28)", "rgba(0,0,0,0.4)"], decor: "lava", vinheta: "rgba(40,0,0,0.58)", luz: "rgba(255,120,40,0.12)", clima: "brasa", rachaduras: true, brilhoCaminho: true,
  },
  fabrica: {
    chao: ["#2d3342", "#1a1f2b"], manchas: ["rgba(120,140,180,0.12)", "rgba(0,0,0,0.3)"],
    folhas: ["rgba(160,180,220,0.12)", "rgba(0,0,0,0.3)", "rgba(60,200,255,0.14)"],
    pedra: ["#5d6879", "#404959", "#272d39"], caminho: ["#0c0f16", "#c9a227", "#394150", "#4b5668"], trilha: "rgba(80,220,255,0.28)",
    cascalho: ["rgba(80,220,255,0.28)", "rgba(0,0,0,0.38)"], decor: "antena", vinheta: "rgba(0,0,25,0.52)", luz: "rgba(120,200,255,0.1)", clima: "faisca", placas: true,
  },
  // 4.47.0: pântano (lama e esporos), cidade em ruínas (concreto e postes) e espaço (rochas roxas e estrelas)
  pantano: {
    chao: ["#2c3b25", "#141f14"], manchas: ["rgba(120,170,60,0.2)", "rgba(0,12,6,0.4)"],
    folhas: ["rgba(150,210,70,0.3)", "rgba(20,60,35,0.5)", "rgba(110,160,60,0.3)"],
    pedra: ["#5f6b55", "#3c4636", "#222a20"], caminho: ["#0f140b", "#3a3220", "#544a2c", "#665a36"], trilha: "rgba(10,18,6,0.4)",
    cascalho: ["rgba(190,230,120,0.2)", "rgba(10,16,6,0.4)"], decor: "junco", vinheta: "rgba(0,18,6,0.55)", luz: "rgba(170,255,120,0.08)", clima: "brasa", corClima: "#9dff5a",
  },
  cidade: {
    chao: ["#4a4d55", "#2a2c33"], manchas: ["rgba(190,195,210,0.12)", "rgba(0,0,0,0.32)"],
    folhas: ["rgba(200,205,220,0.12)", "rgba(0,0,0,0.3)", "rgba(240,190,60,0.1)"],
    pedra: ["#7b7f8b", "#555963", "#30333b"], caminho: ["#0e0f13", "#22242b", "#30333c", "#3d414c"], trilha: "rgba(240,200,60,0.4)",
    cascalho: ["rgba(220,224,235,0.22)", "rgba(0,0,0,0.38)"], decor: "poste", vinheta: "rgba(8,8,20,0.55)", luz: "rgba(255,210,120,0.08)", clima: "poeira", placas: true, rachaduras: true,
  },
  espaco: {
    chao: ["#2a2145", "#120d24"], manchas: ["rgba(150,110,230,0.16)", "rgba(0,0,10,0.4)"],
    folhas: ["rgba(190,160,255,0.16)", "rgba(0,0,0,0.4)", "rgba(90,220,255,0.12)"],
    pedra: ["#6b6190", "#463e66", "#2a2440"], caminho: ["#08060f", "#2d2347", "#463a6b", "#5b4d85"], trilha: "rgba(170,140,255,0.35)",
    cascalho: ["rgba(200,180,255,0.28)", "rgba(0,0,0,0.4)"], decor: "cristal", vinheta: "rgba(4,0,22,0.58)", luz: "rgba(180,140,255,0.1)", clima: "estrelas", rachaduras: true,
  },
};

// Tema visual (terreno, cores, clima) da fase atual.
function defesaTemaAtual() {
  return DEFESA_TEMAS[DEFESA_FASES[defesaJogo.fase].tema];
}

// Enfeite de canto de célula, de acordo com o ambiente
//@@ARQUIVO js/defesa/jogo/fundo-enfeites.js
/* js/defesa/jogo/fundo-enfeites.js
   DEFESA DE TORRES: enfeites do cenário (árvores, pedras, cactos, cristais...) e rochas, pintados no fundo conforme o tema.
*/

// Pinta um enfeite do cenário (árvore, pedra, cacto, cristal, etc.) conforme o tema.
function defesaPintarEnfeite(c, tema, px, py, cel, rnd) {
  const r = cel * (0.13 + rnd() * 0.07);

  if (tema.decor === "arvore") {
    if (rnd() > 0.45) {
      defesaSombraSuave(c, px + r * 0.5, py + r * 0.7, r * 1.6, 0.45);

      const copa = c.createRadialGradient(px - r * 0.3, py - r * 0.4, r * 0.1, px, py, r);

      copa.addColorStop(0, "#5fae5a");
      copa.addColorStop(0.6, "#2c7a3d");
      copa.addColorStop(1, "#154a26");
      c.fillStyle = copa;
      c.beginPath();
      c.arc(px, py, r, 0, Math.PI * 2);
      c.fill();
    } else {
      defesaPintarRocha(c, px, py, cel * 0.07, "#c2c7c9", "#5d6366");
    }
  } else if (tema.decor === "cacto") {
    if (rnd() > 0.4) {
      defesaSombraSuave(c, px + 3, py + 4, cel * 0.12, 0.4);
      defesaLinha(c, px, py - cel * 0.12, px, py + cel * 0.1, cel * 0.07, "#3f8a45");
      defesaLinha(c, px, py - cel * 0.02, px + cel * 0.07, py - cel * 0.06, cel * 0.04, "#3f8a45");
      defesaCirculo(c, px, py - cel * 0.13, cel * 0.04, "#e86a8a");
    } else {
      defesaPintarRocha(c, px, py, cel * 0.08, "#d9c09a", "#7e6244");
    }
  } else if (tema.decor === "pinheiro") {
    if (rnd() > 0.4) {
      defesaSombraSuave(c, px + 3, py + 4, cel * 0.14, 0.35);

      for (let k = 0; k < 3; k += 1) {
        const w = cel * (0.13 - k * 0.025);
        const y = py + cel * 0.05 - k * cel * 0.07;

        c.fillStyle = k === 2 ? "#e9f3fa" : "#245a43";
        c.beginPath();
        c.moveTo(px, y - cel * 0.1);
        c.lineTo(px + w, y + cel * 0.04);
        c.lineTo(px - w, y + cel * 0.04);
        c.closePath();
        c.fill();
      }
    } else {
      defesaPintarRocha(c, px, py, cel * 0.07, "#eef5fa", "#7f95a8");
    }
  } else if (tema.decor === "lava") {
    defesaPintarRocha(c, px, py, cel * (0.06 + rnd() * 0.04), "#6d5750", "#1d1411");
    defesaBrilho(c, px, py, cel * 0.16, "#ff6a1e", 0.35);
  } else if (tema.decor === "junco") {
    // pântano: tufo de juncos com uma bolha brilhante
    c.strokeStyle = "#5c7a34";
    c.lineWidth = Math.max(1.5, cel * 0.02);

    for (let k = -1; k <= 1; k += 1) {
      c.beginPath();
      c.moveTo(px + k * r * 0.4, py + r * 0.4);
      c.lineTo(px + k * r * 0.7, py - r * (0.7 + rnd() * 0.5));
      c.stroke();
    }

    defesaBrilho(c, px + r * 0.5, py + r * 0.3, r * 0.5, "#9dff5a", 0.3);
  } else if (tema.decor === "poste") {
    // cidade: base de concreto e poste com luz âmbar
    defesaPintarRocha(c, px, py, cel * 0.06, "#8a8e99", "#2b2e36");
    c.fillStyle = "#1a1c22";
    c.fillRect(px - 1, py - cel * 0.16, 2, cel * 0.16);
    defesaBrilho(c, px, py - cel * 0.17, cel * 0.12, "#ffc24a", 0.55);
  } else if (tema.decor === "cristal") {
    // espaço: cristal roxo que brilha
    defesaSombraSuave(c, px + 2, py + 3, r * 1.6, 0.4);
    c.fillStyle = rnd() > 0.5 ? "#a77bff" : "#5fd9ff";
    c.beginPath();
    c.moveTo(px, py - r * 1.3);
    c.lineTo(px + r * 0.5, py);
    c.lineTo(px, py + r * 0.4);
    c.lineTo(px - r * 0.5, py);
    c.closePath();
    c.fill();
    defesaBrilho(c, px, py - r * 0.4, r * 1.2, "#b89bff", 0.3);
  } else {
    // antena / luminária da fábrica
    defesaCirculo(c, px, py, cel * 0.06, "#4d596d", "#10141c", 1);
    defesaBrilho(c, px, py, cel * 0.14, rnd() > 0.5 ? "#38d9ff" : "#ff3fa4", 0.5);
    defesaCirculo(c, px, py, cel * 0.025, "#ffffff");
  }
}

// Pinta uma rocha com luz e sombra.
function defesaPintarRocha(c, px, py, r, luz, sombra) {
  defesaSombraSuave(c, px + 2, py + 3, r * 2, 0.4);

  const rocha = c.createRadialGradient(px - r * 0.3, py - r * 0.3, 1, px, py, r);

  rocha.addColorStop(0, luz);
  rocha.addColorStop(1, sombra);
  c.fillStyle = rocha;
  c.beginPath();
  c.arc(px, py, r, 0, Math.PI * 2);
  c.fill();
}
//@@ARQUIVO js/defesa/jogo/fundo-terreno.js
/* js/defesa/jogo/fundo-terreno.js
   DEFESA DE TORRES: pintura do fundo, parte 1: cor base, manchas e terrenos especiais do tema. As partes calculam variáveis que as
   seguintes usam pelo objeto P; defesaPintarFundo (fundo.js) chama todas na ordem.
*/

// Cor base do terreno em degradê (e as medidas e o sorteio fixo usados pelas outras partes).
function defesaFundoBase(c, cel, j, P) {
  const tema = defesaTemaAtual();
  const W = cel * j.colunas;
  const H = cel * j.linhas;
  let semente = 1234567 + j.fase * 7919;
  const rnd = () => {
    semente = (semente + 0x6d2b79f5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);

    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const base = c.createLinearGradient(0, 0, W, H);

  base.addColorStop(0, tema.chao[0]);
  base.addColorStop(1, tema.chao[1]);
  c.fillStyle = base;
  c.fillRect(0, 0, W, H);

  Object.assign(P, { tema, W, H, rnd });
}

// Manchas grandes, claras e escuras, que quebram a cor lisa.
function defesaFundoManchas(c, cel, j, P) {
  const { tema, W, H, rnd } = P;

  // manchas grandes claras e escuras
  for (let i = 0; i < 40; i += 1) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = cel * (0.8 + rnd() * 1.6);
    const gg = c.createRadialGradient(x, y, 0, x, y, r);

    gg.addColorStop(0, rnd() > 0.5 ? tema.manchas[0] : tema.manchas[1]);
    gg.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = gg;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

// Terrenos especiais do tema: dunas de areia, placas de gelo, chapas metálicas e rachaduras de lava brilhando.
function defesaFundoTerrenos(c, cel, j, P) {
  const { tema, W, H, rnd } = P;

  // dunas de areia em ondas suaves
  if (tema.dunas) {
    for (let i = 0; i < 9; i += 1) {
      const y = rnd() * H;

      c.strokeStyle = i % 2 ? "rgba(255,240,190,0.22)" : "rgba(120,70,20,0.16)";
      c.lineWidth = cel * 0.12;
      c.beginPath();
      c.moveTo(0, y);

      for (let x = 0; x <= W; x += cel * 0.5) c.lineTo(x, y + Math.sin(x / (cel * 1.4) + i) * cel * 0.25);

      c.stroke();
    }
  }

  // placas de gelo
  if (tema.gelo) {
    for (let i = 0; i < 12; i += 1) {
      const x = rnd() * W;
      const y = rnd() * H;
      const g = c.createRadialGradient(x, y, 0, x, y, cel * 0.8);

      g.addColorStop(0, "rgba(150,210,255,0.35)");
      g.addColorStop(1, "rgba(150,210,255,0)");
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(x, y, cel * 0.8, cel * 0.4, rnd() * 3, 0, Math.PI * 2);
      c.fill();
    }
  }

  // piso de chapas metálicas
  if (tema.placas) {
    c.strokeStyle = "rgba(0,0,0,0.35)";
    c.lineWidth = 1;

    for (let x = 0; x <= W; x += cel / 2) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, H);
      c.stroke();
    }

    for (let y = 0; y <= H; y += cel / 2) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(W, y);
      c.stroke();
    }

    c.strokeStyle = "rgba(160,190,230,0.08)";

    for (let x = 1; x <= W; x += cel / 2) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, H);
      c.stroke();
    }

    for (let i = 0; i < 160; i += 1) defesaCirculo(c, Math.round(rnd() * (W / (cel / 2))) * (cel / 2) + 3, Math.round(rnd() * (H / (cel / 2))) * (cel / 2) + 3, 1.2, "rgba(190,205,230,0.25)");
  }

  // rachaduras de lava brilhando
  if (tema.rachaduras) {
    for (let i = 0; i < 26; i += 1) {
      let x = rnd() * W;
      let y = rnd() * H;

      c.strokeStyle = "rgba(255,110,30,0.55)";
      c.lineWidth = 1.5 + rnd() * 1.5;
      c.lineJoin = "round";
      c.beginPath();
      c.moveTo(x, y);

      for (let k = 0; k < 5; k += 1) {
        x += (rnd() - 0.5) * cel * 0.7;
        y += (rnd() - 0.3) * cel * 0.6;
        c.lineTo(x, y);
      }

      c.stroke();
      c.strokeStyle = "rgba(255,230,120,0.5)";
      c.lineWidth = 0.7;
      c.stroke();
    }
  }
}
//@@ARQUIVO js/defesa/jogo/fundo-construcao.js
/* js/defesa/jogo/fundo-construcao.js
   DEFESA DE TORRES: pintura do fundo, parte 2: detalhes do chão, bases de construção, caminho dos robôs, enfeites e iluminação.
   Lê as variáveis calculadas em fundo-terreno.js pelo objeto P.
*/

// Detalhes do chão (folhas, grãos) e as bases de construção em relevo onde as torres são colocadas.
function defesaFundoDetalhes(c, cel, j, P) {
  const { tema, W, H, rnd } = P;

  // detalhes do chão
  const folhas = Math.round((W * H) / 70);

  for (let i = 0; i < folhas; i += 1) {
    const x = rnd() * W;
    const y = rnd() * H;
    const tom = rnd();

    c.strokeStyle = tom < 0.4 ? tema.folhas[0] : tom < 0.8 ? tema.folhas[1] : tema.folhas[2];
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (rnd() - 0.5) * 3, y - 2 - rnd() * 4);
    c.stroke();
  }

  // bases de construção: plataformas em relevo
  for (let y = 0; y < j.linhas; y += 1) {
    for (let x = 0; x < j.colunas; x += 1) {
      if (j.celulasCaminho.has(`${x},${y}`)) continue;

      const cx = (x + 0.5) * cel;
      const cy = (y + 0.5) * cel;
      const r = cel * 0.43;
      const sombra = c.createRadialGradient(cx + 2, cy + 3, r * 0.6, cx + 2, cy + 3, r * 1.15);

      sombra.addColorStop(0, "rgba(0,0,0,0.4)");
      sombra.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = sombra;
      c.beginPath();
      c.arc(cx + 2, cy + 3, r * 1.15, 0, Math.PI * 2);
      c.fill();

      const pedra = c.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);

      pedra.addColorStop(0, tema.pedra[0]);
      pedra.addColorStop(0.7, tema.pedra[1]);
      pedra.addColorStop(1, tema.pedra[2]);
      c.fillStyle = pedra;
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "rgba(255,255,255,0.18)";
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(cx, cy, r - 1, Math.PI * 0.95, Math.PI * 1.7);
      c.stroke();
      c.strokeStyle = "rgba(0,0,0,0.4)";
      c.beginPath();
      c.arc(cx, cy, r - 1, Math.PI * -0.05, Math.PI * 0.7);
      c.stroke();

      for (let k = 0; k < 6; k += 1) {
        const a = rnd() * Math.PI * 2;
        const d = rnd() * r * 0.8;

        c.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.18)";
        c.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.5, 1.5);
      }
    }
  }
}

// O caminho dos robôs: borda, brilho, trilhas, cascalho e marcas nas curvas.
function defesaFundoCaminho(c, cel, j, P) {
  const { tema, rnd } = P;

  // caminho
  const { segs } = j.caminho;
  const traco = (largura, cor) => {
    c.strokeStyle = cor;
    c.lineWidth = largura;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.beginPath();

    segs.forEach((sg, i) => {
      if (i === 0) c.moveTo(sg.x0 * cel, sg.y0 * cel);

      c.lineTo(sg.x1 * cel, sg.y1 * cel);
    });

    c.stroke();
  };

  if (tema.brilhoCaminho) traco(cel * 1.35, "rgba(255,90,20,0.2)");

  traco(cel * 1.12, "rgba(0,0,0,0.3)");
  traco(cel * 1.02, tema.caminho[0]);
  traco(cel * 0.94, tema.caminho[1]);
  traco(cel * 0.78, tema.caminho[2]);
  traco(cel * 0.5, tema.caminho[3]);

  // trilhas e cascalho
  for (const desvio of [-0.2, 0.2]) {
    c.strokeStyle = tema.trilha;
    c.lineWidth = Math.max(1.5, cel * 0.07);
    c.beginPath();

    segs.forEach((sg, i) => {
      const nx = -Math.sin(sg.ang) * desvio * cel;
      const ny = Math.cos(sg.ang) * desvio * cel;

      if (i === 0) c.moveTo(sg.x0 * cel + nx, sg.y0 * cel + ny);

      c.lineTo(sg.x1 * cel + nx, sg.y1 * cel + ny);
    });

    c.stroke();
  }

  for (const sg of segs) {
    const n = Math.round(sg.comp * cel * 0.9);

    for (let i = 0; i < n; i += 1) {
      const f = rnd();
      const off = (rnd() - 0.5) * cel * 0.9;
      const px = (sg.x0 + (sg.x1 - sg.x0) * f) * cel - Math.sin(sg.ang) * off;
      const py = (sg.y0 + (sg.y1 - sg.y0) * f) * cel + Math.cos(sg.ang) * off;

      c.fillStyle = rnd() > 0.5 ? tema.cascalho[0] : tema.cascalho[1];
      c.fillRect(px, py, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
    }
  }
}

// Enfeites nos cantos que não encostam no caminho.
function defesaFundoEnfeites(c, cel, j, P) {
  const { tema, rnd } = P;

  // enfeites nos cantos que não encostam no caminho
  for (let y = 1; y < j.linhas; y += 1) {
    for (let x = 1; x < j.colunas; x += 1) {
      const ocupado = [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]].some(([a, b]) => j.celulasCaminho.has(`${a},${b}`));

      if (ocupado || rnd() > 0.35) continue;

      defesaPintarEnfeite(c, tema, x * cel, y * cel, cel, rnd);
    }
  }
}

// Vinheta nas bordas e luz do ambiente por cima de tudo.
function defesaFundoLuz(c, cel, j, P) {
  const { tema, W, H } = P;

  // vinheta e luz do ambiente
  const vinheta = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);

  vinheta.addColorStop(0, "rgba(0,0,0,0)");
  vinheta.addColorStop(1, tema.vinheta);
  c.fillStyle = vinheta;
  c.fillRect(0, 0, W, H);

  const luz = c.createLinearGradient(0, 0, W, H);

  luz.addColorStop(0, tema.luz);
  luz.addColorStop(0.5, "rgba(255,255,255,0)");
  luz.addColorStop(1, "rgba(0,0,30,0.12)");
  c.fillStyle = luz;
  c.fillRect(0, 0, W, H);
}
//@@ARQUIVO js/defesa/jogo/fundo.js
/* js/defesa/jogo/fundo.js
   DEFESA DE TORRES: o fundo completo da fase e o clima animado. defesaPintarFundo junta as partes de fundo-terreno.js e fundo-construcao.js;
   o resultado é guardado numa tela fora da vista e só refeito quando a fase ou o tamanho mudam.
*/

// Fundo realista, de acordo com o ambiente da fase. Pintado uma vez e guardado.
function defesaPintarFundo(c, cel, j) {
  const P = {};

  defesaFundoBase(c, cel, j, P);
  defesaFundoManchas(c, cel, j, P);
  defesaFundoTerrenos(c, cel, j, P);
  defesaFundoDetalhes(c, cel, j, P);
  defesaFundoCaminho(c, cel, j, P);
  defesaFundoEnfeites(c, cel, j, P);
  defesaFundoLuz(c, cel, j, P);
}

// Clima animado do ambiente (neve, poeira, brasas, faíscas), calculado só pelo relógio
function defesaDesenharClima(ctx) {
  const j = defesaJogo;
  const clima = defesaTemaAtual().clima;

  if (clima === "nada") return;

  const { cel, ox, oy } = j.tam;
  const W = cel * j.colunas;
  const H = cel * j.linhas * DEFESA_VISTA.inclinacao;
  const t = j.relogioVisual || 0;
  const frac = (v) => v - Math.floor(v);

  for (let i = 0; i < 70; i += 1) {
    const a = frac(Math.sin(i * 12.9898) * 43758.5453);
    const b = frac(Math.sin(i * 78.233) * 12345.6789);
    const z = frac(Math.sin(i * 39.346) * 9876.5432);

    if (clima === "neve") {
      const x = frac(a + Math.sin(t * 0.7 + i) * 0.02) * W;
      const y = frac(b + (t * (0.05 + z * 0.06))) * H;

      ctx.fillStyle = `rgba(255,255,255,${0.45 + z * 0.4})`;
      ctx.beginPath();
      ctx.arc(ox + x, oy + y, 1 + z * 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (clima === "brasa") {
      const x = frac(a + Math.sin(t * 0.9 + i) * 0.03) * W;
      const y = (1 - frac(b + t * (0.05 + z * 0.07))) * H;

      defesaBrilho(ctx, ox + x, oy + y, 3 + z * 4, defesaTemaAtual().corClima || "#ff8a2a", 0.7 * (0.4 + z * 0.6));
    } else if (clima === "poeira") {
      const x = frac(a + t * (0.03 + z * 0.04)) * W;
      const y = frac(b + Math.sin(t * 0.5 + i) * 0.03) * H;

      ctx.fillStyle = `rgba(255,225,170,${0.12 + z * 0.14})`;
      ctx.beginPath();
      ctx.arc(ox + x, oy + y, 1 + z * 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (clima === "estrelas") {
      const piscar = 0.4 + 0.6 * Math.sin(t * (1 + z * 2.5) + i);

      ctx.fillStyle = `rgba(235,235,255,${Math.max(0, 0.65 * piscar)})`;
      ctx.beginPath();
      ctx.arc(ox + a * W, oy + b * H, 0.8 + z * 1.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (i < 30) {
      const piscar = 0.5 + 0.5 * Math.sin(t * (1.5 + z * 3) + i);

      defesaBrilho(ctx, ox + a * W, oy + b * H, 4 + z * 3, z > 0.5 ? "#38d9ff" : "#ff3fa4", 0.5 * piscar);
    }
  }
}

let defesaFundoCache = { chave: "", tela: null };

// Devolve o fundo já pintado (guardado numa tela fora da vista e refeito quando a fase ou o tamanho mudam).
function defesaFundo() {
  const j = defesaJogo;
  const { cel, dpr } = j.tam;
  const chave = `${cel}|${j.colunas}|${j.linhas}|${dpr}|${j.fase}`;

  if (defesaFundoCache.chave === chave) return defesaFundoCache.tela;

  let tela = null;

  try {
    tela = document.createElement("canvas");
    tela.width = Math.round(cel * j.colunas * dpr);
    tela.height = Math.round(cel * j.linhas * dpr);

    const c = tela.getContext("2d");

    if (!c) {
      tela = null;
    } else {
      c.scale(dpr, dpr);
      defesaPintarFundo(c, cel, j);
    }
  } catch (erro) {
    tela = null;
  }

  defesaFundoCache = { chave, tela };

  return tela;
}

// Rotação atual do desenho (para a luz vir sempre do canto superior esquerdo, mesmo em peças giradas)
//@@ARQUIVO js/defesa/jogo/desenho-base.js
/* js/defesa/jogo/desenho-base.js
   DEFESA DE TORRES: funções de desenho que as torres e os robôs usam: misturar cores, esferas com luz, círculos com volume, brilhos,
   olhos, sombra e tubos metálicos. A luz vem sempre do canto superior esquerdo.
*/

let defesaRotacao = 0;

// Mistura uma cor "#rrggbb" com outra na proporção f (0 a 1).
function defesaMisturar(hex, alvo, f) {
  const lerHex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const c = lerHex(hex);
  const d = lerHex(alvo);
  const m = c.map((v, i) => Math.round(v + (d[i] - v) * f));

  return `rgb(${m[0]},${m[1]},${m[2]})`;
}

// Converte "#rrggbb" e uma opacidade em texto "rgba(...)".
function defesaRgba(hex, alfa) {
  return `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${alfa})`;
}

// Esfera metálica: brilho no canto da luz e sombra do lado oposto
function defesaGradienteEsfera(ctx, x, y, r, cor) {
  const c = Math.cos(defesaRotacao);
  const sn = Math.sin(defesaRotacao);
  const ox = -0.35 * r;
  const oy = -0.4 * r;
  const lx = ox * c + oy * sn;
  const ly = -ox * sn + oy * c;
  const g = ctx.createRadialGradient(x + lx, y + ly, r * 0.08, x, y, r);

  g.addColorStop(0, defesaMisturar(cor, "#ffffff", 0.5));
  g.addColorStop(0.5, cor);
  g.addColorStop(1, defesaMisturar(cor, "#000000", 0.5));

  return g;
}

// Círculo com volume (e contorno opcional): é a peça básica dos desenhos de torres e robôs.
function defesaCirculo(ctx, x, y, r, cor, contorno = null, largura = 1) {
  const raio = Math.max(0.1, r);
  const sombreavel = raio > 2.5 && typeof cor === "string" && /^#[0-9a-f]{6}$/i.test(cor);

  ctx.fillStyle = sombreavel ? defesaGradienteEsfera(ctx, x, y, raio, cor) : cor;
  ctx.beginPath();
  ctx.arc(x, y, raio, 0, Math.PI * 2);
  ctx.fill();

  if (contorno) {
    ctx.strokeStyle = contorno;
    ctx.lineWidth = largura;
    ctx.stroke();
  }
}

// Brilho suave aditivo (olhos, tiros, clarões)
function defesaBrilho(ctx, x, y, r, hex, alfa = 0.8) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);

  g.addColorStop(0, defesaRgba(hex, alfa));
  g.addColorStop(1, defesaRgba(hex, 0));

  const antes = ctx.globalCompositeOperation;

  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = antes || "source-over";
}

// Olho brilhante dos robôs, com halo.
function defesaOlho(ctx, x, y, r, cor) {
  const hex = /^#[0-9a-f]{6}$/i.test(cor) ? cor : "#ff2e63";

  defesaBrilho(ctx, x, y, r * 3, hex, 0.55);
  defesaCirculo(ctx, x, y, r, cor);
  defesaCirculo(ctx, x - r * 0.3, y - r * 0.3, r * 0.3, "#ffffff");
}

// Sombra redonda macia no chão.
function defesaSombraSuave(ctx, x, y, r, alfa) {
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);

  g.addColorStop(0, `rgba(0,0,0,${alfa})`);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// Tubo metálico: contorno escuro, cor e um fio de luz por cima
function defesaLinha(ctx, x0, y0, x1, y1, largura, cor) {
  ctx.lineCap = "round";

  if (largura >= 3 && typeof cor === "string" && /^#[0-9a-f]{6}$/i.test(cor)) {
    ctx.strokeStyle = "rgba(5,8,16,0.85)";
    ctx.lineWidth = largura + 2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = cor;
    ctx.lineWidth = largura;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = defesaMisturar(cor, "#ffffff", 0.55);
    ctx.lineWidth = Math.max(1, largura * 0.22);
    ctx.beginPath();
    ctx.moveTo(x0, y0 - largura * 0.22);
    ctx.lineTo(x1, y1 - largura * 0.22);
    ctx.stroke();
  } else {
    ctx.strokeStyle = cor;
    ctx.lineWidth = largura;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  ctx.lineCap = "butt";
}
//@@ARQUIVO js/defesa/jogo/hud.js
/* js/defesa/jogo/hud.js
   DEFESA DE TORRES: o painel em HTML por cima do jogo: textos de dinheiro, vida e onda, a caixa da torre selecionada e a loja de torres.
*/

// ----- HUD em HTML -----

// Troca o texto de um elemento do HUD só quando mudou (evita trabalho à toa a cada quadro).
function defesaDefinirTexto(id, texto) {
  const cache = defesaJogo.cacheHud;

  if (cache[id] === texto) return;

  cache[id] = texto;

  const el = document.getElementById(id);

  if (el) el.textContent = texto;
}

// Nome traduzido de um tipo de torre.
function defesaNomeDaTorre(tipo) {
  const nomes = {
    atiradora: traduzir("defesa.torreAtiradora"),
    metralhadora: traduzir("defesa.torreMetralhadora"),
    canhao: traduzir("defesa.torreCanhao"),
    gelo: traduzir("defesa.torreGelo"),
    sniper: traduzir("defesa.torreSniper"),
    laser: traduzir("defesa.torreLaser"),
    tesla: traduzir("defesa.torreTesla"),
    chama: traduzir("defesa.torreChama"),
    apoio: traduzir("defesa.torreApoio"),
  };

  return nomes[tipo] || tipo;
}

// Atualiza o painel superior (dinheiro, vida, onda) e os botões.
function defesaAtualizarHud() {
  const j = defesaJogo;

  defesaDefinirTexto("defesaEnergia", String(j.energia));
  defesaDefinirTexto("defesaSucata", String(Math.floor(j.sucata)));
  defesaDefinirTexto("defesaOnda", `${j.onda}/${j.objetivo}`);
  defesaDefinirTexto("defesaVelBtn", `x${j.velocidade}`);
  defesaDefinirTexto(
    "defesaOndaBtn",
    j.auto ? traduzir("defesa.auto", { n: j.onda }) : j.ondaAtiva ? traduzir("defesa.emAndamento") : traduzir("defesa.iniciarOnda", { n: j.onda + 1 }),
  );

  const ondaBtn = document.getElementById("defesaOndaBtn");

  if (ondaBtn) {
    ondaBtn.classList.toggle("em-curso", j.ondaAtiva && !j.auto);
    ondaBtn.classList.toggle("auto", j.auto);
  }

  document.querySelectorAll("[data-torre]").forEach((botao) => {
    const tipo = botao.getAttribute("data-torre");
    const dados = DEFESA_TORRES[tipo];

    if (!dados) return;

    botao.classList.toggle("selecionada", j.compra === tipo);
    botao.classList.toggle("sem-sucata", j.sucata < dados.custo);
  });

  const aviso = document.getElementById("defesaAviso");

  if (aviso) {
    aviso.classList.toggle("hidden", !(j.avisoTempo > 0 && j.aviso));
    defesaDefinirTexto("defesaAviso", j.aviso);
  }

  defesaAtualizarSelecao();
}

// Atualiza a caixa da torre selecionada: dados, melhorias, foco e venda.
function defesaAtualizarSelecao() {
  const j = defesaJogo;
  const caixa = document.getElementById("defesaSelecao");
  const t = j.selecionada;

  if (!caixa) return;

  caixa.classList.toggle("hidden", !t);

  if (!t) return;

  // A barra flutua sobre o mapa, no lado oposto ao da torre (para nunca escondê-la)
  caixa.classList.toggle("em-cima", t.y >= j.linhas / 2);

  defesaDefinirTexto("defesaSelNome", `${defesaNomeDaTorre(t.tipo)} · ${traduzir("defesa.nivel", { n: t.nivel })}`);

  const custo = defesaCustoDeMelhoria(t.tipo, t.nivel);
  const melhorar = document.getElementById("defesaMelhorarBtn");
  const escolhendo = t.nivel === DEFESA_NIVEL_MAX - 1;   // nível 2: a melhoria é escolher o ramo

  defesaDefinirTexto("defesaMelhorarBtn", t.nivel >= DEFESA_NIVEL_MAX ? traduzir("defesa.nivelMax") : traduzir("defesa.melhorar", { custo }));

  if (melhorar) {
    melhorar.classList.toggle("hidden", escolhendo);
    melhorar.disabled = t.nivel >= DEFESA_NIVEL_MAX;
    melhorar.classList.toggle("sem-sucata", t.nivel < DEFESA_NIVEL_MAX && j.sucata < custo);
  }

  for (const ramo of ["a", "b"]) {
    const botao = document.getElementById(ramo === "a" ? "defesaRamoABtn" : "defesaRamoBBtn");

    if (!botao) continue;

    botao.classList.toggle("hidden", !escolhendo);
    botao.classList.toggle("sem-sucata", escolhendo && j.sucata < custo);

    if (escolhendo) defesaDefinirTexto(botao.id, traduzir("defesa.ramoBtn", { letra: ramo.toUpperCase(), nome: defesaTextoRamo(t.tipo, ramo).nome, custo }));
  }

  defesaDefinirTexto("defesaSelStats", `${defesaEstatisticas(t)}  ${traduzir("defesa.statsIntegridade", { v: Math.ceil(t.vida), m: t.vidaMax })}`);
  defesaDefinirTexto("defesaSelHab", defesaDescricaoDaTorre(t));

  const foco = document.getElementById("defesaFocoBtn");

  defesaDefinirTexto("defesaFocoBtn", !t.focoComprado ? traduzir("defesa.foco", { custo: DEFESA.focoCusto }) : t.foco ? traduzir("defesa.focoLigado") : traduzir("defesa.focoDesligado"));

  if (foco) {
    foco.classList.toggle("ativo", Boolean(t.foco));
    foco.classList.toggle("sem-sucata", !t.focoComprado && j.sucata < DEFESA.focoCusto);
  }

  defesaDefinirTexto("defesaVenderBtn", traduzir("defesa.vender", { valor: Math.floor(t.investido * DEFESA.venda) }));
}

// Monta os botões de compra de torres com nome, preço e ícone.
function defesaPreencherLoja() {
  document.querySelectorAll("[data-torre]").forEach((botao) => {
    const dados = DEFESA_TORRES[botao.getAttribute("data-torre")];
    const achar = (seletor) => (typeof botao.querySelector === "function" ? botao.querySelector(seletor) : null);
    const custo = achar(".defesa-custo");
    const pip = achar(".defesa-pip");

    if (!dados) return;

    if (custo) custo.textContent = String(dados.custo);
    if (pip && pip.style) pip.style.background = dados.cor;
  });
}
//@@ARQUIVO js/defesa/jogo/paineis.js
/* js/defesa/jogo/paineis.js
   DEFESA DE TORRES: telas de início, pausa, fim e escolha de fase; começar, pausar e retomar.
*/

// ----- Painéis -----

// Mostra o painel de início, pausa, fim ou escolha de fase (ou nenhum).
function defesaMostrarPainel(modo) {
  const j = defesaJogo;
  const painel = document.getElementById("defesaPainel");
  const mostrar = (id, sim) => document.getElementById(id)?.classList.toggle("hidden", !sim);

  if (!painel) return;

  painel.classList.toggle("hidden", modo === "nenhum");

  const titulo = document.getElementById("defesaTitulo");
  const subtitulo = document.getElementById("defesaSubtitulo");
  const resultado = document.getElementById("defesaResultado");

  if (titulo) {
    titulo.textContent = modo === "fim" ? (j.vitoria ? traduzir("defesa.venceu") : traduzir("defesa.fim")) : modo === "pausa" ? traduzir("defesa.pausado") : traduzir("defesa.titulo");
  }
  if (subtitulo) subtitulo.classList.toggle("hidden", modo !== "inicio");

  if (resultado) {
    const mostrarResultado = modo === "fim" || modo === "inicio";
    const alcancada = Math.max(0, j.onda - 1);
    let texto = "";

    if (modo === "fim") {
      texto = j.vitoria ? traduzir("defesa.resultadoVenceu", { n: j.onda, abates: j.abates }) : traduzir("defesa.resultado", { onda: alcancada, abates: j.abates });
      texto += `\n${traduzir("defesa.recorde", { n: j.recorde })}`;
      if (j.novoRecorde) texto += `\n${traduzir("defesa.novoRecorde")}`;
      if (j.faseNova) texto += `\n${traduzir("defesa.faseLiberada")}`;
    } else if (j.recorde > 0) {
      texto = traduzir("defesa.recorde", { n: j.recorde });
    }

    resultado.textContent = texto;
    resultado.classList.toggle("hidden", !mostrarResultado || !texto);
  }

  const controles = document.getElementById("defesaControles");

  if (controles) {
    controles.textContent = `${defesaEhToque() ? traduzir("defesa.controlesToque") : traduzir("defesa.controlesTeclado")} ${traduzir("defesa.dicaAuto")}`;
    controles.classList.toggle("hidden", modo !== "inicio");
  }

  const objetivo = document.getElementById("defesaObjetivo");

  if (objetivo) {
    objetivo.textContent = traduzir("defesa.objetivo", { n: DEFESA_FASES[j.faseEscolhida].objetivo });
    objetivo.classList.toggle("hidden", modo !== "inicio");
  }

  mostrar("defesaFases", modo === "inicio" || modo === "fim");
  defesaAtualizarFases();
  mostrar("defesaProximaBtn", modo === "fim" && j.vitoria && j.fase < DEFESA_FASES.length - 1);
  mostrar("defesaComecarBtn", modo === "inicio");
  mostrar("defesaRetomarBtn", modo === "pausa");
  mostrar("defesaNovaBtn", modo === "pausa" || modo === "fim");
  mostrar("defesaSairBtn", true);
}

// Nome traduzido da fase de índice i.
function defesaNomeDaFase(i) {
  return [
    traduzir("defesa.faseCampo"),
    traduzir("defesa.faseDeserto"),
    traduzir("defesa.faseNeve"),
    traduzir("defesa.faseVulcao"),
    traduzir("defesa.faseFabrica"),
  ][i];
}

// Atualiza a lista de fases: quais estão liberadas e o recorde de cada uma.
function defesaAtualizarFases() {
  const j = defesaJogo;

  document.querySelectorAll("[data-fase]").forEach((botao) => {
    const i = Number(botao.getAttribute("data-fase"));
    const bloqueada = i > j.liberadas;

    botao.disabled = bloqueada;
    botao.classList.toggle("bloqueada", bloqueada);
    botao.classList.toggle("escolhida", i === j.faseEscolhida);

    const num = typeof botao.querySelector === "function" ? botao.querySelector(".defesa-fase-num") : null;

    if (num) num.textContent = String(i + 1);
  });
}

// Escolher fase: só as liberadas; no início mostra o ambiente escolhido atrás do painel
function defesaEscolherFase(i) {
  const j = defesaJogo;

  if (!(i >= 0 && i <= j.liberadas) || i >= DEFESA_FASES.length) return false;
  if (j.estado !== "inicio" && j.estado !== "fim") return false;

  j.faseEscolhida = i;

  if (j.estado === "inicio") {
    defesaNovaPartida(i);
    defesaAjustarTamanho();
    defesaDesenhar();
    defesaMostrarPainel("inicio");
  } else {
    defesaAtualizarFases();
  }

  defesaSom("escolher");

  return true;
}

// Começa uma partida nova a partir do painel de início.
function defesaComecar() {
  const j = defesaJogo;

  defesaNovaPartida();
  defesaAjustarTamanho();
  j.estado = "jogando";
  defesaMostrarPainel("nenhum");
  defesaAtualizarHud();
  defesaIniciarLaco();

  try {
    if (typeof liberarAudioSintetizado === "function") liberarAudioSintetizado();
  } catch (erro) {
    // sem áudio
  }

  defesaSom("comecar");
}

// Pausa a partida e mostra o painel de pausa.
function defesaPausar() {
  if (defesaJogo.estado !== "jogando") return;

  defesaJogo.estado = "pausado";
  defesaMostrarPainel("pausa");
}

// Volta da pausa.
function defesaRetomar() {
  if (defesaJogo.estado !== "pausado") return;

  defesaJogo.estado = "jogando";
  defesaJogo.ultimoTempo = 0;
  defesaMostrarPainel("nenhum");
}
//@@ARQUIVO js/defesa/jogo/laco.js
/* js/defesa/jogo/laco.js
   DEFESA DE TORRES: o laço de animação: um quadro por vez, na velocidade escolhida.
*/

// ----- Laço -----

// Um quadro do laço de animação: avança a simulação (na velocidade escolhida) e desenha.
function defesaQuadro(agora) {
  const j = defesaJogo;

  j.quadroPedido = 0;

  if (!defesaTelaAberta() || j.estado === "parado") return;

  const real = j.ultimoTempo ? Math.min(0.1, (agora - j.ultimoTempo) / 1000) : 0;

  j.ultimoTempo = agora;
  j.relogioVisual = (j.relogioVisual || 0) + real;

  if (j.estado === "jogando") {
    const total = real * j.velocidade;
    const passos = Math.max(1, Math.ceil(total / 0.04));

    for (let i = 0; i < passos && j.estado === "jogando"; i += 1) defesaPasso(total / passos);
  }

  if (j.avisoTempo > 0) j.avisoTempo -= real;

  defesaDesenhar();
  defesaAtualizarHud();
  defesaIniciarLaco();
}

// Liga o laço de animação (requestAnimationFrame).
function defesaIniciarLaco() {
  if (defesaJogo.quadroPedido || typeof requestAnimationFrame !== "function") return;

  defesaJogo.quadroPedido = requestAnimationFrame(defesaQuadro);
}
//@@ARQUIVO js/defesa/jogo/controles.js
/* js/defesa/jogo/controles.js
   DEFESA DE TORRES: ações do jogador por toque ou mouse: tocar numa célula, escolher torre, melhorar, modo automático, botão da onda
   (com arrasto para ligar o automático) e velocidade do jogo.
*/

// Toque ou clique numa célula do mapa: seleciona torre, ou compra a torre escolhida.
function defesaToqueNaCelula(col, linha) {
  const j = defesaJogo;

  if (j.estado !== "jogando") return;

  const torre = defesaTorreEm(col, linha);

  if (torre) {
    j.selecionada = j.selecionada === torre ? null : torre;
    j.compra = null;
    return;
  }

  if (j.compra) {
    defesaColocar(col, linha, j.compra);
    return;
  }

  j.selecionada = null;
}

// Escolhe o tipo de torre a construir (ou desmarca ao tocar de novo).
function defesaEscolherTorre(tipo) {
  const j = defesaJogo;

  if (j.estado !== "jogando" || !DEFESA_TORRES[tipo]) return;

  j.compra = j.compra === tipo ? null : tipo;
  j.selecionada = null;
  defesaSom("escolher");
}

// Teclado: U melhora; no nível 2 é preciso escolher o ramo com J (A) ou K (B)
function defesaMelhorarPorTecla(torre, ramo, simples) {
  if (!torre) return;

  const escolhendo = torre.nivel === DEFESA_NIVEL_MAX - 1;

  if (simples && escolhendo) {
    defesaAvisar(traduzir("defesa.escolhaRamo"));
    defesaSom("semSucata");

    return;
  }

  if (!simples && !escolhendo) return;

  defesaMelhorar(torre, ramo);
}

// Modo automático: as ondas se encadeiam sem parar até o jogador tocar no botão de novo
function defesaLigarAuto() {
  const j = defesaJogo;

  if (j.estado !== "jogando") return false;

  j.auto = true;
  defesaSom("autoLigado");
  defesaIniciarOnda();

  return true;
}

// Desliga o modo automático.
function defesaDesligarAuto() {
  if (defesaJogo.auto) defesaSom("autoDesligado");

  defesaJogo.auto = false;
}

// Toque simples no botão: inicia a onda, ou desliga o automático se estiver ligado
function defesaToqueNoBotaoDeOnda() {
  if (defesaJogo.auto) defesaDesligarAuto();
  else defesaIniciarOnda();
}

// Letreiro LED com seta para cima, enquanto o botão da onda está pressionado: ensina o arrasto
function defesaMostrarDicaAuto(mostrar) {
  const dica = document.getElementById("defesaDicaAuto");
  const botao = document.getElementById("defesaOndaBtn");

  if (!dica) return;

  if (mostrar) dica.classList.remove("hidden");

  if (mostrar && botao && typeof botao.getBoundingClientRect === "function" && dica.style) {
    const caixa = botao.getBoundingClientRect();

    // sem esconder o letreiro nas bordas da tela: centraliza no botão e encosta nas laterais se preciso
    const metade = (dica.offsetWidth || 130) / 2 + 8;
    const largura = Number(window.innerWidth) || 0;
    let centro = caixa.left + caixa.width / 2;

    if (largura > metade * 2) centro = Math.max(metade, Math.min(largura - metade, centro));

    dica.style.left = `${centro}px`;
    dica.style.bottom = `${(Number(window.innerHeight) || 0) - caixa.top + 10}px`;
  }

  dica.classList.toggle("hidden", !mostrar);
}

// Passa para a próxima velocidade do jogo (1x, 2x, 3x).
function defesaAlternarVelocidade() {
  const j = defesaJogo;
  const i = DEFESA.velocidades.indexOf(j.velocidade);

  j.velocidade = DEFESA.velocidades[(i + 1) % DEFESA.velocidades.length];
  defesaSom("velocidade");
}
//@@ARQUIVO js/defesa/jogo/teclado.js
/* js/defesa/jogo/teclado.js
   DEFESA DE TORRES: atalhos do teclado e a ligação de todos os eventos de entrada.
*/

// Atalhos do teclado: escolher torre, melhorar, vender, iniciar onda, pausar.
function defesaTecla(evento) {
  if (!defesaTelaAberta()) return;

  const tecla = evento.key;
  const j = defesaJogo;

  if (tecla === "Escape" || tecla === "p" || tecla === "P") {
    if (j.estado === "jogando") defesaPausar();
    else if (j.estado === "pausado") defesaRetomar();

    return;
  }

  if (j.estado !== "jogando") return;

  const tipo = DEFESA_ORDEM_TORRES.find((t) => DEFESA_TORRES[t].tecla === tecla);

  if (tipo) defesaEscolherTorre(tipo);
  else if (tecla === " " || tecla === "Enter") defesaIniciarOnda();
  else if (tecla === "u" || tecla === "U") defesaMelhorarPorTecla(j.selecionada, "a", true);
  else if (tecla === "j" || tecla === "J") defesaMelhorarPorTecla(j.selecionada, "a", false);
  else if (tecla === "k" || tecla === "K") defesaMelhorarPorTecla(j.selecionada, "b", false);
  else if (tecla === "g" || tecla === "G") defesaFoco(j.selecionada);
  else if (tecla === "Delete" || tecla === "Backspace") defesaVender(j.selecionada);
  else if (tecla === "f" || tecla === "F") defesaAlternarVelocidade();
  else if (tecla === "a" || tecla === "A") (j.auto ? defesaDesligarAuto() : defesaLigarAuto());
  else return;

  if (evento.preventDefault) evento.preventDefault();
}

// Liga os eventos de toque, mouse, teclado, redimensionamento e troca de aba.
function defesaLigarEntrada() {
  const j = defesaJogo;

  if (j.entradaLigada) return;

  j.entradaLigada = true;

  const canvas = document.getElementById("defesaCanvas");

  if (canvas) {
    canvas.addEventListener("pointerdown", (evento) => {
      const c = defesaCelulaDoPonteiro(evento);

      j.hover = c;

      if (c) defesaToqueNaCelula(c.col, c.linha);
    });

    canvas.addEventListener("pointermove", (evento) => {
      if (evento.pointerType === "touch") return;

      j.hover = defesaCelulaDoPonteiro(evento);
    });

    canvas.addEventListener("pointerleave", () => {
      j.hover = null;
    });
  }

  document.addEventListener("keydown", defesaTecla);
}
//@@ARQUIVO js/defesa/jogo/abrir.js
/* js/defesa/jogo/abrir.js
   DEFESA DE TORRES: abrir e fechar a tela da defesa e a preparação feita uma vez ao carregar a página.
*/

// ----- Abrir, fechar, iniciar -----

// Abre a tela da defesa (chamada pela escolha de jogos) e mostra o painel inicial.
function abrirDefesa() {
  const tela = document.getElementById("defesaScreen");

  if (!tela) return;

  defesaLigarEntrada();
  defesaPreencherLoja();
  tela.classList.remove("hidden");
  defesaJogo.liberadas = defesaLerLiberadas();
  defesaJogo.faseEscolhida = Math.min(defesaJogo.faseEscolhida, defesaJogo.liberadas);
  defesaNovaPartida();
  defesaAjustarTamanho();
  defesaJogo.estado = "inicio";
  defesaMostrarPainel("inicio");
  defesaAtualizarHud();
  defesaDesenhar();
  defesaIniciarLaco();
}

// Fecha a tela da defesa e volta à escolha de jogos.
function fecharDefesa() {
  const tela = document.getElementById("defesaScreen");

  defesaJogo.estado = "parado";

  if (defesaJogo.quadroPedido && typeof cancelAnimationFrame === "function") cancelAnimationFrame(defesaJogo.quadroPedido);

  defesaJogo.quadroPedido = 0;
  defesaFxLimpar();

  if (tela) tela.classList.add("hidden");
}

// Prepara a defesa uma vez ao carregar a página: pega os elementos da tela e liga os botões.
function iniciarDefesa() {
  const ligar = (id, aoClicar) => document.getElementById(id)?.addEventListener("click", aoClicar);

  ligar("defesaComecarBtn", defesaComecar);
  ligar("defesaRetomarBtn", defesaRetomar);
  ligar("defesaNovaBtn", defesaComecar);
  ligar("defesaSairBtn", fecharDefesa);
  ligar("defesaProximaBtn", () => {
    defesaJogo.faseEscolhida = Math.min(DEFESA_FASES.length - 1, defesaJogo.fase + 1);
    defesaComecar();
  });

  document.querySelectorAll("[data-fase]").forEach((botao) => {
    botao.addEventListener("click", () => defesaEscolherFase(Number(botao.getAttribute("data-fase"))));
  });
  ligar("defesaPausaBtn", defesaPausar);
  ligar("defesaVelBtn", defesaAlternarVelocidade);
  ligar("defesaOndaBtn", () => {
    // O clique que termina um arrasto para cima já ligou o automático: não conta como toque
    if (defesaJogo.arrastouParaCima) {
      defesaJogo.arrastouParaCima = false;
      return;
    }

    defesaToqueNoBotaoDeOnda();
  });

  const ondaBtn = document.getElementById("defesaOndaBtn");

  if (ondaBtn) {
    let inicioY = null;

    ondaBtn.addEventListener("pointerdown", (evento) => {
      inicioY = evento.clientY;
      defesaJogo.arrastouParaCima = false;
      defesaMostrarDicaAuto(!defesaJogo.auto && defesaJogo.estado === "jogando");

      try {
        if (ondaBtn.setPointerCapture) ondaBtn.setPointerCapture(evento.pointerId);
      } catch (erro) {
        // sem captura: o arrasto ainda funciona dentro do botão
      }
    });

    ondaBtn.addEventListener("pointerup", (evento) => {
      defesaMostrarDicaAuto(false);

      if (inicioY !== null && inicioY - evento.clientY > 36 && !defesaJogo.auto) {
        defesaJogo.arrastouParaCima = defesaLigarAuto();
      }

      inicioY = null;
    });

    ondaBtn.addEventListener("pointercancel", () => {
      defesaMostrarDicaAuto(false);
      inicioY = null;
    });
  }
  ligar("defesaMelhorarBtn", () => defesaMelhorar(defesaJogo.selecionada));
  ligar("defesaRamoABtn", () => defesaMelhorar(defesaJogo.selecionada, "a"));
  ligar("defesaRamoBBtn", () => defesaMelhorar(defesaJogo.selecionada, "b"));
  ligar("defesaFocoBtn", () => defesaFoco(defesaJogo.selecionada));
  ligar("defesaVenderBtn", () => defesaVender(defesaJogo.selecionada));

  document.querySelectorAll("[data-torre]").forEach((botao) => {
    botao.addEventListener("click", () => defesaEscolherTorre(botao.getAttribute("data-torre")));
  });

  const reajustar = () => {
    if (!defesaTelaAberta()) return;

    defesaAjustarTamanho();
    defesaDesenhar();
  };

  window.addEventListener("resize", reajustar);

  // Qualquer mudança no tamanho do campo (barra da torre, barra do navegador, teclado) refaz o desenho na
  // medida certa, em vez de esticar a imagem antiga.
  const campo = document.querySelector(".defesa-campo");

  if (campo && typeof ResizeObserver === "function") new ResizeObserver(reajustar).observe(campo);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) defesaPausar();
  });
}
//@@ARQUIVO js/defesa/vista.js
/* js/defesa/vista.js
   CÂMERA INCLINADA da defesa de torres (4.42.0). O chão é visto de cima, mas achatado na vertical (visão 3/4, como nos
   jogos de torre clássicos); torres e robôs ficam EM PÉ sobre o chão, vistos de frente, desenhados em
   torres-desenho/ e robos-desenho/. O mundo do jogo (colunas, linhas, caminho, alcances) continua o mesmo: só
   muda como ele é projetado na tela.

   Projeção:   tela.x = ox + x * cel      tela.y = oy + y * cel * inclinacao
   Tudo que está NO CHÃO (alcance, anel de seleção, sombra, base) é desenhado como elipse achatada;
   o que está EM PÉ (torre, robô, tiro, brilho) sobe da posição do chão.
*/

const DEFESA_VISTA = {
  minima: 0.64,            // inclinação mais forte permitida (telas largas)
  inclinacao: 0.64,        // valor atual: 1 = de cima; menor = mais "de frente". Sobe sozinho em telas altas (celular em pé)
  folgaDeCima: 1.0,        // espaço (em células) acima do mapa para os robôs e torres da primeira fileira
  alturaDoTiro: 0.42,      // altura dos tiros e efeitos acima do chão (em células)
};

// Tamanho da célula: o mapa achatado ocupa menos altura, então a célula pode crescer
function defesaCalcularMedidas(w, h, colunas, linhas) {
  const kMin = DEFESA_VISTA.minima;
  const cel = Math.max(8, Math.floor(Math.min(w / colunas, h / (linhas * kMin + DEFESA_VISTA.folgaDeCima))));

  // Tela alta (celular em pé): sobra altura, então o chão se levanta em vez de ficar uma faixa achatada
  const k = Math.max(kMin, Math.min(1, (h / cel - DEFESA_VISTA.folgaDeCima) / linhas));

  DEFESA_VISTA.inclinacao = k;

  const alturaTotal = linhas * k * cel + DEFESA_VISTA.folgaDeCima * cel;
  const topo = Math.max(0, Math.floor((h - alturaTotal) / 2));

  return { cel, ox: Math.floor((w - cel * colunas) / 2), oy: topo + Math.round(DEFESA_VISTA.folgaDeCima * cel) };
}

function defesaAjustarTamanho() {
  const canvas = document.getElementById("defesaCanvas");

  if (!canvas) return;

  const j = defesaJogo;
  // supersampling: no mínimo 2x (imagem mais nítida e suave), até 3x em telas muito densas
  const dpr = Math.max(2, Math.min(3, Number(window.devicePixelRatio) || 1));
  const w = canvas.clientWidth || 640;
  const h = canvas.clientHeight || 360;
  const m = defesaCalcularMedidas(w, h, j.colunas, j.linhas);

  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  j.tam = { w, h, cel: m.cel, ox: m.ox, oy: m.oy, dpr };
}

// Posição do chão (mundo) -> tela
function defesaTelaX(x) {
  return defesaJogo.tam.ox + x * defesaJogo.tam.cel;
}

function defesaTelaY(y) {
  return defesaJogo.tam.oy + y * defesaJogo.tam.cel * DEFESA_VISTA.inclinacao;
}

// Roda `desenho` num sistema "de cima" centrado no ponto (x, y) da tela, mas achatado: serve para tudo que fica deitado no chão
function defesaNoChao(ctx, x, y, desenho) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, DEFESA_VISTA.inclinacao);
  desenho();
  ctx.restore();
}

// Elipse no chão (alcance, anel de seleção)
function defesaElipseNoChao(ctx, x, y, raio) {
  ctx.beginPath();
  ctx.ellipse(x, y, raio, raio * DEFESA_VISTA.inclinacao, 0, 0, Math.PI * 2);
}

// Cilindro em pé (pedestais): corpo com luz à esquerda, tampa elíptica em cima
function defesaCilindro(ctx, x, y, r, h, cor, contorno, linha = 1.5) {
  const k = DEFESA_VISTA.inclinacao;
  const g = ctx.createLinearGradient(x - r, 0, x + r, 0);

  g.addColorStop(0, defesaMisturar(cor, "#ffffff", 0.3));
  g.addColorStop(0.4, cor);
  g.addColorStop(1, defesaMisturar(cor, "#000000", 0.55));

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - r, y - h);
  ctx.lineTo(x - r, y);
  ctx.ellipse(x, y, r, r * k, 0, Math.PI, 0, true);
  ctx.lineTo(x + r, y - h);
  ctx.ellipse(x, y - h, r, r * k, 0, 0, Math.PI, true);
  ctx.closePath();
  ctx.fill();

  if (contorno) {
    ctx.strokeStyle = contorno;
    ctx.lineWidth = linha;
    ctx.stroke();
  }

  // tampa
  ctx.fillStyle = defesaMisturar(cor, "#ffffff", 0.18);
  ctx.beginPath();
  ctx.ellipse(x, y - h, r, r * k, 0, 0, Math.PI * 2);
  ctx.fill();

  if (contorno) {
    ctx.strokeStyle = contorno;
    ctx.lineWidth = linha;
    ctx.stroke();
  }
}

// Cena inteira
function defesaDesenhar() {
  const canvas = document.getElementById("defesaCanvas");
  const ctx = canvas ? canvas.getContext("2d") : null;

  if (!ctx || !defesaJogo.caminho) return;

  const j = defesaJogo;
  const { w, h, cel, ox, oy, dpr } = j.tam;
  const k = DEFESA_VISTA.inclinacao;
  const lift = cel * DEFESA_VISTA.alturaDoTiro;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#0a0f1c";
  ctx.fillRect(0, 0, w, h);
  defesaDesenharCenario(ctx);

  // Alcance da torre selecionada (elipse no chão)
  if (j.selecionada) {
    const t = j.selecionada;
    const atr = defesaAtributos(t.tipo, t.nivel, t.ramo);

    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 1.5;
    defesaElipseNoChao(ctx, defesaTelaX(t.x), defesaTelaY(t.y), atr.alcance * cel);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#ffd23f";
    ctx.lineWidth = 2;
    defesaElipseNoChao(ctx, defesaTelaX(t.x), defesaTelaY(t.y), cel * 0.46);
    ctx.stroke();
  }

  defesaDesenharEfeitosSolo(ctx);
  defesaFxSolo(ctx);

  // Torres e robôs de trás para a frente (quem está mais abaixo na tela fica por cima)
  const objetos = [];

  for (const t of j.torres) objetos.push({ y: t.y, desenhar: () => defesaDesenharTorre(ctx, t, defesaTelaX(t.x), defesaTelaY(t.y), cel) });
  for (const r of j.robos) objetos.push({ y: r.y, desenhar: () => defesaDesenharRobo(ctx, r, cel, ox, oy) });

  objetos.sort((a, b) => a.y - b.y);
  for (const o of objetos) o.desenhar();
  defesaDesenharEfeitosAlto(ctx);

  for (const tiro of j.tiros) {
    const tx = defesaTelaX(tiro.x);
    const ty = defesaTelaY(tiro.y) - lift;
    const dx = tiro.dirx || 0;
    const dy = (tiro.diry || 0) * k;
    const rastro = Math.min(cel * 0.5, cel * 0.04 * tiro.vel);
    const gr = ctx.createLinearGradient(tx, ty, tx - dx * rastro, ty - dy * rastro);

    gr.addColorStop(0, defesaRgba(tiro.cor, 0.9));
    gr.addColorStop(1, defesaRgba(tiro.cor, 0));
    ctx.strokeStyle = gr;
    ctx.lineWidth = Math.max(2, cel * (tiro.raio > 0 ? 0.1 : 0.055));
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - dx * rastro, ty - dy * rastro);
    ctx.stroke();
    ctx.lineCap = "butt";
    defesaBrilho(ctx, tx, ty, cel * (tiro.raio > 0 ? 0.3 : tiro.forte ? 0.32 : 0.2), tiro.cor, 0.8);
    defesaCirculo(ctx, tx, ty, Math.max(2, cel * (tiro.raio > 0 ? 0.08 : 0.045)), "#ffffff");
  }

  for (const p of j.particulas) {
    const f = Math.max(0, p.vida / p.total);
    const px = defesaTelaX(p.x);
    const py = defesaTelaY(p.y);

    if (p.anel) {
      ctx.strokeStyle = defesaRgba(p.cor, 0.7 * f);
      ctx.lineWidth = 2;
      defesaElipseNoChao(ctx, px, py - lift * 0.5, cel * p.anel * (1 - f * 0.8));
      ctx.stroke();
    } else {
      defesaBrilho(ctx, px, py - lift * 0.8, (3 + 5 * f) * (p.tam || 1) * (cel / 48 + 0.4), p.cor, 0.9 * f);
    }
  }

  ctx.globalAlpha = 1;
  defesaDesenharClima(ctx);
  defesaFxAlto(ctx);

  // Fantasma da torre que está sendo comprada (mouse)
  if (j.compra && j.hover) {
    const livre = defesaCelulaLivre(j.hover.col, j.hover.linha);
    const ok = livre && j.sucata >= DEFESA_TORRES[j.compra].custo;
    const atr = defesaAtributos(j.compra, 1);
    const gx = ox + (j.hover.col + 0.5) * cel;
    const gy = oy + (j.hover.linha + 0.5) * cel * k;

    ctx.fillStyle = ok ? "rgba(255,255,255,0.1)" : "rgba(255,84,112,0.12)";
    defesaElipseNoChao(ctx, gx, gy, atr.alcance * cel);
    ctx.fill();

    if (livre) defesaDesenharTorre(ctx, { tipo: j.compra, nivel: 1, ang: Math.PI / 2 }, gx, gy, cel, ok ? 0.7 : 0.35);
  }
}

// Célula tocada. Torres são desenhadas em pé e "invadem" a célula de trás: fora do modo de compra, tocar no corpo
// de uma torre escolhe essa torre.
function defesaCelulaDoPonteiro(evento) {
  const canvas = document.getElementById("defesaCanvas");

  if (!canvas || !canvas.getBoundingClientRect) return null;

  const j = defesaJogo;
  const caixa = canvas.getBoundingClientRect();
  const { cel, ox, oy } = j.tam;
  const k = DEFESA_VISTA.inclinacao;
  const px = (evento.clientX - caixa.left) * (caixa.width ? j.tam.w / caixa.width : 1);
  const py = (evento.clientY - caixa.top) * (caixa.height ? j.tam.h / caixa.height : 1);
  const col = Math.floor((px - ox) / cel);
  const linha = Math.floor((py - oy) / (cel * k));
  const noMapa = col >= 0 && linha >= 0 && col < j.colunas && linha < j.linhas;

  if (!j.compra && !(noMapa && defesaTorreEm(col, linha))) {
    let achada = null;

    for (const t of j.torres) {
      const gx = ox + t.x * cel;
      const gy = oy + t.y * cel * k;

      if (Math.abs(px - gx) <= cel * 0.4 && py >= gy - cel * 0.95 && py <= gy + cel * 0.12 && (!achada || t.y > achada.y)) achada = t;
    }

    if (achada) return { col: Math.floor(achada.x), linha: Math.floor(achada.y) };
  }

  return noMapa ? { col, linha } : null;
}

// Chão (achatado), base de energia e seta de entrada
function defesaDesenharCenario(ctx) {
  const j = defesaJogo;
  const { cel, ox, oy } = j.tam;
  const k = DEFESA_VISTA.inclinacao;
  const { segs } = j.caminho;
  const fundo = defesaFundo();
  const larguraDoMapa = cel * j.colunas;
  const alturaDoMapa = cel * j.linhas * k;

  if (fundo) {
    ctx.drawImage(fundo, ox, oy, larguraDoMapa, alturaDoMapa);
  } else {
    ctx.fillStyle = "#183324";
    ctx.fillRect(ox, oy, larguraDoMapa, alturaDoMapa);
  }

  // distância: o fundo do mapa fica um pouco enevoado, a frente nítida
  const nevoa = ctx.createLinearGradient(0, oy, 0, oy + alturaDoMapa);

  nevoa.addColorStop(0, "rgba(10,16,34,0.42)");
  nevoa.addColorStop(0.45, "rgba(10,16,34,0.08)");
  nevoa.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = nevoa;
  ctx.fillRect(ox, oy, larguraDoMapa, alturaDoMapa);

  // Base: plataforma no chão e cúpula de energia em pé, com brilho pulsante
  const fim = segs[segs.length - 1];
  const bx = ox + fim.x1 * cel;
  const by = oy + fim.y1 * cel * k;
  const pulso = 0.5 + 0.5 * Math.sin(j.relogio * 3);

  defesaNoChao(ctx, bx, by, () => {
    defesaSombraSuave(ctx, 3, 4, cel * 0.65, 0.5);
    defesaCirculo(ctx, 0, 0, cel * 0.46, "#2a3350", "#9fb4d8", Math.max(2, cel * 0.05));
    defesaCirculo(ctx, 0, 0, cel * 0.34, "#0e1424", "#37f2ff", Math.max(1.5, cel * 0.04));
  });

  const domo = cel * 0.3;

  defesaBrilho(ctx, bx, by - domo * 0.7, cel * (0.8 + pulso * 0.1), "#37f2ff", 0.3 + pulso * 0.25);
  ctx.fillStyle = defesaGradienteEsfera(ctx, bx, by - domo * 0.7, domo, "#37f2ff");
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.arc(bx, by - domo * 0.7, domo, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  defesaCirculo(ctx, bx, by - domo * 0.7, cel * 0.13, "#ffffff");

  // Entrada: seta vermelha deitada no chão onde os robôs surgem
  const ini = segs[0];
  const sx = ox + (ini.x0 + Math.cos(ini.ang) * 1.5) * cel;
  const sy = oy + (ini.y0 + Math.sin(ini.ang) * 1.5) * cel * k;
  const ang = ini.ang;

  defesaNoChao(ctx, sx, sy, () => {
    ctx.fillStyle = `rgba(255,84,112,${0.5 + pulso * 0.3})`;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * cel * 0.32, Math.sin(ang) * cel * 0.32);
    ctx.lineTo(Math.cos(ang + 2.4) * cel * 0.32, Math.sin(ang + 2.4) * cel * 0.32);
    ctx.lineTo(Math.cos(ang - 2.4) * cel * 0.32, Math.sin(ang - 2.4) * cel * 0.32);
    ctx.closePath();
    ctx.fill();
  });
}
//@@ARQUIVO js/defesa/torres-desenho/cano.js
/* js/defesa/torres-desenho/cano.js
   Cano de torre projetado na tela.
*/

// Cano: de (x, y) para a direção (dx, dy) já projetada na tela; `lado` desloca o cano para o lado (canos paralelos)
function defesaCanoEmPe(ctx, x, y, ang, comp, largura, cor, recuo, lado = 0) {
  const k = DEFESA_VISTA.inclinacao;
  const dx = Math.cos(ang);
  const dy = Math.sin(ang) * k;
  const px = -Math.sin(ang) * lado;
  const py = Math.cos(ang) * k * lado;
  const x0 = x + px - dx * recuo;
  const y0 = y + py - dy * recuo;

  defesaLinha(ctx, x0, y0, x0 + dx * comp, y0 + dy * comp, largura, cor);

  return { x: x0 + dx * comp, y: y0 + dy * comp };
}
//@@ARQUIVO js/defesa/torres-desenho/base.js
/* js/defesa/torres-desenho/base.js
   Base de toda torre: sombra, placa de aço, anel de melhoria, pedestal e luzes de nível.
*/

// Desenha a parte de baixo da torre (do chão até o pedestal).
function defesaTorreBase(ctx, t, c) {
  const { k, n, tempo, cor, ouro, alturaPedestal, raio, x, y, cel } = c;

  // sombra no chão e aura do nível 3
  defesaNoChao(ctx, x, y, () => {
    defesaSombraSuave(ctx, cel * 0.07, cel * 0.1, cel * 0.6, 0.6);

    if (n >= 3) defesaCirculo(ctx, 0, 0, cel * (0.55 + 0.03 * Math.sin(tempo * 4)), "rgba(255,210,63,0.18)");
  });

  // placa de aço no chão, com a cor da torre na borda e rebites nos cantos
  defesaNoChao(ctx, x, y, () => {
    ctx.fillStyle = "#222b42";
    ctx.strokeStyle = defesaRgba(cor, 0.65);
    ctx.lineWidth = Math.max(1.5, cel * 0.035);
    ctx.beginPath();
    ctx.arc(0, 0, cel * 0.47, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, cel * 0.4, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + 0.3;

      defesaCirculo(ctx, Math.cos(a) * cel * 0.43, Math.sin(a) * cel * 0.43, cel * 0.018, "#9fb4d8");
    }
  });

  // melhoria recém-feita: anel de luz que sobe do chão
  if (t.brilho > 0) {
    const f = t.brilho / 0.7;

    ctx.strokeStyle = `rgba(255,236,150,${0.8 * f})`;
    ctx.lineWidth = Math.max(2, cel * 0.05);
    defesaElipseNoChao(ctx, x, y, cel * (0.3 + 0.5 * (1 - f)));
    ctx.stroke();
    defesaBrilho(ctx, x, y - cel * 0.45 * (1 - f), cel * (0.5 + 0.2 * f), "#ffe9a8", 0.55 * f);
  }

  // pedestal
  defesaCilindro(ctx, x, y, raio, alturaPedestal, n >= 3 ? "#2a2540" : "#1f2a44", n >= 3 ? ouro : cor, Math.max(1.5, cel * 0.04));

  if (n >= 2) {
    // faixa de blindagem com parafusos
    ctx.strokeStyle = n >= 3 ? ouro : "#9fb4d8";
    ctx.lineWidth = Math.max(1.5, cel * 0.03);
    ctx.beginPath();
    ctx.ellipse(x, y - alturaPedestal * 0.45, raio, raio * k, 0, 0, Math.PI);
    ctx.stroke();

    const parafusos = n >= 3 ? 7 : 4;

    for (let i = 0; i < parafusos; i += 1) {
      const a = (i + 0.5) / parafusos * Math.PI;

      defesaCirculo(ctx, x + Math.cos(a) * raio * 0.98, y - alturaPedestal * 0.45 + Math.sin(a) * raio * k * 0.98, cel * 0.025, n >= 3 ? ouro : "#cfd8ee");
    }
  }

  // luzes de estado no pedestal: uma por nível, piscando em sequência
  for (let i = 0; i < n; i += 1) {
    const a = Math.PI * (0.25 + 0.5 * (n === 1 ? 0.5 : i / (n - 1)));
    const acesa = Math.sin(tempo * 3 + i * 1.3) > -0.3;

    defesaCirculo(ctx, x + Math.cos(a) * raio * 1.0, y - alturaPedestal * 0.18 + Math.sin(a) * raio * k * 1.0, cel * 0.022, acesa ? (n >= 3 ? ouro : cor) : "#2a3350");
  }
}
//@@ARQUIVO js/defesa/torres-desenho/gelo.js
/* js/defesa/torres-desenho/gelo.js
   Torre de gelo: cristal flutuante com estilhaços em órbita.
*/

// Cristal de gelo flutuando sobre o pedestal, com estilhaços girando em volta.
function defesaTorreGelo(ctx, t, c) {
  const { k, n, tempo, cor, cel, cx, cy } = c;

  // cristal de gelo flutuando sobre o pedestal, com estilhaços girando em volta
  const alt = cel * (0.3 + 0.05 * n);
  const largura = alt * 0.55;
  const flutua = Math.sin(tempo * 2.2) * cel * 0.02;
  const topoY = cy - alt * 1.1 + flutua;
  const baseY = cy + alt * 0.1 + flutua;
  const cacos = n === 1 ? 0 : n === 2 ? 3 : 5;

  const orbita = (frente) => {
    for (let i = 0; i < cacos; i += 1) {
      const a = tempo * (n >= 3 ? 1.6 : 0.8) + (i / cacos) * Math.PI * 2;

      if ((Math.sin(a) >= 0) !== frente) continue;

      defesaCirculo(ctx, cx + Math.cos(a) * cel * 0.3, cy - alt * 0.4 + Math.sin(a) * cel * 0.3 * k + flutua, cel * 0.05, n >= 3 ? "#ffffff" : cor);
    }
  };

  defesaBrilho(ctx, cx, cy - alt * 0.5, cel * (0.45 + 0.05 * n), "#8fd9ff", 0.35);
  orbita(false);

  const g = ctx.createLinearGradient(cx - largura, 0, cx + largura, 0);

  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.5, "#bfeeff");
  g.addColorStop(1, "#5aa8d6");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx, topoY);
  ctx.lineTo(cx + largura, (topoY + baseY) / 2);
  ctx.lineTo(cx, baseY);
  ctx.lineTo(cx - largura, (topoY + baseY) / 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = cor;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.beginPath();
  ctx.moveTo(cx, topoY);
  ctx.lineTo(cx, baseY);
  ctx.moveTo(cx - largura, (topoY + baseY) / 2);
  ctx.lineTo(cx + largura, (topoY + baseY) / 2);
  ctx.stroke();
  orbita(true);
}
//@@ARQUIVO js/defesa/torres-desenho/arma.js
/* js/defesa/torres-desenho/arma.js
   Torres com cano: atiradora, metralhadora, canhão e sniper.
*/

// Cabeça e canos que apontam para o alvo, com o clarão da boca do cano.
function defesaTorreArma(ctx, t, c) {
  const { k, n, recuo, cor, ouro, ang, paraTras, x, y, cel, cx, cy } = c;

  const cabeca = cel * ({ atiradora: 0.17, metralhadora: 0.17, canhao: 0.2, sniper: 0.15 }[t.tipo] + 0.015 * n);
  let ponta = { x: cx, y: cy };

  const canos = () => {
    if (t.tipo === "atiradora") {
      ponta = defesaCanoEmPe(ctx, cx, cy, ang, cel * (0.34 + 0.05 * n), cel * (0.1 + 0.02 * n), cor, recuo);

      if (n >= 2) {
        defesaCanoEmPe(ctx, cx, cy, ang, cel * 0.26, cel * 0.06, "#cfd8ee", recuo, -cel * 0.12);
        defesaCanoEmPe(ctx, cx, cy, ang, cel * 0.26, cel * 0.06, "#cfd8ee", recuo, cel * 0.12);
      }

      if (n >= 3) defesaCirculo(ctx, ponta.x, ponta.y, cel * 0.06, ouro);
    } else if (t.tipo === "metralhadora") {
      const qtd = n + 1;

      for (let i = 0; i < qtd; i += 1) {
        ponta = defesaCanoEmPe(ctx, cx, cy, ang, cel * 0.36, cel * 0.065, i % 2 ? "#cfd8ee" : cor, recuo, (i - (qtd - 1) / 2) * cel * 0.1);
      }
    } else if (t.tipo === "canhao") {
      ponta = defesaCanoEmPe(ctx, cx, cy, ang, cel * (0.3 + 0.04 * n), cel * (0.2 + 0.02 * n), cor, recuo);
      defesaCirculo(ctx, ponta.x, ponta.y, cel * 0.1, "#2a1608", "#ffb27a", 1.5);

      if (n >= 3) {
        defesaCanoEmPe(ctx, cx, cy, ang, cel * 0.22, cel * 0.1, ouro, recuo, -cel * 0.2);
        defesaCanoEmPe(ctx, cx, cy, ang, cel * 0.22, cel * 0.1, ouro, recuo, cel * 0.2);
      }
    } else if (t.tipo === "sniper") {
      ponta = defesaCanoEmPe(ctx, cx, cy, ang, cel * (0.46 + 0.06 * n), cel * 0.07, cor, recuo);

      if (n >= 3) {
        ctx.strokeStyle = "rgba(255,60,60,0.4)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ponta.x, ponta.y);
        ctx.lineTo(ponta.x + Math.cos(ang) * cel * 1.4, ponta.y + Math.sin(ang) * k * cel * 1.4);
        ctx.stroke();
      }
    }
  };

  if (paraTras) canos();

  defesaCirculo(ctx, cx, cy, cabeca, "#141b30", cor, 1.5);
  defesaCirculo(ctx, cx - cabeca * 0.2, cy - cabeca * 0.25, cabeca * 0.5, defesaMisturar(cor, "#1b2440", 0.4));

  if (t.tipo === "sniper") {
    // luneta no alto da cabeça
    defesaLinha(ctx, cx - cabeca * 0.7, cy - cabeca * 1.05, cx + cabeca * 0.7, cy - cabeca * 1.05, cel * 0.07, "#cfd8ee");
    defesaCirculo(ctx, cx + cabeca * 0.75, cy - cabeca * 1.05, cel * 0.04, "#0b1020", "#cfd8ee", 1);
  }

  if (n >= 2 && t.tipo !== "sniper") defesaCirculo(ctx, cx - cabeca * 0.95, cy - cabeca * 0.2, cel * 0.05, n >= 3 ? ouro : "#cfd8ee");

  if (!paraTras) canos();

  // clarão na boca do cano logo depois do tiro
  if (t.coice > 0) {
    const f = Math.min(1, t.coice / 0.12);

    defesaBrilho(ctx, ponta.x + Math.cos(ang) * cel * 0.1, ponta.y + Math.sin(ang) * k * cel * 0.1, cel * (0.18 + 0.22 * f), "#ffe9a8", 0.9 * f);
  }
}
//@@ARQUIVO js/defesa/torres-desenho/novas.js
/* js/defesa/torres-desenho/novas.js
   Torres novas (4.43.0): laser, tesla, lança-chamas e apoio.
*/

// Laser: cabeça escura com lente que gira para o alvo; a lente acende e cresce quando o feixe esquenta
function defesaTorreLaser(ctx, t, cx, cy, cel, n, cor) {
  const k = DEFESA_VISTA.inclinacao;
  const tempo = defesaJogo.relogio;
  const ativo = Boolean(t.feixes && t.feixes.length);
  const forca = ativo ? Math.min(1, (t.feixeForca || 1) / 3) : 0;
  const r = cel * (0.17 + 0.015 * n);

  for (const lado of [-1, 1]) {
    const px = cx + lado * cel * (0.2 + 0.015 * n);

    defesaLinha(ctx, px, cy + cel * 0.1, px, cy - cel * 0.08, cel * 0.065, "#2a2f4a");
    defesaCirculo(ctx, px, cy - cel * 0.11, cel * 0.04, ativo ? cor : "#6a3a66", "#141b30", 1);
    if (n >= 2) defesaCirculo(ctx, px, cy - cel * 0.2, cel * 0.025, ativo ? "#ffffff" : "#8a5a86");
  }

  defesaCirculo(ctx, cx, cy, r, "#141b30", cor, 1.5);

  const lx = cx + Math.cos(t.ang) * r * 0.5;
  const ly = cy + Math.sin(t.ang) * k * r * 0.5 - r * 0.1;
  const lr = r * (0.5 + 0.2 * forca);

  defesaBrilho(ctx, lx, ly, lr * (2 + 1.5 * forca), cor, ativo ? 0.45 + 0.4 * forca : 0.15);
  defesaCirculo(ctx, lx, ly, lr, ativo ? defesaMisturar(cor, "#ffffff", 0.4 + 0.4 * forca) : "#4a2a48", "#0b1020", 1);
  defesaCirculo(ctx, lx, ly, lr * 0.4, ativo ? "#ffffff" : "#8a5a86");

  ctx.strokeStyle = defesaRgba(cor, 0.7);
  ctx.lineWidth = Math.max(1, cel * 0.02);
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 1.25, r * 1.25 * k, 0, tempo * 2, tempo * 2 + Math.PI * 1.2);
  ctx.stroke();
}

// Tesla: bobina de anéis de cobre com esfera no topo soltando faíscas
function defesaTorreTesla(ctx, t, cx, cy, cel, n, cor) {
  const tempo = defesaJogo.relogio;
  const ativo = t.coice > 0;
  const aneis = 2 + n;
  const topo = cy - cel * (0.3 + 0.05 * n);

  defesaLinha(ctx, cx, cy + cel * 0.1, cx, topo, cel * 0.07, "#2a2f4a");

  for (let i = 0; i < aneis; i += 1) {
    const u = i / aneis;
    const ay = cy + cel * 0.08 - u * (cy + cel * 0.08 - topo) * 0.92;
    const rx = cel * (0.2 - 0.09 * u);

    ctx.strokeStyle = "#c97a2e";
    ctx.lineWidth = Math.max(2, cel * 0.045);
    ctx.beginPath();
    ctx.ellipse(cx, ay, rx, rx * 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,225,170,0.6)";
    ctx.lineWidth = Math.max(1, cel * 0.012);
    ctx.beginPath();
    ctx.ellipse(cx, ay - cel * 0.01, rx, rx * 0.38, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  }

  const er = cel * (0.085 + 0.012 * n);
  const pulso = 0.7 + 0.3 * Math.sin(tempo * 9);

  defesaBrilho(ctx, cx, topo, er * (3 + (ativo ? 2 : 0)), cor, (ativo ? 0.9 : 0.4) * pulso);
  defesaCirculo(ctx, cx, topo, er, defesaMisturar(cor, "#ffffff", 0.45), "#1b2440", 1.2);

  // faíscas curtas em volta da esfera
  const faiscas = ativo ? 4 : 1 + (Math.floor(tempo * 6) % 2);

  ctx.strokeStyle = ativo ? "#ffffff" : defesaRgba(cor, 0.9);
  ctx.lineWidth = Math.max(1, cel * 0.015);

  for (let i = 0; i < faiscas; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const m = er * (1.5 + Math.random() * 1.6);

    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * er, topo + Math.sin(a) * er);
    ctx.lineTo(cx + Math.cos(a + 0.2) * m * 0.6, topo + Math.sin(a + 0.2) * m * 0.6);
    ctx.lineTo(cx + Math.cos(a - 0.1) * m, topo + Math.sin(a - 0.1) * m);
    ctx.stroke();
  }
}

// Lança-chamas: tanque nas costas, bico apontado e chama-piloto; o ramo veneno tem tanque e chama verdes
function defesaTorreChama(ctx, t, cx, cy, cel, n, cor, recuo) {
  const k = DEFESA_VISTA.inclinacao;
  const tempo = defesaJogo.relogio;
  const veneno = t.ramo === "b";
  const tanque = veneno ? "#3f8f2a" : "#8a2e1a";
  const fogo = veneno ? "#7dff4a" : "#ff9a3a";
  const paraTras = Math.sin(t.ang) < 0;
  const r = cel * (0.17 + 0.012 * n);

  // tanques de combustível atrás da cabeça
  for (let i = 0; i < Math.min(2, n); i += 1) {
    const tx = cx + (i === 0 ? -1 : 1) * cel * 0.17;

    defesaCilindro(ctx, tx, cy + cel * 0.1, cel * 0.085, cel * 0.2, tanque, "#2a0c06", 1.2);
    defesaCirculo(ctx, tx, cy - cel * 0.12, cel * 0.03, "#cfd8ee");
  }

  const bico = () => defesaCanoEmPe(ctx, cx, cy, t.ang, cel * (0.3 + 0.03 * n), cel * 0.1, "#444c66", recuo);
  let ponta = { x: cx, y: cy };

  if (paraTras) ponta = bico();

  defesaCirculo(ctx, cx, cy, r, "#1b1218", cor, 1.5);
  defesaCirculo(ctx, cx - r * 0.2, cy - r * 0.25, r * 0.45, defesaMisturar(cor, "#241018", 0.4));

  if (!paraTras) ponta = bico();

  // chama-piloto sempre acesa; grande quando está atirando
  const f = t.chamando > 0 ? 1 : 0;
  const bx = ponta.x + Math.cos(t.ang) * cel * 0.05;
  const by = ponta.y + Math.sin(t.ang) * k * cel * 0.05;

  defesaBrilho(ctx, bx, by, cel * (0.12 + 0.2 * f + 0.02 * Math.sin(tempo * 25)), fogo, 0.55 + 0.4 * f);
  defesaCirculo(ctx, bx, by, cel * (0.035 + 0.03 * f), "#ffe9a8");
}

// Apoio: mastro com antena parabólica girando e emissor que pulsa; ramos: caixas de munição douradas ou escotilha de minas
function defesaTorreApoio(ctx, t, cx, cy, cel, n, cor) {
  const tempo = defesaJogo.relogio;
  const topo = cy - cel * (0.3 + 0.03 * n);
  const pulso = 0.6 + 0.4 * Math.sin(tempo * 4);

  defesaLinha(ctx, cx, cy + cel * 0.1, cx, topo, cel * 0.05, "#2a2f4a");

  // antena parabólica: a "largura" varia como se girasse
  const giro = tempo * 1.4;
  const larg = cel * (0.14 + 0.05 * n) * (0.35 + 0.65 * Math.abs(Math.cos(giro)));
  const ay = cy - cel * 0.12;

  ctx.fillStyle = "#cfd8ee";
  ctx.strokeStyle = "#5a6788";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(cx + Math.sin(giro) * cel * 0.05, ay, larg, cel * (0.07 + 0.01 * n), -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (n >= 2) {
    ctx.beginPath();
    ctx.ellipse(cx - cel * 0.14, ay + cel * 0.1, larg * 0.6, cel * 0.05, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  defesaBrilho(ctx, cx, topo, cel * 0.3, cor, 0.35 + 0.4 * pulso);
  defesaCirculo(ctx, cx, topo, cel * (0.07 + 0.008 * n), defesaMisturar(cor, "#ffffff", 0.4 * pulso), "#14301f", 1.2);

  if (t.ramo === "b") {
    // intendente: caixas douradas ao lado do pedestal
    for (const lado of [-1, 1]) {
      const bx = cx + lado * cel * 0.26;
      const by = cy + cel * 0.2;

      ctx.fillStyle = "#e0b43a";
      ctx.strokeStyle = "#5a410a";
      ctx.lineWidth = 1;
      ctx.fillRect(bx - cel * 0.06, by - cel * 0.05, cel * 0.12, cel * 0.1);
      ctx.strokeRect(bx - cel * 0.06, by - cel * 0.05, cel * 0.12, cel * 0.1);
      ctx.fillStyle = "#fff0b0";
      ctx.fillRect(bx - cel * 0.06, by - cel * 0.05, cel * 0.12, cel * 0.025);
    }
  } else if (t.ramo === "a") {
    // minador: escotilha redonda no chão com a luz vermelha das minas
    defesaNoChao(ctx, cx + cel * 0.27, cy + cel * 0.34, () => {
      defesaCirculo(ctx, 0, 0, cel * 0.1, "#161a26", "#7d879f", Math.max(1.5, cel * 0.03));
    });
    defesaCirculo(ctx, cx + cel * 0.27, cy + cel * 0.32, cel * 0.03, Math.sin(tempo * 6) > 0 ? "#ff3b3b" : "#5a1a1a");
  }
}
//@@ARQUIVO js/defesa/torres-desenho/enfeites.js
/* js/defesa/torres-desenho/enfeites.js
   Enfeites e estados por cima da torre: antena, faíscas, emblema do ramo, foco, dano, vida e EMP.
*/

// Antena piscando (nível 2+), faíscas douradas (nível 3) e emblema do ramo escolhido.
function defesaTorreEnfeites(ctx, t, c) {
  const { k, n, tempo, ouro, cel, cx, cy } = c;

  // antena com luz piscando (nível 2 em diante) e faíscas douradas em órbita (nível 3)
  if (n >= 2 && t.tipo !== "gelo" && t.tipo !== "tesla") {
    defesaLinha(ctx, cx - cel * 0.2, cy - cel * 0.02, cx - cel * 0.26, cy - cel * 0.34, Math.max(1, cel * 0.02), "#9fb4d8");
    defesaCirculo(ctx, cx - cel * 0.26, cy - cel * 0.34, cel * 0.028, Math.sin(tempo * 5) > 0 ? "#ff5470" : "#5a2030");
  }

  if (n >= 3) {
    for (let i = 0; i < 2; i += 1) {
      const a = tempo * 2.2 + i * Math.PI;

      defesaBrilho(ctx, cx + Math.cos(a) * cel * 0.3, cy - cel * 0.1 + Math.sin(a) * cel * 0.3 * k, cel * 0.07, ouro, 0.9);
    }
  }

  // ramo escolhido no nível 3: emblema flutuando sobre a torre (triângulo = ramo A, losango = ramo B)
  if (t.ramo) {
    const ey = cy - cel * 0.66 + Math.sin(tempo * 2.5) * cel * 0.02;
    const er = cel * 0.065;

    defesaBrilho(ctx, cx, ey, cel * 0.2, ouro, 0.45);
    ctx.fillStyle = ouro;
    ctx.strokeStyle = "#3a2a08";
    ctx.lineWidth = 1;
    ctx.beginPath();

    if (t.ramo === "a") {
      ctx.moveTo(cx, ey - er);
      ctx.lineTo(cx + er, ey + er * 0.8);
      ctx.lineTo(cx - er, ey + er * 0.8);
    } else {
      ctx.moveTo(cx, ey - er);
      ctx.lineTo(cx + er * 0.8, ey);
      ctx.lineTo(cx, ey + er);
      ctx.lineTo(cx - er * 0.8, ey);
    }

    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

// Foco, clarão de dano, barra de integridade, fumaça/fogo e pulso EMP.
function defesaTorreEstados(ctx, t, c) {
  const { tempo, alturaPedestal, x, y, cel, cx, cy } = c;

  if (t.foco) {
    // mira vermelha no chão em volta da torre: está priorizando os robôs grandes
    ctx.strokeStyle = "rgba(255,70,90,0.9)";
    ctx.lineWidth = Math.max(1.5, cel * 0.04);
    ctx.setLineDash([cel * 0.1, cel * 0.08]);
    defesaElipseNoChao(ctx, x, y, cel * 0.46);
    ctx.stroke();
    ctx.setLineDash([]);
    defesaCirculo(ctx, x + cel * 0.3, y - alturaPedestal - cel * 0.3, cel * 0.06, "#ff465a");
  }

  // ataque de robô grande: clarão, barra de integridade, fumaça e fogo quando está quase caindo
  if (t.flashDano > 0) defesaBrilho(ctx, x, y - cel * 0.4, cel * 0.6, "#ff4d6d", 0.55 * (t.flashDano / 0.2));

  if (t.vida < t.vidaMax) {
    const frac = Math.max(0, t.vida / t.vidaMax);
    const larg = cel * 0.62;
    const by = cy - cel * 0.92;

    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(cx - larg / 2 - 1, by - 1, larg + 2, 6);
    ctx.fillStyle = frac > 0.5 ? "#7dffb0" : frac > 0.25 ? "#ffd23f" : "#ff5470";
    ctx.fillRect(cx - larg / 2, by, larg * frac, 4);

    if (frac < 0.5) {
      for (let i = 0; i < 2; i += 1) {
        const f = (tempo * 1.2 + i * 0.5) % 1;

        ctx.fillStyle = `rgba(55,55,65,${0.5 * (1 - f)})`;
        ctx.beginPath();
        ctx.arc(cx + Math.sin(tempo * 4 + i) * cel * 0.06, cy - cel * (0.1 + f * 0.5), cel * (0.05 + f * 0.1), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (frac < 0.25 && Math.sin(tempo * 20) > 0) defesaBrilho(ctx, cx + cel * 0.08, cy - cel * 0.05, cel * 0.2, "#ff9a3a", 0.8);
  }

  // desligada por pulso EMP: faíscas azuis e um "X" apagado
  if (t.desligada > 0) {
    defesaBrilho(ctx, x, y - cel * 0.4, cel * 0.5, "#8fd9ff", 0.3 + 0.2 * Math.sin(tempo * 30));
    ctx.strokeStyle = "rgba(190,230,255,0.9)";
    ctx.lineWidth = Math.max(1, cel * 0.02);

    for (let i = 0; i < 3; i += 1) {
      const a = Math.random() * Math.PI * 2;

      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * cel * 0.1, y - cel * 0.4 + Math.sin(a) * cel * 0.1);
      ctx.lineTo(x + Math.cos(a + 0.4) * cel * 0.3, y - cel * 0.4 + Math.sin(a + 0.4) * cel * 0.3);
      ctx.stroke();
    }
  }

}
//@@ARQUIVO js/defesa/torres-desenho/desenhar.js
/* js/defesa/torres-desenho/desenhar.js
   TORRES EM PÉ (câmera inclinada, 4.42.0). (x, y) é o ponto do chão onde a torre está. A torre tem pedestal (cilindro),
   cabeça redonda e cano(s) que apontam para o alvo; o cano é projetado na tela (um cano apontado para a frente fica curto).
   A aparência muda a cada nível: 1 simples, 2 blindada com anel e canos reforçados, 3 dourada com brilho.
   Ponto de entrada: monta o contexto comum e chama a base, o desenho do tipo, os enfeites e os estados.
*/

// Desenha uma torre em pé no ponto (x, y) do chão.
function defesaDesenharTorre(ctx, t, x, y, cel, alpha = 1) {
  const k = DEFESA_VISTA.inclinacao;
  const dados = DEFESA_TORRES[t.tipo];
  const n = t.nivel || 1;
  const tempo = defesaJogo.relogio;
  const recuo = (t.coice || 0) * cel * 0.5;
  const cor = dados.cor;
  const ouro = "#ffd23f";
  const ang = t.ang;
  const paraTras = Math.sin(ang) < 0;          // cano apontando para o fundo do mapa: fica atrás da cabeça
  const alturaPedestal = cel * (0.2 + 0.035 * (n - 1));
  const raio = cel * 0.34;

  ctx.globalAlpha = alpha;

  const cx = x;
  const cy = y - alturaPedestal - cel * 0.12;          // centro da cabeça

  // contexto comum entregue às partes
  const c = { k, dados, n, tempo, recuo, cor, ouro, ang, paraTras, alturaPedestal, raio, x, y, cel, cx, cy };

  defesaTorreBase(ctx, t, c);

  if (t.tipo === "gelo") defesaTorreGelo(ctx, t, c);
  else if (t.tipo === "laser") defesaTorreLaser(ctx, t, cx, cy, cel, n, cor);
  else if (t.tipo === "tesla") defesaTorreTesla(ctx, t, cx, cy, cel, n, cor);
  else if (t.tipo === "chama") defesaTorreChama(ctx, t, cx, cy, cel, n, cor, recuo);
  else if (t.tipo === "apoio") defesaTorreApoio(ctx, t, cx, cy, cel, n, cor);
  else defesaTorreArma(ctx, t, c);

  defesaTorreEnfeites(ctx, t, c);
  defesaTorreEstados(ctx, t, c);

  ctx.globalAlpha = 1;
}
//@@ARQUIVO js/defesa/robos-desenho/pecas.js
/* js/defesa/robos-desenho/pecas.js
   PEÇAS DE AÇO dos robôs: pinça, perna articulada e corpo oval (usadas pelos desenhos de cada tipo).
*/

// Pinça de aço: duas garras curvas que se abrem e fecham (abre: 0 = fechada, 1 = bem aberta)
function defesaPinca(ctx, x, y, ang, tam, abre, largura, aco) {
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  const px = -dy;
  const py = dx;

  ctx.lineCap = "round";

  for (const lado of [-1, 1]) {
    const bx = x + px * lado * largura * 0.3;
    const by = y + py * lado * largura * 0.3;
    const cx = x + dx * tam * 0.55 + px * lado * tam * (0.3 + 0.35 * abre);
    const cy = y + dy * tam * 0.55 + py * lado * tam * (0.3 + 0.35 * abre);
    const tx = x + dx * tam + px * lado * tam * (0.04 + 0.3 * abre);
    const ty = y + dy * tam + py * lado * tam * (0.04 + 0.3 * abre);

    for (const [w, c] of [[largura * 0.8 + 2, "#0b0f1a"], [largura * 0.8, aco], [Math.max(1, largura * 0.18), "rgba(255,255,255,0.55)"]]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(cx, cy, tx, ty);
      ctx.stroke();
    }

    defesaCirculo(ctx, tx, ty, Math.max(1, largura * 0.2), "#f4f8ff");     // ponta afiada brilhando
  }

  ctx.lineCap = "butt";
}

// Perna de aço articulada: coxa, canela com pistão hidráulico, junta parafusada e pinça no lugar do pé.
// A pinça abre quando o pé está levantado e fecha ao pisar (a não ser que "abre" seja informado).
function defesaPerna(ctx, x0, y0, x1, y1, dobra, largura, cor, abre) {
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const comp = Math.hypot(dx, dy) || 1;
  const jx = mx - (dy / comp) * dobra;
  const jy = my + (dx / comp) * dobra;
  const aco = defesaMisturar(cor, "#b4bfd6", 0.55);
  const escuro = defesaMisturar(cor, "#0b0f1a", 0.3);

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // pistão hidráulico acompanhando a perna
  const nx = -(jy - y0);
  const ny = jx - x0;
  const nc = Math.hypot(nx, ny) || 1;
  const off = largura * 0.85;

  ctx.strokeStyle = "rgba(10,14,24,0.85)";
  ctx.lineWidth = Math.max(1.5, largura * 0.32);
  ctx.beginPath();
  ctx.moveTo(x0 + (jx - x0) * 0.25 + (nx / nc) * off, y0 + (jy - y0) * 0.25 + (ny / nc) * off);
  ctx.lineTo(jx + (x1 - jx) * 0.35 + (nx / nc) * off * 0.4, jy + (y1 - jy) * 0.35 + (ny / nc) * off * 0.4);
  ctx.stroke();
  ctx.strokeStyle = "rgba(220,230,255,0.7)";
  ctx.lineWidth = Math.max(1, largura * 0.12);
  ctx.stroke();

  // coxa (mais grossa) e canela (mais fina), cada uma com contorno, aço e brilho
  for (const [ax, ay, bx, by, w] of [[x0, y0, jx, jy, largura], [jx, jy, x1, y1, largura * 0.78]]) {
    for (const [ww, c] of [[w + 2.5, "rgba(5,8,16,0.9)"], [w, escuro], [w * 0.66, aco], [Math.max(1, w * 0.18), "rgba(255,255,255,0.45)"]]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = ww;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
  }

  ctx.lineCap = "butt";

  // junta do joelho e do quadril com parafuso
  for (const [jx0, jy0, r] of [[jx, jy, largura * 0.85], [x0, y0, largura * 0.8]]) {
    defesaCirculo(ctx, jx0, jy0, r, aco, "#0b0f1a", 1.2);
    defesaCirculo(ctx, jx0, jy0, r * 0.42, "#2a3350");
    defesaCirculo(ctx, jx0 - r * 0.15, jy0 - r * 0.15, r * 0.14, "#f4f8ff");
  }

  const levanta = Math.max(0, Math.min(1, -y1 / Math.max(1, largura * 3)));
  const angCanela = Math.atan2(y1 - jy, x1 - jx);

  defesaPinca(ctx, x1, y1, Math.atan2(Math.sin(angCanela) + 0.25, Math.cos(angCanela) + 0.35), largura * 3.2, abre === undefined ? 0.2 + levanta * 0.8 : abre, largura, aco);
}

// Corpo oval de aço: luz do alto, aro chanfrado, linha de junção do casco e rebites
function defesaOval(ctx, x, y, rx, ry, cor, contorno, linha = 1.5) {
  const g = ctx.createRadialGradient(x - rx * 0.35, y - ry * 0.45, Math.min(rx, ry) * 0.1, x, y, Math.max(rx, ry));

  g.addColorStop(0, defesaMisturar(cor, "#ffffff", 0.5));
  g.addColorStop(0.5, cor);
  g.addColorStop(1, defesaMisturar(cor, "#000000", 0.5));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  if (contorno) {
    ctx.strokeStyle = contorno;
    ctx.lineWidth = linha;
    ctx.stroke();
  }

  if (Math.min(rx, ry) < 4) return;

  // brilho no aro de cima e sombra no de baixo
  ctx.lineWidth = Math.max(1, Math.min(rx, ry) * 0.09);
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.9, ry * 0.9, 0, Math.PI * 1.05, Math.PI * 1.75);
  ctx.stroke();
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.9, ry * 0.9, 0, Math.PI * 0.05, Math.PI * 0.75);
  ctx.stroke();

  // emenda do casco e rebites
  if (rx > 9) {
    ctx.strokeStyle = "rgba(0,0,0,0.3)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, y + ry * 0.1, rx * 0.97, ry * 0.5, 0, Math.PI * 0.08, Math.PI * 0.92);
    ctx.stroke();

    for (const a of [0.2, 0.5, 0.8]) defesaCirculo(ctx, x + Math.cos(Math.PI * a) * rx * 0.78, y + Math.sin(Math.PI * a) * ry * 0.78, Math.max(0.8, rx * 0.035), "#cfd8ee");
  }
}
//@@ARQUIVO js/defesa/robos-desenho/voadores.js
/* js/defesa/robos-desenho/voadores.js
   Desenho dos robôs que voam: o batedor (drone) e o zangão (voador blindado). Recebem o contexto comum c montado em desenhar.js.
*/

// Batedor: drone com corpo redondo, dois rotores girando, pinças recolhidas e antena com luz.
function defesaRoboBatedor(ctx, r, c) {
  const { t, rad, cor, olho, altura, ex } = c;

  // drone: corpo redondo flutuando, dois rotores girando nos lados
  const cy = -altura - rad * 0.6;

  for (const lx of [-1, 1]) {
    const px = lx * rad * 0.95;
    const py = cy - rad * 0.2;
    const giro = Math.sin(t * 40 + lx) * 0.5 + 0.5;

    defesaLinha(ctx, 0, cy, px, py, rad * 0.14, "#2a3350");
    ctx.fillStyle = "rgba(190,215,255,0.25)";
    ctx.beginPath();
    ctx.ellipse(px, py - rad * 0.05, rad * 0.62, rad * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(235,244,255,${0.55 + giro * 0.4})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px - rad * 0.55 * (0.4 + giro * 0.6), py - rad * 0.05);
    ctx.lineTo(px + rad * 0.55 * (0.4 + giro * 0.6), py - rad * 0.05);
    ctx.stroke();
  }

  // pinças recolhidas embaixo, como o trem de pouso de um drone
  for (const lx of [-1, 1]) {
    defesaPerna(ctx, lx * rad * 0.3, cy + rad * 0.45, lx * rad * 0.55, cy + rad * 1.05 + Math.sin(t * 4 + lx) * rad * 0.06, rad * 0.14 * lx, rad * 0.1, "#1f2740", 0.25 + 0.2 * Math.sin(t * 5 + lx));
  }

  defesaCirculo(ctx, 0, cy, rad * 0.64, cor, "#14301f", 1.5);
  defesaOlho(ctx, rad * 0.3 * ex, cy - rad * 0.02, rad * 0.22, olho);

  // antena com luz piscando e um facho de busca para o chão
  defesaLinha(ctx, -rad * 0.2, cy - rad * 0.6, -rad * 0.45, cy - rad * 1.1, Math.max(1, rad * 0.06), "#9fb4d8");
  defesaCirculo(ctx, -rad * 0.45, cy - rad * 1.1, rad * 0.09, Math.sin(t * 9 + r.fase) > 0 ? "#ff5470" : "#5a2030");
  ctx.fillStyle = "rgba(255,255,200,0.1)";
  ctx.beginPath();
  ctx.moveTo(rad * 0.2, cy + rad * 0.5);
  ctx.lineTo(rad * 0.9, -altura * 0.1);
  ctx.lineTo(-rad * 0.3, -altura * 0.1);
  ctx.closePath();
  ctx.fill();
}

// Zangão: voador blindado com asas batendo, corpo em gota e ferrão brilhante.
function defesaRoboZangao(ctx, r, c) {
  const { t, rad, cor, olho, altura, ex } = c;

  // voador blindado: asas batendo, corpo em gota e ferrão
  const cy = -altura - rad * 0.55;
  const bate = Math.sin(t * 22 + r.fase);

  ctx.fillStyle = "rgba(190,220,255,0.45)";
  for (const [dx, esc] of [[-0.25, 0.8], [0.1, 1]]) {
    ctx.beginPath();
    ctx.ellipse(dx * rad, cy - rad * (0.55 + 0.15 * bate), rad * 0.9 * esc, rad * (0.22 + 0.2 * Math.abs(bate)), -0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  defesaLinha(ctx, -rad * 0.9, cy + rad * 0.05, -rad * 1.35, cy + rad * 0.25, rad * 0.16, "#2a3350");
  for (const lx of [-0.5, 0, 0.5]) {
    defesaPerna(ctx, lx * rad, cy + rad * 0.35, lx * rad * 1.2 + rad * 0.15, cy + rad * 1.0 + Math.sin(t * 6 + lx * 4) * rad * 0.07, rad * 0.1, rad * 0.09, "#3a2410", 0.3);
  }

  defesaOval(ctx, 0, cy, rad * 1.0, rad * 0.6, cor, "#3a2410", 1.5);
  defesaCirculo(ctx, rad * 0.55 * (ex ? 1 : 0.2), cy - rad * 0.05, rad * 0.3, "#2a3350");
  defesaOlho(ctx, rad * 0.62 * ex, cy - rad * 0.05, rad * 0.16, olho);

  // listras de alerta no abdômen e ponta do ferrão brilhando
  ctx.strokeStyle = "rgba(60,30,8,0.75)";
  ctx.lineWidth = Math.max(1.5, rad * 0.13);

  for (const dx of [-0.55, -0.15]) {
    ctx.beginPath();
    ctx.ellipse(dx * rad, cy, rad * 0.14, rad * 0.5, 0, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  }

  defesaBrilho(ctx, -rad * 1.38, cy + rad * 0.26, rad * 0.3, "#ff5470", 0.5 + 0.3 * Math.sin(t * 8));
}
//@@ARQUIVO js/defesa/robos-desenho/andadores.js
/* js/defesa/robos-desenho/andadores.js
   Desenho dos robôs que andam: soldado (bípede), tanque (aranha pesada) e os de apoio (escudeiro e curandeiro).
*/

// Soldado: bípede com pernas alternando, tronco, cabeça com visor e braço armado.
function defesaRoboSoldado(ctx, r, c) {
  const { rad, cor, olho, passo, trote, ex } = c;

  // bípede: pernas alternando, tronco, cabeça com visor e braço armado
  const s = Math.sin(passo);
  const quadril = -rad * 0.95 - trote;

  for (const [fase, cp] of [[-1, "#1f2740"], [1, "#2a3350"]]) {
    const levanta = Math.max(0, Math.cos(passo * fase)) * rad * 0.3;

    defesaPerna(ctx, fase * rad * 0.05, quadril, s * fase * rad * 0.7, -levanta, rad * 0.28, rad * 0.2, cp);
  }

  defesaLinha(ctx, rad * 0.15, quadril - rad * 0.45, rad * 0.95 * (ex ? 1 : 0.4), quadril - rad * 0.2, rad * 0.16, "#3a4566");
  defesaLinha(ctx, rad * 0.5 * (ex ? 1 : 0.4), quadril - rad * 0.22, rad * 1.1 * (ex ? 1 : 0.4), quadril - rad * 0.2, rad * 0.1, "#cfd8ee");
  defesaOval(ctx, 0, quadril - rad * 0.55, rad * 0.6, rad * 0.7, cor, "#4a2a0c", 1.5);
  defesaOval(ctx, rad * 0.05 * ex, quadril - rad * 0.5, rad * 0.32, rad * 0.4, "#c97a2e");
  defesaCirculo(ctx, rad * 0.1 * ex, quadril - rad * 1.45, rad * 0.4, "#6b7388", "#2a3350", 1.5);
  defesaOlho(ctx, rad * 0.3 * ex, quadril - rad * 1.45, rad * 0.17, olho);

  // crista do capacete, mochila e ombreira
  defesaLinha(ctx, rad * 0.05 * ex, quadril - rad * 1.8, -rad * 0.2, quadril - rad * 1.65, rad * 0.1, "#ff5470");
  defesaOval(ctx, -rad * 0.5, quadril - rad * 0.65, rad * 0.2, rad * 0.4, "#4a5575", "#1f2740", 1);
  defesaOval(ctx, rad * 0.25 * ex, quadril - rad * 0.95, rad * 0.22, rad * 0.16, "#c97a2e", "#4a2a0c", 1);
}

// Tanque: aranha pesada com oito pernas, corpo oval, torre e duas garras grandes.
function defesaRoboTanque(ctx, r, c) {
  const { t, rad, cor, olho, passo, lado, trote, ex } = c;

  // aranha pesada: quatro pernas de cada lado, corpo oval e torre
  const quadril = -rad * 0.85 - trote;
  const pernas = (cp, lado2, esc) => {
    for (let i = 0; i < 4; i += 1) {
      const fase = Math.sin(passo * 0.9 + i * 1.6 + (lado2 > 0 ? 1.2 : 0));
      const hx = (i - 1.5) * rad * 0.5;
      const levanta = Math.max(0, Math.cos(passo * 0.9 + i * 1.6 + (lado2 > 0 ? 1.2 : 0))) * rad * 0.22;

      defesaPerna(ctx, hx, quadril, hx + (i - 1.5) * rad * 0.3 * esc + fase * rad * 0.28, -levanta, rad * 0.4 * esc, rad * 0.15, cp);
    }
  };

  pernas("#2e0e16", -1, 1.1);                            // pernas do lado de lá
  defesaOval(ctx, 0, quadril - rad * 0.1, rad * 1.05, rad * 0.62, cor, "#4a1520", 2);
  pernas("#4a1520", 1, 1.25);                            // pernas do lado de cá, na frente do corpo

  // duas garras grandes na frente, abrindo e fechando como as de um caranguejo
  for (const [lado2, dyp] of [[-1, -0.2], [1, 0.05]]) {
    const ab = 0.55 + 0.45 * Math.sin(t * 3.2 + lado2 * 1.4 + r.fase);
    const gx = (ex ? 1.55 : 0.5) * rad;

    defesaPerna(ctx, rad * 0.75 * (ex ? 1 : 0.5), quadril - rad * (0.25 - dyp), gx, -rad * (0.55 - dyp * 0.6) - Math.abs(Math.sin(passo)) * rad * 0.08, rad * 0.35 * lado2, rad * 0.17, lado2 < 0 ? "#2e0e16" : "#5a1a28", ab);
  }
  defesaOval(ctx, -rad * 0.1, quadril - rad * 0.62, rad * 0.45, rad * 0.32, "#7a2335", "#2a0c14", 1.5);
  defesaLinha(ctx, rad * 0.1, quadril - rad * 0.65, rad * 1.0 * (ex ? 1 : 0.4), quadril - rad * 0.58, rad * 0.16, "#cfd8ee");
  defesaOlho(ctx, rad * 0.62 * ex, quadril - rad * 0.2, rad * 0.14, olho);

  // placas laterais, rebites e fumaça do escapamento
  defesaOval(ctx, 0, quadril - rad * 0.02, rad * 0.78, rad * 0.14, "#7a2335", "#2a0c14", 1);

  for (let i = -2; i <= 2; i += 1) defesaCirculo(ctx, i * rad * 0.33, quadril - rad * 0.02, rad * 0.04, "#cfd8ee");

  for (let i = 0; i < 2; i += 1) {
    const f = (t * 1.1 + i * 0.5 + r.fase) % 1;

    ctx.fillStyle = `rgba(70,70,80,${0.4 * (1 - f)})`;
    ctx.beginPath();
    ctx.arc(-rad * 1.1 - f * rad * 0.4, quadril - rad * (0.5 + f * 0.8), rad * (0.1 + f * 0.2), 0, Math.PI * 2);
    ctx.fill();
  }
}

// Escudeiro (painel de energia) e curandeiro (cruz e mochila com antena).
function defesaRoboApoio(ctx, r, c) {
  const { t, rad, frio, cor, olho, passo, trote, ex } = c;

  // bípedes de apoio: o escudeiro leva um painel de energia, o curandeiro uma cruz e uma mochila com antena
  const s = Math.sin(passo);
  const quadril = -rad * 0.95 - trote;
  const medico = r.tipo === "curandeiro";

  for (const [fase, cp] of [[-1, "#1f2740"], [1, "#2a3350"]]) {
    const levanta = Math.max(0, Math.cos(passo * fase)) * rad * 0.28;

    defesaPerna(ctx, fase * rad * 0.05, quadril, s * fase * rad * 0.65, -levanta, rad * 0.28, rad * 0.19, cp);
  }

  if (medico) {
    defesaLinha(ctx, -rad * 0.35, quadril - rad * 0.7, -rad * 0.6, quadril - rad * 1.5, Math.max(1, rad * 0.06), "#9fb4d8");
    defesaCirculo(ctx, -rad * 0.6, quadril - rad * 1.5, rad * 0.09, Math.sin(t * 6) > 0 ? "#7dffb0" : "#1f5a40");
  }

  defesaOval(ctx, 0, quadril - rad * 0.55, rad * 0.58, rad * 0.68, medico ? "#e9fff6" : cor, medico ? "#1f5a40" : "#14305a", 1.5);

  if (medico) {
    defesaLinha(ctx, 0, quadril - rad * 0.8, 0, quadril - rad * 0.3, rad * 0.14, "#2fcf8a");
    defesaLinha(ctx, -rad * 0.25, quadril - rad * 0.55, rad * 0.25, quadril - rad * 0.55, rad * 0.14, "#2fcf8a");
  }

  defesaCirculo(ctx, rad * 0.1 * ex, quadril - rad * 1.45, rad * 0.38, medico ? "#f4fffb" : "#6b7388", medico ? "#2fcf8a" : "#14305a", 1.5);
  defesaOlho(ctx, rad * 0.28 * ex, quadril - rad * 1.45, rad * 0.16, medico ? (frio ? "#bff0ff" : "#2fcf8a") : olho);

  if (!medico) {
    // painel de energia: fica opaco com o escudo cheio e some conforme ele acaba
    const forca = r.escudoMax ? Math.max(0, r.escudo / r.escudoMax) : 0;
    const px = rad * 0.95 * ex;

    defesaBrilho(ctx, px, quadril - rad * 0.75, rad * 1.1, r.flashEscudo > 0 ? "#ffffff" : "#5aa9ff", 0.15 + 0.35 * forca);
    ctx.fillStyle = `rgba(110,185,255,${0.15 + 0.5 * forca})`;
    ctx.strokeStyle = r.flashEscudo > 0 ? "#ffffff" : `rgba(190,225,255,${0.4 + 0.5 * forca})`;
    ctx.lineWidth = Math.max(1.5, rad * 0.08);
    ctx.beginPath();
    ctx.ellipse(px, quadril - rad * 0.75, rad * 0.3, rad * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.25 * forca})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, quadril - rad * 1.6);
    ctx.lineTo(px, quadril - rad * 0.1);
    ctx.stroke();
  }
}
//@@ARQUIVO js/defesa/robos-desenho/especiais.js
/* js/defesa/robos-desenho/especiais.js
   Desenho dos robôs especiais: fantasma (manto sem pernas), divisor (duas metades) e filhote (cria do divisor).
*/

// Fantasma: espectro encapuzado, manto ondulando e olhos brilhando.
function defesaRoboFantasma(ctx, r, c) {
  const { t, rad, cor, olho, ex } = c;

  // espectro encapuzado: manto ondulando sem pernas e olhos brilhando
  const cy = -rad * 1.2 - Math.sin(t * 3 + r.fase) * rad * 0.1;

  ctx.fillStyle = defesaMisturar(cor, "#0b1020", 0.35);
  ctx.strokeStyle = cor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-rad * 0.55, cy + rad * 1.0);

  for (let i = 0; i <= 6; i += 1) {
    ctx.lineTo(-rad * 0.55 + (i / 6) * rad * 1.1, cy + rad * (0.95 + (i % 2 ? 0.28 : 0) + 0.08 * Math.sin(t * 8 + i)));
  }

  ctx.quadraticCurveTo(rad * 0.7, cy - rad * 0.2, rad * 0.05 * ex, cy - rad * 0.95);
  ctx.quadraticCurveTo(-rad * 0.7, cy - rad * 0.2, -rad * 0.55, cy + rad * 1.0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  defesaCirculo(ctx, rad * 0.05 * ex, cy - rad * 0.3, rad * 0.34, "#0b1020");
  defesaBrilho(ctx, rad * 0.05 * ex, cy - rad * 0.3, rad * 0.6, olho, 0.35);
  defesaCirculo(ctx, rad * (0.05 * ex - 0.12), cy - rad * 0.3, rad * 0.07, olho);
  defesaCirculo(ctx, rad * (0.05 * ex + 0.12), cy - rad * 0.3, rad * 0.07, olho);
}

// Divisor: duas metades coladas por uma fenda rosa que brilha, com quatro pés curtos.
function defesaRoboDivisor(ctx, r, c) {
  const { t, rad, cor, olho, passo, trote, ex } = c;

  // duas metades coladas por uma fenda rosa que brilha; quatro pés curtos
  const quadril = -rad * 0.55 - trote;
  const infla = 1 + 0.05 * Math.sin(t * 6 + r.fase);

  for (const lx of [-1, 1]) {
    const pe = Math.sin(passo + lx) * rad * 0.18;

    defesaPerna(ctx, lx * rad * 0.35, quadril, lx * rad * 0.4 + pe, 0, rad * 0.15, rad * 0.15, "#2a1a36");
  }

  defesaOval(ctx, -rad * 0.42, quadril - rad * 0.55, rad * 0.62 * infla, rad * 0.7 * infla, "#c24fa8", "#3a1030", 1.5);
  defesaOval(ctx, rad * 0.42, quadril - rad * 0.55, rad * 0.62 * infla, rad * 0.7 * infla, cor, "#3a1030", 1.5);
  defesaLinha(ctx, 0, quadril - rad * 1.2, 0, quadril - rad * 0.05, Math.max(1.5, rad * 0.07), "#fff0fb");
  defesaBrilho(ctx, 0, quadril - rad * 0.6, rad * 0.7, "#ff7ad9", 0.3 + 0.2 * Math.sin(t * 7));
  defesaOlho(ctx, rad * (0.5 * ex - 0.35 * (1 - ex)), quadril - rad * 0.7, rad * 0.14, olho);
  defesaOlho(ctx, rad * (0.8 * ex + 0.35 * (1 - ex)), quadril - rad * 0.7, rad * 0.14, olho);
}

// Filhote: cria miúda do divisor.
function defesaRoboFilhote(ctx, r, c) {
  const { rad, cor, olho, passo, trote, ex } = c;

  // cria miúda do divisor
  const quadril = -rad * 0.4 - trote;

  for (const lx of [-1, 1]) defesaPerna(ctx, lx * rad * 0.3, quadril, lx * rad * 0.3 + Math.sin(passo * 1.6 + lx) * rad * 0.3, 0, rad * 0.12, rad * 0.16, "#2a1a36");

  defesaOval(ctx, 0, quadril - rad * 0.55, rad * 0.8, rad * 0.75, cor, "#3a1030", 1.2);
  defesaOlho(ctx, rad * 0.3 * ex, quadril - rad * 0.65, rad * 0.2, olho);
}
//@@ARQUIVO js/defesa/robos-desenho/chefe.js
/* js/defesa/robos-desenho/chefe.js
   Desenho do chefe: mecha com seis patas, ombros com canhões e núcleo brilhante.
*/

// Chefe: mecha com seis patas, garras de aço, coroa de espinhos e linhas de energia na cor do chefe.
function defesaRoboChefe(ctx, r, c) {
  const { t, rad, frio, cor, olho, passo, trote, ex } = c;

  // chefe: mecha com seis patas, ombros com canhões e núcleo brilhante
  const quadril = -rad * 1.0 - trote;
  const pernas = (cp, lado2, esc) => {
    for (let i = 0; i < 3; i += 1) {
      const ph = passo * 0.7 + i * 2.1 + (lado2 > 0 ? 1.4 : 0);
      const hx = (i - 1) * rad * 0.75;

      defesaPerna(ctx, hx, quadril, hx + (i - 1) * rad * 0.35 * esc + Math.sin(ph) * rad * 0.35, -Math.max(0, Math.cos(ph)) * rad * 0.3, rad * 0.5 * esc, rad * 0.22, cp);
    }
  };

  pernas("#241540", -1, 1.1);
  defesaLinha(ctx, -rad * 0.2, quadril - rad * 1.55, rad * 1.1 * (ex ? 1 : 0.4), quadril - rad * 1.4, rad * 0.22, "#8e98b4");
  defesaOval(ctx, 0, quadril - rad * 0.55, rad * 1.0, rad * 0.95, cor, "#2a1450", 2.5);
  pernas("#3a2060", 1, 1.25);
  defesaOval(ctx, rad * 0.05 * ex, quadril - rad * 0.55, rad * 0.62, rad * 0.6, "#8a4ad0", "#2a1450", 2);
  defesaCirculo(ctx, rad * 0.05 * ex, quadril - rad * 0.55, rad * (0.3 + 0.05 * Math.sin(t * 6)), frio ? "#bff0ff" : "#ff5a7a");
  defesaLinha(ctx, rad * 0.2, quadril - rad * 1.2, rad * 1.25 * (ex ? 1 : 0.4), quadril - rad * 1.12, rad * 0.24, "#cfd8ee");
  // garras de aço nos braços, na frente do corpo
  for (const lado2 of [-1, 1]) {
    const ab = 0.5 + 0.5 * Math.sin(t * 2.4 + lado2 * 1.7 + r.fase);

    defesaPerna(ctx, rad * 0.45 * (ex ? 1 : 0.4), quadril - rad * 1.0, (ex ? 1.75 : 0.9) * rad, -rad * (0.7 + 0.1 * lado2), rad * 0.5 * lado2, rad * 0.22, lado2 < 0 ? "#241540" : "#3a2060", ab);
  }

  defesaCirculo(ctx, rad * 0.1 * ex, quadril - rad * 1.45, rad * 0.35, "#1a1030", "#4a2a80", 1.5);
  defesaOlho(ctx, rad * 0.16 * ex, quadril - rad * 1.45, rad * 0.12, olho);

  // coroa de espinhos na cor do chefe e linhas de energia pelo corpo
  for (let i = -2; i <= 2; i += 1) {
    const h = rad * (0.45 - Math.abs(i) * 0.08);

    ctx.fillStyle = cor;
    ctx.strokeStyle = "#1a1030";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rad * 0.1 * ex + i * rad * 0.16 - rad * 0.07, quadril - rad * 1.72);
    ctx.lineTo(rad * 0.1 * ex + i * rad * 0.16, quadril - rad * 1.72 - h);
    ctx.lineTo(rad * 0.1 * ex + i * rad * 0.16 + rad * 0.07, quadril - rad * 1.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.strokeStyle = defesaRgba(frio ? "#bff0ff" : cor, 0.5 + 0.3 * Math.sin(t * 4));
  ctx.lineWidth = Math.max(1, rad * 0.05);
  ctx.beginPath();
  ctx.arc(0, quadril - rad * 0.55, rad * 0.8, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
}
//@@ARQUIVO js/defesa/robos-desenho/efeitos.js
/* js/defesa/robos-desenho/efeitos.js
   Efeitos por cima do robô: fumaça, gelo, fogo, clarões, escudo, cura e a barra de vida.
*/

// Efeitos de estado: fumaça de ferido, gelo, queimadura/veneno, vulnerável, clarões, escudo de energia, desvio e cura.
function defesaRoboEfeitos(ctx, r, c) {
  const { modelo, k, t, x, y, rad, frio, cel, centro } = c;

  // robô muito ferido solta fumaça
  if (r.vida / r.vidaMax < 0.4) {
    for (let n = 0; n < 2; n += 1) {
      const f = (t * 1.3 + r.fase + n * 0.5) % 1;

      ctx.fillStyle = `rgba(60,60,70,${0.45 * (1 - f)})`;
      ctx.beginPath();
      ctx.arc(x + Math.sin(t * 6 + n) * rad * 0.4, centro - rad * (0.5 + f * 1.3), rad * (0.18 + f * 0.3), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (frio) {
    // gelo: anel no chão e névoa azul em volta do corpo
    ctx.strokeStyle = "rgba(143,217,255,0.9)";
    ctx.lineWidth = 2;
    defesaElipseNoChao(ctx, x, y, rad * 1.25);
    ctx.stroke();
    defesaBrilho(ctx, x, centro, rad * 1.5, "#8fd9ff", 0.28);
  }

  if (r.queimaTempo > 0) {
    // queimando (laranja) ou envenenado (verde)
    defesaBrilho(ctx, x, centro, rad * 1.4, r.veneno ? "#7dff4a" : "#ff7a2e", 0.3 + 0.12 * Math.sin(t * 18));
  }

  if (r.vulnTempo > 0) {
    ctx.strokeStyle = `rgba(200,120,255,${0.5 + 0.3 * Math.sin(t * 8)})`;
    ctx.lineWidth = 2;
    defesaElipseNoChao(ctx, x, y, rad * 1.5);
    ctx.stroke();
  }

  // acertado agora há pouco: clarão branco; ferido: faíscas saindo do corpo
  if (r.flash > 0) defesaBrilho(ctx, x, centro, rad * 1.1, "#ffffff", 0.6 * (r.flash / 0.1));

  // robô grande atirando numa torre: clarão na boca do canhão
  if (r.disparou > 0 && r.mira !== undefined) {
    defesaBrilho(ctx, x + Math.cos(r.mira) * rad * 1.3, centro + Math.sin(r.mira) * k * rad * 1.3, rad * 1.1, "#ff4d6d", 0.9 * (r.disparou / 0.25));
  }

  if (r.vida / r.vidaMax < 0.6 && Math.sin(t * 23 + r.fase * 5) > 0.55) {
    defesaBrilho(ctx, x + Math.sin(t * 31 + r.fase) * rad * 0.6, centro + Math.cos(t * 17 + r.fase) * rad * 0.5, rad * 0.22, "#ffe08a", 0.9);
  }

  // escudo de energia (chefe gélido): bolha em volta do corpo
  if (r.escudoMax > 0 && r.tipo !== "escudeiro" && r.escudo > 0) {
    ctx.strokeStyle = `rgba(150,215,255,${0.3 + 0.5 * (r.escudo / r.escudoMax)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, centro, rad * 1.6, 0, Math.PI * 2);
    ctx.stroke();
  }

  // desvio do zangão: risco branco; cura: anel verde que se abre no chão
  if (r.esquivou > 0) {
    ctx.strokeStyle = `rgba(255,255,255,${r.esquivou / 0.25})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + rad * 0.9, centro, rad * 0.9, Math.PI * 0.6, Math.PI * 1.4);
    ctx.stroke();
  }

  if (r.curado > 0) {
    // "+" verde sobe acima de quem acabou de ser curado por um curandeiro ou pelo chefe mestre
    const k = r.curado / 0.7;
    const py = y - rad * 2.6 - (1 - k) * cel * 0.4;
    const s = Math.max(3, cel * 0.12);

    ctx.strokeStyle = `rgba(125,255,176,${Math.min(1, k * 1.5)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - s, py);
    ctx.lineTo(x + s, py);
    ctx.moveTo(x, py - s);
    ctx.lineTo(x, py + s);
    ctx.stroke();
  }

  if (r.curou > 0) {
    const cura = modelo.cura || { raio: 2.0 };

    ctx.strokeStyle = `rgba(125,255,176,${0.7 * (r.curou / 0.5)})`;
    ctx.lineWidth = 2;
    defesaElipseNoChao(ctx, x, y, cura.raio * cel * (1 - r.curou / 0.5));
    ctx.stroke();
  }
}

// Barra de vida (e de escudo) acima do robô e o nome do chefe.
function defesaRoboBarraDeVida(ctx, r, c) {
  const { x, y, rad, altura, cel } = c;

  if (r.vida < r.vidaMax || (r.escudoMax > 0 && r.escudo < r.escudoMax) || r.chefeId) {
    const larg = Math.max(rad * 2, cel * 0.5);
    const topo = y - rad * DEFESA_ALTURA_DOS_ROBOS[r.tipo === "chefe" ? "chefe" : DEFESA_ALTURA_DOS_ROBOS[r.tipo] ? r.tipo : "soldado"] - altura;

    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(x - larg / 2 - 1, topo - 1, larg + 2, 6);
    ctx.fillStyle = r.vida / r.vidaMax > 0.4 ? "#7dffb0" : "#ff5470";
    ctx.fillRect(x - larg / 2, topo, larg * Math.max(0, r.vida / r.vidaMax), 4);

    if (r.escudoMax > 0) {
      ctx.fillStyle = "#5aa9ff";
      ctx.fillRect(x - larg / 2, topo - 4, larg * Math.max(0, r.escudo / r.escudoMax), 3);
    }

    if (r.chefeId) {
      ctx.fillStyle = r.cor;
      ctx.font = `700 ${Math.max(9, Math.round(cel * 0.2))}px monospace`;
      ctx.textAlign = "center";
      ctx.fillText(defesaNomeDoChefe(r.chefeId), x, topo - 7);
      ctx.textAlign = "start";
    }
  }
}
//@@ARQUIVO js/defesa/robos-desenho/desenhar.js
/* js/defesa/robos-desenho/desenhar.js
   Ponto de entrada do desenho dos robôs: monta o contexto comum, chama o desenho do tipo e depois os efeitos e a barra de vida.
   ROBÔS EM PÉ (câmera inclinada, 4.42.0), vistos de lado/de frente. O desenho é feito num sistema local com a origem nos
   PÉS do robô (y negativo sobe) e o robô "olhando" para +x; quando anda para a esquerda o desenho é espelhado, e
   quando anda para cima ou para baixo na tela aparece de frente (olhos no meio).
*/

// Altura aproximada de cada robô (em raios), para a barra de vida
const DEFESA_ALTURA_DOS_ROBOS = { batedor: 2.6, zangao: 2.4, soldado: 2.8, tanque: 2.5, chefe: 3.3, escudeiro: 2.8, curandeiro: 2.8, fantasma: 2.9, divisor: 2.3, filhote: 2.1 };

// Desenha um robô na tela (r = robô, cel = tamanho da célula, ox/oy = deslocamento do mapa).
function defesaDesenharRobo(ctx, r, cel, ox, oy) {
  const modelo = DEFESA_ROBOS[r.tipo];
  const k = DEFESA_VISTA.inclinacao;
  const t = defesaJogo.relogio;
  const x = ox + r.x * cel;
  const y = oy + r.y * cel * k;
  const rad = modelo.raio * cel;
  const frio = r.lentoTempo > 0;
  const cor = r.cor || modelo.cor;
  const olho = frio ? "#bff0ff" : "#ff2e63";
  const passo = r.d * 3.2 + r.fase;
  const cosA = Math.cos(r.ang);
  const lado = cosA < 0 ? -1 : 1;
  const frontal = Math.abs(cosA) < 0.35 ? 0 : 1;          // andando para cima/baixo: olhos no meio
  const voa = Boolean(modelo.voa);
  const altura = voa ? rad * (1.2 + 0.12 * Math.sin(t * 5 + r.fase)) : 0;
  const trote = voa ? 0 : Math.abs(Math.sin(passo)) * rad * 0.07;

  // sombra no chão (menor e mais fraca para quem voa)
  defesaNoChao(ctx, x, y, () => {
    if (voa) defesaSombraSuave(ctx, 0, 0, rad * 0.9, 0.32);
    else defesaSombraSuave(ctx, rad * 0.1, rad * 0.1, rad * 1.5, 0.55);
  });

  ctx.save();
  ctx.globalAlpha = r.oculto ? 0.2 + 0.08 * Math.sin(t * 14) : modelo.furtivo ? 0.9 : 1;     // furtivo: some e reaparece
  ctx.translate(x, y);
  ctx.scale(lado, 1);
  defesaRotacao = 0;

  const ex = frontal ? 1 : 0;                              // 1: olhos para a frente (+x), 0: de frente para quem joga

  // contexto comum entregue às funções de cada tipo
  const c = { modelo, k, t, x, y, rad, frio, cor, olho, passo, cosA, lado, frontal, voa, altura, trote, ex, cel, ox, oy };

  if (r.tipo === "batedor") defesaRoboBatedor(ctx, r, c);
  else if (r.tipo === "zangao") defesaRoboZangao(ctx, r, c);
  else if (r.tipo === "soldado") defesaRoboSoldado(ctx, r, c);
  else if (r.tipo === "tanque") defesaRoboTanque(ctx, r, c);
  else if (r.tipo === "escudeiro" || r.tipo === "curandeiro") defesaRoboApoio(ctx, r, c);
  else if (r.tipo === "fantasma") defesaRoboFantasma(ctx, r, c);
  else if (r.tipo === "divisor") defesaRoboDivisor(ctx, r, c);
  else if (r.tipo === "filhote") defesaRoboFilhote(ctx, r, c);
  else defesaRoboChefe(ctx, r, c);


  ctx.restore();
  ctx.globalAlpha = 1;
  defesaRotacao = 0;

  const centro = y - altura - rad * 1.1;

  c.centro = centro;
  defesaRoboEfeitos(ctx, r, c);
  defesaRoboBarraDeVida(ctx, r, c);
}
