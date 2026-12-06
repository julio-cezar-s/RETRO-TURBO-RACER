// Versão 4.3.0 — missões diárias (js/missoes/ + js/tela-inicial/missoes.js): 3 missões por dia, sorteadas
// pela data, com progresso lido dos contadores do jogo, estrelas e dias seguidos salvos no navegador.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { carregarJogo, RAIZ } = require("./helpers/carregar-jogo");

const lerArquivo = (rel) => fs.readFileSync(path.join(RAIZ, rel), "utf8");
const plano = (x) => JSON.parse(JSON.stringify(x));

function clicar(j, id) {
  const botao = j.elementos[id];
  j.disparar(botao, "click", { target: botao });
  j.disparar("document", "click", { target: { closest: () => botao } });
}

// Missões escolhidas à mão (o resto do jogo não muda), com um dia fixo
function comMissoes(lista, opcoes = {}) {
  const dia = opcoes.dia || "2026-12-06";
  const salvo = {
    dia,
    lista: lista.map(([id, nivel]) => {
      const tipo = carregarJogo.__tipos[id];
      return { id, nivel, meta: tipo.metas[nivel], estrelas: [1, 2, 3][nivel], progresso: 0, concluida: false };
    }),
    estrelas: opcoes.estrelas ?? 0,
    sequencia: opcoes.sequencia ?? 0,
    ultimoDiaCompleto: opcoes.ultimoDiaCompleto ?? null,
  };

  const j = carregarJogo({ armazenamento: { retroTurboMissions: JSON.stringify(salvo) } });
  fixarDia(j, dia);

  // O jogo carregou com o relógio de verdade: relê o que foi salvo já com o dia fixo
  j.f.lerMissoesSalvas();
  j.f.garantirMissoesDeHoje();
  return j;
}

// Congela o "hoje" do jogo
function fixarDia(j, dia) {
  const [a, m, d] = dia.split("-").map(Number);
  j.avaliar(`globalThis.__hoje = new Date(${a}, ${m - 1}, ${d}, 12, 0, 0);
    Date = class extends Date { constructor(...x) { x.length ? super(...x) : super(globalThis.__hoje.getTime()); } static now() { return globalThis.__hoje.getTime(); } };`);
}

carregarJogo.__tipos = carregarJogo().v.MISSOES.tipos;
const TRES = [["pontos", 0], ["desvios", 1], ["tempo", 2]];

const quadro = (j, n = 1, dt = 1) => { for (let i = 0; i < n; i++) j.f.atualizarMissoes(dt); };
const salvo = (j) => JSON.parse(j.armazenamento.retroTurboMissions);

// ---------- Sorteio ----------

test("o sorteio do dia: 3 tipos diferentes, uma missão de cada dificuldade, ordenadas do fácil ao difícil", () => {
  const j = carregarJogo();

  for (let d = 1; d <= 28; d++) {
    const lista = j.f.sortearMissoesDoDia(`2026-12-${String(d).padStart(2, "0")}`);

    assert.equal(lista.length, 3);
    assert.equal(new Set(lista.map((m) => m.id)).size, 3, "tipos diferentes");
    assert.deepEqual(plano(lista.map((m) => m.nivel)), [0, 1, 2]);
    lista.forEach((m) => {
      assert.equal(m.meta, j.v.MISSOES.tipos[m.id].metas[m.nivel]);
      assert.equal(m.estrelas, [1, 2, 3][m.nivel]);
      assert.equal(m.progresso, 0);
      assert.equal(m.concluida, false);
    });
  }
});

test("mesmo dia, mesmas missões (sem depender de Math.random); dias diferentes variam", () => {
  const j = carregarJogo();
  j.aleatorio(() => 0.123);
  const a = plano(j.f.sortearMissoesDoDia("2026-12-06"));
  j.aleatorio(() => 0.987);
  const b = plano(j.f.sortearMissoesDoDia("2026-12-06"));
  assert.deepEqual(a, b);

  const combinacoes = new Set();
  for (let d = 1; d <= 30; d++) combinacoes.add(plano(j.f.sortearMissoesDoDia(`2026-11-${String(d).padStart(2, "0")}`)).map((m) => m.id + m.nivel).join());
  assert.ok(combinacoes.size >= 10, `só ${combinacoes.size} combinações em 30 dias`);
});

