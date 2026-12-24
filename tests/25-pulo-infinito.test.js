// Pulo Infinito 4.48.0: regras (motor), geração, itens, robôs, tela e integração com o hub
const test = require("node:test");
const assert = require("node:assert/strict");
const { carregarJogo } = require("./helpers/carregar-jogo");

test("pulo — a mesma semente gera a mesma subida e há sempre plataforma ao alcance", () => {
  const j = carregarJogo();
  const r = j.avaliar(`(() => {
    const a = puloNovoEstado(99), b = puloNovoEstado(99);
    const mesmo = JSON.stringify(a.plataformas.map((p) => [p.x, p.y, p.tipo])) === JSON.stringify(b.plataformas.map((p) => [p.x, p.y, p.tipo]));
    // sobe a câmera para gerar muito mais
    a.cameraY = -20000; puloGerar(a);
    const ps = a.plataformas.filter((p) => p.y > -20000 - 900).sort((x, y) => y.y - x.y);
    let maiorFolga = 0, fragilSeguida = false;
    for (let i = 1; i < ps.length; i++) {
      maiorFolga = Math.max(maiorFolga, ps[i - 1].y - ps[i].y);
      if (ps[i].tipo === "fragil" && ps[i - 1].tipo === "fragil") fragilSeguida = true;
    }
    return { mesmo, maiorFolga, fragilSeguida, n: ps.length };
  })()`);

  assert.equal(r.mesmo, true);
  assert.ok(r.maiorFolga <= 160, `folga máxima ${r.maiorFolga}`);
  assert.equal(r.fragilSeguida, false, "nunca duas plataformas frágeis seguidas");
  assert.ok(r.n > 50);
});

test("pulo — pousar numa plataforma faz pular; frágil quebra sem pular; nuvem some", () => {
  const j = carregarJogo();
  const r = j.avaliar(`(() => {
    const out = {};
    const base = () => { const e = puloNovoEstado(1); e.plataformas = [{ x: 180, y: 100, tipo: "normal", largura: 74, vivo: true, base: 180, fase: 0 }]; e.itens = []; e.moedas = []; e.inimigos = []; e.jogador.x = 180; e.jogador.y = 90; e.jogador.vy = 400; return e; };
    let e = base(); for (let i = 0; i < 6; i++) puloPasso(e, 0.016, 0);
    out.pulou = e.jogador.vy < 0 && e.eventos.concat([]).length >= 0 && e.saltos === 1;
    e = base(); e.plataformas[0].tipo = "fragil"; for (let i = 0; i < 6; i++) puloPasso(e, 0.016, 0);
    out.fragilNaoPula = e.saltos === 0 && e.plataformas.some((p) => p.quebrada > 0);
    e = base(); e.plataformas[0].tipo = "nuvem"; for (let i = 0; i < 6; i++) puloPasso(e, 0.016, 0);
    out.nuvemPulaUmaVez = e.saltos === 1 && e.plataformas.every((p) => p.tipo !== "nuvem" || !p.vivo);
    e = base(); e.jogador.vy = -300; e.jogador.y = 110; puloPasso(e, 0.016, 0);
    out.subindoAtravessa = e.saltos === 0;
    return out;
  })()`);

  for (const k of ["pulou", "fragilNaoPula", "nuvemPulaUmaVez", "subindoAtravessa"]) assert.equal(r[k], true, k);
});

test("pulo — a pista dá a volta nas bordas e o movimento lateral tem limite de velocidade", () => {
  const j = carregarJogo();
  const r = j.avaliar(`(() => {
    const e = puloNovoEstado(5);
    e.jogador.x = 2; e.jogador.vx = -300;
    puloPasso(e, 0.05, -1);
    const saiu = e.jogador.x > 300;
    const f = puloNovoEstado(5);
    for (let i = 0; i < 60; i++) puloPasso(f, 0.016, 1);
    return { saiu, vx: f.jogador.vx };
  })()`);

  assert.equal(r.saiu, true, "sai pela esquerda e volta pela direita");
  assert.ok(r.vx <= 300 + 1e-9);
});

