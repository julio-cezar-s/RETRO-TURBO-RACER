/* js/defesa/especiais.js
   TORRES ESPECIAIS (4.43.0): o que as torres novas (laser, tesla, lança-chamas, apoio) e as habilidades/ramos fazem,
   mais os efeitos que elas deixam no mapa (feixes, raios, minas, ondas de apoio) e as estatísticas mostradas na barra.
   Os números de cada habilidade ficam em DEFESA_HABILIDADES (dados.js); aqui só está o comportamento.
*/

// ----- Atributos em jogo (nível + ramo + reforço das torres de apoio por perto) -----

function defesaAtributosDaTorre(t) {
  const atr = defesaAtributos(t.tipo, t.nivel, t.ramo);

  if (DEFESA_TORRES[t.tipo].apoio) return atr;

  let buffDano = 0;
  let buffCad = 0;

  for (const o of defesaJogo.torres) {
    if (o === t || !DEFESA_TORRES[o.tipo].apoio || o.desligada > 0) continue;

    const a = defesaAtributos(o.tipo, o.nivel, o.ramo);

    if (Math.hypot(o.x - t.x, o.y - t.y) <= a.alcance) {
      buffDano = Math.max(buffDano, a.buffDano);
      buffCad = Math.max(buffCad, a.buffCadencia);
    }
  }

  atr.dano *= 1 + buffDano;
  if (atr.intervalo > 0) atr.intervalo /= 1 + buffCad;
  atr.reforco = buffDano > 0 || buffCad > 0;

  return atr;
}

// ----- Dano e estados dos robôs -----

function defesaLentidao(robo, fator, tempo) {
  robo.lentoFator = robo.lentoTempo > 0 ? Math.min(robo.lentoFator, fator) : fator;
  robo.lentoTempo = Math.max(robo.lentoTempo, tempo);
}

function defesaQueimar(robo, atr) {
  robo.queimaDps = Math.max(robo.queimaTempo > 0 ? robo.queimaDps || 0 : 0, atr.queima);
  robo.queimaTempo = Math.max(robo.queimaTempo || 0, atr.queimaTempo || 2);
  robo.veneno = Boolean(atr.veneno);
}

// Um golpe: aplica os bônus da torre (grandes, lentos, execução) e os efeitos (queima, vulnerabilidade, atordoar)
function defesaGolpe(robo, atr, dano, semQueima = false) {
  if (!robo || robo.morto) return;

  let d = dano;

  if (atr.bonusGrande && DEFESA_ROBOS[robo.tipo].grande) d *= atr.bonusGrande;
  if (atr.bonusLento && robo.lentoTempo > 0) d *= atr.bonusLento;
  if (atr.execucao && robo.tipo !== "chefe" && robo.vida - d <= robo.vidaMax * atr.execucao) d = robo.vida + 1;

  defesaDanificar(robo, d);

  if (robo.morto) return;

  if (atr.queima && !semQueima) defesaQueimar(robo, atr);

  if (atr.vulnerabilidade) {
    robo.vuln = atr.vulnerabilidade;
    robo.vulnTempo = atr.queimaTempo || 3;
  }

  if (atr.atordoa) defesaLentidao(robo, 0.12, atr.atordoa);
}

// Fogo, veneno e fraqueza: andam sozinhos a cada quadro
function defesaAtualizarEstados(r, dt) {
  if (r.vulnTempo > 0) r.vulnTempo -= dt;

  if (r.queimaTempo > 0) {
    r.queimaTempo -= dt;
    defesaDanificar(r, (r.queimaDps || 0) * dt);

    if (!r.morto && Math.random() < dt * 9) {
      defesaJogo.particulas.push({
        x: r.x + (Math.random() - 0.5) * 0.3, y: r.y, vx: 0, vy: -0.5, vida: 0.4, total: 0.4,
        cor: r.veneno ? "#7dff4a" : Math.random() < 0.5 ? "#ff7a2e" : "#ffd23f", tam: 1.1,
      });
    }
  }
}

function defesaBonusDeAbate(robo) {
  let bonus = 0;

  for (const o of defesaJogo.torres) {
    if (!DEFESA_TORRES[o.tipo].apoio) continue;

    const a = defesaAtributos(o.tipo, o.nivel, o.ramo);

    if (a.bonusSucata && Math.hypot(o.x - robo.x, o.y - robo.y) <= a.alcance) bonus = Math.max(bonus, a.bonusSucata);
  }

  return bonus;
}

