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

  return e.nivel !== "completo" || e.movimento || efeitosAuto.ativo;
}

// true se nenhum efeito de realismo deve ser desenhado.
function efeitosDesligados() {
  return efeitosLer().nivel === "desligado";
}

// ----- Proteção automática (4.66.0) -----
// Se o aparelho não dá conta (quadros lentos por alguns segundos) com os efeitos completos, passa sozinho para "reduzido"
// só nesta sessão: a opção salva não muda. Mede o tempo entre quadros com o próprio requestAnimationFrame da página.

const EFEITOS_AUTO = {
  amostras: 120, // quadros medidos (~2 s a 60 fps)
  limiteMs: 42, // mediana acima disso (menos de ~24 fps) conta como lento
  pausaMs: 250, // intervalos maiores que isso são aba em segundo plano, não lentidão
};

let efeitosAuto = { ativo: false, amostras: [], ultimo: 0, rodando: false };

// Decide, a partir de intervalos entre quadros (ms), se o aparelho está lento. Precisa da janela cheia.
function efeitosDecidirAuto(amostras) {
  if (!Array.isArray(amostras) || amostras.length < EFEITOS_AUTO.amostras) return false;

  const ordenadas = amostras.slice().sort((a, b) => a - b);
  const mediana = ordenadas[Math.floor(ordenadas.length / 2)];

  return mediana > EFEITOS_AUTO.limiteMs;
}

// Recebe o instante de cada quadro; guarda o intervalo e liga a proteção quando a janela mostra lentidão.
function efeitosAmostrar(agora) {
  if (efeitosAuto.ativo) return;

  const dt = agora - efeitosAuto.ultimo;

  efeitosAuto.ultimo = agora;

  if (dt <= 0 || dt > EFEITOS_AUTO.pausaMs) {
    efeitosAuto.amostras.length = 0; // aba voltou do segundo plano: recomeça a medir

    return;
  }

  efeitosAuto.amostras.push(dt);

  if (efeitosAuto.amostras.length > EFEITOS_AUTO.amostras) efeitosAuto.amostras.shift();

  // só conta como lento enquanto algum jogo está na tela (no menu o custo é outro)
  if (efeitosDecidirAuto(efeitosAuto.amostras) && efeitosJogoNaTela()) efeitosAuto.ativo = true;
}

// Algum jogo está aberto? A Corrida conta só com partida em andamento (o canvas dela existe mesmo no menu);
// os outros jogos contam quando a tela perde a classe "hidden".
function efeitosJogoNaTela() {
  if (typeof document === "undefined") return false;

  if (typeof partidaAtiva === "function" && partidaAtiva()) return true;

  const ids = ["tiroScreen", "defesaScreen", "investidorScreen", "labirintoScreen", "ruaScreen"];

  return ids.some((id) => {
    const el = document.getElementById(id);

    return !!el && !(el.classList && el.classList.contains("hidden"));
  });
}

// Liga o medidor (uma vez). Não faz nada sem requestAnimationFrame (testes).
function efeitosIniciarMedidor() {
  if (efeitosAuto.rodando || typeof requestAnimationFrame !== "function") return;

  efeitosAuto.rodando = true;

  const quadro = (agora) => {
    efeitosAmostrar(agora);
    requestAnimationFrame(quadro);
  };

  requestAnimationFrame(quadro);
}

// A proteção automática já entrou nesta sessão?
function efeitosAutomaticoAtivo() {
  return efeitosAuto.ativo;
}

// Chamado pelas opções depois de salvar: vale já no próximo quadro.
function invalidarCacheDeEfeitos() {
  efeitosCache.lidoEm = -9999;
}
