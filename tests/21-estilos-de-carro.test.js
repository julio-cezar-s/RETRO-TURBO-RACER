// Versão 4.6.0 — cada carro tem o seu estilo de carroceria (js/carros/estilos.js).
const test = require("node:test");
const assert = require("node:assert/strict");
const { carregarJogo } = require("./helpers/carregar-jogo");
const fs = require("node:fs");
const path = require("node:path");

const ESTILOS = ["esportivo", "classico", "cunha", "muscular", "hiper", "furtivo"];

test("estilos — cada carro do catálogo tem um estilo diferente e conhecido", () => {
  const j = carregarJogo();
  const carros = j.avaliar("CARROS_JOGADOR.map(c => c.estilo)");

  assert.deepEqual(Array.from(carros), ESTILOS);
});

test("estilos — só o Rubro usa o desenho original; os outros têm desenhar, luzes e escapes", () => {
  const j = carregarJogo();

  assert.equal(j.avaliar('estiloDoCarro(CARROS_JOGADOR[0])'), null);

  ESTILOS.slice(1).forEach((nome) => {
    const e = j.avaliar(`(() => { const s = ESTILOS_DE_CARRO["${nome}"]; return { f: typeof s.desenhar, l: s.luzes.length, e: s.escapes.length, y: s.luzY }; })()`);
    assert.equal(e.f, "function", nome);
    assert.ok(e.l >= 2, nome);
    assert.ok(e.e >= 2, nome);
    assert.ok(e.y > 0 && e.y < 1, nome);
  });
});

test("estilos — todos os carros desenham sem erro, com turbo, pintura, rodas e neon", () => {
  const j = carregarJogo();

  j.avaliar(`CARROS_JOGADOR.forEach((car) => {
    [false, true].forEach((turbo) => {
      const c = carroComAparencia(car, { pintura: 1, roda: 1, neon: 1 });
      desenharCarroCompleto(document.createElement("canvas").getContext("2d"), 10, 20, 100, 95.5, c, turbo);
    });
  })`);
});

test("estilos — as aparências da Oficina continuam valendo em todos os estilos", () => {
  const j = carregarJogo();
  const ok = j.avaliar(`CARROS_JOGADOR.every((car) => carroComAparencia(car).estilo === car.estilo)`);

  assert.equal(ok, true);
});

test("estilos — a hitbox continua em 84% da largura, em qualquer carro", () => {
  const j = carregarJogo();

  assert.equal(j.v.HITBOX_WIDTH_FACTOR, 0.84);
});

test("estilos — os escapes do turbo ficam dentro da caixa do carro, para cada estilo", () => {
  const j = carregarJogo();

  Object.entries(JSON.parse(JSON.stringify(j.avaliar("ESTILOS_DE_CARRO")))).forEach(([nome, s]) => {
    s.escapes.forEach(([fx, fy]) => {
      assert.ok(fx > 0 && fx < 1 && fy > 0.5 && fy < 1, nome);
    });
    s.luzes.forEach((fx) => assert.ok(fx > 0 && fx < 1, nome));
  });
});

// ============================================================
// Óleo (4.7.0): fica de lado, e duas manchas seguidas fazem o carro rodar
// ============================================================

test("óleo — a primeira mancha deixa o carro de lado (guinada) e não o faz rodar", () => {
  const j = carregarJogo();

  j.f.iniciarDerrapagem();
  assert.equal(j.v.player.rodando, false);

  let maior = 0;
  for (let q = 0; q < 70; q++) {
    j.f.atualizarDerrapagem(1);
    maior = Math.max(maior, Math.abs(j.v.player.guinada));
  }

  assert.ok(maior > 0.3, `ficou de lado (${maior})`);
  assert.ok(maior < Math.PI / 2, "mas não roda");
  assert.equal(j.v.player.guinada, 0, "endireita no fim");
});

test("óleo — duas manchas seguidas: o carro roda uma volta inteira, perde velocidade e volta ao normal", () => {
  const j = carregarJogo();
  j.v.gameState.baseSpeed = 10;

  j.f.iniciarDerrapagem();
  for (let q = 0; q < 20; q++) j.f.atualizarDerrapagem(1);
  j.f.iniciarDerrapagem();

  assert.equal(j.v.player.rodando, true);
  assert.ok(j.v.gameState.baseSpeed < 10, "perdeu velocidade");

  let maior = 0;
  let menorControle = 1;
  for (let q = 0; q < 200; q++) {
    const c = j.f.atualizarDerrapagem(1);
    menorControle = Math.min(menorControle, c);
    maior = Math.max(maior, Math.abs(j.v.player.guinada));
  }

  assert.ok(maior > Math.PI * 1.9, `deu a volta (${maior})`);
  assert.ok(menorControle < 0.2, "quase sem controle");
  assert.equal(j.v.player.rodando, false);
  assert.equal(j.v.player.guinada, 0);
});

