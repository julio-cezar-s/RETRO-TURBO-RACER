/* js/carros/estilos/muscular.js
   ESTILOS DE CARRO: MUSCULAR, muscle car largo e quadrado.
   Ombros largos, vidro traseiro reto, painel preto com quatro lanternas e escapes grossos.
*/

// Ombros largos e quadrados.
function carroMuscularOmbros(c, x, y, w, h, carro, P) {
  const p = carro.paleta;
  const l = p.lanterna;
  const X = (f) => x + w * f;
  const Y = (f) => y + h * f;
  const corpo = degradeDoCorpo(c, x, y, w, p);

  // Ombros largos e quadrados
  c.fillStyle = corpo;
  c.beginPath();
  c.moveTo(X(0.10), Y(0.40));
  c.lineTo(X(0.90), Y(0.40));
  c.quadraticCurveTo(X(0.99), Y(0.42), X(0.99), Y(0.54));
  c.lineTo(X(0.985), Y(0.80));
  c.quadraticCurveTo(X(0.98), Y(0.88), X(0.92), Y(0.89));
  c.lineTo(X(0.08), Y(0.89));
  c.quadraticCurveTo(X(0.02), Y(0.88), X(0.015), Y(0.80));
  c.lineTo(X(0.01), Y(0.54));
  c.quadraticCurveTo(X(0.01), Y(0.42), X(0.10), Y(0.40));
  c.closePath();
  c.fill();

  c.strokeStyle = p.contorno;
  c.lineWidth = 1.8;
  c.stroke();

  Object.assign(P, { p, l, X, Y, corpo });
}

// Cabine baixa de teto reto, listras dobradas e vidro traseiro largo.
function carroMuscularCabine(c, x, y, w, h, carro, P) {
  const { p, X, Y, corpo } = P;

  // Cabine baixa de teto reto
  c.fillStyle = corpo;
  marcarPontos(c, x, y, w, h, [[0.20, 0.42], [0.25, 0.115], [0.75, 0.115], [0.80, 0.42]]);
  c.fill();

  c.strokeStyle = p.contorno;
  c.beginPath();
  c.moveTo(X(0.20), Y(0.42));
  c.lineTo(X(0.25), Y(0.115));
  c.lineTo(X(0.75), Y(0.115));
  c.lineTo(X(0.80), Y(0.42));
  c.stroke();

  // Listras dobradas sobre teto e traseira
  desenharListraDoCarro(c, x, Y(0.12), w, h * 0.05, carro.listra);

  // Vidro traseiro largo e quase reto
  c.fillStyle = degradeDoVidro(c, y, h, 0.17, 0.42);
  marcarPontos(c, x, y, w, h, [[0.285, 0.185], [0.715, 0.185], [0.765, 0.395], [0.235, 0.395]]);
  c.fill();

  c.strokeStyle = p.vidroBorda;
  c.lineWidth = 1.5;
  c.stroke();

  c.fillStyle = "rgba(105, 178, 218, 0.3)";
  marcarPontos(c, x, y, w, h, [[0.31, 0.205], [0.43, 0.205], [0.37, 0.37], [0.27, 0.37]]);
  c.fill();
}

// Rabo de pato, tampa do porta-malas e painel preto com as quatro lanternas redondas.
function carroMuscularTraseira(c, x, y, w, h, carro, P) {
  const { p, l, X, Y } = P;

  // Rabo de pato e tampa do porta-malas
  c.fillStyle = "#12151c";
  marcarPontos(c, x, y, w, h, [[0.07, 0.395], [0.93, 0.395], [0.96, 0.44], [0.04, 0.44]]);
  c.fill();

  c.fillStyle = p.corpo[3];
  c.fillRect(X(0.10), Y(0.40), w * 0.80, h * 0.008);

  c.fillStyle = p.reflexoTampa;
  c.fillRect(X(0.10), Y(0.455), w * 0.80, h * 0.014);

  desenharListraDoCarro(c, x, Y(0.44), w, h * 0.11, carro.listra);

  // Painel preto com as quatro lanternas redondas
  c.fillStyle = "#08090d";
  c.beginPath();
  c.roundRect(X(0.05), Y(0.545), w * 0.90, h * 0.17, h * 0.02);
  c.fill();

  [0.15, 0.275, 0.725, 0.85].forEach((fx) => desenharLuzRedonda(c, X(fx), Y(0.63), w * 0.048, l));

  desenharPlacaDoEstilo(c, x, y, w, h, 0.405, 0.575, 0.19, 0.088);
}

// Para-choque grosso com entrada de ar central e escapes grossos nas pontas.
function carroMuscularParachoque(c, x, y, w, h, carro, P) {
  const { p, X, Y } = P;

  // Para-choque grosso com entrada de ar central
  const gb = c.createLinearGradient(0, Y(0.73), 0, Y(0.89));

  gb.addColorStop(0, p.fundoParachoque);
  gb.addColorStop(0.4, "#262a34");
  gb.addColorStop(1, "#06070b");
  c.fillStyle = gb;
  c.beginPath();
  c.roundRect(X(0.04), Y(0.73), w * 0.92, h * 0.15, h * 0.03);
  c.fill();

  c.fillStyle = "#030409";
  c.fillRect(X(0.36), Y(0.775), w * 0.28, h * 0.06);

  c.strokeStyle = "#4b5260";
  c.lineWidth = 1;

  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.moveTo(X(0.37), Y(0.79 + i * 0.012));
    c.lineTo(X(0.63), Y(0.79 + i * 0.012));
    c.stroke();
  }

  // Escapes grossos nas pontas
  desenharEscapeRedondo(c, X(0.235), Y(0.87), w * 0.05);
  desenharEscapeRedondo(c, X(0.765), Y(0.87), w * 0.05);
}

// Desenha o carro de estilo muscular (Viper) dentro da caixa x, y, w, h
function desenharCarroMuscular(c, x, y, w, h, carro) {
  const P = {};  // variáveis compartilhadas entre as partes do desenho

  carroMuscularOmbros(c, x, y, w, h, carro, P);
  carroMuscularCabine(c, x, y, w, h, carro, P);
  carroMuscularTraseira(c, x, y, w, h, carro, P);
  carroMuscularParachoque(c, x, y, w, h, carro, P);
}
