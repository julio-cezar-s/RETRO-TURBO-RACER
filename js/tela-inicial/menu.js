/* js/tela-inicial/menu.js
   ESCOLHA DO JOGO (4.15.0): a primeira tela mostra dois jogos — a CORRIDA (este jogo) e o TIRO (ainda por
   desenvolver, marcado "em breve"). Escolher a corrida só esconde esta tela: o menu, a partida, a oficina e
   tudo o mais seguem exatamente como eram. O botão "◀ JOGOS" do menu da corrida volta para cá.

   O cartão do tiro (#hubTiroBtn) chama abrirTiro() (js/tiro/jogo.js). Nada aqui mexe no loop nem na partida.

   Segurança: a tela começa escondida no HTML e só aparece quando iniciarHub() roda (no fim do carregamento,
   se nenhum script falhou). Se algo der errado antes disso, o menu da corrida continua acessível.
*/

function elementoDoHub(id) {
  return document.getElementById(id);
}

function hubEstaVisivel() {
  const tela = elementoDoHub("hubScreen");

  return Boolean(tela) && !tela.classList.contains("hidden");
}

function mostrarHub() {
  const tela = elementoDoHub("hubScreen");

  if (!tela) return;

  // Só com o menu da corrida à mostra: nunca no meio de uma partida
  const menu = elementoDoHub("startScreen");

  if (menu && menu.classList.contains("hidden")) return;

  tela.classList.remove("hidden");

  const corrida = elementoDoHub("hubCorridaBtn");

  if (corrida && typeof corrida.focus === "function") corrida.focus();
}

function escolherCorrida() {
  elementoDoHub("hubScreen")?.classList.add("hidden");

  // Foco no JOGAR, para o teclado seguir direto
  const jogar = elementoDoHub("playBtn");

  if (jogar && typeof jogar.focus === "function") jogar.focus();
}

function tratarCliqueNoTiro() {
  // O jogo de tiro abre numa tela própria, por cima (js/tiro/jogo.js); a corrida não é tocada
  if (typeof abrirTiro === "function") abrirTiro();
}

function tratarCliqueNaDefesa() {
  // A defesa de torres também abre numa tela própria, por cima (js/defesa/jogo.js)
  if (typeof abrirDefesa === "function") abrirDefesa();
}

function tratarCliqueNoInvestidor() {
  // O Investidor Idle também abre numa tela própria, por cima (js/investidor/jogo.js)
  if (typeof abrirInvestidor === "function") abrirInvestidor();
}

function tratarCliqueNoLabirinto() {
  // O Labirinto Sombrio também abre numa tela própria, por cima (js/labirinto/jogo.js)
  if (typeof abrirLabirinto === "function") abrirLabirinto();
}

function tratarCliqueNoPulo() {
  // O Pulo Infinito também abre numa tela própria, por cima (js/pulo/jogo.js)
  if (typeof abrirPulo === "function") abrirPulo();
}

function iniciarHub() {
  const corrida = elementoDoHub("hubCorridaBtn");
  const tiro = elementoDoHub("hubTiroBtn");
  const voltar = elementoDoHub("hubVoltarBtn");

  if (!elementoDoHub("hubScreen") || !corrida || !tiro) return;

  corrida.addEventListener("click", escolherCorrida);
  tiro.addEventListener("click", tratarCliqueNoTiro);
  elementoDoHub("hubDefesaBtn")?.addEventListener("click", tratarCliqueNaDefesa);
  elementoDoHub("hubInvestidorBtn")?.addEventListener("click", tratarCliqueNoInvestidor);
  elementoDoHub("hubLabirintoBtn")?.addEventListener("click", tratarCliqueNoLabirinto);
  elementoDoHub("hubPuloBtn")?.addEventListener("click", tratarCliqueNoPulo);

  if (voltar) {
    voltar.classList.remove("hidden");
    voltar.addEventListener("click", mostrarHub);
  }

  mostrarHub();
}

// O botão JOGAR (playBtn) é controlado por js/ecras/eventos.js, para não duplicar o loop de animação.
// Este arquivo só cuida da escolha do jogo.