// ----- Tiros com efeitos extra -----

function defesaMontarTiro(torre, alvo, atr) {
  const dados = DEFESA_TORRES[torre.tipo];
  let dano = atr.dano;
  let forte = false;
  let lento = atr.lento;
  let lentoTempo = atr.lentoTempo;

  torre.contagem = (torre.contagem || 0) + 1;

  if (atr.critico && Math.random() < atr.critico) {
    dano *= 2;
    forte = true;
  }

  if (atr.rajadaN && torre.contagem % atr.rajadaN === 0) {
    dano *= atr.rajadaMult || 3;
    forte = true;
  }

  if (atr.congelaCada && torre.contagem % atr.congelaCada === 0) {
    lento = 0.05;
    lentoTempo = 0.8;
    forte = true;
  }

  return {
    x: torre.x + Math.cos(torre.ang) * 0.35,
    y: torre.y + Math.sin(torre.ang) * 0.35,
    alvo, alvoX: alvo.x, alvoY: alvo.y,
    vel: dados.vel, dano, raio: atr.raio, lento, lentoTempo,
    cor: dados.cor, tipo: torre.tipo, atr, forte, ricochete: atr.ricochete || 0,
  };
}

// Ricochete: o tiro salta para o robô mais perto do que foi atingido
function defesaRicochete(tiro) {
  let melhor = null;
  let dist = 1.7;

  for (const r of defesaJogo.robos) {
    if (r.morto || r === tiro.alvo) continue;

    const d = Math.hypot(r.x - tiro.x, r.y - tiro.y);

    if (d < dist) {
      dist = d;
      melhor = r;
    }
  }

  if (!melhor) return;

  defesaJogo.tiros.push({
    x: tiro.x, y: tiro.y, alvo: melhor, alvoX: melhor.x, alvoY: melhor.y, vel: 13,
    dano: tiro.dano * tiro.ricochete, raio: 0, lento: 0, lentoTempo: 0, cor: tiro.cor, tipo: tiro.tipo, atr: {}, ricochete: 0,
  });
}

// ----- Tesla: raio em cadeia -----

function defesaDispararTesla(t, alvo, atr) {
  const j = defesaJogo;
  const lista = [alvo];
  let atual = alvo;

  for (let i = 0; i < atr.cadeia; i += 1) {
    let prox = null;
    let dist = atr.salto;

    for (const r of j.robos) {
      if (r.morto || lista.includes(r)) continue;

      const d = Math.hypot(r.x - atual.x, r.y - atual.y);

      if (d < dist) {
        dist = d;
        prox = r;
      }
    }

    if (!prox) break;

    lista.push(prox);
    atual = prox;
  }

  const pontos = [{ x: t.x, y: t.y, torre: true }, ...lista.map((r) => ({ x: r.x, y: r.y, robo: r }))];

  lista.forEach((r, i) => defesaGolpe(r, atr, atr.dano * (atr.semQueda ? 1 : Math.pow(0.85, i))));

  t.ang = Math.atan2(alvo.y - t.y, alvo.x - t.x);
  t.coice = 0.14;
  j.raios.push({ pontos, cor: DEFESA_TORRES.tesla.cor, vida: 0.22, total: 0.22 });
  defesaSom("tesla");
}

// ----- Torres contínuas e de apoio (laser, lança-chamas, apoio) -----
// Devolve true se a torre foi tratada aqui (o laço normal de tiros não deve rodar para ela)

function defesaTorreEspecial(t, atr, dt) {
  const dados = DEFESA_TORRES[t.tipo];

  if (dados.apoio) {
    t.pulso = (t.pulso || 0) + dt;
    defesaAtualizarMinador(t, atr, dt);

    return true;
  }

  if (t.tipo === "laser") {
    defesaAtualizarLaser(t, atr, dt);

    return true;
  }

  if (t.tipo === "chama") {
    defesaAtualizarChama(t, atr, dt);

    return true;
  }

  return false;
}

