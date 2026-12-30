/* js/tiro/inimigos/ondas.js
   Ondas: tamanho, pontos de nascimento e controle da onda.
*/

// ----- Ondas -----

// Quantidade de inimigos da onda.
function tiroTamanhoDaOnda(onda) {
  return TIRO.ondas.base + (onda - 1) * TIRO.ondas.porOnda;
}

// Um ponto de piso longe do jogador (e, de preferência, fora da vista dele)
function tiroPontoDeNascimento(jogo) {
  const candidatos = [];

  for (let y = 1; y < TIRO_MAPA.length - 1; y++) {
    for (let x = 1; x < TIRO_MAPA[0].length - 1; x++) {
      if (tiroParedeEm(x, y)) continue;

      const cx = x + 0.5;
      const cy = y + 0.5;

      if (Math.hypot(cx - jogo.x, cy - jogo.y) >= TIRO.ondas.distanciaMinimaDeNascimento) candidatos.push({ x: cx, y: cy });
    }
  }

  if (!candidatos.length) return { x: 1.5, y: 1.5 };

  const escondidos = candidatos.filter((c) => !tiroTemVisao(c.x, c.y, jogo.x, jogo.y));
  const lista = escondidos.length ? escondidos : candidatos;

  return lista[Math.floor(Math.random() * lista.length)];
}

// Começa uma onda nova, preparando a fila de inimigos.
function tiroIniciarOnda(jogo) {
  jogo.onda += 1;
  jogo.paraNascer = tiroTamanhoDaOnda(jogo.onda);
  jogo.tempoParaNascer = 0.6;
  jogo.avisoDeOnda = 2.4;
  tiroSomDeOnda();
  tiroLiberarArmas(jogo);
}

// Controla a fila de nascimentos e o fim da onda atual.
function tiroAtualizarOndas(jogo, dt) {
  const vivos = jogo.inimigos.filter((e) => e.estado !== "morrendo").length;

  if (jogo.paraNascer > 0) {
    jogo.tempoParaNascer -= dt;

    if (jogo.tempoParaNascer <= 0 && vivos < TIRO.ondas.vivosMaximo) {
      const ponto = tiroPontoDeNascimento(jogo);
      // A partir da onda 2 aparecem atiradores (1 a cada 3, mais nas ondas altas)
      const chanceDeAtirador = jogo.onda < 2 ? 0 : Math.min(0.55, 0.2 + jogo.onda * 0.05);

      jogo.inimigos.push(tiroNovoInimigo(Math.random() < chanceDeAtirador ? "atirador" : "drone", ponto.x, ponto.y));
      jogo.paraNascer -= 1;
      jogo.tempoParaNascer = TIRO.ondas.intervaloDeNascimento;
    }

    return;
  }

  if (vivos === 0) {
    jogo.pausaDeOnda -= dt;

    if (jogo.pausaDeOnda <= 0) {
      tiroIniciarOnda(jogo);
      jogo.pausaDeOnda = TIRO.ondas.pausaEntreOndas;
    }
  }
}
