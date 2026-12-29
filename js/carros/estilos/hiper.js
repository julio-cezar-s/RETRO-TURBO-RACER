/* js/carros/estilos/hiper.js
   ESTILOS DE CARRO: HIPER, formas curvas, metade de baixo em carbono, espinha central.
   Barra de luz de ponta a ponta e três escapes.
*/

// Carroceria toda curva (o contorno que as outras partes reaproveitam).
function carroHiperCarroceria(c, x, y, w, h, carro, P) {
  const p = carro.paleta;
  const l = p.lanterna;
  const X = (f) => x + w * f;
  const Y = (f) => y + h * f;

  // Carroceria toda curva
  const corpoPath = () => {
    c.beginPath();
    c.moveTo(X(0.30), Y(0.045));
    c.bezierCurveTo(X(0.40), Y(0.02), X(0.60), Y(0.02), X(0.70), Y(0.045));
    c.bezierCurveTo(X(0.84), Y(0.09), X(0.95), Y(0.22), X(0.985), Y(0.46));
    c.bezierCurveTo(X(1.0), Y(0.62), X(0.99), Y(0.78), X(0.93), Y(0.89));
    c.quadraticCurveTo(X(0.88), Y(0.95), X(0.80), Y(0.95));
    c.lineTo(X(0.20), Y(0.95));
    c.quadraticCurveTo(X(0.12), Y(0.95), X(0.07), Y(0.89));
    c.bezierCurveTo(X(0.01), Y(0.78), X(0.0), Y(0.62), X(0.015), Y(0.46));
    c.bezierCurveTo(X(0.05), Y(0.22), X(0.16), Y(0.09), X(0.30), Y(0.045));
    c.closePath();
  };

  c.fillStyle = degradeDoCorpo(c, x, y, w, p);
  corpoPath();
  c.fill();

  Object.assign(P, { p, l, X, Y, corpoPath });
}

// Metade de baixo em carbono escuro, com a trama do carbono.
function carroHiperCarbono(c, x, y, w, h, carro, P) {
  const { p, X, Y, corpoPath } = P;

  // Metade de baixo em carbono escuro (dois tons)
  c.save();
  corpoPath();
  c.clip();

  const carbono = c.createLinearGradient(0, Y(0.50), 0, Y(0.95));

  carbono.addColorStop(0, "#1b1e27");
  carbono.addColorStop(0.5, "#0d0f15");
  carbono.addColorStop(1, "#050609");
  c.fillStyle = carbono;

  c.beginPath();
  c.moveTo(X(-0.02), Y(0.54));
  c.quadraticCurveTo(X(0.5), Y(0.60), X(1.02), Y(0.54));
  c.lineTo(X(1.02), Y(1.0));
  c.lineTo(X(-0.02), Y(1.0));
  c.closePath();
  c.fill();

  // Trama do carbono
  c.strokeStyle = "rgba(255,255,255,0.045)";
  c.lineWidth = 1;

  for (let i = -8; i < 14; i++) {
    c.beginPath();
    c.moveTo(X(i * 0.08), Y(0.5));
    c.lineTo(X(i * 0.08 + 0.4), Y(1.0));
    c.stroke();
  }

  c.restore();

  c.strokeStyle = p.contorno;
  c.lineWidth = 1.8;
  corpoPath();
  c.stroke();
}

// Vidro pequeno e oval e os reflexos nos ombros.
function carroHiperVidro(c, x, y, w, h, carro, P) {
  const { p, X, Y } = P;

  // Vidro pequeno e oval
  c.fillStyle = degradeDoVidro(c, y, h, 0.09, 0.32);
  c.beginPath();
  c.moveTo(X(0.34), Y(0.10));
  c.quadraticCurveTo(X(0.5), Y(0.07), X(0.66), Y(0.10));
  c.lineTo(X(0.75), Y(0.29));
  c.quadraticCurveTo(X(0.5), Y(0.33), X(0.25), Y(0.29));
  c.closePath();
  c.fill();

  c.strokeStyle = p.vidroBorda;
  c.lineWidth = 1.4;
  c.stroke();

  c.fillStyle = "rgba(105, 178, 218, 0.3)";
  c.beginPath();
  c.moveTo(X(0.35), Y(0.13));
  c.lineTo(X(0.45), Y(0.115));
  c.lineTo(X(0.40), Y(0.25));
  c.lineTo(X(0.31), Y(0.255));
  c.closePath();
  c.fill();

  // Reflexos nos ombros
  c.strokeStyle = p.reflexoFinal;
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(X(0.08), Y(0.42));
  c.quadraticCurveTo(X(0.13), Y(0.22), X(0.28), Y(0.12));
  c.moveTo(X(0.92), Y(0.42));
  c.quadraticCurveTo(X(0.87), Y(0.22), X(0.72), Y(0.12));
  c.stroke();
}

