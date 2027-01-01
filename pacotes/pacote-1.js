//@@ARQUIVO js/inicio/versao.js
/* js/inicio/versao.js
   Versão do jogo. Aparece no menu inicial para você conferir qual
   versão o navegador está rodando.

   AO ATUALIZAR ARQUIVOS: troque também o número "?v=..." de todos os
   <script> e <link> do index.html (Localizar e Substituir) para o navegador
   não misturar arquivos novos com antigos guardados no cache.
*/

const VERSAO_DO_JOGO = "4.65.0";
//@@ARQUIVO js/inicio/diagnostico.js
/* js/inicio/diagnostico.js
   PRIMEIRO script a carregar. Garante que nenhum erro fique silencioso:
   falhas ao carregar um arquivo do jogo ou erros durante a execução
   aparecem numa faixa vermelha no topo da tela, com botão para recarregar.

   Também controla se o jogo está "pronto" (window.jogoPronto): o botão
   JOGAR só funciona depois que TODOS os scripts terminaram de carregar.
*/

window.jogoPronto = false;

const falhasDoJogo = [];

// Este script carrega ANTES do módulo de idiomas, e a faixa de erro precisa
// funcionar mesmo se o próprio módulo de idiomas não carregar (pasta incompleta).
// Por isso guarda uma cópia de emergência em português das chaves "erro.*"
// (os testes garantem que ela é igual a idiomas/textos/pt.js).
const TEXTOS_DE_EMERGENCIA = {
  "erro.carregarArquivo": "Não foi possível carregar um arquivo do jogo",
  "erro.generico": "Erro no jogo",
  "erro.recarregar": "Recarregar",
  "erro.fechar": "Fechar",
  "erro.dica": "Se o erro persistir, recarregue ignorando o cache (Ctrl+F5) e confira se todos os arquivos da pasta foram copiados.",
};

function textoDoErro(chave) {
  return typeof traduzir === "function" ? traduzir(chave) : TEXTOS_DE_EMERGENCIA[chave] || chave;
}

function descreverErro(erro) {
  if (!erro) return "erro desconhecido";
  if (typeof erro === "string") return erro;

  if (erro.stack) return erro.stack.split("\n").slice(0, 3).join("\n");

  return erro.message || String(erro);
}

// Mostra (ou atualiza) a faixa de erro no topo da tela
function mostrarErroNaTela(titulo, detalhe) {
  const texto = descreverErro(detalhe);
  const chave = titulo + "|" + texto;

  if (falhasDoJogo.includes(chave)) return;   // não repete a mesma mensagem

  falhasDoJogo.push(chave);
  console.error("[Retro Turbo Racer]", titulo, texto);

  const raiz = document.body || document.documentElement;
  let faixa = document.getElementById("faixa-de-erro");

  if (!faixa) {
    faixa = document.createElement("div");
    faixa.id = "faixa-de-erro";

    faixa.style.cssText =
      "position:fixed;top:0;left:0;right:0;z-index:99999;max-height:45vh;overflow:auto;" +
      "padding:10px 14px;background:#5b0f1a;color:#fff;border-bottom:3px solid #ff2e63;" +
      "font:13px/1.4 Consolas,monospace;box-shadow:0 4px 20px rgba(0,0,0,.6)";

    const lista = document.createElement("div");
    lista.id = "faixa-de-erro-lista";

    const botoes = document.createElement("div");
    botoes.style.cssText = "margin-top:8px;display:flex;gap:8px;flex-wrap:wrap";

    const recarregar = document.createElement("button");
    recarregar.textContent = textoDoErro("erro.recarregar");
    recarregar.onclick = () => location.reload();

    const fechar = document.createElement("button");
    fechar.textContent = textoDoErro("erro.fechar");
    fechar.onclick = () => faixa.remove();

    [recarregar, fechar].forEach((b) => {
      b.type = "button";
      b.style.cssText = "padding:5px 12px;background:#fff;color:#5b0f1a;border:0;font-weight:700;cursor:pointer";
      botoes.appendChild(b);
    });

    const dica = document.createElement("div");
    dica.style.cssText = "margin-top:6px;opacity:.8;font-size:12px";
    dica.textContent = textoDoErro("erro.dica");

    faixa.append(lista, botoes, dica);
    raiz.appendChild(faixa);
  }

  const item = document.createElement("div");
  item.style.cssText = "margin-bottom:6px;white-space:pre-wrap";

  const forte = document.createElement("strong");
  forte.textContent = titulo;

  item.append(forte, document.createElement("br"), document.createTextNode(texto));
  document.getElementById("faixa-de-erro-lista").appendChild(item);
}

// Falha ao carregar um <script>/<link> (404, rede) ou erro de execução.
// "true" = fase de captura: só assim os erros de carregamento chegam aqui.
window.addEventListener("error", (evento) => {
  const alvo = evento.target;

  if (alvo && alvo !== window && (alvo.src || alvo.href)) {
    mostrarErroNaTela(
      textoDoErro("erro.carregarArquivo"),
      (alvo.src || alvo.href).split("?")[0]
    );
    return;
  }

  const arquivo = (evento.filename || "").split("/").slice(-2).join("/");
  mostrarErroNaTela(textoDoErro("erro.generico"), `${evento.message} (${arquivo}:${evento.lineno})`);
}, true);

window.addEventListener("unhandledrejection", (evento) => {
  const motivo = evento.reason;

  // Navegadores bloqueiam som sem interação: isso é normal, não é erro do jogo
  if (motivo && (motivo.name === "NotAllowedError" || motivo.name === "AbortError")) return;

  mostrarErroNaTela(textoDoErro("erro.generico"), motivo);
});
//@@ARQUIVO js/inicio/compatibilidade.js
/* js/inicio/compatibilidade.js
   Recursos que alguns navegadores ainda não têm. Sem eles o desenho do
   carro lançava um erro a cada quadro e a tela ficava vazia.
*/

// CanvasRenderingContext2D.roundRect (Safari < 16, Firefox < 112)
if (typeof CanvasRenderingContext2D !== "undefined" &&
    !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, largura, altura, raio = 0) {
    const bruto = Array.isArray(raio) ? raio[0] : (typeof raio === "object" ? raio.x : raio);
    const r = Math.max(0, Math.min(bruto || 0, Math.abs(largura) / 2, Math.abs(altura) / 2));

    this.moveTo(x + r, y);
    this.arcTo(x + largura, y, x + largura, y + altura, r);
    this.arcTo(x + largura, y + altura, x, y + altura, r);
    this.arcTo(x, y + altura, x, y, r);
    this.arcTo(x, y, x + largura, y, r);
    this.closePath();
  };
}
//@@ARQUIVO js/idiomas/nucleo.js
/* js/idiomas/nucleo.js
   NÚCLEO do sistema de idiomas. Não conhece o jogo: só guarda os idiomas
   registrados, o idioma atual e traduz chaves.

   - Os textos de cada idioma ficam em idiomas/textos/<codigo>.js, que se
     registram com registrarIdioma(...). Para um novo idioma (ex.: espanhol) basta
     criar o arquivo e incluí-lo no index.html (veja js/LEIA-ME.md).
   - Português (pt) é o idioma padrão E o reserva: chave que falta em outro
     idioma usa o texto em português; se faltar até lá, aparece a própria chave.
   - A escolha do jogador fica no localStorage.
   - As UNIDADES (km/h ou mph, km ou mi) não pertencem ao idioma: ficam em
     unidades.js, com escolha própria. Os ouvintes registrados aqui (aoMudarIdioma)
     são avisados quando o idioma OU uma unidade muda.
*/

const IDIOMA_PADRAO = "pt";
const CHAVE_DO_IDIOMA = "retroTurboLanguage";

const registroDeIdiomas = {};          // codigo → { codigo, nome, locale, htmlLang, textos (achatado) }
const estadoDoIdioma = {
  atual: IDIOMA_PADRAO,
  ouvintes: [],
  ausentes: new Set(),                 // "codigo:chave" que caíram no reserva (útil para testes)
};

// { menu: { jogar: "JOGAR" } }  →  { "menu.jogar": "JOGAR" }
// Objeto com a chave "other" é um texto com plural ({ one: "...", other: "..." })
function achatarTextos(origem, prefixo = "", destino = {}) {
  Object.keys(origem).forEach((nome) => {
    const valor = origem[nome];
    const chave = prefixo ? `${prefixo}.${nome}` : nome;
    const ehObjeto = valor && typeof valor === "object" && !Array.isArray(valor);

    if (ehObjeto && !("other" in valor)) achatarTextos(valor, chave, destino);
    else destino[chave] = valor;
  });

  return destino;
}

function registrarIdioma(definicao) {
  const { codigo, nome, locale, textos } = definicao;

  if (!codigo || !nome || !textos) throw new Error("Idioma inválido: faltam codigo, nome ou textos");

  registroDeIdiomas[codigo] = {
    codigo,
    nome,                                   // sempre no próprio idioma ("Português", "English")
    locale: locale || codigo,               // usado por Intl (números, datas, plural)
    htmlLang: definicao.htmlLang || locale || codigo,
    textos: achatarTextos(textos),
  };
}

function idiomasDisponiveis() {
  return Object.keys(registroDeIdiomas).map((codigo) => ({
    codigo,
    nome: registroDeIdiomas[codigo].nome,
  }));
}

function idiomaExiste(codigo) {
  return Object.prototype.hasOwnProperty.call(registroDeIdiomas, codigo);
}

function obterIdioma() {
  return estadoDoIdioma.atual;
}

function dadosDoIdioma(codigo) {
  return registroDeIdiomas[codigo || estadoDoIdioma.atual] || registroDeIdiomas[IDIOMA_PADRAO];
}

// Procura a chave no idioma atual e, se faltar, em português
function buscarTexto(chave) {
  const atual = dadosDoIdioma();

  if (atual && chave in atual.textos) return atual.textos[chave];

  const reserva = registroDeIdiomas[IDIOMA_PADRAO];

  if (reserva && chave in reserva.textos) {
    estadoDoIdioma.ausentes.add(`${estadoDoIdioma.atual}:${chave}`);
    return reserva.textos[chave];
  }

  estadoDoIdioma.ausentes.add(`${estadoDoIdioma.atual}:${chave}`);
  return undefined;
}

// "Olá, {nome}" + { nome: "Ana" } → "Olá, Ana"
function preencherParametros(texto, parametros) {
  if (!parametros || texto.indexOf("{") === -1) return texto;

  return texto.replace(/\{(\w+)\}/g, (marca, nome) =>
    nome in parametros ? String(parametros[nome]) : marca);
}

// Texto com plural: escolhe a forma pela regra do idioma (Intl.PluralRules)
function escolherForma(formas, quantidade, locale) {
  let categoria = "other";

  try {
    categoria = new Intl.PluralRules(locale).select(Number(quantidade));
  } catch (erro) {
    categoria = Number(quantidade) === 1 ? "one" : "other";
  }

  return formas[categoria] !== undefined ? formas[categoria] : formas.other;
}

// Traduz uma chave. parametros.n (ou .quantidade) escolhe a forma do plural.
function traduzir(chave, parametros) {
  const valor = buscarTexto(chave);

  if (valor === undefined) return chave;

  if (typeof valor === "object" && !Array.isArray(valor)) {
    const n = parametros && (parametros.n !== undefined ? parametros.n : parametros.quantidade);
    return preencherParametros(escolherForma(valor, n, dadosDoIdioma().locale), parametros);
  }

  if (Array.isArray(valor)) return chave;

  return preencherParametros(valor, parametros);
}

// Listas de textos (ex.: palavras dos outdoors). Faltando, usa a de português.
function traduzirLista(chave) {
  const valor = buscarTexto(chave);

  return Array.isArray(valor) ? valor : [];
}

function existeTraducao(chave, codigo) {
  const dados = registroDeIdiomas[codigo];

  return !!dados && chave in dados.textos;
}

// Quem precisa refazer textos quando o idioma muda se registra aqui
function aoMudarIdioma(ouvinte) {
  estadoDoIdioma.ouvintes.push(ouvinte);
}

function lerIdiomaSalvo() {
  try {
    const salvo = localStorage.getItem(CHAVE_DO_IDIOMA);

    if (salvo && idiomaExiste(salvo)) return salvo;
  } catch (erro) {
    // Armazenamento bloqueado: usa o idioma padrão
  }

  return IDIOMA_PADRAO;
}

function salvarIdioma(codigo) {
  try {
    localStorage.setItem(CHAVE_DO_IDIOMA, codigo);
  } catch (erro) {
    // Navegação privada: a escolha vale só nesta visita
  }
}

// Avisa quem refaz textos na tela. Um ouvinte com defeito não impede os outros de atualizar.
// Também é usado por unidades.js quando o jogador troca uma unidade.
function avisarOuvintes() {
  estadoDoIdioma.ouvintes.slice().forEach((ouvinte) => {
    try {
      ouvinte(estadoDoIdioma.atual);
    } catch (erro) {
      console.error("[idiomas] erro ao atualizar a interface:", erro);
    }
  });
}

// Troca o idioma. Código desconhecido é ignorado (devolve false).
function definirIdioma(codigo, { salvar = true } = {}) {
  if (!idiomaExiste(codigo)) return false;

  const mudou = estadoDoIdioma.atual !== codigo;

  estadoDoIdioma.atual = codigo;
  if (salvar) salvarIdioma(codigo);

  if (mudou) avisarOuvintes();

  return true;
}

// Carrega o idioma salvo (sem regravar nem avisar os ouvintes)
function iniciarIdioma() {
  estadoDoIdioma.atual = lerIdiomaSalvo();
}
//@@ARQUIVO js/idiomas/unidades.js
/* js/idiomas/unidades.js
   UNIDADES de medida mostradas ao jogador: velocidade (km/h ou mph) e distância
   (km ou mi). São escolhas INDEPENDENTES entre si e do idioma.

   - Só a APRESENTAÇÃO muda: física, velocidade interna, distância percorrida e
     pontuação continuam sempre em km/h e quilômetros.
   - Padrão inicial: km/h e km. Cada escolha fica no localStorage, com chave própria.
   - Depende de nucleo.js (usa os mesmos ouvintes de aoMudarIdioma: quem refaz textos
     ao trocar o idioma também refaz ao trocar uma unidade).
   - Para uma unidade nova (ex.: nós), basta acrescentá-la ao catálogo abaixo: o
     seletor da tela nasce sozinho. Os textos de interface ficam em idiomas/textos.
*/

const UNIDADE_DE_VELOCIDADE_PADRAO = "kmh";
const UNIDADE_DE_DISTANCIA_PADRAO = "km";
const CHAVE_DA_UNIDADE_DE_VELOCIDADE = "retroTurboSpeedUnit";
const CHAVE_DA_UNIDADE_DE_DISTANCIA = "retroTurboDistanceUnit";

// Quantas milhas há em um quilômetro (mesmo fator da versão anterior)
const MILHAS_POR_KM = 0.621371;

// Catálogo. A ordem aqui é a ordem dos botões. "fator" converte km/h (ou km) para a unidade.
const UNIDADES_DE_VELOCIDADE = {
  kmh: {
    rotulo: "KM/H",
    fator: 1,
    mostrador: { maximo: 540, passoMenor: 20, passoMaior: 100 },   // graduação do velocímetro analógico
    limites: ["60", "80", "100", "120"],                          // números das placas de velocidade do cenário
  },
  mph: {
    rotulo: "MPH",
    fator: MILHAS_POR_KM,
    mostrador: { maximo: 340, passoMenor: 20, passoMaior: 100 },
    limites: ["35", "50", "65", "75"],
  },
};

const UNIDADES_DE_DISTANCIA = {
  km: { rotulo: "KM", fator: 1 },
  mi: { rotulo: "MI", fator: MILHAS_POR_KM },
};

// tipo → { catalogo, padrao, chave }. É o único lugar que liga cada tipo ao seu catálogo.
const TIPOS_DE_UNIDADE = {
  velocidade: { catalogo: UNIDADES_DE_VELOCIDADE, padrao: UNIDADE_DE_VELOCIDADE_PADRAO, chave: CHAVE_DA_UNIDADE_DE_VELOCIDADE },
  distancia: { catalogo: UNIDADES_DE_DISTANCIA, padrao: UNIDADE_DE_DISTANCIA_PADRAO, chave: CHAVE_DA_UNIDADE_DE_DISTANCIA },
};

const estadoDasUnidades = {
  velocidade: UNIDADE_DE_VELOCIDADE_PADRAO,
  distancia: UNIDADE_DE_DISTANCIA_PADRAO,
};

function tipoDeUnidadeExiste(tipo) {
  return Object.prototype.hasOwnProperty.call(TIPOS_DE_UNIDADE, tipo);
}

function unidadeExiste(tipo, codigo) {
  return tipoDeUnidadeExiste(tipo)
    && typeof codigo === "string"
    && Object.prototype.hasOwnProperty.call(TIPOS_DE_UNIDADE[tipo].catalogo, codigo);
}

// [{ codigo: "kmh", rotulo: "KM/H" }, { codigo: "mph", rotulo: "MPH" }]
function unidadesDisponiveis(tipo) {
  if (!tipoDeUnidadeExiste(tipo)) return [];

  const catalogo = TIPOS_DE_UNIDADE[tipo].catalogo;

  return Object.keys(catalogo).map((codigo) => ({ codigo, rotulo: catalogo[codigo].rotulo }));
}

// Código escolhido ("kmh" | "mph" ou "km" | "mi")
function obterUnidade(tipo) {
  return tipoDeUnidadeExiste(tipo) ? estadoDasUnidades[tipo] : undefined;
}

// Definição completa (rótulo, fator...) da unidade escolhida
function dadosDaUnidade(tipo) {
  return TIPOS_DE_UNIDADE[tipo].catalogo[estadoDasUnidades[tipo]];
}

function lerUnidadeSalva(tipo) {
  try {
    const salvo = localStorage.getItem(TIPOS_DE_UNIDADE[tipo].chave);

    if (unidadeExiste(tipo, salvo)) return salvo;
  } catch (erro) {
    // Armazenamento bloqueado: usa a unidade padrão
  }

  return TIPOS_DE_UNIDADE[tipo].padrao;
}

function salvarUnidade(tipo, codigo) {
  try {
    localStorage.setItem(TIPOS_DE_UNIDADE[tipo].chave, codigo);
  } catch (erro) {
    // Navegação privada: a escolha vale só nesta visita
  }
}

// Troca uma unidade e avisa a interface. Tipo ou código desconhecido é ignorado (devolve false).
function definirUnidade(tipo, codigo, { salvar = true } = {}) {
  if (!unidadeExiste(tipo, codigo)) return false;

  const mudou = estadoDasUnidades[tipo] !== codigo;

  estadoDasUnidades[tipo] = codigo;
  if (salvar) salvarUnidade(tipo, codigo);

  if (mudou) avisarOuvintes();

  return true;
}

// Carrega as unidades salvas (sem regravar nem avisar os ouvintes)
function iniciarUnidades() {
  Object.keys(TIPOS_DE_UNIDADE).forEach((tipo) => {
    estadoDasUnidades[tipo] = lerUnidadeSalva(tipo);
  });
}
//@@ARQUIVO js/idiomas/formatacao.js
/* js/idiomas/formatacao.js
   Números, ordinais e datas conforme o IDIOMA atual, e conversão de velocidade e
   distância conforme as UNIDADES escolhidas (unidades.js; independentes do idioma).
   Depende de nucleo.js e unidades.js. Nada aqui altera valores do jogo: só a
   APRESENTAÇÃO (a física e a pontuação seguem em km/h e quilômetros).
*/

function localeAtual() {
  return dadosDoIdioma().locale;
}

// 0.06 → "0,06" (pt) ou "0.06" (en)
function formatarDecimal(valor, casas) {
  try {
    return new Intl.NumberFormat(localeAtual(), {
      minimumFractionDigits: casas,
      maximumFractionDigits: casas,
    }).format(valor);
  } catch (erro) {
    return Number(valor).toFixed(casas);
  }
}

// 1 → "1º" (pt) ou "1st" (en). O modelo de cada idioma fica em formato.ordinal.
function formatarOrdinal(n) {
  const modelo = buscarTexto("formato.ordinal");

  if (typeof modelo === "string") return preencherParametros(modelo, { n });
  if (!modelo) return String(n);

  let categoria = "other";

  try {
    categoria = new Intl.PluralRules(localeAtual(), { type: "ordinal" }).select(n);
  } catch (erro) {
    categoria = "other";
  }

  return preencherParametros(modelo[categoria] !== undefined ? modelo[categoria] : modelo.other, { n });
}

// Data guardada em ISO ("2026-11-10T...") → data curta do idioma
function formatarData(iso) {
  if (!iso) return "";

  const data = new Date(iso);

  if (Number.isNaN(data.getTime())) return "";

  try {
    return data.toLocaleDateString(localeAtual());
  } catch (erro) {
    return data.toLocaleDateString();
  }
}

// ----- Unidades -----
// O idioma só decide o separador decimal (vírgula ou ponto). A unidade em que a
// velocidade e a distância aparecem vem da escolha do jogador (unidades.js).

// Fator km/h → unidade escolhida (1 em km/h)
function fatorDaVelocidade() {
  return dadosDaUnidade("velocidade").fator;
}

// Velocidade em km/h → número inteiro na unidade escolhida
function converterVelocidade(kmh) {
  return Math.floor(kmh * fatorDaVelocidade());
}

function rotuloDaVelocidade() {
  return dadosDaUnidade("velocidade").rotulo;
}

function mostradorDeVelocidade() {
  return dadosDaUnidade("velocidade").mostrador;
}

// Números das placas de velocidade do cenário, na unidade escolhida
function limitesDeVelocidade() {
  return dadosDaUnidade("velocidade").limites;
}

// Distância em km → "0,06" / "0.04" na unidade escolhida
function formatarDistancia(km) {
  return formatarDecimal(km * dadosDaUnidade("distancia").fator, 2);
}

function rotuloDaDistancia() {
  return dadosDaUnidade("distancia").rotulo;
}

// Velocímetro do HUD em HTML: "120 <small>KM/H</small>"
function htmlDaVelocidade(kmh) {
  return `${converterVelocidade(kmh)} <small>${rotuloDaVelocidade()}</small>`;
}
//@@ARQUIVO js/idiomas/textos/pt.js
/* js/idiomas/textos/pt.js
   Português do Brasil — idioma PADRÃO e idioma reserva: toda chave nova deve
   nascer aqui. Os outros idiomas têm as mesmas chaves (os testes conferem).
   Unidades (km/h, mph, km, mi) NÃO ficam aqui: veja idiomas/unidades.js.

   Marcas como {n} ou {nome} são preenchidas pelo jogo. Um texto que depende de
   quantidade usa { one: "...", other: "..." }.
*/

