/* js/rua/motor.js
   CORRE-CORRE: regras do jogo, sem desenho e sem tela (por isso dá para testar).
   ruaNovoEstado() cria a partida; ruaPasso() avança o tempo; ruaMudarPista(), ruaPular() e ruaAbaixar() são os comandos.
*/

function ruaXDaPista(pista) {
  return (pista - 1) * RUA.larguraPista;
}

function ruaNovoEstado(semente = 4321) {
  const e = {
    rnd: ruaAleatorio(semente),
    tempo: 0,
    dist: 0,
    vel: RUA.velocidadeInicial,
    jogador: { x: 1, pista: 1, y: 0, vy: 0, noChao: true, morto: false, passo: 0, desliza: 0 },
    obstaculos: [],
    moedas: [],
    itens: [],                    // habilidades espalhadas pela rua
    efeitos: { escudo: 0, ima: 0, superpulo: 0, dobro: 0 },
    bonusDobro: 0,
    bonusFase: 0,
    impacto: { tremor: 0, flash: 0, cor: "255,40,40", t: 0, lado: 1 },   // efeitos físicos de bater: tremor de tela, clarão e a queda do corredor
    faseNum: 1,                   // fase atual (1, 2, 3...); o tipo de cenário é (faseNum - 1) % totalDeFases
    faseAviso: 3.2,               // tempo restante do aviso de fase na tela
    robo: { ativo: true, gap: RUA.robo.gapInicial, x: 0, tropeco: 0, fase: 0 },   // o robô do mal que persegue
    fronteira: 28,                // até onde a rua já foi criada
    livre: 1,                     // pista livre do último trecho
    moedasColetadas: 0,
    estado: "jogando",            // jogando | fim
    batida: null,                 // o que bateu no jogador
    eventos: [],
    particulas: [],
  };

  ruaGerar(e);

  return e;
}

function ruaPontos(e) {
  return Math.floor(e.dist) + e.moedasColetadas * RUA.moeda.pontos + (e.bonusDobro || 0) + (e.bonusFase || 0);
}

function ruaMudarPista(e, direcao) {
  if (e.estado !== "jogando") return false;

  const nova = Math.max(0, Math.min(RUA.pistas - 1, e.jogador.pista + direcao));

  if (nova === e.jogador.pista) return false;

  e.jogador.pista = nova;
  e.eventos.push("troca");

  return true;
}

function ruaPular(e) {
  const j = e.jogador;

  if (e.estado !== "jogando" || !j.noChao) return false;

  j.vy = RUA.impulso * (e.efeitos.superpulo > 0 ? RUA.itens.superpulo.fator : 1);
  j.noChao = false;
  j.desliza = 0;
  e.eventos.push("pulo");

  return true;
}

// Para baixo: no ar, cai rápido; no chão, desliza e passa por baixo das barreiras suspensas
function ruaAbaixar(e) {
  const j = e.jogador;

  if (e.estado !== "jogando") return false;

  if (j.noChao) {
    j.desliza = RUA.tempoDeslize;
    e.eventos.push("desliza");

    return true;
  }

  j.vy = Math.min(j.vy, -RUA.quedaRapida);

  return true;
}

function ruaAlturaDoCorpo(e) {
  return e.jogador.desliza > 0 ? RUA.corpo.altDeslize : RUA.corpo.alt;
}

function ruaPoeObstaculo(e, tipo, pista, s) {
  const m = RUA.obstaculos[tipo];

  e.obstaculos.push({ tipo, pista, s, prof: m.prof, larg: m.larg, alt: m.alt, piso: m.piso || 0, vrel: m.vrel, vivo: true, cor: Math.floor(e.rnd() * 6), fase: e.rnd() * 6.28 });
}

function ruaPoeItem(e, tipo, pista, s) {
  e.itens.push({ tipo, pista, s, y: 1.1, vivo: true });
}

function ruaPoeMoedas(e, pista, s0, n, alto = 0.9) {
  for (let i = 0; i < n; i += 1) e.moedas.push({ pista, s: s0 + i * 1.6, y: alto, vivo: true });
}

