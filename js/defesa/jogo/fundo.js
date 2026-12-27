/* js/defesa/jogo/fundo.js
   DEFESA DE TORRES: o fundo completo da fase e o clima animado. defesaPintarFundo junta as partes de fundo-terreno.js e fundo-construcao.js;
   o resultado é guardado numa tela fora da vista e só refeito quando a fase ou o tamanho mudam.
*/

// Fundo realista, de acordo com o ambiente da fase. Pintado uma vez e guardado.
function defesaPintarFundo(c, cel, j) {
  const P = {};

  defesaFundoBase(c, cel, j, P);
  defesaFundoManchas(c, cel, j, P);
  defesaFundoTerrenos(c, cel, j, P);
  defesaFundoDetalhes(c, cel, j, P);
  defesaFundoCaminho(c, cel, j, P);
  defesaFundoEnfeites(c, cel, j, P);
  defesaFundoLuz(c, cel, j, P);
}

// Clima animado do ambiente (neve, poeira, brasas, faíscas), calculado só pelo relógio
function defesaDesenharClima(ctx) {
  const j = defesaJogo;
  const clima = defesaTemaAtual().clima;

  if (clima === "nada") return;

  const { cel, ox, oy } = j.tam;
  const W = cel * j.colunas;
  const H = cel * j.linhas * DEFESA_VISTA.inclinacao;
  const t = j.relogioVisual || 0;
  const frac = (v) => v - Math.floor(v);

  for (let i = 0; i < 70; i += 1) {
    const a = frac(Math.sin(i * 12.9898) * 43758.5453);
    const b = frac(Math.sin(i * 78.233) * 12345.6789);
    const z = frac(Math.sin(i * 39.346) * 9876.5432);

    if (clima === "neve") {
      const x = frac(a + Math.sin(t * 0.7 + i) * 0.02) * W;
      const y = frac(b + (t * (0.05 + z * 0.06))) * H;

      ctx.fillStyle = `rgba(255,255,255,${0.45 + z * 0.4})`;
      ctx.beginPath();
      ctx.arc(ox + x, oy + y, 1 + z * 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (clima === "brasa") {
      const x = frac(a + Math.sin(t * 0.9 + i) * 0.03) * W;
      const y = (1 - frac(b + t * (0.05 + z * 0.07))) * H;

      defesaBrilho(ctx, ox + x, oy + y, 3 + z * 4, defesaTemaAtual().corClima || "#ff8a2a", 0.7 * (0.4 + z * 0.6));
    } else if (clima === "poeira") {
      const x = frac(a + t * (0.03 + z * 0.04)) * W;
      const y = frac(b + Math.sin(t * 0.5 + i) * 0.03) * H;

      ctx.fillStyle = `rgba(255,225,170,${0.12 + z * 0.14})`;
      ctx.beginPath();
      ctx.arc(ox + x, oy + y, 1 + z * 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (clima === "estrelas") {
      const piscar = 0.4 + 0.6 * Math.sin(t * (1 + z * 2.5) + i);

      ctx.fillStyle = `rgba(235,235,255,${Math.max(0, 0.65 * piscar)})`;
      ctx.beginPath();
      ctx.arc(ox + a * W, oy + b * H, 0.8 + z * 1.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (i < 30) {
      const piscar = 0.5 + 0.5 * Math.sin(t * (1.5 + z * 3) + i);

      defesaBrilho(ctx, ox + a * W, oy + b * H, 4 + z * 3, z > 0.5 ? "#38d9ff" : "#ff3fa4", 0.5 * piscar);
    }
  }
}

let defesaFundoCache = { chave: "", tela: null };

// Devolve o fundo já pintado (guardado numa tela fora da vista e refeito quando a fase ou o tamanho mudam).
function defesaFundo() {
  const j = defesaJogo;
  const { cel, dpr } = j.tam;
  const chave = `${cel}|${j.colunas}|${j.linhas}|${dpr}|${j.fase}`;

  if (defesaFundoCache.chave === chave) return defesaFundoCache.tela;

  let tela = null;

  try {
    tela = document.createElement("canvas");
    tela.width = Math.round(cel * j.colunas * dpr);
    tela.height = Math.round(cel * j.linhas * dpr);

    const c = tela.getContext("2d");

    if (!c) {
      tela = null;
    } else {
      c.scale(dpr, dpr);
      defesaPintarFundo(c, cel, j);
    }
  } catch (erro) {
    tela = null;
  }

  defesaFundoCache = { chave, tela };

  return tela;
}

// Rotação atual do desenho (para a luz vir sempre do canto superior esquerdo, mesmo em peças giradas)
