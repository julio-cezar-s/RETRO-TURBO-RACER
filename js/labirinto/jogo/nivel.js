/* js/labirinto/jogo/nivel.js
   LABIRINTO SOMBRIO: montar um nível novo (mapa, jogador, criatura, chaves, pilhas, esconderijos), criar os recursos de desenho e avisos.
*/

// ----- Nível -----

// Monta o nível: gera o mapa, põe o jogador, a criatura, as chaves, as pilhas e os esconderijos, e zera os contadores.
function labNovoNivel(nivel) {
  const j = labJogo;
  const cfg = labConfigDoNivel(nivel);
  const semente = (Date.now() + nivel * 7919 + Math.floor(Math.random() * 1e6)) >>> 0;
  const mapa = labGerarMapa(cfg.celulas, semente, cfg.chaves, cfg.pilhas);

  j.nivel = nivel;
  j.mapa = mapa;
  j.rnd = labAleatorio(semente ^ 0x9e3779b9);
  j.x = mapa.inicio.x;
  j.y = mapa.inicio.y;

  // vira para onde o corredor está aberto
  let melhor = 0;
  let maior = -1;

  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    let d = 0;

    while (d < 12 && !labSolido(mapa, j.x + Math.cos(a) * (d + 0.5), j.y + Math.sin(a) * (d + 0.5))) d++;

    if (d > maior) {
      maior = d;
      melhor = a;
    }
  }

  j.ang = melhor;
  j.chaves = 0;
  j.chavesTotal = cfg.chaves;
  j.bateria = LAB.lanterna.bateriaMax;
  j.lanterna = true;
  j.folego = LAB.jogador.folegoMax;
  j.exausto = false;
  j.monstro = labNovoMonstro(mapa, cfg.fatorMonstro, j.rnd);
  j.tempoDeNivel = 0;
  j.susto = 0;
  j.ruido = 0;
  j.velocidade = 0;
  j.balanco = 0;
  j.perigo = 0;
  j.mensagem = null;
  j.z = 0;
  j.vz = 0;
  j.noChao = true;
  j.iscas = LAB.isca.quantidade;
  j.iscasNoAr = [];
  j.escondido = false;
  j.esconderijo = null;
  j.descanso = 0;
  j.fresta = 0;
  j.dicaDoEsconderijo = false;
  j.batimento = 0;
  j.ambiente = 4 + Math.random() * 4;
}

// Cria as texturas, os quadros e as figuras uma vez só (na primeira vez que são necessárias).
function labGarantirRecursos() {
  if (!labJogo.tex) labJogo.tex = labCriarTexturas();
  if (!labJogo.figuras) labJogo.figuras = labCriarFiguras();
  if (!labJogo.modelosDeMoveis) labJogo.modelosDeMoveis = labCriarModelosDeMoveis();
}

// "texto" é uma função: o aviso é traduzido na hora de desenhar, então acompanha uma troca de idioma
function labAviso(texto, duracao) {
  labJogo.mensagem = { texto, resta: duracao || 2.6 };
}
