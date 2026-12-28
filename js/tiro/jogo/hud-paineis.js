/* js/tiro/jogo/hud-paineis.js
   JOGO DE TIRO: pedaços do HUD: nome da arma, fila de armas, minimapa, placa da mochila (com o botão de toque por cima) e nome dos itens.
*/

// Nome traduzido de uma arma.
function tiroNomeDaArma(id) {
  const nomes = {
    pistola: traduzir("tiro.armaPistola"),
    escopeta: traduzir("tiro.armaEscopeta"),
    submetralhadora: traduzir("tiro.armaSubmetralhadora"),
    plasma: traduzir("tiro.armaPlasma"),
  };

  return nomes[id] || "";
}

// Fileira de quadradinhos 1-4 sob o minimapa: arma em mãos acesa, bloqueadas apagadas
function tiroDesenharSlots(ctx, cw, jogo, y) {
  const lado = 20;
  const folga = 5;
  const total = TIRO.armas.length * (lado + folga) - folga;
  let x = cw - total - 10;

  TIRO.armas.forEach((a, i) => {
    const livre = i < jogo.armasLiberadas;
    const atual = i === jogo.arma;

    ctx.fillStyle = atual ? "rgba(0,229,255,0.35)" : "rgba(6,10,22,0.58)";
    ctx.fillRect(x, y, lado, lado);
    ctx.lineWidth = atual ? 2 : 1;
    ctx.strokeStyle = atual ? "#00e5ff" : "rgba(120,200,255,0.25)";
    ctx.strokeRect(x, y, lado, lado);
    tiroTexto(ctx, String(i + 1), x + lado / 2, y + 15, 12, livre ? "#ffffff" : "rgba(255,255,255,0.25)", "center");
    x += lado + folga;
  });
}

// Desenha o minimapa com paredes, jogador e inimigos.
function tiroDesenharMinimapa(ctx, cw, jogo) {
  const celula = cw >= 520 ? 4 : 3;
  const largura = TIRO_MAPA[0].length * celula;
  const altura = TIRO_MAPA.length * celula;
  const x0 = cw - largura - 10;
  const y0 = 10;

  tiroPlaca(ctx, x0 - 4, y0 - 4, largura + 8, altura + 8, 6);

  for (let y = 0; y < TIRO_MAPA.length; y++) {
    for (let x = 0; x < TIRO_MAPA[0].length; x++) {
      const tipo = tiroParedeEm(x, y);

      if (!tipo) continue;

      ctx.fillStyle = TIRO_COR_DA_PAREDE[tipo];
      ctx.fillRect(x0 + x * celula, y0 + y * celula, celula, celula);
    }
  }

  ctx.fillStyle = "#ff2e63";

  for (const e of jogo.inimigos) {
    if (e.estado !== "morrendo") {
      ctx.beginPath();
      ctx.arc(x0 + e.x * celula, y0 + e.y * celula, celula * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const px = x0 + jogo.x * celula;
  const py = y0 + jogo.y * celula;

  ctx.fillStyle = "#00e5ff";
  ctx.beginPath();
  ctx.arc(px, py, celula * 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#00e5ff";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px + Math.cos(jogo.ang) * celula * 2.6, py + Math.sin(jogo.ang) * celula * 2.6);
  ctx.stroke();
}

// Desenha a placa da mochila no HUD (o botão de toque fica invisível por cima).
function tiroDesenharMochila(ctx, x, y, u, jogo) {
  const total = tiroTotalNaMochila(jogo);
  const w = 78 * u;
  const h = 30 * u;

  tiroPlaca(ctx, x, y, w, h);
  tiroPosicionarBotaoDaMochila(x, y, w, h);

  // mochilinha: corpo, bolso e alça (o clique de verdade é do botão HTML #tiroMochilaBtn, por cima)
  const bx = x + 10 * u;
  const by = y + 7 * u;

  ctx.strokeStyle = "rgba(190,215,255,0.9)";
  ctx.lineWidth = Math.max(1.5, 1.8 * u);
  ctx.beginPath();
  ctx.arc(bx + 7 * u, by + 1 * u, 4 * u, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = total > 0 ? "#3b6ea8" : "#2a3a52";
  ctx.fillRect(bx, by + 1 * u, 14 * u, 16 * u);
  ctx.fillStyle = total > 0 ? "#f4f4f4" : "#8a96a8";
  ctx.fillRect(bx + 3 * u, by + 7 * u, 8 * u, 7 * u);
  ctx.fillStyle = total > 0 ? "#e0245e" : "#5a3a48";
  ctx.fillRect(bx + 6.2 * u, by + 8 * u, 1.6 * u, 5 * u);
  ctx.fillRect(bx + 4.5 * u, by + 9.7 * u, 5 * u, 1.6 * u);

  tiroTexto(ctx, `x${total}`, x + w - 8 * u, y + 21 * u, 15 * u, total > 0 ? "#ffffff" : "rgba(180,210,255,0.6)", "right");

  if (jogo.avisoDeKit > 0) {
    const id = jogo.ultimoGuardado || "kit";

    ctx.globalAlpha = Math.min(1, jogo.avisoDeKit);
    tiroTexto(ctx, traduzir("tiro.guardado", { item: tiroNomeDoItem(id) }), x + w + 8 * u, y + 20 * u, 11 * u, "#7dffb0", "left", 1.2);
    ctx.globalAlpha = 1;
  }
}

// O botão HTML (clicável) fica exatamente por cima da placa desenhada; só mexe no estilo quando o tamanho muda
let tiroPosicaoDoBotaoDaMochila = "";

// Põe o botão invisível da mochila exatamente em cima da placa desenhada.
function tiroPosicionarBotaoDaMochila(x, y, w, h) {
  const botao = document.getElementById("tiroMochilaBtn");
  const dpr = tiroJogo.dpr || 1;

  if (!botao || !botao.style) return;

  const chave = [x, y, w, h, dpr].join(",");

  if (chave === tiroPosicaoDoBotaoDaMochila) return;

  tiroPosicaoDoBotaoDaMochila = chave;
  botao.style.left = `${x / dpr}px`;
  botao.style.top = `${y / dpr}px`;
  botao.style.width = `${w / dpr}px`;
  botao.style.height = `${h / dpr}px`;
}

// Nome traduzido de um item.
function tiroNomeDoItem(id) {
  if (id === "granada") return traduzir("tiro.itemGranada");
  if (id === "bomba") return traduzir("tiro.itemBomba");
  if (id === "faca") return traduzir("tiro.itemFaca");
  if (id === "atordoante") return traduzir("tiro.itemAtordoante");

  return traduzir("tiro.itemKit");
}