registrarIdioma({
  codigo: "pt",
  nome: "Português",
  locale: "pt-BR",
  htmlLang: "pt-BR",

  textos: {
    comum: {
      voltar: "VOLTAR",
    },

    carregamento: {
      aviso: "CARREGANDO...",
      falha: "Falha ao carregar — veja o aviso no topo",
    },

    hub: {
      titulo: "ESCOLHA SEU JOGO",
      corrida: "CORRIDA",
      corridaDescricao: "Desvie, acelere e bata recordes.",
      jogarCorrida: "JOGAR CORRIDA",
      tiro: "TIRO",
      tiroDescricao: "Sobreviva a ondas de invasores em um labirinto 3D.",
      tiroTipo: "PRIMEIRA PESSOA",
      jogarTiro: "JOGAR TIRO",
      defesa: "DEFESA",
      defesaTipo: "ESTRATÉGIA",
      defesaDescricao: "Posicione torres e impeça os robôs de chegarem à base.",
      jogarDefesa: "JOGAR DEFESA",
      investidor: "INVESTIDOR",
      investidorTipo: "IDLE · ECONOMIA",
      investidorDescricao: "Invista, diversifique e aposente-se milionário.",
      jogarInvestidor: "JOGAR INVESTIDOR",
      labirinto: "LABIRINTO",
      labirintoTipo: "TERROR · SOBREVIVÊNCIA",
      labirintoDescricao: "Ache as chaves no escuro e fuja da criatura.",
      jogarLabirinto: "JOGAR LABIRINTO",
      rua: "CORRE-CORRE",
      ruaTipo: "ARCADE · CORRIDA INFINITA",
      ruaDescricao: "Corra pela cidade, desvie dos obstáculos e junte moedas.",
      jogarRua: "JOGAR CORRE-CORRE",
      voltar: "JOGOS",
      marca: "RETRO ARCADE",
      voltarRotulo: "Voltar à escolha de jogos",
    },

    investidor: {
      rotulo: "Jogo Investidor Idle",
    },

    atualizacao: {
      titulo: "Nova atualização!",
      texto: "A versão {versao} do jogo já está disponível. Seu progresso fica guardado: nada será apagado.",
      botao: "Atualizar agora",
      depois: "Depois",
    },

    rua: {
      rotulo: "Jogo Corre-Corre",
      pausaRotulo: "Pausar o Corre-Corre",
      titulo: "CORRA SEM PARAR",
      subtitulo: "Corra pela rua em 3 pistas, desvie de lixeiras, pedestres, postes, carros e caminhões e junte moedas. Pegue habilidades na estrada: escudo, ímã de moedas, super pulo e moedas em dobro. Bateu uma vez? O robô do mal chega perto. Bateu de novo, ele te pega. Cada 450 m é uma fase nova, com outro cenário e outro desafio: pôr do sol, noite, chuva e neve.",
      comecar: "CORRER!",
      bateu: "VOCÊ BATEU!",
      bateuLixeira: "Você trombou numa lixeira.",
      bateuPedestre: "Você esbarrou num pedestre.",
      bateuPoste: "Você bateu num poste.",
      bateuCarro: "Você foi atingido por um carro.",
      bateuCaminhao: "Você foi atingido por um caminhão.",
      bateuBarreira: "Você bateu a cabeça numa barreira baixa.",
      bateuBuraco: "Você caiu num buraco da rua.",
      bateuMoto: "Você foi atropelado por uma moto.",
      bateuRobo: "O robô do mal te alcançou.",
      faseNumero: "FASE {n}",
      fase1: "Centro da cidade",
      fase2: "Pôr do sol",
      fase3: "Noite",
      fase4: "Chuva",
      fase5: "Neve",
      controlesToque: "Deslize o dedo para os lados para trocar de pista, para cima para pular (ou toque na tela) e para baixo para deslizar por baixo de barreiras (no ar, para cair rápido).",
      controlesPc: "Setas ou A e D trocam de pista; seta para cima, W ou espaço pulam; seta para baixo ou S desliza por baixo das barreiras; P pausa.",
      resultado: "{p} pontos: {m} m e {c} moedas.",
      recorde: "Recorde: {n} pontos.",
      novoRecorde: "NOVO RECORDE: {n} pontos!",
    },
    labirinto: {
      rotulo: "Jogo de terror em labirinto",
      titulo: "LABIRINTO SOMBRIO",
      subtitulo: "Corredores largos e estreitos, pouca luz e algo que ouve cada passo. Ache as chaves e abra a porta de saída.",
      controlesPc: "WASD anda · mouse ou setas giram · SHIFT corre · F liga e desliga a lanterna · ESPAÇO esconde em armário ou cama · G joga uma isca de barulho · V pula objetos baixos · ESC pausa",
      controlesToque: "Analógico no canto esquerdo: anda · arraste o resto da tela para olhar · botões: lanterna e correr",
      comecar: "ENTRAR",
      proximo: "PRÓXIMO NÍVEL",
      tentar: "TENTAR DE NOVO",
      escapou: "VOCÊ ESCAPOU!",
      pego: "ELE TE PEGOU",
      resultadoVitoria: "Nível {n} vencido em {t}.",
      resultadoDerrota: "Você caiu no nível {n}. Melhor nível vencido: {r}.",
      lanterna: "PILHA",
      folego: "FÔLEGO",
      achouChave: "Chave {n} de {t}",
      achouPilha: "Pilha nova na lanterna",
      todasChaves: "Todas as chaves! Ache a porta de saída.",
      portaTrancada: "A porta está trancada. Faltam {n} chave(s).",
      lanternaApagou: "A pilha acabou. Procure outra no escuro...",
      semPilha: "Sem pilha.",
      semFolego: "Sem fôlego!",
      ouviu: "Ele te ouviu... CORRA!",
      dicaInicio: "Ache {n} chaves. Cuidado com o barulho.",
      dicaNivel: "Nível mais difícil. Ache {n} chaves.",
      lanternaBtn: "LANTERNA",
      correrBtn: "CORRER",
      dicaEsconder: "Aperte ESPAÇO para se esconder.",
      dicaEsconderToque: "Toque em ESCONDER para se esconder.",
      escondeu: "Quieto... ele pode passar direto.",
      perdeuRastro: "Ele perdeu o seu rastro.",
      descoberto: "Ele sabe onde você está! SAIA!",
      esconderBtn: "ESCONDER",
      sairBtn: "SAIR AGORA",
      semIscas: "Sem iscas.",
      iscaAtraiu: "Ele foi ver o barulho!",
      pularBtn: "PULAR",
      iscaBtn: "ISCA",
      iscas: "ISCAS: {n}",
    },

    tiro: {
      rotulo: "Jogo de tiro em primeira pessoa",
      titulo: "MISSÃO: SOBREVIVER",
      pausado: "PAUSADO",
      eliminado: "ELIMINADO",
      subtitulo: "Enfrente os capangas e os soldados. Cada onda é mais difícil.",
      controlesPc: "WASD anda · mouse ou setas giram · clique ou ESPAÇO atira · R recarrega · PgUp/PgDn olha para cima/baixo · 1-4 ou F troca de arma · H usa um kit da mochila · ESC pausa",
      controlesToque: "Analógico no canto esquerdo: anda · resto da tela: arraste para olhar · botões: fogo, recarga, arma e kit",
      kitBtn: "KIT",
      guardado: "NA MOCHILA: {item}",
      mochilaRotulo: "Abrir a mochila",
      mochilaTitulo: "MOCHILA",
      itemKit: "KIT DE VIDA",
      itemGranada: "GRANADA",
      itemBomba: "BOMBA",
      itemFaca: "FACA",
      itemAtordoante: "ATORDOANTE",
      armaPistola: "PISTOLA",
      armaEscopeta: "ESCOPETA",
      armaSubmetralhadora: "SUBMETRALHADORA",
      armaPlasma: "CANHÃO DE PLASMA",
      armaNova: "ARMA NOVA: {nome}",
      armaBtn: "ARMA",
      comecar: "COMEÇAR MISSÃO",
      retomar: "RETOMAR",
      nova: "NOVA PARTIDA",
      sair: "VOLTAR AOS JOGOS",
      fogo: "FOGO",
      recarga: "RECARGA",
      pausaRotulo: "Pausar o jogo de tiro",
      vida: "VIDA",
      municao: "MUNIÇÃO",
      onda: "ONDA {n}",
      placar: "PLACAR",
      recarregando: "RECARREGANDO",
      vazio: "SEM MUNIÇÃO",
      resultado: "Você chegou à onda {onda} com {pontos} pontos.",
      recorde: "Recorde: {n}",
    },

    defesa: {
      rotulo: "Jogo de defesa de torres",
      titulo: "DEFESA DA BASE",
      subtitulo: "Robôs invadem pelo caminho. Construa torres para detê-los antes que cheguem à base!",
      controlesToque: "Toque numa torre da loja e depois num terreno livre para construir. Toque numa torre construída para melhorar ou vender.",
      controlesTeclado: "Clique num terreno livre para construir. Teclas 1 a 5 escolhem a torre, ESPAÇO inicia a onda, U melhora, DEL vende, F muda a velocidade, G foco em grandes, P pausa.",
      comecar: "COMEÇAR DEFESA",
      retomar: "SEGUIR JOGANDO",
      nova: "RECOMEÇAR",
      sair: "SAIR DA DEFESA",
      pausado: "JOGO PARADO",
      fim: "BASE DESTRUÍDA",
      resultado: "Você resistiu até a onda {onda} e destruiu {abates} robôs.",
      recorde: "Melhor onda: {n}",
      novoRecorde: "NOVO RECORDE!",
      energia: "ENERGIA",
      sucata: "SUCATA",
      onda: "ONDA",
      iniciarOnda: "INICIAR ONDA {n}",
      auto: "AUTOMÁTICO ({n})",
      dicaAuto: "Arraste o botão da onda para cima para ligar o modo automático (ondas sem parar); toque nele para desligar.",
      ledAuto: "AUTOMÁTICO",
      faseCampo: "CAMPO",
      faseDeserto: "DESERTO",
      faseNeve: "NEVE",
      faseVulcao: "VULCÃO",
      faseFabrica: "FÁBRICA",
      fasePantano: "PÂNTANO",
      faseCidade: "CIDADE",
      faseEspaco: "ESPAÇO",
      objetivo: "Objetivo: sobreviver a {n} ondas.",
      venceu: "BASE SALVA!",
      resultadoVenceu: "Você defendeu a base por {n} ondas e destruiu {abates} robôs.",
      proxima: "PRÓXIMA FASE",
      faseLiberada: "Nova fase liberada!",
      foco: "FOCO EM GRANDES ({custo})",
      focoLigado: "FOCO EM GRANDES: LIGADO",
      focoDesligado: "FOCO EM GRANDES: DESLIGADO",
      emAndamento: "ONDA EM CURSO",
      ondaVencida: "Onda {n} vencida! +{bonus} de sucata",
      velocidadeRotulo: "Velocidade do jogo",
      pausaRotulo: "Pausar a defesa",
      torreAtiradora: "ATIRADORA",
      torreMetralhadora: "METRALHADORA",
      torreCanhao: "CANHÃO",
      torreGelo: "CONGELANTE",
      torreSniper: "FRANCO-ATIRADOR",
      torreLaser: "LASER",
      torreTesla: "TESLA",
      torreChama: "LANÇA-CHAMAS",
      torreApoio: "APOIO",
      torreDestruida: "Torre destruída!",
      torreAtacada: "Uma torre está sendo atacada!",
      statsIntegridade: "INTEGRIDADE {v}/{m}",
      chefeAviso: "Chefe: {nome}!",
      chefe: { colosso: "COLOSSO", invocador: "INVOCADOR", gelido: "GÉLIDO", titan: "TITÃ", mestre: "MESTRE" },
      statsTiro: "DANO {dano} · ALCANCE {alc} · {cad} TIROS/s",
      statsContinuo: "DANO {dano}/s · ALCANCE {alc}",
      statsApoio: "REFORÇO +{dano}% DANO · +{cad}% VELOCIDADE · ALCANCE {alc}",
      ramoBtn: "RAMO {letra}: {nome} ({custo})",
      escolhaRamo: "Escolha um ramo (A ou B)!",
      hab: {
        atiradora: "Crítico|20% de chance de dano dobrado",
        metralhadora: "Rajada|Todo 8º tiro causa dano triplo",
        canhao: "Impacto|A explosão desacelera os robôs",
        gelo: "Geada|Todo 5º tiro congela quase por completo",
        sniper: "Caçador de grandes|+50% de dano em tanques e chefes",
        laser: "Aquecimento|O feixe esquenta mais rápido no mesmo alvo",
        tesla: "Cadeia longa|O raio salta para mais robôs",
        chama: "Brasa viva|O fogo queima mais forte e por mais tempo",
        apoio: "Sinal forte|Aura maior e reforço de dano maior",
      },
      ramo: {
        atiradora: { a: "Rajada veloz|Atira bem mais rápido", b: "Ricochete|Tiro mais forte que salta para outro robô" },
        metralhadora: { a: "Gatling|Cadência altíssima e rajada a cada 5 tiros", b: "Incendiária|Balas que põem o robô em chamas" },
        canhao: { a: "Cluster|Explosão bem maior, dano um pouco menor", b: "Artilharia|Dano enorme, mais lento e com mais alcance" },
        gelo: { a: "Nevasca|O tiro congela uma área", b: "Quebra-gelo|Dano muito maior em robôs já lentos" },
        sniper: { a: "Caçador|Mais dano, mais alcance e golpe brutal em grandes", b: "Execução|Abate na hora robôs com pouca vida" },
        laser: { a: "Feixe duplo|Queima dois robôs ao mesmo tempo", b: "Foco térmico|Esquenta muito mais e chega a dano enorme" },
        tesla: { a: "Tempestade|Cadeia de 7 saltos sem perder força", b: "Sobrecarga|Dano dobrado e atordoa quem leva o raio" },
        chama: { a: "Inferno|Mais alcance, mais dano e fogo fortíssimo", b: "Veneno|Chama verde que envenena e deixa o robô frágil" },
        apoio: { a: "Minador|Planta minas no caminho (só robôs terrestres)", b: "Intendente|Reforço máximo e +2 de sucata por abate na aura" },
      },
      nivel: "Nível {n}",
      melhorar: "MELHORAR ({custo})",
      vender: "VENDER ({valor})",
      nivelMax: "NO MÁXIMO",
      semSucata: "Sucata insuficiente!",
    },

    menu: {
      subtitulo: "Prepare-se para acelerar!",
      jogar: "JOGAR",
      recordes: "RECORDES",
      opcoes: "OPÇÕES",
      versao: "versão {versao}",
    },

    carros: {
      titulo: "ESCOLHA SEU CARRO",
      botao: "CARRO: {nome}",
      escolher: "ESCOLHER",
      anterior: "Carro anterior",
      proximo: "Próximo carro",
      lista: "Carros disponíveis",
      rubro: "RUBRO",
      cobalto: "COBALTO",
      solar: "SOLAR",
      viper: "VÍBORA",
      fantasma: "FANTASMA",
      noturno: "NOTURNO",
      novo: "CARRO DESBLOQUEADO",
      resumo: "Carro desbloqueado: {nome}",
      bloqueado: "BLOQUEADO",
      meta: "Faça {pontos} pontos em uma partida para ganhar",
      antes: "Desbloqueie antes: {nome}",
    },

    missoes: {
      botao: "MISSÕES: {feitas}/{total}",
      titulo: "MISSÕES DO DIA",
      lista: "Missões de hoje",
      pontos: "Faça {n} pontos em uma partida",
      nivel: "Chegue ao nível {n} em uma partida",
      combo: "Alcance o combo x{n} em uma partida",
      desvios: "Desvie de {n} obstáculos hoje",
      powerups: "Colete {n} power-ups hoje",
      quase: "Faça {n} quase-colisões hoje",
      tempo: "Dirija por {n} min hoje",
      partidas: "Jogue {n} partidas hoje",
      concluida: "CONCLUÍDA",
      estrelas: "Estrelas: {n}",
      sequencia: "Dias seguidos: {n}",
      renova: "Novas missões todo dia, à meia-noite",
      aviso: "MISSÃO CUMPRIDA",
      todas: "TODAS AS MISSÕES DE HOJE!",
      resumo: "Missões cumpridas: {n}",
    },

    oficina: {
      botao: "OFICINA: {n} MOEDAS",
      titulo: "OFICINA",
      carro: "Carro: {nome}",
      moedas: "Moedas: {n}",
      lista: "Melhorias do carro",
      desempenho: "DESEMPENHO",
      aparencia: "APARÊNCIA",
      motor: "MOTOR",
      motorAjuda: "O turbo gasta menos e recarrega mais rápido; o motor soa mais cheio",
      pneus: "PNEUS",
      pneusAjuda: "O carro responde mais rápido nas laterais e derrapa menos no óleo",
      velocidadeAjuda: "Acelera mais depressa, chega mais longe e rende mais moedas",
      nivel: "Nível {n}/{max}",
      melhorar: "MELHORAR: {preco}",
      maximo: "NÍVEL MÁXIMO",
      semMoedas: "Moedas insuficientes",
      comprar: "COMPRAR: {preco}",
      usar: "USAR",
      emUso: "EM USO",
      anterior: "Opção anterior",
      proxima: "Próxima opção",
      melhorado: "{nome} no nível {n}!",
      comprado: "Comprado: {nome}",
      resumo: "Moedas ganhas: {n}",
      cat: {
        pintura: "PINTURA",
        roda: "RODAS",
        neon: "NEON",
      },
      pintura: {
        original: "ORIGINAL",
        gelo: "GELO",
        lima: "LIMA",
        laranja: "LARANJA",
        rosa: "ROSA",
        perola: "PÉROLA",
        grafite: "GRAFITE",
      },
      roda: {
        padrao: "PADRÃO",
        branca: "FAIXA BRANCA",
        vermelha: "FAIXA VERMELHA",
        ciano: "FAIXA CIANO",
        dourada: "FAIXA DOURADA",
      },
      neon: {
        nenhum: "SEM NEON",
        ciano: "NEON CIANO",
        rosa: "NEON ROSA",
        verde: "NEON VERDE",
        roxo: "NEON ROXO",
        dourado: "NEON DOURADO",
      },
    },

    idioma: {
      rotulo: "IDIOMA",
    },

    // Palavras que aparecem em mais de um lugar
    termos: {
      turbo: "TURBO",
      turboVazio: "VAZIO",
    },

    hud: {
      pontos: "PONTOS",
      velocidade: "VELOCIDADE",
      distancia: "DISTÂNCIA",
      nivel: "NÍVEL {n}",
      pistaLarga: "PISTA MAIS LARGA: {n} FAIXAS!",
      combo: "COMBO",
      comboMaximo: "MÁXIMO",
      sequencia: "SEQUÊNCIA x{n}",
    },

    acessibilidade: {
      pausar: "Pausar jogo",
      telaCheia: "Tela cheia",
      sairDaTelaCheia: "Sair da tela cheia",
      turbo: "Ativar turbo",
      virarEsquerda: "Virar à esquerda",
      virarDireita: "Virar à direita",
      idioma: "Idioma",
      unidadeVelocidade: "Unidade de velocidade",
      unidadeDistancia: "Unidade de distância",
    },

    pausa: {
      titulo: "JOGO PAUSADO",
      continuar: "CONTINUAR",
      sair: "SAIR",
    },

    opcoes: {
      somLigado: "SOM: LIGADO",
      somDesligado: "SOM: DESLIGADO",
      particulasLigadas: "PARTÍCULAS: LIGADAS",
      particulasDesligadas: "PARTÍCULAS: DESLIGADAS",
      efeitosCompleto: "EFEITOS: COMPLETOS",
      efeitosReduzido: "EFEITOS: REDUZIDOS",
      efeitosDesligado: "EFEITOS: DESLIGADOS",
      telaCheiaLigada: "TELA CHEIA: LIGADA",
      telaCheiaDesligada: "TELA CHEIA: DESLIGADA",
      controleTela: "CONTROLE: TELA TODA",
      controleLado: "CONTROLE: UM LADO",
      controleBotoes: "CONTROLE: BOTÕES",
      ladoEsquerdo: "LADO: ESQUERDO",
      ladoDireito: "LADO: DIREITO",
    },

    fimDeJogo: {
      titulo: "FIM DE JOGO",
      pontuacao: "Pontuação:",
      jogarNovamente: "JOGAR NOVAMENTE",
      menuPrincipal: "MENU PRINCIPAL",
    },

    recordes: {
      vazio: "Nenhum recorde ainda. Complete uma corrida!",
    },

    girar: {
      titulo: "GIRE O APARELHO",
      texto: "O Retro Turbo Racer é jogado com o celular na horizontal.",
    },

    powerup: {
      nitro: "NITRO +{energia}",
      escudo: "ESCUDO!",
      lentidao: "CÂMERA LENTA",
      dobro: "PONTOS x2",
    },

    quase: {
      nivel: {
        RENTE: "RENTE",
        PERTO: "PERTO",
        QUASE: "QUASE",
      },
      aviso: "{nome}!",
    },

    combo: {
      subiu: "COMBO x{n}!",
      perdido: "COMBO PERDIDO",
      caiu: "COMBO CAIU p/ x{n}",
    },

    // Linhas do resumo na tela de fim de jogo
    recompensas: {
      turbo: {
        botao: "ANÚNCIO: +30 DE TURBO",
        garantido: "+30 de turbo garantido na próxima corrida!",
      },
      continuar: {
        botao: "ANÚNCIO: CONTINUAR COM PROTEÇÃO",
      },
      anuncio: {
        titulo: "ANÚNCIO SIMULADO",
        contagem: "Recompensa em {s} s",
        fechar: "FECHAR ANÚNCIO",
      },
      aviso: {
        cancelado: "Anúncio não concluído: nenhuma recompensa foi dada. Você pode jogar normalmente.",
        indisponivel: "Anúncio indisponível agora. Você pode jogar normalmente.",
      },
    },

    resumo: {
      combo: "Maior combo: x{melhor} · Desvios: {desvios} (+{pontos} pts)",
      powerups: "Power-ups coletados: {coletados}{salvou}",
      escudoSalvou: " · Escudo salvou {n}x",
      quase: "Quase-colisões: {total} (+{pontos} pts) · Melhor sequência: x{sequencia}",
    },

    // Textos desenhados no mundo do jogo (placas, outdoors, caminhão)
    cenario: {
      cargaLarga: "CARGA LARGA",
      outdoors: ["TURBO", "NITRO", "RETRO", "FUEL"],
      portico: ["TURBO", "RETRO"],
    },

    // Faixa de erro (também existe uma cópia de emergência em inicio/diagnostico.js)
    erro: {
      carregarArquivo: "Não foi possível carregar um arquivo do jogo",
      generico: "Erro no jogo",
      preparar: "Não foi possível preparar o jogo",
      iniciarPartida: "Não foi possível iniciar a partida",
      recarregar: "Recarregar",
      fechar: "Fechar",
      dica: "Se o erro persistir, recarregue ignorando o cache (Ctrl+F5) e confira se todos os arquivos da pasta foram copiados.",
    },

    formato: {
      ordinal: "{n}º",
    },
  },
});
//@@ARQUIVO js/idiomas/textos/en.js
/* js/idiomas/textos/en.js
   English. Same keys as pt.js (the tests check it). A missing key falls back
   to Portuguese, so a half-finished translation never breaks the game.

   Units (km/h, mph, km, mi) are NOT part of a language: the player picks them
   separately (see idiomas/unidades.js), so English can use km/h and Portuguese mph.
*/

