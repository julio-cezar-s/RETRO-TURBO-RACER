/* js/labirinto/moveis/superficie.js
   COR DA SUPERFÍCIE DOS MÓVEIS: dado o ponto onde o raio bateu, descobre a cor da textura (madeira, ferro do barril)
   e a normal da face. Escreve em labSup (objeto único, reaproveitado a cada pixel). A luz é aplicada por desenho.js.
*/

// Resultado: cor (r, g, b de 0 a 255) e normal (nx, ny, nz) do ponto atingido
const labSup = { r: 0, g: 0, b: 0, nx: 0, ny: 0, nz: 0 };

// Barril: tampa de cima (eixo 2) com buraco escuro no meio, ou lado com aros de ferro; hx, hy, hz = ponto no móvel
function labSuperficieDoCilindro(cil, eixo, hx, hy, hz, madeiras) {
  let r;
  let g;
  let b;

  if (eixo === 2) {
    const raio = Math.sqrt(hx * hx + hy * hy);

    labSup.nx = 0;
    labSup.ny = 0;
    labSup.nz = 1;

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
    labSup.nx = hx / cil.r;
    labSup.ny = hy / cil.r;
    labSup.nz = 0;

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

  labSup.r = r;
  labSup.g = g;
  labSup.b = b;
}

// Caixa: textura da face atingida (eixo 0/1 = lados, 2 = topo/base), com o tom próprio da caixa
function labSuperficieDaCaixa(caixa, melhorEixo, melhorSinal, hx, hy, hz, madeiras) {
  labSup.nx = melhorEixo === 0 ? melhorSinal : 0;
  labSup.ny = melhorEixo === 1 ? melhorSinal : 0;
  labSup.nz = melhorEixo === 2 ? melhorSinal : 0;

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

  const tom = caixa.tom;
  const tex = caixa.tex;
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

  labSup.r = (t & 255) * tom;
  labSup.g = ((t >>> 8) & 255) * tom;
  labSup.b = ((t >>> 16) & 255) * tom;
}
