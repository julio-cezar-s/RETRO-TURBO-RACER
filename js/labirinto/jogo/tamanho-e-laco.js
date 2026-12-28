/* js/labirinto/jogo/tamanho-e-laco.js
   LABIRINTO SOMBRIO: tamanho do desenho (acompanha a tela, com limite), qualidade automática e o laço de animação.
*/

// ----- Tamanho do desenho: acompanha a tela, com limite; a qualidade cai sozinha se o aparelho não der conta -----

// Ajusta o tamanho do desenho à tela, com um limite.
function labAjustarTamanho() {
  const canvas = document.getElementById("labCanvas");
  const tela = document.getElementById("labirintoScreen");

  if (!canvas || !tela) return;

  const larguraDaTela = tela.clientWidth || window.innerWidth || 640;
  const alturaDaTela = tela.clientHeight || window.innerHeight || 360;
  const proporcao = larguraDaTela / Math.max(1, alturaDaTela);
  const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  const q = labJogo.qualidade || 1;
  const alvo = alturaDaTela * Math.min(dpr, 1.5) * q;
  const altura = Math.round(Math.max(LAB.tela.alturaInterna * Math.min(1, q + 0.25), Math.min(LAB.tela.alturaMaxima, alvo)));

  labJogo.altura = altura;
  labJogo.largura = Math.max(200, Math.min(LAB.tela.larguraMaxima, Math.round(altura * proporcao)));
  labJogo.dpr = dpr;

  const camada = document.getElementById("labHudCanvas");

  if (camada) {
    camada.width = Math.round(larguraDaTela * dpr);
    camada.height = Math.round(alturaDaTela * dpr);
  }

  labVinhetaCache = { w: 0, h: 0, grad: null };
}

// Baixa ou sobe a qualidade sozinha conforme a velocidade dos quadros.
function labAjustarQualidade(instante) {
  const j = labJogo;

  if (!j.medida) j.medida = { n: 0, soma: 0, ultimo: 0, calma: 0 };

  const m = j.medida;
  const passou = m.ultimo ? instante - m.ultimo : 0;

  m.ultimo = instante;

  if (passou <= 0 || passou > 250) return;

  m.n++;
  m.soma += passou;

  if (m.n < 40) return;

  const media = m.soma / m.n;

  m.n = 0;
  m.soma = 0;

  const atual = j.qualidade || 1;
  let nova = atual;

  if (media > 26) {
    nova = Math.max(LAB.tela.qualidadeMinima, atual * 0.85);
    m.calma = 0;
  } else if (media < 17.5 && ++m.calma >= 5) {
    nova = Math.min(1, atual * 1.12);
    m.calma = 0;
  } else if (media >= 17.5) {
    m.calma = 0;
  }

  if (Math.abs(nova - atual) > 0.01) {
    j.qualidade = nova;
    labAjustarTamanho();
  }
}

// ----- Laço -----

// Um quadro do laço de animação.
function labLaco(instante) {
  const j = labJogo;

  if (j.estado !== "jogando" && j.estado !== "susto") {
    j.quadroPedido = 0;

    return;
  }

  const dt = Math.min(0.05, Math.max(0, (instante - j.ultimoInstante) / 1000));

  j.ultimoInstante = instante;

  try {
    labAjustarQualidade(instante);

    if (j.estado === "jogando") {
      labAtualizar(j, dt);
    } else {
      j.tempo += dt;
      j.susto -= dt;

      if (j.susto <= 0) {
        labTerminar(false, true);
      }
    }

    labDesenharQuadro();
  } catch (erro) {
    console.error(erro);
    j.estado = "pausado";
    labMostrarPainel("pausa");

    return;
  }

  if (j.estado === "jogando" || j.estado === "susto") j.quadroPedido = requestAnimationFrame(labLaco);
}

// Liga o laço de animação.
function labIniciarLaco() {
  if (labJogo.quadroPedido) cancelAnimationFrame(labJogo.quadroPedido);

  labJogo.ultimoInstante = performance.now();
  labJogo.quadroPedido = requestAnimationFrame(labLaco);
}
