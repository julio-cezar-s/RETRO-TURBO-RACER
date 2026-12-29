/* js/carros/estilos/cunha.js
   ESTILOS DE CARRO: CUNHA, supercarro baixo, de arestas vivas.
   Tampa do motor com venezianas, painel traseiro com saídas hexagonais e lanternas em Y.
*/

// Silhueta em cunha: o corpo todo em um polígono.
function carroCunhaCorpo(c, x, y, w, h, carro, P) {
  const p = carro.paleta;
  const l = p.lanterna;
  const X = (f) => x + w * f;
  const Y = (f) => y + h * f;

  c.fillStyle = degradeDoCorpo(c, x, y, w, p);
  marcarPontos(c, x, y, w, h, [
    [0.33, 0.07], [0.67, 0.07], [0.79, 0.17], [0.97, 0.34], [0.995, 0.60],
    [0.96, 0.80], [0.88, 0.93], [0.12, 0.93], [0.04, 0.80], [0.005, 0.60], [0.03, 0.34], [0.21, 0.17],
  ]);
  c.fill();

  c.strokeStyle = p.contorno;
  c.lineWidth = 1.8;
  c.stroke();

  Object.assign(P, { p, l, X, Y });
}

// Arestas (vinco do teto aos cantos), entradas de ar nos ombros e janelinha traseira.
function carroCunhaArestas(c, x, y, w, h, carro, P) {
  const { p, X, Y } = P;

  // Arestas: o "vinco" que vai do teto aos cantos
  c.strokeStyle = p.reflexoFinal;
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(X(0.33), Y(0.075));
  c.lineTo(X(0.12), Y(0.30));
  c.lineTo(X(0.05), Y(0.62));
  c.moveTo(X(0.67), Y(0.075));
  c.lineTo(X(0.88), Y(0.30));
  c.lineTo(X(0.95), Y(0.62));
  c.stroke();

  // Entradas de ar laterais (triângulos pretos nos ombros)
  c.fillStyle = "#06080c";
  marcarPontos(c, x, y, w, h, [[0.075, 0.33], [0.215, 0.24], [0.20, 0.52], [0.085, 0.56]]);
  c.fill();
  marcarPontos(c, x, y, w, h, [[0.925, 0.33], [0.785, 0.24], [0.80, 0.52], [0.915, 0.56]]);
  c.fill();

  // Janelinha traseira
  c.fillStyle = degradeDoVidro(c, y, h, 0.09, 0.2);
  marcarPontos(c, x, y, w, h, [[0.36, 0.095], [0.64, 0.095], [0.70, 0.17], [0.30, 0.17]]);
  c.fill();

  c.strokeStyle = p.vidroBorda;
  c.lineWidth = 1.2;
  c.stroke();
}

// Tampa do motor com venezianas e nervura central com a listra.
function carroCunhaTampa(c, x, y, w, h, carro, P) {
  const { p, X, Y } = P;

  // Tampa do motor com venezianas
  c.fillStyle = "#07090d";
  marcarPontos(c, x, y, w, h, [[0.29, 0.20], [0.71, 0.20], [0.80, 0.52], [0.20, 0.52]]);
  c.fill();

  c.strokeStyle = p.corpo[2];
  c.lineWidth = Math.max(1.1, h * 0.012);

  for (let i = 0; i < 6; i++) {
    const fy = 0.235 + i * 0.05;
    const meia = 0.17 + (fy - 0.2) * 0.30;

    c.beginPath();
    c.moveTo(X(0.5 - meia), Y(fy));
    c.lineTo(X(0.5 + meia), Y(fy));
    c.stroke();
  }

  // Nervura central na cor do carro, com a listra por cima
  c.fillStyle = p.corpo[3];
  marcarPontos(c, x, y, w, h, [[0.485, 0.20], [0.515, 0.20], [0.525, 0.52], [0.475, 0.52]]);
  c.fill();

  desenharListraDoCarro(c, x, Y(0.07), w, h * 0.10, carro.listra);
  desenharListraDoCarro(c, x, Y(0.20), w, h * 0.32, carro.listra);
}

