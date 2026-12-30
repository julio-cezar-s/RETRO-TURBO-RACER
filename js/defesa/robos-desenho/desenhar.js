/* js/defesa/robos-desenho/desenhar.js
   Ponto de entrada do desenho dos robôs: monta o contexto comum, chama o desenho do tipo e depois os efeitos e a barra de vida.
   ROBÔS EM PÉ (câmera inclinada, 4.42.0), vistos de lado/de frente. O desenho é feito num sistema local com a origem nos
   PÉS do robô (y negativo sobe) e o robô "olhando" para +x; quando anda para a esquerda o desenho é espelhado, e
   quando anda para cima ou para baixo na tela aparece de frente (olhos no meio).
*/

// Altura aproximada de cada robô (em raios), para a barra de vida
const DEFESA_ALTURA_DOS_ROBOS = { batedor: 2.6, zangao: 2.4, soldado: 2.8, tanque: 2.5, chefe: 3.3, escudeiro: 2.8, curandeiro: 2.8, fantasma: 2.9, divisor: 2.3, filhote: 2.1 };

// Desenha um robô na tela (r = robô, cel = tamanho da célula, ox/oy = deslocamento do mapa).
function defesaDesenharRobo(ctx, r, cel, ox, oy) {
  const modelo = DEFESA_ROBOS[r.tipo];
  const k = DEFESA_VISTA.inclinacao;
  const t = defesaJogo.relogio;
  const x = ox + r.x * cel;
  const y = oy + r.y * cel * k;
  const rad = modelo.raio * cel;
  const frio = r.lentoTempo > 0;
  const cor = r.cor || modelo.cor;
  const olho = frio ? "#bff0ff" : "#ff2e63";
  const passo = r.d * 3.2 + r.fase;
  const cosA = Math.cos(r.ang);
  const lado = cosA < 0 ? -1 : 1;
  const frontal = Math.abs(cosA) < 0.35 ? 0 : 1;          // andando para cima/baixo: olhos no meio
  const voa = Boolean(modelo.voa);
  const altura = voa ? rad * (1.2 + 0.12 * Math.sin(t * 5 + r.fase)) : 0;
  const trote = voa ? 0 : Math.abs(Math.sin(passo)) * rad * 0.07;

  // sombra no chão (menor e mais fraca para quem voa)
  defesaNoChao(ctx, x, y, () => {
    if (voa) defesaSombraSuave(ctx, 0, 0, rad * 0.9, 0.32);
    else defesaSombraSuave(ctx, rad * 0.1, rad * 0.1, rad * 1.5, 0.55);
  });

  ctx.save();
  ctx.globalAlpha = r.oculto ? 0.2 + 0.08 * Math.sin(t * 14) : modelo.furtivo ? 0.9 : 1;     // furtivo: some e reaparece
  ctx.translate(x, y);
  ctx.scale(lado, 1);
  defesaRotacao = 0;

  const ex = frontal ? 1 : 0;                              // 1: olhos para a frente (+x), 0: de frente para quem joga

  // contexto comum entregue às funções de cada tipo
  const c = { modelo, k, t, x, y, rad, frio, cor, olho, passo, cosA, lado, frontal, voa, altura, trote, ex, cel, ox, oy };

  if (r.tipo === "batedor") defesaRoboBatedor(ctx, r, c);
  else if (r.tipo === "zangao") defesaRoboZangao(ctx, r, c);
  else if (r.tipo === "soldado") defesaRoboSoldado(ctx, r, c);
  else if (r.tipo === "tanque") defesaRoboTanque(ctx, r, c);
  else if (r.tipo === "escudeiro" || r.tipo === "curandeiro") defesaRoboApoio(ctx, r, c);
  else if (r.tipo === "fantasma") defesaRoboFantasma(ctx, r, c);
  else if (r.tipo === "divisor") defesaRoboDivisor(ctx, r, c);
  else if (r.tipo === "filhote") defesaRoboFilhote(ctx, r, c);
  else defesaRoboChefe(ctx, r, c);


  ctx.restore();
  ctx.globalAlpha = 1;
  defesaRotacao = 0;

  const centro = y - altura - rad * 1.1;

  c.centro = centro;
  defesaRoboEfeitos(ctx, r, c);
  defesaRoboBarraDeVida(ctx, r, c);
}