test("todos os tipos aparecem ao longo dos dias", () => {
  const j = carregarJogo();
  const vistos = new Set();

  for (let d = 0; d < 120; d++) {
    const dia = new Date(2026, 0, 1 + d);
    j.f.sortearMissoesDoDia(j.f.chaveDoDia(dia)).forEach((m) => vistos.add(m.id));
  }

  assert.deepEqual([...vistos].sort(), Object.keys(j.v.MISSOES.tipos).sort());
});

test("chave do dia e de ontem usam o relógio local e viram o mês e o ano", () => {
  const j = carregarJogo();

  assert.equal(j.f.chaveDoDia(new Date(2026, 0, 5)), "2026-01-05");
  assert.equal(j.f.chaveDeOntem(new Date(2026, 2, 1)), "2026-02-28");
  assert.equal(j.f.chaveDeOntem(new Date(2027, 0, 1)), "2026-12-31");
});

// ---------- Virada do dia ----------

test("ao virar o dia as missões são sorteadas de novo; estrelas e dias seguidos continuam", () => {
  const j = comMissoes(TRES, { dia: "2026-12-06", estrelas: 7, sequencia: 3, ultimoDiaCompleto: "2026-12-06" });
  j.v.missoes.lista[0].progresso = 500;

  fixarDia(j, "2026-12-07");
  assert.equal(j.f.garantirMissoesDeHoje(), true);

  assert.equal(j.v.missoes.dia, "2026-12-07");
  assert.ok(j.v.missoes.lista.every((m) => m.progresso === 0 && !m.concluida));
  assert.equal(j.v.missoes.estrelas, 7);
  assert.equal(j.v.missoes.sequencia, 3);
  assert.equal(j.f.garantirMissoesDeHoje(), false, "no mesmo dia não sorteia de novo");
});

test("começar uma partida em outro dia já traz as missões novas", () => {
  const j = comMissoes(TRES, { dia: "2026-12-06" });
  fixarDia(j, "2026-12-08");
  j.novaPartida();

  assert.equal(j.v.missoes.dia, "2026-12-08");
});

test("dias seguidos: vale hoje ou ontem; se pulou um dia, a sequência mostrada é zero", () => {
  const j = comMissoes(TRES, { sequencia: 4, ultimoDiaCompleto: "2026-12-06" });

  assert.equal(j.f.sequenciaAtual(new Date(2026, 11, 6)), 4);
  assert.equal(j.f.sequenciaAtual(new Date(2026, 11, 7)), 4, "ontem foi completo: ainda vale");
  assert.equal(j.f.sequenciaAtual(new Date(2026, 11, 8)), 0, "pulou um dia");
});

// ---------- Progresso ----------

test("missão 'numa partida' guarda o melhor valor da partida e zera na partida seguinte", () => {
  const j = comMissoes([["pontos", 0], ["nivel", 1], ["combo", 2]]);
  j.novaPartida();

  j.v.gameState.score = 640;
  quadro(j);
  assert.equal(j.v.missoes.lista[0].progresso, 640);

  j.v.gameState.score = 300;           // (cair não tira o que já foi feito)
  quadro(j);
  assert.equal(j.v.missoes.lista[0].progresso, 640);

  j.f.iniciarPartida();
  assert.equal(j.v.gameState.score, 0);
  assert.equal(j.v.missoes.lista[0].progresso, 640, "o recorde do dia fica, mas a leitura recomeça");

  j.v.gameState.score = 100;
  quadro(j);
  assert.equal(j.v.missoes.lista[0].progresso, 640, "100 < 640: nada soma");
});

