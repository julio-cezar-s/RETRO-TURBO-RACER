// js/tela-inicial/efeitos-visuais.js
// Opção "Efeitos visuais" (4.65.0): um só ajuste para os efeitos de realismo dos seis jogos.
//   completo  = tudo ligado (padrão)
//   reduzido  = câmera parada e só 25% das partículas (igual ao "reduzir movimento" do aparelho)
//   desligado = nenhum efeito de realismo (o jogo fica como antes de existirem)
// O nível fica em localStorage, na chave "retroTurboOptions" (campo "effects"), junto das outras opções.
// Cada jogo pergunta por efeitosReduzido() / efeitosDesligados() antes de desenhar os seus efeitos.

const EFEITOS_NIVEIS = ["completo", "reduzido", "desligado"];

// Cache da leitura (o jogo pergunta a cada quadro).
let efeitosCache = { nivel: "completo", movimento: false, lidoEm: -9999 };

// Próximo nível na ordem completo → reduzido → desligado → completo. Valor inválido volta ao começo.
function efeitosProximoNivel(nivel) {
  const i = EFEITOS_NIVEIS.indexOf(nivel);

  return EFEITOS_NIVEIS[(i + 1) % EFEITOS_NIVEIS.length];
}

// Nível vindo das opções salvas; qualquer coisa fora da lista vira "completo".
function efeitosNivelDasOpcoes(opcoes) {
  return opcoes && EFEITOS_NIVEIS.includes(opcoes.effects) ? opcoes.effects : "completo";
}

// Lê o nível salvo e o pedido de "reduzir movimento" do aparelho (com cache de meio segundo).
function efeitosLer() {
  const agora = typeof performance !== "undefined" ? performance.now() : Date.now();

  if (agora - efeitosCache.lidoEm > 400) {
    let nivel = "completo";
    let movimento = false;

    try {
      nivel = efeitosNivelDasOpcoes(JSON.parse(localStorage.getItem("retroTurboOptions")));
    } catch (erro) {
      nivel = "completo";
    }

    try {
      movimento = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (erro) {
      movimento = false;
    }

    efeitosCache = { nivel, movimento, lidoEm: agora };
  }

  return efeitosCache;
}

// Nível atual: "completo", "reduzido" ou "desligado".
function efeitosNivel() {
  return efeitosLer().nivel;
}

// true se os efeitos devem ser suaves (nível reduzido, ou o aparelho pediu para reduzir movimento).
function efeitosReduzido() {
  const e = efeitosLer();

  return e.nivel !== "completo" || e.movimento;
}

// true se nenhum efeito de realismo deve ser desenhado.
function efeitosDesligados() {
  return efeitosLer().nivel === "desligado";
}

// Chamado pelas opções depois de salvar: vale já no próximo quadro.
function invalidarCacheDeEfeitos() {
  efeitosCache.lidoEm = -9999;
}
