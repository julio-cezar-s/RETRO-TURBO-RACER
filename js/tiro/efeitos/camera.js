/* js/tiro/efeitos/camera.js
   EFEITOS DO TIRO (4.60.0): movimento da câmera. Coice do tiro (a imagem sobe e inclina um pouco), passos, inclinação ao
   virar, tremor ao levar dano e tontura quando a vida está baixa. Só calcula; aplica como transform CSS no canvas 3D
   (o HUD e a arma ficam parados). Respeita "reduzir movimento".
*/

const TIRO_CAMERA = {
  coicePx: 4.5,        // quanto a imagem cai (px) com coice 1
  coiceRoll: 0.35,     // graus aleatórios por coice
  passoRoll: 0.28,     // graus nos passos
  viraRoll: 0.7,       // graus ao virar rápido (4 rad/s)
  danoPx: 7,           // tremor do dano
  tonturaRoll: 0.7,    // graus da tontura de vida baixa
  escala: 1.04,
};

// Calcula { x, y (px), roll (graus), escala }. e = { tempo, recuo, passo, andando, giro (rad/s), dano (0..), vida, reduzir }.
function tiroCameraPose(e, sorte = Math.random) {
  const c = TIRO_CAMERA;
  const f = e.reduzir ? 0.2 : 1;
  const coice = Math.max(0, Math.min(1.4, e.recuo));
  let x = 0;
  let y = coice * c.coicePx;
  let roll = (sorte() - 0.5) * 2 * c.coiceRoll * coice;

  roll += Math.sin(e.passo * 9) * c.passoRoll * e.andando;
  y += Math.abs(Math.cos(e.passo * 9)) * 1.4 * e.andando;
  roll -= Math.max(-1.4, Math.min(1.4, e.giro / 4)) * c.viraRoll;

  const dano = Math.min(1, Math.max(0, e.dano));

  x += (sorte() - 0.5) * 2 * c.danoPx * dano;
  y += (sorte() - 0.5) * 2 * c.danoPx * dano;

  if (e.vida > 0 && e.vida < 30) {
    const fraca = 1 - e.vida / 30;

    roll += Math.sin(e.tempo * 1.3) * c.tonturaRoll * fraca;
    y += Math.sin(e.tempo * 0.9) * 2 * fraca;
  }

  return { x: x * f, y: y * f, roll: roll * f, escala: c.escala };
}

// Aplica a pose (ou tira, com null) nas camadas.
function tiroCameraAplicar(camadas, pose) {
  const t = pose ? `translate(${pose.x.toFixed(2)}px, ${pose.y.toFixed(2)}px) rotate(${pose.roll.toFixed(3)}deg) scale(${pose.escala})` : "";

  for (const camada of camadas) if (camada && camada.style) camada.style.transform = t;
}
