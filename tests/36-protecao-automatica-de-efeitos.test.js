// Versão 4.66.0 — proteção automática: se o aparelho fica lento com efeitos completos, passa sozinho para "reduzido".
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { carregarJogo } = require("./helpers/carregar-jogo");

test("decisão — precisa da janela cheia e da mediana acima do limite", () => {
  const j = carregarJogo();
  const decidir = j.avaliar("efeitosDecidirAuto");
  const n = j.avaliar("EFEITOS_AUTO").amostras;
  const rapido = new Array(n).fill(16);
  const lento = new Array(n).fill(60);

  assert.equal(decidir(rapido), false);
  assert.equal(decidir(lento), true);
  assert.equal(decidir(lento.slice(0, n - 1)), false, "janela incompleta não decide");
  assert.equal(decidir(null), false);
  assert.equal(decidir([]), false);
});

test("decisão — poucos engasgos isolados não ligam a proteção (mediana, não média)", () => {
  const j = carregarJogo();
  const n = j.avaliar("EFEITOS_AUTO").amostras;
  const quadros = new Array(n).fill(16);

  for (let i = 0; i < 20; i++) quadros[i * 5] = 200;

  assert.equal(j.avaliar("efeitosDecidirAuto")(quadros), false);
});

test("amostragem — intervalos de aba em segundo plano zeram a janela e não contam como lentidão", () => {
  const src = fs.readFileSync("js/tela-inicial/efeitos-visuais.js", "utf8");

  assert.match(src, /dt > EFEITOS_AUTO\.pausaMs/);
  assert.match(src, /efeitosAuto\.amostras\.length = 0/);
});

test("a proteção só vale na sessão: reduz por efeitosReduzido e não grava nas opções", () => {
  const src = fs.readFileSync("js/tela-inicial/efeitos-visuais.js", "utf8");
  const opc = fs.readFileSync("js/tela-inicial/opcoes.js", "utf8");

  assert.match(src, /return e\.nivel !== "completo" \|\| e\.movimento \|\| efeitosAuto\.ativo;/);
  assert.ok(!/efeitosAuto\.ativo[^;]*salvarOpcoes|salvarOpcoes[^;]*efeitosAuto/.test(src + opc), "não salva");
  assert.ok(opc.includes("efeitosIniciarMedidor()"), "o medidor liga ao iniciar as opções");
});

test("sem requestAnimationFrame (testes) o medidor não liga e a proteção começa desligada", () => {
  const j = carregarJogo();

  j.avaliar("efeitosIniciarMedidor")();
  assert.equal(j.avaliar("efeitosAutomaticoAtivo")(), false);
});

test("o menu não conta como jogo na tela (a Corrida só conta com partida em andamento)", () => {
  const src = fs.readFileSync("js/tela-inicial/efeitos-visuais.js", "utf8");
  const i = src.indexOf("function efeitosJogoNaTela");
  const corpo = src.slice(i, i + 700);

  assert.ok(corpo.includes("partidaAtiva()"));
  assert.ok(!corpo.includes("gameCanvas"));
});
