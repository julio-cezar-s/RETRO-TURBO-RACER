/* scripts/empacotar.js
   Junta os mais de 200 arquivos .js do jogo em poucos PACOTES (pacotes/pacote-N.js), para a tela de carregamento
   baixar ~10 arquivos em vez de ~240 (cada pedido paga uma ida e volta de rede, o que pesa no celular).

   Os arquivos continuam sendo editados normalmente em js/. Os pacotes são GERADOS: nunca edite pacotes/ à mão.
   Depois de mudar qualquer .js (ou a lista de scripts do index.html) rode:   npm run empacotar
   Um teste (tests/28) falha se os pacotes estiverem desatualizados.

   Formato de um pacote: cada arquivo vem precedido da linha "//@@ARQUIVO caminho", assim o carregador separa e roda
   cada um como script próprio (nomes certos nos erros) e confere que o pacote bate com o index.html.
   O index.html guarda, entre os comentários PACOTES, a lista dos pacotes e quantos scripts cada um tem.
   Se algo não bater, o carregador baixa os arquivos um a um (mais lento, mas sempre certo).
*/

const fs = require("node:fs");
const path = require("node:path");

const RAIZ = path.resolve(__dirname, "..");
const PASTA = "pacotes";
const MARCA = "//@@ARQUIVO ";
const TAMANHO_ALVO = 170 * 1024;           // bytes por pacote (cortando, de preferência, entre assuntos)

// Scripts do jogo (type="text/x-jogo"), na ordem do index.html, com o "?v=" como está nas tags
function scriptsDoIndex(html) {
  return [...html.matchAll(/<script type="text\/x-jogo" src="([^"]+)"/g)].map((m) => m[1]);
}

// Assunto de um arquivo: a pasta de js/ (ex.: js/tiro) ou o próprio arquivo na raiz de js/
function assuntoDe(caminho) {
  const partes = caminho.split("/");

  return partes.length > 2 ? partes.slice(0, 2).join("/") : caminho;
}

// Agrupa em sequências seguidas do mesmo assunto e junta sequências vizinhas até ~TAMANHO_ALVO
function agrupar(caminhos, tamanhoDe) {
  const sequencias = [];

  for (const c of caminhos) {
    const a = assuntoDe(c);
    const ultima = sequencias[sequencias.length - 1];

    if (ultima && ultima.assunto === a) ultima.arquivos.push(c);
    else sequencias.push({ assunto: a, arquivos: [c] });
  }

  const pacotes = [];
  let atual = null;
  let bytes = 0;

  for (const s of sequencias) {
    const peso = s.arquivos.reduce((t, c) => t + tamanhoDe(c), 0);

    if (!atual || (bytes > 0 && bytes + peso > TAMANHO_ALVO)) {
      atual = [];
      pacotes.push(atual);
      bytes = 0;
    }

    atual.push(...s.arquivos);
    bytes += peso;
  }

  return pacotes;
}

// Monta (sem gravar) tudo o que o empacotamento produz: textos dos pacotes e o bloco do index.html
function montar(raiz = RAIZ) {
  const html = fs.readFileSync(path.join(raiz, "index.html"), "utf8");
  const tags = scriptsDoIndex(html);
  const limpo = (t) => t.split("?")[0];
  const texto = (c) => fs.readFileSync(path.join(raiz, limpo(c)), "utf8").replace(/\r\n/g, "\n");
  const versao = (tags[0].match(/\?v=([\w.]+)/) || [])[1] || "0";
  const grupos = agrupar(tags.map(limpo), (c) => Buffer.byteLength(texto(c)));
  const pacotes = [];
  let i = 0;

  grupos.forEach((grupo, n) => {
    const nome = `${PASTA}/pacote-${n + 1}.js`;
    const corpo = grupo.map((c) => `${MARCA}${c}\n${texto(c).replace(/\n+$/, "")}\n`).join("");

    pacotes.push({ nome, corpo, arquivo: `${nome}?v=${versao}`, n: grupo.length });
    i += grupo.length;
  });

  const json = JSON.stringify({ pacotes: pacotes.map((p) => ({ arquivo: p.arquivo, n: p.n })) });
  const bloco = `<!-- PACOTES:inicio (gerado por npm run empacotar; não edite) -->\n    <script type="application/json" id="pacotesDoJogo">${json}</script>\n    <!-- PACOTES:fim -->`;

  return { html, pacotes, bloco, total: i };
}

// Troca (ou cria, antes do carregador) o bloco PACOTES do index.html
function aplicarBloco(html, bloco) {
  const existente = /<!-- PACOTES:inicio[\s\S]*?<!-- PACOTES:fim -->/;

  if (existente.test(html)) return html.replace(existente, () => bloco);

  const ancora = '    <!-- CARREGADOR:';

  if (!html.includes(ancora)) throw new Error("Não achei o comentário CARREGADOR no index.html");

  return html.replace(ancora, () => `    ${bloco}\n\n${ancora}`);
}

// Grava os pacotes e atualiza o index.html; apaga pacotes antigos que sobraram
function empacotar(raiz = RAIZ) {
  const r = montar(raiz);
  const pasta = path.join(raiz, PASTA);

  fs.mkdirSync(pasta, { recursive: true });

  for (const f of fs.readdirSync(pasta)) if (/^pacote-\d+\.js$/.test(f)) fs.rmSync(path.join(pasta, f));
  for (const p of r.pacotes) fs.writeFileSync(path.join(raiz, p.nome), p.corpo);

  fs.writeFileSync(path.join(raiz, "index.html"), aplicarBloco(r.html, r.bloco));

  return r;
}

if (require.main === module) {
  const r = empacotar();

  for (const p of r.pacotes) console.log(`${p.nome}: ${p.n} arquivos, ${Math.round(Buffer.byteLength(p.corpo) / 1024)} KB`);
  console.log(`Total: ${r.total} arquivos em ${r.pacotes.length} pacotes.`);
}

module.exports = { montar, empacotar, aplicarBloco, scriptsDoIndex, MARCA, PASTA };
