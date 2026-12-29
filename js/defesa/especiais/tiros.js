/* js/defesa/especiais/tiros.js
   DEFESA, TORRES ESPECIAIS (4.43.0): tiros com efeitos extra (montar o tiro, ricochete) e o raio em cadeia da tesla.
*/

// ----- Tiros com efeitos extra -----

// Monta o tiro de uma torre contra um alvo, já com os efeitos extra da habilidade e do ramo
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

// Raio da tesla: acerta o alvo e salta em cadeia para os robôs mais próximos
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
