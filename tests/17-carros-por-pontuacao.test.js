// Versão 4.2.0 — carros como prêmio de pontuação (js/carros/desbloqueio.js): o Rubro já vem liberado e
// os demais abrem em ordem, um por partida, quando a pontuação chega à meta do próximo bloqueado.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { carregarJogo, RAIZ } = require("./helpers/carregar-jogo");

const lerArquivo = (rel) => fs.readFileSync(path.join(RAIZ, rel), "utf8");
const plano = (x) => JSON.parse(JSON.stringify(x));
const IDS = ["rubro", "cobalto", "solar", "viper", "fantasma", "noturno"];

function clicar(j, id) {
  const botao = j.elementos[id];
  j.disparar(botao, "click", { target: botao });
  j.disparar("document", "click", { target: { closest: () => botao } });
}

// Partida de verdade, com os pontos dados (entra pelo ponto único de pontuação)
function partidaCom(opcoes) {
  const j = carregarJogo(opcoes);
  j.novaPartida();
  return j;
}

const metas = () => Object.fromEntries(carregarJogo().f.listarCarros().map((c) => [c.id, c.pontos]));

// ---------- Metas ----------

test("metas: o Rubro vem liberado (0) e as demais crescem na ordem da lista", () => {
  const m = metas();

  assert.equal(m.rubro, 0);
  const lista = IDS.map((id) => m[id]);
  for (let i = 1; i < lista.length; i++) assert.ok(lista[i] > lista[i - 1], `${IDS[i]} pede mais que ${IDS[i - 1]}`);
  assert.deepEqual(IDS.slice(1).map((id) => m[id]), [1500, 3500, 6000, 9000, 13000]);
});

test("no começo só o Rubro está liberado e o próximo a conquistar é o Cobalto", () => {
  const j = carregarJogo();

  assert.deepEqual(IDS.map((id) => j.f.carroLiberado(id)), [true, false, false, false, false, false]);
  assert.equal(j.f.proximoCarroParaLiberar().id, "cobalto");
});

test("a meta escolhida dá para ganhar de verdade: uma partida sem bater chega a 1500 pontos em ~1 min", () => {
  const j = partidaCom();

  for (let q = 0; q < 60 * 60 && !j.v.gameState.isGameOver; q++) {
    j.v.obstacles.length = 0;
    j.f.simular(1, 1000 + q * (1000 / 60));
  }

  assert.ok(j.v.gameState.score > 1500, `score ${j.v.gameState.score}`);
});

// ---------- Desbloqueio ----------

test("chegar à meta libera o carro na hora, grava no navegador e avisa na tela", () => {
  const j = partidaCom();

  assert.equal(j.f.verificarDesbloqueioDeCarro(1499), null, "um ponto antes da meta nada acontece");
  assert.equal(j.f.carroLiberado("cobalto"), false);

  const novo = j.f.verificarDesbloqueioDeCarro(1500);
  assert.equal(novo.id, "cobalto");
  assert.equal(j.f.carroLiberado("cobalto"), true);
  assert.deepEqual(plano(JSON.parse(j.armazenamento.retroTurboCarsUnlocked)).sort(), ["cobalto", "rubro"]);
  assert.equal(j.v.avisoDeCarro.id, "cobalto");
  assert.ok(j.v.avisoDeCarro.quadros > 120, "aviso curto (~3 s)");
});

test("o desbloqueio acontece pelo ponto único de pontuação (adicionarPontos), não só em teste", () => {
  const j = partidaCom();

  j.v.gameState.score = 1499.5;
  j.f.adicionarPontos(1);

  assert.equal(j.f.carroLiberado("cobalto"), true);
  assert.match(lerArquivo("js/sistemas/pontos.js"), /verificarDesbloqueioDeCarro/);
});

test("um carro por partida: passar de várias metas libera só o próximo; o resto fica para a partida seguinte", () => {
  const j = partidaCom();

  assert.equal(j.f.verificarDesbloqueioDeCarro(20000).id, "cobalto");
  assert.equal(j.f.verificarDesbloqueioDeCarro(20000), null, "mesma partida: nada mais abre");
  assert.equal(j.f.carroLiberado("solar"), false);

  j.f.iniciarPartida();
  assert.equal(j.f.verificarDesbloqueioDeCarro(20000).id, "solar", "partida nova: abre o seguinte");
});

test("ordem fixa: nunca abre um carro com o anterior ainda bloqueado", () => {
  const j = partidaCom();
  const abertos = [];

  for (let partida = 0; partida < 5; partida++) {
    j.f.iniciarPartida();
    abertos.push(j.f.verificarDesbloqueioDeCarro(99999).id);
  }

  assert.deepEqual(abertos, IDS.slice(1));
  assert.equal(j.f.proximoCarroParaLiberar(), null, "todos liberados");

  j.f.iniciarPartida();
  assert.equal(j.f.verificarDesbloqueioDeCarro(99999), null, "nada mais a ganhar");
});

