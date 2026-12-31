// Versão 4.59.0 — efeitos visuais de realismo do labirinto (js/labirinto/efeitos/): poeira, câmera, luz e acabamento.
const test = require("node:test");
const assert = require("node:assert/strict");
const { carregarJogo } = require("./helpers/carregar-jogo");

// sorteio repetível para os testes
function sorteio(semente) {
  let s = semente;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

test("efeitos do labirinto — os arquivos estão no index.html, antes do desenho do jogo", () => {
  const j = carregarJogo();
  const desenho = j.scripts.indexOf("js/labirinto/jogo/desenho.js");

  for (const n of ["poeira", "camera", "luz", "acabamento", "geral"]) {
    const i = j.scripts.indexOf(`js/labirinto/efeitos/${n}.js`);
    assert.ok(i > 0 && i < desenho, `${n}.js carrega antes de jogo/desenho.js`);
  }
});

test("poeira — a quantidade é respeitada e todas as partículas ficam dentro da tela depois de muitos passos", () => {
  const j = carregarJogo();
  const lista = [];
  const sorte = sorteio(7);

  j.avaliar("labPoeiraPreparar")(lista, 46, sorte);
  assert.equal(lista.length, 46);

  for (let q = 0; q < 600; q++) j.avaliar("labPoeiraPasso")(lista, 0.016, 0.02 * Math.sin(q / 30), 0.8, sorte);

  assert.equal(lista.length, 46);
  for (const p of lista) {
    assert.ok(p.x >= -0.05 && p.x <= 1.05 && p.y >= -0.05 && p.y <= 1.05, "partícula dentro da tela");
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
  }

  j.avaliar("labPoeiraPreparar")(lista, 10, sorte);
  assert.equal(lista.length, 10, "qualidade baixa reduz a quantidade");
});

test("poeira — só é iluminada dentro do cone da lanterna", () => {
  const j = carregarJogo();
  const luz = j.avaliar("labPoeiraLuz");

  assert.ok(luz(0.5, 0.56, 1.9) > 0.95, "no centro do cone é máxima");
  assert.equal(luz(0.02, 0.98, 1.9), 0, "no canto da tela não há luz");
  assert.ok(luz(0.5, 0.56, 1.9) > luz(0.65, 0.56, 1.9), "diminui para as bordas");
});

test("câmera — parado só respira; correndo balança mais; susto treme muito; reduzir movimento diminui tudo", () => {
  const j = carregarJogo();
  const pose = j.avaliar("labCameraPose");
  const base = { tempo: 1.3, velocidade: 0, balanco: 0, correndo: false, giro: 0, perigo: 0, susto: false, reduzir: false };
  const centro = () => 0.5;   // sem aleatório
  const mag = (p) => Math.hypot(p.x, p.y) + Math.abs(p.roll);

  const parado = pose(base, centro);
  const correndo = pose({ ...base, velocidade: 1, balanco: 0.9, correndo: true }, centro);
  const susto = pose({ ...base, susto: true }, sorteio(3));
  const sustoSuave = pose({ ...base, susto: true, reduzir: true }, sorteio(3));

  assert.ok(Math.abs(parado.y) < 1.5 && Math.abs(parado.roll) < 0.2, "parado: só respiração");
  assert.ok(mag(correndo) > mag(parado) * 2, "correndo balança mais");
  assert.ok(mag(susto) > mag(parado), "susto treme");
  assert.ok(mag(sustoSuave) < mag(susto) * 0.3, "reduzir movimento corta o tremor");
  assert.ok(parado.escala > 1, "zoom leve para esconder as bordas");
});

test("câmera — virar rápido inclina para o lado contrário, nos dois sentidos", () => {
  const j = carregarJogo();
  const pose = j.avaliar("labCameraPose");
  const base = { tempo: 0, velocidade: 0, balanco: 0, correndo: false, perigo: 0, susto: false, reduzir: false };
  const e = pose({ ...base, giro: 3 }, () => 0.5);
  const d = pose({ ...base, giro: -3 }, () => 0.5);

  assert.ok(e.roll * d.roll < 0, "sentidos opostos inclinam para lados opostos");
});

test("acabamento — o filtro de cor só aparece com perigo e fica entre limites seguros", () => {
  const j = carregarJogo();
  const filtro = j.avaliar("labFiltroDaImagem");

  assert.equal(filtro(0), "");
  assert.match(filtro(1), /^saturate\(0\.6\d?\) contrast\(1\.18\)$/);
  assert.equal(filtro(5), filtro(1), "limita em 1");
  assert.equal(filtro(-3), "");
});
