// Versão 4.4.0 — som de motor (js/audio/motor/): sintetizado, acompanha a velocidade, as marchas e o turbo.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { lerPasta } = require("./helpers/ler-pasta");
const path = require("node:path");
const { carregarJogo, RAIZ } = require("./helpers/carregar-jogo");
const { novoJogo } = require("./helpers/apoio");

const kmhDeBase = (j, base) => base * j.avaliar("KMH_PER_SPEED");

// Roda n quadros da lógica do jogo, com o carro intocável (o robô não dirige)
function rodar(j, n, base) {
  if (base !== undefined) { j.v.gameState.baseSpeed = base; }
  j.v.powerUps.invulneravel = 1e9;
  for (let q = 0; q < n; q++) j.f.simular(1, 1000 + q * (1000 / 60));
}

test("motor — o arquivo está no index.html, depois do sintetizador, e não usa arquivo de áudio", () => {
  const j = carregarJogo();
  const i = j.scripts.indexOf("js/audio/motor/ajuste.js");
  assert.ok(i > j.scripts.indexOf("js/audio/sintetizador.js"), "carrega depois do sintetizador");
  assert.ok(i < j.scripts.indexOf("js/inicio/pronto.js"));
  assert.ok(j.scripts.indexOf("js/audio/motor/controle.js") > i, "controle depois dos números e do grafo");
  const codigo = lerPasta("js/audio/motor");
  assert.ok(!/new Audio|\.mp3/.test(codigo), "motor 100% sintetizado");
});

test("motor — a rotação SOBE com a velocidade dentro de cada marcha (nunca desce ao acelerar)", () => {
  const j = carregarJogo();
  for (let marcha = 0; marcha < 4; marcha++) {
    const limite = j.avaliar(`AJUSTE_DO_MOTOR.marchas[${marcha}]`);
    let anterior = 0;
    for (let kmh = 0; kmh <= limite; kmh += 5) {
      const rpm = j.f.rotacaoDoMotor(kmh, marcha);
      assert.ok(rpm >= anterior - 1e-9, `marcha ${marcha} a ${kmh} km/h: ${rpm} < ${anterior}`);
      anterior = rpm;
    }
  }
});

test("motor — as marchas crescem com a velocidade e têm histerese (não ficam trocando)", () => {
  const j = carregarJogo();
  const [m1, m2, m3] = [0, 1, 2].map((i) => j.avaliar(`AJUSTE_DO_MOTOR.marchas[${i}]`));

  assert.equal(j.f.escolherMarcha(10, 0), 0);
  assert.equal(j.f.escolherMarcha(m1 + 1, 0), 1);
  assert.equal(j.f.escolherMarcha(m2 + 1, 1), 2);
  assert.equal(j.f.escolherMarcha(m3 + 1, 2), 3);
  assert.equal(j.f.escolherMarcha(5000, 0), 3, "nunca passa da última marcha");

  // Logo abaixo do limite, quem já está na marcha seguinte continua nela
  assert.equal(j.f.escolherMarcha(m1 - 2, 1), 1);
  // Bem abaixo, reduz
  assert.equal(j.f.escolherMarcha(m1 * 0.5, 1), 0);
});

test("motor — a corrida normal (120 a 288 km/h) fica numa só marcha: o som sobe sem parar, sem 'pulos'", () => {
  const j = carregarJogo();
  let marcha = j.f.escolherMarcha(120, 1);
  for (let kmh = 120; kmh <= 288; kmh += 2) {
    marcha = j.f.escolherMarcha(kmh, marcha);
    assert.equal(marcha, 1, `${kmh} km/h`);
  }
});

test("motor — a frequência dos disparos acompanha a rotação (4 cilindros: rpm/60 × 2)", () => {
  const j = carregarJogo();
  assert.equal(j.f.frequenciaDeDisparo(3000), 100);
  assert.equal(j.f.frequenciaDeDisparo(6000), 200);
  assert.ok(j.f.frequenciaDeDisparo(900) < j.f.frequenciaDeDisparo(6000));
});

