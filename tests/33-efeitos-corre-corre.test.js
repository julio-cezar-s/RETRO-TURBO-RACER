// Versão 4.63.0 — efeitos visuais de realismo do Corre-Corre (js/rua/efeitos/): contas puras e ligações.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { carregarJogo } = require("./helpers/carregar-jogo");

function sorteio(semente) {
  let s = semente;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

test("efeitos do corre-corre — os arquivos estão no index.html, antes do motor", () => {
  const j = carregarJogo();
  const motor = j.scripts.indexOf("js/rua/motor.js");

  for (const n of ["calculo", "particulas", "acabamento", "geral"]) {
    const i = j.scripts.indexOf(`js/rua/efeitos/${n}.js`);
    assert.ok(i > 0 && i < motor + 10, `${n}.js está na lista`);
  }

  assert.ok(j.scripts.indexOf("js/rua/efeitos/geral.js") < j.scripts.indexOf("js/rua/desenho/quadro.js"));
});

test("quantidade, suavização e cor da poeira", () => {
  const j = carregarJogo();
  const q = j.avaliar("ruaFxQuantidade");
  const s = j.avaliar("ruaFxSuavizar");
  const cor = j.avaliar("ruaFxCorDaPoeira");

  assert.equal(q(10, 65, 70, false), 5);
  assert.equal(q(16, 0, 70, true), 4);
  assert.equal(s(0, 10, 0, 8), 0);
  assert.ok(s(0, 10, 0.05, 8) > 0 && s(0, 10, 0.05, 8) < 10);
  assert.equal(s(0, 10, 10, 8), 10);
  assert.notEqual(cor(0, 0), cor(1, 0));
  assert.notEqual(cor(0, 1), cor(1, 0));
});

test("câmera — zoom cresce com a velocidade, inclina para o lado e afunda no pouso", () => {
  const f = carregarJogo().avaliar("ruaFxCamera");
  const lento = f(15, 15, 36, 0, 0);
  const rapido = f(36, 15, 36, 0, 0);

  assert.equal(lento.zoom, 1);
  assert.ok(rapido.zoom > 1 && rapido.zoom < 1.1);
  assert.ok(f(20, 15, 36, 1, 0).rot > 0 && f(20, 15, 36, -1, 0).rot < 0);
  assert.ok(Math.abs(f(20, 15, 36, 9, 0).rot) <= 0.03, "inclinação limitada");
  assert.ok(f(20, 15, 36, 0, 1).dy > 0 && f(20, 15, 36, 0, 0).dy === 0);
  assert.ok(Number.isFinite(f(NaN, 15, 15, NaN, NaN).zoom));
});

test("poeira e faíscas — dados finitos, no tamanho pedido", () => {
  const j = carregarJogo();
  const poeira = j.avaliar("ruaFxPoeira")(8, 1.2, sorteio(2));
  const faiscas = j.avaliar("ruaFxFaiscas")(7, sorteio(3));

  assert.equal(poeira.length, 8);
  assert.equal(faiscas.length, 7);

  for (const p of [...poeira, ...faiscas]) for (const k of ["vx", "vy", "vida", "tam"]) assert.ok(Number.isFinite(p[k]) && (k === "vx" || k === "vy" || p[k] > 0), k);
});

test("sol e graduação — só de dia e céu limpo; frio à noite e na chuva", () => {
  const j = carregarJogo();
  const sol = j.avaliar("ruaFxForcaDoSol");
  const grad = j.avaliar("ruaFxGradacao");

  assert.ok(sol(1, 0, 0, 0) > 0.9);
  assert.equal(sol(1, 1, 0, 0), 0);
  assert.ok(sol(1, 0, 1, 0) < 0.2);
  assert.ok(grad(0, 0, 0).quente > 0 && grad(0, 0, 0).frio === 0);
  assert.ok(grad(1, 0, 0).frio > 0 && grad(1, 0, 0).quente === 0);
  assert.ok(grad(0, 1, 0).frio > 0);
});

test("avançar partículas — só ficam as vivas e y nunca fica negativo", () => {
  const f = carregarJogo().avaliar("ruaFxAvancar");
  let lista = [{ x: 0, y: 0.1, vx: 1, vy: -3, vida: 0.4 }, { x: 0, y: 0, vx: 0, vy: 0, vida: 0.01 }];

  lista = f(lista, 0.05, 2, 1);
  assert.equal(lista.length, 1);
  assert.ok(lista[0].y >= 0);

  for (let i = 0; i < 20; i++) lista = f(lista, 0.05, 2, 1);

  assert.equal(lista.length, 0);
});

test("o Corre-Corre chama os efeitos nos pontos certos", () => {
  const quadro = fs.readFileSync("js/rua/desenho/quadro.js", "utf8");
  const jogo = fs.readFileSync("js/rua/jogo.js", "utf8");

  for (const g of ["ruaFxCameraAplicar(", "ruaFxCena(", "ruaFxFinal("]) assert.ok(quadro.includes(g), g);

  assert.ok(jogo.includes("ruaFxEvento(evento)"));
  assert.ok((jogo.match(/ruaFxLimpar\(\)/g) || []).length >= 3, "começar, abrir e fechar");
  assert.ok(quadro.indexOf("ruaFxFinal(") < quadro.indexOf("ruaDesenharHud(ctx, e);"), "efeito final antes do HUD");
});
