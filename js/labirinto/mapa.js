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
