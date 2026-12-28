/* js/tiro/jogo/atualizar.js
   JOGO DE TIRO: a atualização de um quadro: jogador (andar, girar, colisão), arma (cadência e recarga) e o passo completo.
*/

// ----- Atualização de um quadro -----

// Atualiza o jogador: andar, girar, colidir com paredes, pegar itens e balanço da câmera.
function tiroAtualizarJogador(jogo, dt) {
  const e = tiroEntrada;

  // Giro: teclas + mouse/toque
  let giro = ((e.giraDireita ? 1 : 0) - (e.giraEsquerda ? 1 : 0)) * TIRO.jogador.giroTeclas * dt + e.olhar;

  e.olhar = 0;
  jogo.ang += giro;

  // Olhar para cima e para baixo (mouse, arrastar o dedo, PgUp/PgDn; C recentraliza)
  const max = TIRO.jogador.inclinacaoMaxima;

  jogo.inclinacao += e.olharV + ((e.olhaCima ? 1 : 0) - (e.olhaBaixo ? 1 : 0)) * TIRO.jogador.giroVerticalTeclas * dt;
  jogo.inclinacao = Math.max(-max, Math.min(max, jogo.inclinacao));
  e.olharV = 0;

  if (e.centralizar) {
    jogo.inclinacao = 0;
    e.centralizar = false;
  }

  // Movimento: frente/trás e de lado, em relação à direção em que olha
  let frente = (e.frente ? 1 : 0) - (e.tras ? 1 : 0) - e.joyY;
  let lado = (e.direita ? 1 : 0) - (e.esquerda ? 1 : 0) + e.joyX;
  const tamanho = Math.hypot(frente, lado);

  if (tamanho > 1) {
    frente /= tamanho;
    lado /= tamanho;
  }

  const dx = Math.cos(jogo.ang) * frente + -Math.sin(jogo.ang) * lado;
  const dy = Math.sin(jogo.ang) * frente + Math.cos(jogo.ang) * lado;
  const passo = TIRO.jogador.velocidade * dt;

  if (tiroPodeAndar(jogo.x + dx * passo, jogo.y, TIRO.jogador.raio)) jogo.x += dx * passo;
  if (tiroPodeAndar(jogo.x, jogo.y + dy * passo, TIRO.jogador.raio)) jogo.y += dy * passo;

  jogo.andando = Math.min(1, tamanho);
  jogo.passo += dt * jogo.andando;

  // um passo a cada vez que o pé "bate" (mesmo ritmo do balanço da arma)
  const pe = Math.floor((jogo.passo * 9) / Math.PI);

  if (jogo.andando > 0.2 && pe !== jogo.ultimoPe) tiroSomDePasso(pe % 2);

  jogo.ultimoPe = pe;
}

// Atualiza a arma: cadência, recarga, coice e troca.
function tiroAtualizarArma(jogo, dt) {
  jogo.tempoDeTiro = Math.max(0, jogo.tempoDeTiro - dt);
  jogo.recuo = Math.max(0, jogo.recuo - dt * 6);
  jogo.clarao = Math.max(0, jogo.clarao - dt);
  jogo.acerto = Math.max(0, jogo.acerto - dt);
  jogo.trocando = Math.max(0, jogo.trocando - dt);
  jogo.avisoDeArma = Math.max(0, jogo.avisoDeArma - dt);

  if (tiroEntrada.trocarPara >= 0) tiroTrocarArma(jogo, tiroEntrada.trocarPara);
  else if (tiroEntrada.proximaArma && jogo.armasLiberadas > 1) tiroTrocarArma(jogo, (jogo.arma + 1) % jogo.armasLiberadas);

  tiroEntrada.trocarPara = -1;
  tiroEntrada.proximaArma = false;
  jogo.semMunicao = Math.max(0, jogo.semMunicao - dt);

  if (jogo.recarregando > 0) {
    jogo.recarregando -= dt;

    if (jogo.recarregando <= 0) {
      jogo.recarregando = 0;
      tiroTerminarRecarga();
    }
  } else if (tiroEntrada.recarregar) {
    tiroIniciarRecarga();
  }

  tiroEntrada.recarregar = false;

  if (tiroEntrada.usar) tiroUsarItem(jogo, tiroEntrada.usar);

  tiroEntrada.usar = "";
  jogo.avisoDeKit = Math.max(0, (jogo.avisoDeKit || 0) - dt);

  if (tiroEntrada.atira && jogo.vida > 0) tiroAtirar(jogo);

  // Pente vazio e ainda tem reserva: recarrega sozinho
  if (jogo.municao <= 0 && jogo.recarregando <= 0 && jogo.reserva > 0 && jogo.tempoDeTiro <= 0) tiroIniciarRecarga();
}

// Passo completo do jogo: jogador, arma, inimigos, tiros e ondas.
function tiroAtualizar(jogo, dt) {
  tiroAtualizarJogador(jogo, dt);
  tiroAtualizarArma(jogo, dt);
  tiroAtualizarInimigos(jogo, dt);
  tiroAtualizarItens(jogo);
  tiroAtualizarMochila(jogo, dt);
  tiroAtualizarOndas(jogo, dt);
  jogo.disparouAgora = false;

  jogo.piscaDeDano = Math.max(0, jogo.piscaDeDano - dt);
  jogo.avisoDeOnda = Math.max(0, jogo.avisoDeOnda - dt);

  if (jogo.vida <= 0) tiroTerminarPartida();
}
