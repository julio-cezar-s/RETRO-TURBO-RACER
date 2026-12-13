/* js/controles/modo-de-controle.js
   COMO O TOQUE DIRIGE: o jogador escolhe em Opções (e a escolha fica salva neste aparelho):
     - "tela"   → a tela toda é dividida ao meio, sem nada desenhado (o jeito de sempre)
     - "lado"   → o controle invisível fica só em UM lado da tela (esquerdo ou direito);
                  dentro dele, a parte esquerda vira para a esquerda e a direita, para a direita
     - "botoes" → dois botões visíveis (◀ ▶) num canto planejado, acima dos medidores,
                  do lado escolhido (não encosta no turbo nem no velocímetro)
   Este módulo só decide ONDE o toque vale e mostra/esconde os botões: quem escreve em
   input.left / input.right continua sendo js/controles/direcao-toque.js. Física, velocidade e
   sensibilidade da direção não mudam.
*/

const MODOS_DE_CONTROLE = ["tela", "lado", "botoes"];
const LADOS_DE_CONTROLE = ["esquerdo", "direito"];
const CHAVE_DO_CONTROLE = "retroTurboControle";

const controleToque = {
  modo: "tela",
  lado: "direito",   // o polegar direito é o mais comum; o turbo também fica à direita, mas acima
};

// ----- Guardar e ler (tolerante a armazenamento bloqueado ou com lixo) -----

function lerControleSalvo() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_DO_CONTROLE) || "{}");

    if (salvo && MODOS_DE_CONTROLE.includes(salvo.modo)) controleToque.modo = salvo.modo;
    if (salvo && LADOS_DE_CONTROLE.includes(salvo.lado)) controleToque.lado = salvo.lado;
  } catch (erro) {
    // Sem armazenamento: vale o padrão (tela toda)
  }
}

function salvarControle() {
  try {
    localStorage.setItem(CHAVE_DO_CONTROLE, JSON.stringify({ modo: controleToque.modo, lado: controleToque.lado }));
  } catch (erro) {
    // Navegação privada: a escolha vale só nesta sessão
  }
}

function modoDeControleAtual() {
  return controleToque.modo;
}

// ----- Zonas -----

// area: { inicio, largura } da tela do jogo. Devolve "esquerda", "direita" ou null (toque fora da zona).
function zonaDoToqueNoModo(x, area) {
  const meio = area.inicio + area.largura / 2;

  if (controleToque.modo === "tela") return x < meio ? "esquerda" : "direita";

  // Só botões: o resto da tela não dirige
  if (controleToque.modo === "botoes") return null;

  // Um lado: o toque só vale dentro da metade escolhida, que se divide de novo ao meio
  const esquerdo = controleToque.lado === "esquerdo";
  const inicio = esquerdo ? area.inicio : meio;
  const fim = esquerdo ? meio : area.inicio + area.largura;

  if (x < inicio || x >= fim) return null;

  return x < (inicio + fim) / 2 ? "esquerda" : "direita";
}

// ----- Botões visíveis e tela de opções -----

function textoDoModo() {
  if (controleToque.modo === "lado") return traduzir("opcoes.controleLado");
  if (controleToque.modo === "botoes") return traduzir("opcoes.controleBotoes");

  return traduzir("opcoes.controleTela");
}

function textoDoLado() {
  return traduzir(controleToque.lado === "esquerdo" ? "opcoes.ladoEsquerdo" : "opcoes.ladoDireito");
}

// Escreve o modo e o lado no container (o CSS mostra os botões e os posiciona) e atualiza os rótulos
function aplicarControleNaTela() {
  const container = document.getElementById("game-container");

  if (container) {
    container.setAttribute("data-controle", controleToque.modo);
    container.setAttribute("data-lado", controleToque.lado);
  }

  const botaoModo = document.getElementById("optionsControleBtn");
  const botaoLado = document.getElementById("optionsLadoBtn");

  if (botaoModo) botaoModo.textContent = textoDoModo();

  if (botaoLado) {
    botaoLado.textContent = textoDoLado();
    botaoLado.classList.toggle("hidden", controleToque.modo === "tela");   // sem lado a escolher
  }
}

function definirControle(modo, lado) {
  if (MODOS_DE_CONTROLE.includes(modo)) controleToque.modo = modo;
  if (LADOS_DE_CONTROLE.includes(lado)) controleToque.lado = lado;

  // Trocar de modo solta qualquer dedo que estivesse dirigindo
  if (typeof cancelarDirecaoPorToque === "function") cancelarDirecaoPorToque();

  salvarControle();
  aplicarControleNaTela();
}

function alternarModoDeControle() {
  const proximo = MODOS_DE_CONTROLE[(MODOS_DE_CONTROLE.indexOf(controleToque.modo) + 1) % MODOS_DE_CONTROLE.length];

  definirControle(proximo);
}

function alternarLadoDeControle() {
  definirControle(undefined, controleToque.lado === "esquerdo" ? "direito" : "esquerdo");
}

// Um botão visível pressionado vale como um dedo na zona dele; soltar é feito por direcao-toque.js
// (pointerup/touchend na janela, com o mesmo id), e pausa, fim de jogo e perda de foco também soltam.
function ligarBotaoDeDirecao(botao, zona) {
  if (!botao) return;

  const comecar = (id) => {
    if (typeof direcaoPorToqueDisponivel !== "function" || !direcaoPorToqueDisponivel()) return;

    direcaoToque.ativos.set(id, zona);
    aplicarDirecaoPorToque();
  };

  if (typeof window.PointerEvent !== "undefined") {
    botao.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      comecar(`p${e.pointerId}`);
    });
  } else {
    botao.addEventListener("touchstart", (e) => {
      e.preventDefault();
      Array.from(e.changedTouches || []).forEach((t) => comecar(`t${t.identifier}`));
    }, { passive: false });
  }

  botao.addEventListener("contextmenu", (e) => e.preventDefault());
}

// Chamado por inicio/pronto.js quando todos os scripts já carregaram
function iniciarControle() {
  lerControleSalvo();

  ligarBotaoDeDirecao(document.getElementById("botaoEsquerda"), "esquerda");
  ligarBotaoDeDirecao(document.getElementById("botaoDireita"), "direita");

  const botaoModo = document.getElementById("optionsControleBtn");
  const botaoLado = document.getElementById("optionsLadoBtn");

  if (botaoModo) botaoModo.addEventListener("click", alternarModoDeControle);
  if (botaoLado) botaoLado.addEventListener("click", alternarLadoDeControle);

  aplicarControleNaTela();

  // Trocar o idioma refaz os textos (a escolha fica)
  aoMudarIdioma(aplicarControleNaTela);
}
