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
//@@ARQUIVO js/audio/gerenciador.js
// js/audio/gerenciador.js - Gerenciador de Efeitos Sonoros (arquivos de áudio)

// Volumes (0 a 1). Valores de 3.9.0: batida e freada mais suaves; a sirene nasce baixinha e sobe com a
// aproximação da viatura (veja volumeDaSirenePorDistancia).
const AJUSTE_DE_SOM = {
    batida: { volume: 0.4 },                                   // era 0.7
    // A freada só toca numa batida de verdade (nunca em poça de óleo nem em cone), curta e com fade
    freada: { volume: 0.18, duracaoMs: 900, fadeMs: 450 },     // era 0.5, o arquivo inteiro (2,4 s)
    sirene: {
        volumeMinimo: 0.03,        // viatura lá longe: quase inaudível
        volumeMaximo: 0.4,         // viatura emparelhando: o volume de antes
        curva: 2,                  // 2 = sobe devagar de longe e mais rápido de perto
        subida: 0.1,               // suavização por quadro (sem saltos de volume)
        descida: 0.16,             // ao passar pela viatura, o som some em ~0,3 s
    },
};

const gerenciadorAudio = {
    sons: {
        freada: new Audio('audio/freadaCarro.mp3'),
        policia: new Audio('audio/policia.mp3'),
        batida: new Audio('audio/batidaCarro.mp3')
    },

    mudo: false,
    sonsPausados: new Set(),
    temporizadores: new Map(),      // fades em andamento (nome do som → id)

    obterPreferenciaSom() {
        try {
            const opcoes = JSON.parse(
                localStorage.getItem('retroTurboOptions') || '{}'
            );
            return opcoes.sound !== false;
        } catch (erro) {
            return true;
        }
    },

    inicializar() {
        this.sons.freada.volume = AJUSTE_DE_SOM.freada.volume;
        this.sons.policia.volume = AJUSTE_DE_SOM.sirene.volumeMinimo;
        this.sons.batida.volume = AJUSTE_DE_SOM.batida.volume;

        this.mudo = !this.obterPreferenciaSom();
    },

    ativarMudo(ativar) {
        this.mudo = ativar;

        if (ativar) {
            if (typeof pararMotor === 'function') pararMotor({ reiniciar: true });
            this.cancelarFades();
            Object.values(this.sons).forEach(som => {
                som.pause();
                som.currentTime = 0;
            });

            this.sonsPausados.clear();
        }
    },

    tocar(nomeSom, loop = false) {
        if (this.mudo || !this.obterPreferenciaSom()) return;

        const som = this.sons[nomeSom];

        if (!som) return;

        som.loop = loop;
        som.currentTime = 0;

        som.play().catch(erro => {
            console.log('Áudio aguardando interação do usuário:', erro);
        });
    },

    // Toca um som por pouco tempo e o apaga com fade (a freada da batida: o arquivo tem 2,4 s)
    tocarCurto(nomeSom, { volume, duracaoMs, fadeMs }) {
        if (this.mudo || !this.obterPreferenciaSom()) return;

        const som = this.sons[nomeSom];
        if (!som) return;

        this.cancelarFade(nomeSom);
        som.volume = volume;
        this.tocar(nomeSom);

        const passo = 50;
        const inicioDoFade = Math.max(0, duracaoMs - fadeMs);
        let decorrido = 0;

        const id = setInterval(() => {
            decorrido += passo;

            if (decorrido >= duracaoMs) {
                this.cancelarFade(nomeSom);
                som.pause();
                som.currentTime = 0;
                som.volume = volume;
            } else if (decorrido > inicioDoFade) {
                som.volume = Math.max(0, volume * (1 - (decorrido - inicioDoFade) / fadeMs));
            }
        }, passo);

        this.temporizadores.set(nomeSom, id);
    },

    cancelarFade(nomeSom) {
        if (this.temporizadores.has(nomeSom)) {
            clearInterval(this.temporizadores.get(nomeSom));
            this.temporizadores.delete(nomeSom);
        }
    },

    cancelarFades() {
        [...this.temporizadores.keys()].forEach(n => this.cancelarFade(n));
    },

    parar(nomeSom) {
        const som = this.sons[nomeSom];
        this.cancelarFade(nomeSom);

        if (som) {
            som.pause();
            som.currentTime = 0;
            this.sonsPausados.delete(som);
        }
    },

    estaTocando(nomeSom) {
        const som = this.sons[nomeSom];
        return !!som && !som.paused && !som.ended;
    },

    pararTudo() {
        if (typeof pararMotor === 'function') pararMotor({ reiniciar: true });
        this.cancelarFades();

        Object.values(this.sons).forEach(som => {
            som.pause();
            som.currentTime = 0;
        });

        this.sonsPausados.clear();
    },

    pausarTudo() {
        if (typeof pausarMotor === 'function') pausarMotor();
        this.sonsPausados.clear();

        Object.values(this.sons).forEach(som => {
            if (!som.paused && !som.ended) {
                this.sonsPausados.add(som);
                som.pause();
            }
        });
    },

    retomarTudo() {
        if (this.mudo || !this.obterPreferenciaSom()) {
            this.sonsPausados.clear();
            return;
        }

        this.sonsPausados.forEach(som => {
            som.play().catch(erro => {
                console.log('Não foi possível retomar o áudio:', erro);
            });
        });

        this.sonsPausados.clear();
    }
};

// O carregador roda este arquivo depois do HTML pronto (o DOMContentLoaded já passou): nesse caso inicializa na hora
if (document.readyState === 'interactive' || document.readyState === 'complete') {
    gerenciadorAudio.inicializar();
} else {
    document.addEventListener('DOMContentLoaded', () => {
        gerenciadorAudio.inicializar();
    });
}

// Sirene da viatura: só inicia se ainda não estiver tocando, SEMPRE começando baixinha
function playPoliceSiren() {
    if (gerenciadorAudio.estaTocando('policia')) return;
    if (gerenciadorAudio.sonsPausados.size > 0) return;

    gerenciadorAudio.sons.policia.volume = AJUSTE_DE_SOM.sirene.volumeMinimo;
    gerenciadorAudio.tocar('policia', true);
}

