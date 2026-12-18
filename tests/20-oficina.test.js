// Versão 4.5.0 — Oficina: moedas, upgrades de motor/pneus/velocidade e aparência (pintura, rodas, neon),
// tudo por carro (js/upgrades/ + js/tela-inicial/oficina.js).
const test = require("node:test");
const assert = require("node:assert/strict");
const { carregarJogo } = require("./helpers/carregar-jogo");
const { novoJogo } = require("./helpers/apoio");

const TODOS = { retroTurboCarsUnlocked: JSON.stringify(["rubro", "cobalto", "solar", "viper", "fantasma", "noturno"]) };
const plano = (x) => JSON.parse(JSON.stringify(x));

function comMoedas(j, n) {
  j.avaliar(`oficina.moedas = ${n}`);
}

function rodar(j, n, base) {
  if (base !== undefined) j.v.gameState.baseSpeed = base;
  j.v.powerUps.invulneravel = 1e9;
  for (let q = 0; q < n; q++) j.f.simular(1, 1000 + q * (1000 / 60));
}

// ============================================================
// 1. Sem upgrades, o jogo é o de sempre
// ============================================================

test("oficina — sem upgrades todos os fatores valem 1 (o jogo de sempre) e as moedas começam em zero", () => {
  const j = carregarJogo();
  const e = plano(j.f.efeitosDoCarro("rubro"));

  Object.entries(e).forEach(([nome, valor]) => assert.equal(valor, 1, nome));
  assert.equal(j.f.moedasDisponiveis(), 0);
  assert.equal(j.f.efeitoDeUpgrade("consumoDoTurbo"), 1);
});

test("oficina — a hitbox, a pontuação por quadro e a física de base não dependem de upgrades", () => {
  const j = carregarJogo({ armazenamento: { ...TODOS } });
  assert.equal(j.v.HITBOX_WIDTH_FACTOR, 0.84);

  const rodarPartida = (nivel) => {
    const k = carregarJogo({ armazenamento: { ...TODOS } });
    k.avaliar(`dadosDoCarro("rubro").motor = ${nivel}; dadosDoCarro("rubro").pneus = ${nivel}`);
    k.semente(5);
    k.f.iniciarPartida();
    k.semente(5);
    for (let q = 0; q < 600; q++) { k.v.powerUps.invulneravel = 1e9; k.f.simular(1, 1000 + q * (1000 / 60)); }
    return Math.floor(k.v.gameState.score);
  };

  assert.equal(rodarPartida(0), rodarPartida(5), "motor e pneus não mexem na pontuação");
});

// ============================================================
// 2. Compra de upgrades
// ============================================================

test("oficina — os custos sobem a cada nível e há 5 níveis por upgrade", () => {
  const j = carregarJogo();
  const custos = plano(j.avaliar("UPGRADES.custos"));

  assert.equal(j.avaliar("UPGRADES.niveisMaximos"), 5);
  assert.equal(custos.length, 5);
  for (let i = 1; i < custos.length; i++) assert.ok(custos[i] > custos[i - 1]);
  assert.equal(j.f.custoDoProximoNivel("rubro", "motor"), custos[0]);
});

test("oficina — melhorar sem moedas é recusado e não muda nada", () => {
  const j = carregarJogo();
  const r = j.f.melhorarUpgrade("rubro", "motor");

  assert.deepEqual(plano(r), { ok: false, motivo: "saldo" });
  assert.equal(j.f.nivelDoUpgrade("rubro", "motor"), 0);
});

test("oficina — com moedas, melhorar desconta o preço, sobe um nível e fica salvo", () => {
  const j = carregarJogo();
  comMoedas(j, 1000);
  const custo = j.f.custoDoProximoNivel("rubro", "pneus");

  const r = j.f.melhorarUpgrade("rubro", "pneus");
  assert.equal(r.ok, true);
  assert.equal(r.nivel, 1);
  assert.equal(j.f.moedasDisponiveis(), 1000 - custo);

  const salvo = JSON.parse(j.armazenamento.retroTurboGarage);
  assert.equal(salvo.carros.rubro.pneus, 1);
  assert.equal(salvo.moedas, 1000 - custo);
});