function defesaAtualizarLaser(t, atr, dt) {
  let alvo = t.alvoLaser;

  if (!alvo || alvo.morto || Math.hypot(alvo.x - t.x, alvo.y - t.y) > atr.alcance || (t.foco && !DEFESA_ROBOS[alvo.tipo].grande)) {
    const novo = defesaEscolherAlvo(t, atr.alcance);

    if (novo !== alvo) t.calor = 0;

    alvo = novo;
    t.alvoLaser = novo;
  }

  if (!alvo) {
    t.calor = Math.max(0, (t.calor || 0) - dt * 2);
    t.feixes = [];

    return;
  }

  t.calor = (t.calor || 0) + dt;

  const mult = 1 + Math.min(atr.rampaMax, t.calor * atr.aquece);
  const alvos = [alvo];

  if (atr.alvos > 1) {
    let outro = null;
    let dist = atr.alcance;

    for (const r of defesaJogo.robos) {
      if (r.morto || r === alvo) continue;

      const d = Math.hypot(r.x - t.x, r.y - t.y);

      if (d < dist) {
        dist = d;
        outro = r;
      }
    }

    if (outro) alvos.push(outro);
  }

  for (const r of alvos) defesaGolpe(r, atr, atr.dano * mult * dt, true);

  t.feixes = alvos.filter((r) => !r.morto);
  t.feixeForca = mult;
  t.ang = Math.atan2(alvo.y - t.y, alvo.x - t.x);
  defesaSom("laser");
}

function defesaAtualizarChama(t, atr, dt) {
  t.chamando = Math.max(0, (t.chamando || 0) - dt);

  if (t.recarga > 0) return;

  const alvo = defesaEscolherAlvo(t, atr.alcance);

  if (!alvo) {
    t.recarga = 0;

    return;
  }

  const j = defesaJogo;
  const ang = Math.atan2(alvo.y - t.y, alvo.x - t.x);

  t.ang = ang;
  t.chamando = 0.32;
  t.recarga = atr.intervalo;

  for (const r of j.robos) {
    if (r.morto) continue;

    const dx = r.x - t.x;
    const dy = r.y - t.y;

    if (Math.hypot(dx, dy) > atr.alcance) continue;

    const dif = Math.atan2(dy, dx) - ang;

    if (Math.abs(Math.atan2(Math.sin(dif), Math.cos(dif))) <= atr.cone) defesaGolpe(r, atr, atr.dano);
  }

  for (let i = 0; i < 5; i += 1) {
    const a = ang + (Math.random() - 0.5) * atr.cone * 1.4;
    const v = 2.2 + Math.random() * 2.2;

    j.particulas.push({
      x: t.x + Math.cos(ang) * 0.3, y: t.y + Math.sin(ang) * 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      vida: 0.3 + Math.random() * 0.25, total: 0.5,
      cor: atr.veneno ? (Math.random() < 0.5 ? "#7dff4a" : "#c4ff9a") : Math.random() < 0.5 ? "#ff7a2e" : "#ffd23f", tam: 1.8,
    });
  }

  defesaSom("chama");
}

// ----- Minas (apoio, ramo Minador) -----

function defesaAtualizarMinador(t, atr, dt) {
  if (!atr.minaIntervalo) return;

  const j = defesaJogo;

  t.minaRelogio = (t.minaRelogio === undefined ? atr.minaIntervalo * 0.5 : t.minaRelogio) - dt;

  if (t.minaRelogio > 0) return;

  t.minaRelogio = atr.minaIntervalo;

  if (j.minas.filter((m) => m.dono === t).length >= 3) return;

  const opcoes = [];

  for (let d = 0.5; d < j.caminho.total - 0.5; d += 0.3) {
    const p = defesaPontoNoCaminho(j.caminho, d);

    if (Math.hypot(p.x - t.x, p.y - t.y) <= atr.alcance && !j.minas.some((m) => Math.hypot(m.x - p.x, m.y - p.y) < 0.5)) opcoes.push(p);
  }

  if (!opcoes.length) return;

  const p = opcoes[Math.floor(Math.random() * opcoes.length)];

  j.minas.push({ x: p.x, y: p.y, dano: atr.minaDano, raio: atr.minaRaio, dono: t, nasceu: j.relogio });
  defesaSom("construir");
}

