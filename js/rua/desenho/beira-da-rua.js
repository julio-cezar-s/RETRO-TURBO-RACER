/* js/rua/desenho/beira-da-rua.js
   CORRE-CORRE: o que fica na beira da rua. Prédios, postes de luz, hidrantes, bancos, placas e árvores, sempre na mesma
   posição da rua (a posição vem de ruaRuido, por isso o cenário se repete igual a cada volta).
*/

// ----- Coisas na beira da rua (postes, árvores, prédios), na posição fixa da rua -----

// Prédio na beira da rua: fachada, janelas acesas ou apagadas, toldo e porta; muda a cada número n.
function ruaDesenharPredio(ctx, n, lado, z) {
  const j = ruaJogo;
  const h = 8 + Math.floor(ruaRuido(n * 3 + (lado > 0 ? 1 : 2)) * 12);
  const x = lado * (RUA.larguraPista * 1.5 + 3.2 + ruaRuido(n * 7) * 0.8);
  const base = ruaPonto(x, z);

  if (base.p < 0.035) return;

  const u = base.p * j.S;
  const larg = 6.5 * u;
  const alt = h * u;
  const x0 = lado < 0 ? base.x - larg : base.x;
  const tons = [[122, 92, 138], [92, 122, 138], [138, 106, 92], [92, 138, 114], [138, 138, 92], [106, 92, 138], [150, 90, 90]];
  const [r, g, b] = tons[Math.floor(ruaRuido(n * 13 + (lado > 0 ? 7 : 0)) * tons.length)];
  const face = ctx.createLinearGradient(x0, 0, x0 + larg, 0);

  face.addColorStop(lado < 0 ? 0 : 1, `rgb(${r * 0.7 | 0},${g * 0.7 | 0},${b * 0.7 | 0})`);
  face.addColorStop(lado < 0 ? 1 : 0, `rgb(${r},${g},${b})`);
  ctx.fillStyle = face;
  ctx.fillRect(x0, base.y - alt, larg, alt);

  // platibanda no alto
  ctx.fillStyle = `rgb(${r * 0.55 | 0},${g * 0.55 | 0},${b * 0.55 | 0})`;
  ctx.fillRect(x0 - larg * 0.02, base.y - alt, larg * 1.04, alt * 0.03);

  // janelas, algumas acesas
  const colunas = 3;
  const linhas = Math.max(2, h - 2);

  for (let c = 0; c < colunas; c += 1) {
    for (let l = 0; l < linhas; l += 1) {
      const acesa = ruaRuido(n * 31 + c * 7 + l * 3 + (lado > 0 ? 100 : 0)) > 0.65 - ruaNoite * 0.5;
      const wx = x0 + larg * (0.1 + c * 0.3);
      const wy = base.y - alt * (0.1 + (l + 1) / (linhas + 0.6) * 0.86) ;

      ctx.fillStyle = acesa ? "#ffe9a8" : "#2a3350";
      ctx.fillRect(wx, wy, larg * 0.2, alt * 0.04);
      ctx.fillStyle = "rgba(255,255,255,0.15)";
      ctx.fillRect(wx, wy, larg * 0.2, alt * 0.012);
    }
  }

  // loja no térreo: toldo colorido e vitrine acesa
  const toldo = ["#e0245e", "#2d9cdb", "#f2994a", "#27ae60", "#9b51e0"][Math.floor(ruaRuido(n * 17) * 5)];

  ctx.fillStyle = "#1c2236";
  ctx.fillRect(x0 + larg * 0.08, base.y - u * 2.2, larg * 0.84, u * 2.2);
  ctx.fillStyle = "rgba(255,225,150,0.6)";
  ctx.fillRect(x0 + larg * 0.12, base.y - u * 1.9, larg * 0.76, u * 1.3);
  ctx.fillStyle = toldo;
  ctx.fillRect(x0 + larg * 0.04, base.y - u * 2.45, larg * 0.92, u * 0.4);
  ctx.fillStyle = "rgba(255,255,255,0.35)";

  for (let k = 0; k < 6; k += 1) ctx.fillRect(x0 + larg * (0.04 + k * 0.1533), base.y - u * 2.45, larg * 0.0766, u * 0.4);
}

