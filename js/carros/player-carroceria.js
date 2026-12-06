// =====================================================
// RETRO TURBO RACER
// Carroceria do jogador
// =====================================================

function drawPlayerBody(c, x, y, w, h, carro) {
  const p = carro.paleta;

  // -----------------------------------------------------
  // CARROCERIA PRINCIPAL — SILHUETA LARGA
  // -----------------------------------------------------

  const bodyGradient = c.createLinearGradient(
    x, y, x + w, y
  );

  bodyGradient.addColorStop(0, p.corpo[0]);
  bodyGradient.addColorStop(0.10, p.corpo[1]);
  bodyGradient.addColorStop(0.24, p.corpo[2]);
  bodyGradient.addColorStop(0.42, p.corpo[3]);
  bodyGradient.addColorStop(0.50, p.corpo[4]);
  bodyGradient.addColorStop(0.58, p.corpo[3]);
  bodyGradient.addColorStop(0.76, p.corpo[2]);
  bodyGradient.addColorStop(0.90, p.corpo[1]);
  bodyGradient.addColorStop(1, p.corpo[0]);

  c.fillStyle = bodyGradient;

  c.beginPath();
  c.moveTo(x + w * 0.27, y + h * 0.035);
  c.lineTo(x + w * 0.73, y + h * 0.035);
  c.lineTo(x + w * 0.84, y + h * 0.12);
  c.lineTo(x + w * 0.94, y + h * 0.27);
  c.lineTo(x + w * 0.985, y + h * 0.62);
  c.lineTo(x + w * 0.97, y + h * 0.83);
  c.lineTo(x + w * 0.87, y + h * 0.96);
  c.lineTo(x + w * 0.13, y + h * 0.96);
  c.lineTo(x + w * 0.03, y + h * 0.83);
  c.lineTo(x + w * 0.015, y + h * 0.62);
  c.lineTo(x + w * 0.06, y + h * 0.27);
  c.lineTo(x + w * 0.16, y + h * 0.12);
  c.closePath();
  c.fill();

  c.strokeStyle = p.contorno;
  c.lineWidth = 1.8;
  c.stroke();

  // -----------------------------------------------------
  // VOLUME DAS LATERAIS
  // -----------------------------------------------------

  const sideGradient = c.createLinearGradient(
    x, y, x + w * 0.23, y
  );

  sideGradient.addColorStop(0, p.lateral[0]);
  sideGradient.addColorStop(0.5, p.lateral[1]);
  sideGradient.addColorStop(1, p.lateral[2]);

  c.fillStyle = sideGradient;

  c.beginPath();
  c.moveTo(x + w * 0.16, y + h * 0.15);
  c.lineTo(x + w * 0.27, y + h * 0.10);
  c.lineTo(x + w * 0.22, y + h * 0.48);
  c.lineTo(x + w * 0.13, y + h * 0.83);
  c.lineTo(x + w * 0.045, y + h * 0.80);
  c.lineTo(x + w * 0.07, y + h * 0.36);
  c.closePath();
  c.fill();

  c.save();
  c.translate(x + w, 0);
  c.scale(-1, 1);

  c.fillStyle = sideGradient;

  c.beginPath();
  c.moveTo(w * 0.16, y + h * 0.15);
  c.lineTo(w * 0.27, y + h * 0.10);
  c.lineTo(w * 0.22, y + h * 0.48);
  c.lineTo(w * 0.13, y + h * 0.83);
  c.lineTo(w * 0.045, y + h * 0.80);
  c.lineTo(w * 0.07, y + h * 0.36);
  c.closePath();
  c.fill();

  c.restore();

  // Listra de corrida no teto (o vidro e o aerofólio ficam por cima)
  desenharListraDoCarro(c, x, y + h * 0.036, w, h * 0.07, carro.listra);

  // -----------------------------------------------------
  // CABINE E VIDRO TRASEIRO
  // -----------------------------------------------------

  const glassGradient = c.createLinearGradient(
    x, y + h * 0.13,
    x, y + h * 0.43
  );

  glassGradient.addColorStop(0, "#263f55");
  glassGradient.addColorStop(0.25, "#0d2639");
  glassGradient.addColorStop(0.7, "#06131f");
  glassGradient.addColorStop(1, "#02080f");

  c.fillStyle = glassGradient;

  c.beginPath();
  c.moveTo(x + w * 0.285, y + h * 0.12);
  c.quadraticCurveTo(
    x + w * 0.5, y + h * 0.055,
    x + w * 0.715, y + h * 0.12
  );
  c.lineTo(x + w * 0.83, y + h * 0.39);
  c.quadraticCurveTo(
    x + w * 0.5, y + h * 0.45,
    x + w * 0.17, y + h * 0.39
  );
  c.closePath();
  c.fill();

  c.strokeStyle = p.vidroBorda;
  c.lineWidth = 1.5;
  c.stroke();

  // Reflexos do vidro
  c.fillStyle = "rgba(105, 178, 218, 0.35)";

  c.beginPath();
  c.moveTo(x + w * 0.32, y + h * 0.16);
  c.lineTo(x + w * 0.46, y + h * 0.13);
  c.lineTo(x + w * 0.39, y + h * 0.33);
  c.lineTo(x + w * 0.25, y + h * 0.34);
  c.closePath();
  c.fill();

  c.fillStyle = "rgba(255,255,255,0.12)";
  c.fillRect(
    x + w * 0.56,
    y + h * 0.17,
    w * 0.17,
    h * 0.018
  );

  // Coluna central
  c.fillStyle = "#07111c";
  c.fillRect(
    x + w * 0.492,
    y + h * 0.13,
    w * 0.016,
    h * 0.27
  );

  desenharAerofolioDoCarro(c, x, y, w, h, carro);

  // -----------------------------------------------------
  // TAMPA TRASEIRA E REFLEXOS
  // -----------------------------------------------------

  const trunkGradient = c.createLinearGradient(
    x, y + h * 0.40,
    x, y + h * 0.61
  );

  trunkGradient.addColorStop(0, p.tampa[0]);
  trunkGradient.addColorStop(0.45, p.tampa[1]);
  trunkGradient.addColorStop(1, p.tampa[2]);

  c.fillStyle = trunkGradient;

  c.beginPath();
  c.moveTo(x + w * 0.13, y + h * 0.42);
  c.quadraticCurveTo(
    x + w * 0.5, y + h * 0.47,
    x + w * 0.87, y + h * 0.42
  );
  c.lineTo(x + w * 0.94, y + h * 0.62);
  c.lineTo(x + w * 0.06, y + h * 0.62);
  c.closePath();
  c.fill();

  c.fillStyle = p.reflexoTampa;
  c.fillRect(
    x + w * 0.18,
    y + h * 0.46,
    w * 0.64,
    h * 0.018
  );

  // Listra de corrida na tampa do porta-malas
  desenharListraDoCarro(c, x, y + h * 0.43, w, h * 0.19, carro.listra);

  desenharLanternasDoCarro(c, x, y, w, h, carro);

  // -----------------------------------------------------
  // PLACA TRASEIRA
  // -----------------------------------------------------

  c.fillStyle = "#11151d";

  c.beginPath();
  c.roundRect(
    x + w * 0.405,
    y + h * 0.635,
    w * 0.19,
    h * 0.09,
    2
  );
  c.fill();

  c.fillStyle = "#aeb8c5";
  c.fillRect(
    x + w * 0.445,
    y + h * 0.67,
    w * 0.11,
    h * 0.012
  );
}


