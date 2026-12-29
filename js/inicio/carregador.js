/* js/inicio/carregador.js
   TELA DE CARREGAMENTO. O jogo tem mais de 200 arquivos; se o navegador pedir todos de uma vez, alguns falham
   (rede de celular, limite do servidor) e o jogo abre quebrado. Por isso os <script> do index.html levam
   type="text/x-jogo": o navegador NÃO baixa esses arquivos sozinho. Este carregador:
     1. mostra a tela "carregando" com barra de progresso;
     2. baixa os arquivos aos poucos (poucos por vez), tentando de novo se algum falhar;
     3. só depois de ter TODOS, roda os scripts um a um, na mesma ordem do index.html;
     4. esconde a tela de carregamento (o último script, pronto.js, libera o menu).
   Se um arquivo não chegar mesmo depois das tentativas, a tela explica e oferece "tentar de novo".
   Abrindo o index.html direto do disco (file://) o navegador não deixa baixar por fetch: nesse caso os scripts
   são inseridos como tags comuns, em ordem.
*/

const CARREGADOR = {
  tipo: "text/x-jogo",       // marca dos scripts que este carregador cuida
  simultaneos: 6,            // downloads ao mesmo tempo
  tentativas: 4,             // por arquivo
  esperaMs: 500,             // espera entre tentativas (cresce a cada falha)
  lote: 24,                  // quantos scripts rodam seguidos antes de deixar a tela respirar
};

// Textos próprios: este arquivo roda ANTES do módulo de idiomas (exceção declarada nos testes, como em diagnostico.js)
const TEXTOS_DO_CARREGADOR = {
  pt: { baixando: "Carregando arquivos", iniciando: "Iniciando...", falha: "Não foi possível carregar:", tentar: "TENTAR DE NOVO", dica: "Confira a conexão com a internet e tente de novo." },
  en: { baixando: "Loading files", iniciando: "Starting...", falha: "Could not load:", tentar: "TRY AGAIN", dica: "Check your internet connection and try again." },
  es: { baixando: "Cargando archivos", iniciando: "Iniciando...", falha: "No se pudo cargar:", tentar: "REINTENTAR", dica: "Revisa tu conexión a internet e inténtalo de nuevo." },
};

const estadoDoCarregador = { total: 0, baixados: 0, executados: 0, textos: TEXTOS_DO_CARREGADOR.pt };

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

// Atualiza a barra e o texto "Carregando arquivos 120/238" (baixar e rodar contam metade cada)
function carregadorMostrarProgresso(texto) {
  const e = estadoDoCarregador;
  const barra = document.getElementById("carregandoBarra");
  const rotulo = document.getElementById("carregandoTexto");
  const parte = e.total ? (e.baixados + e.executados) / (2 * e.total) : 0;

  if (barra) barra.style.width = Math.round(parte * 100) + "%";
  if (rotulo) rotulo.textContent = texto || `${e.textos.baixando} ${e.baixados}/${e.total}`;
}

// Baixa um arquivo; se falhar (rede, erro do servidor), espera um pouco e tenta de novo
async function carregadorBaixar(url) {
  let ultimoErro = null;

  for (let tentativa = 1; tentativa <= CARREGADOR.tentativas; tentativa++) {
    try {
      const resposta = await fetch(url);

      if (!resposta.ok) throw new Error("HTTP " + resposta.status);

      return await resposta.text();
    } catch (erro) {
      ultimoErro = erro;
      await new Promise((ok) => setTimeout(ok, CARREGADOR.esperaMs * tentativa));
    }
  }

  const falha = new Error(url);

  falha.arquivo = url;
  falha.causa = ultimoErro;
  throw falha;
}

// Baixa todos, poucos por vez, e devolve os textos na mesma ordem da lista
async function carregadorBaixarTudo(urls) {
  const textos = new Array(urls.length);
  let proximo = 0;
  let falha = null;

  const trabalhador = async () => {
    while (!falha && proximo < urls.length) {
      const i = proximo++;

      try {
        textos[i] = await carregadorBaixar(urls[i]);
        estadoDoCarregador.baixados++;
        carregadorMostrarProgresso();
      } catch (erro) {
        falha = falha || erro;
      }
    }
  };

  await Promise.all(Array.from({ length: CARREGADOR.simultaneos }, trabalhador));

  if (falha) throw falha;

  return textos;
}

// Roda um script já baixado. O sourceURL faz o navegador mostrar o nome do arquivo nos erros
function carregadorRodar(url, codigo) {
  const el = document.createElement("script");

  el.text = codigo + "\n//# sourceURL=" + url.split("?")[0];
  document.head.appendChild(el);
  el.remove();
}

// Roda todos na ordem, em lotes, para a barra continuar andando
async function carregadorRodarTudo(urls, textos) {
  for (let i = 0; i < urls.length; i++) {
    carregadorRodar(urls[i], textos[i]);
    estadoDoCarregador.executados++;

    if ((i + 1) % CARREGADOR.lote === 0) {
      carregadorMostrarProgresso(estadoDoCarregador.textos.iniciando);
      await new Promise((ok) => setTimeout(ok, 0));
    }
  }
}

// Plano B (file:// ou navegador sem fetch): tags comuns inseridas em ordem
function carregadorViaTags(urls) {
  return new Promise((resolver, rejeitar) => {
    let feitos = 0;

    urls.forEach((url) => {
      const el = document.createElement("script");

      el.src = url;
      el.async = false;                       // mantém a ordem de execução
      el.onload = () => {
        estadoDoCarregador.baixados++;
        estadoDoCarregador.executados++;
        carregadorMostrarProgresso();
        if (++feitos === urls.length) resolver();
      };
      el.onerror = () => rejeitar(Object.assign(new Error(url), { arquivo: url }));
      document.head.appendChild(el);
    });
  });
}

// Mostra qual arquivo falhou e o botão de tentar de novo
function carregadorMostrarFalha(erro) {
  const t = estadoDoCarregador.textos;
  const aviso = document.getElementById("carregandoErro");
  const botao = document.getElementById("carregandoTentar");

  console.error("[Retro Turbo Racer] falha ao carregar", erro && erro.arquivo, erro && erro.causa);
  carregadorMostrarProgresso(t.falha);

  if (aviso) aviso.textContent = `${(erro && erro.arquivo || "").split("?")[0]}\n${t.dica}`;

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

// Ponto de partida: baixa tudo, roda tudo e esconde a tela
async function carregadorIniciar() {
  const urls = carregadorLista();

  if (!urls.length) return;                   // nada a fazer (ex.: ambiente de testes)

  estadoDoCarregador.textos = carregadorEscolherTextos();
  estadoDoCarregador.total = urls.length;
  carregadorMostrarProgresso();

  try {
    if (typeof fetch !== "function" || location.protocol === "file:") {
      await carregadorViaTags(urls);
    } else {
      const textos = await carregadorBaixarTudo(urls);

      await carregadorRodarTudo(urls, textos);
    }

    carregadorMostrarProgresso(estadoDoCarregador.textos.iniciando);
    carregadorEsconder();
  } catch (erro) {
    carregadorMostrarFalha(erro);
  }
}

if (typeof document !== "undefined" && typeof document.querySelectorAll === "function") {
  // Os scripts do jogo esperam a página inteira (o carregador roda depois do HTML pronto)
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", carregadorIniciar);
  else carregadorIniciar();
}
