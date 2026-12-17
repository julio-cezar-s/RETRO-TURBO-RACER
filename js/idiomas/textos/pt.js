/* js/idiomas/textos/pt.js
   Português do Brasil — idioma PADRÃO e idioma reserva: toda chave nova deve
   nascer aqui. Os outros idiomas têm as mesmas chaves (os testes conferem).
   Unidades (km/h, mph, km, mi) NÃO ficam aqui: veja idiomas/unidades.js.

   Marcas como {n} ou {nome} são preenchidas pelo jogo. Um texto que depende de
   quantidade usa { one: "...", other: "..." }.
*/

registrarIdioma({
  codigo: "pt",
  nome: "Português",
  locale: "pt-BR",
  htmlLang: "pt-BR",

  textos: {
    comum: {
      voltar: "VOLTAR",
    },

    carregamento: {
      aviso: "CARREGANDO...",
      falha: "Falha ao carregar — veja o aviso no topo",
    },

    hub: {
      titulo: "ESCOLHA SEU JOGO",
      corrida: "CORRIDA",
      corridaDescricao: "Desvie, acelere e bata recordes.",
      jogarCorrida: "JOGAR CORRIDA",
      tiro: "TIRO",
      tiroDescricao: "Sobreviva a ondas de invasores em um labirinto 3D.",
      tiroTipo: "PRIMEIRA PESSOA",
      jogarTiro: "JOGAR TIRO",
      defesa: "DEFESA",
      defesaTipo: "ESTRATÉGIA",
      defesaDescricao: "Posicione torres e impeça os robôs de chegarem à base.",
      jogarDefesa: "JOGAR DEFESA",
      investidor: "INVESTIDOR",
      investidorTipo: "IDLE · ECONOMIA",
      investidorDescricao: "Invista, diversifique e aposente-se milionário.",
      jogarInvestidor: "JOGAR INVESTIDOR",
      voltar: "JOGOS",
      marca: "RETRO ARCADE",
      voltarRotulo: "Voltar à escolha de jogos",
    },

    investidor: {
      rotulo: "Jogo Investidor Idle",
    },

    tiro: {
      rotulo: "Jogo de tiro em primeira pessoa",
      titulo: "MISSÃO: SOBREVIVER",
      pausado: "PAUSADO",
      eliminado: "ELIMINADO",
      subtitulo: "Enfrente os capangas e os soldados. Cada onda é mais difícil.",
      controlesPc: "WASD anda · mouse ou setas giram · clique ou ESPAÇO atira · R recarrega · PgUp/PgDn olha para cima/baixo · 1-4 ou F troca de arma · H usa um kit da mochila · ESC pausa",
      controlesToque: "Analógico no canto esquerdo: anda · resto da tela: arraste para olhar · botões: fogo, recarga, arma e kit",
      kitBtn: "KIT",
      guardado: "NA MOCHILA: {item}",
      mochilaRotulo: "Abrir a mochila",
      mochilaTitulo: "MOCHILA",
      itemKit: "KIT DE VIDA",
      itemGranada: "GRANADA",
      itemBomba: "BOMBA",
      itemFaca: "FACA",
      itemAtordoante: "ATORDOANTE",
      armaPistola: "PISTOLA",
      armaEscopeta: "ESCOPETA",
      armaSubmetralhadora: "SUBMETRALHADORA",
      armaPlasma: "CANHÃO DE PLASMA",
      armaNova: "ARMA NOVA: {nome}",
      armaBtn: "ARMA",
      comecar: "COMEÇAR MISSÃO",
      retomar: "RETOMAR",
      nova: "NOVA PARTIDA",
      sair: "VOLTAR AOS JOGOS",
      fogo: "FOGO",
      recarga: "RECARGA",
      pausaRotulo: "Pausar o jogo de tiro",
      vida: "VIDA",
      municao: "MUNIÇÃO",
      onda: "ONDA {n}",
      placar: "PLACAR",
      recarregando: "RECARREGANDO",
      vazio: "SEM MUNIÇÃO",
      resultado: "Você chegou à onda {onda} com {pontos} pontos.",
      recorde: "Recorde: {n}",
    },

    defesa: {
      rotulo: "Jogo de defesa de torres",
      titulo: "DEFESA DA BASE",
      subtitulo: "Robôs invadem pelo caminho. Construa torres para detê-los antes que cheguem à base!",
      controlesToque: "Toque numa torre da loja e depois num terreno livre para construir. Toque numa torre construída para melhorar ou vender.",
      controlesTeclado: "Clique num terreno livre para construir. Teclas 1 a 5 escolhem a torre, ESPAÇO inicia a onda, U melhora, DEL vende, F muda a velocidade, G foco em grandes, P pausa.",
      comecar: "COMEÇAR DEFESA",
      retomar: "SEGUIR JOGANDO",
      nova: "RECOMEÇAR",
      sair: "SAIR DA DEFESA",
      pausado: "JOGO PARADO",
      fim: "BASE DESTRUÍDA",
      resultado: "Você resistiu até a onda {onda} e destruiu {abates} robôs.",
      recorde: "Melhor onda: {n}",
      novoRecorde: "NOVO RECORDE!",
      energia: "ENERGIA",
      sucata: "SUCATA",
      onda: "ONDA",
      iniciarOnda: "INICIAR ONDA {n}",
      auto: "AUTOMÁTICO ({n})",
      dicaAuto: "Arraste o botão da onda para cima para ligar o modo automático (ondas sem parar); toque nele para desligar.",
      ledAuto: "AUTOMÁTICO",
      faseCampo: "CAMPO",
      faseDeserto: "DESERTO",
      faseNeve: "NEVE",
      faseVulcao: "VULCÃO",
      faseFabrica: "FÁBRICA",
      objetivo: "Objetivo: sobreviver a {n} ondas.",
      venceu: "BASE SALVA!",
      resultadoVenceu: "Você defendeu a base por {n} ondas e destruiu {abates} robôs.",
      proxima: "PRÓXIMA FASE",
      faseLiberada: "Nova fase liberada!",
      foco: "FOCO EM GRANDES ({custo})",
      focoLigado: "FOCO EM GRANDES: LIGADO",
      focoDesligado: "FOCO EM GRANDES: DESLIGADO",
      emAndamento: "ONDA EM CURSO",
      ondaVencida: "Onda {n} vencida! +{bonus} de sucata",
      velocidadeRotulo: "Velocidade do jogo",
      pausaRotulo: "Pausar a defesa",
      torreAtiradora: "ATIRADORA",
      torreMetralhadora: "METRALHADORA",
      torreCanhao: "CANHÃO",
      torreGelo: "CONGELANTE",
      torreSniper: "FRANCO-ATIRADOR",
      nivel: "Nível {n}",
      melhorar: "MELHORAR ({custo})",
      vender: "VENDER ({valor})",
      nivelMax: "NO MÁXIMO",
      semSucata: "Sucata insuficiente!",
    },

    menu: {
      subtitulo: "Prepare-se para acelerar!",
      jogar: "JOGAR",
      recordes: "RECORDES",
      opcoes: "OPÇÕES",
      versao: "versão {versao}",
    },

    carros: {
      titulo: "ESCOLHA SEU CARRO",
      botao: "CARRO: {nome}",
      escolher: "ESCOLHER",
      anterior: "Carro anterior",
      proximo: "Próximo carro",
      lista: "Carros disponíveis",
      rubro: "RUBRO",
      cobalto: "COBALTO",
      solar: "SOLAR",
      viper: "VÍBORA",
      fantasma: "FANTASMA",
      noturno: "NOTURNO",
      novo: "CARRO DESBLOQUEADO",
      resumo: "Carro desbloqueado: {nome}",
      bloqueado: "BLOQUEADO",
      meta: "Faça {pontos} pontos em uma partida para ganhar",
      antes: "Desbloqueie antes: {nome}",
    },

    missoes: {
      botao: "MISSÕES: {feitas}/{total}",
      titulo: "MISSÕES DO DIA",
      lista: "Missões de hoje",
      pontos: "Faça {n} pontos em uma partida",
      nivel: "Chegue ao nível {n} em uma partida",
      combo: "Alcance o combo x{n} em uma partida",
      desvios: "Desvie de {n} obstáculos hoje",
      powerups: "Colete {n} power-ups hoje",
      quase: "Faça {n} quase-colisões hoje",
      tempo: "Dirija por {n} min hoje",
      partidas: "Jogue {n} partidas hoje",
      concluida: "CONCLUÍDA",
      estrelas: "Estrelas: {n}",
      sequencia: "Dias seguidos: {n}",
      renova: "Novas missões todo dia, à meia-noite",
      aviso: "MISSÃO CUMPRIDA",
      todas: "TODAS AS MISSÕES DE HOJE!",
      resumo: "Missões cumpridas: {n}",
    },

    oficina: {
      botao: "OFICINA: {n} MOEDAS",
      titulo: "OFICINA",
      carro: "Carro: {nome}",
      moedas: "Moedas: {n}",
      lista: "Melhorias do carro",
      desempenho: "DESEMPENHO",
      aparencia: "APARÊNCIA",
      motor: "MOTOR",
      motorAjuda: "O turbo gasta menos e recarrega mais rápido; o motor soa mais cheio",
      pneus: "PNEUS",
      pneusAjuda: "O carro responde mais rápido nas laterais e derrapa menos no óleo",
      velocidadeAjuda: "Acelera mais depressa, chega mais longe e rende mais moedas",
      nivel: "Nível {n}/{max}",
      melhorar: "MELHORAR: {preco}",
      maximo: "NÍVEL MÁXIMO",
      semMoedas: "Moedas insuficientes",
      comprar: "COMPRAR: {preco}",
      usar: "USAR",
      emUso: "EM USO",
      anterior: "Opção anterior",
      proxima: "Próxima opção",
      melhorado: "{nome} no nível {n}!",
      comprado: "Comprado: {nome}",
      resumo: "Moedas ganhas: {n}",
      cat: {
        pintura: "PINTURA",
        roda: "RODAS",
        neon: "NEON",
      },
      pintura: {
        original: "ORIGINAL",
        gelo: "GELO",
        lima: "LIMA",
        laranja: "LARANJA",
        rosa: "ROSA",
        perola: "PÉROLA",
        grafite: "GRAFITE",
      },
      roda: {
        padrao: "PADRÃO",
        branca: "FAIXA BRANCA",
        vermelha: "FAIXA VERMELHA",
        ciano: "FAIXA CIANO",
        dourada: "FAIXA DOURADA",
      },
      neon: {
        nenhum: "SEM NEON",
        ciano: "NEON CIANO",
        rosa: "NEON ROSA",
        verde: "NEON VERDE",
        roxo: "NEON ROXO",
        dourado: "NEON DOURADO",
      },
    },

    idioma: {
      rotulo: "IDIOMA",
    },

    // Palavras que aparecem em mais de um lugar
    termos: {
      turbo: "TURBO",
      turboVazio: "VAZIO",
    },

    hud: {
      pontos: "PONTOS",
      velocidade: "VELOCIDADE",
      distancia: "DISTÂNCIA",
      nivel: "NÍVEL {n}",
      pistaLarga: "PISTA MAIS LARGA: {n} FAIXAS!",
      combo: "COMBO",
      comboMaximo: "MÁXIMO",
      sequencia: "SEQUÊNCIA x{n}",
    },

    acessibilidade: {
      pausar: "Pausar jogo",
      telaCheia: "Tela cheia",
      sairDaTelaCheia: "Sair da tela cheia",
      turbo: "Ativar turbo",
      virarEsquerda: "Virar à esquerda",
      virarDireita: "Virar à direita",
      idioma: "Idioma",
      unidadeVelocidade: "Unidade de velocidade",
      unidadeDistancia: "Unidade de distância",
    },

    pausa: {
      titulo: "JOGO PAUSADO",
      continuar: "CONTINUAR",
      sair: "SAIR",
    },

    opcoes: {
      somLigado: "SOM: LIGADO",
      somDesligado: "SOM: DESLIGADO",
      particulasLigadas: "PARTÍCULAS: LIGADAS",
      particulasDesligadas: "PARTÍCULAS: DESLIGADAS",
      telaCheiaLigada: "TELA CHEIA: LIGADA",
      telaCheiaDesligada: "TELA CHEIA: DESLIGADA",
      controleTela: "CONTROLE: TELA TODA",
      controleLado: "CONTROLE: UM LADO",
      controleBotoes: "CONTROLE: BOTÕES",
      ladoEsquerdo: "LADO: ESQUERDO",
      ladoDireito: "LADO: DIREITO",
    },

    fimDeJogo: {
      titulo: "FIM DE JOGO",
      pontuacao: "Pontuação:",
      jogarNovamente: "JOGAR NOVAMENTE",
      menuPrincipal: "MENU PRINCIPAL",
    },

    recordes: {
      vazio: "Nenhum recorde ainda. Complete uma corrida!",
    },

    girar: {
      titulo: "GIRE O APARELHO",
      texto: "O Retro Turbo Racer é jogado com o celular na horizontal.",
    },

    powerup: {
      nitro: "NITRO +{energia}",
      escudo: "ESCUDO!",
      lentidao: "CÂMERA LENTA",
      dobro: "PONTOS x2",
    },

    quase: {
      nivel: {
        RENTE: "RENTE",
        PERTO: "PERTO",
        QUASE: "QUASE",
      },
      aviso: "{nome}!",
    },

    combo: {
      subiu: "COMBO x{n}!",
      perdido: "COMBO PERDIDO",
      caiu: "COMBO CAIU p/ x{n}",
    },

    // Linhas do resumo na tela de fim de jogo
    recompensas: {
      turbo: {
        botao: "ANÚNCIO: +30 DE TURBO",
        garantido: "+30 de turbo garantido na próxima corrida!",
      },
      continuar: {
        botao: "ANÚNCIO: CONTINUAR COM PROTEÇÃO",
      },
      anuncio: {
        titulo: "ANÚNCIO SIMULADO",
        contagem: "Recompensa em {s} s",
        fechar: "FECHAR ANÚNCIO",
      },
      aviso: {
        cancelado: "Anúncio não concluído: nenhuma recompensa foi dada. Você pode jogar normalmente.",
        indisponivel: "Anúncio indisponível agora. Você pode jogar normalmente.",
      },
    },

    resumo: {
      combo: "Maior combo: x{melhor} · Desvios: {desvios} (+{pontos} pts)",
      powerups: "Power-ups coletados: {coletados}{salvou}",
      escudoSalvou: " · Escudo salvou {n}x",
      quase: "Quase-colisões: {total} (+{pontos} pts) · Melhor sequência: x{sequencia}",
    },

    // Textos desenhados no mundo do jogo (placas, outdoors, caminhão)
    cenario: {
      cargaLarga: "CARGA LARGA",
      outdoors: ["TURBO", "NITRO", "RETRO", "FUEL"],
      portico: ["TURBO", "RETRO"],
    },

    // Faixa de erro (também existe uma cópia de emergência em inicio/diagnostico.js)
    erro: {
      carregarArquivo: "Não foi possível carregar um arquivo do jogo",
      generico: "Erro no jogo",
      preparar: "Não foi possível preparar o jogo",
      iniciarPartida: "Não foi possível iniciar a partida",
      recarregar: "Recarregar",
      fechar: "Fechar",
      dica: "Se o erro persistir, recarregue ignorando o cache (Ctrl+F5) e confira se todos os arquivos da pasta foram copiados.",
    },

    formato: {
      ordinal: "{n}º",
    },
  },
});
