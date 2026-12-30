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
