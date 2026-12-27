// Corre-Corre 4.49.0: regras (motor), geração, obstáculos, tela e integração com o hub
const test = require("node:test");
const assert = require("node:assert/strict");
const { carregarJogo } = require("./helpers/carregar-jogo");

test("rua — a mesma semente gera a mesma rua e todo trecho deixa uma pista passável", () => {
  const j = carregarJogo();
  const r = j.avaliar(`(() => {
    const a = ruaNovoEstado(77), b = ruaNovoEstado(77);
    const mesmo = JSON.stringify(a.obstaculos.map((o) => [o.tipo, o.pista, o.s])) === JSON.stringify(b.obstaculos.map((o) => [o.tipo, o.pista, o.s]));
    a.dist = 4000; ruaGerar(a);
    // agrupa por faixa de 6 m e confere que sempre existe uma pista sem obstáculo não pulável
    const tipoPulavel = (t) => RUA.obstaculos[t].pulavel;
    const faixas = new Map();
    for (const o of a.obstaculos) {
      const k = Math.round(o.s / 6);
      if (!faixas.has(k)) faixas.set(k, new Set());
      if (!tipoPulavel(o.tipo)) faixas.get(k).add(o.pista);
    }
    let fechou = false;
    for (const s of faixas.values()) if (s.size >= 3) fechou = true;
    return { mesmo, fechou, n: a.obstaculos.length, moedas: a.moedas.length };
  })()`);

  assert.equal(r.mesmo, true);
  assert.equal(r.fechou, false, "nunca as 3 pistas fechadas");
  assert.ok(r.n > 8 && r.moedas > 3);
});

test("rua — trocar de pista, pular e cair rápido", () => {
  const j = carregarJogo();
  const r = j.avaliar(`(() => {
    const e = ruaNovoEstado(1); e.obstaculos = []; e.moedas = []; e.fronteira = 1e9;
    const out = {};
    out.esq = ruaMudarPista(e, -1) && e.jogador.pista === 0;
    out.naoSaiDaRua = ruaMudarPista(e, -1) === false;
    for (let i = 0; i < 30; i++) ruaPasso(e, 0.016);
    out.chegou = Math.abs(e.jogador.x - 0) < 0.05;
    ruaMudarPista(e, 1); ruaMudarPista(e, 1); out.dir = e.jogador.pista === 2;
    out.pulou = ruaPular(e) && !e.jogador.noChao;
    out.semPuloDuplo = ruaPular(e) === false;
    let pico = 0;
    for (let i = 0; i < 12; i++) { ruaPasso(e, 0.016); pico = Math.max(pico, e.jogador.y); }
    out.pico = pico > 1.2 && pico < 2.2;
    ruaAbaixar(e);
    for (let i = 0; i < 40 && !e.jogador.noChao; i++) ruaPasso(e, 0.016);
    out.pousou = e.jogador.noChao && e.jogador.y === 0;
    return out;
  })()`);

  for (const [k, v] of Object.entries(r)) assert.equal(v, true, k);
});

test("rua — obstáculos: lixeira se pula, poste e carro não; pedestre anda na sua direção", () => {
  const j = carregarJogo();
  const r = j.avaliar(`(() => {
    const out = {};
    const base = () => { const e = ruaNovoEstado(2); e.robo.ativo = false; e.obstaculos = []; e.moedas = []; e.fronteira = 1e9; return e; };
    const rodar = (e, n) => { for (let i = 0; i < n && e.estado === "jogando"; i++) ruaPasso(e, 0.016); };
    let e = base(); ruaPoeObstaculo(e, "lixeira", 1, e.dist + 14); rodar(e, 80); out.lixeiraBate = e.estado === "fim" && e.batida === "lixeira";
    e = base(); ruaPoeObstaculo(e, "lixeira", 1, e.dist + 6); ruaPular(e); rodar(e, 80); out.lixeiraPulada = e.estado === "jogando";
    e = base(); ruaPoeObstaculo(e, "carro", 1, e.dist + 12); ruaPular(e); rodar(e, 120); out.carroNaoPula = e.estado === "fim";
    e = base(); ruaPoeObstaculo(e, "poste", 1, e.dist + 12); rodar(e, 120); out.posteBate = e.estado === "fim" && e.batida === "poste";
    e = base(); ruaPoeObstaculo(e, "caminhao", 1, e.dist + 12); ruaMudarPista(e, 1); rodar(e, 200); out.desviou = e.estado === "jogando";
    e = base(); ruaPoeObstaculo(e, "pedestre", 1, e.dist + 30); const s0 = e.obstaculos[0].s; rodar(e, 30); out.pedestreAnda = e.obstaculos[0].s < s0;
    return out;
  })()`);

  for (const [k, v] of Object.entries(r)) assert.equal(v, true, k);
});

