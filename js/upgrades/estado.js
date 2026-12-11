/* js/upgrades/estado.js
   Oficina (4.5.0): moedas e upgrades de cada carro, salvos no navegador (chave retroTurboGarage).

   Formato salvo:
     { moedas: 120, carros: { rubro: { motor: 2, pneus: 0, velocidade: 1,
                                       pintura: "gelo", roda: "padrao", neon: "nenhum",
                                       comprados: { pintura: ["original", "gelo"], roda: [...], neon: [...] } } } }

   Tudo o que vem do armazenamento é conferido: valores quebrados voltam ao padrão, nunca travam o jogo.
   Os efeitos nos sistemas do jogo são lidos por efeitoDeUpgrade(nome) (carro escolhido no momento).
*/

const CHAVE_DA_OFICINA = "retroTurboGarage";

const CATEGORIAS_DE_APARENCIA = ["pintura", "roda", "neon"];
const TIPOS_DE_UPGRADE = ["motor", "pneus", "velocidade"];

const oficina = { moedas: 0, carros: {} };

function opcoesDaAparencia(categoria) {
  return UPGRADES.aparencia[categoria]?.opcoes || [];
}

function opcaoDeAparencia(categoria, id) {
  return opcoesDaAparencia(categoria).find((o) => o.id === id) || null;
}

function dadosPadraoDoCarro() {
  const dados = { motor: 0, pneus: 0, velocidade: 0, comprados: {} };

  CATEGORIAS_DE_APARENCIA.forEach((cat) => {
    const primeira = opcoesDaAparencia(cat)[0].id;

    dados[cat] = primeira;
    dados.comprados[cat] = [primeira];
  });

  return dados;
}

// Conserta o que veio do armazenamento (número fora da faixa, opção que não existe, lista quebrada...)
function sanearDadosDoCarro(bruto) {
  const dados = dadosPadraoDoCarro();
  if (!bruto || typeof bruto !== "object") return dados;

  TIPOS_DE_UPGRADE.forEach((tipo) => {
    const n = Math.floor(Number(bruto[tipo]));

    if (Number.isFinite(n)) dados[tipo] = Math.max(0, Math.min(UPGRADES.niveisMaximos, n));
  });

  CATEGORIAS_DE_APARENCIA.forEach((cat) => {
    const lista = Array.isArray(bruto.comprados?.[cat]) ? bruto.comprados[cat] : [];

    lista.filter((id) => opcaoDeAparencia(cat, id)).forEach((id) => {
      if (!dados.comprados[cat].includes(id)) dados.comprados[cat].push(id);
    });

    if (opcaoDeAparencia(cat, bruto[cat]) && dados.comprados[cat].includes(bruto[cat])) dados[cat] = bruto[cat];
  });

  return dados;
}

function lerOficina() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_DA_OFICINA));
    if (!salvo || typeof salvo !== "object") return;

    const moedas = Math.floor(Number(salvo.moedas));
    oficina.moedas = Number.isFinite(moedas) && moedas > 0 ? moedas : 0;

    Object.keys(salvo.carros || {}).forEach((id) => {
      if (buscarCarro(id)) oficina.carros[id] = sanearDadosDoCarro(salvo.carros[id]);
    });
  } catch (erro) {
    // Sem dados salvos (ou armazenamento bloqueado): oficina zerada nesta sessão
  }
}

function salvarOficina() {
  try {
    localStorage.setItem(CHAVE_DA_OFICINA, JSON.stringify(oficina));
  } catch (erro) {
    // Sem armazenamento: vale só nesta sessão
  }
}

lerOficina();

// -----------------------------------------------------
// MOEDAS
// -----------------------------------------------------

function moedasDisponiveis() {
  return oficina.moedas;
}

function ganharMoedas(quantidade) {
  const n = Math.floor(quantidade);
  if (!(n > 0)) return 0;

  oficina.moedas += n;
  salvarOficina();

  return n;
}

// -----------------------------------------------------
// DADOS DE CADA CARRO
// -----------------------------------------------------

function dadosDoCarro(id = idDoCarroEscolhido) {
  if (!buscarCarro(id)) return dadosPadraoDoCarro();

  if (!oficina.carros[id]) oficina.carros[id] = dadosPadraoDoCarro();

  return oficina.carros[id];
}

// -----------------------------------------------------
// UPGRADES DE DESEMPENHO
// -----------------------------------------------------

function nivelDoUpgrade(id, tipo) {
  return TIPOS_DE_UPGRADE.includes(tipo) ? dadosDoCarro(id)[tipo] : 0;
}

// Preço do próximo nível; null se já está no máximo (ou o tipo não existe)
function custoDoProximoNivel(id, tipo) {
  if (!TIPOS_DE_UPGRADE.includes(tipo)) return null;

  const nivel = nivelDoUpgrade(id, tipo);

  return nivel >= UPGRADES.niveisMaximos ? null : UPGRADES.custos[nivel];
}