// Cria "trechos" de rua à frente. Cada trecho deixa sempre ao menos uma pista passável perto da pista livre anterior
function ruaGerar(e) {
  while (e.fronteira < e.dist + RUA.visao) {
    const s = e.fronteira;
    const fase = Math.floor(s / RUA.faseMetros) % RUA.totalDeFases;        // 0 centro, 1 pôr do sol, 2 noite, 3 chuva, 4 neve
    const volta = Math.floor(s / (RUA.faseMetros * RUA.totalDeFases));
    const dificuldade = Math.min(1, e.dist / 1500 + volta * 0.15);
    const maisMoto = fase === 2 ? 0.1 : 0;            // à noite vêm mais motos
    const maisBuraco = fase === 3 ? 0.1 : 0;          // na chuva a rua tem mais buracos
    const maisGente = fase === 1 ? 0.25 : 0;          // no fim da tarde a rua está cheia de gente
    const vizinhas = [e.livre - 1, e.livre, e.livre + 1].filter((p) => p >= 0 && p < RUA.pistas);
    const livre = vizinhas[Math.floor(e.rnd() * vizinhas.length)];
    const bloqueadas = [0, 1, 2].filter((p) => p !== livre);
    const sorteio = e.rnd();
    let ocupou = 7;

    const especial = e.rnd();

    if (s < 40) {
      // começo calmo: só uma lixeira ou nada
      if (sorteio < 0.6) ruaPoeObstaculo(e, "lixeira", bloqueadas[Math.floor(e.rnd() * 2)], s);
    } else if (s > 120 && especial < 0.1 + dificuldade * 0.08) {
      // túnel: barreira nas 3 pistas (deslize por baixo) e logo depois uma fileira de lixeiras (pule)
      for (const p of [0, 1, 2]) ruaPoeObstaculo(e, "barreira", p, s);

      for (const p of [0, 1, 2]) ruaPoeMoedas(e, p, s - 3, 3, 0.4);

      for (const p of [0, 1, 2]) if (p !== livre || e.rnd() < 0.7) ruaPoeObstaculo(e, "lixeira", p, s + 9);

      ocupou = 14;
    } else if (s > 120 && especial < 0.2 + maisBuraco + dificuldade * 0.1) {
      // buracos na rua: só pulando
      for (const p of bloqueadas) if (e.rnd() < 0.8) ruaPoeObstaculo(e, "buraco", p, s);

      ruaPoeMoedas(e, livre, s - 2, 4);
      ruaPoeMoedas(e, bloqueadas[0], s - 1.2, 3, 1.5);
      ocupou = 7;
    } else if (s > 150 && especial < 0.28 + maisBuraco + maisMoto + dificuldade * 0.12) {
      // moto vindo rápido na sua direção (duas, quando já está bem difícil)
      const pistas = [0, 1, 2].sort(() => e.rnd() - 0.5);

      ruaPoeObstaculo(e, "moto", pistas[0], s + 12);

      if (dificuldade > 0.5) ruaPoeObstaculo(e, "moto", pistas[1], s + 18);

      ruaPoeMoedas(e, pistas[2], s, 4);
      ocupou = dificuldade > 0.5 ? 24 : 18;      // espaço para a moto passar sem se misturar com o trecho seguinte
    } else if (sorteio < 0.22) {
      // fileira de lixeiras: dá para pular todas
      for (const p of [0, 1, 2]) if (e.rnd() < 0.8 || p === livre) ruaPoeObstaculo(e, "lixeira", p, s);

      ruaPoeMoedas(e, livre, s - 3, 3, 1.6);
    } else if (sorteio < 0.5) {
      // duas pistas fechadas por carros ou postes
      const sorte = dificuldade > 0.3 ? ["carro", "poste", "carro", "caminhao"] : ["carro", "poste"];

      for (const p of bloqueadas) ruaPoeObstaculo(e, sorte[Math.floor(e.rnd() * sorte.length)], p, s);

      ruaPoeMoedas(e, livre, s - 2, 5);
      ocupou = 10;
    } else if (sorteio < 0.72) {
      // pedestres atravessando o caminho
      for (const p of bloqueadas) if (e.rnd() < 0.5 + maisGente + dificuldade * 0.4) ruaPoeObstaculo(e, "pedestre", p, s + e.rnd() * 6);

      ruaPoeMoedas(e, livre, s - 2, 4);
    } else if (sorteio < 0.88 && dificuldade > 0.05) {
      // caminhão comprido numa pista e moedas nas outras
      ruaPoeObstaculo(e, "caminhao", bloqueadas[0], s + 4);
      ruaPoeObstaculo(e, "lixeira", bloqueadas[1], s);
      ruaPoeMoedas(e, livre, s - 2, 6);
      ocupou = 14;
    } else {
      // só moedas, com um arco por cima de uma lixeira
      ruaPoeObstaculo(e, "lixeira", livre, s + 3);
      ruaPoeMoedas(e, livre, s, 3, 1.1);
      ruaPoeMoedas(e, livre, s + 2.4, 1, 1.9);
      ruaPoeMoedas(e, livre, s + 4, 3, 1.1);
      ocupou = 8;
    }

    // de vez em quando deixa uma habilidade na pista livre, um pouco antes do trecho
    if (s > 60 && e.rnd() < 0.2) {
      const tipos = ["escudo", "ima", "superpulo", "dobro"];

      ruaPoeItem(e, tipos[Math.floor(e.rnd() * tipos.length)], livre, s - 5);
    }

    e.livre = livre;
    e.fronteira += ocupou + 6 + e.rnd() * 5 + Math.max(0, 8 - dificuldade * 8);
  }
}