// Poste de luz da calçada, com a lâmpada brilhando à noite.
function ruaDesenharPosteLateral(ctx, lado, z) {
  const j = ruaJogo;
  const base = ruaPonto(lado * (RUA.larguraPista * 1.5 + 0.9), z);

  if (base.p < 0.04) return;

  const u = base.p * j.S;
  const alt = 5.2 * u;

  ruaSombra(ctx, base.x, base.y, u * 0.5);
  ctx.fillStyle = "#3b3f4e";
  ctx.fillRect(base.x - u * 0.06, base.y - alt, u * 0.12, alt);

  // braço curvo apontando para a rua e a lâmpada
  ctx.strokeStyle = "#3b3f4e";
  ctx.lineWidth = Math.max(1.5, u * 0.1);
  ctx.beginPath();
  ctx.moveTo(base.x, base.y - alt);
  ctx.quadraticCurveTo(base.x, base.y - alt - u * 0.5, base.x - lado * u * 0.9, base.y - alt - u * 0.35);
  ctx.stroke();

  const lx = base.x - lado * u * 0.9;
  const ly = base.y - alt - u * 0.3;
  ruaBrilho(lx, ly, u * (1.1 + ruaNoite * 2.2), "255,240,180");
  // cone de luz no chão à noite
  if (ruaNoite > 0.15) ruaBrilho(lx, base.y, u * 1.6, "255,230,150");
  ctx.fillStyle = "#fffbe0";
  ctx.fillRect(lx - u * 0.18, ly - u * 0.04, u * 0.36, u * 0.1);
}

// Itens de calçada que se repetem pelo cenário: hidrante, banco, placa de rua e lixeira.
function ruaDesenharMobiliario(ctx, lado, z, n) {
  const j = ruaJogo;
  const tipo = Math.floor(ruaRuido(n * 19) * 3);
  const base = ruaPonto(lado * (RUA.larguraPista * 1.5 + 1.5), z);

  if (base.p < 0.05) return;

  const u = base.p * j.S;

  ruaSombra(ctx, base.x, base.y, u * 0.6);

  if (tipo === 0) {
    // hidrante
    ctx.fillStyle = "#d62f2f";
    ruaRetangulo(ctx, base.x - u * 0.13, base.y - u * 0.55, u * 0.26, u * 0.55, u * 0.05);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(base.x, base.y - u * 0.55, u * 0.15, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(base.x - u * 0.22, base.y - u * 0.4, u * 0.44, u * 0.1);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(base.x - u * 0.08, base.y - u * 0.5, u * 0.05, u * 0.4);
  } else if (tipo === 1) {
    // banco de praça
    ctx.fillStyle = "#6b4a2a";
    ctx.fillRect(base.x - u * 0.55, base.y - u * 0.5, u * 1.1, u * 0.1);
    ctx.fillRect(base.x - u * 0.55, base.y - u * 0.3, u * 1.1, u * 0.1);
    ctx.fillStyle = "#3b3f4e";
    ctx.fillRect(base.x - u * 0.5, base.y - u * 0.5, u * 0.07, u * 0.5);
    ctx.fillRect(base.x + u * 0.43, base.y - u * 0.5, u * 0.07, u * 0.5);
    ctx.fillStyle = "#8a6339";
    ctx.fillRect(base.x - u * 0.55, base.y - u * 0.82, u * 1.1, u * 0.2);
  } else {
    // placa de rua
    ctx.fillStyle = "#555a69";
    ctx.fillRect(base.x - u * 0.04, base.y - u * 2.2, u * 0.08, u * 2.2);
    ctx.fillStyle = ["#2d7dd2", "#27ae60", "#e0245e"][n % 3];
    ruaRetangulo(ctx, base.x - u * 0.38, base.y - u * 2.45, u * 0.76, u * 0.5, u * 0.06);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.fillRect(base.x - u * 0.28, base.y - u * 2.28, u * 0.56, u * 0.07);
    ctx.fillRect(base.x - u * 0.2, base.y - u * 2.16, u * 0.4, u * 0.05);
  }
}

// Árvore da calçada com tronco, copa em camadas e sombra.
function ruaDesenharArvore(ctx, lado, z, n) {
  const j = ruaJogo;
  const base = ruaPonto(lado * (RUA.larguraPista * 1.5 + 1.8), z);

  if (base.p < 0.04) return;

  const u = base.p * j.S;
  const copa = (1.1 + ruaRuido(n) * 0.5) * u;

  ruaSombra(ctx, base.x, base.y, u * 0.9);
  ctx.fillStyle = "#5b3f2a";
  ctx.fillRect(base.x - u * 0.12, base.y - u * 2.2, u * 0.24, u * 2.2);

  for (const [dx, dy, r, cor] of [[-0.5, -2.9, 0.95, "#2f7d3a"], [0.5, -2.8, 0.9, "#2a7034"], [0, -3.6, 1, "#3a9347"], [-0.2, -3.2, 0.8, "#46a856"]]) {
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.arc(base.x + dx * copa, base.y + dy * u, r * copa, 0, Math.PI * 2);
    ctx.fill();
  }
}
