/* js/defesa/efeitos/particulas.js
   EFEITOS DA DEFESA (4.62.0): marcas de queimado no chão, brasas, fumaça (de explosões e de robôs muito feridos) e clarões
   de luz. Tudo é guardado em células do mapa (x, y) mais uma altura z, e desenhado pela vista inclinada do jogo.
*/

const defesaFx = {
  marcas: [],
  brasas: [],
  fumaca: [],
  claroes: [],
  vistos: new WeakSet(),
  trauma: 0,
  instante: 0,
  tempo: 0,
  reduzir: null,
};

// O aparelho pediu para reduzir movimento? (lido uma vez)
function defesaFxReduzir() {
  if (defesaFx.reduzir === null) {
    try {
      defesaFx.reduzir = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (erro) {
      defesaFx.reduzir = false;
    }
  }

  return defesaFx.reduzir;
}

// Um robô explodiu: brasas, fumaça, marca de queimado, clarão e tranco na câmera.
function defesaFxRoboExplodiu(robo, grande) {
  const dados = defesaFxExplosao(grande, Math.random);
  const red = defesaFxReduzir();
  const nB = defesaFxQuantidade(dados.brasas.length, defesaFx.brasas.length, DEFESA_FX.tetoBrasas, red);
  const nF = defesaFxQuantidade(dados.fumacas.length, defesaFx.fumaca.length, DEFESA_FX.tetoFumaca, red);

  dados.brasas.slice(0, nB).forEach((b) => defesaFx.brasas.push({ x: robo.x, y: robo.y, z: 0.25, vx: b.vx, vy: b.vy, vz: b.vz, vida: b.vida, total: b.vida }));
  dados.fumacas.slice(0, nF).forEach((f) => defesaFx.fumaca.push({ x: robo.x, y: robo.y, z: 0.3, vx: f.vx, vy: f.vy, vz: f.vz, vida: f.vida, total: f.vida, tam: f.tam }));

  defesaFx.marcas.push({ x: robo.x, y: robo.y, raio: dados.marca.raio, vida: dados.marca.vida, total: dados.marca.vida });
  if (defesaFx.marcas.length > DEFESA_FX.tetoMarcas) defesaFx.marcas.shift();

  defesaFxClarao(robo.x, robo.y, 0.4, grande ? 1.6 : 0.9, "#ffb25a", grande ? 0.28 : 0.16);
  defesaFx.trauma = Math.min(1, defesaFx.trauma + defesaFxTraumaDe(robo.tipo === "chefe" ? "chefe" : grande ? "grande" : "comum", 0));
}

// Um robô chegou à base: tranco forte na câmera (o alerta vermelho vem da energia que sobra).
function defesaFxVazamento(dano) {
  defesaFx.trauma = Math.min(1, defesaFx.trauma + defesaFxTraumaDe("vazamento", dano));
}

// Clarão de luz aditiva (tiros, explosões) por um instante.
function defesaFxClarao(x, y, z, raio, cor, vida) {
  if (defesaFx.claroes.length >= DEFESA_FX.tetoClaroes) defesaFx.claroes.shift();

  defesaFx.claroes.push({ x, y, z, raio, cor, vida, total: vida });
}

// Percorre robôs e tiros: fumaça de robô ferido e um clarão para cada tiro novo (sem precisar mexer no código do combate).
function defesaFxObservar(j, dt) {
  const red = defesaFxReduzir();

  for (const t of j.tiros) {
    if (defesaFx.vistos.has(t)) continue;

    defesaFx.vistos.add(t);
    defesaFxClarao(t.x, t.y, 0.5, 0.55, t.cor || "#ffffff", 0.09);
  }

  for (const r of j.robos) {
    if (r.morto || !(r.vidaMax > 0) || r.vida > r.vidaMax * 0.4) continue;

    r.fxFumaca = (r.fxFumaca || 0) - dt;

    if (r.fxFumaca > 0) continue;

    r.fxFumaca = red ? 0.7 : 0.18;

    if (defesaFxQuantidade(1, defesaFx.fumaca.length, DEFESA_FX.tetoFumaca, false) > 0) {
      defesaFx.fumaca.push({ x: r.x, y: r.y, z: 0.45, vx: (Math.random() - 0.5) * 0.15, vy: 0, vz: 0.5, vida: 0.8, total: 0.8, tam: 0.22 });
    }
  }
}

// Atualiza todas as listas.
function defesaFxAtualizar(dt) {
  defesaFx.marcas = defesaFxAvancar(defesaFx.marcas.map((m) => Object.assign(m, { vx: 0, vy: 0, vz: 0, z: 0 })), dt, 0);
  defesaFx.brasas = defesaFxAvancar(defesaFx.brasas, dt, 5);
  defesaFx.fumaca = defesaFxAvancar(defesaFx.fumaca, dt, -0.15);
  defesaFx.claroes = defesaFxAvancar(defesaFx.claroes.map((c) => Object.assign(c, { vx: 0, vy: 0, vz: 0 })), dt, 0);
  defesaFx.trauma = Math.max(0, defesaFx.trauma - DEFESA_FX.quedaDoTremor * dt);
}
