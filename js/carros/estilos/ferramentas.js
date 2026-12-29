/* js/carros/estilos/ferramentas.js
   ESTILOS DE CARRO (4.6.0), ferramentas comuns: o que todos os estilos usam (marcar polígono, degradês do corpo, do vidro e
   do cromo, placa, escape redondo e luz redonda).

   Cada carro tem um "estilo" (carros/catalogo.js) com uma carroceria PRÓPRIA, vista de trás:
     esportivo  Rubro      o desenho original (player-carroceria.js e player-detalhes.js, intocados)
     classico   Cobalto    coupé clássico: quadris arredondados, cabine alta, parachoque cromado, lanternas redondas
     cunha      Solar      supercarro em cunha: baixo, de arestas vivas, tampa do motor com venezianas, lanternas em Y
     muscular   Viper      muscle car: ombros largos, vidro traseiro reto, painel preto com 4 lanternas, escapes grossos
     hiper      Fantasma   hiper-esportivo: formas curvas, metade de baixo em carbono, espinha central e barra de luz
     furtivo    Noturno    furtivo facetado: painéis angulares, lanterna em fenda e escape central

   São formas ORIGINAIS (nenhuma marca, logotipo ou modelo real é copiado). Todos cabem na mesma caixa
   do carro (x, y, w, h), então a hitbox (84% da largura) e a física NÃO mudam com o estilo.
   A paleta (carro.paleta) continua mandando nas cores: a pintura da oficina vale para todos os estilos.

   Cada estilo desenha o carro SEM as rodas/sombra (drawPlayerBase, que é comum) e informa onde ficam
   as lanternas (para o brilho) e os escapes (para as chamas do turbo), em frações da caixa.

   Arquivos (pasta js/carros/estilos/, desde a 4.58.3): ferramentas · classico · cunha · muscular · hiper · furtivo · tabela.
   Cada estilo é uma função principal que chama partes menores (carroceria, vidro, lanternas...), passando as variáveis
   comuns (p, l, X, Y...) por um objeto P.
*/

function marcarPontos(c, x, y, w, h, pontos) {
  c.beginPath();

  pontos.forEach(([fx, fy], i) => {
    if (i === 0) c.moveTo(x + w * fx, y + h * fy);
    else c.lineTo(x + w * fx, y + h * fy);
  });

  c.closePath();
}

// Degradê horizontal do corpo: escuro nas bordas e claro no centro (o mesmo do Rubro)
function degradeDoCorpo(c, x, y, w, p) {
  const g = c.createLinearGradient(x, y, x + w, y);

  g.addColorStop(0, p.corpo[0]);
  g.addColorStop(0.10, p.corpo[1]);
  g.addColorStop(0.24, p.corpo[2]);
  g.addColorStop(0.42, p.corpo[3]);
  g.addColorStop(0.50, p.corpo[4]);
  g.addColorStop(0.58, p.corpo[3]);
  g.addColorStop(0.76, p.corpo[2]);
  g.addColorStop(0.90, p.corpo[1]);
  g.addColorStop(1, p.corpo[0]);

  return g;
}

function degradeDoVidro(c, y, h, de, ate) {
  const g = c.createLinearGradient(0, y + h * de, 0, y + h * ate);

  g.addColorStop(0, "#263f55");
  g.addColorStop(0.3, "#0d2639");
  g.addColorStop(1, "#02080f");

  return g;
}

function degradeDeCromo(c, x, y0, y1) {
  const g = c.createLinearGradient(x, y0, x, y1);

  g.addColorStop(0, "#f7fafd");
  g.addColorStop(0.35, "#9ea8b6");
  g.addColorStop(0.6, "#4b5361");
  g.addColorStop(1, "#c9d1db");

  return g;
}

function desenharPlacaDoEstilo(c, x, y, w, h, fx, fy, fw, fh) {
  c.fillStyle = "#11151d";
  c.beginPath();
  c.roundRect(x + w * fx, y + h * fy, w * fw, h * fh, 2);
  c.fill();

  c.fillStyle = "#aeb8c5";
  c.fillRect(x + w * (fx + fw * 0.2), y + h * (fy + fh * 0.5), w * fw * 0.6, h * 0.012);
}

function desenharEscapeRedondo(c, cx, cy, raio) {
  const g = c.createRadialGradient(cx - raio * 0.3, cy - raio * 0.3, 0, cx, cy, raio);

  g.addColorStop(0, "#dfe5ec");
  g.addColorStop(0.55, "#4a5361");
  g.addColorStop(1, "#0b0e14");

  c.fillStyle = g;
  c.beginPath();
  c.arc(cx, cy, raio, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = "#05070b";
  c.beginPath();
  c.arc(cx, cy, raio * 0.66, 0, Math.PI * 2);
  c.fill();

  c.strokeStyle = "#d3dae2";
  c.lineWidth = 0.8;
  c.beginPath();
  c.arc(cx, cy, raio, 0, Math.PI * 2);
  c.stroke();
}

function desenharLuzRedonda(c, cx, cy, raio, l) {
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
}
