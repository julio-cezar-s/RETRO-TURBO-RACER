/* js/labirinto/jogo/desenho.js
   LABIRINTO SOMBRIO: desenhar um quadro: o mundo em 3D (js/labirinto/motor.js) e o HUD por cima (chaves, bateria, avisos, vinheta de medo).
*/

// ----- Desenho -----

// Intensidade da lanterna (0 a 1) conforme a bateria e o piscar.
function labLuzDaLanterna(j) {
  if (!j.lanterna) return 0.0;

  const carga = Math.min(1, 0.32 + (j.bateria / LAB.lanterna.bateriaMax) * 0.68);

  return carga * j.piscar;
}

// Desenha um quadro: o mundo em 3D (motor.js) e o HUD por cima.
function labDesenharQuadro() {
  const j = labJogo;
  const canvas = document.getElementById("labCanvas");

  if (!canvas || !j.mapa || !j.tex) return;

  labMotorPreparar(canvas, j.largura, j.altura);

  const figuras = [];
  const m = j.monstro;

  for (const k of j.mapa.chaves) {
    if (!k.pego) figuras.push({ x: k.x, y: k.y, fig: j.figuras.chave, alt: 0.2, z: 0.3 + Math.sin(j.tempo * 2.2 + k.x) * 0.03, brilho: 0.25 + Math.sin(j.tempo * 4) * 0.15 });
  }

  for (const p of j.mapa.pilhas) {
    if (!p.pego) figuras.push({ x: p.x, y: p.y, fig: j.figuras.pilha, alt: 0.18, z: 0.02, luminoso: false });
  }

  figuras.push(...labFigurasDasIscas(j));

  if (m) figuras.push({ x: m.x, y: m.y, fig: j.figuras.criatura, alt: 0.98 + Math.sin(j.tempo * 1.7) * 0.015, z: 0, claridade: j.estado === "susto" ? 0.5 : 0.1 });

  let balanco = j.balanco;
  let luz = labLuzDaLanterna(j);

  if (j.estado === "susto") {
    balanco = (Math.random() - 0.5) * 3.2;
    luz = Math.random() < 0.5 ? 1.6 : 0.5;
  }

  labRenderizar({ mapa: j.mapa, x: j.x, y: j.y, ang: j.ang, balanco, olho: 0.5 + j.z * LAB.pulo.efeitoNaCamera, lanterna: luz, tex: j.tex, figuras, moveis: j.mapa.moveis, modelosDeMoveis: j.modelosDeMoveis, tempo: j.tempo });

  labDesenharHud();
}

let labVinhetaCache = { w: 0, h: 0, grad: null };

