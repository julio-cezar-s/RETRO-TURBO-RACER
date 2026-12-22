// Defesa 4.43.0: torres novas (laser, tesla, lança-chamas, apoio), habilidades por nível, ramos e estatísticas
const test = require("node:test");
const assert = require("node:assert/strict");
const { carregarJogo } = require("./helpers/carregar-jogo");

function iniciar() {
  const j = carregarJogo();

  j.disparar(j.elementos.hubDefesaBtn, "click", {});
  j.disparar(j.elementos.defesaComecarBtn, "click", {});
  j.avaliar("defesaJogo.sucata = 99999; defesaJogo.onda = 1");

  return j;
}

// robô parado num ponto qualquer do mapa
const robo = (tipo, x, y) => `(() => { defesaCriarRobo('${tipo}'); const r = defesaJogo.robos[defesaJogo.robos.length - 1]; r.x = ${x}; r.y = ${y}; r.vel = 0; r.vida = r.vidaMax = 100000; return r; })()`;

test("defesa 4.43 — as 9 torres podem ser compradas, melhoradas até o ramo e desenhadas sem erro", () => {
  const j = iniciar();

  assert.equal(j.avaliar("DEFESA_ORDEM_TORRES.length"), 9);
  j.avaliar("DEFESA_ORDEM_TORRES.forEach((t, i) => defesaColocar(i, 0, t))");
  assert.equal(j.avaliar("defesaJogo.torres.length"), 9);

  j.avaliar("defesaJogo.torres.forEach((t, i) => { defesaMelhorar(t); defesaMelhorar(t, i % 2 ? 'b' : 'a'); })");
  assert.equal(j.avaliar("defesaJogo.torres.every((t) => t.nivel === 3 && (t.ramo === 'a' || t.ramo === 'b'))"), true);
  assert.equal(j.avaliar("defesaJogo.torres[1].ramo"), "b");

  j.avaliar("defesaJogo.selecionada = defesaJogo.torres[5]");
  assert.doesNotThrow(() => j.avaliar("defesaPasso(0.1); defesaDesenhar(); defesaAtualizarHud()"));
});

test("defesa 4.43 — habilidade do nível 2 e ramos mudam os atributos", () => {
  const j = iniciar();

  assert.equal(j.avaliar("defesaAtributos('atiradora', 1).critico"), undefined);
  assert.equal(j.avaliar("defesaAtributos('atiradora', 2).critico"), 0.2);
  assert.ok(j.avaliar("defesaAtributos('atiradora', 3, 'a').intervalo < defesaAtributos('atiradora', 3, 'b').intervalo"));
  assert.ok(j.avaliar("defesaAtributos('atiradora', 3, 'b').dano > defesaAtributos('atiradora', 3, 'a').dano"));
  assert.ok(j.avaliar("defesaAtributos('canhao', 3, 'b').alcance > defesaAtributos('canhao', 3, 'a').alcance"));
  assert.equal(j.avaliar("defesaAtributos('chama', 3, 'b').veneno"), true);
  // ramo só vale no nível 3
  assert.equal(j.avaliar("defesaAtributos('tesla', 2, 'a').semQueda"), undefined);
});

test("defesa 4.43 — tesla acerta vários robôs em cadeia e deixa o raio na tela", () => {
  const j = iniciar();

  j.avaliar("defesaColocar(0, 0, 'tesla')");
  j.avaliar(`${robo("soldado", 1.5, 0.5)}; ${robo("soldado", 2.4, 0.5)}; ${robo("soldado", 3.3, 0.5)}`);
  j.avaliar("defesaJogo.torres[0].recarga = 0; defesaPasso(0.01)");

  assert.equal(j.avaliar("defesaJogo.robos.filter((r) => r.vida < r.vidaMax).length"), 3, "cadeia de 2 saltos = 3 robôs");
  assert.equal(j.avaliar("defesaJogo.raios.length"), 1);
  assert.doesNotThrow(() => j.avaliar("defesaDesenhar()"));
});

test("defesa 4.43 — laser causa dano contínuo que cresce no mesmo alvo", () => {
  const j = iniciar();

  j.avaliar("defesaColocar(0, 0, 'laser')");
  j.avaliar(robo("tanque", 1.5, 0.5));
  j.avaliar("defesaPasso(0.1)");
  const primeiro = j.avaliar("defesaJogo.robos[0].vidaMax - defesaJogo.robos[0].vida");

  assert.ok(primeiro > 0);

  for (let i = 0; i < 30; i++) j.avaliar("defesaPasso(0.1)");
  const antes = j.avaliar("defesaJogo.robos[0].vida");

  j.avaliar("defesaPasso(0.1)");
  const depois = j.avaliar("defesaJogo.robos[0].vida");

  assert.ok(antes - depois > primeiro * 1.5, "dano por quadro maior depois de esquentar");
  assert.doesNotThrow(() => j.avaliar("defesaDesenhar()"));
});

