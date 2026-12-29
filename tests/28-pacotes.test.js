// Pacotes de carregamento (pacotes/pacote-N.js): gerados por `npm run empacotar`; precisam estar em dia com js/ e o index.html
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { montar, aplicarBloco, MARCA } = require("../scripts/empacotar");

const RAIZ = path.resolve(__dirname, "..");

test("pacotes — estão em dia: iguais ao que `npm run empacotar` geraria agora (se falhar, rode npm run empacotar)", () => {
  const r = montar();

  for (const p of r.pacotes) {
    assert.ok(fs.existsSync(path.join(RAIZ, p.nome)), `${p.nome} não existe`);
    assert.equal(fs.readFileSync(path.join(RAIZ, p.nome), "utf8"), p.corpo, `${p.nome} está desatualizado`);
  }

  const sobrando = fs.readdirSync(path.join(RAIZ, "pacotes")).filter((f) => !r.pacotes.some((p) => p.nome === `pacotes/${f}`));
  assert.deepEqual(sobrando, [], "pacote antigo sobrando");
  assert.equal(fs.readFileSync(path.join(RAIZ, "index.html"), "utf8"), aplicarBloco(r.html, r.bloco), "lista de pacotes do index.html desatualizada");
});

test("pacotes — cobrem todos os scripts, na ordem, poucos e de tamanho parecido", () => {
  const r = montar();
  const nomes = r.pacotes.flatMap((p) => [...p.corpo.matchAll(new RegExp(`^${MARCA}(.+)$`, "gm"))].map((m) => m[1]));
  const doIndex = [...r.html.matchAll(/<script type="text\/x-jogo" src="([^"?]+)/g)].map((m) => m[1]);

  assert.deepEqual(nomes, doIndex);
  assert.ok(r.pacotes.length >= 4 && r.pacotes.length <= 14, `pacotes: ${r.pacotes.length}`);

  for (const p of r.pacotes) assert.ok(Buffer.byteLength(p.corpo) < 260 * 1024, `${p.nome} grande demais`);
});

test("pacotes — o ?v= dos pacotes é o mesmo versão do jogo, e cada arquivo é separado por uma linha de marca única", () => {
  const r = montar();
  const versao = (r.html.match(/VERSAO_DO_JOGO|x/) && fs.readFileSync(path.join(RAIZ, "js/inicio/versao.js"), "utf8").match(/"(\d+\.\d+\.\d+)"/)[1]);

  for (const p of r.pacotes) assert.ok(p.arquivo.endsWith(`?v=${versao}`), p.arquivo);
  for (const p of r.pacotes) assert.ok(!p.corpo.slice(MARCA.length).includes(`\n${MARCA}${MARCA}`));
});
