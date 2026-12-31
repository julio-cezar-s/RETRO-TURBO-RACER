//@@ARQUIVO js/labirinto/dados.js
/* js/labirinto/dados.js
   LABIRINTO SOMBRIO (4.33.0): constantes do jogo de terror em primeira pessoa.
   Um labirinto gerado a cada nível, com corredores estreitos (1 bloco) e largos (3 blocos), três chaves para achar,
   uma lanterna que gasta pilha e uma criatura que patrulha e caça pelo som e pela visão.
*/

const LAB = {
  tela: {
    alturaInterna: 300,       // altura mínima do desenho 3D (pixels)
    alturaMaxima: 640,        // e a máxima: o 3D acompanha o tamanho da tela até aqui
    larguraMaxima: 1100,
    qualidadeMinima: 0.55,    // a qualidade adaptativa nunca desce abaixo disto
    campoDeVisao: 0.68,       // comprimento do "plano da câmera" (≈ 68° de abertura)
  },
  mapa: {
    passo: 4,                 // cada célula do labirinto ocupa 4 blocos (3 de sala + 1 de parede)
    chanceSalaLarga: 0.38,    // célula em forma de sala 3×3
    chancePassagemLarga: 0.3, // passagem de 3 blocos de largura (0.75 se as duas salas são largas)
    chanceLaco: 0.1,          // caminhos extras (o labirinto deixa de ser "perfeito")
    celulasNivel1: 7,
    celulasMaximas: 15,
  },
  jogador: {
    raio: 0.24,
    andar: 2.45,
    correr: 4.1,
    giroTeclas: 2.3,          // rad/s
    sensibilidadeMouse: 0.0023,
    sensibilidadeToque: 0.0052,
    folegoMax: 100,
    folegoGasto: 28,
    folegoRecupera: 15,
    folegoMinimoParaCorrer: 12,
  },
  lanterna: {
    bateriaMax: 100,
    gasto: 1.55,              // % por segundo com a lanterna ligada
    pilha: 45,                // % recuperados por pilha
    fracaAbaixoDe: 22,        // % em que a luz começa a piscar
  },
  monstro: {
    patrulha: 1.3,
    cacada: 2.3,
    aumentoPorNivel: 0.13,    // +13% de velocidade por nível
    audicaoParado: 2.5,       // alcance (em blocos de caminho) com que ele ouve o jogador
    audicaoAndando: 5.5,
    audicaoCorrendo: 10,
    visao: 11,
    visaoSemLanterna: 6,
    perdeDepois: 6,           // segundos caçando sem sentir o jogador até desistir
    captura: 0.62,
    atualizaCaminho: 0.3,     // segundos entre cálculos do mapa de distâncias
    procura: 1.7,             // velocidade ao procurar o jogador que ela perdeu (4.39.0)
    procuraTempo: 9,          // segundos procurando perto do último lugar em que sentiu o jogador
    perdeEscondido: 3,        // com o jogador escondido o rastro se perde 3x mais rápido
    farejaAlcance: 1.8,       // perto assim do esconderijo, ela pode farejar quem está dentro
    farejaChance: 0.22,       // chance por segundo de achar o esconderijo ao farejar
  },
  pulo: {
    impulso: 2.9,             // velocidade inicial do pulo (altura dos pés: ~0,6 do pé-direito)
    gravidade: 9,
    efeitoNaCamera: 0.55,     // quanto da altura do pulo a câmera acompanha (não passa da altura da parede)
    toleranciaDeSubida: 0.03, // folga ao passar por cima de um móvel baixo
  },
  isca: {
    quantidade: 2,            // iscas no começo de cada nível
    maximo: 4,                // e o mais que se carrega (ganha uma a cada chave)
    alcance: 7,               // blocos de distância do arremesso
    voo: 0.55,                // segundos no ar
    permanece: 8,             // segundos que o objeto fica no chão (só visual)
    ouvidoAlcance: 20,        // a criatura ouve o barulho até esta distância de caminho
    velocidade: 2,            // velocidade dela indo conferir o barulho (x fator do nível)
  },
  esconderijo: {
    tipos: [6, 7],            // armário e cama velha
    alcance: 1.0,             // distância da borda do móvel para poder se esconder
    anguloMaximo: 1.0,        // rad: o móvel precisa estar mais ou menos na frente
    descansoAoSair: 1.2,      // segundos até poder se esconder de novo
    vistaMaxima: 10,          // se ela está caçando e te vê a esta distância ao entrar, sabe onde você está
    minimoPorNivel: 0.5,      // esconderijos garantidos = células do nível x isto (mínimo 2)
  },
  itens: {
    chaves: 3,
    raioDePegar: 0.55,
  },
};

// Dificuldade pelo nível: labirinto maior, criatura mais rápida, uma chave a mais a partir do nível 4
function labConfigDoNivel(nivel) {
  return {
    celulas: Math.min(LAB.mapa.celulasMaximas, LAB.mapa.celulasNivel1 + (nivel - 1)),
    chaves: LAB.itens.chaves + (nivel >= 4 ? 1 : 0),
    pilhas: Math.max(3, Math.floor((LAB.mapa.celulasNivel1 + nivel) * 0.55)),
    fatorMonstro: 1 + LAB.monstro.aumentoPorNivel * (nivel - 1),
  };
}
//@@ARQUIVO js/labirinto/mapa.js
/* js/labirinto/mapa.js
   GERADOR DO LABIRINTO e busca de caminhos.
   O mapa é uma grade de blocos (0 = chão, 1 = parede, 2 = porta de saída). Cada célula do labirinto tem 3×3 blocos
   de sala e 1 bloco de parede entre as células. O labirinto "perfeito" (um só caminho entre dois pontos) sai de uma
   busca em profundidade; depois entram caminhos extras e a largura é sorteada: salas 3×3 e passagens de 1 ou 3 blocos,
   por isso há corredores apertados e salões largos no mesmo mapa.
*/

function labAleatorio(semente) {
  let a = semente >>> 0;

  return function () {
    a = (a + 0x6d2b79f5) >>> 0;

    let t = a;

    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function labVizinhasDaCelula(c, n) {
  const x = c % n;
  const y = Math.floor(c / n);
  const r = [];

  if (x > 0) r.push(c - 1);
  if (x < n - 1) r.push(c + 1);
  if (y > 0) r.push(c - n);
  if (y < n - 1) r.push(c + n);

  return r;
}

function labGerarMapa(celulas, semente, chavesPedidas, pilhasPedidas) {
  const rnd = labAleatorio(semente);
  const passo = LAB.mapa.passo;
  const n = celulas;
  const tam = n * passo + 1;
  const tiles = new Uint8Array(tam * tam).fill(1);
  const larga = [];

  for (let i = 0; i < n * n; i++) larga.push(rnd() < LAB.mapa.chanceSalaLarga);

  // Labirinto perfeito (busca em profundidade)
  const visitada = new Uint8Array(n * n);
  const arestas = [];
  const ligadas = new Set();
  const chave = (a, b) => (a < b ? a + "-" + b : b + "-" + a);
  const pilha = [0];

  visitada[0] = 1;

  while (pilha.length) {
    const c = pilha[pilha.length - 1];
    const livres = labVizinhasDaCelula(c, n).filter((v) => !visitada[v]);

    if (!livres.length) {
      pilha.pop();
      continue;
    }

    const v = livres[Math.floor(rnd() * livres.length)];

    visitada[v] = 1;
    arestas.push([c, v]);
    ligadas.add(chave(c, v));
    pilha.push(v);
  }

  // Caminhos extras: dão voltas e fugas
  for (let c = 0; c < n * n; c++) {
    for (const v of labVizinhasDaCelula(c, n)) {
      if (v > c && !ligadas.has(chave(c, v)) && rnd() < LAB.mapa.chanceLaco) {
        arestas.push([c, v]);
        ligadas.add(chave(c, v));
      }
    }
  }

  const cx = (c) => (c % n) * passo + 2;
  const cy = (c) => Math.floor(c / n) * passo + 2;
  const cavar = (x, y) => { tiles[y * tam + x] = 0; };
  const grau = new Uint8Array(n * n);

  for (let c = 0; c < n * n; c++) {
    cavar(cx(c), cy(c));

    if (larga[c]) {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) cavar(cx(c) + dx, cy(c) + dy);
    }
  }

  for (const [a, b] of arestas) {
    const dupla = larga[a] && larga[b];
    const largura3 = rnd() < (dupla ? 0.75 : LAB.mapa.chancePassagemLarga);
    const faixa = largura3 ? [-1, 0, 1] : [0];

    grau[a]++;
    grau[b]++;

    if (cy(a) === cy(b)) {
      for (let x = Math.min(cx(a), cx(b)); x <= Math.max(cx(a), cx(b)); x++) for (const f of faixa) cavar(x, cy(a) + f);
    } else {
      for (let y = Math.min(cy(a), cy(b)); y <= Math.max(cy(a), cy(b)); y++) for (const f of faixa) cavar(cx(a) + f, y);
    }
  }

  const mapa = { tam, tiles, celulas: n, passo, tipos: null, inicio: null, porta: null, chaves: [], pilhas: [], celulaDoMonstro: 0 };
  const centro = (c) => ({ x: cx(c) + 0.5, y: cy(c) + 0.5 });
  const dist = labDistancias(mapa, cx(0), cy(0));
  const distCel = (c) => dist[cy(c) * tam + cx(c)];

  mapa.inicio = { x: cx(0) + 0.5, y: cy(0) + 0.5, angulo: 0 };

  // Porta de saída: numa parede ao lado da célula mais distante (com um nicho de 1 bloco, se a célula for estreita)
  const ordem = [];

  for (let c = 1; c < n * n; c++) ordem.push(c);
  ordem.sort((a, b) => distCel(b) - distCel(a));

  const direcoes = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let celulaDaPorta = -1;

  for (const c of ordem) {
    const livres = direcoes.filter(([dx, dy]) => tiles[(cy(c) + dy * 2) * tam + cx(c) + dx * 2] === 1);

    if (!livres.length) continue;

    const [dx, dy] = livres[Math.floor(rnd() * livres.length)];

    cavar(cx(c) + dx, cy(c) + dy);
    tiles[(cy(c) + dy * 2) * tam + cx(c) + dx * 2] = 2;
    mapa.porta = { tx: cx(c) + dx * 2, ty: cy(c) + dy * 2, x: cx(c) + dx * 2 + 0.5, y: cy(c) + dy * 2 + 0.5 };
    celulaDaPorta = c;
    break;
  }

  // Tipos de parede: regiões de tijolo, pedra e pedra úmida; sangue raro, só onde se vê do chão
  mapa.tipos = new Uint8Array(tam * tam);

  for (let y = 0; y < tam; y++) {
    for (let x = 0; x < tam; x++) {
      const i = y * tam + x;

      if (tiles[i] === 2) {
        mapa.tipos[i] = 5;
      } else if (tiles[i] === 1) {
        let t = 1 + ((((x >> 2) * 7 + (y >> 2) * 13 + ((x + y) >> 4)) % 3 + 3) % 3);
        const aberto = x > 0 && tiles[i - 1] === 0 || x < tam - 1 && tiles[i + 1] === 0 || y > 0 && tiles[i - tam] === 0 || y < tam - 1 && tiles[i + tam] === 0;

        if (aberto && rnd() < 0.05) t = 4;

        mapa.tipos[i] = t;
      }
    }
  }

  // Itens: as chaves ficam longe do começo, afastadas entre si e de preferência em becos sem saída
  const candidatas = ordem.filter((c) => c !== celulaDaPorta && distCel(c) > distCel(ordem[0]) * 0.3);
  const becos = candidatas.filter((c) => grau[c] === 1);
  const preferidas = becos.concat(candidatas.filter((c) => grau[c] !== 1));
  const escolhidas = [];
  const longe = (a, b) => Math.abs((a % n) - (b % n)) + Math.abs(Math.floor(a / n) - Math.floor(b / n)) >= 3;

  for (let tentativa = 0; tentativa < 3 && escolhidas.length < chavesPedidas; tentativa++) {
    const lista = preferidas.slice().sort(() => rnd() - 0.5);

    for (const c of lista) {
      if (escolhidas.length >= chavesPedidas) break;
      if (!escolhidas.includes(c) && escolhidas.every((o) => longe(c, o) || tentativa > 0)) escolhidas.push(c);
    }
  }

  escolhidas.forEach((c) => mapa.chaves.push({ ...centro(c), pego: false }));

  const resto = [];

  for (let c = 1; c < n * n; c++) if (!escolhidas.includes(c)) resto.push(c);

  resto.sort(() => rnd() - 0.5);
  resto.slice(0, pilhasPedidas).forEach((c) => mapa.pilhas.push({ ...centro(c), pego: false }));

  // A criatura nasce numa célula bem longe do começo
  const longeDoInicio = ordem.filter((c) => distCel(c) > distCel(ordem[0]) * 0.55 && c !== celulaDaPorta);

  mapa.celulaDoMonstro = longeDoInicio.length ? longeDoInicio[Math.floor(rnd() * longeDoInicio.length)] : ordem[0];
  mapa.monstroInicio = centro(mapa.celulaDoMonstro);
  mapa.maiorDistancia = distCel(ordem[0]);

  // Móveis jogados nas salas largas: sempre nos cantos, nunca no meio (onde ficam chaves, pilhas e o caminho)
  mapa.moveis = [];

  const cantos = [[-1, -1], [1, -1], [-1, 1], [1, 1]];

  for (let c = 1; c < n * n; c++) {
    if (!larga[c] || c === celulaDaPorta || rnd() > 0.6) continue;

    const quantos = rnd() < 0.35 ? 2 : 1;
    const usados = cantos.slice().sort(() => rnd() - 0.5).slice(0, quantos);

    for (const [dx, dy] of usados) {
      mapa.moveis.push({
        x: cx(c) + dx + 0.5 + (rnd() - 0.5) * 0.3,
        y: cy(c) + dy + 0.5 + (rnd() - 0.5) * 0.3,
        tipo: 0,
        ang: rnd() * Math.PI * 2,   // giro fixo no mundo: o móvel não vira para quem olha
      });
      const mv = mapa.moveis[mapa.moveis.length - 1];

      mv.tipo = Math.floor(rnd() * 8);
      mv.r = LAB_RAIO_DOS_MOVEIS[mv.tipo];
    }
  }

  // Esconderijos garantidos (4.39.0): se o sorteio deu poucos armários e camas, troca alguns móveis por eles
  const ehEsconderijo = (mv) => LAB.esconderijo.tipos.includes(mv.tipo);
  const minimo = Math.max(2, Math.floor(n * LAB.esconderijo.minimoPorNivel));
  const candidatos = mapa.moveis.filter((mv) => !ehEsconderijo(mv)).sort(() => rnd() - 0.5);
  let quantos = mapa.moveis.filter(ehEsconderijo).length;

  while (quantos < minimo && candidatos.length) {
    const mv = candidatos.pop();

    mv.tipo = LAB.esconderijo.tipos[Math.floor(rnd() * LAB.esconderijo.tipos.length)];
    mv.r = LAB_RAIO_DOS_MOVEIS[mv.tipo];
    quantos++;
  }

  if (typeof labColocarQuadros === "function") labColocarQuadros(mapa, semente);

  return mapa;
}

function labSolido(mapa, x, y) {
  const tx = Math.floor(x);
  const ty = Math.floor(y);

  if (tx < 0 || ty < 0 || tx >= mapa.tam || ty >= mapa.tam) return true;

  return mapa.tiles[ty * mapa.tam + tx] !== 0;
}

// Distância de caminho (em blocos) de um ponto a todos os blocos livres; -1 onde não chega
function labDistancias(mapa, ox, oy) {
  const tam = mapa.tam;
  const dist = new Int32Array(tam * tam).fill(-1);
  const fila = new Int32Array(tam * tam);
  let ini = 0;
  let fim = 0;
  const o = oy * tam + ox;

  if (mapa.tiles[o] !== 0) return dist;

  dist[o] = 0;
  fila[fim++] = o;

  while (ini < fim) {
    const i = fila[ini++];
    const x = i % tam;
    const y = (i - x) / tam;
    const d = dist[i] + 1;

    if (x > 0 && dist[i - 1] < 0 && mapa.tiles[i - 1] === 0) { dist[i - 1] = d; fila[fim++] = i - 1; }
    if (x < tam - 1 && dist[i + 1] < 0 && mapa.tiles[i + 1] === 0) { dist[i + 1] = d; fila[fim++] = i + 1; }
    if (y > 0 && dist[i - tam] < 0 && mapa.tiles[i - tam] === 0) { dist[i - tam] = d; fila[fim++] = i - tam; }
    if (y < tam - 1 && dist[i + tam] < 0 && mapa.tiles[i + tam] === 0) { dist[i + tam] = d; fila[fim++] = i + tam; }
  }

  return dist;
}

// Há linha reta livre (sem paredes) entre dois pontos?
function labLinhaLivre(mapa, x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const passos = Math.ceil(Math.hypot(dx, dy) / 0.15);

  for (let i = 1; i < passos; i++) {
    if (labSolido(mapa, x0 + (dx * i) / passos, y0 + (dy * i) / passos)) return false;
  }

  return true;
}
//@@ARQUIVO js/labirinto/texturas/base.js
/* js/labirinto/texturas/base.js
   LABIRINTO: ferramentas das texturas: tamanho (128x128), ruído repetível, empacotar cor e criar uma textura a partir de uma função.
*/

const LAB_TEX = 128;

// Número pseudoaleatório fixo (0 a 1) para o ponto (x, y) e a semente s: o mesmo ponto sempre dá o mesmo valor
function labHash(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0;

  h = Math.imul(h ^ (h >>> 13), 1274126177);

  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Ruído de valor que se repete a cada 128 pixels (a textura emenda sem costura); "c" = tamanho da célula em pixels
function labRuido(x, y, c, s) {
  const n = LAB_TEX / c;
  const gx = x / c;
  const gy = y / c;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  let fx = gx - ix;
  let fy = gy - iy;

  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);

  const x0 = ((ix % n) + n) % n;
  const y0 = ((iy % n) + n) % n;
  const x1 = (x0 + 1) % n;
  const y1 = (y0 + 1) % n;
  const a = labHash(x0, y0, s);
  const b = labHash(x1, y0, s);
  const d = labHash(x0, y1, s);
  const e = labHash(x1, y1, s);

  return a + (b - a) * fx + (d - a) * fy + (a - b - d + e) * fx * fy;
}

// Ruído em camadas (grande + médio + fino) que dá o aspecto de pedra, sujeira e manchas
function labFbm(x, y, s) {
  return labRuido(x, y, 32, s) * 0.45 + labRuido(x, y, 16, s + 1) * 0.3 + labRuido(x, y, 8, s + 2) * 0.17 + labRuido(x, y, 4, s + 3) * 0.08;
}

// Junta r, g, b (0 a 255) num único número de pixel, cortando os valores que passam do limite
function labEmpacotar(r, g, b) {
  r = r < 0 ? 0 : r > 255 ? 255 : r | 0;
  g = g < 0 ? 0 : g > 255 ? 255 : g | 0;
  b = b < 0 ? 0 : b > 255 ? 255 : b | 0;

  return (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
}

// Cria uma textura 128x128: chama "funcao(x, y)" para cada pixel e guarda a cor devolvida [r, g, b]
function labFazerTextura(funcao) {
  const t = new Uint32Array(LAB_TEX * LAB_TEX);

  for (let y = 0; y < LAB_TEX; y++) {
    for (let x = 0; x < LAB_TEX; x++) {
      const c = funcao(x, y);

      t[y * LAB_TEX + x] = labEmpacotar(c[0], c[1], c[2]);
    }
  }

  return t;
}
//@@ARQUIVO js/labirinto/texturas/paredes.js
/* js/labirinto/texturas/paredes.js
   LABIRINTO: texturas das paredes de tijolo (com ou sem sangue) e de pedra (seca ou úmida).
*/

// Parede de tijolo; "sangue" liga as manchas vermelhas escorrendo
function labTexTijolo(cor, semente, sangue) {
  return labFazerTextura((x, y) => {
    const linha = y >> 4;
    const xx = (x + (linha & 1 ? 16 : 0)) % LAB_TEX;
    const tijolo = (xx >> 5) + linha * 4;
    const lx = xx & 31;
    const ly = y & 15;
    const grao = labFbm(x, y, semente);
    let f;
    let r;
    let g;
    let b;

    if (lx < 2 || ly < 2) {
      f = 0.55 + grao * 0.5;
      r = 62 * f;
      g = 58 * f;
      b = 54 * f;
    } else {
      f = 0.72 + labHash(tijolo, 7, semente) * 0.5;
      f *= 0.7 + grao * 0.6;

      if (lx < 4 || ly < 4) f *= 0.86;
      if (lx > 28 || ly > 13) f *= 0.9;

      r = cor[0] * f;
      g = cor[1] * f;
      b = cor[2] * f;

      if (labHash(x, y, semente + 9) > 0.96) {
        r *= 0.7;
        g *= 0.7;
        b *= 0.7;
      }
    }

    if (sangue) {
      const comprimento = 20 + labHash(x >> 2, 3, semente) * 90;
      const sk = labHash(x >> 2, 11, semente);

      if (sk > 0.45 && y < comprimento) {
        const forca = Math.min(1, (comprimento - y) / 30 + 0.3) * (0.7 + grao * 0.5);

        r = r * (1 - forca) + 120 * forca;
        g = g * (1 - forca) + 8 * forca;
        b = b * (1 - forca) + 10 * forca;
      }
    }

    return [r, g, b];
  });
}

// Parede de pedra em blocos; "umida" deixa mais escura, com brilho e limo
function labTexPedra(umida) {
  return labFazerTextura((x, y) => {
    const linha = y >> 5;
    const xx = (x + (linha & 1 ? 32 : 0)) % LAB_TEX;
    const bloco = (xx >> 6) + linha * 2;
    const lx = xx & 63;
    const ly = y & 31;
    const grao = labFbm(x, y, 21);
    let f = 0.62 + labHash(bloco, 5, 21) * 0.28;
    let r;
    let g;
    let b;

    f *= 0.6 + grao * 0.8;

    if (lx < 2 || ly < 2) f *= 0.45;
    else if (lx < 4 || ly < 4) f *= 0.8;

    r = 104 * f;
    g = 106 * f;
    b = 112 * f;

    if (umida) {
      const veio = labRuido(x * 3, y, 32, 31);
      const escorre = Math.max(0, veio - 0.42) * 2.4 * (0.4 + y / LAB_TEX);
      const musgo = labFbm(x, y + 40, 41) > 0.58 ? 0.55 : 0;
      const m = Math.min(1, escorre * 0.8 + musgo);

      r = r * (1 - m * 0.5) - m * 12;
      g = g * (1 - m * 0.2) + m * 10;
      b = b * (1 - m * 0.45) - m * 8;
      r *= 1 - escorre * 0.35;
      g *= 1 - escorre * 0.25;
      b *= 1 - escorre * 0.25;
    }

    return [r, g, b];
  });
}
//@@ARQUIVO js/labirinto/texturas/porta.js
/* js/labirinto/texturas/porta.js
   LABIRINTO: textura da porta de saída (madeira com ferragens e fechadura).
*/

// Porta de madeira reforçada com tiras de ferro, usada como saída do nível
function labTexPorta() {
  return labFazerTextura((x, y) => {
    const tabua = x >> 4;
    const lx = x & 15;
    const veio = labRuido(x * 4, y, 64, 51) * 0.6 + labRuido(x * 6, y * 0.4, 32, 52) * 0.4;
    let f = 0.7 + labHash(tabua, 2, 50) * 0.4;
    let r;
    let g;
    let b;

    f *= 0.65 + veio * 0.7;

    if (lx < 1 || lx > 14) f *= 0.4;

    r = 112 * f;
    g = 70 * f;
    b = 38 * f;

    // Faixas de ferro e rebites
    const faixa = (y > 18 && y < 32) || (y > 96 && y < 110);

    if (faixa) {
      const brilho = 0.55 + labRuido(x, y, 8, 53) * 0.6;

      r = 52 * brilho;
      g = 54 * brilho;
      b = 58 * brilho;

      if ((x % 16 === 8) && (y === 25 || y === 103)) {
        r = 130;
        g = 130;
        b = 135;
      }
    }

    // Placa da fechadura com um brilho dourado
    const dx = x - 64;
    const dy = y - 64;
    const d = Math.hypot(dx, dy);

    if (d < 13) {
      const brilho = 0.7 + (1 - d / 13) * 0.6;

      r = 190 * brilho;
      g = 150 * brilho;
      b = 50 * brilho;

      if (Math.hypot(dx, dy + 2) < 3.4 || (Math.abs(dx) < 1.8 && dy > 0 && dy < 9)) {
        r = 8;
        g = 6;
        b = 6;
      }
    }

    return [r, g, b];
  });
}
//@@ARQUIVO js/labirinto/texturas/chao-teto.js
/* js/labirinto/texturas/chao-teto.js
   LABIRINTO: texturas do chão (lajota suja) e do teto (concreto manchado).
*/

// Chão de lajotas gastas e sujas
function labTexChao() {
  return labFazerTextura((x, y) => {
    const lx = x & 31;
    const ly = y & 31;
    const ladrilho = (x >> 5) + (y >> 5) * 4;
    const grao = labFbm(x, y, 61);
    let f = 0.55 + labHash(ladrilho, 1, 61) * 0.35;

    f *= 0.55 + grao * 0.9;

    if (lx < 2 || ly < 2) f *= 0.4;
    else if (lx > 29 || ly > 29) f *= 0.8;

    // manchas escuras e poças
    const mancha = labFbm(x * 0.7, y * 0.7, 66);

    if (mancha > 0.62) f *= 0.55;

    return [88 * f, 84 * f, 80 * f];
  });
}

// Teto escuro e manchado
function labTexTeto() {
  return labFazerTextura((x, y) => {
    const grao = labFbm(x, y, 71);
    let f = 0.45 + grao * 0.8;
    let r = 70 * f;
    let g = 66 * f;
    let b = 62 * f;

    if ((y & 63) < 6) {
      const madeira = 0.5 + labRuido(x * 3, y, 32, 72) * 0.6;

      r = 70 * madeira;
      g = 44 * madeira;
      b = 26 * madeira;
    }

    if (labFbm(x * 0.8, y * 0.8, 74) > 0.64) {
      r *= 0.6;
      g *= 0.7;
      b *= 0.6;
    }

    return [r, g, b];
  });
}
//@@ARQUIVO js/labirinto/texturas/montagem.js
/* js/labirinto/texturas/montagem.js
   LABIRINTO: monta o conjunto de texturas e de figuras do jogo (paredes, chão, teto, quadros, móveis, criatura, chave e pilha) e converte um canvas em figura.
*/

// Cria todas as texturas do labirinto, uma única vez: paredes (índice = tipo da parede), chão, teto, quadros e madeiras dos móveis
function labCriarTexturas() {
  return {
    paredes: [
      null,
      labTexTijolo([120, 62, 48], 11, false),
      labTexPedra(false),
      labTexPedra(true),
      labTexTijolo([112, 62, 50], 13, true),
      labTexPorta(),
    ],
    chao: labTexChao(),
    teto: labTexTeto(),
    quadros: typeof labCriarQuadros === "function" ? labCriarQuadros() : [],
    madeiras: typeof labCriarTexturasDeMoveis === "function" ? labCriarTexturasDeMoveis() : [],
  };
}

// ----- Figuras (sprites): desenhadas num canvas escondido e guardadas como pixels -----

// Lê os pixels de um canvas e marca quais brilham no escuro (a função "ehLuminoso" decide por cor)
function labCanvasParaSprite(canvas, ehLuminoso) {
  const w = canvas.width;
  const h = canvas.height;
  const dados = canvas.getContext("2d").getImageData(0, 0, w, h).data;
  const px = new Uint32Array(dados.buffer.slice(0));
  const luz = new Uint8Array(w * h);

  for (let i = 0; i < px.length; i++) {
    const c = px[i];
    const r = c & 255;
    const g = (c >>> 8) & 255;
    const b = (c >>> 16) & 255;

    if (ehLuminoso(r, g, b)) luz[i] = 1;
  }

  return { w, h, px, luz };
}

// Cria todas as figuras do jogo (criatura, chave, pilha e rosto do susto), uma única vez
function labCriarFiguras() {
  return { criatura: labDesenharCriatura(), chave: labDesenharChave(), pilha: labDesenharPilha(), rosto: labDesenharRostoDoSusto() };
}
//@@ARQUIVO js/labirinto/texturas/criatura-corpo.js
/* js/labirinto/texturas/criatura-corpo.js
   LABIRINTO: figura da criatura (1/2): corpo, costelas, trapos e braços, cada parte numa função que desenha no canvas "g".
*/

// Corpo descarnado, cinza-pálido, com a silhueta das pernas
function labCriaturaCorpo(g) {
  // corpo descarnado, cinza-pálido, com costelas aparentes e trapos escuros
  const corpo = g.createLinearGradient(0, 40, 0, 256);

  corpo.addColorStop(0, "#9a9187");
  corpo.addColorStop(0.45, "#6d655e");
  corpo.addColorStop(1, "#2c2723");
  g.fillStyle = corpo;

  g.beginPath();
  g.moveTo(64, 58);
  g.bezierCurveTo(42, 66, 38, 96, 42, 130);
  g.bezierCurveTo(34, 170, 40, 210, 32, 252);
  g.lineTo(54, 252);
  g.lineTo(59, 190);
  g.lineTo(69, 190);
  g.lineTo(74, 252);
  g.lineTo(96, 252);
  g.bezierCurveTo(88, 210, 94, 170, 86, 130);
  g.bezierCurveTo(90, 96, 86, 66, 64, 58);
  g.closePath();
  g.fill();
}

// Costelas e veias vermelhas no tronco
function labCriaturaCostelas(g) {
  // costelas e veias
  g.strokeStyle = "rgba(25,15,15,0.75)";
  g.lineWidth = 2;

  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(64, 84 + i * 9);
    g.quadraticCurveTo(50, 88 + i * 9, 44, 82 + i * 9);
    g.moveTo(64, 84 + i * 9);
    g.quadraticCurveTo(78, 88 + i * 9, 84, 82 + i * 9);
    g.stroke();
  }

  g.strokeStyle = "rgba(120,20,25,0.6)";
  g.lineWidth = 1.2;

  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.moveTo(56 + i * 4, 66);
    g.bezierCurveTo(50 + i * 6, 100, 66 - i * 3, 130, 58 + i * 3, 170);
    g.stroke();
  }
}

// Trapos escuros da cintura para baixo
function labCriaturaTrapos(g) {
  // trapos da cintura para baixo
  g.fillStyle = "#17110f";
  g.beginPath();
  g.moveTo(38, 150);
  g.lineTo(92, 150);
  g.lineTo(96, 200);
  g.lineTo(88, 188);
  g.lineTo(82, 214);
  g.lineTo(72, 190);
  g.lineTo(62, 220);
  g.lineTo(54, 190);
  g.lineTo(44, 212);
  g.lineTo(36, 190);
  g.closePath();
  g.fill();
}

