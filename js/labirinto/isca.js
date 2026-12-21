/* js/labirinto/isca.js
   ISCA DE BARULHO (4.40.0): tecla G (ou botão ISCA, no celular) joga um objeto para onde você olha. Ao cair faz barulho e
   a criatura que NÃO está te vendo vai até lá conferir e depois procura por perto, enquanto você segue para o outro lado.
   Você começa cada nível com poucas iscas e ganha mais uma a cada chave achada.
*/

// Joga uma isca para a frente (até bater numa parede)
function labLancarIsca(j) {
  const cfg = LAB.isca;

  if (j.escondido) return;

  if (j.iscas <= 0) {
    labAviso(() => traduzir("labirinto.semIscas"), 1.6);

    return;
  }

  const dx = Math.cos(j.ang);
  const dy = Math.sin(j.ang);
  let d = 0;

  while (d < cfg.alcance && !labSolido(j.mapa, j.x + dx * (d + 0.25), j.y + dy * (d + 0.25))) d += 0.25;

  d = Math.max(0.6, d - 0.1);
  j.iscas--;
  j.iscasNoAr.push({ x0: j.x, y0: j.y, x1: j.x + dx * d, y1: j.y + dy * d, t: 0, dur: cfg.voo * (0.5 + d / cfg.alcance * 0.5) });
  labSomLancamento();
}

// O objeto caiu: barulho
function labIscaCaiu(j, isca) {
  const cfg = LAB.isca;
  const m = j.monstro;

  isca.pousou = true;
  isca.resta = cfg.permanece;
  labSomIsca(Math.hypot(isca.x1 - j.x, isca.y1 - j.y));

  if (labMonstroOuvirIsca(m, j.mapa, isca.x1, isca.y1)) labAviso(() => traduzir("labirinto.iscaAtraiu"), 2.6);
}

function labAtualizarIscas(j, dt) {
  if (labEntrada.isca) {
    labEntrada.isca = false;
    labLancarIsca(j);
  }

  const restantes = [];

  for (const isca of j.iscasNoAr) {
    if (!isca.pousou) {
      isca.t = Math.min(1, isca.t + dt / isca.dur);

      if (isca.t >= 1) labIscaCaiu(j, isca);
    } else {
      isca.resta -= dt;
    }

    if (!isca.pousou || isca.resta > 0) restantes.push(isca);
  }

  j.iscasNoAr = restantes;

  if (j.escondido) labAtualizarBotaoDeIsca(false);
  else labAtualizarBotaoDeIsca(true);
}

let labEstadoDoBotaoIsca = "";

function labAtualizarBotaoDeIsca(visivel) {
  const botao = document.getElementById("labIscaBtn");

  if (!botao) return;

  const chave = `${visivel}|${typeof obterIdioma === "function" ? obterIdioma() : ""}`;

  if (chave === labEstadoDoBotaoIsca) return;

  labEstadoDoBotaoIsca = chave;
  botao.classList.toggle("hidden", !visivel);
  botao.textContent = traduzir("labirinto.iscaBtn");
}

// Figuras para o desenho 3D (voando em arco, depois no chão)
function labFigurasDasIscas(j) {
  const figuras = [];

  for (const isca of j.iscasNoAr) {
    const t = isca.pousou ? 1 : isca.t;
    const x = isca.x0 + (isca.x1 - isca.x0) * t;
    const y = isca.y0 + (isca.y1 - isca.y0) * t;
    const z = isca.pousou ? 0.02 : 0.55 * (1 - t) + 0.5 * Math.sin(Math.PI * t);

    figuras.push({ x, y, fig: j.figuras.pilha, alt: 0.12, z, luminoso: false });
  }

  return figuras;
}