function defesaAtualizarMinas() {
  const j = defesaJogo;

  if (!j.minas.length) return;

  for (const m of j.minas) {
    if (!j.robos.some((r) => !r.morto && !DEFESA_ROBOS[r.tipo].voa && Math.hypot(r.x - m.x, r.y - m.y) <= 0.38)) continue;

    for (const r of j.robos) {
      if (!r.morto && !DEFESA_ROBOS[r.tipo].voa && Math.hypot(r.x - m.x, r.y - m.y) <= m.raio) defesaGolpe(r, {}, m.dano);
    }

    m.explodiu = true;
    defesaEfeito(m.x, m.y, "#ffb27a", 12, 2.6);
    j.particulas.push({ x: m.x, y: m.y, vx: 0, vy: 0, vida: 0.4, total: 0.4, cor: "#ffb27a", anel: m.raio });
    defesaSom("explosao");
  }

  j.minas = j.minas.filter((m) => !m.explodiu);
}

// ----- Desenho dos efeitos -----

// No chão (antes das torres e dos robôs): minas e ondas de apoio
function defesaDesenharEfeitosSolo(ctx) {
  const j = defesaJogo;
  const { cel } = j.tam;

  for (const t of j.torres) {
    if (!DEFESA_TORRES[t.tipo].apoio) continue;

    const atr = defesaAtributos(t.tipo, t.nivel, t.ramo);
    const f = ((t.pulso || 0) * 0.45) % 1;

    ctx.strokeStyle = defesaRgba(DEFESA_TORRES.apoio.cor, 0.5 * (1 - f));
    ctx.lineWidth = Math.max(1.5, cel * 0.04);
    defesaElipseNoChao(ctx, defesaTelaX(t.x), defesaTelaY(t.y), atr.alcance * cel * (0.25 + 0.75 * f));
    ctx.stroke();
  }

  for (const m of j.minas) {
    const x = defesaTelaX(m.x);
    const y = defesaTelaY(m.y);
    const pisca = Math.sin((j.relogio - m.nasceu) * 7) > 0.2;

    defesaNoChao(ctx, x, y, () => {
      defesaSombraSuave(ctx, 0, 1, cel * 0.22, 0.5);
      defesaCirculo(ctx, 0, 0, cel * 0.15, "#2a2f3f", "#7d879f", Math.max(1.5, cel * 0.03));
      defesaCirculo(ctx, 0, 0, cel * 0.08, "#161a26");
    });
    defesaCirculo(ctx, x, y - cel * 0.03, cel * 0.035, pisca ? "#ff3b3b" : "#5a1a1a");
    if (pisca) defesaBrilho(ctx, x, y - cel * 0.03, cel * 0.14, "#ff3b3b", 0.55);
  }
}

