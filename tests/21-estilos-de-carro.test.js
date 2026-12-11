// Versão 4.6.0 — cada carro tem o seu estilo de carroceria (js/carros/estilos.js).
const test = require("node:test");
const assert = require("node:assert/strict");
const { carregarJogo } = require("./helpers/carregar-jogo");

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
