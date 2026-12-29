// Tela de carregamento: os scripts só são baixados pelo carregador (poucos por vez, com nova tentativa) e rodam em ordem
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const RAIZ = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(RAIZ, "index.html"), "utf8");
const ARQUIVOS_DO_CARREGADOR = ["carregador.js", "carregador-rede.js", "carregador-rodar.js"];
const codigo = ARQUIVOS_DO_CARREGADOR.map((a) => fs.readFileSync(path.join(RAIZ, "js/inicio", a), "utf8")).join("\n");

test("index.html — todos os scripts do jogo levam type=text/x-jogo (o navegador não baixa tudo de uma vez); só o carregador (3 arquivos) é comum", () => {
  const tags = [...html.matchAll(/<script\b[^>]*\ssrc="([^"?]+)[^>]*>/g)];
  const comuns = tags.filter((m) => !/type="text\/x-jogo"/.test(m[0])).map((m) => m[1]);

  assert.deepEqual(comuns, ARQUIVOS_DO_CARREGADOR.map((a) => "js/inicio/" + a));
  assert.ok(tags.length > 200);
});

test("index.html — a tela de carregamento existe, antes do jogo, sem texto fixo (o carregador escreve) e com botão de tentar de novo", () => {
  assert.ok(html.indexOf('id="telaCarregando"') > 0 && html.indexOf('id="telaCarregando"') < html.indexOf('id="game-container"'));
  for (const id of ["carregandoBarra", "carregandoTexto", "carregandoErro", "carregandoTentar"]) assert.match(html, new RegExp(`id="${id}"`));
  assert.ok(html.indexOf("js/inicio/carregador-rodar.js") < html.indexOf("js/inicio/versao.js"));
});

// Ambiente mínimo: document com a lista de scripts, fetch simulado (com falhas combinadas) e registro da ordem de execução
function simular({ falhasPorUrl = {}, protocolo = "https:", total = 40, pacotes = null, textoDoPacote = null } = {}) {
  const urls = Array.from({ length: total }, (_, i) => `js/f${i}.js?v=1`);
  const executados = [];
  const pedidos = {};
  let emAndamento = 0;
  let maxSimultaneos = 0;
  const elementos = { telaCarregando: { classList: { add() {} }, remove() {} }, carregandoBarra: { style: {} }, carregandoTexto: {}, carregandoErro: {}, carregandoTentar: {} };
  const timers = [];
  const pacoteDe = (url) => {
    const k = pacotes.findIndex((p) => p.arquivo === url);
    const antes = pacotes.slice(0, k).reduce((s, p) => s + p.n, 0);
    return urls.slice(antes, antes + pacotes[k].n).map((u) => `//@@ARQUIVO ${u.split("?")[0]}\n// ${u}\n`).join("");
  };
  const arranque = [];

  const document = {
    readyState: "loading",
    head: { appendChild: (el) => { if (el.text) executados.push(el.text.split("\n")[0]); } },
    querySelectorAll: () => urls.map((u) => ({ getAttribute: () => u })),
    getElementById: (id) => (id === "pacotesDoJogo" && pacotes ? { textContent: JSON.stringify({ pacotes }) } : elementos[id] || null),
    createElement: () => ({ remove() {} }),
    addEventListener: (nome, fn) => { arranque.push(fn); },
  };

  const contexto = {
    document, console: { error: (...a) => { if (process.env.DEPURAR) console.log(...a); }, warn() {} }, navigator: { language: "pt-BR" }, localStorage: { getItem: () => null },
    location: { protocol: protocolo, reload() {} },
    setTimeout: (fn) => { timers.push(fn); fn(); return 0; },
    fetch: async (url) => {
      pedidos[url] = (pedidos[url] || 0) + 1;
      emAndamento++;
      maxSimultaneos = Math.max(maxSimultaneos, emAndamento);
      await Promise.resolve();
      emAndamento--;
      if (pedidos[url] <= (falhasPorUrl[url] || 0)) return { ok: false, status: 503 };
      if (url.startsWith("pacotes/")) return { ok: true, text: async () => (textoDoPacote ? textoDoPacote(url) : pacoteDe(url)) };
      return { ok: true, text: async () => `// ${url}` };
    },
  };
  vm.createContext(contexto);
  vm.runInContext(codigo + "\nthis.__estado = estadoDoCarregador;", contexto);
  contexto.__fim = arranque[0]();     // o DOMContentLoaded do navegador

  return { contexto, urls, executados, pedidos, elementos, maximo: () => maxSimultaneos };
}

