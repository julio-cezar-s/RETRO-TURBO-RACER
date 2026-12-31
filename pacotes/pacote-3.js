//@@ARQUIVO js/combo/parametros.js
/* js/combo/parametros.js
   AJUSTES do COMBO de pontuação. É aqui que se calibra o ritmo da escada.

   O combo é um multiplicador que vale para a PARTIDA TODA e cresce a cada
   obstáculo desviado sem encostar. Ele multiplica:
     - a pontuação que corre com o tempo (0,5 por quadro)
     - o bônus de cada desvio

   (As quase-colisões têm a sua própria SEQUÊNCIA, de curta duração, em
   quase-colisao/. As duas se somam, mas são coisas diferentes.)

   Tudo que NÃO bate conta como desvio: carro, caminhão, moto, barreira,
   cone e mancha de óleo que passaram sem tocar o jogador.
   Bater em carro/caminhão/moto/barreira encerra a partida, então o combo
   só perde força ao tropeçar num cone ou derrapar no óleo.
*/

const COMBO = {
  // Sequência de desvios necessária para cada multiplicador (x1, x2, x3 ...)
  degraus: [0, 6, 14, 26, 42, 64, 90, 120],

  // Pontos base de cada desvio (× peso do tipo × multiplicador do combo)
  bonusPorDesvio: 10,

  // Quanto cada tipo vale na sequência. Veículos difíceis valem mais;
  // cones e óleo valem pouco para fileiras deles não inflarem o combo.
  pesoDoDesvio: {
    civilian: 1,
    police: 1,
    truck: 2,
    motorcycle: 2,
    barrier: 1,
    cone: 0.25,
    oil: 0.5,
  },

  // Fração da sequência perdida em cada erro (1 = zera tudo, 0.5 = metade)
  penalidade: {
    tropeco: 0.5,       // bateu num cone
    derrapagem: 0.5,    // passou no óleo
  },
};

// Duração (em quadros) das animações do painel
const COMBO_ANIMACAO = {
  pulso: 24,       // painel "pulsa" ao subir de multiplicador
  aviso: 80,       // texto "COMBO x4!" abaixo do painel
  perda: 50,       // painel treme em vermelho ao perder
};
//@@ARQUIVO js/combo/deteccao.js
/* js/combo/deteccao.js
   Detecta o DESVIO: o obstáculo passou pelo jogador sem encostar.
   Chamado pelo movimento a cada quadro, para cada obstáculo; cada um
   conta uma única vez.
*/

function observarDesvio(obstaculo) {
  if (obstaculo.desviado || obstaculo.atingido) return;
  if (!jaPassouDoJogador(obstaculo)) return;

  obstaculo.desviado = true;

  registrarDesvio(obstaculo);
}
//@@ARQUIVO js/combo/pontuacao.js
/* js/combo/pontuacao.js
   Estado e regras do COMBO de pontuação.

   Cada desvio soma à sequência (com o peso do tipo) e paga um bônus já
   multiplicado. Ao atingir um degrau, o multiplicador sobe. Erros leves
   (cone, óleo) tiram parte da sequência — o multiplicador pode cair.
*/

const combo = {
  sequencia: 0,         // desvios acumulados (ponderados pelo tipo)
  degrau: 0,            // 0 = x1, 1 = x2, ...
  melhorDegrau: 0,
  totalDeDesvios: 0,
  pontosDeDesvios: 0,   // bônus ganhos só com desvios

  // Animações do painel (quadros restantes)
  pulso: 0,
  aviso: 0,
  avisoChave: "",          // chave do texto do aviso (traduzido ao desenhar)
  avisoMultiplicador: 1,   // valor que entra no texto ({n})
  avisoPerda: false,
  perda: 0,
};

function reiniciarCombo() {
  combo.sequencia = 0;
  combo.degrau = 0;
  combo.melhorDegrau = 0;
  combo.totalDeDesvios = 0;
  combo.pontosDeDesvios = 0;
  combo.pulso = 0;
  combo.aviso = 0;
  combo.avisoChave = "";
  combo.avisoMultiplicador = 1;
  combo.avisoPerda = false;
  combo.perda = 0;
}

function multiplicadorDeCombo() {
  return combo.degrau + 1;
}

// Qual degrau uma dada sequência alcança
function degrauDaSequencia(sequencia) {
  let degrau = 0;

  COMBO.degraus.forEach((minimo, i) => {
    if (sequencia >= minimo) degrau = i;
  });

  return degrau;
}

function registrarDesvio(obstaculo) {
  const peso = COMBO.pesoDoDesvio[obstaculo.type] ?? 1;

  // Bônus calculado com o multiplicador de ANTES deste desvio
  const base = Math.round(COMBO.bonusPorDesvio * peso * multiplicadorDeCombo());

  // Entra pela pontuação central (bônus globais, como PONTOS x2, valem aqui também)
  const pontos = adicionarPontos(base);

  combo.sequencia += peso;
  combo.totalDeDesvios++;
  combo.pontosDeDesvios += pontos;

  const novoDegrau = degrauDaSequencia(combo.sequencia);

  if (novoDegrau > combo.degrau) {
    combo.degrau = novoDegrau;
    combo.melhorDegrau = Math.max(combo.melhorDegrau, novoDegrau);

    combo.pulso = COMBO_ANIMACAO.pulso;
    combo.aviso = COMBO_ANIMACAO.aviso;
    combo.avisoChave = "combo.subiu";
    combo.avisoMultiplicador = multiplicadorDeCombo();
    combo.avisoPerda = false;

    if (typeof tocarSomDeCombo === "function") tocarSomDeCombo(novoDegrau);
  }
}

// motivo: "tropeco" | "derrapagem" (ver COMBO.penalidade)
function penalizarCombo(motivo) {
  if (combo.sequencia <= 0) return;

  const fracao = COMBO.penalidade[motivo] ?? 1;
  const degrauAntes = combo.degrau;

  combo.sequencia = Math.floor(combo.sequencia * (1 - fracao));
  combo.degrau = degrauDaSequencia(combo.sequencia);

  combo.perda = COMBO_ANIMACAO.perda;

  if (combo.degrau < degrauAntes) {
    combo.aviso = COMBO_ANIMACAO.aviso;
    combo.avisoChave = combo.degrau === 0 ? "combo.perdido" : "combo.caiu";
    combo.avisoMultiplicador = multiplicadorDeCombo();
    combo.avisoPerda = true;

    if (typeof tocarSomDePerdaDeCombo === "function") tocarSomDePerdaDeCombo();
  }
}

// Chamado a cada quadro: só anima o painel
function atualizarCombo(dt) {
  combo.pulso = Math.max(0, combo.pulso - dt);
  combo.aviso = Math.max(0, combo.aviso - dt);
  combo.perda = Math.max(0, combo.perda - dt);
}

// Linha para a tela de Game Over (vazia se não houve nenhum desvio)
function resumoDeCombo() {
  if (combo.totalDeDesvios === 0) return "";

  return traduzir("resumo.combo", {
    melhor: combo.melhorDegrau + 1,
    desvios: combo.totalDeDesvios,
    pontos: combo.pontosDeDesvios,
  });
}
//@@ARQUIVO js/combo/hud.js
/* js/combo/hud.js
   Painel do COMBO no canto superior esquerdo do canvas:
   multiplicador atual, barra de progresso até o próximo degrau e avisos
   ao subir ou perder. Pulsa ao subir e treme em vermelho ao perder.
*/

// Cor de cada multiplicador (x1 ... x8): do frio ao quente
const CORES_DO_COMBO = [
  "#9fefff", "#37f2ff", "#7dffb0", "#ffd23f", "#ff8a2a", "#ff5a4a", "#ff2e63", "#d36bff",
];

function desenharPainelDeCombo() {
  const x = 8;
  const y = 8;
  const largura = 104;
  const altura = 38;

  const cor = CORES_DO_COMBO[Math.min(combo.degrau, CORES_DO_COMBO.length - 1)];
  const noMaximo = combo.degrau >= COMBO.degraus.length - 1;

  // Progresso até o próximo degrau
  const minimo = COMBO.degraus[combo.degrau];
  const proximo = noMaximo ? minimo : COMBO.degraus[combo.degrau + 1];
  const progresso = noMaximo ? 1 : (combo.sequencia - minimo) / (proximo - minimo);

  const escala = 1 + 0.3 * (combo.pulso / COMBO_ANIMACAO.pulso);
  const tremor = combo.perda > 0
    ? Math.sin(combo.perda * 1.7) * 2.2 * (combo.perda / COMBO_ANIMACAO.perda)
    : 0;

  ctx.save();

  // Fica discreto enquanto não há sequência
  ctx.globalAlpha = combo.sequencia > 0 ? (VISTA.retrato ? 0.85 : 1) : (VISTA.retrato ? 0.4 : 0.6);

  ctx.translate(x + largura / 2 + tremor, y + altura / 2);
  ctx.scale(escala, escala);
  ctx.translate(-largura / 2, -altura / 2);

  // Painel
  ctx.fillStyle = "rgba(6,12,24,0.72)";
  ctx.fillRect(0, 0, largura, altura);

  ctx.fillStyle = combo.perda > 0 ? "#ff4a5e" : cor;
  ctx.fillRect(0, 0, 3, altura);

  // Rótulo e multiplicador
  ctx.textBaseline = "middle";

  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(160,225,245,0.9)";
  ctx.font = `700 8px ${HUD_FONTE}`;
  ctx.fillText(traduzir("hud.combo"), 10, 9);

  ctx.fillStyle = "rgba(160,225,245,0.65)";
  ctx.font = `700 7px ${HUD_FONTE}`;
  ctx.fillText(
    noMaximo ? traduzir("hud.comboMaximo") : `${Math.floor(combo.sequencia)}/${proximo}`,
    10, 20
  );

  ctx.textAlign = "right";
  ctx.shadowColor = cor;
  ctx.shadowBlur = noMaximo ? 10 : 5;
  ctx.fillStyle = cor;
  ctx.font = `900 22px ${HUD_FONTE}`;
  ctx.fillText(`x${multiplicadorDeCombo()}`, largura - 8, 15);
  ctx.shadowBlur = 0;

  // Barra de progresso
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fillRect(8, altura - 9, largura - 16, 4);
  ctx.fillStyle = cor;
  ctx.fillRect(8, altura - 9, (largura - 16) * Math.max(0, Math.min(1, progresso)), 4);

  ctx.restore();

  desenharAvisoDeCombo(x + largura / 2, y + altura + 12, cor);
}

