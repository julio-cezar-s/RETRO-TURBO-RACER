/* js/tiro/inimigos/dano.js
   Sorteio do item que o inimigo solta, dano no jogador e nos inimigos, e a atualização de todos os inimigos.
*/

// O que um inimigo solta (munição e kit são os mais comuns; explosivos e facas, mais raros)
function tiroSortearItem(sorte = Math.random) {
  const r = sorte();

  if (r < 0.4) return "municao";
  if (r < 0.62) return "vida";
  if (r < 0.77) return "faca";
  if (r < 0.9) return "granada";
  if (r < 0.96) return "atordoante";

  return "bomba";
}

// Tira vida do jogador (com clarão de dano) e trata a morte.
function tiroDanoNoJogador(jogo, dano) {
  if (jogo.vida <= 0) return;

  jogo.vida = Math.max(0, jogo.vida - dano);
  jogo.piscaDeDano = 0.45;
  tiroSomDeDano();
}

// Tira vida de um inimigo; devolve true se ele morreu com esse dano
function tiroDanoNoInimigo(jogo, e, dano) {
  if (e.estado === "morrendo") return false;

  e.vida -= dano;
  e.ferido = 0.12;

  if (e.vida > 0) return false;

  e.estado = "morrendo";
  e.tempoDeMorte = 0;
  tiroSomDeMorte(e.tipo);
  jogo.pontos += TIRO.inimigos[e.tipo].pontos + jogo.onda * 10;
  jogo.abates += 1;

  if (Math.random() < TIRO.itens.chanceDeSoltar) {
    jogo.itens.push({ tipo: tiroSortearItem(), x: e.x, y: e.y });
  }

  return true;
}

// Atualiza todos os inimigos e separa os corpos sobrepostos.
function tiroAtualizarInimigos(jogo, dt) {
  for (const e of jogo.inimigos) tiroAtualizarInimigo(e, jogo, dt);

  tiroSepararCorpos(jogo);
  jogo.inimigos = jogo.inimigos.filter((e) => e.estado !== "morrendo" || e.tempoDeMorte < TIRO.morte);
}