// No alto (depois dos robôs): feixes do laser e raios da tesla
function defesaDesenharEfeitosAlto(ctx) {
  const j = defesaJogo;
  const { cel } = j.tam;
  const alturaRobo = (r) => cel * DEFESA_ROBOS[r.tipo].raio * (DEFESA_ROBOS[r.tipo].voa ? 2.2 : 1.4);

  for (const t of j.torres) {
    if (t.tipo !== "laser" || !t.feixes || !t.feixes.length) continue;

    const x0 = defesaTelaX(t.x);
    const y0 = defesaTelaY(t.y) - cel * (0.3 + 0.035 * (t.nivel - 1)) - cel * 0.12;
    const forca = Math.min(1, (t.feixeForca || 1) / 3);
    const cor = DEFESA_TORRES.laser.cor;

    for (const r of t.feixes) {
      const x1 = defesaTelaX(r.x);
      const y1 = defesaTelaY(r.y) - alturaRobo(r);
      const pulso = 0.85 + 0.15 * Math.sin(j.relogio * 40);

      ctx.lineCap = "round";
      ctx.strokeStyle = defesaRgba(cor, 0.28);
      ctx.lineWidth = cel * (0.14 + 0.1 * forca) * pulso;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.strokeStyle = defesaRgba(cor, 0.9);
      ctx.lineWidth = cel * (0.05 + 0.04 * forca);
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(1, cel * 0.02);
      ctx.stroke();
      ctx.lineCap = "butt";
      defesaBrilho(ctx, x1, y1, cel * (0.2 + 0.2 * forca), cor, 0.8);
      defesaCirculo(ctx, x1, y1, cel * 0.04, "#ffffff");
    }
  }

  defesaDesenharAtaquesDosRobos(ctx);

  for (const raio of j.raios) {
    const f = Math.max(0, raio.vida / raio.total);
    const pts = raio.pontos.map((p) => ({
      x: defesaTelaX(p.x),
      y: defesaTelaY(p.y) - (p.torre ? cel * 0.55 : alturaRobo(p.robo)),
    }));

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (const [largura, cor] of [[cel * 0.12, defesaRgba(raio.cor, 0.3 * f)], [cel * 0.04, defesaRgba(raio.cor, 0.95 * f)], [Math.max(1, cel * 0.015), `rgba(255,255,255,${f})`]]) {
      ctx.strokeStyle = cor;
      ctx.lineWidth = largura;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);

      for (let i = 1; i < pts.length; i += 1) {
        const a = pts[i - 1];
        const b = pts[i];
        const passos = 6;
        const nx = -(b.y - a.y);
        const ny = b.x - a.x;
        const comp = Math.hypot(nx, ny) || 1;

        for (let s = 1; s < passos; s += 1) {
          const u = s / passos;
          const tremor = (Math.random() - 0.5) * cel * 0.22;

          ctx.lineTo(a.x + (b.x - a.x) * u + (nx / comp) * tremor, a.y + (b.y - a.y) * u + (ny / comp) * tremor);
        }

        ctx.lineTo(b.x, b.y);
      }

      ctx.stroke();
    }

    ctx.lineCap = "butt";

    for (const p of pts.slice(1)) defesaBrilho(ctx, p.x, p.y, cel * 0.22, raio.cor, 0.7 * f);
  }
}

// ----- Estatísticas e textos da barra da torre -----

function defesaNumero(v) {
  return String(Math.round(v * 10) / 10);
}

function defesaEstatisticas(t) {
  const atr = defesaAtributosDaTorre(t);
  const dados = DEFESA_TORRES[t.tipo];

  if (dados.apoio) {
    return traduzir("defesa.statsApoio", { dano: Math.round(atr.buffDano * 100), cad: Math.round(atr.buffCadencia * 100), alc: defesaNumero(atr.alcance) });
  }

  if (t.tipo === "laser") return traduzir("defesa.statsContinuo", { dano: defesaNumero(atr.dano), alc: defesaNumero(atr.alcance) });
  if (t.tipo === "chama") return traduzir("defesa.statsContinuo", { dano: defesaNumero(atr.dano / atr.intervalo + atr.queima), alc: defesaNumero(atr.alcance) });

  return traduzir("defesa.statsTiro", { dano: defesaNumero(atr.dano), alc: defesaNumero(atr.alcance), cad: defesaNumero(1 / atr.intervalo) });
}

// Textos das habilidades e dos ramos ("Nome|descrição"); chamadas literais para o teste de idiomas achar cada chave
const DEFESA_TEXTOS_HAB = {
  atiradora: () => traduzir("defesa.hab.atiradora"),
  metralhadora: () => traduzir("defesa.hab.metralhadora"),
  canhao: () => traduzir("defesa.hab.canhao"),
  gelo: () => traduzir("defesa.hab.gelo"),
  sniper: () => traduzir("defesa.hab.sniper"),
  laser: () => traduzir("defesa.hab.laser"),
  tesla: () => traduzir("defesa.hab.tesla"),
  chama: () => traduzir("defesa.hab.chama"),
  apoio: () => traduzir("defesa.hab.apoio"),
};

const DEFESA_TEXTOS_RAMO = {
  atiradora: { a: () => traduzir("defesa.ramo.atiradora.a"), b: () => traduzir("defesa.ramo.atiradora.b") },
  metralhadora: { a: () => traduzir("defesa.ramo.metralhadora.a"), b: () => traduzir("defesa.ramo.metralhadora.b") },
  canhao: { a: () => traduzir("defesa.ramo.canhao.a"), b: () => traduzir("defesa.ramo.canhao.b") },
  gelo: { a: () => traduzir("defesa.ramo.gelo.a"), b: () => traduzir("defesa.ramo.gelo.b") },
  sniper: { a: () => traduzir("defesa.ramo.sniper.a"), b: () => traduzir("defesa.ramo.sniper.b") },
  laser: { a: () => traduzir("defesa.ramo.laser.a"), b: () => traduzir("defesa.ramo.laser.b") },
  tesla: { a: () => traduzir("defesa.ramo.tesla.a"), b: () => traduzir("defesa.ramo.tesla.b") },
  chama: { a: () => traduzir("defesa.ramo.chama.a"), b: () => traduzir("defesa.ramo.chama.b") },
  apoio: { a: () => traduzir("defesa.ramo.apoio.a"), b: () => traduzir("defesa.ramo.apoio.b") },
};

