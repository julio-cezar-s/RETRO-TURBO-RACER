/* js/tiro/inimigos/itens.js
   Itens no chão e uso do kit de vida.
*/

// ----- Itens -----

// Atualiza os itens soltos no chão: pega ao chegar perto e some com o tempo.
function tiroAtualizarItens(jogo) {
  const restantes = [];

  for (const item of jogo.itens) {
    if (Math.hypot(item.x - jogo.x, item.y - jogo.y) > TIRO.itens.raioDeColeta) {
      restantes.push(item);
      continue;
    }

    if (item.tipo === "municao") {
      // A caixa reabastece todas as armas liberadas (cada uma ganha pouco mais de um pente)
      tiroSalvarArma(jogo);

      let algum = false;

      for (let i = 0; i < jogo.armasLiberadas; i++) {
        const def = TIRO.armas[i];
        const st = jogo.estadoArmas[i];

        if (st.reserva < def.reservaMaxima) {
          st.reserva = Math.min(def.reservaMaxima, st.reserva + Math.ceil(def.carregador * 1.2));
          algum = true;
        }
      }

      tiroCarregarArma(jogo);

      if (!algum) {
        restantes.push(item);
        continue;
      }
    } else if (item.tipo === "vida") {
      if (jogo.vida >= TIRO.jogador.vidaMaxima) {
        // Vida cheia: o kit vai para a mochila, para usar depois (se ela estiver cheia, fica no chão)
        if (!tiroGuardarNaMochila(jogo, "kit")) {
          restantes.push(item);
          continue;
        }
      } else {
        jogo.vida = Math.min(TIRO.jogador.vidaMaxima, jogo.vida + TIRO.itens.vida);
      }
    } else if (!tiroGuardarNaMochila(jogo, item.tipo)) {
      // granada, bomba, faca, atordoante: vão para a mochila; com o item no máximo, ficam no chão
      restantes.push(item);
      continue;
    }

    tiroSomDeItem();
  }

  jogo.itens = restantes;
}

// Usa um kit guardado na mochila (só se a vida não estiver cheia). Devolve true se usou.
function tiroUsarKit(jogo) {
  const mochila = tiroMochila(jogo);

  if (mochila.kit <= 0 || jogo.vida <= 0 || jogo.vida >= TIRO.jogador.vidaMaxima) return false;

  mochila.kit--;
  jogo.vida = Math.min(TIRO.jogador.vidaMaxima, jogo.vida + TIRO.itens.vida);
  tiroSomDeItem();

  return true;
}
