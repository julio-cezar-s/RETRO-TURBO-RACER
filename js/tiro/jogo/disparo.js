/* js/tiro/jogo/disparo.js
   JOGO DE TIRO: o disparo: que inimigos um tiro acerta (com desvio, alcance e perfuração), o alvo da mira e o ato de atirar.
*/

// Inimigos atingidos por um raio saído da mira (desvio = ângulo extra). Mais perto primeiro; a parede
// bloqueia; sem "perfura" só o primeiro conta.
function tiroAcertosNoRaio(jogo, desvio = 0, alcance = Infinity, perfura = false, desvioV = 0) {
  const a = jogo.ang + desvio;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  // Inclinação do tiro: quanto ele sobe (ou desce) por unidade andada. O olho fica a meia altura da parede,
  // então o tiro bate no piso ou no teto a 0,5 / inclinação de distância.
  const inclina = (jogo.inclinacao || 0) + desvioV;
  let limite = Math.min(alcance, tiroDistanciaAteParede(jogo.x, jogo.y, dx, dy));

  if (Math.abs(inclina) > 1e-6) limite = Math.min(limite, 0.5 / Math.abs(inclina));

  const lista = [];

  for (const e of jogo.inimigos) {
    if (e.estado === "morrendo") continue;

    const rx = e.x - jogo.x;
    const ry = e.y - jogo.y;
    const t = rx * dx + ry * dy;       // quão à frente
    const lateral = Math.abs(rx * dy - ry * dx);

    if (t <= 0.1 || t >= limite || lateral >= TIRO.inimigos[e.tipo].raio + 0.06) continue;

    // Altura do tiro ao passar pelo inimigo contra o corpo dele (do pé à cabeça, com folga)
    const parametros = TIRO.inimigos[e.tipo];
    const pe = -0.5 + parametros.elevacao;
    const altura = inclina * t;
    const corpo = parametros.escala * (e.agachado > 0 ? 0.62 : 1);      // agachado: mais baixo

    if (altura < pe - 0.05 || altura > pe + corpo + 0.05) continue;

    lista.push({ e, t });
  }

  lista.sort((p, q) => p.t - q.t);

  return perfura ? lista : lista.slice(0, 1);
}

// Inimigo mais perto no centro da mira (mantido por compatibilidade)
function tiroAlvoDaMira(jogo) {
  const r = tiroAcertosNoRaio(jogo);

  return r.length ? r[0].e : null;
}

// Dispara a arma: gasta munição, resolve os acertos, dá coice e toca o som.
function tiroAtirar(jogo) {
  if (jogo.recarregando > 0 || jogo.tempoDeTiro > 0 || jogo.trocando > 0) return;

  const arma = tiroArmaAtual(jogo);

  if (jogo.municao <= 0) {
    if (jogo.semMunicao <= 0) {
      tiroSomVazio();
      jogo.semMunicao = 0.5;
    }

    tiroIniciarRecarga();

    return;
  }

  jogo.municao -= 1;
  jogo.tempoDeTiro = arma.cadencia;
  jogo.recuo = arma.coice;
  jogo.clarao = 0.07;
  jogo.disparouAgora = true;      // os inimigos perto da mira percebem o tiro e podem reagir
  tiroSomDeTiro(arma.id);

  let acertou = false;
  let matou = false;

  for (let i = 0; i < arma.balas; i++) {
    const desvio = (Math.random() * 2 - 1) * arma.espalhamento;

    const desvioV = (Math.random() * 2 - 1) * arma.espalhamento;

    for (const { e, t } of tiroAcertosNoRaio(jogo, desvio, arma.alcance, arma.perfura, desvioV)) {
      const queda = arma.alcance < 99 ? 1 - 0.55 * Math.min(1, t / arma.alcance) : 1;

      acertou = true;
      if (tiroDanoNoInimigo(jogo, e, arma.dano * queda)) matou = true;
    }
  }

  if (acertou) {
    jogo.acertoFatal = matou;
    jogo.acerto = 0.18;
    tiroSomDeAcerto();
  }
}
