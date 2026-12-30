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