registrarIdioma({
  codigo: "en",
  nome: "English",
  locale: "en-US",
  htmlLang: "en",

  textos: {
    comum: {
      voltar: "BACK",
    },

    carregamento: {
      aviso: "LOADING...",
      falha: "Failed to load — see the notice at the top",
    },

    hub: {
      titulo: "CHOOSE YOUR GAME",
      corrida: "RACING",
      corridaDescricao: "Dodge, speed up and beat records.",
      jogarCorrida: "PLAY RACING",
      tiro: "SHOOTER",
      tiroDescricao: "Survive waves of invaders in a 3D maze.",
      tiroTipo: "FIRST PERSON",
      jogarTiro: "PLAY SHOOTER",
      defesa: "DEFENSE",
      defesaTipo: "STRATEGY",
      defesaDescricao: "Place towers and stop the robots from reaching the base.",
      jogarDefesa: "PLAY DEFENSE",
      investidor: "INVESTOR",
      investidorTipo: "IDLE · ECONOMY",
      investidorDescricao: "Invest, diversify and retire a millionaire. The game is in Portuguese.",
      jogarInvestidor: "PLAY INVESTOR",
      labirinto: "MAZE",
      labirintoTipo: "HORROR - SURVIVAL",
      labirintoDescricao: "Find the keys in the dark and run from the creature.",
      jogarLabirinto: "PLAY MAZE",
      rua: "RUN RUN",
      ruaTipo: "ARCADE - ENDLESS RUNNER",
      ruaDescricao: "Run through the city, dodge obstacles and grab coins.",
      jogarRua: "PLAY RUN RUN",
      voltar: "GAMES",
      marca: "RETRO ARCADE",
      voltarRotulo: "Back to game selection",
    },

    investidor: {
      rotulo: "Investor Idle game",
    },

    atualizacao: {
      titulo: "New update!",
      texto: "Version {versao} of the game is available. Your progress is kept safe: nothing will be erased.",
      botao: "Update now",
      depois: "Later",
    },

    rua: {
      rotulo: "Run Run game",
      pausaRotulo: "Pause Run Run",
      titulo: "RUN NON-STOP",
      subtitulo: "Run down a 3-lane street, dodge trash cans, pedestrians, poles, cars and trucks, and grab coins. Pick up power-ups on the road: shield, coin magnet, super jump and double coins. Hit once? The evil robot gets close. Hit again and he grabs you. Every 450 m is a new stage with new scenery and a new challenge: sunset, night, rain and snow.",
      comecar: "RUN!",
      bateu: "YOU CRASHED!",
      bateuLixeira: "You tripped over a trash can.",
      bateuPedestre: "You bumped into a pedestrian.",
      bateuPoste: "You hit a pole.",
      bateuCarro: "You were hit by a car.",
      bateuCaminhao: "You were hit by a truck.",
      bateuBarreira: "You hit your head on a low barrier.",
      bateuBuraco: "You fell into a pothole.",
      bateuMoto: "You were run over by a motorcycle.",
      bateuRobo: "The evil robot caught you.",
      faseNumero: "STAGE {n}",
      fase1: "Downtown",
      fase2: "Sunset",
      fase3: "Night",
      fase4: "Rain",
      fase5: "Snow",
      controlesToque: "Swipe sideways to change lanes, up to jump (or tap the screen) and down to slide under barriers (in the air, to drop fast).",
      controlesPc: "Arrows or A and D change lanes; up arrow, W or space jump; down arrow or S slides under barriers; P pauses.",
      resultado: "{p} points: {m} m and {c} coins.",
      recorde: "Best: {n} points.",
      novoRecorde: "NEW BEST: {n} points!",
    },
    labirinto: {
      rotulo: "Horror maze game",
      titulo: "DARK MAZE",
      subtitulo: "Wide and narrow corridors, little light and something that hears every step. Find the keys and open the exit door.",
      controlesPc: "WASD moves - mouse or arrows look - SHIFT runs - F toggles the flashlight - SPACE hides in a wardrobe or bed - G throws a noise decoy - V jumps over low objects - ESC pauses",
      controlesToque: "Stick on the left: move - drag the rest of the screen to look - buttons: flashlight and run",
      comecar: "ENTER",
      proximo: "NEXT LEVEL",
      tentar: "TRY AGAIN",
      escapou: "YOU ESCAPED!",
      pego: "IT GOT YOU",
      resultadoVitoria: "Level {n} cleared in {t}.",
      resultadoDerrota: "You fell on level {n}. Best level cleared: {r}.",
      lanterna: "BATTERY",
      folego: "STAMINA",
      achouChave: "Key {n} of {t}",
      achouPilha: "Fresh battery in the flashlight",
      todasChaves: "All keys! Find the exit door.",
      portaTrancada: "The door is locked. {n} key(s) missing.",
      lanternaApagou: "The battery died. Look for another one in the dark...",
      semPilha: "No battery.",
      semFolego: "Out of breath!",
      ouviu: "It heard you... RUN!",
      dicaInicio: "Find {n} keys. Mind the noise.",
      dicaNivel: "Harder level. Find {n} keys.",
      lanternaBtn: "LIGHT",
      correrBtn: "RUN",
      dicaEsconder: "Press SPACE to hide.",
      dicaEsconderToque: "Tap HIDE to hide.",
      escondeu: "Stay quiet... it may walk right past.",
      perdeuRastro: "It lost your trail.",
      descoberto: "It knows where you are! GET OUT!",
      esconderBtn: "HIDE",
      sairBtn: "COME OUT",
      semIscas: "No decoys left.",
      iscaAtraiu: "It went to check the noise!",
      pularBtn: "JUMP",
      iscaBtn: "DECOY",
      iscas: "DECOYS: {n}",
    },

    tiro: {
      rotulo: "First-person shooter game",
      titulo: "MISSION: SURVIVE",
      pausado: "PAUSED",
      eliminado: "ELIMINATED",
      subtitulo: "Take down the thugs and soldiers. Every wave is harder.",
      controlesPc: "WASD moves · mouse or arrow keys turn · click or SPACE fires · R reloads · PgUp/PgDn looks up/down · 1-4 or F swaps weapon · H uses a backpack medkit · ESC pauses",
      controlesToque: "Stick on the left: move · rest of the screen: drag to look · buttons: fire, reload, weapon and medkit",
      kitBtn: "MEDKIT",
      guardado: "IN BACKPACK: {item}",
      mochilaRotulo: "Open the backpack",
      mochilaTitulo: "BACKPACK",
      itemKit: "HEALTH KIT",
      itemGranada: "GRENADE",
      itemBomba: "BOMB",
      itemFaca: "KNIFE",
      itemAtordoante: "STUN GRENADE",
      armaPistola: "PISTOL",
      armaEscopeta: "SHOTGUN",
      armaSubmetralhadora: "SMG",
      armaPlasma: "PLASMA CANNON",
      armaNova: "NEW WEAPON: {nome}",
      armaBtn: "WEAPON",
      comecar: "START MISSION",
      retomar: "RESUME",
      nova: "NEW GAME",
      sair: "BACK TO GAMES",
      fogo: "FIRE",
      recarga: "RELOAD",
      pausaRotulo: "Pause the shooter game",
      vida: "HEALTH",
      municao: "AMMO",
      onda: "WAVE {n}",
      placar: "SCORE",
      recarregando: "RELOADING",
      vazio: "OUT OF AMMO",
      resultado: "You reached wave {onda} with {pontos} points.",
      recorde: "Best: {n}",
    },

    defesa: {
      rotulo: "Tower defense game",
      titulo: "BASE DEFENSE",
      subtitulo: "Robots invade along the path. Build towers to stop them before they reach the base!",
      controlesToque: "Tap a tower in the shop, then tap an empty lot to build. Tap a built tower to upgrade or sell it.",
      controlesTeclado: "Click an empty lot to build. Keys 1 to 5 pick the tower, SPACE starts the wave, U upgrades, DEL sells, F changes speed, P pauses.",
      comecar: "START DEFENSE",
      retomar: "RESUME",
      nova: "RESTART",
      sair: "LEAVE DEFENSE",
      pausado: "GAME PAUSED",
      fim: "BASE DESTROYED",
      resultado: "You held out until wave {onda} and destroyed {abates} robots.",
      recorde: "Best wave: {n}",
      novoRecorde: "NEW RECORD!",
      energia: "ENERGY",
      sucata: "SCRAP",
      onda: "WAVE",
      iniciarOnda: "START WAVE {n}",
      auto: "AUTO ({n})",
      dicaAuto: "Drag the wave button upward to turn on auto mode (non-stop waves); tap it to turn it off.",
      ledAuto: "AUTO",
      faseCampo: "FIELD",
      faseDeserto: "DESERT",
      faseNeve: "SNOW",
      faseVulcao: "VOLCANO",
      faseFabrica: "FACTORY",
      fasePantano: "SWAMP",
      faseCidade: "CITY",
      faseEspaco: "SPACE",
      objetivo: "Goal: survive {n} waves.",
      venceu: "BASE SAVED!",
      resultadoVenceu: "You defended the base for {n} waves and destroyed {abates} robots.",
      proxima: "NEXT LEVEL",
      faseLiberada: "New level unlocked!",
      foco: "BIG TARGETS ({custo})",
      focoLigado: "BIG TARGETS: ON",
      focoDesligado: "BIG TARGETS: OFF",
      emAndamento: "WAVE RUNNING",
      ondaVencida: "Wave {n} cleared! +{bonus} scrap",
      velocidadeRotulo: "Game speed",
      pausaRotulo: "Pause defense",
      torreAtiradora: "GUNNER",
      torreMetralhadora: "MACHINE GUN",
      torreCanhao: "CANNON",
      torreGelo: "FROST",
      torreSniper: "SNIPER",
      torreLaser: "LASER BEAM",
      torreTesla: "TESLA COIL",
      torreChama: "FLAMER",
      torreApoio: "SUPPORT",
      torreDestruida: "Tower destroyed!",
      torreAtacada: "A tower is under attack!",
      statsIntegridade: "HEALTH {v}/{m}",
      chefeAviso: "Boss: {nome}!",
      chefe: { colosso: "COLOSSUS", invocador: "SUMMONER", gelido: "FROSTBORN", titan: "TITAN", mestre: "MASTER" },
      statsTiro: "DAMAGE {dano} / RANGE {alc} / {cad} SHOTS/s",
      statsContinuo: "DAMAGE {dano}/s / RANGE {alc}",
      statsApoio: "BOOST +{dano}% DAMAGE / +{cad}% SPEED / RANGE {alc}",
      ramoBtn: "PATH {letra}: {nome} ({custo})",
      escolhaRamo: "Pick a path (A or B)!",
      hab: {
        atiradora: "Critical|20% chance of double damage",
        metralhadora: "Burst|Every 8th shot deals triple damage",
        canhao: "Impact|The blast slows robots down",
        gelo: "Frostbite|Every 5th shot nearly freezes the target",
        sniper: "Big game|+50% damage to tanks and bosses",
        laser: "Overheat|The beam heats up faster on one target",
        tesla: "Long chain|The bolt jumps to more robots",
        chama: "Live embers|Fire burns harder and longer",
        apoio: "Strong signal|Bigger aura and more damage boost",
      },
      ramo: {
        atiradora: { a: "Barrage|Fires much faster", b: "Ricochet|Stronger shot that bounces to another robot" },
        metralhadora: { a: "Gatling|Huge fire rate and a burst every 5 shots", b: "Incendiary|Bullets that set robots on fire" },
        canhao: { a: "Cluster|Much bigger blast, slightly less damage", b: "Artillery|Huge damage, slower, longer range" },
        gelo: { a: "Blizzard|The shot chills an area", b: "Icebreaker|Far more damage to already slowed robots" },
        sniper: { a: "Hunter|More damage, more range, brutal vs big targets", b: "Execution|Instantly finishes robots with low health" },
        laser: { a: "Twin beam|Burns two robots at once", b: "Heat focus|Heats up much more for huge damage" },
        tesla: { a: "Storm|7-jump chain with no loss of power", b: "Overload|Double damage and stuns whoever is hit" },
        chama: { a: "Inferno|More range, more damage and ferocious fire", b: "Venom|Green flame that poisons and leaves robots fragile" },
        apoio: { a: "Minelayer|Plants mines on the path (ground robots only)", b: "Quartermaster|Max boost and +2 scrap per kill inside the aura" },
      },
      nivel: "Level {n}",
      melhorar: "UPGRADE ({custo})",
      vender: "SELL ({valor})",
      nivelMax: "AT MAX",
      semSucata: "Not enough scrap!",
    },

    menu: {
      subtitulo: "Get ready to speed!",
      jogar: "PLAY",
      recordes: "HIGH SCORES",
      opcoes: "OPTIONS",
      versao: "version {versao}",
    },

    carros: {
      titulo: "CHOOSE YOUR CAR",
      botao: "CAR: {nome}",
      escolher: "SELECT",
      anterior: "Previous car",
      proximo: "Next car",
      lista: "Available cars",
      rubro: "RUBY",
      cobalto: "COBALT",
      solar: "SOLAR",
      viper: "VIPER",
      fantasma: "PHANTOM",
      noturno: "NIGHT",
      novo: "CAR UNLOCKED",
      resumo: "Car unlocked: {nome}",
      bloqueado: "LOCKED",
      meta: "Score {pontos} points in one run to win it",
      antes: "Unlock first: {nome}",
    },

    missoes: {
      botao: "MISSIONS: {feitas}/{total}",
      titulo: "DAILY MISSIONS",
      lista: "Today's missions",
      pontos: "Score {n} points in one run",
      nivel: "Reach level {n} in one run",
      combo: "Reach combo x{n} in one run",
      desvios: "Dodge {n} obstacles today",
      powerups: "Collect {n} power-ups today",
      quase: "Make {n} near misses today",
      tempo: "Drive for {n} min today",
      partidas: "Play {n} runs today",
      concluida: "DONE",
      estrelas: "Stars: {n}",
      sequencia: "Day streak: {n}",
      renova: "New missions every day at midnight",
      aviso: "MISSION COMPLETE",
      todas: "ALL OF TODAY'S MISSIONS!",
      resumo: "Missions completed: {n}",
    },

    oficina: {
      botao: "GARAGE: {n} COINS",
      titulo: "GARAGE",
      carro: "Car: {nome}",
      moedas: "Coins: {n}",
      lista: "Car upgrades",
      desempenho: "PERFORMANCE",
      aparencia: "LOOKS",
      motor: "ENGINE",
      motorAjuda: "Turbo uses less and recharges faster; the engine sounds fuller",
      pneus: "TIRES",
      pneusAjuda: "The car steers faster sideways and skids less on oil",
      velocidadeAjuda: "Accelerates faster, goes further and earns more coins",
      nivel: "Level {n}/{max}",
      melhorar: "UPGRADE: {preco}",
      maximo: "MAX LEVEL",
      semMoedas: "Not enough coins",
      comprar: "BUY: {preco}",
      usar: "USE",
      emUso: "IN USE",
      anterior: "Previous option",
      proxima: "Next option",
      melhorado: "{nome} at level {n}!",
      comprado: "Bought: {nome}",
      resumo: "Coins earned: {n}",
      cat: {
        pintura: "PAINT",
        roda: "WHEELS",
        neon: "NEON",
      },
      pintura: {
        original: "ORIGINAL",
        gelo: "ICE",
        lima: "LIME",
        laranja: "ORANGE",
        rosa: "PINK",
        perola: "PEARL",
        grafite: "GRAPHITE",
      },
      roda: {
        padrao: "STANDARD",
        branca: "WHITE STRIPE",
        vermelha: "RED STRIPE",
        ciano: "CYAN STRIPE",
        dourada: "GOLD STRIPE",
      },
      neon: {
        nenhum: "NO NEON",
        ciano: "CYAN NEON",
        rosa: "PINK NEON",
        verde: "GREEN NEON",
        roxo: "PURPLE NEON",
        dourado: "GOLD NEON",
      },
    },

    idioma: {
      rotulo: "LANGUAGE",
    },

    termos: {
      turbo: "TURBO",
      turboVazio: "EMPTY",
    },

    hud: {
      pontos: "SCORE",
      velocidade: "SPEED",
      distancia: "DISTANCE",
      nivel: "LEVEL {n}",
      pistaLarga: "WIDER ROAD: {n} LANES!",
      combo: "COMBO",
      comboMaximo: "MAX",
      sequencia: "STREAK x{n}",
    },

    acessibilidade: {
      pausar: "Pause game",
      telaCheia: "Fullscreen",
      sairDaTelaCheia: "Exit fullscreen",
      turbo: "Activate turbo",
      virarEsquerda: "Steer left",
      virarDireita: "Steer right",
      idioma: "Language",
      unidadeVelocidade: "Speed unit",
      unidadeDistancia: "Distance unit",
    },

    pausa: {
      titulo: "GAME PAUSED",
      continuar: "RESUME",
      sair: "QUIT",
    },

    opcoes: {
      somLigado: "SOUND: ON",
      somDesligado: "SOUND: OFF",
      particulasLigadas: "PARTICLES: ON",
      particulasDesligadas: "PARTICLES: OFF",
      efeitosCompleto: "EFFECTS: FULL",
      efeitosReduzido: "EFFECTS: REDUCED",
      efeitosDesligado: "EFFECTS: OFF",
      telaCheiaLigada: "FULLSCREEN: ON",
      telaCheiaDesligada: "FULLSCREEN: OFF",
      controleTela: "CONTROLS: WHOLE SCREEN",
      controleLado: "CONTROLS: ONE SIDE",
      controleBotoes: "CONTROLS: BUTTONS",
      ladoEsquerdo: "SIDE: LEFT",
      ladoDireito: "SIDE: RIGHT",
    },

    fimDeJogo: {
      titulo: "GAME OVER",
      pontuacao: "Score:",
      jogarNovamente: "PLAY AGAIN",
      menuPrincipal: "MAIN MENU",
    },

    recordes: {
      vazio: "No high scores yet. Finish a race!",
    },

    girar: {
      titulo: "ROTATE YOUR DEVICE",
      texto: "Retro Turbo Racer is played with your phone in landscape.",
    },

    powerup: {
      nitro: "NITRO +{energia}",
      escudo: "SHIELD!",
      lentidao: "SLOW MOTION",
      dobro: "SCORE x2",
    },

    quase: {
      nivel: {
        RENTE: "GRAZE",
        PERTO: "CLOSE",
        QUASE: "NEAR MISS",
      },
      aviso: "{nome}!",
    },

    combo: {
      subiu: "COMBO x{n}!",
      perdido: "COMBO LOST",
      caiu: "COMBO DROPPED TO x{n}",
    },

    recompensas: {
      turbo: {
        botao: "AD: +30 TURBO",
        garantido: "+30 turbo guaranteed for the next race!",
      },
      continuar: {
        botao: "AD: CONTINUE WITH PROTECTION",
      },
      anuncio: {
        titulo: "SIMULATED AD",
        contagem: "Reward in {s} s",
        fechar: "CLOSE AD",
      },
      aviso: {
        cancelado: "Ad not completed: no reward was given. You can play as usual.",
        indisponivel: "Ad unavailable right now. You can play as usual.",
      },
    },

    resumo: {
      combo: "Best combo: x{melhor} · Dodges: {desvios} (+{pontos} pts)",
      powerups: "Power-ups collected: {coletados}{salvou}",
      escudoSalvou: " · Shield saved you {n}x",
      quase: "Near misses: {total} (+{pontos} pts) · Best streak: x{sequencia}",
    },

    cenario: {
      cargaLarga: "WIDE LOAD",
      outdoors: ["TURBO", "NITRO", "RETRO", "FUEL"],
      portico: ["TURBO", "RETRO"],
    },

    erro: {
      carregarArquivo: "Could not load a game file",
      generico: "Game error",
      preparar: "Could not set up the game",
      iniciarPartida: "Could not start the match",
      recarregar: "Reload",
      fechar: "Close",
      dica: "If the error persists, reload ignoring the cache (Ctrl+F5) and check that all the files in the folder were copied.",
    },

    formato: {
      ordinal: { one: "{n}st", two: "{n}nd", few: "{n}rd", other: "{n}th" },
    },
  },
});
//@@ARQUIVO js/idiomas/textos/es.js
/* js/idiomas/textos/es.js
   Español. Mismas claves que pt.js (las pruebas lo comprueban). Si falta una
   clave, se usa el portugués, así una traducción a medias nunca rompe el juego.

   Las unidades (km/h, mph, km, mi) NO forman parte del idioma: el jugador las
   elige aparte (ver idiomas/unidades.js).
*/

