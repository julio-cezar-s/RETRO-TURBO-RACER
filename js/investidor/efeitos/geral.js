// Investidor — efeitos de realismo (4.61.0): liga os efeitos ao jogo.
// Ganchos: inv_pop (clique), inv_updMkt (preços), inv_awardAch e aposentadoria (confete), inv_buy (compra),
// inv_drawChart (gráfico) e inv_fechar (limpeza). O resto (sombras, brilho do botão, grão) é CSS puro.

// Último sentido de cada papel, para só piscar quando o preço de fato mudou.
const invFxUltimoPreco = {};

// Reinicia uma animação CSS de classe no elemento (tira, força o recálculo e põe de volta).
function invFxPiscar(el, classe) {
  if (!el || !el.classList) return;

  el.classList.remove(classe);
  void el.offsetWidth;
  el.classList.add(classe);
}

// Clique em Trabalhar: moedas saltam e o dinheiro dá um pulso.
function invFxClique(e) {
  if (efeitosDesligados()) return;

  const x = (e && e.clientX) || innerWidth / 2;
  const y = (e && e.clientY) || innerHeight / 2;

  invFxSoltarMoedas(x, y, Math.random);

  if (!invFxReduzido()) invFxPiscar(inv_$("money"), "fx-pulso");
}

// Preço do papel i mudou: o rótulo pisca verde (subiu) ou vermelho (caiu).
function invFxPreco(i, preco) {
  if (efeitosDesligados()) return;

  const antes = invFxUltimoPreco[i];

  invFxUltimoPreco[i] = preco;

  const dir = invFxDirecao(antes, preco);

  if (!dir || invFxReduzido()) return;

  invFxPiscar(inv_$("mp" + i), dir === "up" ? "fx-sobe" : "fx-desce");
}

// Compra feita: anel de luz no botão do ativo.
function invFxCompra(i) {
  if (efeitosDesligados()) return;

  if (!invFxReduzido()) invFxPiscar(inv_$("as" + i), "fx-compra");
}

// Conquista ou aposentadoria: confete saindo do topo da tela.
function invFxComemorar() {
  if (efeitosDesligados()) return;

  invFxSoltarConfete(innerWidth / 2, Math.round(innerHeight * 0.3), Math.random);
}

// Gráfico: brilho por cima do desenho original (ver inv_drawChart).
function invFxGrafico(c, h, w, ht, cor) {
  if (efeitosDesligados()) return;

  invFxGraficoBrilho(c, invFxPontosGrafico(h, w, ht, 8), cor, ht);
}

// Ao fechar o jogo: apaga partículas e esquece os preços.
function invFxLimpar() {
  invFxApagarParticulas();

  for (const k in invFxUltimoPreco) delete invFxUltimoPreco[k];
}

// Gera o grão uma vez e entrega ao CSS pela variável --fx-grao (roda na construção do jogo).
function invFxPreparar() {
  try {
    const url = invFxRuido(96, Math.random);

    if (url) inv_host.style.setProperty("--fx-grao", 'url("' + url + '")');
  } catch (e) {
    /* sem grão: o resto dos efeitos continua */
  }
}

// Liga ou desliga a parte em CSS (grão, vinheta, brilho do botão, sombras) pela opção "Efeitos visuais".
function invFxAplicarNivel() {
  const raiz = typeof inv_raiz !== "undefined" && inv_raiz && inv_raiz.querySelector ? inv_raiz.querySelector(".inv") : null;

  if (raiz && raiz.classList) raiz.classList.toggle("fx-off", efeitosDesligados());
}
