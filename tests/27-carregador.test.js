// Tela de carregamento: os scripts só são baixados pelo carregador (poucos por vez, com nova tentativa) e rodam em ordem
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const RAIZ = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(RAIZ, "index.html"), "utf8");
const codigo = fs.readFileSync(path.join(RAIZ, "js/inicio/carregador.js"), "utf8");

test("index.html — todos os scripts do jogo levam type=text/x-jogo (o navegador não baixa tudo de uma vez); só o carregador é comum", () => {
  const tags = [...html.matchAll(/<script\b[^>]*\ssrc="([^"?]+)[^>]*>/g)];
  const comuns = tags.filter((m) => !/type="text\/x-jogo"/.test(m[0])).map((m) => m[1]);

  assert.deepEqual(comuns, ["js/inicio/carregador.js"]);
  assert.ok(tags.length > 200);
});

test("index.html — a tela de carregamento existe, antes do jogo, sem texto fixo (o carregador escreve) e com botão de tentar de novo", () => {
  assert.ok(html.indexOf('id="telaCarregando"') > 0 && html.indexOf('id="telaCarregando"') < html.indexOf('id="game-container"'));
  for (const id of ["carregandoBarra", "carregandoTexto", "carregandoErro", "carregandoTentar"]) assert.match(html, new RegExp(`id="${id}"`));
  assert.ok(html.indexOf("js/inicio/carregador.js") < html.indexOf("js/inicio/versao.js"));
});

// Ambiente mínimo: document com a lista de scripts, fetch simulado (com falhas combinadas) e registro da ordem de execução
function simular({ falhasPorUrl = {}, protocolo = "https:", total = 40 } = {}) {
  const urls = Array.from({ length: total }, (_, i) => `js/f${i}.js?v=1`);
  const executados = [];
  const pedidos = {};
  let emAndamento = 0;
  let maxSimultaneos = 0;
  const elementos = { telaCarregando: { classList: { add() {} }, remove() {} }, carregandoBarra: { style: {} }, carregandoTexto: {}, carregandoErro: {}, carregandoTentar: {} };
  const timers = [];
  const arranque = [];

  const document = {
    readyState: "loading",
    head: { appendChild: (el) => { if (el.text) executados.push(el.text.split("\n")[0]); } },
    querySelectorAll: () => urls.map((u) => ({ getAttribute: () => u })),
    getElementById: (id) => elementos[id] || null,
    createElement: () => ({ remove() {} }),
    addEventListener: (nome, fn) => { arranque.push(fn); },
  };

  const contexto = {
    document, console: { error() {} }, navigator: { language: "pt-BR" }, localStorage: { getItem: () => null },
    location: { protocol: protocolo, reload() {} },
    setTimeout: (fn) => { timers.push(fn); fn(); return 0; },
    fetch: async (url) => {
      pedidos[url] = (pedidos[url] || 0) + 1;
      emAndamento++;
      maxSimultaneos = Math.max(maxSimultaneos, emAndamento);
      await Promise.resolve();
      emAndamento--;
      if (pedidos[url] <= (falhasPorUrl[url] || 0)) return { ok: false, status: 503 };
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

test("pronto.js continua sendo o último script a rodar e libera o menu (a tela de carregamento some depois)", () => {
  assert.match(codigo, /carregadorEsconder\(\)/);
  assert.match(fs.readFileSync(path.join(RAIZ, "js/inicio/pronto.js"), "utf8"), /classList\.remove\("carregando"\)/);
});
