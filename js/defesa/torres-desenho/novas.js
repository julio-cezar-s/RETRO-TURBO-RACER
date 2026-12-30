/* js/defesa/torres-desenho/novas.js
   Torres novas (4.43.0): laser, tesla, lança-chamas e apoio.
*/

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
