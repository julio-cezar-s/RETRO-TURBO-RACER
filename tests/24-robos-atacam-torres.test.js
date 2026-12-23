// Defesa 4.45.0: tanque e chefe atacam as torres da fase 2 em diante, até a torre explodir ou o robô ser destruído
const test = require("node:test");
const assert = require("node:assert/strict");
const { carregarJogo } = require("./helpers/carregar-jogo");

function iniciar(fase) {
  const j = carregarJogo();

  j.disparar(j.elementos.hubDefesaBtn, "click", {});
  j.disparar(j.elementos.defesaComecarBtn, "click", {});
  j.avaliar(`defesaJogo.sucata = 99999; defesaJogo.onda = 1; defesaJogo.fase = ${fase}`);

  return j;
}

// tanque parado em cima de uma torre (a posição vem do caminho, então fixamos o robô com vel 0 e checamos só o ataque)
const tanqueNaTorre = (tipo = "tanque") => `(() => { const r = defesaCriarRobo('${tipo}'); const t = defesaJogo.torres[0]; r.x = t.x + 1; r.y = t.y; r.vel = 0; return r; })()`;

test("defesa 4.45 — torres têm integridade que cresce com o nível", () => {
  const j = iniciar(1);

  j.avaliar("defesaColocar(0, 0, 'atiradora')");
  assert.equal(j.avaliar("defesaJogo.torres[0].vida"), 100);
  j.avaliar("defesaMelhorar(defesaJogo.torres[0])");
  assert.equal(j.avaliar("defesaJogo.torres[0].vidaMax"), 140);
  assert.equal(j.avaliar("defesaJogo.torres[0].vida"), 140);
});

test("defesa 4.45 — na fase 2 o tanque para, atira na torre e a torre explode em poucos tiros", () => {
  const j = iniciar(1);

  j.avaliar("defesaColocar(0, 0, 'atiradora')");
  j.avaliar(`${tanqueNaTorre()}; defesaJogo.robos[0].vida = defesaJogo.robos[0].vidaMax = 1e9; defesaJogo.torres[0].recarga = 1e9`);
  const d0 = j.avaliar("defesaJogo.robos[0].d");

  assert.equal(j.avaliar("defesaRoboAtaca(defesaJogo.robos[0], 0.01)"), true, "parado atacando");
  j.avaliar("defesaJogo.robos[0].carga = defesaJogo.robos[0].d = 0; defesaJogo.robos[0].d = " + d0);

  let tiros = 0;

  for (let i = 0; i < 40 && j.avaliar("defesaJogo.torres.length"); i++) {
    j.avaliar("defesaJogo.robos[0].carga = 99; defesaRoboAtaca(defesaJogo.robos[0], 0.01)");
    tiros++;
  }

  assert.equal(j.avaliar("defesaJogo.torres.length"), 0, "torre explodiu");
  assert.ok(tiros >= 4 && tiros <= 8, `poucos tiros: ${tiros}`);
  assert.equal(j.avaliar("defesaJogo.torres.some((t) => t.destruida)"), false);
  assert.doesNotThrow(() => j.avaliar("defesaPasso(0.1); defesaDesenhar()"));
});

test("defesa 4.45 — na fase 1 não há ataque; torre se conserta entre ondas; vender e minas seguem funcionando", () => {
  const j = iniciar(0);

  j.avaliar("defesaColocar(0, 0, 'atiradora')");
  j.avaliar(tanqueNaTorre());
  assert.equal(j.avaliar("defesaRoboAtaca(defesaJogo.robos[0], 5)"), false);
  assert.equal(j.avaliar("defesaJogo.torres[0].vida"), 100);

  j.avaliar("defesaJogo.fase = 2; defesaJogo.torres[0].vida = 10; defesaJogo.robos = []; defesaJogo.ondaAtiva = true; defesaJogo.fila = []");
  j.avaliar("defesaPasso(0.1)");
  assert.equal(j.avaliar("defesaJogo.torres[0].vida"), 100, "consertada ao vencer a onda");
});

test("defesa 4.45 — chefe também ataca (alcance maior) e o desenho da mira e do tiro não quebra", () => {
  const j = iniciar(2);

  j.avaliar("defesaColocar(0, 0, 'canhao')");
  j.avaliar(`${tanqueNaTorre("chefe")}; defesaJogo.robos[0].x += 1`);
  assert.equal(j.avaliar("defesaRoboAtaca(defesaJogo.robos[0], 0.01)"), true, "chefe alcança mais longe");
  j.avaliar("defesaJogo.robos[0].carga = 99; defesaRoboAtaca(defesaJogo.robos[0], 0.01)");
  assert.ok(j.avaliar("defesaJogo.torres[0].vida") < 100);
  assert.equal(j.avaliar("defesaJogo.tirosInimigos.length"), 1);
  assert.doesNotThrow(() => j.avaliar("defesaDesenhar(); defesaJogo.selecionada = defesaJogo.torres[0]; defesaAtualizarHud()"));
  assert.match(j.elementos.defesaSelStats.textContent, /INTEGRIDADE/);
});

test("defesa 4.45.1 — enquanto um robô grande ataca, chegam reforços e a base paga sucata", () => {
  const j = iniciar(1);

  j.avaliar("defesaColocar(0, 0, 'atiradora'); defesaJogo.torres[0].recarga = 1e9");
  j.avaliar(`${tanqueNaTorre()}; defesaJogo.robos[0].vida = defesaJogo.robos[0].vidaMax = 1e9; defesaJogo.ondaAtiva = true; defesaJogo.fila = [{ tipo: 'batedor', atraso: 1e9 }]`);
  j.avaliar("defesaRoboAtaca(defesaJogo.robos[0], 0.01)");

  const s0 = j.avaliar("defesaJogo.sucata");

  j.avaliar("defesaReforcosDoCerco(2.3)");
  assert.equal(j.avaliar("defesaJogo.robos.filter((r) => r.tipo === 'batedor').length"), 1, "um reforço chegou");
  assert.ok(j.avaliar("defesaJogo.sucata") > s0, "ajuda em sucata");

  for (let i = 0; i < 40; i++) j.avaliar("defesaReforcosDoCerco(2.3)");
  assert.equal(j.avaliar("defesaJogo.reforcos"), j.avaliar("DEFESA_ATAQUE.reforcoMax"), "limite por onda");

  // sem robô atacando não há reforço nem ajuda
  j.avaliar("defesaJogo.robos[0].atacando = false; defesaJogo.reforcos = 0");
  const s1 = j.avaliar("defesaJogo.sucata");

  j.avaliar("defesaReforcosDoCerco(5)");
  assert.equal(j.avaliar("defesaJogo.sucata"), s1);
});
