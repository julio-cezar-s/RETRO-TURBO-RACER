/* js/idiomas/textos/en.js
   English. Same keys as pt.js (the tests check it). A missing key falls back
   to Portuguese, so a half-finished translation never breaks the game.

   Units (km/h, mph, km, mi) are NOT part of a language: the player picks them
   separately (see idiomas/unidades.js), so English can use km/h and Portuguese mph.
*/

registrarIdioma({
  codigo: "en",
  nome: "English",
  locale: "en-US",
  htmlLang: "en",

  textos: {
    comum: {
      voltar: "BACK",
    },

    carregamento: {
      aviso: "LOADING...",
      falha: "Failed to load — see the notice at the top",
    },

    hub: {
      titulo: "CHOOSE YOUR GAME",
      corrida: "RACING",
      corridaDescricao: "Dodge, speed up and beat records.",
      jogarCorrida: "PLAY RACING",
      tiro: "SHOOTER",
      tiroDescricao: "Survive waves of invaders in a 3D maze.",
      tiroTipo: "FIRST PERSON",
      jogarTiro: "PLAY SHOOTER",
      defesa: "DEFENSE",
      defesaTipo: "STRATEGY",
      defesaDescricao: "Place towers and stop the robots from reaching the base.",
      jogarDefesa: "PLAY DEFENSE",
      voltar: "GAMES",
      marca: "RETRO ARCADE",
      voltarRotulo: "Back to game selection",
    },

    tiro: {
      rotulo: "First-person shooter game",
      titulo: "MISSION: SURVIVE",
      pausado: "PAUSED",
      eliminado: "ELIMINATED",
      subtitulo: "Take down the thugs and soldiers. Every wave is harder.",
      controlesPc: "WASD moves · mouse or arrow keys turn · click or SPACE fires · R reloads · PgUp/PgDn looks up/down · 1-4 or F swaps weapon · ESC pauses",
      controlesToque: "Left side: move · right side: look (drag any direction) · buttons: fire, reload and weapon",
      armaPistola: "PISTOL",
      armaEscopeta: "SHOTGUN",
      armaSubmetralhadora: "SMG",
      armaPlasma: "PLASMA CANNON",
      armaNova: "NEW WEAPON: {nome}",
      armaBtn: "WEAPON",
      comecar: "START MISSION",
      retomar: "RESUME",
      nova: "NEW GAME",
      sair: "BACK TO GAMES",
      fogo: "FIRE",
      recarga: "RELOAD",
      pausaRotulo: "Pause the shooter game",
      vida: "HEALTH",
      municao: "AMMO",
      onda: "WAVE {n}",
      placar: "SCORE",
      recarregando: "RELOADING",
      vazio: "OUT OF AMMO",
      resultado: "You reached wave {onda} with {pontos} points.",
      recorde: "Best: {n}",
    },

    defesa: {
      rotulo: "Tower defense game",
      titulo: "BASE DEFENSE",
      subtitulo: "Robots invade along the path. Build towers to stop them before they reach the base!",
      controlesToque: "Tap a tower in the shop, then tap an empty lot to build. Tap a built tower to upgrade or sell it.",
      controlesTeclado: "Click an empty lot to build. Keys 1 to 5 pick the tower, SPACE starts the wave, U upgrades, DEL sells, F changes speed, P pauses.",
      comecar: "START DEFENSE",
      retomar: "RESUME",
      nova: "RESTART",
      sair: "LEAVE DEFENSE",
      pausado: "GAME PAUSED",
      fim: "BASE DESTROYED",
      resultado: "You held out until wave {onda} and destroyed {abates} robots.",
      recorde: "Best wave: {n}",
      novoRecorde: "NEW RECORD!",
      energia: "ENERGY",
      sucata: "SCRAP",
      onda: "WAVE",
      iniciarOnda: "START WAVE {n}",
      auto: "AUTO ({n})",
      dicaAuto: "Drag the wave button upward to turn on auto mode (non-stop waves); tap it to turn it off.",
      ledAuto: "AUTO",
      faseCampo: "FIELD",
      faseDeserto: "DESERT",
      faseNeve: "SNOW",
      faseVulcao: "VOLCANO",
      faseFabrica: "FACTORY",
      objetivo: "Goal: survive {n} waves.",
      venceu: "BASE SAVED!",
      resultadoVenceu: "You defended the base for {n} waves and destroyed {abates} robots.",
      proxima: "NEXT LEVEL",
      faseLiberada: "New level unlocked!",
      emAndamento: "WAVE RUNNING",
      ondaVencida: "Wave {n} cleared! +{bonus} scrap",
      velocidadeRotulo: "Game speed",
      pausaRotulo: "Pause defense",
      torreAtiradora: "GUNNER",
      torreMetralhadora: "MACHINE GUN",
      torreCanhao: "CANNON",
      torreGelo: "FROST",
      torreSniper: "SNIPER",
      nivel: "Level {n}",
      melhorar: "UPGRADE ({custo})",
      vender: "SELL ({valor})",
      nivelMax: "AT MAX",
      semSucata: "Not enough scrap!",
    },

    menu: {
      subtitulo: "Get ready to speed!",
      jogar: "PLAY",
      recordes: "HIGH SCORES",
      opcoes: "OPTIONS",
      versao: "version {versao}",
    },

    carros: {
      titulo: "CHOOSE YOUR CAR",
      botao: "CAR: {nome}",
      escolher: "SELECT",
      anterior: "Previous car",
      proximo: "Next car",
      lista: "Available cars",
      rubro: "RUBY",
      cobalto: "COBALT",
      solar: "SOLAR",
      viper: "VIPER",
      fantasma: "PHANTOM",
      noturno: "NIGHT",
      novo: "CAR UNLOCKED",
      resumo: "Car unlocked: {nome}",
      bloqueado: "LOCKED",
      meta: "Score {pontos} points in one run to win it",
      antes: "Unlock first: {nome}",
    },

    missoes: {
      botao: "MISSIONS: {feitas}/{total}",
      titulo: "DAILY MISSIONS",
      lista: "Today's missions",
      pontos: "Score {n} points in one run",
      nivel: "Reach level {n} in one run",
      combo: "Reach combo x{n} in one run",
      desvios: "Dodge {n} obstacles today",
      powerups: "Collect {n} power-ups today",
      quase: "Make {n} near misses today",
      tempo: "Drive for {n} min today",
      partidas: "Play {n} runs today",
      concluida: "DONE",
      estrelas: "Stars: {n}",
      sequencia: "Day streak: {n}",
      renova: "New missions every day at midnight",
      aviso: "MISSION COMPLETE",
      todas: "ALL OF TODAY'S MISSIONS!",
      resumo: "Missions completed: {n}",
    },

    oficina: {
      botao: "GARAGE: {n} COINS",
      titulo: "GARAGE",
      carro: "Car: {nome}",
      moedas: "Coins: {n}",
      lista: "Car upgrades",
      desempenho: "PERFORMANCE",
      aparencia: "LOOKS",
      motor: "ENGINE",
      motorAjuda: "Turbo uses less and recharges faster; the engine sounds fuller",
      pneus: "TIRES",
      pneusAjuda: "The car steers faster sideways and skids less on oil",
      velocidadeAjuda: "Accelerates faster, goes further and earns more coins",
      nivel: "Level {n}/{max}",
      melhorar: "UPGRADE: {preco}",
      maximo: "MAX LEVEL",
      semMoedas: "Not enough coins",
      comprar: "BUY: {preco}",
      usar: "USE",
      emUso: "IN USE",
      anterior: "Previous option",
      proxima: "Next option",
      melhorado: "{nome} at level {n}!",
      comprado: "Bought: {nome}",
      resumo: "Coins earned: {n}",
      cat: {
        pintura: "PAINT",
        roda: "WHEELS",
        neon: "NEON",
      },
      pintura: {
        original: "ORIGINAL",
        gelo: "ICE",
        lima: "LIME",
        laranja: "ORANGE",
        rosa: "PINK",
        perola: "PEARL",
        grafite: "GRAPHITE",
      },
      roda: {
        padrao: "STANDARD",
        branca: "WHITE STRIPE",
        vermelha: "RED STRIPE",
        ciano: "CYAN STRIPE",
        dourada: "GOLD STRIPE",
      },
      neon: {
        nenhum: "NO NEON",
        ciano: "CYAN NEON",
        rosa: "PINK NEON",
        verde: "GREEN NEON",
        roxo: "PURPLE NEON",
        dourado: "GOLD NEON",
      },
    },

    idioma: {
      rotulo: "LANGUAGE",
    },

    termos: {
      turbo: "TURBO",
      turboVazio: "EMPTY",
    },

    hud: {
      pontos: "SCORE",
      velocidade: "SPEED",
      distancia: "DISTANCE",
      nivel: "LEVEL {n}",
      pistaLarga: "WIDER ROAD: {n} LANES!",
      combo: "COMBO",
      comboMaximo: "MAX",
      sequencia: "STREAK x{n}",
    },

    acessibilidade: {
      pausar: "Pause game",
      telaCheia: "Fullscreen",
      sairDaTelaCheia: "Exit fullscreen",
      turbo: "Activate turbo",
      virarEsquerda: "Steer left",
      virarDireita: "Steer right",
      idioma: "Language",
      unidadeVelocidade: "Speed unit",
      unidadeDistancia: "Distance unit",
    },

    pausa: {
      titulo: "GAME PAUSED",
      continuar: "RESUME",
      sair: "QUIT",
    },

    opcoes: {
      somLigado: "SOUND: ON",
      somDesligado: "SOUND: OFF",
      particulasLigadas: "PARTICLES: ON",
      particulasDesligadas: "PARTICLES: OFF",
      telaCheiaLigada: "FULLSCREEN: ON",
      telaCheiaDesligada: "FULLSCREEN: OFF",
      controleTela: "CONTROLS: WHOLE SCREEN",
      controleLado: "CONTROLS: ONE SIDE",
      controleBotoes: "CONTROLS: BUTTONS",
      ladoEsquerdo: "SIDE: LEFT",
      ladoDireito: "SIDE: RIGHT",
    },

    fimDeJogo: {
      titulo: "GAME OVER",
      pontuacao: "Score:",
      jogarNovamente: "PLAY AGAIN",
      menuPrincipal: "MAIN MENU",
    },

    recordes: {
      vazio: "No high scores yet. Finish a race!",
    },

    girar: {
      titulo: "ROTATE YOUR DEVICE",
      texto: "Retro Turbo Racer is played with your phone in landscape.",
    },

    powerup: {
      nitro: "NITRO +{energia}",
      escudo: "SHIELD!",
      lentidao: "SLOW MOTION",
      dobro: "SCORE x2",
    },

    quase: {
      nivel: {
        RENTE: "GRAZE",
        PERTO: "CLOSE",
        QUASE: "NEAR MISS",
      },
      aviso: "{nome}!",
    },

    combo: {
      subiu: "COMBO x{n}!",
      perdido: "COMBO LOST",
      caiu: "COMBO DROPPED TO x{n}",
    },

    recompensas: {
      turbo: {
        botao: "AD: +30 TURBO",
        garantido: "+30 turbo guaranteed for the next race!",
      },
      continuar: {
        botao: "AD: CONTINUE WITH PROTECTION",
      },
      anuncio: {
        titulo: "SIMULATED AD",
        contagem: "Reward in {s} s",
        fechar: "CLOSE AD",
      },
      aviso: {
        cancelado: "Ad not completed: no reward was given. You can play as usual.",
        indisponivel: "Ad unavailable right now. You can play as usual.",
      },
    },

    resumo: {
      combo: "Best combo: x{melhor} · Dodges: {desvios} (+{pontos} pts)",
      powerups: "Power-ups collected: {coletados}{salvou}",
      escudoSalvou: " · Shield saved you {n}x",
      quase: "Near misses: {total} (+{pontos} pts) · Best streak: x{sequencia}",
    },

    cenario: {
      cargaLarga: "WIDE LOAD",
      outdoors: ["TURBO", "NITRO", "RETRO", "FUEL"],
      portico: ["TURBO", "RETRO"],
    },

    erro: {
      carregarArquivo: "Could not load a game file",
      generico: "Game error",
      preparar: "Could not set up the game",
      iniciarPartida: "Could not start the match",
      recarregar: "Reload",
      fechar: "Close",
      dica: "If the error persists, reload ignoring the cache (Ctrl+F5) and check that all the files in the folder were copied.",
    },

    formato: {
      ordinal: { one: "{n}st", two: "{n}nd", few: "{n}rd", other: "{n}th" },
    },
  },
});
