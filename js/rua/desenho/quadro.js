/* js/rua/desenho/quadro.js
   CORRE-CORRE: o quadro completo. Prepara a tela (resolução, tremor de câmera) e desenha as camadas de trás para a frente:
   céu, chão, cenário da beira da rua, moedas, itens, obstáculos, robô, corredor, clima e HUD.
*/

// Quadro completo: prepara a tela e chama, de trás para a frente, céu, chão, cenário, obstáculos, robô, corredor, clima e HUD.
function ruaDesenhar() {
  const canvas = document.getElementById("ruaCanvas");
  const e = ruaJogo.e;

  if (!canvas || !e) return;

  const ctx = canvas.getContext("2d");

  if (!ctx) return;

  if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";

  ctx.save();

  // câmera balança de leve a cada passada (e treme quando está muito rápido)
  const veloz = Math.max(0, (e.vel - 22) / 14);
  const bal = e.estado === "jogando" ? Math.sin(e.jogador.passo * 4.4) * ruaJogo.S * 0.012 : 0;
  const im = e.impacto;
  const forcaTremor = im.tremor > 0 ? Math.min(1, im.tremor / (im.tremorTotal || 0.5)) : 0;
  const tremor = veloz * ruaJogo.S * 0.008 * Math.sin(e.tempo * 53) + forcaTremor * ruaJogo.S * 0.14 * Math.sin(e.tempo * 90);
  const tremorY = forcaTremor * ruaJogo.S * 0.1 * Math.cos(e.tempo * 77);

  ruaCeu = ruaCeuDaFase(e);
  ruaNoite = ruaCeu.noite;
  ruaBrilhos = [];
  if (im.flash > 0.02) {
    // golpe de câmera: dá um zoom rápido no centro
    const z = 1 + 0.05 * im.flash;

    ctx.translate(ruaJogo.largura / 2, ruaJogo.altura / 2);
    ctx.scale(z, z);
    ctx.translate(-ruaJogo.largura / 2, -ruaJogo.altura / 2);
  }

  ctx.translate(tremor, bal + tremorY);
  const dtFx = ruaFxDt();

  ruaFxCameraAplicar(ctx, e, dtFx);
  ruaDesenharCeu(ctx, e);
  ruaDesenharChao(ctx, e);

  // tudo que tem profundidade, do mais longe para o mais perto (o corredor fica em z = 0)
  const itens = [];
  const passo = 14;
  const primeiro = Math.floor(e.dist / passo) - 1;

  for (let n = primeiro; n <= primeiro + Math.ceil(RUA.visao / passo) + 2; n += 1) {
    const z = n * passo - e.dist;

    itens.push({ z, f: () => ruaDesenharPredio(ctx, n, -1, z) });
    itens.push({ z, f: () => ruaDesenharPredio(ctx, n, 1, z) });
  }

  const pp = 18;
  const pPrimeiro = Math.floor(e.dist / pp) - 1;

  for (let n = pPrimeiro; n <= pPrimeiro + Math.ceil(RUA.visao / pp) + 1; n += 1) {
    const z = n * pp - e.dist;

    itens.push({ z: z - 0.5, f: () => ruaDesenharPosteLateral(ctx, n % 2 ? 1 : -1, z) });
    itens.push({ z: z + 8, f: () => ruaDesenharArvore(ctx, n % 2 ? -1 : 1, z + 8, n) });
    itens.push({ z: z + 13, f: () => ruaDesenharMobiliario(ctx, n % 2 ? 1 : -1, z + 13, n) });
  }

  for (const o of e.obstaculos) itens.push({ z: o.s - e.dist, f: () => ruaDesenharObstaculo(ctx, o, e) });
  for (const it of e.itens) itens.push({ z: it.s - e.dist, f: () => ruaDesenharItem(ctx, it, e) });
  for (const m of e.moedas) itens.push({ z: m.s - e.dist, f: () => ruaDesenharMoeda(ctx, m, e) });

  // tropeçou: o corredor pisca por um instante
  itens.push({ z: e.estado === "fim" ? ruaQueda(e).z : 0, f: () => {
    if (e.robo.tropeco > 0 && Math.sin(e.tempo * 36) > 0) ctx.globalAlpha = 0.4;

    ruaDesenharCorredor(ctx, e);
    ctx.globalAlpha = 1;
  } });

  if (e.robo.ativo && e.robo.gap < 4.5) itens.push({ z: 0.4, f: () => ruaDesenharRobo(ctx, e) });
  itens.sort((a, b) => b.z - a.z);

  for (const it of itens) if (it.z > -RUA.corpo.prof * 3 - 6) it.f();

  for (const q of e.particulas) {
    const b = ruaPonto(q.x, 0);

    ctx.globalAlpha = Math.max(0, q.vida / q.total);
    ctx.fillStyle = q.cor;
    const t = (q.tam || 6) * ruaJogo.dpr * 0.6;

    ctx.fillRect(b.x - t / 2, b.y - q.y * ruaJogo.S - t / 2, t, t);
  }

  ctx.globalAlpha = 1;
  ruaFxCena(ctx, e);

  // escurece a cena à noite e depois acende as luzes por cima
  if (ruaNoite > 0.02) {
    ctx.fillStyle = `rgba(8,12,50,${(0.5 * ruaNoite).toFixed(3)})`;
    ctx.fillRect(-20, -20, ruaJogo.largura + 40, ruaJogo.altura + 40);
  }

  const forca = 0.45 + 0.55 * ruaNoite;
  const antes = ctx.globalCompositeOperation;

  ctx.globalCompositeOperation = "lighter";

  for (const br of ruaBrilhos) {
    const g = ctx.createRadialGradient(br.x, br.y, 0, br.x, br.y, br.r);

    g.addColorStop(0, `rgba(${br.cor},${(0.75 * forca).toFixed(3)})`);
    g.addColorStop(1, `rgba(${br.cor},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(br.x - br.r, br.y - br.r, br.r * 2, br.r * 2);
  }

  ctx.globalCompositeOperation = antes;
  ctx.restore();
  ruaDesenharClima(ctx, e);
  ruaDesenharEfeitos(ctx, e);

  // clarão da batida e escurecimento nas bordas enquanto o corredor cai
  const imp = e.impacto;

  if (imp.flash > 0.02) {
    ctx.fillStyle = `rgba(${imp.cor},${(0.5 * imp.flash).toFixed(3)})`;
    ctx.fillRect(0, 0, ruaJogo.largura, ruaJogo.altura);
  }

  if (e.estado === "fim") {
    const W2 = ruaJogo.largura;
    const H2 = ruaJogo.altura;
    const esc = ctx.createRadialGradient(W2 / 2, H2 * 0.6, Math.min(W2, H2) * 0.15, W2 / 2, H2 * 0.6, Math.max(W2, H2) * 0.75);

    esc.addColorStop(0, "rgba(0,0,0,0)");
    esc.addColorStop(1, `rgba(40,0,10,${(0.65 * Math.min(1, imp.t / 0.6)).toFixed(3)})`);
    ctx.fillStyle = esc;
    ctx.fillRect(0, 0, W2, H2);
  }
  ruaFxFinal(ctx, e);
  ruaDesenharHud(ctx, e);
}
