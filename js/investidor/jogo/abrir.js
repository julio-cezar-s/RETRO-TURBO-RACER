/* js/investidor/jogo/abrir.js
   INVESTIDOR IDLE: jogo de investimentos "idle" (renda fixa, mercado, reserva de emergência, quiz, conquistas e aposentadoria).
   Veio de um HTML pronto e foi encaixado sem mudar a jogabilidade: roda dentro de um Shadow DOM (o CSS e os ids dele
   não vazam para os outros jogos e vice-versa), só liga o relógio enquanto a tela está aberta e usa a opção de som
   geral do projeto (js/audio/gerenciador.js). O progresso fica em localStorage ("jogo-investimentos-v1").
   A tela de escolha (js/tela-inicial/menu.js) chama abrirInvestidor(). Os textos do jogo são em português e traduzidos por js/investidor/idiomas/.
*/

// Ponto de entrada.
// investidorConstruir monta o jogo chamando cada parte na ordem original;
// abaixo ficam abrir/fechar/iniciar usados pelo hub.

// Constrói o Investidor dentro do elemento host e devolve { abrir, fechar }.
function investidorConstruir(host) {
  inv_host = host;
  inv_iniciarBase();
  inv_iniciarSalvarCompras();
  inv_iniciarMercado();
  inv_iniciarQuizReserva();
  inv_iniciarEventosConquistas();
  inv_iniciarSomRanking();
  inv_iniciarConfiguracao();
  inv_iniciarIdioma();
  invFxPreparar();
  return { abrir: inv_abrir, fechar: inv_fechar };
}

// ----- Abrir, fechar, iniciar -----

const investidorJogo = { api: null };

function abrirInvestidor() {
  const tela = document.getElementById("investidorScreen");
  const campo = document.getElementById("investidorCampo");

  if (!tela || !campo) return;

  if (!investidorJogo.api) {
    if (typeof campo.attachShadow !== "function") return;

    investidorJogo.api = investidorConstruir(campo);
  }

  tela.classList.remove("hidden");
  investidorJogo.api.abrir();
  invFxAplicarNivel();
}

function fecharInvestidor() {
  if (investidorJogo.api) investidorJogo.api.fechar();

  document.getElementById("investidorScreen")?.classList.add("hidden");
}

function iniciarInvestidor() {
  document.getElementById("investidorSairBtn")?.addEventListener("click", fecharInvestidor);
}