test("missões 'hoje' somam o que aconteceu em várias partidas", () => {
  const j = comMissoes([["desvios", 0], ["powerups", 1], ["quase", 2]]);
  j.novaPartida();

  j.v.combo.totalDeDesvios = 10; j.v.powerUps.coletados = 1; j.v.quase.total = 4;
  quadro(j);
  assert.deepEqual(plano(j.v.missoes.lista.map((m) => m.progresso)), [10, 1, 4]);

  j.f.iniciarPartida();               // contadores do jogo voltam a zero
  j.v.combo.totalDeDesvios = 6; j.v.powerUps.coletados = 2; j.v.quase.total = 3;
  quadro(j);
  assert.deepEqual(plano(j.v.missoes.lista.map((m) => m.progresso)), [16, 3, 7]);

  quadro(j, 5);
  assert.deepEqual(plano(j.v.missoes.lista.map((m) => m.progresso)), [16, 3, 7], "ler de novo não soma em dobro");
});

test("nível e combo usam os contadores do jogo (nível atual; combo = degrau + 1)", () => {
  const j = comMissoes([["nivel", 0], ["combo", 1], ["pontos", 2]]);
  j.novaPartida();

  j.v.gameState.nivel = 2;
  j.v.combo.melhorDegrau = 1;
  quadro(j);

  assert.equal(j.v.missoes.lista[0].progresso, 2);
  assert.equal(j.v.missoes.lista[1].progresso, 2);

  j.v.gameState.nivel = 3;
  quadro(j);
  assert.equal(j.v.missoes.lista[0].concluida, true);
});

test("contar partidas: cada partida iniciada soma 1", () => {
  const j = comMissoes([["partidas", 0], ["pontos", 1], ["nivel", 2]]);

  j.f.iniciarPartida();
  assert.equal(j.v.missoes.lista[0].progresso, 1);
  j.f.iniciarPartida();
  assert.equal(j.v.missoes.lista[0].progresso, 2);
  assert.equal(j.v.missoes.lista[0].concluida, true);
});

test("tempo de direção soma segundos (60 quadros = 1 s) e não conta depois da batida", () => {
  const j = comMissoes([["tempo", 0], ["pontos", 1], ["nivel", 2]]);
  j.novaPartida();

  quadro(j, 60);
  assert.ok(Math.abs(j.v.missoes.lista[0].progresso - 1) < 1e-9);

  j.v.gameState.isGameOver = true;
  quadro(j, 600);
  assert.ok(Math.abs(j.v.missoes.lista[0].progresso - 1) < 1e-9, "carro batido não conta");
});

test("o progresso nunca passa da meta", () => {
  const j = comMissoes([["pontos", 0], ["nivel", 1], ["combo", 2]]);
  j.novaPartida();

  j.v.gameState.score = 99999;
  quadro(j);

  assert.equal(j.v.missoes.lista[0].progresso, j.v.missoes.lista[0].meta);
});

// ---------- Conclusão, estrelas e sequência ----------

test("cumprir uma missão dá as estrelas dela, avisa na tela e toca o som; só uma vez", () => {
  const j = comMissoes([["pontos", 0], ["nivel", 1], ["combo", 2]]);
  j.novaPartida();
  const notas = j.audio.notas ?? 0;

  j.v.gameState.score = 1000;
  quadro(j);
  quadro(j, 10);

  assert.equal(j.v.missoes.lista[0].concluida, true);
  assert.equal(j.v.missoes.estrelas, 1);
  assert.equal(j.v.avisoDeMissao.id, "pontos");
  assert.ok(j.v.avisoDeMissao.quadros > 200);
  assert.equal(j.v.avisoDeMissao.todas, false);
  assert.equal(j.f.missoesConcluidas(), 1);
  assert.equal(salvo(j).lista[0].concluida, true, "gravado ao cumprir");
  assert.equal(salvo(j).estrelas, 1);
  assert.ok((j.audio.notas ?? 0) >= notas);
});