test("carregador — baixa poucos arquivos por vez e roda todos na ordem do index.html", async () => {
  const s = simular();
  await s.contexto.__fim;

  assert.equal(s.executados.length, s.urls.length);
  assert.deepEqual(s.executados, s.urls.map((u) => `// ${u}`));
  assert.ok(s.maximo() <= 6, `simultâneos: ${s.maximo()}`);
  assert.equal(s.contexto.__estado.baixados, s.urls.length);
  assert.equal(s.elementos.carregandoBarra.style.width, "100%");
});

test("carregador — tenta de novo um arquivo que falhou e segue em frente", async () => {
  const s = simular({ falhasPorUrl: { "js/f7.js?v=1": 2 } });
  await s.contexto.__fim;

  assert.equal(s.pedidos["js/f7.js?v=1"], 3);
  assert.equal(s.executados.length, s.urls.length);
  assert.equal(s.elementos.carregandoTentar.hidden, undefined, "sem falha final não aparece o botão");
});

test("carregador — se um arquivo nunca chega, NÃO roda nada pela metade: mostra o arquivo e o botão tentar de novo", async () => {
  const s = simular({ falhasPorUrl: { "js/f3.js?v=1": 99 } });
  await s.contexto.__fim;

  assert.equal(s.executados.length, 0, "nenhum script roda se faltar arquivo");
  assert.equal(s.pedidos["js/f3.js?v=1"], 4);
  assert.match(s.elementos.carregandoErro.textContent, /js\/f3\.js/);
  assert.equal(s.elementos.carregandoTentar.hidden, false);
  assert.equal(s.elementos.carregandoTentar.textContent, "TENTAR DE NOVO");
});

test("carregador — fora de um navegador de verdade (sem lista de scripts) não faz nada", () => {
  const contexto = { document: { readyState: "complete", querySelectorAll: () => [] }, navigator: {}, location: {}, setTimeout, console };
  vm.createContext(contexto);
  assert.doesNotThrow(() => vm.runInContext(codigo, contexto));
});

const PACOTES_4 = [10, 10, 10, 10].map((n, i) => ({ arquivo: `pacotes/pacote-${i + 1}.js?v=1`, n }));

test("carregador — com pacotes baixa só os pacotes (não os 40 arquivos) e roda tudo na ordem", async () => {
  const s = simular({ pacotes: PACOTES_4 });
  await s.contexto.__fim;

  assert.deepEqual(Object.keys(s.pedidos), PACOTES_4.map((p) => p.arquivo));
  assert.deepEqual(s.executados, s.urls.map((u) => `// ${u}`));
  assert.equal(s.elementos.carregandoBarra.style.width, "100%");
});

test("carregador — pacote que não bate com o index.html (desatualizado) é ignorado: baixa arquivo por arquivo", async () => {
  const s = simular({ pacotes: PACOTES_4, textoDoPacote: (url) => `//@@ARQUIVO js/outro.js\n// ${url}\n` });
  await s.contexto.__fim;

  assert.equal(s.executados.length, s.urls.length);
  assert.ok(s.urls.every((u) => s.pedidos[u] === 1), "cada arquivo foi pedido uma vez");
});

test("carregador — pacote que não existe (404) cai para os arquivos um a um, sem esperar tentativas à toa", async () => {
  const s = simular({ pacotes: PACOTES_4, falhasPorUrl: { "pacotes/pacote-2.js?v=1": 99 } });
  await s.contexto.__fim;

  assert.equal(s.executados.length, s.urls.length);
  assert.ok(s.pedidos["pacotes/pacote-2.js?v=1"] <= 2);
  assert.deepEqual(s.executados, s.urls.map((u) => `// ${u}`));
});

test("carregador — lista de pacotes que não cobre todos os scripts é ignorada", async () => {
  const s = simular({ pacotes: [{ arquivo: "pacotes/pacote-1.js?v=1", n: 5 }] });
  await s.contexto.__fim;

  assert.equal(s.pedidos["pacotes/pacote-1.js?v=1"], undefined);
  assert.equal(s.executados.length, s.urls.length);
});

test("pronto.js continua sendo o último script a rodar e libera o menu (a tela de carregamento some depois)", () => {
  assert.match(codigo, /carregadorEsconder\(\)/);
  assert.match(fs.readFileSync(path.join(RAIZ, "js/inicio/pronto.js"), "utf8"), /classList\.remove\("carregando"\)/);
});