test("óleo — se a segunda mancha vem muito depois, é só outra derrapagem (não roda)", () => {
  const j = carregarJogo();

  j.f.iniciarDerrapagem();
  for (let q = 0; q < 400; q++) j.f.atualizarDerrapagem(1);
  j.f.iniciarDerrapagem();

  assert.equal(j.v.player.rodando, false);
});

test("óleo — reiniciar a partida limpa a guinada e o giro", () => {
  const j = carregarJogo();

  j.f.iniciarDerrapagem();
  j.f.iniciarDerrapagem();
  j.f.atualizarDerrapagem(1);
  j.f.resetGame();

  assert.equal(j.v.player.rodando, false);
  assert.equal(j.v.player.guinada, 0);
  assert.equal(j.v.player.oleoRecente, 0);
});

// ============================================================
// Pista (4.8.0 e 4.9.0): 3 faixas no começo, 5 e depois 7 conforme a distância
// ============================================================

function andar(j, quadros) {
  for (let q = 0; q < quadros; q++) j.f.atualizarLarguraDaPista(1);
}

const etapa = (j, n) => j.avaliar(`FAIXAS.etapas[${n}].distancia`);

test("pista — começa com 3 faixas e nada muda antes da primeira etapa", () => {
  const j = carregarJogo();

  j.v.gameState.worldDistance = etapa(j, 0) - 1;
  andar(j, 500);

  assert.equal(j.avaliar("LANE_COUNT"), 3);
  assert.equal(j.avaliar("ROAD.half"), 1.5);
  assert.equal(j.avaliar("CAMERA_SCALE"), j.avaliar("CAMERA_SCALE_BASE"));
});

test("pista — na primeira etapa alarga aos poucos até 5 faixas (LANE_COUNT só vira 5 no fim)", () => {
  const j = carregarJogo();

  j.v.gameState.worldDistance = etapa(j, 0) + 1;
  andar(j, 40);

  const meio = j.avaliar("ROAD.half");
  assert.ok(meio > 1.5 && meio < 2.5, `alargando (${meio})`);
  assert.equal(j.avaliar("LANE_COUNT"), 3, "ainda 3 faixas de verdade durante a transição");
  assert.ok(j.avaliar("CAMERA_SCALE") < j.avaliar("CAMERA_SCALE_BASE"), "câmera se afastando");

  andar(j, 400);

  assert.equal(j.avaliar("LANE_COUNT"), 5);
  assert.equal(j.avaliar("ROAD.half"), 2.5);
  assert.equal(j.avaliar("ROAD.extra"), 1);
  assert.deepEqual(Array.from(j.avaliar("ROAD.linhas")), [-1.5, -0.5, 0.5, 1.5]);
  assert.ok(Math.abs(j.avaliar("CAMERA_SCALE") - 175 * 0.76) < 1e-9);
  assert.equal(j.v.gameState.avisoFaixas, 5);
});

test("pista — mais à frente vira 7 faixas, com mais duas divisórias e a câmera mais afastada", () => {
  const j = carregarJogo();

  j.v.gameState.worldDistance = etapa(j, 0) + 1;
  andar(j, 400);
  assert.equal(j.avaliar("LANE_COUNT"), 5, "fica nas 5 até a segunda etapa");

  j.v.gameState.worldDistance = etapa(j, 1) + 1;
  andar(j, 40);
  assert.equal(j.avaliar("LANE_COUNT"), 5, "durante a transição ainda 5");
  assert.ok(j.avaliar("ROAD.half") > 2.5 && j.avaliar("ROAD.half") < 3.5);

  andar(j, 400);

  assert.equal(j.avaliar("LANE_COUNT"), 7);
  assert.equal(j.avaliar("ROAD.half"), 3.5);
  assert.equal(j.avaliar("ROAD.extra"), 2);
  assert.deepEqual(Array.from(j.avaliar("ROAD.linhas")), [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]);
  assert.ok(Math.abs(j.avaliar("CAMERA_SCALE") - 175 * 0.57) < 1e-9);
  assert.equal(j.v.gameState.avisoFaixas, 7);

  andar(j, 2000);
  assert.equal(j.avaliar("LANE_COUNT"), 7, "7 é o máximo");
});

test("pista — pulando direto para a distância da segunda etapa, passa pelas 5 e chega nas 7", () => {
  const j = carregarJogo();

  j.v.gameState.worldDistance = etapa(j, 1) + 10;
  andar(j, 1000);

  assert.equal(j.avaliar("LANE_COUNT"), 7);
});