test("estrelas por dificuldade: 1, 2 e 3", () => {
  const j = comMissoes([["pontos", 0], ["nivel", 1], ["combo", 2]]);
  j.novaPartida();

  j.v.gameState.score = 99999; j.v.gameState.nivel = 99; j.v.combo.melhorDegrau = 99;
  quadro(j);

  assert.equal(j.v.missoes.estrelas, 6);
});

test("cumprir as 3 do dia começa a sequência (1); no dia seguinte, também cumprindo, ela sobe", () => {
  const j = comMissoes([["pontos", 0], ["nivel", 1], ["combo", 2]], { dia: "2026-12-06" });
  j.novaPartida();
  j.v.gameState.score = 99999; j.v.gameState.nivel = 99; j.v.combo.melhorDegrau = 99;
  quadro(j);

  assert.equal(j.v.missoes.sequencia, 1);
  assert.equal(j.v.missoes.ultimoDiaCompleto, "2026-12-06");
  assert.equal(j.v.avisoDeMissao.todas, false, "o primeiro aviso é o da primeira missão...");
  assert.ok(j.f.sequenciaAtual() === 1);

  fixarDia(j, "2026-12-07");
  j.f.iniciarPartida();
  j.v.missoes.lista.forEach((m) => { m.progresso = m.meta - 0; });
  j.v.missoes.lista.forEach((m) => { m.progresso = 0; m.concluida = false; });
  j.v.gameState.score = 99999; j.v.gameState.nivel = 99; j.v.combo.melhorDegrau = 99; j.v.combo.totalDeDesvios = 999;
  j.v.powerUps.coletados = 99; j.v.quase.total = 999;
  quadro(j, 12000);

  assert.equal(j.f.missoesConcluidas(), 3);
  assert.equal(j.v.missoes.sequencia, 2);
});

test("pular um dia recomeça a sequência em 1; cumprir de novo no mesmo dia não soma outra vez", () => {
  const j = comMissoes([["pontos", 0], ["nivel", 1], ["combo", 2]], { dia: "2026-12-10", sequencia: 5, ultimoDiaCompleto: "2026-12-07" });
  j.novaPartida();
  j.v.gameState.score = 99999; j.v.gameState.nivel = 99; j.v.combo.melhorDegrau = 99;
  quadro(j);

  assert.equal(j.v.missoes.sequencia, 1);

  j.f.concluirMissao({ concluida: false, estrelas: 0, id: "pontos" });
  assert.equal(j.v.missoes.sequencia, 1, "mesmo dia: não soma");
});

test("o último aviso do dia é o de 'todas as missões' e os avisos saem um de cada vez", () => {
  const j = comMissoes([["pontos", 0], ["nivel", 1], ["combo", 2]]);
  j.novaPartida();
  j.v.gameState.score = 99999; j.v.gameState.nivel = 99; j.v.combo.melhorDegrau = 99;
  quadro(j);

  const vistos = [];
  for (let i = 0; i < 4000 && vistos.length < 3; i++) {
    quadro(j);
    const ultimo = vistos[vistos.length - 1];
    if (j.v.avisoDeMissao.quadros > 0 && (!ultimo || ultimo.id !== j.v.avisoDeMissao.id || ultimo.todas !== j.v.avisoDeMissao.todas)) {
      vistos.push({ id: j.v.avisoDeMissao.id, todas: j.v.avisoDeMissao.todas });
    }
  }

  assert.equal(vistos.length, 3);
  assert.deepEqual(vistos.map((v) => v.todas), [false, false, true]);
});

// ---------- Salvamento ----------

