/* js/defesa/torres-desenho/desenhar.js
   TORRES EM PÉ (câmera inclinada, 4.42.0). (x, y) é o ponto do chão onde a torre está. A torre tem pedestal (cilindro),
   cabeça redonda e cano(s) que apontam para o alvo; o cano é projetado na tela (um cano apontado para a frente fica curto).
   A aparência muda a cada nível: 1 simples, 2 blindada com anel e canos reforçados, 3 dourada com brilho.
   Ponto de entrada: monta o contexto comum e chama a base, o desenho do tipo, os enfeites e os estados.
*/

// Desenha uma torre em pé no ponto (x, y) do chão.
function defesaDesenharTorre(ctx, t, x, y, cel, alpha = 1) {
  const k = DEFESA_VISTA.inclinacao;
  const dados = DEFESA_TORRES[t.tipo];
  const n = t.nivel || 1;
  const tempo = defesaJogo.relogio;
  const recuo = (t.coice || 0) * cel * 0.5;
  const cor = dados.cor;
  const ouro = "#ffd23f";
  const ang = t.ang;
  const paraTras = Math.sin(ang) < 0;          // cano apontando para o fundo do mapa: fica atrás da cabeça
  const alturaPedestal = cel * (0.2 + 0.035 * (n - 1));
  const raio = cel * 0.34;

  ctx.globalAlpha = alpha;

  const cx = x;
  const cy = y - alturaPedestal - cel * 0.12;          // centro da cabeça

  // contexto comum entregue às partes
  const c = { k, dados, n, tempo, recuo, cor, ouro, ang, paraTras, alturaPedestal, raio, x, y, cel, cx, cy };

  defesaTorreBase(ctx, t, c);

  if (t.tipo === "gelo") defesaTorreGelo(ctx, t, c);
  else if (t.tipo === "laser") defesaTorreLaser(ctx, t, cx, cy, cel, n, cor);
  else if (t.tipo === "tesla") defesaTorreTesla(ctx, t, cx, cy, cel, n, cor);
  else if (t.tipo === "chama") defesaTorreChama(ctx, t, cx, cy, cel, n, cor, recuo);
  else if (t.tipo === "apoio") defesaTorreApoio(ctx, t, cx, cy, cel, n, cor);
  else defesaTorreArma(ctx, t, c);

  defesaTorreEnfeites(ctx, t, c);
  defesaTorreEstados(ctx, t, c);

  ctx.globalAlpha = 1;
}
