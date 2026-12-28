/* js/labirinto/jogo/movimento.js
   LABIRINTO SOMBRIO: movimento e colisão do jogador: altura dos móveis, chão sob os pés, pulo e mover sem atravessar paredes.
*/

// ----- Movimento e colisão -----

// Altura em que dá para subir num móvel (0 se não dá para subir).
function labAlturaDoMovel(j, mv) {
  const modelo = j.modelosDeMoveis && j.modelosDeMoveis[mv.tipo];

  return modelo ? modelo.z1 : 0.6;
}

// Onde estão os pés: no chão, ou em cima do móvel baixo em que se pisa
function labChaoSobOsPes(j) {
  let chao = 0;

  for (const m of j.mapa.moveis) {
    const alt = labAlturaDoMovel(j, m);

    if (alt < 0.66 && Math.hypot(m.x - j.x, m.y - j.y) <= m.r + LAB.jogador.raio * 0.5) chao = Math.max(chao, alt);
  }

  return chao;
}

// Pulo (tecla V ou botão PULAR): física simples dos pés; a câmera sobe junto, mais devagar
function labAtualizarPulo(j, dt) {
  const cfg = LAB.pulo;
  const pede = labEntrada.pular;

  labEntrada.pular = false;

  if (j.escondido) {
    j.z = 0;
    j.vz = 0;
    j.noChao = true;

    return;
  }

  if (pede && j.noChao) {
    j.vz = cfg.impulso;
    j.noChao = false;
    labSomPulo(true);
  }

  const chao = labChaoSobOsPes(j);

  if (!j.noChao || j.z > chao + 0.001) {
    j.vz -= cfg.gravidade * dt;
    j.z += j.vz * dt;

    if (j.z <= chao) {
      const queda = -j.vz;

      j.z = chao;
      j.vz = 0;

      if (!j.noChao) {
        j.noChao = true;
        labSomPulo(false);
        if (queda > 1.5) j.ruidoDoPouso = 0.4;      // aterrissagem faz barulho (a criatura pode ouvir)
      }
    }
  } else {
    j.z = chao;
  }
}

// Move o jogador por dx e dy sem atravessar paredes nem móveis (desliza pelo encosto).
function labMover(j, dx, dy) {
  const r = LAB.jogador.raio;
  // com os pés acima do topo do móvel (pulo) dá para passar por cima
  const semMovel = (x, y) => j.mapa.moveis.every((m) => Math.hypot(m.x - x, m.y - y) > m.r + r || j.z + LAB.pulo.toleranciaDeSubida >= labAlturaDoMovel(j, m));
  const livre = (x, y) => semMovel(x, y) && !labSolido(j.mapa, x - r, y - r) && !labSolido(j.mapa, x + r, y - r) && !labSolido(j.mapa, x - r, y + r) && !labSolido(j.mapa, x + r, y + r);

  if (livre(j.x + dx, j.y)) j.x += dx;
  if (livre(j.x, j.y + dy)) j.y += dy;
}
