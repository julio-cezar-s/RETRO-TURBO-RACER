// Versão 4.6.0 e 4.7.0 — estilos de carroceria de cada carro (js/carros/estilos/) e o efeito da mancha de óleo.
const test = require("node:test");
const assert = require("node:assert/strict");
const { lerPasta } = require("./helpers/ler-pasta");
const { carregarJogo } = require("./helpers/carregar-jogo");
const fs = require("node:fs");
const path = require("node:path");

const ESTILOS = ["esportivo", "classico", "cunha", "muscular", "hiper", "furtivo"];

test("estilos — cada carro do catálogo tem um estilo diferente e conhecido", () => {
  const j = carregarJogo();
  const carros = j.avaliar("CARROS_JOGADOR.map(c => c.estilo)");

  assert.deepEqual(Array.from(carros), ESTILOS);
});

test("estilos — só o Rubro usa o desenho original; os outros têm desenhar, luzes e escapes", () => {
  const j = carregarJogo();

  assert.equal(j.avaliar('estiloDoCarro(CARROS_JOGADOR[0])'), null);

  ESTILOS.slice(1).forEach((nome) => {
    const e = j.avaliar(`(() => { const s = ESTILOS_DE_CARRO["${nome}"]; return { f: typeof s.desenhar, l: s.luzes.length, e: s.escapes.length, y: s.luzY }; })()`);
    assert.equal(e.f, "function", nome);
    assert.ok(e.l >= 2, nome);
    assert.ok(e.e >= 2, nome);
    assert.ok(e.y > 0 && e.y < 1, nome);
  });
});

test("estilos — todos os carros desenham sem erro, com turbo, pintura, rodas e neon", () => {
  const j = carregarJogo();

  j.avaliar(`CARROS_JOGADOR.forEach((car) => {
    [false, true].forEach((turbo) => {
      const c = carroComAparencia(car, { pintura: 1, roda: 1, neon: 1 });
      desenharCarroCompleto(document.createElement("canvas").getContext("2d"), 10, 20, 100, 95.5, c, turbo);
    });
  })`);
});

test("estilos — as aparências da Oficina continuam valendo em todos os estilos", () => {
  const j = carregarJogo();
  const ok = j.avaliar(`CARROS_JOGADOR.every((car) => carroComAparencia(car).estilo === car.estilo)`);

  assert.equal(ok, true);
});

test("estilos — a hitbox continua em 84% da largura, em qualquer carro", () => {
  const j = carregarJogo();

  assert.equal(j.v.HITBOX_WIDTH_FACTOR, 0.84);
});

test("estilos — os escapes do turbo ficam dentro da caixa do carro, para cada estilo", () => {
  const j = carregarJogo();

  Object.entries(JSON.parse(JSON.stringify(j.avaliar("ESTILOS_DE_CARRO")))).forEach(([nome, s]) => {
    s.escapes.forEach(([fx, fy]) => {
      assert.ok(fx > 0 && fx < 1 && fy > 0.5 && fy < 1, nome);
    });
    s.luzes.forEach((fx) => assert.ok(fx > 0 && fx < 1, nome));
  });
});

// ============================================================
// Óleo (4.7.0): fica de lado, e duas manchas seguidas fazem o carro rodar
// ============================================================

test("óleo — a primeira mancha deixa o carro de lado (guinada) e não o faz rodar", () => {
  const j = carregarJogo();

  j.f.iniciarDerrapagem();
  assert.equal(j.v.player.rodando, false);

  let maior = 0;
  for (let q = 0; q < 70; q++) {
    j.f.atualizarDerrapagem(1);
    maior = Math.max(maior, Math.abs(j.v.player.guinada));
  }

  assert.ok(maior > 0.3, `ficou de lado (${maior})`);
  assert.ok(maior < Math.PI / 2, "mas não roda");
  assert.equal(j.v.player.guinada, 0, "endireita no fim");
});

test("óleo — duas manchas seguidas: o carro roda uma volta inteira, perde velocidade e volta ao normal", () => {
  const j = carregarJogo();
  j.v.gameState.baseSpeed = 10;

  j.f.iniciarDerrapagem();
  for (let q = 0; q < 20; q++) j.f.atualizarDerrapagem(1);
  j.f.iniciarDerrapagem();

  assert.equal(j.v.player.rodando, true);
  assert.ok(j.v.gameState.baseSpeed < 10, "perdeu velocidade");

  let maior = 0;
  let menorControle = 1;
  for (let q = 0; q < 200; q++) {
    const c = j.f.atualizarDerrapagem(1);
    menorControle = Math.min(menorControle, c);
    maior = Math.max(maior, Math.abs(j.v.player.guinada));
  }

  assert.ok(maior > Math.PI * 1.9, `deu a volta (${maior})`);
  assert.ok(menorControle < 0.2, "quase sem controle");
  assert.equal(j.v.player.rodando, false);
  assert.equal(j.v.player.guinada, 0);
});

test("óleo — se a segunda mancha vem muito depois, é só outra derrapagem (não roda)", () => {
  const j = carregarJogo();

  j.f.iniciarDerrapagem();
  for (let q = 0; q < 400; q++) j.f.atualizarDerrapagem(1);
  j.f.iniciarDerrapagem();

  assert.equal(j.v.player.rodando, false);
});

test("óleo — reiniciar a partida limpa a guinada e o giro", () => {
  const j = carregarJogo();

  j.f.iniciarDerrapagem();
  j.f.iniciarDerrapagem();
  j.f.atualizarDerrapagem(1);
  j.f.resetGame();

  assert.equal(j.v.player.rodando, false);
  assert.equal(j.v.player.guinada, 0);
  assert.equal(j.v.player.oleoRecente, 0);
});
