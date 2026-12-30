/* js/tiro/mochila/sons.js
   Sons sintetizados da mochila.
*/

// ----- Sons (sintetizados, no mesmo estilo dos outros do tiro) -----

// Som de arremesso (agudo para a faca, grave para granada/atordoante).
function tiroSomDeArremesso(faca) {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroArremesso", { volume: 0.7, taxa: faca ? 1.2 : 0.8 })) return;
  if (faca) {
    sonRuido({ dur: 0.18, volume: 0.22, tipo: "bandpass", freq: 3200, freqFim: 1400, q: 2 });
    sonTom({ freq: 1800, freqFim: 900, dur: 0.08, volume: 0.06 });
  } else {
    sonRuido({ dur: 0.22, volume: 0.2, tipo: "bandpass", freq: 900, freqFim: 400, q: 1.2 });
    sonTom({ atraso: 0.02, freq: 240, freqFim: 140, dur: 0.1, volume: 0.15 });
  }
}

// Som de quando a bomba é plantada no chão.
function tiroSomDeBombaPlantada() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroBomba", { volume: 0.8 })) return;
  sonRuido({ dur: 0.05, volume: 0.3, tipo: "bandpass", freq: 1800, q: 3 });
  sonTom({ atraso: 0.05, freq: 160, freqFim: 90, dur: 0.12, volume: 0.25 });
  sonTom({ atraso: 0.2, freq: 1900, dur: 0.07, volume: 0.1 });
}

// Bipe da bomba contando; fica mais rápido perto de explodir.
function tiroSomDeBip(rapido) {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroBip", { volume: 0.6, taxa: rapido ? 1.3 : 1 })) return;
  sonTom({ freq: rapido ? 2300 : 1800, dur: 0.06, volume: 0.1, ataque: 0.002 });
}

// Som da explosão, conforme o tipo (granada, bomba ou atordoante).
function tiroSomDeExplosao(tipo) {
  if (tipo === "atordoante") {
    // estalo agudo seguido de um zumbido que some
    sonRuido({ dur: 0.1, volume: 0.6, tipo: "highpass", freq: 2200, ataque: 0.001 });
    sonTom({ freq: 3400, freqFim: 2600, dur: 0.7, volume: 0.1, eco: 0.3 });
    sonTom({ freq: 120, freqFim: 60, dur: 0.2, volume: 0.35 });
  } else if (!(typeof tocarAmostra === "function" && tocarAmostra("tiroExplosao", { volume: tipo === "bomba" ? 1 : 0.8, taxa: tipo === "bomba" ? 0.8 : 1 }))) {
    sonExplosao({ peso: tipo === "bomba" ? 1.5 : 1 });
  }
}

// Som da faca acertando um inimigo.
function tiroSomDeFacaNoAlvo() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroFacaNoAlvo", { volume: 0.8 })) return;
  sonRuido({ dur: 0.05, volume: 0.35, tipo: "bandpass", freq: 1500, q: 2 });
  sonTom({ freq: 150, freqFim: 80, dur: 0.1, volume: 0.3 });
}

// Som da faca batendo na parede.
function tiroSomDeFacaNaParede() {
  if (typeof tocarAmostra === "function" && tocarAmostra("tiroFacaNaParede", { volume: 0.7, taxa: 1.3 })) return;
  sonRuido({ dur: 0.04, volume: 0.25, tipo: "highpass", freq: 3500 });
  sonTom({ freq: 2100, dur: 0.18, volume: 0.07, harm: 0.3, eco: 0.2 });
}