// Braços longos até os joelhos, com dedos em garra
function labCriaturaBracos(g) {
  // braços longos até os joelhos, dedos em garra
  g.lineCap = "round";

  for (const lado of [-1, 1]) {
    const x0 = 64 + lado * 26;

    g.strokeStyle = "#7d746b";
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(x0, 82);
    g.bezierCurveTo(64 + lado * 54, 120, 64 + lado * 52, 170, 64 + lado * 46, 214);
    g.stroke();

    g.strokeStyle = "#a79d90";
    g.lineWidth = 2.6;

    for (let d = -1; d <= 1; d++) {
      g.beginPath();
      g.moveTo(64 + lado * 46, 214);
      g.quadraticCurveTo(64 + lado * 46 + d * 6, 232, 64 + lado * 46 + d * 7 + lado * 2, 247);
      g.stroke();
    }
  }
}
//@@ARQUIVO js/labirinto/texturas/criatura-rosto.js
/* js/labirinto/texturas/criatura-rosto.js
   LABIRINTO: figura da criatura (2/2): cabeça, órbitas, boca, olhos, granulado e a função que monta tudo.
*/

// Cabeça alongada, branca-doentia
function labCriaturaCabeca(g) {
  // cabeça alongada, branca-doentia
  const rosto = g.createRadialGradient(64, 38, 3, 64, 40, 36);

  rosto.addColorStop(0, "#e6e0d2");
  rosto.addColorStop(0.65, "#b3aa9b");
  rosto.addColorStop(1, "#5b524a");
  g.fillStyle = rosto;
  g.beginPath();
  g.ellipse(64, 40, 21, 35, -0.06, 0, Math.PI * 2);
  g.fill();
}

// Órbitas fundas dos olhos
function labCriaturaOrbitas(g) {
  // órbitas fundas
  g.fillStyle = "#0b0304";
  g.beginPath();
  g.ellipse(54, 34, 7.5, 10, -0.28, 0, Math.PI * 2);
  g.ellipse(74, 34, 7.5, 10, 0.28, 0, Math.PI * 2);
  g.fill();
}

// Boca escancarada com dentes
function labCriaturaBoca(g) {
  // boca escancarada com dentes
  g.fillStyle = "#1a0305";
  g.beginPath();
  g.moveTo(48, 54);
  g.quadraticCurveTo(64, 92, 80, 54);
  g.quadraticCurveTo(64, 62, 48, 54);
  g.fill();
  g.fillStyle = "#efe7d2";

  for (let i = 0; i < 7; i++) {
    const x = 50 + i * 4.6;

    g.beginPath();
    g.moveTo(x - 1.6, 56);
    g.lineTo(x + 1.6, 56);
    g.lineTo(x, 56 + 6 + (i % 2) * 3);
    g.fill();
  }
}

// Olhos acesos (vermelho vivo, marcados como luminosos) com brilho em volta
function labCriaturaOlhos(g) {
  // olhos acesos (vermelho vivo: marcados como luminosos) com brilho em volta
  const halo = g.createRadialGradient(54, 34, 1, 54, 34, 10);

  halo.addColorStop(0, "rgba(255,60,40,1)");
  halo.addColorStop(1, "rgba(255,60,40,0)");
  g.fillStyle = halo;
  g.beginPath();
  g.arc(54, 34, 10, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(74, 34, 10, 0, Math.PI * 2);
  g.fillStyle = (() => {
    const h2 = g.createRadialGradient(74, 34, 1, 74, 34, 10);

    h2.addColorStop(0, "rgba(255,60,40,1)");
    h2.addColorStop(1, "rgba(255,60,40,0)");

    return h2;
  })();
  g.fill();

  g.fillStyle = "#ff2a1a";
  g.beginPath();
  g.ellipse(54, 34, 3.6, 2.8, -0.28, 0, Math.PI * 2);
  g.ellipse(74, 34, 3.6, 2.8, 0.28, 0, Math.PI * 2);
  g.fill();
}

// Granulado de pele e sujeira (muda um pouco o tom de cada pixel)
function labCriaturaGranulado(g) {
  // granulado de pele e sujeira
  const img = g.getImageData(0, 0, 128, 256);
  const d = img.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue;

    const ruido = 0.82 + Math.random() * 0.36;

    if (!(d[i] > 230 && d[i + 1] < 90)) {
      d[i] = Math.min(255, d[i] * ruido);
      d[i + 1] = Math.min(255, d[i + 1] * ruido);
      d[i + 2] = Math.min(255, d[i + 2] * ruido);
    }
  }

  g.putImageData(img, 0, 0);
}

// Desenha a criatura (128x256) num canvas escondido, parte por parte, e devolve a figura com os olhos luminosos
function labDesenharCriatura() {
  const c = document.createElement("canvas");

  c.width = 128;
  c.height = 256;

  const g = c.getContext("2d");

  labCriaturaCorpo(g);
  labCriaturaCostelas(g);
  labCriaturaTrapos(g);
  labCriaturaBracos(g);
  labCriaturaCabeca(g);
  labCriaturaOrbitas(g);
  labCriaturaBoca(g);
  labCriaturaOlhos(g);
  labCriaturaGranulado(g);

  return labCanvasParaSprite(c, (r, gg, b) => r > 220 && gg < 90 && b < 70);
}
//@@ARQUIVO js/labirinto/texturas/susto.js
/* js/labirinto/texturas/susto.js
   LABIRINTO: rosto grande do susto (512x640): pele, rachaduras, órbitas, olhos em brasa, nariz, boca com dentes e granulado.
*/

// Pele pálida do rosto grande (oval com degradê)
function labSustoPele(g) {
  const pele = g.createRadialGradient(256, 280, 30, 256, 300, 330);

  pele.addColorStop(0, "#f0eadb");
  pele.addColorStop(0.6, "#bdb3a1");
  pele.addColorStop(1, "#3b322b");
  g.fillStyle = pele;
  g.beginPath();
  g.ellipse(256, 310, 190, 290, 0, 0, Math.PI * 2);
  g.fill();
}

// Rachaduras e veias espalhadas
function labSustoRachaduras(g) {
  // rachaduras e veias
  g.lineWidth = 2;

  for (let i = 0; i < 26; i++) {
    g.strokeStyle = i % 3 ? "rgba(40,10,12,0.55)" : "rgba(130,15,25,0.7)";
    g.beginPath();

    let x = 90 + Math.random() * 330;
    let y = 40 + Math.random() * 520;

    g.moveTo(x, y);

    for (let k = 0; k < 6; k++) {
      x += (Math.random() - 0.5) * 50;
      y += 10 + Math.random() * 40;
      g.lineTo(x, y);
    }

    g.stroke();
  }
}

// Órbitas negras e fundas
function labSustoOrbitas(g) {
  // órbitas negras e fundas
  g.fillStyle = "#050001";

  for (const [x, rot] of [[170, -0.3], [342, 0.3]]) {
    g.beginPath();
    g.ellipse(x, 230, 62, 84, rot, 0, Math.PI * 2);
    g.fill();
  }
}

// Olhos em brasa
function labSustoOlhos(g) {
  // olhos em brasa
  for (const x of [170, 342]) {
    const brilho = g.createRadialGradient(x, 235, 2, x, 235, 70);

    brilho.addColorStop(0, "rgba(255,230,200,1)");
    brilho.addColorStop(0.18, "rgba(255,60,30,1)");
    brilho.addColorStop(1, "rgba(255,20,10,0)");
    g.fillStyle = brilho;
    g.beginPath();
    g.arc(x, 235, 70, 0, Math.PI * 2);
    g.fill();
  }
}

// Nariz: duas fendas
function labSustoNariz(g) {
  // nariz: duas fendas
  g.fillStyle = "#1a0507";
  g.beginPath();
  g.ellipse(240, 345, 6, 16, 0.2, 0, Math.PI * 2);
  g.ellipse(272, 345, 6, 16, -0.2, 0, Math.PI * 2);
  g.fill();
}

// Boca escancarada, dentes tortos e baba
function labSustoBoca(g) {
  // boca escancarada, dentes tortos e baba
  g.fillStyle = "#0f0204";
  g.beginPath();
  g.moveTo(130, 420);
  g.quadraticCurveTo(256, 640, 382, 420);
  g.quadraticCurveTo(256, 470, 130, 420);
  g.fill();

  const dente = (x, y, h, l) => {
    g.fillStyle = "#f1e8cf";
    g.beginPath();
    g.moveTo(x - l, y);
    g.lineTo(x + l, y);
    g.lineTo(x + (Math.random() - 0.5) * 6, y + h);
    g.closePath();
    g.fill();
  };

  for (let i = 0; i < 11; i++) {
    const x = 146 + i * 22;
    const y = 424 + Math.sin((i / 10) * Math.PI) * 22;

    dente(x, y, 34 + Math.random() * 26, 8);
    dente(x + 4, 560 - Math.sin((i / 10) * Math.PI) * 78, -(26 + Math.random() * 22), 7);
  }

  g.strokeStyle = "rgba(220,230,210,0.55)";
  g.lineWidth = 3;

  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.moveTo(190 + i * 34, 470);
    g.lineTo(190 + i * 34 + (Math.random() - 0.5) * 10, 530 + Math.random() * 60);
    g.stroke();
  }
}

// Granulado (muda um pouco o tom de cada pixel)
function labSustoGranulado(g) {
  // granulado
  const img = g.getImageData(0, 0, 512, 640);
  const d = img.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue;

    const r = 0.85 + Math.random() * 0.3;

    d[i] = Math.min(255, d[i] * r);
    d[i + 1] = Math.min(255, d[i + 1] * r);
    d[i + 2] = Math.min(255, d[i + 2] * r);
  }

  g.putImageData(img, 0, 0);
}

// Rosto grande, só para o susto (desenhado uma vez e ampliado na tela)
function labDesenharRostoDoSusto() {
  const c = document.createElement("canvas");

  c.width = 512;
  c.height = 640;


  const g = c.getContext("2d");

  labSustoPele(g);
  labSustoRachaduras(g);
  labSustoOrbitas(g);
  labSustoOlhos(g);
  labSustoNariz(g);
  labSustoBoca(g);
  labSustoGranulado(g);

  return c;
}
//@@ARQUIVO js/labirinto/texturas/objetos.js
/* js/labirinto/texturas/objetos.js
   LABIRINTO: figuras da chave dourada e da pilha da lanterna.
*/

// Chave dourada (64x64)
function labDesenharChave() {
  const c = document.createElement("canvas");

  c.width = 64;
  c.height = 64;

  const g = c.getContext("2d");
  const ouro = g.createLinearGradient(10, 10, 54, 54);

  ouro.addColorStop(0, "#fff3a6");
  ouro.addColorStop(0.5, "#e2b43a");
  ouro.addColorStop(1, "#8d6410");
  g.strokeStyle = ouro;
  g.fillStyle = ouro;
  g.lineWidth = 6;
  g.lineCap = "round";

  g.beginPath();
  g.arc(20, 22, 11, 0, Math.PI * 2);
  g.stroke();

  g.beginPath();
  g.moveTo(28, 30);
  g.lineTo(52, 54);
  g.stroke();

  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(42, 44);
  g.lineTo(50, 36);
  g.moveTo(48, 50);
  g.lineTo(56, 42);
  g.stroke();

  return labCanvasParaSprite(c, () => true);
}

// Pilha da lanterna (64x64)
function labDesenharPilha() {
  const c = document.createElement("canvas");

  c.width = 64;
  c.height = 64;

  const g = c.getContext("2d");

  g.fillStyle = "#2c8f3f";
  g.fillRect(20, 14, 24, 42);
  g.fillStyle = "#e9e6dc";
  g.fillRect(20, 14, 24, 10);
  g.fillStyle = "#c9c4b4";
  g.fillRect(28, 8, 8, 6);
  g.fillStyle = "#101010";
  g.fillRect(20, 34, 24, 5);
  g.fillStyle = "#9dffb0";
  g.fillRect(24, 28, 4, 24);

  return labCanvasParaSprite(c, () => true);
}
//@@ARQUIVO js/labirinto/quadros/base.js
/* js/labirinto/quadros/base.js
   QUADROS NAS PAREDES: tamanhos, estado da animação (qAnim) e as ferramentas de pintura que os retratos e monstros usam
   (sorteio com semente, cor, mancha macia, degradê, pinceladas, fundo). Os quadros são pintados por código, em estilo
   de pintura a óleo, e entram no raycaster no lugar de um pedaço da parede (ver js/labirinto/motor.js).
*/

const LAB_QUADRO_W = 80;
const LAB_QUADRO_H = 100;
const LAB_QUADRO_X0 = 24;      // onde o quadro começa dentro da textura de parede de 128×128
const LAB_QUADRO_Y0 = 14;
const LAB_QUADROS_PESSOAS = 8;
const LAB_QUADROS_MONSTROS = 8;
const LAB_QUADROS_TOTAL = LAB_QUADROS_PESSOAS + LAB_QUADROS_MONSTROS;

// estado da animação do quadro que está sendo pintado: para onde olha, boca aberta (0 a 1) e tremor da cabeça
let qAnim = { olhar: 0, boca: 0, dx: 0, dy: 0, rot: 0 };

// Sorteio com semente (xorshift): o mesmo quadro sai sempre igual.
function qAleatorio(semente) {
  let s = (Math.imul(semente + 1, 2654435761) >>> 0) || 1;

  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;

    return s / 4294967296;
  };
}

const qRgb = (c, k = 1, a = 1) => `rgba(${Math.min(255, Math.round(c[0] * k))},${Math.min(255, Math.round(c[1] * k))},${Math.min(255, Math.round(c[2] * k))},${a})`;

// mancha macia (pincel sem borda): é o que dá volume ao rosto e às formas
function qSuave(g, x, y, rx, ry, cor, a, rot = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(rx, ry);

  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);

  gr.addColorStop(0, `rgba(${cor},${a})`);
  gr.addColorStop(0.55, `rgba(${cor},${a * 0.5})`);
  gr.addColorStop(1, `rgba(${cor},0)`);
  g.fillStyle = gr;
  g.beginPath();
  g.arc(0, 0, 1, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

// Atalho para criar um degradê linear com várias paradas de cor.
function qLinear(g, x0, y0, x1, y1, paradas) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);

  paradas.forEach(([p, c]) => gr.addColorStop(p, c));

  return gr;
}

// pinceladas finas dentro de uma caixa (cabelo, pelo, tecido)
function qFios(g, rnd, n, x0, y0, x1, y1, ang, abre, comp, tons, larg) {
  for (let i = 0; i < n; i++) {
    const x = x0 + rnd() * (x1 - x0);
    const y = y0 + rnd() * (y1 - y0);
    const a = ang + (rnd() - 0.5) * abre;
    const l = comp * (0.5 + rnd());

    g.strokeStyle = tons[Math.floor(rnd() * tons.length)];
    g.lineWidth = larg * (0.6 + rnd() * 0.8);
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a + 0.4) * l * 0.5, y + Math.sin(a + 0.4) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
}

// Preenche uma forma com a cor base e cobre de pinceladas (cabelo, pelo, roupa).
function qMassa(g, rnd, caminho, base, tons, ang, abre, n, comp, larg) {
  g.save();
  caminho();
  g.fillStyle = base;
  g.fill();
  g.clip();
  qFios(g, rnd, n, 0, 0, LAB_QUADRO_W, LAB_QUADRO_H, ang, abre, comp, tons, larg);
  g.restore();
}

// Fundo do quadro: degradê escuro, luz difusa e cortina. Depois dele o tremor balança só o retratado.
function qFundo(g, c1, c2, rnd) {
  g.fillStyle = qLinear(g, 0, 0, 0, LAB_QUADRO_H, [[0, qRgb(c1)], [1, qRgb(c2)]]);
  g.fillRect(0, 0, LAB_QUADRO_W, LAB_QUADRO_H);
  qSuave(g, 30, 30, 34, 40, `${c1[0] + 20},${c1[1] + 18},${c1[2] + 12}`, 0.35);

  // cortina ao fundo: faixas verticais muito suaves
  for (let i = 0; i < 10; i++) {
    g.fillStyle = `rgba(0,0,0,${0.05 + rnd() * 0.08})`;
    g.fillRect(rnd() * LAB_QUADRO_W, 0, 2 + rnd() * 5, LAB_QUADRO_H);
  }

  // daqui em diante tudo é o retratado: o tremor balança só ele (o fundo e a moldura ficam parados)
  if (qAnim.rot || qAnim.dx || qAnim.dy) {
    g.translate(40 + qAnim.dx, 84 + qAnim.dy);
    g.rotate(qAnim.rot);
    g.translate(-40, -84);
  }
}
//@@ARQUIVO js/labirinto/quadros/retrato-corpo.js
/* js/labirinto/quadros/retrato-corpo.js
   QUADROS NAS PAREDES: retratos, parte 1: a ficha de cada uma das 8 pessoas (cor da pele, cabelo, roupa, idade) e o corpo: fundo,
   cabelo de trás, ombros, pescoço e golas. As partes passam as variáveis umas às outras pelo objeto P.
*/

// ---------------------------------------------------------------- retratos
const QUADROS_PESSOAS = [
  { pele: [214, 162, 124], cab: [68, 42, 24], idade: 0.3, sexo: "m", estilo: "curto", barba: "bigode", olho: [70, 90, 105], roupa: [[48, 66, 104], [12, 16, 30]], gola: "camisa", fundo: [[70, 62, 42], [12, 10, 7]] },
  { pele: [230, 186, 152], cab: [104, 52, 26], idade: 0.1, sexo: "f", estilo: "longo", barba: "", olho: [60, 100, 70], roupa: [[40, 96, 72], [8, 26, 20]], gola: "perolas", fundo: [[56, 50, 62], [9, 8, 12]] },
  { pele: [205, 156, 120], cab: [226, 224, 216], idade: 1, sexo: "m", estilo: "calvo", barba: "barba", olho: [92, 80, 62], roupa: [[52, 50, 54], [10, 10, 12]], gola: "camisa", fundo: [[62, 50, 36], [10, 8, 6]] },
  { pele: [222, 180, 150], cab: [214, 212, 206], idade: 0.9, sexo: "f", estilo: "preso", barba: "", olho: [90, 110, 130], roupa: [[92, 96, 108], [18, 20, 28]], gola: "renda", fundo: [[58, 62, 56], [8, 10, 9]] },
  { pele: [200, 148, 112], cab: [44, 30, 20], idade: 0.4, sexo: "m", estilo: "quepe", barba: "", olho: [76, 72, 60], roupa: [[84, 92, 118], [16, 18, 30]], gola: "militar", fundo: [[48, 54, 62], [8, 9, 12]] },
  { pele: [236, 194, 160], cab: [98, 64, 38], idade: 0, sexo: "m", estilo: "curto", barba: "", olho: [80, 100, 70], roupa: [[190, 184, 170], [48, 44, 40]], gola: "colete", fundo: [[66, 58, 40], [11, 9, 6]], crianca: true },
  { pele: [232, 198, 170], cab: [230, 228, 222], idade: 0.4, sexo: "m", estilo: "peruca", barba: "", olho: [70, 100, 130], roupa: [[130, 34, 48], [30, 6, 12]], gola: "renda", fundo: [[58, 44, 56], [10, 7, 10]] },
  { pele: [206, 160, 126], cab: [150, 146, 136], idade: 0.8, sexo: "m", estilo: "coroa", barba: "barba", olho: [88, 74, 56], roupa: [[150, 28, 36], [34, 4, 10]], gola: "arminho", fundo: [[70, 52, 34], [12, 8, 5]] },
];


// Medidas do rosto, cores e fundo do retrato (a partir da ficha da pessoa em QUADROS_PESSOAS).
function qRetratoPreparar(g, v, rnd, P) {
  const c = QUADROS_PESSOAS[v];
  const fx = 40;
  const crianca = !!c.crianca;
  const ry = crianca ? 16 : 19;
  const rx = crianca ? 14 : 13.5;
  const fy = crianca ? 49 : 44;
  const ey = fy - ry * 0.14;
  const ny = fy + ry * 0.27;
  const my = fy + ry * 0.62;
  const claro = (k) => qRgb(c.pele, k);
  const sombra = "70,36,24";
  const luz = "255,226,190";

  qFundo(g, c.fundo[0], c.fundo[1], rnd);

  Object.assign(P, { c, fx, crianca, ry, rx, fy, ey, ny, my, claro, sombra, luz });
}

// Cabelo comprido, preso ou peruca que fica atrás da cabeça.
function qRetratoCabeloDeTras(g, v, rnd, P) {
  const { c, fx } = P;

  // cabelo comprido ou volume atrás da cabeça
  if (c.estilo === "longo") {
    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(22, 44); g.bezierCurveTo(18, 14, 62, 14, 58, 44); g.bezierCurveTo(62, 62, 64, 76, 66, 94); g.lineTo(14, 94); g.bezierCurveTo(18, 76, 22, 62, 22, 44); g.closePath(); }, qRgb(c.cab, 0.55), [qRgb(c.cab, 0.35), qRgb(c.cab, 0.8), qRgb(c.cab, 1.15)], Math.PI / 2, 0.5, 260, 16, 0.6);
  } else if (c.estilo === "preso") {
    qMassa(g, rnd, () => { g.beginPath(); g.ellipse(fx, 27, 16, 11, 0, 0, Math.PI * 2); g.closePath(); }, qRgb(c.cab, 0.75), [qRgb(c.cab, 0.55), qRgb(c.cab, 1)], 0.2, 1.6, 90, 8, 0.6);
  } else if (c.estilo === "peruca") {
    for (const dx of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        qSuave(g, fx + dx * (17 + (k % 2) * 2), 42 + k * 6.5, 6, 4.5, "232,230,224", 0.95);
        qSuave(g, fx + dx * (18 + (k % 2) * 2) + 1.5, 43 + k * 6.5, 5, 3, "120,118,112", 0.35);
      }
    }
  }
}

// Ombros e roupa, com pregas e luz do lado esquerdo.
function qRetratoOmbros(g, v, rnd, P) {
  const { c, luz } = P;

  // ombros e roupa
  g.save();
  g.beginPath();
  g.moveTo(4, 100); g.bezierCurveTo(6, 80, 20, 70, 32, 67); g.lineTo(48, 67); g.bezierCurveTo(60, 70, 74, 80, 76, 100); g.closePath();
  g.fillStyle = qLinear(g, 8, 70, 70, 100, [[0, qRgb(c.roupa[0])], [1, qRgb(c.roupa[1])]]);
  g.fill();
  g.clip();
  qFios(g, rnd, 70, 4, 66, 76, 100, 1.4, 1.0, 20, [qRgb(c.roupa[0], 1.3, 0.35), qRgb(c.roupa[1], 0.5, 0.5)], 1.1);
  qSuave(g, 14, 82, 12, 10, luz, 0.14);
  g.restore();
}

// Pescoço, com a sombra do queixo.
function qRetratoPescoco(g, v, rnd, P) {
  const { fx, ry, fy, claro, sombra } = P;

  // pescoço, com a sombra do queixo
  g.beginPath();
  g.moveTo(33, 54); g.lineTo(32, 70); g.bezierCurveTo(38, 74, 42, 74, 48, 70); g.lineTo(47, 54); g.closePath();
  g.fillStyle = claro(0.86);
  g.fill();
  qSuave(g, fx, fy + ry + 1, 11, 6, sombra, 0.75);
  qSuave(g, 46, 66, 5, 8, sombra, 0.4);
}

// Golas e colares: camisa, renda, arminho, pérolas ou farda.
function qRetratoGola(g, v, rnd, P) {
  const { c } = P;

  // golas e colares
  if (c.gola === "camisa" || c.gola === "colete") {
    g.fillStyle = qLinear(g, 30, 66, 50, 78, [[0, "rgb(236,232,220)"], [1, "rgb(150,144,134)"]]);
    g.beginPath(); g.moveTo(32, 66); g.lineTo(40, 82); g.lineTo(48, 66); g.lineTo(44, 64); g.lineTo(40, 70); g.lineTo(36, 64); g.closePath(); g.fill();
    if (c.gola === "colete") { g.fillStyle = "rgba(60,44,30,0.9)"; g.beginPath(); g.moveTo(24, 100); g.lineTo(32, 78); g.lineTo(40, 88); g.lineTo(48, 78); g.lineTo(56, 100); g.closePath(); g.fill(); }
  } else if (c.gola === "renda" || c.gola === "arminho") {
    const tom = c.gola === "arminho" ? "238,236,230" : "226,222,212";

    for (let k = 0; k < 13; k++) {
      qSuave(g, 22 + k * 3.1, 70 + Math.abs(6 - k) * 0.9, 3.4, 3, tom, 0.95);
    }

    qSuave(g, 40, 74, 18, 5, "90,86,80", 0.25);

    if (c.gola === "arminho") for (let k = 0; k < 9; k++) { g.fillStyle = "rgba(20,16,14,0.8)"; g.fillRect(24 + k * 4.2, 70 + (k % 3) * 2, 0.9, 2.4); }
  } else if (c.gola === "perolas") {
    for (let k = 0; k < 11; k++) {
      const t = k / 10;
      const px = 28 + t * 24;
      const py = 64 + Math.sin(t * Math.PI) * 8;

      qSuave(g, px, py, 1.9, 1.9, "238,234,226", 1);
      qSuave(g, px - 0.5, py - 0.5, 0.8, 0.8, "255,255,255", 0.9);
    }
  } else if (c.gola === "militar") {
    g.fillStyle = "rgb(30,34,48)"; g.fillRect(31, 62, 18, 9);
    qSuave(g, 40, 66, 9, 3, "0,0,0", 0.5);

    for (let k = 0; k < 3; k++) { qSuave(g, 40, 76 + k * 7, 1.8, 1.8, "224,184,70", 1); qSuave(g, 39.5, 75.5 + k * 7, 0.7, 0.7, "255,244,190", 0.9); }

    g.fillStyle = qLinear(g, 8, 72, 22, 80, [[0, "rgb(214,176,70)"], [1, "rgb(120,90,26)"]]);
    g.beginPath(); g.moveTo(8, 76); g.lineTo(24, 70); g.lineTo(26, 76); g.lineTo(10, 82); g.closePath(); g.fill();
  }
}
//@@ARQUIVO js/labirinto/quadros/retrato-rosto.js
/* js/labirinto/quadros/retrato-rosto.js
   QUADROS NAS PAREDES: retratos, parte 2: a cabeça e o rosto (cabeça, barba, olhos, nariz, bigode e boca). Lê as variáveis do objeto P.
*/

// Cabeça: base de cor, luz, sombra, bochechas e as rugas da idade.
function qRetratoCabeca(g, v, rnd, P) {
  const { c, fx, crianca, ry, rx, fy, ey, ny, my, claro, sombra, luz } = P;

  // cabeça: base, luz e sombra
  g.beginPath(); g.ellipse(fx, fy, rx, ry, 0, 0, Math.PI * 2);
  g.fillStyle = qLinear(g, fx - rx, fy - ry, fx + rx, fy + ry, [[0, claro(1.08)], [0.55, claro(0.92)], [1, claro(0.6)]]);
  g.fill();
  g.beginPath(); g.ellipse(fx - rx + 0.8, fy + 2, 2.2, 3.6, 0, 0, Math.PI * 2); g.fillStyle = claro(0.85); g.fill();
  g.beginPath(); g.ellipse(fx + rx - 0.8, fy + 2, 2.2, 3.6, 0, 0, Math.PI * 2); g.fillStyle = claro(0.62); g.fill();
  g.save();
  g.beginPath(); g.ellipse(fx, fy, rx, ry, 0, 0, Math.PI * 2); g.clip();
  qSuave(g, fx - 5, fy - 7, 9, 11, luz, 0.38);
  qSuave(g, fx + 12, fy + 2, 7, 19, sombra, 0.55);
  qSuave(g, fx - 8, fy + 6, 4, 3.5, "196,92,84", c.sexo === "f" || crianca ? 0.3 : 0.15);
  qSuave(g, fx + 8, fy + 6, 4, 3.5, "196,92,84", 0.12);
  qSuave(g, fx, fy - ry + 1, 14, 5, sombra, 0.35);

  // rugas e marcas da idade
  if (c.idade > 0.25) {
    g.strokeStyle = `rgba(${sombra},${0.18 + c.idade * 0.25})`;
    g.lineWidth = 0.6;

    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(fx - 8, ey - 8 + k * 2.1); g.quadraticCurveTo(fx, ey - 9.4 + k * 2.1, fx + 8, ey - 8 + k * 2.1); g.stroke(); }

    for (const dx of [-1, 1]) {
      g.beginPath(); g.moveTo(fx + dx * 5, ny - 1); g.quadraticCurveTo(fx + dx * 8.5, ny + 4, fx + dx * 7.5, my + 1); g.stroke();
      g.beginPath(); g.moveTo(fx + dx * 10, ey); g.lineTo(fx + dx * 13, ey - 1.5); g.moveTo(fx + dx * 10, ey + 1); g.lineTo(fx + dx * 13, ey + 1.5); g.stroke();
      qSuave(g, fx + dx * 5.5, ey + 3.4, 4, 1.4, sombra, 0.2 + c.idade * 0.25);
    }
  }

  g.restore();
}

// Barba cheia.
function qRetratoBarba(g, v, rnd, P) {
  const { c, fx, ry, fy, my } = P;

  // barba
  if (c.barba === "barba") {
    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx - 13.8, fy + 1); g.bezierCurveTo(fx - 14, fy + ry + 2, fx - 6, fy + ry + 10, fx, fy + ry + 10); g.bezierCurveTo(fx + 6, fy + ry + 10, fx + 14, fy + ry + 2, fx + 13.8, fy + 1); g.bezierCurveTo(fx + 12, my - 4, fx + 7, my - 4.5, fx, my - 3.5); g.bezierCurveTo(fx - 7, my - 4.5, fx - 12, my - 4, fx - 13.8, fy + 1); g.closePath(); }, qRgb(c.cab, 0.78), [qRgb(c.cab, 0.55), qRgb(c.cab, 1), qRgb(c.cab, 0.9)], Math.PI / 2, 0.7, 150, 7, 0.55);
    qSuave(g, fx + 8, fy + ry, 8, 9, "20,14,10", 0.35);
  }
}

