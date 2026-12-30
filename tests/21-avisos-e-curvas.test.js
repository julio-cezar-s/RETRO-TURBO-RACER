// Versões 4.12.0 e 4.14.0 — avisos compactos de evento e o carro mostrando o lado na curva.
const test = require("node:test");
const assert = require("node:assert/strict");
const { lerPasta } = require("./helpers/ler-pasta");
const { carregarJogo } = require("./helpers/carregar-jogo");
const fs = require("node:fs");
const path = require("node:path");

// ============================================================
// Versão 4.12.0 — avisos de evento compactos (pílulas no alto, perto do horizonte)
// ============================================================

test("avisos — nível, pista, carro e missão viram pílulas pequenas empilhadas, sem faixa grande", () => {
  const j = carregarJogo();
  const fs = require("node:fs");

  j.f.iniciarPartida();
  j.avaliar(`gameState.nivel = 3; gameState.nivelAviso = AVISO_DE_NIVEL * 0.5;
    gameState.avisoPista = AVISO_DA_PISTA * 0.5; gameState.avisoFaixas = 5;
    avisoDeCarro.id = CARROS_JOGADOR[1].id; avisoDeCarro.quadros = AVISO_DE_CARRO * 0.5;
    avisoDeMissao.id = missoes.lista[0].id; avisoDeMissao.quadros = MISSOES.avisoEmQuadros * 0.5;`);
  assert.doesNotThrow(() => j.avaliar("desenharHudNoCanvas()"));
  assert.equal(j.avaliar("pilhaDeAvisos"), 4, "quatro pílulas empilhadas");

  // Sem eventos ativos, nada é desenhado
  j.avaliar("gameState.nivelAviso = 0; gameState.avisoPista = 0; avisoDeCarro.quadros = 0; avisoDeMissao.quadros = 0;");
  j.avaliar("desenharHudNoCanvas()");
  assert.equal(j.avaliar("pilhaDeAvisos"), 0);

  // Duração curta (~2–3 s) e nenhum texto gigante no HUD
  assert.ok(j.avaliar("AVISO_DE_CARRO") <= 180 && j.avaliar("MISSOES.avisoEmQuadros") <= 180);
  assert.ok(j.avaliar("AVISO_DE_NIVEL") <= 120 && j.avaliar("AVISO_DA_PISTA") <= 140);
  assert.doesNotMatch(fs.readFileSync("js/ecras/hud.js", "utf8"), /900 26px/);
  assert.doesNotMatch(fs.readFileSync("js/carros/desbloqueio.js", "utf8"), /roundRect\(cx - 108/);
});

test("avisos — em pé as pílulas cabem na vista estreita e descem para baixo da etiqueta de nível", () => {
  const j = carregarJogo({ janela: { largura: 390, altura: 844, dpr: 2, toque: true } });

  j.f.iniciarPartida();
  j.avaliar(`gameState.avisoPista = AVISO_DA_PISTA * 0.5; gameState.avisoFaixas = 5;
    avisoDeMissao.id = missoes.lista[0].id; avisoDeMissao.quadros = MISSOES.avisoEmQuadros * 0.5;`);
  assert.equal(j.avaliar("VISTA.retrato"), true);
  assert.doesNotThrow(() => j.avaliar("desenharHudNoCanvas()"));
  assert.equal(j.avaliar("pilhaDeAvisos"), 2);
  assert.ok(j.avaliar("PILULA.topoEmPe") >= 54, "abaixo da etiqueta de nível");
});

test("avisos — em pé o painel de combo e os textos de quase-colisão ficam menores e acompanham o mundo", () => {
  const fs = require("node:fs");
  const loop = fs.readFileSync("js/game/loop.js", "utf8");

  assert.match(loop, /comEscalaEmTorno\(6, 6, 0\.5, desenharPainelDeCombo\)/);
  assert.match(loop, /ctx\.translate\(0, -VISTA\.subida\);\s*desenharFeedbackDeQuaseColisao\(\);\s*desenharFeedbackDePowerUps\(\);/);

  const em = carregarJogo({ janela: { largura: 390, altura: 844, dpr: 2, toque: true } });
  const de = carregarJogo({ janela: { largura: 1280, altura: 720, dpr: 1, toque: false } });

  assert.equal(em.avaliar("fatorDoPopup()"), 0.55);
  assert.equal(de.avaliar("fatorDoPopup()"), 1);
});

test("avisos — em pé o medidor de sequência e o de power-up saem do centro da pista", () => {
  const j = carregarJogo({ janela: { largura: 390, altura: 844, dpr: 2, toque: true } });

  j.f.iniciarPartida();
  assert.equal(j.avaliar("VISTA.retrato"), true);
  assert.equal(j.avaliar("raioDoMedidorDePowerUp()"), j.avaliar("MEDIDOR_DE_POWERUP.raioEmPe"));
  j.avaliar("quase.sequencia = 2; quase.temporizador = QUASE_COLISAO.janelaDaSequencia; powerUps.escudo = 300;");
  assert.doesNotThrow(() => j.avaliar("desenharHudNoCanvas(); desenharMedidorDeSequencia(); desenharHudDePowerUps();"));

  const fonte = require("node:fs").readFileSync("js/quase-colisao/hud-sequencia.js", "utf8");
  assert.match(fonte, /VISTA\.retrato \? 36 : VISTA\.largura \/ 2/);
});

test("nível — sem etiqueta fixa: aparece nas placas da estrada (pórtico e outdoors), só em algumas", () => {
  const j = carregarJogo();

  j.f.iniciarPartida();
  j.avaliar("gameState.nivel = 7");
  assert.equal(j.avaliar('textoDaPlaca({ texto: "RETRO", mostraNivel: true })'), "NÍVEL 7");
  assert.equal(j.avaliar('textoDaPlaca({ texto: "RETRO", mostraNivel: false })'), "RETRO");

  // Pórticos alternam; só uma parte dos outdoors mostra o nível
  const lista = j.avaliar("(() => { const l = []; coletarCenarioLateralAmpliado(l); return l.length; })()");
  assert.ok(lista >= 0);
  const fonte = require("node:fs").readFileSync("js/cenarios/elementos.js", "utf8");
  assert.match(fonte, /mostraNivel: k % 2 === 1/);
  assert.match(require("node:fs").readFileSync("js/cenarios/construcoes.js", "utf8"), /mostraNivel: hash01\(sem \+ 5\) < 0\.34/);

  // Desenhar o HUD não cria mais a etiqueta de nível
  j.avaliar("gameState.nivelAviso = 0");
  j.avaliar("desenharHudNoCanvas()");
  assert.equal(j.avaliar("typeof desenharIndicadorDeNivel"), "undefined");
});

// ============================================================
// Versão 4.14.0 — o carro mostra o lado ao fazer a curva
// ============================================================

test("curva — o volante e a curva da pista giram o carro para o lado certo, sem mexer na hitbox", () => {
  const j = carregarJogo();

  j.f.iniciarPartida();
  const caixa = j.avaliar("JSON.stringify(obterCaixaDoJogador())");

  j.avaliar("powerUps.invulneravel = 1e9; player.derrapagem = 0; player.steer = 1;");
  for (let i = 0; i < 60; i++) j.avaliar("atualizarVisaoLateral(1)");
  const direita = j.avaliar("player.visaoLateral");

  assert.ok(direita > 0.15 && direita <= j.avaliar("VISAO_LATERAL.maxima") + 1e-9, `direita ${direita}`);

  j.avaliar("player.steer = -1;");
  for (let i = 0; i < 60; i++) j.avaliar("atualizarVisaoLateral(1)");
  assert.ok(j.avaliar("player.visaoLateral") < -0.15, "esquerda");

  j.avaliar("player.steer = 0;");
  for (let i = 0; i < 200; i++) j.avaliar("atualizarVisaoLateral(1)");
  assert.equal(j.avaliar("player.visaoLateral"), 0, "volta ao centro na reta");

  assert.equal(j.avaliar("JSON.stringify(obterCaixaDoJogador())"), caixa, "a hitbox não muda");
});

test("curva — na derrapagem do óleo o giro lateral sai de cena e o carro desenha com e sem lateral nos seis estilos", () => {
  const j = carregarJogo();

  j.f.iniciarPartida();
  j.avaliar("player.visaoLateral = 0.4; player.derrapagem = 30; player.derrapagemDir = 1;");
  for (let i = 0; i < 80; i++) j.avaliar("atualizarVisaoLateral(1)");
  assert.equal(j.avaliar("player.visaoLateral"), 0);
  j.avaliar("player.derrapagem = 0");

  const ids = j.avaliar("CARROS_JOGADOR.map((c) => c.id)");

  assert.equal(ids.length, 6);
  for (const id of ids) {
    for (const giro of [-0.45, 0, 0.45]) {
      assert.doesNotThrow(() => j.avaliar(`(() => { const c = CARROS_JOGADOR.find((c) => c.id === "${id}"); const v = carroComAparencia(c); player.visaoLateral = ${giro}; drawPlayer(); })()`), `${id} ${giro}`);
    }
  }
});