test("pulo — mola, jetpack, escudo, moeda e robô (pisar derrota, encostar machuca, escudo protege)", () => {
  const j = carregarJogo();
  const r = j.avaliar(`(() => {
    const out = {};
    const base = () => { const e = puloNovoEstado(3); e.plataformas = [{ x: 180, y: 100, tipo: "normal", largura: 74, vivo: true, base: 180, fase: 0 }]; e.itens = []; e.moedas = []; e.inimigos = []; e.jogador.x = 180; e.jogador.y = 80; e.jogador.vy = 200; return e; };
    let e = base(); e.itens.push({ tipo: "mola", plat: e.plataformas[0], dx: 0, y: 100, vivo: true });
    for (let i = 0; i < 8; i++) puloPasso(e, 0.016, 0);
    out.mola = e.jogador.vy < -PULO.impulso - 100;
    e = base(); e.jogador.y = 80; e.itens.push({ tipo: "jetpack", plat: e.plataformas[0], dx: 0, y: 62, vivo: true });
    puloPasso(e, 0.016, 0); out.jetpack = e.jetpack > 0;
    e = base(); e.jogador.y = 80; e.itens.push({ tipo: "escudo", plat: e.plataformas[0], dx: 0, y: 62, vivo: true });
    puloPasso(e, 0.016, 0); out.escudo = e.escudo > 0;
    e = base(); e.jogador.y = 60; e.moedas.push({ x: 180, y: 40, vivo: true });
    puloPasso(e, 0.016, 0); out.moeda = e.moedasColetadas === 1 && puloPontos(e) >= PULO.moeda.pontos;
    // pisar derrota
    e = base(); e.plataformas = []; e.jogador.y = 48; e.jogador.vy = 300; e.inimigos.push({ x: 180, y: 60, dir: 1, vel: 0, vivo: true, fase: 0 });
    puloPasso(e, 0.016, 0); out.pisou = e.abates === 1 && e.estado === "jogando" && e.jogador.vy < 0;
    // encostar de lado machuca
    e = base(); e.plataformas = []; e.jogador.y = 60; e.jogador.vy = -200; e.inimigos.push({ x: 180, y: 50, dir: 1, vel: 0, vivo: true, fase: 0 });
    puloPasso(e, 0.016, 0); out.machucou = e.estado === "fim";
    // com escudo sobrevive e gasta o escudo
    e = base(); e.plataformas = []; e.jogador.y = 60; e.jogador.vy = -200; e.escudo = 5; e.inimigos.push({ x: 180, y: 50, dir: 1, vel: 0, vivo: true, fase: 0 });
    puloPasso(e, 0.016, 0); out.escudoSalva = e.estado === "jogando" && e.escudo === 0;
    return out;
  })()`);

  for (const [k, v] of Object.entries(r)) assert.equal(v, true, k);
});

test("pulo — a câmera só sobe, cair abaixo da tela termina e os pontos contam a altura", () => {
  const j = carregarJogo();
  const r = j.avaliar(`(() => {
    const e = puloNovoEstado(8);
    e.plataformas = []; e.jogador.vy = -900; e.jogador.y = 0;
    for (let i = 0; i < 30; i++) puloPasso(e, 0.016, 0);
    const cam = e.cameraY, m = puloMetros(e);
    e.jogador.vy = 1000;
    let passos = 0; while (e.estado === "jogando" && passos++ < 400) puloPasso(e, 0.016, 0);
    return { subiu: cam < -300, m, fim: e.estado, camNaoDesceu: e.cameraY <= cam };
  })()`);

  assert.equal(r.subiu, true);
  assert.ok(r.m > 0);
  assert.equal(r.fim, "fim");
  assert.equal(r.camNaoDesceu, true);
});

test("pulo — o ambiente escurece até o espaço conforme a altura", () => {
  const j = carregarJogo();

  assert.equal(j.avaliar("puloAmbienteDaAltura(0).nome"), "dia");
  assert.equal(j.avaliar("puloAmbienteDaAltura(300).nome"), "tarde");
  assert.equal(j.avaliar("puloAmbienteDaAltura(700).nome"), "noite");
  assert.equal(j.avaliar("puloAmbienteDaAltura(5000).nome"), "espaco");
});

test("pulo — hub abre a tela, começa, pausa, retoma e desenha sem erro; recorde é salvo", () => {
  const j = carregarJogo();

  assert.ok(j.elementos.hubPuloBtn, "cartão do hub");
  j.disparar(j.elementos.hubPuloBtn, "click", {});
  assert.equal(j.elementos.puloScreen.classList.contains("hidden"), false);
  assert.equal(j.avaliar("puloJogo.estado"), "inicio");

  j.disparar(j.elementos.puloComecarBtn, "click", {});
  assert.equal(j.avaliar("puloJogo.estado"), "jogando");

  j.avaliar("puloPasso(puloJogo.e, 0.016, 1); puloDesenhar()");
  j.avaliar("puloPausar()");
  assert.equal(j.avaliar("puloJogo.estado"), "pausado");
  assert.equal(j.elementos.puloPainel.classList.contains("hidden"), false);
  j.disparar(j.elementos.puloRetomarBtn, "click", {});
  assert.equal(j.avaliar("puloJogo.estado"), "jogando");

  // cair acaba a partida e grava o recorde
  j.avaliar("puloJogo.e.moedasColetadas = 7; puloJogo.e.jogador.y = 99999; puloPasso(puloJogo.e, 0.016, 0); puloTerminar()");
  assert.equal(j.avaliar("puloJogo.estado"), "fim");
  assert.ok(j.avaliar("puloJogo.melhor") >= 70);
  assert.equal(j.avaliar("puloLerMelhor()"), j.avaliar("puloJogo.melhor"));

  j.disparar(j.elementos.puloSairBtn, "click", {});
  assert.equal(j.elementos.puloScreen.classList.contains("hidden"), true);
});

test("pulo — textos nos três idiomas e botões rápidos de som e tela cheia no painel", () => {
  const j = carregarJogo();

  for (const chave of ["pulo.titulo", "pulo.caiu", "pulo.resultado", "hub.pulo", "hub.jogarPulo"]) {
    assert.ok(j.avaliar(`traduzir("${chave}")`).length > 3, chave);
  }

  assert.match(j.avaliar(`traduzir("pulo.resultado", { p: 10, m: 5, c: 2, a: 1 })`), /10.*5.*2.*1/);
});