// Olhos: sombra da órbita, olho, íris que acompanha o olhar, pupila, brilho e sobrancelha.
function qRetratoOlhos(g, v, rnd, P) {
  const { c, fx, ey, sombra } = P;

  // olhos
  for (const dx of [-1, 1]) {
    const ex = fx + dx * 5.6;

    qSuave(g, ex, ey, 4.6, 2.9, sombra, 0.5);
    g.save();
    g.beginPath(); g.moveTo(ex - 3.1, ey + 0.2); g.quadraticCurveTo(ex, ey - 2.3, ex + 3.1, ey + 0.1); g.quadraticCurveTo(ex, ey + 1.6, ex - 3.1, ey + 0.2); g.closePath();
    g.fillStyle = "rgb(214,206,190)"; g.fill();
    g.clip();
    qSuave(g, ex, ey - 1.4, 3.4, 1.1, "30,16,10", 0.55);
    g.beginPath(); g.arc(ex + dx * -0.2 + qAnim.olhar * 1.2, ey - 0.1, 1.45, 0, Math.PI * 2);
    g.fillStyle = qLinear(g, ex, ey - 1.5, ex, ey + 1.5, [[0, qRgb(c.olho, 0.45)], [1, qRgb(c.olho, 1.1)]]); g.fill();
    g.beginPath(); g.arc(ex - dx * 0.2 + qAnim.olhar * 1.4, ey - 0.1, 0.7, 0, Math.PI * 2); g.fillStyle = "rgb(8,6,6)"; g.fill();
    g.restore();
    qSuave(g, ex - 0.6, ey - 0.7, 0.55, 0.55, "255,255,255", 0.85);
    g.strokeStyle = "rgba(34,18,12,0.8)"; g.lineWidth = 0.55;
    g.beginPath(); g.moveTo(ex - 3.1, ey + 0.2); g.quadraticCurveTo(ex, ey - 2.4, ex + 3.1, ey + 0.1); g.stroke();
    g.strokeStyle = `rgba(${sombra},0.35)`; g.beginPath(); g.moveTo(ex - 2.6, ey + 1.1); g.quadraticCurveTo(ex, ey + 1.9, ex + 2.6, ey + 1); g.stroke();

    // sobrancelha
    g.strokeStyle = qRgb(c.cab, c.cab[0] > 150 ? 0.7 : 0.8, c.sexo === "f" ? 0.75 : 0.9);
    g.lineWidth = c.sexo === "f" ? 0.8 : 1.3;
    g.beginPath(); g.moveTo(ex - 3.8 * dx * -1 * -1, ey - 4.2); g.quadraticCurveTo(ex, ey - 6 - (dx > 0 ? 0.4 : 0), ex + dx * 4.4, ey - 4.4 + 0.8); g.stroke();
  }
}

// Nariz: ponte, ponta com luz, narinas e sombra embaixo.
function qRetratoNariz(g, v, rnd, P) {
  const { fx, ey, ny, sombra, luz } = P;

  // nariz
  g.strokeStyle = `rgba(${sombra},0.28)`; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(fx + 1.8, ey + 1); g.quadraticCurveTo(fx + 2.6, ny - 3, fx + 2.8, ny); g.stroke();
  qSuave(g, fx - 1, ny - 2, 1.2, 4, luz, 0.3);
  qSuave(g, fx, ny + 0.6, 3.2, 2, luz, 0.3);
  qSuave(g, fx + 1, ny + 2.3, 4.2, 1.5, sombra, 0.5);
  qSuave(g, fx - 1.7, ny + 1.8, 1, 0.8, "20,8,6", 0.75);
  qSuave(g, fx + 1.9, ny + 1.8, 1, 0.8, "20,8,6", 0.75);
}

// Bigode.
function qRetratoBigode(g, v, rnd, P) {
  const { c, fx, my } = P;

  // bigode
  if (c.barba === "bigode") {
    for (const dx of [-1, 1]) {
      qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx, my - 3.4); g.bezierCurveTo(fx + dx * 4, my - 5.4, fx + dx * 8, my - 3.6, fx + dx * 9.4, my - 0.4); g.bezierCurveTo(fx + dx * 6, my - 2, fx + dx * 3, my - 2.2, fx, my - 2.2); g.closePath(); }, qRgb(c.cab, 0.8), [qRgb(c.cab, 0.5), qRgb(c.cab, 1.1)], dx > 0 ? 0.2 : Math.PI - 0.2, 0.5, 30, 5, 0.4);
    }
  }
}

// Boca: lábios, a abertura escura e os dentes quando a boca está aberta, e a linha da boca.
function qRetratoBoca(g, v, rnd, P) {
  const { c, fx, crianca, my, sombra } = P;

  // boca
  const labio = c.sexo === "f" ? [176, 74, 80] : crianca ? [198, 104, 100] : [158, 90, 82];

  const ab = qAnim.boca;
  const dj = ab * 2.6;

  qSuave(g, fx, my + 2.6 + dj, 4.5, 1.6, sombra, 0.4);

  if (ab > 0) {
    g.beginPath(); g.ellipse(fx, my + 0.6 + ab * 1.3, 4.2, 0.5 + ab * 2.2, 0, 0, Math.PI * 2); g.fillStyle = "rgb(34,6,8)"; g.fill();
    g.fillStyle = "rgb(226,218,200)"; g.fillRect(fx - 3, my - 0.4, 6, 0.9);
  }

  g.beginPath(); g.moveTo(fx - 4.8, my); g.quadraticCurveTo(fx - 2, my - 1.9, fx, my - 1.4); g.quadraticCurveTo(fx + 2, my - 1.9, fx + 4.8, my); g.quadraticCurveTo(fx, my + 0.5, fx - 4.8, my); g.closePath();
  g.fillStyle = qRgb(labio, 0.8); g.fill();
  g.beginPath(); g.moveTo(fx - 4.3, my + 0.1 + dj * 0.5); g.quadraticCurveTo(fx, my + 3.1 + dj, fx + 4.3, my + 0.1 + dj * 0.5); g.quadraticCurveTo(fx, my + 0.9 + dj, fx - 4.3, my + 0.1 + dj * 0.5);
  g.fillStyle = qRgb(labio, 1.15); g.fill();
  qSuave(g, fx - 0.6, my + 1.5 + dj, 1.8, 0.6, "255,214,200", 0.4);
  g.strokeStyle = "rgba(44,18,14,0.85)"; g.lineWidth = 0.55;
  g.beginPath(); g.moveTo(fx - 5, my - 0.2); g.quadraticCurveTo(fx, my + 0.9 + (c.idade > 0.7 ? -0.3 : 0), fx + 5, my - 0.2); g.stroke();
}
//@@ARQUIVO js/labirinto/quadros/retrato-cabelo.js
/* js/labirinto/quadros/retrato-cabelo.js
   QUADROS NAS PAREDES: retratos, parte 3: cabelo da frente, chapéus e coroa, e a função que pinta o retrato inteiro chamando as partes
   de retrato-corpo.js e retrato-rosto.js na ordem.
*/

// Cabelo da frente, chapéus e coroa.
function qRetratoCabeloDaFrente(g, v, rnd, P) {
  const { c, fx, crianca, ry, rx, fy } = P;

  // cabelo da frente, chapéus e coroa
  const tomCab = [qRgb(c.cab, 0.55), qRgb(c.cab, 0.85), qRgb(c.cab, 1.25), qRgb(c.cab, 0.7)];

  if (c.estilo === "curto" || c.estilo === "longo") {
    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx - rx - 1, fy + 1); g.bezierCurveTo(fx - rx - 3, fy - ry - 1, fx - 6, fy - ry - 7, fx + 2, fy - ry - 6); g.bezierCurveTo(fx + 12, fy - ry - 6, fx + rx + 3, fy - ry + 1, fx + rx + 1, fy + 1); g.bezierCurveTo(fx + rx - 1, fy - 9, fx + 8, fy - ry + 1, fx + 1, fy - ry + 2); g.bezierCurveTo(fx - 5, fy - ry + 3, fx - rx + 2, fy - 8, fx - rx - 1, fy + 1); g.closePath(); }, qRgb(c.cab, 0.8), tomCab, -0.6, 1.2, crianca ? 140 : 110, 9, 0.5);
    qSuave(g, fx - 6, fy - ry - 2, 8, 3, "255,235,200", 0.18);
  } else if (c.estilo === "calvo") {
    for (const dx of [-1, 1]) {
      qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx + dx * (rx + 0.5), fy - 9); g.bezierCurveTo(fx + dx * (rx + 4), fy - 4, fx + dx * (rx + 3), fy + 6, fx + dx * (rx - 1), fy + 9); g.bezierCurveTo(fx + dx * (rx + 0.5), fy + 2, fx + dx * (rx - 0.5), fy - 4, fx + dx * (rx - 3), fy - 11); g.closePath(); }, qRgb(c.cab, 0.8), tomCab, Math.PI / 2, 0.6, 30, 5, 0.5);
    }

    qSuave(g, fx - 4, fy - ry + 5, 7, 5, "255,236,210", 0.4);
  } else if (c.estilo === "preso") {
    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx - rx, fy - 2); g.bezierCurveTo(fx - rx - 1, fy - ry - 3, fx + rx + 1, fy - ry - 3, fx + rx, fy - 2); g.bezierCurveTo(fx + rx - 3, fy - 10, fx + 4, fy - ry + 2, fx, fy - ry + 3); g.bezierCurveTo(fx - 4, fy - ry + 2, fx - rx + 3, fy - 10, fx - rx, fy - 2); g.closePath(); }, qRgb(c.cab, 0.85), tomCab, -1.3, 1.6, 70, 7, 0.5);
    g.fillStyle = qLinear(g, 20, 12, 60, 28, [[0, "rgb(238,236,228)"], [1, "rgb(150,146,136)"]]);
    g.beginPath(); g.ellipse(fx, 21, 17, 6.5, 0, Math.PI, Math.PI * 2); g.fill();
    qSuave(g, fx, 22, 17, 3, "70,66,60", 0.3);
  } else if (c.estilo === "peruca") {
    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx - rx - 3, fy + 4); g.bezierCurveTo(fx - rx - 8, fy - ry - 6, fx + rx + 8, fy - ry - 6, fx + rx + 3, fy + 4); g.bezierCurveTo(fx + rx - 2, fy - 6, fx + 6, fy - ry + 2, fx, fy - ry + 3); g.bezierCurveTo(fx - 6, fy - ry + 2, fx - rx + 2, fy - 6, fx - rx - 3, fy + 4); g.closePath(); }, "rgb(214,212,206)", ["rgb(150,148,142)", "rgb(250,248,242)", "rgb(190,188,182)"], -1.2, 2, 120, 8, 0.6);
    qSuave(g, fx - 5, fy - ry - 1, 9, 3, "255,255,255", 0.3);
  } else if (c.estilo === "quepe") {
    g.fillStyle = qLinear(g, 20, 14, 60, 30, [[0, "rgb(76,86,112)"], [1, "rgb(18,22,36)"]]);
    g.beginPath(); g.moveTo(fx - rx - 2, fy - 12); g.bezierCurveTo(fx - rx, fy - ry - 10, fx + rx, fy - ry - 10, fx + rx + 2, fy - 12); g.lineTo(fx + rx + 3, fy - 9); g.lineTo(fx - rx - 3, fy - 9); g.closePath(); g.fill();
    g.fillStyle = "rgb(18,18,24)"; g.beginPath(); g.ellipse(fx, fy - 9, rx + 5, 2.4, 0, 0, Math.PI); g.fill();
    g.fillStyle = qLinear(g, 30, 0, 50, 0, [[0, "rgb(240,208,100)"], [1, "rgb(130,96,28)"]]); g.beginPath(); g.arc(fx, fy - 15, 2.6, 0, Math.PI * 2); g.fill();
    qSuave(g, fx, fy - 8, rx, 3, "0,0,0", 0.55);
  } else if (c.estilo === "coroa") {
    qMassa(g, rnd, () => { g.beginPath(); g.moveTo(fx - rx - 1, fy - 4); g.bezierCurveTo(fx - rx, fy - ry - 4, fx + rx, fy - ry - 4, fx + rx + 1, fy - 4); g.lineTo(fx + rx - 1, fy - 12); g.lineTo(fx - rx + 1, fy - 12); g.closePath(); }, qRgb(c.cab, 0.7), tomCab, -1.4, 1.2, 40, 5, 0.5);
    g.fillStyle = qLinear(g, 24, 0, 56, 0, [[0, "rgb(255,222,110)"], [0.5, "rgb(196,148,44)"], [1, "rgb(110,78,20)"]]);
    g.beginPath(); g.moveTo(fx - 14, fy - 14); g.lineTo(fx - 15, fy - 26); g.lineTo(fx - 8, fy - 20); g.lineTo(fx - 4, fy - 29); g.lineTo(fx, fy - 21); g.lineTo(fx + 4, fy - 29); g.lineTo(fx + 8, fy - 20); g.lineTo(fx + 15, fy - 26); g.lineTo(fx + 14, fy - 14); g.closePath(); g.fill();
    qSuave(g, fx, fy - 14, 15, 2, "60,36,6", 0.6);

    for (const [gx, gy, cor] of [[fx, fy - 17, "200,20,40"], [fx - 7, fy - 16, "30,70,200"], [fx + 7, fy - 16, "30,150,70"]]) { qSuave(g, gx, gy, 1.7, 1.7, cor, 1); qSuave(g, gx - 0.5, gy - 0.5, 0.6, 0.6, "255,255,255", 0.8); }
  }

  if (c.estilo === "curto" && crianca) qSuave(g, fx - 4, fy - ry, 7, 3, "255,235,200", 0.2);
}

// Pinta o retrato inteiro da pessoa v (0 a 7), de trás para a frente.
function qPintarPessoa(g, v, rnd) {
  const P = {};

  qRetratoPreparar(g, v, rnd, P);
  qRetratoCabeloDeTras(g, v, rnd, P);
  qRetratoOmbros(g, v, rnd, P);
  qRetratoPescoco(g, v, rnd, P);
  qRetratoGola(g, v, rnd, P);
  qRetratoCabeca(g, v, rnd, P);
  qRetratoBarba(g, v, rnd, P);
  qRetratoOlhos(g, v, rnd, P);
  qRetratoNariz(g, v, rnd, P);
  qRetratoBigode(g, v, rnd, P);
  qRetratoBoca(g, v, rnd, P);
  qRetratoCabeloDaFrente(g, v, rnd, P);
}
//@@ARQUIVO js/labirinto/quadros/monstros-base.js
/* js/labirinto/quadros/monstros-base.js
   QUADROS NAS PAREDES: peças dos monstros: o olho vermelho (que brilha no escuro) e a fileira de dentes.
*/

// Olho vermelho de monstro: halo, fenda e pupila; os pixels vivos brilham no escuro.
function qOlhoVermelho(g, x, y, r, fenda = 0.7, inclina = 0) {
  x += qAnim.olhar * 0.8;
  qSuave(g, x, y, r * 3.4, r * 2.8, "200,20,10", 0.38);
  g.save();
  g.translate(x, y);
  g.rotate(inclina);
  g.beginPath(); g.ellipse(0, 0, r * 1.15, r * fenda, 0, 0, Math.PI * 2); g.fillStyle = "rgb(255,34,18)"; g.fill();
  g.beginPath(); g.ellipse(0, 0, r * 0.28, r * fenda * 0.9, 0, 0, Math.PI * 2); g.fillStyle = "rgb(30,0,0)"; g.fill();
  g.restore();
}

// Fileira de dentes pontudos (altura negativa = dentes para cima).
function qDentes(g, x0, x1, y, n, h, cor, rnd) {
  for (let k = 0; k < n; k++) {
    const x = x0 + ((x1 - x0) * (k + 0.5)) / n + (rnd() - 0.5) * 0.8;
    const hh = h * (0.7 + rnd() * 0.5);
    const larg = ((x1 - x0) / n) * 0.42;

    g.fillStyle = qLinear(g, x, y, x, y + hh, [[0, qRgb(cor, 0.95)], [1, qRgb(cor, h > 0 ? 0.45 : 1.1)]]);
    g.beginPath(); g.moveTo(x - larg, y); g.lineTo(x + (rnd() - 0.5) * 0.6, y + hh); g.lineTo(x + larg, y); g.closePath(); g.fill();
  }
}
//@@ARQUIVO js/labirinto/quadros/monstros-a.js
/* js/labirinto/quadros/monstros-a.js
   QUADROS NAS PAREDES: os quatro primeiros monstros (carniçal, demônio, caveira e espectro). Cada função recebe o contexto de desenho
   (g) e o sorteio com semente (rnd).
*/

// Carniçal: pele cinza esticada sobre os ossos, olhos fundos, boca cheia de dentes finos.
function qMonstroCarnical(g, rnd) {
  // carniçal: pele cinza esticada sobre os ossos
  qMassa(g, rnd, () => { g.beginPath(); g.moveTo(24, 96); g.bezierCurveTo(22, 80, 30, 70, 34, 64); g.lineTo(46, 64); g.bezierCurveTo(50, 70, 58, 80, 56, 96); g.closePath(); }, "rgb(26,26,24)", ["rgba(80,80,74,0.5)", "rgba(10,10,10,0.7)"], 1.5, 0.5, 40, 12, 1);
  g.beginPath(); g.ellipse(40, 42, 15.5, 21, 0, 0, Math.PI * 2);
  g.fillStyle = qLinear(g, 24, 20, 58, 64, [[0, "rgb(150,160,138)"], [0.55, "rgb(100,110,92)"], [1, "rgb(58,68,54)"]]); g.fill();
  g.save(); g.beginPath(); g.ellipse(40, 42, 15.5, 21, 0, 0, Math.PI * 2); g.clip();
  qSuave(g, 27, 52, 6, 9, "10,14,10", 0.65); qSuave(g, 53, 52, 6, 9, "10,14,10", 0.65);
  qSuave(g, 33, 39, 6.5, 5, "4,6,4", 0.95); qSuave(g, 47, 39, 6.5, 5, "4,6,4", 0.95);
  qSuave(g, 36, 28, 9, 7, "230,236,214", 0.25);
  qFios(g, rnd, 60, 24, 22, 58, 64, 1.5, 1.2, 7, ["rgba(24,34,22,0.5)", "rgba(170,182,150,0.18)"], 0.5);
  g.restore();
  qOlhoVermelho(g, 33, 40, 1.9, 0.55, 0.25); qOlhoVermelho(g, 47, 40, 1.9, 0.55, -0.25);
  g.fillStyle = "rgba(6,8,6,0.9)"; g.beginPath(); g.moveTo(39, 47); g.lineTo(37.6, 54); g.lineTo(40, 53); g.lineTo(42.4, 54); g.lineTo(41, 47); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(28, 53); g.quadraticCurveTo(40, 68, 52, 53); g.quadraticCurveTo(40, 56, 28, 53); g.fillStyle = "rgb(8,2,2)"; g.fill();
  qDentes(g, 30, 50, 54, 9, 5, [226, 216, 180], rnd);
  qDentes(g, 31, 49, 60.6, 7, -3.8, [214, 204, 170], rnd);
  g.strokeStyle = "rgba(20,26,18,0.8)"; g.lineWidth = 0.6;

  for (let k = 0; k < 8; k++) { const x = 28 + rnd() * 24; g.beginPath(); g.moveTo(x, 24 + rnd() * 6); g.quadraticCurveTo(x + (rnd() - 0.5) * 6, 16, x + (rnd() - 0.5) * 14, 12 + rnd() * 6); g.stroke(); }
}

// Demônio de pele vermelha escura, chifres, sobrancelha pesada e presas.
function qMonstroDemonio(g, rnd) {
  // demônio de pele vermelha escura e chifres
  for (const dx of [-1, 1]) {
    g.beginPath(); g.moveTo(40 + dx * 11, 32); g.bezierCurveTo(40 + dx * 22, 30, 40 + dx * 26, 14, 40 + dx * 20, 6); g.bezierCurveTo(40 + dx * 19, 16, 40 + dx * 14, 22, 40 + dx * 7, 25); g.closePath();
    g.fillStyle = qLinear(g, 40 - dx * 8, 30, 40 + dx * 26, 6, [[0, "rgb(120,92,64)"], [0.5, "rgb(206,184,146)"], [1, "rgb(60,48,34)"]]); g.fill();
  }

  g.beginPath(); g.ellipse(40, 46, 17, 21, 0, 0, Math.PI * 2);
  g.fillStyle = qLinear(g, 24, 26, 56, 68, [[0, "rgb(168,52,38)"], [0.5, "rgb(124,32,26)"], [1, "rgb(70,16,14)"]]); g.fill();
  g.save(); g.beginPath(); g.ellipse(40, 46, 17, 21, 0, 0, Math.PI * 2); g.clip();
  qSuave(g, 33, 34, 9, 8, "255,150,110", 0.22); qSuave(g, 54, 50, 8, 20, "0,0,0", 0.5);
  qFios(g, rnd, 90, 24, 26, 58, 68, 0.6, 3, 5, ["rgba(20,0,0,0.35)", "rgba(220,90,60,0.16)"], 0.5);
  g.fillStyle = "rgba(24,2,2,0.8)"; g.beginPath(); g.moveTo(22, 36); g.quadraticCurveTo(40, 32, 58, 36); g.lineTo(58, 40); g.quadraticCurveTo(40, 38, 22, 40); g.closePath(); g.fill();
  g.restore();
  qOlhoVermelho(g, 32, 42, 2, 0.5, 0.35); qOlhoVermelho(g, 48, 42, 2, 0.5, -0.35);
  qSuave(g, 38.6, 52, 1, 1, "0,0,0", 0.8); qSuave(g, 41.4, 52, 1, 1, "0,0,0", 0.8);
  g.beginPath(); g.moveTo(29, 56); g.quadraticCurveTo(40, 68, 51, 56); g.quadraticCurveTo(40, 59, 29, 56); g.fillStyle = "rgb(12,0,0)"; g.fill();
  qDentes(g, 31, 49, 57, 6, 5.5, [232, 222, 190], rnd);
  qDentes(g, 33, 47, 62.4, 4, -4, [220, 208, 176], rnd);
}

// Caveira envolta num capuz escuro, com o brilho vermelho nas órbitas.
function qMonstroCaveira(g, rnd) {
  // caveira envolta num capuz
  g.beginPath(); g.moveTo(8, 100); g.bezierCurveTo(10, 60, 14, 28, 40, 10); g.bezierCurveTo(66, 28, 70, 60, 72, 100); g.closePath();
  g.fillStyle = qLinear(g, 8, 10, 72, 100, [[0, "rgb(52,54,64)"], [1, "rgb(6,6,10)"]]); g.fill();
  qFios(g, rnd, 50, 8, 20, 72, 100, 1.5, 0.5, 26, ["rgba(110,112,126,0.22)", "rgba(0,0,0,0.5)"], 1.2);
  g.beginPath(); g.ellipse(40, 46, 19, 25, 0, 0, Math.PI * 2); g.fillStyle = "rgb(3,3,6)"; g.fill();
  g.beginPath(); g.ellipse(40, 43, 12.5, 15, 0, 0, Math.PI * 2);
  g.fillStyle = qLinear(g, 28, 28, 52, 58, [[0, "rgb(226,216,184)"], [0.6, "rgb(142,128,98)"], [1, "rgb(44,38,28)"]]); g.fill();
  g.fillStyle = qLinear(g, 32, 54, 48, 66, [[0, "rgb(190,178,146)"], [1, "rgb(60,52,38)"]]); g.fillRect(31, 54, 18, 11);
  qSuave(g, 28, 50, 4, 6, "30,24,16", 0.5); qSuave(g, 52, 50, 4, 6, "30,24,16", 0.5);
  g.fillStyle = "rgb(4,2,2)";
  g.beginPath(); g.ellipse(34, 42, 5, 5.8, -0.15, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(46, 42, 5, 5.8, 0.15, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(40, 49); g.lineTo(37.4, 56); g.lineTo(42.6, 56); g.closePath(); g.fill();
  qOlhoVermelho(g, 34, 43, 1.8, 0.8); qOlhoVermelho(g, 46, 43, 1.8, 0.8);
  g.fillStyle = "rgb(24,18,12)"; g.fillRect(31, 59, 18, 1.2);

  for (let k = 0; k < 8; k++) { g.fillStyle = "rgb(16,12,8)"; g.fillRect(32.2 + k * 2.2, 59, 0.5, 6); }

  g.strokeStyle = "rgba(30,24,14,0.7)"; g.lineWidth = 0.5; g.beginPath(); g.moveTo(44, 30); g.lineTo(41, 36); g.lineTo(43.5, 40); g.stroke();
}

// Espectro: só o capuz e dois olhos vermelhos na escuridão, com névoa embaixo.
function qMonstroEspectro(g, rnd) {
  // espectro: só o capuz e dois olhos na escuridão
  g.beginPath(); g.moveTo(12, 100); g.bezierCurveTo(10, 56, 18, 20, 40, 12); g.bezierCurveTo(62, 20, 70, 56, 68, 100); g.closePath();
  g.fillStyle = qLinear(g, 10, 10, 70, 100, [[0, "rgb(46,50,60)"], [0.6, "rgb(14,16,22)"], [1, "rgb(2,2,4)"]]); g.fill();
  qFios(g, rnd, 70, 10, 14, 70, 100, 1.45, 0.4, 30, ["rgba(130,136,150,0.2)", "rgba(0,0,0,0.6)"], 1.4);
  g.beginPath(); g.ellipse(40, 44, 14, 20, 0, 0, Math.PI * 2); g.fillStyle = "rgb(1,1,2)"; g.fill();
  qSuave(g, 40, 44, 16, 22, "0,0,0", 0.9);
  qOlhoVermelho(g, 34, 42, 2.1, 0.38, 0.3); qOlhoVermelho(g, 46, 42, 2.1, 0.38, -0.3);
  qSuave(g, 40, 90, 34, 12, "150,160,176", 0.22); qSuave(g, 22, 80, 12, 6, "150,160,176", 0.12);
}
//@@ARQUIVO js/labirinto/quadros/monstros-b.js
/* js/labirinto/quadros/monstros-b.js
   QUADROS NAS PAREDES: os quatro últimos monstros (aranha, lobisomem, tentáculos e morto-vivo). Mesmos parâmetros de monstros-a.js.
*/

// Aranha enorme: pernas peludas, abdômen, oito olhos e as presas.
function qMonstroAranha(g, rnd) {
  // aranha enorme
  g.strokeStyle = "rgba(210,210,216,0.18)"; g.lineWidth = 0.4;

  for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(34 + k * 6, 100); g.stroke(); }

  for (const dx of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const y0 = 40 + k * 4;
      const jx = 40 + dx * (22 + k * 2);
      const jy = 14 + k * 8;

      g.lineCap = "round";
      g.strokeStyle = "rgb(18,12,10)"; g.lineWidth = 3.2;
      g.beginPath(); g.moveTo(40 + dx * 7, y0); g.quadraticCurveTo(40 + dx * 14, jy - 6, jx, jy); g.lineTo(40 + dx * 36, 70 + k * 6); g.stroke();
      g.strokeStyle = "rgba(190,150,110,0.35)"; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(40 + dx * 7 - 1, y0 - 1); g.quadraticCurveTo(40 + dx * 14 - 1, jy - 7, jx - 1, jy - 1); g.stroke();
    }
  }

  g.beginPath(); g.ellipse(40, 70, 18, 22, 0, 0, Math.PI * 2);
  g.fillStyle = qLinear(g, 22, 50, 58, 92, [[0, "rgb(98,70,50)"], [0.5, "rgb(46,30,22)"], [1, "rgb(8,5,4)"]]); g.fill();
  g.save(); g.beginPath(); g.ellipse(40, 70, 18, 22, 0, 0, Math.PI * 2); g.clip();
  qFios(g, rnd, 160, 20, 48, 60, 94, 1.6, 2.4, 5, ["rgba(190,150,100,0.35)", "rgba(10,6,4,0.6)"], 0.5);
  qSuave(g, 36, 62, 6, 8, "255,190,120", 0.18);
  g.restore();
  g.beginPath(); g.ellipse(40, 42, 12.5, 11, 0, 0, Math.PI * 2);
  g.fillStyle = qLinear(g, 28, 30, 52, 54, [[0, "rgb(112,82,58)"], [1, "rgb(16,10,8)"]]); g.fill();
  qFios(g, rnd, 60, 28, 32, 52, 53, 1.57, 1.8, 4, ["rgba(210,170,120,0.35)", "rgba(10,6,4,0.6)"], 0.5);
  qOlhoVermelho(g, 34.5, 39, 2.5, 0.85); qOlhoVermelho(g, 45.5, 39, 2.5, 0.85);
  qOlhoVermelho(g, 29.5, 42.5, 1.5, 0.85); qOlhoVermelho(g, 50.5, 42.5, 1.5, 0.85);

  for (const dx of [-1, 1]) { qOlhoVermelho(g, 38 + dx * 2, 44.4, 0.9, 0.85); qOlhoVermelho(g, 40 + dx * 7, 35.6, 0.9, 0.85); }

  for (const dx of [-1, 1]) {
    g.beginPath(); g.moveTo(40 + dx * 3, 48); g.quadraticCurveTo(40 + dx * 8, 54, 40 + dx * 4, 59); g.quadraticCurveTo(40 + dx * 4.6, 54, 40 + dx * 1, 49); g.closePath();
    g.fillStyle = qLinear(g, 40, 48, 40, 59, [[0, "rgb(70,44,30)"], [1, "rgb(224,208,170)"]]); g.fill();
  }
}

// Lobisomem: pelagem em pinceladas, focinho claro, orelhas pontudas e dentes.
function qMonstroLobisomem(g, rnd) {
  // lobisomem
  for (const dx of [-1, 1]) {
    g.beginPath(); g.moveTo(40 + dx * 10, 30); g.lineTo(40 + dx * 17, 8); g.lineTo(40 + dx * 21, 36); g.closePath();
    g.fillStyle = qRgb([66, 46, 30]); g.fill();
    g.beginPath(); g.moveTo(40 + dx * 12, 30); g.lineTo(40 + dx * 17, 14); g.lineTo(40 + dx * 19, 33); g.closePath(); g.fillStyle = "rgba(24,10,8,0.8)"; g.fill();
  }

  qMassa(g, rnd, () => { g.beginPath(); g.moveTo(12, 100); g.bezierCurveTo(14, 76, 24, 66, 32, 62); g.lineTo(48, 62); g.bezierCurveTo(56, 66, 66, 76, 68, 100); g.closePath(); }, "rgb(52,38,26)", ["rgba(120,92,62,0.6)", "rgba(10,6,4,0.7)"], 1.4, 0.8, 160, 9, 0.7);
  qMassa(g, rnd, () => { g.beginPath(); g.ellipse(40, 42, 17.5, 21, 0, 0, Math.PI * 2); }, "rgb(92,68,46)", ["rgba(160,124,86,0.7)", "rgba(30,20,12,0.8)", "rgba(70,50,34,0.8)"], 1.57, 3.4, 420, 7, 0.55);
  qSuave(g, 54, 46, 9, 22, "0,0,0", 0.5);
  qSuave(g, 40, 56, 9, 10, "168,138,100", 0.9);
  qFios(g, rnd, 80, 32, 48, 48, 64, 1.57, 1.4, 5, ["rgba(210,180,140,0.5)", "rgba(80,56,36,0.7)"], 0.5);
  g.fillStyle = "rgb(8,6,6)"; g.beginPath(); g.ellipse(40, 50, 3.6, 2.4, 0, 0, Math.PI * 2); g.fill(); qSuave(g, 39, 49.4, 1.2, 0.7, "255,255,255", 0.4);
  g.beginPath(); g.moveTo(31, 57); g.quadraticCurveTo(40, 68, 49, 57); g.quadraticCurveTo(40, 60, 31, 57); g.fillStyle = "rgb(30,4,4)"; g.fill();
  qDentes(g, 32.5, 47.5, 58, 6, 5, [236,226,196], rnd);
  qDentes(g, 34, 46, 63, 4, -3.6, [226,214,184], rnd);
  qSuave(g, 31, 38, 6, 3.5, "10,6,4", 0.8, 0.3); qSuave(g, 49, 38, 6, 3.5, "10,6,4", 0.8, -0.3);
  qOlhoVermelho(g, 32, 40, 1.7, 0.6, 0.3); qOlhoVermelho(g, 48, 40, 1.7, 0.6, -0.3);
}

