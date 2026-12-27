/* js/defesa/jogo/teclado.js
   DEFESA DE TORRES: atalhos do teclado e a ligação de todos os eventos de entrada.
*/

// Atalhos do teclado: escolher torre, melhorar, vender, iniciar onda, pausar.
function defesaTecla(evento) {
  if (!defesaTelaAberta()) return;

  const tecla = evento.key;
  const j = defesaJogo;

  if (tecla === "Escape" || tecla === "p" || tecla === "P") {
    if (j.estado === "jogando") defesaPausar();
    else if (j.estado === "pausado") defesaRetomar();

    return;
  }

  if (j.estado !== "jogando") return;

  const tipo = DEFESA_ORDEM_TORRES.find((t) => DEFESA_TORRES[t].tecla === tecla);

  if (tipo) defesaEscolherTorre(tipo);
  else if (tecla === " " || tecla === "Enter") defesaIniciarOnda();
  else if (tecla === "u" || tecla === "U") defesaMelhorarPorTecla(j.selecionada, "a", true);
  else if (tecla === "j" || tecla === "J") defesaMelhorarPorTecla(j.selecionada, "a", false);
  else if (tecla === "k" || tecla === "K") defesaMelhorarPorTecla(j.selecionada, "b", false);
  else if (tecla === "g" || tecla === "G") defesaFoco(j.selecionada);
  else if (tecla === "Delete" || tecla === "Backspace") defesaVender(j.selecionada);
  else if (tecla === "f" || tecla === "F") defesaAlternarVelocidade();
  else if (tecla === "a" || tecla === "A") (j.auto ? defesaDesligarAuto() : defesaLigarAuto());
  else return;

  if (evento.preventDefault) evento.preventDefault();
}

// Liga os eventos de toque, mouse, teclado, redimensionamento e troca de aba.
function defesaLigarEntrada() {
  const j = defesaJogo;

  if (j.entradaLigada) return;

  j.entradaLigada = true;

  const canvas = document.getElementById("defesaCanvas");

  if (canvas) {
    canvas.addEventListener("pointerdown", (evento) => {
      const c = defesaCelulaDoPonteiro(evento);

      j.hover = c;

      if (c) defesaToqueNaCelula(c.col, c.linha);
    });

    canvas.addEventListener("pointermove", (evento) => {
      if (evento.pointerType === "touch") return;

      j.hover = defesaCelulaDoPonteiro(evento);
    });

    canvas.addEventListener("pointerleave", () => {
      j.hover = null;
    });
  }

  document.addEventListener("keydown", defesaTecla);
}
