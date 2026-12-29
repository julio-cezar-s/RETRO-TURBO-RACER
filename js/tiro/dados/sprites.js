/* js/tiro/dados/sprites.js
   TIRO: desenho dos inimigos e itens em 128 x 128, guardado em cache.
*/

// ----- Desenhos (sprites) dos inimigos e itens: pintados em 64 x 64 e guardados em 128 x 128, em cache -----

const TIRO_SPRITE = 128;
const tiroCacheDeSprites = new Map();

// Devolve o desenho (canvas 128x128) de um inimigo ou item, pintando só na primeira vez (fica em cache)
function tiroSprite(tipo, quadro, ferido, sombra = 0) {
  const chave = `${tipo}:${quadro}:${ferido ? 1 : 0}:${sombra}`;

  if (tiroCacheDeSprites.has(chave)) return tiroCacheDeSprites.get(chave);

  const c = tiroNovaTela(TIRO_SPRITE, TIRO_SPRITE);

  try {
    const g = c.getContext("2d");

    g.scale(TIRO_SPRITE / 64, TIRO_SPRITE / 64);

    // Quadro 4 = agachado: a mesma pessoa, mais baixa e um pouco mais larga, com os pés no chão
    const agachado = quadro === 4;

    if (agachado) {
      g.save();
      g.translate(-2, 64 * 0.36);
      g.scale(1.07, 0.64);
    }

    if (tipo === "drone") tiroPintarDrone(g, agachado ? 0 : quadro);
    else if (tipo === "atirador") tiroPintarAtirador(g, agachado ? 0 : quadro);
    else if (tipo === "municao") tiroPintarCaixaDeMunicao(g);
    else if (tipo === "vida") tiroPintarKitDeVida(g);
    else tiroPintarItemDaMochila(g, tipo, quadro);

    if (agachado) g.restore();

    if (ferido) {
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = "rgba(255,255,255,0.7)";
      g.fillRect(0, 0, 64, 64);
      g.globalCompositeOperation = "source-over";
    }

    // Longe = mais escuro, na mesma cor da névoa do cenário
    if (sombra > 0) {
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = `rgba(5,8,18,${(sombra * 0.2).toFixed(2)})`;
      g.fillRect(0, 0, 64, 64);
      g.globalCompositeOperation = "source-over";
    }
  } catch (erro) {
    // sem desenho: o motor desenha um bloco liso
  }

  tiroCacheDeSprites.set(chave, c);

  return c;
}
