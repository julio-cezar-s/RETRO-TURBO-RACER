/* js/tiro/mochila/movimento.js
   Movimento dos projéteis (granada, bomba, faca) e das explosões.
*/

// ----- Movimento dos projéteis e das explosões -----

// Move os projéteis (granada e bomba) e as explosões a cada quadro.
function tiroAtualizarMochila(jogo, dt) {
  tiroListaDeProjeteis(jogo);

  const restantes = [];

  for (const p of jogo.projeteis) {
    if (p.tipo === "faca") {
      if (!tiroAtualizarFaca(jogo, p, dt)) continue;
    } else if (p.tipo === "bomba") {
      p.fusivel -= dt;
      p.bip -= dt;

      if (p.bip <= 0) {
        p.bip = Math.max(0.12, p.fusivel / 6);
        tiroSomDeBip(p.fusivel < 1);
      }

      if (p.fusivel <= 0) {
        tiroExplodir(jogo, p);
        continue;
      }
    } else {
      // granada e atordoante: voo em arco, quica no chão e nas paredes
      p.fusivel -= dt;

      const nx = p.x + p.vx * dt;
      const ny = p.y + p.vy * dt;

      if (tiroPodeAndar(nx, p.y, 0.1)) p.x = nx;
      else p.vx *= -0.45;

      if (tiroPodeAndar(p.x, ny, 0.1)) p.y = ny;
      else p.vy *= -0.45;

      p.z += p.vz * dt;
      p.vz -= TIRO_MOCHILA.gravidade * dt;

      if (p.z <= 0) {
        p.z = 0;
        p.vz = Math.abs(p.vz) > 1.2 ? -p.vz * 0.38 : 0;
        p.vx *= 0.62;
        p.vy *= 0.62;
      }

      if (p.fusivel <= 0) {
        tiroExplodir(jogo, p);
        continue;
      }
    }

    restantes.push(p);
  }

  jogo.projeteis = restantes;

  for (const x of jogo.explosoes) x.t += dt;

  jogo.explosoes = jogo.explosoes.filter((x) => x.t < x.duracao);
  jogo.tremor = Math.max(0, (jogo.tremor || 0) - dt * 2.2);
  jogo.brilho = Math.max(0, (jogo.brilho || 0) - dt * 0.55);
}

// Faca: voo reto; some ao bater na parede ou no primeiro inimigo. Devolve false quando termina.
function tiroAtualizarFaca(jogo, p, dt) {
  const def = TIRO_MOCHILA.faca;
  const passo = def.velocidade * dt;
  const sub = Math.max(1, Math.ceil(passo / 0.25));

  for (let i = 0; i < sub; i++) {
    p.x += (p.vx * dt) / sub;
    p.y += (p.vy * dt) / sub;
    p.z += (p.vz * dt) / sub;
    p.percorrido += passo / sub;

    if (!tiroPodeAndar(p.x, p.y, 0.03) || p.z < -0.05 || p.z > 1.3 || p.percorrido > def.alcance) {
      tiroSomDeFacaNaParede();

      return false;
    }

    for (const e of jogo.inimigos) {
      if (e.estado === "morrendo") continue;

      const alvo = TIRO.inimigos[e.tipo];

      if (Math.hypot(e.x - p.x, e.y - p.y) > alvo.raio + 0.12) continue;
      // agachado, a faca alta passa por cima
      if (e.agachado > 0 && p.z > 0.55) continue;

      const matou = tiroDanoNoInimigo(jogo, e, def.dano);

      jogo.acerto = 0.18;
      jogo.acertoFatal = matou;
      tiroSomDeFacaNoAlvo();

      return false;
    }
  }

  return true;
}
