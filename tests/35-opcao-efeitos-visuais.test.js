// Versão 4.65.0 — opção "Efeitos visuais" (completo / reduzido / desligado) que vale para os seis jogos.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { carregarJogo } = require("./helpers/carregar-jogo");

test("níveis — ciclo completo → reduzido → desligado → completo e valor inválido volta ao começo", () => {
  const j = carregarJogo();
  const prox = j.avaliar("efeitosProximoNivel");

  assert.equal(prox("completo"), "reduzido");
  assert.equal(prox("reduzido"), "desligado");
  assert.equal(prox("desligado"), "completo");
  assert.equal(prox("qualquer coisa"), "completo");
  assert.equal(prox(undefined), "completo");
});

test("nível das opções salvas — só aceita os três valores, o resto é completo", () => {
  const f = carregarJogo().avaliar("efeitosNivelDasOpcoes");

  assert.equal(f({ effects: "desligado" }), "desligado");
  assert.equal(f({ effects: "reduzido" }), "reduzido");
  assert.equal(f({ effects: "x" }), "completo");
  assert.equal(f({}), "completo");
  assert.equal(f(null), "completo");
});

test("os três idiomas têm os três textos da opção", () => {
  for (const lang of ["pt", "en", "es"]) {
    const src = fs.readFileSync(`js/idiomas/textos/${lang}.js`, "utf8");

    for (const k of ["efeitosCompleto", "efeitosReduzido", "efeitosDesligado"]) assert.match(src, new RegExp(`${k}: "[^"]+"`), `${lang}.${k}`);
  }
});

test("a tela de opções e a de pausa têm o botão, ligado ao código", () => {
  const html = fs.readFileSync("index.html", "utf8");
  const opc = fs.readFileSync("js/tela-inicial/opcoes.js", "utf8");

  assert.ok(html.includes('id="optionsEffectsBtn"') && html.includes('id="effectsBtn"'));
  assert.ok(opc.includes("efeitosProximoNivel") && opc.includes('"optionsEffectsBtn"') && opc.includes('"effectsBtn"'));
  assert.ok(opc.includes("effects: efeitosNivelDasOpcoes(salvas)"), "o nível continua salvo junto das outras opções");
});

test("todos os jogos respeitam a opção: reduzido pela função central e desligado nos pontos de entrada", () => {
  const le = (p) => fs.readFileSync(p, "utf8");
  const pontos = {
    "js/labirinto/efeitos/geral.js": ["labEfeitosQuadro", "labEfeitosAcabamentoHud"],
    "js/tiro/efeitos/geral.js": ["tiroEfeitosAtras", "tiroEfeitosFrente"],
    "js/defesa/efeitos/geral.js": ["defesaFxSolo", "defesaFxAlto"],
    "js/rua/efeitos/geral.js": ["ruaFxCameraAplicar", "ruaFxCena", "ruaFxFinal"],
    "js/rua/efeitos/particulas.js": ["ruaFxEvento"],
    "js/game/efeitos/geral.js": ["corridaFxCameraAplicar", "corridaFxFinal"],
    "js/game/efeitos/particulas.js": ["corridaFxPasso"],
    "js/investidor/efeitos/geral.js": ["invFxClique", "invFxPreco", "invFxCompra", "invFxComemorar", "invFxGrafico"],
  };

  for (const [arq, fns] of Object.entries(pontos)) {
    const src = le(arq);

    for (const fn of fns) {
      const i = src.indexOf(`function ${fn}(`);
      assert.ok(i >= 0, fn);
      assert.ok(src.slice(i, i + 200).includes("efeitosDesligados()"), `${fn} confere a opção`);
    }
  }

  for (const arq of ["js/labirinto/efeitos/geral.js", "js/tiro/efeitos/geral.js", "js/defesa/efeitos/particulas.js", "js/rua/efeitos/particulas.js", "js/game/efeitos/particulas.js", "js/investidor/efeitos/particulas.js"]) {
    assert.ok(le(arq).includes("return efeitosReduzido();"), arq);
  }
});

test("módulo da opção carrega antes das opções e sem nenhuma chamada de jogo dentro", () => {
  const j = carregarJogo();

  assert.ok(j.scripts.indexOf("js/tela-inicial/efeitos-visuais.js") > 0);
  assert.ok(j.scripts.indexOf("js/tela-inicial/efeitos-visuais.js") < j.scripts.indexOf("js/tela-inicial/opcoes.js"));
  assert.equal(typeof j.avaliar("efeitosDesligados"), "function");
  assert.equal(j.avaliar("efeitosNivel")(), "completo");
});
