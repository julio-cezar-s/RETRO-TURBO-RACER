// js/tela-inicial/opcoes.js
// Opções de som e partículas, sincronizadas entre a tela de opções
// e a tela de pausa. A navegação (abrir/fechar) fica em ecras/eventos.js.

// Chamado por inicio/pronto.js quando todos os scripts já carregaram.
// Textos de cada nível da opção "Efeitos visuais"
const CHAVES_DE_EFEITOS = {
  completo: "opcoes.efeitosCompleto",
  reduzido: "opcoes.efeitosReduzido",
  desligado: "opcoes.efeitosDesligado",
};

function iniciarOpcoes() {
  efeitosIniciarMedidor();
  // Além dos botões fixos, os painéis do tiro, do labirinto e da defesa têm um botão rápido de som (data-botao-som, 4.46.4)
  const botoesSom = ["optionsSoundBtn", "soundBtn"]
    .map((id) => document.getElementById(id))
    .concat([...document.querySelectorAll("[data-botao-som]")]);

  const botoesParticulas = ["optionsParticlesBtn", "particlesBtn"]
    .map((id) => document.getElementById(id));

  const botoesEfeitos = ["optionsEffectsBtn", "effectsBtn"].map((id) => document.getElementById(id));

  function obterOpcoes() {
    try {
      const salvas = JSON.parse(localStorage.getItem("retroTurboOptions") || "{}");

      return {
        sound: salvas.sound !== false,
        particles: salvas.particles !== false,
        effects: efeitosNivelDasOpcoes(salvas),
      };
    } catch (erro) {
      return { sound: true, particles: true, effects: "completo" };
    }
  }

  function salvarOpcoes(opcoes) {
    try {
      localStorage.setItem("retroTurboOptions", JSON.stringify(opcoes));
    } catch (erro) {
      // Navegação privada pode bloquear o armazenamento: a opção vale só nesta sessão
    }

    if (typeof invalidarCacheOpcoes === "function") invalidarCacheOpcoes();
    invalidarCacheDeEfeitos();
  }

  function atualizarBotoes() {
    const opcoes = obterOpcoes();

    const textoDoSom = traduzir(opcoes.sound ? "opcoes.somLigado" : "opcoes.somDesligado");
    const textoDasParticulas = traduzir(
      opcoes.particles ? "opcoes.particulasLigadas" : "opcoes.particulasDesligadas"
    );

    botoesSom.forEach((botao) => {
      if (botao) botao.textContent = textoDoSom;
    });

    botoesParticulas.forEach((botao) => {
      if (botao) botao.textContent = textoDasParticulas;
    });

    const textoDosEfeitos = traduzir(CHAVES_DE_EFEITOS[opcoes.effects]);

    botoesEfeitos.forEach((botao) => {
      if (botao) botao.textContent = textoDosEfeitos;
    });
  }

  function alternarSom() {
    const opcoes = obterOpcoes();
    opcoes.sound = !opcoes.sound;
    salvarOpcoes(opcoes);

    if (typeof gerenciadorAudio !== "undefined") {
      gerenciadorAudio.ativarMudo(!opcoes.sound);
    }

    atualizarBotoes();
  }

  function alternarParticulas() {
    const opcoes = obterOpcoes();
    opcoes.particles = !opcoes.particles;
    salvarOpcoes(opcoes);

    atualizarBotoes();
  }

  function alternarEfeitos() {
    const opcoes = obterOpcoes();
    opcoes.effects = efeitosProximoNivel(opcoes.effects);
    salvarOpcoes(opcoes);

    atualizarBotoes();
  }

  botoesSom.forEach((b) => b?.addEventListener("click", alternarSom));
  botoesEfeitos.forEach((b) => b?.addEventListener("click", alternarEfeitos));
  botoesParticulas.forEach((b) => b?.addEventListener("click", alternarParticulas));

  atualizarBotoes();

  // Trocar o idioma refaz os textos dos botões (o estado ligado/desligado fica)
  aoMudarIdioma(atualizarBotoes);
}