// Espinha central (nervura na cor do carro, do teto ao rabo) e a barra de luz contínua.
function carroHiperEspinha(c, x, y, w, h, carro, P) {
  const { p, l, X, Y } = P;

  // Espinha central: a nervura na cor do carro, do teto ao rabo
  const espinha = c.createLinearGradient(X(0.46), 0, X(0.54), 0);

  espinha.addColorStop(0, p.corpo[2]);
  espinha.addColorStop(0.5, p.corpo[4]);
  espinha.addColorStop(1, p.corpo[2]);
  c.fillStyle = espinha;

  c.beginPath();
  c.moveTo(X(0.475), Y(0.30));
  c.lineTo(X(0.525), Y(0.30));
  c.lineTo(X(0.54), Y(0.93));
  c.lineTo(X(0.46), Y(0.93));
  c.closePath();
  c.fill();

  desenharListraDoCarro(c, x, Y(0.30), w, h * 0.2, carro.listra);

  // Barra de luz contínua, de ponta a ponta
  c.fillStyle = l.caixa;
  c.beginPath();
  c.roundRect(X(0.05), Y(0.545), w * 0.90, h * 0.05, h * 0.025);
  c.fill();

  const barra = c.createLinearGradient(0, Y(0.55), 0, Y(0.59));

  barra.addColorStop(0, l.grad[0]);
  barra.addColorStop(0.4, l.grad[1]);
  barra.addColorStop(1, l.grad[2]);
  c.fillStyle = barra;
  c.beginPath();
  c.roundRect(X(0.065), Y(0.552), w * 0.87, h * 0.036, h * 0.018);
  c.fill();

  c.fillStyle = l.led;
  c.fillRect(X(0.10), Y(0.563), w * 0.80, h * 0.007);

  Object.assign(P, { espinha, barra });
}

// A espinha cruza a barra, placa em cima dela e escapes (um oval grande e dois menores).
function carroHiperTraseira(c, x, y, w, h, carro, P) {
  const { X, Y, espinha, barra } = P;

  // A espinha cruza a barra
  c.fillStyle = espinha;
  c.fillRect(X(0.47), Y(0.54), w * 0.06, h * 0.06);

  // Placa em cima da espinha
  desenharPlacaDoEstilo(c, x, y, w, h, 0.42, 0.635, 0.16, 0.075);

  // Escapes: um oval grande no centro e dois menores
  const ge = c.createLinearGradient(0, Y(0.80), 0, Y(0.92));

  ge.addColorStop(0, "#cfd6de");
  ge.addColorStop(0.4, "#444d5a");
  ge.addColorStop(1, "#07090d");
  c.fillStyle = ge;
  c.beginPath();
  c.roundRect(X(0.30), Y(0.80), w * 0.40, h * 0.105, h * 0.04);
  c.fill();

  c.fillStyle = "#04060a";
  c.beginPath();
  c.roundRect(X(0.32), Y(0.815), w * 0.36, h * 0.075, h * 0.03);
  c.fill();

  [0.375, 0.458, 0.542, 0.625].forEach((fx) => desenharEscapeRedondo(c, X(fx), Y(0.8525), w * 0.028));
}

// Desenha o carro de estilo hiper-esportivo (Fantasma) dentro da caixa x, y, w, h
function desenharCarroHiper(c, x, y, w, h, carro) {
  const P = {};  // variáveis compartilhadas entre as partes do desenho

  carroHiperCarroceria(c, x, y, w, h, carro, P);
  carroHiperCarbono(c, x, y, w, h, carro, P);
  carroHiperVidro(c, x, y, w, h, carro, P);
  carroHiperEspinha(c, x, y, w, h, carro, P);
  carroHiperTraseira(c, x, y, w, h, carro, P);
}