test("rua — moedas contam pontos e a velocidade cresce com a distância até um limite", () => {
  const j = carregarJogo();
  const r = j.avaliar(`(() => {
    const e = ruaNovoEstado(4); e.obstaculos = []; e.fronteira = 1e9;
    e.moedas = [{ pista: 1, s: e.dist + 2, y: 0.9, vivo: true }];
    for (let i = 0; i < 20; i++) ruaPasso(e, 0.016);
    const moeda = e.moedasColetadas === 1 && ruaPontos(e) >= RUA.moeda.pontos;
    const f = ruaNovoEstado(4); f.obstaculos = []; f.moedas = []; f.fronteira = 1e9;
    ruaPasso(f, 0.016); const v0 = f.vel;
    f.dist = 100000; ruaPasso(f, 0.016);
    return { moeda, cresce: f.vel > v0, limite: f.vel === RUA.velocidadeMaxima };
  })()`);

  for (const [k, v] of Object.entries(r)) assert.equal(v, true, k);
});

test("rua — hub abre a tela, começa, comanda, pausa, retoma, bate e salva o recorde", () => {
  const j = carregarJogo();

  assert.ok(j.elementos.hubRuaBtn, "cartão do hub");
  j.disparar(j.elementos.hubRuaBtn, "click", {});
  assert.equal(j.elementos.ruaScreen.classList.contains("hidden"), false);
  assert.equal(j.avaliar("ruaJogo.estado"), "inicio");

  j.disparar(j.elementos.ruaComecarBtn, "click", {});
  assert.equal(j.avaliar("ruaJogo.estado"), "jogando");

  j.avaliar('ruaComando("direita"); ruaComando("cima"); ruaPasso(ruaJogo.e, 0.016); ruaDesenhar()');
  j.avaliar("ruaPausar()");
  assert.equal(j.avaliar("ruaJogo.estado"), "pausado");
  assert.equal(j.elementos.ruaPainel.classList.contains("hidden"), false);
  j.disparar(j.elementos.ruaRetomarBtn, "click", {});
  assert.equal(j.avaliar("ruaJogo.estado"), "jogando");

  j.avaliar('ruaJogo.e.moedasColetadas = 9; ruaJogo.e.dist = 50; ruaJogo.e.batida = "carro"; ruaJogo.e.estado = "fim"; ruaTerminar()');
  assert.equal(j.avaliar("ruaJogo.estado"), "fim");
  assert.ok(j.avaliar("ruaJogo.melhor") >= 140);
  assert.equal(j.avaliar("ruaLerMelhor()"), j.avaliar("ruaJogo.melhor"));
  assert.match(j.elementos.ruaResultado.textContent, /carro|car/i);

  j.disparar(j.elementos.ruaSairBtn, "click", {});
  assert.equal(j.elementos.ruaScreen.classList.contains("hidden"), true);
});

test("rua — textos nos três idiomas", () => {
  const j = carregarJogo();

  for (const chave of ["rua.titulo", "rua.bateu", "rua.resultado", "hub.rua", "hub.jogarRua"]) {
    assert.ok(j.avaliar(`traduzir("${chave}")`).length > 3, chave);
  }

  assert.match(j.avaliar(`traduzir("rua.resultado", { p: 10, m: 5, c: 2 })`), /10.*5.*2/);
});

