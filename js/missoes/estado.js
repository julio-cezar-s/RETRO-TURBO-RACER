// js/missoes/estado.js
// Missões do dia, estrelas e dias seguidos, salvos no navegador (chave retroTurboMissions).
//
// O dia é o do relógio do aparelho. Ao virar o dia as missões são sorteadas de novo (com uma
// semente feita da data: mesmo dia → mesmas missões); estrelas e dias seguidos continuam.
// Dias seguidos = dias consecutivos em que as 3 missões foram cumpridas.

const CHAVE_DAS_MISSOES = "retroTurboMissions";

// "2026-12-05" no relógio local
function chaveDoDia(data = new Date()) {
  const dois = (n) => String(n).padStart(2, "0");
  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`;
}

function chaveDeOntem(data = new Date()) {
  const ontem = new Date(data.getFullYear(), data.getMonth(), data.getDate() - 1);
  return chaveDoDia(ontem);
}

// Sorteio com semente (mulberry32), independente de Math.random
function sorteadorComSemente(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);

  let estado = h >>> 0;

  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function embaralharComSemente(lista, sorteio) {
  const copia = [...lista];

  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(sorteio() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }

  return copia;
}

// As missões de um dia: tipos diferentes, com as dificuldades fácil, média e difícil misturadas
function sortearMissoesDoDia(dia) {
  const sorteio = sorteadorComSemente(`retro-turbo-racer:${dia}`);
  const tipos = embaralharComSemente(Object.keys(MISSOES.tipos), sorteio).slice(0, MISSOES.quantidade);
  const niveis = embaralharComSemente([0, 1, 2], sorteio);

  return tipos
    .map((id, i) => ({
      id,
      nivel: niveis[i],
      meta: MISSOES.tipos[id].metas[niveis[i]],
      estrelas: MISSOES.estrelas[niveis[i]],
      progresso: 0,
      concluida: false,
    }))
    .sort((a, b) => a.nivel - b.nivel);
}

// Estado vivo
const missoes = {
  dia: "",
  lista: [],
  estrelas: 0,
  sequencia: 0,
  ultimoDiaCompleto: null,
};

function missaoValida(m) {
  return m && MISSOES.tipos[m.id] && Number.isFinite(m.meta) && Number.isFinite(m.progresso) && typeof m.concluida === "boolean"
    && [0, 1, 2].includes(m.nivel);
}

function lerMissoesSalvas() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_DAS_MISSOES));

    if (salvo && typeof salvo === "object") {
      missoes.estrelas = Number.isFinite(salvo.estrelas) ? Math.max(0, Math.floor(salvo.estrelas)) : 0;
      missoes.sequencia = Number.isFinite(salvo.sequencia) ? Math.max(0, Math.floor(salvo.sequencia)) : 0;
      missoes.ultimoDiaCompleto = typeof salvo.ultimoDiaCompleto === "string" ? salvo.ultimoDiaCompleto : null;

      if (typeof salvo.dia === "string" && Array.isArray(salvo.lista) && salvo.lista.length === MISSOES.quantidade && salvo.lista.every(missaoValida)) {
        missoes.dia = salvo.dia;
        missoes.lista = salvo.lista;
      }
    }
  } catch (erro) {
    // sem nada salvo (ou armazenamento bloqueado): começa do zero
  }
}

function salvarMissoes() {
  try {
    localStorage.setItem(CHAVE_DAS_MISSOES, JSON.stringify({
      dia: missoes.dia,
      lista: missoes.lista,
      estrelas: missoes.estrelas,
      sequencia: missoes.sequencia,
      ultimoDiaCompleto: missoes.ultimoDiaCompleto,
    }));
  } catch (erro) {
    // sem armazenamento: as missões valem só nesta sessão
  }
}

// Garante as missões do dia de hoje (sorteia se o dia virou). Retorna true se sorteou novas.
function garantirMissoesDeHoje(agora = new Date()) {
  const hoje = chaveDoDia(agora);

  if (missoes.dia === hoje && missoes.lista.length === MISSOES.quantidade) return false;

  missoes.dia = hoje;
  missoes.lista = sortearMissoesDoDia(hoje);
  // Não grava aqui: o sorteio é sempre o mesmo para o mesmo dia; só o progresso precisa ser salvo

  return true;
}

// Dias seguidos que valem hoje: a sequência se perde se ontem não foi completo
function sequenciaAtual(agora = new Date()) {
  const ultimo = missoes.ultimoDiaCompleto;

  return ultimo === chaveDoDia(agora) || ultimo === chaveDeOntem(agora) ? missoes.sequencia : 0;
}

function missoesConcluidas() {
  return missoes.lista.filter((m) => m.concluida).length;
}

lerMissoesSalvas();
garantirMissoesDeHoje();
