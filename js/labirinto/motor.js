/* js/labirinto/motor.js
   MOTOR 3D DO LABIRINTO: raycaster por software, pixel a pixel, num ImageData.
   Paredes, chão e teto texturizados, iluminação por pixel (luz ambiente azulada + cone da lanterna quente com queda
   por distância e piscadas), figuras (criatura, chave, pilha) ordenadas e recortadas pela profundidade das paredes.
   A resolução interna acompanha o tamanho da tela e baixa sozinha se o aparelho não der conta (ver jogo.js).
*/

const labMotor = { zmov: null, sujos: [], canvas: null, ctx: null, img: null, buf: null, zbuf: null, topo: null, base: null, cone: null, w: 0, h: 0 };

const LAB_LUZ = {
  ambiente: [0.2, 0.225, 0.3],   // luz fraquinha e azulada do corredor
  lanterna: [1.9, 1.64, 1.2],     // luz quente da lanterna
  quedaLanterna: 0.032,
  quedaAmbiente: 0.28,
  raioDoCone: 0.82,                // em alturas da tela
};

function labMotorPreparar(canvas, w, h) {
  const m = labMotor;

  if (m.canvas === canvas && m.w === w && m.h === h) return;

  canvas.width = w;
  canvas.height = h;
  m.canvas = canvas;
  m.w = w;
  m.h = h;
  m.ctx = canvas.getContext("2d", { alpha: false });
  m.img = m.ctx.createImageData(w, h);
  m.buf = new Uint32Array(m.img.data.buffer);
  m.zbuf = new Float32Array(w);
  m.topo = new Int32Array(w);
  m.base = new Int32Array(w);
  m.cone = new Float32Array(w * h);
  m.zmov = new Float32Array(w * h);
  m.sujos = [];

  const cx = w * 0.5;
  const cy = h * 0.56;
  const R = LAB_LUZ.raioDoCone;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (x - cx) / h;
      const dy = (y - cy) / h;
      let t = 1 - Math.sqrt(dx * dx * 0.85 + dy * dy * 1.25) / R;

      t = t < 0 ? 0 : t > 1 ? 1 : t;
      m.cone[y * w + x] = t * t * (3 - 2 * t);
    }
  }
}

