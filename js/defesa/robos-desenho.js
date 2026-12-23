/* js/defesa/robos-desenho.js
   ROBÔS EM PÉ (câmera inclinada, 4.42.0), vistos de lado/de frente. O desenho é feito num sistema local com a origem nos
   PÉS do robô (y negativo sobe) e o robô "olhando" para +x; quando anda para a esquerda o desenho é espelhado, e
   quando anda para cima ou para baixo na tela aparece de frente (olhos no meio).
*/

// Pinça de aço: duas garras curvas que se abrem e fecham (abre: 0 = fechada, 1 = bem aberta)
function defesaPinca(ctx, x, y, ang, tam, abre, largura, aco) {
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  const px = -dy;
  const py = dx;

  ctx.lineCap = "round";

  for (const lado of [-1, 1]) {
    const bx = x + px * lado * largura * 0.3;
    const by = y + py * lado * largura * 0.3;
    const cx = x + dx * tam * 0.55 + px * lado * tam * (0.3 + 0.35 * abre);
    const cy = y + dy * tam * 0.55 + py * lado * tam * (0.3 + 0.35 * abre);
    const tx = x + dx * tam + px * lado * tam * (0.04 + 0.3 * abre);
    const ty = y + dy * tam + py * lado * tam * (0.04 + 0.3 * abre);

    for (const [w, c] of [[largura * 0.8 + 2, "#0b0f1a"], [largura * 0.8, aco], [Math.max(1, largura * 0.18), "rgba(255,255,255,0.55)"]]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(cx, cy, tx, ty);
      ctx.stroke();
    }

    defesaCirculo(ctx, tx, ty, Math.max(1, largura * 0.2), "#f4f8ff");     // ponta afiada brilhando
  }

  ctx.lineCap = "butt";
}

// Perna de aço articulada: coxa, canela com pistão hidráulico, junta parafusada e pinça no lugar do pé.
// A pinça abre quando o pé está levantado e fecha ao pisar (a não ser que "abre" seja informado).
function defesaPerna(ctx, x0, y0, x1, y1, dobra, largura, cor, abre) {
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const comp = Math.hypot(dx, dy) || 1;
  const jx = mx - (dy / comp) * dobra;
  const jy = my + (dx / comp) * dobra;
  const aco = defesaMisturar(cor, "#b4bfd6", 0.55);
  const escuro = defesaMisturar(cor, "#0b0f1a", 0.3);

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // pistão hidráulico acompanhando a perna
  const nx = -(jy - y0);
  const ny = jx - x0;
  const nc = Math.hypot(nx, ny) || 1;
  const off = largura * 0.85;

  ctx.strokeStyle = "rgba(10,14,24,0.85)";
  ctx.lineWidth = Math.max(1.5, largura * 0.32);
  ctx.beginPath();
  ctx.moveTo(x0 + (jx - x0) * 0.25 + (nx / nc) * off, y0 + (jy - y0) * 0.25 + (ny / nc) * off);
  ctx.lineTo(jx + (x1 - jx) * 0.35 + (nx / nc) * off * 0.4, jy + (y1 - jy) * 0.35 + (ny / nc) * off * 0.4);
  ctx.stroke();
  ctx.strokeStyle = "rgba(220,230,255,0.7)";
  ctx.lineWidth = Math.max(1, largura * 0.12);
  ctx.stroke();

  // coxa (mais grossa) e canela (mais fina), cada uma com contorno, aço e brilho
  for (const [ax, ay, bx, by, w] of [[x0, y0, jx, jy, largura], [jx, jy, x1, y1, largura * 0.78]]) {
    for (const [ww, c] of [[w + 2.5, "rgba(5,8,16,0.9)"], [w, escuro], [w * 0.66, aco], [Math.max(1, w * 0.18), "rgba(255,255,255,0.45)"]]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = ww;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
  }

  ctx.lineCap = "butt";

  // junta do joelho e do quadril com parafuso
  for (const [jx0, jy0, r] of [[jx, jy, largura * 0.85], [x0, y0, largura * 0.8]]) {
    defesaCirculo(ctx, jx0, jy0, r, aco, "#0b0f1a", 1.2);
    defesaCirculo(ctx, jx0, jy0, r * 0.42, "#2a3350");
    defesaCirculo(ctx, jx0 - r * 0.15, jy0 - r * 0.15, r * 0.14, "#f4f8ff");
  }

  const levanta = Math.max(0, Math.min(1, -y1 / Math.max(1, largura * 3)));
  const angCanela = Math.atan2(y1 - jy, x1 - jx);

  defesaPinca(ctx, x1, y1, Math.atan2(Math.sin(angCanela) + 0.25, Math.cos(angCanela) + 0.35), largura * 3.2, abre === undefined ? 0.2 + levanta * 0.8 : abre, largura, aco);
}

// Corpo oval de aço: luz do alto, aro chanfrado, linha de junção do casco e rebites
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

  if (Math.min(rx, ry) < 4) return;

  // brilho no aro de cima e sombra no de baixo
  ctx.lineWidth = Math.max(1, Math.min(rx, ry) * 0.09);
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.9, ry * 0.9, 0, Math.PI * 1.05, Math.PI * 1.75);
  ctx.stroke();
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.9, ry * 0.9, 0, Math.PI * 0.05, Math.PI * 0.75);
  ctx.stroke();

  // emenda do casco e rebites
  if (rx > 9) {
    ctx.strokeStyle = "rgba(0,0,0,0.3)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, y + ry * 0.1, rx * 0.97, ry * 0.5, 0, Math.PI * 0.08, Math.PI * 0.92);
    ctx.stroke();

    for (const a of [0.2, 0.5, 0.8]) defesaCirculo(ctx, x + Math.cos(Math.PI * a) * rx * 0.78, y + Math.sin(Math.PI * a) * ry * 0.78, Math.max(0.8, rx * 0.035), "#cfd8ee");
  }
}

