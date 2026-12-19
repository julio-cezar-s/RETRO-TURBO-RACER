// js/carros/desbloqueio.js
// Carros como prêmio de pontuação (4.2.0).
//
// Regra: o próximo carro bloqueado (o primeiro da lista em carros/catalogo.js) abre quando a
// pontuação de UMA partida chega à meta dele ("pontos"). Só um carro abre por partida: se a
// meta seguinte também já tiver sido batida, ela fica para a próxima partida. O carro abre na
// hora (aviso na tela e som), fica salvo no navegador e aparece liberado na tela de escolha.
//
// Quem chama: sistemas/pontos.js (a cada ganho de pontos), game/loop.js e game/reset.js.

const AVISO_DE_CARRO = 180;     // quadros do aviso na tela (~3 s)

const avisoDeCarro = {
  quadros: 0,
  id: "",
};

// Carro conquistado na partida em andamento (null = nenhum ainda)
let carroConquistadoNaPartida = null;

function reiniciarDesbloqueioDaPartida() {
  carroConquistadoNaPartida = null;
  avisoDeCarro.quadros = 0;
  avisoDeCarro.id = "";
}

// Chamada a cada ganho de pontos. Retorna o carro recém-liberado, ou null.
function verificarDesbloqueioDeCarro(pontos) {
  if (carroConquistadoNaPartida) return null;

  const proximo = proximoCarroParaLiberar();
  if (!proximo || pontos < proximo.pontos) return null;

  liberarCarro(proximo.id);
  carroConquistadoNaPartida = proximo.id;

  avisoDeCarro.id = proximo.id;
  avisoDeCarro.quadros = AVISO_DE_CARRO;

  if (typeof tocarSomDeCarroNovo === "function") tocarSomDeCarroNovo();

  return proximo;
}

function atualizarAvisoDeCarro(dt) {
  if (avisoDeCarro.quadros > 0) avisoDeCarro.quadros -= dt;
}

// Fanfarra curta e ascendente (sintetizada, como os sons do combo)
function tocarSomDeCarroNovo() {
  if (typeof tocarAmostra === "function" && tocarAmostra("carroNovo", { volume: 0.8 })) return;
  if (typeof tocarNota !== "function") return;

  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    tocarNota({ freq, atraso: i * 0.1, duracao: i === 3 ? 0.42 : 0.18, volume: 0.12, tipo: "square" });
  });
}

// Linha no resumo do Game Over
function resumoDeCarroNovo() {
  const carro = buscarCarro(carroConquistadoNaPartida);

  return carro ? traduzir("carros.resumo", { nome: traduzir(carro.rotulo) }) : "";
}

// Pílula dourada com o carro novo (ecras/hud.js: desenharPilulaDeAviso)
function desenharAvisoDeCarro() {
  if (avisoDeCarro.quadros <= 0) return;

  const carro = buscarCarro(avisoDeCarro.id);
  if (!carro) return;

  desenharPilulaDeAviso({
    cor: "#ffd23f",
    etiqueta: traduzir("carros.novo"),
    texto: traduzir(carro.rotulo),
    progresso: avisoDeCarro.quadros / AVISO_DE_CARRO,
  });
}
