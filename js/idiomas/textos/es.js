/* js/idiomas/textos/es.js
   Español. Mismas claves que pt.js (las pruebas lo comprueban). Si falta una
   clave, se usa el portugués, así una traducción a medias nunca rompe el juego.

   Las unidades (km/h, mph, km, mi) NO forman parte del idioma: el jugador las
   elige aparte (ver idiomas/unidades.js).
*/

registrarIdioma({
  codigo: "es",
  nome: "Español",
  locale: "es-ES",
  htmlLang: "es",

  textos: {
    comum: {
      voltar: "VOLVER",
    },

    carregamento: {
      aviso: "CARGANDO...",
      falha: "Error al cargar — mira el aviso de arriba",
    },

    hub: {
      titulo: "ELIGE TU JUEGO",
      corrida: "CARRERA",
      corridaDescricao: "Esquiva, acelera y bate récords.",
      jogarCorrida: "JUGAR CARRERA",
      tiro: "DISPAROS",
      tiroDescricao: "Sobrevive a oleadas de invasores en un laberinto 3D.",
      tiroTipo: "PRIMERA PERSONA",
      jogarTiro: "JUGAR DISPAROS",
      defesa: "DEFENSA",
      defesaTipo: "ESTRATEGIA",
      defesaDescricao: "Coloca torres e impide que los robots lleguen a la base.",
      jogarDefesa: "JUGAR DEFENSA",
      voltar: "JUEGOS",
      marca: "RETRO ARCADE",
      voltarRotulo: "Volver a la selección de juegos",
    },

    tiro: {
      rotulo: "Juego de disparos en primera persona",
      titulo: "MISIÓN: SOBREVIVIR",
      pausado: "EN PAUSA",
      eliminado: "ABATIDO",
      subtitulo: "Enfrenta a los matones y a los soldados. Cada oleada es más difícil.",
      controlesPc: "WASD se mueve · ratón o flechas giran · clic o ESPACIO dispara · R recarga · PgUp/PgDn mira arriba/abajo · 1-4 o F cambia de arma · ESC pausa",
      controlesToque: "Lado izquierdo: mover · lado derecho: mirar (arrastra en cualquier dirección) · botones: disparo, recarga y arma",
      armaPistola: "PISTOLA",
      armaEscopeta: "ESCOPETA",
      armaSubmetralhadora: "SUBFUSIL",
      armaPlasma: "CAÑÓN DE PLASMA",
      armaNova: "ARMA NUEVA: {nome}",
      armaBtn: "CAMBIO",
      comecar: "EMPEZAR MISIÓN",
      retomar: "REANUDAR",
      nova: "NUEVA PARTIDA",
      sair: "VOLVER A LOS JUEGOS",
      fogo: "DISPARO",
      recarga: "RECARGAR",
      pausaRotulo: "Pausar el juego de disparos",
      vida: "SALUD",
      municao: "MUNICIÓN",
      onda: "OLA {n}",
      placar: "PUNTOS",
      recarregando: "RECARGANDO",
      vazio: "SIN MUNICIÓN",
      resultado: "Llegaste a la oleada {onda} con {pontos} puntos.",
      recorde: "Récord: {n}",
    },

    defesa: {
      rotulo: "Juego de defensa de torres",
      titulo: "DEFENSA DE LA BASE",
      subtitulo: "Los robots invaden por el camino. ¡Construye torres para detenerlos antes de que lleguen a la base!",
      controlesToque: "Toca una torre de la tienda y luego un terreno libre para construir. Toca una torre construida para mejorarla o venderla.",
      controlesTeclado: "Haz clic en un terreno libre para construir. Las teclas 1 a 5 eligen la torre, ESPACIO inicia la ola, U mejora, SUPR vende, F cambia la velocidad, P pausa.",
      comecar: "EMPEZAR DEFENSA",
      retomar: "SEGUIR",
      nova: "REINICIAR",
      sair: "SALIR DE LA DEFENSA",
      pausado: "JUEGO EN PAUSA",
      fim: "BASE DESTRUIDA",
      resultado: "Resististe hasta la ola {onda} y destruiste {abates} robots.",
      recorde: "Mejor ola: {n}",
      novoRecorde: "¡NUEVO RÉCORD!",
      energia: "ENERGÍA",
      sucata: "CHATARRA",
      onda: "OLA",
      iniciarOnda: "INICIAR OLA {n}",
      auto: "AUTO ({n})",
      dicaAuto: "Arrastra el botón de la ola hacia arriba para activar el modo automático (olas sin parar); tócalo para desactivarlo.",
      ledAuto: "AUTO",
      faseCampo: "PRADERA",
      faseDeserto: "DESIERTO",
      faseNeve: "NIEVE",
      faseVulcao: "VOLCÁN",
      faseFabrica: "FACTORÍA",
      objetivo: "Objetivo: sobrevivir a {n} olas.",
      venceu: "¡BASE SALVADA!",
      resultadoVenceu: "Defendiste la base durante {n} olas y destruiste {abates} robots.",
      proxima: "SIGUIENTE NIVEL",
      faseLiberada: "¡Nuevo nivel desbloqueado!",
      emAndamento: "OLA EN CURSO",
      ondaVencida: "¡Ola {n} superada! +{bonus} de chatarra",
      velocidadeRotulo: "Velocidad del juego",
      pausaRotulo: "Pausar la defensa",
      torreAtiradora: "TIRADORA",
      torreMetralhadora: "AMETRALLADORA",
      torreCanhao: "CAÑÓN",
      torreGelo: "CRIOGÉNICA",
      torreSniper: "FRANCOTIRADOR",
      nivel: "Nivel {n}",
      melhorar: "MEJORAR ({custo})",
      vender: "VENDER POR {valor}",
      nivelMax: "AL MÁXIMO",
      semSucata: "¡Chatarra insuficiente!",
    },

    menu: {
      subtitulo: "¡Prepárate para acelerar!",
      jogar: "JUGAR",
      recordes: "RÉCORDS",
      opcoes: "OPCIONES",
      versao: "versión {versao}",
    },

    carros: {
      titulo: "ELIGE TU COCHE",
      botao: "COCHE: {nome}",
      escolher: "ELEGIR",
      anterior: "Coche anterior",
      proximo: "Coche siguiente",
      lista: "Coches disponibles",
      rubro: "RUBÍ",
      cobalto: "COBALTO",
      solar: "SOLAR",
      viper: "VÍPERA",
      fantasma: "FANTASMA",
      noturno: "NOCTURNO",
      novo: "COCHE DESBLOQUEADO",
      resumo: "Coche desbloqueado: {nome}",
      bloqueado: "BLOQUEADO",
      meta: "Haz {pontos} puntos en una partida para ganarlo",
      antes: "Desbloquea antes: {nome}",
    },

    missoes: {
      botao: "MISIONES: {feitas}/{total}",
      titulo: "MISIONES DEL DÍA",
      lista: "Misiones de hoy",
      pontos: "Haz {n} puntos en una partida",
      nivel: "Llega al nivel {n} en una partida",
      combo: "Alcanza el combo x{n} en una partida",
      desvios: "Esquiva {n} obstáculos hoy",
      powerups: "Recoge {n} power-ups hoy",
      quase: "Haz {n} casi-choques hoy",
      tempo: "Conduce {n} min hoy",
      partidas: "Juega {n} partidas hoy",
      concluida: "HECHA",
      estrelas: "Estrellas: {n}",
      sequencia: "Días seguidos: {n}",
      renova: "Misiones nuevas cada día, a medianoche",
      aviso: "MISIÓN CUMPLIDA",
      todas: "¡TODAS LAS MISIONES DE HOY!",
      resumo: "Misiones cumplidas: {n}",
    },

    oficina: {
      botao: "TALLER: {n} MONEDAS",
      titulo: "TALLER",
      carro: "Coche: {nome}",
      moedas: "Monedas: {n}",
      lista: "Mejoras del coche",
      desempenho: "RENDIMIENTO",
      aparencia: "APARIENCIA",
      motor: "MOTOR",
      motorAjuda: "El turbo gasta menos y se recarga más rápido; el motor suena más lleno",
      pneus: "NEUMÁTICOS",
      pneusAjuda: "El coche responde más rápido de lado y patina menos en el aceite",
      velocidadeAjuda: "Acelera más rápido, llega más lejos y gana más monedas",
      nivel: "Nivel {n}/{max}",
      melhorar: "MEJORAR: {preco}",
      maximo: "NIVEL MÁXIMO",
      semMoedas: "Monedas insuficientes",
      comprar: "COMPRAR: {preco}",
      usar: "USAR",
      emUso: "EN USO",
      anterior: "Opción anterior",
      proxima: "Opción siguiente",
      melhorado: "¡{nome} en el nivel {n}!",
      comprado: "Comprado: {nome}",
      resumo: "Monedas ganadas: {n}",
      cat: {
        pintura: "PINTURA",
        roda: "RUEDAS",
        neon: "NEÓN",
      },
      pintura: {
        original: "ORIGINAL",
        gelo: "HIELO",
        lima: "LIMA",
        laranja: "NARANJA",
        rosa: "ROSA",
        perola: "PERLA",
        grafite: "GRAFITO",
      },
      roda: {
        padrao: "ESTÁNDAR",
        branca: "FRANJA BLANCA",
        vermelha: "FRANJA ROJA",
        ciano: "FRANJA CIAN",
        dourada: "FRANJA DORADA",
      },
      neon: {
        nenhum: "SIN NEÓN",
        ciano: "NEÓN CIAN",
        rosa: "NEÓN ROSA",
        verde: "NEÓN VERDE",
        roxo: "NEÓN MORADO",
        dourado: "NEÓN DORADO",
      },
    },

    idioma: {
      rotulo: "IDIOMA",
    },

    termos: {
      turbo: "TURBO",
      turboVazio: "VACÍO",
    },

    hud: {
      pontos: "PUNTOS",
      velocidade: "VELOCIDAD",
      distancia: "DISTANCIA",
      nivel: "NIVEL {n}",
      pistaLarga: "¡PISTA MÁS ANCHA: {n} CARRILES!",
      combo: "COMBO",
      comboMaximo: "MÁXIMO",
      sequencia: "RACHA x{n}",
    },

    acessibilidade: {
      pausar: "Pausar el juego",
      telaCheia: "Pantalla completa",
      sairDaTelaCheia: "Salir de pantalla completa",
      turbo: "Activar el turbo",
      virarEsquerda: "Girar a la izquierda",
      virarDireita: "Girar a la derecha",
      idioma: "Idioma",
      unidadeVelocidade: "Unidad de velocidad",
      unidadeDistancia: "Unidad de distancia",
    },

    pausa: {
      titulo: "JUEGO EN PAUSA",
      continuar: "CONTINUAR",
      sair: "SALIR",
    },

    opcoes: {
      somLigado: "SONIDO: SÍ",
      somDesligado: "SONIDO: NO",
      particulasLigadas: "PARTÍCULAS: SÍ",
      particulasDesligadas: "PARTÍCULAS: NO",
      telaCheiaLigada: "PANT. COMPLETA: SÍ",
      telaCheiaDesligada: "PANT. COMPLETA: NO",
      controleTela: "CONTROL: TODA LA PANTALLA",
      controleLado: "CONTROL: UN LADO",
      controleBotoes: "CONTROL: BOTONES",
      ladoEsquerdo: "LADO: IZQUIERDO",
      ladoDireito: "LADO: DERECHO",
    },

    fimDeJogo: {
      titulo: "FIN DEL JUEGO",
      pontuacao: "Puntuación:",
      jogarNovamente: "JUGAR DE NUEVO",
      menuPrincipal: "MENÚ PRINCIPAL",
    },

    recordes: {
      vazio: "Aún no hay récords. ¡Completa una carrera!",
    },

    girar: {
      titulo: "GIRA EL DISPOSITIVO",
      texto: "Retro Turbo Racer se juega con el teléfono en horizontal.",
    },

    powerup: {
      nitro: "NITRO +{energia}",
      escudo: "¡ESCUDO!",
      lentidao: "CÁMARA LENTA",
      dobro: "PUNTOS x2",
    },

    quase: {
      nivel: {
        RENTE: "RASPÓN",
        PERTO: "CERCA",
        QUASE: "POR POCO",
      },
      aviso: "¡{nome}!",
    },

    combo: {
      subiu: "¡COMBO x{n}!",
      perdido: "COMBO PERDIDO",
      caiu: "COMBO BAJA A x{n}",
    },

    recompensas: {
      turbo: {
        botao: "ANUNCIO: +30 DE TURBO",
        garantido: "¡+30 de turbo garantizado para la próxima carrera!",
      },
      continuar: {
        botao: "ANUNCIO: CONTINUAR CON PROTECCIÓN",
      },
      anuncio: {
        titulo: "ANUNCIO SIMULADO",
        contagem: "Recompensa en {s} s",
        fechar: "CERRAR ANUNCIO",
      },
      aviso: {
        cancelado: "Anuncio no completado: no se dio ninguna recompensa. Puedes jugar con normalidad.",
        indisponivel: "Anuncio no disponible ahora. Puedes jugar con normalidad.",
      },
    },

    resumo: {
      combo: "Mejor combo: x{melhor} · Esquivas: {desvios} (+{pontos} pts)",
      powerups: "Power-ups recogidos: {coletados}{salvou}",
      escudoSalvou: " · El escudo te salvó {n}x",
      quase: "Casi choques: {total} (+{pontos} pts) · Mejor racha: x{sequencia}",
    },

    cenario: {
      cargaLarga: "CARGA ANCHA",
      outdoors: ["TURBO", "NITRO", "RETRO", "FUEL"],
      portico: ["TURBO", "RETRO"],
    },

    erro: {
      carregarArquivo: "No se pudo cargar un archivo del juego",
      generico: "Error en el juego",
      preparar: "No se pudo preparar el juego",
      iniciarPartida: "No se pudo iniciar la partida",
      recarregar: "Recargar",
      fechar: "Cerrar",
      dica: "Si el error continúa, recarga ignorando la caché (Ctrl+F5) y comprueba que se copiaron todos los archivos de la carpeta.",
    },

    formato: {
      ordinal: "{n}.º",
    },
  },
});
