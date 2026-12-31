// Versão 4.64.0 — efeitos visuais de realismo da Corrida (js/game/efeitos/): contas puras e ligações.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { carregarJogo } = require("./helpers/carregar-jogo");

function sorteio(semente) {
  let s = semente;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

test("efeitos da corrida — arquivos no index.html, depois do estado e antes do loop", () => {
  const j = carregarJogo();
  const loop = j.scripts.indexOf("js/game/loop.js");

  for (const n of ["calculo", "particulas", "acabamento", "geral"]) {
    const i = j.scripts.indexOf(`js/game/efeitos/${n}.js`);
    assert.ok(i > j.scripts.indexOf("js/game/state.js") && i < loop, `${n}.js`);
  }
});

test("câmera — zoom sempre cobre as bordas, cresce com velocidade e turbo, inclina para o lado", () => {
  const f = carregarJogo().avaliar("corridaFxCamera");
  const parado = f(0, 0, 0, 1);
  const rapido = f(1, 0, 0, 1);
  const turbo = f(1, 1, 0, 1);

  assert.ok(parado.zoom > 1, "esconde as bordas mesmo parado");
  assert.ok(rapido.zoom > parado.zoom && turbo.zoom > rapido.zoom);
  assert.ok(f(0.5, 0, 1, 1).rot > 0 && f(0.5, 0, -1, 1).rot < 0);
  assert.ok(f(0, 0, 0, 5).dx === 0 && f(0, 0, 0, 5).dy === 0, "sem velocidade não trepida");
  assert.ok(f(NaN, NaN, NaN, 1).zoom > 1 && Number.isFinite(f(NaN, NaN, NaN, 1).rot));

  // margem de segurança: a inclinação e a trepidação máximas cabem no zoom (tela 640x360)
  let pior = 0;

  for (let t = 0; t < 5; t += 0.01) {
    const c = f(1, 1, 1, t);
    pior = Math.max(pior, Math.abs(c.rot) * 320 + Math.abs(c.dy));
    assert.ok(Math.abs(c.dx) <= 1 && Math.abs(c.dy) <= 1);
  }

  assert.ok(pior < 360 * (parado.zoom - 1) / 2, "bordas escondidas no pior caso");
});

test("poeira — nasce só com velocidade, acumula frações e respeita reduzir movimento", () => {
  const j = carregarJogo();
  const no = j.avaliar("corridaFxPoeiraNoIntervalo");
  const q = j.avaliar("corridaFxQuantidade");

  assert.equal(no(0, 1, 0).n, 0);
  assert.ok(no(1, 1, 0).n >= 20);

  let sobra = 0;
  let total = 0;

  for (let i = 0; i < 60; i++) {
    const r = no(0.5, 1 / 60, sobra);
    total += r.n;
    sobra = r.sobra;
  }

  assert.ok(Math.abs(total - 6.5) <= 1, "frações não se perdem");
  assert.equal(q(8, true), 2);
  assert.equal(q(8, false), 8);
});

test("nuvem de poeira — sai do pneu para o lado certo, com dados finitos", () => {
  const f = carregarJogo().avaliar("corridaFxNuvem");

  for (const lado of [-1, 1]) {
    const n = f(lado, 0, 0.8, sorteio(7));
    assert.ok(n.dx * lado > 0 && n.vx * lado > 0 && n.vida > 0 && n.tamanho > 0 && n.vy > 0);
  }
});

test("lente do sol — três fantasmas na linha sol→centro e visibilidade nas bordas", () => {
  const j = carregarJogo();
  const fan = j.avaliar("corridaFxFantasmas")({ x: 500, y: 100 }, { x: 320, y: 180 }, 360);
  const vis = j.avaliar("corridaFxVisibilidadeDoSol");

  assert.equal(fan.length, 3);
  for (const f of fan) assert.ok(f.raio > 0 && f.alfa > 0 && Number.isFinite(f.x));
  assert.equal(vis({ x: 320, y: 100 }, 640, 360), 1);
  assert.equal(vis({ x: -50, y: 100 }, 640, 360), 0);
  assert.equal(vis({ x: 320, y: -200 }, 640, 360), 0);
});

test("graduação — quente normalmente, fria no turbo", () => {
  const g = carregarJogo().avaliar("corridaFxGradacao");

  assert.ok(g(0).quente > 0 && g(0).frio === 0);
  assert.ok(g(1).frio > 0 && g(1).quente === 0);
});

test("o loop chama os efeitos nos pontos certos", () => {
  const loop = fs.readFileSync("js/game/loop.js", "utf8");
  const reset = fs.readFileSync("js/game/reset.js", "utf8");

  assert.equal((loop.match(/corridaFxPasso\(dt\)/g) || []).length, 2, "simular e atualizarBatida");
  assert.ok(loop.includes("corridaFxCameraAplicar()") && loop.includes("corridaFxFinal()"));
  assert.ok(reset.includes("corridaFxLimpar()"));
  assert.ok(loop.indexOf("corridaFxFinal()") < loop.indexOf("desenharHudNoCanvas()"), "efeito antes do HUD");
  assert.ok(loop.indexOf("corridaFxCameraAplicar()") < loop.indexOf("drawTrack()"), "câmera antes do mundo");
});
