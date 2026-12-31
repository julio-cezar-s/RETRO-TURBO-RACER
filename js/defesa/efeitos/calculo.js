/* js/defesa/efeitos/calculo.js
   EFEITOS DA DEFESA (4.62.0): contas puras (sem desenhar), por isso fáceis de testar. O desenho está em particulas.js, luz.js e
   acabamento.js; geral.js liga tudo ao laço da defesa.
*/

// ----- Ajustes -----

const DEFESA_FX = {
  tetoFumaca: 70, // fumaça viva ao mesmo tempo
  tetoBrasas: 90,
  tetoMarcas: 36, // marcas de queimado no chão
  tetoClaroes: 30,
  vidaDaMarca: 22, // segundos até a marca de queimado sumir
  quedaDoTremor: 1.7, // trauma perdido por segundo
  amplitudeDoTremor: 7, // px no trauma máximo
  inclinacaoDoTremor: 0.7, // graus no trauma máximo
  perigoAbaixoDe: 0.4, // fração de energia a partir da qual a tela fica em alerta
  reduzido: 0.25, // com "reduzir movimento" sobra 25% das partículas
};

// ----- Funções -----

// Quantas partículas valem a pena: respeita o teto, o que já está vivo e o "reduzir movimento".
function defesaFxQuantidade(pedido, vivas, teto, reduzido) {
  const alvo = Math.round(pedido * (reduzido ? DEFESA_FX.reduzido : 1));

  return Math.max(0, Math.min(alvo, teto - vivas));
}

// Quanto trauma (0 a 1) um acontecimento causa na câmera.
function defesaFxTraumaDe(tipo, dano) {
  if (tipo === "vazamento") return Math.min(1, 0.45 + 0.1 * (Number(dano) || 0));
  if (tipo === "chefe") return 0.6;
  if (tipo === "grande") return 0.28;

  return 0.04;
}

// Tremor da câmera: força cresce com o quadrado do trauma; o "ruído" são senos de frequências diferentes (sem sorteio).
function defesaFxTremor(trauma, t) {
  const f = Math.max(0, Math.min(1, trauma)) ** 2;

  return {
    x: f * DEFESA_FX.amplitudeDoTremor * 0.5 * (Math.sin(t * 41) + Math.sin(t * 67 + 1.3)),
    y: f * DEFESA_FX.amplitudeDoTremor * 0.5 * (Math.sin(t * 47 + 0.7) + Math.sin(t * 59 + 2.1)),
    rot: f * DEFESA_FX.inclinacaoDoTremor * Math.sin(t * 31 + 0.4),
  };
}

// Perigo da base (0 = tranquilo, 1 = quase caindo), a partir da energia que sobra.
function defesaFxPerigo(energia, maxima) {
  if (!(maxima > 0)) return 0;

  const frac = Math.max(0, Math.min(1, energia / maxima));

  return Math.max(0, Math.min(1, (DEFESA_FX.perigoAbaixoDe - frac) / DEFESA_FX.perigoAbaixoDe));
}

// Filtro de cor do canvas: com a base em perigo a cor some um pouco e o contraste sobe. Quantizado de 0,05 em 0,05
// para o navegador só refazer o filtro quando a mudança for visível. Texto vazio = sem filtro.
function defesaFxFiltro(perigo) {
  const p = Math.round(Math.max(0, Math.min(1, perigo)) * 20) / 20;

  if (p <= 0) return "";

  return `saturate(${(1 - 0.35 * p).toFixed(2)}) contrast(${(1 + 0.14 * p).toFixed(2)})`;
}

// Dados de uma explosão de robô: brasas em leque, fumaça e a marca no chão. Valores em "células" do mapa.
function defesaFxExplosao(grande, sorte) {
  const nBrasas = grande ? 16 : 7;
  const nFumaca = grande ? 6 : 2;
  const brasas = [];
  const fumacas = [];

  for (let i = 0; i < nBrasas; i++) {
    const a = sorte() * Math.PI * 2;
    const v = (0.5 + sorte()) * (grande ? 2.4 : 1.5);

    brasas.push({ vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: 1.2 + sorte() * 1.6, vida: 0.5 + sorte() * 0.5 });
  }

  for (let i = 0; i < nFumaca; i++) {
    fumacas.push({ vx: (sorte() - 0.5) * 0.35, vy: (sorte() - 0.5) * 0.2, vz: 0.35 + sorte() * 0.3, vida: 0.9 + sorte() * 0.8, tam: (grande ? 0.5 : 0.3) + sorte() * 0.2 });
  }

  return { brasas, fumacas, marca: { raio: (grande ? 0.9 : 0.45) + sorte() * 0.2, vida: DEFESA_FX.vidaDaMarca } };
}

// Avança uma lista de partículas: z sobe/cai (g em células/s²), x/y andam, a vida desce; devolve só as vivas.
function defesaFxAvancar(lista, dt, g) {
  for (const p of lista) {
    p.vz -= (g || 0) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z = Math.max(0, p.z + p.vz * dt);
    p.vida -= dt;
  }

  return lista.filter((p) => p.vida > 0 && Number.isFinite(p.x) && Number.isFinite(p.y));
}
