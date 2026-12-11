// js/carros/catalogo.js
// Catálogo dos carros do jogador e escolha salva.
//
// Os carros diferem só no VISUAL (estilo de carroceria, cores, aerofólio, listras, lanternas). Todos têm o
// mesmo tamanho, a mesma hitbox (84% da largura visual) e o mesmo comportamento:
// física, velocidade, turbo e pontuação não dependem do carro escolhido.
//
// Os carros são PRÊMIOS por pontuação: o Rubro já vem liberado e os demais abrem na ordem
// da lista, um de cada vez, quando uma partida chega à meta ("pontos") do próximo carro
// bloqueado (regras em carros/desbloqueio.js; as metas ficam aqui, em cada carro).
//
// O nome de cada carro fica em js/idiomas/textos (chave "rotulo"). Para criar um carro
// novo: acrescente um item em CARROS_JOGADOR e as três traduções "carros.<id>".

const CHAVE_DO_CARRO = "retroTurboCar";
const CHAVE_DOS_CARROS_LIBERADOS = "retroTurboCarsUnlocked";
const CARRO_PADRAO = "rubro";

// -----------------------------------------------------
// CORES
// -----------------------------------------------------

// HSL → "r,g,b" (para os brilhos rgba das lanternas)
function hslParaRgb(h, s, l) {
  const sat = s / 100;
  const luz = l / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = sat * Math.min(luz, 1 - luz);
  const f = (n) => luz - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255)).join(",");
}

const hsl = (h, s, l) => `hsl(${h}, ${s}%, ${l}%)`;
const hsla = (h, s, l, a) => `hsla(${h}, ${s}%, ${l}%, ${a})`;

// O Rubro é o supercarro original: as cores ficam escritas à mão para não mudarem nunca
const PALETA_RUBRO = {
  corpo: ["#650015", "#a60027", "#ed123e", "#ff526b", "#ff7182"],
  contorno: "#500013",
  lateral: ["#4c0011", "#a60028", "#ef1745"],
  tampa: ["#ff526d", "#d90836", "#8d0023"],
  reflexoTampa: "rgba(255, 180, 190, 0.38)",
  vidroBorda: "#430e21",
  fundoBase: "#4c0012",
  fundoParachoque: "#5b0018",
  reflexoFinal: "rgba(255, 180, 195, 0.48)",
  lanterna: {
    caixa: "#37000e",
    grad: ["#ffb0bd", "#ff244b", "#a90029"],
    led: "#fff0f2",
    brilho: "255,40,70",
    brilhoTurbo: "255,120,150",
  },
};

// Demais carros: a mesma "escada" de claridade do Rubro, com outro matiz.
// cor = { h, s, escuro }; luzes = matiz das lanternas (vermelho, laranja, magenta...)
function montarPaleta(cor, luzes) {
  const { h, s } = cor;
  const l = cor.escuro
    ? { corpo: [4, 8, 14, 24, 32], lateral: [3, 9, 20], tampa: [26, 14, 8], contorno: 22, fundo: 7, parachoque: 12, reflexo: 70 }
    : { corpo: [20, 33, 50, 66, 72], lateral: [15, 33, 52], tampa: [66, 44, 28], contorno: 16, fundo: 15, parachoque: 18, reflexo: 85 };

  return {
    corpo: l.corpo.map((v) => hsl(h, s, v)),
    contorno: hsl(h, s, l.contorno),
    lateral: l.lateral.map((v) => hsl(h, s, v)),
    tampa: l.tampa.map((v) => hsl(h, s, v)),
    reflexoTampa: hsla(h, s, l.reflexo, 0.38),
    vidroBorda: hsl(h, Math.min(s, 55), 16),
    fundoBase: hsl(h, s, l.fundo),
    fundoParachoque: hsl(h, s, l.parachoque),
    reflexoFinal: hsla(h, s, l.reflexo, 0.48),
    lanterna: {
      caixa: hsl(luzes, 100, 11),
      grad: [hsl(luzes, 100, 84), hsl(luzes, 100, 57), hsl(luzes, 100, 33)],
      led: hsl(luzes, 100, 97),
      brilho: hslParaRgb(luzes, 100, 58),
      brilhoTurbo: hslParaRgb(luzes, 100, 75),
    },
  };
}

// -----------------------------------------------------
// CATÁLOGO
// -----------------------------------------------------
//   aerofolio: "asa" | "duplo" | "baixo" | "nenhum"
//   estilo:    "esportivo" (desenho original) | "classico" | "cunha" | "muscular" | "hiper" | "furtivo" (carros/estilos.js)
//   lanternas: "classica" | "redonda" | "barra"
//   listra:    null | { tipo: "central" | "dupla", cor }
//   pontos:    meta para ganhar o carro, numa só partida (0 = já vem liberado)

