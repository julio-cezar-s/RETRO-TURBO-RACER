// js/ecras/eventos.js
// Vinculação de cliques e toques da navegação entre telas.
// (Alternância de som/partículas fica em js/tela-inicial/opcoes.js.)

// Começa (ou recomeça) a partida. Só funciona com o jogo totalmente carregado
// e, se algo falhar, volta ao menu mostrando o erro (nunca deixa a tela vazia).
function iniciarPartida() {
  if (!window.jogoPronto) return;

  const menu = document.getElementById("startScreen");
  menu?.classList.add("hidden");

  // Este clique é um gesto do usuário: é aqui que o celular libera o áudio
  // sintetizado (power-ups, combo). Só acontece se o som estiver ligado.
  if (typeof liberarAudioSintetizado === "function") liberarAudioSintetizado();

  // No celular, tenta a tela cheia uma vez (também exige gesto do usuário)
  if (typeof tentarTelaCheiaAutomatica === "function") tentarTelaCheiaAutomatica();

  try {
    resetGame();
  } catch (erro) {
    menu?.classList.remove("hidden");
    mostrarErroNaTela(traduzir("erro.iniciarPartida"), erro);
  }
}

// Abre a tela de opções. No contexto "geral" (fora da corrida) o CSS esconde o que só vale para a corrida
// (partículas, modo de controle, unidades); som, tela cheia e idioma ficam.
function abrirOpcoes(contexto) {
  const tela = document.getElementById("optionsScreen");

  if (!tela) return;

  tela.dataset.contexto = contexto;
  tela.classList.remove("hidden");
}

document.addEventListener("click", (event) => {
  const botao = event.target.closest("button");
  if (!botao) return;

  switch (botao.id) {
    // Início e reinício da partida
    case "playBtn":
      iniciarPartida();
      break;

    case "restartBtn":
      iniciarPartida();
      break;

    // Pausa
    case "pauseBtn":
      pausarJogo();
      break;

    case "resumeBtn":
      continuarJogo();
      break;

    // Saídas para o menu
    case "quitBtn":
    case "backToMenuBtn":
      sairParaMenu();
      break;

    // Opções
    case "optionsBtn":
      abrirOpcoes("corrida");
      break;

    // Opções também na escolha dos jogos e nos painéis do tiro e da defesa (só o que vale fora da corrida)
    case "hubOpcoesBtn":
    case "tiroOpcoesBtn":
    case "defesaOpcoesBtn":
    case "investidorOpcoesBtn":
    case "labOpcoesBtn":
    case "puloOpcoesBtn":
      abrirOpcoes("geral");
      break;

    case "closeOptionsBtn":
      document.getElementById("optionsScreen")?.classList.add("hidden");
      break;

    // Escolha do carro (js/tela-inicial/carros.js)
    case "carsBtn":
      if (typeof abrirSelecaoDeCarro === "function") abrirSelecaoDeCarro();
      break;

    case "chooseCarBtn":
      if (typeof fecharSelecaoDeCarro === "function") fecharSelecaoDeCarro(true);
      break;

    case "closeCarBtn":
      if (typeof fecharSelecaoDeCarro === "function") fecharSelecaoDeCarro(false);
      break;

    // Missões do dia (js/tela-inicial/missoes.js)
    case "missionsBtn":
      if (typeof abrirMissoes === "function") abrirMissoes();
      break;

    case "closeMissionsBtn":
      document.getElementById("missionsScreen")?.classList.add("hidden");
      if (typeof atualizarBotaoDeMissoes === "function") atualizarBotaoDeMissoes();
      break;

    // Oficina (js/tela-inicial/oficina.js)
    case "garageBtn":
      if (typeof abrirOficina === "function") abrirOficina();
      break;

    case "closeGarageBtn":
      if (typeof fecharOficina === "function") fecharOficina();
      break;

    // Recordes
    case "recordsBtn":
      if (typeof renderizarRecordes === "function") renderizarRecordes();
      document.getElementById("recordsScreen")?.classList.remove("hidden");
      break;

    case "closeRecordsBtn":
      document.getElementById("recordsScreen")?.classList.add("hidden");
      break;
  }
});