// Painel traseiro preto com saídas hexagonais, placa e lanternas angulares em "Y".
function carroCunhaTraseira(c, x, y, w, h, carro, P) {
  const { l, Y } = P;

  // Painel traseiro preto com saídas de ar hexagonais
  c.fillStyle = "#07090d";
  marcarPontos(c, x, y, w, h, [[0.06, 0.58], [0.94, 0.58], [0.96, 0.78], [0.04, 0.78]]);
  c.fill();

  c.fillStyle = "#1d2230";
  [0.43, 0.57].forEach((fx) => {
    marcarPontos(c, x, y, w, h, [[fx - 0.04, 0.70], [fx - 0.02, 0.665], [fx + 0.02, 0.665], [fx + 0.04, 0.70], [fx + 0.02, 0.735], [fx - 0.02, 0.735]]);
    c.fill();
  });

  // Lanternas angulares em "Y"
  const gl = c.createLinearGradient(0, Y(0.57), 0, Y(0.72));

  gl.addColorStop(0, l.grad[0]);
  gl.addColorStop(0.3, l.grad[1]);
  gl.addColorStop(1, l.grad[2]);
  c.fillStyle = gl;

  [1, -1].forEach((lado) => {
    const P = (fx, fy) => [lado === 1 ? fx : 1 - fx, fy];

    marcarPontos(c, x, y, w, h, [P(0.08, 0.60), P(0.40, 0.585), P(0.40, 0.625), P(0.12, 0.645)]);
    c.fill();

    marcarPontos(c, x, y, w, h, [P(0.22, 0.625), P(0.30, 0.625), P(0.36, 0.735), P(0.30, 0.735)]);
    c.fill();

    c.fillStyle = l.led;
    marcarPontos(c, x, y, w, h, [P(0.11, 0.607), P(0.38, 0.595), P(0.38, 0.605), P(0.115, 0.618)]);
    c.fill();
    c.fillStyle = gl;
  });
}

// Difusor em degraus com aletas e os dois escapes centrais.
function carroCunhaDifusor(c, x, y, w, h, carro, P) {
  const { X, Y } = P;

  // Difusor em degraus com aletas
  c.fillStyle = "#030509";
  marcarPontos(c, x, y, w, h, [[0.10, 0.80], [0.90, 0.80], [0.80, 0.985], [0.20, 0.985]]);
  c.fill();

  c.fillStyle = "#4b5260";
  [0.28, 0.38, 0.62, 0.72].forEach((fx) => {
    marcarPontos(c, x, y, w, h, [[fx - 0.008, 0.83], [fx + 0.008, 0.83], [fx + 0.012, 0.975], [fx - 0.012, 0.975]]);
    c.fill();
  });

  // Dois escapes centrais, um sobre o outro lado a lado
  desenharEscapeRedondo(c, X(0.435), Y(0.865), w * 0.04);
  desenharEscapeRedondo(c, X(0.565), Y(0.865), w * 0.04);

  desenharPlacaDoEstilo(c, x, y, w, h, 0.43, 0.745, 0.14, 0.06);
}

// Desenha o carro de estilo cunha (Solar) dentro da caixa x, y, w, h
function desenharCarroEmCunha(c, x, y, w, h, carro) {
  const P = {};  // variáveis compartilhadas entre as partes do desenho

  carroCunhaCorpo(c, x, y, w, h, carro, P);
  carroCunhaArestas(c, x, y, w, h, carro, P);
  carroCunhaTampa(c, x, y, w, h, carro, P);
  carroCunhaTraseira(c, x, y, w, h, carro, P);
  carroCunhaDifusor(c, x, y, w, h, carro, P);
}