test("motor — a rotação fica entre a marcha lenta e o limite, e a fração vai de 0 a 1", () => {
  const j = carregarJogo();
  const { marchaLenta, rotacaoMaxima } = JSON.parse(JSON.stringify(j.avaliar("AJUSTE_DO_MOTOR")));
  assert.equal(j.f.rotacaoDoMotor(0, 1), marchaLenta);
  assert.ok(j.f.rotacaoDoMotor(99999, 1) <= rotacaoMaxima * 1.02 + 1e-9);
  assert.equal(j.f.fracaoDeRotacao(marchaLenta), 0);
  assert.equal(j.f.fracaoDeRotacao(rotacaoMaxima), 1);
});

test("motor — a forma de onda tem harmônicos e a saturação é suave e simétrica", () => {
  const j = carregarJogo();
  const { real, imag } = j.f.harmonicosDoMotor();
  assert.equal(real.length, imag.length);
  assert.ok(real.length > 20, "vários harmônicos: som encorpado, não um 'bip'");

  const curva = j.f.curvaDeSaturacao(257);
  assert.ok(Math.abs(curva[0] + 1) < 1e-6 && Math.abs(curva[256] - 1) < 1e-6);
  assert.ok(Math.abs(curva[128]) < 1e-6, "zero no centro");
});

test("motor — com o som ligado, a partida liga o motor e ele acompanha a velocidade e as marchas", () => {
  const j = novoJogo();
  j.f.iniciarPartida();
  assert.equal(j.v.gerenciadorAudio.mudo, false);
  assert.equal(j.avaliar("somDoMotor.no"), null);

  rodar(j, 5, 5);
  assert.ok(j.avaliar("somDoMotor.no !== null"), "motor ligado");
  assert.equal(j.avaliar("somDoMotor.no.osciladores.length"), 4, "3 vozes + assobio do turbo");

  rodar(j, 300, 5);
  const rpmNormal = j.avaliar("somDoMotor.rpm");
  rodar(j, 300, 9);
  const rpmRapido = j.avaliar("somDoMotor.rpm");
  assert.ok(rpmRapido > rpmNormal, `mais rápido = mais rotação (${rpmNormal} → ${rpmRapido})`);

  // Marcha lenta ao ligar: parte baixo e sobe (não nasce já no máximo)
  const k = novoJogo();
  k.f.iniciarPartida();
  rodar(k, 1, 5);
  assert.ok(k.avaliar("somDoMotor.rpm") < rpmNormal);
});

test("motor — o turbo troca o assobio da turbina e muda a marcha em velocidades altas", () => {
  const j = novoJogo();
  j.f.iniciarPartida();
  rodar(j, 200, 12);
  assert.equal(j.avaliar("somDoMotor.turboAtivo"), false);

  j.v.gameState.isTurboActive = true;
  j.v.gameState.turboEnergy = 100;
  rodar(j, 120, 12);
  assert.equal(j.avaliar("somDoMotor.turboAtivo"), true);
  assert.ok(j.avaliar("somDoMotor.marcha") >= 2, "o turbo passa de 400 km/h: marchas altas");
});

test("motor — som desligado nas opções: nenhum motor é criado", () => {
  const j = novoJogo();
  j.armazenamento.retroTurboOptions = JSON.stringify({ sound: false });
  j.v.gerenciadorAudio.inicializar();
  j.f.iniciarPartida();
  rodar(j, 60, 5);
  assert.equal(j.avaliar("somDoMotor.no"), null);
  assert.equal(j.audio.osciladores, 0);
  assert.equal(j.audio.contextos, 0);
});

test("motor — silenciar no meio da partida derruba o motor; religar o traz de volta do começo", () => {
  const j = novoJogo();
  j.f.iniciarPartida();
  rodar(j, 120, 7);
  assert.ok(j.avaliar("somDoMotor.no !== null"));

  j.armazenamento.retroTurboOptions = JSON.stringify({ sound: false });
  j.v.gerenciadorAudio.ativarMudo(true);
  assert.equal(j.avaliar("somDoMotor.no"), null);
  rodar(j, 30, 7);
  assert.equal(j.avaliar("somDoMotor.no"), null, "mudo: não religa sozinho");

  j.armazenamento.retroTurboOptions = JSON.stringify({ sound: true });
  j.v.gerenciadorAudio.ativarMudo(false);
  rodar(j, 5, 7);
  assert.ok(j.avaliar("somDoMotor.no !== null"));
});

