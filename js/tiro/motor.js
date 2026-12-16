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

// Cor da névoa (azul-noite): paredes, piso, teto e inimigos distantes se misturam com ela
const TIRO_NEVOA = { r: 5, g: 8, b: 18 };

let tiroBufferDePiso = null;

// 41 degraus de sombra prontos (evita montar um texto de cor por coluna a cada quadro)
const tiroSombras = [];

for (let n = 0; n <= 40; n++) tiroSombras.push(`rgba(${TIRO_NEVOA.r},${TIRO_NEVOA.g},${TIRO_NEVOA.b},${(n / 40).toFixed(3)})`);

// Piso e teto texturizados, em perspectiva (lançamento de raios por linha), na metade da resolução e depois
// esticados e suavizados: barato e com visual de piso de verdade. Devolve false se o navegador não deixar.
function tiroDesenharPisoETeto(ctx, W, H, jogo, deslocamento) {
  const tex = tiroCriarTexturasDePiso();

  if (!tex.piso || !tex.teto) return false;

  const W2 = Math.ceil(W / 2);
  const H2 = Math.ceil(H / 2);

  if (!tiroBufferDePiso || tiroBufferDePiso.w !== W2 || tiroBufferDePiso.h !== H2) {
    const tela = tiroNovaTela(W2, H2);
    const c2 = tela.getContext("2d");
    const img = c2 && c2.createImageData ? c2.createImageData(W2, H2) : null;

    if (!img || !img.data) return false;

    tiroBufferDePiso = { w: W2, h: H2, tela, c2, img };
  }

  const { img, c2, tela } = tiroBufferDePiso;
  const d = img.data;
  const dir = tiroDirecao(jogo);
  const plano = tiroPlano(jogo, W, H);
  const esqX = dir.x - plano.x;
  const esqY = dir.y - plano.y;
  const difX = (dir.x + plano.x) - esqX;
  const difY = (dir.y + plano.y) - esqY;
  const meio = H / 2 + deslocamento;
  const flash = jogo.clarao > 0 ? (0.4 * jogo.clarao) / 0.07 : 0;
  const T = TIRO_TEXTURA;

  for (let y2 = 0; y2 < H2; y2++) {
    const p = y2 * 2 + 1 - meio;
    const ehPiso = p > 0;
    const ap = Math.abs(p);
    let desvio = y2 * W2 * 4;

    if (ap < 1.5) {
      for (let x2 = 0; x2 < W2; x2++, desvio += 4) {
        d[desvio] = 8; d[desvio + 1] = 11; d[desvio + 2] = 24; d[desvio + 3] = 255;
      }

      continue;
    }

    const dist = (0.5 * H) / ap;
    const passoX = (dist * difX) / W2;
    const passoY = (dist * difY) / W2;
    let fx = jogo.x + dist * esqX;
    let fy = jogo.y + dist * esqY;
    let luz = Math.max(0.05, 1 - dist / 15);

    luz = Math.min(1, luz + flash / (1 + dist * 0.5));

    if (!ehPiso) luz *= 0.92;

    const fr = TIRO_NEVOA.r * (1 - luz);
    const fg = TIRO_NEVOA.g * (1 - luz);
    const fb = TIRO_NEVOA.b * (1 - luz);
    const tabela = ehPiso ? tex.piso : tex.teto;

    for (let x2 = 0; x2 < W2; x2++, desvio += 4) {
      const tx = ((fx - Math.floor(fx)) * T) | 0;
      const ty = ((fy - Math.floor(fy)) * T) | 0;
      const i = (ty * T + tx) * 4;

      d[desvio] = tabela[i] * luz + fr;
      d[desvio + 1] = tabela[i + 1] * luz + fg;
      d[desvio + 2] = tabela[i + 2] * luz + fb;
      d[desvio + 3] = 255;
      fx += passoX;
      fy += passoY;
    }
  }

  c2.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(tela, 0, 0, W2, H2, 0, 0, W, H);

  return true;
}

