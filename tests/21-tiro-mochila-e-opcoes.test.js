// Tiro: resolução, mochila; defesa: barra da torre; opções acessíveis nos jogos.
const test = require("node:test");
const assert = require("node:assert/strict");
const { lerPasta } = require("./helpers/ler-pasta");
const { carregarJogo } = require("./helpers/carregar-jogo");
const fs = require("node:fs");
const path = require("node:path");

test("tiro — resolução acompanha a tela e a qualidade adaptativa baixa e sobe sozinha", () => {
  const j = carregarJogo();

  j.avaliar("tiroJogo.qualidade = 1; tiroAjustarTamanho()");
  const cheia = j.avaliar("tiroJogo.altura");

  assert.ok(cheia >= j.avaliar("TIRO.alturaInterna") && cheia <= j.avaliar("TIRO.alturaMaxima"));

  // quadros lentos (40 ms) derrubam a qualidade, nunca abaixo do mínimo
  j.avaliar("tiroJogo.medidaQuadros = null; let t = 1000; for (let i = 0; i < 400; i++) { t += 40; tiroAjustarQualidade(t); }");
  const baixa = j.avaliar("tiroJogo.qualidade");

  assert.ok(baixa < 1 && baixa >= j.avaliar("TIRO.qualidadeMinima") - 0.001);

  // quadros rápidos (10 ms) por bastante tempo a fazem subir de novo
  j.avaliar("let u = 100000; for (let i = 0; i < 2000; i++) { u += 10; tiroAjustarQualidade(u); }");
  assert.ok(j.avaliar("tiroJogo.qualidade") > baixa);
});

test("tiro — mochila: itens do chão vão para a mochila, arremessos explodem, faca acerta e atordoante para", () => {
  const j = carregarJogo();

  j.disparar(j.elementos.hubTiroBtn, "click", {});
  j.disparar(j.elementos.tiroComecarBtn, "click", {});
  j.avaliar("tiroJogo.inimigos = []; tiroJogo.itens = []; tiroJogo.paraNascer = 0; tiroJogo.pausaDeOnda = 99");

  const pegar = (tipo) => j.avaliar(`tiroJogo.itens.push({ tipo: '${tipo}', x: tiroJogo.x, y: tiroJogo.y }); tiroAtualizarItens(tiroJogo); tiroJogo.itens.length`);

  // todo item novo vai para a mochila; no máximo, fica no chão
  for (const id of ["granada", "bomba", "faca", "atordoante"]) {
    assert.equal(pegar(id), 0, id);
    assert.equal(j.avaliar(`tiroJogo.mochila.${id}`), 1);
  }

  j.avaliar("tiroJogo.mochila.bomba = TIRO_MOCHILA.bomba.maximo");
  assert.equal(pegar("bomba"), 1);

  // kit: vida cheia guarda; vida baixa cura na hora; H usa o guardado só com a vida abaixo do máximo
  j.avaliar("tiroJogo.itens = []; tiroJogo.vida = TIRO.jogador.vidaMaxima; tiroJogo.mochila.kit = 0");
  assert.equal(pegar("vida"), 0);
  assert.equal(j.avaliar("tiroJogo.mochila.kit"), 1);
  assert.equal(j.avaliar("tiroUsarItem(tiroJogo, 'kit')"), false);
  j.avaliar("tiroJogo.vida = 50");
  assert.equal(j.avaliar("tiroUsarItem(tiroJogo, 'kit')"), true);
  assert.equal(j.avaliar("tiroJogo.vida"), 50 + j.avaliar("TIRO.itens.vida"));
  assert.equal(j.avaliar("tiroJogo.mochila.kit"), 0);

  // granada: gasta uma, voa, explode e machuca quem está no raio
  j.avaliar("tiroJogo.vida = 100; tiroJogo.inimigos = [tiroNovoInimigo('atirador', tiroJogo.x + Math.cos(tiroJogo.ang) * 2, tiroJogo.y + Math.sin(tiroJogo.ang) * 2)]");
  j.avaliar("tiroJogo.inimigos[0].vida = 500");
  assert.equal(j.avaliar("tiroUsarItem(tiroJogo, 'granada')"), true);
  assert.equal(j.avaliar("tiroJogo.mochila.granada"), 0);
  assert.equal(j.avaliar("tiroUsarItem(tiroJogo, 'granada')"), false);
  j.avaliar("for (let i = 0; i < 160; i++) tiroAtualizarMochila(tiroJogo, 0.02)");
  assert.equal(j.avaliar("tiroJogo.projeteis.length"), 0);

  // bomba plantada: só explode depois do fusível
  j.avaliar("tiroJogo.mochila.bomba = 1; tiroUsarItem(tiroJogo, 'bomba')");
  assert.equal(j.avaliar("tiroJogo.projeteis.length"), 1);
  j.avaliar("tiroAtualizarMochila(tiroJogo, 1)");
  assert.equal(j.avaliar("tiroJogo.projeteis.length"), 1);
  j.avaliar("for (let i = 0; i < 200; i++) tiroAtualizarMochila(tiroJogo, 0.02)");
  assert.equal(j.avaliar("tiroJogo.projeteis.length"), 0);

  // faca: acerta o primeiro inimigo à frente e tira vida dele
  j.avaliar("tiroJogo.vida = 100; tiroJogo.inimigos = [tiroNovoInimigo('drone', tiroJogo.x + Math.cos(tiroJogo.ang) * 3, tiroJogo.y + Math.sin(tiroJogo.ang) * 3)]; tiroJogo.inimigos[0].vida = 500; tiroJogo.inclinacao = 0");
  j.avaliar("tiroJogo.mochila.faca = 2; tiroUsarItem(tiroJogo, 'faca')");
  j.avaliar("for (let i = 0; i < 30; i++) tiroAtualizarMochila(tiroJogo, 0.02)");
  assert.equal(j.avaliar("tiroJogo.inimigos[0].vida"), 500 - j.avaliar("TIRO_MOCHILA.faca.dano"));

  // atordoante: o inimigo no raio fica parado por um tempo
  j.avaliar("tiroJogo.mochila.atordoante = 1; tiroExplodir(tiroJogo, { tipo: 'atordoante', x: tiroJogo.inimigos[0].x, y: tiroJogo.inimigos[0].y })");
  assert.ok(j.avaliar("tiroJogo.inimigos[0].atordoado") > 3);
  const antes = j.avaliar("tiroJogo.inimigos[0].x + ',' + tiroJogo.inimigos[0].y");

  j.avaliar("tiroAtualizarInimigos(tiroJogo, 0.5)");
  assert.equal(j.avaliar("tiroJogo.inimigos[0].x + ',' + tiroJogo.inimigos[0].y"), antes);

  // painel: abrir pausa a lógica, escolher um item o usa e fecha
  j.avaliar("tiroJogo.mochila.faca = 1; tiroAbrirMochila()");
  assert.equal(j.avaliar("tiroMochilaAberta()"), true);
  j.avaliar("tiroEscolherItemDaMochila('faca')");
  assert.equal(j.avaliar("tiroMochilaAberta()"), false);
  assert.equal(j.avaliar("tiroJogo.mochila.faca"), 0);
  assert.doesNotThrow(() => j.avaliar("tiroDesenharQuadro()"));
});