test("motor — pausar derruba o motor mas guarda a rotação; continuar liga de onde parou", () => {
  const j = novoJogo();
  j.f.iniciarPartida();
  rodar(j, 400, 8);
  const rpm = j.avaliar("somDoMotor.rpm");
  assert.ok(rpm > 1500);

  j.f.pausarJogo();
  assert.equal(j.avaliar("somDoMotor.no"), null, "pausado: sem motor");
  assert.equal(j.avaliar("somDoMotor.rpm"), rpm, "rotação guardada");

  j.f.continuarJogo();
  rodar(j, 3, 8);
  assert.ok(j.avaliar("somDoMotor.no !== null"));
  assert.ok(Math.abs(j.avaliar("somDoMotor.rpm") - rpm) < rpm * 0.1, "volta perto de onde estava");
});

test("motor — a batida e o Game Over desligam o motor (e a próxima partida recomeça da marcha lenta)", () => {
  const j = novoJogo();
  j.f.iniciarPartida();
  rodar(j, 200, 8);
  assert.ok(j.avaliar("somDoMotor.no !== null"));

  j.v.powerUps.invulneravel = 0;
  j.f.iniciarBatida({});
  assert.equal(j.avaliar("somDoMotor.no"), null);
  assert.equal(j.avaliar("somDoMotor.rpm"), 0, "reiniciado");

  j.f.iniciarPartida();
  assert.equal(j.avaliar("somDoMotor.rpm"), 0);
});

test("motor — sair para o menu e reiniciar desligam o motor", () => {
  const j = novoJogo();
  j.f.iniciarPartida();
  rodar(j, 100, 6);
  j.f.sairParaMenu();
  assert.equal(j.avaliar("somDoMotor.no"), null);

  j.f.iniciarPartida();
  rodar(j, 100, 6);
  j.f.resetGame();
  assert.equal(j.avaliar("somDoMotor.no"), null);
});

test("motor — NÃO mexe no Math.random do jogo (a sequência de uma partida com semente é idêntica)", () => {
  const sorteios = (comMotor) => {
    const j = novoJogo();
    j.v.gerenciadorAudio.inicializar();
    if (!comMotor) j.avaliar("somDoMotor.indisponivel = true");   // som LIGADO nos dois casos; só o motor muda
    j.semente(777);
    j.f.iniciarPartida();
    for (let q = 0; q < 900; q++) {
      j.v.gameState.isTurboActive = q % 300 < 80;      // inclui soltar o turbo (o "pshhh")
      rodar(j, 1);
    }
    return JSON.stringify([j.v.obstacles.map((o) => [o.type, +o.worldX.toFixed(4)]), Math.floor(j.v.gameState.score)]);
  };
  assert.equal(sorteios(true), sorteios(false));
});

test("motor — se o áudio falhar no meio, o jogo segue sem som de motor (sem erro)", () => {
  const j = novoJogo();
  j.f.iniciarPartida();
  j.avaliar("AudioContext = undefined; window.AudioContext = undefined; window.webkitAudioContext = undefined; contextoDeAudio = null;");
  rodar(j, 30, 5);
  assert.equal(j.avaliar("falhasDoJogo.length"), 0);
  assert.equal(j.avaliar("somDoMotor.no"), null);
});

test("motor — o volume geral é moderado (abaixo da batida) e os sons em arquivo ficam como estavam", () => {
  const j = carregarJogo();
  assert.ok(j.avaliar("AJUSTE_DO_MOTOR.volume") <= 0.15);
  assert.equal(j.avaliar("AJUSTE_DE_SOM.batida.volume"), 0.4);
  assert.equal(j.avaliar("AJUSTE_DE_SOM.freada.volume"), 0.18);
  assert.equal(j.avaliar("AJUSTE_DE_SOM.sirene.volumeMaximo"), 0.4);
});
