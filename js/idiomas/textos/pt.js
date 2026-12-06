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
      combo: "COMBO",
      comboMaximo: "MÁXIMO",
      sequencia: "SEQUÊNCIA x{n}",
    },

    acessibilidade: {
      pausar: "Pausar jogo",
      telaCheia: "Tela cheia",
      sairDaTelaCheia: "Sair da tela cheia",
      turbo: "Ativar turbo",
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
