/* js/game/efeitos/particulas.js
   EFEITOS DA CORRIDA (4.64.0): estado da câmera e poeira dos pneus. A poeira reaproveita o sistema de partículas do jogo
   (criarParticula, tipo "fumaca"), então é desenhada e apagada pelo código que já existe em js/entities.js.
*/

const corridaFx = {
  zoomTurbo: 0, // 0 a 1, suavizado
  rapidez: 0, // 0 a 1, suavizado
  steer: 0,
  tempo: 0,
  sobra: 0, // fração de nuvem que sobrou do quadro anterior
  reduzir: null,
};

// O aparelho pediu para reduzir movimento? (lido uma vez)
function corridaFxReduzir() {
  if (corridaFx.reduzir === null) {
    try {
      corridaFx.reduzir = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (erro) {
      corridaFx.reduzir = false;
    }
  }

  return corridaFx.reduzir;
}

// Poeira dos dois pneus traseiros: some em baixa velocidade e cresce com a velocidade.
function corridaFxEmitirPoeira(dt) {
  const aj = corridaFxPoeiraNoIntervalo(corridaFx.rapidez, dt / 60, corridaFx.sobra);

  corridaFx.sobra = aj.sobra;

  const n = corridaFxQuantidade(aj.n, corridaFxReduzir());

  if (n <= 0) return;

  const caixa = obterCaixaDoJogador();
  const pneuY = caixa.y + caixa.h * 0.95;

  for (let i = 0; i < n; i++) {
    const lado = i % 2 ? 1 : -1;
    const d = corridaFxNuvem(lado, corridaFx.steer, corridaFx.rapidez, Math.random);

    criarParticula({
      x: caixa.cx + lado * caixa.w * 0.3 + d.dx,
      y: pneuY,
      vx: d.vx,
      vy: d.vy,
      vida: d.vida,
      vidaMax: d.vida,
      tamanho: d.tamanho,
      cresce: 0.16,
      cor: "#b9ab92",
      tipo: "fumaca",
    });
  }
}

// Um passo de simulação (dt em quadros de 1/60 s): atualiza câmera suavizada e emite poeira.
function corridaFxPasso(dt) {
  const alvoRapidez = Math.max(0, Math.min(1, (gameState.gameSpeed - 5) / 14));

  corridaFx.rapidez = corridaFxSuavizar(corridaFx.rapidez, alvoRapidez, dt, 0.08);
  corridaFx.zoomTurbo = corridaFxSuavizar(corridaFx.zoomTurbo, gameState.isTurboActive ? 1 : 0, dt, 0.12);
  corridaFx.steer = corridaFxSuavizar(corridaFx.steer, player.steer || 0, dt, 0.2);
  corridaFx.tempo += dt / 60;

  if (!gameState.isGameOver) corridaFxEmitirPoeira(dt);
}
