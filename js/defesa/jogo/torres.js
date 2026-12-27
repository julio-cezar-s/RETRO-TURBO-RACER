/* js/defesa/jogo/torres.js
   DEFESA DE TORRES: ações do jogador sobre as torres: comprar e colocar, melhorar (com os dois ramos do nível 2), ligar o foco
   em robôs grandes e vender.
*/

// Compra e coloca uma torre do tipo escolhido na célula, se houver dinheiro e a célula estiver livre.
function defesaColocar(col, linha, tipo) {
  const j = defesaJogo;
  const dados = DEFESA_TORRES[tipo];

  if (!dados || !defesaCelulaLivre(col, linha)) return false;

  if (j.sucata < dados.custo) {
    {
      defesaAvisar(traduzir("defesa.semSucata"));
      defesaSom("semSucata");
    }
    return false;
  }

  const torre = { tipo, col, linha, x: col + 0.5, y: linha + 0.5, nivel: 1, recarga: 0.2, ang: -Math.PI / 2, investido: dados.custo, focoComprado: false, foco: false, ramo: null, contagem: 0, vida: defesaVidaDaTorre(1), vidaMax: defesaVidaDaTorre(1) };

  j.sucata -= dados.custo;
  j.torres.push(torre);
  defesaSom("construir");

  return true;
}

// No nível 2 a melhoria é uma escolha: ramo "a" ou "b" (especialização). Sem ramo informado, vale o "a".
function defesaMelhorar(torre, ramo = "a") {
  const j = defesaJogo;

  if (!torre || torre.nivel >= DEFESA_NIVEL_MAX) return false;

  const custo = defesaCustoDeMelhoria(torre.tipo, torre.nivel);

  if (j.sucata < custo) {
    {
      defesaAvisar(traduzir("defesa.semSucata"));
      defesaSom("semSucata");
    }
    return false;
  }

  j.sucata -= custo;
  torre.nivel += 1;
  torre.investido += custo;

  if (torre.nivel >= DEFESA_NIVEL_MAX) torre.ramo = ramo === "b" ? "b" : "a";

  torre.brilho = 0.7;
  torre.vidaMax = defesaVidaDaTorre(torre.nivel);
  torre.vida = torre.vidaMax;

  defesaSom("melhorar");

  return true;
}

// Modo "foco em grandes": paga-se uma vez por torre; depois liga e desliga de graça.
// Ligado, a torre mira primeiro os robôs grandes (tanque e chefe) e, se não houver nenhum no alcance, atira nos pequenos.
function defesaFoco(torre) {
  const j = defesaJogo;

  if (!torre || !j.torres.includes(torre)) return false;

  if (torre.focoComprado) {
    torre.foco = !torre.foco;
    defesaSom("escolher");

    return true;
  }

  if (j.sucata < DEFESA.focoCusto) {
    defesaAvisar(traduzir("defesa.semSucata"));
    defesaSom("semSucata");

    return false;
  }

  j.sucata -= DEFESA.focoCusto;
  torre.investido += DEFESA.focoCusto;
  torre.focoComprado = true;
  torre.foco = true;
  defesaSom("melhorar");

  return true;
}

// Vende a torre e devolve parte do dinheiro gasto nela.
function defesaVender(torre) {
  const j = defesaJogo;
  const indice = j.torres.indexOf(torre);

  if (indice < 0) return false;

  j.sucata += Math.floor(torre.investido * DEFESA.venda);
  j.torres.splice(indice, 1);
  j.minas = j.minas.filter((m) => m.dono !== torre);

  if (j.selecionada === torre) j.selecionada = null;

  defesaSom("vender");

  return true;
}