function stopPoliceSiren() {
    gerenciadorAudio.parar('policia');
    gerenciadorAudio.sons.policia.volume = AJUSTE_DE_SOM.sirene.volumeMinimo;
}

// Volume da sirene conforme a distância da viatura: z = Z_FAR (acabou de surgir) → mínimo;
// z = PLAYER_Z (emparelhando com o jogador) → máximo. Função pura, sem efeito colateral.
function volumeDaSirenePorDistancia(z) {
    const a = AJUSTE_DE_SOM.sirene;
    const proximidade = Math.max(0, Math.min(1, (Z_FAR - z) / (Z_FAR - PLAYER_Z)));

    return a.volumeMinimo + (a.volumeMaximo - a.volumeMinimo) * Math.pow(proximidade, a.curva);
}

// Chamado a cada quadro: zMaisProxima = z da viatura mais próxima à frente (ou null se não há).
// O volume acompanha a distância com suavização; sem viatura, o som se apaga e para.
function atualizarVolumeDaSirene(zMaisProxima, dt = 1) {
    const som = gerenciadorAudio.sons.policia;
    const a = AJUSTE_DE_SOM.sirene;

    if (zMaisProxima === null) {
        if (!gerenciadorAudio.estaTocando('policia')) return;

        som.volume = Math.max(0, som.volume - som.volume * Math.min(1, a.descida * dt) - 0.002);
        if (som.volume <= 0.01) stopPoliceSiren();
        return;
    }

    const alvo = volumeDaSirenePorDistancia(zMaisProxima);
    const novo = som.volume + (alvo - som.volume) * Math.min(1, a.subida * dt);

    som.volume = Math.max(0, Math.min(1, novo));
}
//@@ARQUIVO js/audio/amostras.js
/* js/audio/amostras.js
   Efeitos sonoros GRAVADOS (arquivos em audio/sons/, licença CC0 — veja audio/sons/LICENCA-SONS.txt).

   Cada jogo chama tocarAmostra("id"); se o arquivo ainda não carregou (ou o navegador
   não consegue tocá-lo), devolve false e o jogo usa o som sintetizado de antes
   (audio/sintetizador.js). Assim nada fica mudo e nada quebra.

   Respeita a opção de som do jogo. Só carrega arquivos locais (funciona sem internet no Android).
*/

const PASTA_DE_AMOSTRAS = "audio/sons/";
const COPIAS_POR_AMOSTRA = 3;      // sons que se repetem (impacto, clique) podem tocar sobrepostos

// id do jogo -> nome do arquivo (sem .mp3)
const AMOSTRAS = {
  // Corrida
  comboDegrau1: "tone-step-1", comboDegrau2: "tone-step-2", comboDegrau3: "tone-step-3",
  comboDegrau4: "tone-step-4", comboDegrau5: "tone-step-5",
  comboPerdido: "notification-failure-fall",
  quaseColisaoVento: "whoosh-fast-medium", quaseColisaoDing: "tone-ding-high",
  powerNitro: "digital-power-up", powerEscudo: "shimmer-short-bright",
  powerLentidao: "digital-power-down", powerDobro: "money-coin-drop",
  escudoQuebrou: "foley-glass-touch",
  carroNovo: "notification-success-fanfare", missaoCumprida: "notification-success-ding-ding",

  // Tiro
  tiroTroca: "mechanical-latch-light", tiroGolpe: "impact-medium-hard", tiroDano: "impact-heavy-hard",
  tiroAcerto: "impact-light-hard", tiroItem: "notification-success-sparkle",
  tiroRecargaA: "mechanical-ratchet-light", tiroRecargaB: "mechanical-latch-heavy",
  tiroVazio: "click-latch-firm", tiroOnda: "boom-hit-soft",
  tiroFimA: "notification-failure-fall", tiroFimB: "bass-sub-drop-short",
  tiroArremesso: "swish-hard", tiroBomba: "click-snap-firm", tiroBip: "digital-blip-clear",
  tiroExplosao: "boom-hit-strong", tiroFacaNoAlvo: "impact-light-firm", tiroFacaNaParede: "click-snap-firm",

  // Defesa
  defImpacto: "impact-light-firm", defExplosao: "boom-hit-soft", defExplosaoGrande: "boom-hit-strong",
  defVazamento: "notification-failure-thud", defOnda: "boom-hit-soft", defChefe: "bass-rumble-short",
  defOndaVencida: "notification-success-chime", defConstruir: "mechanical-latch-heavy",
  defMelhorar: "notification-success-flourish", defVender: "money-coin-stack",
  defSemSucata: "notification-error-soft", defEscolher: "click-tap-firm",
  defLigar: "click-toggle-on-firm", defDesligar: "click-toggle-off-firm", defVelocidade: "click-rocker-firm",
  defComecar: "notification-success-clear", defFim: "notification-failure-fall", defGelo: "shimmer-short-sparkle",

  // Labirinto
  labChave: "notification-success-pluck", labPilha: "pop-large-in", labLanterna: "click-toggle-firm",
  labPortaTrancada: "mechanical-lock-heavy", labBatida: "impact-deep-soft", labSusto: "cinematic-slam-big",
  labPulo: "whoosh-fast-medium", labPouso: "impact-deep-soft",
  labLancar: "swish-hard", labIsca: "foley-glass-touch",
  labEsconder: "mechanical-latch-heavy", labSair: "mechanical-latch-light",
  labVitoria: "notification-success-fanfare", labGoteira: "props-drip",
};

