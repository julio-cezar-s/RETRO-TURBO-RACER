// Investidor Idle — Base: raiz do shadow DOM, atalhos de dados, formatação e contas de renda/custo.
// Parte do jogo que antes era a função única de js/investidor/jogo.js.
// As variáveis internas viraram globais com prefixo inv_ (ex.: inv_S é o estado).

// ===== Funções =====

// Código de localidade (pt-BR, en-US, es-ES) do idioma atual, usado em toLocaleString.
function inv_lc(){var i=investidorIdioma();return i==='en'?'en-US':i==='es'?'es-ES':'pt-BR'}

// Formata um número com d casas decimais (vírgula no pt/es, ponto no en).
function inv_dec(x,d){var t=x.toFixed(d);return investidorIdioma()==='en'?t:t.replace('.',',')}

// Traduz os textos de um objeto de ativo/mercado, devolvendo uma cópia.
function inv_tp(p){var o={};for(var k in p){o[k]=typeof p[k]==='string'?inv_T(p[k]):p[k]}return o}

// Nome traduzido de um upgrade.
function inv_un(u){return inv_T(u.n,u.a?{a:inv_T(u.a)}:null)}

// Descrição traduzida de um upgrade.
function inv_ud(u){return inv_T(u.d,u.a?{a:inv_T(u.a)}:null)}

// Texto traduzido da pergunta i do quiz (com as opções).
function inv_qT(i){var l=investidorIdioma(),b=inv_Q[i],t=INVESTIDOR_TEXTOS[l]&&INVESTIDOR_TEXTOS[l].quiz&&INVESTIDOR_TEXTOS[l].quiz[i];return t||b}

// Atalho: acha um elemento pelo id dentro do shadow DOM do jogo.
function inv_$(id){return inv_raiz.getElementById(id)}

// Formata dinheiro de forma curta (mil, mi, bi...).
function inv_fmt(n){
if(n<1000)return n<10&&n%1?n.toFixed(2):Math.floor(n).toString();
var s=["","K","M","B","T","Qa","Qi","Sx","Sp","Oc"],e=Math.min(Math.floor(Math.log10(n)/3),s.length-1);
return (n/Math.pow(10,e*3)).toFixed(2)+s[e];
}

// Dinheiro em reais, já formatado: R$ 1,2 mil.
function inv_brl(n){return "R$ "+inv_fmt(n)}

// Multiplicador de renda do ativo i vindo dos upgrades comprados.
function inv_amult(i){var m=1;inv_U.forEach(function(u){if(u.k===i&&inv_S.up[u.id])m*=u.x});return m}

// Multiplicador do clique vindo dos upgrades comprados.
function inv_cmult(){var m=1;inv_U.forEach(function(u){if(u.k==="c"&&inv_S.up[u.id])m*=u.x});return m}

// Multiplicador global: prestígio e evento de mercado ativo.
function inv_gmult(){return(1+0.1*inv_S.pp)*(Date.now()<inv_ev.until?inv_ev.m:1)}

// Renda total por segundo (todos os ativos, upgrades, prestígio, eventos).
function inv_ps(){var t=0;inv_A.forEach(function(a,i){t+=inv_S.own[i]*a.i*inv_amult(i)*(i<3&&Date.now()<inv_sel.until?inv_sel.m:1)});return t*inv_gmult()}

// Quanto rende um clique em Trabalhar.
function inv_clickVal(){return(1*inv_cmult()+inv_ps()*0.01)*(1+0.1*inv_S.pp)}

// Custo de comprar n unidades do ativo i (preço sobe 15% por unidade já possuída).
function inv_costN(i,n){var b=inv_A[i].c*Math.pow(inv_R,inv_S.own[i]);return b*(Math.pow(inv_R,n)-1)/(inv_R-1)}

// Maior quantidade (até 1000) do ativo i que o dinheiro atual paga.
function inv_maxN(i){var n=0;while(n<1000&&inv_costN(i,n+1)<=inv_S.m)n++;return n}

// Pontos de prestígio que o progresso total daria agora.
function inv_legado(){return Math.floor(Math.sqrt(inv_S.tot/1e6))}

// ===== Montagem (roda uma vez, na ordem original) =====

// Liga esta parte: atribui os valores iniciais e liga os botões.
function inv_iniciarBase() {
  inv_raiz = inv_host.attachShadow({ mode: "open" });

  // O estilo é um arquivo à parte (css/investidor/jogo.css), carregado dentro do Shadow DOM;
  // a partida só começa depois dele (ou de 2,5 s, se algo falhar) para o gráfico ler as cores certas.
  const estilo = document.createElement("link");

  estilo.rel = "stylesheet";

  estilo.href = "css/investidor/jogo.css?v=" + (typeof VERSAO_DO_JOGO !== "undefined" ? VERSAO_DO_JOGO : "");

  inv_raiz.appendChild(estilo);

  inv_estiloPronto = new Promise((resolver) => {
    estilo.onload = resolver;
    estilo.onerror = resolver;
    setTimeout(resolver, 2500);
  });

  const corpo = document.createElement("div");

  corpo.innerHTML = INVESTIDOR_HTML;

  inv_raiz.appendChild(corpo.firstElementChild);

  // Dados (js/investidor/dados/): o jogo usa os mesmos nomes curtos do original
  inv_A = INVESTIDOR_ATIVOS;

  inv_U = INVESTIDOR_MELHORIAS;

  inv_M = INVESTIDOR_MERCADO;

  inv_Q = INVESTIDOR_PERGUNTAS.slice();

  inv_EM = INVESTIDOR_IMPREVISTOS;

  inv_DV = INVESTIDOR_DIVERSIFICACAO;

  inv_TP = INVESTIDOR_DICAS;

  inv_LQ = INVESTIDOR_LIQUIDEZ;

  inv_T = investidorT;

  inv_R = 1.15;

  inv_KEY = "jogo-investimentos-v1";

  inv_S = {m:0,tot:0,own:inv_A.map(function(){return 0}),up:{},pp:0,t:Date.now()};

  inv_ev = {m:1,until:0,next:Date.now()+45000};

  inv_qty = 1;
}
