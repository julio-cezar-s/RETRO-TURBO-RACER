/* js/labirinto/jogo/atualizar.js
   LABIRINTO SOMBRIO: o passo completo da simulação (jogador, lanterna, itens, esconderijos, iscas, criatura, sons, fim de nível) e o susto.
*/

// Passo completo do jogo: movimento, fôlego, lanterna, itens, esconderijos, iscas, criatura, sons e fim de nível.
function labAtualizar(j, dt) {
  const e = labEntrada;
  const cfg = LAB.jogador;

  j.tempo += dt;
  j.tempoDeNivel += dt;

  // giro
  j.ang += ((e.giraDireita ? 1 : 0) - (e.giraEsquerda ? 1 : 0)) * cfg.giroTeclas * dt + e.olhar;
  e.olhar = 0;

  // andar
  let frente = (e.frente ? 1 : 0) - (e.tras ? 1 : 0) - e.joyY;
  let lado = (e.direita ? 1 : 0) - (e.esquerda ? 1 : 0) + e.joyX;
  const mod = Math.hypot(frente, lado);

  if (mod > 1) {
    frente /= mod;
    lado /= mod;
  }

  if (j.escondido) {
    frente = 0;
    lado = 0;
  }

  labAtualizarPulo(j, dt);

  const querAndar = Math.hypot(frente, lado) > 0.12;

  if (j.exausto && j.folego >= cfg.folegoMinimoParaCorrer) j.exausto = false;

  const correndo = e.correr && querAndar && !j.exausto && j.folego > 0;
  const vel = correndo ? cfg.correr : cfg.andar;
  const dirX = Math.cos(j.ang);
  const dirY = Math.sin(j.ang);
  const dx = (dirX * frente - dirY * lado) * vel * dt;
  const dy = (dirY * frente + dirX * lado) * vel * dt;

  labMover(j, dx, dy);

  j.velocidade = querAndar ? vel * Math.min(1, Math.hypot(frente, lado)) : 0;
  j.ruidoDoPouso = Math.max(0, (j.ruidoDoPouso || 0) - dt);
  j.ruido = j.ruidoDoPouso > 0 ? 2 : !querAndar ? 0 : correndo ? 2 : 1;

  if (correndo) {
    j.folego = Math.max(0, j.folego - cfg.folegoGasto * dt);

    if (j.folego <= 0) {
      j.exausto = true;
      labAviso(() => traduzir("labirinto.semFolego"), 1.6);
    }
  } else {
    j.folego = Math.min(cfg.folegoMax, j.folego + cfg.folegoRecupera * dt * (querAndar ? 0.6 : 1));
  }

  // balanço da câmera e passos
  if (querAndar) {
    const antes = Math.sin(j.passo);

    j.passo += vel * dt * 2.7;

    if (antes < 0 && Math.sin(j.passo) >= 0) labSomPasso(correndo);
  }

  const alvoBalanco = querAndar ? Math.sin(j.passo) * (correndo ? 1 : 0.6) : 0;

  j.balanco += (alvoBalanco - j.balanco) * Math.min(1, dt * 10);

  // lanterna
  if (e.alternarLanterna) {
    e.alternarLanterna = false;

    if (j.escondido) {
      // escondido a lanterna fica apagada
    } else if (j.bateria > 0) {
      j.lanterna = !j.lanterna;
      labSomLanterna();
    } else {
      labAviso(() => traduzir("labirinto.semPilha"), 1.6);
    }
  }

  if (j.lanterna) {
    j.bateria = Math.max(0, j.bateria - LAB.lanterna.gasto * dt);

    if (j.bateria <= 0) {
      j.lanterna = false;
      labAviso(() => traduzir("labirinto.lanternaApagou"), 3);
      labSomLanterna();
    }
  }

  // itens
  for (const k of j.mapa.chaves) {
    if (!k.pego && Math.hypot(k.x - j.x, k.y - j.y) < LAB.itens.raioDePegar) {
      k.pego = true;
      j.chaves++;
      j.iscas = Math.min(LAB.isca.maximo, j.iscas + 1);
      labSomChave();
      labAviso(() => traduzir("labirinto.achouChave", { n: j.chaves, t: j.chavesTotal }), 2.6);

      if (j.chaves === j.chavesTotal) labAviso(() => traduzir("labirinto.todasChaves"), 3.4);
    }
  }

  for (const p of j.mapa.pilhas) {
    if (!p.pego && Math.hypot(p.x - j.x, p.y - j.y) < LAB.itens.raioDePegar) {
      p.pego = true;
      j.bateria = Math.min(LAB.lanterna.bateriaMax, j.bateria + LAB.lanterna.pilha);
      labSomPilha();
      labAviso(() => traduzir("labirinto.achouPilha"), 2);
    }
  }

  // porta de saída
  const porta = j.mapa.porta;

  if (porta && Math.hypot(porta.x - j.x, porta.y - j.y) < 1.35) {
    if (j.chaves >= j.chavesTotal) {
      labTerminar(true);

      return;
    }

    if (!j.avisoPorta || j.tempo - j.avisoPorta > 3) {
      j.avisoPorta = j.tempo;
      labSomPortaTrancada();
      labAviso(() => traduzir("labirinto.portaTrancada", { n: j.chavesTotal - j.chaves }), 2.6);
    }
  }

  labAtualizarEsconderijo(j, dt);
  labAtualizarIscas(j, dt);

  // criatura
  const m = j.monstro;
  const eventos = labAtualizarMonstro(m, j.mapa, j, dt, j.ruido, j.lanterna);

  for (const ev of eventos) {
    if (ev === "comecouCaca") {
      labSomRosnado();
      if (!j.escondido) labAviso(() => traduzir("labirinto.ouviu"), 2.4);
    } else if (ev === "perdeu" && j.escondido) {
      labAviso(() => traduzir("labirinto.perdeuRastro"), 3);
    } else if (ev === "descoberto") {
      labSomRosnado();
      labAviso(() => traduzir("labirinto.descoberto"), 3);
    }
  }

  const distancia = Math.hypot(m.x - j.x, m.y - j.y);
  const sensacao = Math.min(distancia, m.distanciaDeCaminho * 0.75);

  j.perigo += ((m.estado === "cacando" ? 1 : 0) * Math.max(0, 1 - sensacao / 14) + Math.max(0, 1 - sensacao / 8) * 0.6 - j.perigo) * Math.min(1, dt * 3);
  j.perigo = Math.max(0, Math.min(1, j.perigo));

  j.batimento -= dt;

  if (j.perigo > 0.08 && j.batimento <= 0) {
    labSomBatida(j.perigo);
    j.batimento = 1.15 - j.perigo * 0.7;
  }

  j.ambiente -= dt;

  if (j.ambiente <= 0) {
    labSomAmbiente();
    j.ambiente = 6 + Math.random() * 9;
  }

  // piscar da lanterna: pilha fraca ou criatura por perto
  j.piscarTempo -= dt;

  if (j.piscarTempo <= 0) {
    const fraca = j.bateria < LAB.lanterna.fracaAbaixoDe;
    const chance = (fraca ? 0.22 : 0) + j.perigo * 0.35 + 0.01;

    j.piscar = Math.random() < chance ? 0.15 + Math.random() * 0.4 : 1;
    j.piscarTempo = 0.05 + Math.random() * 0.12;
  }

  if (j.mensagem) {
    j.mensagem.resta -= dt;

    if (j.mensagem.resta <= 0) j.mensagem = null;
  }

  if (m.capturou) labIniciarSusto();
}

// Começa o susto: a criatura virou o rosto para a tela e o jogador perdeu o controle.
function labIniciarSusto() {
  const j = labJogo;

  j.estado = "susto";
  j.susto = 1.15;
  j.lanterna = true;
  j.ang = Math.atan2(j.monstro.y - j.y, j.monstro.x - j.x);
  labLimparEntrada();
  labSomSusto();

  try {
    if (document.exitPointerLock) document.exitPointerLock();
  } catch (erro) {
    // nada a soltar
  }
}
