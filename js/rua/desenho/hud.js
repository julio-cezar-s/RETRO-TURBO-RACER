/* js/rua/desenho/hud.js
   CORRE-CORRE: o painel por cima do jogo. Pontos, metros, moedas, barras das habilidades ativas e o banner de fase.
*/

// Painel por cima do jogo: pontos, metros, moedas, barras das habilidades e aviso de fase.
function ruaDesenharHud(ctx, e) {
  const j = ruaJogo;
  const u = j.dpr;
  const x = 14 * u;
  const texto = String(ruaPontos(e));

  ctx.save();
  ctx.textBaseline = "top";
  ctx.font = `bold ${Math.round(30 * u)}px monospace`;
  ctx.lineWidth = 5 * u;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(0,0,40,0.75)";
  ctx.strokeText(texto, x, 10 * u);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(texto, x, 10 * u);
  ctx.font = `bold ${Math.round(14 * u)}px monospace`;

  const linha = `${Math.floor(e.dist)} m   $ ${e.moedasColetadas}`;

  ctx.strokeText(linha, x, 46 * u);
  ctx.fillStyle = "#ffd23f";
  ctx.fillText(linha, x, 46 * u);
  ctx.restore();

  // fase atual no alto da tela e o aviso grande quando começa uma fase nova
  const nome = traduzir("rua.faseNumero", { n: e.faseNum }) + " · " + ruaNomeDaFase(e.faseNum - 1);

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.lineJoin = "round";
  ctx.font = `bold ${Math.round(12 * u)}px monospace`;
  ctx.lineWidth = 4 * u;
  ctx.strokeStyle = "rgba(0,0,40,0.75)";
  ctx.strokeText(nome, ruaJogo.largura / 2, 10 * u);
  ctx.fillStyle = "#9ff0ff";
  ctx.fillText(nome, ruaJogo.largura / 2, 10 * u);

  if (e.faseAviso > 0) {
    const a = Math.min(1, e.faseAviso / 0.7, (3.2 - e.faseAviso) / 0.25 + 0.2);
    const y = ruaJogo.altura * 0.22 - (1 - Math.min(1, (3.2 - e.faseAviso) / 0.35)) * 20 * u;

    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.font = `bold ${Math.round(34 * u)}px monospace`;
    ctx.lineWidth = 7 * u;
    ctx.strokeText(traduzir("rua.faseNumero", { n: e.faseNum }), ruaJogo.largura / 2, y);
    ctx.fillStyle = "#ffe25a";
    ctx.fillText(traduzir("rua.faseNumero", { n: e.faseNum }), ruaJogo.largura / 2, y);
    ctx.font = `bold ${Math.round(20 * u)}px monospace`;
    ctx.lineWidth = 5 * u;
    ctx.strokeText(ruaNomeDaFase(e.faseNum - 1), ruaJogo.largura / 2, y + 40 * u);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(ruaNomeDaFase(e.faseNum - 1), ruaJogo.largura / 2, y + 40 * u);

    if (e.faseNum > 1) {
      ctx.font = `bold ${Math.round(14 * u)}px monospace`;
      ctx.lineWidth = 4 * u;
      ctx.strokeText("+" + RUA.faseBonus, ruaJogo.largura / 2, y + 68 * u);
      ctx.fillStyle = "#6dffa8";
      ctx.fillText("+" + RUA.faseBonus, ruaJogo.largura / 2, y + 68 * u);
    }
  }

  ctx.restore();

  // habilidades ativas: ícone e barrinha com o tempo que falta
  let k = 0;

  for (const tipo of ["escudo", "ima", "superpulo", "dobro"]) {
    const resta = e.efeitos[tipo];

    if (resta <= 0) continue;

    const total = RUA.itens[tipo].tempo;
    const cx = (30 + k * 52) * u;
    const cy = 86 * u;

    ruaIconeItem(ctx, tipo, cx, cy, 17 * u);
    ctx.fillStyle = "rgba(0,0,30,0.6)";
    ctx.fillRect(cx - 17 * u, cy + 21 * u, 34 * u, 5 * u);
    ctx.fillStyle = RUA_COR_ITEM[tipo];
    ctx.fillRect(cx - 17 * u, cy + 21 * u, 34 * u * Math.min(1, resta / total), 5 * u);
    k += 1;
  }
}
