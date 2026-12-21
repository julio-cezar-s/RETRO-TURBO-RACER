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
    ultimaPos: null,       // onde sentiu o jogador pela última vez
    campoUltima: null,
    vendo: false,          // tem o jogador à vista neste quadro
    iscaAte: 0,            // > 0 enquanto está indo conferir uma isca
    sabe: false,           // true: viu o jogador entrar no esconderijo (ou o achou farejando)
    procuraResta: 0,
    fareja: 0,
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

// Escolhe um ponto para procurar: perto (em caminho) do último lugar em que sentiu o jogador
function labEscolherPontoDeProcura(m, mapa) {
  const base = m.ultimaPos || { x: m.x, y: m.y };
  const campo = labDistancias(mapa, Math.floor(base.x), Math.floor(base.y));
  const tam = mapa.tam;

  for (let t = 0; t < 40; t++) {
    const i = Math.floor(m.rnd() * tam * tam);

    if (campo[i] >= 2 && campo[i] <= 10) {
      const x = i % tam;

      m.alvo = { x, y: (i - x) / tam };
      m.campoAlvo = labDistancias(mapa, m.alvo.x, m.alvo.y);

      return;
    }
  }

  m.alvo = { x: Math.floor(base.x), y: Math.floor(base.y) };
  m.campoAlvo = labDistancias(mapa, m.alvo.x, m.alvo.y);
}

// A isca caiu em (x, y): se a criatura não está vendo o jogador e ouve o barulho, vai conferir e depois procura por perto.
// Devolve true se ela se distraiu.
function labMonstroOuvirIsca(m, mapa, x, y) {
  if (m.vendo) return false;                                       // te vendo, ela não liga para o barulho

  const campo = labDistancias(mapa, Math.floor(x), Math.floor(y));
  const d = campo[Math.floor(m.y) * mapa.tam + Math.floor(m.x)];

  if (d < 0 || d > LAB.isca.ouvidoAlcance) return false;

  m.estado = "procurando";
  m.procuraResta = LAB.monstro.procuraTempo;
  m.ultimaPos = { x, y };
  m.alvo = { x: Math.floor(x), y: Math.floor(y) };
  m.campoAlvo = campo;
  m.paradoPor = 0;
  m.sabe = false;
  m.iscaAte = LAB.monstro.procuraTempo;                            // enquanto durar, vai mais depressa ao ponto do barulho
  m.semRastro = 0;

  return true;
}

// Devolve eventos: "comecouCaca", "perdeu" (começou a procurar), "desistiu" (voltou a patrulhar), "descoberto" (achou o esconderijo)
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
  const escondido = Boolean(jogador.escondido);
  // Escondido e não descoberto: quieto e fora de vista (só o faro, mais abaixo, pode achá-lo)
  const invisivel = escondido && !m.sabe;
  const ouve = !invisivel && m.distanciaDeCaminho <= audicao * (m.estado === "cacando" ? 1.4 : 1);
  const ve = !invisivel && euclides <= alcanceVisao && labLinhaLivre(mapa, m.x, m.y, jogador.x, jogador.y);
  let sente = ouve || ve;

  m.vendo = ve;

  // Procurando perto de um esconderijo, ela pode farejar quem está dentro
  if (escondido && !m.sabe && m.estado !== "patrulha" && euclides < cfg.farejaAlcance) {
    m.fareja += dt;

    if (m.fareja >= 1) {
      m.fareja -= 1;

      if (m.rnd() < cfg.farejaChance) {
        m.sabe = true;
        sente = true;
        eventos.push("descoberto");
      }
    }
  } else {
    m.fareja = 0;
  }

  if (sente) {
    if (m.estado !== "cacando") {
      m.estado = "cacando";
      eventos.push("comecouCaca");
    }

    m.semRastro = 0;
    m.ultimaPos = { x: jogador.x, y: jogador.y };
    m.campoUltima = null;
  } else if (m.estado === "cacando") {
    m.semRastro += dt * (escondido ? cfg.perdeEscondido : 1);

    if (!m.campoUltima && m.ultimaPos) m.campoUltima = labDistancias(mapa, Math.floor(m.ultimaPos.x), Math.floor(m.ultimaPos.y));

    if (m.semRastro > cfg.perdeDepois) {
      // perdeu o rastro: procura por perto antes de voltar a patrulhar
      m.estado = "procurando";
      m.procuraResta = cfg.procuraTempo;
      m.alvo = null;
      m.paradoPor = 0;
      eventos.push("perdeu");
    }
  } else if (m.estado === "procurando") {
    m.procuraResta -= dt;

    if (m.procuraResta <= 0) {
      m.estado = "patrulha";
      m.alvo = null;
      eventos.push("desistiu");
    }
  }

  if (m.estado === "procurando") {
    if (!m.alvo || !m.campoAlvo || m.campoAlvo[Math.floor(m.y) * tam + Math.floor(m.x)] <= 1) {
      m.paradoPor += dt;

      if (!m.alvo || m.paradoPor > 0.8) {
        m.paradoPor = 0;
        labEscolherPontoDeProcura(m, mapa);
      }
    } else {
      labMonstroAndarPeloCampo(m, mapa, m.campoAlvo, (m.iscaAte > 0 ? LAB.isca.velocidade : cfg.procura) * m.fator * dt);
    }

    if (m.iscaAte > 0) m.iscaAte -= dt;
  } else if (m.estado === "cacando") {
    const passo = cfg.cacada * m.fator * dt;

    if (!sente && m.campoUltima) {
      // sem sentir o jogador: vai até o último lugar em que o sentiu (não o segue "por mágica")
      labMonstroAndarPeloCampo(m, mapa, m.campoUltima, passo);
    } else if (ve && euclides < 5 && labLinhaLivre(mapa, m.x, m.y, jogador.x, jogador.y)) {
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

  m.capturou = euclides < cfg.captura && !invisivel;

  return eventos;
}
