// =====================================================
// RETRO TURBO RACER
// Detalhes, rodas e acabamentos do jogador
// =====================================================

function drawPlayerBase(c, x, y, w, h, carro) {
  const p = carro.paleta;

  // -----------------------------------------------------
  // SOMBRA
  // -----------------------------------------------------

  const shadow = c.createRadialGradient(
    x + w * 0.5, y + h * 0.88, 2,
    x + w * 0.5, y + h * 0.88, w * 0.58
  );

  shadow.addColorStop(0, "rgba(0,0,0,0.65)");
  shadow.addColorStop(1, "rgba(0,0,0,0)");

  c.fillStyle = shadow;

  c.beginPath();
  c.ellipse(
    x + w * 0.5,
    y + h * 0.88,
    w * 0.58,
    h * 0.11,
    0, 0, Math.PI * 2
  );
  c.fill();

  // -----------------------------------------------------
  // RODAS TRASEIRAS
  // -----------------------------------------------------

  function drawWheel(wx) {
    const wheelGradient = c.createLinearGradient(
      wx, y + h * 0.48,
      wx + w * 0.16, y + h * 0.48
    );

    wheelGradient.addColorStop(0, "#030407");
    wheelGradient.addColorStop(0.45, "#252a32");
    wheelGradient.addColorStop(0.75, "#090b10");
    wheelGradient.addColorStop(1, "#020305");

    c.fillStyle = wheelGradient;

    c.beginPath();
    c.roundRect(
      wx, y + h * 0.47,
      w * 0.17, h * 0.40,
      w * 0.035
    );
    c.fill();

    c.strokeStyle = "#414751";
    c.lineWidth = 1;
    c.stroke();

    // Faixa colorida da oficina (4.5.0)
    if (carro.rodas && typeof desenharFaixaDaRoda === "function") desenharFaixaDaRoda(c, wx, y, w, h, carro.rodas);

    // Sulcos externos
    c.strokeStyle = "#080a0e";
    c.beginPath();

    c.moveTo(
      wx + w * 0.035,
      y + h * 0.52
    );

    c.lineTo(
      wx + w * 0.035,
      y + h * 0.82
    );

    c.moveTo(
      wx + w * 0.135,
      y + h * 0.52
    );

    c.lineTo(
      wx + w * 0.135,
      y + h * 0.82
    );

    c.stroke();
  }

  drawWheel(x + w * 0.015);
  drawWheel(x + w * 0.815);

  // -----------------------------------------------------
  // DIFUSOR E FUNDO DA CARROCERIA
  // -----------------------------------------------------

  const lowerGradient = c.createLinearGradient(
    x, y + h * 0.65,
    x, y + h
  );

  lowerGradient.addColorStop(0, p.fundoBase);
  lowerGradient.addColorStop(0.5, "#181a22");
  lowerGradient.addColorStop(1, "#050609");

  c.fillStyle = lowerGradient;

  c.beginPath();
  c.moveTo(x + w * 0.12, y + h * 0.43);
  c.lineTo(x + w * 0.88, y + h * 0.43);
  c.lineTo(x + w * 0.99, y + h * 0.82);
  c.lineTo(x + w * 0.89, y + h * 0.97);
  c.lineTo(x + w * 0.11, y + h * 0.97);
  c.lineTo(x + w * 0.01, y + h * 0.82);
  c.closePath();
  c.fill();
}


// =====================================================
// DETALHES TRASEIROS
// =====================================================

