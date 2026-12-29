/* js/inicio/carregador-rede.js
   TELA DE CARREGAMENTO (2/3): downloads. Baixa um arquivo (com novas tentativas) ou uma lista deles, poucos por vez.
   Único arquivo do jogo que usa fetch, só para arquivos do próprio jogo, por caminho relativo (exceção declarada no teste de Android).
*/

// Baixa um arquivo; se falhar (rede, erro do servidor), espera um pouco e tenta de novo. "Não existe" (404) não adianta repetir
async function carregadorBaixar(url, tentativas = CARREGADOR.tentativas) {
  let ultimoErro = null;

  for (let tentativa = 1; tentativa <= tentativas; tentativa++) {
    try {
      const resposta = await fetch(url);

      if (!resposta.ok) {
        const erro = new Error("HTTP " + resposta.status);

        erro.definitivo = resposta.status === 404 || resposta.status === 403;
        throw erro;
      }

      return await resposta.text();
    } catch (erro) {
      ultimoErro = erro;

      if (erro.definitivo) break;

      await new Promise((ok) => setTimeout(ok, CARREGADOR.esperaMs * tentativa));
    }
  }

  const falha = new Error(url);

  falha.arquivo = url;
  falha.causa = ultimoErro;
  throw falha;
}

// Baixa todos, poucos por vez, e devolve os textos na mesma ordem da lista
async function carregadorBaixarTudo(urls, tentativas) {
  const textos = new Array(urls.length);
  let proximo = 0;
  let falha = null;

  const trabalhador = async () => {
    while (!falha && proximo < urls.length) {
      const i = proximo++;

      try {
        textos[i] = await carregadorBaixar(urls[i], tentativas);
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
