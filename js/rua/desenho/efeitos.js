/* js/rua/desenho/efeitos.js
   CORRE-CORRE: efeitos que cobrem a tela. Clarão e tremor da batida, borda vermelha de perigo, aviso de fase, chuva,
   neve e a camada escura da noite com os brilhos por cima.
*/

// Efeitos de tela: clarão e tremor da batida, borda vermelha de perigo e aviso de fase.
function ruaDesenharEfeitos(ctx, e) {
  const j = ruaJogo;
  const W = j.largura;
  const H = j.altura;

  // linhas de velocidade nas bordas quando está rápido
  const rapidez = Math.max(0, (e.vel - 24) / 12);

  if (rapidez > 0 && e.estado === "jogando") {
    ctx.strokeStyle = `rgba(255,255,255,${(0.35 * rapidez).toFixed(3)})`;
    ctx.lineWidth = Math.max(1, j.dpr * 1.4);

    for (let i = 0; i < 14; i += 1) {
      const lado = i % 2 ? 1 : -1;
      const x = W / 2 + lado * (W * (0.3 + ruaRuido(i + Math.floor(e.tempo * 20)) * 0.25));
      const y0 = j.horizonte + ruaRuido(i * 3 + Math.floor(e.tempo * 20)) * (H - j.horizonte) * 0.7;

      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x + lado * W * 0.05, y0 + H * 0.12);
      ctx.stroke();
    }
  }

  // aviso do robô: as bordas ficam vermelhas e pulsam quando ele está chegando perto
  if (e.robo.ativo && e.robo.gap < 6.5 && e.estado === "jogando") {
    const perigo = (6.5 - e.robo.gap) / 6.5;
    const alerta = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);

    alerta.addColorStop(0, "rgba(255,0,0,0)");
    alerta.addColorStop(1, `rgba(255,20,20,${(perigo * (0.35 + 0.15 * Math.sin(e.tempo * 10))).toFixed(3)})`);
    ctx.fillStyle = alerta;
    ctx.fillRect(0, 0, W, H);
  }

  // névoa leve perto do horizonte e vinheta suave
  const nevoa = ctx.createLinearGradient(0, j.horizonte - H * 0.02, 0, j.horizonte + H * 0.12);

  const rgb = [1, 3, 5].map((i) => parseInt(ruaCeu.bot.slice(i, i + 2), 16)).join(",");
  const forcaNevoa = 0.35 + 0.3 * Math.max(ruaCeu.chuva, ruaCeu.neve);

  nevoa.addColorStop(0, `rgba(${rgb},0)`);
  nevoa.addColorStop(0.3, `rgba(${rgb},${forcaNevoa.toFixed(3)})`);
  nevoa.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = nevoa;
  ctx.fillRect(0, j.horizonte - H * 0.02, W, H * 0.14);

  const vinheta = ctx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.8);

  vinheta.addColorStop(0, "rgba(0,0,0,0)");
  vinheta.addColorStop(1, "rgba(5,6,20,0.38)");
  ctx.fillStyle = vinheta;
  ctx.fillRect(0, 0, W, H);
}

// Chuva (riscos e brilho de molhado) e neve (flocos), conforme a fase
function ruaDesenharClima(ctx, e) {
  const j = ruaJogo;
  const W = j.largura;
  const H = j.altura;
  const d = j.dpr;

  if (ruaCeu.chuva > 0.02) {
    const molhado = ctx.createLinearGradient(0, j.horizonte, 0, H);

    molhado.addColorStop(0, "rgba(170,190,225,0)");
    molhado.addColorStop(1, `rgba(170,190,225,${(0.16 * ruaCeu.chuva).toFixed(3)})`);
    ctx.fillStyle = molhado;
    ctx.fillRect(0, j.horizonte, W, H - j.horizonte);
    ctx.fillStyle = `rgba(20,30,60,${(0.18 * ruaCeu.chuva).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = `rgba(200,220,255,${(0.45 * ruaCeu.chuva).toFixed(3)})`;
    ctx.lineWidth = Math.max(1, d);
    ctx.beginPath();

    for (let i = 0; i < 110; i += 1) {
      const vel = (900 + ruaRuido(i + 800) * 700) * d;
      const x = ((ruaRuido(i) * W * 1.3 - e.tempo * 60 * d + W * 2) % (W * 1.3)) - W * 0.1;
      const y = ((ruaRuido(i + 50) * H + e.tempo * vel) % (H + 60 * d)) - 30 * d;
      const len = (14 + ruaRuido(i + 90) * 18) * d;

      ctx.moveTo(x, y);
      ctx.lineTo(x - len * 0.18, y + len);
    }

    ctx.stroke();

    // respingos no chão
    ctx.strokeStyle = `rgba(210,225,255,${(0.35 * ruaCeu.chuva).toFixed(3)})`;

    for (let i = 0; i < 14; i += 1) {
      const t = (e.tempo * 2.2 + ruaRuido(i + 300)) % 1;
      const x = W * (0.22 + ruaRuido(i + 310) * 0.56);
      const y = j.horizonte + (H - j.horizonte) * (0.25 + ruaRuido(i + 320) * 0.7);

      ctx.globalAlpha = 1 - t;
      ctx.beginPath();
      ctx.ellipse(x, y, (4 + t * 14) * d, (1.5 + t * 4) * d, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
  }

  if (ruaCeu.neve > 0.02) {
    ctx.fillStyle = `rgba(255,255,255,${(0.85 * ruaCeu.neve).toFixed(3)})`;

    for (let i = 0; i < 130; i += 1) {
      const tam = (1.2 + ruaRuido(i + 400) * 2.6) * d;
      const x = ((ruaRuido(i + 410) * W + Math.sin(e.tempo * 1.3 + i) * 22 * d - e.tempo * 14 * d + W * 3) % (W * 1.1)) - W * 0.05;
      const y = ((ruaRuido(i + 420) * H + e.tempo * (50 + ruaRuido(i + 430) * 90) * d) % (H + 20 * d)) - 10 * d;

      ctx.beginPath();
      ctx.arc(x, y, tam, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