function drawPlayerRearDetails(c, x, y, w, h, carro) {
  const p = carro.paleta;

  // -----------------------------------------------------
  // PARA-CHOQUE ESPORTIVO
  // -----------------------------------------------------

  const bumperGradient = c.createLinearGradient(
    x, y + h * 0.74,
    x, y + h * 0.91
  );

  bumperGradient.addColorStop(0, p.fundoParachoque);
  bumperGradient.addColorStop(0.35, "#252832");
  bumperGradient.addColorStop(0.7, "#11141c");
  bumperGradient.addColorStop(1, "#050609");

  c.fillStyle = bumperGradient;

  c.beginPath();
  c.moveTo(x + w * 0.055, y + h * 0.745);
  c.quadraticCurveTo(
    x + w * 0.5, y + h * 0.79,
    x + w * 0.945, y + h * 0.745
  );
  c.lineTo(x + w * 0.97, y + h * 0.87);
  c.lineTo(x + w * 0.86, y + h * 0.94);
  c.lineTo(x + w * 0.14, y + h * 0.94);
  c.lineTo(x + w * 0.03, y + h * 0.87);
  c.closePath();
  c.fill();

  // Filete metálico
  c.strokeStyle = "#717987";
  c.lineWidth = 1;

  c.beginPath();
  c.moveTo(x + w * 0.10, y + h * 0.79);
  c.quadraticCurveTo(
    x + w * 0.5, y + h * 0.82,
    x + w * 0.90, y + h * 0.79
  );
  c.stroke();

  // -----------------------------------------------------
  // DIFUSOR TRASEIRO
  // -----------------------------------------------------

  c.fillStyle = "#030509";

  c.beginPath();
  c.moveTo(x + w * 0.27, y + h * 0.86);
  c.lineTo(x + w * 0.73, y + h * 0.86);
  c.lineTo(x + w * 0.66, y + h * 0.98);
  c.lineTo(x + w * 0.34, y + h * 0.98);
  c.closePath();
  c.fill();

  // Aletas
  c.fillStyle = "#555e6c";

  c.beginPath();
  c.moveTo(x + w * 0.37, y + h * 0.88);
  c.lineTo(x + w * 0.40, y + h * 0.88);
  c.lineTo(x + w * 0.39, y + h * 0.96);
  c.lineTo(x + w * 0.36, y + h * 0.96);
  c.closePath();
  c.fill();

  c.beginPath();
  c.moveTo(x + w * 0.485, y + h * 0.88);
  c.lineTo(x + w * 0.515, y + h * 0.88);
  c.lineTo(x + w * 0.515, y + h * 0.96);
  c.lineTo(x + w * 0.485, y + h * 0.96);
  c.closePath();
  c.fill();

  c.beginPath();
  c.moveTo(x + w * 0.60, y + h * 0.88);
  c.lineTo(x + w * 0.63, y + h * 0.88);
  c.lineTo(x + w * 0.64, y + h * 0.96);
  c.lineTo(x + w * 0.61, y + h * 0.96);
  c.closePath();
  c.fill();

  // -----------------------------------------------------
  // ESCAPAMENTOS METÁLICOS
  // -----------------------------------------------------

  function drawExhaust(ex) {
    const exhaustGradient = c.createLinearGradient(
      ex, y + h * 0.88,
      ex, y + h * 0.95
    );

    exhaustGradient.addColorStop(0, "#c4ccd5");
    exhaustGradient.addColorStop(0.4, "#424b58");
    exhaustGradient.addColorStop(1, "#090c12");

    c.fillStyle = exhaustGradient;

    c.beginPath();
    c.roundRect(
      ex,
      y + h * 0.885,
      w * 0.12,
      h * 0.065,
      2
    );
    c.fill();

    c.fillStyle = "#05070b";
    c.fillRect(
      ex + w * 0.018,
      y + h * 0.90,
      w * 0.084,
      h * 0.035
    );

    c.strokeStyle = "#d3dae2";
    c.lineWidth = 0.8;

    c.strokeRect(
      ex,
      y + h * 0.885,
      w * 0.12,
      h * 0.065
    );
  }

  drawExhaust(x + w * 0.13);
  drawExhaust(x + w * 0.75);

  // -----------------------------------------------------
  // REFLEXOS FINAIS DA CARROCERIA
  // -----------------------------------------------------

  c.strokeStyle = p.reflexoFinal;
  c.lineWidth = 1.2;

  c.beginPath();
  c.moveTo(x + w * 0.12, y + h * 0.30);
  c.quadraticCurveTo(
    x + w * 0.15, y + h * 0.22,
    x + w * 0.27, y + h * 0.16
  );
  c.stroke();

  c.beginPath();
  c.moveTo(x + w * 0.88, y + h * 0.30);
  c.quadraticCurveTo(
    x + w * 0.85, y + h * 0.22,
    x + w * 0.73, y + h * 0.16
  );
  c.stroke();
}