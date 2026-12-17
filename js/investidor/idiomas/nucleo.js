/* js/investidor/idiomas/nucleo.js
   Idiomas do Investidor Idle. O texto ORIGINAL do jogo (português) é a própria chave: investidorT("texto") devolve a
   tradução do idioma atual do projeto (js/idiomas/nucleo.js) ou o próprio texto, se não houver tradução.
   Textos com valores usam {nome}: investidorT("Missão {n} concluída", { n: 3 }).
   As traduções ficam em idiomas/en/ e idiomas/es/ (jogo.js = interface, quiz.js = perguntas do quiz na mesma ordem
   de dados/quiz.js) e se registram em INVESTIDOR_TEXTOS. */

const INVESTIDOR_TEXTOS = { en: {}, es: {} };

function investidorIdioma() {
  try {
    return typeof obterIdioma === "function" ? obterIdioma() : "pt";
  } catch (erro) {
    return "pt";
  }
}

function investidorT(texto, parametros) {
  const tabela = INVESTIDOR_TEXTOS[investidorIdioma()];
  let saida = tabela && Object.prototype.hasOwnProperty.call(tabela, texto) ? tabela[texto] : texto;

  if (parametros && saida.indexOf("{") !== -1) {
    saida = saida.replace(/\{(\w+)\}/g, (marca, nome) => (nome in parametros ? String(parametros[nome]) : marca));
  }

  return saida;
}
