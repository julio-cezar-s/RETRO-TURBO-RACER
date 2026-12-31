/* js/defesa/vista.js
   CÂMERA INCLINADA da defesa de torres (4.42.0). O chão é visto de cima, mas achatado na vertical (visão 3/4, como nos
   jogos de torre clássicos); torres e robôs ficam EM PÉ sobre o chão, vistos de frente, desenhados em
   torres-desenho/ e robos-desenho/. O mundo do jogo (colunas, linhas, caminho, alcances) continua o mesmo: só
   muda como ele é projetado na tela.

   Projeção:   tela.x = ox + x * cel      tela.y = oy + y * cel * inclinacao
   Tudo que está NO CHÃO (alcance, anel de seleção, sombra, base) é desenhado como elipse achatada;
   o que está EM PÉ (torre, robô, tiro, brilho) sobe da posição do chão.
*/

const DEFESA_VISTA = {
  minima: 0.64,            // inclinação mais forte permitida (telas largas)
  inclinacao: 0.64,        // valor atual: 1 = de cima; menor = mais "de frente". Sobe sozinho em telas altas (celular em pé)
  folgaDeCima: 1.0,        // espaço (em células) acima do mapa para os robôs e torres da primeira fileira
  alturaDoTiro: 0.42,      // altura dos tiros e efeitos acima do chão (em células)
};

// Tamanho da célula: o mapa achatado ocupa menos altura, então a célula pode crescer
function defesaCalcularMedidas(w, h, colunas, linhas) {
  const kMin = DEFESA_VISTA.minima;
  const cel = Math.max(8, Math.floor(Math.min(w / colunas, h / (linhas * kMin + DEFESA_VISTA.folgaDeCima))));

  // Tela alta (celular em pé): sobra altura, então o chão se levanta em vez de ficar uma faixa achatada
  const k = Math.max(kMin, Math.min(1, (h / cel - DEFESA_VISTA.folgaDeCima) / linhas));

  DEFESA_VISTA.inclinacao = k;

  const alturaTotal = linhas * k * cel + DEFESA_VISTA.folgaDeCima * cel;
  const topo = Math.max(0, Math.floor((h - alturaTotal) / 2));

  return { cel, ox: Math.floor((w - cel * colunas) / 2), oy: topo + Math.round(DEFESA_VISTA.folgaDeCima * cel) };
}

function defesaAjustarTamanho() {
  const canvas = document.getElementById("defesaCanvas");

  if (!canvas) return;

  const j = defesaJogo;
  // supersampling: no mínimo 2x (imagem mais nítida e suave), até 3x em telas muito densas
  const dpr = Math.max(2, Math.min(3, Number(window.devicePixelRatio) || 1));
  const w = canvas.clientWidth || 640;
  const h = canvas.clientHeight || 360;
  const m = defesaCalcularMedidas(w, h, j.colunas, j.linhas);

  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  j.tam = { w, h, cel: m.cel, ox: m.ox, oy: m.oy, dpr };
}

// Posição do chão (mundo) -> tela
function defesaTelaX(x) {
  return defesaJogo.tam.ox + x * defesaJogo.tam.cel;
}

function defesaTelaY(y) {
  return defesaJogo.tam.oy + y * defesaJogo.tam.cel * DEFESA_VISTA.inclinacao;
}

// Roda `desenho` num sistema "de cima" centrado no ponto (x, y) da tela, mas achatado: serve para tudo que fica deitado no chão
function defesaNoChao(ctx, x, y, desenho) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, DEFESA_VISTA.inclinacao);
  desenho();
  ctx.restore();
}

// Elipse no chão (alcance, anel de seleção)
function defesaElipseNoChao(ctx, x, y, raio) {
  ctx.beginPath();
  ctx.ellipse(x, y, raio, raio * DEFESA_VISTA.inclinacao, 0, 0, Math.PI * 2);
}

// Cilindro em pé (pedestais): corpo com luz à esquerda, tampa elíptica em cima
function defesaCilindro(ctx, x, y, r, h, cor, contorno, linha = 1.5) {
  const k = DEFESA_VISTA.inclinacao;
  const g = ctx.createLinearGradient(x - r, 0, x + r, 0);

  g.addColorStop(0, defesaMisturar(cor, "#ffffff", 0.3));
  g.addColorStop(0.4, cor);
  g.addColorStop(1, defesaMisturar(cor, "#000000", 0.55));

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - r, y - h);
  ctx.lineTo(x - r, y);
  ctx.ellipse(x, y, r, r * k, 0, Math.PI, 0, true);
  ctx.lineTo(x + r, y - h);
  ctx.ellipse(x, y - h, r, r * k, 0, 0, Math.PI, true);
  ctx.closePath();
  ctx.fill();

  if (contorno) {
    ctx.strokeStyle = contorno;
    ctx.lineWidth = linha;
    ctx.stroke();
  }

  // tampa
  ctx.fillStyle = defesaMisturar(cor, "#ffffff", 0.18);
  ctx.beginPath();
  ctx.ellipse(x, y - h, r, r * k, 0, 0, Math.PI * 2);
  ctx.fill();

  if (contorno) {
    ctx.strokeStyle = contorno;
    ctx.lineWidth = linha;
    ctx.stroke();
  }
}

