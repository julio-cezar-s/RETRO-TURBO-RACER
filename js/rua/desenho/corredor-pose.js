/* js/rua/desenho/corredor-pose.js
   CORRE-CORRE: o corredor (visto de costas), parte 1. A perna/braço de duas partes, a poeira dos pés, o cálculo da pose do
   quadro (passada, quique, inclinação, queda, deslize) e as transformações do corpo. As partes seguintes ficam em
   corredor-pernas-tronco.js, corredor-mochila-bracos.js e corredor-cabeca.js; corredor.js junta tudo.
   As variáveis calculadas aqui passam de uma parte para outra pelo objeto P.
*/

// Perna ou braço com duas partes (articulação no meio) e contorno escuro.
function ruaMembro(ctx, x0, y0, x1, y1, x2, y2, larg, cor) {
  ctx.strokeStyle = cor;
  ctx.lineWidth = larg;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// Nuvenzinhas de poeira atrás dos pés quando o corredor está correndo no chão.
function ruaDesenharPoeira(ctx, e, base, u) {
  const q = e.jogador;

  if (!q.noChao || e.estado !== "jogando") return;

  const ph = q.passo * 2.2;

  for (let k = 0; k < 7; k += 1) {
    const idade = (((ph / Math.PI) + k / 7 * 2) % 2) / 2;       // 0 recém-saída, 1 sumindo
    const lado = k % 2 ? 1 : -1;
    const px = base.x + lado * u * (0.2 + idade * 0.5);
    const py = base.y - u * (0.05 + idade * 0.35);
    const r = u * (0.07 + idade * 0.16);

    ctx.fillStyle = `rgba(215,205,190,${(0.5 * (1 - idade)).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
}


// Calcula a pose do quadro (passada, quique, inclinação, queda) e desenha o anel no chão e as auras das habilidades.
function ruaCorredorPreparar(ctx, e, P) {
  const j = ruaJogo;
  const q = e.jogador;
  const queda = e.estado === "fim" ? ruaQueda(e) : null;          // cena de batida: o corredor é jogado para trás e cai
  const qy = queda ? queda.y : q.y;
  const base = ruaPonto((q.x - 1) * RUA.larguraPista, queda ? queda.z : 0);
  const u = j.S;
  const parado = j.estado === "inicio";
  const ph = parado ? e.tempo * 9 : queda ? e.tempo * 22 : q.passo * 2.2;
  const s = Math.sin(ph);
  const c = Math.cos(ph);
  const noAr = queda ? true : !q.noChao;
  const h = RUA.corpo.alt * u;
  const quique = noAr ? 0 : Math.abs(c) * u * 0.09;            // sobe e desce a cada passada
  const lado = Math.max(-1, Math.min(1, (q.pista - q.x)));      // inclina na direção da troca de pista
  const inclina = lado * 0.22 + (noAr ? 0 : s * 0.05) + Math.sin(e.tempo * 40) * 0.16 * Math.min(1, (q.sacode || 0) / 0.3);
  const frente = noAr ? 0.18 : 0.12 + Math.min(0.1, (e.vel - 15) / 200);
  const subida = noAr ? Math.max(-1, Math.min(1, q.vy / 11)) : 0;
  const OL = Math.max(1.5, u * 0.035);                          // espessura do contorno escuro
  const CONTORNO = "#07131d";

  // marcador no chão: anel que deixa o corredor fácil de achar no meio do trânsito
  const anel = 0.55 + 0.15 * Math.sin(e.tempo * 5);

  ctx.strokeStyle = `rgba(80,235,255,${anel.toFixed(3)})`;
  ctx.lineWidth = Math.max(1.5, u * 0.05);
  ctx.beginPath();
  ctx.ellipse(base.x, base.y, u * 0.62, u * 0.19, 0, 0, Math.PI * 2);
  ctx.stroke();

  ruaSombra(ctx, base.x, base.y, u * 0.55 * (1 - Math.min(0.6, qy / 3)));
  ruaDesenharPoeira(ctx, e, base, u);

  // auras das habilidades ativas (atrás do corredor)
  const centroY = base.y - qy * u - h * 0.5;

  ruaBrilho(base.x, centroY, u * 0.95, "90,230,255");

  if (e.efeitos.dobro > 0) ruaBrilho(base.x, centroY, u * 1.5, "255,200,60");
  if (e.efeitos.superpulo > 0) ruaBrilho(base.x, base.y - qy * u, u * (noAr ? 1.8 : 1.1), "60,255,140");
  if (e.efeitos.ima > 0) {
    ctx.strokeStyle = `rgba(255,70,110,${(0.35 + 0.25 * Math.sin(e.tempo * 8)).toFixed(3)})`;
    ctx.lineWidth = Math.max(1.5, u * 0.06);

    for (let k = 0; k < 3; k += 1) {
      const t = ((e.tempo * 1.4 + k / 3) % 1);

      ctx.beginPath();
      ctx.arc(base.x, centroY, u * (0.5 + t * 1.6), 0, Math.PI * 2);
      ctx.globalAlpha = 1 - t;
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
  }

  const bx = base.x;
  const by = base.y - qy * u - quique;
  const quadril = { x: bx, y: by - h * 0.5 };
  const ombroY = by - h * 0.82;

  Object.assign(P, { q, queda, qy, base, u, ph, s, c, noAr, h, lado, inclina, frente, subida, OL, CONTORNO, bx, by, quadril, ombroY });
}

// Abre as transformações do corpo: um pouco maior que a caixa de colisão, caído na batida, deslizando, tronco inclinado.
function ruaCorredorTransformar(ctx, e, P) {
  const { q, queda, base, h, lado, inclina, bx, by, quadril } = P;

  // o corredor é desenhado um pouco maior do que a caixa de colisão, para ser bem visível
  ctx.save();
  ctx.translate(base.x, base.y);
  ctx.scale(1.18, 1.18);
  ctx.translate(-base.x, -base.y);

  // caído: gira em volta do quadril até ficar deitado de lado
  if (queda) {
    const gy = by - h * 0.5;

    ctx.translate(bx, gy);
    ctx.rotate(queda.rot);
    ctx.translate(-bx, -gy);
  }

  // deslizando: o corpo encolhe e se joga para trás, quase deitado
  const desliza = q.desliza > 0 ? Math.min(1, q.desliza / 0.12, (RUA.tempoDeslize - q.desliza) / 0.08 + 0.2) : 0;

  ctx.save();

  if (desliza > 0) {
    ctx.translate(bx, base.y);
    ctx.scale(1, 1 - 0.45 * desliza);
    ctx.translate(-bx, -base.y);
  }

  // todo o tronco gira um pouco em volta do quadril
  ctx.save();
  ctx.translate(quadril.x, quadril.y);
  ctx.rotate(inclina);
  ctx.translate(-quadril.x, -quadril.y);
}