test("pista — com 7 faixas, as posições das faixas e as sorteadas usam a pista nova", () => {
  const j = carregarJogo();

  j.v.gameState.worldDistance = etapa(j, 1) + 1;
  andar(j, 1000);

  assert.equal(j.f.xDaFaixa(0), -3);
  assert.equal(j.f.xDaFaixa(6), 3);

  j.v.player.worldX = 3.4;
  assert.equal(j.f.faixaDoJogador(), 6);

  const faixas = new Set();
  for (let q = 0; q < 500; q++) faixas.add(j.avaliar("faixaAleatoria()"));
  assert.deepEqual([...faixas].sort(), [0, 1, 2, 3, 4, 5, 6]);
});

test("pista — nova partida volta para 3 faixas", () => {
  const j = carregarJogo();

  j.v.gameState.worldDistance = etapa(j, 1) + 1;
  andar(j, 1000);
  j.f.resetGame();

  assert.equal(j.avaliar("LANE_COUNT"), 3);
  assert.equal(j.avaliar("ROAD.half"), 1.5);
  assert.equal(j.avaliar("ROAD.extra"), 0);
  assert.equal(j.avaliar("CAMERA_SCALE"), j.avaliar("CAMERA_SCALE_BASE"));
  assert.equal(j.v.gameState.avisoPista, 0);
});

test("pista — a hitbox continua 84% e uma partida longa chega às 7 faixas e desenha sem erro", () => {
  const j = carregarJogo();
  assert.equal(j.v.HITBOX_WIDTH_FACTOR, 0.84);

  j.f.resetGame();
  j.v.powerUps.invulneravel = 1e9;
  j.v.gameState.baseSpeed = 9;

  for (let q = 0; q < 20000 && j.avaliar("LANE_COUNT") < 7; q++) j.f.simular(1, 1000 + q * 16);

  assert.equal(j.avaliar("LANE_COUNT"), 7);
  j.f.renderizar();
});

test("pista — a escada de carros nunca passa de 5 carros nem sai da pista", () => {
  const j = carregarJogo();

  j.v.gameState.worldDistance = etapa(j, 1) + 1;
  andar(j, 1000);

  for (let q = 0; q < 50; q++) {
    const carros = j.avaliar("PADROES.escada.gerar()");

    assert.ok(carros.length <= 5);
    carros.forEach((c) => assert.ok(c.faixa >= 0 && c.faixa <= 6));
  }
});

// ============================================================
// Em pé e deitado (4.10.0)
// ============================================================

test("em pé — celular na vertical usa vista estreita, sem aviso de girar, e o canvas ocupa a tela", () => {
  const j = carregarJogo({ janela: { largura: 390, altura: 844, dpr: 2, toque: true } });
  const l = j.v.tela.layout;

  assert.equal(j.avaliar("VISTA.retrato"), true);
  assert.ok(j.avaliar("VISTA.largura") < 200, `vista ${j.avaliar("VISTA.largura")}`);
  assert.equal(l.mundo.w, 390, "largura inteira");
  assert.ok(l.mundo.h > 790, `altura ${l.mundo.h}`);
  assert.equal(j.elementos["girar-aparelho"].classList.contains("hidden"), true);
  assert.ok(j.avaliar("CAMERA_SCALE") < 175 * 0.4, "câmera afastada para a pista caber");
});

test("em pé — tablet na vertical e celular comprido: vista entre 0,43 e 1 da altura", () => {
  const tablet = carregarJogo({ janela: { largura: 768, altura: 1024, dpr: 2, toque: true } });
  const comprido = carregarJogo({ janela: { largura: 360, altura: 1000, dpr: 3, toque: true } });

  const m = tablet.v.tela.layout.mundo;

  assert.ok(Math.abs(tablet.avaliar("VISTA.largura") - 360 * (m.w / m.h)) < 1e-6);
  assert.ok(tablet.avaliar("VISTA.largura") > 250 && tablet.avaliar("VISTA.largura") < 360);
  assert.ok(Math.abs(comprido.avaliar("VISTA.largura") - 360 * 0.43) < 0.5, "vista mais estreita possível");
  assert.ok(comprido.v.tela.layout.mundo.h < 1000 - 40, "mais comprido que 9:21: sobra só em cima/embaixo");
});

test("deitado continua igual: vista de 640 e câmera normal em 16:9", () => {
  const j = carregarJogo({ janela: { largura: 844, altura: 390, dpr: 3, toque: true } });

  assert.equal(j.avaliar("VISTA.retrato"), false);
  assert.ok(j.avaliar("VISTA.largura") >= 576);
  assert.equal(j.avaliar("CAMERA_SCALE"), 175);
});

