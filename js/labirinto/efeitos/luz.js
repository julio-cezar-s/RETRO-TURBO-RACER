/* js/labirinto/efeitos/luz.js
   EFEITOS DO LABIRINTO (4.59.0): luz por cima da imagem 3D, numa camada própria (#labFxCanvas) por cima da imagem
   (cores claras e quentes com transparência, que clareiam a cena). Desenha o brilho quente da lanterna (bloom), a poeira iluminada e o clarão
   avermelhado do medo. Quando a lanterna está apagada ou a bateria acabou, quase nada aparece.
*/

const LAB_BRILHO = {
  raioDaLuz: 0.95,       // raio do brilho em alturas da tela
  forca: 0.16,           // intensidade do brilho da lanterna (0 a 1)
  corLuz: "255, 214, 150",
  poeiraAlfa: 0.55,      // clareza máxima de cada grão
};

let labFxCache = { w: 0, h: 0, brilho: null };

// Sincroniza o tamanho da camada de luz com o HUD e devolve o contexto 2D (ou null se não houver).
function labFxContexto(camada, hud) {
  if (!camada || !camada.getContext || !hud) return null;

  if (camada.width !== hud.width || camada.height !== hud.height) {
    camada.width = hud.width;
    camada.height = hud.height;
    labFxCache = { w: 0, h: 0, brilho: null };
  }

  return camada.getContext("2d");
}

// Brilho quente no centro (o gradiente é guardado: só refaz se o tamanho mudar).
function labFxBrilho(g, w, h) {
  if (labFxCache.w !== w || labFxCache.h !== h) {
    const grad = g.createRadialGradient(w / 2, h * LAB_POEIRA.centroY, 0, w / 2, h * LAB_POEIRA.centroY, h * LAB_BRILHO.raioDaLuz);

    grad.addColorStop(0, `rgba(${LAB_BRILHO.corLuz}, 1)`);
    grad.addColorStop(0.35, `rgba(${LAB_BRILHO.corLuz}, 0.35)`);
    grad.addColorStop(1, `rgba(${LAB_BRILHO.corLuz}, 0)`);
    labFxCache = { w, h, brilho: grad };
  }

  return labFxCache.brilho;
}

// Desenha a camada de luz. luz = intensidade da lanterna (0 a 1+); perigo (0 a 1); dpr para o tamanho dos grãos.
function labFxDesenhar(g, w, h, luz, perigo, poeira, tempo, dpr) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, w, h);

  const forte = Math.max(0, Math.min(1.4, luz));

  if (forte > 0.02) {
    g.globalAlpha = Math.min(1, LAB_BRILHO.forca * forte * (0.9 + 0.1 * Math.sin(tempo * 9)));
    g.fillStyle = labFxBrilho(g, w, h);
    g.fillRect(0, 0, w, h);

    // grãos de poeira, só onde o cone ilumina
    const proporcao = w / h;

    g.fillStyle = `rgb(${LAB_BRILHO.corLuz})`;

    for (const p of poeira) {
      const claro = labPoeiraLuz(p.x, p.y, proporcao) * forte;

      if (claro < 0.04) continue;

      g.globalAlpha = Math.min(1, claro * LAB_BRILHO.poeiraAlfa * (0.5 + p.z * 0.7) * (0.75 + 0.25 * Math.sin(p.fase * 3)));
      g.beginPath();
      g.arc(p.x * w, p.y * h, Math.max(0.6, (0.7 + p.z * 1.5) * dpr), 0, 6.283);
      g.fill();
    }
  }

  // clarão avermelhado nas bordas quando a criatura está perto (soma com a vinheta vermelha do HUD)
  if (perigo > 0.3) {
    const v = g.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.55);

    v.addColorStop(0, "rgba(255,40,30,0)");
    v.addColorStop(1, "rgba(255,40,30,0.55)");
    g.globalAlpha = (perigo - 0.3) * 0.35 * (0.6 + 0.4 * Math.sin(tempo * (5 + perigo * 7)));
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
  }

  g.globalAlpha = 1;
}