test("o progresso é gravado a cada ~2 s durante a partida e ao bater", () => {
  const j = comMissoes([["pontos", 0], ["nivel", 1], ["combo", 2]]);
  j.novaPartida();

  j.v.gameState.score = 400;
  quadro(j, 60);
  assert.notEqual(salvo(j).lista[0].progresso, 400, "ainda não gravou (menos de 2 s)");

  quadro(j, 70);
  assert.equal(salvo(j).lista[0].progresso, 400);

  j.v.gameState.score = 700;
  j.v.obstacles.push({ type: "carro", worldX: j.v.player.worldX, worldZ: 0 });
  j.f.finalizarMissoesDaPartida();
  assert.equal(salvo(j).lista[0].progresso, 700);
});

test("abrir o jogo de novo no mesmo dia mantém o progresso, as estrelas e a sequência", () => {
  const a = comMissoes([["pontos", 0], ["nivel", 1], ["combo", 2]], { estrelas: 4, sequencia: 2, ultimoDiaCompleto: "2026-12-05" });
  a.novaPartida();
  a.v.gameState.score = 500;
  a.f.finalizarMissoesDaPartida();

  const b = carregarJogo({ armazenamento: { retroTurboMissions: a.armazenamento.retroTurboMissions } });
  fixarDia(b, "2026-12-06");
  b.f.lerMissoesSalvas();

  assert.equal(b.v.missoes.lista[0].progresso, 500);
  assert.equal(b.v.missoes.estrelas, 4);
  assert.equal(b.v.missoes.sequencia, 2);
});

test("armazenamento com lixo ou bloqueado: o jogo abre com missões novas e sem erro", () => {
  ["isto não é json", "null", "[]", JSON.stringify({ dia: "x", lista: [{ id: "voar", meta: 1, progresso: 0, concluida: false, nivel: 0 }, 1, 2], estrelas: "muitas" })].forEach((ruim) => {
    const j = carregarJogo({ armazenamento: { retroTurboMissions: ruim } });

    assert.equal(j.v.missoes.lista.length, 3, ruim);
    assert.ok(j.v.missoes.lista.every((m) => j.v.MISSOES.tipos[m.id]));
    assert.equal(j.v.missoes.estrelas, 0);
  });

  const quebrado = carregarJogo({ armazenamentoQuebrado: true });
  quebrado.novaPartida();
  assert.doesNotThrow(() => { quebrado.v.gameState.score = 5000; quadro(quebrado, 5); quebrado.f.finalizarMissoesDaPartida(); });
  assert.equal(quebrado.v.missoes.lista.length, 3);
});

test("estrelas negativas ou quebradas no armazenamento viram números válidos", () => {
  const j = comMissoes(TRES, {});
  const base = salvo(j);
  const k = carregarJogo({ armazenamento: { retroTurboMissions: JSON.stringify({ ...base, estrelas: -5, sequencia: 2.7, ultimoDiaCompleto: 9 }) } });

  assert.equal(k.v.missoes.estrelas, 0);
  assert.equal(k.v.missoes.sequencia, 2);
  assert.equal(k.v.missoes.ultimoDiaCompleto, null);
});

// ---------- Tela e menu ----------

test("o botão do menu mostra quantas missões foram cumpridas, nos três idiomas", () => {
  const j = comMissoes([["pontos", 0], ["nivel", 1], ["combo", 2]]);
  j.f.iniciarMissoes?.();

  assert.equal(j.elementos.missionsBtn.textContent, "MISSÕES: 0/3");

  j.v.missoes.lista[0].concluida = true;
  j.f.abrirMissoes();
  assert.equal(j.elementos.missionsBtn.textContent, "MISSÕES: 1/3");

  j.f.definirIdioma("en");
  assert.equal(j.elementos.missionsBtn.textContent, "MISSIONS: 1/3");
  j.f.definirIdioma("es");
  assert.equal(j.elementos.missionsBtn.textContent, "MISIONES: 1/3");
});

