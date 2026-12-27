/* js/rua/desenho/ceu.js
   CORRE-CORRE: o céu. Degradê da fase, sol ou lua, estrelas, nuvens e a cidade ao longe, com paralaxe (quanto mais longe,
   mais devagar se move).
*/

// ----- Céu, sol, nuvens e a cidade ao longe -----

// Céu em degradê, sol ou lua, estrelas, nuvens e a silhueta da cidade ao longe, com paralaxe.
function ruaDesenharCeu(ctx, e) {
  const j = ruaJogo;
  const W = j.largura;
  const H = j.altura;
  const ceu = ctx.createLinearGradient(0, 0, 0, j.horizonte);

  const n = ruaNoite;

  ceu.addColorStop(0, ruaCeu.top);
  ceu.addColorStop(0.55, ruaCeu.mid);
  ceu.addColorStop(1, ruaCeu.bot);
  ctx.fillStyle = ceu;
  ctx.fillRect(0, 0, W, j.horizonte + 2);

  // estrelas que piscam à noite
  if (n > 0.05) {
    for (let i = 0; i < 70; i += 1) {
      const pisca = 0.5 + 0.5 * Math.sin(e.tempo * (1 + ruaRuido(i + 700) * 3) + i);

      ctx.fillStyle = `rgba(255,255,255,${(n * (1 - ruaCeu.chuva) * (0.3 + 0.7 * pisca)).toFixed(3)})`;
      ctx.fillRect(ruaRuido(i + 300) * W, ruaRuido(i + 400) * j.horizonte * 0.8, j.dpr * (1 + ruaRuido(i) * 1.2), j.dpr * (1 + ruaRuido(i) * 1.2));
    }

    // lua
    const lx = W * 0.25;
    const ly = H * 0.12;

    ctx.fillStyle = `rgba(245,248,255,${n.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(lx, ly, H * 0.03, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ruaMisturar("#070c26", "#1d2a66", 0.5);
    ctx.globalAlpha = n;
    ctx.beginPath();
    ctx.arc(lx + H * 0.012, ly - H * 0.006, H * 0.026, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // passarinhos cruzando o céu de dia
  if (n < 0.6 && ruaCeu.chuva + ruaCeu.neve < 0.3) {
    ctx.strokeStyle = `rgba(40,50,80,${(0.7 * (1 - n)).toFixed(3)})`;
    ctx.lineWidth = Math.max(1, j.dpr * 1.3);

    for (let i = 0; i < 4; i += 1) {
      const bx = ((e.tempo * (25 + i * 6) * j.dpr + i * W * 0.3) % (W * 1.2)) - W * 0.1;
      const by = H * (0.1 + i * 0.035) + Math.sin(e.tempo * 2 + i) * H * 0.01;
      const asa = Math.sin(e.tempo * 9 + i * 2) * H * 0.008;

      ctx.beginPath();
      ctx.moveTo(bx - H * 0.012, by - asa);
      ctx.quadraticCurveTo(bx - H * 0.004, by + H * 0.004, bx, by);
      ctx.quadraticCurveTo(bx + H * 0.004, by + H * 0.004, bx + H * 0.012, by - asa);
      ctx.stroke();
    }
  }

  // sol com brilho
  ctx.globalAlpha = Math.max(0, (1 - n) * ruaCeu.sol);
  const sx = W * 0.7;
  const sy = j.horizonte - H * ruaCeu.solAlt;
  const brilho = ctx.createRadialGradient(sx, sy, 0, sx, sy, H * 0.3);

  brilho.addColorStop(0, "rgba(255,250,220,0.95)");
  brilho.addColorStop(0.18, "rgba(255,236,170,0.55)");
  brilho.addColorStop(1, "rgba(255,220,150,0)");
  ctx.fillStyle = brilho;
  ctx.fillRect(0, 0, W, j.horizonte + 2);
  ctx.fillStyle = "#fffbe8";
  ctx.beginPath();
  ctx.arc(sx, sy, H * 0.035, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // nuvens macias que andam devagar
  ctx.fillStyle = `rgba(${Math.round(255 - n * 150)},${Math.round(255 - n * 140)},${Math.round(255 - n * 100)},0.7)`;

  for (let i = 0; i < 6; i += 1) {
    const x = ((ruaRuido(i + 5) * W * 1.4 + e.tempo * (5 + i * 2) * j.dpr) % (W * 1.4)) - W * 0.2;
    const y = H * (0.04 + ruaRuido(i + 50) * 0.16);
    const r = H * (0.018 + ruaRuido(i + 90) * 0.02);

    ctx.beginPath();
    ctx.ellipse(x, y, r * 3.2, r, 0, 0, Math.PI * 2);
    ctx.ellipse(x + r * 1.6, y - r * 0.5, r * 2.2, r * 1.1, 0, 0, Math.PI * 2);
    ctx.ellipse(x - r * 1.5, y - r * 0.2, r * 1.8, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // duas camadas de cidade distante, com névoa
  for (const [camada, cor, escala] of [[0, ruaMisturar("#8d9bc2", "#232b57", n), 0.1], [1, ruaMisturar("#6b7aa6", "#161c42", n), 0.15]]) {
    ctx.fillStyle = cor;

    for (let i = 0; i < 26; i += 1) {
      const h = H * (0.03 + ruaRuido(i * 3 + camada * 100) * escala);
      const larg = W / 26 + 2;
      const x = ((i * W) / 26 - e.dist * (camada ? 0.9 : 0.4) * j.dpr * 0.1 % (W / 26)) ;

      ctx.fillRect(x, j.horizonte - h, larg, h + 2);

      if (ruaRuido(i * 7 + camada) > 0.7) ctx.fillRect(x + larg * 0.4, j.horizonte - h - H * 0.012, larg * 0.12, H * 0.012);
    }
  }
}
