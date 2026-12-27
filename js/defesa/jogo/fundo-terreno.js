/* js/defesa/jogo/fundo-terreno.js
   DEFESA DE TORRES: pintura do fundo, parte 1: cor base, manchas e terrenos especiais do tema. As partes calculam variáveis que as
   seguintes usam pelo objeto P; defesaPintarFundo (fundo.js) chama todas na ordem.
*/

// Cor base do terreno em degradê (e as medidas e o sorteio fixo usados pelas outras partes).
function defesaFundoBase(c, cel, j, P) {
  const tema = defesaTemaAtual();
  const W = cel * j.colunas;
  const H = cel * j.linhas;
  let semente = 1234567 + j.fase * 7919;
  const rnd = () => {
    semente = (semente + 0x6d2b79f5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);

    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const base = c.createLinearGradient(0, 0, W, H);

  base.addColorStop(0, tema.chao[0]);
  base.addColorStop(1, tema.chao[1]);
  c.fillStyle = base;
  c.fillRect(0, 0, W, H);

  Object.assign(P, { tema, W, H, rnd });
}

// Manchas grandes, claras e escuras, que quebram a cor lisa.
function defesaFundoManchas(c, cel, j, P) {
  const { tema, W, H, rnd } = P;

  // manchas grandes claras e escuras
  for (let i = 0; i < 40; i += 1) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = cel * (0.8 + rnd() * 1.6);
    const gg = c.createRadialGradient(x, y, 0, x, y, r);

    gg.addColorStop(0, rnd() > 0.5 ? tema.manchas[0] : tema.manchas[1]);
    gg.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = gg;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

// Terrenos especiais do tema: dunas de areia, placas de gelo, chapas metálicas e rachaduras de lava brilhando.
function defesaFundoTerrenos(c, cel, j, P) {
  const { tema, W, H, rnd } = P;

  // dunas de areia em ondas suaves
  if (tema.dunas) {
    for (let i = 0; i < 9; i += 1) {
      const y = rnd() * H;

      c.strokeStyle = i % 2 ? "rgba(255,240,190,0.22)" : "rgba(120,70,20,0.16)";
      c.lineWidth = cel * 0.12;
      c.beginPath();
      c.moveTo(0, y);

      for (let x = 0; x <= W; x += cel * 0.5) c.lineTo(x, y + Math.sin(x / (cel * 1.4) + i) * cel * 0.25);

      c.stroke();
    }
  }

  // placas de gelo
  if (tema.gelo) {
    for (let i = 0; i < 12; i += 1) {
      const x = rnd() * W;
      const y = rnd() * H;
      const g = c.createRadialGradient(x, y, 0, x, y, cel * 0.8);

      g.addColorStop(0, "rgba(150,210,255,0.35)");
      g.addColorStop(1, "rgba(150,210,255,0)");
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(x, y, cel * 0.8, cel * 0.4, rnd() * 3, 0, Math.PI * 2);
      c.fill();
    }
  }

  // piso de chapas metálicas
  if (tema.placas) {
    c.strokeStyle = "rgba(0,0,0,0.35)";
    c.lineWidth = 1;

    for (let x = 0; x <= W; x += cel / 2) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, H);
      c.stroke();
    }

    for (let y = 0; y <= H; y += cel / 2) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(W, y);
      c.stroke();
    }

    c.strokeStyle = "rgba(160,190,230,0.08)";

    for (let x = 1; x <= W; x += cel / 2) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, H);
      c.stroke();
    }

    for (let i = 0; i < 160; i += 1) defesaCirculo(c, Math.round(rnd() * (W / (cel / 2))) * (cel / 2) + 3, Math.round(rnd() * (H / (cel / 2))) * (cel / 2) + 3, 1.2, "rgba(190,205,230,0.25)");
  }

  // rachaduras de lava brilhando
  if (tema.rachaduras) {
    for (let i = 0; i < 26; i += 1) {
      let x = rnd() * W;
      let y = rnd() * H;

      c.strokeStyle = "rgba(255,110,30,0.55)";
      c.lineWidth = 1.5 + rnd() * 1.5;
      c.lineJoin = "round";
      c.beginPath();
      c.moveTo(x, y);

      for (let k = 0; k < 5; k += 1) {
        x += (rnd() - 0.5) * cel * 0.7;
        y += (rnd() - 0.3) * cel * 0.6;
        c.lineTo(x, y);
      }

      c.stroke();
      c.strokeStyle = "rgba(255,230,120,0.5)";
      c.lineWidth = 0.7;
      c.stroke();
    }
  }
}