test("em pé — a pista não passa de 5 faixas (7 não cabe) e girar o aparelho muda a câmera", () => {
  const j = carregarJogo({ janela: { largura: 390, altura: 844, dpr: 2, toque: true } });

  j.v.gameState.worldDistance = j.avaliar("FAIXAS.etapas[1].distancia") + 1;
  andar(j, 2000);
  assert.equal(j.avaliar("LANE_COUNT"), 5);

  j.contexto.innerWidth = 844;
  j.contexto.innerHeight = 390;
  j.f.atualizarLayout();
  assert.equal(j.avaliar("VISTA.retrato"), false);
  assert.ok(j.avaliar("CAMERA_SCALE") > 175 * 0.7, "deitado a câmera volta a aproximar");

  andar(j, 2000);
  assert.equal(j.avaliar("LANE_COUNT"), 7, "deitado libera as 7 faixas");
});

test("em pé — HUD do canvas fica dentro da vista e desenha sem erro", () => {
  const j = carregarJogo({ janela: { largura: 390, altura: 844, dpr: 2, toque: true } });

  j.f.resetGame();
  j.f.iniciarPartida();
  for (let q = 0; q < 30; q++) j.f.simular(1, 1000 + q * 16);
  j.f.renderizar();

  assert.equal(j.avaliar("falhasDoJogo.length"), 0);
});

test("a velocidade lateral do jogador não depende da câmera nem do formato da tela", () => {
  const andarEsq = (janela) => {
    const j = carregarJogo({ janela });
    j.novaPartida();
    j.v.input.left = true;
    for (let q = 0; q < 60; q++) j.f.simular(1, 1000 + q * 16);
    return j.v.player.worldX;
  };

  assert.equal(andarEsq({ largura: 844, altura: 390, dpr: 2, toque: true }), andarEsq({ largura: 390, altura: 844, dpr: 2, toque: true }));
});

test("em pé — o mundo sobe na tela (carro mais alto) e a pista preenche a largura; deitado não sobe", () => {
  const pe = carregarJogo({ janela: { largura: 390, altura: 844, dpr: 2, toque: true } });
  const deitado = carregarJogo({ janela: { largura: 844, altura: 390, dpr: 3, toque: true } });

  assert.equal(pe.avaliar("VISTA.subida"), 100);
  assert.equal(deitado.avaliar("VISTA.subida"), 0);

  // A pista (3 faixas) cobre a largura da vista na profundidade do jogador
  const s = pe.avaliar("projScale(PLAYER_Z)");
  const larguraDaPista = 2 * 1.5 * pe.avaliar("CAMERA_SCALE") * s;
  assert.ok(Math.abs(larguraDaPista / pe.avaliar("VISTA.largura") - 1.04) < 0.01, `${larguraDaPista}`);

  pe.f.iniciarPartida();
  for (let q = 0; q < 20; q++) pe.f.simular(1, 1000 + q * 16);
  pe.f.renderizar();
  assert.equal(pe.avaliar("falhasDoJogo.length"), 0);
});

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

test("hub — o cartão da DEFESA abre a tela da defesa de torres e volta à escolha", () => {
  const j = carregarJogo();

  assert.equal(j.elementos.defesaScreen.classList.contains("hidden"), true);
  j.disparar(j.elementos.hubDefesaBtn, "click", {});
  assert.equal(j.elementos.defesaScreen.classList.contains("hidden"), false);
  assert.equal(j.avaliar("defesaJogo.estado"), "inicio");

  j.disparar(j.elementos.defesaComecarBtn, "click", {});
  assert.equal(j.avaliar("defesaJogo.estado"), "jogando");
  assert.equal(j.elementos.defesaPainel.classList.contains("hidden"), true);

  j.disparar(j.elementos.defesaSairBtn, "click", {});
  assert.equal(j.elementos.defesaScreen.classList.contains("hidden"), true);
  assert.equal(j.elementos.hubScreen.classList.contains("hidden"), false);
});

test("defesa — construir só em terreno livre e com sucata; melhorar e vender", () => {
  const j = carregarJogo();

  j.disparar(j.elementos.hubDefesaBtn, "click", {});
  j.disparar(j.elementos.defesaComecarBtn, "click", {});

  assert.equal(j.avaliar("defesaColocar(2, 1, 'atiradora')"), false, "caminho não recebe torre");
  assert.equal(j.avaliar("defesaColocar(0, 0, 'atiradora')"), true);
  assert.equal(j.avaliar("defesaColocar(0, 0, 'atiradora')"), false, "célula ocupada");
  assert.equal(j.avaliar("defesaJogo.sucata"), 100);
  assert.equal(j.avaliar("defesaColocar(0, 3, 'sniper')"), false, "sucata insuficiente");

  j.avaliar("defesaJogo.sucata = 500");
  assert.equal(j.avaliar("defesaMelhorar(defesaJogo.torres[0])"), true);
  assert.equal(j.avaliar("defesaJogo.torres[0].nivel"), 2);
  const antes = j.avaliar("defesaJogo.sucata");
  assert.equal(j.avaliar("defesaVender(defesaJogo.torres[0])"), true);
  assert.ok(j.avaliar("defesaJogo.sucata") > antes);
  assert.equal(j.avaliar("defesaJogo.torres.length"), 0);
});