test("rua — desafios novos: barreira (deslizar), buraco (pular) e moto rápida", () => {
  const j = carregarJogo();
  const r = j.avaliar(`(() => {
    const roda = (setup, acao) => {
      const e = ruaNovoEstado(3); e.robo.ativo = false; e.obstaculos = []; e.moedas = []; e.fronteira = 1e9;
      setup(e);
      if (acao) acao(e);
      for (let i = 0; i < 90 && e.estado === "jogando"; i++) ruaPasso(e, 0.016);
      return e;
    };
    const barreira = (e) => { for (const p of [0, 1, 2]) ruaPoeObstaculo(e, "barreira", p, e.dist + 4); };
    const out = {};
    out.emPe = roda(barreira).batida;
    out.deslizando = roda(barreira, (e) => { ruaAbaixar(e); }).batida;
    out.pulando = roda(barreira, (e) => { ruaPular(e); }).batida;
    out.deslizaTempo = (() => { const e = ruaNovoEstado(3); ruaAbaixar(e); const a = e.jogador.desliza; for (let i = 0; i < 70; i++) ruaPasso(e, 0.016); return [a, e.jogador.desliza]; })();
    const buraco = (e) => ruaPoeObstaculo(e, "buraco", 1, e.dist + 4);
    out.buracoAndando = roda(buraco).batida;
    out.buracoPulando = roda(buraco, (e) => { ruaPular(e); }).batida;
    const moto = ruaNovoEstado(3); moto.obstaculos = []; moto.fronteira = 1e9; ruaPoeObstaculo(moto, "moto", 0, moto.dist + 40);
    const antes = moto.obstaculos[0].s; for (let i = 0; i < 30; i++) ruaPasso(moto, 0.016);
    out.motoAndou = antes - moto.obstaculos[0].s;
    return out;
  })()`);

  assert.equal(r.emPe, "barreira");
  assert.equal(r.deslizando, null);
  assert.equal(r.pulando, "barreira");
  assert.ok(r.deslizaTempo[0] > 0.7 && r.deslizaTempo[1] === 0);
  assert.equal(r.buracoAndando, "buraco");
  assert.equal(r.buracoPulando, null);
  assert.ok(r.motoAndou > 4, "a moto vem andando rápido");
});

test("rua — habilidades: escudo, ímã, super pulo e moedas em dobro", () => {
  const j = carregarJogo();
  const r = j.avaliar(`(() => {
    const novo = () => { const e = ruaNovoEstado(5); e.robo.ativo = false; e.obstaculos = []; e.moedas = []; e.itens = []; e.fronteira = 1e9; return e; };
    const andar = (e, n) => { for (let i = 0; i < n && e.estado === "jogando"; i++) ruaPasso(e, 0.016); };
    const out = {};

    // pegar o item liga o efeito
    let e = novo(); ruaPoeItem(e, "escudo", 1, e.dist + 3); andar(e, 30);
    out.pegou = e.efeitos.escudo > 10;

    // o escudo aguenta uma batida e some; a segunda batida acaba o jogo
    e = novo(); e.efeitos.escudo = 10; ruaPoeObstaculo(e, "carro", 1, e.dist + 4); andar(e, 60);
    out.escudoAguentou = e.estado === "jogando" && e.efeitos.escudo === 0;
    ruaPoeObstaculo(e, "carro", 1, e.dist + 4); andar(e, 90);
    out.depoisBateu = e.estado === "fim";

    // ímã puxa moeda de outra pista; sem ímã não pega
    e = novo(); e.efeitos.ima = 9; ruaPoeMoedas(e, 2, e.dist + 6, 1); andar(e, 60);
    out.ima = e.moedasColetadas;
    e = novo(); ruaPoeMoedas(e, 2, e.dist + 6, 1); andar(e, 60);
    out.semIma = e.moedasColetadas;

    // super pulo sobe mais
    e = novo(); ruaPular(e); let a = 0; for (let i = 0; i < 40; i++) { ruaPasso(e, 0.016); a = Math.max(a, e.jogador.y); }
    e = novo(); e.efeitos.superpulo = 9; ruaPular(e); let b = 0; for (let i = 0; i < 60; i++) { ruaPasso(e, 0.016); b = Math.max(b, e.jogador.y); }
    out.pulo = [a, b];

    // dobro soma pontos extras
    e = novo(); e.efeitos.dobro = 9; ruaPoeMoedas(e, 1, e.dist + 3, 1); andar(e, 30);
    out.dobro = [e.moedasColetadas, e.bonusDobro];

    // efeitos acabam com o tempo
    e = novo(); e.efeitos.ima = 0.1; andar(e, 20); out.acabou = e.efeitos.ima === 0;
    return out;
  })()`);

  assert.equal(r.pegou, true);
  assert.equal(r.escudoAguentou, true);
  assert.equal(r.depoisBateu, true);
  assert.equal(r.ima, 1);
  assert.equal(r.semIma, 0);
  assert.ok(r.pulo[1] > r.pulo[0] * 1.5, "super pulo mais alto");
  assert.equal(r.dobro[0], 1);
  assert.equal(r.dobro[1], 10);
  assert.equal(r.acabou, true);
});

