/* js/defesa/jogo/controles.js
   DEFESA DE TORRES: ações do jogador por toque ou mouse: tocar numa célula, escolher torre, melhorar, modo automático, botão da onda
   (com arrasto para ligar o automático) e velocidade do jogo.
*/

// Toque ou clique numa célula do mapa: seleciona torre, ou compra a torre escolhida.
function defesaToqueNaCelula(col, linha) {
  const j = defesaJogo;

  if (j.estado !== "jogando") return;

  const torre = defesaTorreEm(col, linha);

  if (torre) {
    j.selecionada = j.selecionada === torre ? null : torre;
    j.compra = null;
    return;
  }

  if (j.compra) {
    defesaColocar(col, linha, j.compra);
    return;
  }

  j.selecionada = null;
}

// Escolhe o tipo de torre a construir (ou desmarca ao tocar de novo).
function defesaEscolherTorre(tipo) {
  const j = defesaJogo;

  if (j.estado !== "jogando" || !DEFESA_TORRES[tipo]) return;

  j.compra = j.compra === tipo ? null : tipo;
  j.selecionada = null;
  defesaSom("escolher");
}

// Teclado: U melhora; no nível 2 é preciso escolher o ramo com J (A) ou K (B)
function defesaMelhorarPorTecla(torre, ramo, simples) {
  if (!torre) return;

  const escolhendo = torre.nivel === DEFESA_NIVEL_MAX - 1;

  if (simples && escolhendo) {
    defesaAvisar(traduzir("defesa.escolhaRamo"));
    defesaSom("semSucata");

    return;
  }

  if (!simples && !escolhendo) return;

  defesaMelhorar(torre, ramo);
}

// Modo automático: as ondas se encadeiam sem parar até o jogador tocar no botão de novo
function defesaLigarAuto() {
  const j = defesaJogo;

  if (j.estado !== "jogando") return false;

  j.auto = true;
  defesaSom("autoLigado");
  defesaIniciarOnda();

  return true;
}

// Desliga o modo automático.
function defesaDesligarAuto() {
  if (defesaJogo.auto) defesaSom("autoDesligado");

  defesaJogo.auto = false;
}

// Toque simples no botão: inicia a onda, ou desliga o automático se estiver ligado
function defesaToqueNoBotaoDeOnda() {
  if (defesaJogo.auto) defesaDesligarAuto();
  else defesaIniciarOnda();
}

// Letreiro LED com seta para cima, enquanto o botão da onda está pressionado: ensina o arrasto
function defesaMostrarDicaAuto(mostrar) {
  const dica = document.getElementById("defesaDicaAuto");
  const botao = document.getElementById("defesaOndaBtn");

  if (!dica) return;

  if (mostrar) dica.classList.remove("hidden");

  if (mostrar && botao && typeof botao.getBoundingClientRect === "function" && dica.style) {
    const caixa = botao.getBoundingClientRect();

    // sem esconder o letreiro nas bordas da tela: centraliza no botão e encosta nas laterais se preciso
    const metade = (dica.offsetWidth || 130) / 2 + 8;
    const largura = Number(window.innerWidth) || 0;
    let centro = caixa.left + caixa.width / 2;

    if (largura > metade * 2) centro = Math.max(metade, Math.min(largura - metade, centro));

    dica.style.left = `${centro}px`;
    dica.style.bottom = `${(Number(window.innerHeight) || 0) - caixa.top + 10}px`;
  }

  dica.classList.toggle("hidden", !mostrar);
}

// Passa para a próxima velocidade do jogo (1x, 2x, 3x).
function defesaAlternarVelocidade() {
  const j = defesaJogo;
  const i = DEFESA.velocidades.indexOf(j.velocidade);

  j.velocidade = DEFESA.velocidades[(i + 1) % DEFESA.velocidades.length];
  defesaSom("velocidade");
}