test("defesa 4.43 — lança-chamas queima o robô e o ramo veneno o deixa frágil", () => {
  const j = iniciar();

  j.avaliar("defesaColocar(0, 0, 'chama')");
  j.avaliar(robo("soldado", 1.2, 0.5));
  j.avaliar("defesaJogo.torres[0].recarga = 0; defesaPasso(0.01)");
  assert.ok(j.avaliar("defesaJogo.robos[0].queimaTempo") > 0);

  const vida = j.avaliar("defesaJogo.robos[0].vida");

  j.avaliar("defesaPasso(0.5)");
  assert.ok(j.avaliar("defesaJogo.robos[0].vida") < vida, "continua perdendo vida queimando");

  j.avaliar("defesaJogo.torres[0].nivel = 3; defesaJogo.torres[0].ramo = 'b'; defesaJogo.torres[0].recarga = 0; defesaPasso(0.01)");
  assert.ok(j.avaliar("defesaJogo.robos[0].vulnTempo") > 0);
  assert.equal(j.avaliar("defesaJogo.robos[0].veneno"), true);
});

test("defesa 4.43 — apoio reforça as torres vizinhas, o ramo minador planta minas e o intendente dá sucata", () => {
  const j = iniciar();

  j.avaliar("defesaColocar(0, 0, 'atiradora'); defesaColocar(1, 0, 'apoio')");
  const base = j.avaliar("defesaAtributos('atiradora', 1).dano");

  assert.ok(j.avaliar("defesaAtributosDaTorre(defesaJogo.torres[0]).dano") > base * 1.2);
  j.avaliar("defesaColocar(11, 7, 'atiradora')");
  assert.equal(j.avaliar("defesaAtributosDaTorre(defesaJogo.torres[2]).dano"), base, "longe da aura não reforça");

  // minador: planta e a mina explode em robô terrestre
  j.avaliar("defesaJogo.torres[1].nivel = 3; defesaJogo.torres[1].ramo = 'a'; defesaJogo.torres[1].x = 2.5; defesaJogo.torres[1].y = 1.5");
  for (let i = 0; i < 80 && !j.avaliar("defesaJogo.minas.length"); i++) j.avaliar("defesaPasso(0.1)");
  assert.ok(j.avaliar("defesaJogo.minas.length") > 0, "minas plantadas no caminho");

  j.avaliar("defesaJogo.torres = defesaJogo.torres.filter((t) => t.tipo === 'apoio')");
  // robô terrestre exatamente em cima da mina (posição no caminho mais próxima dela)
  j.avaliar(`(() => {
    const m = defesaJogo.minas[0];
    defesaCriarRobo('soldado');
    const r = defesaJogo.robos[defesaJogo.robos.length - 1];
    let melhor = 1e9;
    for (let d = 0; d < defesaJogo.caminho.total; d += 0.02) {
      const p = defesaPontoNoCaminho(defesaJogo.caminho, d);
      const dist = Math.hypot(p.x - m.x, p.y - m.y);
      if (dist < melhor) { melhor = dist; r.d = d; }
    }
    r.vel = 0; r.vida = r.vidaMax = 1000;
  })()`);
  j.avaliar("defesaPasso(0.01)");
  assert.ok(j.avaliar("defesaJogo.robos[0].vida") < 1000, "mina causou dano");

  // intendente: sucata extra por abate dentro da aura
  j.avaliar("defesaJogo.torres[0].ramo = 'b'; defesaJogo.minas = []; defesaJogo.robos = []");
  j.avaliar(`(() => { const r = ${robo("batedor", "defesaJogo.torres[0].x + 0.5", "defesaJogo.torres[0].y")}; r.vida = 1; })()`);
  const s0 = j.avaliar("defesaJogo.sucata");

  j.avaliar("defesaDanificar(defesaJogo.robos[0], 5)");
  assert.equal(j.avaliar("defesaJogo.sucata") - s0, j.avaliar("DEFESA_ROBOS.batedor.premio") + 2);
});

test("defesa 4.43 — barra da torre: estatísticas, habilidade e escolha de ramo no nível 2", () => {
  const j = iniciar();

  j.avaliar("defesaColocar(0, 0, 'sniper'); defesaJogo.selecionada = defesaJogo.torres[0]; defesaAtualizarHud()");
  assert.match(j.elementos.defesaSelStats.textContent, /DANO 100/);

  j.avaliar("defesaMelhorar(defesaJogo.torres[0]); defesaAtualizarHud()");
  assert.equal(j.elementos.defesaRamoABtn.classList.contains("hidden"), false);
  assert.equal(j.elementos.defesaMelhorarBtn.classList.contains("hidden"), true);
  assert.match(j.elementos.defesaSelHab.textContent, /Caçador de grandes/);
  assert.match(j.elementos.defesaSelHab.textContent, /A\) Caçador/);

  // U no nível 2 pede para escolher; J escolhe o ramo A
  j.avaliar("defesaMelhorarPorTecla(defesaJogo.torres[0], 'a', true)");
  assert.equal(j.avaliar("defesaJogo.torres[0].nivel"), 2);
  j.avaliar("defesaMelhorarPorTecla(defesaJogo.torres[0], 'b', false); defesaAtualizarHud()");
  assert.equal(j.avaliar("defesaJogo.torres[0].ramo"), "b");
  assert.equal(j.elementos.defesaRamoABtn.classList.contains("hidden"), true);
  assert.match(j.elementos.defesaSelHab.textContent, /Execução/);
});