test("a tela lista as 3 missões com texto, meta e estrelas, e mostra estrelas e dias seguidos", () => {
  const j = comMissoes([["pontos", 0], ["desvios", 1], ["tempo", 2]], { estrelas: 9, sequencia: 3, ultimoDiaCompleto: "2026-12-06" });
  j.f.abrirMissoes();

  assert.equal(j.elementos.missionsScreen.classList.contains("hidden"), false);
  // (o DOM de teste não esvazia a lista ao refazer; vale o que foi desenhado por último)
  const itens = j.elementos.missionsList.children.slice(-3);
  assert.equal(itens.length, 3);
  assert.match(j.elementos.missionsInfo.textContent, /Estrelas: 9/);
  assert.match(j.elementos.missionsInfo.textContent, /Dias seguidos: 3/);

  const textos = JSON.stringify(itens, (k, v) => (k === "pai" ? undefined : v));
  assert.match(textos, /Faça 1000 pontos em uma partida/);
  assert.match(textos, /Desvie de 60 obstáculos hoje/);
  assert.match(textos, /Dirija por 10 min hoje/, "tempo é mostrado em minutos");
});

test("clicar em MISSÕES abre a tela e VOLTAR fecha", () => {
  const j = comMissoes(TRES);

  clicar(j, "missionsBtn");
  assert.equal(j.elementos.missionsScreen.classList.contains("hidden"), false);

  clicar(j, "closeMissionsBtn");
  assert.equal(j.elementos.missionsScreen.classList.contains("hidden"), true);
});

test("o resumo do Game Over conta as missões cumpridas na partida (e some se nenhuma)", () => {
  const j = comMissoes([["pontos", 0], ["nivel", 1], ["combo", 2]]);
  j.novaPartida();

  assert.equal(j.f.resumoDeMissoes(), "");

  j.v.gameState.score = 99999;
  quadro(j);
  assert.equal(j.f.resumoDeMissoes(), "Missões cumpridas: 1");
  assert.match(j.f.resumoDaPartida(), /Missões cumpridas: 1/);

  j.f.iniciarPartida();
  assert.equal(j.f.resumoDeMissoes(), "", "partida nova: contagem zera");
});

test("o aviso na tela desenha sem erro, sozinho e junto do aviso de carro", () => {
  const j = comMissoes([["pontos", 0], ["nivel", 1], ["combo", 2]]);
  j.novaPartida();
  j.v.gameState.score = 99999;
  quadro(j);

  assert.doesNotThrow(() => j.f.desenharAvisoDeMissao());

  j.v.avisoDeCarro.id = "cobalto";
  j.v.avisoDeCarro.quadros = 200;
  assert.doesNotThrow(() => j.f.desenharAvisoDeMissao());
});

// ---------- O jogo continua igual ----------

test("missões só leem: pontuação, velocidade e hitbox ficam como antes", () => {
  const sem = carregarJogo();
  const com = comMissoes([["pontos", 0], ["nivel", 1], ["combo", 2]]);

  [sem, com].forEach((j) => {
    j.novaPartida();
    for (let q = 0; q < 600; q++) { j.v.obstacles.length = 0; j.f.simular(1, 1000 + q * (1000 / 60)); }
  });

  assert.equal(com.v.gameState.score, sem.v.gameState.score);
  assert.equal(com.v.gameState.gameSpeed, sem.v.gameState.gameSpeed);
  assert.equal(com.v.HITBOX_WIDTH_FACTOR, 0.84);
});

test("os scripts novos estão no index.html na ordem certa e com a mesma versão", () => {
  const html = lerArquivo("index.html");
  const pos = (s) => html.indexOf(s);

  assert.ok(pos("js/missoes/parametros.js") < pos("js/missoes/estado.js"));
  assert.ok(pos("js/missoes/estado.js") < pos("js/missoes/progresso.js"));
  assert.ok(pos("js/tela-inicial/carros.js") < pos("js/tela-inicial/missoes.js"));
  assert.match(html, /css\/estilos\/missoes\.css\?v=/);
  assert.equal(new Set([...html.matchAll(/\?v=([\d.]+)/g)].map((m) => m[1])).size, 1, "uma versão só em todo o index");
});
