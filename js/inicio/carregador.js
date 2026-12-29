/* js/inicio/carregador.js
   TELA DE CARREGAMENTO (1/3): configuração, textos, barra de progresso, aviso de falha e fim da tela.
   O jogo tem mais de 200 arquivos; se o navegador pedir todos de uma vez, alguns falham (rede de celular, limite do
   servidor) e o jogo abre quebrado. Por isso os <script> do index.html levam type="text/x-jogo": o navegador NÃO baixa
   esses arquivos sozinho. O carregador (estes 3 arquivos):
     1. mostra a tela "carregando" com barra de progresso;
     2. baixa o jogo em poucos PACOTES (pacotes/, gerados por `npm run empacotar`); se não houver pacote ou ele não bater
        com o index.html, baixa os arquivos um a um, poucos por vez, tentando de novo se algum falhar;
     3. só depois de ter TUDO, roda os scripts um a um, na mesma ordem do index.html;
     4. esconde a tela (o último script, pronto.js, libera o menu).
   Se algo não chegar mesmo depois das tentativas, a tela explica e oferece "tentar de novo".
   Os outros dois arquivos: carregador-rede.js (downloads) e carregador-rodar.js (rodar os scripts e dar a partida).
*/

const CARREGADOR = {
  tipo: "text/x-jogo",       // marca dos scripts que este carregador cuida
  simultaneos: 6,            // downloads ao mesmo tempo
  tentativas: 4,             // por arquivo
  tentativasDoPacote: 2,     // por pacote (se falhar, o plano B baixa os arquivos um a um)
  esperaMs: 500,             // espera entre tentativas (cresce a cada falha)
  lote: 24,                  // quantos scripts rodam seguidos antes de deixar a tela respirar
};

// Textos próprios: este arquivo roda ANTES do módulo de idiomas (exceção declarada nos testes, como em diagnostico.js)
const TEXTOS_DO_CARREGADOR = {
  pt: { baixando: "Carregando arquivos", iniciando: "Iniciando...", falha: "Não foi possível carregar:", tentar: "TENTAR DE NOVO", dica: "Confira a conexão com a internet e tente de novo." },
  en: { baixando: "Loading files", iniciando: "Starting...", falha: "Could not load:", tentar: "TRY AGAIN", dica: "Check your internet connection and try again." },
  es: { baixando: "Cargando archivos", iniciando: "Iniciando...", falha: "No se pudo cargar:", tentar: "REINTENTAR", dica: "Revisa tu conexión a internet e inténtalo de nuevo." },
};

// aBaixar = downloads previstos (pacotes ou arquivos); total = scripts a rodar. Baixar e rodar valem metade da barra cada
const estadoDoCarregador = { aBaixar: 0, baixados: 0, total: 0, executados: 0, textos: TEXTOS_DO_CARREGADOR.pt };

// Idioma escolhido no jogo (mesma chave do módulo de idiomas) ou, se não houver, o do navegador
function carregadorEscolherTextos() {
  let codigo = "";

  try {
    codigo = localStorage.getItem("retroTurboLanguage") || "";
  } catch (erro) {
    codigo = "";
  }

  if (!TEXTOS_DO_CARREGADOR[codigo]) codigo = String(navigator.language || "pt").slice(0, 2).toLowerCase();

  return TEXTOS_DO_CARREGADOR[codigo] || TEXTOS_DO_CARREGADOR.pt;
}

// Caminhos dos scripts do jogo, na ordem do index.html
function carregadorLista() {
  return [...document.querySelectorAll(`script[type="${CARREGADOR.tipo}"][src]`)].map((s) => s.getAttribute("src"));
}

// Atualiza a barra e o texto "Carregando arquivos 45%"
function carregadorMostrarProgresso(texto) {
  const e = estadoDoCarregador;
  const barra = document.getElementById("carregandoBarra");
  const rotulo = document.getElementById("carregandoTexto");
  const parte = (e.aBaixar ? e.baixados / e.aBaixar : 0) * 0.5 + (e.total ? e.executados / e.total : 0) * 0.5;
  const pct = Math.round(parte * 100);

  if (barra) barra.style.width = pct + "%";
  if (rotulo) rotulo.textContent = texto || `${e.textos.baixando} ${pct}%`;
}

// Mostra qual arquivo falhou e o botão de tentar de novo
function carregadorMostrarFalha(erro) {
  const t = estadoDoCarregador.textos;
  const aviso = document.getElementById("carregandoErro");
  const botao = document.getElementById("carregandoTentar");

  console.error("[Retro Turbo Racer] falha ao carregar", erro && erro.arquivo, erro && erro.causa);
  carregadorMostrarProgresso(t.falha);

  if (aviso) aviso.textContent = `${((erro && erro.arquivo) || "").split("?")[0]}\n${t.dica}`;

  if (botao) {
    botao.textContent = t.tentar;
    botao.hidden = false;
    botao.onclick = () => location.reload();
  }
}

// Some com a tela de carregamento (com um fade) quando tudo já rodou
function carregadorEsconder() {
  const tela = document.getElementById("telaCarregando");

  if (!tela) return;

  tela.classList.add("saindo");
  setTimeout(() => tela.remove(), 450);
}
