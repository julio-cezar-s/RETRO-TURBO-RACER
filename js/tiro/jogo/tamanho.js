/* js/tiro/jogo/tamanho.js
   JOGO DE TIRO: tamanho do desenho (altura fixa, largura segue a tela) e qualidade automática pela velocidade dos quadros.
*/

// ----- Tamanho do desenho: altura fixa, largura segue a proporção da tela -----

// Ajusta o tamanho do desenho: altura fixa e largura segue a proporção da tela.
function tiroAjustarTamanho() {
  const canvas = document.getElementById("tiroCanvas");
  const tela = document.getElementById("tiroScreen");

  if (!canvas || !tela) return;

  const larguraDaTela = tela.clientWidth || window.innerWidth || 640;
  const alturaDaTela = tela.clientHeight || window.innerHeight || 360;
  const proporcao = larguraDaTela / Math.max(1, alturaDaTela);

  // Resolução do 3D: segue o tamanho real da tela (com o pixel do aparelho), entre o mínimo e o teto, e a
  // "qualidade" (1 = cheia) cai sozinha se o aparelho não der conta (ver tiroAjustarQualidade).
  const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  const qualidade = tiroJogo.qualidade || 1;
  const alvo = alturaDaTela * Math.min(dpr, 1.5) * qualidade;
  const altura = Math.round(Math.max(TIRO.alturaInterna * Math.min(1, qualidade + 0.25), Math.min(TIRO.alturaMaxima, alvo)));

  tiroJogo.altura = altura;
  tiroJogo.largura = Math.max(TIRO.larguraMinima, Math.min(TIRO.larguraMaxima, Math.round(altura * proporcao)));
  canvas.width = tiroJogo.largura;
  canvas.height = tiroJogo.altura;

  // Camada do HUD e da arma: resolução real da tela (texto e arma nítidos)
  const camada = document.getElementById("tiroHudCanvas");

  tiroJogo.dpr = dpr;

  if (camada) {
    camada.width = Math.round(larguraDaTela * dpr);
    camada.height = Math.round(alturaDaTela * dpr);
  }
}

// Qualidade adaptativa: mede o tempo médio dos quadros; se passar de ~26 ms baixa a resolução do 3D, se sobrar
// folga por bastante tempo sobe de novo (nunca acima de 1).
function tiroAjustarQualidade(instante) {
  const j = tiroJogo;

  if (!j.medidaQuadros) j.medidaQuadros = { n: 0, soma: 0, ultimo: 0, calma: 0 };

  const m = j.medidaQuadros;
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
    nova = Math.max(TIRO.qualidadeMinima, atual * 0.85);
    m.calma = 0;
  } else if (media < 17.5 && ++m.calma >= 5) {
    nova = Math.min(1, atual * 1.12);
    m.calma = 0;
  } else if (media >= 17.5) {
    m.calma = 0;
  }

  if (Math.abs(nova - atual) > 0.01) {
    j.qualidade = nova;
    tiroAjustarTamanho();
  }
}
