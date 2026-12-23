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

  // placa de aço no chão, com a cor da torre na borda e rebites nos cantos
  defesaNoChao(ctx, x, y, () => {
    ctx.fillStyle = "#222b42";
    ctx.strokeStyle = defesaRgba(cor, 0.65);
    ctx.lineWidth = Math.max(1.5, cel * 0.035);
    ctx.beginPath();
    ctx.arc(0, 0, cel * 0.47, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, cel * 0.4, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + 0.3;

      defesaCirculo(ctx, Math.cos(a) * cel * 0.43, Math.sin(a) * cel * 0.43, cel * 0.018, "#9fb4d8");
    }
  });

  // melhoria recém-feita: anel de luz que sobe do chão
  if (t.brilho > 0) {
    const f = t.brilho / 0.7;

    ctx.strokeStyle = `rgba(255,236,150,${0.8 * f})`;
    ctx.lineWidth = Math.max(2, cel * 0.05);
    defesaElipseNoChao(ctx, x, y, cel * (0.3 + 0.5 * (1 - f)));
    ctx.stroke();
    defesaBrilho(ctx, x, y - cel * 0.45 * (1 - f), cel * (0.5 + 0.2 * f), "#ffe9a8", 0.55 * f);
  }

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

  // luzes de estado no pedestal: uma por nível, piscando em sequência
  for (let i = 0; i < n; i += 1) {
    const a = Math.PI * (0.25 + 0.5 * (n === 1 ? 0.5 : i / (n - 1)));
    const acesa = Math.sin(tempo * 3 + i * 1.3) > -0.3;

    defesaCirculo(ctx, x + Math.cos(a) * raio * 1.0, y - alturaPedestal * 0.18 + Math.sin(a) * raio * k * 1.0, cel * 0.022, acesa ? (n >= 3 ? ouro : cor) : "#2a3350");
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
  } else if (t.tipo === "laser") {
    defesaTorreLaser(ctx, t, cx, cy, cel, n, cor);
  } else if (t.tipo === "tesla") {
    defesaTorreTesla(ctx, t, cx, cy, cel, n, cor);
  } else if (t.tipo === "chama") {
    defesaTorreChama(ctx, t, cx, cy, cel, n, cor, recuo);
  } else if (t.tipo === "apoio") {
    defesaTorreApoio(ctx, t, cx, cy, cel, n, cor);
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

  // antena com luz piscando (nível 2 em diante) e faíscas douradas em órbita (nível 3)
  if (n >= 2 && t.tipo !== "gelo" && t.tipo !== "tesla") {
    defesaLinha(ctx, cx - cel * 0.2, cy - cel * 0.02, cx - cel * 0.26, cy - cel * 0.34, Math.max(1, cel * 0.02), "#9fb4d8");
    defesaCirculo(ctx, cx - cel * 0.26, cy - cel * 0.34, cel * 0.028, Math.sin(tempo * 5) > 0 ? "#ff5470" : "#5a2030");
  }

  if (n >= 3) {
    for (let i = 0; i < 2; i += 1) {
      const a = tempo * 2.2 + i * Math.PI;

      defesaBrilho(ctx, cx + Math.cos(a) * cel * 0.3, cy - cel * 0.1 + Math.sin(a) * cel * 0.3 * k, cel * 0.07, ouro, 0.9);
    }
  }

  // ramo escolhido no nível 3: emblema flutuando sobre a torre (triângulo = ramo A, losango = ramo B)
  if (t.ramo) {
    const ey = cy - cel * 0.66 + Math.sin(tempo * 2.5) * cel * 0.02;
    const er = cel * 0.065;

    defesaBrilho(ctx, cx, ey, cel * 0.2, ouro, 0.45);
    ctx.fillStyle = ouro;
    ctx.strokeStyle = "#3a2a08";
    ctx.lineWidth = 1;
    ctx.beginPath();

    if (t.ramo === "a") {
      ctx.moveTo(cx, ey - er);
      ctx.lineTo(cx + er, ey + er * 0.8);
      ctx.lineTo(cx - er, ey + er * 0.8);
    } else {
      ctx.moveTo(cx, ey - er);
      ctx.lineTo(cx + er * 0.8, ey);
      ctx.lineTo(cx, ey + er);
      ctx.lineTo(cx - er * 0.8, ey);
    }

    ctx.closePath();
    ctx.fill();
    ctx.stroke();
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

  // ataque de robô grande: clarão, barra de integridade, fumaça e fogo quando está quase caindo
  if (t.flashDano > 0) defesaBrilho(ctx, x, y - cel * 0.4, cel * 0.6, "#ff4d6d", 0.55 * (t.flashDano / 0.2));

  if (t.vida < t.vidaMax) {
    const frac = Math.max(0, t.vida / t.vidaMax);
    const larg = cel * 0.62;
    const by = cy - cel * 0.92;

    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(cx - larg / 2 - 1, by - 1, larg + 2, 6);
    ctx.fillStyle = frac > 0.5 ? "#7dffb0" : frac > 0.25 ? "#ffd23f" : "#ff5470";
    ctx.fillRect(cx - larg / 2, by, larg * frac, 4);

    if (frac < 0.5) {
      for (let i = 0; i < 2; i += 1) {
        const f = (tempo * 1.2 + i * 0.5) % 1;

        ctx.fillStyle = `rgba(55,55,65,${0.5 * (1 - f)})`;
        ctx.beginPath();
        ctx.arc(cx + Math.sin(tempo * 4 + i) * cel * 0.06, cy - cel * (0.1 + f * 0.5), cel * (0.05 + f * 0.1), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (frac < 0.25 && Math.sin(tempo * 20) > 0) defesaBrilho(ctx, cx + cel * 0.08, cy - cel * 0.05, cel * 0.2, "#ff9a3a", 0.8);
  }

  // desligada por pulso EMP: faíscas azuis e um "X" apagado
  if (t.desligada > 0) {
    defesaBrilho(ctx, x, y - cel * 0.4, cel * 0.5, "#8fd9ff", 0.3 + 0.2 * Math.sin(tempo * 30));
    ctx.strokeStyle = "rgba(190,230,255,0.9)";
    ctx.lineWidth = Math.max(1, cel * 0.02);

    for (let i = 0; i < 3; i += 1) {
      const a = Math.random() * Math.PI * 2;

      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * cel * 0.1, y - cel * 0.4 + Math.sin(a) * cel * 0.1);
      ctx.lineTo(x + Math.cos(a + 0.4) * cel * 0.3, y - cel * 0.4 + Math.sin(a + 0.4) * cel * 0.3);
      ctx.stroke();
    }
  }

  ctx.globalAlpha = 1;
}

// ----- Torres novas (4.43.0) -----

// Laser: cabeça escura com lente que gira para o alvo; a lente acende e cresce quando o feixe esquenta
function defesaTorreLaser(ctx, t, cx, cy, cel, n, cor) {
  const k = DEFESA_VISTA.inclinacao;
  const tempo = defesaJogo.relogio;
  const ativo = Boolean(t.feixes && t.feixes.length);
  const forca = ativo ? Math.min(1, (t.feixeForca || 1) / 3) : 0;
  const r = cel * (0.17 + 0.015 * n);

  for (const lado of [-1, 1]) {
    const px = cx + lado * cel * (0.2 + 0.015 * n);

    defesaLinha(ctx, px, cy + cel * 0.1, px, cy - cel * 0.08, cel * 0.065, "#2a2f4a");
    defesaCirculo(ctx, px, cy - cel * 0.11, cel * 0.04, ativo ? cor : "#6a3a66", "#141b30", 1);
    if (n >= 2) defesaCirculo(ctx, px, cy - cel * 0.2, cel * 0.025, ativo ? "#ffffff" : "#8a5a86");
  }

  defesaCirculo(ctx, cx, cy, r, "#141b30", cor, 1.5);

  const lx = cx + Math.cos(t.ang) * r * 0.5;
  const ly = cy + Math.sin(t.ang) * k * r * 0.5 - r * 0.1;
  const lr = r * (0.5 + 0.2 * forca);

  defesaBrilho(ctx, lx, ly, lr * (2 + 1.5 * forca), cor, ativo ? 0.45 + 0.4 * forca : 0.15);
  defesaCirculo(ctx, lx, ly, lr, ativo ? defesaMisturar(cor, "#ffffff", 0.4 + 0.4 * forca) : "#4a2a48", "#0b1020", 1);
  defesaCirculo(ctx, lx, ly, lr * 0.4, ativo ? "#ffffff" : "#8a5a86");

  ctx.strokeStyle = defesaRgba(cor, 0.7);
  ctx.lineWidth = Math.max(1, cel * 0.02);
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 1.25, r * 1.25 * k, 0, tempo * 2, tempo * 2 + Math.PI * 1.2);
  ctx.stroke();
}

// Tesla: bobina de anéis de cobre com esfera no topo soltando faíscas
function defesaTorreTesla(ctx, t, cx, cy, cel, n, cor) {
  const tempo = defesaJogo.relogio;
  const ativo = t.coice > 0;
  const aneis = 2 + n;
  const topo = cy - cel * (0.3 + 0.05 * n);

  defesaLinha(ctx, cx, cy + cel * 0.1, cx, topo, cel * 0.07, "#2a2f4a");

  for (let i = 0; i < aneis; i += 1) {
    const u = i / aneis;
    const ay = cy + cel * 0.08 - u * (cy + cel * 0.08 - topo) * 0.92;
    const rx = cel * (0.2 - 0.09 * u);

    ctx.strokeStyle = "#c97a2e";
    ctx.lineWidth = Math.max(2, cel * 0.045);
    ctx.beginPath();
    ctx.ellipse(cx, ay, rx, rx * 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,225,170,0.6)";
    ctx.lineWidth = Math.max(1, cel * 0.012);
    ctx.beginPath();
    ctx.ellipse(cx, ay - cel * 0.01, rx, rx * 0.38, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  }

  const er = cel * (0.085 + 0.012 * n);
  const pulso = 0.7 + 0.3 * Math.sin(tempo * 9);

  defesaBrilho(ctx, cx, topo, er * (3 + (ativo ? 2 : 0)), cor, (ativo ? 0.9 : 0.4) * pulso);
  defesaCirculo(ctx, cx, topo, er, defesaMisturar(cor, "#ffffff", 0.45), "#1b2440", 1.2);

  // faíscas curtas em volta da esfera
  const faiscas = ativo ? 4 : 1 + (Math.floor(tempo * 6) % 2);

  ctx.strokeStyle = ativo ? "#ffffff" : defesaRgba(cor, 0.9);
  ctx.lineWidth = Math.max(1, cel * 0.015);

  for (let i = 0; i < faiscas; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const m = er * (1.5 + Math.random() * 1.6);

    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * er, topo + Math.sin(a) * er);
    ctx.lineTo(cx + Math.cos(a + 0.2) * m * 0.6, topo + Math.sin(a + 0.2) * m * 0.6);
    ctx.lineTo(cx + Math.cos(a - 0.1) * m, topo + Math.sin(a - 0.1) * m);
    ctx.stroke();
  }
}

// Lança-chamas: tanque nas costas, bico apontado e chama-piloto; o ramo veneno tem tanque e chama verdes
function defesaTorreChama(ctx, t, cx, cy, cel, n, cor, recuo) {
  const k = DEFESA_VISTA.inclinacao;
  const tempo = defesaJogo.relogio;
  const veneno = t.ramo === "b";
  const tanque = veneno ? "#3f8f2a" : "#8a2e1a";
  const fogo = veneno ? "#7dff4a" : "#ff9a3a";
  const paraTras = Math.sin(t.ang) < 0;
  const r = cel * (0.17 + 0.012 * n);

  // tanques de combustível atrás da cabeça
  for (let i = 0; i < Math.min(2, n); i += 1) {
    const tx = cx + (i === 0 ? -1 : 1) * cel * 0.17;

    defesaCilindro(ctx, tx, cy + cel * 0.1, cel * 0.085, cel * 0.2, tanque, "#2a0c06", 1.2);
    defesaCirculo(ctx, tx, cy - cel * 0.12, cel * 0.03, "#cfd8ee");
  }

  const bico = () => defesaCanoEmPe(ctx, cx, cy, t.ang, cel * (0.3 + 0.03 * n), cel * 0.1, "#444c66", recuo);
  let ponta = { x: cx, y: cy };

  if (paraTras) ponta = bico();

  defesaCirculo(ctx, cx, cy, r, "#1b1218", cor, 1.5);
  defesaCirculo(ctx, cx - r * 0.2, cy - r * 0.25, r * 0.45, defesaMisturar(cor, "#241018", 0.4));

  if (!paraTras) ponta = bico();

  // chama-piloto sempre acesa; grande quando está atirando
  const f = t.chamando > 0 ? 1 : 0;
  const bx = ponta.x + Math.cos(t.ang) * cel * 0.05;
  const by = ponta.y + Math.sin(t.ang) * k * cel * 0.05;

  defesaBrilho(ctx, bx, by, cel * (0.12 + 0.2 * f + 0.02 * Math.sin(tempo * 25)), fogo, 0.55 + 0.4 * f);
  defesaCirculo(ctx, bx, by, cel * (0.035 + 0.03 * f), "#ffe9a8");
}

// Apoio: mastro com antena parabólica girando e emissor que pulsa; ramos: caixas de munição douradas ou escotilha de minas
function defesaTorreApoio(ctx, t, cx, cy, cel, n, cor) {
  const tempo = defesaJogo.relogio;
  const topo = cy - cel * (0.3 + 0.03 * n);
  const pulso = 0.6 + 0.4 * Math.sin(tempo * 4);

  defesaLinha(ctx, cx, cy + cel * 0.1, cx, topo, cel * 0.05, "#2a2f4a");

  // antena parabólica: a "largura" varia como se girasse
  const giro = tempo * 1.4;
  const larg = cel * (0.14 + 0.05 * n) * (0.35 + 0.65 * Math.abs(Math.cos(giro)));
  const ay = cy - cel * 0.12;

  ctx.fillStyle = "#cfd8ee";
  ctx.strokeStyle = "#5a6788";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(cx + Math.sin(giro) * cel * 0.05, ay, larg, cel * (0.07 + 0.01 * n), -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (n >= 2) {
    ctx.beginPath();
    ctx.ellipse(cx - cel * 0.14, ay + cel * 0.1, larg * 0.6, cel * 0.05, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  defesaBrilho(ctx, cx, topo, cel * 0.3, cor, 0.35 + 0.4 * pulso);
  defesaCirculo(ctx, cx, topo, cel * (0.07 + 0.008 * n), defesaMisturar(cor, "#ffffff", 0.4 * pulso), "#14301f", 1.2);

  if (t.ramo === "b") {
    // intendente: caixas douradas ao lado do pedestal
    for (const lado of [-1, 1]) {
      const bx = cx + lado * cel * 0.26;
      const by = cy + cel * 0.2;

      ctx.fillStyle = "#e0b43a";
      ctx.strokeStyle = "#5a410a";
      ctx.lineWidth = 1;
      ctx.fillRect(bx - cel * 0.06, by - cel * 0.05, cel * 0.12, cel * 0.1);
      ctx.strokeRect(bx - cel * 0.06, by - cel * 0.05, cel * 0.12, cel * 0.1);
      ctx.fillStyle = "#fff0b0";
      ctx.fillRect(bx - cel * 0.06, by - cel * 0.05, cel * 0.12, cel * 0.025);
    }
  } else if (t.ramo === "a") {
    // minador: escotilha redonda no chão com a luz vermelha das minas
    defesaNoChao(ctx, cx + cel * 0.27, cy + cel * 0.34, () => {
      defesaCirculo(ctx, 0, 0, cel * 0.1, "#161a26", "#7d879f", Math.max(1.5, cel * 0.03));
    });
    defesaCirculo(ctx, cx + cel * 0.27, cy + cel * 0.32, cel * 0.03, Math.sin(tempo * 6) > 0 ? "#ff3b3b" : "#5a1a1a");
  }
}
