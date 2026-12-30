/* js/tiro/mochila/usar.js
   Usar um item da mochila e explosões.
*/

// ----- Usar -----

// Devolve true se o item foi usado
function tiroUsarItem(jogo, id) {
  const m = tiroMochila(jogo);

  if (!TIRO_MOCHILA[id] || (m[id] || 0) <= 0 || jogo.vida <= 0) return false;

  if (id === "kit") return tiroUsarKit(jogo);

  tiroListaDeProjeteis(jogo);

  const dx = Math.cos(jogo.ang);
  const dy = Math.sin(jogo.ang);
  const p = TIRO_MOCHILA[id];

  if (id === "bomba") {
    // plantada no chão, logo à frente (ou nos pés, se houver parede colada)
    const livre = tiroPodeAndar(jogo.x + dx * 0.8, jogo.y + dy * 0.8, 0.15);

    jogo.projeteis.push({ tipo: "bomba", x: jogo.x + (livre ? dx * 0.8 : 0), y: jogo.y + (livre ? dy * 0.8 : 0), z: 0, vx: 0, vy: 0, vz: 0, fusivel: p.fusivel, bip: 0 });
    tiroSomDeBombaPlantada();
  } else if (id === "faca") {
    jogo.projeteis.push({ tipo: "faca", x: jogo.x + dx * 0.4, y: jogo.y + dy * 0.4, z: 0.5 + jogo.inclinacao * 0.5, vx: dx * p.velocidade, vy: dy * p.velocidade, vz: jogo.inclinacao * 14, percorrido: 0 });
    tiroSomDeArremesso(true);
  } else {
    // granada e atordoante: arco que sobe mais se você olha para cima
    jogo.projeteis.push({ tipo: id, x: jogo.x + dx * 0.4, y: jogo.y + dy * 0.4, z: 0.5, vx: dx * p.velocidade, vy: dy * p.velocidade, vz: 1.2 + jogo.inclinacao * 8, fusivel: p.fusivel });
    tiroSomDeArremesso(false);
  }

  m[id]--;
  jogo.recuo = Math.max(jogo.recuo, 0.35);

  return true;
}

// Garante que existam as listas de projéteis e de explosões da partida.
function tiroListaDeProjeteis(jogo) {
  if (!jogo.projeteis) jogo.projeteis = [];
  if (!jogo.explosoes) jogo.explosoes = [];
}

// ----- Explosões -----

// Explode um projétil: dano em área aos inimigos (e a você, em parte), atordoamento e efeitos.
function tiroExplodir(jogo, proj) {
  const def = TIRO_MOCHILA[proj.tipo];
  const atordoa = proj.tipo === "atordoante";
  const raio = def.raio;

  tiroListaDeProjeteis(jogo);
  jogo.explosoes.push({ x: proj.x, y: proj.y, t: 0, duracao: atordoa ? 0.35 : 0.6, raio, tipo: atordoa ? "clarao" : "explosao" });
  tiroSomDeExplosao(proj.tipo);

  for (const e of jogo.inimigos) {
    if (e.estado === "morrendo") continue;

    const d = Math.hypot(e.x - proj.x, e.y - proj.y);

    if (d > raio || !tiroTemVisaoLivre(proj.x, proj.y, e.x, e.y)) continue;

    if (atordoa) {
      e.atordoado = def.duracao;
      e.estado = "ativo";
      e.pretende = "";
      e.reacao = 0;
    } else {
      tiroDanoNoInimigo(jogo, e, def.dano * (1 - 0.7 * (d / raio)));
    }
  }

  const dj = Math.hypot(jogo.x - proj.x, jogo.y - proj.y);

  if (dj <= raio) {
    if (atordoa) {
      jogo.brilho = Math.max(jogo.brilho || 0, Math.min(1, 1.2 - dj / raio * 0.6));
    } else if (tiroTemVisaoLivre(proj.x, proj.y, jogo.x, jogo.y)) {
      tiroDanoNoJogador(jogo, Math.round(def.dano * TIRO_MOCHILA.danoEmSi * (1 - 0.7 * (dj / raio))));
    }
  }

  if (!atordoa) jogo.tremor = Math.max(jogo.tremor || 0, Math.min(1, 1.4 - dj / (raio * 3)));
}

// Visão sem paredes entre dois pontos (a explosão não atravessa parede)
function tiroTemVisaoLivre(x0, y0, x1, y1) {
  return tiroTemVisao(x0, y0, x1, y1);
}