registrarIdioma({
  codigo: "es",
  nome: "Español",
  locale: "es-ES",
  htmlLang: "es",

  textos: {
    comum: {
      voltar: "VOLVER",
    },

    carregamento: {
      aviso: "CARGANDO...",
      falha: "Error al cargar — mira el aviso de arriba",
    },

    hub: {
      titulo: "ELIGE TU JUEGO",
      corrida: "CARRERA",
      corridaDescricao: "Esquiva, acelera y bate récords.",
      jogarCorrida: "JUGAR CARRERA",
      tiro: "DISPAROS",
      tiroDescricao: "Sobrevive a oleadas de invasores en un laberinto 3D.",
      tiroTipo: "PRIMERA PERSONA",
      jogarTiro: "JUGAR DISPAROS",
      defesa: "DEFENSA",
      defesaTipo: "ESTRATEGIA",
      defesaDescricao: "Coloca torres e impide que los robots lleguen a la base.",
      jogarDefesa: "JUGAR DEFENSA",
      investidor: "INVERSOR",
      investidorTipo: "IDLE · ECONOMÍA",
      investidorDescricao: "Invierte, diversifica y jubílate millonario. El juego está en portugués.",
      jogarInvestidor: "JUGAR INVERSOR",
      labirinto: "LABERINTO",
      labirintoTipo: "TERROR · SUPERVIVENCIA",
      labirintoDescricao: "Encuentra las llaves en la oscuridad y huye de la criatura.",
      jogarLabirinto: "JUGAR LABERINTO",
      rua: "CARRERA URBANA",
      ruaTipo: "ARCADE - CARRERA INFINITA",
      ruaDescricao: "Corre por la ciudad, esquiva obstáculos y junta monedas.",
      jogarRua: "JUGAR CARRERA",
      voltar: "JUEGOS",
      marca: "RETRO ARCADE",
      voltarRotulo: "Volver a la selección de juegos",
    },

    investidor: {
      rotulo: "Juego Inversor Idle",
    },

    atualizacao: {
      titulo: "¡Nueva actualización!",
      texto: "Ya está disponible la versión {versao} del juego. Tu progreso queda guardado: no se borrará nada.",
      botao: "Actualizar ahora",
      depois: "Más tarde",
    },

    rua: {
      rotulo: "Juego Corre-Corre",
      pausaRotulo: "Pausar el Corre-Corre",
      titulo: "CORRE SIN PARAR",
      subtitulo: "Corre por la calle de 3 carriles, esquiva basureros, peatones, postes, autos y camiones y junta monedas. Recoge habilidades en la calle: escudo, imán de monedas, supersalto y monedas dobles. ¿Chocaste una vez? El robot malvado se acerca. Choca otra vez y te atrapa. Cada 450 m es una fase nueva, con otro escenario y otro desafío: atardecer, noche, lluvia y nieve.",
      comecar: "¡A CORRER!",
      bateu: "¡CHOCASTE!",
      bateuLixeira: "Tropezaste con un basurero.",
      bateuPedestre: "Chocaste con un peatón.",
      bateuPoste: "Chocaste con un poste.",
      bateuCarro: "Te atropelló un auto.",
      bateuCaminhao: "Te atropelló un camión.",
      bateuBarreira: "Te golpeaste la cabeza con una barrera baja.",
      bateuBuraco: "Caíste en un bache de la calle.",
      bateuMoto: "Te atropelló una moto.",
      bateuRobo: "El robot malvado te alcanzó.",
      faseNumero: "NIVEL {n}",
      fase1: "Centro de la ciudad",
      fase2: "Atardecer",
      fase3: "Noche",
      fase4: "Lluvia",
      fase5: "Nieve",
      controlesToque: "Desliza el dedo a los lados para cambiar de carril, hacia arriba para saltar (o toca la pantalla) y hacia abajo para deslizarte bajo las barreras (en el aire, para caer rápido).",
      controlesPc: "Flechas o A y D cambian de carril; flecha arriba, W o espacio saltan; flecha abajo o S te desliza bajo las barreras; P pausa.",
      resultado: "{p} puntos: {m} m y {c} monedas.",
      recorde: "Récord: {n} puntos.",
      novoRecorde: "¡NUEVO RÉCORD: {n} puntos!",
    },
    labirinto: {
      rotulo: "Juego de terror en un laberinto",
      titulo: "LABERINTO OSCURO",
      subtitulo: "Pasillos anchos y estrechos, poca luz y algo que oye cada paso. Encuentra las llaves y abre la puerta de salida.",
      controlesPc: "WASD se mueve · el ratón o las flechas giran · SHIFT corre · F enciende y apaga la linterna · ESPACIO esconde en armario o cama · G lanza un señuelo de ruido · V salta objetos bajos · ESC pausa",
      controlesToque: "Palanca a la izquierda: se mueve · arrastra el resto de la pantalla para mirar · botones: linterna y correr",
      comecar: "ENTRAR YA",
      proximo: "SIGUIENTE NIVEL",
      tentar: "INTENTAR OTRA VEZ",
      escapou: "¡ESCAPASTE!",
      pego: "TE ATRAPÓ",
      resultadoVitoria: "Nivel {n} superado en {t}.",
      resultadoDerrota: "Caíste en el nivel {n}. Mejor nivel superado: {r}.",
      lanterna: "PILAS",
      folego: "ALIENTO",
      achouChave: "Llave {n} de {t}",
      achouPilha: "Pila nueva en la linterna",
      todasChaves: "¡Todas las llaves! Busca la puerta de salida.",
      portaTrancada: "La puerta está cerrada. Faltan {n} llave(s).",
      lanternaApagou: "Se acabó la pila. Busca otra en la oscuridad...",
      semPilha: "Sin pila.",
      semFolego: "¡Sin aliento!",
      ouviu: "Te oyó... ¡CORRE!",
      dicaInicio: "Encuentra {n} llaves. Cuidado con el ruido.",
      dicaNivel: "Nivel más difícil. Encuentra {n} llaves.",
      lanternaBtn: "LINTERNA",
      correrBtn: "ESPRINTAR",
      dicaEsconder: "Pulsa ESPACIO para esconderte.",
      dicaEsconderToque: "Toca ESCONDER para esconderte.",
      escondeu: "Quieto... puede que pase de largo.",
      perdeuRastro: "Perdió tu rastro.",
      descoberto: "¡Sabe dónde estás! ¡SAL!",
      esconderBtn: "ESCONDERSE",
      sairBtn: "SALIR YA",
      semIscas: "No quedan señuelos.",
      iscaAtraiu: "¡Fue a ver el ruido!",
      pularBtn: "SALTAR",
      iscaBtn: "SEÑUELO",
      iscas: "SEÑUELOS: {n}",
    },

    tiro: {
      rotulo: "Juego de disparos en primera persona",
      titulo: "MISIÓN: SOBREVIVIR",
      pausado: "EN PAUSA",
      eliminado: "ABATIDO",
      subtitulo: "Enfrenta a los matones y a los soldados. Cada oleada es más difícil.",
      controlesPc: "WASD se mueve · ratón o flechas giran · clic o ESPACIO dispara · R recarga · PgUp/PgDn mira arriba/abajo · 1-4 o F cambia de arma · H usa un botiquín de la mochila · ESC pausa",
      controlesToque: "Palanca a la izquierda: avanza · resto de la pantalla: arrastra para mirar · botones: fuego, recarga, arma y botiquín",
      kitBtn: "BOTIQUÍN",
      guardado: "EN LA MOCHILA: {item}",
      mochilaRotulo: "Abrir la mochila",
      mochilaTitulo: "INVENTARIO",
      itemKit: "BOTIQUÍN DE VIDA",
      itemGranada: "GRANADA DE MANO",
      itemBomba: "EXPLOSIVO",
      itemFaca: "CUCHILLO",
      itemAtordoante: "ATURDIDORA",
      armaPistola: "PISTOLA",
      armaEscopeta: "ESCOPETA",
      armaSubmetralhadora: "SUBFUSIL",
      armaPlasma: "CAÑÓN DE PLASMA",
      armaNova: "ARMA NUEVA: {nome}",
      armaBtn: "CAMBIO",
      comecar: "EMPEZAR MISIÓN",
      retomar: "REANUDAR",
      nova: "NUEVA PARTIDA",
      sair: "VOLVER A LOS JUEGOS",
      fogo: "DISPARO",
      recarga: "RECARGAR",
      pausaRotulo: "Pausar el juego de disparos",
      vida: "SALUD",
      municao: "MUNICIÓN",
      onda: "OLA {n}",
      placar: "PUNTOS",
      recarregando: "RECARGANDO",
      vazio: "SIN MUNICIÓN",
      resultado: "Llegaste a la oleada {onda} con {pontos} puntos.",
      recorde: "Récord: {n}",
    },

    defesa: {
      rotulo: "Juego de defensa de torres",
      titulo: "DEFENSA DE LA BASE",
      subtitulo: "Los robots invaden por el camino. ¡Construye torres para detenerlos antes de que lleguen a la base!",
      controlesToque: "Toca una torre de la tienda y luego un terreno libre para construir. Toca una torre construida para mejorarla o venderla.",
      controlesTeclado: "Haz clic en un terreno libre para construir. Las teclas 1 a 5 eligen la torre, ESPACIO inicia la ola, U mejora, SUPR vende, F cambia la velocidad, P pausa.",
      comecar: "EMPEZAR DEFENSA",
      retomar: "SEGUIR",
      nova: "REINICIAR",
      sair: "SALIR DE LA DEFENSA",
      pausado: "JUEGO EN PAUSA",
      fim: "BASE DESTRUIDA",
      resultado: "Resististe hasta la ola {onda} y destruiste {abates} robots.",
      recorde: "Mejor ola: {n}",
      novoRecorde: "¡NUEVO RÉCORD!",
      energia: "ENERGÍA",
      sucata: "CHATARRA",
      onda: "OLA",
      iniciarOnda: "INICIAR OLA {n}",
      auto: "AUTO ({n})",
      dicaAuto: "Arrastra el botón de la ola hacia arriba para activar el modo automático (olas sin parar); tócalo para desactivarlo.",
      ledAuto: "AUTO",
      faseCampo: "PRADERA",
      faseDeserto: "DESIERTO",
      faseNeve: "NIEVE",
      faseVulcao: "VOLCÁN",
      faseFabrica: "FACTORÍA",
      fasePantano: "PANTANO",
      faseCidade: "CIUDAD",
      faseEspaco: "ESPACIO",
      objetivo: "Objetivo: sobrevivir a {n} olas.",
      venceu: "¡BASE SALVADA!",
      resultadoVenceu: "Defendiste la base durante {n} olas y destruiste {abates} robots.",
      proxima: "SIGUIENTE NIVEL",
      faseLiberada: "¡Nuevo nivel desbloqueado!",
      foco: "OBJETIVOS GRANDES ({custo})",
      focoLigado: "OBJETIVOS GRANDES: SÍ",
      focoDesligado: "OBJETIVOS GRANDES: NO",
      emAndamento: "OLA EN CURSO",
      ondaVencida: "¡Ola {n} superada! +{bonus} de chatarra",
      velocidadeRotulo: "Velocidad del juego",
      pausaRotulo: "Pausar la defensa",
      torreAtiradora: "TIRADORA",
      torreMetralhadora: "AMETRALLADORA",
      torreCanhao: "CAÑÓN",
      torreGelo: "CRIOGÉNICA",
      torreSniper: "FRANCOTIRADOR",
      torreLaser: "RAYO LASER",
      torreTesla: "BOBINA TESLA",
      torreChama: "LANZALLAMAS",
      torreApoio: "APOYO",
      torreDestruida: "¡Torre destruida!",
      torreAtacada: "¡Están atacando una torre!",
      statsIntegridade: "INTEGRIDAD {v}/{m}",
      chefeAviso: "¡Jefe: {nome}!",
      chefe: { colosso: "COLOSO", invocador: "CONVOCADOR", gelido: "HELADO", titan: "TITÁN", mestre: "MAESTRO" },
      statsTiro: "DAÑO {dano} · ALCANCE {alc} · {cad} DISPAROS/s",
      statsContinuo: "DAÑO {dano}/s · ALCANCE {alc}",
      statsApoio: "REFUERZO +{dano}% DAÑO · +{cad}% VELOCIDAD · ALCANCE {alc}",
      ramoBtn: "RUTA {letra}: {nome} ({custo})",
      escolhaRamo: "¡Elige una ruta (A o B)!",
      hab: {
        atiradora: "Crítico|20% de probabilidad de daño doble",
        metralhadora: "Ráfaga|Cada 8.º disparo causa daño triple",
        canhao: "Impacto|La explosión ralentiza a los robots",
        gelo: "Escarcha|Cada 5.º disparo casi congela al objetivo",
        sniper: "Caza mayor|+50% de daño a tanques y jefes",
        laser: "Calentamiento|El haz se calienta más rápido en un objetivo",
        tesla: "Cadena larga|El rayo salta a más robots",
        chama: "Brasa viva|El fuego quema más fuerte y por más tiempo",
        apoio: "Señal fuerte|Aura mayor y más refuerzo de daño",
      },
      ramo: {
        atiradora: { a: "Ráfaga veloz|Dispara mucho más rápido", b: "Rebote|Disparo más fuerte que rebota a otro robot" },
        metralhadora: { a: "Gatling|Cadencia altísima y ráfaga cada 5 disparos", b: "Incendiaria|Balas que prenden fuego a los robots" },
        canhao: { a: "Racimo|Explosión mucho mayor, daño algo menor", b: "Artillería|Daño enorme, más lento y con más alcance" },
        gelo: { a: "Ventisca|El disparo ralentiza un área", b: "Rompehielos|Mucho más daño a robots ya ralentizados" },
        sniper: { a: "Cazador|Más daño, más alcance y golpe brutal a los grandes", b: "Ejecución|Elimina al instante robots con poca vida" },
        laser: { a: "Haz doble|Quema dos robots a la vez", b: "Foco térmico|Se calienta mucho más y llega a un daño enorme" },
        tesla: { a: "Tormenta|Cadena de 7 saltos sin perder fuerza", b: "Sobrecarga|Daño doble y aturde al robot alcanzado" },
        chama: { a: "Infierno|Más alcance, más daño y fuego feroz", b: "Veneno|Llama verde que envenena y deja frágil al robot" },
        apoio: { a: "Minador|Planta minas en el camino (solo robots terrestres)", b: "Intendente|Refuerzo máximo y +2 de chatarra por baja en el aura" },
      },
      nivel: "Nivel {n}",
      melhorar: "MEJORAR ({custo})",
      vender: "VENDER POR {valor}",
      nivelMax: "AL MÁXIMO",
      semSucata: "¡Chatarra insuficiente!",
    },

    menu: {
      subtitulo: "¡Prepárate para acelerar!",
      jogar: "JUGAR",
      recordes: "RÉCORDS",
      opcoes: "OPCIONES",
      versao: "versión {versao}",
    },

    carros: {
      titulo: "ELIGE TU COCHE",
      botao: "COCHE: {nome}",
      escolher: "ELEGIR",
      anterior: "Coche anterior",
      proximo: "Coche siguiente",
      lista: "Coches disponibles",
      rubro: "RUBÍ",
      cobalto: "COBALTO",
      solar: "SOLAR",
      viper: "VÍPERA",
      fantasma: "FANTASMA",
      noturno: "NOCTURNO",
      novo: "COCHE DESBLOQUEADO",
      resumo: "Coche desbloqueado: {nome}",
      bloqueado: "BLOQUEADO",
      meta: "Haz {pontos} puntos en una partida para ganarlo",
      antes: "Desbloquea antes: {nome}",
    },

    missoes: {
      botao: "MISIONES: {feitas}/{total}",
      titulo: "MISIONES DEL DÍA",
      lista: "Misiones de hoy",
      pontos: "Haz {n} puntos en una partida",
      nivel: "Llega al nivel {n} en una partida",
      combo: "Alcanza el combo x{n} en una partida",
      desvios: "Esquiva {n} obstáculos hoy",
      powerups: "Recoge {n} power-ups hoy",
      quase: "Haz {n} casi-choques hoy",
      tempo: "Conduce {n} min hoy",
      partidas: "Juega {n} partidas hoy",
      concluida: "HECHA",
      estrelas: "Estrellas: {n}",
      sequencia: "Días seguidos: {n}",
      renova: "Misiones nuevas cada día, a medianoche",
      aviso: "MISIÓN CUMPLIDA",
      todas: "¡TODAS LAS MISIONES DE HOY!",
      resumo: "Misiones cumplidas: {n}",
    },

    oficina: {
      botao: "TALLER: {n} MONEDAS",
      titulo: "TALLER",
      carro: "Coche: {nome}",
      moedas: "Monedas: {n}",
      lista: "Mejoras del coche",
      desempenho: "RENDIMIENTO",
      aparencia: "APARIENCIA",
      motor: "MOTOR",
      motorAjuda: "El turbo gasta menos y se recarga más rápido; el motor suena más lleno",
      pneus: "NEUMÁTICOS",
      pneusAjuda: "El coche responde más rápido de lado y patina menos en el aceite",
      velocidadeAjuda: "Acelera más rápido, llega más lejos y gana más monedas",
      nivel: "Nivel {n}/{max}",
      melhorar: "MEJORAR: {preco}",
      maximo: "NIVEL MÁXIMO",
      semMoedas: "Monedas insuficientes",
      comprar: "COMPRAR: {preco}",
      usar: "USAR",
      emUso: "EN USO",
      anterior: "Opción anterior",
      proxima: "Opción siguiente",
      melhorado: "¡{nome} en el nivel {n}!",
      comprado: "Comprado: {nome}",
      resumo: "Monedas ganadas: {n}",
      cat: {
        pintura: "PINTURA",
        roda: "RUEDAS",
        neon: "NEÓN",
      },
      pintura: {
        original: "ORIGINAL",
        gelo: "HIELO",
        lima: "LIMA",
        laranja: "NARANJA",
        rosa: "ROSA",
        perola: "PERLA",
        grafite: "GRAFITO",
      },
      roda: {
        padrao: "ESTÁNDAR",
        branca: "FRANJA BLANCA",
        vermelha: "FRANJA ROJA",
        ciano: "FRANJA CIAN",
        dourada: "FRANJA DORADA",
      },
      neon: {
        nenhum: "SIN NEÓN",
        ciano: "NEÓN CIAN",
        rosa: "NEÓN ROSA",
        verde: "NEÓN VERDE",
        roxo: "NEÓN MORADO",
        dourado: "NEÓN DORADO",
      },
    },

    idioma: {
      rotulo: "IDIOMA",
    },

    termos: {
      turbo: "TURBO",
      turboVazio: "VACÍO",
    },

    hud: {
      pontos: "PUNTOS",
      velocidade: "VELOCIDAD",
      distancia: "DISTANCIA",
      nivel: "NIVEL {n}",
      pistaLarga: "¡PISTA MÁS ANCHA: {n} CARRILES!",
      combo: "COMBO",
      comboMaximo: "MÁXIMO",
      sequencia: "RACHA x{n}",
    },

    acessibilidade: {
      pausar: "Pausar el juego",
      telaCheia: "Pantalla completa",
      sairDaTelaCheia: "Salir de pantalla completa",
      turbo: "Activar el turbo",
      virarEsquerda: "Girar a la izquierda",
      virarDireita: "Girar a la derecha",
      idioma: "Idioma",
      unidadeVelocidade: "Unidad de velocidad",
      unidadeDistancia: "Unidad de distancia",
    },

    pausa: {
      titulo: "JUEGO EN PAUSA",
      continuar: "CONTINUAR",
      sair: "SALIR",
    },

    opcoes: {
      somLigado: "SONIDO: SÍ",
      somDesligado: "SONIDO: NO",
      particulasLigadas: "PARTÍCULAS: SÍ",
      particulasDesligadas: "PARTÍCULAS: NO",
      efeitosCompleto: "EFECTOS: COMPLETOS",
      efeitosReduzido: "EFECTOS: REDUCIDOS",
      efeitosDesligado: "EFECTOS: NO",
      telaCheiaLigada: "PANT. COMPLETA: SÍ",
      telaCheiaDesligada: "PANT. COMPLETA: NO",
      controleTela: "CONTROL: TODA LA PANTALLA",
      controleLado: "CONTROL: UN LADO",
      controleBotoes: "CONTROL: BOTONES",
      ladoEsquerdo: "LADO: IZQUIERDO",
      ladoDireito: "LADO: DERECHO",
    },

    fimDeJogo: {
      titulo: "FIN DEL JUEGO",
      pontuacao: "Puntuación:",
      jogarNovamente: "JUGAR DE NUEVO",
      menuPrincipal: "MENÚ PRINCIPAL",
    },

    recordes: {
      vazio: "Aún no hay récords. ¡Completa una carrera!",
    },

    girar: {
      titulo: "GIRA EL DISPOSITIVO",
      texto: "Retro Turbo Racer se juega con el teléfono en horizontal.",
    },

    powerup: {
      nitro: "NITRO +{energia}",
      escudo: "¡ESCUDO!",
      lentidao: "CÁMARA LENTA",
      dobro: "PUNTOS x2",
    },

    quase: {
      nivel: {
        RENTE: "RASPÓN",
        PERTO: "CERCA",
        QUASE: "POR POCO",
      },
      aviso: "¡{nome}!",
    },

    combo: {
      subiu: "¡COMBO x{n}!",
      perdido: "COMBO PERDIDO",
      caiu: "COMBO BAJA A x{n}",
    },

    recompensas: {
      turbo: {
        botao: "ANUNCIO: +30 DE TURBO",
        garantido: "¡+30 de turbo garantizado para la próxima carrera!",
      },
      continuar: {
        botao: "ANUNCIO: CONTINUAR CON PROTECCIÓN",
      },
      anuncio: {
        titulo: "ANUNCIO SIMULADO",
        contagem: "Recompensa en {s} s",
        fechar: "CERRAR ANUNCIO",
      },
      aviso: {
        cancelado: "Anuncio no completado: no se dio ninguna recompensa. Puedes jugar con normalidad.",
        indisponivel: "Anuncio no disponible ahora. Puedes jugar con normalidad.",
      },
    },

    resumo: {
      combo: "Mejor combo: x{melhor} · Esquivas: {desvios} (+{pontos} pts)",
      powerups: "Power-ups recogidos: {coletados}{salvou}",
      escudoSalvou: " · El escudo te salvó {n}x",
      quase: "Casi choques: {total} (+{pontos} pts) · Mejor racha: x{sequencia}",
    },

    cenario: {
      cargaLarga: "CARGA ANCHA",
      outdoors: ["TURBO", "NITRO", "RETRO", "FUEL"],
      portico: ["TURBO", "RETRO"],
    },

    erro: {
      carregarArquivo: "No se pudo cargar un archivo del juego",
      generico: "Error en el juego",
      preparar: "No se pudo preparar el juego",
      iniciarPartida: "No se pudo iniciar la partida",
      recarregar: "Recargar",
      fechar: "Cerrar",
      dica: "Si el error continúa, recarga ignorando la caché (Ctrl+F5) y comprueba que se copiaron todos los archivos de la carpeta.",
    },

    formato: {
      ordinal: "{n}.º",
    },
  },
});
//@@ARQUIVO js/idiomas/interface.js
/* js/idiomas/interface.js
   Liga o sistema de idiomas ao HTML:
     data-i18n="chave"          troca o texto do elemento
     data-i18n-aria="chave"     troca o aria-label (leitores de tela)
     data-unidade="velocidade"  rótulo da unidade (KM/H ou MPH, KM ou MI)
     data-seletor-idioma        lugar onde nasce o seletor de idioma
     data-seletor-unidades      lugar onde nascem os seletores de unidade (velocidade e distância)
   e atualiza tudo quando o idioma ou uma unidade muda, sem reiniciar a partida.

   Os textos que o JavaScript escreve (opções, HUD, resumo...) cuidam de si:
   cada módulo se registra com aoMudarIdioma(...).
*/

function aplicarTraducoesNoDom(raiz = document) {
  raiz.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = traduzir(el.getAttribute("data-i18n"));
  });

  raiz.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    el.setAttribute("aria-label", traduzir(el.getAttribute("data-i18n-aria")));
  });

  raiz.querySelectorAll("[data-unidade]").forEach((el) => {
    const tipo = el.getAttribute("data-unidade");

    el.textContent = tipo === "velocidade" ? rotuloDaVelocidade() : rotuloDaDistancia();
  });

  // Idioma do documento: leitores de tela e corretores usam isto
  if (document.documentElement) document.documentElement.setAttribute("lang", dadosDoIdioma().htmlLang);
}

// ----- Seletor de idioma -----
// Um botão por idioma registrado (o nome aparece no próprio idioma). Criado
// por código: adicionar um idioma novo não exige mexer no HTML.

function criarSeletoresDeIdioma() {
  document.querySelectorAll("[data-seletor-idioma]").forEach((caixa) => {
    caixa.textContent = "";
    caixa.setAttribute("role", "group");
    caixa.setAttribute("data-i18n-aria", "acessibilidade.idioma");

    const rotulo = document.createElement("span");
    rotulo.className = "seletor-idioma-rotulo";
    rotulo.setAttribute("data-i18n", "idioma.rotulo");

    const botoes = document.createElement("div");
    botoes.className = "seletor-idioma-botoes";

    idiomasDisponiveis().forEach(({ codigo, nome }) => {
      const botao = document.createElement("button");

      botao.type = "button";
      botao.className = "idioma-btn";
      botao.setAttribute("data-idioma", codigo);
      botao.setAttribute("lang", dadosDoIdioma(codigo).htmlLang);
      botao.textContent = nome;
      botoes.appendChild(botao);
    });

    caixa.append(rotulo, botoes);
  });
}

function atualizarSeletoresDeIdioma() {
  const atual = obterIdioma();

  document.querySelectorAll("[data-idioma]").forEach((botao) => {
    const ativo = botao.getAttribute("data-idioma") === atual;

    botao.classList.toggle("ativo", ativo);
    botao.setAttribute("aria-pressed", ativo ? "true" : "false");
  });
}

// ----- Seletores de unidade -----
// Um grupo por tipo (velocidade, distância) com um botão por unidade do catálogo
// (unidades.js). Reaproveitam o visual dos botões de idioma.

function criarSeletoresDeUnidade() {
  document.querySelectorAll("[data-seletor-unidades]").forEach((caixa) => {
    caixa.textContent = "";

    Object.keys(TIPOS_DE_UNIDADE).forEach((tipo) => {
      const grupo = document.createElement("div");
      grupo.className = "seletor-unidade";
      grupo.setAttribute("role", "group");
      grupo.setAttribute("data-i18n-aria", tipo === "velocidade" ? "acessibilidade.unidadeVelocidade" : "acessibilidade.unidadeDistancia");

      const rotulo = document.createElement("span");
      rotulo.className = "seletor-idioma-rotulo";
      // Mesmas palavras do HUD (VELOCIDADE / DISTÂNCIA): nenhum texto novo
      rotulo.setAttribute("data-i18n", tipo === "velocidade" ? "hud.velocidade" : "hud.distancia");

      const botoes = document.createElement("div");
      botoes.className = "seletor-idioma-botoes";

      unidadesDisponiveis(tipo).forEach(({ codigo, rotulo: nome }) => {
        const botao = document.createElement("button");

        botao.type = "button";
        botao.className = "idioma-btn unidade-btn";
        botao.setAttribute("data-unidade-tipo", tipo);
        botao.setAttribute("data-unidade-codigo", codigo);
        botao.textContent = nome;
        botoes.appendChild(botao);
      });

      grupo.append(rotulo, botoes);
      caixa.appendChild(grupo);
    });
  });
}

function atualizarSeletoresDeUnidade() {
  document.querySelectorAll("[data-unidade-codigo]").forEach((botao) => {
    const tipo = botao.getAttribute("data-unidade-tipo");
    const ativo = botao.getAttribute("data-unidade-codigo") === obterUnidade(tipo);

    botao.classList.toggle("ativo", ativo);
    botao.setAttribute("aria-pressed", ativo ? "true" : "false");
  });
}

function iniciarIdiomas() {
  iniciarIdioma();
  iniciarUnidades();

  aoMudarIdioma(() => {
    aplicarTraducoesNoDom();
    atualizarSeletoresDeIdioma();
    atualizarSeletoresDeUnidade();
  });

  criarSeletoresDeIdioma();
  criarSeletoresDeUnidade();
  aplicarTraducoesNoDom();
  atualizarSeletoresDeIdioma();
  atualizarSeletoresDeUnidade();

  document.addEventListener("click", (evento) => {
    if (!evento.target.closest) return;

    const botao = evento.target.closest("[data-idioma]");

    if (botao) {
      definirIdioma(botao.getAttribute("data-idioma"));
      return;
    }

    const unidade = evento.target.closest("[data-unidade-codigo]");

    if (unidade) definirUnidade(unidade.getAttribute("data-unidade-tipo"), unidade.getAttribute("data-unidade-codigo"));
  });
}

iniciarIdiomas();
//@@ARQUIVO js/config.js
// js/config.js
// Configuração principal do Retro Turbo Racer.
// Define o canvas, as referências da interface e o estado global.
// A matemática de perspectiva fica exclusivamente em js/pista/perspectiva.js.

// =====================================================
// CANVAS
// =====================================================

// Dimensões lógicas: todo o desenho usa estas coordenadas (16:9).
const GAME_WIDTH = 640;
const GAME_HEIGHT = 360;

// Resolução interna do canvas (múltiplo de 640×360). Começa em 1,5 e é ajustada
// por layout/responsivo.js conforme o tamanho e a densidade da tela.
let RENDER_SCALE = 1.5;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

canvas.width = Math.round(GAME_WIDTH * RENDER_SCALE);
canvas.height = Math.round(GAME_HEIGHT * RENDER_SCALE);

// =====================================================
// INTERFACE
// =====================================================

const scoreElement = document.getElementById("score");
const speedometerElement = document.getElementById("speedometer");
const turboBar = document.getElementById("turboBar");
const turboPercentage = document.getElementById("turboPercentage");

const gameOverScreen = document.getElementById("gameOverScreen");
const finalScoreElement = document.getElementById("finalScore");
const finalExtrasElement = document.getElementById("finalExtras");
const restartBtn = document.getElementById("restartBtn");

const pauseScreen = document.getElementById("pauseScreen");
const pauseBtn = document.getElementById("pauseBtn");
const resumeBtn = document.getElementById("resumeBtn");

// =====================================================
// ESTADO GLOBAL
// =====================================================

const gameState = {
  score: 0,

  baseSpeed: 5,
  gameSpeed: 5,

  isTurboActive: false,
  turboEnergy: 100,

  isGameOver: false,
  isPaused: false,

  // Distância total percorrida no mundo (unidades de perspectiva).
  // Alimenta faixas do asfalto, cenário e nuvens.
  worldDistance: 0,

  // Intensidade visual da velocidade (0 a 1) — vinheta e linhas de vento.
  speedEffect: 0,

  // Quadros restantes da animação de batida antes do Game Over.
  crashFrames: 0,

  // Nível de dificuldade atual (dificuldade/niveis.js) e tempo do aviso na tela
  nivel: 1,
  nivelAviso: 0,
  avisoFaixas: 5,       // total de faixas citado no aviso
  avisoPista: 0,        // quadros restantes do aviso "pista mais larga" (pista/largura.js)
};

// Fator que converte gameSpeed em unidades de mundo por quadro.
// gameSpeed 5 (120 km/h) → ~0,115 unidades por quadro.
const WORLD_SPEED_FACTOR = 0.023;

// Conversão de gameSpeed para km/h exibido.
const KMH_PER_SPEED = 24;

// =====================================================
// JOGADOR
// =====================================================

const player = {
  // Caixa de desenho em pixels lógicos (derivada de worldX a cada quadro).
  x: GAME_WIDTH / 2 - 35,
  y: GAME_HEIGHT - 107,
  width: 70,
  height: 95,

  // Posição lateral real no mundo: -1 = centro da faixa esquerda,
  // 0 = centro da pista, 1 = centro da faixa direita.
  worldX: 0,

  // Velocidade lateral em pixels por quadro (medida na profundidade do jogador).
  speedX: 6,
  speedY: 6,

  // Inclinação visual suavizada ao esterçar (-1 a 1).
  steer: 0,

  // Derrapagem no óleo (sistemas/derrapagem.js): quadros restantes e lado
  derrapagem: 0,
  derrapagemDir: 1,
  derrapagemTotal: 0,   // duração total da derrapagem/giro atual (quadros)
  guinada: 0,           // ângulo do carro de lado (radianos), só visual
  visaoLateral: 0,      // giro ao esterçar/curvar que mostra a lateral (carros/visao-lateral.js), só visual
  rodando: false,       // true no giro da segunda mancha seguida
  oleoRecente: 0,       // quadros restantes em que outra mancha faz o carro rodar
};

// Larguras visuais dos veículos em unidades de mundo (1 unidade = 1 faixa).
// A hitbox horizontal é sempre 84% desta largura visual.
const PLAYER_WORLD_WIDTH = 0.54;
const ENEMY_WORLD_WIDTH = 0.5;
const POLICE_WORLD_WIDTH = 0.52;
const HITBOX_WIDTH_FACTOR = 0.84;
//@@ARQUIVO js/layout/vista.js
/* js/layout/vista.js
   VISTA: a janela do jogo para o mundo. A ALTURA lógica é sempre 360 (GAME_HEIGHT) e a
   LARGURA lógica acompanha a proporção da área disponível na tela:

     tela 16:9                     → 640  (igual ao jogo de antes)
     tela mais larga que 16:9      → 360 × proporção  (ex.: 1363×550 → ~892; 21:9 → ~840)
     tela 16:10 (notebooks)        → 576  (a pista e o acostamento continuam inteiros: meia vista
                                           de 288 ≥ 287 do acostamento)
     tela mais quadrada que 16:10  → 576 e o canvas fica em 16:10 (sobra só em cima/embaixo)

   Como a escala vertical da câmera não muda, cada unidade lógica continua com o mesmo
   tamanho na tela nos dois eixos: carro, pista, obstáculos e HUD NÃO são esticados — a
   tela mais larga simplesmente mostra MAIS cenário e pista dos lados (campo de visão
   horizontal maior). Física, colisões e pontuação trabalham em unidades de mundo e não
   dependem da largura da vista.

   Todo desenho horizontal (centro da perspectiva, céu, terreno, atmosfera, HUD no canvas)
   lê VISTA.largura; GAME_WIDTH continua sendo a largura-base (640) do projeto original.
   Este arquivo só guarda a medida e a matemática; layout/responsivo.js a atualiza.
*/