// Compra o próximo nível. Devolve { ok, motivo }: motivo = "invalido" | "maximo" | "saldo"
function melhorarUpgrade(id, tipo) {
  if (!buscarCarro(id) || !carroLiberado(id) || !TIPOS_DE_UPGRADE.includes(tipo)) return { ok: false, motivo: "invalido" };

  const custo = custoDoProximoNivel(id, tipo);

  if (custo === null) return { ok: false, motivo: "maximo" };
  if (oficina.moedas < custo) return { ok: false, motivo: "saldo" };

  oficina.moedas -= custo;
  dadosDoCarro(id)[tipo] += 1;
  salvarOficina();

  return { ok: true, nivel: dadosDoCarro(id)[tipo] };
}

// Fatores de jogo de um carro: 1 + nível × efeito de cada upgrade. Sem upgrades = EFEITOS_BASE.
function efeitosDoCarro(id) {
  const efeitos = { ...EFEITOS_BASE };

  TIPOS_DE_UPGRADE.forEach((tipo) => {
    const nivel = nivelDoUpgrade(id, tipo);
    const porNivel = UPGRADES.tipos[tipo].porNivel;

    Object.keys(porNivel).forEach((nome) => {
      efeitos[nome] += nivel * porNivel[nome];
    });
  });

  return efeitos;
}

// Fator em vigor para o carro ESCOLHIDO (é o que os sistemas do jogo consultam)
function efeitoDeUpgrade(nome) {
  const valor = efeitosDoCarro(idDoCarroEscolhido)[nome];

  return Number.isFinite(valor) ? valor : 1;
}

// -----------------------------------------------------
// APARÊNCIA
// -----------------------------------------------------

function aparenciaComprada(id, categoria, opcao) {
  return dadosDoCarro(id).comprados[categoria]?.includes(opcao) === true;
}

function aparenciaEmUso(id, categoria) {
  return dadosDoCarro(id)[categoria];
}

// Preço de uma opção: 0 se já é do jogador ou é de graça
function precoDaAparencia(id, categoria, opcao) {
  const o = opcaoDeAparencia(categoria, opcao);

  if (!o || aparenciaComprada(id, categoria, opcao)) return 0;

  return o.preco !== undefined ? o.preco : UPGRADES.aparencia[categoria].preco;
}

// Compra uma opção de aparência (não a coloca no carro). Devolve { ok, motivo }
function comprarAparencia(id, categoria, opcao) {
  if (!buscarCarro(id) || !carroLiberado(id) || !CATEGORIAS_DE_APARENCIA.includes(categoria) || !opcaoDeAparencia(categoria, opcao)) {
    return { ok: false, motivo: "invalido" };
  }

  if (aparenciaComprada(id, categoria, opcao)) return { ok: false, motivo: "ja" };

  const preco = precoDaAparencia(id, categoria, opcao);

  if (oficina.moedas < preco) return { ok: false, motivo: "saldo" };

  oficina.moedas -= preco;
  dadosDoCarro(id).comprados[categoria].push(opcao);
  salvarOficina();

  return { ok: true };
}

// Coloca no carro uma opção JÁ COMPRADA
function usarAparencia(id, categoria, opcao) {
  if (!buscarCarro(id) || !CATEGORIAS_DE_APARENCIA.includes(categoria) || !aparenciaComprada(id, categoria, opcao)) {
    return { ok: false, motivo: "invalido" };
  }

  dadosDoCarro(id)[categoria] = opcao;
  salvarOficina();

  return { ok: true };
}

// -----------------------------------------------------
// MOEDAS DA PARTIDA
// -----------------------------------------------------

let moedasPagasNaPartida = 0;      // já creditadas nesta partida (a continuação não paga duas vezes)

function reiniciarMoedasDaPartida() {
  moedasPagasNaPartida = 0;
}

// Total que a partida em andamento já vale (cresce com pontos e missões cumpridas)
function moedasDaPartida() {
  const m = UPGRADES.moedas;
  const missoesCumpridas = typeof missoesCumpridasNaPartida === "number" ? missoesCumpridasNaPartida : 0;
  const base = Math.floor(gameState.score / m.pontosPorMoeda) + missoesCumpridas * m.porMissao;

  return Math.floor(base * efeitoDeUpgrade("bonusDeMoedas"));
}

// Credita o que ainda não foi pago. Pode ser chamada várias vezes (batida, continuar e bater de
// novo, sair para o menu): paga só a diferença. Devolve quantas moedas entraram agora.
function concederMoedasDaPartida() {
  const devido = moedasDaPartida() - moedasPagasNaPartida;
  if (devido <= 0) return 0;

  moedasPagasNaPartida += devido;
  ganharMoedas(devido);

  return devido;
}

// Linha no resumo do Game Over
function resumoDeMoedas() {
  return moedasPagasNaPartida > 0 ? traduzir("oficina.resumo", { n: moedasPagasNaPartida }) : "";
}
