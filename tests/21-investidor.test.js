// Investidor Idle: cartão, tela isolada e traduções.
const test = require("node:test");
const assert = require("node:assert/strict");
const { lerPasta } = require("./helpers/ler-pasta");
const { carregarJogo } = require("./helpers/carregar-jogo");
const fs = require("node:fs");
const path = require("node:path");

test("investidor idle — cartão na escolha dos jogos, tela própria isolada e jogo que só roda aberto", () => {
  const j = carregarJogo();
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const js = lerPasta("js/investidor/jogo");
  const clicar = (botao) => {
    botao.closest = () => botao;
    j.ouvintesDoDocumento.filter(([n]) => n === "click").forEach(([, fn]) => fn({ target: botao }));
  };

  assert.match(html, /id="hubInvestidorBtn"/);
  assert.match(html, /id="investidorScreen"[^>]*class="investidor-tela hidden"/);
  assert.match(html, /js\/investidor\/jogo\/abrir\.js\?v=/);

  // sem Shadow DOM no ambiente de teste, abrir não quebra nem mostra a tela
  assert.equal(j.avaliar('typeof abrirInvestidor + "," + typeof fecharInvestidor + "," + typeof iniciarInvestidor'), "function,function,function");
  j.elementos.investidorScreen.classList.add("hidden");
  j.avaliar("abrirInvestidor()");
  clicar(j.elementos.investidorOpcoesBtn);
  assert.equal(j.elementos.optionsScreen.dataset.contexto, "geral");

  // isolado: Shadow DOM, relógio só enquanto aberto, som geral do projeto, ranking sem serviço é inofensivo
  assert.match(js, /attachShadow\(\{ mode: "open" \}\)/);
  assert.match(js, /clearInterval\(inv_timer\)/);
  assert.match(js, /gerenciadorAudio\.obterPreferenciaSom\(\)/);
  assert.match(js, /if\(!window\.claude\|\|!claude\.use\)return/);
  assert.match(js, /jogo-investimentos-v1/);
});

test("investidor idle — todo texto do jogo tem tradução em inglês e espanhol e o quiz segue a mesma ordem", () => {
  const vm = require("node:vm");
  const raiz = path.join(__dirname, "..", "js", "investidor");
  const ler = (r) => fs.readFileSync(path.join(raiz, r), "utf8");
  const ctx = {};

  vm.createContext(ctx);
  ["idiomas/nucleo.js", "idiomas/en/jogo.js", "idiomas/en/quiz.js", "idiomas/es/jogo.js", "idiomas/es/quiz.js",
    "dados/ativos.js", "dados/mercado.js", "dados/quiz.js", "dados/dicas.js"]
    .forEach((r) => vm.runInContext(ler(r).replace(/^const /gm, "var "), ctx));

  const chaves = new Set();
  const literais = (trecho) => [...trecho.matchAll(/'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"/g)].map((m) => (m[1] !== undefined ? m[1] : m[2]));
  const tem = (s) => /[A-Za-zÀ-ú]/.test(s) && !/^×\d+$/.test(s);
  const js = lerPasta("js/investidor/jogo").replace(/inv_(T|log)\(/g, "$1(");
  const modelo = ler("interface/modelo.js");

  // T(...) do jogo: todas as strings do primeiro argumento
  for (let i = js.indexOf("T("); i >= 0; i = js.indexOf("T(", i + 1)) {
    if (/\w/.test(js[i - 1] || " ")) continue;

    let prof = 1, j = i + 2;

    for (; j < js.length && prof > 0; j++) {
      const c = js[j];

      if (c === "'" || c === '"') { j++; while (js[j] !== c) { if (js[j] === "\\") j++; j++; } continue; }
      if ("([{".includes(c)) prof++;
      else if (")]}".includes(c)) { prof--; if (prof === 0) break; }
      else if (c === "," && prof === 1) break;
    }

    literais(js.slice(i + 2, j)).filter(tem).forEach((s) => chaves.add(s.replace(/\\'/g, "'")));
  }

  for (const m of js.matchAll(/log\('([^']*)','([^']*)'/g)) { chaves.add(m[1]); chaves.add(m[2]); }
  for (const m of js.matchAll(/\{id:'a\d+',n:'((?:\\.|[^'\\])*)'/g)) chaves.add(m[1]);
  for (const m of js.matchAll(/\{t:'((?:\\.|[^'\\])*)',ok:/g)) chaves.add(m[1]);
  for (const m of modelo.matchAll(/>([^<>`]+)</g)) if (tem(m[1].trim())) chaves.add(m[1].trim());
  for (const m of modelo.matchAll(/(?:aria-label|placeholder)="([^"]+)"/g)) chaves.add(m[1]);
  ctx.INVESTIDOR_ATIVOS.forEach((a) => chaves.add(a.n));
  ctx.INVESTIDOR_MELHORIAS.forEach((u) => { chaves.add(u.n); chaves.add(u.d); });
  ctx.INVESTIDOR_MERCADO.forEach((m) => { chaves.add(m.n); chaves.add(m.risk); chaves.add(m.d); });
  ctx.INVESTIDOR_DIVERSIFICACAO.forEach((d) => chaves.add(d.n));
  ctx.INVESTIDOR_IMPREVISTOS.concat(ctx.INVESTIDOR_DICAS).forEach((t) => chaves.add(t));
  chaves.delete("R$ 0");
  chaves.delete("💼 Trabalhar (+R$ 1)"); // vem do jogo na hora (update), traduzido por {v}

  assert.ok(chaves.size > 200, `poucas chaves achadas: ${chaves.size}`);

  ["en", "es"].forEach((l) => {
    const tabela = ctx.INVESTIDOR_TEXTOS[l];
    const faltam = [...chaves].filter((c) => !Object.prototype.hasOwnProperty.call(tabela, c));

    assert.deepEqual(faltam, [], `sem tradução em ${l}`);

    // o quiz traduzido tem as mesmas perguntas, na mesma ordem (2 respostas erradas cada)
    assert.equal(tabela.quiz.length, ctx.INVESTIDOR_PERGUNTAS.length);
    tabela.quiz.forEach((q, i) => {
      assert.equal(q.w.length, ctx.INVESTIDOR_PERGUNTAS[i].w.length, `${l} pergunta ${i}`);
      assert.ok(q.q && q.c && q.e, `${l} pergunta ${i} incompleta`);
    });
  });

  // a função de tradução: troca {valores} e cai no português se faltar
  assert.equal(vm.runInContext('investidorT("Missão {n} concluída", { n: 3 })', ctx), "Missão 3 concluída");
  assert.equal(vm.runInContext('investidorT("texto sem tradução")', ctx), "texto sem tradução");
  assert.match(js, /aoMudarIdioma\(inv_mudouIdioma\)/);
});