// Desenha o HUD por cima do mundo: vinheta escura, pulso vermelho do medo, granulado de filme, chaves e a mensagem de aviso.
function labDesenharHud() {
  const j = labJogo;
  const camada = document.getElementById("labHudCanvas");

  if (!camada || !camada.getContext) return;

  const g = camada.getContext("2d");
  const dpr = j.dpr;
  const cw = camada.width / dpr;
  const ch = camada.height / dpr;

  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, cw, ch);

  // vinheta escura nas bordas (mais forte com a lanterna apagada)
  if (labVinhetaCache.w !== cw || labVinhetaCache.h !== ch) {
    const grad = g.createRadialGradient(cw / 2, ch * 0.54, Math.min(cw, ch) * 0.28, cw / 2, ch * 0.54, Math.hypot(cw, ch) * 0.58);

    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(0,0,0,0.5)");
    labVinhetaCache = { w: cw, h: ch, grad };
  }

  g.fillStyle = labVinhetaCache.grad;
  g.fillRect(0, 0, cw, ch);

  labDesenharFresta(g, cw, ch, j);

  // pulso vermelho do medo (acompanha o batimento)
  const pulso = j.perigo * (0.35 + 0.65 * Math.max(0, Math.sin(j.tempo * (5 + j.perigo * 7))));

  if (pulso > 0.02) {
    const v = g.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.25, cw / 2, ch / 2, Math.hypot(cw, ch) * 0.6);

    v.addColorStop(0, "rgba(120,0,0,0)");
    v.addColorStop(1, `rgba(150,0,0,${(pulso * 0.55).toFixed(3)})`);
    g.fillStyle = v;
    g.fillRect(0, 0, cw, ch);
  }

  if (j.estado === "susto") {
    // o rosto enche a tela, treme e pisca em vermelho
    const t = Math.max(0, Math.min(1, 1 - j.susto / 1.15));
    const rosto = j.figuras && j.figuras.rosto;

    if (rosto && Math.random() > 0.12) {
      const altura = ch * (0.7 + t * 0.9);
      const largura = altura * (rosto.width / rosto.height);
      const tremor = 6 + t * 14;

      g.globalAlpha = Math.min(1, t * 6);
      g.drawImage(rosto, cw / 2 - largura / 2 + (Math.random() - 0.5) * tremor, ch * 0.48 - altura / 2 + (Math.random() - 0.5) * tremor, largura, altura);
      g.globalAlpha = 1;
    }

    g.fillStyle = `rgba(170,0,0,${(0.18 + Math.random() * 0.3).toFixed(2)})`;
    g.fillRect(0, 0, cw, ch);

    return;
  }

  // granulado de filme (muito leve)
  g.fillStyle = "rgba(255,255,255,0.025)";

  for (let i = 0; i < 40; i++) g.fillRect(Math.random() * cw, Math.random() * ch, 1.5, 1.5);

  const fonte = "ui-monospace, Menlo, Consolas, monospace";
  const pad = 12;
  const largBarra = Math.min(150, cw * 0.32);

  g.textBaseline = "top";
  g.textAlign = "left";
  g.font = `bold 13px ${fonte}`;
  g.fillStyle = "rgba(230,220,200,0.9)";
  g.fillText(traduzir("hud.nivel", { n: j.nivel }), pad, pad);

  const barra = (y, valor, cor, rotulo) => {
    g.fillStyle = "rgba(0,0,0,0.55)";
    g.fillRect(pad, y, largBarra, 8);
    g.fillStyle = cor;
    g.fillRect(pad, y, largBarra * Math.max(0, Math.min(1, valor)), 8);
    g.strokeStyle = "rgba(255,255,255,0.25)";
    g.strokeRect(pad + 0.5, y + 0.5, largBarra - 1, 7);
    g.font = `11px ${fonte}`;
    g.fillStyle = "rgba(230,220,200,0.75)";
    g.fillText(rotulo, pad + largBarra + 8, y - 1);
  };

  barra(pad + 22, j.bateria / LAB.lanterna.bateriaMax, j.bateria < LAB.lanterna.fracaAbaixoDe ? "#d9482b" : "#e8c95a", traduzir("labirinto.lanterna"));
  barra(pad + 38, j.folego / LAB.jogador.folegoMax, j.exausto ? "#b03a2e" : "#6bb0d6", traduzir("labirinto.folego"));

  g.fillStyle = "rgba(230,220,200,0.8)";
  g.font = `11px ${fonte}`;
  g.fillText(traduzir("labirinto.iscas", { n: j.iscas }), pad, pad + 54);

  // chaves
  const total = j.chavesTotal;
  const x0 = cw / 2 - (total * 26) / 2;

  for (let i = 0; i < total; i++) {
    const cx = x0 + i * 26 + 13;
    const cy = pad + 10;
    const ativa = i < j.chaves;

    g.strokeStyle = ativa ? "#f2c94c" : "rgba(255,255,255,0.28)";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(cx - 4, cy, 4.5, 0, Math.PI * 2);
    g.moveTo(cx, cy);
    g.lineTo(cx + 9, cy);
    g.moveTo(cx + 6, cy);
    g.lineTo(cx + 6, cy + 4);
    g.moveTo(cx + 9, cy);
    g.lineTo(cx + 9, cy + 3);
    g.stroke();
  }

  g.lineWidth = 1;

  // mensagem
  if (j.mensagem) {
    const alfa = Math.min(1, j.mensagem.resta / 0.5);

    g.textAlign = "center";
    g.font = `bold ${cw < 520 ? 15 : 18}px ${fonte}`;
    g.fillStyle = `rgba(0,0,0,${(0.6 * alfa).toFixed(2)})`;
    g.fillText(j.mensagem.texto(), cw / 2 + 1, ch * 0.2 + 1);
    g.fillStyle = `rgba(245,235,210,${alfa.toFixed(2)})`;
    g.fillText(j.mensagem.texto(), cw / 2, ch * 0.2);
  }
}