// arquivo -> subpasta (avisos, impactos ou mecanismos)
const PASTA_DO_ARQUIVO = {
  "bass-rumble-short": "impactos",
  "bass-sub-drop-short": "impactos",
  "boom-hit-soft": "impactos",
  "boom-hit-strong": "impactos",
  "cinematic-slam-big": "impactos",
  "click-latch-firm": "mecanismos",
  "click-rocker-firm": "mecanismos",
  "click-snap-firm": "mecanismos",
  "click-tap-firm": "mecanismos",
  "click-toggle-firm": "mecanismos",
  "click-toggle-off-firm": "mecanismos",
  "click-toggle-on-firm": "mecanismos",
  "digital-blip-clear": "mecanismos",
  "digital-power-down": "mecanismos",
  "digital-power-up": "mecanismos",
  "foley-glass-touch": "impactos",
  "impact-deep-soft": "impactos",
  "impact-heavy-hard": "impactos",
  "impact-light-firm": "impactos",
  "impact-light-hard": "impactos",
  "impact-medium-hard": "impactos",
  "mechanical-latch-heavy": "mecanismos",
  "mechanical-latch-light": "mecanismos",
  "mechanical-lock-heavy": "mecanismos",
  "mechanical-ratchet-light": "mecanismos",
  "money-coin-drop": "avisos",
  "money-coin-stack": "avisos",
  "notification-error-soft": "avisos",
  "notification-failure-fall": "avisos",
  "notification-failure-thud": "avisos",
  "notification-success-chime": "avisos",
  "notification-success-clear": "avisos",
  "notification-success-ding-ding": "avisos",
  "notification-success-fanfare": "avisos",
  "notification-success-flourish": "avisos",
  "notification-success-pluck": "avisos",
  "notification-success-sparkle": "avisos",
  "pop-large-in": "mecanismos",
  "props-drip": "impactos",
  "shimmer-short-bright": "avisos",
  "shimmer-short-sparkle": "avisos",
  "swish-hard": "impactos",
  "tone-ding-high": "avisos",
  "tone-step-1": "avisos",
  "tone-step-2": "avisos",
  "tone-step-3": "avisos",
  "tone-step-4": "avisos",
  "tone-step-5": "avisos",
  "whoosh-fast-medium": "impactos",
};

const amostrasCarregadas = {};     // id -> { copias: [Audio], falhou: bool }

function carregarAmostra(id) {
  if (amostrasCarregadas[id]) return amostrasCarregadas[id];

  const registro = { copias: [], falhou: false };
  amostrasCarregadas[id] = registro;

  if (typeof Audio !== "function" || !AMOSTRAS[id]) {
    registro.falhou = true;
    return registro;
  }

  for (let i = 0; i < COPIAS_POR_AMOSTRA; i += 1) {
    try {
      const a = new Audio(`${PASTA_DE_AMOSTRAS}${PASTA_DO_ARQUIVO[AMOSTRAS[id]]}/${AMOSTRAS[id]}.mp3`);

      a.preload = "auto";
      a.preservesPitch = false;
      a.mozPreservesPitch = false;
      a.webkitPreservesPitch = false;
      if (typeof a.addEventListener === "function") a.addEventListener("error", () => { registro.falhou = true; });
      if (typeof a.load === "function") a.load();
      registro.copias.push(a);
    } catch (erro) {
      registro.falhou = true;
    }
  }

  return registro;
}

// Começa a baixar todos os arquivos (pequenos: ~350 KB no total); chamado no primeiro gesto do jogador
let carregamentoDasAmostrasIniciado = false;

function prepararAmostras() {
  if (carregamentoDasAmostrasIniciado) return;
  carregamentoDasAmostrasIniciado = true;

  try {
    Object.keys(AMOSTRAS).forEach(carregarAmostra);
  } catch (erro) {
    // sem áudio: os sons sintetizados continuam valendo
  }
}

// Toca uma amostra. Devolve true se tocou (ou foi agendada); false se o jogo deve usar o som sintetizado.
//   volume 0..1 · taxa = velocidade/tom (1 = normal) · atraso em segundos
function tocarAmostra(id, { volume = 1, taxa = 1, atraso = 0 } = {}) {
  if (typeof somLigado === "function" && !somLigado()) return true;      // som desligado: nada a tocar

  const registro = carregarAmostra(id);
  if (registro.falhou) return false;

  const pronta = registro.copias.find((a) => a.readyState >= 3);
  if (!pronta) return false;                                              // ainda carregando: usa o sintetizado

  const tocar = () => {
    try {
      const a = registro.copias.find((c) => c.paused || c.ended) || registro.copias[0];

      a.currentTime = 0;
      a.volume = Math.max(0, Math.min(1, volume));
      a.playbackRate = Math.max(0.25, Math.min(4, taxa));

      const p = a.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (erro) {
      // o som é um extra
    }
  };

  if (atraso > 0) setTimeout(tocar, atraso * 1000);
  else tocar();

  return true;
}
//@@ARQUIVO js/audio/sintetizador.js
/* js/audio/sintetizador.js
   Sons SINTETIZADOS com Web Audio: não precisam de arquivo e servem aos
   avisos curtos do jogo (quase-colisão, combo). Os efeitos em arquivo
   (batida, freada, sirene) continuam em audio/gerenciador.js.

   Respeita a opção de som do jogo.
*/

let contextoDeAudio = null;

function somLigado() {
  if (typeof gerenciadorAudio === "undefined") return true;

  return !gerenciadorAudio.mudo && gerenciadorAudio.obterPreferenciaSom();
}

// Cria (uma vez) e devolve o contexto de áudio; null se não houver suporte
function obterContextoDeAudio() {
  const Contexto = window.AudioContext || window.webkitAudioContext;
  if (!Contexto) return null;

  contextoDeAudio = contextoDeAudio || new Contexto();

  if (contextoDeAudio.state === "suspended") contextoDeAudio.resume();

  return contextoDeAudio;
}

// Chamado dentro de um clique/toque (ex.: JOGAR): navegadores de celular só
// deixam o áudio sintetizado tocar depois de um gesto. Respeita a opção de som.
function liberarAudioSintetizado() {
  if (!somLigado()) return;

  try {
    obterContextoDeAudio();
    if (typeof prepararAmostras === "function") prepararAmostras();
  } catch (erro) {
    // Áudio indisponível: o jogo segue normalmente
  }
}

// Nota simples. atraso e duracao em segundos; freqFinal faz a nota deslizar.
function tocarNota({ freq, atraso = 0, duracao = 0.3, tipo = "triangle", volume = 0.14, freqFinal = null }) {
  if (!somLigado()) return;

  try {
    const ac = obterContextoDeAudio();
    if (!ac) return;

    const inicio = ac.currentTime + atraso;

    const osc = ac.createOscillator();
    osc.type = tipo;
    osc.frequency.setValueAtTime(freq, inicio);
    if (freqFinal) osc.frequency.exponentialRampToValueAtTime(freqFinal, inicio + duracao);

    const ganho = ac.createGain();
    ganho.gain.setValueAtTime(0.0001, inicio);
    ganho.gain.exponentialRampToValueAtTime(volume, inicio + 0.03);
    ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);

    osc.connect(ganho).connect(ac.destination);
    osc.start(inicio);
    osc.stop(inicio + duracao + 0.02);
  } catch (erro) {
    // Áudio indisponível: o jogo segue normalmente
  }
}

