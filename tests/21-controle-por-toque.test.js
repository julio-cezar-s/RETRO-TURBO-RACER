// Versão 4.11.0 — modo de controle por toque: tela toda, um lado ou dois botões.
const test = require("node:test");
const assert = require("node:assert/strict");
const { lerPasta } = require("./helpers/ler-pasta");
const { carregarJogo } = require("./helpers/carregar-jogo");
const fs = require("node:fs");
const path = require("node:path");

// ============================================================
// Versão 4.11.0 — modo de controle por toque: tela toda, um lado ou dois botões
// ============================================================

function partidaComToque(largura = 800) {
  const j = carregarJogo({ pointerEvents: true, janela: { largura, altura: 390, toque: true } });
  const container = j.elementos["game-container"];

  container.clientWidth = largura;
  j.f.iniciarPartida();
  j.quadros.pendentes.length = 0;

  const NA_PISTA = { closest: () => null };

  return {
    j,
    descer: (id, x, alvo = NA_PISTA) => j.disparar(container, "pointerdown", { pointerId: id, pointerType: "touch", clientX: x, target: alvo, button: 0 }),
    mover: (id, x) => j.disparar(container, "pointermove", { pointerId: id, pointerType: "touch", clientX: x }),
    subir: (id) => j.disparar("janela", "pointerup", { pointerId: id, pointerType: "touch" }),
    dir: () => [j.v.input.left, j.v.input.right],
  };
}

test("controle — o padrão continua sendo a tela toda dividida ao meio", () => {
  const t = partidaComToque();

  assert.equal(t.j.avaliar("controleToque.modo"), "tela");
  t.descer(1, 100);
  assert.deepEqual(t.dir(), [true, false]);
  t.subir(1);
  t.descer(2, 700);
  assert.deepEqual(t.dir(), [false, true]);
});

test("controle — um lado: só vale dentro da metade escolhida, que se divide de novo ao meio", () => {
  const t = partidaComToque(800);

  t.j.avaliar('definirControle("lado", "direito")');

  t.descer(1, 100);                                      // fora da zona: nada
  assert.deepEqual(t.dir(), [false, false], "toque do lado esquerdo não dirige");
  t.subir(1);

  t.descer(2, 500);                                      // 400–600: parte esquerda da zona
  assert.deepEqual(t.dir(), [true, false]);
  t.subir(2);
  t.descer(3, 700);                                      // 600–800: parte direita da zona
  assert.deepEqual(t.dir(), [false, true]);

  t.mover(3, 100);                                       // dedo saiu da zona: para
  assert.deepEqual(t.dir(), [false, false]);
  t.mover(3, 500);                                       // voltou: dirige de novo
  assert.deepEqual(t.dir(), [true, false]);
  t.subir(3);
  assert.deepEqual(t.dir(), [false, false]);

  t.j.avaliar('definirControle("lado", "esquerdo")');
  t.descer(4, 100);
  assert.deepEqual(t.dir(), [true, false]);
  t.subir(4);
  t.descer(5, 300);
  assert.deepEqual(t.dir(), [false, true]);
  t.subir(5);
  t.descer(6, 700);
  assert.deepEqual(t.dir(), [false, false], "agora o lado direito não dirige");
});

test("controle — modo botões: a tela não dirige; os botões visíveis dirigem e soltam", () => {
  const t = partidaComToque(800);

  t.j.avaliar('definirControle("botoes", "direito")');
  t.descer(1, 100);
  t.descer(2, 700);
  assert.deepEqual(t.dir(), [false, false], "toque solto na tela não dirige");
  t.subir(1);
  t.subir(2);

  t.j.disparar(t.j.elementos.botaoEsquerda, "pointerdown", { pointerId: 7, pointerType: "touch" });
  assert.deepEqual(t.dir(), [true, false]);
  t.mover(7, 700);                                       // arrastar o dedo para fora do botão não solta
  assert.deepEqual(t.dir(), [true, false]);
  t.subir(7);
  assert.deepEqual(t.dir(), [false, false]);

  t.j.disparar(t.j.elementos.botaoDireita, "pointerdown", { pointerId: 8, pointerType: "touch" });
  t.j.disparar(t.j.elementos.botaoEsquerda, "pointerdown", { pointerId: 9, pointerType: "touch" });
  assert.deepEqual(t.dir(), [true, true], "dois dedos: um em cada botão");
  t.subir(8);
  t.subir(9);

  // Pausar solta o botão apertado
  t.j.disparar(t.j.elementos.botaoDireita, "pointerdown", { pointerId: 10, pointerType: "touch" });
  assert.deepEqual(t.dir(), [false, true]);
  t.j.avaliar("cancelarDirecaoPorToque()");
  assert.deepEqual(t.dir(), [false, false]);
});

