// Defesa 4.44.0: robôs novos, habilidades dos atuais, chefes por fase e ondas temáticas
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

test("defesa 4.44 — os 10 tipos de robô e os 5 chefes nascem e são desenhados sem erro", () => {
  const j = iniciar();

  j.avaliar("Object.keys(DEFESA_ROBOS).forEach((t, i) => { defesaCriarRobo(t, { d: i * 0.7 }); })");
  j.avaliar("DEFESA_CHEFES.forEach((c, i) => defesaCriarRobo('chefe', { variante: i, d: 5 + i }))");
  assert.equal(j.avaliar("defesaJogo.robos.length"), 15);
  j.avaliar("defesaJogo.robos[3].vida = 3; defesaJogo.robos[4].lentoTempo = 2; defesaJogo.robos[4].queimaTempo = 2");
  assert.doesNotThrow(() => j.avaliar("defesaPasso(0.1); defesaDesenhar()"));
});

test("defesa 4.44 — escudo absorve primeiro, blindagem reduz o dano e o divisor solta filhotes", () => {
  const j = iniciar();

  const esc = j.avaliar("(() => { const r = defesaCriarRobo('escudeiro'); return [r.escudo, r.vida]; })()");

  assert.ok(esc[0] > 0);
  j.avaliar("defesaDanificar(defesaJogo.robos[0], 10)");
  assert.equal(j.avaliar("defesaJogo.robos[0].vida"), esc[1], "o escudo levou o golpe");
  assert.equal(j.avaliar("defesaJogo.robos[0].escudo"), esc[0] - 10);

  j.avaliar("defesaJogo.robos = []; defesaCriarRobo('tanque')");
  const v0 = j.avaliar("defesaJogo.robos[0].vida");

  j.avaliar("defesaDanificar(defesaJogo.robos[0], 100)");
  assert.equal(Math.round(v0 - j.avaliar("defesaJogo.robos[0].vida")), 80, "tanque tira 20%");

  j.avaliar("defesaJogo.robos = []; defesaCriarRobo('divisor'); defesaJogo.robos[0].d = 3");
  j.avaliar("defesaDanificar(defesaJogo.robos[0], 99999)");
  assert.equal(j.avaliar("defesaJogo.robos.filter((r) => !r.morto && r.tipo === 'filhote').length"), 2);
});

test("defesa 4.44 — zangão desvia, fantasma some para as torres e curandeiro cura", () => {
  const j = iniciar();

  j.avaliar("defesaColocar(0, 0, 'atiradora')");
  j.avaliar("defesaCriarRobo('zangao'); defesaJogo.robos[0].x = 1.5; defesaJogo.robos[0].y = 0.5");
  j.avaliar("Math.random = () => 0");
  const v0 = j.avaliar("defesaJogo.robos[0].vida");

  j.avaliar("defesaAcertar({ x: 1.5, y: 0.5, alvo: defesaJogo.robos[0], alvoX: 1.5, alvoY: 0.5, dano: 50, raio: 0, lento: 0, lentoTempo: 0, cor: '#fff', tipo: 'atiradora', atr: {} })");
  assert.equal(j.avaliar("defesaJogo.robos[0].vida"), v0, "desviou");
  j.avaliar("Math.random = () => 0.99");
  j.avaliar("defesaAcertar({ x: 1.5, y: 0.5, alvo: defesaJogo.robos[0], alvoX: 1.5, alvoY: 0.5, dano: 50, raio: 0, lento: 0, lentoTempo: 0, cor: '#fff', tipo: 'atiradora', atr: {} })");
  assert.ok(j.avaliar("defesaJogo.robos[0].vida") < v0, "acertou");

  j.avaliar("defesaJogo.robos = []; defesaCriarRobo('fantasma'); const f = defesaJogo.robos[0]; f.x = 1.5; f.y = 0.5; f.oculto = true");
  assert.equal(j.avaliar("defesaEscolherAlvo(defesaJogo.torres[0], 20)"), null, "oculto não é alvo");
  j.avaliar("defesaJogo.robos[0].oculto = false");
  assert.ok(j.avaliar("defesaEscolherAlvo(defesaJogo.torres[0], 20)"));

  j.avaliar("defesaJogo.robos = []; defesaCriarRobo('curandeiro'); defesaCriarRobo('soldado')");
  j.avaliar("defesaJogo.robos.forEach((r) => { r.x = 2; r.y = 2; }); defesaJogo.robos[1].vida = 10; defesaJogo.robos[0].d = 0");
  j.avaliar("defesaHabilidadesDoRobo(defesaJogo.robos[0], 1.1)");
  assert.ok(j.avaliar("defesaJogo.robos[1].vida") > 10, "curou");
});

