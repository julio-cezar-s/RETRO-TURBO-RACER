/* js/defesa/robos-desenho.js
   ROBÔS EM PÉ (câmera inclinada, 4.42.0), vistos de lado/de frente. O desenho é feito num sistema local com a origem nos
   PÉS do robô (y negativo sobe) e o robô "olhando" para +x; quando anda para a esquerda o desenho é espelhado, e
   quando anda para cima ou para baixo na tela aparece de frente (olhos no meio).
*/

// Perna articulada: do quadril ao pé, com o joelho dobrado
function defesaPerna(ctx, x0, y0, x1, y1, dobra, largura, cor) {
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const comp = Math.hypot(dx, dy) || 1;
  const jx = mx - (dy / comp) * dobra;
  const jy = my + (dx / comp) * dobra;

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const [w, c] of [[largura + 2, "rgba(5,8,16,0.8)"], [largura, cor], [Math.max(1, largura * 0.25), "rgba(255,255,255,0.28)"]]) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(jx, jy);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  ctx.lineCap = "butt";
  defesaCirculo(ctx, x1, y1, largura * 0.75, cor);
  defesaCirculo(ctx, x0, y0, largura * 0.8, cor);
}

// Corpo oval com luz do alto
function defesaOval(ctx, x, y, rx, ry, cor, contorno, linha = 1.5) {
  const g = ctx.createRadialGradient(x - rx * 0.35, y - ry * 0.45, Math.min(rx, ry) * 0.1, x, y, Math.max(rx, ry));

  g.addColorStop(0, defesaMisturar(cor, "#ffffff", 0.5));
  g.addColorStop(0.5, cor);
  g.addColorStop(1, defesaMisturar(cor, "#000000", 0.5));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  if (contorno) {
    ctx.strokeStyle = contorno;
    ctx.lineWidth = linha;
    ctx.stroke();
  }
}

// Altura aproximada de cada robô (em raios), para a barra de vida
const DEFESA_ALTURA_DOS_ROBOS = { batedor: 2.6, zangao: 2.4, soldado: 2.8, tanque: 2.5, chefe: 3.3 };