// Horror de tentáculos com a cabeça cheia de olhos e uma boca em círculo de dentes.
function qMonstroTentaculos(g, rnd) {
  // horror de tentáculos e muitos olhos
  for (let k = 0; k < 7; k++) {
    const x0 = 24 + k * 5.4;
    const x1 = 6 + k * 11 + (rnd() - 0.5) * 6;

    g.lineCap = "round";
    g.strokeStyle = qLinear(g, x0, 56, x1, 100, [[0, "rgb(92,60,110)"], [1, "rgb(14,8,20)"]]); g.lineWidth = 5.4 - (k % 3) * 0.8;
    g.beginPath(); g.moveTo(x0, 56); g.bezierCurveTo(x0 + (k % 2 ? 14 : -14), 68, x1 - (k % 2 ? 12 : -12), 80, x1, 100); g.stroke();
    g.strokeStyle = "rgba(210,170,230,0.28)"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x0 - 1, 57); g.bezierCurveTo(x0 + (k % 2 ? 14 : -14) - 1, 68, x1 - (k % 2 ? 12 : -12) - 1, 80, x1 - 1, 100); g.stroke();
  }

  g.beginPath(); g.ellipse(40, 38, 19, 19, 0, 0, Math.PI * 2);
  g.fillStyle = qLinear(g, 24, 20, 58, 58, [[0, "rgb(142,98,160)"], [0.5, "rgb(84,50,100)"], [1, "rgb(18,8,26)"]]); g.fill();
  g.save(); g.beginPath(); g.ellipse(40, 38, 19, 19, 0, 0, Math.PI * 2); g.clip();
  qFios(g, rnd, 60, 22, 20, 58, 58, 0.5, 3, 5, ["rgba(30,10,40,0.35)", "rgba(210,170,230,0.16)"], 0.6);
  qSuave(g, 32, 26, 8, 5, "255,235,255", 0.35, -0.4); qSuave(g, 54, 46, 9, 20, "0,0,0", 0.5);
  g.restore();
  qOlhoVermelho(g, 40, 32, 3.4, 0.9); qOlhoVermelho(g, 29, 38, 1.8, 0.9); qOlhoVermelho(g, 51, 38, 1.8, 0.9);
  qOlhoVermelho(g, 33, 24, 1.2, 0.9); qOlhoVermelho(g, 47, 24, 1.2, 0.9); qOlhoVermelho(g, 34, 46, 1.4, 0.9); qOlhoVermelho(g, 46, 46, 1.4, 0.9);
  g.beginPath(); g.ellipse(40, 54, 8, 3, 0, 0, Math.PI * 2); g.fillStyle = "rgb(16,2,10)"; g.fill();
  qDentes(g, 33, 47, 52.8, 10, 3, [220, 210, 196], rnd);
  qDentes(g, 33, 47, 55.4, 10, -2.4, [220, 210, 196], rnd);
}

// Morto-vivo apodrecido: pele manchada, bochecha rasgada mostrando a mandíbula, um olho vermelho.
function qMonstroMortoVivo(g, rnd) {
  // morto-vivo apodrecido
  qMassa(g, rnd, () => { g.beginPath(); g.moveTo(14, 100); g.bezierCurveTo(16, 80, 26, 70, 33, 65); g.lineTo(47, 65); g.bezierCurveTo(54, 70, 64, 80, 66, 100); g.closePath(); }, "rgb(40,38,30)", ["rgba(104,98,76,0.4)", "rgba(8,8,6,0.7)"], 1.2, 1.2, 60, 14, 1);
  g.fillStyle = "rgba(16,16,12,0.9)"; g.beginPath(); g.moveTo(30, 66); g.lineTo(34, 76); g.lineTo(38, 68); g.lineTo(40, 80); g.lineTo(44, 67); g.lineTo(50, 74); g.lineTo(50, 66); g.closePath(); g.fill();
  g.beginPath(); g.ellipse(40, 44, 14.5, 19.5, 0, 0, Math.PI * 2);
  g.fillStyle = qLinear(g, 26, 24, 54, 64, [[0, "rgb(146,150,118)"], [0.55, "rgb(108,112,86)"], [1, "rgb(64,68,50)"]]); g.fill();
  g.save(); g.beginPath(); g.ellipse(40, 44, 14.5, 19.5, 0, 0, Math.PI * 2); g.clip();
  qSuave(g, 36, 30, 9, 9, "230,230,190", 0.22); qSuave(g, 53, 48, 7, 20, "0,0,0", 0.5);
  qSuave(g, 30, 54, 5, 6, "70,74,40", 0.5); qSuave(g, 48, 32, 4, 5, "92,40,34", 0.55); qSuave(g, 44, 58, 6, 4, "50,20,16", 0.5);
  qFios(g, rnd, 70, 26, 24, 54, 64, 1.4, 2.4, 5, ["rgba(40,46,30,0.4)", "rgba(190,190,150,0.15)", "rgba(80,16,12,0.35)"], 0.5);
  // bochecha rasgada mostrando a mandíbula
  g.fillStyle = "rgb(18,4,4)"; g.beginPath(); g.moveTo(26, 52); g.lineTo(34, 54); g.lineTo(34, 62); g.lineTo(27, 60); g.closePath(); g.fill();
  g.restore();
  g.fillStyle = "rgb(214,204,170)"; for (let k = 0; k < 4; k++) g.fillRect(27.4 + k * 1.7, 55 + (k % 2) * 0.4, 1.1, 4.4);
  qSuave(g, 33, 40, 5.6, 4.4, "2,2,2", 0.95); qSuave(g, 47, 40, 5, 4, "6,4,2", 0.8);
  qOlhoVermelho(g, 47, 40, 1.6, 0.7);
  g.fillStyle = "rgba(8,6,6,0.9)"; g.beginPath(); g.moveTo(40, 46); g.lineTo(38.2, 53); g.lineTo(40, 52); g.lineTo(41.8, 53); g.closePath(); g.fill();
  g.strokeStyle = "rgba(14,6,4,0.9)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(34, 60); g.quadraticCurveTo(41, 62.5, 48, 59.5); g.stroke();
  g.strokeStyle = "rgba(90,8,8,0.55)"; g.lineWidth = 1;

  for (let k = 0; k < 4; k++) { const x = 34 + k * 4; g.beginPath(); g.moveTo(x, 60); g.lineTo(x + (rnd() - 0.5) * 2, 66 + rnd() * 8); g.stroke(); }

  g.strokeStyle = "rgba(26,22,16,0.8)"; g.lineWidth = 0.6;

  for (let k = 0; k < 9; k++) { const x = 27 + rnd() * 26; g.beginPath(); g.moveTo(x, 26 + rnd() * 3); g.quadraticCurveTo(x + (rnd() - 0.5) * 8, 20, x + (rnd() - 0.5) * 12, 14 + rnd() * 8); g.stroke(); }
}
//@@ARQUIVO js/labirinto/quadros/monstros.js
/* js/labirinto/quadros/monstros.js
   QUADROS NAS PAREDES: pinta um monstro: o fundo, o desenho do monstro e, quando a boca da animação está aberta, o escuro por dentro e a mandíbula.
*/

// Monstro v (0 a 7) -> função que o pinta
const QUADROS_MONSTRO_PINTORES = [qMonstroCarnical, qMonstroDemonio, qMonstroCaveira, qMonstroEspectro, qMonstroAranha, qMonstroLobisomem, qMonstroTentaculos, qMonstroMortoVivo];

// Pinta o monstro v (0 a 7): fundo, desenho e a boca abrindo (animação dos quadros vivos).
function qPintarMonstro(g, v, rnd) {
  const fundos = [[[32, 40, 34], [4, 6, 5]], [[56, 20, 16], [8, 2, 2]], [[34, 36, 44], [5, 5, 9]], [[26, 30, 38], [3, 4, 7]], [[40, 32, 28], [6, 4, 3]], [[42, 32, 22], [7, 5, 3]], [[40, 26, 50], [5, 3, 9]], [[34, 38, 26], [5, 6, 3]]];

  qFundo(g, fundos[v][0], fundos[v][1], rnd);

  QUADROS_MONSTRO_PINTORES[v](g, rnd);
  // boca abrindo: o escuro por dentro aparece e a mandíbula desce
  const boca = [[40, 55, 16], [40, 57, 14], [40, 60, 12], null, null, [40, 58, 12], [40, 54, 12], [40, 60, 10]][v];

  if (boca && qAnim.boca > 0) {
    const [bx, by, bl] = boca;
    const d = qAnim.boca;
    const r2 = qAleatorio(v + 5);

    g.beginPath(); g.ellipse(bx, by + 2 + d * 2.4, bl * 0.42, d * 3.6, 0, 0, Math.PI * 2); g.fillStyle = "rgb(10,0,0)"; g.fill();
    qDentes(g, bx - bl * 0.3, bx + bl * 0.3, by, 6, 4.5, [228, 218, 186], r2);
    qDentes(g, bx - bl * 0.28, bx + bl * 0.28, by + 2 + d * 6, 5, -3.2, [214, 204, 172], r2);
  }
}
//@@ARQUIVO js/labirinto/quadros/acabamento.js
/* js/labirinto/quadros/acabamento.js
   QUADROS NAS PAREDES: o acabamento de todo quadro: verniz, grão, rachaduras, moldura de madeira e dourado, e os olhos que brilham.
*/

// ---------------------------------------------------------------- acabamento
function qAcabamento(g, rnd, monstro) {
  // verniz amarelado e escuro
  g.fillStyle = monstro ? "rgba(20,10,0,0.16)" : "rgba(60,34,8,0.2)";
  g.fillRect(0, 0, LAB_QUADRO_W, LAB_QUADRO_H);

  // grão da tela
  for (let k = 0; k < 1500; k++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(0,0,0,0.07)" : "rgba(255,240,210,0.05)";
    g.fillRect(rnd() * LAB_QUADRO_W, rnd() * LAB_QUADRO_H, 0.8, 0.8);
  }

  // rachaduras do verniz
  for (let k = 0; k < 9; k++) {
    let x = 6 + rnd() * 68;
    let y = 6 + rnd() * 88;

    g.strokeStyle = "rgba(0,0,0,0.28)"; g.lineWidth = 0.35;
    g.beginPath(); g.moveTo(x, y);

    for (let s = 0; s < 5; s++) { x += (rnd() - 0.5) * 7; y += rnd() * 5; g.lineTo(x, y); }

    g.stroke();
  }

  // manchas de umidade e poeira nos cantos
  qSuave(g, 6, 94, 24, 14, "20,14,6", 0.5);
  qSuave(g, 76, 8, 22, 14, "20,14,6", 0.4);
  qSuave(g, 60 + rnd() * 10, 80, 10, 7, "60,70,40", 0.12);
  qSuave(g, 40, 50, 60, 70, "0,0,0", 0);

  const vinheta = g.createRadialGradient(40, 46, 22, 40, 50, 62);

  vinheta.addColorStop(0, "rgba(0,0,0,0)");
  vinheta.addColorStop(1, "rgba(0,0,0,0.6)");
  g.fillStyle = vinheta;
  g.fillRect(0, 0, LAB_QUADRO_W, LAB_QUADRO_H);
}

// Moldura de madeira entalhada com filete dourado e rosetas nos cantos.
function qMoldura(g, rnd, monstro) {
  const W = LAB_QUADRO_W;
  const H = LAB_QUADRO_H;
  const m = 7;

  // madeira escura entalhada
  g.beginPath(); g.rect(0, 0, W, H); g.rect(m, m, W - 2 * m, H - 2 * m);
  g.fillStyle = qLinear(g, 0, 0, W, H, monstro ? [[0, "rgb(86,62,40)"], [0.5, "rgb(46,30,18)"], [1, "rgb(26,16,10)"]] : [[0, "rgb(196,152,66)"], [0.45, "rgb(120,82,30)"], [1, "rgb(52,32,12)"]]);
  g.fill("evenodd");
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.rect(m, m, W - 2 * m, H - 2 * m); g.clip("evenodd");

  for (let k = 0; k < 120; k++) {
    g.strokeStyle = rnd() < 0.5 ? "rgba(255,226,150,0.14)" : "rgba(0,0,0,0.2)"; g.lineWidth = 0.4;
    const y = rnd() * H;
    g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + (rnd() - 0.5) * 3); g.stroke();
  }

  g.restore();

  // relevo: luz no alto e à esquerda, sombra embaixo e à direita
  g.strokeStyle = "rgba(255,236,170,0.6)"; g.lineWidth = 0.8;
  g.beginPath(); g.moveTo(0.5, H - 0.5); g.lineTo(0.5, 0.5); g.lineTo(W - 0.5, 0.5); g.stroke();
  g.strokeStyle = "rgba(0,0,0,0.6)";
  g.beginPath(); g.moveTo(W - 0.5, 0.5); g.lineTo(W - 0.5, H - 0.5); g.lineTo(0.5, H - 0.5); g.stroke();

  // filete dourado junto à pintura
  g.strokeStyle = qLinear(g, 0, 0, W, H, [[0, "rgb(246,214,120)"], [0.5, "rgb(170,124,40)"], [1, "rgb(96,66,18)"]]); g.lineWidth = 1.6;
  g.strokeRect(m - 1, m - 1, W - 2 * m + 2, H - 2 * m + 2);
  g.strokeStyle = "rgba(0,0,0,0.65)"; g.lineWidth = 1.2;
  g.strokeRect(m + 0.8, m + 0.8, W - 2 * m - 1.6, H - 2 * m - 1.6);
  g.strokeStyle = "rgba(0,0,0,0.5)"; g.lineWidth = 0.8;
  g.strokeRect(3, 3, W - 6, H - 6);

  // rosetas nos cantos
  for (const [x, y] of [[3.6, 3.6], [W - 3.6, 3.6], [3.6, H - 3.6], [W - 3.6, H - 3.6]]) {
    qSuave(g, x, y, 3, 3, "230,190,90", monstro ? 0.55 : 0.9);
    qSuave(g, x - 0.5, y - 0.5, 1, 1, "255,246,200", 0.7);
  }

  // sujeira antiga na madeira
  qSuave(g, 10, H - 2, 20, 4, "0,0,0", 0.4);
}

// Marca os pixels de vermelho vivo dos monstros como luminosos (alfa 254).
function qFinalizar(px, monstro) {
  // olhos que brilham: pixels de vermelho vivo ganham alfa 254 (o motor desenha sem aplicar a luz)
  if (!monstro) return;

  for (let k = 0; k < px.length; k++) {
    const cor = px[k];
    const r = cor & 255;
    const gr = (cor >>> 8) & 255;
    const b = (cor >>> 16) & 255;

    if (r > 215 && gr < 95 && b < 85) px[k] = ((254 << 24) | (cor & 0xffffff)) >>> 0;
  }
}
//@@ARQUIVO js/labirinto/quadros/pintura.js
/* js/labirinto/quadros/pintura.js
   QUADROS NAS PAREDES: pintar um quadro inteiro (retrato ou monstro, parado ou com a pose da animação) e criar os 16 quadros parados.
*/

let qCanvasGrande = null;

// pinta o quadro n (com ou sem animação) e devolve os pixels
function labPintarQuadro(i, anim) {
  const S = 2;

  if (!qCanvasGrande) {
    qCanvasGrande = document.createElement("canvas");
    qCanvasGrande.width = LAB_QUADRO_W * S;
    qCanvasGrande.height = LAB_QUADRO_H * S;
  }

  qAnim = anim || { olhar: 0, boca: 0, dx: 0, dy: 0, rot: 0 };

  const monstro = i >= LAB_QUADROS_PESSOAS;
  const rnd = qAleatorio(i * 977 + 31);
  const g = qCanvasGrande.getContext("2d");

  g.setTransform(S, 0, 0, S, 0, 0);
  g.clearRect(0, 0, LAB_QUADRO_W, LAB_QUADRO_H);
  g.save();
  g.beginPath();
  g.rect(7, 7, LAB_QUADRO_W - 14, LAB_QUADRO_H - 14);
  g.clip();

  if (monstro) qPintarMonstro(g, i - LAB_QUADROS_PESSOAS, rnd);
  else qPintarPessoa(g, i, rnd);

  g.restore();
  g.save();
  g.beginPath();
  g.rect(7, 7, LAB_QUADRO_W - 14, LAB_QUADRO_H - 14);
  g.clip();
  qAcabamento(g, rnd, monstro);
  g.restore();
  qMoldura(g, rnd, monstro);

  // reduz para o tamanho final (a redução suaviza as bordas)
  const c = document.createElement("canvas");

  c.width = LAB_QUADRO_W;
  c.height = LAB_QUADRO_H;

  const h = c.getContext("2d");

  h.imageSmoothingEnabled = true;
  h.imageSmoothingQuality = "high";
  h.drawImage(qCanvasGrande, 0, 0, LAB_QUADRO_W, LAB_QUADRO_H);

  const px = labCanvasParaSprite(c, () => false).px;

  qFinalizar(px, monstro);
  qAnim = { olhar: 0, boca: 0, dx: 0, dy: 0, rot: 0 };

  return px;
}

// Pinta os 16 quadros parados (8 retratos e 8 monstros).
function labCriarQuadros() {
  const quadros = [];

  for (let i = 0; i < LAB_QUADROS_TOTAL; i++) quadros.push(labPintarQuadro(i, null));

  return quadros;
}

// quais quadros podem ganhar vida: 3 retratos (mulher, velho, nobre) e todos os monstros
//@@ARQUIVO js/labirinto/quadros/animacao.js
/* js/labirinto/quadros/animacao.js
   QUADROS NAS PAREDES: quadros vivos: quais podem ter vida, os 6 passos da animação (cabeça balança e boca abre) e a escolha da pose
   conforme a distância e o lado do jogador. As poses são pintadas na hora, uma por imagem, e guardadas.
*/

// Quais quadros podem ganhar vida: 3 retratos (mulher, velho, nobre) e todos os monstros.
function labQuadroPodeSerVivo(tipo) {
  return tipo === 1 || tipo === 2 || tipo === 6 || tipo >= LAB_QUADROS_PESSOAS;
}

// os 6 passos do "tremor" (o 0 é a pose calma): cabeça balança, boca abre e fecha
const LAB_QUADRO_PASSOS = [
  { boca: 0, dx: 0, dy: 0, rot: 0 },
  { boca: 0.55, dx: -0.9, dy: 0.4, rot: -0.035 },
  { boca: 1, dx: 0.8, dy: -0.3, rot: 0.03 },
  { boca: 0.35, dx: -0.7, dy: 0.5, rot: -0.04 },
  { boca: 0.9, dx: 1, dy: -0.4, rot: 0.035 },
  { boca: 0.2, dx: -0.5, dy: 0.2, rot: -0.025 },
];

const labQuadroAnimado = { quadrosPorCena: new Map(), tempo: -1, mapa: null, novosNestaCena: 0 };

// Pixels do quadro que está na face `qi` da parede, com os olhos virados para o jogador e, de perto, boca e cabeça mexendo.
// Os quadros vivos são pintados sob demanda (no máximo 1 nova pose por imagem) e guardados.
function labQuadroDaParede(mapa, tex, tipo, qi, p) {
  const parado = tex.quadros[tipo];

  if (!mapa.quadrosVivos || !mapa.quadrosVivos[qi] || p.tempo === undefined) return parado;

  const c = labQuadroAnimado;

  if (c.tempo !== p.tempo || c.mapa !== mapa) {
    c.tempo = p.tempo;
    c.mapa = mapa;
    c.quadrosPorCena.clear();
    c.novosNestaCena = 0;
  }

  if (c.quadrosPorCena.has(qi)) return c.quadrosPorCena.get(qi);

  const tam = mapa.tam;
  const face = qi % 4;
  const cel = (qi - face) / 4;
  const cx = (cel % tam) + 0.5 + (face === 0 ? -0.5 : face === 1 ? 0.5 : 0);
  const cy = ((cel / tam) | 0) + 0.5 + (face === 2 ? -0.5 : face === 3 ? 0.5 : 0);
  const dx = p.x - cx;
  const dy = p.y - cy;
  const dist = Math.hypot(dx, dy);
  let r = parado;

  if (dist < 9) {
    // eixo da largura do quadro, visto de frente (o mesmo sentido em que a textura é lida)
    const u = face === 0 ? -dy : face === 1 ? dy : face === 2 ? dx : -dx;
    const olhar = u / (dist || 1) > 0.3 ? 1 : u / (dist || 1) < -0.3 ? -1 : 0;
    const passo = dist < 6 ? 1 + (Math.floor(p.tempo * 9 + cel * 0.37) % 5) : 0;
    const chave = `${tipo}|${olhar}|${passo}`;
    const cache = tex.quadrosVivos || (tex.quadrosVivos = new Map());

    r = cache.get(chave);

    if (!r && c.novosNestaCena < 1) {
      c.novosNestaCena++;
      r = labPintarQuadro(tipo, { olhar, ...LAB_QUADRO_PASSOS[passo] });
      cache.set(chave, r);
    }

    if (!r) r = cache.get(`${tipo}|${olhar}|0`) || parado;
  }

  c.quadrosPorCena.set(qi, r);

  return r;
}

// Escolhe onde pendurar os quadros: paredes que dão para um corredor ou sala, longe do início e dos móveis
//@@ARQUIVO js/labirinto/quadros/colocar.js
/* js/labirinto/quadros/colocar.js
   QUADROS NAS PAREDES: onde pendurar os quadros em cada mapa (e quais deles ganham vida).
*/

// Escolhe onde pendurar os quadros: paredes que dão para um corredor ou sala, longe do início e dos móveis.
function labColocarQuadros(mapa, semente) {
  const rnd = labAleatorio((semente * 7919 + 4242) >>> 0);
  const tam = mapa.tam;
  const q = new Int16Array(tam * tam * 4);
  const vivos = new Uint8Array(tam * tam * 4);
  const feitos = [];
  const dirs = [[-1, 0, 0], [1, 0, 1], [0, -1, 2], [0, 1, 3]];     // face 0: aberta para oeste (-x) ... 3: aberta para sul (+y)

  for (let y = 1; y < tam - 1; y++) {
    for (let x = 1; x < tam - 1; x++) {
      const i = y * tam + x;

      if (mapa.tiles[i] !== 1 || !mapa.tipos[i] || mapa.tipos[i] === 5) continue;

      for (const [dx, dy, face] of dirs) {
        const nx = x + dx;
        const ny = y + dy;

        if (mapa.tiles[ny * tam + nx] !== 0) continue;
        if (rnd() > 0.13) continue;
        if (Math.abs(nx + 0.5 - mapa.inicio.x) + Math.abs(ny + 0.5 - mapa.inicio.y) < 4) continue;
        if (feitos.some(([fx, fy]) => Math.abs(fx - x) + Math.abs(fy - y) < 4)) continue;

        // não pendura onde há móvel encostado
        const cx = x + 0.5 + dx * 0.5;
        const cy = y + 0.5 + dy * 0.5;

        if (mapa.moveis.some((mv) => Math.hypot(mv.x - cx, mv.y - cy) < 1.1)) continue;

        const monstro = rnd() < 0.45;
        const tipo = monstro ? LAB_QUADROS_PESSOAS + Math.floor(rnd() * LAB_QUADROS_MONSTROS) : Math.floor(rnd() * LAB_QUADROS_PESSOAS);

        q[i * 4 + face] = tipo + 1;
        if (labQuadroPodeSerVivo(tipo) && rnd() < 0.55) vivos[i * 4 + face] = 1;
        feitos.push([x, y]);
        break;
      }
    }
  }

  mapa.quadros = q;
  mapa.quadrosVivos = vivos;
  mapa.totalDeQuadros = feitos.length;
}
//@@ARQUIVO js/labirinto/moveis/modelos.js
/* js/labirinto/moveis/modelos.js
   MODELOS 3D DOS MÓVEIS. Cada móvel é um conjunto de caixas (e, no barril, um cilindro) em unidades do mundo
   (a parede tem altura 1). Ficam parados no chão com um giro fixo: quem anda em volta vê os lados de verdade,
   não uma figura que gira junto com a câmera. O desenho é feito por moveis/desenho.js.
   Tipos: 0 cadeira · 1 cadeira caída · 2 mesa quebrada · 3 caixa · 4 barril · 5 estante caída · 6 armário sem porta · 7 cama.
   Caixa: { x0, x1, y0, y1, z0, z1, tex, tom }   (tex: 0 madeira clara, 1 madeira escura, 2 caixote, 3 barril, 4 couro vermelho, 5 couro verde, 6 tecido manchado)
*/

const LAB_ESCALA_DOS_MOVEIS = 1.3;
const LAB_RAIO_DOS_MOVEIS = [0.26, 0.32, 0.42, 0.26, 0.18, 0.46, 0.34, 0.48];

// Caixa por centro (cx, cy), base (z0) e tamanho (sx, sy, sz), já com a escala dos móveis
function labCaixaDeMovel(cx, cy, z0, sx, sy, sz, tex, tom) {
  const e = LAB_ESCALA_DOS_MOVEIS;

  return {
    x0: (cx - sx / 2) * e, x1: (cx + sx / 2) * e,
    y0: (cy - sy / 2) * e, y1: (cy + sy / 2) * e,
    z0: z0 * e, z1: (z0 + sz) * e,
    tex: tex || 0, tom: tom || 1,
  };
}

function labCaixasDaCadeira() {
  const b = labCaixaDeMovel;
  const L = 0.025;
  const c = [];

  // pernas da frente (a da direita quebrou) e traseiras, que seguem até o alto do encosto
  c.push(b(-0.095, 0.095, 0, L, L, 0.2, 0, 0.95));
  c.push(b(0.095, 0.095, 0, L, L, 0.11, 0, 0.95));
  c.push(b(0.098, 0.097, 0.11, 0.013, 0.013, 0.03, 0, 1.3));
  c.push(b(-0.095, -0.095, 0, L, L, 0.43, 1, 0.9));
  c.push(b(0.095, -0.095, 0, L, L, 0.43, 1, 0.9));

  // assento, travessas das pernas, travessa de cima e ripas do encosto
  c.push(b(0, 0, 0.2, 0.23, 0.23, 0.025, 0, 1.05));
  c.push(b(0, 0.095, 0.07, 0.19, 0.013, 0.016, 1, 0.85));
  c.push(b(-0.095, 0, 0.07, 0.013, 0.19, 0.016, 1, 0.85));
  c.push(b(0.095, 0, 0.07, 0.013, 0.19, 0.016, 1, 0.85));
  c.push(b(0, -0.095, 0.385, 0.23, 0.022, 0.045, 0, 1));

  for (const x of [-0.055, 0, 0.055]) c.push(b(x, -0.095, 0.25, 0.02, 0.014, 0.13, 0, 0.95));

  return c;
}

// Cadeira tombada de costas: gira a cadeira em pé 90° em torno do eixo x
function labCaixasDaCadeiraCaida() {
  const e = LAB_ESCALA_DOS_MOVEIS;
  const folga = 0.1075 * e;

  return labCaixasDaCadeira().map((k) => ({
    x0: k.x0, x1: k.x1,
    y0: -k.z1, y1: -k.z0,
    z0: k.y0 + folga, z1: k.y1 + folga,
    tex: k.tex, tom: k.tom,
  }));
}

function labCaixasDaMesa() {
  const b = labCaixaDeMovel;
  const c = [];

  // tampo em duas partes: a da direita afundou e deixou uma fresta
  c.push(b(-0.15, 0, 0.325, 0.29, 0.36, 0.025, 0, 1.05));
  c.push(b(0.155, 0, 0.312, 0.29, 0.36, 0.025, 0, 1));

  // pernas (a da frente à direita quebrou) e travessas
  for (const [x, y, h] of [[-0.26, 0.15, 0.325], [-0.26, -0.15, 0.325], [0.26, -0.15, 0.325], [0.26, 0.15, 0.15]]) c.push(b(x, y, 0, 0.035, 0.035, h, 1, 0.95));

  c.push(b(0.262, 0.152, 0.15, 0.018, 0.018, 0.05, 0, 1.3));
  c.push(b(0, 0.15, 0.27, 0.5, 0.014, 0.05, 1, 0.85));
  c.push(b(0, -0.15, 0.27, 0.5, 0.014, 0.05, 1, 0.85));
  c.push(b(-0.26, 0, 0.27, 0.014, 0.3, 0.05, 1, 0.85));

  return c;
}

function labCaixasDaCaixa() {
  const b = labCaixaDeMovel;

  return [b(0, 0, 0, 0.26, 0.26, 0.26, 2, 1), b(0, 0, 0.26, 0.275, 0.275, 0.014, 2, 1.05)];
}


// Estante tombada de costas, aberta para cima, com livros nas divisões e alguns caídos no chão
function labCaixasDaEstante() {
  const b = labCaixaDeMovel;
  const c = [];

  c.push(b(0, 0, 0, 0.6, 0.38, 0.012, 1, 0.8));            // fundo (agora no chão)
  c.push(b(0, 0.19, 0, 0.6, 0.025, 0.12, 0, 0.95));        // laterais
  c.push(b(0, -0.19, 0, 0.6, 0.025, 0.12, 0, 0.95));
  c.push(b(0.3, 0, 0, 0.025, 0.38, 0.12, 0, 1));           // topo e base da estante
  c.push(b(-0.3, 0, 0, 0.025, 0.38, 0.12, 0, 1));

  for (const x of [-0.1, 0.1]) c.push(b(x, 0, 0.012, 0.02, 0.35, 0.1, 1, 0.9));   // prateleiras

  const livros = [
    [-0.23, -0.1, 0.03, 0.15, 0.085, 4], [-0.19, 0.05, 0.034, 0.16, 0.07, 5], [-0.22, 0.12, 0.03, 0.14, 0.09, 1],
    [0.0, -0.12, 0.03, 0.16, 0.08, 5], [0.03, 0.0, 0.034, 0.15, 0.1, 4], [0.0, 0.11, 0.03, 0.15, 0.075, 1],
    [0.2, -0.05, 0.03, 0.17, 0.09, 4], [0.22, 0.1, 0.03, 0.14, 0.08, 5],
  ];

  for (const [x, y, l, h, alt, tex] of livros) c.push(b(x, y, 0.012, l, h, alt, tex, 0.9));

  // livros e uma tábua soltos no chão, fora da estante
  c.push(b(0.38, -0.06, 0, 0.1, 0.14, 0.025, 4, 0.95));
  c.push(b(0.45, 0.1, 0, 0.13, 0.09, 0.022, 5, 0.9));
  c.push(b(-0.4, 0.16, 0, 0.16, 0.05, 0.015, 0, 0.9));

  return c;
}

// Armário em pé com a porta da direita arrancada; dá para ver a prateleira por dentro
function labCaixasDoArmario() {
  const b = labCaixaDeMovel;
  const c = [];

  c.push(b(0, 0, 0, 0.385, 0.22, 0.03, 1, 0.85));         // base
  c.push(b(0, 0, 0.665, 0.4, 0.23, 0.025, 0, 1));         // topo, um pouco saliente
  c.push(b(-0.18, 0, 0.03, 0.025, 0.22, 0.635, 0, 0.95));  // laterais
  c.push(b(0.18, 0, 0.03, 0.025, 0.22, 0.635, 0, 0.95));
  c.push(b(0, -0.1, 0.03, 0.34, 0.012, 0.635, 1, 0.8));    // fundo
  c.push(b(0, 0, 0.34, 0.335, 0.2, 0.015, 1, 0.9));        // prateleira
  c.push(b(-0.092, 0.105, 0.03, 0.17, 0.014, 0.635, 0, 1.05)); // porta que sobrou
  c.push(b(-0.03, 0.12, 0.34, 0.012, 0.03, 0.04, 1, 1.3));   // maçaneta
  c.push(b(0.06, 0.04, 0.355, 0.08, 0.12, 0.03, 6, 0.9));    // pano esquecido na prateleira

  return c;
}

