/* js/defesa/especiais/atributos-e-dano.js
   DEFESA, TORRES ESPECIAIS (4.43.0): atributos da torre em jogo (nível + ramo + reforço de apoio) e dano/estados dos robôs: lentidão, queima, golpe, fogo/veneno e bônus de abate. Os números de cada habilidade ficam em DEFESA_HABILIDADES (dados.js); aqui só o comportamento.
*/

// ----- Atributos em jogo (nível + ramo + reforço das torres de apoio por perto) -----

// Números da torre agora: nível + ramo, mais o reforço (dano e cadência) das torres de apoio por perto
function defesaAtributosDaTorre(t) {
  const atr = defesaAtributos(t.tipo, t.nivel, t.ramo);

  if (DEFESA_TORRES[t.tipo].apoio) return atr;

  let buffDano = 0;
  let buffCad = 0;

  for (const o of defesaJogo.torres) {
    if (o === t || !DEFESA_TORRES[o.tipo].apoio || o.desligada > 0) continue;

    const a = defesaAtributos(o.tipo, o.nivel, o.ramo);

    if (Math.hypot(o.x - t.x, o.y - t.y) <= a.alcance) {
      buffDano = Math.max(buffDano, a.buffDano);
      buffCad = Math.max(buffCad, a.buffCadencia);
    }
  }

  atr.dano *= 1 + buffDano;
  if (atr.intervalo > 0) atr.intervalo /= 1 + buffCad;
  atr.reforco = buffDano > 0 || buffCad > 0;

  return atr;
}

// ----- Dano e estados dos robôs -----

// Deixa o robô mais lento (fator < 1) por um tempo; vale a lentidão mais forte
function defesaLentidao(robo, fator, tempo) {
  robo.lentoFator = robo.lentoTempo > 0 ? Math.min(robo.lentoFator, fator) : fator;
  robo.lentoTempo = Math.max(robo.lentoTempo, tempo);
}

// Põe o robô para queimar (ou envenenado): dano por segundo durante um tempo
function defesaQueimar(robo, atr) {
  robo.queimaDps = Math.max(robo.queimaTempo > 0 ? robo.queimaDps || 0 : 0, atr.queima);
  robo.queimaTempo = Math.max(robo.queimaTempo || 0, atr.queimaTempo || 2);
  robo.veneno = Boolean(atr.veneno);
}

// Um golpe: aplica os bônus da torre (grandes, lentos, execução) e os efeitos (queima, vulnerabilidade, atordoar)
function defesaGolpe(robo, atr, dano, semQueima = false) {
  if (!robo || robo.morto) return;

  let d = dano;

  if (atr.bonusGrande && DEFESA_ROBOS[robo.tipo].grande) d *= atr.bonusGrande;
  if (atr.bonusLento && robo.lentoTempo > 0) d *= atr.bonusLento;
  if (atr.execucao && robo.tipo !== "chefe" && robo.vida - d <= robo.vidaMax * atr.execucao) d = robo.vida + 1;

  defesaDanificar(robo, d);

  if (robo.morto) return;

  if (atr.queima && !semQueima) defesaQueimar(robo, atr);

  if (atr.vulnerabilidade) {
    robo.vuln = atr.vulnerabilidade;
    robo.vulnTempo = atr.queimaTempo || 3;
  }

  if (atr.atordoa) defesaLentidao(robo, 0.12, atr.atordoa);
}

// Fogo, veneno e fraqueza: andam sozinhos a cada quadro
function defesaAtualizarEstados(r, dt) {
  if (r.vulnTempo > 0) r.vulnTempo -= dt;

  if (r.queimaTempo > 0) {
    r.queimaTempo -= dt;
    defesaDanificar(r, (r.queimaDps || 0) * dt);

    if (!r.morto && Math.random() < dt * 9) {
      defesaJogo.particulas.push({
        x: r.x + (Math.random() - 0.5) * 0.3, y: r.y, vx: 0, vy: -0.5, vida: 0.4, total: 0.4,
        cor: r.veneno ? "#7dff4a" : Math.random() < 0.5 ? "#ff7a2e" : "#ffd23f", tam: 1.1,
      });
    }
  }
}

// Sucata extra por abater um robô, vinda das torres com bônus de abate
function defesaBonusDeAbate(robo) {
  let bonus = 0;

  for (const o of defesaJogo.torres) {
    if (!DEFESA_TORRES[o.tipo].apoio) continue;

    const a = defesaAtributos(o.tipo, o.nivel, o.ramo);

    if (a.bonusSucata && Math.hypot(o.x - robo.x, o.y - robo.y) <= a.alcance) bonus = Math.max(bonus, a.bonusSucata);
  }

  return bonus;
}
