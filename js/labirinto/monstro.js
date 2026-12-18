/* js/labirinto/monstro.js
   A CRIATURA: patrulha o labirinto, ouve passos (mais longe quando o jogador corre) e enxerga o jogador de
   longe se ele estiver com a lanterna ligada. Ao sentir o jogador, caça; se perder o rastro por alguns segundos,
   volta a patrulhar. Anda seguindo o mapa de distâncias (busca em largura), então contorna paredes sem travar.
*/

function labNovoMonstro(mapa, fator, rnd) {
  return {
    x: mapa.monstroInicio.x,
    y: mapa.monstroInicio.y,
    estado: "patrulha",
    fator,
    rnd,
    alvo: null,
    campoAlvo: null,
    campoJogador: null,
    tempoCampo: 0,
    semRastro: 0,
    rosnou: false,
    distanciaDeCaminho: 999,
    paradoPor: 0,
  };
}

function labEscolherAlvoDePatrulha(m, mapa, jogador) {
  const tam = mapa.tam;
  const campo = labDistancias(mapa, Math.floor(m.x), Math.floor(m.y));

  // um bloco livre e distante da posição atual; de vez em quando, perto do jogador (a criatura "rodeia")
  for (let t = 0; t < 40; t++) {
    const i = Math.floor(m.rnd() * tam * tam);

    if (campo[i] > 14) {
      const x = i % tam;
      const y = (i - x) / tam;

      if (m.rnd() < 0.3) {
        const dj = Math.abs(x - jogador.x) + Math.abs(y - jogador.y);

        if (dj > 24) continue;
      }

      m.alvo = { x, y };
      m.campoAlvo = labDistancias(mapa, x, y);

      return;
    }
  }

  m.alvo = { x: Math.floor(jogador.x), y: Math.floor(jogador.y) };
  m.campoAlvo = labDistancias(mapa, m.alvo.x, m.alvo.y);
}

// Passo ao longo do campo de distâncias: vai para o vizinho mais perto do alvo
function labMonstroAndarPeloCampo(m, mapa, campo, passo) {
  const tam = mapa.tam;
  const tx = Math.floor(m.x);
  const ty = Math.floor(m.y);
  const atual = campo[ty * tam + tx];

  if (atual < 0) return;

  let melhor = null;
  let menor = atual;

  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = tx + dx;
    const ny = ty + dy;

    if (nx < 0 || ny < 0 || nx >= tam || ny >= tam) continue;

    const d = campo[ny * tam + nx];

    if (d >= 0 && d < menor) {
      menor = d;
      melhor = { x: nx + 0.5, y: ny + 0.5 };
    }
  }

  if (!melhor) return;

  const dx = melhor.x - m.x;
  const dy = melhor.y - m.y;
  const dist = Math.hypot(dx, dy) || 1;
  const anda = Math.min(passo, dist);

  m.x += (dx / dist) * anda;
  m.y += (dy / dist) * anda;
}

// Devolve eventos: "comecouCaca", "perdeu"
function labAtualizarMonstro(m, mapa, jogador, dt, nivelDeRuido, lanternaLigada) {
  const eventos = [];
  const tam = mapa.tam;
  const cfg = LAB.monstro;

  m.tempoCampo -= dt;

  if (m.tempoCampo <= 0) {
    m.tempoCampo = cfg.atualizaCaminho;
    m.campoJogador = labDistancias(mapa, Math.floor(jogador.x), Math.floor(jogador.y));
  }

  const campoJ = m.campoJogador;
  const tileM = Math.floor(m.y) * tam + Math.floor(m.x);

  m.distanciaDeCaminho = campoJ && campoJ[tileM] >= 0 ? campoJ[tileM] : 999;

  const audicao = nivelDeRuido === 2 ? cfg.audicaoCorrendo : nivelDeRuido === 1 ? cfg.audicaoAndando : cfg.audicaoParado;
  const euclides = Math.hypot(jogador.x - m.x, jogador.y - m.y);
  const alcanceVisao = lanternaLigada ? cfg.visao : cfg.visaoSemLanterna;
  const ouve = m.distanciaDeCaminho <= audicao * (m.estado === "cacando" ? 1.4 : 1);
  const ve = euclides <= alcanceVisao && labLinhaLivre(mapa, m.x, m.y, jogador.x, jogador.y);
  const sente = ouve || ve;

  if (sente) {
    if (m.estado !== "cacando") {
      m.estado = "cacando";
      eventos.push("comecouCaca");
    }

    m.semRastro = 0;
  } else if (m.estado === "cacando") {
    m.semRastro += dt;

    if (m.semRastro > cfg.perdeDepois) {
      m.estado = "patrulha";
      m.alvo = null;
      eventos.push("perdeu");
    }
  }

  if (m.estado === "cacando") {
    const passo = cfg.cacada * m.fator * dt;

    if (ve && euclides < 5 && labLinhaLivre(mapa, m.x, m.y, jogador.x, jogador.y)) {
      // à vista e perto: vai em linha reta (não trava em quina)
      const dx = jogador.x - m.x;
      const dy = jogador.y - m.y;
      const d = Math.hypot(dx, dy) || 1;
      const nx = m.x + (dx / d) * passo;
      const ny = m.y + (dy / d) * passo;

      if (!labSolido(mapa, nx, ny)) {
        m.x = nx;
        m.y = ny;
      } else if (campoJ) labMonstroAndarPeloCampo(m, mapa, campoJ, passo);
    } else if (campoJ) {
      labMonstroAndarPeloCampo(m, mapa, campoJ, passo);
    }
  } else {
    if (!m.alvo || !m.campoAlvo || m.campoAlvo[Math.floor(m.y) * tam + Math.floor(m.x)] <= 1) {
      m.paradoPor += dt;

      if (!m.alvo || m.paradoPor > 1.2) {
        m.paradoPor = 0;
        labEscolherAlvoDePatrulha(m, mapa, jogador);
      }
    } else {
      labMonstroAndarPeloCampo(m, mapa, m.campoAlvo, cfg.patrulha * m.fator * dt);
    }
  }

  m.capturou = euclides < cfg.captura;

  return eventos;
}
