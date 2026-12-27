/* js/defesa/jogo/temas.js
   DEFESA DE TORRES: temas visuais das fases (campo, deserto, gelo, fábrica, lava...): cores, enfeites, clima e luz.
*/

const DEFESA_TEMAS = {
  campo: {
    chao: ["#27502f", "#173a25"], manchas: ["rgba(110,190,90,0.16)", "rgba(8,30,16,0.22)"],
    folhas: ["rgba(120,200,95,0.35)", "rgba(30,85,45,0.45)", "rgba(180,220,110,0.28)"],
    pedra: ["#6a7a72", "#46544f", "#2f3a38"], caminho: ["#2a2118", "#5b4731", "#7a6244", "#86704f"], trilha: "rgba(40,28,16,0.35)",
    cascalho: ["rgba(255,235,200,0.22)", "rgba(30,20,10,0.3)"], decor: "arvore", vinheta: "rgba(0,0,10,0.5)", luz: "rgba(255,240,200,0.1)", clima: "nada",
  },
  deserto: {
    chao: ["#dcb86e", "#b98a46"], manchas: ["rgba(255,228,160,0.28)", "rgba(120,70,20,0.2)"],
    folhas: ["rgba(255,236,176,0.3)", "rgba(150,100,40,0.35)", "rgba(255,255,255,0.16)"],
    pedra: ["#cdb088", "#a4855c", "#6e5538"], caminho: ["#3b2a18", "#6e5236", "#8a6a42", "#957550"], trilha: "rgba(50,32,14,0.3)",
    cascalho: ["rgba(255,240,200,0.3)", "rgba(60,40,20,0.3)"], decor: "cacto", vinheta: "rgba(60,20,0,0.45)", luz: "rgba(255,220,150,0.16)", clima: "poeira", dunas: true,
  },
  neve: {
    chao: ["#e8f1f8", "#bdd3e3"], manchas: ["rgba(255,255,255,0.45)", "rgba(110,150,195,0.22)"],
    folhas: ["rgba(255,255,255,0.75)", "rgba(150,190,220,0.4)", "rgba(200,225,245,0.55)"],
    pedra: ["#a6bccc", "#778fa4", "#52687b"], caminho: ["#33445a", "#62788f", "#8da3b9", "#a3b7ca"], trilha: "rgba(40,60,90,0.3)",
    cascalho: ["rgba(255,255,255,0.45)", "rgba(40,60,90,0.3)"], decor: "pinheiro", vinheta: "rgba(0,25,60,0.42)", luz: "rgba(220,240,255,0.14)", clima: "neve", gelo: true,
  },
  vulcao: {
    chao: ["#3d2622", "#1c1110"], manchas: ["rgba(170,70,30,0.22)", "rgba(0,0,0,0.38)"],
    folhas: ["rgba(255,120,40,0.22)", "rgba(0,0,0,0.5)", "rgba(130,64,44,0.35)"],
    pedra: ["#62504b", "#3f312e", "#261b19"], caminho: ["#150906", "#3a2018", "#5a372b", "#6c4234"], trilha: "rgba(10,4,2,0.4)",
    cascalho: ["rgba(255,150,70,0.28)", "rgba(0,0,0,0.4)"], decor: "lava", vinheta: "rgba(40,0,0,0.58)", luz: "rgba(255,120,40,0.12)", clima: "brasa", rachaduras: true, brilhoCaminho: true,
  },
  fabrica: {
    chao: ["#2d3342", "#1a1f2b"], manchas: ["rgba(120,140,180,0.12)", "rgba(0,0,0,0.3)"],
    folhas: ["rgba(160,180,220,0.12)", "rgba(0,0,0,0.3)", "rgba(60,200,255,0.14)"],
    pedra: ["#5d6879", "#404959", "#272d39"], caminho: ["#0c0f16", "#c9a227", "#394150", "#4b5668"], trilha: "rgba(80,220,255,0.28)",
    cascalho: ["rgba(80,220,255,0.28)", "rgba(0,0,0,0.38)"], decor: "antena", vinheta: "rgba(0,0,25,0.52)", luz: "rgba(120,200,255,0.1)", clima: "faisca", placas: true,
  },
  // 4.47.0: pântano (lama e esporos), cidade em ruínas (concreto e postes) e espaço (rochas roxas e estrelas)
  pantano: {
    chao: ["#2c3b25", "#141f14"], manchas: ["rgba(120,170,60,0.2)", "rgba(0,12,6,0.4)"],
    folhas: ["rgba(150,210,70,0.3)", "rgba(20,60,35,0.5)", "rgba(110,160,60,0.3)"],
    pedra: ["#5f6b55", "#3c4636", "#222a20"], caminho: ["#0f140b", "#3a3220", "#544a2c", "#665a36"], trilha: "rgba(10,18,6,0.4)",
    cascalho: ["rgba(190,230,120,0.2)", "rgba(10,16,6,0.4)"], decor: "junco", vinheta: "rgba(0,18,6,0.55)", luz: "rgba(170,255,120,0.08)", clima: "brasa", corClima: "#9dff5a",
  },
  cidade: {
    chao: ["#4a4d55", "#2a2c33"], manchas: ["rgba(190,195,210,0.12)", "rgba(0,0,0,0.32)"],
    folhas: ["rgba(200,205,220,0.12)", "rgba(0,0,0,0.3)", "rgba(240,190,60,0.1)"],
    pedra: ["#7b7f8b", "#555963", "#30333b"], caminho: ["#0e0f13", "#22242b", "#30333c", "#3d414c"], trilha: "rgba(240,200,60,0.4)",
    cascalho: ["rgba(220,224,235,0.22)", "rgba(0,0,0,0.38)"], decor: "poste", vinheta: "rgba(8,8,20,0.55)", luz: "rgba(255,210,120,0.08)", clima: "poeira", placas: true, rachaduras: true,
  },
  espaco: {
    chao: ["#2a2145", "#120d24"], manchas: ["rgba(150,110,230,0.16)", "rgba(0,0,10,0.4)"],
    folhas: ["rgba(190,160,255,0.16)", "rgba(0,0,0,0.4)", "rgba(90,220,255,0.12)"],
    pedra: ["#6b6190", "#463e66", "#2a2440"], caminho: ["#08060f", "#2d2347", "#463a6b", "#5b4d85"], trilha: "rgba(170,140,255,0.35)",
    cascalho: ["rgba(200,180,255,0.28)", "rgba(0,0,0,0.4)"], decor: "cristal", vinheta: "rgba(4,0,22,0.58)", luz: "rgba(180,140,255,0.1)", clima: "estrelas", rachaduras: true,
  },
};

// Tema visual (terreno, cores, clima) da fase atual.
function defesaTemaAtual() {
  return DEFESA_TEMAS[DEFESA_FASES[defesaJogo.fase].tema];
}

// Enfeite de canto de célula, de acordo com o ambiente
