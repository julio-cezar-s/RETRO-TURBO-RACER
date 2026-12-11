// =====================================================
// RETRO TURBO RACER
// Estilos de carroceria dos carros do jogador (4.6.0)
// =====================================================
//
// Cada carro tem um "estilo" (carros/catalogo.js) com uma carroceria PRÓPRIA, vista de trás:
//
//   esportivo  Rubro      o desenho original (player-carroceria.js e player-detalhes.js, intocados)
//   classico   Cobalto    coupé clássico: quadris arredondados, cabine alta, parachoque cromado, lanternas redondas
//   cunha      Solar      supercarro em cunha: baixo, de arestas vivas, tampa do motor com venezianas, lanternas em Y
//   muscular   Viper      muscle car: ombros largos, vidro traseiro reto, painel preto com 4 lanternas, escapes grossos
//   hiper      Fantasma   hiper-esportivo: formas curvas, metade de baixo em carbono, espinha central e barra de luz
//   furtivo    Noturno    furtivo facetado: painéis angulares, lanterna em fenda e escape central
//
// São formas ORIGINAIS (nenhuma marca, logotipo ou modelo real é copiado). Todos cabem na mesma caixa
// do carro (x, y, w, h), então a hitbox (84% da largura) e a física NÃO mudam com o estilo.
// A paleta (carro.paleta) continua mandando nas cores: a pintura da oficina vale para todos os estilos.
//
// Cada estilo desenha o carro SEM as rodas/sombra (drawPlayerBase, que é comum) e informa onde ficam
// as lanternas (para o brilho) e os escapes (para as chamas do turbo), em frações da caixa.

// -----------------------------------------------------
// FERRAMENTAS COMUNS
// -----------------------------------------------------

function marcarPontos(c, x, y, w, h, pontos) {
  c.beginPath();

  pontos.forEach(([fx, fy], i) => {
    if (i === 0) c.moveTo(x + w * fx, y + h * fy);
    else c.lineTo(x + w * fx, y + h * fy);
  });

  c.closePath();
}

// Degradê horizontal do corpo: escuro nas bordas e claro no centro (o mesmo do Rubro)
function degradeDoCorpo(c, x, y, w, p) {
  const g = c.createLinearGradient(x, y, x + w, y);

  g.addColorStop(0, p.corpo[0]);
  g.addColorStop(0.10, p.corpo[1]);
  g.addColorStop(0.24, p.corpo[2]);
  g.addColorStop(0.42, p.corpo[3]);
  g.addColorStop(0.50, p.corpo[4]);
  g.addColorStop(0.58, p.corpo[3]);
  g.addColorStop(0.76, p.corpo[2]);
  g.addColorStop(0.90, p.corpo[1]);
  g.addColorStop(1, p.corpo[0]);

  return g;
}

function degradeDoVidro(c, y, h, de, ate) {
  const g = c.createLinearGradient(0, y + h * de, 0, y + h * ate);

  g.addColorStop(0, "#263f55");
  g.addColorStop(0.3, "#0d2639");
  g.addColorStop(1, "#02080f");

  return g;
}

function degradeDeCromo(c, x, y0, y1) {
  const g = c.createLinearGradient(x, y0, x, y1);

  g.addColorStop(0, "#f7fafd");
  g.addColorStop(0.35, "#9ea8b6");
  g.addColorStop(0.6, "#4b5361");
  g.addColorStop(1, "#c9d1db");

  return g;
}

function desenharPlacaDoEstilo(c, x, y, w, h, fx, fy, fw, fh) {
  c.fillStyle = "#11151d";
  c.beginPath();
  c.roundRect(x + w * fx, y + h * fy, w * fw, h * fh, 2);
  c.fill();

  c.fillStyle = "#aeb8c5";
  c.fillRect(x + w * (fx + fw * 0.2), y + h * (fy + fh * 0.5), w * fw * 0.6, h * 0.012);
}

