/* js/rua/desenho/chao.js
   CORRE-CORRE: o chão em perspectiva. Asfalto, faixas das 3 pistas, calçadas dos dois lados, meio-fio, faixa de pedestres,
   tampas de bueiro e as marcas que passam sob o corredor.
*/

// ----- Chão: calçadas, asfalto, faixas, marcas -----

// Chão em perspectiva: asfalto, faixas das pistas, calçadas, meio-fio, faixa de pedestres e tampas de bueiro.
function ruaDesenharChao(ctx, e) {
  const j = ruaJogo;
  const W = j.largura;
  const H = j.altura;
  const L = RUA.larguraPista;
  const longe = RUA.visao * 4;
  const meia = L * 1.5;

  // calçadas (a faixa inteira); o asfalto vem por cima
  const calcada = ctx.createLinearGradient(0, j.horizonte, 0, H);

  calcada.addColorStop(0, ruaMisturaHex("#a5a8b4", "#f2f6fb", ruaCeu.neve));
  calcada.addColorStop(1, ruaMisturaHex("#8a8d99", "#dfe6ee", ruaCeu.neve));
  ctx.fillStyle = calcada;
  ctx.fillRect(0, j.horizonte, W, H - j.horizonte);

  // juntas das lajes da calçada
  ctx.strokeStyle = "rgba(60,64,80,0.35)";
  ctx.lineWidth = Math.max(1, j.dpr);

  for (let k = 0; k < 30; k += 1) {
    const s = Math.floor(e.dist / 2) * 2 + k * 2 - e.dist;

    if (s < -1) continue;

    for (const lado of [-1, 1]) {
      const a = ruaPonto(lado * (meia + 0.4), s);
      const b = ruaPonto(lado * (meia + 9), s);

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  const fE = ruaPonto(-meia, longe);
  const fD = ruaPonto(meia, longe);
  const bE = ruaPonto(-meia, -RUA.distanciaFocal * 0.78);
  const bD = ruaPonto(meia, -RUA.distanciaFocal * 0.78);
  const asfalto = ctx.createLinearGradient(0, j.horizonte, 0, H);

  asfalto.addColorStop(0, "#4a4d58");
  asfalto.addColorStop(1, "#2c2e36");
  ctx.fillStyle = asfalto;
  ruaPoligono(ctx, [fE, fD, bD, bE]);
  ctx.fill();

  // trilhas mais escuras onde passam os pneus, em cada pista
  ctx.fillStyle = "rgba(0,0,0,0.12)";

  for (let pista = 0; pista < RUA.pistas; pista += 1) {
    for (const lado of [-0.45, 0.45]) {
      const x = ruaXDaPista(pista) + lado;
      const a = ruaPonto(x - 0.18, longe);
      const b = ruaPonto(x + 0.18, longe);
      const c = ruaPonto(x + 0.18, -RUA.distanciaFocal * 0.78);
      const d = ruaPonto(x - 0.18, -RUA.distanciaFocal * 0.78);

      ruaPoligono(ctx, [a, b, c, d]);
      ctx.fill();
    }
  }

  // guias (meio-fio) claras com sombra
  for (const lado of [-1, 1]) {
    const f = ruaPonto(lado * meia, longe);
    const b = ruaPonto(lado * meia, -RUA.distanciaFocal * 0.78);
    const f2 = ruaPonto(lado * (meia + 0.35), longe);
    const b2 = ruaPonto(lado * (meia + 0.35), -RUA.distanciaFocal * 0.78);

    ctx.fillStyle = "#d6d9e2";
    ruaPoligono(ctx, [f, f2, b2, b]);
    ctx.fill();
  }

  // rachaduras, bueiros e remendos fixos na rua
  const primeira = Math.floor(e.dist / 9) - 1;

  for (let n = primeira + 12; n >= primeira; n -= 1) {
    const z = n * 9 - e.dist;

    if (z < -2) continue;

    const r = ruaRuido(n * 11 + 3);
    const x = (ruaRuido(n * 5) - 0.5) * L * 2.6;
    const a = ruaPonto(x, z);

    if (r > 0.78) {
      // bueiro
      ctx.fillStyle = "rgba(15,16,20,0.75)";
      ctx.beginPath();
      ctx.ellipse(a.x, a.y, 0.45 * a.p * j.S, 0.45 * a.p * j.S * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (r > 0.5) {
      // remendo de asfalto
      const b = ruaPonto(x + 1.2, z + 1.6);

      ctx.fillStyle = "rgba(20,22,28,0.35)";
      ruaPoligono(ctx, [a, ruaPonto(x + 1.2, z), b, ruaPonto(x, z + 1.6)]);
      ctx.fill();
    }
  }

  // faixa de pedestres de tempos em tempos
  const faixa = Math.floor(e.dist / 140) - 0;

  for (let n = faixa; n <= faixa + 1; n += 1) {
    const z0 = n * 140 + 60 - e.dist;

    if (z0 < -3 || z0 > longe / 2) continue;

    ctx.fillStyle = "rgba(245,245,250,0.85)";

    for (let k = 0; k < 11; k += 1) {
      const x = -meia + (k + 0.5) * (meia * 2) / 11;
      const a = ruaPonto(x - 0.22, z0);
      const b = ruaPonto(x + 0.22, z0);
      const c = ruaPonto(x + 0.22, z0 + 2.4);
      const d = ruaPonto(x - 0.22, z0 + 2.4);

      ruaPoligono(ctx, [a, b, c, d]);
      ctx.fill();
    }
  }

  // faixas tracejadas entre as pistas
  ctx.fillStyle = "rgba(255,255,255,0.8)";

  const passo = 5;
  const inicio = Math.floor(e.dist / passo) * passo;

  for (let k = 0; k < 30; k += 1) {
    const s0 = inicio + k * passo - e.dist;
    const s1 = s0 + passo * 0.45;

    if (s1 < -2) continue;

    for (const lado of [-0.5, 0.5]) {
      const x = lado * L * 2;

      ruaPoligono(ctx, [ruaPonto(x - 0.07, s0), ruaPonto(x + 0.07, s0), ruaPonto(x + 0.07, s1), ruaPonto(x - 0.07, s1)]);
      ctx.fill();
    }
  }
}