// Cena inteira
function defesaDesenhar() {
  const canvas = document.getElementById("defesaCanvas");
  const ctx = canvas ? canvas.getContext("2d") : null;

  if (!ctx || !defesaJogo.caminho) return;

  const j = defesaJogo;
  const { w, h, cel, ox, oy, dpr } = j.tam;
  const k = DEFESA_VISTA.inclinacao;
  const lift = cel * DEFESA_VISTA.alturaDoTiro;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#0a0f1c";
  ctx.fillRect(0, 0, w, h);
  defesaDesenharCenario(ctx);

  // Alcance da torre selecionada (elipse no chão)
  if (j.selecionada) {
    const t = j.selecionada;
    const atr = defesaAtributos(t.tipo, t.nivel, t.ramo);

    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 1.5;
    defesaElipseNoChao(ctx, defesaTelaX(t.x), defesaTelaY(t.y), atr.alcance * cel);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#ffd23f";
    ctx.lineWidth = 2;
    defesaElipseNoChao(ctx, defesaTelaX(t.x), defesaTelaY(t.y), cel * 0.46);
    ctx.stroke();
  }

  defesaDesenharEfeitosSolo(ctx);
  defesaFxSolo(ctx);

  // Torres e robôs de trás para a frente (quem está mais abaixo na tela fica por cima)
  const objetos = [];

  for (const t of j.torres) objetos.push({ y: t.y, desenhar: () => defesaDesenharTorre(ctx, t, defesaTelaX(t.x), defesaTelaY(t.y), cel) });
  for (const r of j.robos) objetos.push({ y: r.y, desenhar: () => defesaDesenharRobo(ctx, r, cel, ox, oy) });

  objetos.sort((a, b) => a.y - b.y);
  for (const o of objetos) o.desenhar();
  defesaDesenharEfeitosAlto(ctx);

  for (const tiro of j.tiros) {
    const tx = defesaTelaX(tiro.x);
    const ty = defesaTelaY(tiro.y) - lift;
    const dx = tiro.dirx || 0;
    const dy = (tiro.diry || 0) * k;
    const rastro = Math.min(cel * 0.5, cel * 0.04 * tiro.vel);
    const gr = ctx.createLinearGradient(tx, ty, tx - dx * rastro, ty - dy * rastro);

    gr.addColorStop(0, defesaRgba(tiro.cor, 0.9));
    gr.addColorStop(1, defesaRgba(tiro.cor, 0));
    ctx.strokeStyle = gr;
    ctx.lineWidth = Math.max(2, cel * (tiro.raio > 0 ? 0.1 : 0.055));
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - dx * rastro, ty - dy * rastro);
    ctx.stroke();
    ctx.lineCap = "butt";
    defesaBrilho(ctx, tx, ty, cel * (tiro.raio > 0 ? 0.3 : tiro.forte ? 0.32 : 0.2), tiro.cor, 0.8);
    defesaCirculo(ctx, tx, ty, Math.max(2, cel * (tiro.raio > 0 ? 0.08 : 0.045)), "#ffffff");
  }

  for (const p of j.particulas) {
    const f = Math.max(0, p.vida / p.total);
    const px = defesaTelaX(p.x);
    const py = defesaTelaY(p.y);

    if (p.anel) {
      ctx.strokeStyle = defesaRgba(p.cor, 0.7 * f);
      ctx.lineWidth = 2;
      defesaElipseNoChao(ctx, px, py - lift * 0.5, cel * p.anel * (1 - f * 0.8));
      ctx.stroke();
    } else {
      defesaBrilho(ctx, px, py - lift * 0.8, (3 + 5 * f) * (p.tam || 1) * (cel / 48 + 0.4), p.cor, 0.9 * f);
    }
  }

  ctx.globalAlpha = 1;
  defesaDesenharClima(ctx);
  defesaFxAlto(ctx);

  // Fantasma da torre que está sendo comprada (mouse)
  if (j.compra && j.hover) {
    const livre = defesaCelulaLivre(j.hover.col, j.hover.linha);
    const ok = livre && j.sucata >= DEFESA_TORRES[j.compra].custo;
    const atr = defesaAtributos(j.compra, 1);
    const gx = ox + (j.hover.col + 0.5) * cel;
    const gy = oy + (j.hover.linha + 0.5) * cel * k;

    ctx.fillStyle = ok ? "rgba(255,255,255,0.1)" : "rgba(255,84,112,0.12)";
    defesaElipseNoChao(ctx, gx, gy, atr.alcance * cel);
    ctx.fill();

    if (livre) defesaDesenharTorre(ctx, { tipo: j.compra, nivel: 1, ang: Math.PI / 2 }, gx, gy, cel, ok ? 0.7 : 0.35);
  }
}

