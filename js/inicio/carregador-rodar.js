/* js/inicio/carregador-rodar.js
   TELA DE CARREGAMENTO (3/3): pacotes, rodar os scripts em ordem e dar a partida (carregadorIniciar).
*/

// Roda um script já baixado. O sourceURL faz o navegador mostrar o nome do arquivo nos erros
function carregadorRodar(url, codigo) {
  const el = document.createElement("script");

  el.text = codigo + "\n//# sourceURL=" + url.split("?")[0];
  document.head.appendChild(el);
  el.remove();
}

// Roda todos na ordem, em lotes, para a barra continuar andando
async function carregadorRodarTudo(urls, codigos) {
  for (let i = 0; i < urls.length; i++) {
    carregadorRodar(urls[i], codigos[i]);
    estadoDoCarregador.executados++;

    if ((i + 1) % CARREGADOR.lote === 0) {
      carregadorMostrarProgresso(estadoDoCarregador.textos.iniciando);
      await new Promise((ok) => setTimeout(ok, 0));
    }
  }
}

// Plano C (file:// ou navegador sem fetch): tags comuns inseridas em ordem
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

// Lista de pacotes que o index.html guarda (gerada por npm run empacotar); null se não houver ou não cobrir todos os scripts
function carregadorLerPacotes(totalDeScripts) {
  const el = document.getElementById("pacotesDoJogo");

  if (!el) return null;

  try {
    const lista = JSON.parse(el.textContent).pacotes;
    const soma = lista.reduce((t, p) => t + p.n, 0);

    return Array.isArray(lista) && lista.length && soma === totalDeScripts ? lista : null;
  } catch (erro) {
    return null;
  }
}

// Separa um pacote nos arquivos que ele contém: cada um começa na linha "//@@ARQUIVO caminho"
function carregadorSepararPacote(texto) {
  const partes = texto.split(/^\/\/@@ARQUIVO (.+)\n/m);
  const arquivos = [];

  for (let i = 1; i < partes.length; i += 2) arquivos.push({ nome: partes[i], codigo: partes[i + 1] });

  return arquivos;
}

// Baixa os pacotes e devolve o código de cada script, na ordem do index.html. Falha se o pacote não bater com a lista
async function carregadorBaixarPacotes(urls, pacotes) {
  estadoDoCarregador.aBaixar = pacotes.length;

  const textos = await carregadorBaixarTudo(pacotes.map((p) => p.arquivo), CARREGADOR.tentativasDoPacote);
  const arquivos = textos.flatMap(carregadorSepararPacote);
  const confere = arquivos.length === urls.length && arquivos.every((a, i) => a.nome === urls[i].split("?")[0]);

  if (!confere) throw new Error("os pacotes não batem com o index.html (rode npm run empacotar)");

  return arquivos.map((a) => a.codigo);
}

// Baixa o jogo: pacotes se possível; se falharem ou estiverem desatualizados, arquivo por arquivo
async function carregadorBaixarJogo(urls) {
  const pacotes = carregadorLerPacotes(urls.length);

  if (pacotes) {
    try {
      return await carregadorBaixarPacotes(urls, pacotes);
    } catch (erro) {
      console.warn("[Retro Turbo Racer] pacotes indisponíveis, baixando arquivo por arquivo:", erro.message);
      estadoDoCarregador.baixados = 0;
    }
  }

  estadoDoCarregador.aBaixar = urls.length;

  return carregadorBaixarTudo(urls);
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
      estadoDoCarregador.aBaixar = urls.length;
      await carregadorViaTags(urls);
    } else {
      await carregadorRodarTudo(urls, await carregadorBaixarJogo(urls));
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
