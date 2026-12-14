/* js/tiro/motor.js
   MOTOR 3D (raycasting): desenha paredes, piso, teto e os "sprites" (inimigos e itens) de um ponto de vista
   em primeira pessoa. Só desenha: não muda o estado do jogo.
*/

let tiroProfundidade = [];    // distância da parede em cada coluna (para esconder sprites atrás delas)

function tiroDirecao(jogo) {
  return { x: Math.cos(jogo.ang), y: Math.sin(jogo.ang) };
}

// Plano da câmera (perpendicular à direção, para a direita). Telas estreitas (celular em pé) enxergam menos de lado.
function tiroPlano(jogo, largura, altura) {
  const proporcao = largura / altura;
  const comprimento = TIRO.fovBase * Math.max(0.5, Math.min(1.3, proporcao / 1.78));

  return { x: -Math.sin(jogo.ang) * comprimento, y: Math.cos(jogo.ang) * comprimento };
}

function tiroDesenharCenario(ctx, W, H, deslocamento) {
  const meio = Math.round(H / 2 + deslocamento);

  // Teto: escuro no alto, mais claro perto do horizonte
  const teto = ctx.createLinearGradient(0, 0, 0, meio);

  teto.addColorStop(0, "#05060f");
  teto.addColorStop(1, "#1b1d3a");
  ctx.fillStyle = teto;
  ctx.fillRect(0, 0, W, meio);

  // Piso: claro perto do horizonte (longe), escuro embaixo (perto)... visto de cima fica o contrário; aqui o
  // degradê imita a luz do corredor
  const piso = ctx.createLinearGradient(0, meio, 0, H);

  piso.addColorStop(0, "#14152a");
  piso.addColorStop(1, "#33343f");
  ctx.fillStyle = piso;
  ctx.fillRect(0, meio, W, H - meio);
}

function tiroDesenharParedes(ctx, W, H, jogo, deslocamento) {
  const dir = tiroDirecao(jogo);
  const plano = tiroPlano(jogo, W, H);
  const texturas = tiroCriarTexturas();

  tiroProfundidade.length = W;

  for (let x = 0; x < W; x++) {
    const camera = (2 * x) / W - 1;
    const raioX = dir.x + plano.x * camera;
    const raioY = dir.y + plano.y * camera;

    let mapaX = Math.floor(jogo.x);
    let mapaY = Math.floor(jogo.y);
    const deltaX = raioX === 0 ? 1e30 : Math.abs(1 / raioX);
    const deltaY = raioY === 0 ? 1e30 : Math.abs(1 / raioY);
    const passoX = raioX < 0 ? -1 : 1;
    const passoY = raioY < 0 ? -1 : 1;
    let ladoX = raioX < 0 ? (jogo.x - mapaX) * deltaX : (mapaX + 1 - jogo.x) * deltaX;
    let ladoY = raioY < 0 ? (jogo.y - mapaY) * deltaY : (mapaY + 1 - jogo.y) * deltaY;
    let lado = 0;
    let tipo = 0;
    let passos = 0;

    while (!tipo && passos++ < 80) {
      if (ladoX < ladoY) {
        ladoX += deltaX;
        mapaX += passoX;
        lado = 0;
      } else {
        ladoY += deltaY;
        mapaY += passoY;
        lado = 1;
      }

      tipo = tiroParedeEm(mapaX, mapaY);
    }

    const perpendicular = Math.max(0.05, lado === 0 ? ladoX - deltaX : ladoY - deltaY);

    tiroProfundidade[x] = perpendicular;

    const altura = H / perpendicular;
    const topo = Math.round((H - altura) / 2 + deslocamento);
    const textura = texturas[tipo];

    if (textura) {
      let ondeBateu = lado === 0 ? jogo.y + perpendicular * raioY : jogo.x + perpendicular * raioX;

      ondeBateu -= Math.floor(ondeBateu);

      let texX = Math.floor(ondeBateu * TIRO_TEXTURA);

      if ((lado === 0 && raioX > 0) || (lado === 1 && raioY < 0)) texX = TIRO_TEXTURA - texX - 1;

      ctx.drawImage(textura, texX, 0, 1, TIRO_TEXTURA, x, topo, 1, Math.ceil(altura));
    } else {
      ctx.fillStyle = TIRO_COR_DA_PAREDE[tipo] || "#888";
      ctx.fillRect(x, topo, 1, Math.ceil(altura));
    }

    // Sombra: mais longe = mais escuro; as paredes de lado ficam um pouco mais escuras
    const escuridao = Math.min(0.88, perpendicular / 15 + (lado ? 0.22 : 0));

    ctx.fillStyle = `rgba(0,0,0,${escuridao.toFixed(3)})`;
    ctx.fillRect(x, topo, 1, Math.ceil(altura));
  }
}