// Ruído filtrado varrendo de uma frequência a outra (vento, "whoosh")
function tocarRuidoVarrido({ de, ate, duracao = 0.28, volume = 0.16, q = 1.4 }) {
  if (!somLigado()) return;

  try {
    const ac = obterContextoDeAudio();
    if (!ac) return;

    const agora = ac.currentTime;
    const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * duracao), ac.sampleRate);
    const dados = buffer.getChannelData(0);

    for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;

    const ruido = ac.createBufferSource();
    ruido.buffer = buffer;

    const filtro = ac.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.Q.value = q;
    filtro.frequency.setValueAtTime(de, agora);
    filtro.frequency.exponentialRampToValueAtTime(ate, agora + duracao);

    const ganho = ac.createGain();
    ganho.gain.setValueAtTime(0.0001, agora);
    ganho.gain.exponentialRampToValueAtTime(volume, agora + duracao * 0.22);
    ganho.gain.exponentialRampToValueAtTime(0.0001, agora + duracao);

    ruido.connect(filtro).connect(ganho).connect(ac.destination);
    ruido.start(agora);
  } catch (erro) {
    // Áudio indisponível: o jogo segue normalmente
  }
}

/* ===== Efeitos mais naturais (4.25.0) =====
   Os efeitos dos jogos de tiro e de defesa não usam mais "bipes" de onda quadrada: são camadas de ruído filtrado
   (a pólvora, o impacto), batidas graves em onda senoidal (o "peso"), vozes com formantes e sinos suaves,
   tudo passando por um pouco de eco de sala e um compressor para não estourar. */

function sonSaida(ac) {
  if (ac.__saidaSom) return ac.__saidaSom;

  const compressor = ac.createDynamicsCompressor();

  compressor.threshold.value = -16;
  compressor.knee.value = 18;
  compressor.ratio.value = 6;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.22;
  compressor.connect(ac.destination);

  const mestre = ac.createGain();

  mestre.gain.value = 1.7;
  mestre.connect(compressor);

  // Eco de sala: resposta de impulso de ruído que vai sumindo
  const eco = ac.createConvolver();
  const amostras = Math.floor(ac.sampleRate * 1.3);
  const resposta = ac.createBuffer(2, amostras, ac.sampleRate);

  for (let canal = 0; canal < 2; canal++) {
    const dados = resposta.getChannelData(canal);

    for (let i = 0; i < amostras; i++) dados[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / amostras, 2.8);
  }

  eco.buffer = resposta;

  const retorno = ac.createGain();

  retorno.gain.value = 0.6;
  eco.connect(retorno);
  retorno.connect(mestre);

  ac.__saidaSom = { mestre, eco };

  return ac.__saidaSom;
}

function sonLigar(ac, no, eco) {
  const saida = sonSaida(ac);

  no.connect(saida.mestre);

  if (eco > 0) {
    const envio = ac.createGain();

    envio.gain.value = eco;
    no.connect(envio);
    envio.connect(saida.eco);
  }
}

function sonBufferDeRuido(ac) {
  if (ac.__ruidoBranco) return ac.__ruidoBranco;

  const amostras = Math.floor(ac.sampleRate * 2);
  const buffer = ac.createBuffer(1, amostras, ac.sampleRate);
  const dados = buffer.getChannelData(0);

  for (let i = 0; i < amostras; i++) dados[i] = Math.random() * 2 - 1;

  ac.__ruidoBranco = buffer;

  return buffer;
}

// Rajada de ruído filtrada com envelope (estalo, corpo do tiro, explosão, passo, clique...)
function sonRuido({ atraso = 0, dur = 0.2, volume = 0.3, tipo = "lowpass", freq = 2000, freqFim = null, q = 0.8, ataque = 0.002, eco = 0 }) {
  if (!somLigado()) return;

  try {
    const ac = obterContextoDeAudio();

    if (!ac) return;

    const t0 = ac.currentTime + atraso;
    const fonte = ac.createBufferSource();
    const filtro = ac.createBiquadFilter();
    const ganho = ac.createGain();

    fonte.buffer = sonBufferDeRuido(ac);
    filtro.type = tipo;
    filtro.Q.value = q;
    filtro.frequency.setValueAtTime(freq, t0);
    if (freqFim) filtro.frequency.exponentialRampToValueAtTime(freqFim, t0 + dur);

    ganho.gain.setValueAtTime(0.0001, t0);
    ganho.gain.linearRampToValueAtTime(volume, t0 + ataque);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    fonte.connect(filtro);
    filtro.connect(ganho);
    sonLigar(ac, ganho, eco);
    fonte.start(t0, Math.random() * 0.8);
    fonte.stop(t0 + dur + 0.05);
  } catch (erro) {
    // Áudio indisponível: o jogo segue normalmente
  }
}