test("oficina — o nível máximo é 5 e acima dele a compra é recusada", () => {
  const j = carregarJogo();
  comMoedas(j, 100000);

  for (let i = 0; i < 5; i++) assert.equal(j.f.melhorarUpgrade("rubro", "velocidade").ok, true);

  assert.equal(j.f.nivelDoUpgrade("rubro", "velocidade"), 5);
  assert.equal(j.f.custoDoProximoNivel("rubro", "velocidade"), null);
  assert.deepEqual(plano(j.f.melhorarUpgrade("rubro", "velocidade")), { ok: false, motivo: "maximo" });
});

test("oficina — tipo ou carro inválido, ou carro bloqueado, não compram nada", () => {
  const j = carregarJogo();
  comMoedas(j, 5000);

  assert.equal(j.f.melhorarUpgrade("rubro", "foguete").ok, false);
  assert.equal(j.f.melhorarUpgrade("nao-existe", "motor").ok, false);
  assert.equal(j.f.melhorarUpgrade("cobalto", "motor").ok, false, "cobalto ainda está bloqueado");
  assert.equal(j.f.moedasDisponiveis(), 5000);
});

test("oficina — os upgrades são POR CARRO: o do Rubro não vale no Cobalto", () => {
  const j = carregarJogo({ armazenamento: { ...TODOS } });
  comMoedas(j, 5000);
  j.f.melhorarUpgrade("rubro", "motor");

  assert.equal(j.f.nivelDoUpgrade("rubro", "motor"), 1);
  assert.equal(j.f.nivelDoUpgrade("cobalto", "motor"), 0);

  assert.ok(j.f.efeitoDeUpgrade("consumoDoTurbo") < 1, "carro escolhido (Rubro) com motor melhorado");
  j.f.definirCarro("cobalto");
  assert.equal(j.f.efeitoDeUpgrade("consumoDoTurbo"), 1, "trocar de carro volta ao jogo de sempre");
  j.f.definirCarro("rubro");
  assert.ok(j.f.efeitoDeUpgrade("consumoDoTurbo") < 1);
});

// ============================================================
// 3. Efeitos no jogo
// ============================================================

test("oficina — os fatores crescem de forma linear com o nível (nível 5 = o limite combinado)", () => {
  const j = carregarJogo();
  j.avaliar('dadosDoCarro("rubro").motor = 5; dadosDoCarro("rubro").pneus = 5; dadosDoCarro("rubro").velocidade = 5');
  const e = plano(j.f.efeitosDoCarro("rubro"));

  assert.ok(Math.abs(e.consumoDoTurbo - 0.65) < 1e-9);
  assert.ok(Math.abs(e.recargaDoTurbo - 1.6) < 1e-9);
  assert.ok(Math.abs(e.controleLateral - 1.2) < 1e-9);
  assert.ok(Math.abs(e.aderencia - 0.6) < 1e-9);
  assert.ok(Math.abs(e.aceleracao - 1.5) < 1e-9);
  assert.ok(Math.abs(e.velocidadeMaxima - 1.2) < 1e-9);
  assert.ok(Math.abs(e.forcaDoTurbo - 1.1) < 1e-9);
  assert.ok(Math.abs(e.bonusDeMoedas - 1.2) < 1e-9);
});