test("rua — robô do mal: primeira batida só tropeça, a segunda perto dele termina o jogo", () => {
  const j = carregarJogo();
  const r = j.avaliar(`(() => {
    const e = ruaNovoEstado(7); e.obstaculos = []; e.moedas = []; e.itens = []; e.fronteira = 1e9;
    const andar = (n) => { for (let i = 0; i < n && e.estado === "jogando"; i++) ruaPasso(e, 0.016); };
    const out = { gap0: e.robo.gap };
    ruaPoeObstaculo(e, "poste", 1, e.dist + 4); andar(40);
    out.estadoApos1 = e.estado; out.gapApos1 = e.robo.gap; out.tropeco = e.robo.tropeco > 0;
    // invulnerável logo depois: outro obstáculo colado não mata
    ruaPoeObstaculo(e, "poste", 1, e.dist + 1); andar(20);
    out.invulneravel = e.estado === "jogando";
    // espera o tempo do tropeço passar (robô continua perto) e bate de novo
    andar(120); ruaPoeObstaculo(e, "poste", 1, e.dist + 3); andar(60);
    out.estadoApos2 = e.estado; out.batida = e.batida;
    // o robô recua com o tempo
    const f = ruaNovoEstado(7); f.obstaculos = []; f.fronteira = 1e9; f.robo.gap = 2.2; for (let i = 0; i < 300; i++) ruaPasso(f, 0.016); out.recuou = f.robo.gap > 3.9;
    // ele segue a pista do jogador
    const g = ruaNovoEstado(7); g.obstaculos = []; g.fronteira = 1e9; ruaMudarPista(g, 1); for (let i = 0; i < 90; i++) ruaPasso(g, 0.016); out.segue = Math.abs(g.robo.x - (g.jogador.x - 1) * RUA.larguraPista) < 0.4;
    return out;
  })()`);

  assert.equal(r.gap0, 9);
  assert.equal(r.estadoApos1, "jogando");
  assert.ok(r.gapApos1 < 3 && r.tropeco);
  assert.equal(r.invulneravel, true);
  assert.equal(r.estadoApos2, "fim");
  assert.equal(r.batida, "robo");
  assert.equal(r.recuou, true);
  assert.equal(r.segue, true);
});