// p: { mapa, x, y, ang, balanco (-1..1), olho (altura da câmera, 0.5 em pé), lanterna (0..1+), tempo, figuras: [{x,y,fig,alt,z}], tex }
function labRenderizar(p) {
  const m = labMotor;
  const w = m.w;
  const h = m.h;
  const buf = m.buf;
  const mapa = p.mapa;
  const tam = mapa.tam;
  const tiles = mapa.tiles;
  const tipos = mapa.tipos;
  const tex = p.tex;
  const px = p.x;
  const py = p.y;
  const dirX = Math.cos(p.ang);
  const dirY = Math.sin(p.ang);
  const fov = LAB.tela.campoDeVisao;
  const planoX = -dirY * fov;
  const planoY = dirX * fov;
  const hz = Math.round(h * 0.5 + p.balanco * h * 0.012);
  const olho = p.olho || 0.5;              // altura da câmera (0.5 = em pé; sobe ao pular)
  const AR = LAB_LUZ.ambiente[0];
  const AG = LAB_LUZ.ambiente[1];
  const AB = LAB_LUZ.ambiente[2];
  const FR = LAB_LUZ.lanterna[0] * p.lanterna;
  const FG = LAB_LUZ.lanterna[1] * p.lanterna;
  const FB = LAB_LUZ.lanterna[2] * p.lanterna;
  const cone = m.cone;
  const kF = LAB_LUZ.quedaLanterna;
  const kA = LAB_LUZ.quedaAmbiente;

  // ---- Paredes (uma coluna de cada vez) ----
  for (let x = 0; x < w; x++) {
    const camX = (2 * x) / w - 1;
    const rdx = dirX + planoX * camX;
    const rdy = dirY + planoY * camX;
    let mx = px | 0;
    let my = py | 0;
    const ddx = rdx === 0 ? 1e30 : Math.abs(1 / rdx);
    const ddy = rdy === 0 ? 1e30 : Math.abs(1 / rdy);
    let sdx;
    let sdy;
    let passoX;
    let passoY;

    if (rdx < 0) { passoX = -1; sdx = (px - mx) * ddx; } else { passoX = 1; sdx = (mx + 1 - px) * ddx; }
    if (rdy < 0) { passoY = -1; sdy = (py - my) * ddy; } else { passoY = 1; sdy = (my + 1 - py) * ddy; }

    let lado = 0;
    let tipo = 1;

    for (let i = 0; i < 80; i++) {
      if (sdx < sdy) { sdx += ddx; mx += passoX; lado = 0; } else { sdy += ddy; my += passoY; lado = 1; }

      if (mx < 0 || my < 0 || mx >= tam || my >= tam) break;

      const idx = my * tam + mx;

      if (tiles[idx] !== 0) {
        tipo = tipos[idx] || 1;
        break;
      }
    }

    // quadro pendurado nesta face da parede? (a face é a do lado em que o raio bateu)
    let quadro = null;

    if (mapa.quadros && tex.quadros && mx >= 0 && my >= 0 && mx < tam && my < tam) {
      const face = lado === 0 ? (rdx > 0 ? 0 : 1) : (rdy > 0 ? 2 : 3);
      const qi = (my * tam + mx) * 4 + face;
      const qv = mapa.quadros[qi];

      if (qv) quadro = labQuadroDaParede(mapa, tex, qv - 1, qi, p);
    }

    let perp = lado === 0 ? sdx - ddx : sdy - ddy;

    if (perp < 0.02) perp = 0.02;

    m.zbuf[x] = perp;

    let wallX = lado === 0 ? py + perp * rdy : px + perp * rdx;

    wallX -= Math.floor(wallX);

    let tx = (wallX * LAB_TEX) | 0;

    if ((lado === 0 && rdx > 0) || (lado === 1 && rdy < 0)) tx = LAB_TEX - 1 - tx;

    const altura = h / perp;
    let ini = hz - altura * (1 - olho);
    const passoTex = LAB_TEX / altura;
    let texPos = 0;

    if (ini < 0) {
      texPos = -ini * passoTex;
      ini = 0;
    }

    let fim = hz + altura * olho;

    if (fim > h) fim = h;

    const y0 = ini | 0;
    const y1 = fim | 0;

    m.topo[x] = y0;
    m.base[x] = y1;

    const t = tex.paredes[tipo];
    const lado_ = lado === 1 ? 0.78 : 1;
    const aF = (1 / (1 + kF * perp * perp)) * lado_;
    const aA = (1 / (1 + kA * perp * perp)) * lado_;
    const ar = AR * aA;
    const ag = AG * aA;
    const ab = AB * aA;
    const fr = FR * aF;
    const fg = FG * aF;
    const fb = FB * aF;

    for (let y = y0; y < y1; y++) {
      const vy = (texPos | 0) & 127;
      let c = t[vy * LAB_TEX + tx];
      const k = cone[y * w + x];
      let brilha = false;

      if (quadro !== null && tx >= 24 && tx < 104 && vy >= 14 && vy < 114) {
        c = quadro[(vy - 14) * 80 + (tx - 24)];
        brilha = c >>> 24 === 254;
      }

      let r = (c & 255) * (ar + fr * k);
      let g = ((c >>> 8) & 255) * (ag + fg * k);
      let b = ((c >>> 16) & 255) * (ab + fb * k);

      texPos += passoTex;

      if (brilha) {
        // olhos brilhantes dos monstros pintados: aparecem no escuro, só um pouco mais fracos de longe
        const f = 1 / (1 + 0.012 * perp * perp);

        r = (c & 255) * (0.55 + 0.45 * f);
        g = ((c >>> 8) & 255) * (0.55 + 0.45 * f);
        b = ((c >>> 16) & 255) * (0.55 + 0.45 * f);
      }

      if (r > 255) r = 255;
      if (g > 255) g = 255;
      if (b > 255) b = 255;

      buf[y * w + x] = 0xff000000 | (b << 16) | (g << 8) | r;
    }
  }

  // ---- Chão e teto (uma linha de cada vez) ----
  const rx0 = dirX - planoX;
  const ry0 = dirY - planoY;
  const rx1 = dirX + planoX;
  const ry1 = dirY + planoY;

  for (let y = 0; y < h; y++) {
    const ehChao = y > hz;
    const dist = ehChao ? y - hz : hz - y;

    if (dist <= 0) {
      for (let x = 0; x < w; x++) if (y >= m.base[x] || y < m.topo[x]) buf[y * w + x] = 0xff000000;

      continue;
    }

    const linhaDist = ((ehChao ? olho : 1 - olho) * h) / dist;
    const aF = 1 / (1 + kF * linhaDist * linhaDist);
    const aA = 1 / (1 + kA * linhaDist * linhaDist);
    const ar = AR * aA;
    const ag = AG * aA;
    const ab = AB * aA;
    const fr = FR * aF;
    const fg = FG * aF;
    const fb = FB * aF;
    const t = ehChao ? tex.chao : tex.teto;
    const passoX = (linhaDist * (rx1 - rx0)) / w;
    const passoY = (linhaDist * (ry1 - ry0)) / w;
    let fx = px + linhaDist * rx0;
    let fy = py + linhaDist * ry0;

    for (let x = 0; x < w; x++, fx += passoX, fy += passoY) {
      if (ehChao ? y < m.base[x] : y >= m.topo[x]) continue;

      const c = t[((fy * LAB_TEX) & 127) * LAB_TEX + ((fx * LAB_TEX) & 127)];
      const k = cone[y * w + x];
      let r = (c & 255) * (ar + fr * k);
      let g = ((c >>> 8) & 255) * (ag + fg * k);
      let b = ((c >>> 16) & 255) * (ab + fb * k);

      if (r > 255) r = 255;
      if (g > 255) g = 255;
      if (b > 255) b = 255;

      buf[y * w + x] = 0xff000000 | (b << 16) | (g << 8) | r;
    }
  }

  // ---- Móveis (objetos 3D fixos no mundo; ver moveis/desenho.js) ----
  if (typeof labDesenharMoveis === "function") {
    labDesenharMoveis({
      m, p, dirX, dirY, planoX, planoY, fov, hz, olho,
      luz: { AR, AG, AB, FR, FG, FB, kF, kA },
    });
  }

  // ---- Figuras (da mais longe para a mais perto) ----
  const lista = p.figuras
    .map((f) => ({ f, d: (f.x - px) * (f.x - px) + (f.y - py) * (f.y - py) }))
    .sort((a, b) => b.d - a.d);
  const det = 1 / (planoX * dirY - dirX * planoY);

  for (const { f } of lista) {
    const sx = f.x - px;
    const sy = f.y - py;
    const tX = det * (dirY * sx - dirX * sy);
    const tY = det * (-planoY * sx + planoX * sy);

    if (tY < 0.12) continue;

    const fig = f.fig;
    const escala = h / tY;
    const altSprite = escala * f.alt;
    const largSprite = altSprite * (fig.w / fig.h);
    const telaX = (w / 2) * (1 + tX / tY);
    const base = hz + (olho - f.z) * escala;
    const topoY = base - altSprite;
    const x0 = Math.max(0, Math.floor(telaX - largSprite / 2));
    const x1 = Math.min(w, Math.ceil(telaX + largSprite / 2));
    const y0 = Math.max(0, Math.floor(topoY));
    const y1 = Math.min(h, Math.ceil(base));
    const aF = 1 / (1 + kF * tY * tY);
    const aA = 1 / (1 + kA * tY * tY);
    const brilho = f.brilho || 0;
    const claridade = f.claridade || 0;

    for (let x = x0; x < x1; x++) {
      if (tY >= m.zbuf[x]) continue;

      const colunaTemMovel = m.sujos.length > 0;

      const u = (((x - (telaX - largSprite / 2)) / largSprite) * fig.w) | 0;

      if (u < 0 || u >= fig.w) continue;

      for (let y = y0; y < y1; y++) {
        const v = (((y - topoY) / altSprite) * fig.h) | 0;

        if (v < 0 || v >= fig.h) continue;

        const i = v * fig.w + u;
        const c = fig.px[i];

        if ((c >>> 24) < 120) continue;

        if (colunaTemMovel) {
          const zp = m.zmov[y * w + x];

          if (zp !== 0 && zp < tY) continue;
        }

        let r;
        let g;
        let b;

        if (fig.luz[i] && f.luminoso !== false) {
          r = (c & 255) * (0.7 + brilho);
          g = ((c >>> 8) & 255) * (0.7 + brilho);
          b = ((c >>> 16) & 255) * (0.7 + brilho);
        } else {
          const k = cone[y * w + x];

          r = (c & 255) * (AR * aA + FR * aF * k + claridade);
          g = ((c >>> 8) & 255) * (AG * aA + FG * aF * k + claridade);
          b = ((c >>> 16) & 255) * (AB * aA + FB * aF * k + claridade);
        }

        if (r > 255) r = 255;
        if (g > 255) g = 255;
        if (b > 255) b = 255;

        buf[y * w + x] = 0xff000000 | (b << 16) | (g << 8) | r;
      }
    }
  }

  if (typeof labLimparProfundidadeDosMoveis === "function") labLimparProfundidadeDosMoveis(m);

  m.ctx.putImageData(m.img, 0, 0);
}