// =====================================================
// VARIAÇÕES DOS CARROS (aerofólio, listras e lanternas)
// =====================================================

// O Rubro usa exatamente o desenho original; os outros mudam só estes detalhes.

function desenharAerofolioDoCarro(c, x, y, w, h, carro) {
  const p = carro.paleta;

  if (carro.aerofolio === "nenhum") {
    // Rabo de pato: pequena borda na cor do carro, sem asa
    c.fillStyle = p.corpo[2];

    c.beginPath();
    c.moveTo(x + w * 0.20, y + h * 0.112);
    c.lineTo(x + w * 0.80, y + h * 0.112);
    c.lineTo(x + w * 0.85, y + h * 0.15);
    c.lineTo(x + w * 0.15, y + h * 0.15);
    c.closePath();
    c.fill();

    c.fillStyle = p.corpo[4];
    c.fillRect(x + w * 0.22, y + h * 0.116, w * 0.56, h * 0.01);
    return;
  }

  if (carro.aerofolio === "baixo") {
    // Aerofólio baixo, colado ao porta-malas
    c.fillStyle = "#171a22";

    c.beginPath();
    c.moveTo(x + w * 0.13, y + h * 0.12);
    c.lineTo(x + w * 0.87, y + h * 0.12);
    c.lineTo(x + w * 0.93, y + h * 0.15);
    c.lineTo(x + w * 0.07, y + h * 0.15);
    c.closePath();
    c.fill();

    c.fillStyle = p.corpo[3];
    c.fillRect(x + w * 0.15, y + h * 0.123, w * 0.70, h * 0.01);
    return;
  }

  // "asa" (original) e "duplo" (original com uma lâmina a mais)
  if (carro.aerofolio === "duplo") {
    c.fillStyle = "#171a22";

    c.beginPath();
    c.moveTo(x + w * 0.10, y + h * 0.065);
    c.lineTo(x + w * 0.90, y + h * 0.065);
    c.lineTo(x + w * 0.93, y + h * 0.095);
    c.lineTo(x + w * 0.07, y + h * 0.095);
    c.closePath();
    c.fill();

    c.fillStyle = p.corpo[3];
    c.fillRect(x + w * 0.12, y + h * 0.068, w * 0.76, h * 0.01);

    // Placas laterais
    c.fillStyle = "#242832";
    c.fillRect(x + w * 0.065, y + h * 0.062, w * 0.02, h * 0.10);
    c.fillRect(x + w * 0.915, y + h * 0.062, w * 0.02, h * 0.10);
  }

  c.fillStyle = "#171a22";

  c.beginPath();
  c.moveTo(x + w * 0.08, y + h * 0.105);
  c.lineTo(x + w * 0.92, y + h * 0.105);
  c.lineTo(x + w * 0.96, y + h * 0.15);
  c.lineTo(x + w * 0.04, y + h * 0.15);
  c.closePath();
  c.fill();

  c.fillStyle = "#737b88";
  c.fillRect(x + w * 0.12, y + h * 0.108, w * 0.76, h * 0.012);

  // Suportes
  c.fillStyle = "#242832";
  c.fillRect(x + w * 0.20, y + h * 0.14, w * 0.035, h * 0.075);
  c.fillRect(x + w * 0.765, y + h * 0.14, w * 0.035, h * 0.075);
}

