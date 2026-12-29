/* js/carros/estilos/classico.js
   ESTILOS DE CARRO: CLÁSSICO, coupé dos anos 60/70.
   Quadris arredondados, cabine alta, para-choque cromado e lanternas redondas.
*/

// Quadris largos e arredondados (as rodas aparecem por baixo).
function carroClassicoQuadris(c, x, y, w, h, carro, P) {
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

  Object.assign(P, { p, l, X, Y, corpo });
}

// Cabine alta e arredondada, com a faixa de corrida no teto.
function carroClassicoCabine(c, x, y, w, h, carro, P) {
  const { X, Y, corpo } = P;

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
}

// Vidro traseiro grande e curvo, com moldura cromada e reflexo.
function carroClassicoVidro(c, x, y, w, h, carro, P) {
  const { X, Y } = P;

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
}

// Reflexo no alto dos quadris, tampa do porta-malas e friso cromado.
function carroClassicoReflexos(c, x, y, w, h, carro, P) {
  const { p, X, Y } = P;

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
}

// Fundo escuro sob os quadris e os escapes cromados redondos.
function carroClassicoFundo(c, x, y, w, h, carro, P) {
  const { X, Y } = P;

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
}

// Para-choque cromado com para-choquinhos verticais.
function carroClassicoParachoque(c, x, y, w, h, carro, P) {
  const { X, Y } = P;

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
}

// Placa e lanternas redondas grandes, com aro cromado, e luz de ré pequena.
function carroClassicoLanternas(c, x, y, w, h, carro, P) {
  const { l, X, Y } = P;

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

// Desenha o carro de estilo clássico (Cobalto) dentro da caixa x, y, w, h
function desenharCarroClassico(c, x, y, w, h, carro) {
  const P = {};  // variáveis compartilhadas entre as partes do desenho

  carroClassicoQuadris(c, x, y, w, h, carro, P);
  carroClassicoCabine(c, x, y, w, h, carro, P);
  carroClassicoVidro(c, x, y, w, h, carro, P);
  carroClassicoReflexos(c, x, y, w, h, carro, P);
  carroClassicoFundo(c, x, y, w, h, carro, P);
  carroClassicoParachoque(c, x, y, w, h, carro, P);
  carroClassicoLanternas(c, x, y, w, h, carro, P);
}
