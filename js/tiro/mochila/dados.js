/* js/tiro/mochila/dados.js
   Dados da mochila (limites e valores de cada item) e funções de guardar.
   MOCHILA DO TIRO (4.29.0): guarda o kit de vida e armas de arremesso, para usar quando quiser.
     kit         cura (vida) · só com a vida abaixo do máximo
     granada     é lançada em arco, quica e explode depois de um instante
     bomba       é plantada no chão à frente e explode depois de alguns segundos (explosão maior)
     faca        arremesso reto e rápido, acerta o primeiro inimigo no caminho
     atordoante  explode em clarão e barulho: os inimigos por perto ficam parados por alguns segundos
   Abrir a mochila (clique no ícone ou tecla T) pausa o jogo; escolher uma opção usa o item. Teclas diretas:
   H kit · G granada · B bomba · V faca · N atordoante.
   Itens da mochila: pegos do chão (soltos pelos inimigos). Só mochila, arremessos e explosões vivem aqui.
*/

const TIRO_MOCHILA = {
  kit: { maximo: 3 },
  granada: { maximo: 4, velocidade: 6, fusivel: 1.7, raio: 3.1, dano: 120 },
  bomba: { maximo: 2, fusivel: 3.2, raio: 4.3, dano: 240 },
  faca: { maximo: 6, velocidade: 26, alcance: 15, dano: 58 },
  atordoante: { maximo: 3, velocidade: 6, fusivel: 1.3, raio: 4.6, duracao: 4 },
  danoEmSi: 0.5,       // fração do dano das explosões que você também leva se estiver no raio
  gravidade: 9.5,
};

const TIRO_ITENS_DA_MOCHILA = ["kit", "granada", "bomba", "faca", "atordoante"];

// Cria uma mochila vazia (0 de cada item).
function tiroMochilaVazia() {
  const m = {};

  for (const id of TIRO_ITENS_DA_MOCHILA) m[id] = 0;

  return m;
}

// Devolve a mochila da partida, criando se ainda não existir.
function tiroMochila(jogo) {
  if (!jogo.mochila || typeof jogo.mochila !== "object") jogo.mochila = tiroMochilaVazia();

  return jogo.mochila;
}

// Soma de todas as unidades guardadas na mochila.
function tiroTotalNaMochila(jogo) {
  const m = tiroMochila(jogo);

  return TIRO_ITENS_DA_MOCHILA.reduce((soma, id) => soma + (m[id] || 0), 0);
}

// Guarda um item pego do chão; false se aquele item já está no máximo
function tiroGuardarNaMochila(jogo, id) {
  const m = tiroMochila(jogo);

  if (!TIRO_MOCHILA[id] || m[id] >= TIRO_MOCHILA[id].maximo) return false;

  m[id]++;
  jogo.avisoDeKit = 1.8;
  jogo.ultimoGuardado = id;

  return true;
}