test("liberações salvas valem na próxima abertura; lista inválida ou id desconhecido são ignorados", () => {
  const salvo = carregarJogo({ armazenamento: { retroTurboCarsUnlocked: JSON.stringify(["cobalto", "solar"]) } });
  assert.deepEqual(IDS.map((id) => salvo.f.carroLiberado(id)), [true, true, true, false, false, false]);
  assert.equal(salvo.f.proximoCarroParaLiberar().id, "viper");

  const ruim = carregarJogo({ armazenamento: { retroTurboCarsUnlocked: "isto não é json" } });
  assert.deepEqual(IDS.map((id) => ruim.f.carroLiberado(id)), [true, false, false, false, false, false]);

  const estranho = carregarJogo({ armazenamento: { retroTurboCarsUnlocked: JSON.stringify(["fusca", 7, null]) } });
  assert.deepEqual(IDS.map((id) => estranho.f.carroLiberado(id)), [true, false, false, false, false, false]);
});

test("armazenamento bloqueado: o carro conquistado vale na sessão, sem erro", () => {
  const j = carregarJogo({ armazenamentoQuebrado: true });
  j.novaPartida();

  assert.doesNotThrow(() => j.f.verificarDesbloqueioDeCarro(1500));
  assert.equal(j.f.carroLiberado("cobalto"), true);
  assert.equal(j.f.definirCarro("cobalto"), true);
});

// ---------- Escolha ----------

test("carro bloqueado não pode ser escolhido nem aparecer como salvo", () => {
  const j = carregarJogo();

  assert.equal(j.f.definirCarro("viper"), false);
  assert.equal(j.f.carroAtual().id, "rubro");
  assert.equal(j.armazenamento.retroTurboCar, undefined);

  const trapaca = carregarJogo({ armazenamento: { retroTurboCar: "noturno" } });
  assert.equal(trapaca.f.carroAtual().id, "rubro", "escolha salva de um carro que não está liberado volta ao Rubro");
});

test("o carro conquistado já pode ser escolhido", () => {
  const j = partidaCom();

  j.f.verificarDesbloqueioDeCarro(1500);
  assert.equal(j.f.definirCarro("cobalto"), true);
  assert.equal(j.f.carroAtual().id, "cobalto");
  assert.equal(j.armazenamento.retroTurboCar, "cobalto");
});

// ---------- Tela ----------

test("tela: bolinhas dos carros bloqueados ficam marcadas e o nome para leitor de tela diz BLOQUEADO", () => {
  const j = carregarJogo();
  const bolinhas = j.avaliar("document.querySelectorAll('[data-carro]')");

  assert.deepEqual(plano(bolinhas.map((b) => b.classList.contains("bloqueado"))), [false, true, true, true, true, true]);
  assert.equal(bolinhas[1].getAttribute("aria-label"), "COBALTO (BLOQUEADO)");
  assert.equal(bolinhas[0].getAttribute("aria-label"), "RUBRO");

  j.f.definirIdioma("en");
  assert.equal(bolinhas[1].getAttribute("aria-label"), "COBALT (LOCKED)");
});

test("tela: carro bloqueado mostra a meta (o próximo) ou pede o anterior (os demais) e desliga ESCOLHER", () => {
  const j = carregarJogo();

  clicar(j, "carsBtn");
  assert.equal(j.elementos.carHint.textContent, "", "Rubro liberado: sem dica");
  assert.equal(j.elementos.chooseCarBtn.disabled, false);

  clicar(j, "carNextBtn");
  assert.equal(j.elementos.carName.textContent, "COBALTO");
  assert.match(j.elementos.carHint.textContent, /1500 pontos/);
  assert.equal(j.elementos.chooseCarBtn.disabled, true);
  assert.equal(j.elementos.chooseCarBtn.getAttribute("aria-disabled"), "true");

  clicar(j, "carNextBtn");
  assert.equal(j.elementos.carName.textContent, "SOLAR");
  assert.equal(j.elementos.carHint.textContent, "Desbloqueie antes: COBALTO");

  j.f.definirIdioma("en");
  assert.equal(j.elementos.carHint.textContent, "Unlock first: COBALT");
  clicar(j, "carPrevBtn");
  assert.equal(j.elementos.carHint.textContent, "Score 1500 points in one run to win it");
});

test("tela: ESCOLHER num carro bloqueado não fecha a tela nem muda o carro", () => {
  const j = carregarJogo();

  clicar(j, "carsBtn");
  clicar(j, "carNextBtn");
  clicar(j, "chooseCarBtn");

  assert.ok(!j.elementos.carScreen.classList.contains("hidden"), "continua aberta");
  assert.equal(j.f.carroAtual().id, "rubro");
  assert.equal(j.armazenamento.retroTurboCar, undefined);

  clicar(j, "closeCarBtn");
  assert.ok(j.elementos.carScreen.classList.contains("hidden"));
});

