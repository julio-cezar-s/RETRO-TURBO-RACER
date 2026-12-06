// Versão 4.1.0 — tela "Escolha seu carro": catálogo (js/carros/catalogo.js), prévia e navegação
// (js/tela-inicial/carros.js), escolha salva e desenho dos carros (js/carros/player*.js).
// Os carros mudam só o visual: física, hitbox e pontuação são iguais para todos.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { carregarJogo, RAIZ } = require("./helpers/carregar-jogo");

const lerArquivo = (rel) => fs.readFileSync(path.join(RAIZ, rel), "utf8");
const plano = (x) => JSON.parse(JSON.stringify(x));

// Clique de verdade no botão de id dado: como no navegador, vale o ouvinte do próprio botão
// e depois o do document (que cuida da navegação entre telas)
function clicar(j, id) {
  const botao = j.elementos[id];
  j.disparar(botao, "click", { target: botao });
  j.disparar("document", "click", { target: { closest: () => botao } });
}

const IDS = ["rubro", "cobalto", "solar", "viper", "fantasma", "noturno"];

// Os carros são prêmios por pontuação (17-carros-por-pontuacao); aqui todos já estão liberados
const TODOS = { retroTurboCarsUnlocked: JSON.stringify(IDS) };

// ---------- Catálogo ----------

test("catálogo: 6 carros com ids únicos, o Rubro (original) é o padrão e vem primeiro", () => {
  const j = carregarJogo({ armazenamento: { ...TODOS } });
  const carros = j.f.listarCarros();

  assert.deepEqual(plano(carros.map((c) => c.id)), IDS);
  assert.equal(new Set(carros.map((c) => c.id)).size, carros.length);
  assert.equal(j.avaliar("CARRO_PADRAO"), "rubro");
  assert.equal(j.f.carroAtual().id, "rubro");
});

test("cada carro tem paleta completa, aerofólio, lanternas e nome nos três idiomas", () => {
  const j = carregarJogo({ armazenamento: { ...TODOS } });

  for (const carro of j.f.listarCarros()) {
    const p = carro.paleta;
    assert.equal(p.corpo.length, 5, carro.id);
    assert.equal(p.lateral.length, 3, carro.id);
    assert.equal(p.tampa.length, 3, carro.id);
    assert.equal(p.lanterna.grad.length, 3, carro.id);
    assert.match(p.lanterna.brilho, /^\d+,\d+,\d+$/, carro.id);
    assert.match(p.lanterna.brilhoTurbo, /^\d+,\d+,\d+$/, carro.id);
    assert.ok(["asa", "duplo", "baixo", "nenhum"].includes(carro.aerofolio), carro.id);
    assert.ok(["classica", "redonda", "barra"].includes(carro.lanternas), carro.id);
    assert.ok(carro.listra === null || (carro.listra.cor && ["central", "dupla"].includes(carro.listra.tipo)), carro.id);

    for (const codigo of ["pt", "en", "es"]) {
      const textos = j.avaliar(`registroDeIdiomas.${codigo}.textos`);
      assert.ok(textos[carro.rotulo], `${codigo}: ${carro.rotulo}`);
    }
  }
});

test("os carros são visualmente diferentes entre si (cor do corpo e nome)", () => {
  const j = carregarJogo({ armazenamento: { ...TODOS } });
  const carros = j.f.listarCarros();

  assert.equal(new Set(carros.map((c) => c.paleta.corpo[2])).size, carros.length);
  assert.equal(new Set(carros.map((c) => c.rotulo)).size, carros.length);
});

test("o Rubro mantém exatamente as cores do supercarro original", () => {
  const p = carregarJogo({ armazenamento: { ...TODOS } }).f.carroAtual().paleta;

  assert.deepEqual(plano(p.corpo), ["#650015", "#a60027", "#ed123e", "#ff526b", "#ff7182"]);
  assert.deepEqual(plano(p.lateral), ["#4c0011", "#a60028", "#ef1745"]);
  assert.deepEqual(plano(p.tampa), ["#ff526d", "#d90836", "#8d0023"]);
  assert.equal(p.lanterna.brilho, "255,40,70");
});

// ---------- Escolha salva ----------

test("sem escolha salva: Rubro, e nada é gravado sozinho", () => {
  const j = carregarJogo({ armazenamento: { ...TODOS } });

  assert.equal(j.f.carroAtual().id, "rubro");
  assert.equal(j.armazenamento.retroTurboCar, undefined);
});