// Listra de corrida numa faixa vertical (teto ou porta-malas): yTopo e altura da faixa
function desenharListraDoCarro(c, x, yTopo, w, altura, listra) {
  if (!listra) return;

  c.fillStyle = listra.cor;

  if (listra.tipo === "dupla") {
    c.fillRect(x + w * 0.425, yTopo, w * 0.05, altura);
    c.fillRect(x + w * 0.525, yTopo, w * 0.05, altura);
  } else {
    c.fillRect(x + w * 0.44, yTopo, w * 0.12, altura);
  }
}

function desenharLanternasDoCarro(c, x, y, w, h, carro) {
  const l = carro.paleta.lanterna;

  if (carro.lanternas === "redonda") {
    // Duas lanternas redondas de cada lado (estilo muscle car)
    [0.15, 0.275, 0.725, 0.85].forEach((fx) => {
      const cx = x + w * fx;
      const cy = y + h * 0.678;
      const raio = w * 0.05;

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
    });

    return;
  }

  // "classica" (original) e "barra" (original com faixa de LED ligando as lanternas)
  c.fillStyle = l.caixa;
  c.fillRect(x + w * 0.055, y + h * 0.625, w * 0.37, h * 0.105);
  c.fillRect(x + w * 0.575, y + h * 0.625, w * 0.37, h * 0.105);

  const lightGradient = c.createLinearGradient(x, y + h * 0.63, x, y + h * 0.72);

  lightGradient.addColorStop(0, l.grad[0]);
  lightGradient.addColorStop(0.25, l.grad[1]);
  lightGradient.addColorStop(1, l.grad[2]);

  c.fillStyle = lightGradient;

  c.beginPath();
  c.roundRect(x + w * 0.075, y + h * 0.635, w * 0.33, h * 0.075, h * 0.025);
  c.fill();

  c.beginPath();
  c.roundRect(x + w * 0.595, y + h * 0.635, w * 0.33, h * 0.075, h * 0.025);
  c.fill();

  // Faixa de LED
  c.fillStyle = l.led;
  c.fillRect(x + w * 0.105, y + h * 0.65, w * 0.27, h * 0.012);
  c.fillRect(x + w * 0.625, y + h * 0.65, w * 0.27, h * 0.012);

  if (carro.lanternas === "barra") {
    // Barra de LED contínua sob o porta-malas, de ponta a ponta
    c.fillStyle = l.grad[1];
    c.fillRect(x + w * 0.07, y + h * 0.608, w * 0.86, h * 0.014);

    c.fillStyle = l.led;
    c.fillRect(x + w * 0.10, y + h * 0.612, w * 0.80, h * 0.005);
  }
}
