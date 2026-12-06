// js/tela-inicial/missoes.js
// Tela "Missões do dia" (4.3.0): lista com barra de progresso e estrelas, total de estrelas e
// dias seguidos. O sorteio e o progresso ficam em js/missoes/; aqui só se desenha.
// Abrir e fechar a tela: ecras/eventos.js (missionsBtn / closeMissionsBtn).

function iniciarMissoes() {
  const tela = document.getElementById("missionsScreen");
  const lista = document.getElementById("missionsList");
  const info = document.getElementById("missionsInfo");
  const botaoDoMenu = document.getElementById("missionsBtn");

  function criar(tag, classe, texto) {
    const el = document.createElement(tag);

    if (classe) el.className = classe;
    if (texto !== undefined) el.textContent = texto;

    return el;
  }

  function atualizarBotaoDoMenu() {
    if (!botaoDoMenu) return;

    botaoDoMenu.textContent = traduzir("missoes.botao", { feitas: missoesConcluidas(), total: missoes.lista.length });
  }

  function desenharMissao(m) {
    const escala = MISSOES.tipos[m.id].escala;
    const meta = Math.round(m.meta / escala);
    const feito = m.concluida ? meta : Math.min(meta, Math.floor(m.progresso / escala));
    const fracao = Math.max(0, Math.min(1, m.progresso / m.meta));

    const item = criar("li", `missao${m.concluida ? " concluida" : ""}`);

    const topo = criar("div", "missao-topo");
    topo.appendChild(criar("span", "missao-texto", traduzir(MISSOES.tipos[m.id].rotulo, { n: meta })));

    const estrelas = criar("span", "missao-estrelas");
    estrelas.setAttribute("aria-hidden", "true");

    for (let i = 0; i < m.estrelas; i++) estrelas.appendChild(criar("i", "estrela"));

    topo.appendChild(estrelas);
    item.appendChild(topo);

    const barra = criar("div", "missao-barra");
    barra.setAttribute("role", "progressbar");
    barra.setAttribute("aria-valuemin", "0");
    barra.setAttribute("aria-valuemax", String(meta));
    barra.setAttribute("aria-valuenow", String(feito));

    const preenchimento = criar("div", "missao-barra-cheia");
    preenchimento.style.width = `${Math.round(fracao * 100)}%`;
    barra.appendChild(preenchimento);
    item.appendChild(barra);

    item.appendChild(criar("span", "missao-numeros", m.concluida ? traduzir("missoes.concluida") : `${feito}/${meta}`));

    return item;
  }

  function atualizarTela() {
    garantirMissoesDeHoje();
    atualizarBotaoDoMenu();

    if (lista) {
      lista.textContent = "";
      missoes.lista.forEach((m) => lista.appendChild(desenharMissao(m)));
    }

    if (info) {
      info.textContent = `${traduzir("missoes.estrelas", { n: missoes.estrelas })}  ·  ${traduzir("missoes.sequencia", { n: sequenciaAtual() })}`;
    }
  }

  window.abrirMissoes = function abrirMissoes() {
    atualizarTela();
    tela?.classList.remove("hidden");
  };

  atualizarTela();

  // Trocar o idioma refaz os textos; voltar ao menu depois de jogar refaz o contador do botão
  aoMudarIdioma(atualizarTela);
  window.atualizarBotaoDeMissoes = atualizarBotaoDoMenu;
}
