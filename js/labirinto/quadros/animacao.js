/* js/labirinto/quadros/animacao.js
   QUADROS NAS PAREDES: quadros vivos: quais podem ter vida, os 6 passos da animação (cabeça balança e boca abre) e a escolha da pose
   conforme a distância e o lado do jogador. As poses são pintadas na hora, uma por imagem, e guardadas.
*/

// Quais quadros podem ganhar vida: 3 retratos (mulher, velho, nobre) e todos os monstros.
function labQuadroPodeSerVivo(tipo) {
  return tipo === 1 || tipo === 2 || tipo === 6 || tipo >= LAB_QUADROS_PESSOAS;
}

// os 6 passos do "tremor" (o 0 é a pose calma): cabeça balança, boca abre e fecha
const LAB_QUADRO_PASSOS = [
  { boca: 0, dx: 0, dy: 0, rot: 0 },
  { boca: 0.55, dx: -0.9, dy: 0.4, rot: -0.035 },
  { boca: 1, dx: 0.8, dy: -0.3, rot: 0.03 },
  { boca: 0.35, dx: -0.7, dy: 0.5, rot: -0.04 },
  { boca: 0.9, dx: 1, dy: -0.4, rot: 0.035 },
  { boca: 0.2, dx: -0.5, dy: 0.2, rot: -0.025 },
];

const labQuadroAnimado = { quadrosPorCena: new Map(), tempo: -1, mapa: null, novosNestaCena: 0 };

// Pixels do quadro que está na face `qi` da parede, com os olhos virados para o jogador e, de perto, boca e cabeça mexendo.
// Os quadros vivos são pintados sob demanda (no máximo 1 nova pose por imagem) e guardados.
function labQuadroDaParede(mapa, tex, tipo, qi, p) {
  const parado = tex.quadros[tipo];

  if (!mapa.quadrosVivos || !mapa.quadrosVivos[qi] || p.tempo === undefined) return parado;

  const c = labQuadroAnimado;

  if (c.tempo !== p.tempo || c.mapa !== mapa) {
    c.tempo = p.tempo;
    c.mapa = mapa;
    c.quadrosPorCena.clear();
    c.novosNestaCena = 0;
  }

  if (c.quadrosPorCena.has(qi)) return c.quadrosPorCena.get(qi);

  const tam = mapa.tam;
  const face = qi % 4;
  const cel = (qi - face) / 4;
  const cx = (cel % tam) + 0.5 + (face === 0 ? -0.5 : face === 1 ? 0.5 : 0);
  const cy = ((cel / tam) | 0) + 0.5 + (face === 2 ? -0.5 : face === 3 ? 0.5 : 0);
  const dx = p.x - cx;
  const dy = p.y - cy;
  const dist = Math.hypot(dx, dy);
  let r = parado;

  if (dist < 9) {
    // eixo da largura do quadro, visto de frente (o mesmo sentido em que a textura é lida)
    const u = face === 0 ? -dy : face === 1 ? dy : face === 2 ? dx : -dx;
    const olhar = u / (dist || 1) > 0.3 ? 1 : u / (dist || 1) < -0.3 ? -1 : 0;
    const passo = dist < 6 ? 1 + (Math.floor(p.tempo * 9 + cel * 0.37) % 5) : 0;
    const chave = `${tipo}|${olhar}|${passo}`;
    const cache = tex.quadrosVivos || (tex.quadrosVivos = new Map());

    r = cache.get(chave);

    if (!r && c.novosNestaCena < 1) {
      c.novosNestaCena++;
      r = labPintarQuadro(tipo, { olhar, ...LAB_QUADRO_PASSOS[passo] });
      cache.set(chave, r);
    }

    if (!r) r = cache.get(`${tipo}|${olhar}|0`) || parado;
  }

  c.quadrosPorCena.set(qi, r);

  return r;
}

// Escolhe onde pendurar os quadros: paredes que dão para um corredor ou sala, longe do início e dos móveis