function ruaParticula(e, x, y, cor, n = 6, forca = 1, tam = 6) {
  for (let i = 0; i < n; i += 1) {
    const a = e.rnd() * Math.PI * 2;
    const vida = 0.5 + (forca - 1) * 0.35;

    e.particulas.push({ x, y, vx: Math.cos(a) * 2 * forca * e.rnd(), vy: 1 + Math.abs(Math.sin(a)) * 3 * forca * e.rnd(), vida, total: vida, cor, tam });
  }
}

// Bateu: tremor de tela, clarão colorido (a duração é em segundos)
function ruaImpacto(e, forca, cor) {
  e.impacto.tremor = forca;
  e.impacto.tremorTotal = forca;
  e.impacto.flash = Math.min(1, 0.5 + forca * 0.5);
  e.impacto.cor = cor;
}

function ruaFacilita(x) {
  return 1 - (1 - x) * (1 - x);
}

// Posição do corredor derrubado em cada instante da cena de batida: é jogado para trás, gira no ar, quica e fica caído de lado
function ruaQueda(e) {
  const tt = e.impacto.t;
  const lado = e.impacto.lado;
  const voo = tt < 0.8 ? Math.max(0, 2.6 * tt * (0.8 - tt) * 2.2) : Math.max(0, 0.45 * Math.sin((tt - 0.8) * 10) * Math.exp(-(tt - 0.8) * 4));

  return {
    t: tt,
    y: voo,
    z: -0.9 * ruaFacilita(Math.min(1, tt / 0.7)),
    rot: lado * (Math.PI / 2 + Math.PI * 2 * (1 - ruaFacilita(Math.min(1, tt / 0.9)))),
    lado,
  };
}

// Anima a cena depois da batida (o jogo já acabou, mas a tela só vira "fim" depois de mostrar a queda em câmera lenta)
function ruaAnimaFim(e, dt) {
  const im = e.impacto;
  const lento = im.t < 0.5 ? 0.35 : 0.7;
  const d = dt * lento;

  im.t += dt;
  im.tremor = Math.max(0, im.tremor - dt);
  im.flash = Math.max(0, im.flash - dt * 1.6);
  e.tempo += d;
  e.dist += (e.velFim || 0) * Math.pow(Math.max(0, 1 - im.t / 0.3), 2) * d;

  if (e.batida === "robo") e.robo.gap = Math.max(0.7, e.robo.gap - 7 * dt);

  for (const q of e.particulas) {
    q.x += q.vx * d;
    q.y = Math.max(0, q.y + q.vy * d);
    q.vy -= 9 * d;
    q.vida -= d;
  }

  e.particulas = e.particulas.filter((q) => q.vida > 0);

  return im.t >= RUA.cenaDeBatida;
}