// Célula tocada. Torres são desenhadas em pé e "invadem" a célula de trás: fora do modo de compra, tocar no corpo
// de uma torre escolhe essa torre.
function defesaCelulaDoPonteiro(evento) {
  const canvas = document.getElementById("defesaCanvas");

  if (!canvas || !canvas.getBoundingClientRect) return null;

  const j = defesaJogo;
  const caixa = canvas.getBoundingClientRect();
  const { cel, ox, oy } = j.tam;
  const k = DEFESA_VISTA.inclinacao;
  const px = (evento.clientX - caixa.left) * (caixa.width ? j.tam.w / caixa.width : 1);
  const py = (evento.clientY - caixa.top) * (caixa.height ? j.tam.h / caixa.height : 1);
  const col = Math.floor((px - ox) / cel);
  const linha = Math.floor((py - oy) / (cel * k));
  const noMapa = col >= 0 && linha >= 0 && col < j.colunas && linha < j.linhas;

  if (!j.compra && !(noMapa && defesaTorreEm(col, linha))) {
    let achada = null;

    for (const t of j.torres) {
      const gx = ox + t.x * cel;
      const gy = oy + t.y * cel * k;

      if (Math.abs(px - gx) <= cel * 0.4 && py >= gy - cel * 0.95 && py <= gy + cel * 0.12 && (!achada || t.y > achada.y)) achada = t;
    }

    if (achada) return { col: Math.floor(achada.x), linha: Math.floor(achada.y) };
  }

  return noMapa ? { col, linha } : null;
}

// Chão (achatado), base de energia e seta de entrada
function defesaDesenharCenario(ctx) {
  const j = defesaJogo;
  const { cel, ox, oy } = j.tam;
  const k = DEFESA_VISTA.inclinacao;
  const { segs } = j.caminho;
  const fundo = defesaFundo();
  const larguraDoMapa = cel * j.colunas;
  const alturaDoMapa = cel * j.linhas * k;

  if (fundo) {
    ctx.drawImage(fundo, ox, oy, larguraDoMapa, alturaDoMapa);
  } else {
    ctx.fillStyle = "#183324";
    ctx.fillRect(ox, oy, larguraDoMapa, alturaDoMapa);
  }

  // distância: o fundo do mapa fica um pouco enevoado, a frente nítida
  const nevoa = ctx.createLinearGradient(0, oy, 0, oy + alturaDoMapa);

  nevoa.addColorStop(0, "rgba(10,16,34,0.42)");
  nevoa.addColorStop(0.45, "rgba(10,16,34,0.08)");
  nevoa.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = nevoa;
  ctx.fillRect(ox, oy, larguraDoMapa, alturaDoMapa);

  // Base: plataforma no chão e cúpula de energia em pé, com brilho pulsante
  const fim = segs[segs.length - 1];
  const bx = ox + fim.x1 * cel;
  const by = oy + fim.y1 * cel * k;
  const pulso = 0.5 + 0.5 * Math.sin(j.relogio * 3);

  defesaNoChao(ctx, bx, by, () => {
    defesaSombraSuave(ctx, 3, 4, cel * 0.65, 0.5);
    defesaCirculo(ctx, 0, 0, cel * 0.46, "#2a3350", "#9fb4d8", Math.max(2, cel * 0.05));
    defesaCirculo(ctx, 0, 0, cel * 0.34, "#0e1424", "#37f2ff", Math.max(1.5, cel * 0.04));
  });

  const domo = cel * 0.3;

  defesaBrilho(ctx, bx, by - domo * 0.7, cel * (0.8 + pulso * 0.1), "#37f2ff", 0.3 + pulso * 0.25);
  ctx.fillStyle = defesaGradienteEsfera(ctx, bx, by - domo * 0.7, domo, "#37f2ff");
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.arc(bx, by - domo * 0.7, domo, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  defesaCirculo(ctx, bx, by - domo * 0.7, cel * 0.13, "#ffffff");

  // Entrada: seta vermelha deitada no chão onde os robôs surgem
  const ini = segs[0];
  const sx = ox + (ini.x0 + Math.cos(ini.ang) * 1.5) * cel;
  const sy = oy + (ini.y0 + Math.sin(ini.ang) * 1.5) * cel * k;
  const ang = ini.ang;

  defesaNoChao(ctx, sx, sy, () => {
    ctx.fillStyle = `rgba(255,84,112,${0.5 + pulso * 0.3})`;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * cel * 0.32, Math.sin(ang) * cel * 0.32);
    ctx.lineTo(Math.cos(ang + 2.4) * cel * 0.32, Math.sin(ang + 2.4) * cel * 0.32);
    ctx.lineTo(Math.cos(ang - 2.4) * cel * 0.32, Math.sin(ang - 2.4) * cel * 0.32);
    ctx.closePath();
    ctx.fill();
  });
}
