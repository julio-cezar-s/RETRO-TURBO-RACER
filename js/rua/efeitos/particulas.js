/* js/rua/efeitos/particulas.js
   EFEITOS DO CORRE-CORRE (4.63.0): poeira dos pés (passos, troca de pista, deslize, pouso, batida) e faíscas de moedas e itens.
   As partículas são guardadas em "unidades" relativas ao corredor e desenhadas em pixels no quadro, na posição dele.
*/

const ruaFx = {
  poeira: [],
  faiscas: [],
  pouso: 0, // 1 logo depois de pousar, cai até 0 (afunda a câmera)
  rot: 0, // inclinação suavizada da câmera
  instante: 0,
  tempo: 0,
  dt: 0,
  passoAnt: 0,
  noChaoAnt: true,
  reduzir: null,
};

// O aparelho pediu para reduzir movimento? (lido uma vez)
function ruaFxReduzir() {
  if (ruaFx.reduzir === null) {
    try {
      ruaFx.reduzir = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (erro) {
      ruaFx.reduzir = false;
    }
  }

  return ruaFx.reduzir;
}

// Solta n nuvens de poeira junto ao corredor. dx desloca para o lado (em unidades), forca escala a velocidade.
function ruaFxSoltarPoeira(n, forca, dx = 0, cor = null) {
  const e = ruaJogo.e;
  const quant = ruaFxQuantidade(n, ruaFx.poeira.length, RUA_FX.tetoPoeira, ruaFxReduzir());
  const rgb = cor || (e && typeof ruaCeu !== "undefined" && ruaCeu ? ruaFxCorDaPoeira(ruaCeu.chuva, ruaCeu.neve) : "196,176,140");

  ruaFxPoeira(quant, forca, Math.random).forEach((p) => ruaFx.poeira.push({ x: dx, y: 0.05, vx: p.vx, vy: p.vy, vida: p.vida, total: p.vida, tam: p.tam, rgb }));
}

// Faíscas douradas (moeda) ou azuladas (item/escudo).
function ruaFxSoltarFaiscas(n, rgb, altura) {
  const quant = ruaFxQuantidade(n, ruaFx.faiscas.length, RUA_FX.tetoFaiscas, ruaFxReduzir());

  ruaFxFaiscas(quant, Math.random).forEach((p) => ruaFx.faiscas.push({ x: 0, y: altura, vx: p.vx, vy: p.vy, vida: p.vida, total: p.vida, tam: p.tam, rgb }));
}

// Chamado por ruaSom (js/rua/jogo.js) a cada acontecimento do motor.
function ruaFxEvento(evento) {
  switch (evento) {
    case "pulo": ruaFxSoltarPoeira(6, 1.1); break;
    case "troca": ruaFxSoltarPoeira(4, 1.3, (ruaJogo.e && ruaJogo.e.jogador.pista - ruaJogo.e.jogador.x > 0 ? -1 : 1) * 0.4); break;
    case "desliza": ruaFxSoltarPoeira(9, 1.6); break;
    case "moeda": ruaFxSoltarFaiscas(7, "255,214,80", 1.0); break;
    case "item": ruaFxSoltarFaiscas(12, "120,220,255", 1.0); break;
    case "escudo": ruaFxSoltarFaiscas(14, "94,200,255", 1.0); break;
    case "batida": ruaFxSoltarPoeira(18, 2.4); break;
    default: break;
  }
}

// Observa o jogador a cada quadro: pouso (poeira + afundar da câmera) e passos (poeirinha leve).
function ruaFxObservar(e, dt) {
  const j = e.jogador;

  if (j.noChao && !ruaFx.noChaoAnt) {
    ruaFxSoltarPoeira(7, 1.4);
    ruaFx.pouso = 1;
  }

  ruaFx.noChaoAnt = j.noChao;

  const passo = Math.floor(j.passo * 0.5);

  if (j.noChao && passo !== ruaFx.passoAnt && e.vel > 20) ruaFxSoltarPoeira(1, 0.55);

  ruaFx.passoAnt = passo;
  ruaFx.pouso = Math.max(0, ruaFx.pouso - dt * 5);
}

// Atualiza as listas.
function ruaFxAtualizar(dt) {
  ruaFx.poeira = ruaFxAvancar(ruaFx.poeira, dt, -0.2, 1.5);
  ruaFx.faiscas = ruaFxAvancar(ruaFx.faiscas, dt, 2.2, 1.2);
}

// Desenha poeira e faíscas na posição do corredor (dentro do quadro da cena).
function ruaFxDesenharParticulas(ctx, e) {
  const j = ruaJogo;
  const base = ruaPonto((e.jogador.x - 1) * RUA.larguraPista, 0);
  const u = j.S * 0.5; // unidade em pixels

  for (const p of ruaFx.poeira) {
    const f = Math.max(0, p.vida / p.total);
    const r = u * p.tam * (0.35 + (1 - f) * 0.65);
    const x = base.x + p.x * u;
    const y = base.y - p.y * u;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);

    g.addColorStop(0, `rgba(${p.rgb},${(0.42 * f).toFixed(3)})`);
    g.addColorStop(1, `rgba(${p.rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const antes = ctx.globalCompositeOperation;

  ctx.globalCompositeOperation = "lighter";

  for (const p of ruaFx.faiscas) {
    const f = Math.max(0, p.vida / p.total);
    const r = u * 0.28 * p.tam * (0.5 + f);
    const x = base.x + p.x * u;
    const y = base.y - p.y * u * 1.1;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);

    g.addColorStop(0, `rgba(${p.rgb},${(0.95 * f).toFixed(3)})`);
    g.addColorStop(1, `rgba(${p.rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  ctx.globalCompositeOperation = antes;
}
