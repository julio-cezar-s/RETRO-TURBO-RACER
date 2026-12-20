/* js/labirinto/esconderijo.js
   ESCONDERIJOS (4.39.0): armários e camas velhas. Perto de um, ESPAÇO (ou o botão ESCONDER, no celular) esconde o jogador.
   Escondido, ele não anda, não faz barulho e a criatura não o ouve nem o vê: se ela estava te caçando e NÃO te viu entrar,
   perde o rastro, vai até o último lugar em que te sentiu e procura por perto. Se ela te VIU entrar, sabe onde você está
   e vem direto: dá para ver ela chegar pela fresta e sair correndo a tempo (ou não). Procurando bem ao lado, ela ainda
   pode farejar o esconderijo (monstro.js).
*/

// O esconderijo que está à frente e ao alcance do jogador (ou null)
function labEsconderijoPerto(j) {
  const cfg = LAB.esconderijo;
  let melhor = null;
  let menor = Infinity;

  for (const mv of j.mapa.moveis) {
    if (!cfg.tipos.includes(mv.tipo)) continue;

    const d = Math.hypot(mv.x - j.x, mv.y - j.y);

    if (d > mv.r + LAB.jogador.raio + cfg.alcance || d >= menor) continue;

    let giro = Math.atan2(mv.y - j.y, mv.x - j.x) - j.ang;

    giro = Math.atan2(Math.sin(giro), Math.cos(giro));

    if (Math.abs(giro) <= cfg.anguloMaximo) {
      melhor = mv;
      menor = d;
    }
  }

  return melhor;
}

function labEntrarNoEsconderijo(j, mv) {
  const m = j.monstro;
  const cfg = LAB.esconderijo;

  // a criatura te viu entrar? (caçando, com linha livre e perto)
  const viuEntrar = m.estado === "cacando" && Math.hypot(m.x - j.x, m.y - j.y) <= cfg.vistaMaxima && labLinhaLivre(j.mapa, m.x, m.y, j.x, j.y);

  j.escondido = true;
  j.esconderijo = mv;
  j.lanternaAntes = j.lanterna;
  j.lanterna = false;
  j.ang = Math.atan2(j.y - mv.y, j.x - mv.x);   // olha para fora, pela fresta
  m.sabe = viuEntrar;
  m.fareja = 0;
  labSomEsconder(true);

  if (viuEntrar) labAviso(() => traduzir("labirinto.descoberto"), 3);
  else labAviso(() => traduzir("labirinto.escondeu"), 3);
}

function labSairDoEsconderijo(j) {
  j.escondido = false;
  j.esconderijo = null;
  j.descanso = LAB.esconderijo.descansoAoSair;
  j.lanterna = Boolean(j.lanternaAntes) && j.bateria > 0;
  j.monstro.sabe = false;
  labSomEsconder(false);
}

// Cada quadro: pedido de esconder/sair, fade da fresta, aviso e botão do celular
function labAtualizarEsconderijo(j, dt) {
  const e = labEntrada;
  const perto = j.escondido ? null : labEsconderijoPerto(j);

  j.descanso = Math.max(0, (j.descanso || 0) - dt);
  j.fresta = Math.max(0, Math.min(1, (j.fresta || 0) + (j.escondido ? 1 : -1) * dt * 3));

  if (e.esconder) {
    e.esconder = false;

    if (j.escondido) labSairDoEsconderijo(j);
    else if (perto && j.descanso <= 0) labEntrarNoEsconderijo(j, perto);
  }

  // dica (uma vez a cada vez que chega perto de um esconderijo)
  if (perto && !j.dicaDoEsconderijo) {
    j.dicaDoEsconderijo = true;
    labAviso(() => (labEhToque() ? traduzir("labirinto.dicaEsconderToque") : traduzir("labirinto.dicaEsconder")), 2.6);
  } else if (!perto && !j.escondido) {
    j.dicaDoEsconderijo = false;
  }

  labAtualizarBotaoDeEsconder(Boolean(perto), j.escondido);
}

let labEstadoDoBotaoEsconder = "";

function labAtualizarBotaoDeEsconder(perto, escondido) {
  const botao = document.getElementById("labEsconderBtn");

  if (!botao) return;

  const estado = escondido ? "sair" : perto ? "esconder" : "";
  const chave = `${estado}|${typeof obterIdioma === "function" ? obterIdioma() : ""}`;

  if (chave === labEstadoDoBotaoEsconder) return;

  labEstadoDoBotaoEsconder = chave;
  botao.classList.toggle("hidden", !estado);

  if (estado === "sair") botao.textContent = traduzir("labirinto.sairBtn");
  else if (estado === "esconder") botao.textContent = traduzir("labirinto.esconderBtn");
}

// Fresta de armário: a tela escurece e sobra só uma faixa estreita para espiar
function labDesenharFresta(g, cw, ch, j) {
  const t = j.fresta || 0;

  if (t <= 0.01) return;

  const meio = ch * 0.47;
  const abertura = ch * (0.5 - 0.4 * t) * 0.5 + ch * 0.045;

  g.fillStyle = `rgba(0,0,0,${(0.97 * t).toFixed(3)})`;
  g.fillRect(0, 0, cw, meio - abertura);
  g.fillRect(0, meio + abertura, cw, ch - (meio + abertura));

  // bordas macias da fresta
  const sombra = g.createLinearGradient(0, meio - abertura, 0, meio + abertura);

  sombra.addColorStop(0, `rgba(0,0,0,${(0.7 * t).toFixed(3)})`);
  sombra.addColorStop(0.3, "rgba(0,0,0,0)");
  sombra.addColorStop(0.7, "rgba(0,0,0,0)");
  sombra.addColorStop(1, `rgba(0,0,0,${(0.7 * t).toFixed(3)})`);
  g.fillStyle = sombra;
  g.fillRect(0, meio - abertura, cw, abertura * 2);
}
