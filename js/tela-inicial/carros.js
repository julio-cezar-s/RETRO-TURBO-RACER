// js/tela-inicial/carros.js
// Tela "Escolha seu carro": prévia desenhada com o MESMO código do jogo
// (desenharCarroCompleto), setas, bolinhas de cor e botão de confirmar.
// Abrir e fechar a tela fica em ecras/eventos.js; a escolha salva é de carros/catalogo.js.
// Carros bloqueados (prêmios por pontuação, carros/desbloqueio.js) aparecem escurecidos, com cadeado
// e a meta de pontos; não dá para escolhê-los.

const PREVIA_LARGURA = 240;      // tamanho lógico da prévia (a resolução interna do canvas é maior)
const PREVIA_ALTURA = 140;
const PREVIA_CARRO_LARGURA = 128;

// Chamado por inicio/pronto.js quando todos os scripts já carregaram.
function iniciarSelecaoDeCarro() {
  const tela = document.getElementById("carScreen");
  const tela2d = document.getElementById("carPreview");
  const rotuloDoNome = document.getElementById("carName");
  const rotuloDaDica = document.getElementById("carHint");
  const botaoEscolher = document.getElementById("chooseCarBtn");
  const caixaDeCores = document.getElementById("carSwatches");
  const botaoDoMenu = document.getElementById("carsBtn");

  const carros = listarCarros();
  let indice = 0;          // carro mostrado na prévia (só vale de verdade ao confirmar)

  // ----- Prévia -----

  function desenharPrevia() {
    const c = tela2d?.getContext?.("2d");
    if (!c) return;

    const carro = carros[indice];
    const escala = tela2d.width / PREVIA_LARGURA;

    c.save();
    c.setTransform(escala, 0, 0, escala, 0, 0);
    c.clearRect(0, 0, PREVIA_LARGURA, PREVIA_ALTURA);

    // Fundo: palco escuro com chão e linhas de pista em perspectiva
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

    c.strokeStyle = "rgba(0, 217, 245, 0.28)";
    c.lineWidth = 1;
    [-1, 1].forEach((lado) => {
      c.beginPath();
      c.moveTo(PREVIA_LARGURA / 2 + lado * 14, horizonte);
      c.lineTo(PREVIA_LARGURA / 2 + lado * 150, PREVIA_ALTURA);
      c.stroke();
    });

    // Brilho do carro no chão
    const luz = carro.paleta.lanterna.brilho;
    const halo = c.createRadialGradient(PREVIA_LARGURA / 2, PREVIA_ALTURA - 14, 0, PREVIA_LARGURA / 2, PREVIA_ALTURA - 14, PREVIA_CARRO_LARGURA * 0.7);
    halo.addColorStop(0, `rgba(${luz},0.35)`);
    halo.addColorStop(1, `rgba(${luz},0)`);
    c.fillStyle = halo;
    c.fillRect(0, horizonte, PREVIA_LARGURA, PREVIA_ALTURA - horizonte);

    // O carro, com a mesma proporção do jogo
    const w = PREVIA_CARRO_LARGURA;
    const h = w * 0.955;
    const x = (PREVIA_LARGURA - w) / 2;
    const y = PREVIA_ALTURA - h - 6;

    if (carroLiberado(carro.id)) {
      desenharCarroCompleto(c, x, y, w, h, carro, false);
    } else {
      desenharCarroBloqueado(c, x, y, w, h, carro, escala);
    }

    c.restore();
  }

  // Carro bloqueado: desenhado numa folha à parte, escurecido só nos pontos do carro, com um cadeado
  function desenharCarroBloqueado(c, x, y, w, h, carro, escala) {
    const margem = 12;
    const folha = document.createElement("canvas");
    const fc = folha.getContext?.("2d");

    folha.width = Math.ceil((w + margem * 2) * escala);
    folha.height = Math.ceil((h + margem * 2) * escala);

    if (fc) {
      fc.setTransform(escala, 0, 0, escala, 0, 0);
      desenharCarroCompleto(fc, margem, margem, w, h, carro, false);
      fc.globalCompositeOperation = "source-atop";
      fc.fillStyle = "rgba(6, 10, 22, 0.82)";
      fc.fillRect(0, 0, w + margem * 2, h + margem * 2);

      c.drawImage(folha, x - margem, y - margem, w + margem * 2, h + margem * 2);
    }

    // Cadeado no centro do carro
    const cx = x + w / 2;
    const cy = y + h * 0.52;

    c.fillStyle = "#ffd23f";
    c.strokeStyle = "#ffd23f";
    c.lineWidth = 4;
    c.beginPath();
    c.arc(cx, cy - 8, 9, Math.PI, 0);
    c.stroke();
    c.fillRect(cx - 14, cy - 8, 28, 22);
    c.fillStyle = "#1a1405";
    c.beginPath();
    c.arc(cx, cy + 1, 3.2, 0, Math.PI * 2);
    c.fill();
    c.fillRect(cx - 1.6, cy + 2, 3.2, 7);
  }

  // ----- Textos e bolinhas -----

  function nomeDoCarro(carro) {
    return traduzir(carro.rotulo);
  }

  // Como ganhar o carro: o próximo da fila mostra a meta; os de trás pedem o anterior primeiro
  function dicaDoCarroBloqueado(carro) {
    const proximo = proximoCarroParaLiberar();

    if (proximo && proximo.id === carro.id) return traduzir("carros.meta", { pontos: carro.pontos });

    return traduzir("carros.antes", { nome: proximo ? nomeDoCarro(proximo) : "" });
  }

  function atualizarBotaoDoMenu() {
    if (botaoDoMenu) botaoDoMenu.textContent = traduzir("carros.botao", { nome: nomeDoCarro(carroAtual()) });
  }

  function atualizarTela() {
    const carro = carros[indice];

    const liberado = carroLiberado(carro.id);

    if (rotuloDoNome) rotuloDoNome.textContent = nomeDoCarro(carro);
    if (rotuloDaDica) rotuloDaDica.textContent = liberado ? "" : dicaDoCarroBloqueado(carro);

    // Carro bloqueado não pode ser escolhido
    if (botaoEscolher) {
      botaoEscolher.disabled = !liberado;
      botaoEscolher.setAttribute("aria-disabled", liberado ? "false" : "true");
    }

    document.querySelectorAll("[data-carro]").forEach((bolinha) => {
      const dela = carros.find((x) => x.id === bolinha.getAttribute("data-carro"));
      const ativo = dela.id === carro.id;

      const trancado = !carroLiberado(dela.id);

      bolinha.classList.toggle("ativo", ativo);
      bolinha.classList.toggle("bloqueado", trancado);
      bolinha.setAttribute("aria-pressed", ativo ? "true" : "false");
      bolinha.setAttribute("aria-label", trancado ? `${nomeDoCarro(dela)} (${traduzir("carros.bloqueado")})` : nomeDoCarro(dela));
    });

    desenharPrevia();
  }

  function criarBolinhas() {
    if (!caixaDeCores) return;

    caixaDeCores.textContent = "";

    carros.forEach((carro) => {
      const bolinha = document.createElement("button");

      bolinha.type = "button";
      bolinha.className = "carro-cor";
      bolinha.setAttribute("data-carro", carro.id);
      bolinha.style.background = `linear-gradient(135deg, ${carro.paleta.corpo[3]}, ${carro.paleta.corpo[1]})`;
      caixaDeCores.appendChild(bolinha);
    });
  }

  // ----- Ações -----

  function mostrar(novoIndice) {
    indice = (novoIndice + carros.length) % carros.length;
    atualizarTela();
  }

  function indiceDoCarroSalvo() {
    const i = carros.findIndex((carro) => carro.id === carroAtual().id);
    return i < 0 ? 0 : i;
  }

  // Abre a tela já mostrando o carro que está valendo
  window.abrirSelecaoDeCarro = function abrirSelecaoDeCarro() {
    mostrar(indiceDoCarroSalvo());
    tela?.classList.remove("hidden");
  };

  // Fecha a tela; com confirmar = true, o carro da prévia passa a valer (e fica salvo)
  window.fecharSelecaoDeCarro = function fecharSelecaoDeCarro(confirmar) {
    if (confirmar) {
      // Carro bloqueado: a tela continua aberta (definirCarro recusa)
      if (!definirCarro(carros[indice].id)) return;

      atualizarBotaoDoMenu();
    }

    tela?.classList.add("hidden");
  };

  document.getElementById("carPrevBtn")?.addEventListener("click", () => mostrar(indice - 1));
  document.getElementById("carNextBtn")?.addEventListener("click", () => mostrar(indice + 1));

  caixaDeCores?.addEventListener("click", (evento) => {
    const bolinha = evento.target.closest?.("[data-carro]");
    if (!bolinha) return;

    const i = carros.findIndex((carro) => carro.id === bolinha.getAttribute("data-carro"));
    if (i >= 0) mostrar(i);
  });

  // Teclado: setas trocam de carro enquanto a tela está aberta
  document.addEventListener("keydown", (evento) => {
    if (!tela || tela.classList.contains("hidden")) return;

    if (evento.key === "ArrowLeft") mostrar(indice - 1);
    else if (evento.key === "ArrowRight") mostrar(indice + 1);
  });

  criarBolinhas();
  indice = indiceDoCarroSalvo();
  atualizarBotaoDoMenu();
  atualizarTela();

  // Trocar o idioma refaz o nome do carro e o texto do botão do menu
  aoMudarIdioma(() => {
    atualizarBotaoDoMenu();
    atualizarTela();
  });
}
