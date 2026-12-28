/* js/tiro/jogo/arma-e-mira.js
   JOGO DE TIRO: a arma na parte de baixo da tela (balanço, coice, recarga, clarão) e a mira no centro.
*/

// Desenha a arma na parte de baixo da tela, com balanço, coice, recarga e clarão do disparo.
function tiroDesenharArma(ctx, cw, ch, jogo) {
  const k = (ch * 0.46) / 230;                       // 230 unidades = altura da arma
  const balanco = Math.sin(jogo.passo * 9) * 5 * jogo.andando;
  const sobe = Math.abs(Math.cos(jogo.passo * 9)) * 4 * jogo.andando;
  const coice = Math.min(1.4, jogo.recuo);          // volta a 0 depois de cada tiro
  const recarga = jogo.recarregando > 0 ? Math.sin((1 - jogo.recarregando / tiroArmaAtual(jogo).recarga) * Math.PI) : 0;
  const troca = jogo.trocando > 0 ? Math.sin((jogo.trocando / 0.32) * Math.PI) : 0;   // desce e sobe

  // A arma desenhada só muda no meio da troca (quando está fora da tela)
  jogo.armaVisual = jogo.trocando > 0.16 ? jogo.armaAnterior : jogo.arma;

  ctx.save();
  ctx.translate(cw * 0.5 + balanco, ch + 6 * k + sobe + coice * 22 * k + recarga * 120 * k + troca * 260 * k);
  ctx.rotate((coice * -0.045) + recarga * 0.35);
  ctx.scale(k, k);

  // antebraço (manga)
  let g = ctx.createLinearGradient(-80, 0, 80, 0);

  g.addColorStop(0, "#1a2130");
  g.addColorStop(0.5, "#34415a");
  g.addColorStop(1, "#1a2130");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-86, 4);
  ctx.lineTo(-50, -70);
  ctx.lineTo(50, -70);
  ctx.lineTo(86, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#00e5ff";
  ctx.fillRect(-52, -70, 104, 4);

  // mão e empunhadura
  g = ctx.createLinearGradient(-44, 0, 44, 0);
  g.addColorStop(0, "#9a6444");
  g.addColorStop(0.5, "#dba37c");
  g.addColorStop(1, "#8d5a3c");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-46, -62);
  ctx.lineTo(-34, -112);
  ctx.lineTo(34, -112);
  ctx.lineTo(46, -62);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(60,30,18,0.55)";
  ctx.lineWidth = 2;

  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-40 + i * 3, -72 - i * 12);
    ctx.lineTo(40 - i * 3, -72 - i * 12);
    ctx.stroke();
  }

  // corpo da arma (cada uma tem o seu desenho)
  const pintores = { pistola: tiroPintarPistola, escopeta: tiroPintarEscopeta, submetralhadora: tiroPintarSubmetralhadora, plasma: tiroPintarPlasma };
  const arma = TIRO.armas[jogo.armaVisual] || TIRO.armas[0];
  const boca = (pintores[arma.id] || tiroPintarPistola)(ctx);

  // clarão do tiro: estrela + núcleo + feixe, na boca do cano
  if (jogo.clarao > 0) {
    const forca = Math.min(1, jogo.clarao / 0.07);
    const raio = 32 * arma.clarao * (0.7 + forca * 0.5);

    ctx.save();
    ctx.translate(0, boca);
    ctx.globalCompositeOperation = "lighter";

    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, raio * 1.5);

    halo.addColorStop(0, arma.cores[0]);
    halo.addColorStop(0.35, "rgba(255,150,40,0.55)");
    halo.addColorStop(1, "rgba(255,80,0,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(-raio * 1.5, -raio * 1.5, raio * 3, raio * 3);

    ctx.fillStyle = arma.cores[1];
    ctx.beginPath();

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.2;
      const r = i % 2 === 0 ? raio : raio * 0.32;

      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 1.25);
    }

    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 0, raio * 0.26, 0, Math.PI * 2);
    ctx.fill();

    // feixe indo para a frente
    ctx.fillStyle = "rgba(255,200,90,0.7)";
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(5, 0);
    ctx.lineTo(1.5, -raio * 1.6);
    ctx.lineTo(-1.5, -raio * 1.6);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  ctx.restore();
}

// Desenha a mira no centro; fecha, abre e muda de cor conforme a situação.
function tiroDesenharMira(ctx, cw, ch, jogo) {
  const cx = cw / 2;
  const cy = ch / 2;
  const abre = 6 + Math.min(1.4, jogo.recuo) * 7;
  const cor = jogo.acerto > 0 ? "#ff4d6d" : "#ffffff";

  ctx.lineCap = "round";

  for (const passo of [3.5, 1.4]) {
    ctx.strokeStyle = passo > 2 ? "rgba(0,0,0,0.55)" : cor;
    ctx.lineWidth = passo;
    ctx.beginPath();
    ctx.moveTo(cx - abre - 8, cy); ctx.lineTo(cx - abre, cy);
    ctx.moveTo(cx + abre, cy); ctx.lineTo(cx + abre + 8, cy);
    ctx.moveTo(cx, cy - abre - 8); ctx.lineTo(cx, cy - abre);
    ctx.moveTo(cx, cy + abre); ctx.lineTo(cx, cy + abre + 8);
    ctx.stroke();
  }

  ctx.fillStyle = cor;
  ctx.fillRect(cx - 1, cy - 1, 2, 2);

  // marcador de acerto (X)
  if (jogo.acerto > 0) {
    const d = 10 + (0.18 - jogo.acerto) * 40;

    ctx.strokeStyle = jogo.acertoFatal ? "#ff2e63" : "#ffffff";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - d, cy - d); ctx.lineTo(cx - d * 0.45, cy - d * 0.45);
    ctx.moveTo(cx + d, cy - d); ctx.lineTo(cx + d * 0.45, cy - d * 0.45);
    ctx.moveTo(cx - d, cy + d); ctx.lineTo(cx - d * 0.45, cy + d * 0.45);
    ctx.moveTo(cx + d, cy + d); ctx.lineTo(cx + d * 0.45, cy + d * 0.45);
    ctx.stroke();
  }
}