test("oficina — motor: o turbo gasta MENOS energia e recarrega MAIS rápido", () => {
  const medir = (nivel) => {
    const j = novoJogo();
    j.avaliar(`dadosDoCarro("rubro").motor = ${nivel}`);
    j.f.iniciarPartida();
    j.v.powerUps.invulneravel = 1e9;

    j.v.gameState.turboEnergy = 100;
    j.v.gameState.isTurboActive = true;
    j.f.simular(1, 1000);
    const gasto = 100 - j.v.gameState.turboEnergy;

    j.v.gameState.isTurboActive = false;
    j.v.gameState.turboEnergy = 50;
    j.f.simular(1, 1000 + 1000 / 60);
    return { gasto, recarga: j.v.gameState.turboEnergy - 50 };
  };

  const base = medir(0);
  const forte = medir(5);

  assert.ok(Math.abs(base.gasto - 0.45) < 1e-9, "base: 0,45 por quadro");
  assert.ok(Math.abs(base.recarga - 0.18) < 1e-9, "base: 0,18 por quadro");
  assert.ok(forte.gasto < base.gasto * 0.7);
  assert.ok(forte.recarga > base.recarga * 1.5);
});

test("oficina — pneus: o carro anda mais para os lados e derrapa menos tempo no óleo", () => {
  const andar = (nivel) => {
    const j = novoJogo();
    j.avaliar(`dadosDoCarro("rubro").pneus = ${nivel}`);
    j.f.iniciarPartida();
    j.v.powerUps.invulneravel = 1e9;
    const antes = j.v.player.worldX;
    j.v.input.right = true;
    j.f.moverJogador(1);
    return j.v.player.worldX - antes;
  };

  assert.ok(andar(5) > andar(0) * 1.15);

  const duracao = (nivel) => {
    const j = novoJogo();
    j.avaliar(`dadosDoCarro("rubro").pneus = ${nivel}`);
    j.f.iniciarPartida();
    j.f.iniciarDerrapagem();
    return j.v.player.derrapagem;
  };

  assert.equal(duracao(0), 70);
  assert.ok(duracao(5) <= 70 * 0.61);
});

test("oficina — velocidade: acelera mais depressa e o limite de velocidade é maior", () => {
  const rodarAte = (nivel, quadros) => {
    const j = novoJogo();
    j.avaliar(`dadosDoCarro("rubro").velocidade = ${nivel}`);
    j.f.iniciarPartida();
    j.v.gameState.baseSpeed = 5;
    for (let q = 0; q < quadros; q++) { j.v.powerUps.invulneravel = 1e9; j.v.gameState.baseSpeed = Math.min(j.v.gameState.baseSpeed, 1e9); j.f.simular(1, 1000 + q * (1000 / 60)); }
    return j.v.gameState.baseSpeed;
  };

  const base = rodarAte(0, 300) - 5;
  const forte = rodarAte(5, 300) - 5;
  assert.ok(forte > base * 1.4, `acelera mais: ${base} → ${forte}`);

  const topo = (nivel) => {
    const j = novoJogo();
    j.avaliar(`dadosDoCarro("rubro").velocidade = ${nivel}`);
    j.f.iniciarPartida();
    j.v.gameState.baseSpeed = 100;
    j.v.powerUps.invulneravel = 1e9;
    j.f.simular(1, 1000);
    return j.v.gameState.baseSpeed;
  };

  assert.equal(topo(0), 12);
  assert.ok(Math.abs(topo(5) - 14.4) < 1e-9);
});

test("oficina — motor: o som do motor fica mais cheio com o upgrade (volume e brilho)", () => {
  const j = novoJogo();
  j.avaliar('dadosDoCarro("rubro").motor = 5');
  assert.ok(Math.abs(j.f.efeitoDeUpgrade("somDoMotor") - 1.25) < 1e-9);
});

// ============================================================
// 4. Aparência
// ============================================================

test("oficina — o visual de sempre vem de graça e os demais têm preço", () => {
  const j = carregarJogo();

  assert.equal(j.f.aparenciaEmUso("rubro", "pintura"), "original");
  assert.equal(j.f.aparenciaEmUso("rubro", "roda"), "padrao");
  assert.equal(j.f.aparenciaEmUso("rubro", "neon"), "nenhum");
  assert.equal(j.f.precoDaAparencia("rubro", "pintura", "original"), 0);
  assert.equal(j.f.precoDaAparencia("rubro", "pintura", "gelo"), 150);
  assert.equal(j.f.precoDaAparencia("rubro", "roda", "branca"), 200);
  assert.equal(j.f.precoDaAparencia("rubro", "neon", "rosa"), 300);
});

