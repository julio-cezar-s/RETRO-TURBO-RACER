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

// ============================================================
// Pista (4.8.0): começa com 3 faixas e vira 5 depois de uma certa distância
// ============================================================

function andar(j, quadros) {
  for (let q = 0; q < quadros; q++) j.f.atualizarLarguraDaPista(1);
}

test("pista — começa com 3 faixas e nada muda antes da distância", () => {
  const j = carregarJogo();

  j.v.gameState.worldDistance = j.avaliar("FAIXAS.distancia") - 1;
  andar(j, 500);

  assert.equal(j.avaliar("LANE_COUNT"), 3);
  assert.equal(j.avaliar("ROAD.half"), 1.5);
  assert.equal(j.avaliar("CAMERA_SCALE"), j.avaliar("CAMERA_SCALE_BASE"));
});

test("pista — passada a distância, alarga aos poucos até 5 faixas (e só então LANE_COUNT vira 5)", () => {
  const j = carregarJogo();

  j.v.gameState.worldDistance = j.avaliar("FAIXAS.distancia") + 1;
  andar(j, 40);

  const meio = j.avaliar("ROAD.half");
  assert.ok(meio > 1.5 && meio < 2.5, `alargando (${meio})`);
  assert.equal(j.avaliar("LANE_COUNT"), 3, "ainda 3 faixas de verdade durante a transição");
  assert.ok(j.avaliar("CAMERA_SCALE") < j.avaliar("CAMERA_SCALE_BASE"), "câmera se afastando");

  andar(j, 400);

  assert.equal(j.avaliar("LANE_COUNT"), 5);
  assert.equal(j.avaliar("ROAD.half"), 2.5);
  assert.equal(j.avaliar("ROAD.extra"), 1);
  assert.deepEqual(Array.from(j.avaliar("ROAD.linhas")), [-1.5, -0.5, 0.5, 1.5]);
  assert.ok(Math.abs(j.avaliar("CAMERA_SCALE") - 175 * j.avaliar("FAIXAS.zoom")) < 1e-9);
});

test("pista — com 5 faixas, as posições das faixas e o limite do jogador usam a pista nova", () => {
  const j = carregarJogo();

  j.v.gameState.worldDistance = j.avaliar("FAIXAS.distancia") + 1;
  andar(j, 400);

  assert.equal(j.f.xDaFaixa(0), -2);
  assert.equal(j.f.xDaFaixa(4), 2);

  j.v.player.worldX = 2.4;
  assert.equal(j.f.faixaDoJogador(), 4);

  const faixas = new Set();
  for (let q = 0; q < 300; q++) faixas.add(j.avaliar("faixaAleatoria()"));
  assert.deepEqual([...faixas].sort(), [0, 1, 2, 3, 4]);
});

test("pista — nova partida volta para 3 faixas", () => {
  const j = carregarJogo();

  j.v.gameState.worldDistance = j.avaliar("FAIXAS.distancia") + 1;
  andar(j, 400);
  j.f.resetGame();

  assert.equal(j.avaliar("LANE_COUNT"), 3);
  assert.equal(j.avaliar("ROAD.half"), 1.5);
  assert.equal(j.avaliar("ROAD.extra"), 0);
  assert.equal(j.avaliar("CAMERA_SCALE"), j.avaliar("CAMERA_SCALE_BASE"));
  assert.equal(j.v.gameState.avisoPista, 0);
});

test("pista — a hitbox continua 84% e uma partida longa com robô chega às 5 faixas sem erro", () => {
  const j = carregarJogo();
  assert.equal(j.v.HITBOX_WIDTH_FACTOR, 0.84);

  j.f.resetGame();
  j.v.powerUps.invulneravel = 1e9;
  j.v.gameState.baseSpeed = 9;

  for (let q = 0; q < 6000 && j.avaliar("LANE_COUNT") < 5; q++) j.f.simular(1, 1000 + q * 16);

  assert.equal(j.avaliar("LANE_COUNT"), 5);
  assert.ok(j.v.gameState.avisoPista >= 0);

  // Com 5 faixas ainda dá para desenhar a cena inteira
  j.f.renderizar();
});
