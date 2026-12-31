// Versão 4.61.0 — efeitos visuais de realismo do Investidor (js/investidor/efeitos/): contas puras e ligações.
const test = require("node:test");
const assert = require("node:assert/strict");
const { carregarJogo } = require("./helpers/carregar-jogo");
const { lerPasta } = require("./helpers/ler-pasta");

function sorteio(semente) {
  let s = semente;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

test("efeitos do investidor — os arquivos estão no index.html, antes do jogo", () => {
  const j = carregarJogo();
  const jogo = j.scripts.indexOf("js/investidor/jogo/variaveis.js");

  for (const n of ["calculo", "particulas", "grafico", "geral"]) {
    const i = j.scripts.indexOf(`js/investidor/efeitos/${n}.js`);
    assert.ok(i > 0 && i < jogo, `${n}.js carrega antes de jogo/variaveis.js`);
  }
});

test("direção do preço — sobe, desce e ignora valores inválidos", () => {
  const f = carregarJogo().avaliar("invFxDirecao");

  assert.equal(f(10, 11), "up");
  assert.equal(f(10, 9), "down");
  assert.equal(f(10, 10), "");
  assert.equal(f(0, 5), "");
  assert.equal(f(NaN, 5), "");
  assert.equal(f(5, Infinity), "");
});

test("quantidade de partículas — respeita o teto, o que já voa e o reduzir movimento", () => {
  const j = carregarJogo();
  const q = j.avaliar("invFxQuantidade");
  const max = j.avaliar("INV_FX").maxParticulas;

  assert.equal(q(6, 0, false), 6);
  assert.equal(q(6, max - 2, false), 2);
  assert.equal(q(6, max, false), 0);
  assert.equal(q(28, 0, true), 7);
});

test("moedas e confete — dados finitos, no tamanho pedido e para cima", () => {
  const j = carregarJogo();
  const moedas = j.avaliar("invFxMoedas")(6, sorteio(3));
  const confete = j.avaliar("invFxConfete")(28, sorteio(4));

  assert.equal(moedas.length, 6);
  assert.equal(confete.length, 28);

  for (const p of [...moedas, ...confete]) {
    for (const k of ["dx", "dy", "giro", "atraso", "tam"]) assert.ok(Number.isFinite(p[k]), k);
    assert.ok(p.dy < 0, "sobe primeiro");
    assert.ok(p.tam > 0);
  }

  assert.ok(confete.every((p) => /^#[0-9a-f]{6}$/i.test(p.cor)));
});

test("pontos do gráfico — ficam dentro da área e dados curtos devolvem null", () => {
  const f = carregarJogo().avaliar("invFxPontosGrafico");

  assert.equal(f([1], 300, 150, 8), null);
  assert.equal(f([1, 2], 0, 150, 8), null);

  const pts = f([10, 100, 1000, 500, 5000], 300, 150, 8);

  assert.equal(pts.length, 5);
  assert.equal(pts[0].x, 8);
  assert.equal(pts[4].x, 292);
  for (const p of pts) assert.ok(p.y >= 8 - 1e-9 && p.y <= 134 + 1e-9);
});

test("o jogo chama os efeitos nos pontos certos e limpa ao fechar", () => {
  const src = lerPasta("js/investidor/jogo");

  for (const g of ["invFxClique(e)", "invFxPreco(i,p)", "invFxCompra(i)", "invFxGrafico(", "invFxLimpar()", "invFxPreparar()"]) {
    assert.ok(src.includes(g), g);
  }

  assert.ok((src.match(/invFxComemorar\(\)/g) || []).length >= 2, "conquista e aposentadoria");
});