function defesaDividirTexto(texto) {
  const [nome, desc] = String(texto).split("|");

  return { nome, desc: desc || "" };
}

function defesaTextoHab(tipo) {
  return defesaDividirTexto(DEFESA_TEXTOS_HAB[tipo]());
}

function defesaTextoRamo(tipo, ramo) {
  return defesaDividirTexto(DEFESA_TEXTOS_RAMO[tipo][ramo]());
}

// Linha de habilidades da torre: a do nível 2, a do ramo escolhido ou as duas opções do ramo
function defesaDescricaoDaTorre(t) {
  const partes = [];

  if (t.nivel >= 2) {
    const h = defesaTextoHab(t.tipo);

    partes.push(`${h.nome}: ${h.desc}`);
  }

  if (t.ramo) {
    const r = defesaTextoRamo(t.tipo, t.ramo);

    partes.push(`${r.nome}: ${r.desc}`);
  } else if (t.nivel === 2) {
    const a = defesaTextoRamo(t.tipo, "a");
    const b = defesaTextoRamo(t.tipo, "b");

    partes.push(`A) ${a.nome}: ${a.desc}  B) ${b.nome}: ${b.desc}`);
  }

  return partes.join(" · ");
}

// ----- Robôs: habilidades, destroços (4.44.0) -----

// Peças voando e fumaça quando um robô é destruído
function defesaDestroços(robo) {
  const j = defesaJogo;
  const grande = DEFESA_ROBOS[robo.tipo].grande;

  for (let i = 0; i < (grande ? 10 : 6); i += 1) {
    j.particulas.push({
      x: robo.x, y: robo.y, vx: (Math.random() - 0.5) * 3.2, vy: -1.2 - Math.random() * 2, g: 7,
      vida: 0.55 + Math.random() * 0.3, total: 0.85, cor: Math.random() < 0.5 ? "#3a4056" : "#8a93ab", tam: 1.3,
    });
  }

  j.particulas.push({ x: robo.x, y: robo.y, vx: 0, vy: -0.5, vida: 0.7, total: 0.7, cor: "#555a6a", tam: grande ? 4 : 2.4 });
}