test("defesa 4.44 — chefes: colosso desliga torres, invocador chama batedores, gélido recompõe o escudo", () => {
  const j = iniciar();

  j.avaliar("defesaColocar(0, 0, 'atiradora')");
  j.avaliar("defesaCriarRobo('chefe', { variante: 0 }); const b = defesaJogo.robos[0]; b.x = 1; b.y = 1; b.relogioHab = 6.95");
  j.avaliar("defesaHabilidadesDoRobo(defesaJogo.robos[0], 0.1)");
  assert.ok(j.avaliar("defesaJogo.torres[0].desligada") > 0);
  const d = j.avaliar("defesaJogo.torres[0].recarga");

  j.avaliar("defesaPasso(0.5)");
  assert.equal(j.avaliar("defesaJogo.torres[0].recarga"), d, "torre desligada não recarrega nem atira");

  j.avaliar("defesaJogo.robos = []; defesaCriarRobo('chefe', { variante: 1 }); defesaJogo.robos[0].d = 4; defesaJogo.robos[0].relogioHab = 5.95");
  j.avaliar("defesaHabilidadesDoRobo(defesaJogo.robos[0], 0.1)");
  assert.equal(j.avaliar("defesaJogo.robos.filter((r) => r.tipo === 'batedor').length"), 2);

  j.avaliar("defesaJogo.robos = []; defesaCriarRobo('chefe', { variante: 2 }); const g = defesaJogo.robos[0]; g.escudo = 0; g.relogioHab = 7.95");
  j.avaliar("defesaHabilidadesDoRobo(defesaJogo.robos[0], 0.1)");
  assert.equal(j.avaliar("defesaJogo.robos[0].escudo"), j.avaliar("defesaJogo.robos[0].escudoMax"));
});

test("defesa 4.44 — ondas: 1 e 2 simples, temas depois, um chefe na 5 e dois a partir da 10", () => {
  const j = iniciar();
  const tipos = (onda) => j.avaliar(`[...new Set(defesaMontarOnda(${onda}, 0).map((i) => i.tipo))]`);

  assert.ok(tipos(1).every((t) => t === "batedor"));
  assert.ok(tipos(2).every((t) => ["batedor", "soldado"].includes(t)));
  assert.ok(tipos(6).includes("escudeiro") && tipos(6).includes("tanque"), "onda 6 é blindada");
  assert.ok(tipos(7).includes("fantasma") && tipos(7).includes("divisor"), "onda 7 é especial");
  assert.ok(tipos(11).includes("curandeiro"), "onda 11 é especial e tem curandeiro");
  assert.ok(tipos(8).includes("batedor") && !tipos(8).includes("tanque"), "onda 8 é enxame");
  assert.equal(j.avaliar("defesaMontarOnda(5, 0).filter((i) => i.tipo === 'chefe').length"), 1);
  assert.equal(j.avaliar("defesaMontarOnda(10, 2).filter((i) => i.tipo === 'chefe').map((i) => i.variante).join()"), "2,3");
  assert.equal(j.avaliar("defesaMontarOnda(9, 0).filter((i) => i.tipo === 'chefe').length"), 0);
});