const VISTA = {
  largura: GAME_WIDTH,          // largura lógica atual (de 576 a 1280)
  altura: GAME_HEIGHT,          // altura lógica (fixa)
  // 16:10: com 576 lógicos a pista inteira (kerb a 1,64 faixa = 287 px) ainda cabe; mais estreito cortaria a pista
  proporcaoMinima: 16 / 10,
  // 4:1 (1440 lógicos): cobre o monitor 32:9 (5120×1440) mesmo descontando a barra de cima; além disso sobram margens laterais
  proporcaoMaxima: 4,
  // Celular/tablet em pé (4.10.0): a vista fica mais estreita que alta. 9:21 (0,43) cobre os celulares
  // mais compridos; mais comprido que isso o canvas ganha faixas só em cima e embaixo
  proporcaoRetrato: 0.43,
  // Abaixo desta largura lógica a vista é "em pé": câmera mais afastada e HUD compacto
  larguraEmPe: 500,
  retrato: false,
  // Em pé o mundo sobe esta quantidade de unidades lógicas na tela: o carro fica mais alto, longe do polegar e
  // dos medidores (a estrada continua por baixo; ver renderizar em game/loop.js)
  subida: 0,
  subidaEmPe: 100,
};

// Largura lógica que preenche exatamente uma área de proporção "proporcao" (largura ÷ altura)
function larguraLogicaDaProporcao(proporcao) {
  if (!(proporcao > 0)) return GAME_WIDTH;

  // Em pé (mais alta que larga): vista estreita, de 0,43 a 1 da altura
  if (proporcao < 1) return VISTA.altura * Math.max(VISTA.proporcaoRetrato, proporcao);

  const p = Math.max(VISTA.proporcaoMinima, Math.min(VISTA.proporcaoMaxima, proporcao));

  return VISTA.altura * p;
}

// Fator de ampliação do campo de visão em relação ao jogo original (1 = 640 lógicos ou menos)
function fatorDeCampoDeVisao() {
  return Math.max(1, VISTA.largura / GAME_WIDTH);
}

// Troca a largura lógica. Devolve true se mudou. O desenho das camadas em cache (céu)
// depende da largura, então elas são refeitas na próxima vez.
function definirLarguraDaVista(largura) {
  const nova = larguraLogicaDaProporcao(largura / VISTA.altura);

  if (Math.abs(nova - VISTA.largura) < 1e-6) return false;

  VISTA.largura = nova;
  VISTA.retrato = nova < VISTA.larguraEmPe;
  VISTA.subida = VISTA.retrato ? VISTA.subidaEmPe : 0;
  if (typeof aplicarLarguraDaPista === "function") aplicarLarguraDaPista();   // a câmera depende da largura da vista
  if (typeof camadasCeu !== "undefined") camadasCeu = null;

  return true;
}
//@@ARQUIVO js/pista/perspectiva.js
/* js/pista/perspectiva.js
   Sistema central de perspectiva do Retro Turbo Racer.

   TODOS os módulos (pista, acostamentos, faixas, cenário, carros,
   partículas) projetam o mundo por aqui. Não existe outra fórmula
   de perspectiva no projeto.

   Modelo de mundo:
     - worldX: posição lateral em unidades de faixa (1 unidade = 1 faixa).
       A pista começa com 3 faixas (de -1,5 a +1,5) e alarga para 5 (de -2,5 a +2,5) depois
       de uma certa distância (pista/largura.js).
     - altura: unidades de faixa acima do asfalto.
     - z: distância da câmera. z = 1 corresponde à borda inferior da tela.

   Projeção:  escala s = 1 / z
     x_tela = centro(VISTA.largura / 2) + (worldX - camera.x + desvioLateral(z)) * CAMERA_SCALE * s
     y_tela = horizonte + s * (altura da tela abaixo do horizonte)
              - (altura + elevacaoRelativa(z)) * CAMERA_SCALE * s
   A pista converge para o ponto de fuga no horizonte, como numa
   câmera real.

   CURVAS E MORROS: desvioLateral(z) e elevacaoRelativa(z) vêm de
   js/pista/trajeto/perfil.js. Como TODO desenho passa por projX/projY,
   o traçado da estrada se aplica a pista, cenário e carros de uma vez.
*/

// =====================================================
// CONSTANTES DA CÂMERA
// =====================================================

const ROAD_HORIZON = 118;
const CAMERA_SCALE_BASE = 175;     // pixels por unidade de mundo em s = 1 (pista de 3 faixas)
let CAMERA_SCALE = CAMERA_SCALE_BASE;   // a câmera "se afasta" quando a pista alarga (pista/largura.js)
const LANE_COUNT_BASE = 3;
let LANE_COUNT = LANE_COUNT_BASE;       // vira 5 depois de uma certa distância (pista/largura.js)
const ROAD_HALF_WIDTH = LANE_COUNT_BASE / 2;

const Z_NEAR = 1;
const Z_FAR = 38;
const Z_MIN_DRAW = 0.6;       // abaixo disso já está fora da tela (em pé o mundo sobe até 100 unidades e mostra mais do chão)

// Altura da câmera em unidades de faixa (derivada da geometria).
const CAMERA_HEIGHT = (GAME_HEIGHT - ROAD_HORIZON) / CAMERA_SCALE;

// A câmera acompanha parcialmente o jogador, dando paralaxe real.
const CAMERA_FOLLOW = 0.4;
// x: deslocamento lateral seguindo o jogador
// giro: deslizamento do horizonte quando a pista curva ao longe (pixels)
const camera = { x: 0, giro: 0 };

// Geometria lateral da estrada (em unidades de mundo).
const ROAD = {
  half: ROAD_HALF_WIDTH,
  edgeLineOuter: 1.44,
  edgeLineInner: 1.37,
  kerbOuter: 1.64,
  shoulderOuter: 2.25,
  laneLine: 0.5,
  linhas: [-0.5, 0.5],     // divisórias entre as faixas (pista/largura.js as atualiza)
  extra: 0,                // quanto a pista alargou além das 3 faixas (cenário se afasta por isso)
};

// Linha de contato dos pneus do jogador com o asfalto (y lógico) e a
// profundidade correspondente. É a referência de colisão e de escala.
const PLAYER_GROUND_Y = GAME_HEIGHT - 20;
const PLAYER_Z = 1 / scaleAtY(PLAYER_GROUND_Y);

// =====================================================
// PROJEÇÃO
// =====================================================

function scaleAtY(y) {
  return (y - ROAD_HORIZON) / (GAME_HEIGHT - ROAD_HORIZON);
}

function projScale(z) {
  return Z_NEAR / Math.max(z, 0.05);
}

// y de um ponto do mundo na escala s, com altura h acima do asfalto
function projY(s, h = 0) {
  const z = Z_NEAR / s;

  return ROAD_HORIZON + s * (GAME_HEIGHT - ROAD_HORIZON)
    - (h + elevacaoRelativa(z)) * CAMERA_SCALE * s
    + termoDeArfagem(s);
}

// Inclinação da câmera nos morros: desloca o horizonte, mas é zero na
// profundidade do jogador, então o carro nunca "descola" do asfalto.
const ESCALA_DO_JOGADOR = Z_NEAR / PLAYER_Z;

function termoDeArfagem(s) {
  return perfil.arfagem * Math.max(0, 1 - s / ESCALA_DO_JOGADOR);
}

// Linha do horizonte na tela, já com a inclinação da câmera
function horizonteAtual() {
  return ROAD_HORIZON + perfil.arfagem;
}

function projX(worldX, s) {
  const z = Z_NEAR / s;

  return VISTA.largura / 2 + (worldX - camera.x + desvioLateral(z)) * CAMERA_SCALE * s;
}

// comprimento em pixels de uma medida do mundo na escala s
function projLen(len, s) {
  return len * CAMERA_SCALE * s;
}

// Fator de neblina por distância (0 perto, 1 no fundo)
function fogAmount(z, start = 10) {
  return Math.max(0, Math.min(1, (z - start) / (Z_FAR - start)));
}

// =====================================================
// JOGADOR NO MUNDO
// =====================================================

// px da câmera relativos ao jogador: a câmera segue CAMERA_FOLLOW do deslocamento
function atualizarCameraPeloJogador() {
  camera.x = player.worldX * CAMERA_FOLLOW;
}

// =====================================================
// FAIXAS (BANDAS) ALONGADAS NA PISTA
// =====================================================

// Percorre bandas de comprimento fixo no mundo, ancoradas na distância
// percorrida (por isso "rolam" em direção à câmera).
// callback(indiceAbsoluto, zPerto, zLonge)
function percorrerFaixas(comprimento, callback, zMax = Z_FAR) {
  const dist = gameState.worldDistance;
  let k = Math.floor((dist + Z_MIN_DRAW) / comprimento);

  for (;; k++) {
    const zA = k * comprimento - dist;
    if (zA >= zMax) break;

    const zB = zA + comprimento;
    if (zB <= Z_MIN_DRAW) continue;

    callback(k, Math.max(zA, Z_MIN_DRAW), Math.min(zB, zMax));
  }
}

// Preenche (com o fillStyle atual) o trecho do solo entre x0 e x1
// (unidades de mundo) e as profundidades zA (perto) e zB (longe).
//
// Em curvas e morros o trecho é dividido em fatias, desenhadas das mais
// distantes para as mais próximas, para acompanhar a forma da estrada.
function preencherFaixa(x0, x1, zA, zB) {
  const extensao = zB - zA;
  if (extensao <= 0) return;

  // Em pista reta e plana uma única fatia basta
  if (perfil.reta) {
    preencherFatia(x0, x1, zA, zB);
    return;
  }

  const passoMax = 1 + zA * 0.2;
  const fatias = Math.max(1, Math.ceil(extensao / passoMax));
  const dz = extensao / fatias;

  for (let k = fatias - 1; k >= 0; k--) {
    preencherFatia(x0, x1, zA + k * dz, zA + (k + 1) * dz);
  }
}

function preencherFatia(x0, x1, zA, zB) {
  const sA = projScale(zA);
  const sB = projScale(zB);

  const yA = projY(sA);
  const yB = projY(sB) - 0.6; // leve sobreposição evita fendas entre fatias

  // Atrás de um morro: só aparece a parte acima da linha de cobertura
  const cobertura = coberturaEm(zA);
  const cortar = yA > cobertura + 0.5;

  if (cortar) {
    if (yB >= cobertura) return;   // totalmente escondida

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, VISTA.largura, cobertura);
    ctx.clip();
  }

  ctx.beginPath();
  ctx.moveTo(projX(x0, sA), yA);
  ctx.lineTo(projX(x1, sA), yA);
  ctx.lineTo(projX(x1, sB), yB);
  ctx.lineTo(projX(x0, sB), yB);
  ctx.closePath();
  ctx.fill();

  if (cortar) ctx.restore();
}

// Um objeto em z cuja base está em yBase fica escondido atrás de um morro?
// Devolve a linha de corte (ou null se está totalmente visível).
function linhaDeCorteDoObjeto(z, yBase) {
  const cobertura = coberturaEm(z);

  return yBase > cobertura + 0.5 ? cobertura : null;
}