test("defesa — a onda nasce, a torre abate robôs, o vazamento tira energia e a base cai", () => {
  const j = carregarJogo();

  j.disparar(j.elementos.hubDefesaBtn, "click", {});
  j.disparar(j.elementos.defesaComecarBtn, "click", {});
  j.avaliar("defesaColocar(3, 2, 'metralhadora'); defesaColocar(1, 2, 'atiradora')");
  assert.equal(j.avaliar("defesaIniciarOnda()"), true);
  for (let i = 0; i < 400; i++) j.avaliar("defesaPasso(0.05)");
  assert.ok(j.avaliar("defesaJogo.abates") > 0, "torres abateram robôs");
  assert.doesNotThrow(() => j.avaliar("defesaDesenhar()"));

  // sem torres, tudo vaza até destruir a base
  j.avaliar("defesaJogo.torres = []; defesaJogo.sucata = 0");
  for (let i = 0; i < 3000 && j.avaliar("defesaJogo.estado") === "jogando"; i++) {
    if (!j.avaliar("defesaJogo.ondaAtiva")) j.avaliar("defesaIniciarOnda()");
    j.avaliar("defesaPasso(0.1)");
  }
  assert.equal(j.avaliar("defesaJogo.estado"), "fim");
  assert.equal(j.elementos.defesaNovaBtn.classList.contains("hidden"), false);
});

test("defesa — o caminho vira de pé no celular e nenhum caminho passa por fora do tabuleiro", () => {
  const j = carregarJogo();

  for (const emPe of [false, true]) {
    const ok = j.avaliar(`(() => { const p = defesaCaminhoPara(${emPe});
      const cs = [...defesaCelulasDoCaminho(p)].map((s) => s.split(",").map(Number));
      const C = ${emPe} ? 8 : 12, L = ${emPe} ? 12 : 8;
      return cs.filter(([x, y]) => x >= 0 && y >= 0).every(([x, y]) => x < C && y < L); })()`);
    assert.equal(ok, true);
  }
});

test("defesa — arrastar o botão da onda para cima liga o automático; tocar de novo desliga", () => {
  const j = carregarJogo();

  j.disparar(j.elementos.hubDefesaBtn, "click", {});
  j.disparar(j.elementos.defesaComecarBtn, "click", {});

  const b = j.elementos.defesaOndaBtn;

  j.disparar(b, "pointerdown", { clientY: 500, pointerId: 1 });
  j.disparar(b, "pointerup", { clientY: 420, pointerId: 1 });
  j.disparar(b, "click", {});
  assert.equal(j.avaliar("defesaJogo.auto"), true);
  assert.equal(j.avaliar("defesaJogo.ondaAtiva"), true);

  // a onda acaba e a seguinte sai sozinha
  j.avaliar("defesaJogo.fila = []; defesaJogo.robos = []; defesaPasso(0.01)");
  assert.equal(j.avaliar("defesaJogo.onda"), 2);
  assert.equal(j.avaliar("defesaJogo.ondaAtiva"), true);

  // toque simples desliga
  j.disparar(b, "pointerdown", { clientY: 500, pointerId: 1 });
  j.disparar(b, "pointerup", { clientY: 498, pointerId: 1 });
  j.disparar(b, "click", {});
  assert.equal(j.avaliar("defesaJogo.auto"), false);
  j.avaliar("defesaJogo.fila = []; defesaJogo.robos = []; defesaPasso(0.01)");
  assert.equal(j.avaliar("defesaJogo.ondaAtiva"), false, "sem automático, espera o jogador");

  // arrasto curto não liga
  j.disparar(b, "pointerdown", { clientY: 500, pointerId: 1 });
  j.disparar(b, "pointerup", { clientY: 490, pointerId: 1 });
  assert.equal(j.avaliar("defesaJogo.auto"), false);
});

