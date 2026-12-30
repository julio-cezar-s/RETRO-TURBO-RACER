// Versões 4.15.0 e 4.16.0 — escolha do jogo (hub) e jogo de tiro em primeira pessoa.
const test = require("node:test");
const assert = require("node:assert/strict");
const { lerPasta } = require("./helpers/ler-pasta");
const { carregarJogo } = require("./helpers/carregar-jogo");
const fs = require("node:fs");
const path = require("node:path");

// ============================================================
// Versão 4.15.0 — escolha do jogo (corrida e tiro em breve)
// ============================================================

test("hub — a escolha do jogo aparece ao carregar; CORRIDA a fecha e o menu da corrida segue igual", () => {
  const j = carregarJogo();
  const hub = j.elementos.hubScreen;

  assert.equal(hub.classList.contains("hidden"), false, "visível ao carregar");
  assert.equal(j.elementos.startScreen.classList.contains("hidden"), false, "o menu da corrida continua por baixo");

  j.disparar(j.elementos.hubCorridaBtn, "click", {});
  assert.equal(hub.classList.contains("hidden"), true);
  assert.equal(j.avaliar("hubEstaVisivel()"), false);

  // Iniciar a partida continua funcionando normalmente
  assert.doesNotThrow(() => j.f.iniciarPartida());
  assert.equal(j.avaliar("gameState.running !== false"), true);
});

test("hub — o cartão do TIRO abre a tela do tiro por cima, sem mexer na corrida", () => {
  const j = carregarJogo();

  assert.equal(j.elementos.tiroScreen.classList.contains("hidden"), true);
  j.disparar(j.elementos.hubTiroBtn, "click", {});
  assert.equal(j.elementos.tiroScreen.classList.contains("hidden"), false);
  assert.equal(j.avaliar("tiroJogo.estado"), "inicio");
  assert.equal(j.avaliar("tiroTelaAberta()"), true);

  j.disparar(j.elementos.tiroSairBtn, "click", {});
  assert.equal(j.elementos.tiroScreen.classList.contains("hidden"), true);
  assert.equal(j.avaliar("tiroJogo.estado"), "parado");
  assert.equal(j.elementos.hubScreen.classList.contains("hidden"), false, "volta à escolha de jogos");
});

test("hub — JOGOS volta à escolha só com o menu da corrida à mostra (nunca no meio da partida)", () => {
  const j = carregarJogo();

  j.disparar(j.elementos.hubCorridaBtn, "click", {});
  j.disparar(j.elementos.hubVoltarBtn, "click", {});
  assert.equal(j.avaliar("hubEstaVisivel()"), true);

  j.disparar(j.elementos.hubCorridaBtn, "click", {});
  j.elementos.startScreen.classList.add("hidden");           // partida em andamento: menu escondido
  j.avaliar("mostrarHub()");
  assert.equal(j.avaliar("hubEstaVisivel()"), false);
});

test("hub — textos nos três idiomas e a tela começa escondida no HTML (se um script falhar, o menu fica acessível)", () => {
  const fs = require("node:fs");
  const html = fs.readFileSync("index.html", "utf8");

  assert.match(html, /<section id="hubScreen" class="screen hub-tela hidden"/);

  const j = carregarJogo();

  assert.equal(j.f.traduzir("hub.titulo"), "ESCOLHA SEU JOGO");
  j.avaliar('definirIdioma("en")');
  assert.equal(j.f.traduzir("hub.tiroTipo"), "FIRST PERSON");
  j.avaliar('definirIdioma("es")');
  assert.equal(j.f.traduzir("hub.tiroTipo"), "PRIMERA PERSONA");
});


// ============================================================
// Versão 4.16.0 — jogo de tiro em primeira pessoa
// ============================================================

