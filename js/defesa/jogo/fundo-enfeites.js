/* js/defesa/jogo/fundo-enfeites.js
   DEFESA DE TORRES: enfeites do cenário (árvores, pedras, cactos, cristais...) e rochas, pintados no fundo conforme o tema.
*/

// Pinta um enfeite do cenário (árvore, pedra, cacto, cristal, etc.) conforme o tema.
function defesaPintarEnfeite(c, tema, px, py, cel, rnd) {
  const r = cel * (0.13 + rnd() * 0.07);

  if (tema.decor === "arvore") {
    if (rnd() > 0.45) {
      defesaSombraSuave(c, px + r * 0.5, py + r * 0.7, r * 1.6, 0.45);

      const copa = c.createRadialGradient(px - r * 0.3, py - r * 0.4, r * 0.1, px, py, r);

      copa.addColorStop(0, "#5fae5a");
      copa.addColorStop(0.6, "#2c7a3d");
      copa.addColorStop(1, "#154a26");
      c.fillStyle = copa;
      c.beginPath();
      c.arc(px, py, r, 0, Math.PI * 2);
      c.fill();
    } else {
      defesaPintarRocha(c, px, py, cel * 0.07, "#c2c7c9", "#5d6366");
    }
  } else if (tema.decor === "cacto") {
    if (rnd() > 0.4) {
      defesaSombraSuave(c, px + 3, py + 4, cel * 0.12, 0.4);
      defesaLinha(c, px, py - cel * 0.12, px, py + cel * 0.1, cel * 0.07, "#3f8a45");
      defesaLinha(c, px, py - cel * 0.02, px + cel * 0.07, py - cel * 0.06, cel * 0.04, "#3f8a45");
      defesaCirculo(c, px, py - cel * 0.13, cel * 0.04, "#e86a8a");
    } else {
      defesaPintarRocha(c, px, py, cel * 0.08, "#d9c09a", "#7e6244");
    }
  } else if (tema.decor === "pinheiro") {
    if (rnd() > 0.4) {
      defesaSombraSuave(c, px + 3, py + 4, cel * 0.14, 0.35);

      for (let k = 0; k < 3; k += 1) {
        const w = cel * (0.13 - k * 0.025);
        const y = py + cel * 0.05 - k * cel * 0.07;

        c.fillStyle = k === 2 ? "#e9f3fa" : "#245a43";
        c.beginPath();
        c.moveTo(px, y - cel * 0.1);
        c.lineTo(px + w, y + cel * 0.04);
        c.lineTo(px - w, y + cel * 0.04);
        c.closePath();
        c.fill();
      }
    } else {
      defesaPintarRocha(c, px, py, cel * 0.07, "#eef5fa", "#7f95a8");
    }
  } else if (tema.decor === "lava") {
    defesaPintarRocha(c, px, py, cel * (0.06 + rnd() * 0.04), "#6d5750", "#1d1411");
    defesaBrilho(c, px, py, cel * 0.16, "#ff6a1e", 0.35);
  } else if (tema.decor === "junco") {
    // pântano: tufo de juncos com uma bolha brilhante
    c.strokeStyle = "#5c7a34";
    c.lineWidth = Math.max(1.5, cel * 0.02);

    for (let k = -1; k <= 1; k += 1) {
      c.beginPath();
      c.moveTo(px + k * r * 0.4, py + r * 0.4);
      c.lineTo(px + k * r * 0.7, py - r * (0.7 + rnd() * 0.5));
      c.stroke();
    }

    defesaBrilho(c, px + r * 0.5, py + r * 0.3, r * 0.5, "#9dff5a", 0.3);
  } else if (tema.decor === "poste") {
    // cidade: base de concreto e poste com luz âmbar
    defesaPintarRocha(c, px, py, cel * 0.06, "#8a8e99", "#2b2e36");
    c.fillStyle = "#1a1c22";
    c.fillRect(px - 1, py - cel * 0.16, 2, cel * 0.16);
    defesaBrilho(c, px, py - cel * 0.17, cel * 0.12, "#ffc24a", 0.55);
  } else if (tema.decor === "cristal") {
    // espaço: cristal roxo que brilha
    defesaSombraSuave(c, px + 2, py + 3, r * 1.6, 0.4);
    c.fillStyle = rnd() > 0.5 ? "#a77bff" : "#5fd9ff";
    c.beginPath();
    c.moveTo(px, py - r * 1.3);
    c.lineTo(px + r * 0.5, py);
    c.lineTo(px, py + r * 0.4);
    c.lineTo(px - r * 0.5, py);
    c.closePath();
    c.fill();
    defesaBrilho(c, px, py - r * 0.4, r * 1.2, "#b89bff", 0.3);
  } else {
    // antena / luminária da fábrica
    defesaCirculo(c, px, py, cel * 0.06, "#4d596d", "#10141c", 1);
    defesaBrilho(c, px, py, cel * 0.14, rnd() > 0.5 ? "#38d9ff" : "#ff3fa4", 0.5);
    defesaCirculo(c, px, py, cel * 0.025, "#ffffff");
  }
}

// Pinta uma rocha com luz e sombra.
function defesaPintarRocha(c, px, py, r, luz, sombra) {
  defesaSombraSuave(c, px + 2, py + 3, r * 2, 0.4);

  const rocha = c.createRadialGradient(px - r * 0.3, py - r * 0.3, 1, px, py, r);

  rocha.addColorStop(0, luz);
  rocha.addColorStop(1, sombra);
  c.fillStyle = rocha;
  c.beginPath();
  c.arc(px, py, r, 0, Math.PI * 2);
  c.fill();
}