test("oficina — comprar uma aparência desconta as moedas; usar só vale para o que já é seu", () => {
  const j = carregarJogo();

  assert.equal(j.f.usarAparencia("rubro", "neon", "rosa").ok, false, "não comprou");
  assert.deepEqual(plano(j.f.comprarAparencia("rubro", "neon", "rosa")), { ok: false, motivo: "saldo" });

  comMoedas(j, 400);
  assert.equal(j.f.comprarAparencia("rubro", "neon", "rosa").ok, true);
  assert.equal(j.f.moedasDisponiveis(), 100);
  assert.deepEqual(plano(j.f.comprarAparencia("rubro", "neon", "rosa")), { ok: false, motivo: "ja" }, "não paga duas vezes");

  assert.equal(j.f.usarAparencia("rubro", "neon", "rosa").ok, true);
  assert.equal(j.f.aparenciaEmUso("rubro", "neon"), "rosa");
  assert.equal(j.f.precoDaAparencia("rubro", "neon", "rosa"), 0, "já é do jogador");
});

test("oficina — a aparência é por carro e nada é gratuito por engano", () => {
  const j = carregarJogo({ armazenamento: { ...TODOS } });
  comMoedas(j, 1000);
  j.f.comprarAparencia("rubro", "pintura", "gelo");
  j.f.usarAparencia("rubro", "pintura", "gelo");

  assert.equal(j.f.aparenciaEmUso("cobalto", "pintura"), "original");
  assert.equal(j.f.aparenciaComprada("cobalto", "pintura", "gelo"), false);
  assert.equal(j.f.precoDaAparencia("cobalto", "pintura", "gelo"), 150);
});

test("oficina — a pintura troca a paleta do carro; a original mantém a paleta de sempre", () => {
  const j = carregarJogo();
  const rubro = j.f.buscarCarro("rubro");

  assert.equal(j.f.carroComAparencia(rubro).paleta, rubro.paleta, "original = a mesma paleta, intacta");
  assert.equal(j.f.carroComAparencia(rubro).rodas, null);
  assert.equal(j.f.carroComAparencia(rubro).neon, null);

  const gelo = j.f.carroComAparencia(rubro, { pintura: "gelo", roda: "ciano", neon: "verde" });
  assert.notEqual(gelo.paleta, rubro.paleta);
  assert.ok(gelo.paleta.corpo.every((c) => c.startsWith("hsl(192")), "corpo no matiz da pintura");
  assert.equal(gelo.rodas, "#19e6ff");
  assert.equal(gelo.neon, "60,255,120");
  assert.equal(gelo.id, "rubro");

  assert.equal(j.f.carroComAparencia(rubro, { pintura: "gelo" }), j.f.carroComAparencia(rubro, { pintura: "gelo" }), "cache");
});

test("oficina — o carro na pista usa a aparência comprada, com neon e faixa nas rodas", () => {
  const j = carregarJogo();
  comMoedas(j, 1000);
  ["roda:vermelha", "neon:ciano", "pintura:rosa"].forEach((x) => {
    const [cat, op] = x.split(":");
    j.f.comprarAparencia("rubro", cat, op);
    j.f.usarAparencia("rubro", cat, op);
  });

  j.f.iniciarPartida();
  j.ctx2d.__chamadas.fill = 0;
  j.f.drawPlayer();
  assert.ok(j.ctx2d.__chamadas.fill > 20, "desenhou o carro");

  const visual = j.f.carroComAparencia(j.f.carroAtual());
  assert.equal(visual.neon, "60,255,120".replace("60,255,120", "0,229,255"));
  assert.equal(visual.rodas, "#ff3050");
  assert.ok(visual.paleta.corpo[0].startsWith("hsl(326"));
});