function desenharEscapeRedondo(c, cx, cy, raio) {
  const g = c.createRadialGradient(cx - raio * 0.3, cy - raio * 0.3, 0, cx, cy, raio);

  g.addColorStop(0, "#dfe5ec");
  g.addColorStop(0.55, "#4a5361");
  g.addColorStop(1, "#0b0e14");

  c.fillStyle = g;
  c.beginPath();
  c.arc(cx, cy, raio, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = "#05070b";
  c.beginPath();
  c.arc(cx, cy, raio * 0.66, 0, Math.PI * 2);
  c.fill();

  c.strokeStyle = "#d3dae2";
  c.lineWidth = 0.8;
  c.beginPath();
  c.arc(cx, cy, raio, 0, Math.PI * 2);
  c.stroke();
}

function desenharLuzRedonda(c, cx, cy, raio, l) {
  c.fillStyle = l.caixa;
  c.beginPath();
  c.arc(cx, cy, raio * 1.22, 0, Math.PI * 2);
  c.fill();

  const g = c.createRadialGradient(cx - raio * 0.3, cy - raio * 0.3, 0, cx, cy, raio);

  g.addColorStop(0, l.grad[0]);
  g.addColorStop(0.45, l.grad[1]);
  g.addColorStop(1, l.grad[2]);
  c.fillStyle = g;
  c.beginPath();
  c.arc(cx, cy, raio, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = l.led;
  c.beginPath();
  c.arc(cx - raio * 0.25, cy - raio * 0.3, raio * 0.22, 0, Math.PI * 2);
  c.fill();
}

// -----------------------------------------------------
// CLÁSSICO — coupé dos anos 60/70
// -----------------------------------------------------

function desenharCarroClassico(c, x, y, w, h, carro) {
  const p = carro.paleta;
  const l = p.lanterna;
  const X = (f) => x + w * f;
  const Y = (f) => y + h * f;
  const corpo = degradeDoCorpo(c, x, y, w, p);

  // Quadris largos e arredondados (as rodas aparecem por baixo)
  c.fillStyle = corpo;
  c.beginPath();
  c.moveTo(X(0.20), Y(0.40));
  c.bezierCurveTo(X(0.08), Y(0.42), X(0.02), Y(0.52), X(0.02), Y(0.64));
  c.lineTo(X(0.03), Y(0.74));
  c.quadraticCurveTo(X(0.04), Y(0.79), X(0.11), Y(0.79));
  c.lineTo(X(0.89), Y(0.79));
  c.quadraticCurveTo(X(0.96), Y(0.79), X(0.97), Y(0.74));
  c.lineTo(X(0.98), Y(0.64));
  c.bezierCurveTo(X(0.98), Y(0.52), X(0.92), Y(0.42), X(0.80), Y(0.40));
  c.closePath();
  c.fill();

  c.strokeStyle = p.contorno;
  c.lineWidth = 1.8;
  c.stroke();

  // Cabine alta e arredondada
  c.fillStyle = corpo;
  c.beginPath();
  c.moveTo(X(0.21), Y(0.46));
  c.bezierCurveTo(X(0.21), Y(0.17), X(0.29), Y(0.035), X(0.5), Y(0.035));
  c.bezierCurveTo(X(0.71), Y(0.035), X(0.79), Y(0.17), X(0.79), Y(0.46));
  c.closePath();
  c.fill();

  c.beginPath();
  c.moveTo(X(0.21), Y(0.44));
  c.bezierCurveTo(X(0.21), Y(0.17), X(0.29), Y(0.035), X(0.5), Y(0.035));
  c.bezierCurveTo(X(0.71), Y(0.035), X(0.79), Y(0.17), X(0.79), Y(0.44));
  c.stroke();

  // Faixa de corrida no teto
  desenharListraDoCarro(c, x, Y(0.04), w, h * 0.06, carro.listra);

  // Vidro traseiro grande e curvo, com moldura cromada
  c.fillStyle = degradeDoVidro(c, y, h, 0.09, 0.42);
  c.beginPath();
  c.moveTo(X(0.265), Y(0.41));
  c.bezierCurveTo(X(0.265), Y(0.19), X(0.33), Y(0.095), X(0.5), Y(0.095));
  c.bezierCurveTo(X(0.67), Y(0.095), X(0.735), Y(0.19), X(0.735), Y(0.41));
  c.quadraticCurveTo(X(0.5), Y(0.44), X(0.265), Y(0.41));
  c.closePath();
  c.fill();

  c.strokeStyle = "#cfd6df";
  c.lineWidth = 1.6;
  c.stroke();

  c.fillStyle = "rgba(105, 178, 218, 0.3)";
  c.beginPath();
  c.moveTo(X(0.31), Y(0.2));
  c.quadraticCurveTo(X(0.36), Y(0.13), X(0.45), Y(0.12));
  c.lineTo(X(0.38), Y(0.33));
  c.lineTo(X(0.30), Y(0.34));
  c.closePath();
  c.fill();

  // Reflexo no alto dos quadris e tampa do porta-malas
  c.strokeStyle = p.reflexoFinal;
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(X(0.06), Y(0.60));
  c.quadraticCurveTo(X(0.07), Y(0.47), X(0.17), Y(0.43));
  c.moveTo(X(0.94), Y(0.60));
  c.quadraticCurveTo(X(0.93), Y(0.47), X(0.83), Y(0.43));
  c.stroke();

  c.fillStyle = p.reflexoTampa;
  c.fillRect(X(0.24), Y(0.465), w * 0.52, h * 0.014);

  desenharListraDoCarro(c, x, Y(0.48), w, h * 0.10, carro.listra);

  c.fillStyle = degradeDeCromo(c, X(0.5), Y(0.50), Y(0.54));
  c.beginPath();
  c.roundRect(X(0.45), Y(0.50), w * 0.10, h * 0.022, 2);
  c.fill();

  // Fundo escuro sob os quadris
  c.fillStyle = "#07090e";
  c.beginPath();
  c.moveTo(X(0.12), Y(0.79));
  c.lineTo(X(0.88), Y(0.79));
  c.lineTo(X(0.84), Y(0.88));
  c.lineTo(X(0.16), Y(0.88));
  c.closePath();
  c.fill();

  // Escapes cromados redondos
  desenharEscapeRedondo(c, X(0.30), Y(0.865), w * 0.036);
  desenharEscapeRedondo(c, X(0.70), Y(0.865), w * 0.036);

  // Para-choque cromado com para-choquinhos verticais
  c.fillStyle = degradeDeCromo(c, X(0.5), Y(0.715), Y(0.785));
  c.beginPath();
  c.roundRect(X(0.04), Y(0.715), w * 0.92, h * 0.065, h * 0.03);
  c.fill();

  c.strokeStyle = "#3a414d";
  c.lineWidth = 1;
  c.stroke();

  [0.19, 0.81].forEach((fx) => {
    c.fillStyle = degradeDeCromo(c, X(fx), Y(0.69), Y(0.80));
    c.beginPath();
    c.roundRect(X(fx) - w * 0.016, Y(0.69), w * 0.032, h * 0.115, 3);
    c.fill();
    c.stroke();
  });

  // Placa
  desenharPlacaDoEstilo(c, x, y, w, h, 0.405, 0.605, 0.19, 0.088);

  // Lanternas redondas grandes, com aro cromado, e luz de ré pequena
  [0.14, 0.86].forEach((fx) => {
    const cx = X(fx);
    const cy = Y(0.605);

    desenharLuzRedonda(c, cx, cy, w * 0.058, l);

    c.strokeStyle = "#d9e0e8";
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(cx, cy, w * 0.072, 0, Math.PI * 2);
    c.stroke();
  });

  [0.265, 0.735].forEach((fx) => {
    c.fillStyle = "#e9eef5";
    c.beginPath();
    c.arc(X(fx), Y(0.605), w * 0.02, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = "#8a94a3";
    c.lineWidth = 0.8;
    c.stroke();
  });
}

// -----------------------------------------------------
// CUNHA — supercarro baixo, de arestas vivas
// -----------------------------------------------------

function desenharCarroEmCunha(c, x, y, w, h, carro) {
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

// -----------------------------------------------------
// MUSCULAR — muscle car largo e quadrado
// -----------------------------------------------------

function desenharCarroMuscular(c, x, y, w, h, carro) {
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

// -----------------------------------------------------
// HIPER — formas curvas, metade de baixo em carbono, espinha central
// -----------------------------------------------------

function desenharCarroHiper(c, x, y, w, h, carro) {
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

// -----------------------------------------------------
// FURTIVO — painéis angulares e lanterna em fenda
// -----------------------------------------------------

function desenharCarroFurtivo(c, x, y, w, h, carro) {
  const p = carro.paleta;
  const l = p.lanterna;
  const X = (f) => x + w * f;
  const Y = (f) => y + h * f;

  const contorno = [
    [0.29, 0.09], [0.71, 0.09], [0.87, 0.22], [0.995, 0.48], [0.975, 0.80],
    [0.90, 0.94], [0.10, 0.94], [0.025, 0.80], [0.005, 0.48], [0.13, 0.22],
  ];

  c.fillStyle = degradeDoCorpo(c, x, y, w, p);
  marcarPontos(c, x, y, w, h, contorno);
  c.fill();

  // Painéis: cada faceta com um tom diferente, como uma peça dobrada
  const facetas = [
    { cor: p.corpo[3], pts: [[0.29, 0.09], [0.71, 0.09], [0.60, 0.20], [0.40, 0.20]] },
    { cor: p.corpo[1], pts: [[0.29, 0.09], [0.40, 0.20], [0.17, 0.34], [0.13, 0.22]] },
    { cor: p.corpo[1], pts: [[0.71, 0.09], [0.87, 0.22], [0.83, 0.34], [0.60, 0.20]] },
    { cor: p.corpo[2], pts: [[0.13, 0.22], [0.17, 0.34], [0.03, 0.55], [0.005, 0.48]] },
    { cor: p.corpo[2], pts: [[0.87, 0.22], [0.995, 0.48], [0.97, 0.55], [0.83, 0.34]] },
    { cor: p.corpo[2], pts: [[0.40, 0.20], [0.60, 0.20], [0.83, 0.34], [0.17, 0.34]] },
  ];

  facetas.forEach((f) => {
    c.fillStyle = f.cor;
    marcarPontos(c, x, y, w, h, f.pts);
    c.fill();
  });

  c.strokeStyle = p.reflexoFinal;
  c.lineWidth = 1.2;

  facetas.forEach((f) => {
    marcarPontos(c, x, y, w, h, f.pts);
    c.stroke();
  });

  c.strokeStyle = p.contorno;
  c.lineWidth = 1.8;
  marcarPontos(c, x, y, w, h, contorno);
  c.stroke();

  // Vidro: um hexágono achatado
  c.fillStyle = degradeDoVidro(c, y, h, 0.19, 0.33);
  marcarPontos(c, x, y, w, h, [[0.36, 0.21], [0.64, 0.21], [0.76, 0.31], [0.24, 0.31]]);
  c.fill();

  c.strokeStyle = p.vidroBorda;
  c.lineWidth = 1.3;
  c.stroke();

  // Listra central em duas partes (teto e traseira)
  desenharListraDoCarro(c, x, Y(0.09), w, h * 0.11, carro.listra);
  desenharListraDoCarro(c, x, Y(0.34), w, h * 0.20, carro.listra);

  // Painel traseiro escuro
  c.fillStyle = "#07090d";
  marcarPontos(c, x, y, w, h, [[0.17, 0.54], [0.83, 0.54], [0.975, 0.80], [0.90, 0.94], [0.10, 0.94], [0.025, 0.80]]);
  c.fill();

  c.strokeStyle = p.corpo[2];
  c.lineWidth = 1.2;
  marcarPontos(c, x, y, w, h, [[0.17, 0.54], [0.83, 0.54], [0.975, 0.80], [0.90, 0.94], [0.10, 0.94], [0.025, 0.80]]);
  c.stroke();

  // Lanterna em fenda: uma linha fina de ponta a ponta, com um corte no meio
  const fenda = c.createLinearGradient(0, Y(0.575), 0, Y(0.625));

  fenda.addColorStop(0, l.grad[0]);
  fenda.addColorStop(0.4, l.grad[1]);
  fenda.addColorStop(1, l.grad[2]);
  c.fillStyle = fenda;

  marcarPontos(c, x, y, w, h, [[0.12, 0.60], [0.46, 0.575], [0.46, 0.612], [0.14, 0.632]]);
  c.fill();
  marcarPontos(c, x, y, w, h, [[0.88, 0.60], [0.54, 0.575], [0.54, 0.612], [0.86, 0.632]]);
  c.fill();

  c.fillStyle = l.led;
  marcarPontos(c, x, y, w, h, [[0.16, 0.603], [0.44, 0.583], [0.44, 0.592], [0.17, 0.612]]);
  c.fill();
  marcarPontos(c, x, y, w, h, [[0.84, 0.603], [0.56, 0.583], [0.56, 0.592], [0.83, 0.612]]);
  c.fill();

  // Difusor em ponta e um escape hexagonal no centro
  c.fillStyle = "#030509";
  marcarPontos(c, x, y, w, h, [[0.22, 0.80], [0.78, 0.80], [0.68, 0.985], [0.32, 0.985]]);
  c.fill();

  c.fillStyle = "#4b5260";
  marcarPontos(c, x, y, w, h, [[0.485, 0.82], [0.515, 0.82], [0.52, 0.975], [0.48, 0.975]]);
  c.fill();

  const ge = c.createLinearGradient(0, Y(0.83), 0, Y(0.90));

  ge.addColorStop(0, "#cfd6de");
  ge.addColorStop(0.5, "#454e5b");
  ge.addColorStop(1, "#07090d");
  c.fillStyle = ge;
  marcarPontos(c, x, y, w, h, [[0.43, 0.865], [0.46, 0.83], [0.54, 0.83], [0.57, 0.865], [0.54, 0.90], [0.46, 0.90]]);
  c.fill();

  c.fillStyle = "#04060a";
  marcarPontos(c, x, y, w, h, [[0.45, 0.865], [0.47, 0.842], [0.53, 0.842], [0.55, 0.865], [0.53, 0.888], [0.47, 0.888]]);
  c.fill();

  desenharPlacaDoEstilo(c, x, y, w, h, 0.42, 0.67, 0.16, 0.075);
}

// -----------------------------------------------------
// TABELA DE ESTILOS
// -----------------------------------------------------
//   luzes:   posições (fração da largura) onde as lanternas brilham, e luzY (fração da altura)
//   escapes: onde saem as chamas do turbo (fração da caixa)
// O estilo "esportivo" (Rubro) não está aqui: usa as funções originais de player-carroceria.js.

const ESTILOS_DE_CARRO = {
  classico: {
    desenhar: desenharCarroClassico,
    luzes: [0.14, 0.86], luzY: 0.605, brilho: 0.9,
    escapes: [[0.30, 0.90], [0.70, 0.90]],
  },
  cunha: {
    desenhar: desenharCarroEmCunha,
    luzes: [0.22, 0.78], luzY: 0.615, brilho: 1,
    escapes: [[0.435, 0.90], [0.565, 0.90]],
  },
  muscular: {
    desenhar: desenharCarroMuscular,
    luzes: [0.15, 0.275, 0.725, 0.85], luzY: 0.63, brilho: 0.72,
    escapes: [[0.235, 0.91], [0.765, 0.91]],
  },
  hiper: {
    desenhar: desenharCarroHiper,
    luzes: [0.2, 0.5, 0.8], luzY: 0.57, brilho: 0.8,
    escapes: [[0.39, 0.90], [0.61, 0.90]],
  },
  furtivo: {
    desenhar: desenharCarroFurtivo,
    luzes: [0.25, 0.75], luzY: 0.60, brilho: 1,
    escapes: [[0.47, 0.90], [0.53, 0.90]],
  },
};

// O estilo do carro, ou null para o desenho original (Rubro)
function estiloDoCarro(carro) {
  return (carro && ESTILOS_DE_CARRO[carro.estilo]) || null;
}
