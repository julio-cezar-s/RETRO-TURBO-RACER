/* js/labirinto/moveis/desenho.js
   DESENHO DOS MÓVEIS EM 3D: para cada pixel da área do móvel na tela, um raio sai da câmera e é cortado contra as
   caixas (e o cilindro do barril) do modelo, que ficam presas ao mundo com posição e giro fixos. Assim a cadeira
   não "vira" para quem olha: ela é um objeto parado, visto de qualquer lado. A luz é a mesma das paredes
   (penumbra azulada + cone da lanterna com queda por distância), com sombreado pelo ângulo da face.
   Chamado por motor.js depois de paredes e chão e antes das figuras; guarda a profundidade por pixel em m.zmov
   para que a criatura, as chaves e as pilhas fiquem atrás dos móveis quando for o caso.
*/

const labCorte = { t: 0, eixo: 0, sinal: 1 };

// Corta o raio contra uma caixa; devolve true e preenche labCorte se acertar (a frente da caixa)
function labCortarCaixa(k, ox, oy, oz, dx, dy, dz) {
  let tn = 0;
  let tf = 1e9;
  let eixo = -1;
  let sinal = 1;

  // x
  if (Math.abs(dx) < 1e-9) {
    if (ox < k.x0 || ox > k.x1) return false;
  } else {
    let t1 = (k.x0 - ox) / dx;
    let t2 = (k.x1 - ox) / dx;
    let s = -1;

    if (t1 > t2) { const a = t1; t1 = t2; t2 = a; s = 1; }
    if (t1 > tn) { tn = t1; eixo = 0; sinal = s; }
    if (t2 < tf) tf = t2;
    if (tn > tf) return false;
  }

  // y
  if (Math.abs(dy) < 1e-9) {
    if (oy < k.y0 || oy > k.y1) return false;
  } else {
    let t1 = (k.y0 - oy) / dy;
    let t2 = (k.y1 - oy) / dy;
    let s = -1;

    if (t1 > t2) { const a = t1; t1 = t2; t2 = a; s = 1; }
    if (t1 > tn) { tn = t1; eixo = 1; sinal = s; }
    if (t2 < tf) tf = t2;
    if (tn > tf) return false;
  }

  // z
  if (Math.abs(dz) < 1e-9) {
    if (oz < k.z0 || oz > k.z1) return false;
  } else {
    let t1 = (k.z0 - oz) / dz;
    let t2 = (k.z1 - oz) / dz;
    let s = -1;

    if (t1 > t2) { const a = t1; t1 = t2; t2 = a; s = 1; }
    if (t1 > tn) { tn = t1; eixo = 2; sinal = s; }
    if (t2 < tf) tf = t2;
    if (tn > tf) return false;
  }

  if (eixo < 0 || tn <= 0.02) return false;

  labCorte.t = tn;
  labCorte.eixo = eixo;
  labCorte.sinal = sinal;

  return true;
}

// Intervalo [labCorte.a, labCorte.b] em que o raio, visto de cima, está dentro do retângulo x0..x1 / y0..y1
function labIntervaloXY(x0, x1, y0, y1, ox, oy, dx, dy) {
  let tn = 0.02;
  let tf = 1e9;

  if (Math.abs(dx) < 1e-9) {
    if (ox < x0 || ox > x1) return false;
  } else {
    let t1 = (x0 - ox) / dx;
    let t2 = (x1 - ox) / dx;

    if (t1 > t2) { const a = t1; t1 = t2; t2 = a; }
    if (t1 > tn) tn = t1;
    if (t2 < tf) tf = t2;
    if (tn > tf) return false;
  }

  if (Math.abs(dy) < 1e-9) {
    if (oy < y0 || oy > y1) return false;
  } else {
    let t1 = (y0 - oy) / dy;
    let t2 = (y1 - oy) / dy;

    if (t1 > t2) { const a = t1; t1 = t2; t2 = a; }
    if (t1 > tn) tn = t1;
    if (t2 < tf) tf = t2;
    if (tn > tf) return false;
  }

  labCorte.a = tn;
  labCorte.b = tf;

  return true;
}

// Cilindro em pé (barril): lado e tampa de cima. eixo 0/1 = lado, 2 = tampa
function labCortarCilindro(cil, ox, oy, oz, dx, dy, dz) {
  let melhor = 1e9;
  let eixo = -1;
  const a = dx * dx + dy * dy;
  const b = ox * dx + oy * dy;
  const c = ox * ox + oy * oy - cil.r * cil.r;
  const disc = b * b - a * c;

  if (a > 1e-12 && disc > 0) {
    const t = (-b - Math.sqrt(disc)) / a;
    const z = oz + t * dz;

    if (t > 0.02 && z >= 0 && z <= cil.h) {
      melhor = t;
      eixo = 0;
    }
  }

  if (dz < -1e-9) {
    const t = (cil.h - oz) / dz;

    if (t > 0.02 && t < melhor) {
      const x = ox + t * dx;
      const y = oy + t * dy;

      if (x * x + y * y <= cil.r * cil.r) {
        melhor = t;
        eixo = 2;
      }
    }
  }

  if (eixo < 0) return false;

  labCorte.t = melhor;
  labCorte.eixo = eixo;
  labCorte.sinal = 1;

  return true;
}

