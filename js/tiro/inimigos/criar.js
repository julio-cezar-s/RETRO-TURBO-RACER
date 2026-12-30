/* js/tiro/inimigos/criar.js
   Criar inimigos e reações ao tiro do jogador.
   INIMIGOS, ITENS E ONDAS. Duas pessoas:
     - CAPANGA ("drone" no código): rápido, fraco, corre em zigue-zague até você e bate de perto;
     - SOLDADO ("atirador"): lento, resistente, mantém distância, mira (um aviso de meio segundo) e atira.
   Eles são espertos (4.20.0): quando você atira perto deles, depois de um instante de reação eles se jogam para
   o lado ou se agacham (tiros altos passam por cima); trocam de lado enquanto andam. A esperteza cresce a cada onda.
   Cada onda traz mais inimigos. Ao morrer, às vezes soltam munição, kit de vida ou itens da mochila (granada, bomba, faca, atordoante).
*/

// Cria um inimigo do tipo dado (capanga ou soldado) na posição x, y, com os atributos do tipo.
function tiroNovoInimigo(tipo, x, y) {
  const p = TIRO.inimigos[tipo];

  return {
    tipo,
    x,
    y,
    vida: p.vida,
    estado: "ativo",      // ativo | golpe | mirando | morrendo
    fase: Math.random() * 4,
    ferido: 0,
    espera: 0.5 + Math.random() * 0.6,
    tempoDeMiraOuGolpe: 0,
    tempoDeMorte: 0,
    lado: Math.random() < 0.5 ? -1 : 1,   // para onde o atirador "desvia" quando se afasta
    trocaLado: 1 + Math.random() * 1.5,   // tempo até trocar o lado do desvio (anda em zigue-zague)
    reacao: 0,                // atraso humano antes de reagir a um tiro na direção dele
    cooldownReacao: 0,        // não reage de novo logo em seguida
    esquiva: 0,               // tempo restante de um pulo rápido para o lado
    esqX: 0, esqY: 0,         // direção da esquiva
    agachado: 0,              // tempo restante agachado (fica mais baixo: tiros altos passam por cima)
    pretende: "",             // "esquiva" | "agacha": a reação já decidida, esperando o atraso
  };
}

// Tenta andar; desliza pelas paredes (eixos separados)
function tiroMoverCorpo(corpo, dx, dy, raio) {
  if (tiroPodeAndar(corpo.x + dx, corpo.y, raio)) corpo.x += dx;
  if (tiroPodeAndar(corpo.x, corpo.y + dy, raio)) corpo.y += dy;
}

// Esperteza: cresce a cada onda (capangas são mais "bobos" que soldados)
function tiroEsperteza(e, jogo) {
  const base = Math.min(0.85, 0.25 + Math.max(1, jogo.onda) * 0.07);

  return e.tipo === "drone" ? base * 0.7 : base;
}

// O jogador acabou de atirar: se a mira passa perto, o inimigo pode decidir se jogar para o lado ou se abaixar.
// "sorte" devolve um número entre 0 e 1 (injetável nos testes).
function tiroReagirAoTiro(e, jogo, sorte = Math.random) {
  if (e.estado === "morrendo" || e.reacao > 0 || e.cooldownReacao > 0 || e.esquiva > 0 || e.agachado > 0 || e.pretende) return false;

  const dx = Math.cos(jogo.ang);
  const dy = Math.sin(jogo.ang);
  const rx = e.x - jogo.x;
  const ry = e.y - jogo.y;
  const t = rx * dx + ry * dy;
  const lateral = Math.abs(rx * dy - ry * dx);
  const p = TIRO.inimigos[e.tipo];

  if (t < 0.6 || t > 11 || lateral > p.raio + 0.5 || !tiroTemVisao(e.x, e.y, jogo.x, jogo.y)) return false;
  if (e.estado === "golpe" || (e.estado === "mirando" && sorte() < 0.6)) return false;      // atacando: nem sempre desvia
  if (sorte() > tiroEsperteza(e, jogo)) return false;

  const abaixa = sorte() < (e.tipo === "drone" ? 0.15 : 0.45);

  e.pretende = abaixa ? "agacha" : "esquiva";
  e.reacao = 0.1 + sorte() * 0.14;

  return true;
}

// Põe em prática a reação decidida: pulo rápido para o lado livre (afastando-se da linha da mira) ou agachar
function tiroExecutarReacao(e, jogo) {
  const decisao = e.pretende;

  e.pretende = "";
  e.cooldownReacao = 1.1 + Math.random() * 0.8;

  if (decisao === "agacha") {
    e.agachado = 0.8 + Math.random() * 0.5;
    if (e.estado === "mirando") e.estado = "ativo";

    return;
  }

  // esquiva: perpendicular à linha de tiro, preferindo o lado onde já está e que esteja livre
  const dx = Math.cos(jogo.ang);
  const dy = Math.sin(jogo.ang);
  const lateralComSinal = (e.x - jogo.x) * dy - (e.y - jogo.y) * dx;
  let lado = lateralComSinal >= 0 ? 1 : -1;
  const raio = TIRO.inimigos[e.tipo].raio;

  if (!tiroPodeAndar(e.x + dy * lado * 0.9, e.y - dx * lado * 0.9, raio)) lado = -lado;

  e.esqX = dy * lado;
  e.esqY = -dx * lado;
  e.esquiva = 0.32;
  e.lado = lado;
  if (e.estado === "mirando") e.estado = "ativo";
}
