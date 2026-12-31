// Investidor — efeitos de realismo (4.61.0): contas puras, sem tocar na tela (por isso são fáceis de testar).
// O desenho dos efeitos mora em particulas.js (elementos soltos), grafico.js (brilho do gráfico) e geral.js (liga tudo).

// ===== Ajustes =====

const INV_FX = {
  maxParticulas: 48, // teto de partículas vivas ao mesmo tempo (protege celulares fracos)
  moedasPorClique: 6, // moedas que saltam ao tocar em Trabalhar
  confetes: 28, // confete numa conquista ou aposentadoria
  variacaoMinima: 1e-9, // abaixo disso o preço é considerado igual (não pisca)
  reduzido: 0.25, // com "reduzir movimento" sobra 25% das partículas
};

// ===== Funções =====

// Direção da mudança de um valor: "up", "down" ou "" (igual ou inválido).
function invFxDirecao(antes, depois) {
  if (!Number.isFinite(antes) || !Number.isFinite(depois) || antes === 0) return "";

  const rel = (depois - antes) / Math.abs(antes);

  if (Math.abs(rel) < INV_FX.variacaoMinima) return "";

  return rel > 0 ? "up" : "down";
}

// Quantas partículas valem a pena: respeita o teto, o que já está vivo e o modo "reduzir movimento".
function invFxQuantidade(pedido, vivas, reduzido) {
  const alvo = Math.round(pedido * (reduzido ? INV_FX.reduzido : 1));

  return Math.max(0, Math.min(alvo, INV_FX.maxParticulas - vivas));
}

// Moedas que saltam: sobem com leve abertura para os lados, giram e caem (valores para variáveis CSS).
function invFxMoedas(n, sorte) {
  const lista = [];

  for (let i = 0; i < n; i++) {
    const lado = (sorte() - 0.5) * 2; // -1..1

    lista.push({
      dx: Math.round(lado * (28 + sorte() * 34)), // px para o lado
      dy: -Math.round(46 + sorte() * 52), // px para cima (pico do salto)
      giro: Math.round((sorte() - 0.5) * 720), // graus
      atraso: Math.round(sorte() * 70), // ms
      tam: Math.round(9 + sorte() * 5), // px
    });
  }

  return lista;
}

// Confete: abre em leque para cima e cai com a gravidade (o CSS faz a queda).
function invFxConfete(n, sorte) {
  const cores = ["#3ddc84", "#e6c35c", "#4aa3ff", "#ff6b5b", "#c58bff"];
  const lista = [];

  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (sorte() - 0.5) * 2.2; // leque de ~126° para cima
    const forca = 90 + sorte() * 150;

    lista.push({
      dx: Math.round(Math.cos(ang) * forca),
      dy: Math.round(Math.sin(ang) * forca),
      giro: Math.round((sorte() - 0.5) * 900),
      atraso: Math.round(sorte() * 120),
      tam: Math.round(5 + sorte() * 4),
      cor: cores[Math.floor(sorte() * cores.length) % cores.length],
    });
  }

  return lista;
}

// Pontos do gráfico (log10) já em pixels. Devolve null se faltar dado; usado para achar a ponta da linha.
function invFxPontosGrafico(h, largura, altura, margem) {
  if (!h || h.length < 2 || !(largura > 0) || !(altura > 0)) return null;

  const ph = altura - 24;
  const pw = largura - margem * 2;
  const L = h.map((v) => Math.log10(v + 1));
  let mx = Math.max.apply(null, L);
  const mn = Math.min.apply(null, L);

  if (mx - mn < 0.3) mx = mn + 0.3;

  return L.map((v, i) => ({ x: margem + (pw * i) / (L.length - 1), y: 8 + ph * (1 - (v - mn) / (mx - mn)) }));
}

// Ruído para o grão de filme: lado*lado pixels cinza com alfa aleatório (devolve null se o canvas não puder).
function invFxRuido(lado, sorte) {
  const cv = document.createElement("canvas");

  cv.width = cv.height = lado;

  const c = cv.getContext && cv.getContext("2d");
  const img = c && c.createImageData ? c.createImageData(lado, lado) : null;

  if (!img || !img.data) return null;

  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.floor(sorte() * 255);

    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }

  c.putImageData(img, 0, 0);

  return cv.toDataURL ? cv.toDataURL("image/png") : null;
}