// "COMBO x4!" ao subir; "COMBO PERDIDO" ao cair
function desenharAvisoDeCombo(cx, cy, cor) {
  if (combo.aviso <= 0) return;

  const t = combo.aviso / COMBO_ANIMACAO.aviso;

  ctx.save();
  ctx.globalAlpha = Math.min(1, t * 3);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 13px ${HUD_FONTE}`;
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(8,12,24,0.9)";

  const texto = traduzir(combo.avisoChave, { n: combo.avisoMultiplicador });
  const sobe = (1 - t) * -6;

  ctx.strokeText(texto, cx, cy + sobe);
  ctx.fillStyle = combo.avisoPerda ? "#ff4a5e" : cor;
  ctx.fillText(texto, cx, cy + sobe);

  ctx.restore();
}
//@@ARQUIVO js/combo/som.js
/* js/combo/som.js
   Sons do COMBO, sintetizados (audio/sintetizador.js):
     - subir de multiplicador: dois toques ascendentes, mais agudos a cada degrau
     - perder: queda de tom
*/

function tocarSomDeCombo(degrau) {
  // Sons gravados: cada degrau sobe um tom (a pasta audio/sons tem 5 degraus)
  if (typeof tocarAmostra === "function" && tocarAmostra(`comboDegrau${Math.max(1, Math.min(5, degrau))}`, { volume: 0.8 })) return;

  // Sobe um tom (2 semitons) por degrau
  const base = 392 * Math.pow(2, (degrau * 2) / 12);

  tocarNota({ freq: base, duracao: 0.16, volume: 0.12, tipo: "square" });
  tocarNota({ freq: base * 1.5, atraso: 0.09, duracao: 0.24, volume: 0.12, tipo: "square" });
}

function tocarSomDePerdaDeCombo() {
  if (typeof tocarAmostra === "function" && tocarAmostra("comboPerdido", { volume: 0.7 })) return;

  tocarNota({ freq: 330, freqFinal: 110, duracao: 0.32, volume: 0.13, tipo: "sawtooth" });
}
//@@ARQUIVO js/quase-colisao/parametros.js
/* js/quase-colisao/parametros.js
   AJUSTES da quase-colisão. É aqui que se calibra o "risco e recompensa".

   Uma quase-colisão acontece quando um veículo (ou barreira) passa pelo
   jogador SEM bater, com uma folga lateral pequena. A folga é medida a
   partir da hitbox (84% da largura visual), em unidades de faixa:

        0.07  →  os carros quase se tocam: visualmente a lataria "raspa"
        0.30  →  ainda perto, mas com margem

   Duas faixas vizinhas, com os carros no centro de cada uma, têm folga 0.56:
   dirigir normalmente NUNCA conta como quase-colisão.
*/

const QUASE_COLISAO = {
  // Do mais apertado para o mais folgado (vale a primeira que couber)
  niveis: [
    { nome: "RENTE", folga: 0.07, pontos: 120, turbo: 15, cor: "#ff2e63", faiscas: 14 },
    { nome: "PERTO", folga: 0.16, pontos: 50, turbo: 8, cor: "#ffd23f", faiscas: 6 },
    { nome: "QUASE", folga: 0.30, pontos: 20, turbo: 4, cor: "#37f2ff", faiscas: 0 },
  ],

  // Tempo (em quadros, 60 = 1 s) para encadear a próxima e manter a sequência
  janelaDaSequencia: 180,

  // Multiplicador da sequência = quase-colisões seguidas, até este limite
  // (não confundir com o COMBO de pontuação, em combo/)
  multiplicadorMax: 5,
};
//@@ARQUIVO js/quase-colisao/deteccao.js
/* js/quase-colisao/deteccao.js
   Detecta a quase-colisão: acompanha a folga lateral enquanto um obstáculo
   atravessa a profundidade do jogador e, quando ele termina de passar,
   classifica a menor folga registrada.

   Usa a MESMA janela de profundidade da colisão (obstaculos/colisao.js),
   inclusive a varredura por quadros: em alta velocidade o obstáculo pode
   "pular" a janela inteira em um quadro e ainda assim é avaliado.
*/

// Chamado pelo movimento a cada quadro, para cada obstáculo
function observarQuaseColisao(obstaculo) {
  const def = tipoDe(obstaculo);

  // Só vale para o que machuca (carros, caminhão, moto, barreira)
  if (!def.duro || obstaculo.quaseAvaliado) return;

  const naJanela =
    obstaculo.z <= PLAYER_Z + def.profundidade &&
    obstaculo.prevZ >= PLAYER_Z - def.profundidade;

  if (naJanela) {
    const folga = Math.max(0, folgaLateral(obstaculo));

    obstaculo.folgaMinima = Math.min(
      obstaculo.folgaMinima === undefined ? Infinity : obstaculo.folgaMinima,
      folga
    );
  }

  // Já passou por completo? Então avalia.
  if (jaPassouDoJogador(obstaculo) && obstaculo.folgaMinima !== undefined) {
    obstaculo.quaseAvaliado = true;

    const nivel = classificarFolga(obstaculo.folgaMinima);
    if (nivel) registrarQuaseColisao(nivel, obstaculo);
  }
}

// Espaço livre entre as hitboxes (positivo = não encostam)
function folgaLateral(obstaculo) {
  const distancia = Math.abs(obstaculo.worldX - player.worldX);

  return distancia - distanciaDeContato(obstaculo);
}

function classificarFolga(folga) {
  return QUASE_COLISAO.niveis.find((nivel) => folga <= nivel.folga) || null;
}
//@@ARQUIVO js/quase-colisao/pontuacao.js
/* js/quase-colisao/pontuacao.js
   Pontuação e SEQUÊNCIA das quase-colisões.

   Recompensas por quase-colisão:
     - pontos do nível (RENTE / PERTO / QUASE) × multiplicador da sequência
     - um pouco de energia de turbo (risco alimenta o turbo)

   Sequência: quase-colisões encadeadas dentro da janela de tempo aumentam o
   multiplicador. Bater num cone ou derrapar no óleo quebra a sequência.
   (O COMBO de pontuação, que vale para a partida toda, fica em combo/.)
*/

const quase = {
  sequencia: 0,        // quase-colisões seguidas
  temporizador: 0,     // quadros restantes para manter a sequência
  total: 0,            // quantas houve na partida
  melhorSequencia: 0,
  pontos: 0,           // pontos ganhos só com quase-colisões
};

function reiniciarQuaseColisoes() {
  quase.sequencia = 0;
  quase.temporizador = 0;
  quase.total = 0;
  quase.melhorSequencia = 0;
  quase.pontos = 0;

  if (typeof limparFeedbackDeQuaseColisao === "function") limparFeedbackDeQuaseColisao();
}

function multiplicadorDaSequencia() {
  return Math.min(QUASE_COLISAO.multiplicadorMax, Math.max(1, quase.sequencia));
}

function registrarQuaseColisao(nivel, obstaculo) {
  quase.sequencia = quase.temporizador > 0 ? quase.sequencia + 1 : 1;
  quase.temporizador = QUASE_COLISAO.janelaDaSequencia;

  const multiplicador = multiplicadorDaSequencia();
  // Entra pela pontuação central (bônus globais, como PONTOS x2, valem aqui também)
  const pontos = adicionarPontos(nivel.pontos * multiplicador);
  gameState.turboEnergy = Math.min(100, gameState.turboEnergy + nivel.turbo);

  quase.total++;
  quase.pontos += pontos;
  quase.melhorSequencia = Math.max(quase.melhorSequencia, multiplicador);

  // De que lado o obstáculo passou (+1 direita, -1 esquerda)
  const lado = obstaculo.worldX >= player.worldX ? 1 : -1;

  emitirFeedbackDeQuaseColisao(nivel, pontos, multiplicador, lado);
}

// Chamado a cada quadro: a sequência expira se ninguém encadear a tempo
function atualizarSequencia(dt) {
  if (quase.temporizador <= 0) return;

  quase.temporizador -= dt;

  if (quase.temporizador <= 0) quebrarSequencia();
}

function quebrarSequencia() {
  quase.sequencia = 0;
  quase.temporizador = 0;
}

// Texto para a tela de Game Over (vazio se não houve nenhuma)
function resumoDeQuaseColisoes() {
  if (quase.total === 0) return "";

  return traduzir("resumo.quase", {
    total: quase.total,
    pontos: quase.pontos,
    sequencia: quase.melhorSequencia,
  });
}
//@@ARQUIVO js/quase-colisao/feedback.js
/* js/quase-colisao/feedback.js
   Feedback da quase-colisão: texto que sobe ao lado do carro, faíscas
   (nas mais apertadas), leve tremor de câmera e som.
*/

const popupsDeQuaseColisao = [];
const DURACAO_DO_POPUP = 60;
const ESPACO_ENTRE_POPUPS = 34;   // pixels que o texto antigo sobe a cada novo

// Em pé cada unidade vira ~2 pixels: o texto fica menor e sobe menos, para não cobrir os carros que vêm de frente
function fatorDoPopup() {
  return VISTA.retrato ? 0.55 : 1;
}

function limparFeedbackDeQuaseColisao() {
  popupsDeQuaseColisao.length = 0;
}

// lado: +1 o obstáculo passou pela direita, -1 pela esquerda
function emitirFeedbackDeQuaseColisao(nivel, pontos, multiplicador, lado) {
  const caixa = obterCaixaDoJogador();
  const x = caixa.cx + lado * caixa.w * 0.85;

  // Os textos anteriores sobem para dar lugar ao novo (nunca se sobrepõem)
  popupsDeQuaseColisao.forEach((antigo) => { antigo.y -= ESPACO_ENTRE_POPUPS * fatorDoPopup(); });

  popupsDeQuaseColisao.push({
    // O nome do nível (RENTE/PERTO/QUASE) é a chave; o texto é traduzido ao desenhar
    nivel: nivel.nome,
    detalhe: multiplicador > 1 ? `+${pontos}  x${multiplicador}` : `+${pontos}`,
    x,
    y: caixa.y + caixa.h * 0.1,
    vida: DURACAO_DO_POPUP,
    cor: nivel.cor,
    tamanho: (nivel.nome === "RENTE" ? 17 : nivel.nome === "PERTO" ? 14 : 12) * fatorDoPopup(),
    sobe: fatorDoPopup(),
  });

  // Faíscas no ponto onde os carros quase se tocam
  for (let i = 0; i < nivel.faiscas; i++) {
    const vida = 14 + Math.random() * 10;

    criarParticula({
      x: caixa.cx + lado * caixa.w * 0.5,
      y: caixa.y + caixa.h * (0.45 + Math.random() * 0.4),
      vx: lado * (0.5 + Math.random() * 2.4),
      vy: (Math.random() - 0.6) * 2.2,
      vida, vidaMax: vida,
      tamanho: 1 + Math.random() * 1.2,
      cresce: -0.04,
      cor: i % 2 === 0 ? "#ffffff" : nivel.cor,
      tipo: "fagulha",
      gravidade: 0.05,
    });
  }

  gameState.tremor = Math.max(gameState.tremor, nivel.nome === "RENTE" ? 2.5 : 1);

  if (typeof tocarSomDeQuaseColisao === "function") {
    tocarSomDeQuaseColisao(nivel, multiplicador);
  }
}

function atualizarFeedbackDeQuaseColisao(dt) {
  for (let i = popupsDeQuaseColisao.length - 1; i >= 0; i--) {
    const p = popupsDeQuaseColisao[i];

    p.y -= 0.55 * (p.sobe || 1) * dt;
    p.vida -= dt;

    if (p.vida <= 0) popupsDeQuaseColisao.splice(i, 1);
  }
}

function desenharFeedbackDeQuaseColisao() {
  if (!popupsDeQuaseColisao.length) return;

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";

  popupsDeQuaseColisao.forEach((p) => {
    const tempo = DURACAO_DO_POPUP - p.vida;
    const alfa = Math.min(1, p.vida / 18) * (VISTA.retrato ? 0.85 : 1);

    // "Pop": começa maior e assenta nos primeiros quadros
    const escala = 1 + 0.4 * Math.max(0, 1 - tempo / 8);
    const tamanho = p.tamanho * escala;

    // Mantém o texto dentro da tela
    const margem = 55 * fatorDoPopup();
    const x = Math.max(margem, Math.min(VISTA.largura - margem, p.x));

    ctx.globalAlpha = alfa;

    ctx.font = `900 ${tamanho}px ${HUD_FONTE}`;
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(8,12,24,0.9)";
    const titulo = traduzir("quase.aviso", { nome: traduzir(`quase.nivel.${p.nivel}`) });

    ctx.strokeText(titulo, x, p.y);
    ctx.fillStyle = p.cor;
    ctx.fillText(titulo, x, p.y);

    ctx.font = `800 ${tamanho * 0.72}px ${HUD_FONTE}`;
    ctx.strokeText(p.detalhe, x, p.y + tamanho * 0.9);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(p.detalhe, x, p.y + tamanho * 0.9);
  });

  ctx.restore();
}
//@@ARQUIVO js/quase-colisao/hud-sequencia.js
/* js/quase-colisao/hud-sequencia.js
   Medidor da SEQUÊNCIA de quase-colisões no topo da tela (abaixo da etiqueta
   de nível): mostra o multiplicador e uma barra que esvazia até acabar.
*/

const CORES_DA_SEQUENCIA = ["#37f2ff", "#37f2ff", "#7dffb0", "#ffd23f", "#ff8a2a", "#ff2e63"];

function desenharMedidorDeSequencia() {
  if (quase.sequencia < 1 || quase.temporizador <= 0) return;

  const multiplicador = multiplicadorDaSequencia();
  const cor = CORES_DA_SEQUENCIA[multiplicador];
  const restante = quase.temporizador / QUASE_COLISAO.janelaDaSequencia;

  // Em pé o medidor vira uma pequena etiqueta no canto esquerdo (abaixo do painel de combo), fora da
  // pista: no centro ele tapava a região de onde vêm os carros
  const cx = VISTA.retrato ? 36 : VISTA.largura / 2;
  const topo = VISTA.retrato ? 44 : 26;

  ctx.save();

  if (VISTA.retrato) {
    ctx.translate(cx, topo);
    ctx.scale(0.5, 0.5);
    ctx.translate(-cx, -topo);
    ctx.globalAlpha = 0.9;
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Painel
  ctx.fillStyle = "rgba(6,12,24,0.7)";
  ctx.fillRect(cx - 62, topo, 124, 26);

  // Barra de tempo restante
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(cx - 58, topo + 20, 116, 3);
  ctx.fillStyle = cor;
  ctx.fillRect(cx - 58, topo + 20, 116 * restante, 3);

  // Texto
  ctx.shadowColor = cor;
  ctx.shadowBlur = multiplicador >= QUASE_COLISAO.multiplicadorMax ? 12 : 6;
  ctx.fillStyle = cor;
  ctx.font = `900 13px ${HUD_FONTE}`;
  ctx.fillText(traduzir("hud.sequencia", { n: multiplicador }), cx, topo + 10);

  ctx.restore();
}
//@@ARQUIVO js/quase-colisao/som.js
/* js/quase-colisao/som.js
   Som da quase-colisão, montado com o sintetizador (audio/sintetizador.js):
     - "whoosh": ruído que varre de grave para agudo
     - "ding": nota que sobe a cada passo da sequência, premiando o encadeamento
*/

function tocarSomDeQuaseColisao(nivel, multiplicador) {
  const forca = nivel.nome === "RENTE" ? 1 : nivel.nome === "PERTO" ? 0.75 : 0.5;

  if (typeof tocarAmostra === "function" && tocarAmostra("quaseColisaoVento", { volume: 0.7 * forca })) {
    tocarAmostra("quaseColisaoDing", { volume: 0.6 * forca, taxa: Math.pow(2, ((multiplicador - 1) * 2) / 12), atraso: 0.05 });
    return;
  }

  tocarRuidoVarrido({ de: 350, ate: 2200, duracao: 0.28, volume: 0.16 * forca });

  // Sobe um tom (2 semitons) a cada quase-colisão encadeada
  tocarNota({
    freq: 523.25 * Math.pow(2, ((multiplicador - 1) * 2) / 12),
    atraso: 0.04,
    duracao: 0.38,
    volume: 0.14 * forca,
  });
}
//@@ARQUIVO js/powerups/parametros.js
/* js/powerups/parametros.js
   AJUSTES dos power-ups: com que frequência aparecem e como são coletados.
   (O que cada um faz e por quanto tempo está em powerups/tipos.js.)
*/

const POWERUPS = {
  // Quadros até o primeiro item (60 = 1 s): aparece cedo para o jogador conhecer
  primeiroEm: 420,

  // Quadros entre um item e o próximo: [mín, máx]
  intervalo: [660, 960],

  // Só um item por vez na pista
  maximoNaPista: 1,

  // Coleta: largura do item (em faixas) e meia janela de profundidade
  larguraDeColeta: 0.6,
  profundidadeDeColeta: 0.25,

  // Folga de z em que o item não pode ficar numa faixa fechada por obstáculos
  janelaSegura: 3.2,

  // Depois que o escudo se quebra, a batida seguinte também é ignorada
  // por este tempo (evita perder o escudo e bater no mesmo instante)
  invulnerabilidade: 75,

  // Quão rápido a câmera lenta entra e sai (0 a 1 por quadro)
  suavizacaoDoTempo: 0.12,
};
//@@ARQUIVO js/powerups/tipos.js
/* js/powerups/tipos.js
   CATÁLOGO dos power-ups. É só dados: para criar um novo, descreva-o aqui,
   desenhe o ícone em powerups/desenho/icones.js e trate o efeito em
   powerups/efeitos.js.

   Campos:
     rotulo    chave do texto que aparece na tela ao coletar (em idiomas/textos/)
     cor/cor2  cor principal e cor escura (disco, brilho, HUD)
     icone     nome do ícone em desenho/icones.js
     duracao   quadros de efeito (60 = 1 s); 0 = efeito instantâneo
     peso      chance relativa de ser sorteado
*/

const TIPOS_DE_POWERUP = {
  // Recarrega o turbo na hora
  nitro: {
    rotulo: "powerup.nitro", cor: "#37f2ff", cor2: "#0a8fb5", icone: "raio",
    duracao: 0, peso: 3, energia: 40,
  },

  // Absorve UMA batida (carro, caminhão, moto ou barreira)
  escudo: {
    rotulo: "powerup.escudo", cor: "#5aa8ff", cor2: "#2a4fd0", icone: "escudo",
    duracao: 900, peso: 3,
  },

  // Desacelera o mundo: mais tempo para reagir, o volante continua igual
  lentidao: {
    rotulo: "powerup.lentidao", cor: "#b68cff", cor2: "#6a3fd0", icone: "relogio",
    duracao: 360, peso: 2, fator: 0.6,
  },

  // Dobra TODOS os pontos ganhos (tempo, desvios e quase-colisões)
  dobro: {
    rotulo: "powerup.dobro", cor: "#ffd23f", cor2: "#d98a00", icone: "dobro",
    duracao: 600, peso: 2, multiplicador: 2,
  },
};
//@@ARQUIVO js/powerups/estado.js
/* js/powerups/estado.js
   Estado dos efeitos ativos e consultas usadas pelo resto do jogo.
   Cada valor é o número de quadros que ainda restam (0 = inativo).
*/

const powerUps = {
  escudo: 0,
  lentidao: 0,
  dobro: 0,

  // Janela em que batidas são ignoradas logo após o escudo se quebrar
  invulneravel: 0,

  // Escala do tempo do mundo (1 = normal), suavizada entre 1 e o fator da lentidão
  fatorDeTempo: 1,

  // Estatísticas da partida
  coletados: 0,
  escudosUsados: 0,
};

function reiniciarPowerUps() {
  powerUps.escudo = 0;
  powerUps.lentidao = 0;
  powerUps.dobro = 0;
  powerUps.invulneravel = 0;
  powerUps.fatorDeTempo = 1;
  powerUps.coletados = 0;
  powerUps.escudosUsados = 0;

  if (typeof limparItensDePowerUp === "function") limparItensDePowerUp();
  if (typeof limparFeedbackDePowerUps === "function") limparFeedbackDePowerUps();
  if (typeof reiniciarGeracaoDePowerUps === "function") reiniciarGeracaoDePowerUps();
}

function powerUpAtivo(tipo) {
  return powerUps[tipo] > 0;
}

function escudoAtivo() {
  return powerUps.escudo > 0;
}

// Há algum efeito em curso? Conta o escudo, a câmera lenta, o pontos x2 e a
// janela de invulnerabilidade logo após o escudo quebrar (a bolha ainda
// aparece na tela). Usado pelo sorteio: o escudo só sai com tudo parado.
function algumEfeitoDePowerUpAtivo() {
  if (powerUps.invulneravel > 0) return true;

  return Object.keys(TIPOS_DE_POWERUP).some(
    (tipo) => TIPOS_DE_POWERUP[tipo].duracao > 0 && powerUpAtivo(tipo)
  );
}

// Contagem regressiva dos efeitos e suavização da câmera lenta
function atualizarPowerUps(dt) {
  powerUps.escudo = Math.max(0, powerUps.escudo - dt);
  powerUps.lentidao = Math.max(0, powerUps.lentidao - dt);
  powerUps.dobro = Math.max(0, powerUps.dobro - dt);
  powerUps.invulneravel = Math.max(0, powerUps.invulneravel - dt);

  const alvo = powerUps.lentidao > 0 ? TIPOS_DE_POWERUP.lentidao.fator : 1;
  powerUps.fatorDeTempo += (alvo - powerUps.fatorDeTempo) * POWERUPS.suavizacaoDoTempo * dt;

  if (typeof emitirBrilhoDoDobro === "function") emitirBrilhoDoDobro(dt);
}

// Quanto a velocidade do mundo é multiplicada pelos power-ups (câmera lenta)
function fatorDeVelocidadeDosPowerUps() {
  return powerUps.fatorDeTempo;
}

// Quanto os pontos são multiplicados pelos power-ups (pontos x2)
function multiplicadorDePontosDosPowerUps() {
  return powerUps.dobro > 0 ? TIPOS_DE_POWERUP.dobro.multiplicador : 1;
}

// Linha para a tela de Game Over (vazia se nada foi coletado)
function resumoDePowerUps() {
  if (powerUps.coletados === 0) return "";

  const salvou = powerUps.escudosUsados > 0
    ? traduzir("resumo.escudoSalvou", { n: powerUps.escudosUsados })
    : "";

  return traduzir("resumo.powerups", { coletados: powerUps.coletados, salvou });
}
//@@ARQUIVO js/powerups/itens.js
/* js/powerups/itens.js
   Os itens de power-up na pista: criação, aproximação e coleta.
   Eles ficam parados no asfalto (aproximam-se na velocidade da pista),
   então chegam ao jogador junto com os cones e o óleo.

   Não são obstáculos: vivem em lista própria e não contam para colisão,
   quase-colisão nem combo.
*/

const itensDePowerUp = [];

function limparItensDePowerUp() {
  itensDePowerUp.length = 0;
}

function criarItemDePowerUp(tipo, faixa) {
  const z = zDeSurgimento();

  const item = {
    tipo,
    faixa,
    worldX: xDaFaixa(faixa),
    z,
    prevZ: z,
    zSurgimento: z,
    tempo: 0,                        // anima giro e flutuação
    fase: Math.random() * Math.PI * 2,
  };

  itensDePowerUp.push(item);

  return item;
}

// Aproxima os itens, coleta os que o jogador tocou e descarta os que passaram
function atualizarItensDePowerUp(dt, avanco) {
  for (let i = itensDePowerUp.length - 1; i >= 0; i--) {
    const item = itensDePowerUp[i];

    item.prevZ = item.z;
    item.z -= avanco;
    item.tempo += dt;

    if (itemFoiColetado(item)) {
      itensDePowerUp.splice(i, 1);
      aplicarPowerUp(item.tipo);
      continue;
    }

    if (item.z < Z_MIN_DRAW - 0.1) itensDePowerUp.splice(i, 1);
  }
}

// Mesma varredura em profundidade da colisão: em alta velocidade o item
// pode "pular" a janela inteira em um quadro e ainda assim ser coletado.
function itemFoiColetado(item) {
  const nasProfundidades =
    item.z <= PLAYER_Z + POWERUPS.profundidadeDeColeta &&
    item.prevZ >= PLAYER_Z - POWERUPS.profundidadeDeColeta;

  if (!nasProfundidades) return false;

  const alcance = (PLAYER_WORLD_WIDTH * HITBOX_WIDTH_FACTOR + POWERUPS.larguraDeColeta) / 2;

  return Math.abs(item.worldX - player.worldX) < alcance;
}

// Entrega os itens para a lista de objetos da cena (ordenada por profundidade)
function listarItensDePowerUp(lista) {
  itensDePowerUp.forEach((item) => {
    lista.push({ tipo: "powerup", z: item.z, ref: item });
  });
}
//@@ARQUIVO js/powerups/geracao.js
/* js/powerups/geracao.js
   QUANDO e QUAL power-up aparece. Segue um ritmo próprio, independente do
   diretor de obstáculos (dificuldade/), mas respeita as faixas fechadas
   por ele: nunca coloca um item onde só se chega batendo.
*/

const geradorDePowerUps = { temporizador: POWERUPS.primeiroEm };

function reiniciarGeracaoDePowerUps() {
  geradorDePowerUps.temporizador = POWERUPS.primeiroEm;
}

function atualizarGeracaoDePowerUps(dt) {
  geradorDePowerUps.temporizador -= dt;
  if (geradorDePowerUps.temporizador > 0) return;

  // Já há um item na pista: espera um pouco
  if (itensDePowerUp.length >= POWERUPS.maximoNaPista) {
    geradorDePowerUps.temporizador = 60;
    return;
  }

  const faixa = faixaLivreParaItem();

  // Pista cheia agora: tenta de novo daqui a pouco
  if (faixa === null) {
    geradorDePowerUps.temporizador = 45;
    return;
  }

  criarItemDePowerUp(sortearPowerUp(), faixa);

  const [min, max] = POWERUPS.intervalo;
  geradorDePowerUps.temporizador = min + Math.random() * (max - min);
}

// Faixa sem obstáculo duro por perto (nem a caminho, na fila do diretor)
function faixaLivreParaItem() {
  const z = zDeSurgimento();
  const fechadas = faixasBloqueadasEm(z - POWERUPS.janelaSegura, z + POWERUPS.janelaSegura);

  if (typeof diretor !== "undefined") {
    diretor.fila.forEach((peca) => {
      const def = TIPOS_DE_OBSTACULO[peca.tipo];
      if (!def.duro || peca.atraso > 90) return;

      const x = peca.x !== undefined ? peca.x : xDaFaixa(peca.faixa);
      faixasCobertas(x, def.largura).forEach((f) => fechadas.add(f));
    });
  }

  const livres = [];

  for (let f = 0; f < LANE_COUNT; f++) {
    if (!fechadas.has(f)) livres.push(f);
  }

  return livres.length ? livres[Math.floor(Math.random() * livres.length)] : null;
}

// Peso de cada tipo agora: o escudo só entra no sorteio quando NENHUM efeito
// está ativo; o que está ativo é menos provável; e o nitro aparece mais
// quando o turbo está vazio.
function pesoDoPowerUp(tipo) {
  let peso = TIPOS_DE_POWERUP[tipo].peso;

  if (tipo === "escudo" && algumEfeitoDePowerUpAtivo()) return 0;
  if (powerUpAtivo(tipo)) peso *= 0.2;
  if (tipo === "nitro") peso *= 0.5 + (100 - gameState.turboEnergy) / 50;

  return peso;
}

function sortearPowerUp() {
  const nomes = Object.keys(TIPOS_DE_POWERUP);
  const pesos = nomes.map(pesoDoPowerUp);
  const total = pesos.reduce((soma, p) => soma + p, 0);

  if (total <= 0) return "nitro";

  let sorteio = Math.random() * total;

  for (let i = 0; i < nomes.length; i++) {
    sorteio -= pesos[i];
    if (sorteio <= 0) return nomes[i];
  }

  return nomes[0];
}
//@@ARQUIVO js/powerups/efeitos.js
/* js/powerups/efeitos.js
   O que cada power-up FAZ quando é coletado e como o escudo reage a uma
   batida. A duração e os valores ficam em powerups/tipos.js.
*/

function aplicarPowerUp(tipo) {
  const def = TIPOS_DE_POWERUP[tipo];

  powerUps.coletados++;

  if (tipo === "nitro") {
    gameState.turboEnergy = Math.min(100, gameState.turboEnergy + def.energia);
    gameState.speedEffect = Math.min(1, gameState.speedEffect + 0.25);
  } else {
    // Coletar de novo apenas renova o tempo (efeitos não se acumulam)
    powerUps[tipo] = def.duracao;
  }

  emitirFeedbackDeColeta(def);

  if (typeof tocarSomDePowerUp === "function") tocarSomDePowerUp(tipo);
}

// Chamado pela colisão antes de uma batida. Devolve true se algo a absorveu
// (o obstáculo então é removido e a partida continua).
function tentarAbsorverBatida(obstaculo) {
  // Logo após o escudo quebrar, a batida seguinte também é ignorada
  if (powerUps.invulneravel > 0) {
    emitirImpactoSemDano();
    return true;
  }

  if (!escudoAtivo()) return false;

  powerUps.escudo = 0;
  powerUps.invulneravel = POWERUPS.invulnerabilidade;
  powerUps.escudosUsados++;

  gameState.tremor = Math.max(gameState.tremor, 4);
  gameState.flash = Math.max(gameState.flash, 0.35);

  emitirQuebraDeEscudo();

  if (typeof tocarSomDeEscudoQuebrando === "function") tocarSomDeEscudoQuebrando();

  return true;
}
//@@ARQUIVO js/powerups/feedback.js
/* js/powerups/feedback.js
   Feedback visual dos power-ups: texto ao coletar, estilhaços do escudo
   e brilho dourado do "pontos x2".
*/

const popupsDePowerUp = [];
const aneisDeEscudo = [];

const DURACAO_DO_POPUP_DE_POWERUP = 70;

function limparFeedbackDePowerUps() {
  popupsDePowerUp.length = 0;
  aneisDeEscudo.length = 0;
}

// ----- Coleta -----
function emitirFeedbackDeColeta(def) {
  const caixa = obterCaixaDoJogador();

  // Textos antigos sobem para dar lugar ao novo
  popupsDePowerUp.forEach((p) => { p.y -= 20; });

  popupsDePowerUp.push({
    // Traduzido ao desenhar (o idioma pode mudar com o texto na tela)
    rotulo: def.rotulo,
    energia: def.energia,
    x: caixa.cx,
    y: caixa.y - 8,
    vida: DURACAO_DO_POPUP_DE_POWERUP,
    cor: def.cor,
  });

  // Anel que se expande a partir do carro
  aneisDeEscudo.push({ x: caixa.cx, y: caixa.y + caixa.h * 0.5, raio: caixa.w * 0.4, vida: 24, vidaMax: 24, cor: def.cor });

  for (let i = 0; i < 14; i++) {
    const ang = Math.random() * Math.PI * 2;
    const vida = 16 + Math.random() * 10;

    criarParticula({
      x: caixa.cx, y: caixa.y + caixa.h * 0.5,
      vx: Math.cos(ang) * (1 + Math.random() * 2.5),
      vy: Math.sin(ang) * (1 + Math.random() * 2.5),
      vida, vidaMax: vida,
      tamanho: 1.2 + Math.random() * 1.4,
      cresce: -0.04,
      cor: i % 2 === 0 ? "#ffffff" : def.cor,
      tipo: "fagulha",
    });
  }
}

// ----- Escudo quebrando -----
function emitirQuebraDeEscudo() {
  const caixa = obterCaixaDoJogador();
  const cor = TIPOS_DE_POWERUP.escudo.cor;

  aneisDeEscudo.push({ x: caixa.cx, y: caixa.y + caixa.h * 0.5, raio: caixa.w * 0.7, vida: 30, vidaMax: 30, cor });

  for (let i = 0; i < 30; i++) {
    const ang = Math.random() * Math.PI * 2;
    const vida = 20 + Math.random() * 16;

    criarParticula({
      x: caixa.cx + Math.cos(ang) * caixa.w * 0.6,
      y: caixa.y + caixa.h * 0.5 + Math.sin(ang) * caixa.h * 0.5,
      vx: Math.cos(ang) * (1.5 + Math.random() * 3),
      vy: Math.sin(ang) * (1.5 + Math.random() * 3),
      vida, vidaMax: vida,
      tamanho: 1.4 + Math.random() * 2,
      cresce: -0.05,
      cor: i % 3 === 0 ? "#ffffff" : cor,
      tipo: "fagulha",
      gravidade: 0.04,
    });
  }
}

// Batida ignorada durante a invulnerabilidade: só umas faíscas
function emitirImpactoSemDano() {
  const caixa = obterCaixaDoJogador();

  for (let i = 0; i < 8; i++) {
    const vida = 12 + Math.random() * 8;

    criarParticula({
      x: caixa.cx + (Math.random() - 0.5) * caixa.w,
      y: caixa.y + caixa.h * 0.3,
      vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 3,
      vida, vidaMax: vida, tamanho: 1.2, cresce: -0.04,
      cor: "#9fd0ff", tipo: "fagulha",
    });
  }
}

// ----- Pontos x2: faíscas douradas subindo dos lados do carro -----
function emitirBrilhoDoDobro(dt) {
  if (powerUps.dobro <= 0 || Math.random() > 0.3 * dt) return;

  const caixa = obterCaixaDoJogador();
  const lado = Math.random() < 0.5 ? -1 : 1;
  const vida = 22 + Math.random() * 14;

  criarParticula({
    x: caixa.cx + lado * caixa.w * (0.45 + Math.random() * 0.15),
    y: caixa.y + caixa.h * (0.3 + Math.random() * 0.5),
    vx: lado * 0.2, vy: -0.8 - Math.random() * 0.8,
    vida, vidaMax: vida, tamanho: 1.3, cresce: -0.03,
    cor: "#ffd23f", tipo: "fagulha",
  });
}

// ----- Animação e desenho -----
function atualizarFeedbackDePowerUps(dt) {
  for (let i = popupsDePowerUp.length - 1; i >= 0; i--) {
    const p = popupsDePowerUp[i];

    p.y -= 0.5 * dt;
    p.vida -= dt;

    if (p.vida <= 0) popupsDePowerUp.splice(i, 1);
  }

  for (let i = aneisDeEscudo.length - 1; i >= 0; i--) {
    aneisDeEscudo[i].vida -= dt;

    if (aneisDeEscudo[i].vida <= 0) aneisDeEscudo.splice(i, 1);
  }
}

function desenharFeedbackDePowerUps() {
  ctx.save();

  // Anéis que se expandem e somem
  aneisDeEscudo.forEach((a) => {
    const t = 1 - a.vida / a.vidaMax;

    ctx.globalAlpha = (1 - t) * 0.9;
    ctx.strokeStyle = a.cor;
    ctx.lineWidth = 3 * (1 - t) + 1;
    ctx.beginPath();
    ctx.ellipse(a.x, a.y, a.raio * (1 + t * 1.4), a.raio * 0.8 * (1 + t * 1.4), 0, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Textos
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";

  // Texto com pelo menos ~9 px reais de altura, mesmo com o canvas reduzido
  const tamanhoBase = Math.min(22, Math.max(15, 9 / escalaDeExibicaoDoCanvas())) * (VISTA.retrato ? 0.6 : 1);

  popupsDePowerUp.forEach((p) => {
    const tempo = DURACAO_DO_POPUP_DE_POWERUP - p.vida;
    const escala = 1 + 0.35 * Math.max(0, 1 - tempo / 8);

    ctx.globalAlpha = Math.min(1, p.vida / 20);
    ctx.font = `900 ${tamanhoBase * escala}px ${HUD_FONTE}`;
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "rgba(8,12,24,0.92)";
    const texto = traduzir(p.rotulo, { energia: p.energia });

    ctx.strokeText(texto, p.x, p.y);
    ctx.fillStyle = p.cor;
    ctx.fillText(texto, p.x, p.y);
  });

  ctx.restore();
}
//@@ARQUIVO js/powerups/som.js
/* js/powerups/som.js
   Sons dos power-ups, sintetizados (audio/sintetizador.js).
*/

function tocarSomDePowerUp(tipo) {
  const gravado = { nitro: "powerNitro", escudo: "powerEscudo", lentidao: "powerLentidao", dobro: "powerDobro" }[tipo];

  if (gravado && typeof tocarAmostra === "function" && tocarAmostra(gravado, { volume: 0.8 })) return;

  switch (tipo) {
    case "nitro":
      tocarRuidoVarrido({ de: 300, ate: 3200, duracao: 0.3, volume: 0.15 });
      tocarNota({ freq: 880, atraso: 0.05, duracao: 0.25, volume: 0.12, tipo: "square" });
      break;

    case "escudo":
      tocarNota({ freq: 523, duracao: 0.18, volume: 0.13 });
      tocarNota({ freq: 784, atraso: 0.1, duracao: 0.3, volume: 0.13 });
      tocarNota({ freq: 1175, atraso: 0.2, duracao: 0.35, volume: 0.08, tipo: "sine" });
      break;

    case "lentidao":
      tocarNota({ freq: 700, freqFinal: 180, duracao: 0.55, volume: 0.13, tipo: "sine" });
      break;

    case "dobro":
      tocarNota({ freq: 988, duracao: 0.1, volume: 0.11, tipo: "square" });
      tocarNota({ freq: 1319, atraso: 0.08, duracao: 0.28, volume: 0.11, tipo: "square" });
      break;
  }
}

function tocarSomDeEscudoQuebrando() {
  if (typeof tocarAmostra === "function" && tocarAmostra("escudoQuebrou", { volume: 0.9 })) return;

  tocarRuidoVarrido({ de: 2400, ate: 200, duracao: 0.35, volume: 0.2, q: 0.9 });
  tocarNota({ freq: 220, freqFinal: 70, duracao: 0.3, volume: 0.15, tipo: "sawtooth" });
}
//@@ARQUIVO js/powerups/desenho/icones.js
// js/powerups/desenho/icones.js
// Ícones dos power-ups, desenhados em vetor. Usados no item da pista e no HUD.
// Cada função recebe o centro (cx, cy), o raio r e a cor de preenchimento.

function desenharIconeDePowerUp(nome, cx, cy, r, cor) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = cor;
  ctx.strokeStyle = cor;

  switch (nome) {
    case "raio": iconeRaio(r); break;
    case "escudo": iconeEscudo(r); break;
    case "relogio": iconeRelogio(r); break;
    case "dobro": iconeDobro(r); break;
  }

  ctx.restore();
}

function iconeRaio(r) {
  const pontos = [[0.2, -1], [-0.6, 0.1], [-0.08, 0.1], [-0.25, 1], [0.62, -0.18], [0.1, -0.18]];

  ctx.beginPath();
  pontos.forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(x * r, y * r);
    else ctx.lineTo(x * r, y * r);
  });
  ctx.closePath();
  ctx.fill();
}

function iconeEscudo(r) {
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(0.85 * r, -0.65 * r);
  ctx.lineTo(0.8 * r, 0.1 * r);
  ctx.quadraticCurveTo(0.7 * r, 0.65 * r, 0, r);
  ctx.quadraticCurveTo(-0.7 * r, 0.65 * r, -0.8 * r, 0.1 * r);
  ctx.lineTo(-0.85 * r, -0.65 * r);
  ctx.closePath();
  ctx.fill();

  // Realce na metade esquerda
  ctx.globalAlpha *= 0.35;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(0, -0.75 * r);
  ctx.lineTo(-0.6 * r, -0.5 * r);
  ctx.lineTo(-0.58 * r, 0.05 * r);
  ctx.quadraticCurveTo(-0.45 * r, 0.5 * r, 0, 0.78 * r);
  ctx.closePath();
  ctx.fill();
}

function iconeRelogio(r) {
  ctx.lineWidth = Math.max(1.2, r * 0.22);
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -r * 0.5);
  ctx.lineTo(0, 0);
  ctx.lineTo(r * 0.38, r * 0.2);
  ctx.stroke();
}

function iconeDobro(r) {
  ctx.font = `900 ${r * 1.35}px ${HUD_FONTE}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("x2", 0, r * 0.06);
}
//@@ARQUIVO js/powerups/desenho/item.js
// js/powerups/desenho/item.js
// O item de power-up na pista: um disco que gira e flutua, com halo e um
// feixe de luz vertical para ser visto de longe. Usa a mesma perspectiva
// do resto do cenário.

