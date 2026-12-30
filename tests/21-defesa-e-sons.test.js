// Defesa de torres (construir, ondas, fases, foco) e sons do tiro e da defesa.
const test = require("node:test");
const assert = require("node:assert/strict");
const { lerPasta } = require("./helpers/ler-pasta");
const { carregarJogo } = require("./helpers/carregar-jogo");
const fs = require("node:fs");
const path = require("node:path");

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