test("defesa — a barra da torre flutua sobre o mapa e não tira espaço do campo", () => {
  const css = lerPasta("css/estilos/menus");
  // o código do jogo está dividido em vários arquivos pequenos: junta todos para procurar o trecho
  const pastaJogo = path.join(__dirname, "..", "js", "defesa", "jogo");
  const js = fs.readdirSync(pastaJogo).map((n) => fs.readFileSync(path.join(pastaJogo, n), "utf8")).join("\n");
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

  assert.match(css, /\.defesa-selecao\s*\{[^}]*position:\s*absolute/);
  assert.match(html, /<div class="defesa-campo">[\s\S]*id="defesaSelecao"[\s\S]*<\/canvas>|<div class="defesa-campo">[\s\S]*<canvas id="defesaCanvas"><\/canvas>[\s\S]*id="defesaSelecao"/);
  assert.match(js, /classList\.toggle\("em-cima"/);
  assert.match(js, /new ResizeObserver\(reajustar\)/);
});

test("opções (som etc.) acessíveis na escolha dos jogos, no tiro e na defesa, sem as opções só da corrida", () => {
  const j = carregarJogo();
  const tela = () => j.elementos.optionsScreen;
  const clicar = (botao) => {
    botao.closest = () => botao;
    j.ouvintesDoDocumento.filter(([n]) => n === "click").forEach(([, fn]) => fn({ target: botao }));
  };

  for (const botao of ["hubOpcoesBtn", "tiroOpcoesBtn", "defesaOpcoesBtn"]) {
    tela().classList.add("hidden");
    clicar(j.elementos[botao]);
    assert.equal(tela().classList.contains("hidden"), false, `${botao} abre as opções`);
    assert.equal(tela().dataset.contexto, "geral", botao);
  }

  tela().classList.add("hidden");
  clicar(j.elementos.optionsBtn);
  assert.equal(tela().dataset.contexto, "corrida");

  const css = lerPasta("css/estilos/menus");

  assert.match(css, /#optionsScreen\s*\{[^}]*z-index:\s*90/);
  assert.match(css, /data-contexto="geral"\]\s*#optionsParticlesBtn/);
});