function desenharItemDePowerUp(item) {
  const def = TIPOS_DE_POWERUP[item.tipo];
  const s = projScale(item.z);
  const u = projLen(1, s);

  if (u < 2) return;

  // Surge suavemente da névoa
  const surgimento = Math.min(1, (item.zSurgimento - item.z) / 2.2);
  if (surgimento <= 0) return;

  const cx = projX(item.worldX, s);
  const chao = projY(s);

  // Flutua e gira
  const altura = 0.44 + Math.sin(item.tempo * 0.08 + item.fase) * 0.06;
  const cy = chao - altura * u;
  const R = Math.max(2.5, 0.27 * u);

  const giro = Math.cos(item.tempo * 0.07 + item.fase);
  const largura = Math.max(0.16, Math.abs(giro));

  ctx.save();
  ctx.globalAlpha *= surgimento;

  // Sombra no asfalto
  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.beginPath();
  ctx.ellipse(cx, chao, R * 0.95, R * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  // Feixe de luz e halo (aditivos)
  ctx.globalCompositeOperation = "lighter";

  const feixe = ctx.createLinearGradient(0, chao, 0, chao - u * 1.9);
  feixe.addColorStop(0, hexParaRgba(def.cor, 0.42));
  feixe.addColorStop(1, hexParaRgba(def.cor, 0));
  ctx.fillStyle = feixe;
  ctx.fillRect(cx - R * 0.28, chao - u * 1.9, R * 0.56, u * 1.9);

  const halo = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 2.3);
  halo.addColorStop(0, hexParaRgba(def.cor, 0.55));
  halo.addColorStop(1, hexParaRgba(def.cor, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(cx - R * 2.3, cy - R * 2.3, R * 4.6, R * 4.6);

  ctx.globalCompositeOperation = "source-over";

  // Disco (a largura encolhe quando está de lado)
  const corpo = ctx.createRadialGradient(cx - R * 0.3 * largura, cy - R * 0.35, R * 0.1, cx, cy, R);
  corpo.addColorStop(0, clarearCor(def.cor, 0.35));
  corpo.addColorStop(0.7, def.cor);
  corpo.addColorStop(1, def.cor2);

  ctx.fillStyle = corpo;
  ctx.beginPath();
  ctx.ellipse(cx, cy, R * largura, R, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = Math.max(1, R * 0.12);
  ctx.beginPath();
  ctx.ellipse(cx, cy, R * largura, R, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Ícone só quando o disco está de frente
  if (largura > 0.35 && R > 5) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(largura, 1);
    desenharIconeDePowerUp(def.icone, 0, 0, R * 0.58, "#ffffff");
    ctx.restore();
  }

  ctx.restore();
}

// "#rrggbb" + opacidade → "rgba(r,g,b,a)"
function hexParaRgba(hex, alfa) {
  const [r, g, b] = hexParaRgb(hex);

  return `rgba(${r},${g},${b},${alfa})`;
}
//@@ARQUIVO js/powerups/desenho/escudo.js
// js/powerups/desenho/escudo.js
// Efeitos dos power-ups ATIVOS sobre o jogador e a tela:
//   - bolha do escudo em volta do carro (pisca quando vai acabar)
//   - câmera lenta: bordas da tela ganham um tom roxo

// Desenhada logo depois do carro do jogador
function desenharAuraDoJogador() {
  const emInvulnerabilidade = powerUps.invulneravel > 0;

  if (!escudoAtivo() && !emInvulnerabilidade) return;

  const { cx, y, w, h } = obterCaixaDoJogador();
  const cor = TIPOS_DE_POWERUP.escudo.cor;

  // Acaba em menos de 2 s? Pisca. Já quebrado? Pisca rápido.
  const acabando = escudoAtivo() && powerUps.escudo < 120;
  const pisca = emInvulnerabilidade
    ? Math.floor(performance.now() / 70) % 2 === 0
    : acabando ? Math.floor(performance.now() / 150) % 2 === 0 : true;

  if (!pisca) return;

  const pulso = 1 + Math.sin(performance.now() / 180) * 0.03;
  const centroY = y + h * 0.5;
  const rx = w * 0.78 * pulso;
  const ry = h * 0.66 * pulso;

  ctx.save();
  ctx.globalAlpha = emInvulnerabilidade && !escudoAtivo() ? 0.45 : 1;
  ctx.globalCompositeOperation = "lighter";

  // Esfera: transparente no centro, brilhante na borda
  const bolha = ctx.createRadialGradient(cx, centroY, Math.min(rx, ry) * 0.45, cx, centroY, Math.max(rx, ry));
  bolha.addColorStop(0, hexParaRgba(cor, 0));
  bolha.addColorStop(0.75, hexParaRgba(cor, 0.16));
  bolha.addColorStop(1, hexParaRgba(cor, 0.55));

  ctx.fillStyle = bolha;
  ctx.beginPath();
  ctx.ellipse(cx, centroY, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Contorno e reflexo do sol (canto superior direito)
  ctx.strokeStyle = hexParaRgba(cor, 0.85);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(cx, centroY, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.ellipse(cx, centroY, rx * 0.82, ry * 0.82, 0, -Math.PI * 0.42, -Math.PI * 0.18);
  ctx.stroke();

  ctx.restore();
}

// Depois da vinheta: tons que indicam efeitos de tela cheia
function desenharEfeitoDeTelaDePowerUps() {
  const intensidade = (1 - powerUps.fatorDeTempo) / (1 - TIPOS_DE_POWERUP.lentidao.fator);

  if (intensidade > 0.02) {
    const cor = TIPOS_DE_POWERUP.lentidao.cor;
    const g = ctx.createRadialGradient(
      VISTA.largura / 2, GAME_HEIGHT * 0.55, GAME_HEIGHT * 0.3,
      VISTA.largura / 2, GAME_HEIGHT * 0.55, VISTA.largura * 0.62
    );

    g.addColorStop(0, hexParaRgba(cor, 0));
    g.addColorStop(1, hexParaRgba(cor, 0.34 * Math.min(1, intensidade)));

    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VISTA.largura, GAME_HEIGHT);
  }
}
//@@ARQUIVO js/powerups/hud.js
/* js/powerups/hud.js
   Medidores dos power-ups ativos no canto superior direito do canvas:
   um círculo por efeito, com o ícone e um arco que esvazia com o tempo.
   O nitro é instantâneo e não aparece aqui (ele enche a barra de turbo).
*/

const EFEITOS_NO_HUD = ["escudo", "lentidao", "dobro"];

// O canvas tem VISTA.largura x 360 lógicos (640 na vista 16:9), mas em celular na vertical ele aparece com ~55%
// do tamanho. Para o ícone continuar legível, o medidor cresce quando a tela é
// pequena: raio de pelo menos RAIO_MINIMO_NA_TELA pixels reais (até o limite).
const MEDIDOR_DE_POWERUP = {
  raioNormal: 14,           // em unidades lógicas (telas grandes)
  raioMaximo: 24,
  raioEmPe: 9,
  raioMinimoNaTela: 11,     // em pixels reais da tela
  margem: 8,
  espaco: 6,
};

// Quantos pixels reais da tela cabem em 1 unidade lógica do canvas
function escalaDeExibicaoDoCanvas() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;

  if (!w || !h) return 1;

  return Math.min(w / VISTA.largura, h / GAME_HEIGHT);
}

function raioDoMedidorDePowerUp() {
  const M = MEDIDOR_DE_POWERUP;

  if (VISTA.retrato) return M.raioEmPe;    // em pé o medidor é menor: não cobre a pista

  const desejado = M.raioMinimoNaTela / escalaDeExibicaoDoCanvas();

  return Math.min(M.raioMaximo, Math.max(M.raioNormal, desejado));
}

// Centro do n-ésimo medidor (0 = o mais à direita, no canto superior)
function posicaoDoMedidorDePowerUp(indice, raio) {
  const M = MEDIDOR_DE_POWERUP;

  return {
    cx: VISTA.largura - M.margem - raio - indice * (2 * raio + M.espaco),
    cy: M.margem + 2 + raio,
  };
}

function desenharHudDePowerUps() {
  let posicao = 0;
  const raio = raioDoMedidorDePowerUp();

  EFEITOS_NO_HUD.forEach((tipo) => {
    const restante = powerUps[tipo];
    if (restante <= 0) return;

    const def = TIPOS_DE_POWERUP[tipo];
    const fracao = restante / def.duracao;

    // Vai acabar? pisca
    if (restante < 120 && Math.floor(performance.now() / 160) % 2 === 0) {
      posicao++;
      return;
    }

    const { cx, cy } = posicaoDoMedidorDePowerUp(posicao, raio);
    desenharMedidorDePowerUp(cx, cy, raio, def, fracao);
    posicao++;
  });
}

function desenharMedidorDePowerUp(cx, cy, r, def, fracao) {
  ctx.save();

  ctx.fillStyle = "rgba(6,12,24,0.78)";
  ctx.beginPath();
  ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
  ctx.fill();

  // Trilho e arco de tempo restante (começa no topo)
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.shadowColor = def.cor;
  ctx.shadowBlur = 5;
  ctx.strokeStyle = def.cor;
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fracao);
  ctx.stroke();
  ctx.shadowBlur = 0;

  desenharIconeDePowerUp(def.icone, cx, cy, r * 0.55, def.cor);

  ctx.restore();
}
//@@ARQUIVO js/dificuldade/niveis.js
/* js/dificuldade/niveis.js
   TABELA DE NÍVEIS. É aqui que se ajusta a curva de dificuldade do jogo.

   O nível sobe com a distância percorrida. Cada nível define:
     distancia      a partir de quando vale (unidades de mundo)
     intervalo      [mín, máx] quadros entre um padrão e o próximo (60 = 1 s)
     pesos          chance relativa de cada padrão (nomes de padroes.js);
                    padrão fora da lista não aparece nesse nível
     trocaDeFaixa   chance de um carro comum trocar de faixa (com aviso)

   Para um jogo mais fácil: aumente `intervalo` e `distancia`.
   Para mais variedade cedo: adicione padrões em `pesos` dos níveis iniciais.
*/

const NIVEIS = [
  { // 1 — aquecimento: só carros, um de cada vez
    distancia: 0, intervalo: [85, 110], trocaDeFaixa: 0,
    pesos: { simples: 10 },
  },
  { // 2 — entram cones, óleo e dois carros juntos
    distancia: 110, intervalo: [72, 96], trocaDeFaixa: 0.1,
    pesos: { simples: 6, slalom: 2, oleo: 2, duplo: 2 },
  },
  { // 3 — caminhões largos, motos e carros que cortam
    distancia: 260, intervalo: [64, 86], trocaDeFaixa: 0.18,
    pesos: { simples: 4, duplo: 3, slalom: 2, oleo: 2, caminhao: 2, moto: 2, cortada: 1 },
  },
  { // 4 — zonas de obras
    distancia: 450, intervalo: [58, 78], trocaDeFaixa: 0.25,
    pesos: { simples: 3, duplo: 3, slalom: 2, oleo: 2, caminhao: 2, moto: 2, cortada: 2, obras: 2 },
  },
  { // 5 — escadas de carros
    distancia: 680, intervalo: [52, 72], trocaDeFaixa: 0.3,
    pesos: { simples: 2, duplo: 3, slalom: 2, oleo: 2, caminhao: 3, moto: 3, cortada: 2, obras: 2, escada: 2 },
  },
  { // 6
    distancia: 950, intervalo: [46, 64], trocaDeFaixa: 0.35,
    pesos: { simples: 2, duplo: 3, slalom: 2, oleo: 2, caminhao: 3, moto: 3, cortada: 3, obras: 3, escada: 3 },
  },
  { // 7
    distancia: 1300, intervalo: [42, 58], trocaDeFaixa: 0.4,
    pesos: { simples: 1, duplo: 3, slalom: 2, oleo: 3, caminhao: 3, moto: 4, cortada: 3, obras: 3, escada: 3 },
  },
  { // 8 — máximo
    distancia: 1700, intervalo: [38, 52], trocaDeFaixa: 0.45,
    pesos: { simples: 1, duplo: 4, slalom: 2, oleo: 3, caminhao: 4, moto: 4, cortada: 4, obras: 3, escada: 4 },
  },
];

// Quantos quadros o aviso "NÍVEL N" fica na tela
const AVISO_DE_NIVEL = 110;

function calcularNivel(distancia) {
  let nivel = 1;

  NIVEIS.forEach((n, i) => {
    if (distancia >= n.distancia) nivel = i + 1;
  });

  return nivel;
}

function configuracaoDoNivel() {
  return NIVEIS[Math.min(gameState.nivel, NIVEIS.length) - 1];
}

// Sobe de nível quando a distância permite e conta o tempo do aviso
function atualizarNivel(dt) {
  const nivel = calcularNivel(gameState.worldDistance);

  if (nivel > gameState.nivel) {
    gameState.nivel = nivel;
    gameState.nivelAviso = AVISO_DE_NIVEL;
  }

  if (gameState.nivelAviso > 0) gameState.nivelAviso -= dt;
}
//@@ARQUIVO js/dificuldade/padroes.js
/* js/dificuldade/padroes.js
   CATÁLOGO DE PADRÕES de obstáculos. Cada padrão é uma pequena "cena":
   uma lista de obstáculos com o atraso (em quadros) de cada um.

   Regras de projeto — todo padrão precisa ser possível de passar:
     - o atraso é em QUADROS (tempo), não em distância: assim o tempo de
       reação é o mesmo em qualquer velocidade;
     - nenhum padrão fecha as três faixas ao mesmo tempo
       (o diretor ainda confere isso antes de criar cada peça).

   Cada especificação aceita: tipo, faixa | x, atraso, velocidade,
   comportamento, alvoForcado, cor (ver obstaculos/criacao.js).
*/

// Velocidade de quem troca de faixa: lento o bastante para dar tempo
const VELOCIDADE_DE_QUEM_TROCA = [0.7, 0.78];

function sortearEntre(min, max) {
  return min + Math.random() * (max - min);
}

function faixaAleatoria(excluir = []) {
  const opcoes = [];

  for (let f = 0; f < LANE_COUNT; f++) {
    if (!excluir.includes(f)) opcoes.push(f);
  }

  return opcoes[Math.floor(Math.random() * opcoes.length)];
}

// 85% carro comum, 15% viatura
function tipoDeCarroComum() {
  return Math.random() < 0.15 ? "police" : "civilian";
}

const PADROES = {
  // Um carro; nos níveis altos pode trocar de faixa avisando com o pisca
  simples: {
    custo: 1,
    gerar(cfg) {
      const troca = Math.random() < cfg.trocaDeFaixa;

      return [{
        tipo: tipoDeCarroComum(),
        faixa: faixaAleatoria(),
        comportamento: troca ? "trocaDeFaixa" : null,
        velocidade: troca ? sortearEntre(...VELOCIDADE_DE_QUEM_TROCA) : undefined,
      }];
    },
  },

  // Dois carros lado a lado, sobra uma faixa
  duplo: {
    custo: 2,
    gerar() {
      const a = faixaAleatoria();
      const b = faixaAleatoria([a]);
      const velocidade = sortearEntre(0.85, 1.1);

      return [
        { tipo: tipoDeCarroComum(), faixa: a, velocidade },
        { tipo: tipoDeCarroComum(), faixa: b, velocidade },
      ];
    },
  },

  // Caminhão de carga larga: cobre duas faixas, sobra uma. É lento.
  caminhao: {
    custo: 2.5,
    gerar() {
      const x = Math.floor(Math.random() * (LANE_COUNT - 1)) - (LANE_COUNT - 2) / 2;   // entre duas faixas vizinhas

      return [{ tipo: "truck", x }];
    },
  },

  // Moto veloz costurando entre as faixas
  moto: {
    custo: 1.5,
    gerar() {
      return [{ tipo: "motorcycle", faixa: faixaAleatoria(), comportamento: "zigue" }];
    },
  },

  // Fileira de cones em zigue-zague (não destroem, tiram velocidade e turbo)
  slalom: {
    custo: 1,
    gerar() {
      const cones = [];
      let faixa = faixaAleatoria();
      let sentido = faixa === 0 ? 1 : faixa === LANE_COUNT - 1 ? -1 : (Math.random() < 0.5 ? 1 : -1);

      for (let i = 0; i < 5; i++) {
        cones.push({ tipo: "cone", faixa, atraso: i * 34 });

        faixa += sentido;

        if (faixa < 0 || faixa > LANE_COUNT - 1) {
          sentido = -sentido;
          faixa += 2 * sentido;
        }
      }

      return cones;
    },
  },

  // Uma ou duas manchas de óleo
  oleo: {
    custo: 1,
    gerar() {
      const a = faixaAleatoria();
      const manchas = [{ tipo: "oil", faixa: a }];

      if (Math.random() < 0.5) {
        manchas.push({ tipo: "oil", faixa: faixaAleatoria([a]), atraso: 55 });
      }

      return manchas;
    },
  },

  // Zona de obras: cones de aviso e, logo depois, uma barreira que fecha
  // uma faixa. Quem vê os cones já sabe que precisa mudar de faixa.
  obras: {
    custo: 2.5,
    gerar() {
      const fechada = faixaAleatoria();
      const x = xDaFaixa(fechada);
      const pecas = [];

      // Três cones de aviso, cada vez mais para o centro da faixa
      [0.22, 0.12, 0.0].forEach((desvio, i) => {
        pecas.push({ tipo: "cone", x: x + (i % 2 === 0 ? desvio : -desvio), atraso: i * 14 });
      });

      // Barreira fechando a faixa, com um cone de cada lado
      pecas.push({ tipo: "barrier", faixa: fechada, atraso: 48 });
      pecas.push({ tipo: "cone", x: x - 0.55, atraso: 48 });
      pecas.push({ tipo: "cone", x: x + 0.55, atraso: 48 });

      return pecas;
    },
  },

  // Carros em degraus (até 5), um por faixa, com 0,8 s entre eles
  escada: {
    custo: 3,
    gerar() {
      const subindo = Math.random() < 0.5;
      const velocidade = sortearEntre(0.85, 1.05);
      const carros = [];

      // No máximo 5 carros (com 7 faixas a escada começa numa faixa sorteada)
      const quantos = Math.min(LANE_COUNT, 5);
      const inicio = Math.floor(Math.random() * (LANE_COUNT - quantos + 1));

      for (let i = 0; i < quantos; i++) {
        carros.push({
          tipo: tipoDeCarroComum(),
          faixa: inicio + (subindo ? i : quantos - 1 - i),
          atraso: i * 48,
          velocidade,
        });
      }

      return carros;
    },
  },

  // Carro ao lado do jogador que corta para a faixa dele (com pisca)
  cortada: {
    custo: 2,
    gerar() {
      const doJogador = faixaDoJogador();
      const vizinhas = [doJogador - 1, doJogador + 1].filter((f) => f >= 0 && f < LANE_COUNT);
      const faixa = vizinhas[Math.floor(Math.random() * vizinhas.length)];

      return [{
        tipo: tipoDeCarroComum(),
        faixa,
        comportamento: "trocaDeFaixa",
        alvoForcado: true,
        velocidade: sortearEntre(...VELOCIDADE_DE_QUEM_TROCA),
      }];
    },
  },
};
//@@ARQUIVO js/dificuldade/diretor.js
/* js/dificuldade/diretor.js
   O DIRETOR decide QUANDO e O QUE aparece na pista.

   A cada intervalo ele sorteia um padrão (padroes.js) conforme o nível
   atual (niveis.js) e coloca suas peças numa fila. Cada peça é criada
   quando o seu atraso termina, mas só se não fechar as três faixas.

   Ritmo: padrões pesados são seguidos de uma pausa maior e, de tempos em
   tempos, há um respiro. Assim a dificuldade vem em ondas, não em linha
   reta, e o jogador tem momentos para recuperar o fôlego.
*/

const DIRETOR = {
  foraDoAr: 55,           // quadros de folga após um padrão pesado (custo ≥ 2.5)
  padroesAteRespiro: 5,   // a cada tantos padrões há um respiro
  respiro: 90,            // quadros extras no respiro
  tentativas: 4,          // vezes que uma peça tenta entrar antes de ser descartada
  esperaDaTentativa: 24,  // quadros entre tentativas
};

const diretor = {
  temporizador: 0,
  fila: [],
  padroesCriados: 0,
};

function reiniciarDiretor() {
  diretor.temporizador = 70;     // primeiro padrão chega depois de ~1 s
  diretor.fila.length = 0;
  diretor.padroesCriados = 0;

  gameState.nivel = 1;
  gameState.nivelAviso = 0;
}

// Chamado a cada quadro pelo loop
function atualizarDiretor(dt) {
  atualizarNivel(dt);
  processarFila(dt);

  diretor.temporizador -= dt;

  if (diretor.temporizador <= 0 && diretor.fila.length === 0) {
    spawnObstacle();
  }
}

// Cria um padrão AGORA. Também é o ponto de entrada para testes e depuração.
function spawnObstacle() {
  const cfg = configuracaoDoNivel();
  const nome = sortearPadrao(cfg.pesos);
  const padrao = PADROES[nome];

  padrao.gerar(cfg).forEach((peca) => {
    diretor.fila.push({ ...peca, atraso: peca.atraso || 0, tentativas: DIRETOR.tentativas });
  });

  diretor.padroesCriados++;

  // Quanto vale esperar até o próximo padrão
  let espera = sortearEntre(cfg.intervalo[0], cfg.intervalo[1]);

  if (padrao.custo >= 2.5) espera += DIRETOR.foraDoAr;
  if (diretor.padroesCriados % DIRETOR.padroesAteRespiro === 0) espera += DIRETOR.respiro;

  diretor.temporizador = espera;
}

function sortearPadrao(pesos) {
  const nomes = Object.keys(pesos);
  const total = nomes.reduce((soma, nome) => soma + pesos[nome], 0);

  let sorteio = Math.random() * total;

  for (const nome of nomes) {
    sorteio -= pesos[nome];
    if (sorteio <= 0) return nome;
  }

  return nomes[0];
}

// =====================================================
// FILA DE PEÇAS
// =====================================================

function processarFila(dt) {
  for (let i = diretor.fila.length - 1; i >= 0; i--) {
    const peca = diretor.fila[i];

    peca.atraso -= dt;
    if (peca.atraso > 0) continue;

    if (podeCriar(peca)) {
      criarObstaculo(peca.tipo, peca);
      diretor.fila.splice(i, 1);
    } else if (--peca.tentativas <= 0) {
      diretor.fila.splice(i, 1);          // desiste desta peça
    } else {
      peca.atraso = DIRETOR.esperaDaTentativa;
    }
  }
}

// Uma peça dura só entra se sobrar ao menos uma faixa livre perto de onde
// ela vai surgir. Peças macias (cone, óleo) entram sempre.
function podeCriar(peca) {
  const def = TIPOS_DE_OBSTACULO[peca.tipo];
  if (!def.duro) return true;

  const zSurgimento = zDeSurgimento();
  const bloqueadas = faixasBloqueadasEm(zSurgimento - 3.6, zSurgimento + 1);

  const x = peca.x !== undefined ? peca.x : xDaFaixa(peca.faixa);

  faixasCobertas(x, def.largura).forEach((f) => bloqueadas.add(f));

  return bloqueadas.size < LANE_COUNT;
}
//@@ARQUIVO js/ecras/ui.js
// js/ecras/ui.js
// Controle visual dos ecrãs e pausa do jogo.
// O estado de pausa vive somente em gameState.isPaused.

function pausarJogo() {
  if (!partidaAtiva() || gameState.isPaused) return;

  gameState.isPaused = true;
  gameState.pausaDesenhada = false;

  // Evita manter o turbo ativo durante a pausa
  gameState.isTurboActive = false;
  input.left = false;
  input.right = false;
  if (typeof cancelarDirecaoPorToque === "function") cancelarDirecaoPorToque();

  pauseScreen?.classList.remove("hidden");

  if (typeof gerenciadorAudio !== "undefined") {
    gerenciadorAudio.pausarTudo();
  }
}

function continuarJogo() {
  if (!gameState.isPaused) return;

  gameState.isPaused = false;
  gameState.isTurboActive = false;

  pauseScreen?.classList.add("hidden");

  if (typeof gerenciadorAudio !== "undefined") {
    gerenciadorAudio.retomarTudo();
  }

  // Zera os relógios para não haver salto de tempo após a pausa
  ultimoTimestamp = 0;

  if (typeof odometroUltimoTimestamp !== "undefined") {
    odometroUltimoTimestamp = null;
  }
}

function alternarPausa() {
  if (gameState.isPaused) continuarJogo();
  else pausarJogo();
}

// Volta ao menu principal encerrando a partida atual
function sairParaMenu() {
  // Oficina: sair no meio da corrida também rende as moedas já ganhas (só paga o que faltava)
  if (typeof concederMoedasDaPartida === "function") concederMoedasDaPartida();

  gameState.isPaused = false;
  gameState.isGameOver = true;
  gameState.crashFrames = 0;
  gameState.isTurboActive = false;
  if (typeof cancelarDirecaoPorToque === "function") cancelarDirecaoPorToque();

  pararLoop();

  if (typeof gerenciadorAudio !== "undefined") {
    gerenciadorAudio.pararTudo();
  }

  pauseScreen?.classList.add("hidden");
  gameOverScreen?.classList.add("hidden");
  document.getElementById("startScreen")?.classList.remove("hidden");

  // Missões: grava o progresso e atualiza o contador do botão do menu (4.3.0)
  if (typeof salvarMissoes === "function") salvarMissoes();
  if (typeof atualizarBotaoDeMissoes === "function") atualizarBotaoDeMissoes();
  if (typeof atualizarBotaoDaOficina === "function") atualizarBotaoDaOficina();

  // Voltou ao menu: não dá mais para continuar aquela corrida (3.8.0)
  if (typeof encerrarOfertaDeContinuacao === "function") encerrarOfertaDeContinuacao();
}

// Pausa automática ao esconder a aba
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pausarJogo();
});
//@@ARQUIVO js/ecras/hud.js
// js/ecras/hud.js
// HUD desenhado no canvas: velocímetro analógico e indicador de turbo.
// Pontuação, distância e barra de turbo continuam no HTML (acessíveis).

