/* js/rua/desenho/base.js
   CORRE-CORRE: base do desenho em perspectiva. Números "aleatórios" fixos, as cores do céu de cada fase (dia, pôr do sol,
   noite, chuva, neve), a lista de brilhos da noite e as funções que todo o resto usa (perspectiva, retângulo, sombra).
   Usa o estado do motor (e) e as medidas de ruaJogo (jogo.js). A resolução segue a tela (até 3x) para o desenho ficar nítido.
*/

// Número "aleatório" fixo a partir de um inteiro: o cenário é sempre igual no mesmo ponto da rua
function ruaRuido(n) {
  let t = (Math.imul(n | 0, 0x45d9f3b) ^ 0x9e3779b9) >>> 0;

  t = Math.imul(t ^ (t >>> 16), 0x45d9f3b) >>> 0;

  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
}

// Dia e noite: a cada ~700 m o céu vai do dia à noite e volta (0 = dia, 1 = noite)
let ruaNoite = 0;

// Cenários das fases (cada um dura RUA.faseMetros; nos últimos metros um se mistura com o próximo)
const RUA_FASES_CEU = [
  { top: "#2f6fd1", mid: "#8cc3f0", bot: "#ffe2b0", noite: 0, sol: 1, solAlt: 0.1, chuva: 0, neve: 0 },          // centro, de dia
  { top: "#5a3d9a", mid: "#ee6a3c", bot: "#ffc266", noite: 0.18, sol: 1, solAlt: 0.015, chuva: 0, neve: 0 },      // pôr do sol
  { top: "#070c26", mid: "#1d2a66", bot: "#6a4f86", noite: 1, sol: 0, solAlt: 0.1, chuva: 0, neve: 0 },          // noite
  { top: "#2e3850", mid: "#56637c", bot: "#8d98ad", noite: 0.42, sol: 0, solAlt: 0.1, chuva: 1, neve: 0 },       // chuva
  { top: "#8aa3c2", mid: "#c3d2e3", bot: "#eef3f8", noite: 0.08, sol: 0.35, solAlt: 0.08, chuva: 0, neve: 1 },   // neve
];

let ruaCeu = RUA_FASES_CEU[0];

// Mistura duas cores "#rrggbb" (t = 0 dá a primeira, t = 1 dá a segunda) e devolve "#rrggbb".
function ruaMisturaHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));

  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

// Cores do céu, do sol e da cidade da fase atual, já misturadas com a próxima fase nos últimos metros e com a noite.
function ruaCeuDaFase(e) {
  const idx = Math.floor(e.dist / RUA.faseMetros);
  const a = RUA_FASES_CEU[idx % RUA.totalDeFases];
  const b = RUA_FASES_CEU[(idx + 1) % RUA.totalDeFases];
  const resto = e.dist - idx * RUA.faseMetros;
  const t = Math.max(0, Math.min(1, (resto - (RUA.faseMetros - 90)) / 90));      // mistura nos últimos 90 m da fase
  const num = (x, y) => x + (y - x) * t;

  return {
    top: ruaMisturaHex(a.top, b.top, t),
    mid: ruaMisturaHex(a.mid, b.mid, t),
    bot: ruaMisturaHex(a.bot, b.bot, t),
    noite: num(a.noite, b.noite),
    sol: num(a.sol, b.sol),
    solAlt: num(a.solAlt, b.solAlt),
    chuva: num(a.chuva, b.chuva),
    neve: num(a.neve, b.neve),
  };
}

// Nome (traduzido) da fase de índice dado, usado no banner que aparece ao mudar de fase.
function ruaNomeDaFase(indice) {
  switch (indice % 5) {
    case 0: return traduzir("rua.fase1");
    case 1: return traduzir("rua.fase2");
    case 2: return traduzir("rua.fase3");
    case 3: return traduzir("rua.fase4");
    default: return traduzir("rua.fase5");
  }
}
let ruaBrilhos = [];

// Mistura duas cores "r,g,b" (texto) com o peso t e devolve "r,g,b".
function ruaMisturar(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));

  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",")})`;
}

// Guarda um brilho (poste, farol, moeda) para ser desenhado depois da camada escura da noite, com luz aditiva.
function ruaBrilho(x, y, r, cor) {
  ruaBrilhos.push({ x, y, r, cor });
}

// Fator de perspectiva (0 a 1) para uma distância z à frente do corredor: perto = 1, longe = quase 0.
function ruaEscala(z) {
  return RUA.distanciaFocal / (Math.max(-RUA.distanciaFocal * 0.8, z) + RUA.distanciaFocal);
}

// Converte uma posição da rua (x lateral em metros, z à frente) em pixel da tela; devolve {x, y, p} com p = escala.
function ruaPonto(x, z) {
  const j = ruaJogo;
  const p = ruaEscala(z);

  return { x: j.cx + x * p * j.S, y: j.horizonte + (j.chao - j.horizonte) * p, p };
}

// Monta o caminho de um retângulo com cantos arredondados (só o caminho: quem chama usa fill ou stroke).
function ruaRetangulo(ctx, x, y, w, h, r) {
  ctx.beginPath();

  if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

// Monta o caminho de um polígono a partir de uma lista de pontos {x, y}.
function ruaPoligono(ctx, pontos) {
  ctx.beginPath();
  ctx.moveTo(pontos[0].x, pontos[0].y);

  for (let i = 1; i < pontos.length; i += 1) ctx.lineTo(pontos[i].x, pontos[i].y);

  ctx.closePath();
}

// Sombra oval no chão embaixo de um objeto.
function ruaSombra(ctx, x, y, w) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, w));

  g.addColorStop(0, "rgba(0,0,0,0.5)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(1, w), Math.max(1, w * 0.3), 0, 0, Math.PI * 2);
  ctx.fill();
}
