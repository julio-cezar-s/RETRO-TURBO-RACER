// Versões 4.17.0 a 4.20.0 — armas, olhar para cima/baixo e inimigos espertos no tiro.
const test = require("node:test");
const assert = require("node:assert/strict");
const { lerPasta } = require("./helpers/ler-pasta");
const { carregarJogo } = require("./helpers/carregar-jogo");
const fs = require("node:fs");
const path = require("node:path");

// ============================================================
// Versão 4.19.0 — olhar para cima e para baixo
// ============================================================

test("tiro — olhar para cima/baixo: limite, centralizar e o tiro acompanha a altura", () => {
  const j = carregarJogo();

  j.disparar(j.elementos.hubTiroBtn, "click", {});
  j.avaliar(`tiroNovaPartida(); tiroJogo.estado = 'jogando'; tiroJogo.pausaDeOnda = 99;
    tiroJogo.x = 1.5; tiroJogo.y = 1.5; tiroJogo.ang = 0;`);

  j.avaliar("tiroEntrada.olharV = 9; tiroAtualizarJogador(tiroJogo, 0.016)");
  assert.equal(j.avaliar("tiroJogo.inclinacao"), j.avaliar("TIRO.jogador.inclinacaoMaxima"));
  j.avaliar("tiroEntrada.olharV = -9; tiroAtualizarJogador(tiroJogo, 0.016)");
  assert.equal(j.avaliar("tiroJogo.inclinacao"), -j.avaliar("TIRO.jogador.inclinacaoMaxima"));
  j.avaliar("tiroEntrada.centralizar = true; tiroAtualizarJogador(tiroJogo, 0.016)");
  assert.equal(j.avaliar("tiroJogo.inclinacao"), 0);

  // inimigo a 4 m: tiro reto acerta; olhando bem para cima, passa por cima; para baixo, bate no chão
  const mira = (incl) => j.avaliar(`tiroJogo.inclinacao = ${incl}; tiroJogo.inimigos = [tiroNovoInimigo("atirador", 5.5, 1.5)]; tiroAcertosNoRaio(tiroJogo).length`);

  assert.equal(mira(0), 1);
  assert.equal(mira(0.4), 0, "por cima");
  assert.equal(mira(-0.5), 0, "o tiro bate no chão antes");
  assert.equal(mira(-0.1), 1, "um pouco para baixo ainda acerta os pés/corpo");
  assert.doesNotThrow(() => { j.avaliar("tiroJogo.inclinacao = 0.3; tiroDesenharQuadro()"); });
});

// ============================================================
// Versão 4.20.0 — inimigos espertos (esquivam e se agacham)
// ============================================================

test("tiro — inimigos reagem a tiros: agacham (ficam mais baixos) ou se jogam para o lado", () => {
  const j = carregarJogo();

  j.disparar(j.elementos.hubTiroBtn, "click", {});
  j.avaliar(`tiroNovaPartida(); tiroJogo.pausaDeOnda = 99; tiroJogo.onda = 10;
    tiroJogo.x = 1.5; tiroJogo.y = 1.5; tiroJogo.ang = 0; tiroJogo.inclinacao = 0;`);

  // Soldado na mira, decide agachar (sorte baixa) e depois do atraso de reação fica agachado
  j.avaliar(`tiroJogo.inimigos = [tiroNovoInimigo("atirador", 5.5, 1.5)];
    tiroReagirAoTiro(tiroJogo.inimigos[0], tiroJogo, () => 0.01);`);
  assert.equal(j.avaliar("tiroJogo.inimigos[0].pretende"), "agacha");

  for (let i = 0; i < 10; i++) j.avaliar("tiroAtualizarInimigo(tiroJogo.inimigos[0], tiroJogo, 0.05)");
  assert.ok(j.avaliar("tiroJogo.inimigos[0].agachado") > 0);

  // Agachado: o tiro reto (na altura dos olhos) ainda acerta; um tiro um pouco mais alto passa por cima,
  // e esse mesmo tiro acertaria o inimigo de pé
  assert.equal(j.avaliar("tiroJogo.inclinacao = 0; tiroAcertosNoRaio(tiroJogo).length"), 1);
  assert.equal(j.avaliar("tiroJogo.inclinacao = 0.05; tiroAcertosNoRaio(tiroJogo).length"), 0, "por cima do agachado");
  j.avaliar("tiroJogo.inimigos[0].agachado = 0");
  assert.equal(j.avaliar("tiroAcertosNoRaio(tiroJogo).length"), 1, "de pé, o mesmo tiro acerta");

  // Esquiva: sai da linha de tiro
  j.avaliar(`tiroJogo.inclinacao = 0; tiroJogo.inimigos = [tiroNovoInimigo("atirador", 5.5, 1.5)];
    tiroReagirAoTiro(tiroJogo.inimigos[0], tiroJogo, () => 0.5);`);
  assert.equal(j.avaliar("tiroJogo.inimigos[0].pretende"), "esquiva");

  const y0 = j.avaliar("tiroJogo.inimigos[0].y");

  for (let i = 0; i < 12; i++) j.avaliar("tiroAtualizarInimigo(tiroJogo.inimigos[0], tiroJogo, 0.05)");
  assert.ok(Math.abs(j.avaliar("tiroJogo.inimigos[0].y") - y0) > 0.5, "andou para o lado");
  assert.equal(j.avaliar("tiroAcertosNoRaio(tiroJogo).length"), 0, "o tiro reto já não acerta");
});

test("tiro — esquiva e agachar: só reage a tiro perto da mira, com cooldown, e o sprite agachado existe", () => {
  const j = carregarJogo();

  j.disparar(j.elementos.hubTiroBtn, "click", {});
  j.avaliar(`tiroNovaPartida(); tiroJogo.onda = 10; tiroJogo.x = 1.5; tiroJogo.y = 1.5; tiroJogo.ang = 0;`);

  // longe da linha de tiro: ignora
  j.avaliar('tiroJogo.inimigos = [tiroNovoInimigo("drone", 5.5, 4.5)]');
  assert.equal(j.avaliar("tiroReagirAoTiro(tiroJogo.inimigos[0], tiroJogo, () => 0.01)"), false);

  // na linha: reage uma vez; durante o cooldown/reação não decide de novo
  j.avaliar('tiroJogo.inimigos = [tiroNovoInimigo("drone", 5.5, 1.5)]');
  assert.equal(j.avaliar("tiroReagirAoTiro(tiroJogo.inimigos[0], tiroJogo, () => 0.01)"), true);
  assert.equal(j.avaliar("tiroReagirAoTiro(tiroJogo.inimigos[0], tiroJogo, () => 0.01)"), false);

  assert.ok(j.avaliar('tiroSprite("atirador", 4, false)'));
  assert.doesNotThrow(() => j.avaliar('tiroJogo.inimigos[0].agachado = 1; tiroDesenharQuadro()'));
});