test("a escolha salva volta na próxima abertura do jogo", () => {
  const j = carregarJogo({ armazenamento: { ...TODOS, retroTurboCar: "cobalto" } });

  assert.equal(j.f.carroAtual().id, "cobalto");
  assert.match(j.elementos.carsBtn.textContent, /COBALTO/);
});

test("escolha salva inválida ou armazenamento bloqueado voltam ao Rubro sem erro", () => {
  assert.equal(carregarJogo({ armazenamento: { ...TODOS, retroTurboCar: "carro-que-nao-existe" } }).f.carroAtual().id, "rubro");

  const bloqueado = carregarJogo({ armazenamentoQuebrado: true });
  assert.equal(bloqueado.f.carroAtual().id, "rubro");
  assert.doesNotThrow(() => bloqueado.f.liberarCarro("viper"), "gravar a liberação bloqueada não derruba");
  assert.doesNotThrow(() => bloqueado.f.definirCarro("viper"), "gravar a escolha bloqueada não derruba");
  assert.equal(bloqueado.f.carroAtual().id, "viper", "vale nesta sessão");
});

test("definirCarro grava a escolha e recusa um id desconhecido sem mudar nada", () => {
  const j = carregarJogo({ armazenamento: { ...TODOS } });

  assert.equal(j.f.definirCarro("solar"), true);
  assert.equal(j.armazenamento.retroTurboCar, "solar");
  assert.equal(j.f.carroAtual().id, "solar");

  assert.equal(j.f.definirCarro("fusca"), false);
  assert.equal(j.f.carroAtual().id, "solar");
  assert.equal(j.armazenamento.retroTurboCar, "solar");
});

// ---------- Tela ----------

test("index.html: botão CARROS no menu e a tela com prévia, setas, bolinhas e dois botões", () => {
  const html = lerArquivo("index.html");

  for (const id of ["carsBtn", "carScreen", "carPreview", "carPrevBtn", "carNextBtn", "carName", "carSwatches", "chooseCarBtn", "closeCarBtn"]) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }

  assert.match(html, /<section id="carScreen" class="screen hidden">/, "a tela nasce escondida");
  assert.match(html, /js\/carros\/catalogo\.js/);
  assert.match(html, /js\/tela-inicial\/carros\.js/);
  assert.match(html, /css\/estilos\/carros\.css/);

  // O catálogo carrega antes do desenho do jogador, que o usa
  const scripts = carregarJogo({ armazenamento: { ...TODOS } }).scripts;
  assert.ok(scripts.indexOf("js/carros/catalogo.js") < scripts.indexOf("js/carros/player.js"));
});

test("o botão do menu mostra o carro atual e acompanha o idioma", () => {
  const j = carregarJogo({ armazenamento: { ...TODOS } });

  assert.equal(j.elementos.carsBtn.textContent, "CARRO: RUBRO");
  j.f.definirIdioma("en");
  assert.equal(j.elementos.carsBtn.textContent, "CAR: RUBY");
  j.f.definirIdioma("es");
  assert.equal(j.elementos.carsBtn.textContent, "COCHE: RUBÍ");
});

test("uma bolinha de cor por carro, com o nome para leitor de tela e o atual marcado", () => {
  const j = carregarJogo({ armazenamento: { ...TODOS } });
  const bolinhas = j.avaliar("document.querySelectorAll('[data-carro]')");

  assert.equal(bolinhas.length, IDS.length);
  assert.deepEqual(plano(bolinhas.map((b) => b.getAttribute("data-carro"))), IDS);

  const ativa = bolinhas.filter((b) => b.classList.contains("ativo"));
  assert.equal(ativa.length, 1);
  assert.equal(ativa[0].getAttribute("data-carro"), "rubro");
  assert.equal(bolinhas[3].getAttribute("aria-label"), "VÍBORA");

  j.f.definirIdioma("en");
  assert.equal(bolinhas[3].getAttribute("aria-label"), "VIPER");
});