// ============================================================
// 5. Moedas da partida
// ============================================================

// As missões do dia são sorteadas pela DATA: em certos dias uma delas é fácil o bastante para ser cumprida sozinha
// (por exemplo "jogar 2 partidas", que estes testes cumprem ao iniciar a partida), e isso somava +15 moedas do nada. Aqui as metas ficam impossíveis, para o teste
// medir só o que ele quer medir (pontos, missões que o próprio teste marca e bônus do upgrade).
function fixarMissoesDoDia(j) {
  j.avaliar("missoes.lista.forEach((m) => { m.meta = 1e12; m.progresso = 0; m.concluida = false; })");
  j.avaliar("missoesCumpridasNaPartida = 0; filaDeAvisosDeMissao.length = 0");
}

test("moedas — 1 a cada 20 pontos e 15 por missão cumprida, com o bônus do upgrade de velocidade", () => {
  const j = novoJogo();
  j.f.iniciarPartida();
  fixarMissoesDoDia(j);

  j.v.gameState.score = 2000;
  assert.equal(j.f.moedasDaPartida(), 100);

  j.avaliar("missoesCumpridasNaPartida = 2");
  assert.equal(j.f.moedasDaPartida(), 130);

  j.avaliar('dadosDoCarro("rubro").velocidade = 5');
  assert.equal(j.f.moedasDaPartida(), 156, "+20% no nível máximo");
});

test("moedas — a batida credita as moedas uma vez e o resumo do Game Over mostra o ganho", () => {
  const j = novoJogo();
  j.f.iniciarPartida();
  fixarMissoesDoDia(j);
  j.v.gameState.score = 1000;

  j.f.iniciarBatida({});
  assert.equal(j.f.moedasDisponiveis(), 50);
  assert.match(j.f.resumoDaPartida(), /Moedas ganhas: 50/);

  assert.equal(j.f.concederMoedasDaPartida(), 0, "chamar de novo não paga duas vezes");
  assert.equal(j.f.moedasDisponiveis(), 50);
  assert.equal(JSON.parse(j.armazenamento.retroTurboGarage).moedas, 50);
});

test("moedas — continuar a corrida e bater de novo paga só a diferença", () => {
  const j = novoJogo();
  j.f.iniciarPartida();
  fixarMissoesDoDia(j);

  j.v.gameState.score = 1000;
  j.f.iniciarBatida({});
  assert.equal(j.f.moedasDisponiveis(), 50);

  j.v.gameState.score = 1600;
  j.f.iniciarBatida({});
  assert.equal(j.f.moedasDisponiveis(), 80);
});

test("moedas — sair para o menu no meio da corrida também paga, e uma partida nova começa do zero", () => {
  const j = novoJogo();
  j.f.iniciarPartida();
  fixarMissoesDoDia(j);
  j.v.gameState.score = 400;
  j.f.sairParaMenu();
  assert.equal(j.f.moedasDisponiveis(), 20);

  j.f.iniciarPartida();
  fixarMissoesDoDia(j);
  assert.equal(j.f.moedasDaPartida(), 0);
  j.v.gameState.score = 200;
  j.f.sairParaMenu();
  assert.equal(j.f.moedasDisponiveis(), 30, "só as moedas da partida nova");
});

test("moedas — partida sem pontos não rende moedas e não cria linha no resumo", () => {
  const j = novoJogo();
  j.f.iniciarPartida();
  fixarMissoesDoDia(j);
  j.f.iniciarBatida({});
  assert.equal(j.f.moedasDisponiveis(), 0);
  assert.doesNotMatch(j.f.resumoDaPartida(), /Moedas/);
});

// ============================================================
// 6. Salvamento
// ============================================================

