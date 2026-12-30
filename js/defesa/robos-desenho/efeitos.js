/* js/defesa/robos-desenho/efeitos.js
   Efeitos por cima do robô: fumaça, gelo, fogo, clarões, escudo, cura e a barra de vida.
*/

// Efeitos de estado: fumaça de ferido, gelo, queimadura/veneno, vulnerável, clarões, escudo de energia, desvio e cura.
function defesaRoboEfeitos(ctx, r, c) {
  const { modelo, k, t, x, y, rad, frio, cel, centro } = c;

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
}

// Barra de vida (e de escudo) acima do robô e o nome do chefe.
function defesaRoboBarraDeVida(ctx, r, c) {
  const { x, y, rad, altura, cel } = c;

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
