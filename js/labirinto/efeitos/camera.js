/* js/labirinto/efeitos/camera.js
   EFEITOS DO LABIRINTO (4.59.0): movimentos de câmera. Respiração parada, balanço dos passos (mais forte correndo),
   inclinação ao virar rápido, tremor do medo e pancada no susto. Só calcula (labCameraPose) e aplica como transform CSS
   nas camadas do desenho; respeita "reduzir movimento" do aparelho.
*/

const LAB_CAMERA = {
  respiraY: 1.1,       // px de subida e descida da respiração
  respiraRoll: 0.12,   // graus
  passoY: 3.2,         // px do balanço dos passos (com velocidade 1)
  passoRoll: 0.55,     // graus de inclinação lateral nos passos
  viraRoll: 0.9,       // graus ao virar a 4 rad/s
  medoPx: 2.2,         // tremor máximo do medo, em px
  sustoPx: 11,         // tremor do susto, em px
  escala: 1.045,       // zoom leve para as bordas não aparecerem ao mexer
};

// Calcula a pose da câmera: { x, y (px), roll (graus), escala }. tempo em segundos; v = velocidade (0 a 1);
// dAng = giro em rad/s; balanco (-1 a 1) vem do movimento; sorte devolve 0..1 (injetável nos testes).
function labCameraPose(e, sorte = Math.random) {
  const c = LAB_CAMERA;
  const f = e.reduzir ? 0.2 : 1;
  const parado = 1 - Math.min(1, e.velocidade);
  let x = 0;
  let y = Math.sin(e.tempo * 1.7) * c.respiraY * parado;
  let roll = Math.sin(e.tempo * 1.1) * c.respiraRoll * parado;

  y += Math.abs(e.balanco) * c.passoY * e.velocidade * (e.correndo ? 1.5 : 1);
  roll += e.balanco * c.passoRoll * e.velocidade * (e.correndo ? 1.4 : 1);
  roll += Math.max(-1.4, Math.min(1.4, e.giro / 4)) * -c.viraRoll;

  const medo = Math.max(0, e.perigo - 0.35) / 0.65;

  x += (sorte() - 0.5) * 2 * c.medoPx * medo * medo;
  y += (sorte() - 0.5) * 2 * c.medoPx * medo * medo;

  if (e.susto) {
    x += (sorte() - 0.5) * 2 * c.sustoPx;
    y += (sorte() - 0.5) * 2 * c.sustoPx;
    roll += (sorte() - 0.5) * 2.4;
  }

  return { x: x * f, y: y * f, roll: roll * f, escala: c.escala };
}

// Aplica a pose como transform CSS nas camadas (o HUD fica parado, para o texto não tremer).
function labCameraAplicar(camadas, pose) {
  const t = pose ? `translate(${pose.x.toFixed(2)}px, ${pose.y.toFixed(2)}px) rotate(${pose.roll.toFixed(3)}deg) scale(${pose.escala})` : "";

  for (const camada of camadas) if (camada && camada.style) camada.style.transform = t;
}
