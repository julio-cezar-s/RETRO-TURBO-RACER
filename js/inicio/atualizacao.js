/* js/inicio/atualizacao.js
   Aviso de NOVA VERSÃO. De tempos em tempos o jogo carrega ultima-versao.js (por <script>, sem
   rede "de programa": nada de fetch) e compara com VERSAO_DO_JOGO. Se houver versão mais nova,
   aparece uma janelinha; "Atualizar agora" recarrega a página já com os arquivos novos.

   O progresso NÃO é apagado: moedas, carros, recordes, missões e opções ficam no localStorage do
   navegador, que a recarga não toca. Este arquivo nunca escreve nem apaga nada lá.

   Sem internet (ou no app Android, que não tem o marcador) o carregamento falha em silêncio.
*/

const ATUALIZACAO = {
  intervaloMs: 10 * 60 * 1000,     // confere de novo a cada 10 min
  parametro: "atualizado",         // ?atualizado=4.38.0 faz o navegador buscar o index.html novo
};

const estadoDaAtualizacao = { avisada: "", adiada: "", janela: null, verificando: false };

// "4.10.0" > "4.9.2"? compara número a número
function versaoEhMaisNova(nova, atual) {
  const a = String(nova).split(".").map((n) => parseInt(n, 10) || 0);
  const b = String(atual).split(".").map((n) => parseInt(n, 10) || 0);

  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  }

  return false;
}

// Só interrompe o jogador na escolha de jogos (nunca no meio de uma partida)
function jogadorEstaNoHub() {
  const hub = document.getElementById("hubScreen");

  return !!hub && !hub.classList.contains("hidden");
}

function recarregarComVersaoNova(versao) {
  try {
    const url = new URL(window.location.href);

    url.searchParams.set(ATUALIZACAO.parametro, versao);
    window.location.replace(url.toString());
  } catch (erro) {
    window.location.reload();
  }
}

function fecharAvisoDeAtualizacao() {
  if (estadoDaAtualizacao.janela) estadoDaAtualizacao.janela.remove();
  estadoDaAtualizacao.janela = null;
}

function mostrarAvisoDeAtualizacao(versao) {
  if (estadoDaAtualizacao.janela) return;

  const fundo = document.createElement("div");
  const caixa = document.createElement("div");
  const titulo = document.createElement("h2");
  const texto = document.createElement("p");
  const botoes = document.createElement("div");
  const atualizar = document.createElement("button");
  const depois = document.createElement("button");

  fundo.className = "atualizacao-fundo";
  caixa.className = "atualizacao-caixa";
  caixa.setAttribute("role", "alertdialog");
  caixa.setAttribute("aria-live", "polite");
  botoes.className = "atualizacao-botoes";
  atualizar.type = "button";
  depois.type = "button";
  atualizar.className = "atualizacao-atualizar";
  depois.className = "atualizacao-depois";

  const escrever = () => {
    titulo.textContent = traduzir("atualizacao.titulo");
    texto.textContent = traduzir("atualizacao.texto", { versao });
    atualizar.textContent = traduzir("atualizacao.botao");
    depois.textContent = traduzir("atualizacao.depois");
  };

  escrever();
  if (typeof aoMudarIdioma === "function") aoMudarIdioma(() => { if (estadoDaAtualizacao.janela) escrever(); });

  atualizar.addEventListener("click", () => recarregarComVersaoNova(versao));
  depois.addEventListener("click", () => {
    estadoDaAtualizacao.adiada = versao;
    fecharAvisoDeAtualizacao();
  });

  botoes.append(atualizar, depois);
  caixa.append(titulo, texto, botoes);
  fundo.append(caixa);
  document.body.append(fundo);
  estadoDaAtualizacao.janela = fundo;
  estadoDaAtualizacao.avisada = versao;
}

// Carrega o marcador e, se houver versão mais nova, avisa
function verificarAtualizacao() {
  try {
    conferirNovaVersao();
  } catch (erro) {
    estadoDaAtualizacao.verificando = false;     // o aviso é um extra: nunca derruba o jogo
  }
}

function conferirNovaVersao() {
  const e = estadoDaAtualizacao;

  if (e.verificando || e.janela) return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return;

  e.verificando = true;

  const marcador = document.createElement("script");

  marcador.src = `ultima-versao.js?t=${Date.now()}`;
  marcador.onload = () => {
    e.verificando = false;
    marcador.remove();

    const nova = window.ULTIMA_VERSAO_DO_JOGO;

    if (!nova || !versaoEhMaisNova(nova, VERSAO_DO_JOGO)) return;
    if (e.adiada === nova) return;                 // o jogador disse "Depois": só volta a avisar na próxima visita
    if (!jogadorEstaNoHub()) return;               // não interrompe partida; tenta de novo na próxima checagem

    mostrarAvisoDeAtualizacao(nova);
  };
  marcador.onerror = () => {
    e.verificando = false;
    marcador.remove();
  };

  const destino = document.head || document.body;

  if (!destino) {
    e.verificando = false;
    return;
  }

  destino.append(marcador);
}

function iniciarAtualizacao() {
  // Tira o "?atualizado=..." do endereço (o progresso não depende dele)
  try {
    const url = new URL(window.location.href);

    if (url.searchParams.has(ATUALIZACAO.parametro)) {
      url.searchParams.delete(ATUALIZACAO.parametro);
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
  } catch (erro) {
    // endereço estranho: segue
  }

  const primeira = setTimeout(verificarAtualizacao, 2500);
  const periodica = setInterval(verificarAtualizacao, ATUALIZACAO.intervaloMs);

  // (nos testes, em Node, os temporizadores não podem segurar o processo aberto)
  [primeira, periodica].forEach((t) => { if (t && typeof t.unref === "function") t.unref(); });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) verificarAtualizacao();
  });
}
