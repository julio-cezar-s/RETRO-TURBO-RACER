/* js/labirinto/quadros/colocar.js
   QUADROS NAS PAREDES: onde pendurar os quadros em cada mapa (e quais deles ganham vida).
*/

// Escolhe onde pendurar os quadros: paredes que dão para um corredor ou sala, longe do início e dos móveis.
function labColocarQuadros(mapa, semente) {
  const rnd = labAleatorio((semente * 7919 + 4242) >>> 0);
  const tam = mapa.tam;
  const q = new Int16Array(tam * tam * 4);
  const vivos = new Uint8Array(tam * tam * 4);
  const feitos = [];
  const dirs = [[-1, 0, 0], [1, 0, 1], [0, -1, 2], [0, 1, 3]];     // face 0: aberta para oeste (-x) ... 3: aberta para sul (+y)

  for (let y = 1; y < tam - 1; y++) {
    for (let x = 1; x < tam - 1; x++) {
      const i = y * tam + x;

      if (mapa.tiles[i] !== 1 || !mapa.tipos[i] || mapa.tipos[i] === 5) continue;

      for (const [dx, dy, face] of dirs) {
        const nx = x + dx;
        const ny = y + dy;

        if (mapa.tiles[ny * tam + nx] !== 0) continue;
        if (rnd() > 0.13) continue;
        if (Math.abs(nx + 0.5 - mapa.inicio.x) + Math.abs(ny + 0.5 - mapa.inicio.y) < 4) continue;
        if (feitos.some(([fx, fy]) => Math.abs(fx - x) + Math.abs(fy - y) < 4)) continue;

        // não pendura onde há móvel encostado
        const cx = x + 0.5 + dx * 0.5;
        const cy = y + 0.5 + dy * 0.5;

        if (mapa.moveis.some((mv) => Math.hypot(mv.x - cx, mv.y - cy) < 1.1)) continue;

        const monstro = rnd() < 0.45;
        const tipo = monstro ? LAB_QUADROS_PESSOAS + Math.floor(rnd() * LAB_QUADROS_MONSTROS) : Math.floor(rnd() * LAB_QUADROS_PESSOAS);

        q[i * 4 + face] = tipo + 1;
        if (labQuadroPodeSerVivo(tipo) && rnd() < 0.55) vivos[i * 4 + face] = 1;
        feitos.push([x, y]);
        break;
      }
    }
  }

  mapa.quadros = q;
  mapa.quadrosVivos = vivos;
  mapa.totalDeQuadros = feitos.length;
}
