/* js/labirinto/moveis/geometria.js
   GEOMETRIA DOS MÓVEIS: cortes de raio contra caixas e cilindro (barril) e a área da tela que cobre cada móvel.
   Usado por desenho.js; o resultado dos cortes fica em labCorte (objeto único, para não criar lixo por pixel).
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
