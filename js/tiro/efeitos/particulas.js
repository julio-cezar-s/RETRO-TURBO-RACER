/* js/tiro/efeitos/particulas.js
   EFEITOS DO TIRO (4.60.0): partículas na tela. Poeira no ar (brilha mais com o clarão do tiro), fumaça que sai do cano e
   sobe, fagulhas do disparo e cartuchos que saltam da arma, caem e quicam no chao. Estas funções só calculam;
   luz.js e geral.js desenham. As coordenadas são em pixels do HUD (cw x ch).
*/

const TIRO_FX = {
  poeira: 36,           // grãos de poeira no ar (cai pela metade com a qualidade baixa)
  fumacaMax: 18,        // fumaça ao mesmo tempo
  fagulhaMax: 40,
  cartuchoMax: 12,
  gravidade: 900,       // px/s2 dos cartuchos
  gravidadeFagulha: 520,
};

// Arma sem cartucho: o plasma só solta fagulhas azuis
function tiroFxTemCartucho(idDaArma) {
  return idDaArma !== "plasma";
}

// ----- Poeira -----

function tiroPoeiraNova(sorte, naBorda = false) {
  const p = { x: sorte(), y: sorte(), z: 0.25 + sorte() * 0.75, vx: (sorte() - 0.5) * 0.014, vy: (sorte() - 0.5) * 0.008, fase: sorte() * 6.283 };

  if (naBorda) {
    p.x = 0.5 + (sorte() - 0.5) * 0.3;
    p.y = 0.5 + (sorte() - 0.5) * 0.3;
  }

  return p;
}

// Garante a quantidade certa de grãos.
function tiroPoeiraPreparar(lista, quantidade, sorte = Math.random) {
  while (lista.length < quantidade) lista.push(tiroPoeiraNova(sorte));
  if (lista.length > quantidade) lista.length = quantidade;
}

// Um passo: deriva lenta, paralaxe da virada (dAng em rad) e escoamento para as bordas ao andar (velocidade 0 a 1).
function tiroPoeiraPasso(lista, dt, dAng, velocidade, sorte = Math.random) {
  for (let i = 0; i < lista.length; i++) {
    const p = lista[i];
    const perto = 0.4 + p.z;

    p.fase += dt * (0.5 + p.z);
    p.x += (p.vx + Math.cos(p.fase) * 0.004) * dt - dAng * 0.5 * perto;
    p.y += (p.vy + Math.sin(p.fase * 0.8) * 0.003) * dt;

    const fluxo = velocidade * 0.07 * perto * dt;

    p.x += (p.x - 0.5) * fluxo * 2.2;
    p.y += (p.y - 0.5) * fluxo * 2.2;

    if (p.x < -0.05 || p.x > 1.05 || p.y < -0.05 || p.y > 1.05) lista[i] = tiroPoeiraNova(sorte, velocidade > 0.15);
  }
}

// ----- Disparo: fumaça, fagulhas e cartucho -----

// Cria o que um tiro solta: fumaça subindo do cano, fagulhas e (se a arma tiver) um cartucho. u = escala da tela.
function tiroFxDisparo(fx, cw, ch, u, idDaArma, sorte = Math.random) {
  const bx = cw * 0.5;
  const by = ch * 0.62;
  const escopeta = idDaArma === "escopeta";
  const plasma = idDaArma === "plasma";

  const puffs = escopeta ? 3 : 2;

  for (let i = 0; i < puffs && fx.fumaca.length < TIRO_FX.fumacaMax; i++) {
    fx.fumaca.push({ x: bx + (sorte() - 0.5) * 14 * u, y: by + (sorte() - 0.5) * 6 * u, vx: (sorte() - 0.5) * 18 * u, vy: -(18 + sorte() * 30) * u, r: (5 + sorte() * 4) * u, idade: 0, vida: 0.9 + sorte() * 0.7, plasma });
  }

  const n = escopeta ? 9 : 6;

  for (let i = 0; i < n && fx.fagulhas.length < TIRO_FX.fagulhaMax; i++) {
    const a = -Math.PI / 2 + (sorte() - 0.5) * 1.9;
    const v = (160 + sorte() * 260) * u;

    fx.fagulhas.push({ x: bx, y: by, vx: Math.cos(a) * v, vy: Math.sin(a) * v, idade: 0, vida: 0.18 + sorte() * 0.2, plasma });
  }

  if (tiroFxTemCartucho(idDaArma) && fx.cartuchos.length < TIRO_FX.cartuchoMax) {
    fx.cartuchos.push({ x: cw * 0.56, y: ch * 0.74, vx: (90 + sorte() * 90) * u, vy: -(170 + sorte() * 120) * u, rot: sorte() * 6.283, giro: (sorte() - 0.5) * 22, idade: 0, quicou: false, tamanho: escopeta ? 1.35 : 1, chao: ch * (0.9 + sorte() * 0.06) });
  }
}

// Anda um passo da fumaça, das fagulhas e dos cartuchos; remove o que acabou.
function tiroFxPasso(fx, dt) {
  for (let i = fx.fumaca.length - 1; i >= 0; i--) {
    const s = fx.fumaca[i];

    s.idade += dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= 1 - Math.min(1, dt * 0.8);
    s.vy *= 1 - Math.min(1, dt * 0.6);
    s.r += dt * 26;
    if (s.idade >= s.vida) fx.fumaca.splice(i, 1);
  }

  for (let i = fx.fagulhas.length - 1; i >= 0; i--) {
    const f = fx.fagulhas[i];

    f.idade += dt;
    f.vy += TIRO_FX.gravidadeFagulha * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.idade >= f.vida) fx.fagulhas.splice(i, 1);
  }

  for (let i = fx.cartuchos.length - 1; i >= 0; i--) {
    const c = fx.cartuchos[i];

    c.idade += dt;
    c.vy += TIRO_FX.gravidade * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot += c.giro * dt;

    if (c.y > c.chao && c.vy > 0) {
      if (!c.quicou) {
        c.quicou = true;
        c.vy *= -0.32;
        c.vx *= 0.5;
        c.giro *= 0.4;
        c.y = c.chao;
      } else {
        c.vy = 0;
        c.vx = 0;
        c.giro = 0;
        c.y = c.chao;
      }
    }

    if (c.idade > 1.6) fx.cartuchos.splice(i, 1);
  }
}