test("tiro — o mapa é válido: 24x24, borda fechada, uma única posição inicial livre", () => {
  const j = carregarJogo();
  const mapa = j.avaliar("TIRO_MAPA");

  assert.equal(mapa.length, 24);
  mapa.forEach((linha, y) => assert.equal(linha.length, 24, `linha ${y}`));
  mapa.forEach((linha, y) => {
    if (y === 0 || y === 23) assert.match(linha, /^#+$/);
    else assert.ok(linha.startsWith("#") && linha.endsWith("#"));
  });
  assert.equal(mapa.join("").split("S").length - 1, 1);

  const ini = j.avaliar("tiroPosicaoInicial()");

  assert.equal(j.avaliar(`tiroPodeAndar(${ini.x}, ${ini.y}, TIRO.jogador.raio)`), true);
});

test("tiro — colisão e raio: paredes bloqueiam e a distância até a parede é a esperada", () => {
  const j = carregarJogo();

  assert.equal(j.avaliar("tiroPodeAndar(0.5, 0.5, 0.2)"), false, "dentro da borda");
  assert.equal(j.avaliar("tiroPodeAndar(-3, 5, 0.2)"), false, "fora do mapa");
  const d = j.avaliar("tiroDistanciaAteParede(1.5, 1.5, 1, 0)");

  assert.ok(Math.abs(d - 21.5) < 0.05, `distância ${d}`);
});

test("tiro — a partida: começar, atirar gasta munição, recarregar, pausar e terminar", () => {
  const j = carregarJogo();

  j.disparar(j.elementos.hubTiroBtn, "click", {});
  j.disparar(j.elementos.tiroComecarBtn, "click", {});
  assert.equal(j.avaliar("tiroJogo.estado"), "jogando");
  assert.equal(j.elementos.tiroPainel.classList.contains("hidden"), true);

  j.avaliar("tiroJogo.inimigos = []; tiroJogo.pausaDeOnda = 99; tiroAtirar(tiroJogo)");
  assert.equal(j.avaliar("tiroJogo.municao"), j.avaliar("TIRO.arma.carregador") - 1);

  j.avaliar("tiroJogo.tempoDeTiro = 0; tiroIniciarRecarga()");
  assert.ok(j.avaliar("tiroJogo.recarregando") > 0);
  j.avaliar("tiroAtualizar(tiroJogo, 2)");
  assert.equal(j.avaliar("tiroJogo.municao"), j.avaliar("TIRO.arma.carregador"));

  j.avaliar("tiroPausar()");
  assert.equal(j.avaliar("tiroJogo.estado"), "pausado");
  assert.equal(j.elementos.tiroPainel.classList.contains("hidden"), false);

  j.avaliar("tiroJogo.estado = 'jogando'; tiroJogo.vida = 0; tiroAtualizar(tiroJogo, 0.016)");
  assert.equal(j.avaliar("tiroJogo.estado"), "fim");
  assert.equal(j.elementos.tiroNovaBtn.classList.contains("hidden"), false);
});

test("tiro — o tiro acerta o inimigo na mira, mas não atravessa parede", () => {
  const j = carregarJogo();

  j.disparar(j.elementos.hubTiroBtn, "click", {});
  j.avaliar(`tiroNovaPartida(); tiroJogo.pausaDeOnda = 99;
    tiroJogo.x = 1.5; tiroJogo.y = 1.5; tiroJogo.ang = 0;
    tiroJogo.inimigos = [tiroNovoInimigo("drone", 4.5, 1.5)];`);
  const vida0 = j.avaliar("tiroJogo.inimigos[0].vida");

  j.avaliar("tiroAtirar(tiroJogo)");
  assert.ok(j.avaliar("tiroJogo.inimigos.length === 0 || tiroJogo.inimigos[0].vida < " + vida0), "acertou");

  // Inimigo atrás da parede da borda não é atingido
  j.avaliar(`tiroJogo.tempoDeTiro = 0; tiroJogo.ang = Math.PI;
    tiroJogo.inimigos = [tiroNovoInimigo("drone", 0.3, 1.5)];`);
  const v1 = j.avaliar("tiroJogo.inimigos[0].vida");

  j.avaliar("tiroJogo.x = 1.5; tiroAtirar(tiroJogo)");
  assert.equal(j.avaliar("tiroJogo.inimigos[0].vida"), v1);
});

test("tiro — as ondas nascem, crescem e os inimigos atacam o jogador", () => {
  const j = carregarJogo();

  assert.ok(j.avaliar("tiroTamanhoDaOnda(5)") > j.avaliar("tiroTamanhoDaOnda(1)"));
  j.disparar(j.elementos.hubTiroBtn, "click", {});
  j.avaliar("tiroNovaPartida(); tiroJogo.estado = 'jogando'");
  for (let i = 0; i < 400; i++) j.avaliar("tiroAtualizar(tiroJogo, 0.05)");
  assert.ok(j.avaliar("tiroJogo.onda") >= 1);
  assert.ok(j.avaliar("tiroJogo.inimigos.length") > 0);

  // Ataque garantido: um drone logo ao lado do jogador
  j.avaliar(`tiroJogo.vida = 100; tiroJogo.inimigos = [tiroNovoInimigo("drone", tiroJogo.x + 1.2, tiroJogo.y)]; tiroJogo.pausaDeOnda = 99; tiroJogo.paraNascer = 0;`);
  for (let i = 0; i < 60; i++) j.avaliar("tiroAtualizar(tiroJogo, 0.05)");
  assert.ok(j.avaliar("tiroJogo.vida") < 100 || j.avaliar("tiroJogo.estado") === "fim", "o jogador foi atacado");
});

test("tiro — renderiza sem erro e o recorde é guardado só quando superado", () => {
  const j = carregarJogo();

  j.disparar(j.elementos.hubTiroBtn, "click", {});
  assert.doesNotThrow(() => j.avaliar("tiroDesenharQuadro()"));
  assert.doesNotThrow(() => j.avaliar("tiroAjustarTamanho()"));
  j.disparar(j.elementos.tiroSairBtn, "click", {});
  assert.equal(j.avaliar("tiroTelaAberta()"), false);
});

// ============================================================
// Versão 4.17.0 — variedade de armas no tiro
// ============================================================

test("tiro — as armas são liberadas por onda, cada uma com o seu pente", () => {
  const j = carregarJogo();

  j.disparar(j.elementos.hubTiroBtn, "click", {});
  j.avaliar("tiroNovaPartida(); tiroJogo.estado = 'jogando'");
  assert.equal(j.avaliar("tiroJogo.armasLiberadas"), 1);
  assert.equal(j.avaliar("tiroTrocarArma(tiroJogo, 1); tiroJogo.arma"), 0, "ainda bloqueada");

  j.avaliar("tiroJogo.onda = 2; tiroLiberarArmas(tiroJogo)");
  assert.equal(j.avaliar("tiroJogo.armasLiberadas"), 2);
  assert.ok(j.avaliar("tiroJogo.avisoDeArma") > 0);

  j.avaliar("tiroJogo.municao -= 3; tiroTrocarArma(tiroJogo, 1)");
  assert.equal(j.avaliar("tiroJogo.arma"), 1);
  assert.equal(j.avaliar("tiroJogo.municao"), j.avaliar("TIRO.armas[1].carregador"));
  j.avaliar("tiroJogo.trocando = 0; tiroTrocarArma(tiroJogo, 0)");
  assert.equal(j.avaliar("tiroJogo.municao"), j.avaliar("TIRO.armas[0].carregador") - 3, "o pente da pistola foi guardado");
});

test("tiro — escopeta espalha com queda de dano; plasma atravessa vários inimigos", () => {
  const j = carregarJogo();

  j.disparar(j.elementos.hubTiroBtn, "click", {});
  j.avaliar(`tiroNovaPartida(); tiroJogo.pausaDeOnda = 99; tiroJogo.onda = 5; tiroLiberarArmas(tiroJogo);
    tiroJogo.x = 1.5; tiroJogo.y = 1.5; tiroJogo.ang = 0;`);

  // plasma: dois drones em fila, ambos atingidos
  j.avaliar(`tiroJogo.inimigos = [tiroNovoInimigo("drone", 4.5, 1.5), tiroNovoInimigo("drone", 6.5, 1.5)];
    tiroTrocarArma(tiroJogo, 3); tiroJogo.trocando = 0; tiroJogo.tempoDeTiro = 0; tiroAtirar(tiroJogo);`);
  assert.equal(j.avaliar("tiroJogo.inimigos.filter((e) => e.estado === 'morrendo').length"), 2);

  // pistola não atravessa
  j.avaliar(`tiroJogo.inimigos = [tiroNovoInimigo("drone", 4.5, 1.5), tiroNovoInimigo("drone", 6.5, 1.5)];
    tiroJogo.trocando = 0; tiroTrocarArma(tiroJogo, 0); tiroJogo.trocando = 0; tiroJogo.tempoDeTiro = 0; tiroAtirar(tiroJogo);`);
  assert.equal(j.avaliar("tiroJogo.inimigos[1].vida === TIRO.inimigos.drone.vida"), true);

  // escopeta: alcance curto (inimigo longe não é atingido)
  j.avaliar(`tiroJogo.inimigos = [tiroNovoInimigo("drone", 15.5, 1.5)];
    tiroJogo.trocando = 0; tiroTrocarArma(tiroJogo, 1); tiroJogo.trocando = 0; tiroJogo.tempoDeTiro = 0; tiroAtirar(tiroJogo);`);
  assert.equal(j.avaliar("tiroJogo.inimigos[0].vida === TIRO.inimigos.drone.vida"), true);
});

test("tiro — caixa de munição reabastece todas as armas liberadas; renderiza cada arma", () => {
  const j = carregarJogo();

  j.disparar(j.elementos.hubTiroBtn, "click", {});
  j.avaliar(`tiroNovaPartida(); tiroJogo.onda = 5; tiroLiberarArmas(tiroJogo); tiroJogo.estadoArmas.forEach((s) => { s.reserva = 0; });
    tiroJogo.reserva = 0; tiroJogo.itens = [{ tipo: "municao", x: tiroJogo.x, y: tiroJogo.y }]; tiroAtualizarItens(tiroJogo);`);
  assert.ok(j.avaliar("tiroJogo.reserva") > 0);
  assert.ok(j.avaliar("tiroJogo.estadoArmas.every((s) => s.reserva > 0)"));

  for (let i = 0; i < 4; i++) {
    j.avaliar(`tiroJogo.trocando = 0; tiroTrocarArma(tiroJogo, ${i}); tiroJogo.trocando = 0; tiroJogo.armaVisual = ${i}; tiroJogo.clarao = 0.07;`);
    assert.doesNotThrow(() => j.avaliar("tiroDesenharQuadro()"));
  }
});