const CARROS_JOGADOR = [
  {
    id: "rubro", rotulo: "carros.rubro",
    estilo: "esportivo",
    pontos: 0,
    paleta: PALETA_RUBRO,
    aerofolio: "asa", lanternas: "classica", listra: null,
  },
  {
    id: "cobalto", rotulo: "carros.cobalto",
    estilo: "classico",
    pontos: 1500,
    paleta: montarPaleta({ h: 214, s: 92 }, 352),
    aerofolio: "duplo", lanternas: "classica", listra: { tipo: "central", cor: "#f4f8ff" },
  },
  {
    id: "solar", rotulo: "carros.solar",
    estilo: "cunha",
    pontos: 3500,
    paleta: montarPaleta({ h: 46, s: 100 }, 354),
    aerofolio: "baixo", lanternas: "barra", listra: { tipo: "dupla", cor: "#14161d" },
  },
  {
    id: "viper", rotulo: "carros.viper",
    estilo: "muscular",
    pontos: 6000,
    paleta: montarPaleta({ h: 138, s: 85 }, 24),
    aerofolio: "asa", lanternas: "redonda", listra: { tipo: "dupla", cor: "#e9fff0" },
  },
  {
    id: "fantasma", rotulo: "carros.fantasma",
    estilo: "hiper",
    pontos: 9000,
    paleta: montarPaleta({ h: 272, s: 78 }, 300),
    aerofolio: "nenhum", lanternas: "barra", listra: null,
  },
  {
    id: "noturno", rotulo: "carros.noturno",
    estilo: "furtivo",
    pontos: 13000,
    paleta: montarPaleta({ h: 220, s: 14, escuro: true }, 28),
    aerofolio: "baixo", lanternas: "redonda", listra: { tipo: "central", cor: "#ff8a1f" },
  },
];

function listarCarros() {
  return CARROS_JOGADOR;
}

function buscarCarro(id) {
  return CARROS_JOGADOR.find((carro) => carro.id === id) || null;
}

// -----------------------------------------------------
// CARROS LIBERADOS (prêmios por pontuação)
// -----------------------------------------------------

function lerCarrosLiberados() {
  const liberados = new Set([CARRO_PADRAO]);

  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE_DOS_CARROS_LIBERADOS));

    if (Array.isArray(lista)) lista.filter(buscarCarro).forEach((id) => liberados.add(id));
  } catch (erro) {
    // sem lista salva (ou armazenamento bloqueado): só o carro padrão
  }

  return liberados;
}

const idsLiberados = lerCarrosLiberados();

function carroLiberado(id) {
  return idsLiberados.has(id);
}

// O próximo carro a conquistar: o primeiro da lista que ainda está bloqueado (null = todos liberados)
function proximoCarroParaLiberar() {
  return CARROS_JOGADOR.find((carro) => !idsLiberados.has(carro.id)) || null;
}

function liberarCarro(id) {
  if (!buscarCarro(id)) return false;

  idsLiberados.add(id);

  try {
    localStorage.setItem(CHAVE_DOS_CARROS_LIBERADOS, JSON.stringify([...idsLiberados]));
  } catch (erro) {
    // sem armazenamento: o carro vale só nesta sessão
  }

  return true;
}

// -----------------------------------------------------
// ESCOLHA SALVA
// -----------------------------------------------------

function lerCarroSalvo() {
  try {
    const salvo = localStorage.getItem(CHAVE_DO_CARRO);
    return buscarCarro(salvo) && carroLiberado(salvo) ? salvo : CARRO_PADRAO;
  } catch (erro) {
    // Armazenamento bloqueado (navegação privada): vale o padrão nesta sessão
    return CARRO_PADRAO;
  }
}

let idDoCarroEscolhido = lerCarroSalvo();

function carroAtual() {
  return buscarCarro(idDoCarroEscolhido) || buscarCarro(CARRO_PADRAO);
}

// Escolhe o carro e grava. Retorna false se o id não existir ou o carro ainda estiver
// bloqueado (a escolha não muda).
function definirCarro(id) {
  if (!buscarCarro(id) || !carroLiberado(id)) return false;

  idDoCarroEscolhido = id;

  try {
    localStorage.setItem(CHAVE_DO_CARRO, id);
  } catch (erro) {
    // sem armazenamento: a escolha vale só nesta sessão
  }

  return true;
}