function labCaixasDaCama() {
  const b = labCaixaDeMovel;
  const c = [];

  for (const [x, y] of [[-0.15, -0.28], [0.15, -0.28], [-0.15, 0.28], [0.15, 0.28]]) c.push(b(x, y, 0, 0.035, 0.035, 0.06, 1, 0.9));

  c.push(b(0, 0, 0.06, 0.34, 0.62, 0.04, 1, 0.95));        // estrado
  c.push(b(0, -0.3, 0.06, 0.36, 0.025, 0.26, 0, 0.95));    // cabeceira
  c.push(b(0, 0.3, 0.06, 0.36, 0.025, 0.12, 0, 0.95));     // pé da cama
  c.push(b(0, 0.02, 0.1, 0.31, 0.52, 0.07, 6, 1));         // colchão manchado
  c.push(b(0, -0.21, 0.17, 0.2, 0.12, 0.045, 6, 1.15));    // travesseiro
  c.push(b(0.015, 0.12, 0.17, 0.31, 0.3, 0.014, 5, 0.85)); // cobertor amassado
  c.push(b(0.17, 0.2, 0.1, 0.03, 0.2, 0.05, 5, 0.8));      // ponta do cobertor caída

  return c;
}

// Cada modelo: caixas, cilindro (só o barril), limites do volume e raio de colisão
function labMontarModelo(caixas, cilindro, tipo) {
  const m = { caixas, cilindro: cilindro || null, raio: LAB_RAIO_DOS_MOVEIS[tipo], x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z1: 0 };

  for (const k of caixas) {
    m.x0 = Math.min(m.x0, k.x0);
    m.x1 = Math.max(m.x1, k.x1);
    m.y0 = Math.min(m.y0, k.y0);
    m.y1 = Math.max(m.y1, k.y1);
    m.z1 = Math.max(m.z1, k.z1);
  }

  if (cilindro) {
    m.x0 = -cilindro.r;
    m.x1 = cilindro.r;
    m.y0 = -cilindro.r;
    m.y1 = cilindro.r;
    m.z1 = cilindro.h;
  }

  return m;
}

function labCriarModelosDeMoveis() {
  const e = LAB_ESCALA_DOS_MOVEIS;

  return [
    labMontarModelo(labCaixasDaCadeira(), null, 0),
    labMontarModelo(labCaixasDaCadeiraCaida(), null, 1),
    labMontarModelo(labCaixasDaMesa(), null, 2),
    labMontarModelo(labCaixasDaCaixa(), null, 3),
    labMontarModelo([], { r: 0.095 * e, h: 0.3 * e }, 4),
    labMontarModelo(labCaixasDaEstante(), null, 5),
    labMontarModelo(labCaixasDoArmario(), null, 6),
    labMontarModelo(labCaixasDaCama(), null, 7),
  ];
}
//@@ARQUIVO js/labirinto/moveis/madeira.js
/* js/labirinto/moveis/madeira.js
   TEXTURAS DOS MÓVEIS (128×128, desenhadas por código): madeira clara, madeira escura, caixote de tábuas com
   diagonal e pregos, e as tábuas do barril. Usam o mesmo ruído do resto do labirinto (labRuido, em texturas.js).
*/

function labTexMadeira(base, semente) {
  return labFazerTextura((x, y) => {
    const veio = labRuido(x * 5, y, 64, semente) * 0.55 + labRuido(x * 11, y * 0.7, 32, semente + 1) * 0.45;
    const fio = labHash(x, y >> 3, semente + 2) > 0.93 ? 0.7 : 1;
    const f = (0.55 + veio * 0.9) * fio;

    return [base[0] * f, base[1] * f, base[2] * f];
  });
}

function labTexCaixote() {
  return labFazerTextura((x, y) => {
    const tabua = y >> 5;
    const ly = y & 31;
    const veio = labRuido(x * 2, y * 3, 64, 91) * 0.6 + labRuido(x * 6, y, 16, 92) * 0.4;
    let f = (0.55 + veio * 0.8) * (0.85 + labHash(tabua, 3, 90) * 0.3);

    if (ly < 2) f *= 0.3;
    else if (ly < 4) f *= 0.7;

    let r = 112 * f;
    let g = 76 * f;
    let b = 44 * f;

    // moldura e diagonal em tábuas mais escuras
    const borda = x < 9 || x > 118 || y < 9 || y > 118;
    const diagonal = Math.abs(x - y) < 8 || Math.abs(x + y - 127) < 8;

    if (borda || diagonal) {
      r *= 0.62;
      g *= 0.6;
      b *= 0.6;

      if (borda && (Math.abs(x - 4) < 2 || Math.abs(x - 123) < 2) && (Math.abs(y - 4) < 2 || Math.abs(y - 123) < 2 || Math.abs(y - 64) < 2)) {
        r = 170;
        g = 170;
        b = 175;
      }
    }

    return [r, g, b];
  });
}

function labTexBarril() {
  return labFazerTextura((x, y) => {
    const dogas = x % 16;
    const veio = labRuido(x, y * 0.5, 64, 95) * 0.6 + labRuido(x * 3, y * 0.4, 32, 96) * 0.4;
    let f = (0.5 + veio * 0.9) * (0.8 + labHash(x >> 4, 5, 94) * 0.4);

    if (dogas < 1 || dogas > 14) f *= 0.35;

    return [104 * f, 68 * f, 38 * f];
  });
}

function labTexCouro(base, semente) {
  return labFazerTextura((x, y) => {
    const f = 0.55 + labFbm(x, y, semente) * 0.9;
    const risco = labHash(x >> 1, y >> 4, semente) > 0.96 ? 0.7 : 1;

    return [base[0] * f * risco, base[1] * f * risco, base[2] * f * risco];
  });
}

// Tecido velho, bege e manchado (colchão e travesseiro)
function labTexTecido() {
  return labFazerTextura((x, y) => {
    const trama = ((x + y) & 3) === 0 ? 0.92 : 1;
    const mancha = labFbm(x * 0.8, y * 0.8, 97);
    const f = (0.6 + labFbm(x, y, 98) * 0.7) * trama * (mancha > 0.6 ? 0.55 : 1);

    return [150 * f, 138 * f, 112 * f];
  });
}

function labCriarTexturasDeMoveis() {
  return [labTexMadeira([118, 80, 48], 81), labTexMadeira([80, 52, 30], 83), labTexCaixote(), labTexBarril(), labTexCouro([110, 26, 26], 85), labTexCouro([36, 78, 48], 86), labTexTecido()];
}
//@@ARQUIVO js/labirinto/moveis/geometria.js
/* js/labirinto/moveis/geometria.js
   GEOMETRIA DOS MÓVEIS: cortes de raio contra caixas e cilindro (barril) e a área da tela que cobre cada móvel.
   Usado por desenho.js; o resultado dos cortes fica em labCorte (objeto único, para não criar lixo por pixel).
*/

const labCorte = { t: 0, eixo: 0, sinal: 1 };

// Corta o raio contra uma caixa; devolve true e preenche labCorte se acertar (a frente da caixa)
function labCortarCaixa(k, ox, oy, oz, dx, dy, dz) {
  let tn = 0;
  let tf = 1e9;
  let eixo = -1;
  let sinal = 1;

  // x
  if (Math.abs(dx) < 1e-9) {
    if (ox < k.x0 || ox > k.x1) return false;
  } else {
    let t1 = (k.x0 - ox) / dx;
    let t2 = (k.x1 - ox) / dx;
    let s = -1;

    if (t1 > t2) { const a = t1; t1 = t2; t2 = a; s = 1; }
    if (t1 > tn) { tn = t1; eixo = 0; sinal = s; }
    if (t2 < tf) tf = t2;
    if (tn > tf) return false;
  }

  // y
  if (Math.abs(dy) < 1e-9) {
    if (oy < k.y0 || oy > k.y1) return false;
  } else {
    let t1 = (k.y0 - oy) / dy;
    let t2 = (k.y1 - oy) / dy;
    let s = -1;

    if (t1 > t2) { const a = t1; t1 = t2; t2 = a; s = 1; }
    if (t1 > tn) { tn = t1; eixo = 1; sinal = s; }
    if (t2 < tf) tf = t2;
    if (tn > tf) return false;
  }

  // z
  if (Math.abs(dz) < 1e-9) {
    if (oz < k.z0 || oz > k.z1) return false;
  } else {
    let t1 = (k.z0 - oz) / dz;
    let t2 = (k.z1 - oz) / dz;
    let s = -1;

    if (t1 > t2) { const a = t1; t1 = t2; t2 = a; s = 1; }
    if (t1 > tn) { tn = t1; eixo = 2; sinal = s; }
    if (t2 < tf) tf = t2;
    if (tn > tf) return false;
  }

  if (eixo < 0 || tn <= 0.02) return false;

  labCorte.t = tn;
  labCorte.eixo = eixo;
  labCorte.sinal = sinal;

  return true;
}

// Intervalo [labCorte.a, labCorte.b] em que o raio, visto de cima, está dentro do retângulo x0..x1 / y0..y1
function labIntervaloXY(x0, x1, y0, y1, ox, oy, dx, dy) {
  let tn = 0.02;
  let tf = 1e9;

  if (Math.abs(dx) < 1e-9) {
    if (ox < x0 || ox > x1) return false;
  } else {
    let t1 = (x0 - ox) / dx;
    let t2 = (x1 - ox) / dx;

    if (t1 > t2) { const a = t1; t1 = t2; t2 = a; }
    if (t1 > tn) tn = t1;
    if (t2 < tf) tf = t2;
    if (tn > tf) return false;
  }

  if (Math.abs(dy) < 1e-9) {
    if (oy < y0 || oy > y1) return false;
  } else {
    let t1 = (y0 - oy) / dy;
    let t2 = (y1 - oy) / dy;

    if (t1 > t2) { const a = t1; t1 = t2; t2 = a; }
    if (t1 > tn) tn = t1;
    if (t2 < tf) tf = t2;
    if (tn > tf) return false;
  }

  labCorte.a = tn;
  labCorte.b = tf;

  return true;
}

// Cilindro em pé (barril): lado e tampa de cima. eixo 0/1 = lado, 2 = tampa
function labCortarCilindro(cil, ox, oy, oz, dx, dy, dz) {
  let melhor = 1e9;
  let eixo = -1;
  const a = dx * dx + dy * dy;
  const b = ox * dx + oy * dy;
  const c = ox * ox + oy * oy - cil.r * cil.r;
  const disc = b * b - a * c;

  if (a > 1e-12 && disc > 0) {
    const t = (-b - Math.sqrt(disc)) / a;
    const z = oz + t * dz;

    if (t > 0.02 && z >= 0 && z <= cil.h) {
      melhor = t;
      eixo = 0;
    }
  }

  if (dz < -1e-9) {
    const t = (cil.h - oz) / dz;

    if (t > 0.02 && t < melhor) {
      const x = ox + t * dx;
      const y = oy + t * dy;

      if (x * x + y * y <= cil.r * cil.r) {
        melhor = t;
        eixo = 2;
      }
    }
  }

  if (eixo < 0) return false;

  labCorte.t = melhor;
  labCorte.eixo = eixo;
  labCorte.sinal = 1;

  return true;
}

// Retângulo da tela que cobre o volume do móvel (null se estiver fora de vista)
function labAreaDoMovel(c, mv, mod) {
  const m = c.m;
  const w = m.w;
  const h = m.h;
  const ca = mv.cosA;
  const sa = mv.senA;
  let xMin = 1e9;
  let xMax = -1e9;
  let yMin = 1e9;
  let yMax = -1e9;
  let perto = false;

  for (const lx of [mod.x0, mod.x1]) {
    for (const ly of [mod.y0, mod.y1]) {
      for (const z of [0, mod.z1]) {
        const rx = mv.x + ca * lx - sa * ly - c.p.x;
        const ry = mv.y + sa * lx + ca * ly - c.p.y;
        let D = rx * c.dirX + ry * c.dirY;

        if (D < 0.05) {
          perto = true;
          D = 0.05;
        }

        const lat = (-rx * c.dirY + ry * c.dirX) / (D * c.fov);
        const sx = ((lat + 1) / 2) * w;
        const sy = c.hz + (c.olho - z) * (h / D);

        xMin = Math.min(xMin, sx);
        xMax = Math.max(xMax, sx);
        yMin = Math.min(yMin, sy);
        yMax = Math.max(yMax, sy);
      }
    }
  }

  if (perto) {
    xMin = 0;
    xMax = w;
    yMin = 0;
    yMax = h;
  }

  const x0 = Math.max(0, Math.floor(xMin) - 1);
  const x1 = Math.min(w, Math.ceil(xMax) + 1);
  const y0 = Math.max(0, Math.floor(yMin) - 1);
  const y1 = Math.min(h, Math.ceil(yMax) + 1);

  if (x1 <= x0 || y1 <= y0) return null;

  return { x0, x1, y0, y1 };
}
//@@ARQUIVO js/labirinto/moveis/superficie.js
/* js/labirinto/moveis/superficie.js
   COR DA SUPERFÍCIE DOS MÓVEIS: dado o ponto onde o raio bateu, descobre a cor da textura (madeira, ferro do barril)
   e a normal da face. Escreve em labSup (objeto único, reaproveitado a cada pixel). A luz é aplicada por desenho.js.
*/

// Resultado: cor (r, g, b de 0 a 255) e normal (nx, ny, nz) do ponto atingido
const labSup = { r: 0, g: 0, b: 0, nx: 0, ny: 0, nz: 0 };

// Barril: tampa de cima (eixo 2) com buraco escuro no meio, ou lado com aros de ferro; hx, hy, hz = ponto no móvel
function labSuperficieDoCilindro(cil, eixo, hx, hy, hz, madeiras) {
  let r;
  let g;
  let b;

  if (eixo === 2) {
    const raio = Math.sqrt(hx * hx + hy * hy);

    labSup.nx = 0;
    labSup.ny = 0;
    labSup.nz = 1;

    if (raio < cil.r * 0.8) {
      r = 40;
      g = 24;
      b = 11;
    } else {
      const t = madeiras[1][(((hy * 700) & 127) << 7) | ((hx * 700) & 127)];

      r = t & 255;
      g = (t >>> 8) & 255;
      b = (t >>> 16) & 255;
    }
  } else {
    labSup.nx = hx / cil.r;
    labSup.ny = hy / cil.r;
    labSup.nz = 0;

    const rel = hz / cil.h;

    if ((rel > 0.1 && rel < 0.17) || (rel > 0.4 && rel < 0.47) || (rel > 0.66 && rel < 0.73) || (rel > 0.9 && rel < 0.96)) {
      r = 78;
      g = 80;
      b = 86;
    } else {
      const ang = Math.atan2(hy, hx);
      const t = madeiras[3][(((hz / cil.h) * 127) & 127) * LAB_TEX + (((ang / Math.PI) * 64 + 64) & 127)];

      r = t & 255;
      g = (t >>> 8) & 255;
      b = (t >>> 16) & 255;
    }
  }

  labSup.r = r;
  labSup.g = g;
  labSup.b = b;
}

// Caixa: textura da face atingida (eixo 0/1 = lados, 2 = topo/base), com o tom próprio da caixa
function labSuperficieDaCaixa(caixa, melhorEixo, melhorSinal, hx, hy, hz, madeiras) {
  labSup.nx = melhorEixo === 0 ? melhorSinal : 0;
  labSup.ny = melhorEixo === 1 ? melhorSinal : 0;
  labSup.nz = melhorEixo === 2 ? melhorSinal : 0;

  let u;
  let v;
  let su;
  let sv;
  let u0;

  if (melhorEixo === 0) {
    u = hy; v = hz; su = caixa.y1 - caixa.y0; sv = caixa.z1 - caixa.z0; u0 = caixa.y0;
  } else if (melhorEixo === 1) {
    u = hx; v = hz; su = caixa.x1 - caixa.x0; sv = caixa.z1 - caixa.z0; u0 = caixa.x0;
  } else {
    u = hx; v = hy; su = caixa.x1 - caixa.x0; sv = caixa.y1 - caixa.y0; u0 = caixa.x0;
  }

  const tom = caixa.tom;
  const tex = caixa.tex;
  let tx;
  let ty;

  if (tex === 2) {
    // caixote: a textura cobre a face inteira
    const vv = melhorEixo === 2 ? hy - caixa.y0 : hz - caixa.z0;

    tx = (((u - u0) / Math.max(0.001, su)) * 127) & 127;
    ty = ((vv / Math.max(0.001, sv)) * 127) & 127;
  } else if (su >= sv) {
    tx = (v * 760) & 127;
    ty = (u * 760) & 127;
  } else {
    tx = (u * 760) & 127;
    ty = (v * 760) & 127;
  }

  const t = madeiras[tex][(ty << 7) | tx];

  labSup.r = (t & 255) * tom;
  labSup.g = ((t >>> 8) & 255) * tom;
  labSup.b = ((t >>> 16) & 255) * tom;
}
//@@ARQUIVO js/labirinto/moveis/desenho.js
/* js/labirinto/moveis/desenho.js
   DESENHO DOS MÓVEIS EM 3D: para cada pixel da área do móvel na tela, um raio sai da câmera e é cortado contra as
   caixas (e o cilindro do barril) do modelo, que ficam presas ao mundo com posição e giro fixos. Assim a cadeira
   não "vira" para quem olha: ela é um objeto parado, visto de qualquer lado. A luz é a mesma das paredes
   (penumbra azulada + cone da lanterna com queda por distância), com sombreado pelo ângulo da face.
   Chamado por motor.js depois de paredes e chão e antes das figuras; guarda a profundidade por pixel em m.zmov
   para que a criatura, as chaves e as pilhas fiquem atrás dos móveis quando for o caso.
   As contas de geometria estão em geometria.js e as cores das superfícies em superficie.js.
*/


// c: { m (motor), p (parâmetros do quadro), dirX, dirY, planoX, planoY, fov, hz, luz: {...}, tex }
function labDesenharMoveis(c) {
  const m = c.m;
  const p = c.p;

  if (!p.moveis || !p.moveis.length || !p.modelosDeMoveis) return;

  const w = m.w;
  const h = m.h;
  const buf = m.buf;
  const zmov = m.zmov;
  const cone = m.cone;
  const L = c.luz;
  const madeiras = p.tex.madeiras;
  const cand = [];

  for (const mv of p.moveis) {
    const mod = p.modelosDeMoveis[mv.tipo];
    const dx0 = mv.x - p.x;
    const dy0 = mv.y - p.y;
    const prof = dx0 * c.dirX + dy0 * c.dirY;

    if (prof < -0.9 || prof > 16) continue;

    if (mv.cosA === undefined) {
      mv.cosA = Math.cos(mv.ang);
      mv.senA = Math.sin(mv.ang);
    }

    const area = labAreaDoMovel(c, mv, mod);

    if (!area) continue;

    const ca = mv.cosA;
    const sa = mv.senA;
    // origem da câmera no referencial do móvel (girado -ang)
    const ox = ca * -dx0 + sa * -dy0;
    const oy = -sa * -dx0 + ca * -dy0;
    const oz = c.olho;
    const util = [];

    for (let x = area.x0; x < area.x1; x++) {
      const camX = (2 * x) / w - 1;
      const rdx = c.dirX + c.planoX * camX;
      const rdy = c.dirY + c.planoY * camX;
      const ldx = ca * rdx + sa * rdy;
      const ldy = -sa * rdx + ca * rdy;
      const parede = m.zbuf[x];

      // só as caixas que o raio cruza, vistas de cima; isso também limita as linhas da tela a percorrer
      let nC = 0;
      let tnMin = 1e9;
      let tfMax = 0;

      for (let i = 0; i < mod.caixas.length; i++) {
        const k = mod.caixas[i];

        if (labIntervaloXY(k.x0, k.x1, k.y0, k.y1, ox, oy, ldx, ldy)) {
          cand[nC++] = k;
          if (labCorte.a < tnMin) tnMin = labCorte.a;
          if (labCorte.b > tfMax) tfMax = labCorte.b;
        }
      }

      if (mod.cilindro) {
        const r = mod.cilindro.r;

        if (labIntervaloXY(-r, r, -r, r, ox, oy, ldx, ldy)) {
          if (labCorte.a < tnMin) tnMin = labCorte.a;
          if (labCorte.b > tfMax) tfMax = labCorte.b;
          nC = nC || 0;
        } else if (nC === 0) {
          continue;
        }
      }

      if (nC === 0 && !mod.cilindro) continue;
      if (tnMin >= parede) continue;

      // linhas da tela em que o raio, entre tnMin e tfMax, passa pela altura do móvel (0 a z1)
      const dzMax = Math.max((mod.z1 - c.olho) / tnMin, (mod.z1 - c.olho) / tfMax);
      const dzMin = -c.olho / tnMin;
      const yIni = Math.max(area.y0, Math.floor(c.hz - dzMax * h) - 1);
      const yFim = Math.min(area.y1, Math.ceil(c.hz - dzMin * h) + 1);

      for (let y = yIni; y < yFim; y++) {
        const dz = (c.hz - y) / h;
        let achou = false;
        let caixa = null;

        labCorte.t = 1e9;

        let melhorT = 1e9;
        let melhorEixo = 0;
        let melhorSinal = 1;

        for (let i = 0; i < nC; i++) {
          const k = cand[i];

          if (labCortarCaixa(k, ox, oy, oz, ldx, ldy, dz) && labCorte.t < melhorT) {
            melhorT = labCorte.t;
            melhorEixo = labCorte.eixo;
            melhorSinal = labCorte.sinal;
            caixa = k;
            achou = true;
          }
        }

        let ehCilindro = false;

        if (mod.cilindro && labCortarCilindro(mod.cilindro, ox, oy, oz, ldx, ldy, dz) && labCorte.t < melhorT) {
          melhorT = labCorte.t;
          melhorEixo = labCorte.eixo;
          melhorSinal = 1;
          ehCilindro = true;
          achou = true;
        }

        if (!achou || melhorT >= parede) continue;

        const pi = y * w + x;

        if (zmov[pi] !== 0 && zmov[pi] < melhorT) continue;

        const hx = ox + melhorT * ldx;
        const hy = oy + melhorT * ldy;
        const hz = oz + melhorT * dz;
        // cor da textura e normal da face atingida (resultado em labSup)
        if (ehCilindro) labSuperficieDoCilindro(mod.cilindro, melhorEixo, hx, hy, hz, madeiras);
        else labSuperficieDaCaixa(caixa, melhorEixo, melhorSinal, hx, hy, hz, madeiras);

        let r = labSup.r;
        let g = labSup.g;
        let b = labSup.b;
        const nx = labSup.nx;
        const ny = labSup.ny;
        const nz = labSup.nz;

        // normal no mundo (gira pelo ângulo do móvel) e ângulo com o raio: faces de frente ficam mais claras
        const nwx = ca * nx - sa * ny;
        const nwy = sa * nx + ca * ny;
        const rl = Math.sqrt(rdx * rdx + rdy * rdy + dz * dz) || 1;
        let lam = -(nwx * rdx + nwy * rdy + nz * dz) / rl;

        lam = lam < 0 ? -lam : lam;

        const dono = 0.5 + 0.5 * lam + (nz > 0.5 ? 0.12 : 0);
        const chao = 0.55 + 0.45 * Math.min(1, hz / 0.06);
        const sombra = dono * chao;
        const aF = 1 / (1 + L.kF * melhorT * melhorT);
        const aA = 1 / (1 + L.kA * melhorT * melhorT);
        const k = cone[pi];

        r *= (L.AR * aA + L.FR * aF * k) * sombra;
        g *= (L.AG * aA + L.FG * aF * k) * sombra;
        b *= (L.AB * aA + L.FB * aF * k) * sombra;

        if (r > 255) r = 255;
        if (g > 255) g = 255;
        if (b > 255) b = 255;

        buf[pi] = 0xff000000 | (b << 16) | (g << 8) | r;
        zmov[pi] = melhorT;
        util.push(pi);
      }
    }

    // guarda os pixels escritos para limpar a profundidade ao fim do quadro
    if (util.length) m.sujos.push(util.splice(0));
  }
}

function labLimparProfundidadeDosMoveis(m) {
  for (const lista of m.sujos) for (let i = 0; i < lista.length; i++) m.zmov[lista[i]] = 0;

  m.sujos.length = 0;
}
//@@ARQUIVO js/labirinto/motor.js
/* js/labirinto/motor.js
   MOTOR 3D DO LABIRINTO: raycaster por software, pixel a pixel, num ImageData.
   Paredes, chão e teto texturizados, iluminação por pixel (luz ambiente azulada + cone da lanterna quente com queda
   por distância e piscadas), figuras (criatura, chave, pilha) ordenadas e recortadas pela profundidade das paredes.
   A resolução interna acompanha o tamanho da tela e baixa sozinha se o aparelho não der conta (ver jogo.js).
*/

const labMotor = { zmov: null, sujos: [], canvas: null, ctx: null, img: null, buf: null, zbuf: null, topo: null, base: null, cone: null, w: 0, h: 0 };

const LAB_LUZ = {
  ambiente: [0.2, 0.225, 0.3],   // luz fraquinha e azulada do corredor
  lanterna: [1.9, 1.64, 1.2],     // luz quente da lanterna
  quedaLanterna: 0.032,
  quedaAmbiente: 0.28,
  raioDoCone: 0.82,                // em alturas da tela
};

function labMotorPreparar(canvas, w, h) {
  const m = labMotor;

  if (m.canvas === canvas && m.w === w && m.h === h) return;

  canvas.width = w;
  canvas.height = h;
  m.canvas = canvas;
  m.w = w;
  m.h = h;
  m.ctx = canvas.getContext("2d", { alpha: false });
  m.img = m.ctx.createImageData(w, h);
  m.buf = new Uint32Array(m.img.data.buffer);
  m.zbuf = new Float32Array(w);
  m.topo = new Int32Array(w);
  m.base = new Int32Array(w);
  m.cone = new Float32Array(w * h);
  m.zmov = new Float32Array(w * h);
  m.sujos = [];

  const cx = w * 0.5;
  const cy = h * 0.56;
  const R = LAB_LUZ.raioDoCone;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (x - cx) / h;
      const dy = (y - cy) / h;
      let t = 1 - Math.sqrt(dx * dx * 0.85 + dy * dy * 1.25) / R;

      t = t < 0 ? 0 : t > 1 ? 1 : t;
      m.cone[y * w + x] = t * t * (3 - 2 * t);
    }
  }
}

