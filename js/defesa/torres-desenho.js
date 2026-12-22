/* js/defesa/torres-desenho.js
   TORRES EM PÉ (câmera inclinada, 4.42.0). (x, y) é o ponto do chão onde a torre está. A torre tem pedestal (cilindro),
   cabeça redonda e cano(s) que apontam para o alvo; o cano é projetado na tela (um cano apontado para a frente fica curto).
   A aparência muda a cada nível: 1 simples, 2 blindada com anel e canos reforçados, 3 dourada com brilho.
*/

// Cano: de (x, y) para a direção (dx, dy) já projetada na tela; `lado` desloca o cano para o lado (canos paralelos)
function defesaCanoEmPe(ctx, x, y, ang, comp, largura, cor, recuo, lado = 0) {
  const k = DEFESA_VISTA.inclinacao;
  const dx = Math.cos(ang);
  const dy = Math.sin(ang) * k;
  const px = -Math.sin(ang) * lado;
  const py = Math.cos(ang) * k * lado;
  const x0 = x + px - dx * recuo;
  const y0 = y + py - dy * recuo;

  defesaLinha(ctx, x0, y0, x0 + dx * comp, y0 + dy * comp, largura, cor);

  return { x: x0 + dx * comp, y: y0 + dy * comp };
}

function defesaDesenharTorre(ctx, t, x, y, cel, alpha = 1) {
  const k = DEFESA_VISTA.inclinacao;
  const dados = DEFESA_TORRES[t.tipo];
  const n = t.nivel || 1;
  const tempo = defesaJogo.relogio;
  const recuo = (t.coice || 0) * cel * 0.5;
  const cor = dados.cor;
  const ouro = "#ffd23f";
  const ang = t.ang;
  const paraTras = Math.sin(ang) < 0;          // cano apontando para o fundo do mapa: fica atrás da cabeça
  const alturaPedestal = cel * (0.2 + 0.035 * (n - 1));
  const raio = cel * 0.34;

  ctx.globalAlpha = alpha;

  // sombra no chão e aura do nível 3
  defesaNoChao(ctx, x, y, () => {
    defesaSombraSuave(ctx, cel * 0.07, cel * 0.1, cel * 0.6, 0.6);

    if (n >= 3) defesaCirculo(ctx, 0, 0, cel * (0.55 + 0.03 * Math.sin(tempo * 4)), "rgba(255,210,63,0.18)");
  });

  // pedestal
  defesaCilindro(ctx, x, y, raio, alturaPedestal, n >= 3 ? "#2a2540" : "#1f2a44", n >= 3 ? ouro : cor, Math.max(1.5, cel * 0.04));

  if (n >= 2) {
    // faixa de blindagem com parafusos
    ctx.strokeStyle = n >= 3 ? ouro : "#9fb4d8";
    ctx.lineWidth = Math.max(1.5, cel * 0.03);
    ctx.beginPath();
    ctx.ellipse(x, y - alturaPedestal * 0.45, raio, raio * k, 0, 0, Math.PI);
    ctx.stroke();

    const parafusos = n >= 3 ? 7 : 4;

    for (let i = 0; i < parafusos; i += 1) {
      const a = (i + 0.5) / parafusos * Math.PI;

      defesaCirculo(ctx, x + Math.cos(a) * raio * 0.98, y - alturaPedestal * 0.45 + Math.sin(a) * raio * k * 0.98, cel * 0.025, n >= 3 ? ouro : "#cfd8ee");
    }
  }

  const cx = x;
  const cy = y - alturaPedestal - cel * 0.12;          // centro da cabeça

  if (t.tipo === "gelo") {
    // cristal de gelo flutuando sobre o pedestal, com estilhaços girando em volta
    const alt = cel * (0.3 + 0.05 * n);
    const largura = alt * 0.55;
    const flutua = Math.sin(tempo * 2.2) * cel * 0.02;
    const topoY = cy - alt * 1.1 + flutua;
    const baseY = cy + alt * 0.1 + flutua;
    const cacos = n === 1 ? 0 : n === 2 ? 3 : 5;

    const orbita = (frente) => {
      for (let i = 0; i < cacos; i += 1) {
        const a = tempo * (n >= 3 ? 1.6 : 0.8) + (i / cacos) * Math.PI * 2;

        if ((Math.sin(a) >= 0) !== frente) continue;

        defesaCirculo(ctx, cx + Math.cos(a) * cel * 0.3, cy - alt * 0.4 + Math.sin(a) * cel * 0.3 * k + flutua, cel * 0.05, n >= 3 ? "#ffffff" : cor);
      }
    };

    defesaBrilho(ctx, cx, cy - alt * 0.5, cel * (0.45 + 0.05 * n), "#8fd9ff", 0.35);
    orbita(false);

    const g = ctx.createLinearGradient(cx - largura, 0, cx + largura, 0);

    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.5, "#bfeeff");
    g.addColorStop(1, "#5aa8d6");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx, topoY);
    ctx.lineTo(cx + largura, (topoY + baseY) / 2);
    ctx.lineTo(cx, baseY);
    ctx.lineTo(cx - largura, (topoY + baseY) / 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = cor;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.beginPath();
    ctx.moveTo(cx, topoY);
    ctx.lineTo(cx, baseY);
    ctx.moveTo(cx - largura, (topoY + baseY) / 2);
    ctx.lineTo(cx + largura, (topoY + baseY) / 2);
    ctx.stroke();
    orbita(true);
  } else {
    const cabeca = cel * ({ atiradora: 0.17, metralhadora: 0.17, canhao: 0.2, sniper: 0.15 }[t.tipo] + 0.015 * n);
    let ponta = { x: cx, y: cy };

    const canos = () => {
      if (t.tipo === "atiradora") {
        ponta = defesaCanoEmPe(ctx, cx, cy, ang, cel * (0.34 + 0.05 * n), cel * (0.1 + 0.02 * n), cor, recuo);

        if (n >= 2) {
          defesaCanoEmPe(ctx, cx, cy, ang, cel * 0.26, cel * 0.06, "#cfd8ee", recuo, -cel * 0.12);
          defesaCanoEmPe(ctx, cx, cy, ang, cel * 0.26, cel * 0.06, "#cfd8ee", recuo, cel * 0.12);
        }

        if (n >= 3) defesaCirculo(ctx, ponta.x, ponta.y, cel * 0.06, ouro);
      } else if (t.tipo === "metralhadora") {
        const qtd = n + 1;

        for (let i = 0; i < qtd; i += 1) {
          ponta = defesaCanoEmPe(ctx, cx, cy, ang, cel * 0.36, cel * 0.065, i % 2 ? "#cfd8ee" : cor, recuo, (i - (qtd - 1) / 2) * cel * 0.1);
        }
      } else if (t.tipo === "canhao") {
        ponta = defesaCanoEmPe(ctx, cx, cy, ang, cel * (0.3 + 0.04 * n), cel * (0.2 + 0.02 * n), cor, recuo);
        defesaCirculo(ctx, ponta.x, ponta.y, cel * 0.1, "#2a1608", "#ffb27a", 1.5);

        if (n >= 3) {
          defesaCanoEmPe(ctx, cx, cy, ang, cel * 0.22, cel * 0.1, ouro, recuo, -cel * 0.2);
          defesaCanoEmPe(ctx, cx, cy, ang, cel * 0.22, cel * 0.1, ouro, recuo, cel * 0.2);
        }
      } else if (t.tipo === "sniper") {
        ponta = defesaCanoEmPe(ctx, cx, cy, ang, cel * (0.46 + 0.06 * n), cel * 0.07, cor, recuo);

        if (n >= 3) {
          ctx.strokeStyle = "rgba(255,60,60,0.4)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(ponta.x, ponta.y);
          ctx.lineTo(ponta.x + Math.cos(ang) * cel * 1.4, ponta.y + Math.sin(ang) * k * cel * 1.4);
          ctx.stroke();
        }
      }
    };

    if (paraTras) canos();

    defesaCirculo(ctx, cx, cy, cabeca, "#141b30", cor, 1.5);
    defesaCirculo(ctx, cx - cabeca * 0.2, cy - cabeca * 0.25, cabeca * 0.5, defesaMisturar(cor, "#1b2440", 0.4));

    if (t.tipo === "sniper") {
      // luneta no alto da cabeça
      defesaLinha(ctx, cx - cabeca * 0.7, cy - cabeca * 1.05, cx + cabeca * 0.7, cy - cabeca * 1.05, cel * 0.07, "#cfd8ee");
      defesaCirculo(ctx, cx + cabeca * 0.75, cy - cabeca * 1.05, cel * 0.04, "#0b1020", "#cfd8ee", 1);
    }

    if (n >= 2 && t.tipo !== "sniper") defesaCirculo(ctx, cx - cabeca * 0.95, cy - cabeca * 0.2, cel * 0.05, n >= 3 ? ouro : "#cfd8ee");

    if (!paraTras) canos();

    // clarão na boca do cano logo depois do tiro
    if (t.coice > 0) {
      const f = Math.min(1, t.coice / 0.12);

      defesaBrilho(ctx, ponta.x + Math.cos(ang) * cel * 0.1, ponta.y + Math.sin(ang) * k * cel * 0.1, cel * (0.18 + 0.22 * f), "#ffe9a8", 0.9 * f);
    }
  }

  if (t.foco) {
    // mira vermelha no chão em volta da torre: está priorizando os robôs grandes
    ctx.strokeStyle = "rgba(255,70,90,0.9)";
    ctx.lineWidth = Math.max(1.5, cel * 0.04);
    ctx.setLineDash([cel * 0.1, cel * 0.08]);
    defesaElipseNoChao(ctx, x, y, cel * 0.46);
    ctx.stroke();
    ctx.setLineDash([]);
    defesaCirculo(ctx, x + cel * 0.3, y - alturaPedestal - cel * 0.3, cel * 0.06, "#ff465a");
  }

  ctx.globalAlpha = 1;
}