// Tom suave (batida grave, sino, estalo de interface). "harm" soma um parcial de sino; "filtro" abafa timbres ásperos.
function sonTom({ atraso = 0, freq, freqFim = null, dur = 0.2, volume = 0.2, tipo = "sine", ataque = 0.004, filtro = null, eco = 0, harm = 0 }) {
  if (!somLigado()) return;

  try {
    const ac = obterContextoDeAudio();

    if (!ac) return;

    const t0 = ac.currentTime + atraso;
    const ganho = ac.createGain();
    const osciladores = [[freq, freqFim, 1]];

    if (harm > 0) osciladores.push([freq * 2.76, freqFim ? freqFim * 2.76 : null, harm]);

    ganho.gain.setValueAtTime(0.0001, t0);
    ganho.gain.linearRampToValueAtTime(volume, t0 + ataque);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    let destino = ganho;

    if (filtro) {
      const passa = ac.createBiquadFilter();

      passa.type = "lowpass";
      passa.frequency.value = filtro;
      passa.connect(ganho);
      destino = passa;
    }

    for (const [f0, f1, peso] of osciladores) {
      const osc = ac.createOscillator();
      const nivel = ac.createGain();

      osc.type = tipo;
      osc.frequency.setValueAtTime(f0, t0);
      if (f1) osc.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      nivel.gain.value = peso;
      osc.connect(nivel);
      nivel.connect(destino);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    }

    sonLigar(ac, ganho, eco);
  } catch (erro) {
    // Áudio indisponível: o jogo segue normalmente
  }
}

