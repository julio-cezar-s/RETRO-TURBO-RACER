/* js/rua/efeitos/calculo.js
   EFEITOS DO CORRE-CORRE (4.63.0): contas puras (sem desenhar), por isso fáceis de testar. O desenho está em particulas.js e
   acabamento.js; geral.js liga tudo ao quadro de js/rua/desenho/quadro.js.
*/

// ----- Ajustes -----

const RUA_FX = {
  tetoPoeira: 70, // nuvens de poeira vivas ao mesmo tempo
  tetoFaiscas: 60, // brilhos de moeda e de itens
  zoomMaximo: 0.04, // zoom extra na velocidade máxima (efeito de "esticar" a visão)
  inclinacaoMaxima: 0.022, // radianos (~1,2°) ao trocar de pista
  mergulhoDoPouso: 0.024, // fração da altura da tela que a câmera afunda ao pousar
  alfaDoGrao: 0.05,
  reduzido: 0.25, // com "reduzir movimento" sobra 25% das partículas e a câmera fica parada
};

// ----- Funções -----

// Quantas partículas valem a pena: respeita o teto, o que já está vivo e o "reduzir movimento".
function ruaFxQuantidade(pedido, vivas, teto, reduzido) {
  const alvo = Math.round(pedido * (reduzido ? RUA_FX.reduzido : 1));

  return Math.max(0, Math.min(alvo, teto - vivas));
}

// Aproxima um valor do alvo de forma suave (independe da taxa de quadros).
function ruaFxSuavizar(atual, alvo, dt, taxa) {
  return atual + (alvo - atual) * Math.min(1, Math.max(0, dt * taxa));
}

// Cor (r,g,b) da poeira: molhada na chuva, branca na neve, areia no resto.
function ruaFxCorDaPoeira(chuva, neve) {
  if (neve > 0.5) return "235,242,250";
  if (chuva > 0.5) return "140,155,175";

  return "196,176,140";
}

// Posição da câmera: zoom que cresce com a velocidade, inclinação para o lado da troca de pista e afundamento no pouso.
// lateral = pista alvo - posição atual (em pistas); pouso = 0..1 (1 = acabou de pousar).
function ruaFxCamera(vel, velInicial, velMaxima, lateral, pouso) {
  const faixa = Math.max(1e-6, velMaxima - velInicial);
  const rapidez = Math.max(0, Math.min(1, ((Number.isFinite(vel) ? vel : velInicial) - velInicial) / faixa));
  const lado = Math.max(-1, Math.min(1, Number(lateral) || 0));
  const dip = Math.max(0, Math.min(1, Number(pouso) || 0));

  return { zoom: 1 + RUA_FX.zoomMaximo * rapidez, rot: lado * RUA_FX.inclinacaoMaxima, dy: dip * RUA_FX.mergulhoDoPouso };
}

// Nuvem de poeira: sai em leque para trás/lados e sobe um pouco. Valores em "alturas de corredor" (1 = a altura da tela / 40).
function ruaFxPoeira(n, forca, sorte) {
  const lista = [];

  for (let i = 0; i < n; i++) {
    const lado = (sorte() - 0.5) * 2;

    lista.push({ vx: lado * (0.6 + sorte()) * forca, vy: (0.25 + sorte() * 0.6) * forca, vida: 0.35 + sorte() * 0.4, tam: 0.8 + sorte() * 1.1 });
  }

  return lista;
}

// Faíscas douradas de moeda: estouram em círculo e sobem.
function ruaFxFaiscas(n, sorte) {
  const lista = [];

  for (let i = 0; i < n; i++) {
    const a = (i / Math.max(1, n)) * Math.PI * 2 + sorte() * 0.5;
    const v = 0.9 + sorte() * 1.1;

    lista.push({ vx: Math.cos(a) * v, vy: Math.sin(a) * v + 0.6, vida: 0.3 + sorte() * 0.25, tam: 0.7 + sorte() * 0.6 });
  }

  return lista;
}

// Força do reflexo do sol (0 a 1): só de dia, com céu limpo.
function ruaFxForcaDoSol(sol, noite, chuva, neve) {
  const f = (Number(sol) || 0) * (1 - Math.max(0, Math.min(1, noite))) * (1 - Math.max(Number(chuva) || 0, Number(neve) || 0) * 0.85);

  return Math.max(0, Math.min(1, f));
}

// Cor da graduação por cima da cena: quente de dia, azulada à noite, esverdeada na chuva. Devolve { cor, alfa }.
function ruaFxGradacao(noite, chuva, neve) {
  const n = Math.max(0, Math.min(1, noite));
  const c = Math.max(0, Math.min(1, chuva));
  const v = Math.max(0, Math.min(1, neve));
  const quente = (1 - n) * (1 - c) * (1 - v);
  const frio = Math.max(n, c * 0.7, v * 0.6);

  return { quente: Number((0.07 * quente).toFixed(3)), frio: Number((0.09 * frio).toFixed(3)) };
}

// Avança uma lista de partículas em "unidades de tela" (vx, vy, vida); devolve só as vivas.
function ruaFxAvancar(lista, dt, gravidade, arrasto) {
  for (const p of lista) {
    p.vy -= gravidade * dt;
    p.vx *= Math.max(0, 1 - arrasto * dt);
    p.x += p.vx * dt;
    p.y = Math.max(0, p.y + p.vy * dt);
    p.vida -= dt;
  }

  return lista.filter((p) => p.vida > 0 && Number.isFinite(p.x) && Number.isFinite(p.y));
}
