// Junta todos os arquivos de uma pasta numa só string (na ordem em que o index.html os carrega, que é a ordem do nome
// quando não há lista). Usado pelos testes que procuram um trecho num código que foi dividido em vários arquivos pequenos.
const fs = require("node:fs");
const path = require("node:path");

function lerPasta(relativo) {
  const pasta = path.join(__dirname, "..", "..", relativo);
  const html = fs.readFileSync(path.join(__dirname, "..", "..", "index.html"), "utf8");
  const ordem = [...html.matchAll(new RegExp(`${relativo.replace(/[/.]/g, "\\$&")}/([\\w.-]+?)\\?v=`, "g"))].map((m) => m[1]);
  const nomes = ordem.length ? ordem : fs.readdirSync(pasta);

  return nomes.map((n) => fs.readFileSync(path.join(pasta, n), "utf8")).join("\n");
}

module.exports = { lerPasta };
