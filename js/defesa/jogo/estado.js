/* js/defesa/jogo/estado.js
   DEFESA DE TORRES: estado da partida (dinheiro, vida da base, torres, robôs, tiros, ondas, velocidade) guardado em defesaJogo,
   mais duas perguntas simples sobre a tela. Todos os outros arquivos de js/defesa/jogo/ leem e mudam este objeto.
   A tela de escolha (js/tela-inicial/menu.js) chama abrirDefesa(). Dados em js/defesa/dados.js.
*/

const defesaJogo = {
  estado: "parado", // parado | inicio | jogando | pausado | fim
  fase: 0,
  faseEscolhida: 0,
  liberadas: 0,
  vitoria: false,
  objetivo: 10,
  vidaFase: 1,
  emPe: false,
  colunas: DEFESA.colunas,
  linhas: DEFESA.linhas,
  caminho: null,
  celulasCaminho: new Set(),
  torres: [],
  robos: [],
  tiros: [],
  particulas: [],
  minas: [],
  raios: [],
  tirosInimigos: [],
  energia: DEFESA.energiaInicial,
  sucata: DEFESA.sucataInicial,
  onda: 0,
  ondaAtiva: false,
  auto: false,
  fila: [],
  tempoOnda: 0,
  abates: 0,
  velocidade: 1,
  compra: null,
  selecionada: null,
  hover: null,
  quadroPedido: 0,
  ultimoTempo: 0,
  relogio: 0,
  aviso: "",
  avisoTempo: 0,
  recorde: 0,
  novoRecorde: false,
  tam: { w: 640, h: 360, cel: 40, ox: 0, oy: 0, dpr: 1 },
  cacheHud: {},
  entradaLigada: false,
};

// A tela da defesa está aberta (visível)?
function defesaTelaAberta() {
  const tela = document.getElementById("defesaScreen");

  return Boolean(tela) && !tela.classList.contains("hidden");
}

// O aparelho é de toque (celular/tablet)? Muda dicas e tamanhos de botões.
function defesaEhToque() {
  try {
    return Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  } catch (erro) {
    return false;
  }
}