function defesaDesenharRobo(ctx, r, cel, ox, oy) {
  const modelo = DEFESA_ROBOS[r.tipo];
  const k = DEFESA_VISTA.inclinacao;
  const t = defesaJogo.relogio;
  const x = ox + r.x * cel;
  const y = oy + r.y * cel * k;
  const rad = modelo.raio * cel;
  const frio = r.lentoTempo > 0;
  const cor = modelo.cor;
  const olho = frio ? "#bff0ff" : "#ff2e63";
  const passo = r.d * 3.2 + r.fase;
  const cosA = Math.cos(r.ang);
  const lado = cosA < 0 ? -1 : 1;
  const frontal = Math.abs(cosA) < 0.35 ? 0 : 1;          // andando para cima/baixo: olhos no meio
  const voa = Boolean(modelo.voa);
  const altura = voa ? rad * (1.2 + 0.12 * Math.sin(t * 5 + r.fase)) : 0;
  const trote = voa ? 0 : Math.abs(Math.sin(passo)) * rad * 0.07;

  // sombra no chão (menor e mais fraca para quem voa)
  defesaNoChao(ctx, x, y, () => {
    if (voa) defesaSombraSuave(ctx, 0, 0, rad * 0.9, 0.32);
    else defesaSombraSuave(ctx, rad * 0.1, rad * 0.1, rad * 1.5, 0.55);
  });

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(lado, 1);
  defesaRotacao = 0;

  const ex = frontal ? 1 : 0;                              // 1: olhos para a frente (+x), 0: de frente para quem joga

  if (r.tipo === "batedor") {
    // drone: corpo redondo flutuando, dois rotores girando nos lados
    const cy = -altura - rad * 0.6;

    for (const lx of [-1, 1]) {
      const px = lx * rad * 0.95;
      const py = cy - rad * 0.2;
      const giro = Math.sin(t * 40 + lx) * 0.5 + 0.5;

      defesaLinha(ctx, 0, cy, px, py, rad * 0.14, "#2a3350");
      ctx.fillStyle = "rgba(190,215,255,0.25)";
      ctx.beginPath();
      ctx.ellipse(px, py - rad * 0.05, rad * 0.62, rad * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(235,244,255,${0.55 + giro * 0.4})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px - rad * 0.55 * (0.4 + giro * 0.6), py - rad * 0.05);
      ctx.lineTo(px + rad * 0.55 * (0.4 + giro * 0.6), py - rad * 0.05);
      ctx.stroke();
    }

    defesaCirculo(ctx, 0, cy, rad * 0.64, cor, "#14301f", 1.5);
    defesaOlho(ctx, rad * 0.3 * ex, cy - rad * 0.02, rad * 0.22, olho);
  } else if (r.tipo === "zangao") {
    // voador blindado: asas batendo, corpo em gota e ferrão
    const cy = -altura - rad * 0.55;
    const bate = Math.sin(t * 22 + r.fase);

    ctx.fillStyle = "rgba(190,220,255,0.45)";
    for (const [dx, esc] of [[-0.25, 0.8], [0.1, 1]]) {
      ctx.beginPath();
      ctx.ellipse(dx * rad, cy - rad * (0.55 + 0.15 * bate), rad * 0.9 * esc, rad * (0.22 + 0.2 * Math.abs(bate)), -0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    defesaLinha(ctx, -rad * 0.9, cy + rad * 0.05, -rad * 1.35, cy + rad * 0.25, rad * 0.16, "#2a3350");
    defesaOval(ctx, 0, cy, rad * 1.0, rad * 0.6, cor, "#3a2410", 1.5);
    defesaCirculo(ctx, rad * 0.55 * (ex ? 1 : 0.2), cy - rad * 0.05, rad * 0.3, "#2a3350");
    defesaOlho(ctx, rad * 0.62 * ex, cy - rad * 0.05, rad * 0.16, olho);
  } else if (r.tipo === "soldado") {
    // bípede: pernas alternando, tronco, cabeça com visor e braço armado
    const s = Math.sin(passo);
    const quadril = -rad * 0.95 - trote;

    for (const [fase, cp] of [[-1, "#1f2740"], [1, "#2a3350"]]) {
      const levanta = Math.max(0, Math.cos(passo * fase)) * rad * 0.3;

      defesaPerna(ctx, fase * rad * 0.05, quadril, s * fase * rad * 0.7, -levanta, rad * 0.28, rad * 0.2, cp);
    }

    defesaLinha(ctx, rad * 0.15, quadril - rad * 0.45, rad * 0.95 * (ex ? 1 : 0.4), quadril - rad * 0.2, rad * 0.16, "#3a4566");
    defesaLinha(ctx, rad * 0.5 * (ex ? 1 : 0.4), quadril - rad * 0.22, rad * 1.1 * (ex ? 1 : 0.4), quadril - rad * 0.2, rad * 0.1, "#cfd8ee");
    defesaOval(ctx, 0, quadril - rad * 0.55, rad * 0.6, rad * 0.7, cor, "#4a2a0c", 1.5);
    defesaOval(ctx, rad * 0.05 * ex, quadril - rad * 0.5, rad * 0.32, rad * 0.4, "#c97a2e");
    defesaCirculo(ctx, rad * 0.1 * ex, quadril - rad * 1.45, rad * 0.4, "#6b7388", "#2a3350", 1.5);
    defesaOlho(ctx, rad * 0.3 * ex, quadril - rad * 1.45, rad * 0.17, olho);
  } else if (r.tipo === "tanque") {
    // aranha pesada: quatro pernas de cada lado, corpo oval e torre
    const quadril = -rad * 0.85 - trote;
    const pernas = (cp, lado2, esc) => {
      for (let i = 0; i < 4; i += 1) {
        const fase = Math.sin(passo * 0.9 + i * 1.6 + (lado2 > 0 ? 1.2 : 0));
        const hx = (i - 1.5) * rad * 0.5;
        const levanta = Math.max(0, Math.cos(passo * 0.9 + i * 1.6 + (lado2 > 0 ? 1.2 : 0))) * rad * 0.22;

        defesaPerna(ctx, hx, quadril, hx + (i - 1.5) * rad * 0.3 * esc + fase * rad * 0.28, -levanta, rad * 0.4 * esc, rad * 0.15, cp);
      }
    };

    pernas("#2e0e16", -1, 1.1);                            // pernas do lado de lá
    defesaOval(ctx, 0, quadril - rad * 0.1, rad * 1.05, rad * 0.62, cor, "#4a1520", 2);
    pernas("#4a1520", 1, 1.25);                            // pernas do lado de cá, na frente do corpo
    defesaOval(ctx, -rad * 0.1, quadril - rad * 0.62, rad * 0.45, rad * 0.32, "#7a2335", "#2a0c14", 1.5);
    defesaLinha(ctx, rad * 0.1, quadril - rad * 0.65, rad * 1.0 * (ex ? 1 : 0.4), quadril - rad * 0.58, rad * 0.16, "#cfd8ee");
    defesaOlho(ctx, rad * 0.62 * ex, quadril - rad * 0.2, rad * 0.14, olho);
  } else {
    // chefe: mecha com seis patas, ombros com canhões e núcleo brilhante
    const quadril = -rad * 1.0 - trote;
    const pernas = (cp, lado2, esc) => {
      for (let i = 0; i < 3; i += 1) {
        const ph = passo * 0.7 + i * 2.1 + (lado2 > 0 ? 1.4 : 0);
        const hx = (i - 1) * rad * 0.75;

        defesaPerna(ctx, hx, quadril, hx + (i - 1) * rad * 0.35 * esc + Math.sin(ph) * rad * 0.35, -Math.max(0, Math.cos(ph)) * rad * 0.3, rad * 0.5 * esc, rad * 0.22, cp);
      }
    };

    pernas("#241540", -1, 1.1);
    defesaLinha(ctx, -rad * 0.2, quadril - rad * 1.55, rad * 1.1 * (ex ? 1 : 0.4), quadril - rad * 1.4, rad * 0.22, "#8e98b4");
    defesaOval(ctx, 0, quadril - rad * 0.55, rad * 1.0, rad * 0.95, cor, "#2a1450", 2.5);
    pernas("#3a2060", 1, 1.25);
    defesaOval(ctx, rad * 0.05 * ex, quadril - rad * 0.55, rad * 0.62, rad * 0.6, "#8a4ad0", "#2a1450", 2);
    defesaCirculo(ctx, rad * 0.05 * ex, quadril - rad * 0.55, rad * (0.3 + 0.05 * Math.sin(t * 6)), frio ? "#bff0ff" : "#ff5a7a");
    defesaLinha(ctx, rad * 0.2, quadril - rad * 1.2, rad * 1.25 * (ex ? 1 : 0.4), quadril - rad * 1.12, rad * 0.24, "#cfd8ee");
    defesaCirculo(ctx, rad * 0.1 * ex, quadril - rad * 1.45, rad * 0.35, "#1a1030", "#4a2a80", 1.5);
    defesaOlho(ctx, rad * 0.16 * ex, quadril - rad * 1.45, rad * 0.12, olho);
  }

  ctx.restore();
  defesaRotacao = 0;

  const centro = y - altura - rad * 1.1;

  // robô muito ferido solta fumaça
  if (r.vida / r.vidaMax < 0.4) {
    for (let n = 0; n < 2; n += 1) {
      const f = (t * 1.3 + r.fase + n * 0.5) % 1;

      ctx.fillStyle = `rgba(60,60,70,${0.45 * (1 - f)})`;
      ctx.beginPath();
      ctx.arc(x + Math.sin(t * 6 + n) * rad * 0.4, centro - rad * (0.5 + f * 1.3), rad * (0.18 + f * 0.3), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (frio) {
    // gelo: anel no chão e névoa azul em volta do corpo
    ctx.strokeStyle = "rgba(143,217,255,0.9)";
    ctx.lineWidth = 2;
    defesaElipseNoChao(ctx, x, y, rad * 1.25);
    ctx.stroke();
    defesaBrilho(ctx, x, centro, rad * 1.5, "#8fd9ff", 0.28);
  }

  if (r.queimaTempo > 0) {
    // queimando (laranja) ou envenenado (verde)
    defesaBrilho(ctx, x, centro, rad * 1.4, r.veneno ? "#7dff4a" : "#ff7a2e", 0.3 + 0.12 * Math.sin(t * 18));
  }

  if (r.vulnTempo > 0) {
    ctx.strokeStyle = `rgba(200,120,255,${0.5 + 0.3 * Math.sin(t * 8)})`;
    ctx.lineWidth = 2;
    defesaElipseNoChao(ctx, x, y, rad * 1.5);
    ctx.stroke();
  }

  if (r.vida < r.vidaMax) {
    const larg = Math.max(rad * 2, cel * 0.5);
    const topo = y - rad * DEFESA_ALTURA_DOS_ROBOS[r.tipo] - altura;

    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(x - larg / 2, topo, larg, 4);
    ctx.fillStyle = r.vida / r.vidaMax > 0.4 ? "#7dffb0" : "#ff5470";
    ctx.fillRect(x - larg / 2, topo, larg * Math.max(0, r.vida / r.vidaMax), 4);
  }
}
