// Investidor Idle — Idioma e ciclo de vida (começar, abrir, fechar).
// Parte do jogo que antes era a função única de js/investidor/jogo.js.
// As variáveis internas viraram globais com prefixo inv_ (ex.: inv_S é o estado).

// ===== Funções =====

// Traduz os textos fixos do HTML para o idioma atual.
function inv_traduzirEstatico() {
  inv_marcados.forEach((m) => {
    if (m.no) {
      const ini = m.pt.match(/^\s*/)[0], fim = m.pt.match(/\s*$/)[0];

      m.no.nodeValue = ini + inv_T(m.pt.trim()) + fim;
    } else {
      m.el.setAttribute(m.atributo, inv_T(m.pt));
    }
  });
}

// Chamada quando o idioma muda: traduz e redesenha tudo.
function inv_mudouIdioma() {
  inv_traduzirEstatico();
  if (!inv_carregado) return;

  inv_tpT = 0;
  inv_refreshAll();
  inv_qTick();
}

// Primeira abertura: monta as telas, carrega o save e liga o tempo.
function inv_comecar() {
  inv_traduzirEstatico();
  inv_buildAssets(); inv_load(); inv_fixState(); inv_buildMkt(); inv_buildUps(); inv_update(); inv_drawChart(); inv_qRender(); inv_exRender(); inv_rsRender(); inv_dvRender(); inv_achRender(); inv_rkDraw(); inv_rkInit();
  inv_carregado = true;

  if (inv_aberto) {
    inv_last = Date.now();
    inv_timer = setInterval(inv_tick, 100);
  }
}

// Abre o Investidor e começa o laço de tempo.
function inv_abrir() {
  inv_aberto = true;
  inv_last = Date.now();

  if (!inv_iniciado) {
    inv_iniciado = true;
    inv_estiloPronto.then(inv_comecar);
    return;
  }

  if (!inv_carregado) return; // ainda carregando o estilo: comecar() liga o relógio

  inv_load(); inv_fixState(); inv_prev = null; inv_refreshAll();
  if (!inv_timer) inv_timer = setInterval(inv_tick, 100);
  inv_drawChart();
}

// Fecha o Investidor, salva e para o laço.
function inv_fechar() {
  inv_aberto = false;

  if (inv_timer) clearInterval(inv_timer);

  inv_timer = 0;
  invFxLimpar();
  inv_save();
}

// ===== Montagem (roda uma vez, na ordem original) =====

// Liga esta parte: atribui os valores iniciais e liga os botões.
function inv_iniciarIdioma() {
  // ----- Idioma -----
  // Os textos do HTML ficam marcados com o original em português e são trocados quando o idioma muda
  inv_marcados = [];

  (function marcar() {
    const andador = document.createTreeWalker(inv_raiz, 4); // 4 = NodeFilter.SHOW_TEXT
    let no;

    while ((no = andador.nextNode())) if (no.nodeValue.trim()) inv_marcados.push({ no, pt: no.nodeValue });

    inv_raiz.querySelectorAll("[aria-label],[placeholder]").forEach((el) => {
      ["aria-label", "placeholder"].forEach((atributo) => {
        if (el.hasAttribute(atributo)) inv_marcados.push({ el, atributo, pt: el.getAttribute(atributo) });
      });
    });
  })();

  if (typeof aoMudarIdioma === "function") aoMudarIdioma(inv_mudouIdioma);
}