// Lista de tudo o que é desenhado como sprite: inimigos (vivos e morrendo) e itens
function tiroListaDeSprites(jogo) {
  const lista = [];

  for (const i of jogo.itens) lista.push({ x: i.x, y: i.y, tipo: i.tipo, quadro: 0, ferido: false, escala: 0.4, elevacao: 0, alfa: 1 });

  for (const e of jogo.inimigos) {
    const parametros = TIRO.inimigos[e.tipo];
    const morrendo = e.estado === "morrendo";
    const progresso = morrendo ? Math.min(1, e.tempoDeMorte / TIRO.morte) : 0;
    let quadro = Math.floor(e.fase * 2) % 2;

    if (morrendo) quadro = 3;
    else if (e.estado === "golpe" || e.estado === "mirando") quadro = 2;

    lista.push({
      x: e.x,
      y: e.y,
      tipo: e.tipo,
      quadro,
      ferido: e.ferido > 0 && !morrendo,
      escala: parametros.escala * (morrendo ? 1 - progresso * 0.5 : 1),
      elevacao: parametros.elevacao,
      alfa: morrendo ? 1 - progresso : 1,
    });
  }

  return lista;
}

function tiroDesenharSprites(ctx, W, H, jogo, deslocamento) {
  const dir = tiroDirecao(jogo);
  const plano = tiroPlano(jogo, W, H);
  const determinante = plano.x * dir.y - dir.x * plano.y;
  const lista = tiroListaDeSprites(jogo);

  if (!lista.length || Math.abs(determinante) < 1e-9) return;

  const inverso = 1 / determinante;

  for (const s of lista) {
    const relX = s.x - jogo.x;
    const relY = s.y - jogo.y;

    s.transformX = inverso * (dir.y * relX - dir.x * relY);
    s.transformY = inverso * (-plano.y * relX + plano.x * relY);
    s.distancia = relX * relX + relY * relY;
  }

  // Do mais longe para o mais perto
  lista.sort((a, b) => b.distancia - a.distancia);

  for (const s of lista) {
    if (s.transformY <= 0.15) continue;

    const telaX = Math.floor((W / 2) * (1 + s.transformX / s.transformY));
    const alturaCheia = H / s.transformY;
    const altura = Math.abs(alturaCheia * s.escala);
    const largura = altura;
    // pés no chão: a linha do chão fica a meia altura da parede abaixo do horizonte
    const chao = H / 2 + alturaCheia / 2 + deslocamento - alturaCheia * s.elevacao;
    const topo = Math.floor(chao - altura);
    const inicio = Math.max(0, Math.floor(telaX - largura / 2));
    const fim = Math.min(W - 1, Math.floor(telaX + largura / 2));

    if (fim < inicio) continue;

    const desenho = tiroSprite(s.tipo, s.quadro, s.ferido);
    ctx.globalAlpha = s.alfa;

    for (let coluna = inicio; coluna <= fim; coluna++) {
      if (s.transformY >= tiroProfundidade[coluna]) continue;

      const texX = Math.min(TIRO_SPRITE - 1, Math.floor(((coluna - (telaX - largura / 2)) * TIRO_SPRITE) / largura));

      ctx.drawImage(desenho, texX, 0, 1, TIRO_SPRITE, coluna, topo, 1, Math.ceil(altura));
    }

    ctx.globalAlpha = 1;
  }
}

function tiroRenderizarMundo(ctx, W, H, jogo) {
  // Balanço de quem anda: sobe e desce um pouco
  const deslocamento = Math.sin(jogo.passo * 9) * Math.min(1, jogo.andando) * (H / 90);

  tiroDesenharCenario(ctx, W, H, deslocamento);
  tiroDesenharParedes(ctx, W, H, jogo, deslocamento);
  tiroDesenharSprites(ctx, W, H, jogo, deslocamento);
}