function ruaPasso(e, dt) {
  if (e.estado !== "jogando") return;

  const j = e.jogador;

  e.tempo += dt;
  e.vel = Math.min(RUA.velocidadeMaxima, RUA.velocidadeInicial + e.dist * RUA.ganhoDeVelocidade);
  e.dist += e.vel * dt;
  j.passo += e.vel * dt * 0.55;
  j.desliza = Math.max(0, j.desliza - dt);
  j.sacode = Math.max(0, (j.sacode || 0) - dt);
  e.impacto.tremor = Math.max(0, e.impacto.tremor - dt);
  e.impacto.flash = Math.max(0, e.impacto.flash - dt * 2.2);
  e.faseAviso = Math.max(0, e.faseAviso - dt);

  // mudou de fase: prêmio em pontos, aviso na tela e um escudo de presente logo à frente
  const faseAgora = Math.floor(e.dist / RUA.faseMetros) + 1;

  if (faseAgora > e.faseNum) {
    e.faseNum = faseAgora;
    e.faseAviso = 3.2;
    e.bonusFase += RUA.faseBonus;
    e.eventos.push("fase");
    ruaPoeItem(e, "escudo", 1, e.dist + 28);
  }

  // Pista (movimento suave) e pulo
  // fase de neve (5ª): o chão é escorregadio e a troca de pista fica mais lenta
  const gelo = (e.faseNum - 1) % RUA.totalDeFases === 4 ? 0.62 : 1;

  j.x += (j.pista - j.x) * Math.min(1, dt * RUA.trocaDePista * gelo);

  if (!j.noChao) {
    j.vy -= RUA.gravidade * dt;
    j.y += j.vy * dt;

    if (j.y <= 0) {
      j.y = 0;
      j.vy = 0;
      j.noChao = true;
    }
  }

  // Obstáculos: os pedestres vêm andando na sua direção
  const xj = (j.x - 1) * RUA.larguraPista;

  for (const o of e.obstaculos) {
    if (!o.vivo) continue;

    o.s -= o.vrel * dt;

    const dentroDaRua = o.s - o.prof / 2 < e.dist + RUA.corpo.prof / 2 && o.s + o.prof / 2 > e.dist - RUA.corpo.prof / 2;
    const lateral = Math.abs(xj - ruaXDaPista(o.pista)) < (o.larg + RUA.corpo.larg) / 2 - 0.22;

    if (dentroDaRua && lateral && j.y < o.alt - 0.12 && j.y + ruaAlturaDoCorpo(e) > o.piso + 0.1) {
      if (e.efeitos.escudo > 0) {
        // o escudo aguenta uma batida: estoura e leva o obstáculo junto
        e.efeitos.escudo = 0;
        o.vivo = false;
        e.eventos.push("escudo");
        ruaParticula(e, xj, j.y + 1, "#5ec8ff", 16);

        continue;
      }

      if (e.robo.tropeco > 0) continue;          // acabou de tropeçar: ainda está se levantando

      if (e.robo.ativo && e.robo.gap > RUA.robo.gapPerigo) {
        // primeira batida: tropeça, o robô chega bem perto e o jogador fica um instante invulnerável
        e.robo.gap = RUA.robo.gapTropeco;
        e.robo.tropeco = RUA.robo.invulneravel;
        e.eventos.push("tropeco");
        ruaParticula(e, xj, j.y + 1, "#ff9a3c", 14, 1.6, 7);
        ruaParticula(e, xj, j.y + 0.6, "#ffffff", 8, 1.2, 5);
        ruaParticula(e, xj, j.y + 0.4, "#8d93a3", 10, 1.8, 8);
        ruaImpacto(e, 0.5, "255,150,60");
        j.sacode = 0.6;

        continue;
      }

      e.batida = e.robo.ativo ? "robo" : o.tipo;
      e.estado = "fim";
      j.morto = true;
      e.eventos.push("batida");
      ruaParticula(e, xj, j.y + 1, "#ff5470", 18, 1.8, 7);
      ruaParticula(e, xj, j.y + 0.8, "#ffd23f", 14, 2.2, 6);
      ruaParticula(e, xj, j.y + 0.4, "#8d93a3", 16, 2.4, 9);
      ruaImpacto(e, 1, "255,30,30");
      e.impacto.lado = xj < 0 ? -1 : xj > 0 ? 1 : (e.rnd() < 0.5 ? -1 : 1);
      e.velFim = e.vel;

      return;
    }
  }

  // o robô do mal: segue o jogador de lado a lado, recua aos poucos e faz barulho de passos quando está perto
  const robo = e.robo;
  const antes = Math.floor(robo.fase / Math.PI);

  robo.tropeco = Math.max(0, robo.tropeco - dt);
  robo.gap = Math.min(RUA.robo.gapInicial, robo.gap + RUA.robo.recuo * dt);
  robo.x += (xj - robo.x) * Math.min(1, dt * 3.2);
  robo.fase += dt * e.vel * 0.5;

  if (robo.ativo && robo.gap < 5.5 && Math.floor(robo.fase / Math.PI) !== antes) e.eventos.push("pisada");

  // efeitos das habilidades: contam o tempo; o ímã puxa as moedas que estão logo à frente
  for (const k of Object.keys(e.efeitos)) e.efeitos[k] = Math.max(0, e.efeitos[k] - dt);

  for (const m of e.moedas) {
    if (!m.vivo) continue;

    if (e.efeitos.ima > 0 && m.s - e.dist > -1 && m.s - e.dist < 11) m.atraida = true;

    if (m.atraida) {
      const k = Math.min(1, dt * 9);

      if (m.x === undefined) m.x = ruaXDaPista(m.pista);

      m.s += (e.dist + 0.2 - m.s) * k;
      m.x += (xj - m.x) * k;
      m.y += (j.y + 0.9 - m.y) * k;
    }

    const cx = m.x === undefined ? ruaXDaPista(m.pista) : m.x;

    if (Math.abs(m.s - e.dist) < 0.8 && Math.abs(xj - cx) < RUA.larguraPista * 0.45 && m.y >= j.y - 0.3 && m.y <= j.y + RUA.corpo.alt + 0.2) {
      m.vivo = false;
      e.moedasColetadas += 1;

      if (e.efeitos.dobro > 0) e.bonusDobro += RUA.moeda.pontos;

      e.eventos.push("moeda");
      ruaParticula(e, cx, m.y, e.efeitos.dobro > 0 ? "#ffffff" : "#ffd23f", 4);
    }
  }

  for (const it of e.itens) {
    if (!it.vivo) continue;

    if (Math.abs(it.s - e.dist) < 0.9 && Math.abs(xj - ruaXDaPista(it.pista)) < RUA.larguraPista * 0.5 && it.y >= j.y - 0.4 && it.y <= j.y + RUA.corpo.alt + 0.4) {
      it.vivo = false;
      e.efeitos[it.tipo] = RUA.itens[it.tipo].tempo;
      e.eventos.push("item");
      ruaParticula(e, ruaXDaPista(it.pista), it.y, "#ffffff", 10);
    }
  }

  ruaGerar(e);

  e.obstaculos = e.obstaculos.filter((o) => o.vivo && o.s + o.prof / 2 > e.dist - 6);
  e.moedas = e.moedas.filter((m) => m.vivo && m.s > e.dist - 4);
  e.itens = e.itens.filter((it) => it.vivo && it.s > e.dist - 4);

  for (const q of e.particulas) {
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.vy -= 9 * dt;
    q.vida -= dt;
  }

  e.particulas = e.particulas.filter((q) => q.vida > 0);
}