test("defesa — todos os efeitos sonoros existem, não quebram e têm intervalo mínimo", () => {
  const j = carregarJogo();

  j.disparar(j.elementos.hubDefesaBtn, "click", {});
  j.disparar(j.elementos.defesaComecarBtn, "click", {});

  const nomes = j.avaliar("Object.keys(DEFESA_SONS)");

  for (const n of ["atiradora", "metralhadora", "canhao", "gelo", "sniper", "explosao", "vazamento", "ondaVencida", "construir", "fim"]) {
    assert.ok(nomes.includes(n), `efeito ${n}`);
  }

  assert.doesNotThrow(() => j.avaliar("Object.keys(DEFESA_SONS).forEach((n) => { defesaUltimoSom[n] = 0; defesaSom(n); }); defesaSom('inexistente')"));

  // intervalo mínimo: a segunda chamada imediata é ignorada
  j.avaliar("defesaUltimoSom.metralhadora = 0; defesaSom('metralhadora')");
  const t = j.avaliar("defesaUltimoSom.metralhadora");

  j.avaliar("defesaSom('metralhadora')");
  assert.equal(j.avaliar("defesaUltimoSom.metralhadora"), t);

  // jogar uma onda inteira com torres emitindo som não gera erro
  j.avaliar("defesaJogo.sucata = 900; defesaColocar(3, 2, 'metralhadora'); defesaColocar(4, 4, 'canhao'); defesaIniciarOnda()");
  assert.doesNotThrow(() => { for (let i = 0; i < 300; i++) j.avaliar("defesaPasso(0.05)"); });
});

test("tiro — todos os sons existem e não quebram (armas, passos, morte, onda, fim)", () => {
  const j = carregarJogo();

  j.disparar(j.elementos.hubTiroBtn, "click", {});
  assert.doesNotThrow(() => j.avaliar(`(() => {
    for (const a of ["pistola", "escopeta", "submetralhadora", "plasma"]) tiroSomDeTiro(a);
    tiroSomDeTroca(); tiroSomDeTiroInimigo(2); tiroSomDeTiroInimigo(20); tiroSomDeDano(); tiroSomDeAcerto();
    tiroSomDeMorte("drone"); tiroSomDeMorte("atirador"); tiroSomDeGolpe(); tiroSomDeItem(); tiroSomDeRecarga();
    tiroSomVazio(); tiroSomDePasso(0); tiroSomDePasso(1); tiroSomDeOnda(); tiroSomDeFim();
  })()`));
});

test("defesa — 8 fases com ambientes e caminhos válidos nas duas orientações", () => {
  const j = carregarJogo();

  assert.equal(j.avaliar("DEFESA_FASES.length"), 8);

  for (let fase = 0; fase < 8; fase++) {
    for (const emPe of [false, true]) {
      const ok = j.avaliar(`(() => {
        const p = defesaCaminhoPara(${emPe}, ${fase});
        const C = ${emPe} ? 8 : 12, L = ${emPe} ? 12 : 8;
        const cel = [...defesaCelulasDoCaminho(p)].map((q) => q.split(",").map(Number)).filter(([x, y]) => x >= 0 && y >= 0);
        const fim = p[p.length - 1];
        const retos = p.every((q, i) => i === 0 || q[0] === p[i - 1][0] || q[1] === p[i - 1][1]);
        return retos && fim[0] >= 0 && fim[0] < C && fim[1] >= 0 && fim[1] < L && cel.every(([x, y]) => x < C && y < L) && Boolean(DEFESA_TEMAS[DEFESA_FASES[${fase}].tema]);
      })()`);

      assert.equal(ok, true, `fase ${fase + 1} (${emPe ? "em pé" : "deitado"})`);
    }
  }
});

test("defesa — fases bloqueadas até vencer a anterior; vitória libera a próxima e a escolha vale", () => {
  const j = carregarJogo();

  j.disparar(j.elementos.hubDefesaBtn, "click", {});
  assert.equal(j.avaliar("defesaEscolherFase(1)"), false, "fase 2 bloqueada");
  assert.equal(j.avaliar("defesaJogo.faseEscolhida"), 0);

  j.disparar(j.elementos.defesaComecarBtn, "click", {});
  j.avaliar("defesaJogo.onda = defesaJogo.objetivo - 1; defesaIniciarOnda(); defesaJogo.fila = []; defesaJogo.robos = []; defesaPasso(0.01)");
  assert.equal(j.avaliar("defesaJogo.estado"), "fim");
  assert.equal(j.avaliar("defesaJogo.vitoria"), true);
  assert.equal(j.avaliar("defesaJogo.liberadas"), 1);
  assert.equal(j.elementos.defesaProximaBtn.classList.contains("hidden"), false);

  // próxima fase: outro ambiente, outro caminho, robôs mais fortes
  j.disparar(j.elementos.defesaProximaBtn, "click", {});
  assert.equal(j.avaliar("defesaJogo.fase"), 1);
  assert.equal(j.avaliar("defesaJogo.objetivo"), 12);
  assert.equal(j.avaliar("defesaJogo.estado"), "jogando");
  assert.equal(j.avaliar("defesaCelulaLivre(3, 6)"), false, "caminho da fase 2");
  assert.ok(j.avaliar("defesaJogo.vidaFase") > 1);
  assert.doesNotThrow(() => j.avaliar("defesaDesenhar()"));

  // derrota não libera
  j.avaliar("defesaJogo.energia = 0; defesaTerminar(false)");
  assert.equal(j.avaliar("defesaJogo.liberadas"), 1);
});

