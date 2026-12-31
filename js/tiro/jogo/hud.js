/* js/tiro/jogo/hud.js
   JOGO DE TIRO: o HUD completo, os efeitos de tela (dano, vida baixa, aviso de onda) e o desenho de um quadro inteiro.
*/

// Desenha todo o HUD: vida, munição, pontos, onda, slots, minimapa e mochila.
function tiroDesenharHud(ctx, cw, ch, jogo) {
  const u = Math.max(0.85, Math.min(1.25, Math.min(cw, ch) / 440));
  const m = 10;

  // Placar e onda (alto, à esquerda)
  const larg = 118 * u;

  tiroPlaca(ctx, m, m, larg, 50 * u);
  tiroTexto(ctx, traduzir("tiro.placar"), m + 10, m + 16 * u, 10 * u, "rgba(180,210,255,0.85)", "left", 1.5);
  tiroTexto(ctx, String(jogo.pontos), m + 10, m + 40 * u, 22 * u, "#ffffff");
  tiroTexto(ctx, traduzir("tiro.onda", { n: Math.max(1, jogo.onda) }), m + larg - 8, m + 40 * u, 13 * u, "#37f2ff", "right");

  // Mochila (logo abaixo do placar): kits de vida guardados; H (ou o botão KIT) usa um quando a vida baixar
  tiroDesenharMochila(ctx, m, m + 56 * u, u, jogo);

  // Aviso de nova onda: pílula pequena no alto, no centro
  if (jogo.avisoDeOnda > 0 && jogo.onda > 1) {
    ctx.globalAlpha = Math.min(1, jogo.avisoDeOnda);
    tiroTexto(ctx, traduzir("tiro.onda", { n: jogo.onda }), cw / 2, 40 * u, 20 * u, "#ffd23f", "center", 2);
    ctx.globalAlpha = 1;
  }

  // Munição e vida (embaixo, à esquerda; os botões ficam à direita)
  const barra = Math.min(150 * u, cw * 0.36);
  const baixo = ch - m;
  const pouca = jogo.municao <= 3 && jogo.reserva <= 12;
  const texto = jogo.recarregando > 0 ? traduzir("tiro.recarregando") : `${jogo.municao} / ${jogo.reserva}`;

  tiroPlaca(ctx, m, baixo - 74 * u, barra + 20, 74 * u);
  tiroTexto(ctx, tiroNomeDaArma(tiroArmaAtual(jogo).id), m + 10, baixo - 56 * u, 10 * u, "rgba(180,210,255,0.85)", "left", 1.5);
  tiroTexto(ctx, texto, m + 10, baixo - 36 * u, (jogo.recarregando > 0 ? 15 : 22) * u, jogo.recarregando > 0 ? "#ffd23f" : pouca ? "#ff4d6d" : "#ffffff");
  tiroTexto(ctx, traduzir("tiro.municao"), m + 10 + barra, baixo - 36 * u, 9 * u, "rgba(180,210,255,0.7)", "right", 1.2);
  tiroTexto(ctx, traduzir("tiro.vida"), m + 10, baixo - 20 * u, 10 * u, "rgba(180,210,255,0.85)", "left", 1.5);

  const prop = Math.max(0, jogo.vida / TIRO.jogador.vidaMaxima);
  const yBarra = baixo - 14 * u;

  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(m + 10, yBarra, barra, 8 * u);
  ctx.fillStyle = prop > 0.35 ? "#37f27a" : "#ff2e63";
  ctx.fillRect(m + 10, yBarra, barra * prop, 8 * u);

  // Sem munição
  if (jogo.municao <= 0 && jogo.reserva <= 0) tiroTexto(ctx, traduzir("tiro.vazio"), cw / 2, ch * 0.7, 18 * u, "#ff4d6d", "center", 1.5);

  // Minimapa e quadros das armas
  const celulaMapa = cw >= 520 ? 4 : 3;

  if (cw >= 300) tiroDesenharMinimapa(ctx, cw, jogo);

  if (jogo.armasLiberadas > 1) tiroDesenharSlots(ctx, cw, jogo, 10 + TIRO_MAPA.length * (cw >= 300 ? celulaMapa : 0) + 14);

  // Arma nova liberada
  if (jogo.avisoDeArma > 0) {
    ctx.globalAlpha = Math.min(1, jogo.avisoDeArma);
    tiroTexto(ctx, traduzir("tiro.armaNova", { nome: tiroNomeDaArma(TIRO.armas[jogo.armaNova].id) }), cw / 2, ch * 0.2, 16 * u, "#7dffb0", "center", 1.5);
    tiroTexto(ctx, String(jogo.armaNova + 1), cw / 2, ch * 0.2 + 22 * u, 12 * u, "rgba(255,255,255,0.8)", "center");
    ctx.globalAlpha = 1;
  }
}