// Cura, invisibilidade e poderes do chefe: rodam a cada quadro para cada robô
function defesaHabilidadesDoRobo(r, dt) {
  const j = defesaJogo;
  const modelo = DEFESA_ROBOS[r.tipo];

  r.relogioHab += dt;
  r.esquivou = Math.max(0, (r.esquivou || 0) - dt);

  // furtivo: some para as torres por um tempo e reaparece
  if (modelo.furtivo) {
    const ciclo = modelo.furtivo.oculto + modelo.furtivo.visivel;

    r.oculto = (r.relogioHab + r.fase) % ciclo < modelo.furtivo.oculto;
  }

  // curandeiro e chefe "mestre": pulso de cura
  const cura = modelo.cura || (r.hab.includes("cura") ? { raio: 2.0, taxa: 0.025, intervalo: 1.5 } : null);

  if (cura) {
    r.pulsoCura = (r.pulsoCura || 0) + dt;

    if (r.pulsoCura >= cura.intervalo) {
      r.pulsoCura = 0;
      r.curou = 0.5;

      for (const o of j.robos) {
        if (o.morto || o === r || o.vida >= o.vidaMax || Math.hypot(o.x - r.x, o.y - r.y) > cura.raio) continue;

        o.vida = Math.min(o.vidaMax, o.vida + o.vidaMax * cura.taxa);
        o.curado = 0.7;                               // mostra o "+" verde em quem foi curado (4.46.3)
        j.particulas.push({ x: o.x, y: o.y, vx: 0, vy: -0.8, vida: 0.5, total: 0.5, cor: "#7dffb0", tam: 1.5 });
      }
    }

    r.curou = Math.max(0, (r.curou || 0) - dt);
  }

  r.curado = Math.max(0, (r.curado || 0) - dt);

  if (!r.hab.length) return;

  // EMP: desliga as torres por perto por alguns segundos
  if (r.hab.includes("emp") && r.relogioHab > 5 && Math.floor(r.relogioHab / 7) !== Math.floor((r.relogioHab - dt) / 7)) {
    for (const t of j.torres) {
      if (Math.hypot(t.x - r.x, t.y - r.y) <= 2.4) t.desligada = 2.4;
    }

    j.particulas.push({ x: r.x, y: r.y, vx: 0, vy: 0, vida: 0.6, total: 0.6, cor: "#8fd9ff", anel: 2.4 });
    defesaSom("emp");
  }

  // invocador: chama dois batedores
  if (r.hab.includes("invocar") && Math.floor(r.relogioHab / 6) !== Math.floor((r.relogioHab - dt) / 6) && r.relogioHab > 3) {
    for (let i = 0; i < 2; i += 1) defesaCriarRobo("batedor", { d: Math.max(0, r.d - 0.4 - i * 0.4) });

    j.particulas.push({ x: r.x, y: r.y, vx: 0, vy: 0, vida: 0.5, total: 0.5, cor: "#ffb347", anel: 1.1 });
  }

  // gélido: o escudo se recompõe de tempos em tempos
  if (r.hab.includes("escudoRegen") && Math.floor(r.relogioHab / 8) !== Math.floor((r.relogioHab - dt) / 8) && r.relogioHab > 4) {
    r.escudo = r.escudoMax;
    r.flashEscudo = 0.4;
  }
}

// ----- Robôs grandes atacam as torres (4.45.0) -----

// Devolve true enquanto o robô está parado atirando numa torre
function defesaRoboAtaca(r, dt) {
  const j = defesaJogo;
  const ataque = DEFESA_ROBOS[r.tipo].ataque;

  r.disparou = Math.max(0, (r.disparou || 0) - dt);

  if (!ataque || j.fase < DEFESA_ATAQUE.faseMinima) return false;

  let alvo = r.alvoTorre;

  if (!alvo || alvo.destruida || Math.hypot(alvo.x - r.x, alvo.y - r.y) > ataque.alcance) {
    let dist = ataque.alcance;

    alvo = null;

    for (const t of j.torres) {
      const d = Math.hypot(t.x - r.x, t.y - r.y);

      if (d < dist) {
        dist = d;
        alvo = t;
      }
    }

    if (alvo !== r.alvoTorre) r.carga = ataque.intervalo * 0.4;    // começa já meio carregado

    r.alvoTorre = alvo;
  }

  if (!alvo) {
    r.atacando = false;

    return false;
  }

  r.atacando = true;
  r.mira = Math.atan2(alvo.y - r.y, alvo.x - r.x);
  r.carga = (r.carga || 0) + dt;

  if (r.carga >= ataque.intervalo) {
    r.carga = 0;
    r.disparou = 0.25;
    defesaDanificarTorre(alvo, ataque.dano * (1 + DEFESA_ATAQUE.danoPorFase * j.fase), r);
  }

  return true;
}

function defesaDanificarTorre(t, dano, origem) {
  const j = defesaJogo;

  if (t.destruida) return;

  t.vida -= dano;
  t.flashDano = 0.2;
  j.tirosInimigos.push({ x0: origem.x, y0: origem.y, x1: t.x, y1: t.y, vida: 0.25, total: 0.25, voa: Boolean(DEFESA_ROBOS[origem.tipo].voa), chefe: origem.tipo === "chefe" });
  defesaSom("ataqueRobo");

  if (t.vida <= 0) {
    defesaDestruirTorre(t);

    return;
  }

  if (!j.avisoAtaque || j.relogio - j.avisoAtaque > 6) {
    j.avisoAtaque = j.relogio;
    defesaAvisar(traduzir("defesa.torreAtacada"));
  }
}

