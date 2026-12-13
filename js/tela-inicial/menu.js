/* js/tela-inicial/menu.js
   ESCOLHA DO JOGO (4.15.0): a primeira tela mostra dois jogos — a CORRIDA (este jogo) e o TIRO (ainda por
   desenvolver, marcado "em breve"). Escolher a corrida só esconde esta tela: o menu, a partida, a oficina e
   tudo o mais seguem exatamente como eram. O botão "◀ JOGOS" do menu da corrida volta para cá.

   Para ligar o jogo de tiro no futuro: troque o aviso do botão #hubTiroBtn (tratarCliqueNoTiro) por uma
   chamada que abra o jogo novo e tire o aria-disabled do cartão. Nada aqui mexe no loop nem na partida.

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

  elementoDoHub("hubAviso")?.classList.add("hidden");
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
  // Ainda não existe: só explica, sem sair da tela
  elementoDoHub("hubAviso")?.classList.remove("hidden");
}

function iniciarHub() {
  const corrida = elementoDoHub("hubCorridaBtn");
  const tiro = elementoDoHub("hubTiroBtn");
  const voltar = elementoDoHub("hubVoltarBtn");

  if (!elementoDoHub("hubScreen") || !corrida || !tiro) return;

  corrida.addEventListener("click", escolherCorrida);
  tiro.addEventListener("click", tratarCliqueNoTiro);

  if (voltar) {
    voltar.classList.remove("hidden");
    voltar.addEventListener("click", mostrarHub);
  }

  mostrarHub();
}

// O botão JOGAR (playBtn) é controlado por js/ecras/eventos.js, para não duplicar o loop de animação.
// Este arquivo só cuida da escolha do jogo.
