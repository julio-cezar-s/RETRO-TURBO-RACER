/* js/defesa/jogo/partida.js
   DEFESA DE TORRES: começar uma partida e consultas básicas do mapa (célula livre, torre numa célula, aviso na tela).
*/

// ----- Partida -----

// Zera o estado e começa uma partida nova na fase escolhida: dinheiro, vida da base, caminho e terreno.
function defesaNovaPartida(fase = defesaJogo.faseEscolhida) {
  const j = defesaJogo;
  const cfg = DEFESA_FASES[Math.max(0, Math.min(DEFESA_FASES.length - 1, fase))];
  const largura = Number(window.innerWidth) || 0;
  const altura = Number(window.innerHeight) || 0;

  j.emPe = altura > largura && largura > 0;
  j.colunas = j.emPe ? DEFESA.linhas : DEFESA.colunas;
  j.linhas = j.emPe ? DEFESA.colunas : DEFESA.linhas;

  j.fase = DEFESA_FASES.indexOf(cfg);
  j.objetivo = cfg.objetivo;
  j.vidaFase = cfg.vida;
  j.vitoria = false;

  const pontos = defesaCaminhoPara(j.emPe, j.fase);

  j.caminho = defesaMedirCaminho(pontos);
  j.celulasCaminho = defesaCelulasDoCaminho(pontos);
  j.torres = [];
  j.robos = [];
  j.tiros = [];
  j.particulas = [];
  defesaFxLimpar();
  j.minas = [];
  j.raios = [];
  j.tirosInimigos = [];
  j.energia = DEFESA.energiaInicial;
  j.sucata = cfg.sucata;
  j.onda = 0;
  j.ondaAtiva = false;
  j.auto = false;
  j.fila = [];
  j.tempoOnda = 0;
  j.reforcos = 0;
  j.reforcoRelogio = 0;
  j.sucataFracao = 0;
  j.abates = 0;
  j.compra = null;
  j.selecionada = null;
  j.hover = null;
  j.aviso = "";
  j.avisoTempo = 0;
  j.novoRecorde = false;
  j.recorde = defesaLerRecorde(j.fase);
  j.cacheHud = {};
}

// A célula (coluna, linha) está dentro do mapa, fora do caminho e sem torre?
function defesaCelulaLivre(col, linha) {
  const j = defesaJogo;

  if (col < 0 || linha < 0 || col >= j.colunas || linha >= j.linhas) return false;
  if (j.celulasCaminho.has(`${col},${linha}`)) return false;

  return !j.torres.some((t) => t.col === col && t.linha === linha);
}

// Devolve a torre que ocupa a célula, ou null.
function defesaTorreEm(col, linha) {
  return defesaJogo.torres.find((t) => t.col === col && t.linha === linha) || null;
}

// Mostra um aviso curto na tela (ex.: "dinheiro insuficiente").
function defesaAvisar(texto) {
  defesaJogo.aviso = texto;
  defesaJogo.avisoTempo = 1.8;
}
