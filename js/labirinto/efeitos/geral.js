/* js/labirinto/efeitos/geral.js
   EFEITOS DO LABIRINTO (4.59.0): o maestro. labEfeitosQuadro(j) é chamado a cada quadro por jogo/desenho.js, depois do
   motor 3D: atualiza a poeira, desenha a camada de luz, aplica a câmera e o filtro de cor. labEfeitosAcabamentoHud
   desenha o granulado e a sombra do chão no HUD. Com qualidade baixa os efeitos encolhem sozinhos.
*/

const labEfeitos = { poeira: [], angAnt: null, instante: 0, giro: 0, reduzir: null };

// O aparelho pediu para reduzir movimento? (lido uma vez)
function labEfeitosReduzir() {
  if (labEfeitos.reduzir === null) {
    try {
      labEfeitos.reduzir = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (erro) {
      labEfeitos.reduzir = false;
    }
  }

  return labEfeitos.reduzir;
}

// Zera a memória dos efeitos e tira a câmera da posição (ao sair do jogo ou reiniciar).
function labEfeitosLimpar() {
  labEfeitos.angAnt = null;
  labEfeitos.giro = 0;
  labEfeitos.poeira.length = 0;
  labCameraAplicar([document.getElementById("labCanvas"), document.getElementById("labFxCanvas")], null);
}

// Roda os efeitos de um quadro. luz = intensidade da lanterna já calculada pelo desenho.
function labEfeitosQuadro(j, luz) {
  const agora = (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000;
  const dt = Math.max(0.001, Math.min(0.05, agora - (labEfeitos.instante || agora - 0.016)));

  labEfeitos.instante = agora;

  // giro da câmera (rad/s), suavizado
  let dAng = 0;

  if (labEfeitos.angAnt !== null) {
    dAng = Math.atan2(Math.sin(j.ang - labEfeitos.angAnt), Math.cos(j.ang - labEfeitos.angAnt));
    if (Math.abs(dAng) > 1) dAng = 0;   // teletransporte (nova partida): não vira efeito
  }

  labEfeitos.angAnt = j.ang;
  labEfeitos.giro += (dAng / dt - labEfeitos.giro) * Math.min(1, dt * 8);

  const jogando = j.estado === "jogando" || j.estado === "susto";
  const velocidade = jogando ? Math.max(0, Math.min(1, (j.velocidade || 0) / LAB.jogador.correr)) : 0;
  const poeira = labEfeitos.poeira;

  labPoeiraPreparar(poeira, jogando ? Math.round(LAB_POEIRA.quantidade * Math.min(1, (j.qualidade || 1) + 0.15)) : 0);
  labPoeiraPasso(poeira, dt, dAng, velocidade);

  // camada de luz
  const camadaFx = document.getElementById("labFxCanvas");
  const hud = document.getElementById("labHudCanvas");
  const g = labFxContexto(camadaFx, hud);

  if (g) labFxDesenhar(g, camadaFx.width, camadaFx.height, jogando && !j.escondido ? luz : luz * 0.5, jogando ? j.perigo : 0, poeira, j.tempo, j.dpr || 1);

  // câmera e cor
  const imagem = document.getElementById("labCanvas");
  const pose = jogando
    ? labCameraPose({ tempo: j.tempo, velocidade, balanco: j.balanco || 0, correndo: velocidade > 0.8, giro: labEfeitos.giro, perigo: j.perigo || 0, susto: j.estado === "susto", reduzir: labEfeitosReduzir() })
    : null;

  labCameraAplicar([imagem, camadaFx], pose);
  labFiltroAplicar(imagem, jogando ? j.perigo : 0);
}

// Acabamento por cima do HUD: sombra do chão e granulado.
function labEfeitosAcabamentoHud(g, cw, ch) {
  labSombraDoChao(g, cw, ch);
  labGranuladoDesenhar(g, cw, ch);
}
