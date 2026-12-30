/* js/tiro/mochila/painel.js
   Painel da mochila: abrir, fechar e escolher o item.
*/

// ----- Tela da mochila: ícone clicável (abre o painel) e uma opção para cada item -----

// A mochila (painel) está aberta?
function tiroMochilaAberta() {
  return Boolean(tiroJogo.mochilaAberta);
}

// Atualiza as opções do painel: quantidade de cada item e quais estão disponíveis.
function tiroAtualizarPainelDaMochila() {
  const painel = document.getElementById("tiroMochilaPainel");

  if (!painel || typeof painel.querySelectorAll !== "function") return;

  const m = tiroMochila(tiroJogo);

  for (const botao of painel.querySelectorAll("[data-item]")) {
    const id = botao.dataset.item;
    const qtd = m[id] || 0;
    const curaInutil = id === "kit" && tiroJogo.vida >= TIRO.jogador.vidaMaxima;
    const qtdTexto = botao.querySelector(".tiro-mochila-qtd");

    if (qtdTexto) qtdTexto.textContent = `${qtd}/${TIRO_MOCHILA[id].maximo}`;

    botao.classList.toggle("vazio", qtd <= 0 || curaInutil);
    botao.disabled = qtd <= 0;
  }
}

// Abre o painel da mochila e pausa o jogo.
function tiroAbrirMochila() {
  if (tiroJogo.estado !== "jogando" || tiroJogo.mochilaAberta) return;

  tiroJogo.mochilaAberta = true;
  tiroLimparEntrada();
  tiroEntrada.mouseTravado = false;      // soltar o mouse para clicar sem o jogo achar que foi uma pausa

  try {
    if (document.exitPointerLock) document.exitPointerLock();
  } catch (erro) {
    // nada a soltar
  }

  tiroAtualizarPainelDaMochila();
  document.getElementById("tiroMochilaPainel")?.classList.remove("hidden");
}

// Fecha o painel e retoma o jogo.
function tiroFecharMochila() {
  if (!tiroJogo.mochilaAberta) return;

  tiroJogo.mochilaAberta = false;
  tiroJogo.ultimoInstante = performance.now();
  document.getElementById("tiroMochilaPainel")?.classList.add("hidden");
}

// Abre a mochila se estiver fechada, ou fecha se estiver aberta.
function tiroAlternarMochila() {
  if (tiroJogo.mochilaAberta) tiroFecharMochila();
  else tiroAbrirMochila();
}

// Usa o item escolhido no painel e fecha a mochila.
function tiroEscolherItemDaMochila(id) {
  if (!tiroJogo.mochilaAberta) return;

  if (tiroUsarItem(tiroJogo, id)) tiroFecharMochila();
  else tiroAtualizarPainelDaMochila();
}

// Liga os cliques do ícone e das opções da mochila (roda uma vez).
function tiroLigarMochila() {
  const abrir = document.getElementById("tiroMochilaBtn");
  const painel = document.getElementById("tiroMochilaPainel");

  if (abrir) {
    abrir.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    abrir.addEventListener("click", (e) => {
      e.stopPropagation();
      tiroAlternarMochila();
    });
  }

  if (painel && typeof painel.querySelectorAll === "function") {
    painel.addEventListener("pointerdown", (e) => e.stopPropagation());

    for (const botao of painel.querySelectorAll("[data-item]")) {
      botao.addEventListener("click", (e) => {
        e.stopPropagation();
        tiroEscolherItemDaMochila(botao.dataset.item);
      });
    }

    const fechar = painel.querySelector("[data-fechar]");

    if (fechar) fechar.addEventListener("click", (e) => { e.stopPropagation(); tiroFecharMochila(); });
  }
}
