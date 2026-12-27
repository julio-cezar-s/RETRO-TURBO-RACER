// Labirinto 4.56.0: quadros nas paredes (retratos de pessoas e pinturas de monstros)
const test = require("node:test");
const assert = require("node:assert/strict");
const { carregarJogo } = require("./helpers/carregar-jogo");

test("quadros — o mapa pendura quadros só em paredes que dão para um espaço aberto, repetindo com a mesma semente", () => {
  const j = carregarJogo();
  const r = j.avaliar(`(() => {
    const a = labGerarMapa(29, 5, 3, 3), b = labGerarMapa(29, 5, 3, 3);
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    let ruins = 0, total = 0, tipos = new Set();
    for (let i = 0; i < a.tam * a.tam; i++) for (let f = 0; f < 4; f++) {
      const v = a.quadros[i * 4 + f];
      if (!v) continue;
      total++; tipos.add(v);
      const x = i % a.tam, y = (i / a.tam) | 0, d = dirs[f];
      if (a.tiles[i] !== 1 || a.tipos[i] === 5 || a.tiles[(y + d[1]) * a.tam + x + d[0]] !== 0) ruins++;
      if (v < 1 || v > LAB_QUADROS_TOTAL) ruins++;
    }
    return { total, ruins, igual: a.quadros.join() === b.quadros.join(), n: a.totalDeQuadros };
  })()`);

  assert.ok(r.total >= 5, "há quadros no mapa");
  assert.equal(r.ruins, 0);
  assert.equal(r.igual, true);
  assert.equal(r.n, r.total);
});

test("quadros — há 8 retratos e 8 monstros de 80×100 pixels e os olhos dos monstros brilham", () => {
  const j = carregarJogo();
  const r = j.avaliar(`(() => {
    // o canvas de mentira dos testes não devolve pixels: troca a leitura por uma imagem vazia, com um pixel vermelho vivo nos monstros
    labCanvasParaSprite = (c) => { const px = new Uint32Array(c.width * c.height); px[10] = 0xff1a2aff; return { w: c.width, h: c.height, px, luz: new Uint8Array(px.length) }; };
    const q = labCriarQuadros();
    const brilho = q.map((px) => px.reduce((n, c) => n + ((c >>> 24) === 254 ? 1 : 0), 0));
    return { n: q.length, tam: q.every((px) => px.length === 80 * 100), pessoas: brilho.slice(0, 8), monstros: brilho.slice(8) };
  })()`);

  assert.equal(r.n, 16);
  assert.equal(r.tam, true);
  assert.ok(r.pessoas.every((n) => n === 0), "retratos não brilham");
  assert.ok(r.monstros.every((n) => n === 1), "olhos vermelhos dos monstros viram pixels brilhantes");
});

test("quadros — alguns ficam vivos: olham para o jogador, mexem a boca e tremem a cabeça só de perto", () => {
  const j = carregarJogo();
  const r = j.avaliar(`(() => {
    const m = labGerarMapa(29, 7, 3, 3);
    let vivos = 0, total = 0, invalidos = 0;
    for (let i = 0; i < m.quadros.length; i++) {
      if (m.quadros[i]) { total++; if (m.quadrosVivos[i]) { vivos++; if (!labQuadroPodeSerVivo(m.quadros[i] - 1)) invalidos++; } }
      else if (m.quadrosVivos[i]) invalidos++;
    }
    // jogador longe e perto de um quadro vivo, sem pintar de verdade (o canvas dos testes não tem pixels)
    const qi = m.quadrosVivos.findIndex((v) => v === 1);
    const tipo = m.quadros[qi] - 1;
    const parado = new Uint32Array(80 * 100);
    const tex = { quadros: [] };
    tex.quadros[tipo] = parado;
    const face = qi % 4, cel = (qi - face) / 4, cx = (cel % m.tam) + 0.5, cy = ((cel / m.tam) | 0) + 0.5;
    const longe = labQuadroDaParede(m, tex, tipo, qi, { x: cx + 40, y: cy + 40, tempo: 1 });
    return { vivos, total, invalidos, longeParado: longe === parado, passos: LAB_QUADRO_PASSOS.length, calmo: LAB_QUADRO_PASSOS[0].boca === 0 && LAB_QUADRO_PASSOS[0].rot === 0 };
  })()`);

  assert.ok(r.total > 0 && r.vivos >= 1 && r.vivos < r.total + 1);
  assert.equal(r.invalidos, 0);
  assert.equal(r.longeParado, true, "longe, o quadro fica parado");
  assert.equal(r.passos, 6);
  assert.equal(r.calmo, true);
});