const HUD_FONTE = '"Bahnschrift", "Arial Narrow", "Segoe UI", system-ui, sans-serif';
const ARCO_INICIO = Math.PI * 0.75;
const ARCO_FIM = Math.PI * 2.25;

// Em pé (vista estreita) cada unidade lógica vira ~2 pixels da tela: os medidores do canvas são
// desenhados menores (fator ESCALA_DO_HUD_EM_PE) em torno do próprio centro, para não cobrir a pista
const ESCALA_DO_HUD_EM_PE = 0.58;

function comEscalaEmTorno(cx, cy, fator, desenhar) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(fator, fator);
  ctx.translate(-cx, -cy);
  desenhar();
  ctx.restore();
}

function desenharHudNoCanvas() {
  if (VISTA.retrato) {
    const f = ESCALA_DO_HUD_EM_PE;

    comEscalaEmTorno(42, GAME_HEIGHT - 40, f, () => desenharVelocimetro(42, GAME_HEIGHT - 40, 46));
    comEscalaEmTorno(VISTA.largura - 52, GAME_HEIGHT - 52, f, () => desenharIndicadorTurbo(VISTA.largura - 52, GAME_HEIGHT - 52, 33));
  } else {
    desenharVelocimetro(60, GAME_HEIGHT - 56, 46);
    desenharIndicadorTurbo(VISTA.largura - 52, GAME_HEIGHT - 52, 33);
  }
  // Avisos de evento: pílulas pequenas e translúcidas empilhadas no alto, perto do horizonte (veja
  // desenharPilulaDeAviso). Só aparecem enquanto o evento está ativo e somem rápido.
  iniciarPilhaDeAvisos();
  desenharAvisoDeNivel();
  desenharAvisoDePista();
  desenharAvisoDeCarro();
  desenharAvisoDeMissao();
}

// Avisos de nível e de pista mais larga (um por pílula)
function desenharAvisoDeNivel() {
  if (gameState.nivelAviso <= 0 || gameState.nivel <= 1) return;

  const t = gameState.nivelAviso / AVISO_DE_NIVEL;

  desenharPilulaDeAviso({ cor: "#00e5ff", texto: traduzir("hud.nivel", { n: gameState.nivel }), progresso: t });
}

function desenharAvisoDePista() {
  if (gameState.avisoPista <= 0) return;

  const t = gameState.avisoPista / AVISO_DA_PISTA;

  desenharPilulaDeAviso({ cor: "#ffd23f", texto: traduzir("hud.pistaLarga", { n: gameState.avisoFaixas }), progresso: t });
}

function corDoMedidor(t) {
  // ciano → amarelo → magenta
  if (t < 0.55) return misturarCor("#00e5ff", "#ffd23f", t / 0.55);
  return misturarCor("#ffd23f", "#ff2e63", (t - 0.55) / 0.45);
}

// Cores padrão do disco; o indicador de turbo usa as suas (azul parado, laranja ativo)
const DISCO_PADRAO = { centro: "rgba(22,36,58,0.82)", borda: "rgba(4,8,18,0.88)", aro: "rgba(120,200,235,0.45)", aroLargura: 1 };

function discoDoMedidor(cx, cy, r, cores = DISCO_PADRAO) {
  const g = ctx.createRadialGradient(cx, cy - r * 0.3, r * 0.1, cx, cy, r * 1.1);
  g.addColorStop(0, cores.centro);
  g.addColorStop(1, cores.borda);

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = cores.aro;
  ctx.lineWidth = cores.aroLargura;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
  ctx.stroke();
}

// =====================================================
// VELOCÍMETRO
// =====================================================

function desenharVelocimetro(cx, cy, r) {
  // O mostrador segue a unidade de velocidade escolhida (km/h ou mph), mas a velocidade real não muda
  const escala = mostradorDeVelocidade();
  const fator = fatorDaVelocidade();
  const velocidade = gameState.gameSpeed * KMH_PER_SPEED * fator;
  const t = Math.max(0, Math.min(1, velocidade / escala.maximo));
  const varredura = ARCO_FIM - ARCO_INICIO;

  ctx.save();

  discoDoMedidor(cx, cy, r);

  // Trilho
  ctx.lineCap = "butt";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(255,255,255,0.1)";
  ctx.beginPath();
  ctx.arc(cx, cy, r - 5, ARCO_INICIO, ARCO_FIM);
  ctx.stroke();

  // Preenchimento em segmentos coloridos
  const segmentos = 28;
  const cheios = Math.round(t * segmentos);

  for (let i = 0; i < cheios; i++) {
    const a0 = ARCO_INICIO + (i / segmentos) * varredura;
    const a1 = ARCO_INICIO + ((i + 0.82) / segmentos) * varredura;

    ctx.strokeStyle = corDoMedidor(i / segmentos);
    ctx.beginPath();
    ctx.arc(cx, cy, r - 5, a0, a1);
    ctx.stroke();
  }

  // Marcas e números
  ctx.fillStyle = "rgba(220,240,255,0.85)";
  ctx.strokeStyle = "rgba(220,240,255,0.55)";
  ctx.font = `700 7px ${HUD_FONTE}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (let v = 0; v <= escala.maximo; v += escala.passoMenor) {
    const ang = ARCO_INICIO + (v / escala.maximo) * varredura;
    const maior = v % escala.passoMaior === 0;
    const r0 = r - (maior ? 15 : 12);
    const r1 = r - 10;

    ctx.lineWidth = maior ? 1.2 : 0.7;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
    ctx.stroke();

    if (maior) {
      ctx.fillText(String(v), cx + Math.cos(ang) * (r - 24), cy + Math.sin(ang) * (r - 24));
    }
  }

  // Ponteiro
  const ang = ARCO_INICIO + t * varredura;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang);

  ctx.shadowColor = "rgba(255,46,99,0.9)";
  ctx.shadowBlur = 5;
  ctx.fillStyle = "#ff2e63";
  ctx.beginPath();
  ctx.moveTo(-6, -1.6);
  ctx.lineTo(r - 14, -0.6);
  ctx.lineTo(r - 14, 0.6);
  ctx.lineTo(-6, 1.6);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  // Cubo central
  ctx.fillStyle = "#10182a";
  ctx.strokeStyle = "#7fdcff";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Unidade
  ctx.fillStyle = "rgba(150,215,240,0.9)";
  ctx.font = `700 6.5px ${HUD_FONTE}`;
  ctx.fillText(rotuloDaVelocidade(), cx, cy + r * 0.52);

  ctx.restore();
}

// =====================================================
// INDICADOR DE TURBO
// =====================================================

// O indicador é também o botão de turbo (a área de toque invisível fica sobre ele): azul em repouso,
// laranja enquanto o turbo está ativo; volta ao azul sozinho quando o turbo termina.
const DISCO_TURBO = {
  parado: { centro: "rgba(16,72,128,0.9)", borda: "rgba(4,26,58,0.94)", aro: "rgba(0,229,255,0.8)", aroLargura: 1.6 },
  ativo: { centro: "rgba(205,104,12,0.94)", borda: "rgba(112,46,4,0.96)", aro: "rgba(255,179,71,0.98)", aroLargura: 2.4 },
};

function discoDoTurbo() {
  return gameState.isTurboActive ? DISCO_TURBO.ativo : DISCO_TURBO.parado;
}

function desenharIndicadorTurbo(cx, cy, r) {
  const energia = gameState.turboEnergy / 100;
  const ativo = gameState.isTurboActive;
  const vazio = gameState.turboEnergy <= 1;
  const pulso = 0.5 + 0.5 * Math.sin(performance.now() / 140);

  ctx.save();

  discoDoMedidor(cx, cy, r, discoDoTurbo());

  const varredura = ARCO_FIM - ARCO_INICIO;

  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255,255,255,0.1)";
  ctx.beginPath();
  ctx.arc(cx, cy, r - 4, ARCO_INICIO, ARCO_FIM);
  ctx.stroke();

  if (energia > 0.005) {
    const cor = ativo ? "#ffb347" : energia < 0.25 ? "#ff4a5e" : "#00e5ff";

    ctx.shadowColor = cor;
    ctx.shadowBlur = ativo ? 10 : 4;
    ctx.strokeStyle = cor;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 4, ARCO_INICIO, ARCO_INICIO + energia * varredura);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Chama
  const cor = vazio
    ? `rgba(255,74,94,${0.4 + pulso * 0.6})`
    : ativo ? "#ffd27a" : "#9fefff";

  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 15);
  ctx.bezierCurveTo(cx + 10, cy - 5, cx + 11, cy + 6, cx + 5, cy + 11);
  ctx.bezierCurveTo(cx + 3, cy + 7, cx + 1, cy + 6, cx, cy + 2);
  ctx.bezierCurveTo(cx - 1, cy + 6, cx - 3, cy + 7, cx - 5, cy + 11);
  ctx.bezierCurveTo(cx - 11, cy + 6, cx - 10, cy - 5, cx, cy - 15);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = ativo ? "#fff7da" : "rgba(12,20,36,0.85)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 5, 3, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rótulo
  ctx.fillStyle = "rgba(160,225,245,0.9)";
  ctx.font = `700 6.5px ${HUD_FONTE}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(traduzir(vazio ? "termos.turboVazio" : "termos.turbo"), cx, cy + r * 0.62);

  ctx.restore();
}


// ----- Avisos compactos -----
// Uma pílula pequena (uma linha, ~18 unidades de altura, fundo translúcido) no alto da vista: a área
// do céu/horizonte, longe do carro e dos obstáculos que importam. Vários avisos se empilham para baixo.
const PILULA = { altura: 18, passo: 21, topo: 24, topoEmPe: 70, alfaMaximo: 0.88, fonte: 10, fonteEmPe: 7.5 };

let pilhaDeAvisos = 0;

function iniciarPilhaDeAvisos() {
  pilhaDeAvisos = 0;
}

// progresso: 1 → 0 durante a vida do aviso (surge nos primeiros quadros, some no fim)
function desenharPilulaDeAviso({ cor, etiqueta = "", texto, progresso }) {
  const posicao = pilhaDeAvisos++;
  const passo = VISTA.retrato ? 17 : PILULA.passo;
  const topo = (VISTA.retrato ? PILULA.topoEmPe : PILULA.topo) + posicao * passo;
  const alfa = Math.max(0, Math.min(1, (1 - progresso) * 12, progresso * 8)) * PILULA.alfaMaximo;
  const desliz = (1 - Math.min(1, (1 - progresso) * 12)) * -6;

  if (alfa <= 0) return;

  ctx.save();
  ctx.globalAlpha = alfa;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  const folga = VISTA.largura - 12;
  let tamanho = VISTA.retrato ? PILULA.fonteEmPe : PILULA.fonte;
  const altura = VISTA.retrato ? 14 : PILULA.altura;

  ctx.font = `800 ${tamanho}px ${HUD_FONTE}`;
  let larguraEtiqueta = etiqueta ? ctx.measureText(etiqueta).width + 6 : 0;
  let larguraTexto = ctx.measureText(texto).width;

  // Em vista estreita etiqueta e texto encolhem juntos para caber
  if (larguraTexto + larguraEtiqueta + 14 > folga) {
    tamanho = Math.max(6, tamanho * (folga - 14) / (larguraTexto + larguraEtiqueta));
    ctx.font = `800 ${tamanho}px ${HUD_FONTE}`;
    larguraEtiqueta = etiqueta ? ctx.measureText(etiqueta).width + 6 : 0;
    larguraTexto = ctx.measureText(texto).width;
  }

  const largura = Math.min(folga, larguraEtiqueta + larguraTexto + 14);
  const x = (VISTA.largura - largura) / 2;
  const y = topo + desliz;

  ctx.fillStyle = "rgba(6,12,24,0.72)";
  ctx.strokeStyle = cor;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, largura, altura, altura / 2);
  ctx.fill();
  ctx.stroke();

  let cursor = x + 7;

  if (etiqueta) {
    ctx.fillStyle = cor;
    ctx.fillText(etiqueta, cursor, y + altura / 2 + 0.5);
    cursor += larguraEtiqueta;
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillText(texto, cursor, y + altura / 2 + 0.5);

  ctx.restore();
}
//@@ARQUIVO js/ecras/eventos.js
// js/ecras/eventos.js
// Vinculação de cliques e toques da navegação entre telas.
// (Alternância de som/partículas fica em js/tela-inicial/opcoes.js.)

// Começa (ou recomeça) a partida. Só funciona com o jogo totalmente carregado
// e, se algo falhar, volta ao menu mostrando o erro (nunca deixa a tela vazia).
function iniciarPartida() {
  if (!window.jogoPronto) return;

  const menu = document.getElementById("startScreen");
  menu?.classList.add("hidden");

  // Este clique é um gesto do usuário: é aqui que o celular libera o áudio
  // sintetizado (power-ups, combo). Só acontece se o som estiver ligado.
  if (typeof liberarAudioSintetizado === "function") liberarAudioSintetizado();

  // No celular, tenta a tela cheia uma vez (também exige gesto do usuário)
  if (typeof tentarTelaCheiaAutomatica === "function") tentarTelaCheiaAutomatica();

  try {
    resetGame();
  } catch (erro) {
    menu?.classList.remove("hidden");
    mostrarErroNaTela(traduzir("erro.iniciarPartida"), erro);
  }
}

// Abre a tela de opções. No contexto "geral" (fora da corrida) o CSS esconde o que só vale para a corrida
// (partículas, modo de controle, unidades); som, tela cheia e idioma ficam.
function abrirOpcoes(contexto) {
  const tela = document.getElementById("optionsScreen");

  if (!tela) return;

  tela.dataset.contexto = contexto;
  tela.classList.remove("hidden");
}

document.addEventListener("click", (event) => {
  const botao = event.target.closest("button");
  if (!botao) return;

  switch (botao.id) {
    // Início e reinício da partida
    case "playBtn":
      iniciarPartida();
      break;

    case "restartBtn":
      iniciarPartida();
      break;

    // Pausa
    case "pauseBtn":
      pausarJogo();
      break;

    case "resumeBtn":
      continuarJogo();
      break;

    // Saídas para o menu
    case "quitBtn":
    case "backToMenuBtn":
      sairParaMenu();
      break;

    // Opções
    case "optionsBtn":
      abrirOpcoes("corrida");
      break;

    // Opções também na escolha dos jogos e nos painéis do tiro e da defesa (só o que vale fora da corrida)
    case "hubOpcoesBtn":
    case "tiroOpcoesBtn":
    case "defesaOpcoesBtn":
    case "investidorOpcoesBtn":
    case "labOpcoesBtn":
    case "ruaOpcoesBtn":
      abrirOpcoes("geral");
      break;

    case "closeOptionsBtn":
      document.getElementById("optionsScreen")?.classList.add("hidden");
      break;

    // Escolha do carro (js/tela-inicial/carros.js)
    case "carsBtn":
      if (typeof abrirSelecaoDeCarro === "function") abrirSelecaoDeCarro();
      break;

    case "chooseCarBtn":
      if (typeof fecharSelecaoDeCarro === "function") fecharSelecaoDeCarro(true);
      break;

    case "closeCarBtn":
      if (typeof fecharSelecaoDeCarro === "function") fecharSelecaoDeCarro(false);
      break;

    // Missões do dia (js/tela-inicial/missoes.js)
    case "missionsBtn":
      if (typeof abrirMissoes === "function") abrirMissoes();
      break;

    case "closeMissionsBtn":
      document.getElementById("missionsScreen")?.classList.add("hidden");
      if (typeof atualizarBotaoDeMissoes === "function") atualizarBotaoDeMissoes();
      break;

    // Oficina (js/tela-inicial/oficina.js)
    case "garageBtn":
      if (typeof abrirOficina === "function") abrirOficina();
      break;

    case "closeGarageBtn":
      if (typeof fecharOficina === "function") fecharOficina();
      break;

    // Recordes
    case "recordsBtn":
      if (typeof renderizarRecordes === "function") renderizarRecordes();
      document.getElementById("recordsScreen")?.classList.remove("hidden");
      break;

    case "closeRecordsBtn":
      document.getElementById("recordsScreen")?.classList.add("hidden");
      break;
  }
});
//@@ARQUIVO js/ecras/resumo.js
/* js/ecras/resumo.js
   Texto de resumo da partida na tela de Game Over.
   Junta as linhas de cada sistema (combo, quase-colisões); sistema sem nada
   a mostrar não ocupa espaço.
*/

function resumoDaPartida() {
  const linhas = [];

  if (typeof resumoDeCombo === "function") linhas.push(resumoDeCombo());
  if (typeof resumoDePowerUps === "function") linhas.push(resumoDePowerUps());
  if (typeof resumoDeQuaseColisoes === "function") linhas.push(resumoDeQuaseColisoes());
  if (typeof resumoDeCarroNovo === "function") linhas.push(resumoDeCarroNovo());
  if (typeof resumoDeMissoes === "function") linhas.push(resumoDeMissoes());
  if (typeof resumoDeMoedas === "function") linhas.push(resumoDeMoedas());

  return linhas.filter(Boolean).join("\n");
}
//@@ARQUIVO js/layout/calculo.js
/* js/layout/calculo.js
   CÁLCULO do layout: dado o tamanho da janela, decide onde ficam o canvas, a
   barra de informações (HUD em HTML) e a área de toque do turbo. É matemática pura (sem
   DOM), por isso é testada com dezenas de resoluções.

   O canvas OCUPA TODA a área disponível (abaixo da barra de informações). A altura
   lógica é sempre 360; a LARGURA lógica acompanha a proporção da área
   (js/layout/vista.js): 640 em 16:9, 576 em 16:10 e mais larga em telas mais largas,
   mostrando mais cenário e pista dos lados. A escala é a mesma nos dois eixos, então
   nada é esticado. Quando a área é mais estreita que 16:10 mas ainda mais larga que alta (tablet 4:3, janela
   quase quadrada) o canvas fica em 16:10, com sobra só em cima e embaixo. Em pé (mais alta que larga, 4.10.0) o
   canvas ocupa tudo, com vista de 0,43 a 1 da altura (VISTA.proporcaoRetrato).

   Modos (o canvas é igual nos dois; muda só o aparelho):
     cheio     celular/tablet com toque: a direção é por toque nas duas metades da tela
     mesa      notebook/desktop com mouse e teclado

   O turbo (3.7.0) é o próprio indicador circular desenhado no canvas; a área de toque invisível
   sobre ele (CSS, layout.css) cobre o canvas em qualquer modo, então não sobra faixa de botões.
*/

const LAYOUT = {
  proporcao: VISTA.proporcaoMinima,   // menor proporção do canvas (16:10)

  // Fator de escala da interface em HTML: acompanha o menor lado da janela
  ui: { referencia: 400, min: 0.85, max: 1.3 },

  // Medidas em pixels CSS para ui = 1 (são multiplicadas por ui)
  barra: 40,               // altura da barra de informações

  // Abaixo desta largura a barra usa o formato compacto (rótulo sobre o valor)
  larguraCompacta: 700,

  // Resolução interna do canvas, como múltiplo da vista lógica (nítida sem pesar)
  escalas: [1, 1.25, 1.5, 1.75, 2],
};

function fatorDeInterface(largura, altura) {
  const { referencia, min, max } = LAYOUT.ui;

  return Math.max(min, Math.min(max, Math.min(largura, altura) / referencia));
}

// Retângulo do canvas dentro de (largura × altura), em pixels FÍSICOS inteiros:
//   - área com proporção ≥ 16:10: ocupa TUDO (até a proporção máxima da vista, 4:1);
//     a largura lógica acompanha a proporção, então nada é esticado
//   - área mais estreita que 16:10: maior 16:10 que cabe, em múltiplos de 16×10 pixels físicos
//     (proporção exata, sem reamostragem com borrão)
function ajustarMundo(largura, altura, dpr) {
  const w = Math.max(0, largura);
  const h = Math.max(0, altura);

  if (w <= 0 || h <= 0) return { w: 0, h: 0 };

  // Em pé (mais alta que larga): o canvas ocupa tudo, até a proporção mais estreita da vista
  if (h > w) {
    const p = Math.max(VISTA.proporcaoRetrato, w / h);
    const hFisico = Math.floor(Math.min(h, w / p) * dpr + 1e-6);
    const wFisico = Math.floor(w * dpr + 1e-6);

    if (hFisico < 1 || wFisico < 1) return { w: 0, h: 0 };

    return { w: wFisico / dpr, h: hFisico / dpr };
  }

  if (w / h >= LAYOUT.proporcao - 1e-9) {
    const hFisico = Math.floor(h * dpr + 1e-6);
    const wFisico = Math.min(Math.floor(w * dpr + 1e-6), Math.floor(hFisico * VISTA.proporcaoMaxima));

    if (hFisico < 1 || wFisico < 1) return { w: 0, h: 0 };

    return { w: wFisico / dpr, h: hFisico / dpr };
  }

  const blocos = Math.floor((Math.min(w, h * LAYOUT.proporcao) * dpr) / 16);

  if (blocos < 1) return { w: 0, h: 0 };

  return { w: (blocos * 16) / dpr, h: (blocos * 10) / dpr };
}

// Entrada: { largura, altura, toque, dpr, seguro: { topo, direita, base, esquerda } }
function calcularLayout(entrada) {
  const dpr = entrada.dpr > 0 ? entrada.dpr : 1;
  const seguro = { topo: 0, direita: 0, base: 0, esquerda: 0, ...(entrada.seguro || {}) };

  // Área útil (descontando entalhes e barras do sistema)
  const area = {
    x: seguro.esquerda,
    y: seguro.topo,
    w: Math.max(0, entrada.largura - seguro.esquerda - seguro.direita),
    h: Math.max(0, entrada.altura - seguro.topo - seguro.base),
  };

  const ui = fatorDeInterface(area.w, area.h);
  const alturaBarra = Math.round(LAYOUT.barra * ui);

  // O canvas ocupa tudo o que sobra abaixo da barra
  const modo = entrada.toque ? "cheio" : "mesa";
  const mundo = ajustarMundo(Math.max(0, area.w), Math.max(0, area.h - alturaBarra), dpr);
  const larguraLogica = mundo.h > 0 ? larguraLogicaDaProporcao(mundo.w / mundo.h) : GAME_WIDTH;

  // Posição do canvas: centralizado na horizontal e, na vertical, no espaço abaixo da barra
  const topoDoMundo = area.y + alturaBarra;
  const baseDoMundo = area.y + area.h;

  const mundoRect = {
    x: area.x + (area.w - mundo.w) / 2,
    y: Math.max(topoDoMundo, topoDoMundo + (baseDoMundo - topoDoMundo - mundo.h) / 2),
    w: mundo.w,
    h: mundo.h,
  };

  const barra = { x: area.x, y: area.y, w: area.w, h: alturaBarra };

  // Camada do turbo: cobre o canvas (o CSS põe a área de toque sobre o indicador, no canto direito)
  const controles = { ...mundoRect };

  const lateral = {
    esquerda: mundoRect.x - area.x,
    direita: area.x + area.w - (mundoRect.x + mundoRect.w),
  };

  return {
    modo,
    ui,
    larguraLogica,
    // pixels CSS por unidade lógica (igual nos dois eixos: nada esticado)
    pxPorUnidade: mundoRect.h > 0 ? mundoRect.h / GAME_HEIGHT : 0,
    compacto: area.w < LAYOUT.larguraCompacta,
    area,
    barra,
    mundo: mundoRect,
    controles,
    lateral,
    aproveitamento: (mundoRect.w * mundoRect.h) / Math.max(1, entrada.largura * entrada.altura),
  };
}