test("oficina — moedas, níveis e aparência voltam do armazenamento ao reabrir o jogo", () => {
  const a = carregarJogo();
  comMoedas(a, 2000);
  a.f.melhorarUpgrade("rubro", "motor");
  a.f.melhorarUpgrade("rubro", "motor");
  a.f.comprarAparencia("rubro", "neon", "roxo");
  a.f.usarAparencia("rubro", "neon", "roxo");

  const b = carregarJogo({ armazenamento: { ...a.armazenamento } });
  assert.equal(b.f.nivelDoUpgrade("rubro", "motor"), 2);
  assert.equal(b.f.aparenciaEmUso("rubro", "neon"), "roxo");
  assert.equal(b.f.moedasDisponiveis(), a.f.moedasDisponiveis());
});

test("oficina — dado salvo quebrado ou adulterado é corrigido sem travar o jogo", () => {
  const sujo = JSON.stringify({
    moedas: -50,
    carros: {
      rubro: { motor: 99, pneus: -3, velocidade: "abc", pintura: "inexistente", roda: "branca", neon: "rosa", comprados: { roda: ["branca", "x"], neon: "nada" } },
      fantasminha: { motor: 5 },
    },
  });
  const j = carregarJogo({ armazenamento: { retroTurboGarage: sujo } });

  assert.equal(j.f.moedasDisponiveis(), 0);
  assert.equal(j.f.nivelDoUpgrade("rubro", "motor"), 5, "acima do máximo vira o máximo");
  assert.equal(j.f.nivelDoUpgrade("rubro", "pneus"), 0);
  assert.equal(j.f.nivelDoUpgrade("rubro", "velocidade"), 0);
  assert.equal(j.f.aparenciaEmUso("rubro", "pintura"), "original");
  assert.equal(j.f.aparenciaEmUso("rubro", "roda"), "branca");
  assert.equal(j.f.aparenciaEmUso("rubro", "neon"), "nenhum", "usava uma opção que não foi comprada");
  assert.equal(j.avaliar('"fantasminha" in oficina.carros'), false);

  const quebrado = carregarJogo({ armazenamento: { retroTurboGarage: "{isto não é json" } });
  assert.equal(quebrado.f.moedasDisponiveis(), 0);
  assert.equal(carregarJogo({ armazenamentoQuebrado: true }).f.moedasDisponiveis(), 0);
});

// ============================================================
// 7. Tela da oficina
// ============================================================

function clicar(j, botao) {
  j.disparar(botao, "click", { target: botao });
}

test("tela — o botão do menu mostra as moedas e abre a Oficina (e Voltar fecha)", () => {
  const j = carregarJogo();
  comMoedas(j, 70);
  j.f.atualizarBotaoDaOficina();
  assert.equal(j.elementos.garageBtn.textContent, "OFICINA: 70 MOEDAS");

  j.disparar("document", "click", { target: { closest: () => j.elementos.garageBtn } });
  assert.equal(j.elementos.garageScreen.classList.contains("hidden"), false);
  assert.match(j.elementos.garageCoins.textContent, /Moedas: 70/);
  assert.match(j.elementos.garageCar.textContent, /RUBRO/);

  j.disparar("document", "click", { target: { closest: () => j.elementos.closeGarageBtn } });
  assert.equal(j.elementos.garageScreen.classList.contains("hidden"), true);
});

test("tela — a lista de desempenho tem motor, pneus e velocidade e o botão MELHORAR compra o próximo nível", () => {
  const j = carregarJogo();
  comMoedas(j, 500);
  j.f.abrirOficina();

  let itens = j.elementos.garageUpgrades.children.slice(-3);
  assert.equal(itens.length, 3);
  assert.deepEqual(itens.map((i) => i.children[0].children[0].textContent), ["MOTOR", "PNEUS", "VELOCIDADE"]);

  const botao = itens[0].children[itens[0].children.length - 1];
  assert.equal(botao.textContent, "MELHORAR: 100");
  clicar(j, botao);

  assert.equal(j.f.nivelDoUpgrade("rubro", "motor"), 1);
  assert.equal(j.f.moedasDisponiveis(), 400);
  assert.match(j.elementos.garageMsg.textContent, /MOTOR no nível 1!/);

  itens = j.elementos.garageUpgrades.children.slice(-3);
  assert.equal(itens[0].children[0].children[1].textContent, "Nível 1/5");
  assert.equal(itens[0].children[itens[0].children.length - 1].textContent, "MELHORAR: 220");
});

