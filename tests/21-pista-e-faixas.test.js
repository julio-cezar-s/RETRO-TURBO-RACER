// Versões 4.8.0 e 4.9.0 — pista com 3, 5 e depois 7 faixas conforme a distância.
const test = require("node:test");
const assert = require("node:assert/strict");
const { lerPasta } = require("./helpers/ler-pasta");
const { carregarJogo } = require("./helpers/carregar-jogo");
const fs = require("node:fs");
const path = require("node:path");

// ============================================================
// Pista (4.8.0 e 4.9.0): 3 faixas no começo, 5 e depois 7 conforme a distância
// ============================================================

function andar(j, quadros) {
  for (let q = 0; q < quadros; q++) j.f.atualizarLarguraDaPista(1);
}

const etapa = (j, n) => j.avaliar(`FAIXAS.etapas[${n}].distancia`);

test("pista — começa com 3 faixas e nada muda antes da primeira etapa", () => {
  const j = carregarJogo();

  j.v.gameState.worldDistance = etapa(j, 0) - 1;
  andar(j, 500);

  assert.equal(j.avaliar("LANE_COUNT"), 3);
  assert.equal(j.avaliar("ROAD.half"), 1.5);
  assert.equal(j.avaliar("CAMERA_SCALE"), j.avaliar("CAMERA_SCALE_BASE"));
});

test("pista — na primeira etapa alarga aos poucos até 5 faixas (LANE_COUNT só vira 5 no fim)", () => {
  const j = carregarJogo();

  j.v.gameState.worldDistance = etapa(j, 0) + 1;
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
  assert.ok(Math.abs(j.avaliar("CAMERA_SCALE") - 175 * 0.76) < 1e-9);
  assert.equal(j.v.gameState.avisoFaixas, 5);
});

test("pista — mais à frente vira 7 faixas, com mais duas divisórias e a câmera mais afastada", () => {
  const j = carregarJogo();

  j.v.gameState.worldDistance = etapa(j, 0) + 1;
  andar(j, 400);
  assert.equal(j.avaliar("LANE_COUNT"), 5, "fica nas 5 até a segunda etapa");

  j.v.gameState.worldDistance = etapa(j, 1) + 1;
  andar(j, 40);
  assert.equal(j.avaliar("LANE_COUNT"), 5, "durante a transição ainda 5");
  assert.ok(j.avaliar("ROAD.half") > 2.5 && j.avaliar("ROAD.half") < 3.5);

  andar(j, 400);

  assert.equal(j.avaliar("LANE_COUNT"), 7);
  assert.equal(j.avaliar("ROAD.half"), 3.5);
  assert.equal(j.avaliar("ROAD.extra"), 2);
  assert.deepEqual(Array.from(j.avaliar("ROAD.linhas")), [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]);
  assert.ok(Math.abs(j.avaliar("CAMERA_SCALE") - 175 * 0.57) < 1e-9);
  assert.equal(j.v.gameState.avisoFaixas, 7);

  andar(j, 2000);
  assert.equal(j.avaliar("LANE_COUNT"), 7, "7 é o máximo");
});

test("pista — pulando direto para a distância da segunda etapa, passa pelas 5 e chega nas 7", () => {
  const j = carregarJogo();

  j.v.gameState.worldDistance = etapa(j, 1) + 10;
  andar(j, 1000);

  assert.equal(j.avaliar("LANE_COUNT"), 7);
});

test("pista — com 7 faixas, as posições das faixas e as sorteadas usam a pista nova", () => {
  const j = carregarJogo();

  j.v.gameState.worldDistance = etapa(j, 1) + 1;
  andar(j, 1000);

  assert.equal(j.f.xDaFaixa(0), -3);
  assert.equal(j.f.xDaFaixa(6), 3);

  j.v.player.worldX = 3.4;
  assert.equal(j.f.faixaDoJogador(), 6);

  const faixas = new Set();
  for (let q = 0; q < 500; q++) faixas.add(j.avaliar("faixaAleatoria()"));
  assert.deepEqual([...faixas].sort(), [0, 1, 2, 3, 4, 5, 6]);
});

test("pista — nova partida volta para 3 faixas", () => {
  const j = carregarJogo();

  j.v.gameState.worldDistance = etapa(j, 1) + 1;
  andar(j, 1000);
  j.f.resetGame();

  assert.equal(j.avaliar("LANE_COUNT"), 3);
  assert.equal(j.avaliar("ROAD.half"), 1.5);
  assert.equal(j.avaliar("ROAD.extra"), 0);
  assert.equal(j.avaliar("CAMERA_SCALE"), j.avaliar("CAMERA_SCALE_BASE"));
  assert.equal(j.v.gameState.avisoPista, 0);
});

test("pista — a hitbox continua 84% e uma partida longa chega às 7 faixas e desenha sem erro", () => {
  const j = carregarJogo();
  assert.equal(j.v.HITBOX_WIDTH_FACTOR, 0.84);

  j.f.resetGame();
  j.v.powerUps.invulneravel = 1e9;
  j.v.gameState.baseSpeed = 9;

  for (let q = 0; q < 20000 && j.avaliar("LANE_COUNT") < 7; q++) j.f.simular(1, 1000 + q * 16);

  assert.equal(j.avaliar("LANE_COUNT"), 7);
  j.f.renderizar();
});

test("pista — a escada de carros nunca passa de 5 carros nem sai da pista", () => {
  const j = carregarJogo();

  j.v.gameState.worldDistance = etapa(j, 1) + 1;
  andar(j, 1000);

  for (let q = 0; q < 50; q++) {
    const carros = j.avaliar("PADROES.escada.gerar()");

    assert.ok(carros.length <= 5);
    carros.forEach((c) => assert.ok(c.faixa >= 0 && c.faixa <= 6));
  }
});