// Ruído determinístico estável (mesmo número → mesmo resultado).
function hash01(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// Utilitários de cor compartilhados por cenário e carros.
function hexParaRgb(hex) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3
    ? h.split("").map((c) => c + c).join("")
    : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function misturarCor(a, b, t) {
  const A = hexParaRgb(a);
  const B = hexParaRgb(b);
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * t)},${
    Math.round(A[1] + (B[1] - A[1]) * t)},${
    Math.round(A[2] + (B[2] - A[2]) * t)})`;
}

function clarearCor(hex, t) { return misturarCor(hex, "#ffffff", t); }
function escurecerCor(hex, t) { return misturarCor(hex, "#000000", t); }
//@@ARQUIVO js/pista/largura.js
/* js/pista/largura.js
   A pista começa com 3 faixas e vai ganhando mais duas a cada ETAPA: 5 faixas e depois 7.

   Como funciona (4.8.0, 7 faixas na 4.9.0):
     - Passada a distância de uma etapa (FAIXAS.etapas), a pista alarga aos poucos
       (FAIXAS.transicao quadros por etapa): as bordas, o acostamento e o cenário se afastam
       do centro e surgem as divisórias novas.
     - A câmera "se afasta" na mesma proporção (CAMERA_SCALE diminui, FAIXAS.zoom), senão a pista
       nova não cabe na tela. Os carros ficam menores, mas a hitbox (em unidades de mundo) não muda.
     - LANE_COUNT só sobe quando a transição daquela etapa termina: até lá tudo que surge usa as
       faixas antigas, então nada aparece fora do asfalto.
     - Reiniciar a partida volta para 3 faixas.
*/

const FAIXAS = {
  maximo: 7,
  // Distância (unidades de mundo) em que cada etapa começa a alargar (o nível 4 começa em 450)
  etapas: [
    { faixas: 5, distancia: 400 },
    { faixas: 7, distancia: 1100 },
  ],
  maximoEmPe: 5,     // celular em pé (vista estreita): no máximo 5 faixas
  transicao: 260,    // quadros (≈ 4 s) para a pista ganhar as duas faixas de uma etapa
  // Escala da câmera para cada total de faixas (1 = a de 3 faixas)
  zoom: { 3: 1, 5: 0.76, 7: 0.57 },
};

const AVISO_DA_PISTA = 130;   // quadros que o aviso fica na tela

const larguraDaPista = {
  faixas: LANE_COUNT_BASE,   // largura atual em faixas, contínua (3 → 5 → 7)
  avisadas: LANE_COUNT_BASE, // maior total de faixas que já foi avisado
};

// 0 → 1 suave (começa e termina devagar)
function suavizarLargura(t) {
  return t * t * (3 - 2 * t);
}

// Largura "de exibição": cada etapa de 2 faixas abre devagar no começo e no fim
function larguraSuave() {
  const bruta = larguraDaPista.faixas - LANE_COUNT_BASE;
  const etapa = Math.min(Math.floor(bruta / 2), (FAIXAS.maximo - LANE_COUNT_BASE) / 2 - 1);
  const fracao = Math.min(1, bruta / 2 - etapa);

  return LANE_COUNT_BASE + 2 * etapa + 2 * suavizarLargura(fracao);
}

// Escala da câmera para uma largura em faixas (interpola entre os totais de FAIXAS.zoom)
function zoomParaLargura(faixas) {
  const totais = Object.keys(FAIXAS.zoom).map(Number).sort((a, b) => a - b);

  for (let i = 0; i < totais.length - 1; i++) {
    const a = totais[i];
    const b = totais[i + 1];

    if (faixas <= b) {
      const t = (faixas - a) / (b - a);
      return FAIXAS.zoom[a] + (FAIXAS.zoom[b] - FAIXAS.zoom[a]) * Math.max(0, t);
    }
  }

  return FAIXAS.zoom[totais[totais.length - 1]];
}

// Aplica a largura atual na geometria da pista, na câmera e na contagem de faixas
function aplicarLarguraDaPista() {
  const exibida = larguraSuave();
  const extra = (exibida - LANE_COUNT_BASE) / 2;
  const metade = ROAD_HALF_WIDTH + extra;

  ROAD.half = metade;
  ROAD.extra = extra;
  ROAD.edgeLineOuter = metade - 0.06;
  ROAD.edgeLineInner = metade - 0.13;
  ROAD.kerbOuter = metade + 0.14;
  ROAD.shoulderOuter = metade + 0.75;

  // Divisórias: ±0,5 sempre; ±1,5 aparece quando passa de 3 faixas, ±2,5 quando passa de 5
  const linhas = [-0.5, 0.5];

  for (let j = 1; larguraDaPista.faixas > LANE_COUNT_BASE + 2 * (j - 1); j++) {
    linhas.unshift(-(j + 0.5));
    linhas.push(j + 0.5);
  }

  ROAD.linhas = linhas;

  if (VISTA.retrato) {
    // Em pé: a escala é a que faz a pista (de ponta a ponta) preencher a largura da vista na profundidade
    // do jogador; assim o carro é o maior possível com 3, 5 ou 7 faixas
    const ajuste = (VISTA.largura * 1.04) / (2 * metade * projScale(PLAYER_Z));

    CAMERA_SCALE = Math.min(CAMERA_SCALE_BASE, ajuste);
  } else {
    CAMERA_SCALE = CAMERA_SCALE_BASE * zoomParaLargura(exibida);
  }

  // Só conta a faixa nova quando a etapa terminou (3, 5 ou 7)
  LANE_COUNT = LANE_COUNT_BASE + 2 * Math.floor((larguraDaPista.faixas - LANE_COUNT_BASE) / 2 + 1e-9);
}

// Total de faixas que a distância atual pede
function faixasPedidasPelaDistancia() {
  let alvo = LANE_COUNT_BASE;

  FAIXAS.etapas.forEach((e) => {
    // Em pé não cabe pista de 7 faixas: o limite é FAIXAS.maximoEmPe
    if (gameState.worldDistance >= e.distancia && (!VISTA.retrato || e.faixas <= FAIXAS.maximoEmPe)) alvo = e.faixas;
  });

  return alvo;
}

// Chamado a cada quadro de jogo
function atualizarLarguraDaPista(dt) {
  if (gameState.avisoPista > 0) gameState.avisoPista -= dt;

  const alvo = faixasPedidasPelaDistancia();

  if (larguraDaPista.faixas >= alvo) return;

  larguraDaPista.faixas = Math.min(alvo, larguraDaPista.faixas + (2 * dt) / FAIXAS.transicao);

  if (alvo > larguraDaPista.avisadas) {
    larguraDaPista.avisadas = alvo;
    gameState.avisoPista = AVISO_DA_PISTA;
    gameState.avisoFaixas = alvo;
  }

  aplicarLarguraDaPista();
}

// Nova partida: volta para as 3 faixas
function reiniciarLarguraDaPista() {
  larguraDaPista.faixas = LANE_COUNT_BASE;
  larguraDaPista.avisadas = LANE_COUNT_BASE;

  aplicarLarguraDaPista();
}
//@@ARQUIVO js/pista/trajeto/tracado.js
/* js/pista/trajeto/tracado.js
   O TRAÇADO da estrada: onde há curvas e morros ao longo da distância.

   Este arquivo só responde a duas perguntas, para qualquer distância d
   percorrida:
     - curvaturaEm(d)  → quanto a pista curva ali  (+ direita, - esquerda)
     - elevacaoEm(d)   → quanto a pista sobe ali   (+ morro, - vale)

   O traçado é gerado sob demanda (infinito) e de forma determinística a
   partir de uma semente: cada partida sorteia uma estrada diferente.

   Curvas e morros são sequências INDEPENDENTES; por isso às vezes
   aparecem juntos (curva em subida) e às vezes separados.

   Quem transforma isso em desenho é js/pista/trajeto/perfil.js.
*/

// =====================================================
// AJUSTES (mexa aqui para mudar o "caráter" da estrada)
// =====================================================

const TRACADO = {
  semente: 0,

  // Trecho inicial reto, para o jogador se acostumar
  inicioReto: 55,
  inicioPlano: 40,

  // Curvatura máxima por tipo de curva (unidades de mundo por z²)
  curvaSuave: [0.008, 0.013],
  curvaMedia: [0.014, 0.020],
  curvaFechada: [0.021, 0.029],

  // Altura dos morros e comprimento (unidades de mundo)
  alturaMorro: [2.2, 5.0],
  comprimentoMorro: [50, 95],

  // A estrada fica mais intensa conforme a distância, até este valor
  distanciaDificuldadeMax: 700,
};

const TRACADO_CURVAS = [];   // { inicio, fim, curvatura }  (curvatura 0 = reta)
const TRACADO_COLINAS = [];  // { inicio, fim, altura }     (altura 0 = plano)

// =====================================================
// GERAÇÃO
// =====================================================

// Sorteia uma nova estrada (chamado ao iniciar cada partida)
function reiniciarTracado(semente = Math.random() * 1000) {
  TRACADO.semente = semente;
  TRACADO_CURVAS.length = 0;
  TRACADO_COLINAS.length = 0;
}

// 0.45 no começo → 1 após a distância máxima
function escalaDeDificuldade(distancia) {
  return Math.min(1, 0.45 + (distancia / TRACADO.distanciaDificuldadeMax) * 0.55);
}

function sortear(faixa, t) {
  return faixa[0] + (faixa[1] - faixa[0]) * t;
}

function adicionarSecaoDeCurva() {
  const i = TRACADO_CURVAS.length;
  const anterior = TRACADO_CURVAS[i - 1];
  const inicio = anterior ? anterior.fim : 0;
  const s = TRACADO.semente + i * 7.31;

  let comprimento;
  let curvatura = 0;

  if (!anterior) {
    comprimento = TRACADO.inicioReto;
  } else if (anterior.curvatura !== 0) {
    // Depois de uma curva vem uma reta (às vezes bem curta: curva em "S")
    comprimento = 12 + hash01(s) * 70;
  } else {
    comprimento = 55 + hash01(s + 1) * 60;

    const tipo = hash01(s + 2);
    const faixa = tipo < 0.5 ? TRACADO.curvaSuave
      : tipo < 0.8 ? TRACADO.curvaMedia
        : TRACADO.curvaFechada;

    const direcao = hash01(s + 4) > 0.5 ? 1 : -1;

    curvatura = direcao * sortear(faixa, hash01(s + 3)) * escalaDeDificuldade(inicio);
  }

  TRACADO_CURVAS.push({ inicio, fim: inicio + comprimento, curvatura });
}

function adicionarSecaoDeMorro() {
  const i = TRACADO_COLINAS.length;
  const anterior = TRACADO_COLINAS[i - 1];
  const inicio = anterior ? anterior.fim : 0;
  const s = TRACADO.semente + 500 + i * 5.77;

  let comprimento;
  let altura = 0;

  if (!anterior) {
    comprimento = TRACADO.inicioPlano;
  } else if (anterior.altura !== 0) {
    comprimento = 25 + hash01(s) * 70;   // trecho plano entre morros
  } else {
    comprimento = sortear(TRACADO.comprimentoMorro, hash01(s + 1));

    // 65% morros (sobe e desce), 35% vales (desce e sobe)
    const sinal = hash01(s + 2) < 0.65 ? 1 : -1;

    altura = sinal * sortear(TRACADO.alturaMorro, hash01(s + 3))
      * Math.min(1, 0.5 + inicio / 600);
  }

  TRACADO_COLINAS.push({ inicio, fim: inicio + comprimento, altura });
}

// Garante que o traçado existe pelo menos até a distância informada
function garantirTracadoAte(distancia) {
  while (!TRACADO_CURVAS.length || TRACADO_CURVAS[TRACADO_CURVAS.length - 1].fim < distancia) {
    adicionarSecaoDeCurva();
  }

  while (!TRACADO_COLINAS.length || TRACADO_COLINAS[TRACADO_COLINAS.length - 1].fim < distancia) {
    adicionarSecaoDeMorro();
  }
}

// =====================================================
// CONSULTAS
// =====================================================

// Busca binária: seção que contém a distância d
function buscarSecao(lista, d) {
  let a = 0;
  let b = lista.length - 1;

  while (a < b) {
    const meio = (a + b + 1) >> 1;
    if (lista[meio].inicio <= d) a = meio;
    else b = meio - 1;
  }

  return lista[a];
}

function suavizar(a, b, t) {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}

// Curvatura da pista na distância d. Cada curva entra e sai suavemente
// (rampa de 30% no início e no fim), sem "quebras" bruscas no volante.
function curvaturaEm(d) {
  if (d < 0) return 0;

  garantirTracadoAte(d + 5);

  const secao = buscarSecao(TRACADO_CURVAS, d);
  if (secao.curvatura === 0) return 0;

  const t = (d - secao.inicio) / (secao.fim - secao.inicio);
  const envelope = suavizar(0, 0.3, t) * (1 - suavizar(0.7, 1, t));

  return secao.curvatura * envelope;
}

// Altura do chão na distância d: um morro é uma lombada suave
// (sen²) que começa e termina no plano.
function elevacaoEm(d) {
  if (d < 0) return 0;

  garantirTracadoAte(d + 5);

  const secao = buscarSecao(TRACADO_COLINAS, d);
  if (secao.altura === 0) return 0;

  const t = (d - secao.inicio) / (secao.fim - secao.inicio);
  const seno = Math.sin(Math.PI * t);

  return secao.altura * seno * seno;
}
//@@ARQUIVO js/pista/trajeto/perfil.js
/* js/pista/trajeto/perfil.js
   O PERFIL da estrada visto da câmera, recalculado a cada quadro.

   Pega o traçado (tracado.js) e monta tabelas por profundidade z:
     - desvio[]    quanto a pista se desloca para o lado em z (curvas)
     - elevacao[]  quanto o chão está mais alto/baixo que o carro em z (morros)
     - cobertura[] linha da tela acima da qual ainda se enxerga o chão
                   (o que fica abaixo dela está escondido atrás de um morro)

   perspectiva.js consulta estas tabelas em projX() e projY(): por isso
   pista, acostamentos, cenário e carros acompanham curvas e morros sem
   nenhum cálculo extra.

   No carro do jogador (z = PLAYER_Z) o desvio é sempre 0: a câmera "gira"
   junto com a estrada, então controles e colisões continuam iguais.
*/

const PERFIL_PASSO = 0.25;     // distância entre amostras da tabela
const PERFIL_IP = 3;           // amostras antes do jogador (z menor que PLAYER_Z)
const PERFIL_Z_MAX = 64;
const PERFIL_Z0 = PLAYER_Z - PERFIL_IP * PERFIL_PASSO;
const PERFIL_N = PERFIL_IP + Math.ceil((PERFIL_Z_MAX - PLAYER_Z) / PERFIL_PASSO) + 2;

const perfil = {
  desvio: new Float32Array(PERFIL_N),
  elevacao: new Float32Array(PERFIL_N),
  cobertura: new Float32Array(PERFIL_N),

  // true quando a pista visível é reta e plana (dispensa cálculos extras)
  reta: true,

  // Inclinação da câmera em pixels: sobe a rampa → horizonte desce
  arfagem: 0,
};

// Quanto a inclinação da rampa vira pixels de arfagem
const PERFIL_ARFAGEM_FATOR = 80;

// =====================================================
// ATUALIZAÇÃO (uma vez por quadro)
// =====================================================

function atualizarPerfil() {
  const d = gameState.worldDistance;

  const ip = PERFIL_IP;
  const passo = PERFIL_PASSO;

  // ----- Curvas: integra a curvatura duas vezes a partir do jogador -----
  // inclinação = ∫ curvatura dz     desvio = ∫ inclinação dz
  perfil.desvio[ip] = 0;

  let inclinacao = 0;

  for (let i = ip + 1; i < PERFIL_N; i++) {
    const zMeio = PLAYER_Z + (i - ip - 0.5) * passo;
    const c = curvaturaEm(d + zMeio);

    perfil.desvio[i] = perfil.desvio[i - 1] + inclinacao * passo + 0.5 * c * passo * passo;
    inclinacao += c * passo;
  }

  // Antes do jogador (fora da tela): continua a parábola
  const c0 = curvaturaEm(d + PLAYER_Z);

  for (let i = 0; i < ip; i++) {
    const dz = (i - ip) * passo;
    perfil.desvio[i] = 0.5 * c0 * dz * dz;
  }

  // ----- Morros: altura do chão relativa ao carro -----
  const alturaDoJogador = elevacaoEm(d + PLAYER_Z);

  for (let i = 0; i < PERFIL_N; i++) {
    perfil.elevacao[i] = elevacaoEm(d + PERFIL_Z0 + i * passo) - alturaDoJogador;
  }

  // ----- Arfagem: a câmera acompanha a inclinação da rampa -----
  const dJogador = d + PLAYER_Z;
  const rampa = (elevacaoEm(dJogador + 1) - elevacaoEm(dJogador - 1)) / 2;

  perfil.arfagem = rampa * PERFIL_ARFAGEM_FATOR;

  // ----- Cobertura: o que um morro mais próximo esconde -----
  let maiorAltura = 0;
  let curvou = false;
  let cobertura = Infinity;

  for (let i = 0; i < PERFIL_N; i++) {
    const z = PERFIL_Z0 + i * passo;
    const s = Z_NEAR / z;

    const yDoChao = ROAD_HORIZON + s * (GAME_HEIGHT - ROAD_HORIZON)
      - perfil.elevacao[i] * CAMERA_SCALE * s + termoDeArfagem(s);

    cobertura = Math.min(cobertura, yDoChao);
    perfil.cobertura[i] = cobertura;

    if (z < Z_FAR + 6) {
      maiorAltura = Math.max(maiorAltura, Math.abs(perfil.elevacao[i]));
      curvou = curvou || Math.abs(perfil.desvio[i]) > 0.02;
    }
  }

  perfil.reta = !curvou && maiorAltura < 0.02;
}

// =====================================================
// CONSULTAS (usadas pela projeção)
// =====================================================

function interpolarPerfil(tabela, z) {
  let f = (z - PERFIL_Z0) / PERFIL_PASSO;

  if (f < 0) f = 0;
  if (f > PERFIL_N - 1.001) f = PERFIL_N - 1.001;

  const i = f | 0;

  return tabela[i] + (tabela[i + 1] - tabela[i]) * (f - i);
}

// Deslocamento lateral da pista em z (+ direita)
function desvioLateral(z) {
  return interpolarPerfil(perfil.desvio, z);
}

// Altura do chão em z em relação ao carro (+ mais alto)
function elevacaoRelativa(z) {
  return interpolarPerfil(perfil.elevacao, z);
}

// Linha da tela abaixo da qual o chão em z está escondido por um morro
function coberturaEm(z) {
  const f = (z - PERFIL_Z0) / PERFIL_PASSO;
  const i = Math.max(0, Math.min(PERFIL_N - 1, Math.floor(f)));

  return perfil.cobertura[i];
}

// =====================================================
// GIRO DO HORIZONTE
// =====================================================

// Quando a pista faz curva ao longe, céu e montanhas deslizam para o lado
// oposto, como numa câmera que acompanha a estrada. Suavizado e limitado.
function atualizarGiroDoHorizonte(dt) {
  const alvo = Math.max(-100, Math.min(100, desvioLateral(30) * 9));

  camera.giro += (alvo - camera.giro) * 0.04 * dt;
}
//@@ARQUIVO js/pista/ceu.js
// js/pista/ceu.js
// Céu, sol, nuvens, montanhas e mata distante.
// As camadas estáticas são pré-renderizadas uma única vez em canvases
// auxiliares e deslocadas com paralaxe (acompanham a câmera lateral).

const CEU_LARGURA_BASE = 900;     // largura das camadas na vista de 640 (260 a mais que a tela, para o paralaxe)
const CEU_FOLGA_PARALAXE = 260;
const CEU_ALTURA = ROAD_HORIZON + 14;

// As camadas são sempre mais largas que a tela, para o paralaxe: acompanham a largura da vista
function larguraDoCeu() {
  return Math.max(CEU_LARGURA_BASE, Math.ceil(VISTA.largura + CEU_FOLGA_PARALAXE));
}

let camadasCeu = null;

function criarCamada(largura, altura) {
  const c = document.createElement("canvas");
  c.width = Math.round(largura * RENDER_SCALE);
  c.height = Math.round(altura * RENDER_SCALE);

  const x = c.getContext("2d");
  x.scale(RENDER_SCALE, RENDER_SCALE);

  return { canvas: c, ctx: x };
}

// =====================================================
// CONSTRUÇÃO DAS CAMADAS
// =====================================================

function construirCamadasCeu() {
  camadasCeu = {
    fundo: construirFundoCeu(),
    montanhasLonge: construirMontanhas({
      semente: 11, base: ROAD_HORIZON - 4, altura: 74, ruido: 0.55,
      corTopo: "#8da0c6", corBase: "#c3cfdf", neve: true, brilho: 0.20,
    }),
    montanhasPerto: construirMontanhas({
      semente: 29, base: ROAD_HORIZON + 2, altura: 46, ruido: 0.8,
      corTopo: "#5f7f9a", corBase: "#8fb0b3", neve: false, brilho: 0.16,
    }),
    mata: construirMataDistante(),
    nuvens: construirNuvens(),
  };
}

function construirFundoCeu() {
  const largura = larguraDoCeu();
  const { canvas: c, ctx: x } = criarCamada(largura, CEU_ALTURA);

  const g = x.createLinearGradient(0, 0, 0, ROAD_HORIZON + 6);
  g.addColorStop(0, "#0d56a2");
  g.addColorStop(0.35, "#2f8bd6");
  g.addColorStop(0.7, "#8fd0f0");
  g.addColorStop(1, "#f7e6bd");
  x.fillStyle = g;
  x.fillRect(0, 0, largura, CEU_ALTURA);

  // Brilho do sol baixo, do lado direito
  const sx = largura / 2 + 190;
  const sy = ROAD_HORIZON - 52;

  const halo = x.createRadialGradient(sx, sy, 4, sx, sy, 150);
  halo.addColorStop(0, "rgba(255,246,204,0.95)");
  halo.addColorStop(0.18, "rgba(255,232,160,0.55)");
  halo.addColorStop(0.55, "rgba(255,200,120,0.16)");
  halo.addColorStop(1, "rgba(255,200,120,0)");
  x.fillStyle = halo;
  x.fillRect(0, 0, largura, CEU_ALTURA);

  x.fillStyle = "#fff7d6";
  x.beginPath();
  x.arc(sx, sy, 17, 0, Math.PI * 2);
  x.fill();

  return c;
}

// Cordilheira procedural com facetas iluminadas pelo sol (à direita)
function construirMontanhas(o) {
  const largura = larguraDoCeu();
  const { canvas: c, ctx: x } = criarCamada(largura, CEU_ALTURA);

  const passo = 10;
  const pontos = [];

  for (let px = -passo; px <= largura + passo; px += passo) {
    // relativo à largura-base: picos com o mesmo tamanho em qualquer largura de vista
    const t = px / CEU_LARGURA_BASE;
    const r =
      Math.sin(t * 9.1 + o.semente) * 0.5 +
      Math.sin(t * 21.3 + o.semente * 2.1) * 0.28 * o.ruido +
      Math.sin(t * 47.7 + o.semente * 3.7) * 0.12 * o.ruido +
      hash01(px * 0.17 + o.semente) * 0.14 * o.ruido;

    pontos.push({ x: px, y: o.base - (0.55 + r * 0.6) * o.altura });
  }

  const topo = Math.min(...pontos.map((p) => p.y));

  // Silhueta
  const g = x.createLinearGradient(0, topo, 0, o.base + 4);
  g.addColorStop(0, o.corTopo);
  g.addColorStop(1, o.corBase);
  x.fillStyle = g;

  x.beginPath();
  x.moveTo(pontos[0].x, o.base + 6);
  pontos.forEach((p) => x.lineTo(p.x, p.y));
  x.lineTo(pontos[pontos.length - 1].x, o.base + 6);
  x.closePath();
  x.fill();

  // Facetas: encosta voltada ao sol clareia, a oposta escurece
  for (let i = 0; i < pontos.length - 1; i++) {
    const a = pontos[i];
    const b = pontos[i + 1];
    const inclinacao = (b.y - a.y) / passo;

    const luz = inclinacao > 0;
    const forca = Math.min(1, Math.abs(inclinacao) * 0.9);

    const fy = (a.y + b.y) / 2;
    const f = x.createLinearGradient(0, fy, 0, o.base);
    const cor = luz ? "255,244,214" : "20,30,60";
    const alfa = (luz ? o.brilho : 0.22) * forca;

    f.addColorStop(0, `rgba(${cor},${alfa})`);
    f.addColorStop(1, `rgba(${cor},0)`);
    x.fillStyle = f;

    x.beginPath();
    x.moveTo(a.x, a.y);
    x.lineTo(b.x, b.y);
    x.lineTo(b.x, o.base);
    x.lineTo(a.x, o.base);
    x.closePath();
    x.fill();
  }

  // Neve nos picos mais altos
  if (o.neve) {
    x.fillStyle = "rgba(250,252,255,0.92)";

    for (let i = 1; i < pontos.length - 1; i++) {
      const p = pontos[i];
      const alto = p.y < topo + o.altura * 0.28;
      const pico = p.y <= pontos[i - 1].y && p.y <= pontos[i + 1].y;

      if (alto && pico) {
        const d = 8 + (topo + o.altura * 0.28 - p.y) * 0.5;

        x.beginPath();
        x.moveTo(p.x, p.y);
        x.lineTo(p.x + d * 0.8, p.y + d * 0.9);
        x.lineTo(p.x + d * 0.35, p.y + d * 0.6);
        x.lineTo(p.x, p.y + d * 1.1);
        x.lineTo(p.x - d * 0.4, p.y + d * 0.65);
        x.lineTo(p.x - d * 0.85, p.y + d * 0.9);
        x.closePath();
        x.fill();
      }
    }
  }

  return c;
}

// Linha de árvores no horizonte
function construirMataDistante() {
  const largura = larguraDoCeu();
  const { canvas: c, ctx: x } = criarCamada(largura, CEU_ALTURA);

  for (let camada = 0; camada < 2; camada++) {
    const base = ROAD_HORIZON + 1 + camada * 2;
    const cor = camada === 0 ? "#3f6a48" : "#2f5a3b";
    const luz = camada === 0 ? "#5d8d58" : "#4a7a4b";

    for (let px = -8; px < largura + 8; px += 5 + camada) {
      const h = 6 + hash01(px * 0.31 + camada * 7) * 9;
      const r = 3.2 + hash01(px * 0.77 + camada) * 3;

      x.fillStyle = cor;
      x.beginPath();
      x.ellipse(px, base - h * 0.5, r, h * 0.6, 0, 0, Math.PI * 2);
      x.fill();

      x.fillStyle = luz;
      x.beginPath();
      x.ellipse(px + r * 0.35, base - h * 0.62, r * 0.45, h * 0.3, 0, 0, Math.PI * 2);
      x.fill();
    }
  }

  return c;
}

function construirNuvens() {
  const larguraTotal = larguraDoCeu() + CEU_FOLGA_PARALAXE;
  const { canvas: c, ctx: x } = criarCamada(larguraTotal, 110);

  const base = [
    [70, 38, 1.0], [250, 20, 0.75], [420, 58, 0.9],
    [610, 26, 1.1], [790, 52, 0.7], [980, 30, 0.95],
  ];

  // Padrão de 1160 px repetido até cobrir a camada (vista de 640: uma só volta, igual a antes)
  const periodo = CEU_LARGURA_BASE + CEU_FOLGA_PARALAXE;
  const definicoes = [];

  for (let volta = 0; volta * periodo < larguraTotal; volta++) {
    base.forEach(([cx, cy, esc]) => {
      if (volta === 0 || cx + volta * periodo < larguraTotal + 60) {
        definicoes.push([cx + volta * periodo, volta === 0 ? cy : 20 + ((cy + volta * 17) % 40), esc]);
      }
    });
  }

  definicoes.forEach(([cx, cy, esc]) => {
    x.save();
    x.translate(cx, cy);
    x.scale(esc, esc);

    // base sombreada (azulada)
    x.fillStyle = "rgba(120,150,190,0.30)";
    x.beginPath();
    x.ellipse(0, 12, 40, 8, 0, 0, Math.PI * 2);
    x.fill();

    // corpo
    const blobs = [[-26, 4, 15], [-8, -6, 19], [14, -2, 17], [30, 6, 13], [2, 6, 18]];

    x.fillStyle = "rgba(255,255,255,0.93)";
    blobs.forEach(([bx, by, br]) => {
      x.beginPath();
      x.arc(bx, by, br, 0, Math.PI * 2);
      x.fill();
    });

    // realce quente do lado do sol
    x.fillStyle = "rgba(255,238,200,0.55)";
    blobs.forEach(([bx, by, br]) => {
      x.beginPath();
      x.arc(bx + br * 0.28, by - br * 0.3, br * 0.62, 0, Math.PI * 2);
      x.fill();
    });

    x.restore();
  });

  return c;
}

// =====================================================
// DESENHO
// =====================================================

// alturaExtra estica a camada para baixo (usado pelo gradiente do céu)
function drawLayer(img, deslocamento, alturaExtra = 0) {
  ctx.drawImage(
    img,
    0, 0, img.width, img.height,
    -(larguraDoCeu() - VISTA.largura) / 2 - deslocamento, 0,
    img.width / RENDER_SCALE, img.height / RENDER_SCALE + alturaExtra
  );
}

function drawSky() {
  if (!camadasCeu) construirCamadasCeu();

  // Morros: o céu desce/sobe junto com o horizonte. O gradiente do céu é
  // esticado para cobrir o topo que a descida expõe; o resto só se desloca.
  // cam:  a câmera lateral gera paralaxe (longe desloca menos)
  // giro: quando a pista curva, o horizonte desliza para o lado oposto
  const arfagem = perfil.arfagem;
  const cam = camera.x * CAMERA_SCALE;
  const giro = camera.giro;

  drawLayer(camadasCeu.fundo, cam * 0.01 + giro * 0.15, Math.max(0, arfagem));

  ctx.save();
  ctx.translate(0, arfagem);

  // Nuvens derivam lentamente com a distância percorrida
  const deriva = (gameState.worldDistance * 0.9) % (larguraDoCeu() + CEU_FOLGA_PARALAXE);
  const nuvens = camadasCeu.nuvens;
  const largNuvens = nuvens.width / RENDER_SCALE;
  const desloc = deriva + cam * 0.03 + giro * 0.25;

  ctx.drawImage(nuvens, -desloc, 0, largNuvens, nuvens.height / RENDER_SCALE);
  ctx.drawImage(nuvens, largNuvens - desloc, 0, largNuvens, nuvens.height / RENDER_SCALE);

  drawLayer(camadasCeu.montanhasLonge, cam * 0.04 + giro * 0.45);
  drawLayer(camadasCeu.montanhasPerto, cam * 0.09 + giro * 0.7);
  drawLayer(camadasCeu.mata, cam * 0.16 + giro);

  ctx.restore();
}

// Em pé o mundo sobe (VISTA.subida): a faixa que sobra no topo recebe o azul mais alto do céu
function desenharTopoDoCeuEmPe() {
  ctx.fillStyle = "#0d56a2";
  ctx.fillRect(0, 0, VISTA.largura, VISTA.subida + 2);
}
//@@ARQUIVO js/pista/terreno.js
// js/pista/terreno.js
// Terreno lateral: campos em perspectiva (manta de retalhos), cercas vivas
// e tufos de grama. Tudo projetado pela perspectiva central.

const TERRENO_BANDA = 3;                 // comprimento das faixas do gramado
const TERRENO_CELULAS = [2.25, 5, 9, 15, 24, 40, 90]; // limites laterais dos campos

const CORES_CAMPO = [
  "#4f9040", "#478636", "#5a9a43", "#3f7c34",
  "#62994a", "#7a9b45", "#8fa24a", "#a89a48", "#5d6f3a",
];

function drawTerrain() {
  ctx.save();

  const horizonte = horizonteAtual();
  const altura = GAME_HEIGHT - horizonte;

  // Base: do verde enevoado do horizonte ao verde profundo perto da câmera
  const solo = ctx.createLinearGradient(0, horizonte, 0, GAME_HEIGHT + VISTA.subida);
  solo.addColorStop(0, "#8cac62");
  solo.addColorStop(0.3, "#58903f");
  solo.addColorStop(1, "#356b2e");
  ctx.fillStyle = solo;
  ctx.fillRect(0, horizonte, VISTA.largura, altura + VISTA.subida);

  desenharCamposEmPerspectiva();
  desenharCercasVivas();
  desenharTufosDeGrama();

  ctx.restore();
}

// =====================================================
// CAMPOS (retalhos de cultivo que rolam com a pista)
// =====================================================

function desenharCamposEmPerspectiva() {
  percorrerFaixas(TERRENO_BANDA, (k, zA, zB) => {
    const neblina = fogAmount(zA, 8);
    ctx.globalAlpha = 1 - neblina * 0.55;

    for (let lado = -1; lado <= 1; lado += 2) {
      for (let c = 0; c < TERRENO_CELULAS.length - 1; c++) {
        const semente = (k * 0.37 + 1) + c * 5.13 + lado * 17.7;
        const base = CORES_CAMPO[Math.floor(hash01(semente) * CORES_CAMPO.length)];

        // Faixas alternadas escurecem ligeiramente — sensação de aragem/arado
        ctx.fillStyle = k % 2 === 0 ? base : escurecerCor(base, 0.07);

        preencherFaixa(
          lado * TERRENO_CELULAS[c], lado * TERRENO_CELULAS[c + 1], zA, zB
        );
      }
    }
  });

  ctx.globalAlpha = 1;
}

// Cercas vivas escuras que separam os campos e fogem para o horizonte
function desenharCercasVivas() {
  for (let lado = -1; lado <= 1; lado += 2) {
    for (let c = 1; c < TERRENO_CELULAS.length - 1; c++) {
      const x = TERRENO_CELULAS[c];

      ctx.fillStyle = "rgba(22,58,28,0.55)";
      preencherFaixa(lado * (x + ROAD.extra - 0.09), lado * (x + ROAD.extra + 0.09), Z_MIN_DRAW, Z_FAR);
    }
  }
}

// =====================================================
// TUFOS DE GRAMA (textura de alta frequência)
// =====================================================

function desenharTufosDeGrama() {
  ctx.lineCap = "round";

  const escuros = [];
  const claros = [];
  const fov = fatorDeCampoDeVisao();

  percorrerFaixas(TERRENO_BANDA, (k, zA, zB) => {
    if (zA > 15) return;

    // Vista mais larga que 640: mais tufos e alcance lateral maior (mesma densidade por área)
    const quantidade = Math.ceil(9 * fov);

    for (let i = 0; i < quantidade; i++) {
      const sem = k * 9.7 + i * 3.1;
      const lado = hash01(sem) > 0.5 ? 1 : -1;
      const x = lado * (2.6 + ROAD.extra + hash01(sem + 1) * 7 * fov);
      const z = zA + hash01(sem + 2) * (zB - zA);
      const s = projScale(z);

      const px = projX(x, s);
      const py = projY(s);

      if (px < -10 || px > VISTA.largura + 10) continue;

      const comp = projLen(0.2 + hash01(sem + 3) * 0.16, s);

      (i % 3 === 0 ? claros : escuros).push(px, py, comp);
    }
  });

  [[escuros, "rgba(20,60,28,0.5)"], [claros, "rgba(190,215,110,0.45)"]]
    .forEach(([lista, cor]) => {
      ctx.strokeStyle = cor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();

      for (let i = 0; i < lista.length; i += 3) {
        const [x, y, h] = [lista[i], lista[i + 1], lista[i + 2]];
        ctx.moveTo(x, y);
        ctx.lineTo(x - h * 0.25, y - h);
        ctx.moveTo(x + h * 0.15, y);
        ctx.lineTo(x + h * 0.35, y - h * 0.8);
      }

      ctx.stroke();
    });
}
//@@ARQUIVO js/pista/acostamento.js
// js/pista/acostamento.js
// Zebrado (rumble strips), acostamento de cascalho e borda do gramado.

const ACOSTAMENTO_BANDA = 2.4;
const ZEBRADO_BANDA = 0.9;

function drawShoulders() {
  ctx.save();

  for (let lado = -1; lado <= 1; lado += 2) {
    desenharAcostamento(lado);
    desenharZebrado(lado);
    desenharBordaGrama(lado);
  }

  ctx.restore();
}

function desenharAcostamento(lado) {
  // Cascalho / terra batida
  ctx.fillStyle = "#b09a74";
  preencherFaixa(
    lado * ROAD.kerbOuter, lado * ROAD.shoulderOuter, Z_MIN_DRAW, Z_FAR
  );

  percorrerFaixas(ACOSTAMENTO_BANDA, (k, zA, zB) => {
    ctx.globalAlpha = 1 - fogAmount(zA, 8) * 0.8;

    // faixas alternadas ligeiramente mais escuras
    if (k % 2 === 0) {
      ctx.fillStyle = "rgba(90,70,40,0.14)";
      preencherFaixa(lado * ROAD.kerbOuter, lado * ROAD.shoulderOuter, zA, zB);
    }

    // pedrinhas
    if (zA < 14) {
      for (let i = 0; i < 5; i++) {
        const sem = k * 5.3 + i * 2.9 + lado * 40;
        const x = lado * (ROAD.kerbOuter + 0.06 + hash01(sem) * 0.5);
        const z = zA + hash01(sem + 1) * (zB - zA);
        const s = projScale(z);
        const tam = Math.max(0.6, projLen(0.03 + hash01(sem + 2) * 0.03, s));

        ctx.fillStyle = hash01(sem + 3) > 0.5
          ? "rgba(255,248,225,0.5)" : "rgba(60,45,25,0.45)";
        ctx.fillRect(projX(x, s), projY(s), tam * 1.4, tam);
      }
    }
  });

  ctx.globalAlpha = 1;
}

// Zebrado vermelho e branco colado à pista
function desenharZebrado(lado) {
  percorrerFaixas(ZEBRADO_BANDA, (k, zA, zB) => {
    ctx.globalAlpha = 1 - fogAmount(zA, 9) * 0.75;
    ctx.fillStyle = k % 2 === 0 ? "#d62840" : "#f3efe4";
    preencherFaixa(lado * ROAD.half, lado * ROAD.kerbOuter, zA, zB);
  });

  ctx.globalAlpha = 1;

  // Sombra fina do meio-fio, dá relevo à borda
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  preencherFaixa(
    lado * (ROAD.kerbOuter - 0.025), lado * (ROAD.kerbOuter + 0.03),
    Z_MIN_DRAW, Z_FAR
  );
}

function desenharBordaGrama(lado) {
  ctx.fillStyle = "rgba(40,85,35,0.65)";
  preencherFaixa(
    lado * ROAD.shoulderOuter, lado * (ROAD.shoulderOuter + 0.22),
    Z_MIN_DRAW, Z_FAR
  );
}
//@@ARQUIVO js/pista/marcadores.js
// js/pista/marcadores.js
// Marcações pintadas e refletores no asfalto (olhos-de-gato).

function drawRoadMarkers() {
  ctx.save();

  // Olhos-de-gato entre os traços das linhas: forte pista de velocidade
  percorrerFaixas(PERIODO_TRACEJADO, (k) => {
    const z = k * PERIODO_TRACEJADO - gameState.worldDistance + 2.3;

    if (z < Z_MIN_DRAW || z > 20) return;

    const s = projScale(z);
    const y = projY(s);
    const w = Math.max(1, projLen(0.045, s));
    const h = Math.max(0.8, projLen(0.025, s));

    ROAD.linhas.forEach((x) => {
      ctx.fillStyle = "rgba(255,214,70,0.95)";
      ctx.fillRect(projX(x, s) - w / 2, y - h, w, h);

      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.fillRect(projX(x, s) - w / 4, y - h, w / 2, h / 2);
    });
  });

  ctx.restore();
}
//@@ARQUIVO js/pista/asfalto.js
// js/pista/asfalto.js
// Asfalto, textura, marcas de pneu, faixas e linhas de borda.

const ASFALTO_BANDA = 2.4;
const PERIODO_TRACEJADO = 3.2;
const COMPRIMENTO_TRACO = 1.4;

function drawRoad() {
  ctx.save();

  desenharBaseAsfalto();
  desenharMarcasDePneu();
  desenharRemendos();
  desenharRuidoAsfalto();
  desenharLinhasDeBorda();
  desenharFaixas();

  if (typeof drawRoadMarkers === "function") {
    drawRoadMarkers();
  }

  ctx.restore();
}

// Asfalto com bandas alternadas e brilho central
function desenharBaseAsfalto() {
  ctx.fillStyle = "#343a42";
  preencherFaixa(-ROAD.half, ROAD.half, Z_MIN_DRAW, Z_FAR);

  percorrerFaixas(ASFALTO_BANDA, (k, zA, zB) => {
    if (k % 2 === 0) return;

    ctx.globalAlpha = 1 - fogAmount(zA, 8) * 0.85;
    ctx.fillStyle = "#3c424b";
    preencherFaixa(-ROAD.half, ROAD.half, zA, zB);
  });

  ctx.globalAlpha = 1;

  // Reflexo suave do sol no centro da pista
  ctx.fillStyle = "rgba(255,244,214,0.045)";
  preencherFaixa(-0.8, 0.8, Z_MIN_DRAW, Z_FAR);
}

// Faixas escuras de borracha onde as rodas passam em cada faixa
function desenharMarcasDePneu() {
  ctx.fillStyle = "rgba(10,12,16,0.16)";

  for (let faixa = -1; faixa <= 1; faixa++) {
    [-0.24, 0.24].forEach((deslocamento) => {
      const x = faixa + deslocamento;
      preencherFaixa(x - 0.07, x + 0.07, Z_MIN_DRAW, Z_FAR);
    });
  }
}

// Remendos e manchas no asfalto
function desenharRemendos() {
  percorrerFaixas(7, (k, zA, zB) => {
    if (zA > 22) return;

    const sem = k * 4.37;
    if (hash01(sem) < 0.45) return;

    const x = (hash01(sem + 1) - 0.5) * 2.4;
    const largura = 0.35 + hash01(sem + 2) * 0.5;
    const z0 = zA + hash01(sem + 3) * (zB - zA) * 0.6;

    ctx.fillStyle = hash01(sem + 4) > 0.5
      ? "rgba(10,12,16,0.28)" : "rgba(80,86,95,0.30)";

    preencherFaixa(x - largura / 2, x + largura / 2, z0, z0 + 0.5 + hash01(sem + 5));
  });
}

// Grãos do asfalto
function desenharRuidoAsfalto() {
  percorrerFaixas(ASFALTO_BANDA, (k, zA, zB) => {
    if (zA > 16) return;

    for (let i = 0; i < 9; i++) {
      const sem = k * 7.9 + i * 1.7;
      const x = (hash01(sem) - 0.5) * 2.8;
      const z = zA + hash01(sem + 1) * (zB - zA);
      const s = projScale(z);
      const tam = Math.max(0.7, projLen(0.025, s));

      ctx.fillStyle = i % 2 === 0
        ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.14)";
      ctx.fillRect(projX(x, s), projY(s), tam * 1.6, tam);
    }
  });
}

// Linhas contínuas brancas junto às bordas
function desenharLinhasDeBorda() {
  ctx.fillStyle = "#f1f1e6";

  for (let lado = -1; lado <= 1; lado += 2) {
    preencherFaixa(
      lado * ROAD.edgeLineInner, lado * ROAD.edgeLineOuter, Z_MIN_DRAW, Z_FAR
    );
  }
}

// Divisões das três faixas (tracejado em perspectiva)
function desenharFaixas() {
  ctx.fillStyle = "rgba(255,255,255,0.94)";

  percorrerFaixas(PERIODO_TRACEJADO, (k) => {
    const z0 = k * PERIODO_TRACEJADO - gameState.worldDistance;
    const z1 = z0 + COMPRIMENTO_TRACO;

    if (z1 <= Z_MIN_DRAW) return;

    const zA = Math.max(z0, Z_MIN_DRAW);
    const zB = Math.min(z1, Z_FAR);

    ROAD.linhas.forEach((x) => {
      preencherFaixa(x - 0.028, x + 0.028, zA, zB);
    });
  });
}
//@@ARQUIVO js/cenarios/ambiente.js
/* js/cenarios/ambiente.js
   Coleta e ordena TODOS os objetos 3D da cena (vegetação, construções,
   cercas, sinalização e veículos) em uma única lista por profundidade.

   O desenho é feito de trás para frente (painter's algorithm), então
   nenhum elemento do cenário cobre a pista ou um carro indevidamente.
*/

// Percorre posições fixas ao longo da pista (ancoradas na distância
// percorrida, portanto estáveis enquanto rolam em direção à câmera).
// callback(indiceAbsoluto, z)
function percorrerPosicoes(espaco, callback, zMax = Z_FAR, zMin = 0.9) {
  const dist = gameState.worldDistance;

  for (let k = Math.ceil((dist + zMin) / espaco); ; k++) {
    const z = k * espaco - dist;
    if (z > zMax) break;
    callback(k, z);
  }
}

function coletarObjetosDaCena(inimigos) {
  const lista = [];

  if (typeof coletarVegetacao === "function") coletarVegetacao(lista);
  if (typeof coletarConstrucoes === "function") coletarConstrucoes(lista);
  if (typeof coletarCenarioLateralAmpliado === "function") coletarCenarioLateralAmpliado(lista);
  if (typeof coletarElementos === "function") coletarElementos(lista);
  if (typeof coletarSinalizacaoDeCurva === "function") coletarSinalizacaoDeCurva(lista);
  if (typeof listarItensDePowerUp === "function") listarItensDePowerUp(lista);

  inimigos.forEach((inimigo) => {
    lista.push({ tipo: "obstaculo", z: inimigo.z, ref: inimigo, chao: inimigo.chao });
  });

  // Mais distantes primeiro
  lista.sort((a, b) => b.z - a.z);

  return lista;
}

// parte "tras": objetos atrás do jogador; "frente": à frente dele
function desenharObjetos(lista, parte) {
  for (let i = 0; i < lista.length; i++) {
    const obj = lista[i];

    // Marcas no asfalto (óleo) ficam sempre sob o carro do jogador
    const atras = obj.z >= PLAYER_Z || obj.chao;
    if ((parte === "tras") !== atras) continue;

    desenharObjetoDaCena(obj);
  }
}

function desenharObjetoDaCena(obj) {
  const s = projScale(obj.z);

  // Desvanecimento com a distância (some na névoa)
  const alfa = 1 - fogAmount(obj.z, 12) * 0.95;
  if (alfa <= 0.02) return;

  ctx.save();
  ctx.globalAlpha = alfa;

  // Objeto atrás de um morro: aparece só a parte acima da crista
  const corte = linhaDeCorteDoObjeto(obj.z, projY(s));

  if (corte !== null) {
    if (corte <= 0) { ctx.restore(); return; }

    ctx.beginPath();
    ctx.rect(0, 0, VISTA.largura, corte);
    ctx.clip();
  }

  switch (obj.tipo) {
    case "arvore": desenharArvore(obj, s); break;
    case "arbusto": desenharArbusto(obj, s); break;
    case "flores": desenharFlores(obj, s); break;
    case "galpao": desenharGalpao(obj, s); break;
    case "casa": desenharCasa(obj, s); break;
    case "silo": desenharSilo(obj, s); break;
    case "outdoor": desenharOutdoor(obj, s); break;
    case "cerca": desenharSegmentoCerca(obj, s); break;
    case "delineador": desenharDelineador(obj, s); break;
    case "placa": desenharPlaca(obj, s); break;
    case "portico": desenharPortico(obj, s); break;
    case "chevron": desenharChevron(obj, s); break;
    case "obstaculo": drawObstacle(obj.ref); break;
    case "powerup": desenharItemDePowerUp(obj.ref); break;
  }

  ctx.restore();
}

// Sombra elíptica no chão, projetada para longe do sol (esquerda)
function desenharSombraChao(bx, by, largura, profundidade, alfa = 0.24) {
  ctx.fillStyle = `rgba(14,30,18,${alfa})`;
  ctx.beginPath();
  ctx.ellipse(bx - largura * 0.35, by + profundidade * 0.15,
    largura, profundidade, 0, 0, Math.PI * 2);
  ctx.fill();
}
//@@ARQUIVO js/cenarios/vegetacao.js
/* js/cenarios/vegetacao.js
   Árvores, arbustos e flores em vários planos de profundidade.
   A luz vem do sol à direita: o lado direito é claro, o esquerdo escuro.
*/

const TIPO_ARVORE = ["redonda", "conifera", "alta"];

// =====================================================
// COLETA (posições estáveis por distância)
// =====================================================

function coletarVegetacao(lista) {
  // Árvores — três planos: margem, meio e fundo
  percorrerPosicoes(1.7, (k, z) => {
    for (let lado = -1; lado <= 1; lado += 2) {
      const sem = k * 3.17 + lado * 91;

      if (hash01(sem) < 0.28) continue;

      const plano = hash01(sem + 1);
      const afastamento = plano < 0.5
        ? 3 + hash01(sem + 2) * 1.6          // margem
        : plano < 0.85
          ? 5.6 + hash01(sem + 2) * 3.4      // meio
          : 10 + hash01(sem + 2) * 7;        // fundo

      lista.push({
        tipo: "arvore",
        z,
        x: lado * (afastamento + ROAD.extra),
        variante: Math.floor(hash01(sem + 3) * 3),
        tamanho: 0.85 + hash01(sem + 4) * 0.55,
        sem,
      });
    }
  });

  // Arbustos junto à cerca
  percorrerPosicoes(0.95, (k, z) => {
    for (let lado = -1; lado <= 1; lado += 2) {
      const sem = k * 5.71 + lado * 13;

      if (hash01(sem) < 0.55) continue;

      lista.push({
        tipo: "arbusto",
        z,
        x: lado * (2.45 + ROAD.extra + hash01(sem + 1) * 1.4),
        tamanho: 0.7 + hash01(sem + 2) * 0.7,
        sem,
      });
    }
  }, 26);

  // Canteiros de flores
  percorrerPosicoes(1.9, (k, z) => {
    for (let lado = -1; lado <= 1; lado += 2) {
      const sem = k * 2.39 + lado * 57;

      if (hash01(sem) < 0.6) continue;

      lista.push({
        tipo: "flores",
        z,
        x: lado * (2.5 + ROAD.extra + hash01(sem + 1) * 2.2),
        cor: ["#ffd23f", "#fff4e0", "#ff7aa8", "#ff5a4a", "#b88cff"][
          Math.floor(hash01(sem + 2) * 5)
        ],
        sem,
      });
    }
  }, 20);
}

// =====================================================
// ÁRVORES
// =====================================================

function desenharArvore(a, s) {
  const bx = projX(a.x, s);
  const by = projY(s);
  const u = projLen(1, s) * a.tamanho;

  if (u < 1.2) return;

  const lado = Math.sign(a.x);
  const tipo = TIPO_ARVORE[a.variante];

  // fora da tela
  const raio = tipo === "redonda" ? 0.95 : 0.7;
  if (bx + raio * u < -20 || bx - raio * u > VISTA.largura + 20) return;

  desenharSombraChao(bx, by, u * 0.9, u * 0.16);

  if (tipo === "redonda") desenharArvoreRedonda(bx, by, u, a.sem);
  else if (tipo === "conifera") desenharConifera(bx, by, u);
  else desenharArvoreAlta(bx, by, u, a.sem);
}

function desenharTronco(bx, by, u, altura, largura) {
  const w = largura * u;
  const h = altura * u;

  const g = ctx.createLinearGradient(bx - w / 2, 0, bx + w / 2, 0);
  g.addColorStop(0, "#3d2615");
  g.addColorStop(0.55, "#6d4426");
  g.addColorStop(1, "#8d5d34");
  ctx.fillStyle = g;

  ctx.beginPath();
  ctx.moveTo(bx - w * 0.5, by);
  ctx.lineTo(bx - w * 0.32, by - h);
  ctx.lineTo(bx + w * 0.32, by - h);
  ctx.lineTo(bx + w * 0.5, by);
  ctx.closePath();
  ctx.fill();
}

function desenharArvoreRedonda(bx, by, u, sem) {
  desenharTronco(bx, by, u, 0.95, 0.2);

  const cx = bx;
  const cy = by - 1.5 * u;
  const R = 0.78 * u;

  const lobos = [
    [0, 0, 1], [-0.62, 0.18, 0.7], [0.6, 0.14, 0.72],
    [-0.28, -0.5, 0.66], [0.32, -0.46, 0.64],
  ];

  // 1) massa escura (sombra da copa)
  ctx.fillStyle = "#17472a";
  lobos.forEach(([dx, dy, r]) => {
    ctx.beginPath();
    ctx.arc(cx + dx * R, cy + dy * R, r * R, 0, Math.PI * 2);
    ctx.fill();
  });

  if (R < 5) return;

  // 2) tom médio deslocado para a luz
  ctx.fillStyle = "#2f7a39";
  lobos.forEach(([dx, dy, r]) => {
    ctx.beginPath();
    ctx.arc(cx + (dx + 0.2) * R, cy + (dy - 0.12) * R, r * R * 0.82, 0, Math.PI * 2);
    ctx.fill();
  });

  // 3) luz do sol
  ctx.fillStyle = "#5fa545";
  lobos.slice(0, 4).forEach(([dx, dy, r]) => {
    ctx.beginPath();
    ctx.arc(cx + (dx + 0.38) * R, cy + (dy - 0.28) * R, r * R * 0.46, 0, Math.PI * 2);
    ctx.fill();
  });

  // 4) pontos de folhas brilhantes
  if (R > 9) {
    ctx.fillStyle = "rgba(200,235,120,0.75)";
    for (let i = 0; i < 7; i++) {
      const ang = hash01(sem + i) * Math.PI * 2;
      const d = hash01(sem + i + 9) * R * 0.7;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * d + R * 0.25, cy + Math.sin(ang) * d * 0.7 - R * 0.2,
        Math.max(1, R * 0.06), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function desenharConifera(bx, by, u) {
  desenharTronco(bx, by, u, 0.55, 0.16);

  const andares = 4;

  for (let i = 0; i < andares; i++) {
    const t = i / andares;
    const largura = (0.78 - t * 0.5) * u;
    const baseY = by - (0.4 + i * 0.52) * u;
    const altura = 0.9 * u;

    // metade escura (esquerda)
    ctx.fillStyle = i % 2 === 0 ? "#123f2c" : "#17503a";
    ctx.beginPath();
    ctx.moveTo(bx, baseY - altura);
    ctx.lineTo(bx - largura, baseY);
    ctx.lineTo(bx, baseY + altura * 0.08);
    ctx.closePath();
    ctx.fill();

    // metade iluminada (direita)
    ctx.fillStyle = i % 2 === 0 ? "#2a7a4a" : "#34905a";
    ctx.beginPath();
    ctx.moveTo(bx, baseY - altura);
    ctx.lineTo(bx + largura, baseY);
    ctx.lineTo(bx, baseY + altura * 0.08);
    ctx.closePath();
    ctx.fill();
  }
}

function desenharArvoreAlta(bx, by, u, sem) {
  desenharTronco(bx, by, u, 0.7, 0.14);

  const cy = by - 1.95 * u;

  ctx.fillStyle = "#1b4d2c";
  ctx.beginPath();
  ctx.ellipse(bx, cy, 0.4 * u, 1.35 * u, 0, 0, Math.PI * 2);
  ctx.fill();

  if (u < 6) return;

  ctx.fillStyle = "#3b8a3c";
  ctx.beginPath();
  ctx.ellipse(bx + 0.1 * u, cy - 0.05 * u, 0.28 * u, 1.2 * u, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#7fbc4d";
  ctx.beginPath();
  ctx.ellipse(bx + 0.18 * u, cy - 0.3 * u, 0.12 * u, 0.75 * u, 0.05, 0, Math.PI * 2);
  ctx.fill();
}

// =====================================================
// ARBUSTOS E FLORES
// =====================================================

function desenharArbusto(a, s) {
  const bx = projX(a.x, s);
  const by = projY(s);
  const u = projLen(1, s) * a.tamanho;

  if (u < 1.5 || bx < -30 || bx > VISTA.largura + 30) return;

  desenharSombraChao(bx, by, u * 0.42, u * 0.07, 0.2);

  const partes = [[-0.22, 0.2, 0.26], [0.2, 0.22, 0.27], [0, 0.34, 0.3]];

  ctx.fillStyle = "#1c4f2c";
  partes.forEach(([dx, dy, r]) => {
    ctx.beginPath();
    ctx.arc(bx + dx * u, by - dy * u, r * u, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = "#3b8a3c";
  partes.forEach(([dx, dy, r]) => {
    ctx.beginPath();
    ctx.arc(bx + (dx + 0.06) * u, by - (dy + 0.04) * u, r * u * 0.78, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = "#86c456";
  ctx.beginPath();
  ctx.arc(bx + 0.14 * u, by - 0.42 * u, 0.1 * u, 0, Math.PI * 2);
  ctx.fill();
}

function desenharFlores(a, s) {
  const bx = projX(a.x, s);
  const by = projY(s);
  const u = projLen(1, s);

  if (u < 3 || bx < -20 || bx > VISTA.largura + 20) return;

  for (let i = 0; i < 6; i++) {
    const dx = (hash01(a.sem + i) - 0.5) * 0.9 * u;
    const dy = (hash01(a.sem + i + 4) - 0.5) * 0.12 * u;

    ctx.strokeStyle = "#2f6f2f";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx + dx, by + dy);
    ctx.lineTo(bx + dx, by + dy - 0.17 * u);
    ctx.stroke();

    ctx.fillStyle = a.cor;
    ctx.beginPath();
    ctx.arc(bx + dx, by + dy - 0.18 * u, Math.max(0.9, 0.04 * u), 0, Math.PI * 2);
    ctx.fill();
  }
}
//@@ARQUIVO js/cenarios/elementos.js
/* js/cenarios/elementos.js
   Cercas, delineadores, placas e pórticos de sinalização.
   Elementos longos (cerca) são segmentos 3D que seguem a perspectiva.
*/

const CERCA_X = 2.62;
const CERCA_SEGMENTO = 1.0;

// =====================================================
// COLETA
// =====================================================

function coletarElementos(lista) {
  // Cercas de madeira, em trechos (nem sempre presentes)
  percorrerPosicoes(CERCA_SEGMENTO, (k, z) => {
    for (let lado = -1; lado <= 1; lado += 2) {
      const trecho = Math.floor(k / 8) + lado * 31;

      if (hash01(trecho * 1.7) < 0.35) continue;

      lista.push({ tipo: "cerca", z, x: lado * (CERCA_X + ROAD.extra), lado, k });
    }
  }, 30);

  // Delineadores refletivos no acostamento
  percorrerPosicoes(2.4, (k, z) => {
    for (let lado = -1; lado <= 1; lado += 2) {
      lista.push({ tipo: "delineador", z, x: lado * (1.95 + ROAD.extra), lado });
    }
  }, 26);

  // Placas de velocidade
  percorrerPosicoes(33, (k, z) => {
    const sem = k * 2.11;
    const lado = hash01(sem) > 0.5 ? 1 : -1;
    const limites = limitesDeVelocidade();   // km/h ou mph, conforme a unidade escolhida
    const valor = limites[Math.floor(hash01(sem + 1) * limites.length)];

    lista.push({ tipo: "placa", z, x: lado * (2.05 + ROAD.extra), lado, valor });
  }, 30);

  // Pórtico sobre a pista (grande referência de velocidade)
  percorrerPosicoes(75, (k, z) => {
    const palavras = traduzirLista("cenario.portico");

    // Um pórtico sim, outro não mostra o nível atual no lugar da palavra (o texto é feito ao desenhar)
    lista.push({ tipo: "portico", z, x: 0, texto: palavras[k % palavras.length], mostraNivel: k % 2 === 1 });
  });
}

// =====================================================
// CERCA
// =====================================================

function desenharSegmentoCerca(c, s) {
  const u = projLen(1, s);
  if (u < 2) return;

  const zProx = c.z + CERCA_SEGMENTO;
  const sP = projScale(zProx);

  const altura = 0.36;
  const larguraPoste = 0.07;

  // Trilhos (planos entre este poste e o próximo)
  [[0.1, 0.05], [0.24, 0.05]].forEach(([h, e], i) => {
    poligono([
      ponto3D(c.x, h, c.z), ponto3D(c.x, h, zProx),
      ponto3D(c.x, h + e, zProx), ponto3D(c.x, h + e, c.z),
    ], i === 0 ? "#6e4a2b" : "#85603a");

    // brilho de cima do trilho
    ctx.fillStyle = "rgba(255,230,180,0.22)";
    const [x1, y1] = ponto3D(c.x, h + e, c.z);
    const [x2, y2] = ponto3D(c.x, h + e, zProx);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x2, y2 + 1);
    ctx.lineTo(x1, y1 + 1);
    ctx.fill();
  });

  // Poste
  const bx = projX(c.x, s);
  const by = projY(s);
  const w = Math.max(1, projLen(larguraPoste, s));
  const h = projLen(altura, s);

  ctx.fillStyle = "#4b2f1a";
  ctx.fillRect(bx - w / 2, by - h, w, h);
  ctx.fillStyle = "#9a6c40";
  ctx.fillRect(bx, by - h, w / 2, h);

  // ponta clara do poste
  ctx.fillStyle = "#c79b66";
  ctx.fillRect(bx - w / 2, by - h, w, Math.max(1, w * 0.5));
}

// =====================================================
// DELINEADOR
// =====================================================

function desenharDelineador(d, s) {
  const u = projLen(1, s);
  if (u < 2.2) return;

  const bx = projX(d.x, s);
  const by = projY(s);
  const w = Math.max(1.2, u * 0.07);
  const h = u * 0.34;

  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(bx - w * 1.8, by - 0.5, w * 2.2, Math.max(1, u * 0.03));

  ctx.fillStyle = "#f4f4ee";
  ctx.fillRect(bx - w / 2, by - h, w, h);

  ctx.fillStyle = "#d9dbd0";
  ctx.fillRect(bx, by - h, w / 2, h);

  // faixa refletiva
  ctx.fillStyle = "#ff3d2e";
  ctx.fillRect(bx - w / 2, by - h * 0.9, w, h * 0.25);
}

// =====================================================
// PLACA DE VELOCIDADE
// =====================================================

function desenharPlaca(p, s) {
  const u = projLen(1, s);
  if (u < 5) return;

  const bx = projX(p.x, s);
  const by = projY(s);
  const R = u * 0.2;
  const altura = u * 0.95;

  ctx.fillStyle = "#6c747e";
  ctx.fillRect(bx - Math.max(1, u * 0.025), by - altura, Math.max(2, u * 0.05), altura);

  const cy = by - altura - R * 0.6;

  ctx.fillStyle = "#d62840";
  ctx.beginPath();
  ctx.arc(bx, cy, R, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(bx, cy, R * 0.76, 0, Math.PI * 2);
  ctx.fill();

  if (R > 6) {
    ctx.fillStyle = "#11141b";
    ctx.font = `900 ${Math.round(R * 0.9)}px "Courier New", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(p.valor, bx, cy + R * 0.05);
  }
}