test("tela — sem moedas o botão avisa e nada é comprado", () => {
  const j = carregarJogo();
  j.f.abrirOficina();

  const item = j.elementos.garageUpgrades.children.slice(-3)[1];
  const botao = item.children[item.children.length - 1];
  assert.equal(botao.getAttribute("aria-disabled"), "true");

  clicar(j, botao);
  assert.equal(j.f.nivelDoUpgrade("rubro", "pneus"), 0);
  assert.equal(j.elementos.garageMsg.textContent, "Moedas insuficientes");
});

test("tela — no nível máximo o botão vira NÍVEL MÁXIMO e fica desativado", () => {
  const j = carregarJogo();
  j.avaliar('dadosDoCarro("rubro").motor = 5');
  j.f.abrirOficina();

  const item = j.elementos.garageUpgrades.children.slice(-3)[0];
  const botao = item.children[item.children.length - 1];
  assert.equal(botao.textContent, "NÍVEL MÁXIMO");
  assert.equal(botao.disabled, true);
});

test("tela — a aparência navega pelas opções, compra e coloca no carro; o que já é seu só pede USAR", () => {
  const j = carregarJogo();
  comMoedas(j, 1000);
  j.f.abrirOficina();

  const linha = () => j.elementos.garageLook.children.slice(-3)[2];   // neon
  const botaoDaLinha = (item) => item.children[item.children.length - 1];

  assert.equal(botaoDaLinha(linha()).textContent, "EM USO");

  // seta "próxima": SEM NEON → NEON CIANO (ainda não comprado)
  clicar(j, linha().children[1].children[2]);
  assert.equal(linha().children[1].children[1].textContent, "NEON CIANO");
  assert.equal(botaoDaLinha(linha()).textContent, "COMPRAR: 300");

  clicar(j, botaoDaLinha(linha()));
  assert.equal(j.f.aparenciaEmUso("rubro", "neon"), "ciano");
  assert.equal(j.f.moedasDisponiveis(), 700);
  assert.match(j.elementos.garageMsg.textContent, /Comprado: NEON CIANO/);
  assert.equal(botaoDaLinha(linha()).textContent, "EM USO");

  // volta para SEM NEON (já é de graça): pede USAR e não cobra nada
  clicar(j, linha().children[1].children[0]);
  assert.equal(botaoDaLinha(linha()).textContent, "USAR");
  clicar(j, botaoDaLinha(linha()));
  assert.equal(j.f.aparenciaEmUso("rubro", "neon"), "nenhum");
  assert.equal(j.f.moedasDisponiveis(), 700);
});

test("tela — a prévia é redesenhada e a Oficina funciona nos três idiomas", () => {
  const j = carregarJogo();
  j.f.abrirOficina();
  assert.ok(j.ctx2d.__chamadas.fill > 0);

  for (const idioma of ["en", "es", "pt"]) {
    j.f.definirIdioma(idioma);
    assert.ok(j.elementos.garageBtn.textContent.length > 0, idioma);
    assert.ok(j.elementos.garageCoins.textContent.length > 0, idioma);
  }

  j.f.definirIdioma("en");
  assert.equal(j.elementos.garageBtn.textContent, "GARAGE: 0 COINS");
  j.f.definirIdioma("es");
  assert.equal(j.elementos.garageBtn.textContent, "TALLER: 0 MONEDAS");
});