test("tela: ganhar um carro numa partida o deixa liberado na tela de escolha", () => {
  const j = partidaCom();
  j.f.verificarDesbloqueioDeCarro(1500);

  clicar(j, "carsBtn");
  clicar(j, "carNextBtn");
  assert.equal(j.elementos.carName.textContent, "COBALTO");
  assert.equal(j.elementos.carHint.textContent, "");
  assert.equal(j.elementos.chooseCarBtn.disabled, false);

  clicar(j, "chooseCarBtn");
  assert.equal(j.f.carroAtual().id, "cobalto");
  assert.equal(j.elementos.carsBtn.textContent, "CARRO: COBALTO");
});

test("tela: a prévia de um carro bloqueado desenha o cadeado e não quebra", () => {
  const j = carregarJogo();

  clicar(j, "carsBtn");
  assert.doesNotThrow(() => clicar(j, "carNextBtn"));
  assert.doesNotThrow(() => clicar(j, "carPrevBtn"));
});

// ---------- Aviso e resumo ----------

test("aviso na tela desenha sem erro, some depois de ~4 s e a partida nova o apaga", () => {
  const j = partidaCom();
  j.f.verificarDesbloqueioDeCarro(1500);

  assert.doesNotThrow(() => j.f.desenharAvisoDeCarro());

  j.f.atualizarAvisoDeCarro(300);
  assert.ok(j.v.avisoDeCarro.quadros <= 0);
  assert.doesNotThrow(() => j.f.desenharAvisoDeCarro());

  j.f.verificarDesbloqueioDeCarro(99999);   // já conquistou nesta partida: nada
  j.f.iniciarPartida();
  assert.equal(j.v.avisoDeCarro.quadros, 0);
});

test("aviso desenhado durante a partida (HUD) quando há carro novo", () => {
  const j = partidaCom();
  j.f.verificarDesbloqueioDeCarro(1500);

  const antes = j.v.ctx.__chamadas?.fillText || 0;
  j.f.desenharHudNoCanvas();
  assert.ok((j.v.ctx.__chamadas?.fillText || 0) >= antes + 2, "escreveu 'carro desbloqueado' e o nome");
});

test("resumo do Game Over cita o carro conquistado, nos três idiomas, e fica vazio sem conquista", () => {
  const j = partidaCom();

  assert.equal(j.f.resumoDeCarroNovo(), "");
  j.f.verificarDesbloqueioDeCarro(3000);
  assert.equal(j.f.resumoDeCarroNovo(), "Carro desbloqueado: COBALTO");
  assert.match(j.f.resumoDaPartida(), /Carro desbloqueado: COBALTO/);

  j.f.definirIdioma("en");
  assert.equal(j.f.resumoDeCarroNovo(), "Car unlocked: COBALT");
  j.f.definirIdioma("es");
  assert.equal(j.f.resumoDeCarroNovo(), "Coche desbloqueado: COBALTO");
});

test("o som do prêmio toca sem erro (e não depende de o áudio estar liberado)", () => {
  const j = partidaCom();
  assert.doesNotThrow(() => j.f.tocarSomDeCarroNovo());
});

// ---------- O resto do jogo não muda ----------

test("a pontuação e a física não mudam por causa dos prêmios: mesma partida, mesmo resultado, com ou sem carros liberados", () => {
  const rodar = (armazenamento) => {
    const j = carregarJogo({ armazenamento });
    j.semente(2026);
    j.f.iniciarPartida();
    j.semente(2026);

    for (let q = 0; q < 1200 && !j.v.gameState.isGameOver; q++) {
      j.v.input.left = q % 200 >= 30 && q % 200 < 90;
      j.v.input.right = q % 200 >= 110 && q % 200 < 170;
      j.f.simular(1, 1000 + q * (1000 / 60));
    }

    return JSON.stringify({ score: j.v.gameState.score.toFixed(6), x: j.v.player.worldX.toFixed(9), over: j.v.gameState.isGameOver });
  };

  assert.equal(rodar({}), rodar({ retroTurboCarsUnlocked: JSON.stringify(IDS) }));
});

test("arquivos: desbloqueio.js carrega depois do catálogo e antes do loop; documentado no LEIA-ME", () => {
  const scripts = carregarJogo().scripts;

  assert.ok(scripts.indexOf("js/carros/catalogo.js") < scripts.indexOf("js/carros/desbloqueio.js"));
  assert.ok(scripts.indexOf("js/carros/desbloqueio.js") < scripts.indexOf("js/game/loop.js"));
  assert.match(lerArquivo("js/LEIA-ME.md"), /Carros como prêmio/);
});