test("defesa — foco em grandes: custa sucata uma vez, prioriza tanque e chefe e cai nos pequenos se não houver", () => {
  const j = carregarJogo();

  j.disparar(j.elementos.hubDefesaBtn, "click", {});
  j.disparar(j.elementos.defesaComecarBtn, "click", {});
  j.avaliar("defesaJogo.sucata = 1000; defesaColocar(3, 2, 'atiradora'); defesaJogo.onda = 1");

  const torre = "defesaJogo.torres[0]";

  j.avaliar("defesaCriarRobo('batedor'); defesaCriarRobo('tanque'); defesaJogo.robos[0].d = 4; defesaJogo.robos[1].d = 3");
  j.avaliar("defesaJogo.robos.forEach((r) => { const p = defesaPontoNoCaminho(defesaJogo.caminho, r.d); r.x = p.x; r.y = p.y; })");

  // sem foco: o mais adiantado
  assert.equal(j.avaliar(`defesaEscolherAlvo(${torre}, 20).tipo`), "batedor");

  // comprar o foco custa a sucata certa, uma vez só
  const antes = j.avaliar("defesaJogo.sucata");

  assert.equal(j.avaliar(`defesaFoco(${torre})`), true);
  assert.equal(j.avaliar("defesaJogo.sucata"), antes - j.avaliar("DEFESA.focoCusto"));
  assert.equal(j.avaliar(`defesaEscolherAlvo(${torre}, 20).tipo`), "tanque");

  // desligar e ligar de novo é de graça
  const meio = j.avaliar("defesaJogo.sucata");

  j.avaliar(`defesaFoco(${torre})`);
  assert.equal(j.avaliar(`${torre}.foco`), false);
  assert.equal(j.avaliar(`defesaEscolherAlvo(${torre}, 20).tipo`), "batedor");
  j.avaliar(`defesaFoco(${torre})`);
  assert.equal(j.avaliar("defesaJogo.sucata"), meio);

  // sem grandes no alcance, ataca os pequenos
  j.avaliar("defesaJogo.robos = defesaJogo.robos.filter((r) => r.tipo === 'batedor')");
  assert.equal(j.avaliar(`defesaEscolherAlvo(${torre}, 20).tipo`), "batedor");

  // sucata insuficiente não compra
  j.avaliar("defesaColocar(4, 4, 'metralhadora'); defesaJogo.sucata = 10");
  assert.equal(j.avaliar("defesaFoco(defesaJogo.torres[1])"), false);
  assert.equal(j.avaliar("defesaJogo.torres[1].focoComprado"), false);
  assert.doesNotThrow(() => j.avaliar("defesaDesenhar(); defesaAtualizarHud()"));
});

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
  const css = fs.readFileSync(path.join(__dirname, "..", "css", "estilos", "menus.css"), "utf8");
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

  const css = fs.readFileSync(path.join(__dirname, "..", "css", "estilos", "menus.css"), "utf8");

  assert.match(css, /#optionsScreen\s*\{[^}]*z-index:\s*90/);
  assert.match(css, /data-contexto="geral"\]\s*#optionsParticlesBtn/);
});

test("investidor idle — cartão na escolha dos jogos, tela própria isolada e jogo que só roda aberto", () => {
  const j = carregarJogo();
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const js = fs.readFileSync(path.join(__dirname, "..", "js", "investidor", "jogo.js"), "utf8");
  const clicar = (botao) => {
    botao.closest = () => botao;
    j.ouvintesDoDocumento.filter(([n]) => n === "click").forEach(([, fn]) => fn({ target: botao }));
  };

  assert.match(html, /id="hubInvestidorBtn"/);
  assert.match(html, /id="investidorScreen"[^>]*class="investidor-tela hidden"/);
  assert.match(html, /js\/investidor\/jogo\.js\?v=/);

  // sem Shadow DOM no ambiente de teste, abrir não quebra nem mostra a tela
  assert.equal(j.avaliar('typeof abrirInvestidor + "," + typeof fecharInvestidor + "," + typeof iniciarInvestidor'), "function,function,function");
  j.elementos.investidorScreen.classList.add("hidden");
  j.avaliar("abrirInvestidor()");
  clicar(j.elementos.investidorOpcoesBtn);
  assert.equal(j.elementos.optionsScreen.dataset.contexto, "geral");

  // isolado: Shadow DOM, relógio só enquanto aberto, som geral do projeto, ranking sem serviço é inofensivo
  assert.match(js, /attachShadow\(\{ mode: "open" \}\)/);
  assert.match(js, /clearInterval\(timer\)/);
  assert.match(js, /gerenciadorAudio\.obterPreferenciaSom\(\)/);
  assert.match(js, /if\(!window\.claude\|\|!claude\.use\)return/);
  assert.match(js, /jogo-investimentos-v1/);
});