test("rua — fases: muda a cada 450 m com aviso, prêmio e escudo de presente", () => {
  const j = carregarJogo();
  const r = j.avaliar(`(() => {
    const e = ruaNovoEstado(9); e.robo.ativo = false; e.obstaculos = []; e.moedas = []; e.itens = []; e.fronteira = 1e9;
    const out = { inicio: e.faseNum, avisoInicial: e.faseAviso > 0 };
    const pontos0 = ruaPontos(e);
    e.dist = RUA.faseMetros - 1; ruaPasso(e, 0.016); out.aindaFase1 = e.faseNum;
    e.dist = RUA.faseMetros + 1; ruaPasso(e, 0.016);
    out.fase2 = e.faseNum; out.aviso = e.faseAviso > 3; out.bonus = e.bonusFase;
    out.escudoNaPista = e.itens.some((i) => i.tipo === "escudo");
    out.evento = e.eventos.includes("fase");
    out.pontos = ruaPontos(e) - Math.floor(e.dist) - pontos0 ;
    // volta ao ciclo: depois da 5ª vem a 1ª de novo, com a mesma regra de cenário
    const f = ruaNovoEstado(9); f.dist = RUA.faseMetros * 5 + 5; ruaPasso(f, 0.016); out.fase6 = f.faseNum; out.tipo6 = (f.faseNum - 1) % RUA.totalDeFases;
    // neve: troca de pista mais lenta
    const a = ruaNovoEstado(9); a.obstaculos = []; a.fronteira = 1e9; ruaMudarPista(a, 1); for (let i = 0; i < 10; i++) ruaPasso(a, 0.016);
    const b = ruaNovoEstado(9); b.obstaculos = []; b.fronteira = 1e9; b.dist = RUA.faseMetros * 4 + 5; b.faseNum = 5; ruaMudarPista(b, 1); for (let i = 0; i < 10; i++) ruaPasso(b, 0.016);
    out.gelo = [a.jogador.x, b.jogador.x];
    return out;
  })()`);

  assert.equal(r.inicio, 1);
  assert.equal(r.avisoInicial, true);
  assert.equal(r.aindaFase1, 1);
  assert.equal(r.fase2, 2);
  assert.equal(r.aviso, true);
  assert.equal(r.bonus, 100);
  assert.equal(r.escudoNaPista, true);
  assert.equal(r.evento, true);
  assert.equal(r.fase6, 6);
  assert.equal(r.tipo6, 0);
  assert.ok(r.gelo[1] < r.gelo[0] - 0.05, "no gelo a troca de pista é mais lenta");
});

test("rua — bater tem efeito físico: tremor, clarão, queda em câmera lenta e só depois a tela final", () => {
  const j = carregarJogo();
  const r = j.avaliar(`(() => {
    const e = ruaNovoEstado(11); e.robo.ativo = false; e.obstaculos = []; e.moedas = []; e.itens = []; e.fronteira = 1e9;
    const out = {};
    ruaPoeObstaculo(e, "carro", 1, e.dist + 4);
    for (let i = 0; i < 60 && e.estado === "jogando"; i++) ruaPasso(e, 0.016);
    out.fim = e.estado === "fim"; out.tremor = e.impacto.tremor > 0.9; out.flash = e.impacto.flash > 0.5;
    out.particulas = e.particulas.length > 30; out.lado = Math.abs(e.impacto.lado);
    // cena de queda: sobe, volta ao chão e fica deitado de lado
    let alto = 0, acabou = false, passos = 0;
    while (!acabou && passos < 400) { acabou = ruaAnimaFim(e, 0.016); alto = Math.max(alto, ruaQueda(e).y); passos++; }
    out.alto = alto; out.acabou = acabou; out.segundos = passos * 0.016;
    const q = ruaQueda(e); out.deitado = Math.abs(Math.abs(q.rot) - Math.PI / 2) < 0.2 && q.y < 0.5; out.recuou = q.z < -0.7;
    // tropeço (1ª batida com o robô): tremor menor e o corredor sacode
    const t = ruaNovoEstado(11); t.obstaculos = []; t.moedas = []; t.itens = []; t.fronteira = 1e9;
    ruaPoeObstaculo(t, "poste", 1, t.dist + 4);
    for (let i = 0; i < 60 && t.robo.tropeco === 0; i++) ruaPasso(t, 0.016);
    out.tropecou = t.estado === "jogando" && t.impacto.tremor > 0.3 && t.impacto.tremor < 0.6 && t.jogador.sacode > 0.3;
    return out;
  })()`);

  assert.equal(r.fim, true);
  assert.equal(r.tremor, true);
  assert.equal(r.flash, true);
  assert.equal(r.particulas, true);
  assert.equal(r.lado, 1);
  assert.ok(r.alto > 0.5, "o corredor é arremessado para cima");
  assert.equal(r.acabou, true);
  assert.ok(r.segundos >= 1.3 && r.segundos < 1.5);
  assert.equal(r.deitado, true);
  assert.equal(r.recuou, true);
  assert.equal(r.tropecou, true);
});
