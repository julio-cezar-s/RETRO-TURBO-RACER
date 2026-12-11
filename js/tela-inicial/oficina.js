// js/tela-inicial/oficina.js
// Tela "Oficina" (4.5.0): o jogador gasta moedas para melhorar o carro que está usando.
//   - Desempenho: motor, pneus e velocidade (5 níveis cada).
//   - Aparência: pintura, rodas e neon (navega com as setas, compra e usa).
// As regras, os preços e o salvamento ficam em js/upgrades/; aqui só se desenha e se clica.
// Abrir e fechar a tela: ecras/eventos.js (garageBtn / closeGarageBtn).

function iniciarOficina() {
  const tela = document.getElementById("garageScreen");
  const tela2d = document.getElementById("garagePreview");
  const rotuloDoCarro = document.getElementById("garageCar");
  const rotuloDeMoedas = document.getElementById("garageCoins");
  const listaDeDesempenho = document.getElementById("garageUpgrades");
  const listaDeAparencia = document.getElementById("garageLook");
  const mensagem = document.getElementById("garageMsg");
  const botaoDoMenu = document.getElementById("garageBtn");

  // O que a prévia mostra: começa no que está em uso e muda ao navegar pelas opções
  let vistas = { pintura: "", roda: "", neon: "" };

  function criar(tag, classe, texto) {
    const el = document.createElement(tag);

    if (classe) el.className = classe;
    if (texto !== undefined) el.textContent = texto;

    return el;
  }

  function criarBotao(classe, texto, aoClicar) {
    const botao = criar("button", classe, texto);

    botao.type = "button";
    botao.addEventListener("click", aoClicar);

    return botao;
  }

  function carroDaOficina() {
    return carroAtual();
  }

  function atualizarBotaoDoMenu() {
    if (botaoDoMenu) botaoDoMenu.textContent = traduzir("oficina.botao", { n: moedasDisponiveis() });
  }

  function avisar(texto) {
    if (mensagem) mensagem.textContent = texto;
  }

  // Som curto de compra (sintetizado, como os outros avisos)
  function tocarSomDeCompra(sucesso) {
    if (typeof tocarNota !== "function") return;

    const notas = sucesso ? [659.25, 880, 1174.66] : [196, 147];

    notas.forEach((freq, i) => {
      tocarNota({ freq, atraso: i * 0.08, duracao: 0.16, volume: 0.1, tipo: sucesso ? "triangle" : "square" });
    });
  }

  // ----- Prévia -----

  function desenharPrevia() {
    const c = tela2d?.getContext?.("2d");
    if (!c) return;

    const carro = carroComAparencia(carroDaOficina(), vistas);
    const escala = tela2d.width / PREVIA_LARGURA;

    c.save();
    c.setTransform(escala, 0, 0, escala, 0, 0);
    c.clearRect(0, 0, PREVIA_LARGURA, PREVIA_ALTURA);

    const fundo = c.createLinearGradient(0, 0, 0, PREVIA_ALTURA);
    fundo.addColorStop(0, "#142038");
    fundo.addColorStop(0.55, "#0a1224");
    fundo.addColorStop(1, "#05070f");
    c.fillStyle = fundo;
    c.fillRect(0, 0, PREVIA_LARGURA, PREVIA_ALTURA);

    const horizonte = PREVIA_ALTURA * 0.5;
    const chao = c.createLinearGradient(0, horizonte, 0, PREVIA_ALTURA);
    chao.addColorStop(0, "#1a2236");
    chao.addColorStop(1, "#0b0f1a");
    c.fillStyle = chao;
    c.fillRect(0, horizonte, PREVIA_LARGURA, PREVIA_ALTURA - horizonte);

    const w = PREVIA_CARRO_LARGURA;
    const h = w * 0.955;
    const x = (PREVIA_LARGURA - w) / 2;
    const y = PREVIA_ALTURA - h - 6;

    desenharNeonDoCarro(c, x, y, w, h, carro.neon);
    desenharCarroCompleto(c, x, y, w, h, carro, false);

    c.restore();
  }

  // ----- Desempenho -----

  function linhaDeDesempenho(tipo) {
    const carro = carroDaOficina();
    const nivel = nivelDoUpgrade(carro.id, tipo);
    const custo = custoDoProximoNivel(carro.id, tipo);
    const def = UPGRADES.tipos[tipo];

    const item = criar("li", "oficina-item");

    const topo = criar("div", "oficina-topo");
    topo.appendChild(criar("span", "oficina-nome", traduzir(def.rotulo)));

    const niveis = criar("span", "oficina-niveis", traduzir("oficina.nivel", { n: nivel, max: UPGRADES.niveisMaximos }));
    topo.appendChild(niveis);
    item.appendChild(topo);

    const pips = criar("div", "oficina-pips");
    pips.setAttribute("role", "progressbar");
    pips.setAttribute("aria-valuemin", "0");
    pips.setAttribute("aria-valuemax", String(UPGRADES.niveisMaximos));
    pips.setAttribute("aria-valuenow", String(nivel));

    for (let i = 0; i < UPGRADES.niveisMaximos; i++) pips.appendChild(criar("i", i < nivel ? "pip cheio" : "pip"));

    item.appendChild(pips);
    item.appendChild(criar("p", "oficina-ajuda", traduzir(def.ajuda)));

    if (custo === null) {
      const maximo = criar("button", "menu-btn oficina-acao maximo", traduzir("oficina.maximo"));

      maximo.type = "button";
      maximo.disabled = true;
      item.appendChild(maximo);
    } else {
      const semSaldo = moedasDisponiveis() < custo;
      const botao = criarBotao(`menu-btn oficina-acao${semSaldo ? " sem-saldo" : ""}`, traduzir("oficina.melhorar", { preco: custo }), () => {
        const r = melhorarUpgrade(carro.id, tipo);

        tocarSomDeCompra(r.ok);
        avisar(r.ok ? traduzir("oficina.melhorado", { nome: traduzir(def.rotulo), n: r.nivel }) : traduzir("oficina.semMoedas"));
        atualizarTela();
      });

      botao.setAttribute("aria-disabled", semSaldo ? "true" : "false");
      item.appendChild(botao);
    }

    return item;
  }

  // ----- Aparência -----

  function linhaDeAparencia(categoria) {
    const carro = carroDaOficina();
    const opcoes = opcoesDaAparencia(categoria);
    const indice = Math.max(0, opcoes.findIndex((o) => o.id === vistas[categoria]));
    const opcao = opcoes[indice];

    const item = criar("li", "oficina-item");

    const topo = criar("div", "oficina-topo");
    topo.appendChild(criar("span", "oficina-nome", traduzir(UPGRADES.aparencia[categoria].rotulo)));
    item.appendChild(topo);

    const escolha = criar("div", "oficina-escolha");
    const navegar = (passo) => {
      vistas[categoria] = opcoes[(indice + passo + opcoes.length) % opcoes.length].id;
      avisar("");
      atualizarTela();
    };

    const anterior = criarBotao("oficina-seta anterior", "", () => navegar(-1));
    anterior.setAttribute("aria-label", traduzir("oficina.anterior"));

    const proxima = criarBotao("oficina-seta proxima", "", () => navegar(1));
    proxima.setAttribute("aria-label", traduzir("oficina.proxima"));

    escolha.appendChild(anterior);
    escolha.appendChild(criar("span", "oficina-opcao", traduzir(opcao.rotulo)));
    escolha.appendChild(proxima);
    item.appendChild(escolha);

    const emUso = aparenciaEmUso(carro.id, categoria) === opcao.id;
    const comprada = aparenciaComprada(carro.id, categoria, opcao.id);

    if (emUso) {
      const botao = criar("button", "menu-btn oficina-acao maximo", traduzir("oficina.emUso"));

      botao.type = "button";
      botao.disabled = true;
      item.appendChild(botao);
    } else if (comprada) {
      item.appendChild(criarBotao("menu-btn oficina-acao", traduzir("oficina.usar"), () => {
        usarAparencia(carro.id, categoria, opcao.id);
        avisar("");
        atualizarTela();
      }));
    } else {
      const preco = precoDaAparencia(carro.id, categoria, opcao.id);
      const semSaldo = moedasDisponiveis() < preco;
      const botao = criarBotao(`menu-btn oficina-acao${semSaldo ? " sem-saldo" : ""}`, traduzir("oficina.comprar", { preco }), () => {
        const r = comprarAparencia(carro.id, categoria, opcao.id);

        tocarSomDeCompra(r.ok);

        if (r.ok) {
          usarAparencia(carro.id, categoria, opcao.id);
          avisar(traduzir("oficina.comprado", { nome: traduzir(opcao.rotulo) }));
        } else {
          avisar(traduzir("oficina.semMoedas"));
        }

        atualizarTela();
      });

      botao.setAttribute("aria-disabled", semSaldo ? "true" : "false");
      item.appendChild(botao);
    }

    return item;
  }

  // ----- Tela -----

  function atualizarTela() {
    const carro = carroDaOficina();

    if (rotuloDoCarro) rotuloDoCarro.textContent = traduzir("oficina.carro", { nome: traduzir(carro.rotulo) });
    if (rotuloDeMoedas) rotuloDeMoedas.textContent = traduzir("oficina.moedas", { n: moedasDisponiveis() });

    if (listaDeDesempenho) {
      listaDeDesempenho.textContent = "";
      TIPOS_DE_UPGRADE.forEach((tipo) => listaDeDesempenho.appendChild(linhaDeDesempenho(tipo)));
    }

    if (listaDeAparencia) {
      listaDeAparencia.textContent = "";
      CATEGORIAS_DE_APARENCIA.forEach((cat) => listaDeAparencia.appendChild(linhaDeAparencia(cat)));
    }

    atualizarBotaoDoMenu();
    desenharPrevia();
  }

  function vistasDoCarroEmUso() {
    const dados = dadosDoCarro(carroDaOficina().id);

    return { pintura: dados.pintura, roda: dados.roda, neon: dados.neon };
  }

  window.abrirOficina = function abrirOficina() {
    vistas = vistasDoCarroEmUso();
    avisar("");
    atualizarTela();
    tela?.classList.remove("hidden");
  };

  window.fecharOficina = function fecharOficina() {
    tela?.classList.add("hidden");
    atualizarBotaoDoMenu();
  };

  window.atualizarBotaoDaOficina = atualizarBotaoDoMenu;

  vistas = vistasDoCarroEmUso();
  atualizarTela();

  // Trocar o idioma refaz os textos
  aoMudarIdioma(atualizarTela);
}
