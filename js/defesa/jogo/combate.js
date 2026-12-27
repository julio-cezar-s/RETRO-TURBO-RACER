/* js/defesa/jogo/combate.js
   DEFESA DE TORRES: combate das torres: escolher o alvo mais perigoso, disparar e resolver o acerto dos tiros.
*/

// Escolhe o alvo da torre dentro do alcance.
function defesaEscolherAlvo(torre, alcance) {
  let melhor = null;
  let melhorGrande = null;

  for (const r of defesaJogo.robos) {
    if (r.morto || r.oculto) continue;
    if (Math.hypot(r.x - torre.x, r.y - torre.y) > alcance) continue;
    if (!melhor || r.d > melhor.d) melhor = r;
    if (torre.foco && DEFESA_ROBOS[r.tipo].grande && (!melhorGrande || r.d > melhorGrande.d)) melhorGrande = r;
  }

  return melhorGrande || melhor;
}

// Faz a torre atirar no alvo: vira o cano, dá o coice e cria o tiro.
function defesaDisparar(torre, alvo, atr) {
  torre.ang = Math.atan2(alvo.y - torre.y, alvo.x - torre.x);
  torre.coice = 0.12;

  if (DEFESA_TORRES[torre.tipo].cadeia) {
    defesaDispararTesla(torre, alvo, atr);

    return;
  }

  defesaJogo.tiros.push(defesaMontarTiro(torre, alvo, atr));
  defesaSom(torre.tipo);
}

// Resolve o que acontece quando um tiro chega: dano, área, gelo, veneno e efeitos.
function defesaAcertar(tiro) {
  const j = defesaJogo;
  const atr = tiro.atr || {};

  if (tiro.raio > 0) {
    for (const r of j.robos) {
      if (r.morto || Math.hypot(r.x - tiro.x, r.y - tiro.y) > tiro.raio) continue;

      defesaGolpe(r, atr, tiro.dano);
      if (tiro.lento > 0) defesaLentidao(r, tiro.lento, tiro.lentoTempo);
    }

    defesaEfeito(tiro.x, tiro.y, tiro.cor, 14, 3);
    j.particulas.push({ x: tiro.x, y: tiro.y, vx: 0, vy: 0, vida: 0.4, total: 0.4, cor: tiro.cor, anel: tiro.raio });
    defesaSom(tiro.tipo === "canhao" ? "explosao" : "impacto");
    return;
  }

  if (tiro.alvo && !tiro.alvo.morto && tiro.alvo.esquiva && Math.random() < tiro.alvo.esquiva) {
    // errou: o robô desviou
    defesaEfeito(tiro.alvo.x, tiro.alvo.y, "#ffffff", 2, 1.5);
    tiro.alvo.esquivou = 0.25;
    return;
  }

  if (tiro.alvo && !tiro.alvo.morto) {
    defesaGolpe(tiro.alvo, atr, tiro.dano);

    if (tiro.lento > 0 && !tiro.alvo.morto) defesaLentidao(tiro.alvo, tiro.lento, tiro.lentoTempo);
    if (tiro.ricochete) defesaRicochete(tiro);
  }

  defesaEfeito(tiro.x, tiro.y, tiro.forte ? "#ffffff" : tiro.cor, tiro.forte ? 7 : 3, tiro.forte ? 2 : 1.2);
  defesaSom("impacto");
}