// =====================================================
// PÓRTICO
// =====================================================

function desenharPortico(p, s) {
  const u = projLen(1, s);
  if (u < 2) return;

  const xa = -2.4;
  const xb = 2.4;
  const hTopo = 2.35;

  const col = "#4d5662";

  // Pilares
  retanguloNaFace(xa - 0.1, xa + 0.1, 0, hTopo, p.z, col);
  retanguloNaFace(xb - 0.1, xb + 0.1, 0, hTopo, p.z, col);
  retanguloNaFace(xa - 0.1, xa, 0, hTopo, p.z, "#2f353e");

  // Viga principal
  retanguloNaFace(xa - 0.1, xb + 0.1, hTopo - 0.55, hTopo, p.z, "#262c36");

  // Painel iluminado
  const sx0 = projX(xa + 0.15, s);
  const sx1 = projX(xb - 0.15, s);
  const sy0 = projY(s, hTopo - 0.05);
  const sy1 = projY(s, hTopo - 0.5);

  const g = ctx.createLinearGradient(sx0, 0, sx1, 0);
  g.addColorStop(0, "#ff2e63");
  g.addColorStop(0.5, "#7a1fa2");
  g.addColorStop(1, "#08c4ff");
  ctx.fillStyle = g;
  ctx.fillRect(sx0, sy0, sx1 - sx0, sy1 - sy0);

  if (sx1 - sx0 > 40) {
    ctx.font = `900 ${Math.round((sy1 - sy0) * 0.78)}px "Courier New", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(textoDaPlaca(p), (sx0 + sx1) / 2, (sy0 + sy1) / 2 + 1, (sx1 - sx0) * 0.9);
  }

  // Luzes sob a viga
  ctx.fillStyle = "rgba(255,244,200,0.9)";
  for (let i = 0; i < 5; i++) {
    const lx = sx0 + (sx1 - sx0) * (0.1 + i * 0.2);
    ctx.fillRect(lx - u * 0.04, sy1 + u * 0.02, u * 0.08, u * 0.04);
  }
}
//@@ARQUIVO js/cenarios/sinalizacao.js
/* js/cenarios/sinalizacao.js
   Sinalização que depende do traçado da estrada: placas chevron (setas
   amarelas) no lado de fora das curvas mais fechadas. Avisam o jogador
   para qual lado a pista vai e servem de referência visual da curva.
*/

const CHEVRON_ESPACO = 3;            // distância entre placas
const CHEVRON_CURVATURA_MIN = 0.016; // só curvas mais fechadas ganham placa
const CHEVRON_LADO_X = 2.75;         // afastamento do centro da pista

// =====================================================
// COLETA
// =====================================================

function coletarSinalizacaoDeCurva(lista) {
  percorrerPosicoes(CHEVRON_ESPACO, (k, z) => {
    // Posição absoluta na estrada = k * espaçamento
    const curvatura = curvaturaEm(k * CHEVRON_ESPACO);

    if (Math.abs(curvatura) < CHEVRON_CURVATURA_MIN) return;

    const direcao = Math.sign(curvatura);   // +1 curva à direita

    lista.push({
      tipo: "chevron",
      z,
      x: -direcao * CHEVRON_LADO_X,         // lado de fora da curva
      direcao,
    });
  }, 30);
}

// =====================================================
// DESENHO
// =====================================================

function desenharChevron(o, s) {
  const u = projLen(1, s);
  if (u < 4) return;

  // Poste
  retanguloNaFace(o.x - 0.04, o.x + 0.04, 0, 0.62, o.z, "#59616d");

  // Painel: borda preta, fundo amarelo
  retanguloNaFace(o.x - 0.5, o.x + 0.5, 0.52, 1.34, o.z, "#14161c");
  retanguloNaFace(o.x - 0.46, o.x + 0.46, 0.56, 1.3, o.z, "#f7c61a");

  // Setas apontando para onde a curva vai
  const cx = projX(o.x, s);
  const cy = projY(s, 0.93);
  const d = o.direcao;

  ctx.strokeStyle = "#14161c";
  ctx.lineWidth = Math.max(1, u * 0.1);
  ctx.lineJoin = "miter";
  ctx.lineCap = "butt";

  [-0.16, 0.12].forEach((deslocamento) => {
    const x = cx + d * deslocamento * u;

    ctx.beginPath();
    ctx.moveTo(x - d * 0.17 * u, cy - 0.27 * u);
    ctx.lineTo(x + d * 0.14 * u, cy);
    ctx.lineTo(x - d * 0.17 * u, cy + 0.27 * u);
    ctx.stroke();
  });
}
//@@ARQUIVO js/cenarios/construcoes.js
/* js/cenarios/construcoes.js
   Construções rurais em caixas 3D projetadas pela perspectiva central:
   galpões, casas, silos e outdoors. Fachada, lateral e telhado são
   desenhados com os mesmos cálculos da pista.
*/

const PALETAS_PAREDE = [
  { parede: "#b0432f", detalhe: "#f4ecdc", telhado: "#4a4a55" },  // celeiro vermelho
  { parede: "#d8b96a", detalhe: "#7c5a2b", telhado: "#7a3b2e" },  // madeira clara
  { parede: "#8d9aa6", detalhe: "#e8eef2", telhado: "#5a2f2a" },  // chapa metálica
];

// =====================================================
// COLETA
// =====================================================

function coletarConstrucoes(lista) {
  percorrerPosicoes(17, (k, z) => {
    for (let lado = -1; lado <= 1; lado += 2) {
      const sem = k * 1.93 + lado * 71;

      if (hash01(sem) < 0.58) continue;

      const t = hash01(sem + 1);
      const x = lado * (6.4 + ROAD.extra + hash01(sem + 2) * 3);

      if (t < 0.42) {
        lista.push({ tipo: "galpao", z, x, paleta: Math.floor(hash01(sem + 3) * 3), sem });
      } else if (t < 0.78) {
        lista.push({ tipo: "casa", z, x, cor: hash01(sem + 3), sem });
      } else {
        lista.push({ tipo: "silo", z, x, sem });
      }
    }
  });

  // Outdoors junto à pista
  percorrerPosicoes(46, (k, z) => {
    const sem = k * 3.77;
    const lado = hash01(sem) > 0.5 ? 1 : -1;
    const outdoors = traduzirLista("cenario.outdoors");

    lista.push({
      tipo: "outdoor",
      z,
      x: lado * (3.1 + ROAD.extra),
      texto: outdoors[Math.floor(hash01(sem + 1) * outdoors.length)],
      mostraNivel: hash01(sem + 5) < 0.34,    // ~1 outdoor em 3 mostra o nível atual
      sem,
    });
  });
}

// =====================================================
// UTILITÁRIOS 3D
// =====================================================

function ponto3D(wx, h, z) {
  const s = projScale(z);
  return [projX(wx, s), projY(s, h)];
}

function poligono(pontos, cor) {
  ctx.fillStyle = cor;
  ctx.beginPath();

  pontos.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p[0], p[1]);
    else ctx.lineTo(p[0], p[1]);
  });

  ctx.closePath();
  ctx.fill();
}

// Retângulo contido num plano de profundidade constante (fachada)
function retanguloNaFace(xa, xb, ha, hb, z, cor) {
  const s = projScale(z);
  const x1 = projX(xa, s);
  const x2 = projX(xb, s);
  const y1 = projY(s, hb);
  const y2 = projY(s, ha);

  ctx.fillStyle = cor;
  ctx.fillRect(Math.min(x1, x2), y1, Math.abs(x2 - x1), y2 - y1);
}

// Caixa com telhado de duas águas; o.x é a aresta mais próxima da pista
function desenharCaixaComTelhado(o, cfg) {
  const lado = Math.sign(o.x);
  const xi = o.x;
  const xo = o.x + lado * cfg.largura;
  const xc = (xi + xo) / 2;

  const z0 = o.z;
  const z1 = o.z + cfg.profundidade;

  const sol = lado < 0 ? 0.1 : -0.26;   // sol à direita: lateral voltada para ele é clara
  const parede = cfg.parede;

  // Sombra projetada no chão
  const sombra = [
    ponto3D(xi, 0, z0), ponto3D(xo - lado * 0.4, 0, z0),
    ponto3D(xo - lado * 0.4, 0, z1), ponto3D(xi, 0, z1),
  ];
  poligono(sombra.map((p) => [p[0] - 10, p[1]]), "rgba(10,25,14,0.22)");

  // Lateral voltada para a pista
  poligono([
    ponto3D(xi, 0, z0), ponto3D(xi, 0, z1),
    ponto3D(xi, cfg.paredeAltura, z1), ponto3D(xi, cfg.paredeAltura, z0),
  ], sol > 0 ? clarearCor(parede, sol) : escurecerCor(parede, -sol));

  // Janelas laterais
  if (cfg.janelasLaterais) {
    for (let i = 0; i < cfg.janelasLaterais; i++) {
      const za = z0 + cfg.profundidade * (0.18 + i * (0.64 / cfg.janelasLaterais));
      const zb = za + cfg.profundidade * 0.09;

      poligono([
        ponto3D(xi, cfg.paredeAltura * 0.35, za), ponto3D(xi, cfg.paredeAltura * 0.35, zb),
        ponto3D(xi, cfg.paredeAltura * 0.72, zb), ponto3D(xi, cfg.paredeAltura * 0.72, za),
      ], "#27384a");
    }
  }

  // Água do telhado voltada para a pista
  poligono([
    ponto3D(xi + lado * -0.12, cfg.paredeAltura - 0.02, z0 - 0.1),
    ponto3D(xi + lado * -0.12, cfg.paredeAltura - 0.02, z1 + 0.1),
    ponto3D(xc, cfg.cumeeira, z1 + 0.1), ponto3D(xc, cfg.cumeeira, z0 - 0.1),
  ], sol > 0 ? clarearCor(cfg.telhado, sol * 0.9) : escurecerCor(cfg.telhado, -sol * 0.4));

  // Fachada frontal + empena
  poligono([
    ponto3D(xi, 0, z0), ponto3D(xo, 0, z0),
    ponto3D(xo, cfg.paredeAltura, z0), ponto3D(xi, cfg.paredeAltura, z0),
  ], parede);

  poligono([
    ponto3D(xi, cfg.paredeAltura, z0), ponto3D(xo, cfg.paredeAltura, z0),
    ponto3D(xc, cfg.cumeeira, z0),
  ], clarearCor(parede, 0.06));

  // contorno do telhado na empena
  const [ax, ay] = ponto3D(xi, cfg.paredeAltura, z0);
  const [bx, by] = ponto3D(xc, cfg.cumeeira, z0);
  const [cx, cy] = ponto3D(xo, cfg.paredeAltura, z0);

  ctx.strokeStyle = cfg.telhado;
  ctx.lineWidth = Math.max(1, projLen(0.07, projScale(z0)));
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.lineTo(cx, cy);
  ctx.stroke();

  return { xi, xo, xc, z0, z1 };
}

// =====================================================
// GALPÃO
// =====================================================

function desenharGalpao(o, s) {
  if (projLen(1, s) < 2.5) return;

  const p = PALETAS_PAREDE[o.paleta];

  const g = desenharCaixaComTelhado(o, {
    largura: 3.3, profundidade: 4.6,
    paredeAltura: 1.25, cumeeira: 2.0,
    parede: p.parede, telhado: p.telhado,
    janelasLaterais: 3,
  });

  const lado = Math.sign(o.x);
  const largura = Math.abs(g.xo - g.xi);

  // Porta dupla com travessas em X
  const x0 = g.xc - 0.55;
  const x1 = g.xc + 0.55;

  retanguloNaFace(x0, x1, 0, 0.92, g.z0, escurecerCor(p.parede, 0.35));
  retanguloNaFace(x0 + 0.04, g.xc - 0.02, 0.04, 0.88, g.z0, escurecerCor(p.parede, 0.15));
  retanguloNaFace(g.xc + 0.02, x1 - 0.04, 0.04, 0.88, g.z0, escurecerCor(p.parede, 0.15));

  const [px0, py0] = ponto3D(x0 + 0.04, 0.04, g.z0);
  const [px1, py1] = ponto3D(g.xc - 0.02, 0.88, g.z0);
  const [qx0, qy0] = ponto3D(g.xc + 0.02, 0.04, g.z0);
  const [qx1, qy1] = ponto3D(x1 - 0.04, 0.88, g.z0);

  ctx.strokeStyle = p.detalhe;
  ctx.lineWidth = Math.max(0.8, projLen(0.035, s));
  ctx.beginPath();
  ctx.moveTo(px0, py0); ctx.lineTo(px1, py1);
  ctx.moveTo(px0, py1); ctx.lineTo(px1, py0);
  ctx.moveTo(qx0, qy0); ctx.lineTo(qx1, qy1);
  ctx.moveTo(qx0, qy1); ctx.lineTo(qx1, qy0);
  ctx.stroke();

  // Abertura do feno
  retanguloNaFace(g.xc - 0.22, g.xc + 0.22, 1.32, 1.7, g.z0, "#2b1d16");
}

// =====================================================
// CASA
// =====================================================

function desenharCasa(o, s) {
  if (projLen(1, s) < 2.5) return;

  const parede = o.cor > 0.5 ? "#ead9b4" : "#c9d9e6";
  const telhado = o.cor > 0.5 ? "#a2402f" : "#4d5667";

  const g = desenharCaixaComTelhado(o, {
    largura: 2.5, profundidade: 3,
    paredeAltura: 1.0, cumeeira: 1.65,
    parede, telhado, janelasLaterais: 2,
  });

  // Porta
  retanguloNaFace(g.xc - 0.17, g.xc + 0.17, 0, 0.7, g.z0, "#5b3a24");
  retanguloNaFace(g.xc + 0.08, g.xc + 0.11, 0.3, 0.38, g.z0, "#e8c872");

  // Janelas com moldura clara e vidro refletindo o céu
  [[-0.9, -0.5], [0.5, 0.9]].forEach(([a, b]) => {
    retanguloNaFace(g.xc + a - 0.04, g.xc + b + 0.04, 0.3, 0.78, g.z0, "#f6f1e6");
    retanguloNaFace(g.xc + a, g.xc + b, 0.34, 0.74, g.z0, "#6ea8cf");
    retanguloNaFace(g.xc + a, g.xc + b, 0.58, 0.74, g.z0, "#a9d4ee");
  });

  // Chaminé
  const lado = Math.sign(o.x);
  retanguloNaFace(g.xc + lado * 0.35 - 0.09, g.xc + lado * 0.35 + 0.09, 1.35, 1.9, g.z0 + 1.2, "#7b4a3a");
}

// =====================================================
// SILO
// =====================================================

function desenharSilo(o, s) {
  const u = projLen(1, s);
  if (u < 2.5) return;

  const lado = Math.sign(o.x);
  const bx = projX(o.x + lado * 0.6, s);
  const by = projY(s);
  const R = 0.5 * u;
  const H = 2.5 * u;

  desenharSombraChao(bx, by, R * 1.5, R * 0.3, 0.2);

  // Corpo cilíndrico com sombreado horizontal
  const g = ctx.createLinearGradient(bx - R, 0, bx + R, 0);
  g.addColorStop(0, "#7d8996");
  g.addColorStop(0.45, "#d3dbe3");
  g.addColorStop(0.8, "#eef2f5");
  g.addColorStop(1, "#9aa6b2");
  ctx.fillStyle = g;
  ctx.fillRect(bx - R, by - H, R * 2, H);

  // Anéis
  ctx.fillStyle = "rgba(60,70,80,0.25)";
  for (let i = 1; i < 6; i++) {
    ctx.fillRect(bx - R, by - H * (i / 6), R * 2, Math.max(0.8, u * 0.02));
  }

  // Base da cúpula (elipse) e cúpula
  ctx.fillStyle = "#98a4b0";
  ctx.beginPath();
  ctx.ellipse(bx, by - H, R, R * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  const domo = ctx.createLinearGradient(bx - R, 0, bx + R, 0);
  domo.addColorStop(0, "#9a3b30");
  domo.addColorStop(0.6, "#d6604f");
  domo.addColorStop(1, "#b04a3d");
  ctx.fillStyle = domo;
  ctx.beginPath();
  ctx.ellipse(bx, by - H, R, R * 0.22, 0, Math.PI, 0);
  ctx.quadraticCurveTo(bx + R * 0.6, by - H - R * 1.0, bx, by - H - R * 1.05);
  ctx.quadraticCurveTo(bx - R * 0.6, by - H - R * 1.0, bx - R, by - H);
  ctx.fill();
}

// =====================================================
// OUTDOOR
// =====================================================

// Texto da placa: a palavra de sempre ou, em algumas placas (mostraNivel), o nível atual da partida.
// Substitui a etiqueta fixa de nível que ficava na tela: o jogador vê o nível ao passar pelas placas.
function textoDaPlaca(placa) {
  return placa.mostraNivel && gameState.nivel ? traduzir("hud.nivel", { n: gameState.nivel }) : placa.texto;
}

function desenharOutdoor(o, s) {
  const u = projLen(1, s);
  if (u < 4) return;

  const lado = Math.sign(o.x);
  const larg = 2.5;
  const xa = lado < 0 ? o.x - larg : o.x;
  const xb = lado < 0 ? o.x : o.x + larg;

  // Postes
  const pc = "#454c56";
  retanguloNaFace(xa + 0.2, xa + 0.3, 0, 1.15, o.z, pc);
  retanguloNaFace(xb - 0.3, xb - 0.2, 0, 1.15, o.z, pc);

  // Moldura e painel
  retanguloNaFace(xa - 0.06, xb + 0.06, 0.94, 1.96, o.z, "#d9dde3");
  retanguloNaFace(xa, xb, 1.0, 1.9, o.z, "#0c1a2b");

  // Gradiente do painel
  const sx0 = projX(xa, s);
  const sx1 = projX(xb, s);
  const sy0 = projY(s, 1.9);
  const sy1 = projY(s, 1.0);

  const g = ctx.createLinearGradient(0, sy0, 0, sy1);
  g.addColorStop(0, "#143a63");
  g.addColorStop(1, "#7a1f4f");
  ctx.fillStyle = g;
  ctx.fillRect(sx0, sy0, sx1 - sx0, sy1 - sy0);

  // Luminárias no topo
  ctx.fillStyle = "#ffe9a8";
  for (let i = 0; i < 3; i++) {
    const lx = sx0 + (sx1 - sx0) * (0.2 + i * 0.3);
    ctx.fillRect(lx - u * 0.05, sy0 - u * 0.1, u * 0.1, u * 0.05);
  }

  // Texto
  if (sx1 - sx0 > 34) {
    ctx.font = `900 ${Math.round((sy1 - sy0) * 0.55)}px "Courier New", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const texto = textoDaPlaca(o);
    const larguraMaxima = (sx1 - sx0) * 0.9;

    ctx.fillStyle = "#ff2e63";
    ctx.fillText(texto, (sx0 + sx1) / 2 + 1, (sy0 + sy1) / 2 + 1, larguraMaxima);
    ctx.fillStyle = "#37f2ff";
    ctx.fillText(texto, (sx0 + sx1) / 2, (sy0 + sy1) / 2, larguraMaxima);
  }
}
//@@ARQUIVO js/cenarios/lateral-ampliado.js
/* js/cenarios/lateral-ampliado.js
   CENÁRIO EXTRA para a vista mais larga que 640 (telas ultrawide, celulares compridos,
   notebooks com janela baixa): árvores, casas, galpões e silos mais afastados da pista,
   para a área lateral que passou a aparecer não ficar só com o gramado.

   Só entra quando VISTA.largura > GAME_WIDTH (na vista de 640 não gera nada, então o
   cenário fica igual ao de antes). Usa as mesmas funções de desenho e a mesma
   perspectiva do resto do cenário; as posições são ancoradas na distância percorrida
   (estáveis ao rolar). Nada aqui é colisão: é só visual.
*/