// p: { mapa, x, y, ang, balanco (-1..1), olho (altura da câmera, 0.5 em pé), lanterna (0..1+), tempo, figuras: [{x,y,fig,alt,z}], tex }
function labRenderizar(p) {
  const m = labMotor;
  const w = m.w;
  const h = m.h;
  const buf = m.buf;
  const mapa = p.mapa;
  const tam = mapa.tam;
  const tiles = mapa.tiles;
  const tipos = mapa.tipos;
  const tex = p.tex;
  const px = p.x;
  const py = p.y;
  const dirX = Math.cos(p.ang);
  const dirY = Math.sin(p.ang);
  const fov = LAB.tela.campoDeVisao;
  const planoX = -dirY * fov;
  const planoY = dirX * fov;
  const hz = Math.round(h * 0.5 + p.balanco * h * 0.012);
  const olho = p.olho || 0.5;              // altura da câmera (0.5 = em pé; sobe ao pular)
  const AR = LAB_LUZ.ambiente[0];
  const AG = LAB_LUZ.ambiente[1];
  const AB = LAB_LUZ.ambiente[2];
  const FR = LAB_LUZ.lanterna[0] * p.lanterna;
  const FG = LAB_LUZ.lanterna[1] * p.lanterna;
  const FB = LAB_LUZ.lanterna[2] * p.lanterna;
  const cone = m.cone;
  const kF = LAB_LUZ.quedaLanterna;
  const kA = LAB_LUZ.quedaAmbiente;

  // ---- Paredes (uma coluna de cada vez) ----
  for (let x = 0; x < w; x++) {
    const camX = (2 * x) / w - 1;
    const rdx = dirX + planoX * camX;
    const rdy = dirY + planoY * camX;
    let mx = px | 0;
    let my = py | 0;
    const ddx = rdx === 0 ? 1e30 : Math.abs(1 / rdx);
    const ddy = rdy === 0 ? 1e30 : Math.abs(1 / rdy);
    let sdx;
    let sdy;
    let passoX;
    let passoY;

    if (rdx < 0) { passoX = -1; sdx = (px - mx) * ddx; } else { passoX = 1; sdx = (mx + 1 - px) * ddx; }
    if (rdy < 0) { passoY = -1; sdy = (py - my) * ddy; } else { passoY = 1; sdy = (my + 1 - py) * ddy; }

    let lado = 0;
    let tipo = 1;

    for (let i = 0; i < 80; i++) {
      if (sdx < sdy) { sdx += ddx; mx += passoX; lado = 0; } else { sdy += ddy; my += passoY; lado = 1; }

      if (mx < 0 || my < 0 || mx >= tam || my >= tam) break;

      const idx = my * tam + mx;

      if (tiles[idx] !== 0) {
        tipo = tipos[idx] || 1;
        break;
      }
    }

    // quadro pendurado nesta face da parede? (a face é a do lado em que o raio bateu)
    let quadro = null;

    if (mapa.quadros && tex.quadros && mx >= 0 && my >= 0 && mx < tam && my < tam) {
      const face = lado === 0 ? (rdx > 0 ? 0 : 1) : (rdy > 0 ? 2 : 3);
      const qi = (my * tam + mx) * 4 + face;
      const qv = mapa.quadros[qi];

      if (qv) quadro = labQuadroDaParede(mapa, tex, qv - 1, qi, p);
    }

    let perp = lado === 0 ? sdx - ddx : sdy - ddy;

    if (perp < 0.02) perp = 0.02;

    m.zbuf[x] = perp;

    let wallX = lado === 0 ? py + perp * rdy : px + perp * rdx;

    wallX -= Math.floor(wallX);

    let tx = (wallX * LAB_TEX) | 0;

    if ((lado === 0 && rdx > 0) || (lado === 1 && rdy < 0)) tx = LAB_TEX - 1 - tx;

    const altura = h / perp;
    let ini = hz - altura * (1 - olho);
    const passoTex = LAB_TEX / altura;
    let texPos = 0;

    if (ini < 0) {
      texPos = -ini * passoTex;
      ini = 0;
    }

    let fim = hz + altura * olho;

    if (fim > h) fim = h;

    const y0 = ini | 0;
    const y1 = fim | 0;

    m.topo[x] = y0;
    m.base[x] = y1;

    const t = tex.paredes[tipo];
    const lado_ = lado === 1 ? 0.78 : 1;
    const aF = (1 / (1 + kF * perp * perp)) * lado_;
    const aA = (1 / (1 + kA * perp * perp)) * lado_;
    const ar = AR * aA;
    const ag = AG * aA;
    const ab = AB * aA;
    const fr = FR * aF;
    const fg = FG * aF;
    const fb = FB * aF;

    for (let y = y0; y < y1; y++) {
      const vy = (texPos | 0) & 127;
      let c = t[vy * LAB_TEX + tx];
      const k = cone[y * w + x];
      let brilha = false;

      if (quadro !== null && tx >= 24 && tx < 104 && vy >= 14 && vy < 114) {
        c = quadro[(vy - 14) * 80 + (tx - 24)];
        brilha = c >>> 24 === 254;
      }

      let r = (c & 255) * (ar + fr * k);
      let g = ((c >>> 8) & 255) * (ag + fg * k);
      let b = ((c >>> 16) & 255) * (ab + fb * k);

      texPos += passoTex;

      if (brilha) {
        // olhos brilhantes dos monstros pintados: aparecem no escuro, só um pouco mais fracos de longe
        const f = 1 / (1 + 0.012 * perp * perp);

        r = (c & 255) * (0.55 + 0.45 * f);
        g = ((c >>> 8) & 255) * (0.55 + 0.45 * f);
        b = ((c >>> 16) & 255) * (0.55 + 0.45 * f);
      }

      if (r > 255) r = 255;
      if (g > 255) g = 255;
      if (b > 255) b = 255;

      buf[y * w + x] = 0xff000000 | (b << 16) | (g << 8) | r;
    }
  }

  // ---- Chão e teto (uma linha de cada vez) ----
  const rx0 = dirX - planoX;
  const ry0 = dirY - planoY;
  const rx1 = dirX + planoX;
  const ry1 = dirY + planoY;

  for (let y = 0; y < h; y++) {
    const ehChao = y > hz;
    const dist = ehChao ? y - hz : hz - y;

    if (dist <= 0) {
      for (let x = 0; x < w; x++) if (y >= m.base[x] || y < m.topo[x]) buf[y * w + x] = 0xff000000;

      continue;
    }

    const linhaDist = ((ehChao ? olho : 1 - olho) * h) / dist;
    const aF = 1 / (1 + kF * linhaDist * linhaDist);
    const aA = 1 / (1 + kA * linhaDist * linhaDist);
    const ar = AR * aA;
    const ag = AG * aA;
    const ab = AB * aA;
    const fr = FR * aF;
    const fg = FG * aF;
    const fb = FB * aF;
    const t = ehChao ? tex.chao : tex.teto;
    const passoX = (linhaDist * (rx1 - rx0)) / w;
    const passoY = (linhaDist * (ry1 - ry0)) / w;
    let fx = px + linhaDist * rx0;
    let fy = py + linhaDist * ry0;

    for (let x = 0; x < w; x++, fx += passoX, fy += passoY) {
      if (ehChao ? y < m.base[x] : y >= m.topo[x]) continue;

      const c = t[((fy * LAB_TEX) & 127) * LAB_TEX + ((fx * LAB_TEX) & 127)];
      const k = cone[y * w + x];
      let r = (c & 255) * (ar + fr * k);
      let g = ((c >>> 8) & 255) * (ag + fg * k);
      let b = ((c >>> 16) & 255) * (ab + fb * k);

      if (r > 255) r = 255;
      if (g > 255) g = 255;
      if (b > 255) b = 255;

      buf[y * w + x] = 0xff000000 | (b << 16) | (g << 8) | r;
    }
  }

  // ---- Móveis (objetos 3D fixos no mundo; ver moveis/desenho.js) ----
  if (typeof labDesenharMoveis === "function") {
    labDesenharMoveis({
      m, p, dirX, dirY, planoX, planoY, fov, hz, olho,
      luz: { AR, AG, AB, FR, FG, FB, kF, kA },
    });
  }

  // ---- Figuras (da mais longe para a mais perto) ----
  const lista = p.figuras
    .map((f) => ({ f, d: (f.x - px) * (f.x - px) + (f.y - py) * (f.y - py) }))
    .sort((a, b) => b.d - a.d);
  const det = 1 / (planoX * dirY - dirX * planoY);

  for (const { f } of lista) {
    const sx = f.x - px;
    const sy = f.y - py;
    const tX = det * (dirY * sx - dirX * sy);
    const tY = det * (-planoY * sx + planoX * sy);

    if (tY < 0.12) continue;

    const fig = f.fig;
    const escala = h / tY;
    const altSprite = escala * f.alt;
    const largSprite = altSprite * (fig.w / fig.h);
    const telaX = (w / 2) * (1 + tX / tY);
    const base = hz + (olho - f.z) * escala;
    const topoY = base - altSprite;
    const x0 = Math.max(0, Math.floor(telaX - largSprite / 2));
    const x1 = Math.min(w, Math.ceil(telaX + largSprite / 2));
    const y0 = Math.max(0, Math.floor(topoY));
    const y1 = Math.min(h, Math.ceil(base));
    const aF = 1 / (1 + kF * tY * tY);
    const aA = 1 / (1 + kA * tY * tY);
    const brilho = f.brilho || 0;
    const claridade = f.claridade || 0;

    for (let x = x0; x < x1; x++) {
      if (tY >= m.zbuf[x]) continue;

      const colunaTemMovel = m.sujos.length > 0;

      const u = (((x - (telaX - largSprite / 2)) / largSprite) * fig.w) | 0;

      if (u < 0 || u >= fig.w) continue;

      for (let y = y0; y < y1; y++) {
        const v = (((y - topoY) / altSprite) * fig.h) | 0;

        if (v < 0 || v >= fig.h) continue;

        const i = v * fig.w + u;
        const c = fig.px[i];

        if ((c >>> 24) < 120) continue;

        if (colunaTemMovel) {
          const zp = m.zmov[y * w + x];

          if (zp !== 0 && zp < tY) continue;
        }

        let r;
        let g;
        let b;

        if (fig.luz[i] && f.luminoso !== false) {
          r = (c & 255) * (0.7 + brilho);
          g = ((c >>> 8) & 255) * (0.7 + brilho);
          b = ((c >>> 16) & 255) * (0.7 + brilho);
        } else {
          const k = cone[y * w + x];

          r = (c & 255) * (AR * aA + FR * aF * k + claridade);
          g = ((c >>> 8) & 255) * (AG * aA + FG * aF * k + claridade);
          b = ((c >>> 16) & 255) * (AB * aA + FB * aF * k + claridade);
        }

        if (r > 255) r = 255;
        if (g > 255) g = 255;
        if (b > 255) b = 255;

        buf[y * w + x] = 0xff000000 | (b << 16) | (g << 8) | r;
      }
    }
  }

  if (typeof labLimparProfundidadeDosMoveis === "function") labLimparProfundidadeDosMoveis(m);

  m.ctx.putImageData(m.img, 0, 0);
}
//@@ARQUIVO js/labirinto/monstro.js
/* js/labirinto/monstro.js
   A CRIATURA: patrulha o labirinto, ouve passos (mais longe quando o jogador corre) e enxerga o jogador de
   longe se ele estiver com a lanterna ligada. Ao sentir o jogador, caça; se perder o rastro por alguns segundos,
   volta a patrulhar. Anda seguindo o mapa de distâncias (busca em largura), então contorna paredes sem travar.
*/

function labNovoMonstro(mapa, fator, rnd) {
  return {
    x: mapa.monstroInicio.x,
    y: mapa.monstroInicio.y,
    estado: "patrulha",
    fator,
    rnd,
    alvo: null,
    campoAlvo: null,
    campoJogador: null,
    tempoCampo: 0,
    semRastro: 0,
    rosnou: false,
    distanciaDeCaminho: 999,
    paradoPor: 0,
    ultimaPos: null,       // onde sentiu o jogador pela última vez
    campoUltima: null,
    vendo: false,          // tem o jogador à vista neste quadro
    iscaAte: 0,            // > 0 enquanto está indo conferir uma isca
    sabe: false,           // true: viu o jogador entrar no esconderijo (ou o achou farejando)
    procuraResta: 0,
    fareja: 0,
  };
}

function labEscolherAlvoDePatrulha(m, mapa, jogador) {
  const tam = mapa.tam;
  const campo = labDistancias(mapa, Math.floor(m.x), Math.floor(m.y));

  // um bloco livre e distante da posição atual; de vez em quando, perto do jogador (a criatura "rodeia")
  for (let t = 0; t < 40; t++) {
    const i = Math.floor(m.rnd() * tam * tam);

    if (campo[i] > 14) {
      const x = i % tam;
      const y = (i - x) / tam;

      if (m.rnd() < 0.3) {
        const dj = Math.abs(x - jogador.x) + Math.abs(y - jogador.y);

        if (dj > 24) continue;
      }

      m.alvo = { x, y };
      m.campoAlvo = labDistancias(mapa, x, y);

      return;
    }
  }

  m.alvo = { x: Math.floor(jogador.x), y: Math.floor(jogador.y) };
  m.campoAlvo = labDistancias(mapa, m.alvo.x, m.alvo.y);
}

// Passo ao longo do campo de distâncias: vai para o vizinho mais perto do alvo
function labMonstroAndarPeloCampo(m, mapa, campo, passo) {
  const tam = mapa.tam;
  const tx = Math.floor(m.x);
  const ty = Math.floor(m.y);
  const atual = campo[ty * tam + tx];

  if (atual < 0) return;

  let melhor = null;
  let menor = atual;

  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = tx + dx;
    const ny = ty + dy;

    if (nx < 0 || ny < 0 || nx >= tam || ny >= tam) continue;

    const d = campo[ny * tam + nx];

    if (d >= 0 && d < menor) {
      menor = d;
      melhor = { x: nx + 0.5, y: ny + 0.5 };
    }
  }

  if (!melhor) return;

  const dx = melhor.x - m.x;
  const dy = melhor.y - m.y;
  const dist = Math.hypot(dx, dy) || 1;
  const anda = Math.min(passo, dist);

  m.x += (dx / dist) * anda;
  m.y += (dy / dist) * anda;
}

// Escolhe um ponto para procurar: perto (em caminho) do último lugar em que sentiu o jogador
function labEscolherPontoDeProcura(m, mapa) {
  const base = m.ultimaPos || { x: m.x, y: m.y };
  const campo = labDistancias(mapa, Math.floor(base.x), Math.floor(base.y));
  const tam = mapa.tam;

  for (let t = 0; t < 40; t++) {
    const i = Math.floor(m.rnd() * tam * tam);

    if (campo[i] >= 2 && campo[i] <= 10) {
      const x = i % tam;

      m.alvo = { x, y: (i - x) / tam };
      m.campoAlvo = labDistancias(mapa, m.alvo.x, m.alvo.y);

      return;
    }
  }

  m.alvo = { x: Math.floor(base.x), y: Math.floor(base.y) };
  m.campoAlvo = labDistancias(mapa, m.alvo.x, m.alvo.y);
}

// A isca caiu em (x, y): se a criatura não está vendo o jogador e ouve o barulho, vai conferir e depois procura por perto.
// Devolve true se ela se distraiu.
function labMonstroOuvirIsca(m, mapa, x, y) {
  if (m.vendo) return false;                                       // te vendo, ela não liga para o barulho

  const campo = labDistancias(mapa, Math.floor(x), Math.floor(y));
  const d = campo[Math.floor(m.y) * mapa.tam + Math.floor(m.x)];

  if (d < 0 || d > LAB.isca.ouvidoAlcance) return false;

  m.estado = "procurando";
  m.procuraResta = LAB.monstro.procuraTempo;
  m.ultimaPos = { x, y };
  m.alvo = { x: Math.floor(x), y: Math.floor(y) };
  m.campoAlvo = campo;
  m.paradoPor = 0;
  m.sabe = false;
  m.iscaAte = LAB.monstro.procuraTempo;                            // enquanto durar, vai mais depressa ao ponto do barulho
  m.semRastro = 0;

  return true;
}

// Devolve eventos: "comecouCaca", "perdeu" (começou a procurar), "desistiu" (voltou a patrulhar), "descoberto" (achou o esconderijo)
function labAtualizarMonstro(m, mapa, jogador, dt, nivelDeRuido, lanternaLigada) {
  const eventos = [];
  const tam = mapa.tam;
  const cfg = LAB.monstro;

  m.tempoCampo -= dt;

  if (m.tempoCampo <= 0) {
    m.tempoCampo = cfg.atualizaCaminho;
    m.campoJogador = labDistancias(mapa, Math.floor(jogador.x), Math.floor(jogador.y));
  }

  const campoJ = m.campoJogador;
  const tileM = Math.floor(m.y) * tam + Math.floor(m.x);

  m.distanciaDeCaminho = campoJ && campoJ[tileM] >= 0 ? campoJ[tileM] : 999;

  const audicao = nivelDeRuido === 2 ? cfg.audicaoCorrendo : nivelDeRuido === 1 ? cfg.audicaoAndando : cfg.audicaoParado;
  const euclides = Math.hypot(jogador.x - m.x, jogador.y - m.y);
  const alcanceVisao = lanternaLigada ? cfg.visao : cfg.visaoSemLanterna;
  const escondido = Boolean(jogador.escondido);
  // Escondido e não descoberto: quieto e fora de vista (só o faro, mais abaixo, pode achá-lo)
  const invisivel = escondido && !m.sabe;
  const ouve = !invisivel && m.distanciaDeCaminho <= audicao * (m.estado === "cacando" ? 1.4 : 1);
  const ve = !invisivel && euclides <= alcanceVisao && labLinhaLivre(mapa, m.x, m.y, jogador.x, jogador.y);
  let sente = ouve || ve;

  m.vendo = ve;

  // Procurando perto de um esconderijo, ela pode farejar quem está dentro
  if (escondido && !m.sabe && m.estado !== "patrulha" && euclides < cfg.farejaAlcance) {
    m.fareja += dt;

    if (m.fareja >= 1) {
      m.fareja -= 1;

      if (m.rnd() < cfg.farejaChance) {
        m.sabe = true;
        sente = true;
        eventos.push("descoberto");
      }
    }
  } else {
    m.fareja = 0;
  }

  if (sente) {
    if (m.estado !== "cacando") {
      m.estado = "cacando";
      eventos.push("comecouCaca");
    }

    m.semRastro = 0;
    m.ultimaPos = { x: jogador.x, y: jogador.y };
    m.campoUltima = null;
  } else if (m.estado === "cacando") {
    m.semRastro += dt * (escondido ? cfg.perdeEscondido : 1);

    if (!m.campoUltima && m.ultimaPos) m.campoUltima = labDistancias(mapa, Math.floor(m.ultimaPos.x), Math.floor(m.ultimaPos.y));

    if (m.semRastro > cfg.perdeDepois) {
      // perdeu o rastro: procura por perto antes de voltar a patrulhar
      m.estado = "procurando";
      m.procuraResta = cfg.procuraTempo;
      m.alvo = null;
      m.paradoPor = 0;
      eventos.push("perdeu");
    }
  } else if (m.estado === "procurando") {
    m.procuraResta -= dt;

    if (m.procuraResta <= 0) {
      m.estado = "patrulha";
      m.alvo = null;
      eventos.push("desistiu");
    }
  }

  if (m.estado === "procurando") {
    if (!m.alvo || !m.campoAlvo || m.campoAlvo[Math.floor(m.y) * tam + Math.floor(m.x)] <= 1) {
      m.paradoPor += dt;

      if (!m.alvo || m.paradoPor > 0.8) {
        m.paradoPor = 0;
        labEscolherPontoDeProcura(m, mapa);
      }
    } else {
      labMonstroAndarPeloCampo(m, mapa, m.campoAlvo, (m.iscaAte > 0 ? LAB.isca.velocidade : cfg.procura) * m.fator * dt);
    }

    if (m.iscaAte > 0) m.iscaAte -= dt;
  } else if (m.estado === "cacando") {
    const passo = cfg.cacada * m.fator * dt;

    if (!sente && m.campoUltima) {
      // sem sentir o jogador: vai até o último lugar em que o sentiu (não o segue "por mágica")
      labMonstroAndarPeloCampo(m, mapa, m.campoUltima, passo);
    } else if (ve && euclides < 5 && labLinhaLivre(mapa, m.x, m.y, jogador.x, jogador.y)) {
      // à vista e perto: vai em linha reta (não trava em quina)
      const dx = jogador.x - m.x;
      const dy = jogador.y - m.y;
      const d = Math.hypot(dx, dy) || 1;
      const nx = m.x + (dx / d) * passo;
      const ny = m.y + (dy / d) * passo;

      if (!labSolido(mapa, nx, ny)) {
        m.x = nx;
        m.y = ny;
      } else if (campoJ) labMonstroAndarPeloCampo(m, mapa, campoJ, passo);
    } else if (campoJ) {
      labMonstroAndarPeloCampo(m, mapa, campoJ, passo);
    }
  } else {
    if (!m.alvo || !m.campoAlvo || m.campoAlvo[Math.floor(m.y) * tam + Math.floor(m.x)] <= 1) {
      m.paradoPor += dt;

      if (!m.alvo || m.paradoPor > 1.2) {
        m.paradoPor = 0;
        labEscolherAlvoDePatrulha(m, mapa, jogador);
      }
    } else {
      labMonstroAndarPeloCampo(m, mapa, m.campoAlvo, cfg.patrulha * m.fator * dt);
    }
  }

  m.capturou = euclides < cfg.captura && !invisivel;

  return eventos;
}
//@@ARQUIVO js/labirinto/esconderijo.js
/* js/labirinto/esconderijo.js
   ESCONDERIJOS (4.39.0): armários e camas velhas. Perto de um, ESPAÇO (ou o botão ESCONDER, no celular) esconde o jogador.
   Escondido, ele não anda, não faz barulho e a criatura não o ouve nem o vê: se ela estava te caçando e NÃO te viu entrar,
   perde o rastro, vai até o último lugar em que te sentiu e procura por perto. Se ela te VIU entrar, sabe onde você está
   e vem direto: dá para ver ela chegar pela fresta e sair correndo a tempo (ou não). Procurando bem ao lado, ela ainda
   pode farejar o esconderijo (monstro.js).
*/

// O esconderijo que está à frente e ao alcance do jogador (ou null)
function labEsconderijoPerto(j) {
  const cfg = LAB.esconderijo;
  let melhor = null;
  let menor = Infinity;

  for (const mv of j.mapa.moveis) {
    if (!cfg.tipos.includes(mv.tipo)) continue;

    const d = Math.hypot(mv.x - j.x, mv.y - j.y);

    if (d > mv.r + LAB.jogador.raio + cfg.alcance || d >= menor) continue;

    let giro = Math.atan2(mv.y - j.y, mv.x - j.x) - j.ang;

    giro = Math.atan2(Math.sin(giro), Math.cos(giro));

    if (Math.abs(giro) <= cfg.anguloMaximo) {
      melhor = mv;
      menor = d;
    }
  }

  return melhor;
}

function labEntrarNoEsconderijo(j, mv) {
  const m = j.monstro;
  const cfg = LAB.esconderijo;

  // a criatura te viu entrar? (caçando, com linha livre e perto)
  const viuEntrar = m.estado === "cacando" && Math.hypot(m.x - j.x, m.y - j.y) <= cfg.vistaMaxima && labLinhaLivre(j.mapa, m.x, m.y, j.x, j.y);

  j.escondido = true;
  j.esconderijo = mv;
  j.lanternaAntes = j.lanterna;
  j.lanterna = false;
  j.ang = Math.atan2(j.y - mv.y, j.x - mv.x);   // olha para fora, pela fresta
  m.sabe = viuEntrar;
  m.fareja = 0;
  labSomEsconder(true);

  if (viuEntrar) labAviso(() => traduzir("labirinto.descoberto"), 3);
  else labAviso(() => traduzir("labirinto.escondeu"), 3);
}

function labSairDoEsconderijo(j) {
  j.escondido = false;
  j.esconderijo = null;
  j.descanso = LAB.esconderijo.descansoAoSair;
  j.lanterna = Boolean(j.lanternaAntes) && j.bateria > 0;
  j.monstro.sabe = false;
  labSomEsconder(false);
}

// Cada quadro: pedido de esconder/sair, fade da fresta, aviso e botão do celular
function labAtualizarEsconderijo(j, dt) {
  const e = labEntrada;
  const perto = j.escondido ? null : labEsconderijoPerto(j);

  j.descanso = Math.max(0, (j.descanso || 0) - dt);
  j.fresta = Math.max(0, Math.min(1, (j.fresta || 0) + (j.escondido ? 1 : -1) * dt * 3));

  if (e.esconder) {
    e.esconder = false;

    if (j.escondido) labSairDoEsconderijo(j);
    else if (perto && j.descanso <= 0) labEntrarNoEsconderijo(j, perto);
  }

  // dica (uma vez a cada vez que chega perto de um esconderijo)
  if (perto && !j.dicaDoEsconderijo) {
    j.dicaDoEsconderijo = true;
    labAviso(() => (labEhToque() ? traduzir("labirinto.dicaEsconderToque") : traduzir("labirinto.dicaEsconder")), 2.6);
  } else if (!perto && !j.escondido) {
    j.dicaDoEsconderijo = false;
  }

  labAtualizarBotaoDeEsconder(Boolean(perto), j.escondido);
}

let labEstadoDoBotaoEsconder = "";

function labAtualizarBotaoDeEsconder(perto, escondido) {
  const botao = document.getElementById("labEsconderBtn");

  if (!botao) return;

  const estado = escondido ? "sair" : perto ? "esconder" : "";
  const chave = `${estado}|${typeof obterIdioma === "function" ? obterIdioma() : ""}`;

  if (chave === labEstadoDoBotaoEsconder) return;

  labEstadoDoBotaoEsconder = chave;
  botao.classList.toggle("hidden", !estado);

  if (estado === "sair") botao.textContent = traduzir("labirinto.sairBtn");
  else if (estado === "esconder") botao.textContent = traduzir("labirinto.esconderBtn");
}

// Fresta de armário: a tela escurece e sobra só uma faixa estreita para espiar
function labDesenharFresta(g, cw, ch, j) {
  const t = j.fresta || 0;

  if (t <= 0.01) return;

  const meio = ch * 0.47;
  const abertura = ch * (0.5 - 0.4 * t) * 0.5 + ch * 0.045;

  g.fillStyle = `rgba(0,0,0,${(0.97 * t).toFixed(3)})`;
  g.fillRect(0, 0, cw, meio - abertura);
  g.fillRect(0, meio + abertura, cw, ch - (meio + abertura));

  // bordas macias da fresta
  const sombra = g.createLinearGradient(0, meio - abertura, 0, meio + abertura);

  sombra.addColorStop(0, `rgba(0,0,0,${(0.7 * t).toFixed(3)})`);
  sombra.addColorStop(0.3, "rgba(0,0,0,0)");
  sombra.addColorStop(0.7, "rgba(0,0,0,0)");
  sombra.addColorStop(1, `rgba(0,0,0,${(0.7 * t).toFixed(3)})`);
  g.fillStyle = sombra;
  g.fillRect(0, meio - abertura, cw, abertura * 2);
}
//@@ARQUIVO js/labirinto/isca.js
/* js/labirinto/isca.js
   ISCA DE BARULHO (4.40.0): tecla G (ou botão ISCA, no celular) joga um objeto para onde você olha. Ao cair faz barulho e
   a criatura que NÃO está te vendo vai até lá conferir e depois procura por perto, enquanto você segue para o outro lado.
   Você começa cada nível com poucas iscas e ganha mais uma a cada chave achada.
*/

// Joga uma isca para a frente (até bater numa parede)
function labLancarIsca(j) {
  const cfg = LAB.isca;

  if (j.escondido) return;

  if (j.iscas <= 0) {
    labAviso(() => traduzir("labirinto.semIscas"), 1.6);

    return;
  }

  const dx = Math.cos(j.ang);
  const dy = Math.sin(j.ang);
  let d = 0;

  while (d < cfg.alcance && !labSolido(j.mapa, j.x + dx * (d + 0.25), j.y + dy * (d + 0.25))) d += 0.25;

  d = Math.max(0.6, d - 0.1);
  j.iscas--;
  j.iscasNoAr.push({ x0: j.x, y0: j.y, x1: j.x + dx * d, y1: j.y + dy * d, t: 0, dur: cfg.voo * (0.5 + d / cfg.alcance * 0.5) });
  labSomLancamento();
}

// O objeto caiu: barulho
function labIscaCaiu(j, isca) {
  const cfg = LAB.isca;
  const m = j.monstro;

  isca.pousou = true;
  isca.resta = cfg.permanece;
  labSomIsca(Math.hypot(isca.x1 - j.x, isca.y1 - j.y));

  if (labMonstroOuvirIsca(m, j.mapa, isca.x1, isca.y1)) labAviso(() => traduzir("labirinto.iscaAtraiu"), 2.6);
}

function labAtualizarIscas(j, dt) {
  if (labEntrada.isca) {
    labEntrada.isca = false;
    labLancarIsca(j);
  }

  const restantes = [];

  for (const isca of j.iscasNoAr) {
    if (!isca.pousou) {
      isca.t = Math.min(1, isca.t + dt / isca.dur);

      if (isca.t >= 1) labIscaCaiu(j, isca);
    } else {
      isca.resta -= dt;
    }

    if (!isca.pousou || isca.resta > 0) restantes.push(isca);
  }

  j.iscasNoAr = restantes;

  if (j.escondido) labAtualizarBotaoDeIsca(false);
  else labAtualizarBotaoDeIsca(true);
}

let labEstadoDoBotaoIsca = "";

function labAtualizarBotaoDeIsca(visivel) {
  const botao = document.getElementById("labIscaBtn");

  if (!botao) return;

  const chave = `${visivel}|${typeof obterIdioma === "function" ? obterIdioma() : ""}`;

  if (chave === labEstadoDoBotaoIsca) return;

  labEstadoDoBotaoIsca = chave;
  botao.classList.toggle("hidden", !visivel);
  botao.textContent = traduzir("labirinto.iscaBtn");
}

// Figuras para o desenho 3D (voando em arco, depois no chão)
function labFigurasDasIscas(j) {
  const figuras = [];

  for (const isca of j.iscasNoAr) {
    const t = isca.pousou ? 1 : isca.t;
    const x = isca.x0 + (isca.x1 - isca.x0) * t;
    const y = isca.y0 + (isca.y1 - isca.y0) * t;
    const z = isca.pousou ? 0.02 : 0.55 * (1 - t) + 0.5 * Math.sin(Math.PI * t);

    figuras.push({ x, y, fig: j.figuras.pilha, alt: 0.12, z, luminoso: false });
  }

  return figuras;
}
//@@ARQUIVO js/labirinto/entrada.js
/* js/labirinto/entrada.js
   CONTROLES DO LABIRINTO.
     Computador: W A S D andam · setas ←/→ (ou Q/E) giram · mouse olha (clique na tela para "prender" o mouse) ·
                 Shift corre · F liga/desliga a lanterna · Esc pausa.
     Celular:    analógico FIXO no canto esquerdo para andar · arrastar o resto da tela para olhar · botões LANTERNA e CORRER.
   Aqui só se lê os dispositivos e se preenche labEntrada; quem usa é jogo.js.
*/

const labEntrada = {
  frente: false, tras: false, esquerda: false, direita: false,
  giraEsquerda: false, giraDireita: false,
  correr: false,
  alternarLanterna: false,   // vira true por um quadro
  pular: false,              // V ou o botão PULAR (pula objetos baixos)
  isca: false,               // G ou o botão ISCA (joga um objeto que faz barulho)
  esconder: false,           // idem: ESPAÇO/C ou o botão (esconde e sai do esconderijo)
  olhar: 0,                  // giro acumulado (radianos) a aplicar no próximo quadro
  joyX: 0, joyY: 0,          // analógico de toque (-1 a 1)
};

const labToque = { joyId: null, joyOrigemX: 0, joyOrigemY: 0, olharId: null, olharUltimoX: 0 };
const LAB_RAIO_DO_ANALOGICO = 56;
let labEntradaLigada = false;

const LAB_TECLAS = {
  KeyW: "frente", ArrowUp: "frente",
  KeyS: "tras", ArrowDown: "tras",
  KeyA: "esquerda", KeyD: "direita",
  ArrowLeft: "giraEsquerda", KeyQ: "giraEsquerda",
  ArrowRight: "giraDireita", KeyE: "giraDireita",
  ShiftLeft: "correr", ShiftRight: "correr",
};

function labLimparEntrada() {
  for (const k of ["frente", "tras", "esquerda", "direita", "giraEsquerda", "giraDireita", "correr", "alternarLanterna", "esconder", "isca", "pular"]) labEntrada[k] = false;

  labEntrada.olhar = 0;
  labEntrada.joyX = 0;
  labEntrada.joyY = 0;
  labToque.joyId = null;
  labToque.olharId = null;
  labMostrarAnalogico(false);
}

function labNaPartida() {
  return typeof labJogo !== "undefined" && labJogo.estado === "jogando";
}

function labTeclaPressionada(e) {
  if (!labTelaAberta()) return;

  if (e.code === "Escape" && labNaPartida()) {
    labPausar();

    return;
  }

  if (!labNaPartida()) return;

  const acao = LAB_TECLAS[e.code];

  if (acao) {
    labEntrada[acao] = true;
    e.preventDefault();
    e.stopPropagation();
  } else if (e.code === "KeyF" && !e.repeat) {
    labEntrada.alternarLanterna = true;
  } else if (e.code === "KeyV" && !e.repeat) {
    labEntrada.pular = true;
  } else if (e.code === "KeyG" && !e.repeat) {
    labEntrada.isca = true;
  } else if ((e.code === "Space" || e.code === "KeyC") && !e.repeat) {
    labEntrada.esconder = true;
    e.preventDefault();
  }
}

function labTeclaSolta(e) {
  const acao = LAB_TECLAS[e.code];

  if (acao) labEntrada[acao] = false;
}

function labMostrarAnalogico(ativo) {
  const base = document.getElementById("labJoyBase");

  if (base) base.classList.toggle("ativo", Boolean(ativo));

  if (!ativo) labMoverBolaDoAnalogico(0, 0);
}

function labZonaDoAnalogico() {
  const base = document.getElementById("labJoyBase");

  if (!base || typeof base.getBoundingClientRect !== "function") return null;

  const r = base.getBoundingClientRect();

  if (!r.width) return null;

  return { x: r.left + r.width / 2, y: r.top + r.height / 2, raio: r.width * 0.8 };
}

function labMoverBolaDoAnalogico(dx, dy) {
  const bola = document.getElementById("labJoyBola");

  if (bola) bola.style.transform = `translate(${dx}px, ${dy}px)`;
}

function labToqueComeca(e) {
  if (!labNaPartida() || e.pointerType === "mouse") return;

  if (e.target && typeof e.target.closest === "function" && e.target.closest("button")) return;

  const zona = labZonaDoAnalogico();
  const noAnalogico = zona && Math.hypot(e.clientX - zona.x, e.clientY - zona.y) <= zona.raio;

  if (noAnalogico && labToque.joyId === null) {
    labToque.joyId = e.pointerId;
    labToque.joyOrigemX = zona.x;
    labToque.joyOrigemY = zona.y;
    labMostrarAnalogico(true);
    labToqueMove(e);
  } else if (!noAnalogico && labToque.olharId === null) {
    labToque.olharId = e.pointerId;
    labToque.olharUltimoX = e.clientX;
  }

  e.preventDefault();
}

