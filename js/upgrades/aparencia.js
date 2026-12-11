/* js/upgrades/aparencia.js
   Oficina (4.5.0): o visual do carro com pintura, rodas e neon escolhidos.

   carroComAparencia(carro) devolve o MESMO objeto de carro do catálogo, só que com a paleta da
   pintura escolhida e com "rodas" e "neon" preenchidos. Quem desenha (desenharCarroCompleto) não
   precisa saber de upgrades: recebe um carro e pronto. O resultado é guardado em cache, então
   chamar a cada quadro não custa nada.
*/

const cacheDeAparencia = new Map();

// escolha opcional: { pintura, roda, neon } (a tela da oficina usa para mostrar antes de comprar);
// sem ela vale o que está em uso no carro.
function carroComAparencia(carro, escolha = null) {
  const dados = dadosDoCarro(carro.id);
  const pintura = escolha?.pintura ?? dados.pintura;
  const roda = escolha?.roda ?? dados.roda;
  const neon = escolha?.neon ?? dados.neon;

  const chave = `${carro.id}|${pintura}|${roda}|${neon}`;

  if (cacheDeAparencia.has(chave)) return cacheDeAparencia.get(chave);

  const op = opcaoDeAparencia("pintura", pintura);
  const paleta = op && op.cor ? montarPaleta(op.cor, op.luzes) : carro.paleta;

  const visual = {
    ...carro,
    paleta,
    rodas: opcaoDeAparencia("roda", roda)?.cor || null,
    neon: opcaoDeAparencia("neon", neon)?.rgb || null,
  };

  cacheDeAparencia.set(chave, visual);

  return visual;
}

// Luz do neon embaixo do carro: um brilho largo no asfalto e uma faixa mais forte rente ao chão.
// (x, y, w, h) é a caixa do carro, a mesma de desenharCarroCompleto.
function desenharNeonDoCarro(c, x, y, w, h, rgb, turbo = false) {
  if (!rgb) return;

  const cx = x + w / 2;
  const cy = y + h * 0.93;
  const forca = turbo ? 1.25 : 1;

  c.save();
  c.globalCompositeOperation = "lighter";

  const halo = c.createRadialGradient(cx, cy, 0, cx, cy, w * 0.78);
  halo.addColorStop(0, `rgba(${rgb},${0.55 * forca})`);
  halo.addColorStop(0.55, `rgba(${rgb},${0.2 * forca})`);
  halo.addColorStop(1, `rgba(${rgb},0)`);

  c.fillStyle = halo;
  c.beginPath();
  c.ellipse(cx, cy, w * 0.78, h * 0.15, 0, 0, Math.PI * 2);
  c.fill();

  // Faixa de luz rente ao chão, sob o para-choque
  c.fillStyle = `rgba(${rgb},${0.65 * forca})`;
  c.beginPath();
  c.roundRect(x + w * 0.14, y + h * 0.955, w * 0.72, Math.max(1.5, h * 0.022), h * 0.011);
  c.fill();

  c.restore();
}

// Faixa colorida nas laterais de um pneu (wx = canto esquerdo do pneu), por cima do desenho padrão
function desenharFaixaDaRoda(c, wx, y, w, h, cor) {
  if (!cor) return;

  c.save();
  c.strokeStyle = cor;
  c.lineWidth = Math.max(1.2, w * 0.011);
  c.shadowColor = cor;
  c.shadowBlur = w * 0.05;
  c.lineCap = "round";

  [0.016, 0.154].forEach((fx) => {
    c.beginPath();
    c.moveTo(wx + w * fx, y + h * 0.5);
    c.lineTo(wx + w * fx, y + h * 0.84);
    c.stroke();
  });

  c.restore();
}