// Efeitos por cima da tela: clarão vermelho de dano, borda de vida baixa e aviso de onda.
function tiroDesenharEfeitos(ctx, cw, ch, jogo) {
  // Vinheta suave de lente: escurece os cantos e dá foco ao centro
  const vinheta = ctx.createRadialGradient(cw / 2, ch / 2, ch * 0.35, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);

  vinheta.addColorStop(0, "rgba(0,0,10,0)");
  vinheta.addColorStop(1, "rgba(0,0,10,0.5)");
  ctx.fillStyle = vinheta;
  ctx.fillRect(0, 0, cw, ch);

  // Luz quente do tiro iluminando o cenário
  if (jogo.clarao > 0) {
    const luz = ctx.createRadialGradient(cw / 2, ch * 0.78, 10, cw / 2, ch * 0.78, ch * 0.75);

    luz.addColorStop(0, `rgba(255,190,90,${(0.22 * jogo.clarao / 0.07).toFixed(3)})`);
    luz.addColorStop(1, "rgba(255,120,30,0)");
    ctx.fillStyle = luz;
    ctx.fillRect(0, 0, cw, ch);
  }

  // Clarão da granada atordoante (você perto) e fogo de explosão próxima
  if (jogo.brilho > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.92, jogo.brilho).toFixed(3)})`;
    ctx.fillRect(0, 0, cw, ch);
  }

  // Dano e vida baixa: bordas vermelhas
  const baixa = jogo.vida > 0 && jogo.vida < 30 ? 0.18 + Math.sin(jogo.passo * 0 + performance.now() / 220) * 0.06 : 0;
  const alfa = Math.max(Math.min(0.6, jogo.piscaDeDano * 1.3), baixa);

  if (alfa > 0) {
    const grad = ctx.createRadialGradient(cw / 2, ch / 2, ch * 0.25, cw / 2, ch / 2, ch * 0.85);

    grad.addColorStop(0, "rgba(255,0,40,0)");
    grad.addColorStop(1, `rgba(255,0,40,${alfa.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
  }
}

// Desenha um quadro completo: mundo em 3D, arma, HUD e efeitos.
function tiroDesenharQuadro() {
  const canvas = document.getElementById("tiroCanvas");

  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const { largura: W, altura: H } = tiroJogo;

  tiroRenderizarMundo(ctx, W, H, tiroJogo);

  const camada = document.getElementById("tiroHudCanvas");
  const hud = camada && camada.getContext ? camada.getContext("2d") : null;

  if (!hud) return;

  const dpr = tiroJogo.dpr || 1;
  const cw = camada.width / dpr;
  const ch = camada.height / dpr;

  hud.setTransform(dpr, 0, 0, dpr, 0, 0);
  hud.clearRect(0, 0, cw, ch);
  tiroDesenharEfeitos(hud, cw, ch, tiroJogo);
  tiroEfeitosAtras(hud, cw, ch, tiroJogo);
  tiroDesenharArma(hud, cw, ch, tiroJogo);
  tiroEfeitosFrente(hud, cw, ch);
  tiroDesenharMira(hud, cw, ch, tiroJogo);
  tiroDesenharHud(hud, cw, ch, tiroJogo);
}
