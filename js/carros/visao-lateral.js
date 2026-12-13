/* js/carros/visao-lateral.js
   O carro MOSTRA O LADO ao fazer a curva (4.14.0): ao esterçar (ou quando a curva da pista o empurra),
   ele gira um pouco, como se virasse a frente para dentro da curva. Visto de trás, isso mostra a
   lateral do lado para onde ele vira (curva à direita → lateral direita) e estreita a traseira.
   É só visual: a hitbox, a física e a velocidade não dependem disso.
*/

const VISAO_LATERAL = {
  maxima: 0.45,        // giro máximo (rad ≈ 26°)
  porVolante: 0.42,    // quanto o volante (-1 a 1) gira o carro
  porCurva: 14,        // quanto a curvatura da pista sob o carro o gira
  suavidade: 0.14,     // por quadro (60 fps): vai e volta sem tranco
  profundidade: 0.62,  // comprimento do carro em larguras (quanto de lateral aparece)
};

// Chamada uma vez por quadro (game/loop.js)
function atualizarVisaoLateral(dt) {
  // Na derrapagem do óleo quem gira o carro é a guinada
  const alvo = player.derrapagem > 0 ? 0 : Math.max(
    -VISAO_LATERAL.maxima,
    Math.min(VISAO_LATERAL.maxima, player.steer * VISAO_LATERAL.porVolante + curvaturaSobOJogador() * VISAO_LATERAL.porCurva),
  );

  player.visaoLateral += (alvo - player.visaoLateral) * Math.min(1, VISAO_LATERAL.suavidade * dt);

  if (Math.abs(player.visaoLateral) < 0.002 && alvo === 0) player.visaoLateral = 0;
}

// Lateral do carro (um paralelogramo em perspectiva, mais baixo e estreito na ponta de trás para a frente),
// desenhada ANTES da traseira, que a cobre na aresta de encontro. lado: +1 direita, -1 esquerda.
function desenharLateralDoCarro(c, x, y, w, h, carro, giro) {
  const lado = Math.sign(giro);
  const seno = Math.sin(Math.abs(giro));
  const largura = w * VISAO_LATERAL.profundidade * seno;

  if (largura < 0.6) return;

  const p = carro.paleta;
  const borda = lado > 0 ? x + w * 0.97 : x + w * 0.03;       // aresta da traseira onde a lateral começa
  const ponta = borda + lado * largura;                         // aresta distante (frente do carro)
  const encolhe = Math.min(0.3, seno * 0.75);                   // a frente é mais longe: menor e mais alta

  const topoPerto = y + h * 0.3;
  const baixoPerto = y + h * 0.9;
  const topoLonge = topoPerto + (baixoPerto - topoPerto) * encolhe * 0.9;
  const baixoLonge = baixoPerto - (baixoPerto - topoPerto) * encolhe * 0.7;

  c.save();

  // Lateral da carroceria: escura perto do chão e clara no ombro (mesma "escada" de cores da pintura)
  const g = c.createLinearGradient(0, topoPerto, 0, baixoPerto);
  g.addColorStop(0, p.lateral[2]);
  g.addColorStop(0.5, p.lateral[1]);
  g.addColorStop(1, p.lateral[0]);

  c.fillStyle = g;
  c.strokeStyle = p.contorno || p.lateral[0];
  c.lineWidth = Math.max(1, w * 0.012);
  c.beginPath();
  c.moveTo(borda, topoPerto);
  c.lineTo(ponta, topoLonge);
  c.lineTo(ponta, baixoLonge);
  c.lineTo(borda, baixoPerto);
  c.closePath();
  c.fill();
  c.stroke();

  // Janela lateral (faixa escura) e linha de ombro (brilho)
  c.fillStyle = p.vidroBorda;
  c.beginPath();
  c.moveTo(borda + lado * largura * 0.08, topoPerto + (baixoPerto - topoPerto) * 0.1);
  c.lineTo(borda + lado * largura * 0.86, topoLonge + (baixoLonge - topoLonge) * 0.1);
  c.lineTo(borda + lado * largura * 0.86, topoLonge + (baixoLonge - topoLonge) * 0.34);
  c.lineTo(borda + lado * largura * 0.08, topoPerto + (baixoPerto - topoPerto) * 0.36);
  c.closePath();
  c.fill();

  c.strokeStyle = p.reflexoTampa;
  c.lineWidth = Math.max(1, w * 0.014);
  c.beginPath();
  c.moveTo(borda + lado * largura * 0.04, topoPerto + (baixoPerto - topoPerto) * 0.5);
  c.lineTo(borda + lado * largura * 0.92, topoLonge + (baixoLonge - topoLonge) * 0.5);
  c.stroke();

  // Roda: duas elipses (pneu e aro) na parte de baixo da lateral, achatadas pelo ângulo
  const rx = largura * 0.2;
  const ry = (baixoPerto - topoPerto) * 0.3;
  const rodaX = borda + lado * largura * 0.52;
  const rodaY = baixoPerto - (baixoPerto - baixoLonge) * 0.52 - ry * 0.25;

  c.fillStyle = "#14161c";
  c.beginPath();
  c.ellipse(rodaX, rodaY, Math.max(1, rx), ry, 0, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = carro.rodas || "#9aa4b2";
  c.beginPath();
  c.ellipse(rodaX, rodaY, Math.max(0.6, rx * 0.5), ry * 0.55, 0, 0, Math.PI * 2);
  c.fill();

  c.restore();
}