test("investidor idle — todo texto do jogo tem tradução em inglês e espanhol e o quiz segue a mesma ordem", () => {
  const vm = require("node:vm");
  const raiz = path.join(__dirname, "..", "js", "investidor");
  const ler = (r) => fs.readFileSync(path.join(raiz, r), "utf8");
  const ctx = {};

  vm.createContext(ctx);
  ["idiomas/nucleo.js", "idiomas/en/jogo.js", "idiomas/en/quiz.js", "idiomas/es/jogo.js", "idiomas/es/quiz.js",
    "dados/ativos.js", "dados/mercado.js", "dados/quiz.js", "dados/dicas.js"]
    .forEach((r) => vm.runInContext(ler(r).replace(/^const /gm, "var "), ctx));

  const chaves = new Set();
  const literais = (trecho) => [...trecho.matchAll(/'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"/g)].map((m) => (m[1] !== undefined ? m[1] : m[2]));
  const tem = (s) => /[A-Za-zÀ-ú]/.test(s) && !/^×\d+$/.test(s);
  const js = ler("jogo.js");
  const modelo = ler("interface/modelo.js");

  // T(...) do jogo: todas as strings do primeiro argumento
  for (let i = js.indexOf("T("); i >= 0; i = js.indexOf("T(", i + 1)) {
    if (/\w/.test(js[i - 1] || " ")) continue;

    let prof = 1, j = i + 2;

    for (; j < js.length && prof > 0; j++) {
      const c = js[j];

      if (c === "'" || c === '"') { j++; while (js[j] !== c) { if (js[j] === "\\") j++; j++; } continue; }
      if ("([{".includes(c)) prof++;
      else if (")]}".includes(c)) { prof--; if (prof === 0) break; }
      else if (c === "," && prof === 1) break;
    }

    literais(js.slice(i + 2, j)).filter(tem).forEach((s) => chaves.add(s.replace(/\\'/g, "'")));
  }

  for (const m of js.matchAll(/log\('([^']*)','([^']*)'/g)) { chaves.add(m[1]); chaves.add(m[2]); }
  for (const m of js.matchAll(/\{id:'a\d+',n:'((?:\\.|[^'\\])*)'/g)) chaves.add(m[1]);
  for (const m of js.matchAll(/\{t:'((?:\\.|[^'\\])*)',ok:/g)) chaves.add(m[1]);
  for (const m of modelo.matchAll(/>([^<>`]+)</g)) if (tem(m[1].trim())) chaves.add(m[1].trim());
  for (const m of modelo.matchAll(/(?:aria-label|placeholder)="([^"]+)"/g)) chaves.add(m[1]);
  ctx.INVESTIDOR_ATIVOS.forEach((a) => chaves.add(a.n));
  ctx.INVESTIDOR_MELHORIAS.forEach((u) => { chaves.add(u.n); chaves.add(u.d); });
  ctx.INVESTIDOR_MERCADO.forEach((m) => { chaves.add(m.n); chaves.add(m.risk); chaves.add(m.d); });
  ctx.INVESTIDOR_DIVERSIFICACAO.forEach((d) => chaves.add(d.n));
  ctx.INVESTIDOR_IMPREVISTOS.concat(ctx.INVESTIDOR_DICAS).forEach((t) => chaves.add(t));
  chaves.delete("R$ 0");
  chaves.delete("💼 Trabalhar (+R$ 1)"); // vem do jogo na hora (update), traduzido por {v}

  assert.ok(chaves.size > 200, `poucas chaves achadas: ${chaves.size}`);

  ["en", "es"].forEach((l) => {
    const tabela = ctx.INVESTIDOR_TEXTOS[l];
    const faltam = [...chaves].filter((c) => !Object.prototype.hasOwnProperty.call(tabela, c));

    assert.deepEqual(faltam, [], `sem tradução em ${l}`);

    // o quiz traduzido tem as mesmas perguntas, na mesma ordem (2 respostas erradas cada)
    assert.equal(tabela.quiz.length, ctx.INVESTIDOR_PERGUNTAS.length);
    tabela.quiz.forEach((q, i) => {
      assert.equal(q.w.length, ctx.INVESTIDOR_PERGUNTAS[i].w.length, `${l} pergunta ${i}`);
      assert.ok(q.q && q.c && q.e, `${l} pergunta ${i} incompleta`);
    });
  });

  // a função de tradução: troca {valores} e cai no português se faltar
  assert.equal(vm.runInContext('investidorT("Missão {n} concluída", { n: 3 })', ctx), "Missão 3 concluída");
  assert.equal(vm.runInContext('investidorT("texto sem tradução")', ctx), "texto sem tradução");
  assert.match(js, /aoMudarIdioma\(mudouIdioma\)/);
});
