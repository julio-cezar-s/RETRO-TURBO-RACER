// Versão 4.60.0 — efeitos visuais de realismo do tiro (js/tiro/efeitos/): partículas, câmera, luz e acabamento.
const test = require("node:test");
const assert = require("node:assert/strict");
const { carregarJogo } = require("./helpers/carregar-jogo");

function sorteio(semente) {
  let s = semente;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

test("efeitos do tiro — os arquivos estão no index.html, antes do jogo do tiro", () => {
  const j = carregarJogo();
  const estado = j.scripts.indexOf("js/tiro/jogo/estado.js");

  for (const n of ["particulas", "camera", "luz", "acabamento", "geral"]) {
    const i = j.scripts.indexOf(`js/tiro/efeitos/${n}.js`);
    assert.ok(i > 0 && i < estado, `${n}.js carrega antes de jogo/estado.js`);
  }
});

test("poeira do tiro — a quantidade é respeitada e tudo fica dentro da tela", () => {
  const j = carregarJogo();
  const lista = [];
  const sorte = sorteio(11);

  j.avaliar("tiroPoeiraPreparar")(lista, 36, sorte);
  for (let q = 0; q < 500; q++) j.avaliar("tiroPoeiraPasso")(lista, 0.016, 0.03 * Math.sin(q / 20), 0.9, sorte);

  assert.equal(lista.length, 36);
  for (const p of lista) assert.ok(p.x >= -0.05 && p.x <= 1.05 && p.y >= -0.05 && p.y <= 1.05 && Number.isFinite(p.x));

  j.avaliar("tiroPoeiraPreparar")(lista, 12, sorte);
  assert.equal(lista.length, 12);
});

test("disparo — cria fumaça, fagulhas e cartucho (plasma não solta cartucho) e tudo acaba sozinho", () => {
  const j = carregarJogo();
  const fx = { fumaca: [], fagulhas: [], cartuchos: [] };

  j.avaliar("tiroFxDisparo")(fx, 800, 400, 1, "pistola", sorteio(5));
  assert.ok(fx.fumaca.length >= 1 && fx.fagulhas.length >= 4 && fx.cartuchos.length === 1);

  const plasma = { fumaca: [], fagulhas: [], cartuchos: [] };

  j.avaliar("tiroFxDisparo")(plasma, 800, 400, 1, "plasma", sorteio(5));
  assert.equal(plasma.cartuchos.length, 0);

  for (let q = 0; q < 200; q++) j.avaliar("tiroFxPasso")(fx, 0.016);
  assert.equal(fx.fumaca.length + fx.fagulhas.length + fx.cartuchos.length, 0, "tudo some depois de uns 3 segundos");
});

test("cartucho — cai e quica uma vez no chão, sem passar dele", () => {
  const j = carregarJogo();
  const fx = { fumaca: [], fagulhas: [], cartuchos: [] };

  j.avaliar("tiroFxDisparo")(fx, 800, 400, 1, "pistola", sorteio(9));

  const c = fx.cartuchos[0];
  let quicou = false;

  for (let q = 0; q < 60; q++) {
    j.avaliar("tiroFxPasso")(fx, 0.016);
    quicou = quicou || c.quicou;
    assert.ok(c.y <= c.chao + 0.001, "nunca fica abaixo do chão");
  }

  assert.ok(quicou);
});

test("câmera do tiro — coice empurra a imagem para baixo; dano treme; vida baixa balança; reduzir movimento corta", () => {
  const j = carregarJogo();
  const pose = j.avaliar("tiroCameraPose");
  const base = { tempo: 2, recuo: 0, passo: 0, andando: 0, giro: 0, dano: 0, vida: 100, reduzir: false };
  const meio = () => 0.5;

  assert.ok(pose({ ...base, recuo: 1 }, meio).y > pose(base, meio).y + 3, "coice");

  const tremor = pose({ ...base, dano: 1 }, sorteio(2));

  assert.ok(Math.hypot(tremor.x, tremor.y) > 0.3, "dano treme");
  assert.ok(Math.abs(pose({ ...base, vida: 5, tempo: 1.2 }, meio).roll) > 0.2, "tontura com vida baixa");

  const forte = pose({ ...base, recuo: 1.4, dano: 1 }, sorteio(4));
  const fraco = pose({ ...base, recuo: 1.4, dano: 1, reduzir: true }, sorteio(4));

  assert.ok(Math.hypot(fraco.x, fraco.y) < Math.hypot(forte.x, forte.y) * 0.3);
});

test("filtro de cor do tiro — só aparece com vida baixa ou dano, e fica em limites seguros", () => {
  const j = carregarJogo();
  const filtro = j.avaliar("tiroFiltroDaImagem");

  assert.equal(filtro(100, 0), "");
  assert.equal(filtro(60, 0), "");
  assert.match(filtro(10, 0), /^saturate\(0\.\d+\) contrast\(1\.\d+\)$/);
  assert.match(filtro(100, 1), /saturate\(1\.3\d\)/);
  assert.equal(filtro(0, 0), "", "morto não filtra");
});
