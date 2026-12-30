// Versão 4.10.0 — celular em pé e deitado: vista, câmera e HUD.
const test = require("node:test");
const assert = require("node:assert/strict");
const { lerPasta } = require("./helpers/ler-pasta");
const { carregarJogo } = require("./helpers/carregar-jogo");
const fs = require("node:fs");
const path = require("node:path");

function andar(j, quadros) {
  for (let q = 0; q < quadros; q++) j.f.atualizarLarguraDaPista(1);
}

const etapa = (j, n) => j.avaliar(`FAIXAS.etapas[${n}].distancia`);

// ============================================================
// Em pé e deitado (4.10.0)
// ============================================================

test("em pé — celular na vertical usa vista estreita, sem aviso de girar, e o canvas ocupa a tela", () => {
  const j = carregarJogo({ janela: { largura: 390, altura: 844, dpr: 2, toque: true } });
  const l = j.v.tela.layout;

  assert.equal(j.avaliar("VISTA.retrato"), true);
  assert.ok(j.avaliar("VISTA.largura") < 200, `vista ${j.avaliar("VISTA.largura")}`);
  assert.equal(l.mundo.w, 390, "largura inteira");
  assert.ok(l.mundo.h > 790, `altura ${l.mundo.h}`);
  assert.equal(j.elementos["girar-aparelho"].classList.contains("hidden"), true);
  assert.ok(j.avaliar("CAMERA_SCALE") < 175 * 0.4, "câmera afastada para a pista caber");
});

test("em pé — tablet na vertical e celular comprido: vista entre 0,43 e 1 da altura", () => {
  const tablet = carregarJogo({ janela: { largura: 768, altura: 1024, dpr: 2, toque: true } });
  const comprido = carregarJogo({ janela: { largura: 360, altura: 1000, dpr: 3, toque: true } });

  const m = tablet.v.tela.layout.mundo;

  assert.ok(Math.abs(tablet.avaliar("VISTA.largura") - 360 * (m.w / m.h)) < 1e-6);
  assert.ok(tablet.avaliar("VISTA.largura") > 250 && tablet.avaliar("VISTA.largura") < 360);
  assert.ok(Math.abs(comprido.avaliar("VISTA.largura") - 360 * 0.43) < 0.5, "vista mais estreita possível");
  assert.ok(comprido.v.tela.layout.mundo.h < 1000 - 40, "mais comprido que 9:21: sobra só em cima/embaixo");
});

test("deitado continua igual: vista de 640 e câmera normal em 16:9", () => {
  const j = carregarJogo({ janela: { largura: 844, altura: 390, dpr: 3, toque: true } });

  assert.equal(j.avaliar("VISTA.retrato"), false);
  assert.ok(j.avaliar("VISTA.largura") >= 576);
  assert.equal(j.avaliar("CAMERA_SCALE"), 175);
});

test("em pé — a pista não passa de 5 faixas (7 não cabe) e girar o aparelho muda a câmera", () => {
  const j = carregarJogo({ janela: { largura: 390, altura: 844, dpr: 2, toque: true } });

  j.v.gameState.worldDistance = j.avaliar("FAIXAS.etapas[1].distancia") + 1;
  andar(j, 2000);
  assert.equal(j.avaliar("LANE_COUNT"), 5);

  j.contexto.innerWidth = 844;
  j.contexto.innerHeight = 390;
  j.f.atualizarLayout();
  assert.equal(j.avaliar("VISTA.retrato"), false);
  assert.ok(j.avaliar("CAMERA_SCALE") > 175 * 0.7, "deitado a câmera volta a aproximar");

  andar(j, 2000);
  assert.equal(j.avaliar("LANE_COUNT"), 7, "deitado libera as 7 faixas");
});

test("em pé — HUD do canvas fica dentro da vista e desenha sem erro", () => {
  const j = carregarJogo({ janela: { largura: 390, altura: 844, dpr: 2, toque: true } });

  j.f.resetGame();
  j.f.iniciarPartida();
  for (let q = 0; q < 30; q++) j.f.simular(1, 1000 + q * 16);
  j.f.renderizar();

  assert.equal(j.avaliar("falhasDoJogo.length"), 0);
});

test("a velocidade lateral do jogador não depende da câmera nem do formato da tela", () => {
  const andarEsq = (janela) => {
    const j = carregarJogo({ janela });
    j.novaPartida();
    j.v.input.left = true;
    for (let q = 0; q < 60; q++) j.f.simular(1, 1000 + q * 16);
    return j.v.player.worldX;
  };

  assert.equal(andarEsq({ largura: 844, altura: 390, dpr: 2, toque: true }), andarEsq({ largura: 390, altura: 844, dpr: 2, toque: true }));
});

test("em pé — o mundo sobe na tela (carro mais alto) e a pista preenche a largura; deitado não sobe", () => {
  const pe = carregarJogo({ janela: { largura: 390, altura: 844, dpr: 2, toque: true } });
  const deitado = carregarJogo({ janela: { largura: 844, altura: 390, dpr: 3, toque: true } });

  assert.equal(pe.avaliar("VISTA.subida"), 100);
  assert.equal(deitado.avaliar("VISTA.subida"), 0);

  // A pista (3 faixas) cobre a largura da vista na profundidade do jogador
  const s = pe.avaliar("projScale(PLAYER_Z)");
  const larguraDaPista = 2 * 1.5 * pe.avaliar("CAMERA_SCALE") * s;
  assert.ok(Math.abs(larguraDaPista / pe.avaliar("VISTA.largura") - 1.04) < 0.01, `${larguraDaPista}`);

  pe.f.iniciarPartida();
  for (let q = 0; q < 20; q++) pe.f.simular(1, 1000 + q * 16);
  pe.f.renderizar();
  assert.equal(pe.avaliar("falhasDoJogo.length"), 0);
});
