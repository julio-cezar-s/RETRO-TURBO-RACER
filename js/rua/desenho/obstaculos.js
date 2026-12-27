/* js/rua/desenho/obstaculos.js
   CORRE-CORRE: obstáculos, parte 1. A roda (usada pelos veículos), a função que escolhe o desenho de cada tipo de obstáculo
   e a tabela que liga o tipo ao seu desenho. Os desenhos em si ficam em obstaculos-calcada.js, obstaculos-pista.js e veiculos.js.
*/

// Roda de veículo vista de frente: pneu escuro e calota.
function ruaRoda(ctx, x, y, r) {
  ctx.fillStyle = "#111318";
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.42, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#8d93a3";
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.1, r * 0.17, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
}


// Desenha um obstáculo na posição certa da perspectiva: sombra no chão e depois o desenho do seu tipo.
// Cada desenho recebe b (ponto na tela), w e h (largura e altura em pixels) e u (pixels por metro).
function ruaDesenharObstaculo(ctx, o, e) {
  const j = ruaJogo;
  const z = o.s - e.dist;
  const x = ruaXDaPista(o.pista);
  const b = ruaPonto(x, z - o.prof / 2);
  const u = b.p * j.S;
  const w = o.larg * u;
  const h = o.alt * u;

  if (b.p < 0.04) return;      // longe demais: nem aparece ainda

  ruaSombra(ctx, b.x, b.y, w * 0.75);

  const desenho = RUA_DESENHO_DO_OBSTACULO[o.tipo] || ruaObstaculoCaminhao;

  desenho(ctx, o, e, b, w, h, u);
}

// Tipo do obstáculo -> função que o desenha (o caminhão é o desenho padrão)
const RUA_DESENHO_DO_OBSTACULO = {
  lixeira: ruaObstaculoLixeira,
  pedestre: ruaObstaculoPedestre,
  poste: ruaObstaculoPoste,
  carro: ruaObstaculoCarro,
  barreira: ruaObstaculoBarreira,
  buraco: ruaObstaculoBuraco,
  moto: ruaObstaculoMoto,
  caminhao: ruaObstaculoCaminhao,
};