// Voz humana simples: onda "dente de serra" passando por dois formantes (como a boca em "uh", "ah")
function sonVoz({ atraso = 0, freq = 130, freqFim = 90, dur = 0.3, volume = 0.2, f1 = 520, f2 = 1400, eco = 0.1 }) {
  if (!somLigado()) return;

  try {
    const ac = obterContextoDeAudio();

    if (!ac) return;

    const t0 = ac.currentTime + atraso;
    const osc = ac.createOscillator();
    const ganho = ac.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(freqFim, t0 + dur);
    ganho.gain.setValueAtTime(0.0001, t0);
    ganho.gain.linearRampToValueAtTime(volume, t0 + 0.03);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    for (const [f, peso] of [[f1, 1], [f2, 0.5]]) {
      const passa = ac.createBiquadFilter();
      const nivel = ac.createGain();

      passa.type = "bandpass";
      passa.frequency.value = f;
      passa.Q.value = 5;
      nivel.gain.value = peso;
      osc.connect(passa);
      passa.connect(nivel);
      nivel.connect(ganho);
    }

    sonLigar(ac, ganho, eco);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch (erro) {
    // Áudio indisponível: o jogo segue normalmente
  }
}

// Sino suave (confirmações, fanfarra): tom puro com parcial de sino e cauda longa
function sonSino(freq, atraso = 0, dur = 0.7, volume = 0.1) {
  sonTom({ atraso, freq, dur, volume, harm: 0.25, ataque: 0.003, eco: 0.35 });
}

// Tiro de arma de fogo em camadas: estalo seco, corpo, batida grave e a "cauda" da sala
function sonTiro({ peso = 1, corpo = 0.2, agudo = 3000, eco = 0.3, atraso = 0 }) {
  sonRuido({ atraso, dur: 0.035, volume: 0.55, tipo: "highpass", freq: agudo, q: 0.5, ataque: 0.0008 });
  sonRuido({ atraso, dur: corpo, volume: 0.45 * peso, tipo: "bandpass", freq: 1900, freqFim: 650, q: 0.7, eco });
  sonTom({ atraso, freq: 170 / Math.sqrt(peso), freqFim: 48, dur: 0.1 + corpo * 0.5, volume: 0.42 * peso });
  sonRuido({ atraso: atraso + 0.02, dur: 0.45 + corpo, volume: 0.1 * peso, tipo: "lowpass", freq: 900, freqFim: 250, eco: eco * 2 });
}

// Explosão: estouro de ruído que escurece, batida profunda e retumbar
function sonExplosao({ peso = 1, atraso = 0 }) {
  sonRuido({ atraso, dur: 0.12, volume: 0.5 * peso, tipo: "highpass", freq: 1800, ataque: 0.001 });
  sonRuido({ atraso, dur: 0.35 + 0.35 * peso, volume: 0.6 * peso, tipo: "lowpass", freq: 3000, freqFim: 140, q: 0.6, eco: 0.35 });
  sonTom({ atraso, freq: 95, freqFim: 30, dur: 0.3 + 0.35 * peso, volume: 0.5 * peso });
}
//@@ARQUIVO js/audio/motor/ajuste.js
/* js/audio/motor/ajuste.js
   Som do MOTOR do carro do jogador (4.4.0).

   Sintetizado com Web Audio, sem arquivo de áudio. Em vez de um tom "de videogame" que só
   desliza de grave para agudo, ele imita um motor de verdade:

   - 4 cilindros, 4 tempos: o motor "dispara" rotação/60 × 2 vezes por segundo. Essa frequência
     é a base do som; sobre ela vêm vários harmônicos (a forma de onda do escapamento);
   - uma segunda voz levemente desafinada e uma voz uma oitava abaixo dão a aspereza e o
     "ronco" irregular de um motor real; uma saturação suave dá o rosnado;
   - um filtro abre com a rotação e com a carga (acelerar abre o som, aliviar fecha);
   - ruído de admissão/escapamento e de vento (este cresce com a velocidade);
   - MARCHAS: a rotação sobe com a velocidade, cai quando a marcha troca (com o corte de
     aceleração de uma troca real) e volta a subir;
   - TURBO: o motor fica mais cheio e aparece o assobio da turbina; ao soltar, o "pshhh";
   - a rotação tem inércia (o motor não muda de nota instantaneamente) e uma leve oscilação
     aleatória, para nunca soar como um tom parado.

   Tudo respeita a opção de som do jogo (sintetizador.js: somLigado) e nunca mexe no estado da
   partida nem no Math.random do jogo (usa um sorteador próprio).

   Dividido em 3 arquivos (4.58.12): ajuste.js (números e funções puras), grafo.js (grafo de áudio) e controle.js (ligar, pausar, parar).
*/

// Números para calibrar o som (rotações em rpm, velocidades em km/h, tempos em segundos)
const AJUSTE_DO_MOTOR = {
  volume: 0.11,                 // volume geral do motor (0 a 1); os efeitos em arquivo não mudam
  cilindros: 4,                 // 4 tempos: dispara (cilindros / 2) vezes por rotação
  marchaLenta: 900,             // rotação do motor ao ligar
  rotacaoMaxima: 6800,          // rotação no limite de cada marcha
  // Velocidade (km/h) em que cada marcha chega à rotação máxima. A 2ª marcha cobre a corrida
  // normal (120 a 288 km/h): o som sobe sem parar com a velocidade. A 1ª só aparece em câmera
  // lenta e as últimas só com o turbo.
  marchas: [100, 300, 420, 560],
  descidaDeMarcha: 0.85,        // reduz a marcha abaixo desta fração do limite da marcha anterior
  inercia: { sobe: 0.16, desce: 0.24, troca: 0.09 },   // constante de tempo da rotação
  troca: { duracao: 0.22, corte: 0.5 },                // corte de aceleração numa troca
  harmonicos: 28,
  desafinacao: 13,              // centésimos de tom da segunda voz
  turbo: { volume: 0.04, grave: 1900, agudo: 4500, soltar: 0.35 },
};

// Estado do som do motor (a rotação sobrevive à pausa; reinicia a cada partida)
const somDoMotor = {
  no: null,               // grafo de áudio em funcionamento (null = motor desligado)
  rpm: 0,                 // rotação suavizada; 0 = ainda não ligou nesta partida
  marcha: -1,
  trocaRestante: 0,       // segundos que faltam da troca de marcha em curso
  turboAtivo: false,
  turboTempo: 0,          // há quanto tempo o turbo está ligado
  tremor: 0,              // oscilação aleatória suavizada, de -1 a 1
  semente: 0x2f6e2b1,
  indisponivel: false,    // algo falhou: o jogo segue sem som de motor
};

// ============================================================
// Funções puras (sem efeito colateral: fáceis de testar)
// ============================================================

// Escolhe a marcha pela velocidade, com histerese (não fica trocando de um lado para o outro)
function escolherMarcha(kmh, atual = 0) {
  const limites = AJUSTE_DO_MOTOR.marchas;
  let m = Math.max(0, Math.min(atual, limites.length - 1));

  while (m < limites.length - 1 && kmh > limites[m]) m++;
  while (m > 0 && kmh < limites[m - 1] * AJUSTE_DO_MOTOR.descidaDeMarcha) m--;

  return m;
}

// Rotação (rpm) do motor a uma velocidade numa marcha: proporcional à velocidade
function rotacaoDoMotor(kmh, marcha) {
  const a = AJUSTE_DO_MOTOR;
  const rpm = (a.rotacaoMaxima * Math.max(0, kmh)) / a.marchas[marcha];

  return Math.max(a.marchaLenta, Math.min(a.rotacaoMaxima * 1.02, rpm));
}

// Frequência (Hz) dos disparos dos cilindros: a nota base do motor
function frequenciaDeDisparo(rpm) {
  return (rpm / 60) * (AJUSTE_DO_MOTOR.cilindros / 2);
}

// 0 na marcha lenta, 1 na rotação máxima
function fracaoDeRotacao(rpm) {
  const a = AJUSTE_DO_MOTOR;
  return Math.max(0, Math.min(1, (rpm - a.marchaLenta) / (a.rotacaoMaxima - a.marchaLenta)));
}

// Sorteador próprio (xorshift): o motor não pode consumir o Math.random do jogo
function aleatorioDoMotor() {
  let x = somDoMotor.semente | 0;

  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  somDoMotor.semente = x;

  return (x >>> 0) / 4294967296;
}

// Harmônicos da forma de onda do motor: graves fortes, queda suave e um realce no meio
// (a "voz" do escapamento), com fases diferentes para a onda não ficar simétrica
function harmonicosDoMotor(quantidade = AJUSTE_DO_MOTOR.harmonicos) {
  const real = new Float32Array(quantidade + 1);
  const imag = new Float32Array(quantidade + 1);

  for (let n = 1; n <= quantidade; n++) {
    const base = n <= 4 ? [1, 0.82, 0.6, 0.5][n - 1] : 0.5 * Math.pow(4 / n, 1.15);
    const realce = 1 + 0.5 * Math.exp(-Math.pow((n - 7) / 2, 2));
    const amplitude = base * realce;
    const fase = n * 1.3;

    real[n] = amplitude * Math.sin(fase);
    imag[n] = amplitude * Math.cos(fase);
  }

  return { real, imag };
}

// Curva de saturação suave: arredonda os picos e dá o "rosnado" do motor
function curvaDeSaturacao(pontos = 1024) {
  const curva = new Float32Array(pontos);
  const divisor = Math.tanh(2.4);

  for (let i = 0; i < pontos; i++) {
    const x = (i * 2) / (pontos - 1) - 1;
    curva[i] = Math.tanh(x * 2.4) / divisor;
  }

  return curva;
}
//@@ARQUIVO js/audio/motor/grafo.js
/* js/audio/motor/grafo.js
   Grafo de áudio do motor: ruído, alívio do turbo e a criação das vozes, filtros e saturação.
*/

// ============================================================
// Grafo de áudio
// ============================================================

// Cria um buffer de ruído branco com a duração dada (matéria-prima do vento e da admissão).
function criarRuidoBranco(ac, segundos = 2) {
  const buffer = ac.createBuffer(1, Math.max(1, Math.floor(ac.sampleRate * segundos)), ac.sampleRate);
  const dados = buffer.getChannelData(0);

  for (let i = 0; i < dados.length; i++) dados[i] = aleatorioDoMotor() * 2 - 1;

  return buffer;
}

// "Pshhh" da válvula ao soltar o turbo: ruído que varre do agudo ao médio. Usa o sorteador do
// motor (e não o Math.random do jogo), para o som nunca alterar a sequência da partida.
function tocarAlivioDoTurbo(ac) {
  const duracao = 0.42;
  const agora = ac.currentTime;
  const buffer = criarRuidoBranco(ac, duracao);

  const ruido = ac.createBufferSource();
  ruido.buffer = buffer;

  const filtro = ac.createBiquadFilter();
  filtro.type = "bandpass";
  filtro.Q.value = 0.8;
  filtro.frequency.setValueAtTime(6200, agora);
  filtro.frequency.exponentialRampToValueAtTime(2000, agora + duracao);

  const ganho = ac.createGain();
  ganho.gain.setValueAtTime(0.0001, agora);
  ganho.gain.exponentialRampToValueAtTime(0.07, agora + duracao * 0.15);
  ganho.gain.exponentialRampToValueAtTime(0.0001, agora + duracao);

  ruido.connect(filtro).connect(ganho).connect(ac.destination);
  ruido.start(agora);
}

// Monta o grafo de áudio do motor (vozes, filtro, saturação, ruídos e turbo) e devolve os nós para o controle.
function criarGrafoDoMotor(ac) {
  const a = AJUSTE_DO_MOTOR;
  const agora = ac.currentTime;
  const f0 = frequenciaDeDisparo(somDoMotor.rpm);

  // Saída geral (entra mudo e sobe, para não estalar)
  const saida = ac.createGain();
  saida.gain.value = 0;
  saida.connect(ac.destination);

  // Três vozes: principal, desafinada (aspereza) e uma oitava abaixo (ronco)
  const { real, imag } = harmonicosDoMotor();
  const onda = ac.createPeriodicWave(real, imag);

  const principal = ac.createOscillator();
  principal.setPeriodicWave(onda);
  principal.frequency.value = f0;

  const dupla = ac.createOscillator();
  dupla.setPeriodicWave(onda);
  dupla.frequency.value = f0;
  if (dupla.detune) dupla.detune.value = a.desafinacao;

  const grave = ac.createOscillator();
  grave.type = "triangle";
  grave.frequency.value = f0 * 0.5;

  const ganhoPrincipal = ac.createGain();
  const ganhoDupla = ac.createGain();
  const ganhoGrave = ac.createGain();
  ganhoPrincipal.gain.value = 0.55;
  ganhoDupla.gain.value = 0.36;
  ganhoGrave.gain.value = 0.3;

  const mistura = ac.createGain();
  const saturacao = ac.createWaveShaper();
  saturacao.curve = curvaDeSaturacao();

  const filtro = ac.createBiquadFilter();
  filtro.type = "lowpass";
  filtro.Q.value = 1.4;
  filtro.frequency.value = 400;

  const ganhoDoMotor = ac.createGain();
  ganhoDoMotor.gain.value = 0.6;

  principal.connect(ganhoPrincipal);
  dupla.connect(ganhoDupla);
  grave.connect(ganhoGrave);
  ganhoPrincipal.connect(mistura);
  ganhoDupla.connect(mistura);
  ganhoGrave.connect(mistura);
  mistura.connect(saturacao);
  saturacao.connect(filtro);
  filtro.connect(ganhoDoMotor);
  ganhoDoMotor.connect(saida);

  // Ruído de admissão/escapamento (faixa que sobe com a rotação) e de vento (cresce com a velocidade)
  const fonte = ac.createBufferSource();
  fonte.buffer = criarRuidoBranco(ac);
  fonte.loop = true;

  const filtroDoRuido = ac.createBiquadFilter();
  filtroDoRuido.type = "bandpass";
  filtroDoRuido.Q.value = 0.8;
  filtroDoRuido.frequency.value = 600;

  const ganhoDoRuido = ac.createGain();
  ganhoDoRuido.gain.value = 0;

  const filtroDoVento = ac.createBiquadFilter();
  filtroDoVento.type = "lowpass";
  filtroDoVento.Q.value = 0.5;
  filtroDoVento.frequency.value = 1100;

  const ganhoDoVento = ac.createGain();
  ganhoDoVento.gain.value = 0;

  fonte.connect(filtroDoRuido);
  filtroDoRuido.connect(ganhoDoRuido);
  ganhoDoRuido.connect(saida);
  fonte.connect(filtroDoVento);
  filtroDoVento.connect(ganhoDoVento);
  ganhoDoVento.connect(saida);

  // Assobio da turbina (só se ouve com o turbo ligado)
  const apito = ac.createOscillator();
  apito.type = "sine";
  apito.frequency.value = a.turbo.grave;

  const ganhoDoApito = ac.createGain();
  ganhoDoApito.gain.value = 0;

  apito.connect(ganhoDoApito);
  ganhoDoApito.connect(saida);

  const osciladores = [principal, dupla, grave, apito];

  osciladores.forEach((o) => o.start(agora));
  fonte.start(agora);

  return {
    ac, saida, principal, dupla, grave, filtro, ganhoDoMotor,
    filtroDoRuido, ganhoDoRuido, ganhoDoVento, apito, ganhoDoApito,
    fonte, osciladores,
  };
}
//@@ARQUIVO js/audio/motor/controle.js
/* js/audio/motor/controle.js
   Controle do som do motor, chamado pelo jogo a cada quadro: atualizar, parar, pausar e retomar.
*/

// ============================================================
// Controle (chamado pelo jogo)
// ============================================================

// Chamado a cada quadro da partida (game/loop.js). Liga o motor sozinho na primeira vez e
// o desliga se o som for desativado.
function atualizarSomDoMotor(dt = 1) {
  const m = somDoMotor;
  if (m.indisponivel) return;

  if (!somLigado()) {
    if (m.no) pararMotor({ reiniciar: true });
    return;
  }

  try {
    const ac = obterContextoDeAudio();

    if (!ac) {
      m.indisponivel = true;
      return;
    }

    const a = AJUSTE_DO_MOTOR;
    const seg = Math.max(0, dt) / 60;
    const kmh = gameState.gameSpeed * KMH_PER_SPEED;
    const turbo = !!gameState.isTurboActive;

    // Ligando o motor: sai da marcha lenta e "acelera" até a rotação da pista
    if (m.rpm <= 0) {
      m.rpm = a.marchaLenta;
      m.marcha = -1;
    }

    if (m.marcha < 0) {
      m.marcha = escolherMarcha(kmh, 1);
      m.trocaRestante = 0;
    }

    if (!m.no) m.no = criarGrafoDoMotor(ac);

    // ----- Marcha e rotação -----
    const nova = escolherMarcha(kmh, m.marcha);

    if (nova !== m.marcha) {
      m.marcha = nova;
      m.trocaRestante = a.troca.duracao;
    }

    const alvo = rotacaoDoMotor(kmh, m.marcha);
    const constante = alvo > m.rpm ? a.inercia.sobe : (m.trocaRestante > 0 ? a.inercia.troca : a.inercia.desce);

    m.rpm += (alvo - m.rpm) * (1 - Math.exp(-seg / constante));

    // Oscilação aleatória suave: o motor nunca fica num tom perfeitamente parado
    m.tremor += ((aleatorioDoMotor() * 2 - 1) - m.tremor) * Math.min(1, 0.2 * dt);

    // ----- Troca de marcha: alivia a aceleração e o som afunda por um instante -----
    let corte = 1;

    if (m.trocaRestante > 0) {
      const andamento = 1 - m.trocaRestante / a.troca.duracao;

      corte = 1 - a.troca.corte * Math.sin(Math.PI * andamento);
      m.trocaRestante = Math.max(0, m.trocaRestante - seg);
    }

    // ----- Turbo: o motor "enche" e a turbina assobia; ao soltar, o alívio de pressão -----
    if (turbo) m.turboTempo += seg;

    if (m.turboAtivo && !turbo) {
      if (m.turboTempo > a.turbo.soltar) {
        tocarAlivioDoTurbo(ac);
      }

      m.turboTempo = 0;
    }

    m.turboAtivo = turbo;

    // ----- Parâmetros do som -----
    const fracao = fracaoDeRotacao(m.rpm);
    const carga = (turbo ? 1 : 0.55 + 0.45 * fracao) * (m.trocaRestante > 0 ? 0.4 : 1);
    const t = ac.currentTime;
    const f0 = frequenciaDeDisparo(m.rpm) * (1 + m.tremor * 0.004);
    const no = m.no;

    no.principal.frequency.setTargetAtTime(f0, t, 0.03);
    no.dupla.frequency.setTargetAtTime(f0, t, 0.03);
    no.grave.frequency.setTargetAtTime(f0 * 0.5, t, 0.03);

    // O filtro abre com a rotação e com a carga: o som fica mais brilhante ao acelerar
    // Upgrade de motor (oficina, 4.5.0): o som fica mais cheio e brilhante
    const melhoria = typeof efeitoDeUpgrade === "function" ? efeitoDeUpgrade("somDoMotor") : 1;
    const corteDoFiltro = (380 + 2700 * Math.pow(fracao, 0.9) * (0.45 + 0.55 * carga)) * melhoria;

    no.filtro.frequency.setTargetAtTime(corteDoFiltro, t, 0.05);
    no.ganhoDoMotor.gain.setTargetAtTime((0.55 + 0.45 * carga) * corte, t, 0.04);

    no.filtroDoRuido.frequency.setTargetAtTime(350 + m.rpm * 0.28, t, 0.06);
    no.ganhoDoRuido.gain.setTargetAtTime(0.1 * carga * (0.3 + 0.7 * fracao) * corte, t, 0.06);

    const vento = Math.min(1, kmh / 520);

    no.ganhoDoVento.gain.setTargetAtTime(0.2 * vento * vento, t, 0.1);

    no.apito.frequency.setTargetAtTime(a.turbo.grave + (a.turbo.agudo - a.turbo.grave) * fracao, t, 0.08);
    no.ganhoDoApito.gain.setTargetAtTime(turbo ? a.turbo.volume : 0, t, turbo ? 0.25 : 0.18);

    // Volume geral, com "chave de segurança": se o jogo parar de chamar esta função (aba em
    // segundo plano, erro, pausa por outro caminho), o motor se apaga sozinho em meio segundo
    no.saida.gain.cancelScheduledValues(t);
    no.saida.gain.setTargetAtTime(a.volume * melhoria * (turbo ? 1.12 : 1), t, 0.05);
    no.saida.gain.setTargetAtTime(0, t + 0.5, 0.12);
  } catch (erro) {
    // Áudio indisponível: o jogo segue normalmente, sem som de motor
    m.indisponivel = true;
    descartarGrafoDoMotor();
  }
}

// Apaga o motor. reiniciar: a próxima partida liga do zero (marcha lenta → rotação da pista).
// queda: o motor "morre" (batida): a rotação despenca enquanto o som some.
function pararMotor({ reiniciar = false, queda = false } = {}) {
  const m = somDoMotor;
  const no = m.no;

  m.no = null;
  m.turboAtivo = false;
  m.turboTempo = 0;
  m.trocaRestante = 0;

  if (reiniciar) {
    m.rpm = 0;
    m.marcha = -1;
  }

  if (!no) return;

  try {
    const t = no.ac.currentTime;
    const fim = t + (queda ? 0.7 : 0.1);

    no.saida.gain.cancelScheduledValues(t);
    no.saida.gain.setTargetAtTime(0, t, queda ? 0.14 : 0.025);

    if (queda) {
      no.principal.frequency.setTargetAtTime(14, t, 0.22);
      no.dupla.frequency.setTargetAtTime(14, t, 0.22);
      no.grave.frequency.setTargetAtTime(7, t, 0.22);
      no.filtro.frequency.setTargetAtTime(220, t, 0.15);
    }

    no.osciladores.forEach((o) => o.stop(fim));
    no.fonte.stop(fim);
  } catch (erro) {
    // Nada a fazer: o grafo já era
  }
}

// Pausa: derruba o grafo, mas guarda a rotação para retomar de onde estava
function pausarMotor() {
  pararMotor({ reiniciar: false });
}

// Ao continuar, o próximo quadro da partida liga o motor de novo (atualizarSomDoMotor)
function retomarMotor() {
  // Nada a fazer: atualizarSomDoMotor recria o grafo na rotação guardada
}

// Falha no meio do caminho: solta o que foi criado, sem som
function descartarGrafoDoMotor() {
  const no = somDoMotor.no;
  somDoMotor.no = null;

  if (!no) return;

  try {
    no.saida.gain.value = 0;
    no.osciladores.forEach((o) => o.stop());
    no.fonte.stop();
  } catch (erro) {
    // Já parado
  }
}
