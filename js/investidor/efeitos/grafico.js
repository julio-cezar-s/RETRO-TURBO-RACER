// Investidor — efeitos de realismo: brilho do gráfico de patrimônio (degradê sob a linha, luz na linha e ponto na ponta).
// É chamado no fim de inv_drawChart (js/investidor/jogo/mercado.js), por cima do desenho original.

// Pinta o degradê, o halo e o ponto final. c = contexto 2D já escalado; pts = invFxPontosGrafico.
function invFxGraficoBrilho(c, pts, cor, altura) {
  if (!c || !pts || pts.length < 2 || typeof c.createLinearGradient !== "function") return;

  const fim = pts[pts.length - 1];
  const base = altura - 16;

  // degradê que some para baixo (dá volume à área sob a linha)
  const g = c.createLinearGradient(0, 8, 0, base);

  g.addColorStop(0, cor);
  g.addColorStop(1, "rgba(0,0,0,0)");
  c.save();
  c.globalAlpha = 0.2;
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
  c.lineTo(fim.x, base);
  c.lineTo(pts[0].x, base);
  c.closePath();
  c.fillStyle = g;
  c.fill();
  c.restore();

  // halo de luz na linha
  c.save();
  c.globalAlpha = 0.45;
  c.shadowColor = cor;
  c.shadowBlur = 10;
  c.strokeStyle = cor;
  c.lineWidth = 2;
  c.lineJoin = "round";
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
  c.stroke();
  c.restore();

  // ponto brilhante na ponta (o "agora")
  c.save();
  c.fillStyle = cor;
  c.shadowColor = cor;
  c.shadowBlur = 12;
  c.beginPath();
  c.arc(fim.x, fim.y, 3.2, 0, Math.PI * 2);
  c.fill();
  c.restore();
}