// Retângulo da tela que cobre o volume do móvel (null se estiver fora de vista)
function labAreaDoMovel(c, mv, mod) {
  const m = c.m;
  const w = m.w;
  const h = m.h;
  const ca = mv.cosA;
  const sa = mv.senA;
  let xMin = 1e9;
  let xMax = -1e9;
  let yMin = 1e9;
  let yMax = -1e9;
  let perto = false;

  for (const lx of [mod.x0, mod.x1]) {
    for (const ly of [mod.y0, mod.y1]) {
      for (const z of [0, mod.z1]) {
        const rx = mv.x + ca * lx - sa * ly - c.p.x;
        const ry = mv.y + sa * lx + ca * ly - c.p.y;
        let D = rx * c.dirX + ry * c.dirY;

        if (D < 0.05) {
          perto = true;
          D = 0.05;
        }

        const lat = (-rx * c.dirY + ry * c.dirX) / (D * c.fov);
        const sx = ((lat + 1) / 2) * w;
        const sy = c.hz + (c.olho - z) * (h / D);

        xMin = Math.min(xMin, sx);
        xMax = Math.max(xMax, sx);
        yMin = Math.min(yMin, sy);
        yMax = Math.max(yMax, sy);
      }
    }
  }

  if (perto) {
    xMin = 0;
    xMax = w;
    yMin = 0;
    yMax = h;
  }

  const x0 = Math.max(0, Math.floor(xMin) - 1);
  const x1 = Math.min(w, Math.ceil(xMax) + 1);
  const y0 = Math.max(0, Math.floor(yMin) - 1);
  const y1 = Math.min(h, Math.ceil(yMax) + 1);

  if (x1 <= x0 || y1 <= y0) return null;

  return { x0, x1, y0, y1 };
}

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
        let tex = 0;
        let tom = 1;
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
        let r;
        let g;
        let b;
        let nx;
        let ny;
        let nz;

        if (ehCilindro) {
          const cil = mod.cilindro;

          if (melhorEixo === 2) {
            const raio = Math.sqrt(hx * hx + hy * hy);

            nx = 0;
            ny = 0;
            nz = 1;

            if (raio < cil.r * 0.8) {
              r = 40;
              g = 24;
              b = 11;
            } else {
              const t = madeiras[1][(((hy * 700) & 127) << 7) | ((hx * 700) & 127)];

              r = t & 255;
              g = (t >>> 8) & 255;
              b = (t >>> 16) & 255;
            }
          } else {
            nx = hx / cil.r;
            ny = hy / cil.r;
            nz = 0;

            const rel = hz / cil.h;

            if ((rel > 0.1 && rel < 0.17) || (rel > 0.4 && rel < 0.47) || (rel > 0.66 && rel < 0.73) || (rel > 0.9 && rel < 0.96)) {
              r = 78;
              g = 80;
              b = 86;
            } else {
              const ang = Math.atan2(hy, hx);
              const t = madeiras[3][(((hz / cil.h) * 127) & 127) * LAB_TEX + (((ang / Math.PI) * 64 + 64) & 127)];

              r = t & 255;
              g = (t >>> 8) & 255;
              b = (t >>> 16) & 255;
            }
          }
        } else {
          nx = melhorEixo === 0 ? melhorSinal : 0;
          ny = melhorEixo === 1 ? melhorSinal : 0;
          nz = melhorEixo === 2 ? melhorSinal : 0;

          let u;
          let v;
          let su;
          let sv;
          let u0;

          if (melhorEixo === 0) {
            u = hy; v = hz; su = caixa.y1 - caixa.y0; sv = caixa.z1 - caixa.z0; u0 = caixa.y0;
          } else if (melhorEixo === 1) {
            u = hx; v = hz; su = caixa.x1 - caixa.x0; sv = caixa.z1 - caixa.z0; u0 = caixa.x0;
          } else {
            u = hx; v = hy; su = caixa.x1 - caixa.x0; sv = caixa.y1 - caixa.y0; u0 = caixa.x0;
          }

          tom = caixa.tom;
          tex = caixa.tex;

          let tx;
          let ty;

          if (tex === 2) {
            // caixote: a textura cobre a face inteira
            const vv = melhorEixo === 2 ? hy - caixa.y0 : hz - caixa.z0;

            tx = (((u - u0) / Math.max(0.001, su)) * 127) & 127;
            ty = ((vv / Math.max(0.001, sv)) * 127) & 127;
          } else if (su >= sv) {
            tx = (v * 760) & 127;
            ty = (u * 760) & 127;
          } else {
            tx = (u * 760) & 127;
            ty = (v * 760) & 127;
          }

          const t = madeiras[tex][(ty << 7) | tx];

          r = (t & 255) * tom;
          g = ((t >>> 8) & 255) * tom;
          b = ((t >>> 16) & 255) * tom;
        }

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