// Onde o cenário original termina (árvores de fundo até 17, construções até 9,4 unidades)
const LATERAL_AMPLIADO = {
  inicio: 17,               // x (em unidades de faixa) onde as árvores extras começam
  espacoArvores: 2.4,       // distância entre árvores extras ao longo da pista
  chanceArvore: 0.65,       // chance de existir uma árvore em cada posição/lado
  espacoConstrucoes: 31,    // distância entre construções extras
  chanceConstrucao: 0.55,
  construcaoDe: 11,         // construções extras ficam entre estes dois x
  construcaoAte: 30,
};

// Até onde (em unidades de faixa) a tela alcança na profundidade máxima: limita o sorteio
function alcanceLateralDaVista() {
  return (VISTA.largura / 2) * Z_FAR / CAMERA_SCALE;
}

function coletarCenarioLateralAmpliado(lista) {
  if (VISTA.largura <= GAME_WIDTH + 0.5) return;

  const L = LATERAL_AMPLIADO;
  const alcance = Math.max(L.inicio + 1, Math.min(alcanceLateralDaVista(), 90));

  // Árvores de fundo, mais afastadas que as do cenário original
  percorrerPosicoes(L.espacoArvores, (k, z) => {
    for (let lado = -1; lado <= 1; lado += 2) {
      const sem = k * 4.43 + lado * 29;

      if (hash01(sem) > L.chanceArvore) continue;

      lista.push({
        tipo: "arvore",
        z,
        x: lado * (ROAD.extra + L.inicio + hash01(sem + 2) * (alcance - L.inicio)),
        variante: Math.floor(hash01(sem + 3) * 3),
        tamanho: 0.95 + hash01(sem + 4) * 0.6,
        sem,
      });
    }
  });

  // Algumas construções distantes (as funções de desenho aceitam qualquer x)
  percorrerPosicoes(L.espacoConstrucoes, (k, z) => {
    for (let lado = -1; lado <= 1; lado += 2) {
      const sem = k * 2.71 + lado * 83;

      if (hash01(sem) > L.chanceConstrucao) continue;

      const t = hash01(sem + 1);
      const x = lado * (ROAD.extra + L.construcaoDe + hash01(sem + 2) * (Math.min(L.construcaoAte, alcance) - L.construcaoDe));

      if (t < 0.4) {
        lista.push({ tipo: "galpao", z, x, paleta: Math.floor(hash01(sem + 3) * 3), sem });
      } else if (t < 0.75) {
        lista.push({ tipo: "casa", z, x, cor: hash01(sem + 3), sem });
      } else {
        lista.push({ tipo: "silo", z, x, sem });
      }
    }
  });
}
//@@ARQUIVO js/cenarios/atmosfera.js
/* js/cenarios/atmosfera.js
   Atmosfera: névoa do horizonte, brilho do sol, linhas de velocidade
   e vinheta. Tudo desenhado depois dos objetos para "colar" a cena.
*/

// Posição do sol na tela (acompanha o paralaxe do fundo do céu)
function posicaoDoSol() {
  return {
    x: VISTA.largura / 2 + 190 - (camera.x * CAMERA_SCALE * 0.01 + camera.giro * 0.15),
    y: ROAD_HORIZON - 52 + perfil.arfagem,
  };
}

// Névoa dourada: mais densa exatamente no horizonte
function drawHorizonAtmosphere() {
  const horizonte = horizonteAtual();
  const topo = horizonte - 46;
  const base = horizonte + 118;

  const g = ctx.createLinearGradient(0, topo, 0, base);
  g.addColorStop(0, "rgba(250,232,192,0)");
  g.addColorStop(0.28, "rgba(250,232,192,0.72)");
  g.addColorStop(0.42, "rgba(244,228,190,0.55)");
  g.addColorStop(0.7, "rgba(236,226,190,0.14)");
  g.addColorStop(1, "rgba(236,226,190,0)");

  ctx.fillStyle = g;
  ctx.fillRect(0, topo, VISTA.largura, base - topo);
}

// Brilho do sol sobre a cena (blend aditivo)
function drawSunBloom() {
  const sol = posicaoDoSol();

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  const g = ctx.createRadialGradient(sol.x, sol.y, 0, sol.x, sol.y, 260);
  g.addColorStop(0, "rgba(255,226,150,0.30)");
  g.addColorStop(0.35, "rgba(255,190,110,0.10)");
  g.addColorStop(1, "rgba(255,170,90,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VISTA.largura, GAME_HEIGHT);

  ctx.restore();
}

// Linhas de vento saindo do ponto de fuga em alta velocidade
function drawSpeedLines() {
  const intensidade = gameState.speedEffect + (gameState.isTurboActive ? 0.35 : 0);
  if (intensidade < 0.3) return;

  const quadro = Math.floor(gameState.worldDistance * 6);
  const vx = VISTA.largura / 2 - camera.x * CAMERA_SCALE * 0.05;
  const vy = horizonteAtual() + 8;

  ctx.save();
  ctx.lineCap = "round";

  // Vista mais larga: mais linhas e alcance lateral maior, para as linhas cobrirem a tela toda
  const fov = fatorDeCampoDeVisao();
  const n = Math.round((10 + intensidade * 16) * fov);

  for (let i = 0; i < n; i++) {
    const sem = quadro * 3.1 + i * 7.7;

    // ângulo apenas na metade inferior, longe do carro (laterais)
    const lado = hash01(sem) > 0.5 ? 1 : -1;
    const ang = (0.12 + hash01(sem + 1) * 0.55) * Math.PI;
    const dx = Math.cos(ang) * lado;
    const dy = Math.sin(ang);

    const r1 = 150 + hash01(sem + 2) * 160;
    const r2 = r1 + 40 + hash01(sem + 3) * 90 * intensidade;

    const x1 = vx + dx * r1 * 1.5 * fov;
    const y1 = vy + dy * r1;
    const x2 = vx + dx * r2 * 1.5 * fov;
    const y2 = vy + dy * r2;

    if (y1 > GAME_HEIGHT || x1 < 0 || x1 > VISTA.largura) continue;

    ctx.strokeStyle = `rgba(255,255,255,${0.10 + hash01(sem + 4) * 0.16 * intensidade})`;
    ctx.lineWidth = 0.8 + hash01(sem + 5) * 1.2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  ctx.restore();
}

// Vinheta com cor de turbo nas bordas
function drawVignette() {
  const turbo = gameState.isTurboActive ? 1 : 0;
  const forca = 0.28 + gameState.speedEffect * 0.22;

  const g = ctx.createRadialGradient(
    VISTA.largura / 2, GAME_HEIGHT * 0.52, GAME_HEIGHT * 0.45,
    VISTA.largura / 2, GAME_HEIGHT * 0.52, VISTA.largura * 0.62
  );

  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, turbo
    ? `rgba(0,40,70,${forca + 0.1})`
    : `rgba(6,10,24,${forca})`);

  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VISTA.largura, GAME_HEIGHT);

  if (turbo) {
    const borda = ctx.createLinearGradient(0, 0, VISTA.largura, 0);
    borda.addColorStop(0, "rgba(0,229,255,0.16)");
    borda.addColorStop(0.18, "rgba(0,229,255,0)");
    borda.addColorStop(0.82, "rgba(0,229,255,0)");
    borda.addColorStop(1, "rgba(0,229,255,0.16)");
    ctx.fillStyle = borda;
    ctx.fillRect(0, 0, VISTA.largura, GAME_HEIGHT);
  }
}
//@@ARQUIVO js/cenarios/gerenciador-paisagem.js
// js/cenarios/gerenciador-paisagem.js
// Gerenciamento central da paisagem do Retro Turbo Racer.
//
// Ordem de desenho (de trás para frente):
//   céu → montanhas → terreno → acostamento → asfalto
// Em seguida o loop desenha objetos, jogador e atmosfera por profundidade.

function drawTrack() {
  drawSky();
  drawTerrain();
  drawShoulders();
  drawRoad();
}
