/* js/defesa/jogo/recordes.js
   DEFESA DE TORRES: recorde de cada fase (a melhor onda alcançada) e quantas fases já foram liberadas, no localStorage.
*/

// ----- Recorde por fase (a melhor onda) e fases liberadas -----

// Chave do localStorage onde fica o recorde (melhor onda) de uma fase.
function defesaChaveDoRecorde(fase) {
  return fase === 0 ? DEFESA.recordeChave : `${DEFESA.recordeChave}${fase + 1}`;
}

// Lê o recorde (melhor onda alcançada) da fase; 0 se nunca jogou.
function defesaLerRecorde(fase = 0) {
  try {
    return Math.max(0, Number(localStorage.getItem(defesaChaveDoRecorde(fase))) || 0);
  } catch (erro) {
    return 0;
  }
}

// Grava a onda como recorde da fase se for maior que a anterior e diz se bateu o recorde.
function defesaGravarRecorde(onda, fase = 0) {
  try {
    localStorage.setItem(defesaChaveDoRecorde(fase), String(onda));
  } catch (erro) {
    // sem armazenamento: o recorde vale só nesta sessão
  }
}

// Lê quantas fases já foram liberadas (a primeira sempre está).
function defesaLerLiberadas() {
  try {
    return Math.max(0, Math.min(DEFESA_FASES.length - 1, Number(localStorage.getItem(DEFESA.fasesChave)) || 0));
  } catch (erro) {
    return 0;
  }
}

// Grava o número de fases liberadas.
function defesaGravarLiberadas(n) {
  try {
    localStorage.setItem(DEFESA.fasesChave, String(n));
  } catch (erro) {
    // sem armazenamento: vale só nesta sessão
  }
}
