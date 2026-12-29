/* js/defesa/especiais/textos-e-estatisticas.js
   DEFESA, TORRES ESPECIAIS (4.43.0): estatísticas e textos da barra da torre: números, nomes e descrições das habilidades e dos ramos.
*/

// ----- Estatísticas e textos da barra da torre -----

// Número com no máximo uma casa decimal, para os textos
function defesaNumero(v) {
  return String(Math.round(v * 10) / 10);
}

// Linha de números da torre na barra (dano, alcance, cadência), conforme o tipo de torre
function defesaEstatisticas(t) {
  const atr = defesaAtributosDaTorre(t);
  const dados = DEFESA_TORRES[t.tipo];

  if (dados.apoio) {
    return traduzir("defesa.statsApoio", { dano: Math.round(atr.buffDano * 100), cad: Math.round(atr.buffCadencia * 100), alc: defesaNumero(atr.alcance) });
  }

  if (t.tipo === "laser") return traduzir("defesa.statsContinuo", { dano: defesaNumero(atr.dano), alc: defesaNumero(atr.alcance) });
  if (t.tipo === "chama") return traduzir("defesa.statsContinuo", { dano: defesaNumero(atr.dano / atr.intervalo + atr.queima), alc: defesaNumero(atr.alcance) });

  return traduzir("defesa.statsTiro", { dano: defesaNumero(atr.dano), alc: defesaNumero(atr.alcance), cad: defesaNumero(1 / atr.intervalo) });
}

// Textos das habilidades e dos ramos ("Nome|descrição"); chamadas literais para o teste de idiomas achar cada chave
const DEFESA_TEXTOS_HAB = {
  atiradora: () => traduzir("defesa.hab.atiradora"),
  metralhadora: () => traduzir("defesa.hab.metralhadora"),
  canhao: () => traduzir("defesa.hab.canhao"),
  gelo: () => traduzir("defesa.hab.gelo"),
  sniper: () => traduzir("defesa.hab.sniper"),
  laser: () => traduzir("defesa.hab.laser"),
  tesla: () => traduzir("defesa.hab.tesla"),
  chama: () => traduzir("defesa.hab.chama"),
  apoio: () => traduzir("defesa.hab.apoio"),
};

const DEFESA_TEXTOS_RAMO = {
  atiradora: { a: () => traduzir("defesa.ramo.atiradora.a"), b: () => traduzir("defesa.ramo.atiradora.b") },
  metralhadora: { a: () => traduzir("defesa.ramo.metralhadora.a"), b: () => traduzir("defesa.ramo.metralhadora.b") },
  canhao: { a: () => traduzir("defesa.ramo.canhao.a"), b: () => traduzir("defesa.ramo.canhao.b") },
  gelo: { a: () => traduzir("defesa.ramo.gelo.a"), b: () => traduzir("defesa.ramo.gelo.b") },
  sniper: { a: () => traduzir("defesa.ramo.sniper.a"), b: () => traduzir("defesa.ramo.sniper.b") },
  laser: { a: () => traduzir("defesa.ramo.laser.a"), b: () => traduzir("defesa.ramo.laser.b") },
  tesla: { a: () => traduzir("defesa.ramo.tesla.a"), b: () => traduzir("defesa.ramo.tesla.b") },
  chama: { a: () => traduzir("defesa.ramo.chama.a"), b: () => traduzir("defesa.ramo.chama.b") },
  apoio: { a: () => traduzir("defesa.ramo.apoio.a"), b: () => traduzir("defesa.ramo.apoio.b") },
};

// Separa um texto "Nome|descrição" em { nome, desc }
function defesaDividirTexto(texto) {
  const [nome, desc] = String(texto).split("|");

  return { nome, desc: desc || "" };
}

// Nome e descrição da habilidade da torre (já no idioma escolhido)
function defesaTextoHab(tipo) {
  return defesaDividirTexto(DEFESA_TEXTOS_HAB[tipo]());
}

// Nome e descrição de um ramo da torre (já no idioma escolhido)
function defesaTextoRamo(tipo, ramo) {
  return defesaDividirTexto(DEFESA_TEXTOS_RAMO[tipo][ramo]());
}

// Linha de habilidades da torre: a do nível 2, a do ramo escolhido ou as duas opções do ramo
function defesaDescricaoDaTorre(t) {
  const partes = [];

  if (t.nivel >= 2) {
    const h = defesaTextoHab(t.tipo);

    partes.push(`${h.nome}: ${h.desc}`);
  }

  if (t.ramo) {
    const r = defesaTextoRamo(t.tipo, t.ramo);

    partes.push(`${r.nome}: ${r.desc}`);
  } else if (t.nivel === 2) {
    const a = defesaTextoRamo(t.tipo, "a");
    const b = defesaTextoRamo(t.tipo, "b");

    partes.push(`A) ${a.nome}: ${a.desc}  B) ${b.nome}: ${b.desc}`);
  }

  return partes.join(" · ");
}