// Altura aproximada de cada robô (em raios), para a barra de vida
const DEFESA_ALTURA_DOS_ROBOS = { batedor: 2.6, zangao: 2.4, soldado: 2.8, tanque: 2.5, chefe: 3.3, escudeiro: 2.8, curandeiro: 2.8, fantasma: 2.9, divisor: 2.3, filhote: 2.1 };

function defesaDesenharRobo(ctx, r, cel, ox, oy) {
  const modelo = DEFESA_ROBOS[r.tipo];
  const k = DEFESA_VISTA.inclinacao;
  const t = defesaJogo.relogio;
  const x = ox + r.x * cel;
  const y = oy + r.y * cel * k;
  const rad = modelo.raio * cel;
  const frio = r.lentoTempo > 0;
  const cor = r.cor || modelo.cor;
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
  ctx.globalAlpha = r.oculto ? 0.2 + 0.08 * Math.sin(t * 14) : modelo.furtivo ? 0.9 : 1;     // furtivo: some e reaparece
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

    // pinças recolhidas embaixo, como o trem de pouso de um drone
    for (const lx of [-1, 1]) {
      defesaPerna(ctx, lx * rad * 0.3, cy + rad * 0.45, lx * rad * 0.55, cy + rad * 1.05 + Math.sin(t * 4 + lx) * rad * 0.06, rad * 0.14 * lx, rad * 0.1, "#1f2740", 0.25 + 0.2 * Math.sin(t * 5 + lx));
    }

    defesaCirculo(ctx, 0, cy, rad * 0.64, cor, "#14301f", 1.5);
    defesaOlho(ctx, rad * 0.3 * ex, cy - rad * 0.02, rad * 0.22, olho);

    // antena com luz piscando e um facho de busca para o chão
    defesaLinha(ctx, -rad * 0.2, cy - rad * 0.6, -rad * 0.45, cy - rad * 1.1, Math.max(1, rad * 0.06), "#9fb4d8");
    defesaCirculo(ctx, -rad * 0.45, cy - rad * 1.1, rad * 0.09, Math.sin(t * 9 + r.fase) > 0 ? "#ff5470" : "#5a2030");
    ctx.fillStyle = "rgba(255,255,200,0.1)";
    ctx.beginPath();
    ctx.moveTo(rad * 0.2, cy + rad * 0.5);
    ctx.lineTo(rad * 0.9, -altura * 0.1);
    ctx.lineTo(-rad * 0.3, -altura * 0.1);
    ctx.closePath();
    ctx.fill();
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
    for (const lx of [-0.5, 0, 0.5]) {
      defesaPerna(ctx, lx * rad, cy + rad * 0.35, lx * rad * 1.2 + rad * 0.15, cy + rad * 1.0 + Math.sin(t * 6 + lx * 4) * rad * 0.07, rad * 0.1, rad * 0.09, "#3a2410", 0.3);
    }

    defesaOval(ctx, 0, cy, rad * 1.0, rad * 0.6, cor, "#3a2410", 1.5);
    defesaCirculo(ctx, rad * 0.55 * (ex ? 1 : 0.2), cy - rad * 0.05, rad * 0.3, "#2a3350");
    defesaOlho(ctx, rad * 0.62 * ex, cy - rad * 0.05, rad * 0.16, olho);

    // listras de alerta no abdômen e ponta do ferrão brilhando
    ctx.strokeStyle = "rgba(60,30,8,0.75)";
    ctx.lineWidth = Math.max(1.5, rad * 0.13);

    for (const dx of [-0.55, -0.15]) {
      ctx.beginPath();
      ctx.ellipse(dx * rad, cy, rad * 0.14, rad * 0.5, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }

    defesaBrilho(ctx, -rad * 1.38, cy + rad * 0.26, rad * 0.3, "#ff5470", 0.5 + 0.3 * Math.sin(t * 8));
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

    // crista do capacete, mochila e ombreira
    defesaLinha(ctx, rad * 0.05 * ex, quadril - rad * 1.8, -rad * 0.2, quadril - rad * 1.65, rad * 0.1, "#ff5470");
    defesaOval(ctx, -rad * 0.5, quadril - rad * 0.65, rad * 0.2, rad * 0.4, "#4a5575", "#1f2740", 1);
    defesaOval(ctx, rad * 0.25 * ex, quadril - rad * 0.95, rad * 0.22, rad * 0.16, "#c97a2e", "#4a2a0c", 1);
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

    // duas garras grandes na frente, abrindo e fechando como as de um caranguejo
    for (const [lado2, dyp] of [[-1, -0.2], [1, 0.05]]) {
      const ab = 0.55 + 0.45 * Math.sin(t * 3.2 + lado2 * 1.4 + r.fase);
      const gx = (ex ? 1.55 : 0.5) * rad;

      defesaPerna(ctx, rad * 0.75 * (ex ? 1 : 0.5), quadril - rad * (0.25 - dyp), gx, -rad * (0.55 - dyp * 0.6) - Math.abs(Math.sin(passo)) * rad * 0.08, rad * 0.35 * lado2, rad * 0.17, lado2 < 0 ? "#2e0e16" : "#5a1a28", ab);
    }
    defesaOval(ctx, -rad * 0.1, quadril - rad * 0.62, rad * 0.45, rad * 0.32, "#7a2335", "#2a0c14", 1.5);
    defesaLinha(ctx, rad * 0.1, quadril - rad * 0.65, rad * 1.0 * (ex ? 1 : 0.4), quadril - rad * 0.58, rad * 0.16, "#cfd8ee");
    defesaOlho(ctx, rad * 0.62 * ex, quadril - rad * 0.2, rad * 0.14, olho);

    // placas laterais, rebites e fumaça do escapamento
    defesaOval(ctx, 0, quadril - rad * 0.02, rad * 0.78, rad * 0.14, "#7a2335", "#2a0c14", 1);

    for (let i = -2; i <= 2; i += 1) defesaCirculo(ctx, i * rad * 0.33, quadril - rad * 0.02, rad * 0.04, "#cfd8ee");

    for (let i = 0; i < 2; i += 1) {
      const f = (t * 1.1 + i * 0.5 + r.fase) % 1;

      ctx.fillStyle = `rgba(70,70,80,${0.4 * (1 - f)})`;
      ctx.beginPath();
      ctx.arc(-rad * 1.1 - f * rad * 0.4, quadril - rad * (0.5 + f * 0.8), rad * (0.1 + f * 0.2), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (r.tipo === "escudeiro" || r.tipo === "curandeiro") {
    // bípedes de apoio: o escudeiro leva um painel de energia, o curandeiro uma cruz e uma mochila com antena
    const s = Math.sin(passo);
    const quadril = -rad * 0.95 - trote;
    const medico = r.tipo === "curandeiro";

    for (const [fase, cp] of [[-1, "#1f2740"], [1, "#2a3350"]]) {
      const levanta = Math.max(0, Math.cos(passo * fase)) * rad * 0.28;

      defesaPerna(ctx, fase * rad * 0.05, quadril, s * fase * rad * 0.65, -levanta, rad * 0.28, rad * 0.19, cp);
    }

    if (medico) {
      defesaLinha(ctx, -rad * 0.35, quadril - rad * 0.7, -rad * 0.6, quadril - rad * 1.5, Math.max(1, rad * 0.06), "#9fb4d8");
      defesaCirculo(ctx, -rad * 0.6, quadril - rad * 1.5, rad * 0.09, Math.sin(t * 6) > 0 ? "#7dffb0" : "#1f5a40");
    }

    defesaOval(ctx, 0, quadril - rad * 0.55, rad * 0.58, rad * 0.68, medico ? "#e9fff6" : cor, medico ? "#1f5a40" : "#14305a", 1.5);

    if (medico) {
      defesaLinha(ctx, 0, quadril - rad * 0.8, 0, quadril - rad * 0.3, rad * 0.14, "#2fcf8a");
      defesaLinha(ctx, -rad * 0.25, quadril - rad * 0.55, rad * 0.25, quadril - rad * 0.55, rad * 0.14, "#2fcf8a");
    }

    defesaCirculo(ctx, rad * 0.1 * ex, quadril - rad * 1.45, rad * 0.38, medico ? "#f4fffb" : "#6b7388", medico ? "#2fcf8a" : "#14305a", 1.5);
    defesaOlho(ctx, rad * 0.28 * ex, quadril - rad * 1.45, rad * 0.16, medico ? (frio ? "#bff0ff" : "#2fcf8a") : olho);

    if (!medico) {
      // painel de energia: fica opaco com o escudo cheio e some conforme ele acaba
      const forca = r.escudoMax ? Math.max(0, r.escudo / r.escudoMax) : 0;
      const px = rad * 0.95 * ex;

      defesaBrilho(ctx, px, quadril - rad * 0.75, rad * 1.1, r.flashEscudo > 0 ? "#ffffff" : "#5aa9ff", 0.15 + 0.35 * forca);
      ctx.fillStyle = `rgba(110,185,255,${0.15 + 0.5 * forca})`;
      ctx.strokeStyle = r.flashEscudo > 0 ? "#ffffff" : `rgba(190,225,255,${0.4 + 0.5 * forca})`;
      ctx.lineWidth = Math.max(1.5, rad * 0.08);
      ctx.beginPath();
      ctx.ellipse(px, quadril - rad * 0.75, rad * 0.3, rad * 0.95, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${0.25 * forca})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, quadril - rad * 1.6);
      ctx.lineTo(px, quadril - rad * 0.1);
      ctx.stroke();
    }
  } else if (r.tipo === "fantasma") {
    // espectro encapuzado: manto ondulando sem pernas e olhos brilhando
    const cy = -rad * 1.2 - Math.sin(t * 3 + r.fase) * rad * 0.1;

    ctx.fillStyle = defesaMisturar(cor, "#0b1020", 0.35);
    ctx.strokeStyle = cor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-rad * 0.55, cy + rad * 1.0);

    for (let i = 0; i <= 6; i += 1) {
      ctx.lineTo(-rad * 0.55 + (i / 6) * rad * 1.1, cy + rad * (0.95 + (i % 2 ? 0.28 : 0) + 0.08 * Math.sin(t * 8 + i)));
    }

    ctx.quadraticCurveTo(rad * 0.7, cy - rad * 0.2, rad * 0.05 * ex, cy - rad * 0.95);
    ctx.quadraticCurveTo(-rad * 0.7, cy - rad * 0.2, -rad * 0.55, cy + rad * 1.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    defesaCirculo(ctx, rad * 0.05 * ex, cy - rad * 0.3, rad * 0.34, "#0b1020");
    defesaBrilho(ctx, rad * 0.05 * ex, cy - rad * 0.3, rad * 0.6, olho, 0.35);
    defesaCirculo(ctx, rad * (0.05 * ex - 0.12), cy - rad * 0.3, rad * 0.07, olho);
    defesaCirculo(ctx, rad * (0.05 * ex + 0.12), cy - rad * 0.3, rad * 0.07, olho);
  } else if (r.tipo === "divisor") {
    // duas metades coladas por uma fenda rosa que brilha; quatro pés curtos
    const quadril = -rad * 0.55 - trote;
    const infla = 1 + 0.05 * Math.sin(t * 6 + r.fase);

    for (const lx of [-1, 1]) {
      const pe = Math.sin(passo + lx) * rad * 0.18;

      defesaPerna(ctx, lx * rad * 0.35, quadril, lx * rad * 0.4 + pe, 0, rad * 0.15, rad * 0.15, "#2a1a36");
    }

    defesaOval(ctx, -rad * 0.42, quadril - rad * 0.55, rad * 0.62 * infla, rad * 0.7 * infla, "#c24fa8", "#3a1030", 1.5);
    defesaOval(ctx, rad * 0.42, quadril - rad * 0.55, rad * 0.62 * infla, rad * 0.7 * infla, cor, "#3a1030", 1.5);
    defesaLinha(ctx, 0, quadril - rad * 1.2, 0, quadril - rad * 0.05, Math.max(1.5, rad * 0.07), "#fff0fb");
    defesaBrilho(ctx, 0, quadril - rad * 0.6, rad * 0.7, "#ff7ad9", 0.3 + 0.2 * Math.sin(t * 7));
    defesaOlho(ctx, rad * (0.5 * ex - 0.35 * (1 - ex)), quadril - rad * 0.7, rad * 0.14, olho);
    defesaOlho(ctx, rad * (0.8 * ex + 0.35 * (1 - ex)), quadril - rad * 0.7, rad * 0.14, olho);
  } else if (r.tipo === "filhote") {
    // cria miúda do divisor
    const quadril = -rad * 0.4 - trote;

    for (const lx of [-1, 1]) defesaPerna(ctx, lx * rad * 0.3, quadril, lx * rad * 0.3 + Math.sin(passo * 1.6 + lx) * rad * 0.3, 0, rad * 0.12, rad * 0.16, "#2a1a36");

    defesaOval(ctx, 0, quadril - rad * 0.55, rad * 0.8, rad * 0.75, cor, "#3a1030", 1.2);
    defesaOlho(ctx, rad * 0.3 * ex, quadril - rad * 0.65, rad * 0.2, olho);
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
    // garras de aço nos braços, na frente do corpo
    for (const lado2 of [-1, 1]) {
      const ab = 0.5 + 0.5 * Math.sin(t * 2.4 + lado2 * 1.7 + r.fase);

      defesaPerna(ctx, rad * 0.45 * (ex ? 1 : 0.4), quadril - rad * 1.0, (ex ? 1.75 : 0.9) * rad, -rad * (0.7 + 0.1 * lado2), rad * 0.5 * lado2, rad * 0.22, lado2 < 0 ? "#241540" : "#3a2060", ab);
    }

    defesaCirculo(ctx, rad * 0.1 * ex, quadril - rad * 1.45, rad * 0.35, "#1a1030", "#4a2a80", 1.5);
    defesaOlho(ctx, rad * 0.16 * ex, quadril - rad * 1.45, rad * 0.12, olho);

    // coroa de espinhos na cor do chefe e linhas de energia pelo corpo
    for (let i = -2; i <= 2; i += 1) {
      const h = rad * (0.45 - Math.abs(i) * 0.08);

      ctx.fillStyle = cor;
      ctx.strokeStyle = "#1a1030";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rad * 0.1 * ex + i * rad * 0.16 - rad * 0.07, quadril - rad * 1.72);
      ctx.lineTo(rad * 0.1 * ex + i * rad * 0.16, quadril - rad * 1.72 - h);
      ctx.lineTo(rad * 0.1 * ex + i * rad * 0.16 + rad * 0.07, quadril - rad * 1.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.strokeStyle = defesaRgba(frio ? "#bff0ff" : cor, 0.5 + 0.3 * Math.sin(t * 4));
    ctx.lineWidth = Math.max(1, rad * 0.05);
    ctx.beginPath();
    ctx.arc(0, quadril - rad * 0.55, rad * 0.8, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }

  ctx.restore();
  ctx.globalAlpha = 1;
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

  // acertado agora há pouco: clarão branco; ferido: faíscas saindo do corpo
  if (r.flash > 0) defesaBrilho(ctx, x, centro, rad * 1.1, "#ffffff", 0.6 * (r.flash / 0.1));

  // robô grande atirando numa torre: clarão na boca do canhão
  if (r.disparou > 0 && r.mira !== undefined) {
    defesaBrilho(ctx, x + Math.cos(r.mira) * rad * 1.3, centro + Math.sin(r.mira) * k * rad * 1.3, rad * 1.1, "#ff4d6d", 0.9 * (r.disparou / 0.25));
  }

  if (r.vida / r.vidaMax < 0.6 && Math.sin(t * 23 + r.fase * 5) > 0.55) {
    defesaBrilho(ctx, x + Math.sin(t * 31 + r.fase) * rad * 0.6, centro + Math.cos(t * 17 + r.fase) * rad * 0.5, rad * 0.22, "#ffe08a", 0.9);
  }

  // escudo de energia (chefe gélido): bolha em volta do corpo
  if (r.escudoMax > 0 && r.tipo !== "escudeiro" && r.escudo > 0) {
    ctx.strokeStyle = `rgba(150,215,255,${0.3 + 0.5 * (r.escudo / r.escudoMax)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, centro, rad * 1.6, 0, Math.PI * 2);
    ctx.stroke();
  }

  // desvio do zangão: risco branco; cura: anel verde que se abre no chão
  if (r.esquivou > 0) {
    ctx.strokeStyle = `rgba(255,255,255,${r.esquivou / 0.25})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + rad * 0.9, centro, rad * 0.9, Math.PI * 0.6, Math.PI * 1.4);
    ctx.stroke();
  }

  if (r.curado > 0) {
    // "+" verde sobe acima de quem acabou de ser curado por um curandeiro ou pelo chefe mestre
    const k = r.curado / 0.7;
    const py = y - rad * 2.6 - (1 - k) * cel * 0.4;
    const s = Math.max(3, cel * 0.12);

    ctx.strokeStyle = `rgba(125,255,176,${Math.min(1, k * 1.5)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - s, py);
    ctx.lineTo(x + s, py);
    ctx.moveTo(x, py - s);
    ctx.lineTo(x, py + s);
    ctx.stroke();
  }

  if (r.curou > 0) {
    const cura = modelo.cura || { raio: 2.0 };

    ctx.strokeStyle = `rgba(125,255,176,${0.7 * (r.curou / 0.5)})`;
    ctx.lineWidth = 2;
    defesaElipseNoChao(ctx, x, y, cura.raio * cel * (1 - r.curou / 0.5));
    ctx.stroke();
  }

  if (r.vida < r.vidaMax || (r.escudoMax > 0 && r.escudo < r.escudoMax) || r.chefeId) {
    const larg = Math.max(rad * 2, cel * 0.5);
    const topo = y - rad * DEFESA_ALTURA_DOS_ROBOS[r.tipo === "chefe" ? "chefe" : DEFESA_ALTURA_DOS_ROBOS[r.tipo] ? r.tipo : "soldado"] - altura;

    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(x - larg / 2 - 1, topo - 1, larg + 2, 6);
    ctx.fillStyle = r.vida / r.vidaMax > 0.4 ? "#7dffb0" : "#ff5470";
    ctx.fillRect(x - larg / 2, topo, larg * Math.max(0, r.vida / r.vidaMax), 4);

    if (r.escudoMax > 0) {
      ctx.fillStyle = "#5aa9ff";
      ctx.fillRect(x - larg / 2, topo - 4, larg * Math.max(0, r.escudo / r.escudoMax), 3);
    }

    if (r.chefeId) {
      ctx.fillStyle = r.cor;
      ctx.font = `700 ${Math.max(9, Math.round(cel * 0.2))}px monospace`;
      ctx.textAlign = "center";
      ctx.fillText(defesaNomeDoChefe(r.chefeId), x, topo - 7);
      ctx.textAlign = "start";
    }
  }
}