test("fluxo: abrir, trocar com as setas, escolher — o carro vale, fica salvo e a tela fecha", () => {
  const j = carregarJogo({ armazenamento: { ...TODOS } });
  const tela = j.elementos.carScreen;

  assert.ok(tela.classList.contains("hidden"));
  clicar(j, "carsBtn");
  assert.ok(!tela.classList.contains("hidden"), "abriu");
  assert.equal(j.elementos.carName.textContent, "RUBRO");

  clicar(j, "carNextBtn");
  assert.equal(j.elementos.carName.textContent, "COBALTO");
  clicar(j, "carNextBtn");
  assert.equal(j.elementos.carName.textContent, "SOLAR");

  // Ainda é só prévia: nada mudou de verdade
  assert.equal(j.f.carroAtual().id, "rubro");
  assert.equal(j.armazenamento.retroTurboCar, undefined);

  clicar(j, "chooseCarBtn");
  assert.ok(tela.classList.contains("hidden"), "fechou");
  assert.equal(j.f.carroAtual().id, "solar");
  assert.equal(j.armazenamento.retroTurboCar, "solar");
  assert.equal(j.elementos.carsBtn.textContent, "CARRO: SOLAR");
});

test("VOLTAR descarta a prévia: o carro que valia continua valendo", () => {
  const j = carregarJogo({ armazenamento: { ...TODOS, retroTurboCar: "viper" } });

  clicar(j, "carsBtn");
  assert.equal(j.elementos.carName.textContent, "VÍBORA", "abre no carro que está valendo");
  clicar(j, "carPrevBtn");
  clicar(j, "closeCarBtn");

  assert.ok(j.elementos.carScreen.classList.contains("hidden"));
  assert.equal(j.f.carroAtual().id, "viper");
  assert.equal(j.armazenamento.retroTurboCar, "viper");

  // Reabrir mostra de novo o carro que vale, não a prévia descartada
  clicar(j, "carsBtn");
  assert.equal(j.elementos.carName.textContent, "VÍBORA");
});

test("as setas dão a volta na lista (do último vai ao primeiro e vice-versa)", () => {
  const j = carregarJogo({ armazenamento: { ...TODOS } });

  clicar(j, "carsBtn");
  clicar(j, "carPrevBtn");
  assert.equal(j.elementos.carName.textContent, "NOTURNO");
  clicar(j, "carNextBtn");
  assert.equal(j.elementos.carName.textContent, "RUBRO");
});

test("clicar numa bolinha mostra aquele carro; as setas do teclado também funcionam, só com a tela aberta", () => {
  const j = carregarJogo({ armazenamento: { ...TODOS } });
  const bolinhas = j.avaliar("document.querySelectorAll('[data-carro]')");

  clicar(j, "carsBtn");
  const alvo = bolinhas[4];
  j.disparar(j.elementos.carSwatches, "click", { target: { closest: () => alvo } });
  assert.equal(j.elementos.carName.textContent, "FANTASMA");

  j.disparar("document", "keydown", { key: "ArrowLeft" });
  assert.equal(j.elementos.carName.textContent, "VÍBORA");
  j.disparar("document", "keydown", { key: "ArrowRight" });
  j.disparar("document", "keydown", { key: "ArrowRight" });
  assert.equal(j.elementos.carName.textContent, "NOTURNO");

  // Com a tela fechada, as setas não mexem na escolha
  clicar(j, "closeCarBtn");
  j.disparar("document", "keydown", { key: "ArrowRight" });
  assert.equal(j.f.carroAtual().id, "rubro");
});

test("trocar o idioma com a tela aberta refaz o nome do carro", () => {
  const j = carregarJogo({ armazenamento: { ...TODOS } });

  clicar(j, "carsBtn");
  clicar(j, "carNextBtn");
  assert.equal(j.elementos.carName.textContent, "COBALTO");
  j.f.definirIdioma("en");
  assert.equal(j.elementos.carName.textContent, "COBALT");
});

test("a prévia é redesenhada ao trocar de carro (usa o mesmo desenho do jogo)", () => {
  const j = carregarJogo({ armazenamento: { ...TODOS } });
  const c = j.avaliar("document.getElementById('carPreview')");
  c.__ctx = j.avaliar("document.createElement('canvas')").__ctx;

  clicar(j, "carsBtn");
  const antes = c.__ctx.__chamadas.fill || 0;
  clicar(j, "carNextBtn");
  assert.ok((c.__ctx.__chamadas.fill || 0) > antes + 20, "desenhou o carro inteiro de novo");
});

// ---------- Desenho e jogo ----------

