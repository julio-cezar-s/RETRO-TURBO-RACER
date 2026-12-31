/* js/labirinto/efeitos/poeira.js
   EFEITOS DO LABIRINTO (4.59.0): poeira flutuando no ar. Partículas minúsculas ficam à deriva na frente da câmera e só
   aparecem onde o cone da lanterna as ilumina, como poeira num feixe de luz. Giram com a câmera (paralaxe) e escoam
   para as bordas quando você anda para a frente. Aqui ficam só as contas (sem desenhar): luz.js desenha.
*/

const LAB_POEIRA = {
  quantidade: 46,        // partículas (cai pela metade quando a qualidade automática baixa)
  derivaMax: 0.012,      // deriva lenta, em telas por segundo
  paralaxe: 0.55,        // quanto a poeira acompanha a virada da câmera (telas por radiano)
  fluxo: 0.075,          // escoamento para as bordas por velocidade andando
  centroY: 0.56,         // mesmo centro do cone da lanterna do motor
};

// Cria uma partícula num ponto qualquer da tela. z: profundidade (perto = grande, rápida e mais clara).
function labPoeiraNova(sorte, naBorda = false) {
  const p = { x: sorte(), y: sorte(), z: 0.25 + sorte() * 0.75, vx: (sorte() - 0.5) * LAB_POEIRA.derivaMax, vy: (sorte() - 0.5) * LAB_POEIRA.derivaMax * 0.6, fase: sorte() * 6.283 };

  if (naBorda) {
    // reaparece perto do centro, de onde o ar "vem" quando você anda para a frente
    p.x = 0.5 + (sorte() - 0.5) * 0.25;
    p.y = LAB_POEIRA.centroY + (sorte() - 0.5) * 0.25;
  }

  return p;
}

// Garante a quantidade certa de partículas (muda quando a qualidade muda).
function labPoeiraPreparar(lista, quantidade, sorte = Math.random) {
  while (lista.length < quantidade) lista.push(labPoeiraNova(sorte));
  if (lista.length > quantidade) lista.length = quantidade;
}

// Anda um passo: deriva, paralaxe da virada (dAng em radianos), escoamento pela velocidade (0 a 1) e reaparecimento.
function labPoeiraPasso(lista, dt, dAng, velocidade, sorte = Math.random) {
  for (let i = 0; i < lista.length; i++) {
    const p = lista[i];
    const perto = 0.4 + p.z;

    p.fase += dt * (0.6 + p.z);
    p.x += (p.vx + Math.cos(p.fase) * 0.004) * dt - dAng * LAB_POEIRA.paralaxe * perto;
    p.y += (p.vy + Math.sin(p.fase * 0.8) * 0.003) * dt;

    // andando, o ar passa por você: as partículas se afastam do centro
    const fluxo = velocidade * LAB_POEIRA.fluxo * perto * dt;

    p.x += (p.x - 0.5) * fluxo * 2.2;
    p.y += (p.y - LAB_POEIRA.centroY) * fluxo * 2.2;

    if (p.x < -0.05 || p.x > 1.05 || p.y < -0.05 || p.y > 1.05) lista[i] = labPoeiraNova(sorte, velocidade > 0.15);
  }
}

// Quanto o cone da lanterna ilumina o ponto (x, y) da tela (0 a 1), com a mesma forma do cone do motor.
function labPoeiraLuz(x, y, proporcao) {
  const dx = (x - 0.5) * proporcao;
  const dy = y - LAB_POEIRA.centroY;
  let t = 1 - Math.sqrt(dx * dx * 0.85 + dy * dy * 1.25) / LAB_LUZ.raioDoCone;

  t = t < 0 ? 0 : t > 1 ? 1 : t;

  return t * t * (3 - 2 * t);
}
