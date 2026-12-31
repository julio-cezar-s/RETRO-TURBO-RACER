/* js/defesa/jogo/robos.js
   DEFESA DE TORRES: ondas e robôs: iniciar a onda, criar cada tipo de robô, nomes dos chefes, efeitos de partículas e o dano.
*/

// Começa a próxima onda de robôs.
function defesaIniciarOnda() {
  const j = defesaJogo;

  if (j.ondaAtiva || j.estado !== "jogando") return false;

  j.onda += 1;
  j.fila = defesaMontarOnda(j.onda, j.fase);
  j.tempoOnda = 0;
  j.reforcos = 0;
  j.reforcoRelogio = 0;
  j.ondaAtiva = true;
  defesaSom("ondaInicia");
  if (j.onda % 5 === 0) defesaSom("chefeAlerta");

  return true;
}

// opcoes: variante (qual chefe), d (ponto do caminho onde nasce; os filhotes nascem onde o pai morreu)
function defesaCriarRobo(tipo, opcoes = {}) {
  const j = defesaJogo;
  const modelo = DEFESA_ROBOS[tipo];
  const chefe = tipo === "chefe" ? DEFESA_CHEFES[(opcoes.variante || 0) % DEFESA_CHEFES.length] : null;
  const vida = defesaVidaDoRobo(modelo.vida, modelo.grande, j.onda, j.vidaFase);
  const d = Math.max(0, Math.min(j.caminho.total - 0.01, opcoes.d || 0));
  const p = defesaPontoNoCaminho(j.caminho, d);

  const robo = {
    tipo, d, x: p.x, y: p.y, ang: p.ang, vida, vidaMax: vida, vel: modelo.vel,
    lentoTempo: 0, lentoFator: 1, morto: false, fase: Math.random() * 6,
    reducao: (chefe && chefe.reducao) || modelo.reducao || 0,
    esquiva: modelo.esquiva || 0,
    escudo: Math.round(vida * (modelo.escudo || (chefe && chefe.escudo) || 0)),
    hab: chefe ? chefe.hab : [],
    relogioHab: 0,
    cor: chefe ? chefe.cor : modelo.cor,
    chefeId: chefe ? chefe.id : null,
    flash: 0,
  };

  robo.escudoMax = robo.escudo;
  j.robos.push(robo);

  if (chefe) {
    defesaAvisar(traduzir("defesa.chefeAviso", { nome: defesaNomeDoChefe(chefe.id) }));
  }

  return robo;
}

// Nome traduzido do chefe de uma onda.
function defesaNomeDoChefe(id) {
  const nomes = {
    colosso: traduzir("defesa.chefe.colosso"),
    invocador: traduzir("defesa.chefe.invocador"),
    gelido: traduzir("defesa.chefe.gelido"),
    titan: traduzir("defesa.chefe.titan"),
    mestre: traduzir("defesa.chefe.mestre"),
  };

  return nomes[id] || id;
}

// Solta partículas (faíscas, fumaça) numa posição.
function defesaEfeito(x, y, cor, qtd, forca) {
  for (let i = 0; i < qtd; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random()) * forca;

    defesaJogo.particulas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 0.35 + Math.random() * 0.3, total: 0.65, cor });
  }
}

// Tira vida do robô (considerando escudo e armadura), cria efeitos e trata a morte e a recompensa.
function defesaDanificar(robo, dano) {
  const j = defesaJogo;

  if (robo.morto) return;

  let d = dano;

  if (robo.reducao) d *= 1 - robo.reducao;
  if (robo.vulnTempo > 0) d *= 1 + (robo.vuln || 0);

  // o escudo absorve primeiro
  if (robo.escudo > 0) {
    const absorvido = Math.min(robo.escudo, d);

    robo.escudo -= absorvido;
    d -= absorvido;
    if (dano >= 2) robo.flashEscudo = 0.15;
  }

  robo.vida -= d;

  if (dano >= 2) robo.flash = 0.1;

  if (robo.vida <= 0) {
    const modelo = DEFESA_ROBOS[robo.tipo];

    robo.morto = true;
    j.sucata += modelo.premio + defesaBonusDeAbate(robo);
    j.abates += 1;
    defesaEfeito(robo.x, robo.y, robo.cor || modelo.cor, 10, 2.2);
    defesaDestroços(robo);
    j.particulas.push({ x: robo.x, y: robo.y, vx: 0, vy: 0, vida: 0.45, total: 0.45, cor: "#ffd9a0", anel: 0.9 });
    defesaSom(robo.tipo === "chefe" ? "explosaoGrande" : "explosao");
    defesaFxRoboExplodiu(robo, Boolean(modelo.grande) || robo.tipo === "chefe");

    // divisor: solta filhotes onde morreu
    for (let i = 0; i < (modelo.divide || 0); i += 1) defesaCriarRobo("filhote", { d: robo.d + (i - 0.5) * 0.35 });
  }
}

// O alvo é o robô mais adiantado no caminho (o mais perigoso) dentro do alcance