test("controle — os botões não dirigem com a partida parada (menu, pausa, fim de jogo)", () => {
  const j = carregarJogo({ pointerEvents: true, janela: { largura: 800, altura: 390, toque: true } });

  j.avaliar('definirControle("botoes", "direito")');
  j.disparar(j.elementos.botaoEsquerda, "pointerdown", { pointerId: 1, pointerType: "touch" });
  assert.deepEqual([j.v.input.left, j.v.input.right], [false, false]);
});

test("controle — trocar o modo solta os dedos, salva a escolha e marca o container para o CSS", () => {
  const t = partidaComToque();
  const guardado = () => JSON.parse(t.j.avaliar('localStorage.getItem("retroTurboControle")'));

  t.descer(1, 100);
  assert.deepEqual(t.dir(), [true, false]);

  t.j.avaliar("alternarModoDeControle()");
  assert.deepEqual(t.dir(), [false, false], "mudar de modo soltou o dedo");
  assert.deepEqual(guardado(), { modo: "lado", lado: "direito" });
  assert.equal(t.j.elementos["game-container"].getAttribute("data-controle"), "lado");

  t.j.avaliar("alternarModoDeControle()");
  assert.equal(guardado().modo, "botoes");

  t.j.avaliar("alternarModoDeControle()");
  assert.equal(guardado().modo, "tela");

  t.j.avaliar("alternarLadoDeControle()");
  assert.equal(guardado().lado, "esquerdo");
  assert.equal(t.j.elementos["game-container"].getAttribute("data-lado"), "esquerdo");
});

test("controle — valores salvos inválidos são ignorados e o padrão vale", () => {
  const j = carregarJogo();

  j.avaliar('localStorage.setItem("retroTurboControle", JSON.stringify({ modo: "xyz", lado: 5 }))');
  j.avaliar("lerControleSalvo()");
  assert.equal(j.avaliar("controleToque.modo"), "tela");
  assert.equal(j.avaliar("controleToque.lado"), "direito");

  j.avaliar('localStorage.setItem("retroTurboControle", "{quebrado")');
  j.avaliar("lerControleSalvo()");
  assert.equal(j.avaliar("controleToque.modo"), "tela");
});

test("controle — a tela de opções tem os botões; o de lado some no modo tela toda; textos nos 3 idiomas", () => {
  const j = carregarJogo();
  const lado = j.elementos.optionsLadoBtn;

  assert.ok(j.elementos.optionsControleBtn && lado);
  assert.equal(j.elementos.optionsControleBtn.textContent, "CONTROLE: TELA TODA");
  assert.ok(lado.classList.contains("hidden"));

  j.avaliar('definirControle("botoes", "esquerdo")');
  assert.equal(j.elementos.optionsControleBtn.textContent, "CONTROLE: BOTÕES");
  assert.equal(lado.textContent, "LADO: ESQUERDO");
  assert.ok(!lado.classList.contains("hidden"));

  j.avaliar('definirIdioma("en")');
  assert.equal(j.elementos.optionsControleBtn.textContent, "CONTROLS: BUTTONS");
  assert.equal(lado.textContent, "SIDE: LEFT");
});

test("controle — o CSS posiciona os botões acima dos medidores, no lado escolhido, só no modo botões", () => {
  const fs = require("node:fs");
  const css = fs.readFileSync("css/estilos/layout.css", "utf8");

  assert.match(css, /\.botoes-direcao \{[^}]*display:\s*none/);
  assert.match(css, /\[data-controle="botoes"\] \.botoes-direcao \{[^}]*display:\s*flex/);
  assert.match(css, /\[data-lado="direito"\] \.botoes-direcao \{[^}]*right:/);
  assert.match(css, /\[data-lado="esquerdo"\] \.botoes-direcao \{[^}]*left:/);
  assert.match(css, /\.botoes-direcao \{[^}]*bottom:\s*calc\(100px/);
});
