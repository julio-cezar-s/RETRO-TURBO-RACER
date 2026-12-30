/* js/labirinto/moveis/desenho.js
   DESENHO DOS MÓVEIS EM 3D: para cada pixel da área do móvel na tela, um raio sai da câmera e é cortado contra as
   caixas (e o cilindro do barril) do modelo, que ficam presas ao mundo com posição e giro fixos. Assim a cadeira
   não "vira" para quem olha: ela é um objeto parado, visto de qualquer lado. A luz é a mesma das paredes
   (penumbra azulada + cone da lanterna com queda por distância), com sombreado pelo ângulo da face.
   Chamado por motor.js depois de paredes e chão e antes das figuras; guarda a profundidade por pixel em m.zmov
   para que a criatura, as chaves e as pilhas fiquem atrás dos móveis quando for o caso.
   As contas de geometria estão em geometria.js e as cores das superfícies em superficie.js.
*/


// c: { m (motor), p (parâmetros do quadro), dirX, dirY, planoX, planoY, fov, hz, luz: {...}, tex }
function labDesenharMoveis(c) {
  const m = c.m;
  const p = c.p;

  if (!p.moveis || !p.moveis.length || !p.modelosDeMoveis) return;

  const w = m.w;
  const h = m.h;
  const buf = m.buf;
  const zmov = m.zmov;
  const cone = m.cone;
  const L = c.luz;
  const madeiras = p.tex.madeiras;
  const cand = [];

  for (const mv of p.moveis) {
    const mod = p.modelosDeMoveis[mv.tipo];
    const dx0 = mv.x - p.x;
    const dy0 = mv.y - p.y;
    const prof = dx0 * c.dirX + dy0 * c.dirY;

    if (prof < -0.9 || prof > 16) continue;

    if (mv.cosA === undefined) {
      mv.cosA = Math.cos(mv.ang);
      mv.senA = Math.sin(mv.ang);
    }

    const area = labAreaDoMovel(c, mv, mod);

    if (!area) continue;

    const ca = mv.cosA;
    const sa = mv.senA;
    // origem da câmera no referencial do móvel (girado -ang)
    const ox = ca * -dx0 + sa * -dy0;
    const oy = -sa * -dx0 + ca * -dy0;
    const oz = c.olho;
    const util = [];

    for (let x = area.x0; x < area.x1; x++) {
      const camX = (2 * x) / w - 1;
      const rdx = c.dirX + c.planoX * camX;
      const rdy = c.dirY + c.planoY * camX;
      const ldx = ca * rdx + sa * rdy;
      const ldy = -sa * rdx + ca * rdy;
      const parede = m.zbuf[x];

      // só as caixas que o raio cruza, vistas de cima; isso também limita as linhas da tela a percorrer
      let nC = 0;
      let tnMin = 1e9;
      let tfMax = 0;

      for (let i = 0; i < mod.caixas.length; i++) {
        const k = mod.caixas[i];

        if (labIntervaloXY(k.x0, k.x1, k.y0, k.y1, ox, oy, ldx, ldy)) {
          cand[nC++] = k;
          if (labCorte.a < tnMin) tnMin = labCorte.a;
          if (labCorte.b > tfMax) tfMax = labCorte.b;
        }
      }

      if (mod.cilindro) {
        const r = mod.cilindro.r;

        if (labIntervaloXY(-r, r, -r, r, ox, oy, ldx, ldy)) {
          if (labCorte.a < tnMin) tnMin = labCorte.a;
          if (labCorte.b > tfMax) tfMax = labCorte.b;
          nC = nC || 0;
        } else if (nC === 0) {
          continue;
        }
      }

      if (nC === 0 && !mod.cilindro) continue;
      if (tnMin >= parede) continue;

      // linhas da tela em que o raio, entre tnMin e tfMax, passa pela altura do móvel (0 a z1)
      const dzMax = Math.max((mod.z1 - c.olho) / tnMin, (mod.z1 - c.olho) / tfMax);
      const dzMin = -c.olho / tnMin;
      const yIni = Math.max(area.y0, Math.floor(c.hz - dzMax * h) - 1);
      const yFim = Math.min(area.y1, Math.ceil(c.hz - dzMin * h) + 1);

      for (let y = yIni; y < yFim; y++) {
        const dz = (c.hz - y) / h;
        let achou = false;
        let caixa = null;

        labCorte.t = 1e9;

        let melhorT = 1e9;
        let melhorEixo = 0;
        let melhorSinal = 1;

        for (let i = 0; i < nC; i++) {
          const k = cand[i];

          if (labCortarCaixa(k, ox, oy, oz, ldx, ldy, dz) && labCorte.t < melhorT) {
            melhorT = labCorte.t;
            melhorEixo = labCorte.eixo;
            melhorSinal = labCorte.sinal;
            caixa = k;
            achou = true;
          }
        }

        let ehCilindro = false;

        if (mod.cilindro && labCortarCilindro(mod.cilindro, ox, oy, oz, ldx, ldy, dz) && labCorte.t < melhorT) {
          melhorT = labCorte.t;
          melhorEixo = labCorte.eixo;
          melhorSinal = 1;
          ehCilindro = true;
          achou = true;
        }

        if (!achou || melhorT >= parede) continue;

        const pi = y * w + x;

        if (zmov[pi] !== 0 && zmov[pi] < melhorT) continue;

        const hx = ox + melhorT * ldx;
        const hy = oy + melhorT * ldy;
        const hz = oz + melhorT * dz;
        // cor da textura e normal da face atingida (resultado em labSup)
        if (ehCilindro) labSuperficieDoCilindro(mod.cilindro, melhorEixo, hx, hy, hz, madeiras);
        else labSuperficieDaCaixa(caixa, melhorEixo, melhorSinal, hx, hy, hz, madeiras);

        let r = labSup.r;
        let g = labSup.g;
        let b = labSup.b;
        const nx = labSup.nx;
        const ny = labSup.ny;
        const nz = labSup.nz;

        // normal no mundo (gira pelo ângulo do móvel) e ângulo com o raio: faces de frente ficam mais claras
        const nwx = ca * nx - sa * ny;
        const nwy = sa * nx + ca * ny;
        const rl = Math.sqrt(rdx * rdx + rdy * rdy + dz * dz) || 1;
        let lam = -(nwx * rdx + nwy * rdy + nz * dz) / rl;

        lam = lam < 0 ? -lam : lam;

        const dono = 0.5 + 0.5 * lam + (nz > 0.5 ? 0.12 : 0);
        const chao = 0.55 + 0.45 * Math.min(1, hz / 0.06);
        const sombra = dono * chao;
        const aF = 1 / (1 + L.kF * melhorT * melhorT);
        const aA = 1 / (1 + L.kA * melhorT * melhorT);
        const k = cone[pi];

        r *= (L.AR * aA + L.FR * aF * k) * sombra;
        g *= (L.AG * aA + L.FG * aF * k) * sombra;
        b *= (L.AB * aA + L.FB * aF * k) * sombra;

        if (r > 255) r = 255;
        if (g > 255) g = 255;
        if (b > 255) b = 255;

        buf[pi] = 0xff000000 | (b << 16) | (g << 8) | r;
        zmov[pi] = melhorT;
        util.push(pi);
      }
    }

    // guarda os pixels escritos para limpar a profundidade ao fim do quadro
    if (util.length) m.sujos.push(util.splice(0));
  }
}

function labLimparProfundidadeDosMoveis(m) {
  for (const lista of m.sujos) for (let i = 0; i < lista.length; i++) m.zmov[lista[i]] = 0;

  m.sujos.length = 0;
}