// Resolução interna do canvas (múltiplo da vista lógica) para a largura mostrada na
// tela: o menor degrau que ainda fica nítido, limitado pelo teto de qualidade.
// larguraLogica: largura lógica da vista (padrão 640).
function escolherEscalaDeRenderizacao(larguraNaTela, dpr, teto, larguraLogica = GAME_WIDTH) {
  const degraus = LAYOUT.escalas;
  const necessaria = (larguraNaTela * (dpr > 0 ? dpr : 1)) / (larguraLogica > 0 ? larguraLogica : GAME_WIDTH);
  const limite = teto === undefined ? degraus[degraus.length - 1] : teto;

  const degrau = degraus.find((d) => d >= necessaria - 0.05) ?? degraus[degraus.length - 1];

  return Math.max(degraus[0], Math.min(degrau, limite));
}

// Degrau logo abaixo de "escala" (ou o mínimo, se já estiver nele)
function degrauAbaixoDe(escala) {
  const menores = LAYOUT.escalas.filter((d) => d < escala - 1e-9);

  return menores.length ? menores[menores.length - 1] : LAYOUT.escalas[0];
}
//@@ARQUIVO js/layout/desempenho.js
/* js/layout/desempenho.js
   Rede de segurança de desempenho. A resolução interna do canvas acompanha a
   tela (nítido em notebook e celular de alta densidade), mas se o aparelho
   não aguentar — média de quadro lenta por alguns segundos — a resolução cai
   um degrau. Nunca sobe sozinha: só volta a crescer quando a tela mudar de
   tamanho ou orientação. A física não depende disso (usa passo de tempo).
*/

const DESEMPENHO = {
  aquecimento: 90,    // quadros ignorados no início (cache do céu, etc.)
  janela: 90,         // quadros por avaliação (~1,5 s)
  limiteMs: 24,       // média acima disso = abaixo de ~42 quadros/s
  maximoValidoMs: 100,
};

const desempenho = { vistos: 0, soma: 0, quantidade: 0 };

function reiniciarMedicaoDeDesempenho() {
  desempenho.vistos = 0;
  desempenho.soma = 0;
  desempenho.quantidade = 0;
}

// Chamado pelo loop a cada quadro simulado, com a duração do quadro em ms
function observarDesempenhoDoQuadro(duracaoMs) {
  desempenho.vistos++;

  if (desempenho.vistos <= DESEMPENHO.aquecimento) return;
  if (!(duracaoMs > 0) || duracaoMs > DESEMPENHO.maximoValidoMs) return;

  desempenho.soma += duracaoMs;
  desempenho.quantidade++;

  if (desempenho.quantidade < DESEMPENHO.janela) return;

  const media = desempenho.soma / desempenho.quantidade;

  desempenho.soma = 0;
  desempenho.quantidade = 0;

  if (media > DESEMPENHO.limiteMs && typeof reduzirQualidadeDeRenderizacao === "function") {
    reduzirQualidadeDeRenderizacao();
  }
}
//@@ARQUIVO js/layout/tela-cheia.js
/* js/layout/tela-cheia.js
   Tela cheia (Fullscreen API) com os prefixos antigos do Safari. Onde não há
   suporte (ex.: iPhone), os botões de tela cheia ficam escondidos.

   Botões: qualquer elemento com data-tela-cheia. Tecla: F.
   No celular, o primeiro clique em JOGAR tenta entrar em tela cheia uma vez
   (depois disso só pelo botão ou tecla, para não incomodar quem saiu).
*/

let telaCheiaAutomaticaFeita = false;

function elementoDeTelaCheia() {
  return document.documentElement;
}

function telaCheiaDisponivel() {
  const el = elementoDeTelaCheia();

  return !!(el && (el.requestFullscreen || el.webkitRequestFullscreen) &&
    (document.fullscreenEnabled !== false && document.webkitFullscreenEnabled !== false));
}

function telaCheiaAtiva() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}

function entrarEmTelaCheia() {
  const el = elementoDeTelaCheia();

  try {
    const pedido = el.requestFullscreen
      ? el.requestFullscreen({ navigationUI: "hide" })
      : el.webkitRequestFullscreen();

    // Não trava a orientação (4.10.0): o jogo funciona em pé e deitado
    Promise.resolve(pedido).catch(() => {});
  } catch (erro) {
    // Navegador recusou (sem gesto do usuário, política, etc.): segue sem tela cheia
  }
}

function sairDaTelaCheia() {
  try {
    const pedido = document.exitFullscreen
      ? document.exitFullscreen()
      : document.webkitExitFullscreen && document.webkitExitFullscreen();

    Promise.resolve(pedido).catch(() => {});
  } catch (erro) {
    // Nada a fazer
  }
}

function alternarTelaCheia() {
  if (!telaCheiaDisponivel()) return;

  if (telaCheiaAtiva()) sairDaTelaCheia();
  else entrarEmTelaCheia();
}

// Chamado no clique de JOGAR (um gesto do usuário, exigido pelo navegador)
function tentarTelaCheiaAutomatica() {
  if (telaCheiaAutomaticaFeita) return;
  telaCheiaAutomaticaFeita = true;

  if (typeof tela !== "undefined" && tela.toque && telaCheiaDisponivel() && !telaCheiaAtiva()) {
    entrarEmTelaCheia();
  }
}

// Texto/estado dos botões conforme a tela cheia ligada ou não
function atualizarBotoesDeTelaCheia() {
  const disponivel = telaCheiaDisponivel();
  const ativa = telaCheiaAtiva();

  document.querySelectorAll("[data-tela-cheia]").forEach((botao) => {
    botao.classList.toggle("hidden", !disponivel);

    if (botao.dataset.telaCheia === "texto") {
      botao.textContent = traduzir(ativa ? "opcoes.telaCheiaLigada" : "opcoes.telaCheiaDesligada");
    } else {
      botao.setAttribute("aria-pressed", ativa ? "true" : "false");
      botao.setAttribute(
        "aria-label",
        traduzir(ativa ? "acessibilidade.sairDaTelaCheia" : "acessibilidade.telaCheia")
      );
    }
  });
}

// Chamado por responsivo.js quando o jogo fica pronto
function iniciarTelaCheia() {
  document.addEventListener("click", (evento) => {
    const botao = evento.target.closest && evento.target.closest("[data-tela-cheia]");
    if (botao) alternarTelaCheia();
  });

  window.addEventListener("keydown", (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if ((e.key || "").toLowerCase() === "f") alternarTelaCheia();
  });

  ["fullscreenchange", "webkitfullscreenchange"].forEach((nome) => {
    document.addEventListener(nome, atualizarBotoesDeTelaCheia);
  });

  atualizarBotoesDeTelaCheia();
  aoMudarIdioma(atualizarBotoesDeTelaCheia);
}
//@@ARQUIVO js/layout/responsivo.js
/* js/layout/responsivo.js
   Liga o cálculo (calculo.js) à página: mede a janela, posiciona o canvas, a
   barra e os controles, escolhe a largura lógica da vista (vista.js) e a
   resolução interna do canvas, mostra o aviso
   "gire o aparelho" no celular na vertical e reage a redimensionamento,
   rotação e tela cheia.
*/

const tela = {
  toque: false,         // aparelho de toque (celular/tablet ou toque detectado): modo "cheio"
  tocou: false,         // alguém tocou na tela (mesmo em notebook com tela sensível)
  retrato: false,       // celular/tablet na vertical: pede para girar
  layout: null,         // último resultado de calcularLayout()
  teto: LAYOUT.escalas[LAYOUT.escalas.length - 1],   // teto de qualidade (cai se faltar desempenho)
  agendado: null,
};

function consultarMidia(consulta) {
  try {
    return !!(window.matchMedia && window.matchMedia(consulta).matches);
  } catch (erro) {
    return false;
  }
}

function lerTamanhoDaJanela() {
  return {
    largura: window.innerWidth || document.documentElement.clientWidth || GAME_WIDTH,
    altura: window.innerHeight || document.documentElement.clientHeight || GAME_HEIGHT,
    dpr: window.devicePixelRatio || 1,
  };
}

// Entalhes e barras do sistema (env(safe-area-inset-*)), lidos uma vez por medição
function lerAreasSeguras() {
  const zeros = { topo: 0, direita: 0, base: 0, esquerda: 0 };

  try {
    const sonda = document.createElement("div");

    sonda.style.cssText =
      "position:fixed;visibility:hidden;pointer-events:none;" +
      "padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) " +
      "env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)";

    document.body.appendChild(sonda);

    const css = window.getComputedStyle(sonda);
    const valor = (v) => Math.max(0, parseFloat(v) || 0);
    const medidas = {
      topo: valor(css.paddingTop),
      direita: valor(css.paddingRight),
      base: valor(css.paddingBottom),
      esquerda: valor(css.paddingLeft),
    };

    if (sonda.remove) sonda.remove();

    return medidas;
  } catch (erro) {
    return zeros;
  }
}

function definirVariavelCss(elemento, nome, valor) {
  if (elemento.style.setProperty) elemento.style.setProperty(nome, String(valor));
  else elemento.style[nome] = String(valor);
}

function posicionar(elemento, retangulo) {
  if (!elemento) return;

  elemento.style.display = retangulo ? "" : "none";
  if (!retangulo) return;

  elemento.style.left = `${retangulo.x}px`;
  elemento.style.top = `${retangulo.y}px`;
  elemento.style.width = `${retangulo.w}px`;
  elemento.style.height = `${retangulo.h}px`;
}

// Resolução interna do canvas: VISTA.largura × 360 lógicos, vezes a escala. Mudar de degrau
// ou de largura de vista recria o canvas (e o céu em cache). Devolve true se algo mudou.
function aplicarEscalaDeRenderizacao(escala, larguraLogica = VISTA.largura) {
  const larguraMudou = definirLarguraDaVista(larguraLogica);

  if (escala === RENDER_SCALE && !larguraMudou) return false;

  RENDER_SCALE = escala;
  canvas.width = Math.round(VISTA.largura * escala);
  canvas.height = Math.round(GAME_HEIGHT * escala);

  // As camadas do céu são desenhadas na escala atual: refaz na próxima vez
  if (typeof camadasCeu !== "undefined") camadasCeu = null;

  if (typeof reiniciarMedicaoDeDesempenho === "function") reiniciarMedicaoDeDesempenho();

  return true;
}

function reduzirQualidadeDeRenderizacao() {
  const nova = degrauAbaixoDe(RENDER_SCALE);

  if (nova >= RENDER_SCALE) return;

  tela.teto = nova;
  aplicarEscalaDeRenderizacao(nova, VISTA.largura);
  redesenharSeParado();
}

// O canvas é limpo ao mudar de tamanho: se o loop não está rodando (menu, fim de
// jogo) ou está pausado, desenha de novo para não ficar vazio
function redesenharSeParado() {
  if (!window.jogoPronto || typeof renderizar !== "function") return;

  try {
    if (typeof gameState !== "undefined" && gameState.isPaused) gameState.pausaDesenhada = false;
    if (typeof animationFrameId !== "undefined" && animationFrameId === null) renderizar();
  } catch (erro) {
    // O próximo quadro do loop desenha normalmente
  }
}

function aplicarLayout(l, dpr) {
  const container = document.getElementById("game-container");
  const mundo = document.getElementById("game-world");
  const hud = document.getElementById("hud");
  const controles = document.getElementById("mobile-controls");

  container.setAttribute("data-layout", l.modo);
  container.setAttribute("data-compacto", l.compacto ? "sim" : "nao");
  container.setAttribute("data-toque", tela.toque ? "sim" : "nao");

  definirVariavelCss(container, "--ui", l.ui.toFixed(3));
  // Pixels CSS por unidade lógica (a área de toque do turbo se alinha ao indicador do canvas)
  definirVariavelCss(container, "--px", l.pxPorUnidade.toFixed(4));

  posicionar(hud, l.barra);
  posicionar(mundo, l.mundo);
  posicionar(controles, l.controles);

  aplicarEscalaDeRenderizacao(
    escolherEscalaDeRenderizacao(l.mundo.w, dpr, tela.teto, l.larguraLogica),
    l.larguraLogica
  );
}

function atualizarAvisoDeRotacao() {
  const aviso = document.getElementById("girar-aparelho");
  const antes = tela.retrato;

  // 4.10.0: o jogo funciona em pé e deitado; o aviso "gire o aparelho" não aparece mais.
  // tela.retrato só diz que o aparelho está em pé (a vista estreita e o HUD compacto seguem VISTA.retrato).
  tela.retrato = tela.toque && window.innerHeight > window.innerWidth;

  document.body.classList.toggle("retrato", tela.retrato);
  if (aviso) aviso.classList.add("hidden");

  // Girou o aparelho no meio da partida: pausa, para o jogador se situar na vista nova
  if (antes !== tela.retrato && typeof partidaAtiva === "function" && partidaAtiva() &&
      !gameState.isPaused && typeof pausarJogo === "function") {
    pausarJogo();
  }
}

// Recalcula tudo. Chamado ao iniciar e a cada redimensionamento/rotação
function atualizarLayout() {
  const { largura, altura, dpr } = lerTamanhoDaJanela();

  tela.toque = tela.tocou || consultarMidia("(pointer: coarse)");

  const l = calcularLayout({ largura, altura, toque: tela.toque, dpr, seguro: lerAreasSeguras() });

  tela.layout = l;

  const escalaAnterior = RENDER_SCALE;
  const larguraAnterior = VISTA.largura;

  aplicarLayout(l, dpr);
  atualizarAvisoDeRotacao();

  if (RENDER_SCALE !== escalaAnterior || VISTA.largura !== larguraAnterior) redesenharSeParado();
}

// Espera o navegador terminar de girar/redimensionar antes de recalcular
function agendarAtualizacaoDoLayout() {
  if (tela.agendado) clearTimeout(tela.agendado);

  tela.agendado = setTimeout(() => {
    tela.agendado = null;
    // Se a tela mudou de tamanho, a qualidade volta a poder subir
    tela.teto = LAYOUT.escalas[LAYOUT.escalas.length - 1];
    atualizarLayout();
  }, 60);
}

function iniciarLayout() {
  atualizarLayout();

  window.addEventListener("resize", agendarAtualizacaoDoLayout);
  window.addEventListener("orientationchange", agendarAtualizacaoDoLayout);
  if (window.visualViewport && window.visualViewport.addEventListener) {
    window.visualViewport.addEventListener("resize", agendarAtualizacaoDoLayout);
  }

  ["fullscreenchange", "webkitfullscreenchange"].forEach((nome) => {
    document.addEventListener(nome, agendarAtualizacaoDoLayout);
  });

  // Primeiro toque: mostra os botões também em notebook com tela sensível
  window.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch" && !tela.tocou) {
      tela.tocou = true;
      atualizarLayout();
    }
  }, { capture: true });

  if (typeof iniciarTelaCheia === "function") iniciarTelaCheia();
}
//@@ARQUIVO js/game/state.js
// js/game/state.js
// O estado global (gameState) é definido em config.js.
// Este arquivo controla o ciclo de vida do loop de animação: existe no
// máximo UM requestAnimationFrame ativo, mesmo após vários reinícios.

let animationFrameId = null;
let ultimoTimestamp = 0;

function iniciarLoop() {
  pararLoop();

  ultimoTimestamp = 0;
  animationFrameId = requestAnimationFrame(update);
}

function pararLoop() {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
}

// Há uma partida em andamento (mesmo pausada)?
function partidaAtiva() {
  return animationFrameId !== null && !gameState.isGameOver;
}
//@@ARQUIVO js/game/efeitos/calculo.js
/* js/game/efeitos/calculo.js
   EFEITOS DA CORRIDA (4.64.0): contas puras (sem desenhar), por isso fáceis de testar. O desenho está em particulas.js e
   acabamento.js; geral.js liga tudo ao loop de js/game/loop.js.
*/

// ----- Ajustes -----

const CORRIDA_FX = {
  zoomBase: 0.03, // sempre ampliado um pouco: esconde as bordas quando a câmera inclina ou treme
  zoomDaVelocidade: 0.03, // zoom extra na velocidade máxima
  zoomDoTurbo: 0.03, // zoom extra com o turbo ligado
  inclinacao: 0.011, // radianos (~0,6°) ao esterçar
  vibracao: 0.9, // px de trepidação da estrada na velocidade máxima
  poeiraPorSegundo: 26, // nuvens por segundo na velocidade máxima
  alfaDoGrao: 0.045,
  reduzido: 0.25, // com "reduzir movimento" sobra 25% da poeira e a câmera fica parada
};

// ----- Funções -----

// Quantas partículas valem a pena com "reduzir movimento".
function corridaFxQuantidade(pedido, reduzido) {
  return Math.max(0, Math.round(pedido * (reduzido ? CORRIDA_FX.reduzido : 1)));
}

// Aproxima um valor do alvo de forma suave (dt em quadros de 1/60 s; independe da taxa de quadros).
function corridaFxSuavizar(atual, alvo, dt, taxa) {
  return atual + (alvo - atual) * Math.min(1, Math.max(0, dt * taxa));
}

// Posição da câmera: zoom (velocidade + turbo), inclinação para o lado do volante e trepidação da estrada.
// rapidez e turbo vão de 0 a 1; steer de -1 a 1; t é o tempo em segundos.
function corridaFxCamera(rapidez, turbo, steer, t) {
  const r = Math.max(0, Math.min(1, Number(rapidez) || 0));
  const tb = Math.max(0, Math.min(1, Number(turbo) || 0));
  const s = Math.max(-1, Math.min(1, Number(steer) || 0));
  const v = CORRIDA_FX.vibracao * r * r;

  return {
    zoom: 1 + CORRIDA_FX.zoomBase + CORRIDA_FX.zoomDaVelocidade * r + CORRIDA_FX.zoomDoTurbo * tb,
    rot: s * CORRIDA_FX.inclinacao * (0.4 + 0.6 * r),
    dx: v * 0.5 * Math.sin(t * 53 + 0.3),
    dy: v * Math.sin(t * 71 + 1.1),
  };
}

// Quantas nuvens de poeira nascem neste intervalo (dt em segundos); cresce com o quadrado da velocidade.
function corridaFxPoeiraNoIntervalo(rapidez, dt, sobra) {
  const r = Math.max(0, Math.min(1, Number(rapidez) || 0));
  const total = (sobra || 0) + CORRIDA_FX.poeiraPorSegundo * r * r * Math.max(0, dt);
  const n = Math.floor(total);

  return { n, sobra: total - n };
}

// Uma nuvem de poeira saindo de um pneu traseiro. lado: -1 esquerdo, +1 direito; steer joga a poeira para fora da curva.
function corridaFxNuvem(lado, steer, rapidez, sorte) {
  return {
    dx: lado * (0.4 + sorte() * 0.8),
    vx: lado * (0.25 + sorte() * 0.5) + (Number(steer) || 0) * -0.35,
    vy: 0.5 + sorte() * 0.6 + rapidez * 0.6,
    vida: 16 + sorte() * 12,
    tamanho: 1.8 + sorte() * 1.8,
  };
}

// Posições dos "fantasmas" de lente entre o sol e o centro da tela. Cada um: { x, y, raio (0-1 da altura), alfa, cor }.
function corridaFxFantasmas(sol, centro, altura) {
  const base = [{ t: 0.4, r: 0.05, a: 0.14, c: "255,200,120" }, { t: 0.75, r: 0.08, a: 0.09, c: "140,200,255" }, { t: 1.2, r: 0.12, a: 0.06, c: "255,160,200" }];

  return base.map((f) => ({ x: sol.x + (centro.x - sol.x) * f.t, y: sol.y + (centro.y - sol.y) * f.t, raio: f.r * altura, alfa: f.a, cor: f.c }));
}

// Quão visível está o sol (0 a 1): some quando sai da tela pelos lados ou por cima.
function corridaFxVisibilidadeDoSol(sol, largura, altura) {
  const fx = Math.max(0, Math.min(1, Math.min(sol.x, largura - sol.x) / (largura * 0.15)));
  const fy = Math.max(0, Math.min(1, (sol.y + altura * 0.1) / (altura * 0.15)));

  return fx * fy;
}

// Graduação de cor por cima da cena: quente no normal, fria no turbo. Só números (o desenho monta a cor).
function corridaFxGradacao(turbo) {
  const t = Math.max(0, Math.min(1, Number(turbo) || 0));

  return { quente: Number((0.06 * (1 - t)).toFixed(3)), frio: Number((0.07 * t).toFixed(3)) };
}
//@@ARQUIVO js/game/efeitos/particulas.js
/* js/game/efeitos/particulas.js
   EFEITOS DA CORRIDA (4.64.0): estado da câmera e poeira dos pneus. A poeira reaproveita o sistema de partículas do jogo
   (criarParticula, tipo "fumaca"), então é desenhada e apagada pelo código que já existe em js/entities.js.
*/

const corridaFx = {
  zoomTurbo: 0, // 0 a 1, suavizado
  rapidez: 0, // 0 a 1, suavizado
  steer: 0,
  tempo: 0,
  sobra: 0, // fração de nuvem que sobrou do quadro anterior
  reduzir: null,
};