function tiroDesenharCenario(ctx, W, H, jogo, deslocamento) {
  if (tiroDesenharPisoETeto(ctx, W, H, jogo, deslocamento)) return;

  // Sem permissão para ler pixels: teto e piso em degradê
  const meio = Math.round(H / 2 + deslocamento);
  const teto = ctx.createLinearGradient(0, 0, 0, meio);

  teto.addColorStop(0, "#05060f");
  teto.addColorStop(1, "#1b1d3a");
  ctx.fillStyle = teto;
  ctx.fillRect(0, 0, W, meio);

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
  const flash = jogo.clarao > 0 ? (0.4 * jogo.clarao) / 0.07 : 0;

  ctx.imageSmoothingEnabled = true;
  tiroProfundidade.length = W;

  let ultimoNivel = -1;

  // Telas muito largas: colunas de 2 px (metade das chamadas de desenho, ainda o dobro da nitidez de antes)
  const faixa = W > 900 ? 2 : 1;

  for (let x = 0; x < W; x += faixa) {
    const camera = (2 * (x + faixa / 2)) / W - 1;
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

    for (let k = 0; k < faixa; k++) tiroProfundidade[x + k] = perpendicular;

    const altura = H / perpendicular;
    const topo = Math.round((H - altura) / 2 + deslocamento);
    const textura = texturas[tipo];

    if (textura) {
      let ondeBateu = lado === 0 ? jogo.y + perpendicular * raioY : jogo.x + perpendicular * raioX;

      ondeBateu -= Math.floor(ondeBateu);

      let texX = Math.floor(ondeBateu * TIRO_TEXTURA);

      if ((lado === 0 && raioX > 0) || (lado === 1 && raioY < 0)) texX = TIRO_TEXTURA - texX - 1;

      ctx.drawImage(textura, texX, 0, 1, TIRO_TEXTURA, x, topo, faixa, Math.ceil(altura));
    } else {
      ctx.fillStyle = TIRO_COR_DA_PAREDE[tipo] || "#888";
      ctx.fillRect(x, topo, faixa, Math.ceil(altura));
    }

    // Sombra: mais longe = mais escuro; as paredes de lado ficam um pouco mais escuras
    let escuridao = Math.min(0.9, perpendicular / 15 + (lado ? 0.22 : 0));

    if (flash) escuridao *= 1 - Math.min(0.6, flash / (1 + perpendicular * 0.5));

    const nivel = (escuridao * 40) | 0;

    if (nivel > 0) {
      if (nivel !== ultimoNivel) {
        ctx.fillStyle = tiroSombras[nivel];
        ultimoNivel = nivel;
      }

      ctx.fillRect(x, topo, faixa, Math.ceil(altura));
    }
  }
}