test("todos os carros desenham sem erro no jogo, com e sem turbo, e em qualquer ângulo de direção", () => {
  for (const id of IDS) {
    const j = carregarJogo({ armazenamento: { ...TODOS, retroTurboCar: id } });
    j.novaPartida();

    for (const turbo of [false, true]) {
      j.v.gameState.isTurboActive = turbo;
      for (const steer of [-1, 0, 1]) {
        j.v.player.steer = steer;
        assert.doesNotThrow(() => j.f.drawPlayer(), `${id} turbo=${turbo} steer=${steer}`);
      }
    }
  }
});

test("cada carro usa a própria cor no desenho (a cor do corpo chega ao canvas)", () => {
  const coresNoDesenho = (id) => {
    const j = carregarJogo({ armazenamento: { ...TODOS, retroTurboCar: id } });
    j.novaPartida();

    // Espia as cores que o jogo põe nos degradês do carro
    const usadas = new Set();
    j.contexto.__espiar = (cor) => usadas.add(cor);
    j.avaliar("ctx.createLinearGradient = () => ({ addColorStop: (_, cor) => globalThis.__espiar(cor) });");
    j.f.drawPlayer();

    return { usadas, corpo: j.f.carroAtual().paleta.corpo[2] };
  };

  const rubro = coresNoDesenho("rubro");

  for (const id of IDS) {
    const { usadas, corpo } = coresNoDesenho(id);
    assert.ok(usadas.has(corpo), `${id}: cor do corpo no desenho`);
    if (id !== "rubro") assert.ok(!usadas.has(rubro.corpo), `${id} não pode usar o vermelho do Rubro`);
  }
});

test("a prévia e o jogo usam a mesma função de desenho (um único lugar para cada carro)", () => {
  const previa = lerArquivo("js/tela-inicial/carros.js");
  const jogador = lerArquivo("js/carros/player.js");

  assert.match(previa, /desenharCarroCompleto\(/);
  assert.match(jogador, /desenharCarroCompleto\(ctx,/);
});

// Roteiro fixo; retrato do estado final (igual ao usado nos testes de vista)
function rodarPartida(id) {
  const j = carregarJogo({ armazenamento: { ...TODOS, retroTurboCar: id } });
  j.semente(2026);
  j.f.iniciarPartida();
  j.semente(2026);

  for (let q = 0; q < 1200 && !j.v.gameState.isGameOver; q++) {
    j.v.input.left = q % 200 >= 30 && q % 200 < 90;
    j.v.input.right = q % 200 >= 110 && q % 200 < 170;
    if (q % 400 === 300) j.f.ativarTurbo();
    if (q % 400 === 340) j.f.desativarTurbo();
    j.f.simular(1, 1000 + q * (1000 / 60));
  }

  const v = j.v;
  return JSON.stringify({
    x: v.player.worldX.toFixed(9), score: v.gameState.score.toFixed(6), distancia: v.gameState.worldDistance.toFixed(9),
    turbo: v.gameState.turboEnergy.toFixed(6), nivel: v.gameState.nivel, over: v.gameState.isGameOver,
    obst: v.obstacles.map((o) => [o.type, o.worldX.toFixed(6), o.z.toFixed(6)]), combo: v.combo.sequencia,
    hitbox: [v.HITBOX_WIDTH_FACTOR, v.PLAYER_WORLD_WIDTH, v.player.width, v.player.height],
  });
}

test("física, hitbox, pontuação e turbo idênticos com qualquer carro (só o visual muda)", () => {
  const referencia = rodarPartida("rubro");
  assert.ok(Number(JSON.parse(referencia).distancia) > 5, "a partida realmente andou");

  for (const id of IDS.slice(1)) assert.equal(rodarPartida(id), referencia, id);
});

test("hitbox intacta: 84% da largura visual e largura do jogador iguais ao original", () => {
  const j = carregarJogo({ armazenamento: { ...TODOS, retroTurboCar: "noturno" } });

  assert.equal(j.v.HITBOX_WIDTH_FACTOR, 0.84);
  assert.equal(j.v.PLAYER_WORLD_WIDTH, 0.54);
});

test("reiniciar a partida mantém o carro escolhido", () => {
  const j = carregarJogo({ armazenamento: { ...TODOS, retroTurboCar: "fantasma" } });

  j.f.iniciarPartida();
  j.f.iniciarPartida();
  assert.equal(j.f.carroAtual().id, "fantasma");
});