function defesaDestruirTorre(t) {
  const j = defesaJogo;
  const cor = DEFESA_TORRES[t.tipo].cor;

  t.destruida = true;
  j.torres = j.torres.filter((o) => o !== t);
  j.minas = j.minas.filter((m) => m.dono !== t);

  if (j.selecionada === t) j.selecionada = null;

  defesaEfeito(t.x, t.y, cor, 16, 3);
  j.particulas.push({ x: t.x, y: t.y, vx: 0, vy: 0, vida: 0.5, total: 0.5, cor: "#ffd9a0", anel: 1.3 });

  for (let i = 0; i < 10; i += 1) {
    j.particulas.push({
      x: t.x, y: t.y, vx: (Math.random() - 0.5) * 3.6, vy: -1.5 - Math.random() * 2.2, g: 7,
      vida: 0.6 + Math.random() * 0.4, total: 1, cor: Math.random() < 0.5 ? "#3a4056" : cor, tam: 1.4,
    });
  }

  j.particulas.push({ x: t.x, y: t.y, vx: 0, vy: -0.5, vida: 0.9, total: 0.9, cor: "#555a6a", tam: 4 });
  defesaSom("explosaoGrande");
  defesaAvisar(traduzir("defesa.torreDestruida"));
}

// Mira vermelha do robô que está carregando o tiro e o tiro em si
function defesaDesenharAtaquesDosRobos(ctx) {
  const j = defesaJogo;
  const { cel } = j.tam;
  const alturaRobo = (r) => cel * DEFESA_ROBOS[r.tipo].raio * (DEFESA_ROBOS[r.tipo].voa ? 2.2 : 1.5);

  for (const r of j.robos) {
    if (r.morto || !r.atacando || !r.alvoTorre) continue;

    const ataque = DEFESA_ROBOS[r.tipo].ataque;
    const f = Math.min(1, (r.carga || 0) / ataque.intervalo);

    ctx.strokeStyle = `rgba(255,70,100,${0.2 + 0.6 * f})`;
    ctx.lineWidth = Math.max(1, cel * (0.012 + 0.025 * f));
    ctx.setLineDash([cel * 0.1, cel * 0.08]);
    ctx.beginPath();
    ctx.moveTo(defesaTelaX(r.x), defesaTelaY(r.y) - alturaRobo(r));
    ctx.lineTo(defesaTelaX(r.alvoTorre.x), defesaTelaY(r.alvoTorre.y) - cel * 0.4);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  for (const ti of j.tirosInimigos) {
    const f = Math.max(0, ti.vida / ti.total);
    const x0 = defesaTelaX(ti.x0);
    const y0 = defesaTelaY(ti.y0) - cel * (ti.chefe ? 0.8 : 0.5);
    const x1 = defesaTelaX(ti.x1);
    const y1 = defesaTelaY(ti.y1) - cel * 0.4;

    ctx.lineCap = "round";
    ctx.strokeStyle = `rgba(255,60,90,${0.35 * f})`;
    ctx.lineWidth = cel * (ti.chefe ? 0.2 : 0.14);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,230,200,${f})`;
    ctx.lineWidth = cel * 0.045;
    ctx.stroke();
    ctx.lineCap = "butt";
    defesaBrilho(ctx, x1, y1, cel * (0.35 + 0.25 * (1 - f)), "#ff4d6d", 0.8 * f);
  }
}

// Enquanto algum robô grande está parado atirando numa torre: chegam reforços e a base ajuda com sucata
function defesaReforcosDoCerco(dt) {
  const j = defesaJogo;

  if (!j.robos.some((r) => !r.morto && r.atacando)) {
    j.reforcoRelogio = 0;

    return;
  }

  j.sucataFracao = (j.sucataFracao || 0) + dt * DEFESA_ATAQUE.sucataPorSegundo;

  while (j.sucataFracao >= 1) {
    j.sucataFracao -= 1;
    j.sucata += 1;
  }

  j.reforcoRelogio = (j.reforcoRelogio || 0) + dt;

  if (j.reforcoRelogio >= DEFESA_ATAQUE.reforcoIntervalo && (j.reforcos || 0) < DEFESA_ATAQUE.reforcoMax) {
    j.reforcoRelogio = 0;
    j.reforcos = (j.reforcos || 0) + 1;
    defesaCriarRobo(j.reforcos % 3 === 0 && j.onda >= 4 ? "soldado" : "batedor");
  }
}
