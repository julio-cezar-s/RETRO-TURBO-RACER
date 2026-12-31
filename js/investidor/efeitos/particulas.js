// Investidor — efeitos de realismo: partículas feitas de elementos soltos dentro do Shadow DOM (moedas e confete).
// O movimento é todo em CSS (css/investidor/jogo.css, classes .fx-moeda e .fx-confete): o JS só cria e apaga.

// Elementos vivos agora (para respeitar o teto e poder limpar ao fechar).
const invFxVivas = [];

// "Reduzir movimento" do aparelho.
function invFxReduzido() {
  try {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  } catch (e) {
    return false;
  }
}

// Cria uma partícula na posição (x, y) da janela. dados vem de invFxMoedas/invFxConfete.
function invFxSoltar(classe, x, y, d, duracao) {
  const raiz = typeof inv_raiz !== "undefined" && inv_raiz && inv_raiz.querySelector ? inv_raiz.querySelector(".inv") : null;

  if (!raiz) return;

  const el = document.createElement("i");

  el.className = classe;
  el.setAttribute("aria-hidden", "true");
  el.style.cssText =
    "left:" + x + "px;top:" + y + "px;width:" + d.tam + "px;height:" + (classe === "fx-confete" ? Math.round(d.tam * 1.6) : d.tam) + "px;" +
    "--dx:" + d.dx + "px;--dy:" + d.dy + "px;--giro:" + d.giro + "deg;animation-delay:" + d.atraso + "ms;" +
    (d.cor ? "background:" + d.cor + ";" : "");
  raiz.appendChild(el);
  invFxVivas.push(el);

  setTimeout(() => {
    el.remove();
    const i = invFxVivas.indexOf(el);

    if (i >= 0) invFxVivas.splice(i, 1);
  }, duracao + d.atraso + 60);
}

// Moedas saltando do ponto do toque.
function invFxSoltarMoedas(x, y, sorte) {
  const n = invFxQuantidade(INV_FX.moedasPorClique, invFxVivas.length, invFxReduzido());

  invFxMoedas(n, sorte).forEach((d) => invFxSoltar("fx-moeda", x, y, d, 800));
}

// Confete saindo de um ponto (conquista, aposentadoria).
function invFxSoltarConfete(x, y, sorte) {
  const n = invFxQuantidade(INV_FX.confetes, invFxVivas.length, invFxReduzido());

  invFxConfete(n, sorte).forEach((d) => invFxSoltar("fx-confete", x, y, d, 1500));
}

// Apaga tudo que está voando.
function invFxApagarParticulas() {
  while (invFxVivas.length) invFxVivas.pop().remove();
}