function labToqueMove(e) {
  if (e.pointerId === labToque.joyId) {
    let dx = e.clientX - labToque.joyOrigemX;
    let dy = e.clientY - labToque.joyOrigemY;
    const d = Math.hypot(dx, dy);

    if (d > LAB_RAIO_DO_ANALOGICO) {
      dx = (dx / d) * LAB_RAIO_DO_ANALOGICO;
      dy = (dy / d) * LAB_RAIO_DO_ANALOGICO;
    }

    labEntrada.joyX = dx / LAB_RAIO_DO_ANALOGICO;
    labEntrada.joyY = dy / LAB_RAIO_DO_ANALOGICO;
    labMoverBolaDoAnalogico(dx, dy);
  } else if (e.pointerId === labToque.olharId) {
    labEntrada.olhar += (e.clientX - labToque.olharUltimoX) * LAB.jogador.sensibilidadeToque;
    labToque.olharUltimoX = e.clientX;
  }
}

function labToqueTermina(e) {
  if (e.pointerId === labToque.joyId) {
    labToque.joyId = null;
    labEntrada.joyX = 0;
    labEntrada.joyY = 0;
    labMostrarAnalogico(false);
  } else if (e.pointerId === labToque.olharId) {
    labToque.olharId = null;
  }
}

function labMouseMove(e) {
  if (!labNaPartida() || document.pointerLockElement !== document.getElementById("labCanvas")) return;

  labEntrada.olhar += (e.movementX || 0) * LAB.jogador.sensibilidadeMouse;
}

function labMouseBaixo(e) {
  if (!labNaPartida() || e.button !== 0 || e.pointerType === "touch") return;
  if (e.target && typeof e.target.closest === "function" && e.target.closest("button")) return;

  const canvas = document.getElementById("labCanvas");

  try {
    if (canvas && document.pointerLockElement !== canvas && canvas.requestPointerLock) canvas.requestPointerLock();
  } catch (erro) {
    // sem "prender" o mouse: as setas continuam girando
  }
}

function labLigarBotao(id, aoApertar, aoSoltar) {
  const botao = document.getElementById(id);

  if (!botao) return;

  botao.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      botao.setPointerCapture(e.pointerId);
    } catch (erro) {
      // captura é um extra
    }

    if (labNaPartida()) aoApertar();
  });

  const soltar = () => aoSoltar && aoSoltar();

  botao.addEventListener("pointerup", soltar);
  botao.addEventListener("pointercancel", soltar);
  botao.addEventListener("contextmenu", (e) => e.preventDefault());
}

function labLigarEntrada() {
  if (labEntradaLigada) return;

  labEntradaLigada = true;

  window.addEventListener("keydown", labTeclaPressionada, true);
  window.addEventListener("keyup", labTeclaSolta, true);
  window.addEventListener("blur", () => {
    if (labNaPartida()) labPausar();
    labLimparEntrada();
  });

  const tela = document.getElementById("labirintoScreen");

  if (tela) {
    tela.addEventListener("pointerdown", labToqueComeca);
    tela.addEventListener("pointerdown", labMouseBaixo);
    tela.addEventListener("pointermove", labToqueMove);
    tela.addEventListener("pointerup", labToqueTermina);
    tela.addEventListener("pointercancel", labToqueTermina);
    tela.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  document.addEventListener("mousemove", labMouseMove);

  labLigarBotao("labLanternaBtn", () => { labEntrada.alternarLanterna = true; });
  labLigarBotao("labPularBtn", () => { labEntrada.pular = true; });
  labLigarBotao("labIscaBtn", () => { labEntrada.isca = true; });
  labLigarBotao("labEsconderBtn", () => { labEntrada.esconder = true; });
  labLigarBotao("labCorrerBtn", () => { labEntrada.correr = true; }, () => { labEntrada.correr = false; });
  labLigarBotao("labPausaBtn", () => labPausar());
}
//@@ARQUIVO js/labirinto/efeitos/poeira.js
/* js/labirinto/efeitos/poeira.js
   EFEITOS DO LABIRINTO (4.59.0): poeira flutuando no ar. Partículas minúsculas ficam à deriva na frente da câmera e só
   aparecem onde o cone da lanterna as ilumina, como poeira num feixe de luz. Giram com a câmera (paralaxe) e escoam
   para as bordas quando você anda para a frente. Aqui ficam só as contas (sem desenhar): luz.js desenha.
*/

const LAB_POEIRA = {
  quantidade: 46,        // partículas (cai pela metade quando a qualidade automática baixa)
  derivaMax: 0.012,      // deriva lenta, em telas por segundo
  paralaxe: 0.55,        // quanto a poeira acompanha a virada da câmera (telas por radiano)
  fluxo: 0.075,          // escoamento para as bordas por velocidade andando
  centroY: 0.56,         // mesmo centro do cone da lanterna do motor
};

// Cria uma partícula num ponto qualquer da tela. z: profundidade (perto = grande, rápida e mais clara).
function labPoeiraNova(sorte, naBorda = false) {
  const p = { x: sorte(), y: sorte(), z: 0.25 + sorte() * 0.75, vx: (sorte() - 0.5) * LAB_POEIRA.derivaMax, vy: (sorte() - 0.5) * LAB_POEIRA.derivaMax * 0.6, fase: sorte() * 6.283 };

  if (naBorda) {
    // reaparece perto do centro, de onde o ar "vem" quando você anda para a frente
    p.x = 0.5 + (sorte() - 0.5) * 0.25;
    p.y = LAB_POEIRA.centroY + (sorte() - 0.5) * 0.25;
  }

  return p;
}

// Garante a quantidade certa de partículas (muda quando a qualidade muda).
function labPoeiraPreparar(lista, quantidade, sorte = Math.random) {
  while (lista.length < quantidade) lista.push(labPoeiraNova(sorte));
  if (lista.length > quantidade) lista.length = quantidade;
}

// Anda um passo: deriva, paralaxe da virada (dAng em radianos), escoamento pela velocidade (0 a 1) e reaparecimento.
function labPoeiraPasso(lista, dt, dAng, velocidade, sorte = Math.random) {
  for (let i = 0; i < lista.length; i++) {
    const p = lista[i];
    const perto = 0.4 + p.z;

    p.fase += dt * (0.6 + p.z);
    p.x += (p.vx + Math.cos(p.fase) * 0.004) * dt - dAng * LAB_POEIRA.paralaxe * perto;
    p.y += (p.vy + Math.sin(p.fase * 0.8) * 0.003) * dt;

    // andando, o ar passa por você: as partículas se afastam do centro
    const fluxo = velocidade * LAB_POEIRA.fluxo * perto * dt;

    p.x += (p.x - 0.5) * fluxo * 2.2;
    p.y += (p.y - LAB_POEIRA.centroY) * fluxo * 2.2;

    if (p.x < -0.05 || p.x > 1.05 || p.y < -0.05 || p.y > 1.05) lista[i] = labPoeiraNova(sorte, velocidade > 0.15);
  }
}

// Quanto o cone da lanterna ilumina o ponto (x, y) da tela (0 a 1), com a mesma forma do cone do motor.
function labPoeiraLuz(x, y, proporcao) {
  const dx = (x - 0.5) * proporcao;
  const dy = y - LAB_POEIRA.centroY;
  let t = 1 - Math.sqrt(dx * dx * 0.85 + dy * dy * 1.25) / LAB_LUZ.raioDoCone;

  t = t < 0 ? 0 : t > 1 ? 1 : t;

  return t * t * (3 - 2 * t);
}
//@@ARQUIVO js/labirinto/efeitos/camera.js
/* js/labirinto/efeitos/camera.js
   EFEITOS DO LABIRINTO (4.59.0): movimentos de câmera. Respiração parada, balanço dos passos (mais forte correndo),
   inclinação ao virar rápido, tremor do medo e pancada no susto. Só calcula (labCameraPose) e aplica como transform CSS
   nas camadas do desenho; respeita "reduzir movimento" do aparelho.
*/

const LAB_CAMERA = {
  respiraY: 1.1,       // px de subida e descida da respiração
  respiraRoll: 0.12,   // graus
  passoY: 3.2,         // px do balanço dos passos (com velocidade 1)
  passoRoll: 0.55,     // graus de inclinação lateral nos passos
  viraRoll: 0.9,       // graus ao virar a 4 rad/s
  medoPx: 2.2,         // tremor máximo do medo, em px
  sustoPx: 11,         // tremor do susto, em px
  escala: 1.045,       // zoom leve para as bordas não aparecerem ao mexer
};

// Calcula a pose da câmera: { x, y (px), roll (graus), escala }. tempo em segundos; v = velocidade (0 a 1);
// dAng = giro em rad/s; balanco (-1 a 1) vem do movimento; sorte devolve 0..1 (injetável nos testes).
function labCameraPose(e, sorte = Math.random) {
  const c = LAB_CAMERA;
  const f = e.reduzir ? 0.2 : 1;
  const parado = 1 - Math.min(1, e.velocidade);
  let x = 0;
  let y = Math.sin(e.tempo * 1.7) * c.respiraY * parado;
  let roll = Math.sin(e.tempo * 1.1) * c.respiraRoll * parado;

  y += Math.abs(e.balanco) * c.passoY * e.velocidade * (e.correndo ? 1.5 : 1);
  roll += e.balanco * c.passoRoll * e.velocidade * (e.correndo ? 1.4 : 1);
  roll += Math.max(-1.4, Math.min(1.4, e.giro / 4)) * -c.viraRoll;

  const medo = Math.max(0, e.perigo - 0.35) / 0.65;

  x += (sorte() - 0.5) * 2 * c.medoPx * medo * medo;
  y += (sorte() - 0.5) * 2 * c.medoPx * medo * medo;

  if (e.susto) {
    x += (sorte() - 0.5) * 2 * c.sustoPx;
    y += (sorte() - 0.5) * 2 * c.sustoPx;
    roll += (sorte() - 0.5) * 2.4;
  }

  return { x: x * f, y: y * f, roll: roll * f, escala: c.escala };
}

// Aplica a pose como transform CSS nas camadas (o HUD fica parado, para o texto não tremer).
function labCameraAplicar(camadas, pose) {
  const t = pose ? `translate(${pose.x.toFixed(2)}px, ${pose.y.toFixed(2)}px) rotate(${pose.roll.toFixed(3)}deg) scale(${pose.escala})` : "";

  for (const camada of camadas) if (camada && camada.style) camada.style.transform = t;
}
//@@ARQUIVO js/labirinto/efeitos/luz.js
/* js/labirinto/efeitos/luz.js
   EFEITOS DO LABIRINTO (4.59.0): luz por cima da imagem 3D, numa camada própria (#labFxCanvas) por cima da imagem
   (cores claras e quentes com transparência, que clareiam a cena). Desenha o brilho quente da lanterna (bloom), a poeira iluminada e o clarão
   avermelhado do medo. Quando a lanterna está apagada ou a bateria acabou, quase nada aparece.
*/

const LAB_BRILHO = {
  raioDaLuz: 0.95,       // raio do brilho em alturas da tela
  forca: 0.16,           // intensidade do brilho da lanterna (0 a 1)
  corLuz: "255, 214, 150",
  poeiraAlfa: 0.55,      // clareza máxima de cada grão
};

let labFxCache = { w: 0, h: 0, brilho: null };

// Sincroniza o tamanho da camada de luz com o HUD e devolve o contexto 2D (ou null se não houver).
function labFxContexto(camada, hud) {
  if (!camada || !camada.getContext || !hud) return null;

  if (camada.width !== hud.width || camada.height !== hud.height) {
    camada.width = hud.width;
    camada.height = hud.height;
    labFxCache = { w: 0, h: 0, brilho: null };
  }

  return camada.getContext("2d");
}

// Brilho quente no centro (o gradiente é guardado: só refaz se o tamanho mudar).
function labFxBrilho(g, w, h) {
  if (labFxCache.w !== w || labFxCache.h !== h) {
    const grad = g.createRadialGradient(w / 2, h * LAB_POEIRA.centroY, 0, w / 2, h * LAB_POEIRA.centroY, h * LAB_BRILHO.raioDaLuz);

    grad.addColorStop(0, `rgba(${LAB_BRILHO.corLuz}, 1)`);
    grad.addColorStop(0.35, `rgba(${LAB_BRILHO.corLuz}, 0.35)`);
    grad.addColorStop(1, `rgba(${LAB_BRILHO.corLuz}, 0)`);
    labFxCache = { w, h, brilho: grad };
  }

  return labFxCache.brilho;
}

// Desenha a camada de luz. luz = intensidade da lanterna (0 a 1+); perigo (0 a 1); dpr para o tamanho dos grãos.
function labFxDesenhar(g, w, h, luz, perigo, poeira, tempo, dpr) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, w, h);

  const forte = Math.max(0, Math.min(1.4, luz));

  if (forte > 0.02) {
    g.globalAlpha = Math.min(1, LAB_BRILHO.forca * forte * (0.9 + 0.1 * Math.sin(tempo * 9)));
    g.fillStyle = labFxBrilho(g, w, h);
    g.fillRect(0, 0, w, h);

    // grãos de poeira, só onde o cone ilumina
    const proporcao = w / h;

    g.fillStyle = `rgb(${LAB_BRILHO.corLuz})`;

    for (const p of poeira) {
      const claro = labPoeiraLuz(p.x, p.y, proporcao) * forte;

      if (claro < 0.04) continue;

      g.globalAlpha = Math.min(1, claro * LAB_BRILHO.poeiraAlfa * (0.5 + p.z * 0.7) * (0.75 + 0.25 * Math.sin(p.fase * 3)));
      g.beginPath();
      g.arc(p.x * w, p.y * h, Math.max(0.6, (0.7 + p.z * 1.5) * dpr), 0, 6.283);
      g.fill();
    }
  }

  // clarão avermelhado nas bordas quando a criatura está perto (soma com a vinheta vermelha do HUD)
  if (perigo > 0.3) {
    const v = g.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.55);

    v.addColorStop(0, "rgba(255,40,30,0)");
    v.addColorStop(1, "rgba(255,40,30,0.55)");
    g.globalAlpha = (perigo - 0.3) * 0.35 * (0.6 + 0.4 * Math.sin(tempo * (5 + perigo * 7)));
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
  }

  g.globalAlpha = 1;
}
//@@ARQUIVO js/labirinto/efeitos/acabamento.js
/* js/labirinto/efeitos/acabamento.js
   EFEITOS DO LABIRINTO (4.59.0): acabamento de imagem. Granulado de filme de verdade (uma textura de ruído que se mexe
   a cada quadro, no lugar dos 40 pontinhos de antes), correção de cor que esfria e dessatura quando o perigo sobe,
   e uma sombra suave embaixo da tela (o "chão" escuro perto dos pés).
*/

const LAB_ACABAMENTO = {
  ladoDoRuido: 128,       // a textura de ruído é de 128 x 128 px
  alfaDoGrao: 0.07,       // força do granulado (0 a 1)
  dessatura: 0.4,         // quanto a cor some no perigo máximo
  contraste: 0.18,        // contraste extra no perigo máximo
};

let labGraoDeFilme = null;       // canvas com o ruído (criado uma vez)
let labFiltroAtual = "";

// Cria a textura de ruído em tons de cinza, uma vez só. Devolve null se não houver canvas (testes).
function labGraoCriar(sorte = Math.random) {
  if (labGraoDeFilme) return labGraoDeFilme;
  if (typeof document === "undefined" || !document.createElement) return null;

  const lado = LAB_ACABAMENTO.ladoDoRuido;
  const c = document.createElement("canvas");

  c.width = lado;
  c.height = lado;

  const g = c.getContext && c.getContext("2d");

  if (!g || !g.createImageData) return null;

  const img = g.createImageData(lado, lado);

  if (!img || !img.data) return null;   // canvas de mentira (testes)

  for (let i = 0; i < lado * lado; i++) {
    const v = Math.floor(sorte() * 256);

    img.data[i * 4] = v;
    img.data[i * 4 + 1] = v;
    img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }

  g.putImageData(img, 0, 0);
  labGraoDeFilme = c;

  return c;
}

// Granulado: repete o ruído por cima da imagem, mudando de posição a cada quadro.
function labGranuladoDesenhar(g, w, h, alfa = LAB_ACABAMENTO.alfaDoGrao, sorte = Math.random) {
  const r = labGraoCriar();

  if (!r) return;

  const lado = LAB_ACABAMENTO.ladoDoRuido;
  const escala = Math.max(1, Math.round(Math.max(w, h) / 640));
  const passo = lado * escala;
  const ox = -Math.floor(sorte() * passo);
  const oy = -Math.floor(sorte() * passo);

  g.globalAlpha = alfa;

  for (let y = oy; y < h; y += passo) for (let x = ox; x < w; x += passo) g.drawImage(r, x, y, passo, passo);

  g.globalAlpha = 1;
}

// Filtro CSS da imagem 3D conforme o perigo (0 a 1): esfria, dessatura e aumenta o contraste. "" = sem filtro.
function labFiltroDaImagem(perigo) {
  const p = Math.max(0, Math.min(1, perigo));

  if (p < 0.05) return "";

  return `saturate(${(1 - LAB_ACABAMENTO.dessatura * p).toFixed(2)}) contrast(${(1 + LAB_ACABAMENTO.contraste * p).toFixed(2)})`;
}

// Aplica o filtro só quando muda (mudar o estilo todo quadro custa caro em aparelhos fracos).
function labFiltroAplicar(camada, perigo) {
  const f = labFiltroDaImagem(Math.round(perigo * 10) / 10);

  if (f === labFiltroAtual || !camada || !camada.style) return;

  labFiltroAtual = f;
  camada.style.filter = f;
}

// Sombra suave embaixo da tela: dá peso ao chão perto dos pés.
function labSombraDoChao(g, w, h) {
  const grad = g.createLinearGradient(0, h * 0.72, 0, h);

  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(0,0,0,0.38)");
  g.fillStyle = grad;
  g.fillRect(0, h * 0.72, w, h * 0.28);
}
//@@ARQUIVO js/labirinto/efeitos/geral.js
/* js/labirinto/efeitos/geral.js
   EFEITOS DO LABIRINTO (4.59.0): o maestro. labEfeitosQuadro(j) é chamado a cada quadro por jogo/desenho.js, depois do
   motor 3D: atualiza a poeira, desenha a camada de luz, aplica a câmera e o filtro de cor. labEfeitosAcabamentoHud
   desenha o granulado e a sombra do chão no HUD. Com qualidade baixa os efeitos encolhem sozinhos.
*/

const labEfeitos = { poeira: [], angAnt: null, instante: 0, giro: 0, reduzir: null };

// O aparelho pediu para reduzir movimento? (lido uma vez)
function labEfeitosReduzir() {
  if (labEfeitos.reduzir === null) {
    try {
      labEfeitos.reduzir = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (erro) {
      labEfeitos.reduzir = false;
    }
  }

  return labEfeitos.reduzir;
}

// Zera a memória dos efeitos e tira a câmera da posição (ao sair do jogo ou reiniciar).
function labEfeitosLimpar() {
  labEfeitos.angAnt = null;
  labEfeitos.giro = 0;
  labEfeitos.poeira.length = 0;
  labCameraAplicar([document.getElementById("labCanvas"), document.getElementById("labFxCanvas")], null);
}

// Roda os efeitos de um quadro. luz = intensidade da lanterna já calculada pelo desenho.
function labEfeitosQuadro(j, luz) {
  const agora = (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000;
  const dt = Math.max(0.001, Math.min(0.05, agora - (labEfeitos.instante || agora - 0.016)));

  labEfeitos.instante = agora;

  // giro da câmera (rad/s), suavizado
  let dAng = 0;

  if (labEfeitos.angAnt !== null) {
    dAng = Math.atan2(Math.sin(j.ang - labEfeitos.angAnt), Math.cos(j.ang - labEfeitos.angAnt));
    if (Math.abs(dAng) > 1) dAng = 0;   // teletransporte (nova partida): não vira efeito
  }

  labEfeitos.angAnt = j.ang;
  labEfeitos.giro += (dAng / dt - labEfeitos.giro) * Math.min(1, dt * 8);

  const jogando = j.estado === "jogando" || j.estado === "susto";
  const velocidade = jogando ? Math.max(0, Math.min(1, (j.velocidade || 0) / LAB.jogador.correr)) : 0;
  const poeira = labEfeitos.poeira;

  labPoeiraPreparar(poeira, jogando ? Math.round(LAB_POEIRA.quantidade * Math.min(1, (j.qualidade || 1) + 0.15)) : 0);
  labPoeiraPasso(poeira, dt, dAng, velocidade);

  // camada de luz
  const camadaFx = document.getElementById("labFxCanvas");
  const hud = document.getElementById("labHudCanvas");
  const g = labFxContexto(camadaFx, hud);

  if (g) labFxDesenhar(g, camadaFx.width, camadaFx.height, jogando && !j.escondido ? luz : luz * 0.5, jogando ? j.perigo : 0, poeira, j.tempo, j.dpr || 1);

  // câmera e cor
  const imagem = document.getElementById("labCanvas");
  const pose = jogando
    ? labCameraPose({ tempo: j.tempo, velocidade, balanco: j.balanco || 0, correndo: velocidade > 0.8, giro: labEfeitos.giro, perigo: j.perigo || 0, susto: j.estado === "susto", reduzir: labEfeitosReduzir() })
    : null;

  labCameraAplicar([imagem, camadaFx], pose);
  labFiltroAplicar(imagem, jogando ? j.perigo : 0);
}

// Acabamento por cima do HUD: sombra do chão e granulado.
function labEfeitosAcabamentoHud(g, cw, ch) {
  labSombraDoChao(g, cw, ch);
  labGranuladoDesenhar(g, cw, ch);
}
//@@ARQUIVO js/labirinto/jogo/estado.js
/* js/labirinto/jogo/estado.js
   LABIRINTO SOMBRIO: o objeto labJogo com o estado da partida (jogador, criatura, chaves, pilhas, lanterna, medo, câmera) e o
   melhor nível guardado no aparelho. Todos os outros arquivos de js/labirinto/jogo/ leem e mudam este objeto.
   Objetivo do jogo: achar todas as chaves, voltar à porta de saída e escapar antes que a criatura te pegue.
*/

const labJogo = {
  estado: "parado",      // parado | inicio | jogando | pausado | susto | fim
  painel: "inicio",      // o que o painel mostra: inicio | pausa | vitoria | derrota
  nivel: 1, melhor: 0, mapa: null, tex: null, figuras: null,
  x: 1.5, y: 1.5, ang: 0,
  chaves: 0, chavesTotal: 3, bateria: 100, lanterna: true, folego: 100, exausto: false,
  monstro: null, rnd: null, tempo: 0, tempoDeNivel: 0,
  passo: 0, balanco: 0, ruido: 0, velocidade: 0,
  z: 0, vz: 0, noChao: true,
  iscas: 0, iscasNoAr: [],
  escondido: false, esconderijo: null, lanternaAntes: true, descanso: 0, fresta: 0, dicaDoEsconderijo: false,
  mensagem: null, susto: 0, batimento: 0, ambiente: 5, piscar: 1, piscarTempo: 0, perigo: 0,
  qualidade: 1, dpr: 1, largura: 320, altura: LAB.tela.alturaInterna,
  quadroPedido: 0, ultimoInstante: 0, resultado: null,
};

const LAB_CHAVE_RECORDE = "retroTurboLabirintoMelhor";

// Lê o melhor nível alcançado, guardado no aparelho (0 se nunca jogou).
function labLerMelhor() {
  try {
    const n = Number(localStorage.getItem(LAB_CHAVE_RECORDE));

    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch (erro) {
    return 0;
  }
}

// Grava o nível como melhor se for maior que o anterior.
function labSalvarMelhor(n) {
  try {
    localStorage.setItem(LAB_CHAVE_RECORDE, String(Math.floor(n)));
  } catch (erro) {
    // sem armazenamento: vale só nesta sessão
  }
}
//@@ARQUIVO js/labirinto/jogo/sons.js
/* js/labirinto/jogo/sons.js
   LABIRINTO SOMBRIO: sons sintetizados (sem arquivos de áudio), que respeitam a opção de som do jogo.
*/

// ----- Sons (sintetizados; respeitam a opção de som do jogo) -----

// Roda um som sintetizado só se o som do jogo estiver ligado e o áudio disponível.
function labSom(fazer) {
  try {
    fazer();
  } catch (erro) {
    // o som é um extra: nunca derruba o jogo
  }
}

// Passo do jogador (mais rápido e forte quando corre).
function labSomPasso(correndo) {
  labSom(() => sonRuido({ dur: 0.07, volume: correndo ? 0.075 : 0.045, freq: correndo ? 320 : 240, freqFim: 120, q: 0.9 }));
}

// Batida numa parede ou móvel; a força muda o volume.
function labSomBatida(forca) {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labBatida", { volume: 0.35 + forca * 0.65 })) return;
    sonTom({ freq: 60, freqFim: 38, dur: 0.14, volume: 0.1 + forca * 0.18, tipo: "sine" });
    sonTom({ atraso: 0.17, freq: 54, freqFim: 36, dur: 0.16, volume: 0.07 + forca * 0.14, tipo: "sine" });
  });
}

// Som de pegar uma chave.
function labSomChave() {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labChave", { volume: 0.8 })) return;
    sonSino(880, 0, 0.7, 0.12);
    sonSino(1318, 0.09, 0.7, 0.09);
  });
}

// Som de pegar uma pilha.
function labSomPilha() {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labPilha", { volume: 0.7 })) return;
    sonTom({ freq: 420, freqFim: 760, dur: 0.12, volume: 0.1, tipo: "square" });
  });
}

// Clique de ligar e desligar a lanterna.
function labSomLanterna() {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labLanterna", { volume: 0.5 })) return;
    sonTom({ freq: 900, freqFim: 560, dur: 0.035, volume: 0.06, tipo: "square" });
  });
}

// Rosnado grave da criatura.
function labSomRosnado() {
  labSom(() => sonVoz({ freq: 72, freqFim: 44, dur: 1, volume: 0.22, f1: 300, f2: 720, eco: 0.3 }));
}

// Som da porta de saída trancada.
function labSomPortaTrancada() {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labPortaTrancada", { volume: 0.7 })) return;
    sonTom({ freq: 150, freqFim: 90, dur: 0.12, volume: 0.12, tipo: "square" });
  });
}

// Som ambiente baixo e arrepiante.
function labSomAmbiente() {
  labSom(() => {
    if (Math.random() < 0.3 && typeof tocarAmostra === "function" && tocarAmostra("labGoteira", { volume: 0.25 })) return;

    if (Math.random() < 0.5) sonRuido({ dur: 0.5, volume: 0.03, freq: 500, freqFim: 140, q: 2, eco: 0.5 });
    else sonVoz({ freq: 90, freqFim: 70, dur: 1.2, volume: 0.05, f1: 260, f2: 520, eco: 0.5 });
  });
}

// Som do susto quando a criatura te pega.
function labSomSusto() {
  labSom(() => {
    if (!(typeof tocarAmostra === "function" && tocarAmostra("labSusto", { volume: 1 }))) sonExplosao({ peso: 1.3 });
    sonVoz({ freq: 210, freqFim: 55, dur: 0.8, volume: 0.32, f1: 900, f2: 1800, eco: 0.2 });
  });
}

// Som de entrar ou sair de um esconderijo.
function labSomEsconder(entrando) {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra(entrando ? "labEsconder" : "labSair", { volume: 0.7 })) return;
    sonTom({ freq: entrando ? 110 : 140, freqFim: entrando ? 70 : 90, dur: 0.14, volume: 0.14, tipo: "square" });
  });
}

// Som de lançar uma isca.
function labSomLancamento() {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labLancar", { volume: 0.5 })) return;
    sonRuido({ dur: 0.15, volume: 0.12, tipo: "bandpass", freq: 1800, freqFim: 700, q: 1.5 });
  });
}

// O objeto bate no chão: mais baixo quanto mais longe do jogador
function labSomIsca(distancia) {
  labSom(() => {
    const v = Math.max(0.2, 1 / (1 + distancia * 0.12));

    if (typeof tocarAmostra === "function" && tocarAmostra("labIsca", { volume: v })) return;
    sonTom({ freq: 900, freqFim: 500, dur: 0.2, volume: 0.15 * v, tipo: "triangle" });
    sonRuido({ dur: 0.2, volume: 0.2 * v, tipo: "highpass", freq: 2500 });
  });
}

// Som de subir ou descer num pulo.
function labSomPulo(subindo) {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra(subindo ? "labPulo" : "labPouso", { volume: subindo ? 0.35 : 0.5 })) return;
    sonTom({ freq: subindo ? 260 : 120, freqFim: subindo ? 420 : 70, dur: 0.09, volume: 0.07, tipo: "triangle" });
  });
}

// Som de vitória ao escapar.
function labSomVitoria() {
  labSom(() => {
    if (typeof tocarAmostra === "function" && tocarAmostra("labVitoria", { volume: 0.8 })) return;
    [523, 659, 784, 1046].forEach((f, i) => sonSino(f, i * 0.14, 0.9, 0.1));
  });
}
//@@ARQUIVO js/labirinto/jogo/nivel.js
/* js/labirinto/jogo/nivel.js
   LABIRINTO SOMBRIO: montar um nível novo (mapa, jogador, criatura, chaves, pilhas, esconderijos), criar os recursos de desenho e avisos.
*/

// ----- Nível -----

// Monta o nível: gera o mapa, põe o jogador, a criatura, as chaves, as pilhas e os esconderijos, e zera os contadores.
function labNovoNivel(nivel) {
  const j = labJogo;
  const cfg = labConfigDoNivel(nivel);
  const semente = (Date.now() + nivel * 7919 + Math.floor(Math.random() * 1e6)) >>> 0;
  const mapa = labGerarMapa(cfg.celulas, semente, cfg.chaves, cfg.pilhas);

  j.nivel = nivel;
  j.mapa = mapa;
  j.rnd = labAleatorio(semente ^ 0x9e3779b9);
  j.x = mapa.inicio.x;
  j.y = mapa.inicio.y;

  // vira para onde o corredor está aberto
  let melhor = 0;
  let maior = -1;

  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    let d = 0;

    while (d < 12 && !labSolido(mapa, j.x + Math.cos(a) * (d + 0.5), j.y + Math.sin(a) * (d + 0.5))) d++;

    if (d > maior) {
      maior = d;
      melhor = a;
    }
  }

  j.ang = melhor;
  j.chaves = 0;
  j.chavesTotal = cfg.chaves;
  j.bateria = LAB.lanterna.bateriaMax;
  j.lanterna = true;
  j.folego = LAB.jogador.folegoMax;
  j.exausto = false;
  j.monstro = labNovoMonstro(mapa, cfg.fatorMonstro, j.rnd);
  j.tempoDeNivel = 0;
  j.susto = 0;
  j.ruido = 0;
  j.velocidade = 0;
  j.balanco = 0;
  j.perigo = 0;
  j.mensagem = null;
  j.z = 0;
  j.vz = 0;
  j.noChao = true;
  j.iscas = LAB.isca.quantidade;
  j.iscasNoAr = [];
  j.escondido = false;
  j.esconderijo = null;
  j.descanso = 0;
  j.fresta = 0;
  j.dicaDoEsconderijo = false;
  j.batimento = 0;
  j.ambiente = 4 + Math.random() * 4;
}