// O aparelho pediu para reduzir movimento? (lido uma vez)
function corridaFxReduzir() {
  if (corridaFx.reduzir === null) {
    try {
      corridaFx.reduzir = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (erro) {
      corridaFx.reduzir = false;
    }
  }

  return corridaFx.reduzir;
}

// Poeira dos dois pneus traseiros: some em baixa velocidade e cresce com a velocidade.
function corridaFxEmitirPoeira(dt) {
  const aj = corridaFxPoeiraNoIntervalo(corridaFx.rapidez, dt / 60, corridaFx.sobra);

  corridaFx.sobra = aj.sobra;

  const n = corridaFxQuantidade(aj.n, corridaFxReduzir());

  if (n <= 0) return;

  const caixa = obterCaixaDoJogador();
  const pneuY = caixa.y + caixa.h * 0.95;

  for (let i = 0; i < n; i++) {
    const lado = i % 2 ? 1 : -1;
    const d = corridaFxNuvem(lado, corridaFx.steer, corridaFx.rapidez, Math.random);

    criarParticula({
      x: caixa.cx + lado * caixa.w * 0.3 + d.dx,
      y: pneuY,
      vx: d.vx,
      vy: d.vy,
      vida: d.vida,
      vidaMax: d.vida,
      tamanho: d.tamanho,
      cresce: 0.16,
      cor: "#b9ab92",
      tipo: "fumaca",
    });
  }
}

// Um passo de simulação (dt em quadros de 1/60 s): atualiza câmera suavizada e emite poeira.
function corridaFxPasso(dt) {
  const alvoRapidez = Math.max(0, Math.min(1, (gameState.gameSpeed - 5) / 14));

  corridaFx.rapidez = corridaFxSuavizar(corridaFx.rapidez, alvoRapidez, dt, 0.08);
  corridaFx.zoomTurbo = corridaFxSuavizar(corridaFx.zoomTurbo, gameState.isTurboActive ? 1 : 0, dt, 0.12);
  corridaFx.steer = corridaFxSuavizar(corridaFx.steer, player.steer || 0, dt, 0.2);
  corridaFx.tempo += dt / 60;

  if (!gameState.isGameOver) corridaFxEmitirPoeira(dt);
}
//@@ARQUIVO js/game/efeitos/acabamento.js
/* js/game/efeitos/acabamento.js
   EFEITOS DA CORRIDA (4.64.0): acabamento de imagem por cima da cena e por baixo do HUD: "fantasmas" de lente do sol,
   graduação de cor (quente, e fria no turbo) e granulado de filme.
*/

let corridaFxGrao = null;

// Cria a textura de ruído (uma vez). Devolve null se o canvas não for de verdade (testes).
function corridaFxGraoCriar(sorte = Math.random) {
  if (corridaFxGrao) return corridaFxGrao;
  if (typeof document === "undefined" || !document.createElement) return null;

  const lado = 128;
  const c = document.createElement("canvas");

  c.width = lado;
  c.height = lado;

  const g = c.getContext && c.getContext("2d");
  const img = g && g.createImageData ? g.createImageData(lado, lado) : null;

  if (!img || !img.data) return null;

  for (let i = 0; i < lado * lado; i++) {
    const v = Math.floor(sorte() * 256);

    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }

  g.putImageData(img, 0, 0);
  corridaFxGrao = c;

  return c;
}

// "Fantasmas" da lente na linha entre o sol e o centro da tela.
function corridaFxDesenharLente() {
  const sol = posicaoDoSol();
  const vis = corridaFxVisibilidadeDoSol(sol, VISTA.largura, GAME_HEIGHT);

  if (vis < 0.03) return;

  const antes = ctx.globalCompositeOperation;

  ctx.globalCompositeOperation = "lighter";

  for (const f of corridaFxFantasmas(sol, { x: VISTA.largura / 2, y: GAME_HEIGHT / 2 }, GAME_HEIGHT)) {
    const g = ctx.createRadialGradient(f.x, f.y, f.raio * 0.2, f.x, f.y, f.raio);

    g.addColorStop(0, `rgba(${f.cor},0)`);
    g.addColorStop(0.8, `rgba(${f.cor},${(f.alfa * vis).toFixed(3)})`);
    g.addColorStop(1, `rgba(${f.cor},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(f.x - f.raio, f.y - f.raio, f.raio * 2, f.raio * 2);
  }

  ctx.globalCompositeOperation = antes;
}

// Graduação de cor (quente; fria no turbo) e granulado, em posição diferente a cada quadro.
function corridaFxDesenharAcabamento() {
  const w = VISTA.largura;
  const h = GAME_HEIGHT;
  const grad = corridaFxGradacao(corridaFx.zoomTurbo);

  if (grad.quente > 0) {
    ctx.fillStyle = `rgba(255,170,70,${grad.quente})`;
    ctx.fillRect(0, 0, w, h);
  }

  if (grad.frio > 0) {
    ctx.fillStyle = `rgba(0,160,255,${grad.frio})`;
    ctx.fillRect(0, 0, w, h);
  }

  const tile = corridaFxGraoCriar();

  if (!tile || typeof ctx.createPattern !== "function") return;

  const padrao = ctx.createPattern(tile, "repeat");

  if (!padrao) return;

  ctx.save();
  ctx.globalAlpha = CORRIDA_FX.alfaDoGrao;
  ctx.translate(-Math.floor(Math.random() * 128), -Math.floor(Math.random() * 128));
  ctx.fillStyle = padrao;
  ctx.fillRect(0, 0, w + 128, h + 128);
  ctx.restore();
}
//@@ARQUIVO js/game/efeitos/geral.js
/* js/game/efeitos/geral.js
   EFEITOS DA CORRIDA (4.64.0): liga os efeitos ao loop. Ganchos em js/game/loop.js:
   corridaFxPasso (em simular e atualizarBatida), corridaFxCameraAplicar (início do mundo em renderizar),
   corridaFxFinal (depois da atmosfera, antes do HUD) e corridaFxLimpar (js/game/reset.js).
*/

// Câmera: zoom pela velocidade e pelo turbo, inclinação ao esterçar e trepidação da estrada (dentro de ctx.save do mundo).
function corridaFxCameraAplicar() {
  if (corridaFxReduzir()) return;

  const c = corridaFxCamera(corridaFx.rapidez, corridaFx.zoomTurbo, corridaFx.steer, corridaFx.tempo);
  const W = VISTA.largura;
  const H = GAME_HEIGHT;

  ctx.translate(W / 2 + c.dx, H / 2 + c.dy);
  ctx.rotate(c.rot);
  ctx.scale(c.zoom, c.zoom);
  ctx.translate(-W / 2, -H / 2);
}

// Por cima da cena: lente do sol, cor e grão.
function corridaFxFinal() {
  corridaFxDesenharLente();
  corridaFxDesenharAcabamento();
}

// Zera o estado (partida nova).
function corridaFxLimpar() {
  corridaFx.zoomTurbo = 0;
  corridaFx.rapidez = 0;
  corridaFx.steer = 0;
  corridaFx.sobra = 0;
}
//@@ARQUIVO js/game/reset.js
/* =====================================================
   RETRO TURBO RACER
   Reinicialização da partida
===================================================== */

function resetGame() {
  // Garante um único loop e silencia sons da partida anterior
  pararLoop();

  if (typeof gerenciadorAudio !== "undefined") {
    gerenciadorAudio.pararTudo();
  }

  // Estado da partida
  gameState.score = 0;
  gameState.baseSpeed = 5;
  gameState.gameSpeed = 5;

  gameState.isTurboActive = false;
  gameState.turboEnergy = 100;

  gameState.isGameOver = false;
  gameState.isPaused = false;
  gameState.pausaDesenhada = false;

  gameState.worldDistance = 0;
  gameState.avisoPista = 0;
  if (typeof reiniciarLarguraDaPista === "function") reiniciarLarguraDaPista();
  gameState.speedEffect = 0;
  gameState.crashFrames = 0;
  gameState.flash = 0;
  gameState.tremor = 0;

  // Diretor de dificuldade volta ao nível 1
  reiniciarDiretor();

  // Power-ups: efeitos, itens na pista e contadores zerados
  reiniciarPowerUps();

  // Recompensas: cada corrida tem as suas (a de turbo comprada antes da corrida passa a valer agora)
  if (typeof reiniciarRecompensasDaPartida === "function") reiniciarRecompensasDaPartida();

  // Combo de pontuação volta a x1
  reiniciarCombo();

  // Cada partida pode render um carro novo (carros/desbloqueio.js)
  reiniciarDesbloqueioDaPartida();

  // Oficina: moedas da partida zeradas (upgrades/estado.js)
  reiniciarMoedasDaPartida();

  // Missões do dia: confere o dia e conta a partida (missoes/progresso.js)
  reiniciarMissoesDaPartida();

  // Sequência e contadores de quase-colisão zerados
  reiniciarQuaseColisoes();

  // Reinicia o hodômetro
  if (typeof resetarOdometro === "function") {
    resetarOdometro();
  }

  // Limpa veículos e partículas
  obstacles.length = 0;
  particles.length = 0;
  corridaFxLimpar();

  // Jogador no centro da pista
  player.width = 70;
  player.height = 95;
  player.worldX = 0;
  player.steer = 0;
  player.derrapagem = 0;
  player.derrapagemTotal = 0;
  player.guinada = 0;
  player.visaoLateral = 0;
  player.rodando = false;
  player.oleoRecente = 0;

  // Nova estrada sorteada para esta partida
  reiniciarTracado();
  camera.giro = 0;
  atualizarPerfil();

  atualizarCameraPeloJogador();
  atualizarPosicaoDoJogador();

  // Libera controles
  input.left = false;
  input.right = false;
  if (typeof cancelarDirecaoPorToque === "function") cancelarDirecaoPorToque();

  // Atualiza interface
  if (scoreElement) scoreElement.textContent = "00000";

  if (speedometerElement) {
    speedometerElement.innerHTML = htmlDaVelocidade(gameState.gameSpeed * KMH_PER_SPEED);
  }

  if (turboBar) turboBar.style.width = "100%";
  if (turboPercentage) turboPercentage.textContent = "100%";

  if (gameOverScreen) gameOverScreen.classList.add("hidden");
  if (pauseScreen) pauseScreen.classList.add("hidden");

  // Inicia a partida
  iniciarLoop();
}
//@@ARQUIVO js/game/loop.js
// =====================================================
// RETRO TURBO RACER — LOOP PRINCIPAL
// Simulação em passo normalizado (dt = 1 equivale a 60 quadros/s) e
// renderização por profundidade com perspectiva compartilhada.
// =====================================================

// Quadros da animação de batida antes de exibir o Game Over
const QUADROS_DE_BATIDA = 55;

// =====================================================
// QUADRO
// =====================================================

// Ponto de entrada de cada quadro. Qualquer erro vira um aviso na tela e o
// jogo volta ao menu, em vez de ficar travado com a tela vazia.
function update(timestamp) {
  animationFrameId = requestAnimationFrame(update);

  try {
    executarQuadro(timestamp);
  } catch (erro) {
    tratarFalhaNoLoop(erro);
  }
}

function tratarFalhaNoLoop(erro) {
  pararLoop();

  gameState.isGameOver = true;
  gameState.isPaused = false;
  gameState.crashFrames = 0;
  if (typeof cancelarDirecaoPorToque === "function") cancelarDirecaoPorToque();

  if (typeof gerenciadorAudio !== "undefined") gerenciadorAudio.pararTudo();

  pauseScreen?.classList.add("hidden");
  gameOverScreen?.classList.add("hidden");
  document.getElementById("startScreen")?.classList.remove("hidden");

  mostrarErroNaTela("O jogo parou por causa de um erro", erro);
}

function executarQuadro(timestamp) {
  // Passo de tempo normalizado: o jogo roda igual em 60, 120 ou 144 Hz
  let dt = ultimoTimestamp ? (timestamp - ultimoTimestamp) / (1000 / 60) : 1;
  ultimoTimestamp = timestamp;
  dt = Math.max(0, Math.min(dt, 2.5));

  // ---------------------------------------------------
  // BATIDA / GAME OVER
  // ---------------------------------------------------
  if (gameState.isGameOver) {
    if (gameState.crashFrames > 0) {
      atualizarBatida(dt);
      renderizar();

      gameState.crashFrames -= dt;

      if (gameState.crashFrames <= 0) {
        mostrarGameOver();
        pararLoop();
      }
    } else {
      pararLoop();
    }

    return;
  }

  // ---------------------------------------------------
  // PAUSA: desenha o quadro uma vez e congela
  // ---------------------------------------------------
  if (gameState.isPaused) {
    if (!gameState.pausaDesenhada) {
      renderizar();
      gameState.pausaDesenhada = true;
    }

    return;
  }

  simular(dt, timestamp);

  // Mede a fluidez para baixar a resolução do canvas em aparelhos lentos
  if (typeof observarDesempenhoDoQuadro === "function") {
    observarDesempenhoDoQuadro(dt * (1000 / 60));
  }

  if (!gameState.isGameOver) {
    atualizarInterface();
  }

  renderizar();
}

// =====================================================
// SIMULAÇÃO
// =====================================================

function simular(dt, timestamp) {
  // ----- Turbo -----
  if (gameState.isTurboActive && gameState.turboEnergy > 0) {
    gameState.gameSpeed = gameState.baseSpeed * (1.8 + (efeitoDeUpgrade("forcaDoTurbo") - 1));
    gameState.turboEnergy -= 0.45 * efeitoDeUpgrade("consumoDoTurbo") * dt;

    obterEscapesDoJogador().forEach((escape) => {
      emitirChamaTurbo(escape.x, escape.y, Math.random() < 0.5 ? "#00e5ff" : "#4aa8ff");
    });

    if (gameState.turboEnergy <= 0) {
      gameState.turboEnergy = 0;
      gameState.isTurboActive = false;
    }
  } else {
    gameState.isTurboActive = false;
    gameState.gameSpeed = gameState.baseSpeed;

    gameState.turboEnergy += 0.18 * efeitoDeUpgrade("recargaDoTurbo") * dt;
  }

  gameState.turboEnergy = Math.max(0, Math.min(100, gameState.turboEnergy));

  // Recompensa de turbo (+30, 3.8.0): creditada uma vez, só depois do anúncio concluído
  if (typeof aplicarReservaDeTurbo === "function") aplicarReservaDeTurbo();

  // Câmera lenta (powerups/): o mundo inteiro desacelera
  gameState.gameSpeed *= fatorDeVelocidadeDosPowerUps();

  // Intensidade visual da velocidade (suavizada)
  const alvoVelocidade = Math.max(0, Math.min(1, (gameState.gameSpeed - 5) / 14));
  gameState.speedEffect += (alvoVelocidade - gameState.speedEffect) * 0.07 * dt;

  // ----- Hodômetro -----
  if (typeof atualizarOdometro === "function") {
    atualizarOdometro(timestamp, Math.floor(gameState.gameSpeed * KMH_PER_SPEED));
  }

  // ----- Mundo rola em direção à câmera -----
  const avanco = gameState.gameSpeed * WORLD_SPEED_FACTOR * dt;
  gameState.worldDistance += avanco;

  // ----- Estrada: o horizonte acompanha as curvas -----
  atualizarGiroDoHorizonte(dt);

  // ----- Pista: depois de uma certa distância ganha 5 faixas (pista/largura.js) -----
  atualizarLarguraDaPista(dt);

  // ----- Jogador: movimento lateral no mundo -----
  moverJogador(dt);

  // ----- Pontuação e velocidade progressiva -----
  // A pontuação que corre com o tempo é multiplicada pelo combo (combo/)
  adicionarPontos(0.5 * dt * multiplicadorDeCombo());
  gameState.baseSpeed = Math.min(
    gameState.baseSpeed + 0.001 * efeitoDeUpgrade("aceleracao") * dt,
    12 * efeitoDeUpgrade("velocidadeMaxima")
  );

  // ----- Dificuldade: o diretor decide o que surge na pista -----
  // (na câmera lenta o tempo do diretor também desacelera, mantendo o espaçamento)
  atualizarDiretor(dt * fatorDeVelocidadeDosPowerUps());

  // ----- Obstáculos: aproximação, comportamento e colisão -----
  atualizarObstaculos(dt, avanco);

  // ----- Power-ups: itens na pista, coleta e efeitos ativos -----
  atualizarGeracaoDePowerUps(dt);
  atualizarItensDePowerUp(dt, avanco);
  atualizarPowerUps(dt);
  atualizarFeedbackDePowerUps(dt);

  // ----- Quase-colisões: sequência e feedback na tela -----
  atualizarSequencia(dt);
  atualizarCombo(dt);
  atualizarFeedbackDeQuaseColisao(dt);
  atualizarAvisoDeCarro(dt);
  atualizarMissoes(dt);

  // ----- Partículas e sirene -----
  corridaFxPasso(dt);
  atualizarParticulas(dt);
  atualizarSirene(dt);

  // ----- Motor: o som acompanha a velocidade, as marchas e o turbo (audio/motor/) -----
  if (typeof atualizarSomDoMotor === "function") atualizarSomDoMotor(dt);
}

function moverJogador(dt) {
  // A conversão usa a câmera BASE (não o zoom da pista larga nem a vista em pé): a velocidade lateral
  // em unidades de mundo é sempre a mesma, em qualquer largura de pista ou formato de tela
  const pixelsPorUnidade = CAMERA_SCALE_BASE * projScale(PLAYER_Z);

  // player.speedX é em pixels por quadro na profundidade do jogador
  // Na derrapagem o controle cai (sistemas/derrapagem.js)
  const controle = atualizarDerrapagem(dt);
  const passo = (player.speedX * efeitoDeUpgrade("controleLateral") / pixelsPorUnidade) * dt * controle;

  if (input.left) player.worldX -= passo;
  if (input.right) player.worldX += passo;

  // Curvas empurram o carro para fora (força centrífuga)
  aplicarForcaLateral(dt);

  // Mantém o desenho inteiro dentro da pista
  const margem = 8 / pixelsPorUnidade;
  const limite = ROAD.half - PLAYER_WORLD_WIDTH / 2 - margem;

  player.worldX = Math.max(-limite, Math.min(limite, player.worldX));

  // Inclinação visual suavizada (durante a derrapagem ela é controlada por lá)
  if (player.derrapagem <= 0) {
    const alvo = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    player.steer += (alvo - player.steer) * 0.2 * dt;
  }

  atualizarVisaoLateral(dt);
  atualizarCameraPeloJogador();
  atualizarPosicaoDoJogador();
}

// =====================================================
// BATIDA E GAME OVER
// =====================================================

function iniciarBatida(obstacle) {
  gameState.isGameOver = true;
  gameState.isTurboActive = false;
  if (typeof cancelarDirecaoPorToque === "function") cancelarDirecaoPorToque();
  gameState.crashFrames = QUADROS_DE_BATIDA;
  gameState.flash = 1;
  gameState.tremor = 7;

  const caixa = obterCaixaDoJogador();
  emitirExplosao(caixa.cx, caixa.y + caixa.h * 0.25);

  if (typeof stopPoliceSiren === "function") stopPoliceSiren();
  if (typeof pararMotor === "function") pararMotor({ reiniciar: true, queda: true });

  // Batida: o impacto em volume moderado + um chiado curto de freada (só aqui: óleo e cone não freiam)
  if (typeof gerenciadorAudio !== "undefined") {
    gerenciadorAudio.tocarCurto("freada", AJUSTE_DE_SOM.freada);
    gerenciadorAudio.tocar("batida");
  }

  if (typeof checkAndSaveRecord === "function") {
    checkAndSaveRecord(gameState.score);
  }

  finalizarMissoesDaPartida();

  // Oficina: a partida rende moedas (resumo no Game Over)
  concederMoedasDaPartida();

  if (typeof registrarBatidaParaContinuacao === "function") registrarBatidaParaContinuacao(gameState.score);

  // Remove o carro atingido da vista para não atravessar o jogador
  const indice = obstacles.indexOf(obstacle);
  if (indice >= 0) obstacles.splice(indice, 1);
}

function atualizarBatida(dt) {
  // Desacelera até parar e deixa efeitos terminarem
  gameState.gameSpeed *= Math.pow(0.94, dt);
  gameState.worldDistance += gameState.gameSpeed * WORLD_SPEED_FACTOR * dt;
  gameState.speedEffect *= Math.pow(0.9, dt);
  gameState.flash = Math.max(0, gameState.flash - 0.06 * dt);
  gameState.tremor = Math.max(0, gameState.tremor - 0.18 * dt);

  corridaFxPasso(dt);
  atualizarParticulas(dt);
  atualizarFeedbackDeQuaseColisao(dt);
  atualizarFeedbackDePowerUps(dt);
  atualizarAvisoDeCarro(dt);
  atualizarMissoes(dt);
  atualizarCombo(dt);
}

function mostrarGameOver() {
  if (finalScoreElement) {
    finalScoreElement.textContent = Math.floor(gameState.score)
      .toString()
      .padStart(5, "0");
  }

  if (finalExtrasElement) finalExtrasElement.textContent = resumoDaPartida();

  if (gameOverScreen) gameOverScreen.classList.remove("hidden");

  // Recompensa de continuar (3.8.0): oferecida só agora, com o Game Over na tela
  if (typeof oferecerContinuacao === "function") oferecerContinuacao();
}

// =====================================================
// SIRENE DA VIATURA
// =====================================================

// A sirene nasce baixinha quando a viatura surge lá longe e vai subindo à medida que ela se aproxima
function atualizarSirene(dt = 1) {
  let zMaisProxima = null;

  obstacles.forEach((o) => {
    if (o.type === "police" && o.z > PLAYER_Z && (zMaisProxima === null || o.z < zMaisProxima)) zMaisProxima = o.z;
  });

  if (zMaisProxima !== null && typeof playPoliceSiren === "function") playPoliceSiren();
  if (typeof atualizarVolumeDaSirene === "function") atualizarVolumeDaSirene(zMaisProxima, dt);
}

// =====================================================
// INTERFACE (HTML)
// =====================================================

const ultimoHud = { score: "", speed: "", turbo: -1 };

function atualizarInterface() {
  const pontos = Math.floor(gameState.score).toString().padStart(5, "0");

  if (scoreElement && ultimoHud.score !== pontos) {
    scoreElement.textContent = pontos;
    ultimoHud.score = pontos;
  }

  const velocidade = Math.floor(gameState.gameSpeed * KMH_PER_SPEED);

  // O número mostrado já está na unidade escolhida (km/h ou mph)
  const velocidadeMostrada = converterVelocidade(velocidade);

  if (speedometerElement && ultimoHud.speed !== velocidadeMostrada) {
    speedometerElement.innerHTML = htmlDaVelocidade(velocidade);
    ultimoHud.speed = velocidadeMostrada;
  }

  const energiaTurbo = Math.round(gameState.turboEnergy);

  if (ultimoHud.turbo !== energiaTurbo) {
    if (turboBar) turboBar.style.width = `${energiaTurbo}%`;
    if (turboPercentage) turboPercentage.textContent = `${energiaTurbo}%`;
    ultimoHud.turbo = energiaTurbo;
  }

  if (typeof turboBtn !== "undefined" && turboBtn) {
    // aria-disabled (e não disabled): a área continua sendo "botão" para o toque, que nunca dirige
    const vazio = gameState.turboEnergy <= 0;

    turboBtn.setAttribute("aria-disabled", vazio ? "true" : "false");
    turboBtn.classList.toggle("turbo-empty", vazio);
  }
}

// Velocidade e distância do HUD em HTML, nas unidades escolhidas
function atualizarUnidadesNoHud() {
  ultimoHud.speed = "";
  atualizarInterface();

  if (typeof atualizarExibicaoOdometro === "function") atualizarExibicaoOdometro();
}

// Trocar o idioma ou uma unidade no meio da partida (pelo menu de pausa): refaz os textos
// que o JavaScript escreve e redesenha o canvas, sem reiniciar nada
aoMudarIdioma(() => {
  atualizarUnidadesNoHud();

  if (finalExtrasElement && gameOverScreen && !gameOverScreen.classList.contains("hidden")) {
    finalExtrasElement.textContent = resumoDaPartida();
  }

  if (typeof redesenharSeParado === "function") redesenharSeParado();
});

// =====================================================
// RENDERIZAÇÃO
// =====================================================

function renderizar() {
  // Tremor de câmera (batida): medido para a resolução original de 1,5, então
  // acompanha a resolução atual do canvas e o balanço visual não muda
  const fatorDeTremor = RENDER_SCALE / 1.5;
  const tx = gameState.tremor ? (Math.random() - 0.5) * gameState.tremor * fatorDeTremor : 0;
  const ty = gameState.tremor ? (Math.random() - 0.5) * gameState.tremor * fatorDeTremor : 0;

  ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, tx, ty);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";

  atualizarCameraPeloJogador();

  // Curvas e morros visíveis neste quadro
  atualizarPerfil();

  // Câmera da corrida (zoom, inclinação, trepidação): só o mundo; o HUD fica parado
  ctx.save();
  corridaFxCameraAplicar();

  // Em pé o mundo todo sobe VISTA.subida unidades (o carro fica mais alto): o topo ganha uma faixa de céu
  if (VISTA.subida > 0) {
    desenharTopoDoCeuEmPe();
    ctx.save();
    ctx.translate(0, -VISTA.subida);
  }

  // Cenário base (céu, terreno, acostamento, asfalto)
  drawTrack();

  // Objetos 3D ordenados por profundidade: o jogador entra no meio da lista
  const cena = coletarObjetosDaCena(obstacles);

  desenharObjetos(cena, "tras");
  drawPlayer();
  desenharAuraDoJogador();
  desenharObjetos(cena, "frente");

  desenharParticulas();

  // Atmosfera e HUD por cima de tudo
  drawHorizonAtmosphere();
  drawSunBloom();
  if (VISTA.subida > 0) ctx.restore();
  ctx.restore();
  drawSpeedLines();
  drawVignette();
  corridaFxFinal();
  desenharEfeitoDeTelaDePowerUps();

  desenharHudNoCanvas();
  desenharHudDePowerUps();
  if (VISTA.retrato) comEscalaEmTorno(6, 6, 0.5, desenharPainelDeCombo);   // em pé: painel pequeno, no canto, fora do caminho dos carros
  else desenharPainelDeCombo();
  desenharMedidorDeSequencia();
  // Os textos nascem junto do carro (coordenadas do mundo): em pé acompanham a subida do mundo
  ctx.save();
  ctx.translate(0, -VISTA.subida);
  desenharFeedbackDeQuaseColisao();
  desenharFeedbackDePowerUps();
  ctx.restore();

  if (gameState.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${gameState.flash * 0.7})`;
    ctx.fillRect(0, 0, VISTA.largura, GAME_HEIGHT);
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// Primeiro quadro estático (cena visível atrás do menu inicial).
// Chamado por inicio/pronto.js quando todos os scripts já carregaram.
function iniciarCena() {
  reiniciarTracado();
  atualizarCameraPeloJogador();
  atualizarPosicaoDoJogador();
  renderizar();
}
//@@ARQUIVO js/tela-inicial/menu.js
/* js/tela-inicial/menu.js
   ESCOLHA DO JOGO (4.15.0): a primeira tela mostra dois jogos — a CORRIDA (este jogo) e o TIRO (ainda por
   desenvolver, marcado "em breve"). Escolher a corrida só esconde esta tela: o menu, a partida, a oficina e
   tudo o mais seguem exatamente como eram. O botão "◀ JOGOS" do menu da corrida volta para cá.

   O cartão do tiro (#hubTiroBtn) chama abrirTiro() (js/tiro/jogo.js). Nada aqui mexe no loop nem na partida.

   Segurança: a tela começa escondida no HTML e só aparece quando iniciarHub() roda (no fim do carregamento,
   se nenhum script falhou). Se algo der errado antes disso, o menu da corrida continua acessível.
*/

function elementoDoHub(id) {
  return document.getElementById(id);
}

function hubEstaVisivel() {
  const tela = elementoDoHub("hubScreen");

  return Boolean(tela) && !tela.classList.contains("hidden");
}

function mostrarHub() {
  const tela = elementoDoHub("hubScreen");

  if (!tela) return;

  // Só com o menu da corrida à mostra: nunca no meio de uma partida
  const menu = elementoDoHub("startScreen");

  if (menu && menu.classList.contains("hidden")) return;

  tela.classList.remove("hidden");

  const corrida = elementoDoHub("hubCorridaBtn");

  if (corrida && typeof corrida.focus === "function") corrida.focus();
}

function escolherCorrida() {
  elementoDoHub("hubScreen")?.classList.add("hidden");

  // Foco no JOGAR, para o teclado seguir direto
  const jogar = elementoDoHub("playBtn");

  if (jogar && typeof jogar.focus === "function") jogar.focus();
}

function tratarCliqueNoTiro() {
  // O jogo de tiro abre numa tela própria, por cima (js/tiro/jogo.js); a corrida não é tocada
  if (typeof abrirTiro === "function") abrirTiro();
}

function tratarCliqueNaDefesa() {
  // A defesa de torres também abre numa tela própria, por cima (js/defesa/jogo.js)
  if (typeof abrirDefesa === "function") abrirDefesa();
}

function tratarCliqueNoInvestidor() {
  // O Investidor Idle também abre numa tela própria, por cima (js/investidor/jogo.js)
  if (typeof abrirInvestidor === "function") abrirInvestidor();
}

function tratarCliqueNoLabirinto() {
  // O Labirinto Sombrio também abre numa tela própria, por cima (js/labirinto/jogo.js)
  if (typeof abrirLabirinto === "function") abrirLabirinto();
}

function tratarCliqueNaRua() {
  // O Corre-Corre também abre numa tela própria, por cima (js/rua/jogo.js)
  if (typeof abrirRua === "function") abrirRua();
}

function iniciarHub() {
  const corrida = elementoDoHub("hubCorridaBtn");
  const tiro = elementoDoHub("hubTiroBtn");
  const voltar = elementoDoHub("hubVoltarBtn");

  if (!elementoDoHub("hubScreen") || !corrida || !tiro) return;

  corrida.addEventListener("click", escolherCorrida);
  tiro.addEventListener("click", tratarCliqueNoTiro);
  elementoDoHub("hubDefesaBtn")?.addEventListener("click", tratarCliqueNaDefesa);
  elementoDoHub("hubInvestidorBtn")?.addEventListener("click", tratarCliqueNoInvestidor);
  elementoDoHub("hubLabirintoBtn")?.addEventListener("click", tratarCliqueNoLabirinto);
  elementoDoHub("hubRuaBtn")?.addEventListener("click", tratarCliqueNaRua);

  if (voltar) {
    voltar.classList.remove("hidden");
    voltar.addEventListener("click", mostrarHub);
  }

  mostrarHub();
}

// O botão JOGAR (playBtn) é controlado por js/ecras/eventos.js, para não duplicar o loop de animação.
// Este arquivo só cuida da escolha do jogo.
//@@ARQUIVO js/tela-inicial/opcoes.js
// js/tela-inicial/opcoes.js
// Opções de som e partículas, sincronizadas entre a tela de opções
// e a tela de pausa. A navegação (abrir/fechar) fica em ecras/eventos.js.

// Chamado por inicio/pronto.js quando todos os scripts já carregaram.
function iniciarOpcoes() {
  // Além dos botões fixos, os painéis do tiro, do labirinto e da defesa têm um botão rápido de som (data-botao-som, 4.46.4)
  const botoesSom = ["optionsSoundBtn", "soundBtn"]
    .map((id) => document.getElementById(id))
    .concat([...document.querySelectorAll("[data-botao-som]")]);

  const botoesParticulas = ["optionsParticlesBtn", "particlesBtn"]
    .map((id) => document.getElementById(id));

  function obterOpcoes() {
    try {
      const salvas = JSON.parse(localStorage.getItem("retroTurboOptions") || "{}");

      return {
        sound: salvas.sound !== false,
        particles: salvas.particles !== false,
      };
    } catch (erro) {
      return { sound: true, particles: true };
    }
  }

  function salvarOpcoes(opcoes) {
    try {
      localStorage.setItem("retroTurboOptions", JSON.stringify(opcoes));
    } catch (erro) {
      // Navegação privada pode bloquear o armazenamento: a opção vale só nesta sessão
    }

    if (typeof invalidarCacheOpcoes === "function") invalidarCacheOpcoes();
  }

  function atualizarBotoes() {
    const opcoes = obterOpcoes();

    const textoDoSom = traduzir(opcoes.sound ? "opcoes.somLigado" : "opcoes.somDesligado");
    const textoDasParticulas = traduzir(
      opcoes.particles ? "opcoes.particulasLigadas" : "opcoes.particulasDesligadas"
    );

    botoesSom.forEach((botao) => {
      if (botao) botao.textContent = textoDoSom;
    });

    botoesParticulas.forEach((botao) => {
      if (botao) botao.textContent = textoDasParticulas;
    });
  }

  function alternarSom() {
    const opcoes = obterOpcoes();
    opcoes.sound = !opcoes.sound;
    salvarOpcoes(opcoes);

    if (typeof gerenciadorAudio !== "undefined") {
      gerenciadorAudio.ativarMudo(!opcoes.sound);
    }

    atualizarBotoes();
  }

  function alternarParticulas() {
    const opcoes = obterOpcoes();
    opcoes.particles = !opcoes.particles;
    salvarOpcoes(opcoes);

    atualizarBotoes();
  }

  botoesSom.forEach((b) => b?.addEventListener("click", alternarSom));
  botoesParticulas.forEach((b) => b?.addEventListener("click", alternarParticulas));

  atualizarBotoes();

  // Trocar o idioma refaz os textos dos botões (o estado ligado/desligado fica)
  aoMudarIdioma(atualizarBotoes);
}
//@@ARQUIVO js/tela-inicial/carros.js
// js/tela-inicial/carros.js
// Tela "Escolha seu carro": prévia desenhada com o MESMO código do jogo
// (desenharCarroCompleto), setas, bolinhas de cor e botão de confirmar.
// Abrir e fechar a tela fica em ecras/eventos.js; a escolha salva é de carros/catalogo.js.
// Carros bloqueados (prêmios por pontuação, carros/desbloqueio.js) aparecem escurecidos, com cadeado
// e a meta de pontos; não dá para escolhê-los.

const PREVIA_LARGURA = 240;      // tamanho lógico da prévia (a resolução interna do canvas é maior)
const PREVIA_ALTURA = 140;
const PREVIA_CARRO_LARGURA = 128;

// Chamado por inicio/pronto.js quando todos os scripts já carregaram.
function iniciarSelecaoDeCarro() {
  const tela = document.getElementById("carScreen");
  const tela2d = document.getElementById("carPreview");
  const rotuloDoNome = document.getElementById("carName");
  const rotuloDaDica = document.getElementById("carHint");
  const botaoEscolher = document.getElementById("chooseCarBtn");
  const caixaDeCores = document.getElementById("carSwatches");
  const botaoDoMenu = document.getElementById("carsBtn");

  const carros = listarCarros();
  let indice = 0;          // carro mostrado na prévia (só vale de verdade ao confirmar)

  // ----- Prévia -----

  function desenharPrevia() {
    const c = tela2d?.getContext?.("2d");
    if (!c) return;

    const carro = carros[indice];
    const escala = tela2d.width / PREVIA_LARGURA;

    c.save();
    c.setTransform(escala, 0, 0, escala, 0, 0);
    c.clearRect(0, 0, PREVIA_LARGURA, PREVIA_ALTURA);

    // Fundo: palco escuro com chão e linhas de pista em perspectiva
    const fundo = c.createLinearGradient(0, 0, 0, PREVIA_ALTURA);
    fundo.addColorStop(0, "#142038");
    fundo.addColorStop(0.55, "#0a1224");
    fundo.addColorStop(1, "#05070f");
    c.fillStyle = fundo;
    c.fillRect(0, 0, PREVIA_LARGURA, PREVIA_ALTURA);

    const horizonte = PREVIA_ALTURA * 0.5;
    const chao = c.createLinearGradient(0, horizonte, 0, PREVIA_ALTURA);
    chao.addColorStop(0, "#1a2236");
    chao.addColorStop(1, "#0b0f1a");
    c.fillStyle = chao;
    c.fillRect(0, horizonte, PREVIA_LARGURA, PREVIA_ALTURA - horizonte);

    c.strokeStyle = "rgba(0, 217, 245, 0.28)";
    c.lineWidth = 1;
    [-1, 1].forEach((lado) => {
      c.beginPath();
      c.moveTo(PREVIA_LARGURA / 2 + lado * 14, horizonte);
      c.lineTo(PREVIA_LARGURA / 2 + lado * 150, PREVIA_ALTURA);
      c.stroke();
    });

    // Brilho do carro no chão
    const luz = carro.paleta.lanterna.brilho;
    const halo = c.createRadialGradient(PREVIA_LARGURA / 2, PREVIA_ALTURA - 14, 0, PREVIA_LARGURA / 2, PREVIA_ALTURA - 14, PREVIA_CARRO_LARGURA * 0.7);
    halo.addColorStop(0, `rgba(${luz},0.35)`);
    halo.addColorStop(1, `rgba(${luz},0)`);
    c.fillStyle = halo;
    c.fillRect(0, horizonte, PREVIA_LARGURA, PREVIA_ALTURA - horizonte);

    // O carro, com a mesma proporção do jogo
    const w = PREVIA_CARRO_LARGURA;
    const h = w * 0.955;
    const x = (PREVIA_LARGURA - w) / 2;
    const y = PREVIA_ALTURA - h - 6;

    if (carroLiberado(carro.id)) {
      desenharCarroCompleto(c, x, y, w, h, carro, false);
    } else {
      desenharCarroBloqueado(c, x, y, w, h, carro, escala);
    }

    c.restore();
  }

  // Carro bloqueado: desenhado numa folha à parte, escurecido só nos pontos do carro, com um cadeado
  function desenharCarroBloqueado(c, x, y, w, h, carro, escala) {
    const margem = 12;
    const folha = document.createElement("canvas");
    const fc = folha.getContext?.("2d");

    folha.width = Math.ceil((w + margem * 2) * escala);
    folha.height = Math.ceil((h + margem * 2) * escala);

    if (fc) {
      fc.setTransform(escala, 0, 0, escala, 0, 0);
      desenharCarroCompleto(fc, margem, margem, w, h, carro, false);
      fc.globalCompositeOperation = "source-atop";
      fc.fillStyle = "rgba(6, 10, 22, 0.82)";
      fc.fillRect(0, 0, w + margem * 2, h + margem * 2);

      c.drawImage(folha, x - margem, y - margem, w + margem * 2, h + margem * 2);
    }

    // Cadeado no centro do carro
    const cx = x + w / 2;
    const cy = y + h * 0.52;

    c.fillStyle = "#ffd23f";
    c.strokeStyle = "#ffd23f";
    c.lineWidth = 4;
    c.beginPath();
    c.arc(cx, cy - 8, 9, Math.PI, 0);
    c.stroke();
    c.fillRect(cx - 14, cy - 8, 28, 22);
    c.fillStyle = "#1a1405";
    c.beginPath();
    c.arc(cx, cy + 1, 3.2, 0, Math.PI * 2);
    c.fill();
    c.fillRect(cx - 1.6, cy + 2, 3.2, 7);
  }

  // ----- Textos e bolinhas -----

  function nomeDoCarro(carro) {
    return traduzir(carro.rotulo);
  }

  // Como ganhar o carro: o próximo da fila mostra a meta; os de trás pedem o anterior primeiro
  function dicaDoCarroBloqueado(carro) {
    const proximo = proximoCarroParaLiberar();

    if (proximo && proximo.id === carro.id) return traduzir("carros.meta", { pontos: carro.pontos });

    return traduzir("carros.antes", { nome: proximo ? nomeDoCarro(proximo) : "" });
  }

  function atualizarBotaoDoMenu() {
    if (botaoDoMenu) botaoDoMenu.textContent = traduzir("carros.botao", { nome: nomeDoCarro(carroAtual()) });
  }

  function atualizarTela() {
    const carro = carros[indice];

    const liberado = carroLiberado(carro.id);

    if (rotuloDoNome) rotuloDoNome.textContent = nomeDoCarro(carro);
    if (rotuloDaDica) rotuloDaDica.textContent = liberado ? "" : dicaDoCarroBloqueado(carro);

    // Carro bloqueado não pode ser escolhido
    if (botaoEscolher) {
      botaoEscolher.disabled = !liberado;
      botaoEscolher.setAttribute("aria-disabled", liberado ? "false" : "true");
    }

    document.querySelectorAll("[data-carro]").forEach((bolinha) => {
      const dela = carros.find((x) => x.id === bolinha.getAttribute("data-carro"));
      const ativo = dela.id === carro.id;

      const trancado = !carroLiberado(dela.id);

      bolinha.classList.toggle("ativo", ativo);
      bolinha.classList.toggle("bloqueado", trancado);
      bolinha.setAttribute("aria-pressed", ativo ? "true" : "false");
      bolinha.setAttribute("aria-label", trancado ? `${nomeDoCarro(dela)} (${traduzir("carros.bloqueado")})` : nomeDoCarro(dela));
    });

    desenharPrevia();
  }

  function criarBolinhas() {
    if (!caixaDeCores) return;

    caixaDeCores.textContent = "";

    carros.forEach((carro) => {
      const bolinha = document.createElement("button");

      bolinha.type = "button";
      bolinha.className = "carro-cor";
      bolinha.setAttribute("data-carro", carro.id);
      bolinha.style.background = `linear-gradient(135deg, ${carro.paleta.corpo[3]}, ${carro.paleta.corpo[1]})`;
      caixaDeCores.appendChild(bolinha);
    });
  }

  // ----- Ações -----

  function mostrar(novoIndice) {
    indice = (novoIndice + carros.length) % carros.length;
    atualizarTela();
  }

  function indiceDoCarroSalvo() {
    const i = carros.findIndex((carro) => carro.id === carroAtual().id);
    return i < 0 ? 0 : i;
  }

  // Abre a tela já mostrando o carro que está valendo
  window.abrirSelecaoDeCarro = function abrirSelecaoDeCarro() {
    mostrar(indiceDoCarroSalvo());
    tela?.classList.remove("hidden");
  };

  // Fecha a tela; com confirmar = true, o carro da prévia passa a valer (e fica salvo)
  window.fecharSelecaoDeCarro = function fecharSelecaoDeCarro(confirmar) {
    if (confirmar) {
      // Carro bloqueado: a tela continua aberta (definirCarro recusa)
      if (!definirCarro(carros[indice].id)) return;

      atualizarBotaoDoMenu();
    }

    tela?.classList.add("hidden");
  };

  document.getElementById("carPrevBtn")?.addEventListener("click", () => mostrar(indice - 1));
  document.getElementById("carNextBtn")?.addEventListener("click", () => mostrar(indice + 1));

  caixaDeCores?.addEventListener("click", (evento) => {
    const bolinha = evento.target.closest?.("[data-carro]");
    if (!bolinha) return;

    const i = carros.findIndex((carro) => carro.id === bolinha.getAttribute("data-carro"));
    if (i >= 0) mostrar(i);
  });

  // Teclado: setas trocam de carro enquanto a tela está aberta
  document.addEventListener("keydown", (evento) => {
    if (!tela || tela.classList.contains("hidden")) return;

    if (evento.key === "ArrowLeft") mostrar(indice - 1);
    else if (evento.key === "ArrowRight") mostrar(indice + 1);
  });

  criarBolinhas();
  indice = indiceDoCarroSalvo();
  atualizarBotaoDoMenu();
  atualizarTela();

  // Trocar o idioma refaz o nome do carro e o texto do botão do menu
  aoMudarIdioma(() => {
    atualizarBotaoDoMenu();
    atualizarTela();
  });
}
//@@ARQUIVO js/tela-inicial/missoes.js
// js/tela-inicial/missoes.js
// Tela "Missões do dia" (4.3.0): lista com barra de progresso e estrelas, total de estrelas e
// dias seguidos. O sorteio e o progresso ficam em js/missoes/; aqui só se desenha.
// Abrir e fechar a tela: ecras/eventos.js (missionsBtn / closeMissionsBtn).

function iniciarMissoes() {
  const tela = document.getElementById("missionsScreen");
  const lista = document.getElementById("missionsList");
  const info = document.getElementById("missionsInfo");
  const botaoDoMenu = document.getElementById("missionsBtn");

  function criar(tag, classe, texto) {
    const el = document.createElement(tag);

    if (classe) el.className = classe;
    if (texto !== undefined) el.textContent = texto;

    return el;
  }

  function atualizarBotaoDoMenu() {
    if (!botaoDoMenu) return;

    botaoDoMenu.textContent = traduzir("missoes.botao", { feitas: missoesConcluidas(), total: missoes.lista.length });
  }

  function desenharMissao(m) {
    const escala = MISSOES.tipos[m.id].escala;
    const meta = Math.round(m.meta / escala);
    const feito = m.concluida ? meta : Math.min(meta, Math.floor(m.progresso / escala));
    const fracao = Math.max(0, Math.min(1, m.progresso / m.meta));

    const item = criar("li", `missao${m.concluida ? " concluida" : ""}`);

    const topo = criar("div", "missao-topo");
    topo.appendChild(criar("span", "missao-texto", traduzir(MISSOES.tipos[m.id].rotulo, { n: meta })));

    const estrelas = criar("span", "missao-estrelas");
    estrelas.setAttribute("aria-hidden", "true");

    for (let i = 0; i < m.estrelas; i++) estrelas.appendChild(criar("i", "estrela"));

    topo.appendChild(estrelas);
    item.appendChild(topo);

    const barra = criar("div", "missao-barra");
    barra.setAttribute("role", "progressbar");
    barra.setAttribute("aria-valuemin", "0");
    barra.setAttribute("aria-valuemax", String(meta));
    barra.setAttribute("aria-valuenow", String(feito));

    const preenchimento = criar("div", "missao-barra-cheia");
    preenchimento.style.width = `${Math.round(fracao * 100)}%`;
    barra.appendChild(preenchimento);
    item.appendChild(barra);

    item.appendChild(criar("span", "missao-numeros", m.concluida ? traduzir("missoes.concluida") : `${feito}/${meta}`));

    return item;
  }

  function atualizarTela() {
    garantirMissoesDeHoje();
    atualizarBotaoDoMenu();

    if (lista) {
      lista.textContent = "";
      missoes.lista.forEach((m) => lista.appendChild(desenharMissao(m)));
    }

    if (info) {
      info.textContent = `${traduzir("missoes.estrelas", { n: missoes.estrelas })}  ·  ${traduzir("missoes.sequencia", { n: sequenciaAtual() })}`;
    }
  }

  window.abrirMissoes = function abrirMissoes() {
    atualizarTela();
    tela?.classList.remove("hidden");
  };

  atualizarTela();

  // Trocar o idioma refaz os textos; voltar ao menu depois de jogar refaz o contador do botão
  aoMudarIdioma(atualizarTela);
  window.atualizarBotaoDeMissoes = atualizarBotaoDoMenu;
}
//@@ARQUIVO js/tela-inicial/oficina.js
// js/tela-inicial/oficina.js
// Tela "Oficina" (4.5.0): o jogador gasta moedas para melhorar o carro que está usando.
//   - Desempenho: motor, pneus e velocidade (5 níveis cada).
//   - Aparência: pintura, rodas e neon (navega com as setas, compra e usa).
// As regras, os preços e o salvamento ficam em js/upgrades/; aqui só se desenha e se clica.
// Abrir e fechar a tela: ecras/eventos.js (garageBtn / closeGarageBtn).

function iniciarOficina() {
  const tela = document.getElementById("garageScreen");
  const tela2d = document.getElementById("garagePreview");
  const rotuloDoCarro = document.getElementById("garageCar");
  const rotuloDeMoedas = document.getElementById("garageCoins");
  const listaDeDesempenho = document.getElementById("garageUpgrades");
  const listaDeAparencia = document.getElementById("garageLook");
  const mensagem = document.getElementById("garageMsg");
  const botaoDoMenu = document.getElementById("garageBtn");

  // O que a prévia mostra: começa no que está em uso e muda ao navegar pelas opções
  let vistas = { pintura: "", roda: "", neon: "" };

  function criar(tag, classe, texto) {
    const el = document.createElement(tag);

    if (classe) el.className = classe;
    if (texto !== undefined) el.textContent = texto;

    return el;
  }

  function criarBotao(classe, texto, aoClicar) {
    const botao = criar("button", classe, texto);

    botao.type = "button";
    botao.addEventListener("click", aoClicar);

    return botao;
  }

  function carroDaOficina() {
    return carroAtual();
  }

  function atualizarBotaoDoMenu() {
    if (botaoDoMenu) botaoDoMenu.textContent = traduzir("oficina.botao", { n: moedasDisponiveis() });
  }

  function avisar(texto) {
    if (mensagem) mensagem.textContent = texto;
  }

  // Som curto de compra (sintetizado, como os outros avisos)
  function tocarSomDeCompra(sucesso) {
    if (typeof tocarNota !== "function") return;

    const notas = sucesso ? [659.25, 880, 1174.66] : [196, 147];

    notas.forEach((freq, i) => {
      tocarNota({ freq, atraso: i * 0.08, duracao: 0.16, volume: 0.1, tipo: sucesso ? "triangle" : "square" });
    });
  }

  // ----- Prévia -----

  function desenharPrevia() {
    const c = tela2d?.getContext?.("2d");
    if (!c) return;

    const carro = carroComAparencia(carroDaOficina(), vistas);
    const escala = tela2d.width / PREVIA_LARGURA;

    c.save();
    c.setTransform(escala, 0, 0, escala, 0, 0);
    c.clearRect(0, 0, PREVIA_LARGURA, PREVIA_ALTURA);

    const fundo = c.createLinearGradient(0, 0, 0, PREVIA_ALTURA);
    fundo.addColorStop(0, "#142038");
    fundo.addColorStop(0.55, "#0a1224");
    fundo.addColorStop(1, "#05070f");
    c.fillStyle = fundo;
    c.fillRect(0, 0, PREVIA_LARGURA, PREVIA_ALTURA);

    const horizonte = PREVIA_ALTURA * 0.5;
    const chao = c.createLinearGradient(0, horizonte, 0, PREVIA_ALTURA);
    chao.addColorStop(0, "#1a2236");
    chao.addColorStop(1, "#0b0f1a");
    c.fillStyle = chao;
    c.fillRect(0, horizonte, PREVIA_LARGURA, PREVIA_ALTURA - horizonte);

    const w = PREVIA_CARRO_LARGURA;
    const h = w * 0.955;
    const x = (PREVIA_LARGURA - w) / 2;
    const y = PREVIA_ALTURA - h - 6;

    desenharNeonDoCarro(c, x, y, w, h, carro.neon);
    desenharCarroCompleto(c, x, y, w, h, carro, false);

    c.restore();
  }

  // ----- Desempenho -----

  function linhaDeDesempenho(tipo) {
    const carro = carroDaOficina();
    const nivel = nivelDoUpgrade(carro.id, tipo);
    const custo = custoDoProximoNivel(carro.id, tipo);
    const def = UPGRADES.tipos[tipo];

    const item = criar("li", "oficina-item");

    const topo = criar("div", "oficina-topo");
    topo.appendChild(criar("span", "oficina-nome", traduzir(def.rotulo)));

    const niveis = criar("span", "oficina-niveis", traduzir("oficina.nivel", { n: nivel, max: UPGRADES.niveisMaximos }));
    topo.appendChild(niveis);
    item.appendChild(topo);

    const pips = criar("div", "oficina-pips");
    pips.setAttribute("role", "progressbar");
    pips.setAttribute("aria-valuemin", "0");
    pips.setAttribute("aria-valuemax", String(UPGRADES.niveisMaximos));
    pips.setAttribute("aria-valuenow", String(nivel));

    for (let i = 0; i < UPGRADES.niveisMaximos; i++) pips.appendChild(criar("i", i < nivel ? "pip cheio" : "pip"));

    item.appendChild(pips);
    item.appendChild(criar("p", "oficina-ajuda", traduzir(def.ajuda)));

    if (custo === null) {
      const maximo = criar("button", "menu-btn oficina-acao maximo", traduzir("oficina.maximo"));

      maximo.type = "button";
      maximo.disabled = true;
      item.appendChild(maximo);
    } else {
      const semSaldo = moedasDisponiveis() < custo;
      const botao = criarBotao(`menu-btn oficina-acao${semSaldo ? " sem-saldo" : ""}`, traduzir("oficina.melhorar", { preco: custo }), () => {
        const r = melhorarUpgrade(carro.id, tipo);

        tocarSomDeCompra(r.ok);
        avisar(r.ok ? traduzir("oficina.melhorado", { nome: traduzir(def.rotulo), n: r.nivel }) : traduzir("oficina.semMoedas"));
        atualizarTela();
      });

      botao.setAttribute("aria-disabled", semSaldo ? "true" : "false");
      item.appendChild(botao);
    }

    return item;
  }

  // ----- Aparência -----

  function linhaDeAparencia(categoria) {
    const carro = carroDaOficina();
    const opcoes = opcoesDaAparencia(categoria);
    const indice = Math.max(0, opcoes.findIndex((o) => o.id === vistas[categoria]));
    const opcao = opcoes[indice];

    const item = criar("li", "oficina-item");

    const topo = criar("div", "oficina-topo");
    topo.appendChild(criar("span", "oficina-nome", traduzir(UPGRADES.aparencia[categoria].rotulo)));
    item.appendChild(topo);

    const escolha = criar("div", "oficina-escolha");
    const navegar = (passo) => {
      vistas[categoria] = opcoes[(indice + passo + opcoes.length) % opcoes.length].id;
      avisar("");
      atualizarTela();
    };

    const anterior = criarBotao("oficina-seta anterior", "", () => navegar(-1));
    anterior.setAttribute("aria-label", traduzir("oficina.anterior"));

    const proxima = criarBotao("oficina-seta proxima", "", () => navegar(1));
    proxima.setAttribute("aria-label", traduzir("oficina.proxima"));

    escolha.appendChild(anterior);
    escolha.appendChild(criar("span", "oficina-opcao", traduzir(opcao.rotulo)));
    escolha.appendChild(proxima);
    item.appendChild(escolha);

    const emUso = aparenciaEmUso(carro.id, categoria) === opcao.id;
    const comprada = aparenciaComprada(carro.id, categoria, opcao.id);

    if (emUso) {
      const botao = criar("button", "menu-btn oficina-acao maximo", traduzir("oficina.emUso"));

      botao.type = "button";
      botao.disabled = true;
      item.appendChild(botao);
    } else if (comprada) {
      item.appendChild(criarBotao("menu-btn oficina-acao", traduzir("oficina.usar"), () => {
        usarAparencia(carro.id, categoria, opcao.id);
        avisar("");
        atualizarTela();
      }));
    } else {
      const preco = precoDaAparencia(carro.id, categoria, opcao.id);
      const semSaldo = moedasDisponiveis() < preco;
      const botao = criarBotao(`menu-btn oficina-acao${semSaldo ? " sem-saldo" : ""}`, traduzir("oficina.comprar", { preco }), () => {
        const r = comprarAparencia(carro.id, categoria, opcao.id);

        tocarSomDeCompra(r.ok);

        if (r.ok) {
          usarAparencia(carro.id, categoria, opcao.id);
          avisar(traduzir("oficina.comprado", { nome: traduzir(opcao.rotulo) }));
        } else {
          avisar(traduzir("oficina.semMoedas"));
        }

        atualizarTela();
      });

      botao.setAttribute("aria-disabled", semSaldo ? "true" : "false");
      item.appendChild(botao);
    }

    return item;
  }

  // ----- Tela -----

  function atualizarTela() {
    const carro = carroDaOficina();

    if (rotuloDoCarro) rotuloDoCarro.textContent = traduzir("oficina.carro", { nome: traduzir(carro.rotulo) });
    if (rotuloDeMoedas) rotuloDeMoedas.textContent = traduzir("oficina.moedas", { n: moedasDisponiveis() });

    if (listaDeDesempenho) {
      listaDeDesempenho.textContent = "";
      TIPOS_DE_UPGRADE.forEach((tipo) => listaDeDesempenho.appendChild(linhaDeDesempenho(tipo)));
    }

    if (listaDeAparencia) {
      listaDeAparencia.textContent = "";
      CATEGORIAS_DE_APARENCIA.forEach((cat) => listaDeAparencia.appendChild(linhaDeAparencia(cat)));
    }

    atualizarBotaoDoMenu();
    desenharPrevia();
  }

  function vistasDoCarroEmUso() {
    const dados = dadosDoCarro(carroDaOficina().id);

    return { pintura: dados.pintura, roda: dados.roda, neon: dados.neon };
  }

  window.abrirOficina = function abrirOficina() {
    vistas = vistasDoCarroEmUso();
    avisar("");
    atualizarTela();
    tela?.classList.remove("hidden");
  };

  window.fecharOficina = function fecharOficina() {
    tela?.classList.add("hidden");
    atualizarBotaoDoMenu();
  };

  window.atualizarBotaoDaOficina = atualizarBotaoDoMenu;

  vistas = vistasDoCarroEmUso();
  atualizarTela();

  // Trocar o idioma refaz os textos
  aoMudarIdioma(atualizarTela);
}
//@@ARQUIVO js/tela-inicial/recordes.js
// js/tela-inicial/recordes.js
// Recordes: guarda os 5 melhores resultados e mantém a chave antiga
// (retroTurboMaxScore) com a melhor pontuação, por compatibilidade.

const CHAVE_RECORDES = "retroTurboRecords";
const CHAVE_RECORDE_MAXIMO = "retroTurboMaxScore";

function lerRecordes() {
  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE_RECORDES));
    if (Array.isArray(lista)) return lista;
  } catch (erro) { /* usa o recorde antigo abaixo */ }

  // Migra o recorde único de versões anteriores
  const antigo = parseInt(localStorage.getItem(CHAVE_RECORDE_MAXIMO) || "0", 10);

  return antigo > 0 ? [{ pontos: antigo, data: null }] : [];
}

// Função global usada pelo loop ao final da partida
function checkAndSaveRecord(score) {
  const pontos = Math.floor(score);
  if (pontos <= 0) return;

  const lista = lerRecordes();
  lista.push({ pontos, data: new Date().toISOString() });
  lista.sort((a, b) => b.pontos - a.pontos);

  const melhores = lista.slice(0, 5);

  try {
    localStorage.setItem(CHAVE_RECORDES, JSON.stringify(melhores));
    localStorage.setItem(CHAVE_RECORDE_MAXIMO, String(melhores[0].pontos));
  } catch (erro) {
    console.warn("Não foi possível salvar o recorde.", erro);
  }
}

function renderizarRecordes() {
  const area = document.getElementById("recordsList");
  if (!area) return;

  const lista = lerRecordes();

  if (lista.length === 0) {
    const aviso = document.createElement("p");
    aviso.textContent = traduzir("recordes.vazio");
    area.textContent = "";
    area.appendChild(aviso);
    return;
  }

  area.innerHTML = lista.map((r, i) => {
    const data = formatarData(r.data);
    return `<div class="record-row"><span>${formatarOrdinal(i + 1)}</span>` +
      `<strong>${String(r.pontos).padStart(5, "0")}</strong><small>${data}</small></div>`;
  }).join("");
}

// Recordes já desenhados acompanham o idioma (data e ordinais mudam)
aoMudarIdioma(renderizarRecordes);
//@@ARQUIVO js/recompensas/parametros.js
/* js/recompensas/parametros.js
   Sistema de RECOMPENSAS VOLUNTÁRIAS (3.8.0): o jogador escolhe assistir a um anúncio e, SÓ depois
   de o anúncio ser concluído, ganha a recompensa. Nesta versão o anúncio é SIMULADO (sem AdMob);
   o contrato de js/recompensas/anuncios.js deixa a troca por anúncios reais para depois.
   Aqui ficam só os números; nada daqui mexe na física, na pontuação nem nos power-ups.
*/

const RECOMPENSAS = {
  turbo: {
    // Energia somada, como o power-up nitro faz (mesma conta: o turbo nunca passa de 100)
    energia: 30,

    // A energia só é creditada quando cabe inteira (energia ≤ 100 − 30): como o turbo começa cheio
    // e o teto é 100, creditar no início da corrida seria desperdiçar os +30.
    creditarAbaixoDe: 100 - 30,
  },

  continuar: {
    // Proteção temporária ao continuar: usa a janela de invulnerabilidade que o escudo já usa
    // (powerups/efeitos.js: batidas são absorvidas). 300 quadros = 5 s a 60 quadros/s.
    protecao: 300,
  },

  simulado: {
    duracaoMs: 3000,   // duração do anúncio simulado
  },
};
//@@ARQUIVO js/recompensas/estado.js
/* js/recompensas/estado.js
   O que já foi usado de cada recompensa. Tudo vale POR PARTIDA: resetGame() chama
   reiniciarRecompensasDaPartida() ao começar cada corrida.

   TURBO (+30): pedida ANTES da corrida (tela inicial). Ao concluir o anúncio fica "reservada" para
   a próxima corrida; ao começar a corrida passa a "ativa" e é creditada UMA vez (ver concessao.js).
   CONTINUAR: pedida DEPOIS do Game Over; no máximo uma vez por corrida.
*/

const recompensas = {
  turbo: {
    reservada: false,    // anúncio concluído, aguardando a próxima corrida
    ativa: false,        // vale para a corrida em andamento
    creditada: false,    // os +30 já foram somados nesta corrida
  },

  continuar: {
    oferecida: false,    // o Game Over terminou de aparecer e ainda dá para continuar
    usada: false,        // já continuou nesta corrida
  },

  emAndamento: null,     // tipo cujo anúncio está na tela (bloqueia pedidos duplicados)
  partida: 0,            // número da corrida: um anúncio que termina "atrasado" não vale para outra
  pontosNaBatida: 0,     // pontuação no instante da batida (ver concessao.js)
};

function reiniciarRecompensasDaPartida() {
  recompensas.partida++;

  // A recompensa de turbo comprada antes da corrida passa a valer agora
  recompensas.turbo.ativa = recompensas.turbo.reservada;
  recompensas.turbo.reservada = false;
  recompensas.turbo.creditada = false;

  recompensas.continuar.oferecida = false;
  recompensas.continuar.usada = false;

  recompensas.emAndamento = null;
  recompensas.pontosNaBatida = 0;

  if (typeof atualizarInterfaceDeRecompensas === "function") atualizarInterfaceDeRecompensas();
}

// Pode pedir esta recompensa agora? Devolve { ok, motivo } (motivo só quando não pode)
function verificarRecompensa(tipo, { ignorarAndamento = false } = {}) {
  if (tipo !== "turbo" && tipo !== "continuar") return { ok: false, motivo: "tipo_invalido" };
  if (!ignorarAndamento && recompensas.emAndamento) return { ok: false, motivo: "em_andamento" };

  if (tipo === "turbo") {
    if (recompensas.turbo.reservada) return { ok: false, motivo: "ja_reservada" };
    if (partidaAtiva()) return { ok: false, motivo: "fora_de_hora" };      // só ANTES da corrida
    return { ok: true };
  }

  if (recompensas.continuar.usada) return { ok: false, motivo: "ja_usada" };
  if (!recompensas.continuar.oferecida || !gameState.isGameOver) return { ok: false, motivo: "fora_de_hora" };

  return { ok: true };
}
//@@ARQUIVO js/recompensas/concessao.js
/* js/recompensas/concessao.js
   O QUE cada recompensa faz. Só é chamado por solicitar.js, depois da confirmação do anúncio.
   Reaproveita mecanismos que já existem (conta do nitro, invulnerabilidade do escudo): não cria
   física, velocidade nem pontuação novas.
*/

function concederRecompensa(tipo) {
  if (tipo === "turbo") {
    recompensas.turbo.reservada = true;        // vale na próxima corrida (veja reiniciarRecompensasDaPartida)
  } else if (tipo === "continuar") {
    recompensas.continuar.usada = true;
    continuarPartidaComProtecao();
  }
}

// ---------------------------------------------------------------------------
// TURBO +30: chamado a cada quadro, logo depois da conta do turbo (game/loop.js)
// Credita UMA vez por corrida, quando os 30 cabem inteiros no teto de 100.
// ---------------------------------------------------------------------------
function aplicarReservaDeTurbo() {
  const r = recompensas.turbo;

  if (!r.ativa || r.creditada) return;
  if (gameState.turboEnergy > RECOMPENSAS.turbo.creditarAbaixoDe) return;

  r.creditada = true;
  gameState.turboEnergy = Math.min(100, gameState.turboEnergy + RECOMPENSAS.turbo.energia);

  // Mesmo aviso flutuante e som do nitro, com o valor desta recompensa
  if (typeof emitirFeedbackDeColeta === "function" && typeof TIPOS_DE_POWERUP !== "undefined") {
    emitirFeedbackDeColeta({ ...TIPOS_DE_POWERUP.nitro, energia: RECOMPENSAS.turbo.energia });
  }

  if (typeof tocarSomDePowerUp === "function") tocarSomDePowerUp("nitro");
}

// ---------------------------------------------------------------------------
// CONTINUAR: tira o Game Over e dá proteção temporária
// ---------------------------------------------------------------------------

// A batida já gravou a pontuação nos recordes; ao continuar essa linha sai, para a mesma corrida não
// aparecer duas vezes (a pontuação final será gravada no próximo Game Over).
function registrarBatidaParaContinuacao(pontuacao) {
  recompensas.pontosNaBatida = Math.floor(pontuacao);
}

function desfazerRecordeDaBatida() {
  const pontos = recompensas.pontosNaBatida;
  if (!(pontos > 0) || typeof lerRecordes !== "function") return;

  try {
    const lista = lerRecordes();
    let alvo = -1;

    lista.forEach((r, i) => {
      if (r.pontos === pontos && (alvo < 0 || String(r.data) > String(lista[alvo].data))) alvo = i;
    });

    if (alvo < 0) return;

    lista.splice(alvo, 1);
    localStorage.setItem(CHAVE_RECORDES, JSON.stringify(lista));

    if (lista.length) localStorage.setItem(CHAVE_RECORDE_MAXIMO, String(Math.max(...lista.map((r) => r.pontos))));
    else localStorage.removeItem(CHAVE_RECORDE_MAXIMO);
  } catch (erro) {
    console.warn("Não foi possível ajustar o recorde ao continuar.", erro);
  }
}

function continuarPartidaComProtecao() {
  desfazerRecordeDaBatida();

  recompensas.continuar.oferecida = false;

  gameState.isGameOver = false;
  gameState.isPaused = false;
  gameState.isTurboActive = false;
  gameState.crashFrames = 0;
  gameState.flash = 0;
  gameState.tremor = 0;
  gameState.gameSpeed = gameState.baseSpeed;

  // Proteção temporária: a mesma janela em que o escudo, ao quebrar, ignora batidas
  powerUps.invulneravel = Math.max(powerUps.invulneravel, RECOMPENSAS.continuar.protecao);

  input.left = false;
  input.right = false;
  if (typeof cancelarDirecaoPorToque === "function") cancelarDirecaoPorToque();

  gameOverScreen?.classList.add("hidden");
  if (typeof odometroUltimoTimestamp !== "undefined") odometroUltimoTimestamp = null;

  iniciarLoop();
}
//@@ARQUIVO js/recompensas/anuncios.js
/* js/recompensas/anuncios.js
   PROVEDOR DE ANÚNCIOS: a única parte do sistema que sabe de onde o anúncio vem. Hoje existe só o
   provedor SIMULADO; para anúncios reais (AdMob, 3.9+) basta escrever outro provedor com o mesmo
   contrato e registrá-lo com registrarProvedorDeAnuncios() — o resto do jogo não muda.

   CONTRATO de um provedor:
     nome                       texto, só para diagnóstico
     disponivel(tipo)           true se há um anúncio pronto para esse tipo ("turbo" | "continuar")
     exibir(tipo)  → Promise    resolve { concluido: true } SOMENTE quando o jogador cumpriu o anúncio
                                (no AdMob: "user earned reward"); qualquer outra coisa — fechou antes,
                                falhou, sem preenchimento — resolve { concluido: false, motivo }.
                                Se a promessa for rejeitada, conta como não concluído.
   Quem exibe um anúncio nunca concede nada: a concessão é de js/recompensas/solicitar.js.
*/

let provedorDeAnuncios = null;

function provedorValido(p) {
  return !!p && typeof p.disponivel === "function" && typeof p.exibir === "function";
}

function registrarProvedorDeAnuncios(provedor) {
  if (!provedorValido(provedor)) return false;

  provedorDeAnuncios = provedor;
  if (typeof atualizarInterfaceDeRecompensas === "function") atualizarInterfaceDeRecompensas();

  return true;
}

// Sem provedor registrado, não há anúncio: ninguém ganha nada e o jogo segue normalmente
const PROVEDOR_NENHUM = {
  nome: "nenhum",
  disponivel: () => false,
  exibir: () => Promise.resolve({ concluido: false, motivo: "indisponivel" }),
};

function obterProvedorDeAnuncios() {
  return provedorValido(provedorDeAnuncios) ? provedorDeAnuncios : PROVEDOR_NENHUM;
}

// ---------------------------------------------------------------------------
// Provedor SIMULADO: abre uma tela "Anúncio simulado" com contagem regressiva e botão de fechar.
//   modo: "concluir" (padrão) | "cancelar" | "indisponivel" | "erro"   (trocável a qualquer hora)
//   O botão FECHAR ANÚNCIO antes do fim = não concluído (nenhuma recompensa).
// ---------------------------------------------------------------------------
function criarProvedorSimulado(opcoes = {}) {
  const agendar = opcoes.agendar || ((fn, ms) => setTimeout(fn, ms));
  const cancelarAgenda = opcoes.cancelarAgenda || ((id) => clearTimeout(id));

  const provedor = {
    nome: "simulado",
    modo: opcoes.modo || "concluir",
    duracaoMs: opcoes.duracaoMs != null ? opcoes.duracaoMs : RECOMPENSAS.simulado.duracaoMs,
    exibindo: false,

    disponivel() {
      return this.modo !== "indisponivel";
    },

    exibir(tipo) {
      if (this.modo === "indisponivel") return Promise.resolve({ concluido: false, motivo: "indisponivel" });
      if (this.modo === "erro") return Promise.reject(new Error("simulated ad failure"));
      if (this.exibindo) return Promise.resolve({ concluido: false, motivo: "em_andamento" });

      this.exibindo = true;

      return new Promise((resolver) => {
        let restante = Math.max(0, this.duracaoMs);
        let relogio = null;

        const terminar = (concluido, motivo) => {
          if (relogio !== null) cancelarAgenda(relogio);
          relogio = null;
          this.exibindo = false;
          if (typeof fecharAnuncioSimulado === "function") fecharAnuncioSimulado();
          resolver(concluido ? { concluido: true } : { concluido: false, motivo });
        };

        this.cancelarAtual = () => terminar(false, "cancelado");

        if (typeof abrirAnuncioSimulado === "function") abrirAnuncioSimulado(tipo, restante, this.cancelarAtual);

        if (this.modo === "cancelar") {
          relogio = agendar(() => terminar(false, "cancelado"), Math.min(restante, 500));
          return;
        }

        const passo = () => {
          const fatia = Math.min(1000, restante);
          relogio = agendar(() => {
            restante -= fatia;
            if (typeof atualizarContagemDoAnuncio === "function") atualizarContagemDoAnuncio(restante);
            if (restante <= 0) terminar(true);
            else passo();
          }, fatia);
        };

        passo();
      });
    },
  };

  return provedor;
}

// Registrado ao carregar: nesta versão é o único provedor
registrarProvedorDeAnuncios(criarProvedorSimulado());
//@@ARQUIVO js/recompensas/solicitar.js
/* js/recompensas/solicitar.js
   O FLUXO de uma recompensa: verifica → pergunta ao provedor se há anúncio → exibe → e SÓ SE o
   provedor confirmar a conclusão (concluido === true) confere de novo e concede.

   Resultado: Promise de { concedida, motivo, tipo }. Motivos de não concessão:
     tipo_invalido, em_andamento, ja_reservada, ja_usada, fora_de_hora   (regras do jogo)
     indisponivel, cancelado, erro                                       (anúncio)
     expirada                                                            (a corrida mudou durante o anúncio)
   Nenhum desses motivos atrapalha o jogo: quem chama apenas segue jogando.
*/

function resultadoDeRecompensa(tipo, concedida, motivo) {
  return concedida ? { tipo, concedida: true } : { tipo, concedida: false, motivo };
}

async function solicitarRecompensa(tipo) {
  const pode = verificarRecompensa(tipo);
  if (!pode.ok) return resultadoDeRecompensa(tipo, false, pode.motivo);

  const provedor = obterProvedorDeAnuncios();
  let disponivel = false;

  try {
    disponivel = provedor.disponivel(tipo) === true;
  } catch (erro) {
    disponivel = false;
  }

  if (!disponivel) return resultadoDeRecompensa(tipo, false, "indisponivel");

  // Daqui até o fim do anúncio nenhum outro pedido passa (impede duplicar e conceder em dobro)
  const partidaDoPedido = recompensas.partida;
  recompensas.emAndamento = tipo;
  if (typeof atualizarInterfaceDeRecompensas === "function") atualizarInterfaceDeRecompensas();

  let confirmacao;

  try {
    confirmacao = await provedor.exibir(tipo);
  } catch (erro) {
    confirmacao = { concluido: false, motivo: "erro" };
  }

  recompensas.emAndamento = null;

  // Só o booleano true conta: "true" em texto, 1, objeto vazio ou undefined NÃO concedem
  if (!confirmacao || confirmacao.concluido !== true) {
    if (typeof atualizarInterfaceDeRecompensas === "function") atualizarInterfaceDeRecompensas();
    return resultadoDeRecompensa(tipo, false, (confirmacao && confirmacao.motivo) || "cancelado");
  }

  // O estado pode ter mudado enquanto o anúncio rodava: confere outra vez antes de conceder
  const aindaPode = verificarRecompensa(tipo);
  if (recompensas.partida !== partidaDoPedido || !aindaPode.ok) {
    if (typeof atualizarInterfaceDeRecompensas === "function") atualizarInterfaceDeRecompensas();
    return resultadoDeRecompensa(tipo, false, recompensas.partida !== partidaDoPedido ? "expirada" : aindaPode.motivo);
  }

  concederRecompensa(tipo);
  if (typeof atualizarInterfaceDeRecompensas === "function") atualizarInterfaceDeRecompensas();

  return resultadoDeRecompensa(tipo, true);
}
//@@ARQUIVO js/recompensas/interface.js
/* js/recompensas/interface.js
   Os botões de recompensa (tela inicial e Game Over), as mensagens e a tela do anúncio simulado.
   Só mostra e liga; as regras ficam em estado.js / solicitar.js e o efeito em concessao.js.
   Textos pelo sistema de idiomas (chaves recompensas.*), como o resto do jogo.
*/

const MENSAGENS_DE_RECOMPENSA = {
  cancelado: "recompensas.aviso.cancelado",
  erro: "recompensas.aviso.cancelado",
  expirada: "recompensas.aviso.cancelado",
  indisponivel: "recompensas.aviso.indisponivel",
};

function elementoDaRecompensa(id) {
  return document.getElementById(id);
}

// A chave fica no elemento: se o idioma mudar, o texto acompanha
function definirTextoComChave(elemento, chave) {
  if (!elemento) return;

  if (!chave) {
    elemento.removeAttribute("data-i18n");
    elemento.textContent = "";
    elemento.classList.add("hidden");
    return;
  }

  elemento.setAttribute("data-i18n", chave);
  elemento.textContent = traduzir(chave);
  elemento.classList.remove("hidden");
}

const avisosDeRecompensa = { turbo: null, continuar: null };

function atualizarInterfaceDeRecompensas() {
  const provedor = obterProvedorDeAnuncios();
  const ocupado = !!recompensas.emAndamento;

  const disponivel = (tipo) => {
    try { return provedor.disponivel(tipo) === true; } catch (erro) { return false; }
  };

  // ----- TURBO (tela inicial) -----
  const botaoTurbo = elementoDaRecompensa("rewardTurboBtn");
  const podeTurbo = verificarRecompensa("turbo", { ignorarAndamento: true });

  if (botaoTurbo) {
    botaoTurbo.classList.toggle("hidden", !(podeTurbo.ok && disponivel("turbo")));
    botaoTurbo.disabled = ocupado;
  }

  definirTextoComChave(
    elementoDaRecompensa("rewardTurboMsg"),
    recompensas.turbo.reservada ? "recompensas.turbo.garantido" : avisosDeRecompensa.turbo
  );

  // ----- CONTINUAR (Game Over) -----
  const botaoContinuar = elementoDaRecompensa("rewardContinueBtn");
  const podeContinuar = verificarRecompensa("continuar", { ignorarAndamento: true });

  if (botaoContinuar) {
    botaoContinuar.classList.toggle("hidden", !(podeContinuar.ok && disponivel("continuar")));
    botaoContinuar.disabled = ocupado;
  }

  definirTextoComChave(
    elementoDaRecompensa("rewardContinueMsg"),
    podeContinuar.ok ? avisosDeRecompensa.continuar : null
  );
}

async function aoPedirRecompensa(tipo) {
  avisosDeRecompensa[tipo] = null;

  const resultado = await solicitarRecompensa(tipo);

  // Sem recompensa: avisa com calma e o jogo segue normalmente (o botão continua lá para tentar de novo)
  avisosDeRecompensa[tipo] = resultado.concedida ? null : (MENSAGENS_DE_RECOMPENSA[resultado.motivo] || null);
  atualizarInterfaceDeRecompensas();

  return resultado;
}

// ---------------------------------------------------------------------------
// Tela do anúncio simulado
// ---------------------------------------------------------------------------
function abrirAnuncioSimulado(tipo, duracaoMs, aoFechar) {
  const tela = elementoDaRecompensa("adScreen");
  const fechar = elementoDaRecompensa("adCloseBtn");

  if (fechar) fechar.onclick = () => aoFechar();

  atualizarContagemDoAnuncio(duracaoMs);
  tela?.classList.remove("hidden");
  fechar?.focus?.();
}

function atualizarContagemDoAnuncio(restanteMs) {
  const texto = elementoDaRecompensa("adCountdown");
  if (!texto) return;

  texto.textContent = traduzir("recompensas.anuncio.contagem", { s: Math.max(0, Math.ceil(restanteMs / 1000)) });
}

function fecharAnuncioSimulado() {
  elementoDaRecompensa("adScreen")?.classList.add("hidden");
}

// ---------------------------------------------------------------------------
// Ligações (um único ouvinte, como em ecras/eventos.js)
// ---------------------------------------------------------------------------
document.addEventListener("click", (evento) => {
  const botao = evento.target.closest && evento.target.closest("button");
  if (!botao) return;

  if (botao.id === "rewardTurboBtn") aoPedirRecompensa("turbo");
  else if (botao.id === "rewardContinueBtn") aoPedirRecompensa("continuar");
});

// Chamados pelo jogo (game/loop.js e ecras/ui.js)
function oferecerContinuacao() {
  recompensas.continuar.oferecida = true;
  avisosDeRecompensa.continuar = null;
  atualizarInterfaceDeRecompensas();
}

function encerrarOfertaDeContinuacao() {
  recompensas.continuar.oferecida = false;
  atualizarInterfaceDeRecompensas();
}

atualizarInterfaceDeRecompensas();
