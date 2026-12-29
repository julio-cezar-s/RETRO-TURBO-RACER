/* js/labirinto/quadros/base.js
   QUADROS NAS PAREDES: tamanhos, estado da animação (qAnim) e as ferramentas de pintura que os retratos e monstros usam
   (sorteio com semente, cor, mancha macia, degradê, pinceladas, fundo). Os quadros são pintados por código, em estilo
   de pintura a óleo, e entram no raycaster no lugar de um pedaço da parede (ver js/labirinto/motor.js).
*/

const LAB_QUADRO_W = 80;
const LAB_QUADRO_H = 100;
const LAB_QUADRO_X0 = 24;      // onde o quadro começa dentro da textura de parede de 128×128
const LAB_QUADRO_Y0 = 14;
const LAB_QUADROS_PESSOAS = 8;
const LAB_QUADROS_MONSTROS = 8;
const LAB_QUADROS_TOTAL = LAB_QUADROS_PESSOAS + LAB_QUADROS_MONSTROS;

// estado da animação do quadro que está sendo pintado: para onde olha, boca aberta (0 a 1) e tremor da cabeça
let qAnim = { olhar: 0, boca: 0, dx: 0, dy: 0, rot: 0 };

// Sorteio com semente (xorshift): o mesmo quadro sai sempre igual.
function qAleatorio(semente) {
  let s = (Math.imul(semente + 1, 2654435761) >>> 0) || 1;

  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;

    return s / 4294967296;
  };
}

const qRgb = (c, k = 1, a = 1) => `rgba(${Math.min(255, Math.round(c[0] * k))},${Math.min(255, Math.round(c[1] * k))},${Math.min(255, Math.round(c[2] * k))},${a})`;

// mancha macia (pincel sem borda): é o que dá volume ao rosto e às formas
function qSuave(g, x, y, rx, ry, cor, a, rot = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(rx, ry);

  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);

  gr.addColorStop(0, `rgba(${cor},${a})`);
  gr.addColorStop(0.55, `rgba(${cor},${a * 0.5})`);
  gr.addColorStop(1, `rgba(${cor},0)`);
  g.fillStyle = gr;
  g.beginPath();
  g.arc(0, 0, 1, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

// Atalho para criar um degradê linear com várias paradas de cor.
function qLinear(g, x0, y0, x1, y1, paradas) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);

  paradas.forEach(([p, c]) => gr.addColorStop(p, c));

  return gr;
}

// pinceladas finas dentro de uma caixa (cabelo, pelo, tecido)
function qFios(g, rnd, n, x0, y0, x1, y1, ang, abre, comp, tons, larg) {
  for (let i = 0; i < n; i++) {
    const x = x0 + rnd() * (x1 - x0);
    const y = y0 + rnd() * (y1 - y0);
    const a = ang + (rnd() - 0.5) * abre;
    const l = comp * (0.5 + rnd());

    g.strokeStyle = tons[Math.floor(rnd() * tons.length)];
    g.lineWidth = larg * (0.6 + rnd() * 0.8);
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a + 0.4) * l * 0.5, y + Math.sin(a + 0.4) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
}

// Preenche uma forma com a cor base e cobre de pinceladas (cabelo, pelo, roupa).
function qMassa(g, rnd, caminho, base, tons, ang, abre, n, comp, larg) {
  g.save();
  caminho();
  g.fillStyle = base;
  g.fill();
  g.clip();
  qFios(g, rnd, n, 0, 0, LAB_QUADRO_W, LAB_QUADRO_H, ang, abre, comp, tons, larg);
  g.restore();
}

// Fundo do quadro: degradê escuro, luz difusa e cortina. Depois dele o tremor balança só o retratado.
function qFundo(g, c1, c2, rnd) {
  g.fillStyle = qLinear(g, 0, 0, 0, LAB_QUADRO_H, [[0, qRgb(c1)], [1, qRgb(c2)]]);
  g.fillRect(0, 0, LAB_QUADRO_W, LAB_QUADRO_H);
  qSuave(g, 30, 30, 34, 40, `${c1[0] + 20},${c1[1] + 18},${c1[2] + 12}`, 0.35);

  // cortina ao fundo: faixas verticais muito suaves
  for (let i = 0; i < 10; i++) {
    g.fillStyle = `rgba(0,0,0,${0.05 + rnd() * 0.08})`;
    g.fillRect(rnd() * LAB_QUADRO_W, 0, 2 + rnd() * 5, LAB_QUADRO_H);
  }

  // daqui em diante tudo é o retratado: o tremor balança só ele (o fundo e a moldura ficam parados)
  if (qAnim.rot || qAnim.dx || qAnim.dy) {
    g.translate(40 + qAnim.dx, 84 + qAnim.dy);
    g.rotate(qAnim.rot);
    g.translate(-40, -84);
  }
}