// Cria as texturas, os quadros e as figuras uma vez só (na primeira vez que são necessárias).
function labGarantirRecursos() {
  if (!labJogo.tex) labJogo.tex = labCriarTexturas();
  if (!labJogo.figuras) labJogo.figuras = labCriarFiguras();
  if (!labJogo.modelosDeMoveis) labJogo.modelosDeMoveis = labCriarModelosDeMoveis();
}

// "texto" é uma função: o aviso é traduzido na hora de desenhar, então acompanha uma troca de idioma
function labAviso(texto, duracao) {
  labJogo.mensagem = { texto, resta: duracao || 2.6 };
}
//@@ARQUIVO js/labirinto/jogo/movimento.js
/* js/labirinto/jogo/movimento.js
   LABIRINTO SOMBRIO: movimento e colisão do jogador: altura dos móveis, chão sob os pés, pulo e mover sem atravessar paredes.
*/

// ----- Movimento e colisão -----

// Altura em que dá para subir num móvel (0 se não dá para subir).
function labAlturaDoMovel(j, mv) {
  const modelo = j.modelosDeMoveis && j.modelosDeMoveis[mv.tipo];

  return modelo ? modelo.z1 : 0.6;
}

// Onde estão os pés: no chão, ou em cima do móvel baixo em que se pisa
function labChaoSobOsPes(j) {
  let chao = 0;

  for (const m of j.mapa.moveis) {
    const alt = labAlturaDoMovel(j, m);

    if (alt < 0.66 && Math.hypot(m.x - j.x, m.y - j.y) <= m.r + LAB.jogador.raio * 0.5) chao = Math.max(chao, alt);
  }

  return chao;
}

// Pulo (tecla V ou botão PULAR): física simples dos pés; a câmera sobe junto, mais devagar
function labAtualizarPulo(j, dt) {
  const cfg = LAB.pulo;
  const pede = labEntrada.pular;

  labEntrada.pular = false;

  if (j.escondido) {
    j.z = 0;
    j.vz = 0;
    j.noChao = true;

    return;
  }

  if (pede && j.noChao) {
    j.vz = cfg.impulso;
    j.noChao = false;
    labSomPulo(true);
  }

  const chao = labChaoSobOsPes(j);

  if (!j.noChao || j.z > chao + 0.001) {
    j.vz -= cfg.gravidade * dt;
    j.z += j.vz * dt;

    if (j.z <= chao) {
      const queda = -j.vz;

      j.z = chao;
      j.vz = 0;

      if (!j.noChao) {
        j.noChao = true;
        labSomPulo(false);
        if (queda > 1.5) j.ruidoDoPouso = 0.4;      // aterrissagem faz barulho (a criatura pode ouvir)
      }
    }
  } else {
    j.z = chao;
  }
}

// Move o jogador por dx e dy sem atravessar paredes nem móveis (desliza pelo encosto).
function labMover(j, dx, dy) {
  const r = LAB.jogador.raio;
  // com os pés acima do topo do móvel (pulo) dá para passar por cima
  const semMovel = (x, y) => j.mapa.moveis.every((m) => Math.hypot(m.x - x, m.y - y) > m.r + r || j.z + LAB.pulo.toleranciaDeSubida >= labAlturaDoMovel(j, m));
  const livre = (x, y) => semMovel(x, y) && !labSolido(j.mapa, x - r, y - r) && !labSolido(j.mapa, x + r, y - r) && !labSolido(j.mapa, x - r, y + r) && !labSolido(j.mapa, x + r, y + r);

  if (livre(j.x + dx, j.y)) j.x += dx;
  if (livre(j.x, j.y + dy)) j.y += dy;
}
//@@ARQUIVO js/labirinto/jogo/atualizar.js
/* js/labirinto/jogo/atualizar.js
   LABIRINTO SOMBRIO: o passo completo da simulação (jogador, lanterna, itens, esconderijos, iscas, criatura, sons, fim de nível) e o susto.
*/

// Passo completo do jogo: movimento, fôlego, lanterna, itens, esconderijos, iscas, criatura, sons e fim de nível.
function labAtualizar(j, dt) {
  const e = labEntrada;
  const cfg = LAB.jogador;

  j.tempo += dt;
  j.tempoDeNivel += dt;

  // giro
  j.ang += ((e.giraDireita ? 1 : 0) - (e.giraEsquerda ? 1 : 0)) * cfg.giroTeclas * dt + e.olhar;
  e.olhar = 0;

  // andar
  let frente = (e.frente ? 1 : 0) - (e.tras ? 1 : 0) - e.joyY;
  let lado = (e.direita ? 1 : 0) - (e.esquerda ? 1 : 0) + e.joyX;
  const mod = Math.hypot(frente, lado);

  if (mod > 1) {
    frente /= mod;
    lado /= mod;
  }

  if (j.escondido) {
    frente = 0;
    lado = 0;
  }

  labAtualizarPulo(j, dt);

  const querAndar = Math.hypot(frente, lado) > 0.12;

  if (j.exausto && j.folego >= cfg.folegoMinimoParaCorrer) j.exausto = false;

  const correndo = e.correr && querAndar && !j.exausto && j.folego > 0;
  const vel = correndo ? cfg.correr : cfg.andar;
  const dirX = Math.cos(j.ang);
  const dirY = Math.sin(j.ang);
  const dx = (dirX * frente - dirY * lado) * vel * dt;
  const dy = (dirY * frente + dirX * lado) * vel * dt;

  labMover(j, dx, dy);

  j.velocidade = querAndar ? vel * Math.min(1, Math.hypot(frente, lado)) : 0;
  j.ruidoDoPouso = Math.max(0, (j.ruidoDoPouso || 0) - dt);
  j.ruido = j.ruidoDoPouso > 0 ? 2 : !querAndar ? 0 : correndo ? 2 : 1;

  if (correndo) {
    j.folego = Math.max(0, j.folego - cfg.folegoGasto * dt);

    if (j.folego <= 0) {
      j.exausto = true;
      labAviso(() => traduzir("labirinto.semFolego"), 1.6);
    }
  } else {
    j.folego = Math.min(cfg.folegoMax, j.folego + cfg.folegoRecupera * dt * (querAndar ? 0.6 : 1));
  }

  // balanço da câmera e passos
  if (querAndar) {
    const antes = Math.sin(j.passo);

    j.passo += vel * dt * 2.7;

    if (antes < 0 && Math.sin(j.passo) >= 0) labSomPasso(correndo);
  }

  const alvoBalanco = querAndar ? Math.sin(j.passo) * (correndo ? 1 : 0.6) : 0;

  j.balanco += (alvoBalanco - j.balanco) * Math.min(1, dt * 10);

  // lanterna
  if (e.alternarLanterna) {
    e.alternarLanterna = false;

    if (j.escondido) {
      // escondido a lanterna fica apagada
    } else if (j.bateria > 0) {
      j.lanterna = !j.lanterna;
      labSomLanterna();
    } else {
      labAviso(() => traduzir("labirinto.semPilha"), 1.6);
    }
  }

  if (j.lanterna) {
    j.bateria = Math.max(0, j.bateria - LAB.lanterna.gasto * dt);

    if (j.bateria <= 0) {
      j.lanterna = false;
      labAviso(() => traduzir("labirinto.lanternaApagou"), 3);
      labSomLanterna();
    }
  }

  // itens
  for (const k of j.mapa.chaves) {
    if (!k.pego && Math.hypot(k.x - j.x, k.y - j.y) < LAB.itens.raioDePegar) {
      k.pego = true;
      j.chaves++;
      j.iscas = Math.min(LAB.isca.maximo, j.iscas + 1);
      labSomChave();
      labAviso(() => traduzir("labirinto.achouChave", { n: j.chaves, t: j.chavesTotal }), 2.6);

      if (j.chaves === j.chavesTotal) labAviso(() => traduzir("labirinto.todasChaves"), 3.4);
    }
  }

  for (const p of j.mapa.pilhas) {
    if (!p.pego && Math.hypot(p.x - j.x, p.y - j.y) < LAB.itens.raioDePegar) {
      p.pego = true;
      j.bateria = Math.min(LAB.lanterna.bateriaMax, j.bateria + LAB.lanterna.pilha);
      labSomPilha();
      labAviso(() => traduzir("labirinto.achouPilha"), 2);
    }
  }

  // porta de saída
  const porta = j.mapa.porta;

  if (porta && Math.hypot(porta.x - j.x, porta.y - j.y) < 1.35) {
    if (j.chaves >= j.chavesTotal) {
      labTerminar(true);

      return;
    }

    if (!j.avisoPorta || j.tempo - j.avisoPorta > 3) {
      j.avisoPorta = j.tempo;
      labSomPortaTrancada();
      labAviso(() => traduzir("labirinto.portaTrancada", { n: j.chavesTotal - j.chaves }), 2.6);
    }
  }

  labAtualizarEsconderijo(j, dt);
  labAtualizarIscas(j, dt);

  // criatura
  const m = j.monstro;
  const eventos = labAtualizarMonstro(m, j.mapa, j, dt, j.ruido, j.lanterna);

  for (const ev of eventos) {
    if (ev === "comecouCaca") {
      labSomRosnado();
      if (!j.escondido) labAviso(() => traduzir("labirinto.ouviu"), 2.4);
    } else if (ev === "perdeu" && j.escondido) {
      labAviso(() => traduzir("labirinto.perdeuRastro"), 3);
    } else if (ev === "descoberto") {
      labSomRosnado();
      labAviso(() => traduzir("labirinto.descoberto"), 3);
    }
  }

  const distancia = Math.hypot(m.x - j.x, m.y - j.y);
  const sensacao = Math.min(distancia, m.distanciaDeCaminho * 0.75);

  j.perigo += ((m.estado === "cacando" ? 1 : 0) * Math.max(0, 1 - sensacao / 14) + Math.max(0, 1 - sensacao / 8) * 0.6 - j.perigo) * Math.min(1, dt * 3);
  j.perigo = Math.max(0, Math.min(1, j.perigo));

  j.batimento -= dt;

  if (j.perigo > 0.08 && j.batimento <= 0) {
    labSomBatida(j.perigo);
    j.batimento = 1.15 - j.perigo * 0.7;
  }

  j.ambiente -= dt;

  if (j.ambiente <= 0) {
    labSomAmbiente();
    j.ambiente = 6 + Math.random() * 9;
  }

  // piscar da lanterna: pilha fraca ou criatura por perto
  j.piscarTempo -= dt;

  if (j.piscarTempo <= 0) {
    const fraca = j.bateria < LAB.lanterna.fracaAbaixoDe;
    const chance = (fraca ? 0.22 : 0) + j.perigo * 0.35 + 0.01;

    j.piscar = Math.random() < chance ? 0.15 + Math.random() * 0.4 : 1;
    j.piscarTempo = 0.05 + Math.random() * 0.12;
  }

  if (j.mensagem) {
    j.mensagem.resta -= dt;

    if (j.mensagem.resta <= 0) j.mensagem = null;
  }

  if (m.capturou) labIniciarSusto();
}

// Começa o susto: a criatura virou o rosto para a tela e o jogador perdeu o controle.
function labIniciarSusto() {
  const j = labJogo;

  j.estado = "susto";
  j.susto = 1.15;
  j.lanterna = true;
  j.ang = Math.atan2(j.monstro.y - j.y, j.monstro.x - j.x);
  labLimparEntrada();
  labSomSusto();

  try {
    if (document.exitPointerLock) document.exitPointerLock();
  } catch (erro) {
    // nada a soltar
  }
}
//@@ARQUIVO js/labirinto/jogo/desenho.js
/* js/labirinto/jogo/desenho.js
   LABIRINTO SOMBRIO: desenhar um quadro: o mundo em 3D (js/labirinto/motor.js) e o HUD por cima (chaves, bateria, avisos, vinheta de medo).
*/

// ----- Desenho -----

// Intensidade da lanterna (0 a 1) conforme a bateria e o piscar.
function labLuzDaLanterna(j) {
  if (!j.lanterna) return 0.0;

  const carga = Math.min(1, 0.32 + (j.bateria / LAB.lanterna.bateriaMax) * 0.68);

  return carga * j.piscar;
}

// Desenha um quadro: o mundo em 3D (motor.js) e o HUD por cima.
function labDesenharQuadro() {
  const j = labJogo;
  const canvas = document.getElementById("labCanvas");

  if (!canvas || !j.mapa || !j.tex) return;

  labMotorPreparar(canvas, j.largura, j.altura);

  const figuras = [];
  const m = j.monstro;

  for (const k of j.mapa.chaves) {
    if (!k.pego) figuras.push({ x: k.x, y: k.y, fig: j.figuras.chave, alt: 0.2, z: 0.3 + Math.sin(j.tempo * 2.2 + k.x) * 0.03, brilho: 0.25 + Math.sin(j.tempo * 4) * 0.15 });
  }

  for (const p of j.mapa.pilhas) {
    if (!p.pego) figuras.push({ x: p.x, y: p.y, fig: j.figuras.pilha, alt: 0.18, z: 0.02, luminoso: false });
  }

  figuras.push(...labFigurasDasIscas(j));

  if (m) figuras.push({ x: m.x, y: m.y, fig: j.figuras.criatura, alt: 0.98 + Math.sin(j.tempo * 1.7) * 0.015, z: 0, claridade: j.estado === "susto" ? 0.5 : 0.1 });

  let balanco = j.balanco;
  let luz = labLuzDaLanterna(j);

  if (j.estado === "susto") {
    balanco = (Math.random() - 0.5) * 3.2;
    luz = Math.random() < 0.5 ? 1.6 : 0.5;
  }

  labRenderizar({ mapa: j.mapa, x: j.x, y: j.y, ang: j.ang, balanco, olho: 0.5 + j.z * LAB.pulo.efeitoNaCamera, lanterna: luz, tex: j.tex, figuras, moveis: j.mapa.moveis, modelosDeMoveis: j.modelosDeMoveis, tempo: j.tempo });

  labEfeitosQuadro(j, luz);
  labDesenharHud();
}

let labVinhetaCache = { w: 0, h: 0, grad: null };

// Desenha o HUD por cima do mundo: vinheta escura, pulso vermelho do medo, granulado de filme, chaves e a mensagem de aviso.
function labDesenharHud() {
  const j = labJogo;
  const camada = document.getElementById("labHudCanvas");

  if (!camada || !camada.getContext) return;

  const g = camada.getContext("2d");
  const dpr = j.dpr;
  const cw = camada.width / dpr;
  const ch = camada.height / dpr;

  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, cw, ch);

  // vinheta escura nas bordas (mais forte com a lanterna apagada)
  if (labVinhetaCache.w !== cw || labVinhetaCache.h !== ch) {
    const grad = g.createRadialGradient(cw / 2, ch * 0.54, Math.min(cw, ch) * 0.28, cw / 2, ch * 0.54, Math.hypot(cw, ch) * 0.58);

    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(0,0,0,0.5)");
    labVinhetaCache = { w: cw, h: ch, grad };
  }

  g.fillStyle = labVinhetaCache.grad;
  g.fillRect(0, 0, cw, ch);

  labDesenharFresta(g, cw, ch, j);

  // pulso vermelho do medo (acompanha o batimento)
  const pulso = j.perigo * (0.35 + 0.65 * Math.max(0, Math.sin(j.tempo * (5 + j.perigo * 7))));

  if (pulso > 0.02) {
    const v = g.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.25, cw / 2, ch / 2, Math.hypot(cw, ch) * 0.6);

    v.addColorStop(0, "rgba(120,0,0,0)");
    v.addColorStop(1, `rgba(150,0,0,${(pulso * 0.55).toFixed(3)})`);
    g.fillStyle = v;
    g.fillRect(0, 0, cw, ch);
  }

  if (j.estado === "susto") {
    // o rosto enche a tela, treme e pisca em vermelho
    const t = Math.max(0, Math.min(1, 1 - j.susto / 1.15));
    const rosto = j.figuras && j.figuras.rosto;

    if (rosto && Math.random() > 0.12) {
      const altura = ch * (0.7 + t * 0.9);
      const largura = altura * (rosto.width / rosto.height);
      const tremor = 6 + t * 14;

      g.globalAlpha = Math.min(1, t * 6);
      g.drawImage(rosto, cw / 2 - largura / 2 + (Math.random() - 0.5) * tremor, ch * 0.48 - altura / 2 + (Math.random() - 0.5) * tremor, largura, altura);
      g.globalAlpha = 1;
    }

    g.fillStyle = `rgba(170,0,0,${(0.18 + Math.random() * 0.3).toFixed(2)})`;
    g.fillRect(0, 0, cw, ch);

    return;
  }

  // sombra do chão e granulado de filme (efeitos/acabamento.js)
  labEfeitosAcabamentoHud(g, cw, ch);

  const fonte = "ui-monospace, Menlo, Consolas, monospace";
  const pad = 12;
  const largBarra = Math.min(150, cw * 0.32);

  g.textBaseline = "top";
  g.textAlign = "left";
  g.font = `bold 13px ${fonte}`;
  g.fillStyle = "rgba(230,220,200,0.9)";
  g.fillText(traduzir("hud.nivel", { n: j.nivel }), pad, pad);

  const barra = (y, valor, cor, rotulo) => {
    g.fillStyle = "rgba(0,0,0,0.55)";
    g.fillRect(pad, y, largBarra, 8);
    g.fillStyle = cor;
    g.fillRect(pad, y, largBarra * Math.max(0, Math.min(1, valor)), 8);
    g.strokeStyle = "rgba(255,255,255,0.25)";
    g.strokeRect(pad + 0.5, y + 0.5, largBarra - 1, 7);
    g.font = `11px ${fonte}`;
    g.fillStyle = "rgba(230,220,200,0.75)";
    g.fillText(rotulo, pad + largBarra + 8, y - 1);
  };

  barra(pad + 22, j.bateria / LAB.lanterna.bateriaMax, j.bateria < LAB.lanterna.fracaAbaixoDe ? "#d9482b" : "#e8c95a", traduzir("labirinto.lanterna"));
  barra(pad + 38, j.folego / LAB.jogador.folegoMax, j.exausto ? "#b03a2e" : "#6bb0d6", traduzir("labirinto.folego"));

  g.fillStyle = "rgba(230,220,200,0.8)";
  g.font = `11px ${fonte}`;
  g.fillText(traduzir("labirinto.iscas", { n: j.iscas }), pad, pad + 54);

  // chaves
  const total = j.chavesTotal;
  const x0 = cw / 2 - (total * 26) / 2;

  for (let i = 0; i < total; i++) {
    const cx = x0 + i * 26 + 13;
    const cy = pad + 10;
    const ativa = i < j.chaves;

    g.strokeStyle = ativa ? "#f2c94c" : "rgba(255,255,255,0.28)";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(cx - 4, cy, 4.5, 0, Math.PI * 2);
    g.moveTo(cx, cy);
    g.lineTo(cx + 9, cy);
    g.moveTo(cx + 6, cy);
    g.lineTo(cx + 6, cy + 4);
    g.moveTo(cx + 9, cy);
    g.lineTo(cx + 9, cy + 3);
    g.stroke();
  }

  g.lineWidth = 1;

  // mensagem
  if (j.mensagem) {
    const alfa = Math.min(1, j.mensagem.resta / 0.5);

    g.textAlign = "center";
    g.font = `bold ${cw < 520 ? 15 : 18}px ${fonte}`;
    g.fillStyle = `rgba(0,0,0,${(0.6 * alfa).toFixed(2)})`;
    g.fillText(j.mensagem.texto(), cw / 2 + 1, ch * 0.2 + 1);
    g.fillStyle = `rgba(245,235,210,${alfa.toFixed(2)})`;
    g.fillText(j.mensagem.texto(), cw / 2, ch * 0.2);
  }
}
//@@ARQUIVO js/labirinto/jogo/tamanho-e-laco.js
/* js/labirinto/jogo/tamanho-e-laco.js
   LABIRINTO SOMBRIO: tamanho do desenho (acompanha a tela, com limite), qualidade automática e o laço de animação.
*/

// ----- Tamanho do desenho: acompanha a tela, com limite; a qualidade cai sozinha se o aparelho não der conta -----

// Ajusta o tamanho do desenho à tela, com um limite.
function labAjustarTamanho() {
  const canvas = document.getElementById("labCanvas");
  const tela = document.getElementById("labirintoScreen");

  if (!canvas || !tela) return;

  const larguraDaTela = tela.clientWidth || window.innerWidth || 640;
  const alturaDaTela = tela.clientHeight || window.innerHeight || 360;
  const proporcao = larguraDaTela / Math.max(1, alturaDaTela);
  const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  const q = labJogo.qualidade || 1;
  const alvo = alturaDaTela * Math.min(dpr, 1.5) * q;
  const altura = Math.round(Math.max(LAB.tela.alturaInterna * Math.min(1, q + 0.25), Math.min(LAB.tela.alturaMaxima, alvo)));

  labJogo.altura = altura;
  labJogo.largura = Math.max(200, Math.min(LAB.tela.larguraMaxima, Math.round(altura * proporcao)));
  labJogo.dpr = dpr;

  const camada = document.getElementById("labHudCanvas");

  if (camada) {
    camada.width = Math.round(larguraDaTela * dpr);
    camada.height = Math.round(alturaDaTela * dpr);
  }

  labVinhetaCache = { w: 0, h: 0, grad: null };
}

// Baixa ou sobe a qualidade sozinha conforme a velocidade dos quadros.
function labAjustarQualidade(instante) {
  const j = labJogo;

  if (!j.medida) j.medida = { n: 0, soma: 0, ultimo: 0, calma: 0 };

  const m = j.medida;
  const passou = m.ultimo ? instante - m.ultimo : 0;

  m.ultimo = instante;

  if (passou <= 0 || passou > 250) return;

  m.n++;
  m.soma += passou;

  if (m.n < 40) return;

  const media = m.soma / m.n;

  m.n = 0;
  m.soma = 0;

  const atual = j.qualidade || 1;
  let nova = atual;

  if (media > 26) {
    nova = Math.max(LAB.tela.qualidadeMinima, atual * 0.85);
    m.calma = 0;
  } else if (media < 17.5 && ++m.calma >= 5) {
    nova = Math.min(1, atual * 1.12);
    m.calma = 0;
  } else if (media >= 17.5) {
    m.calma = 0;
  }

  if (Math.abs(nova - atual) > 0.01) {
    j.qualidade = nova;
    labAjustarTamanho();
  }
}

// ----- Laço -----

// Um quadro do laço de animação.
function labLaco(instante) {
  const j = labJogo;

  if (j.estado !== "jogando" && j.estado !== "susto") {
    j.quadroPedido = 0;

    return;
  }

  const dt = Math.min(0.05, Math.max(0, (instante - j.ultimoInstante) / 1000));

  j.ultimoInstante = instante;

  try {
    labAjustarQualidade(instante);

    if (j.estado === "jogando") {
      labAtualizar(j, dt);
    } else {
      j.tempo += dt;
      j.susto -= dt;

      if (j.susto <= 0) {
        labTerminar(false, true);
      }
    }

    labDesenharQuadro();
  } catch (erro) {
    console.error(erro);
    j.estado = "pausado";
    labMostrarPainel("pausa");

    return;
  }

  if (j.estado === "jogando" || j.estado === "susto") j.quadroPedido = requestAnimationFrame(labLaco);
}

// Liga o laço de animação.
function labIniciarLaco() {
  if (labJogo.quadroPedido) cancelAnimationFrame(labJogo.quadroPedido);

  labJogo.ultimoInstante = performance.now();
  labJogo.quadroPedido = requestAnimationFrame(labLaco);
}
//@@ARQUIVO js/labirinto/jogo/telas.js
/* js/labirinto/jogo/telas.js
   LABIRINTO SOMBRIO: telas de início, pausa, vitória e derrota; começar nível, pausar, retomar e terminar; captura do mouse.
*/

// ----- Telas: início, pausa e fim -----

// A tela do labirinto está aberta (visível)?
function labTelaAberta() {
  const tela = document.getElementById("labirintoScreen");

  return Boolean(tela) && !tela.classList.contains("hidden");
}

// O aparelho é de toque?
function labEhToque() {
  try {
    return Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  } catch (erro) {
    return false;
  }
}

// Mostra o painel de início, pausa, vitória ou derrota (ou nenhum).
function labMostrarPainel(modo) {
  const j = labJogo;
  const painel = document.getElementById("labPainel");

  if (!painel) return;

  if (modo !== null) j.painel = modo;

  painel.classList.toggle("hidden", modo === null);

  const mostrar = {
    labSubtitulo: modo === "inicio",
    labControles: modo === "inicio" || modo === "pausa",
    labResultado: modo === "vitoria" || modo === "derrota",
    labComecarBtn: modo === "inicio",
    labRetomarBtn: modo === "pausa",
    labProximoBtn: modo === "vitoria",
    labTentarBtn: modo === "derrota",
    labNovaBtn: modo === "pausa" || modo === "vitoria",
  };

  for (const [id, visivel] of Object.entries(mostrar)) document.getElementById(id)?.classList.toggle("hidden", !visivel);

  const titulo = document.getElementById("labTitulo");

  if (titulo) {
    const titulos = {
      vitoria: ["labirinto.escapou", traduzir("labirinto.escapou")],
      derrota: ["labirinto.pego", traduzir("labirinto.pego")],
      pausa: ["tiro.pausado", traduzir("tiro.pausado")],
      inicio: ["labirinto.titulo", traduzir("labirinto.titulo")],
    };
    const [chave, texto] = titulos[modo] || titulos.inicio;

    titulo.setAttribute("data-i18n", chave);
    titulo.textContent = texto;
  }

  const controles = document.getElementById("labControles");

  if (controles) controles.textContent = labEhToque() ? traduzir("labirinto.controlesToque") : traduzir("labirinto.controlesPc");

  const resultado = document.getElementById("labResultado");

  if (resultado && j.resultado) {
    resultado.textContent = modo === "vitoria"
      ? traduzir("labirinto.resultadoVitoria", { n: j.resultado.nivel, t: labFormatarTempo(j.resultado.tempo) })
      : traduzir("labirinto.resultadoDerrota", { n: j.resultado.nivel, r: j.melhor });
  }

  document.getElementById("labPausaBtn")?.classList.toggle("hidden", modo !== null);
  document.getElementById("labToque")?.classList.toggle("hidden", modo !== null);

  const primeiro = document.getElementById(modo === "pausa" ? "labRetomarBtn" : modo === "vitoria" ? "labProximoBtn" : modo === "derrota" ? "labTentarBtn" : "labComecarBtn");

  if (modo !== null && primeiro && typeof primeiro.focus === "function") primeiro.focus();
}

// Formata segundos como minutos:segundos.
function labFormatarTempo(s) {
  const t = Math.max(0, Math.floor(s));

  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

// Pede para o navegador prender o mouse (olhar com o mouse no computador).
function labPedirMouse() {
  const canvas = document.getElementById("labCanvas");

  if (labEhToque()) return;

  try {
    if (canvas && canvas.requestPointerLock) canvas.requestPointerLock();
  } catch (erro) {
    // sem pointer lock: setas e Q/E giram
  }
}

// Começa o nível dado a partir do painel.
function labComecarNivel(nivel) {
  labGarantirRecursos();
  labNovoNivel(nivel);
  labAjustarTamanho();
  labJogo.estado = "jogando";
  labMostrarPainel(null);

  try {
    liberarAudioSintetizado();
  } catch (erro) {
    // o som é um extra
  }

  labAviso(() => (nivel === 1 ? traduzir("labirinto.dicaInicio", { n: labJogo.chavesTotal }) : traduzir("labirinto.dicaNivel", { n: labJogo.chavesTotal })), 4);
  labIniciarLaco();
  labPedirMouse();
}

// Pausa a partida.
function labPausar() {
  if (labJogo.estado !== "jogando") return;

  labJogo.estado = "pausado";
  labLimparEntrada();

  try {
    if (document.exitPointerLock) document.exitPointerLock();
  } catch (erro) {
    // nada a soltar
  }

  labMostrarPainel("pausa");
}

// Volta da pausa.
function labRetomar() {
  if (labJogo.estado !== "pausado") return;

  labJogo.estado = "jogando";
  labMostrarPainel(null);
  labIniciarLaco();
  labPedirMouse();
}

// Encerra a partida (vitória ou derrota), grava o melhor nível e mostra o painel de fim.
function labTerminar(vitoria, jaNoSusto) {
  const j = labJogo;

  j.estado = "fim";
  labLimparEntrada();

  try {
    if (document.exitPointerLock) document.exitPointerLock();
  } catch (erro) {
    // nada a soltar
  }

  j.resultado = { nivel: j.nivel, tempo: j.tempoDeNivel };

  if (vitoria) {
    labSomVitoria();

    if (j.nivel > j.melhor) {
      j.melhor = j.nivel;
      labSalvarMelhor(j.melhor);
    }
  }

  labDesenharQuadro();
  labMostrarPainel(vitoria ? "vitoria" : "derrota");
}
//@@ARQUIVO js/labirinto/jogo/abrir.js
/* js/labirinto/jogo/abrir.js
   LABIRINTO SOMBRIO: abrir e fechar a tela do labirinto e a preparação feita uma vez ao carregar a página.
*/

// Abre a tela do labirinto (chamada pela escolha de jogos).
function abrirLabirinto() {
  const tela = document.getElementById("labirintoScreen");

  if (!tela) return;

  labLigarEntrada();
  labGarantirRecursos();
  tela.classList.remove("hidden");
  labJogo.melhor = labLerMelhor();
  labJogo.nivel = 1;
  labNovoNivel(1);
  labAjustarTamanho();
  labJogo.estado = "inicio";
  labJogo.lanterna = true;
  labDesenharQuadro();
  labMostrarPainel("inicio");
  document.getElementById("labToque")?.classList.toggle("tiro-toque-visivel", labEhToque());
}

// Fecha a tela do labirinto e volta à escolha de jogos.
function fecharLabirinto() {
  const tela = document.getElementById("labirintoScreen");

  labJogo.estado = "parado";
  labEfeitosLimpar();

  if (labJogo.quadroPedido) cancelAnimationFrame(labJogo.quadroPedido);

  labJogo.quadroPedido = 0;
  labLimparEntrada();

  try {
    if (document.exitPointerLock) document.exitPointerLock();
  } catch (erro) {
    // nada a soltar
  }

  if (tela) tela.classList.add("hidden");
}

// Prepara o labirinto uma vez ao carregar a página: pega os elementos e liga os botões.
function iniciarLabirinto() {
  const ligar = (id, aoClicar) => document.getElementById(id)?.addEventListener("click", aoClicar);

  ligar("labComecarBtn", () => labComecarNivel(1));
  ligar("labRetomarBtn", labRetomar);
  ligar("labProximoBtn", () => labComecarNivel(labJogo.nivel + 1));
  ligar("labTentarBtn", () => labComecarNivel(labJogo.nivel));
  ligar("labNovaBtn", () => labComecarNivel(1));
  ligar("labSairBtn", fecharLabirinto);

  window.addEventListener("resize", () => {
    if (!labTelaAberta()) return;

    labAjustarTamanho();

    if (labJogo.estado !== "jogando") labDesenharQuadro();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) labPausar();
  });

  if (typeof aoMudarIdioma === "function") {
    aoMudarIdioma(() => {
      if (labTelaAberta() && labJogo.estado !== "jogando") labMostrarPainel(labJogo.estado === "pausado" ? "pausa" : labJogo.painel);
    });
  }
}