// Lista de tudo o que é desenhado como sprite: inimigos (vivos e morrendo) e itens
function tiroListaDeSprites(jogo) {
  const lista = [];

  for (const i of jogo.itens) lista.push({ x: i.x, y: i.y, tipo: i.tipo, quadro: 0, ferido: false, escala: 0.4, elevacao: 0, alfa: 1 });

  for (const p of jogo.projeteis || []) {
    const faca = p.tipo === "faca";

    lista.push({ x: p.x, y: p.y, tipo: p.tipo, quadro: p.tipo === "bomba" && p.bip < 0.07 ? 1 : 0, ferido: false, escala: faca ? 0.32 : 0.3, elevacao: Math.max(0, p.z - 0.12), alfa: 1 });
  }

  for (const x of jogo.explosoes || []) {
    const f = x.t / x.duracao;

    lista.push({
      x: x.x, y: x.y, tipo: x.tipo, quadro: Math.min(5, Math.floor(f * 6)), ferido: false, luminoso: true,
      escala: x.raio * 1.15 * (0.35 + 0.65 * Math.min(1, x.t / 0.14)), elevacao: 0, alfa: f > 0.55 ? Math.max(0, 1 - (f - 0.55) / 0.45) : 1,
    });
  }

  for (const e of jogo.inimigos) {
    const parametros = TIRO.inimigos[e.tipo];
    const morrendo = e.estado === "morrendo";
    const progresso = morrendo ? Math.min(1, e.tempoDeMorte / TIRO.morte) : 0;
    let quadro = Math.floor(e.fase * 2) % 2;

    if (morrendo) quadro = 3;
    else if (e.estado === "golpe" || e.estado === "mirando") quadro = 2;
    else if (e.agachado > 0) quadro = 4;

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

    const sombra = s.luminoso ? 0 : Math.min(4, Math.round(s.transformY / 3.5));
    const desenho = tiroSprite(s.tipo, s.quadro, s.ferido, sombra);

    ctx.imageSmoothingEnabled = true;

    // Sombra de contato no chão (só se o ponto dos pés não estiver atrás de uma parede)
    const colunaCentral = Math.max(0, Math.min(W - 1, telaX));

    if (!s.luminoso && s.transformY < tiroProfundidade[colunaCentral]) {
      ctx.fillStyle = `rgba(0,0,0,${(0.38 * s.alfa).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(telaX, chao - altura * 0.02, largura * 0.3, Math.max(1, altura * 0.045), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = s.alfa;
    // fogo e clarão somam luz ao cenário
    if (s.luminoso) ctx.globalCompositeOperation = "lighter";

    for (let coluna = inicio; coluna <= fim; coluna++) {
      if (s.transformY >= tiroProfundidade[coluna]) continue;

      const texX = Math.min(TIRO_SPRITE - 1, Math.floor(((coluna - (telaX - largura / 2)) * TIRO_SPRITE) / largura));

      ctx.drawImage(desenho, texX, 0, 1, TIRO_SPRITE, coluna, topo, 1, Math.ceil(altura));
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
}

// Acabamento da cena (cacheado por tamanho): bruma no horizonte, para as paredes distantes se fundirem com a
// névoa, e vinheta nos cantos, que dá profundidade e foco no centro.
let tiroAcabamento = null;

function tiroDesenharAcabamento(ctx, W, H, deslocamento) {
  if (!ctx.createLinearGradient || !ctx.createRadialGradient) return;

  if (!tiroAcabamento || tiroAcabamento.W !== W || tiroAcabamento.H !== H) {
    const vinheta = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.55);

    vinheta.addColorStop(0, "rgba(2,3,10,0)");
    vinheta.addColorStop(1, "rgba(2,3,10,0.55)");
    tiroAcabamento = { W, H, vinheta };
  }

  const meio = H / 2 + deslocamento;
  const faixa = H * 0.22;
  const bruma = ctx.createLinearGradient(0, meio - faixa, 0, meio + faixa);

  bruma.addColorStop(0, "rgba(14,20,44,0)");
  bruma.addColorStop(0.5, "rgba(14,20,44,0.16)");
  bruma.addColorStop(1, "rgba(14,20,44,0)");
  ctx.fillStyle = bruma;
  ctx.fillRect(0, meio - faixa, W, faixa * 2);
  ctx.fillStyle = tiroAcabamento.vinheta;
  ctx.fillRect(0, 0, W, H);
}

function tiroRenderizarMundo(ctx, W, H, jogo) {
  // Balanço de quem anda: sobe e desce um pouco
  // + olhar para cima/baixo (move o horizonte)
  const deslocamento = Math.sin(jogo.passo * 9) * Math.min(1, jogo.andando) * (H / 90) + (jogo.inclinacao || 0) * H
    + (jogo.tremor > 0 ? (Math.random() - 0.5) * jogo.tremor * H * 0.05 : 0);

  tiroDesenharCenario(ctx, W, H, jogo, deslocamento);
  tiroDesenharParedes(ctx, W, H, jogo, deslocamento);
  tiroDesenharSprites(ctx, W, H, jogo, deslocamento);
  tiroDesenharAcabamento(ctx, W, H, deslocamento);
}
