/* js/defesa/jogo/hud.js
   DEFESA DE TORRES: o painel em HTML por cima do jogo: textos de dinheiro, vida e onda, a caixa da torre selecionada e a loja de torres.
*/

// ----- HUD em HTML -----

// Troca o texto de um elemento do HUD só quando mudou (evita trabalho à toa a cada quadro).
function defesaDefinirTexto(id, texto) {
  const cache = defesaJogo.cacheHud;

  if (cache[id] === texto) return;

  cache[id] = texto;

  const el = document.getElementById(id);

  if (el) el.textContent = texto;
}

// Nome traduzido de um tipo de torre.
function defesaNomeDaTorre(tipo) {
  const nomes = {
    atiradora: traduzir("defesa.torreAtiradora"),
    metralhadora: traduzir("defesa.torreMetralhadora"),
    canhao: traduzir("defesa.torreCanhao"),
    gelo: traduzir("defesa.torreGelo"),
    sniper: traduzir("defesa.torreSniper"),
    laser: traduzir("defesa.torreLaser"),
    tesla: traduzir("defesa.torreTesla"),
    chama: traduzir("defesa.torreChama"),
    apoio: traduzir("defesa.torreApoio"),
  };

  return nomes[tipo] || tipo;
}

// Atualiza o painel superior (dinheiro, vida, onda) e os botões.
function defesaAtualizarHud() {
  const j = defesaJogo;

  defesaDefinirTexto("defesaEnergia", String(j.energia));
  defesaDefinirTexto("defesaSucata", String(Math.floor(j.sucata)));
  defesaDefinirTexto("defesaOnda", `${j.onda}/${j.objetivo}`);
  defesaDefinirTexto("defesaVelBtn", `x${j.velocidade}`);
  defesaDefinirTexto(
    "defesaOndaBtn",
    j.auto ? traduzir("defesa.auto", { n: j.onda }) : j.ondaAtiva ? traduzir("defesa.emAndamento") : traduzir("defesa.iniciarOnda", { n: j.onda + 1 }),
  );

  const ondaBtn = document.getElementById("defesaOndaBtn");

  if (ondaBtn) {
    ondaBtn.classList.toggle("em-curso", j.ondaAtiva && !j.auto);
    ondaBtn.classList.toggle("auto", j.auto);
  }

  document.querySelectorAll("[data-torre]").forEach((botao) => {
    const tipo = botao.getAttribute("data-torre");
    const dados = DEFESA_TORRES[tipo];

    if (!dados) return;

    botao.classList.toggle("selecionada", j.compra === tipo);
    botao.classList.toggle("sem-sucata", j.sucata < dados.custo);
  });

  const aviso = document.getElementById("defesaAviso");

  if (aviso) {
    aviso.classList.toggle("hidden", !(j.avisoTempo > 0 && j.aviso));
    defesaDefinirTexto("defesaAviso", j.aviso);
  }

  defesaAtualizarSelecao();
}

// Atualiza a caixa da torre selecionada: dados, melhorias, foco e venda.
function defesaAtualizarSelecao() {
  const j = defesaJogo;
  const caixa = document.getElementById("defesaSelecao");
  const t = j.selecionada;

  if (!caixa) return;

  caixa.classList.toggle("hidden", !t);

  if (!t) return;

  // A barra flutua sobre o mapa, no lado oposto ao da torre (para nunca escondê-la)
  caixa.classList.toggle("em-cima", t.y >= j.linhas / 2);

  defesaDefinirTexto("defesaSelNome", `${defesaNomeDaTorre(t.tipo)} · ${traduzir("defesa.nivel", { n: t.nivel })}`);

  const custo = defesaCustoDeMelhoria(t.tipo, t.nivel);
  const melhorar = document.getElementById("defesaMelhorarBtn");
  const escolhendo = t.nivel === DEFESA_NIVEL_MAX - 1;   // nível 2: a melhoria é escolher o ramo

  defesaDefinirTexto("defesaMelhorarBtn", t.nivel >= DEFESA_NIVEL_MAX ? traduzir("defesa.nivelMax") : traduzir("defesa.melhorar", { custo }));

  if (melhorar) {
    melhorar.classList.toggle("hidden", escolhendo);
    melhorar.disabled = t.nivel >= DEFESA_NIVEL_MAX;
    melhorar.classList.toggle("sem-sucata", t.nivel < DEFESA_NIVEL_MAX && j.sucata < custo);
  }

  for (const ramo of ["a", "b"]) {
    const botao = document.getElementById(ramo === "a" ? "defesaRamoABtn" : "defesaRamoBBtn");

    if (!botao) continue;

    botao.classList.toggle("hidden", !escolhendo);
    botao.classList.toggle("sem-sucata", escolhendo && j.sucata < custo);

    if (escolhendo) defesaDefinirTexto(botao.id, traduzir("defesa.ramoBtn", { letra: ramo.toUpperCase(), nome: defesaTextoRamo(t.tipo, ramo).nome, custo }));
  }

  defesaDefinirTexto("defesaSelStats", `${defesaEstatisticas(t)}  ${traduzir("defesa.statsIntegridade", { v: Math.ceil(t.vida), m: t.vidaMax })}`);
  defesaDefinirTexto("defesaSelHab", defesaDescricaoDaTorre(t));

  const foco = document.getElementById("defesaFocoBtn");

  defesaDefinirTexto("defesaFocoBtn", !t.focoComprado ? traduzir("defesa.foco", { custo: DEFESA.focoCusto }) : t.foco ? traduzir("defesa.focoLigado") : traduzir("defesa.focoDesligado"));

  if (foco) {
    foco.classList.toggle("ativo", Boolean(t.foco));
    foco.classList.toggle("sem-sucata", !t.focoComprado && j.sucata < DEFESA.focoCusto);
  }

  defesaDefinirTexto("defesaVenderBtn", traduzir("defesa.vender", { valor: Math.floor(t.investido * DEFESA.venda) }));
}

// Monta os botões de compra de torres com nome, preço e ícone.
function defesaPreencherLoja() {
  document.querySelectorAll("[data-torre]").forEach((botao) => {
    const dados = DEFESA_TORRES[botao.getAttribute("data-torre")];
    const achar = (seletor) => (typeof botao.querySelector === "function" ? botao.querySelector(seletor) : null);
    const custo = achar(".defesa-custo");
    const pip = achar(".defesa-pip");

    if (!dados) return;

    if (custo) custo.textContent = String(dados.custo);
    if (pip && pip.style) pip.style.background = dados.cor;
  });
}
