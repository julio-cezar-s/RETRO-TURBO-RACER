// Versão 4.62.0 — efeitos visuais de realismo da defesa (js/defesa/efeitos/): contas puras e ligações.
const test = require("node:test");
const assert = require("node:assert/strict");
const { carregarJogo } = require("./helpers/carregar-jogo");
const { lerPasta } = require("./helpers/ler-pasta");

function sorteio(semente) {
  let s = semente;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

test("efeitos da defesa — os arquivos estão no index.html, antes do estado da defesa", () => {
  const j = carregarJogo();
  const estado = j.scripts.indexOf("js/defesa/jogo/estado.js");

  for (const n of ["calculo", "particulas", "luz", "acabamento", "geral"]) {
    const i = j.scripts.indexOf(`js/defesa/efeitos/${n}.js`);
    assert.ok(i > 0 && i < estado, `${n}.js carrega antes de jogo/estado.js`);
  }
});

test("quantidade de partículas — teto, o que já existe e reduzir movimento", () => {
  const q = carregarJogo().avaliar("defesaFxQuantidade");

  assert.equal(q(10, 0, 50, false), 10);
  assert.equal(q(10, 45, 50, false), 5);
  assert.equal(q(10, 50, 50, false), 0);
  assert.equal(q(16, 0, 50, true), 4);
});

test("tremor da câmera — zero sem trauma, limitado ao máximo e cresce com o trauma", () => {
  const j = carregarJogo();
  const f = j.avaliar("defesaFxTremor");
  const max = j.avaliar("DEFESA_FX").amplitudeDoTremor;

  const zero = f(0, 3);

  assert.ok(zero.x === 0 && zero.y === 0 && zero.rot === 0, "sem trauma não treme");

  let a = 0;
  let b = 0;

  for (let t = 0; t < 5; t += 0.01) {
    a = Math.max(a, Math.abs(f(0.4, t).x));
    b = Math.max(b, Math.abs(f(1, t).x));
    assert.ok(Math.abs(f(2, t).x) <= max + 1e-9, "trauma além de 1 é cortado");
  }

  assert.ok(b > a && a > 0);
});

test("perigo e filtro — só aparecem com a base fraca e são quantizados", () => {
  const j = carregarJogo();
  const perigo = j.avaliar("defesaFxPerigo");
  const filtro = j.avaliar("defesaFxFiltro");

  assert.equal(perigo(20, 20), 0);
  assert.equal(perigo(8, 20), 0);
  assert.ok(perigo(4, 20) > 0 && perigo(4, 20) < 1);
  assert.equal(perigo(0, 20), 1);
  assert.equal(perigo(5, 0), 0);
  assert.equal(filtro(0), "");
  assert.match(filtro(1), /saturate\(0\.65\) contrast\(1\.14\)/);
  assert.equal(filtro(0.501), filtro(0.5));
});

test("trauma — vazamento pesa mais que uma explosão comum", () => {
  const t = carregarJogo().avaliar("defesaFxTraumaDe");

  assert.ok(t("vazamento", 3) > t("chefe", 0));
  assert.ok(t("grande", 0) > t("comum", 0));
  assert.ok(t("vazamento", 99) <= 1);
});

test("explosão — dados finitos; chefe/grandes soltam mais que um robô comum", () => {
  const f = carregarJogo().avaliar("defesaFxExplosao");
  const p = f(false, sorteio(5));
  const g = f(true, sorteio(5));

  assert.ok(g.brasas.length > p.brasas.length && g.marca.raio > 0.8 * p.marca.raio);

  for (const b of [...p.brasas, ...g.brasas]) for (const k of ["vx", "vy", "vz", "vida"]) assert.ok(Number.isFinite(b[k]));
});

test("avançar partículas — só ficam as vivas e z nunca fica negativo", () => {
  const f = carregarJogo().avaliar("defesaFxAvancar");
  let lista = [{ x: 1, y: 1, z: 0.2, vx: 1, vy: 0, vz: 2, vida: 0.5 }, { x: 2, y: 2, z: 0, vx: 0, vy: 0, vz: 0, vida: 0.01 }];

  lista = f(lista, 0.05, 5);
  assert.equal(lista.length, 1);

  for (let i = 0; i < 20; i++) lista = f(lista, 0.05, 5);

  assert.equal(lista.length, 0);
});

test("a defesa chama os efeitos nos pontos certos", () => {
  const src = lerPasta("js/defesa/jogo") + require("node:fs").readFileSync("js/defesa/vista.js", "utf8");

  for (const g of ["defesaFxRoboExplodiu(", "defesaFxVazamento(", "defesaFxSolo(ctx)", "defesaFxAlto(ctx)"]) assert.ok(src.includes(g), g);

  assert.ok((src.match(/defesaFxLimpar\(\)/g) || []).length >= 2, "partida nova e fechar");
});
