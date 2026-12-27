/* js/defesa/jogo/fundo-construcao.js
   DEFESA DE TORRES: pintura do fundo, parte 2: detalhes do chão, bases de construção, caminho dos robôs, enfeites e iluminação.
   Lê as variáveis calculadas em fundo-terreno.js pelo objeto P.
*/

// Detalhes do chão (folhas, grãos) e as bases de construção em relevo onde as torres são colocadas.
function defesaFundoDetalhes(c, cel, j, P) {
  const { tema, W, H, rnd } = P;

  // detalhes do chão
  const folhas = Math.round((W * H) / 70);

  for (let i = 0; i < folhas; i += 1) {
    const x = rnd() * W;
    const y = rnd() * H;
    const tom = rnd();

    c.strokeStyle = tom < 0.4 ? tema.folhas[0] : tom < 0.8 ? tema.folhas[1] : tema.folhas[2];
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (rnd() - 0.5) * 3, y - 2 - rnd() * 4);
    c.stroke();
  }

  // bases de construção: plataformas em relevo
  for (let y = 0; y < j.linhas; y += 1) {
    for (let x = 0; x < j.colunas; x += 1) {
      if (j.celulasCaminho.has(`${x},${y}`)) continue;

      const cx = (x + 0.5) * cel;
      const cy = (y + 0.5) * cel;
      const r = cel * 0.43;
      const sombra = c.createRadialGradient(cx + 2, cy + 3, r * 0.6, cx + 2, cy + 3, r * 1.15);

      sombra.addColorStop(0, "rgba(0,0,0,0.4)");
      sombra.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = sombra;
      c.beginPath();
      c.arc(cx + 2, cy + 3, r * 1.15, 0, Math.PI * 2);
      c.fill();

      const pedra = c.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);

      pedra.addColorStop(0, tema.pedra[0]);
      pedra.addColorStop(0.7, tema.pedra[1]);
      pedra.addColorStop(1, tema.pedra[2]);
      c.fillStyle = pedra;
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "rgba(255,255,255,0.18)";
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(cx, cy, r - 1, Math.PI * 0.95, Math.PI * 1.7);
      c.stroke();
      c.strokeStyle = "rgba(0,0,0,0.4)";
      c.beginPath();
      c.arc(cx, cy, r - 1, Math.PI * -0.05, Math.PI * 0.7);
      c.stroke();

      for (let k = 0; k < 6; k += 1) {
        const a = rnd() * Math.PI * 2;
        const d = rnd() * r * 0.8;

        c.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.18)";
        c.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.5, 1.5);
      }
    }
  }
}

// O caminho dos robôs: borda, brilho, trilhas, cascalho e marcas nas curvas.
function defesaFundoCaminho(c, cel, j, P) {
  const { tema, rnd } = P;

  // caminho
  const { segs } = j.caminho;
  const traco = (largura, cor) => {
    c.strokeStyle = cor;
    c.lineWidth = largura;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.beginPath();

    segs.forEach((sg, i) => {
      if (i === 0) c.moveTo(sg.x0 * cel, sg.y0 * cel);

      c.lineTo(sg.x1 * cel, sg.y1 * cel);
    });

    c.stroke();
  };

  if (tema.brilhoCaminho) traco(cel * 1.35, "rgba(255,90,20,0.2)");

  traco(cel * 1.12, "rgba(0,0,0,0.3)");
  traco(cel * 1.02, tema.caminho[0]);
  traco(cel * 0.94, tema.caminho[1]);
  traco(cel * 0.78, tema.caminho[2]);
  traco(cel * 0.5, tema.caminho[3]);

  // trilhas e cascalho
  for (const desvio of [-0.2, 0.2]) {
    c.strokeStyle = tema.trilha;
    c.lineWidth = Math.max(1.5, cel * 0.07);
    c.beginPath();

    segs.forEach((sg, i) => {
      const nx = -Math.sin(sg.ang) * desvio * cel;
      const ny = Math.cos(sg.ang) * desvio * cel;

      if (i === 0) c.moveTo(sg.x0 * cel + nx, sg.y0 * cel + ny);

      c.lineTo(sg.x1 * cel + nx, sg.y1 * cel + ny);
    });

    c.stroke();
  }

  for (const sg of segs) {
    const n = Math.round(sg.comp * cel * 0.9);

    for (let i = 0; i < n; i += 1) {
      const f = rnd();
      const off = (rnd() - 0.5) * cel * 0.9;
      const px = (sg.x0 + (sg.x1 - sg.x0) * f) * cel - Math.sin(sg.ang) * off;
      const py = (sg.y0 + (sg.y1 - sg.y0) * f) * cel + Math.cos(sg.ang) * off;

      c.fillStyle = rnd() > 0.5 ? tema.cascalho[0] : tema.cascalho[1];
      c.fillRect(px, py, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
    }
  }
}

// Enfeites nos cantos que não encostam no caminho.
function defesaFundoEnfeites(c, cel, j, P) {
  const { tema, rnd } = P;

  // enfeites nos cantos que não encostam no caminho
  for (let y = 1; y < j.linhas; y += 1) {
    for (let x = 1; x < j.colunas; x += 1) {
      const ocupado = [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]].some(([a, b]) => j.celulasCaminho.has(`${a},${b}`));

      if (ocupado || rnd() > 0.35) continue;

      defesaPintarEnfeite(c, tema, x * cel, y * cel, cel, rnd);
    }
  }
}

// Vinheta nas bordas e luz do ambiente por cima de tudo.
function defesaFundoLuz(c, cel, j, P) {
  const { tema, W, H } = P;

  // vinheta e luz do ambiente
  const vinheta = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);

  vinheta.addColorStop(0, "rgba(0,0,0,0)");
  vinheta.addColorStop(1, tema.vinheta);
  c.fillStyle = vinheta;
  c.fillRect(0, 0, W, H);

  const luz = c.createLinearGradient(0, 0, W, H);

  luz.addColorStop(0, tema.luz);
  luz.addColorStop(0.5, "rgba(255,255,255,0)");
  luz.addColorStop(1, "rgba(0,0,30,0.12)");
  c.fillStyle = luz;
  c.fillRect(0, 0, W, H);
}
