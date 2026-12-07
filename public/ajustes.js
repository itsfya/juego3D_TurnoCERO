// ============================================================================
// CONFIGURACIÓN COMPLETA 1:1 CON PROCESSING (A_AjustesRapidos .. E_Enemigos)
// ============================================================================
// Unidades idénticas a Processing: CELDA = 82, ALTO_MURO = 112.

const CELDA = 82;
const ALTO_MURO = 112;

const AJUSTES = {
  // 1. Interruptores visuales 3D y de escenario
  LUCES: true,
  BRILLOS: true,
  SOMBRAS: true,
  NIEBLA: true,
  LLUVIA: true,
  TEXTURAS_ACTIVAS: true,
  CONDUCTOS_ACTIVOS: true,
  DECORACION_PARED_ACTIVA: true,
  VISCERAS_ACTIVAS: true,
  ESTANDARTES_ACTIVOS: true,
  CIUDAD_AZOTEA_ACTIVA: true,
  MANCHAS_SANGRE_ACTIVAS: true,

  // 2. Interruptores de HUD 2D
  HUD_ACTIVO: true,
  MINIMAPA: true,
  SONDA_SIEMPRE_ACTIVA: false,
  BORDES: true,
  MIRA_ACTIVA: true,
  INDICADOR_COMBO_ACTIVO: true,
  PANEL_ARMAS_ACTIVO: true,
  MOSTRAR_ARMA: true,
  BALANCEO_CAMARA: true,

  // 3. Interruptores de jugabilidad, enemigos y modo prueba (idénticos a A_AjustesRapidos.pde)
  ENEMIGOS: true,
  MOVIMIENTO_ENEMIGO: true,
  ATAQUES_ENEMIGOS: true,
  ANIMAR_ENEMIGOS: true,
  MOSTRAR_BARRAS_ATAQUE: true,
  JEFES: true,
  JEFES_INMORTALES: false,
  ARMAS_DE_FUEGO: true,
  REJILLAS_CAEN: true,
  SONIDO: true,

  MODO_INVENCIBLE: false,
  MUNICION_INFINITA: false,
  TODAS_LAS_ARMAS: false,
  PUERTA_SIEMPRE_ABIERTA: false,
  SALTO_INFINITO: false,

  PERMITIR_SALTAR: true,
  PERMITIR_ESQUIVAR: true,
  PERMITIR_DESLIZAR: true,
  PERMITIR_PARRY: true,
  PERMITIR_MARTILLO: true,

  // 4. Inicio de partida, cámara y ambiente
  NIVEL_INICIAL: 1,
  VIDA_INICIAL: 100,
  ENERGIA_ESCUDO: 100,
  REGENERACION_ESCUDO: 27,
  GIRO_TECLADO: 2.33,
  VELOCIDAD_MIRA: 720,
  VISION_GRADOS: 62,
  ALTURA_OJOS: 62,
  DISTANCIA_VISION_3D: 2650,
  SENSIBILIDAD_BALANCEO: 1.0,
  BRILLO_ESCENA: 12,
  CAMARA_ESTABLE: false,

  // 5. Física exacta de Processing (unidades Processing / s)
  VELOCIDAD_JUEGO: 1.0,
  VELOCIDAD_CAMINAR: 275,
  IMPULSO_SALTO: 250,
  GRAVEDAD: 690,
  VELOCIDAD_IMPULSO: 665,
  DURACION_IMPULSO: 0.18,
  RECARGA_IMPULSO: 0.66,
  VELOCIDAD_DESLIZ: 410,
  TIEMPO_DESLIZ: 0.44,
  RECARGA_PARRY: 0.62,
  TIEMPO_COMBO: 3.6,

  MULTIPLICADOR_DANO_JUGADOR: 1.0,
  MULTIPLICADOR_DANO_ENEMIGO: 1.0,
  MULTIPLICADOR_VIDA_ENEMIGOS: 1.0,
  MULTIPLICADOR_VELOCIDAD_ENEMIGO: 1.0,
  ESCALA_GLOBAL_ENEMIGOS: 1.0,

  VIDA_AL_CAMBIAR_ZONA: 35,
  VIDA_AL_PARRY: 8,
  VIDA_POR_BAJA_CERCANA: 5,

  // 6. Multiplicador y personalización rápida de enemigos
  CANTIDAD_COPIAS_ENEMIGOS: 1,
  REEMPLAZAR_FIGURA_ENEMIGOS: -1,
  FORMA_GEOMETRICA_ENEMIGOS: 0,
  APLICAR_FORMA_A_JEFES: false,
  TINTE_GLOBAL_ENEMIGOS: null,
  COLOR_NUCLEO_GLOBAL_ENEMIGOS: null,
  FIGURAS: [0, 1, 2, 3, 4, 5],
  ATAQUE_POR_TIPO: [0, 1, 2],
  FORZAR_ATAQUE_ENEMIGOS: -1,
  ESTILO_ANIMACION_ENEMIGOS: 0,
  VELOCIDAD_ANIMACION_ENEMIGOS: 1.0,

  // 7. Cámaras extra (F3), transformaciones y armas
  MODO_CAMARA: 0,
  DISTANCIA_TERCERA_PERSONA: 88,
  VELOCIDAD_GIRO_OBJETOS: 1.0,
  INTENSIDAD_SESGADO_VIENTO: 1.0,
  ESPEJO_HORIZONTAL_MUNDO: false,
  ESCALA_GLOBAL_MUEBLES: 1.0,
  TINTE_GLOBAL_MUEBLES: null,

  MULTIPLICADOR_CADENCIA_ARMAS: 1.0,
  RECARGA_INSTANTANEA: false,
  DISPARO_AUTOMATICO: true,
  ESCALA_ARMA_MANO: 1.0,
  TINTE_ARMA_MANO: null,

  // 8. Ratón 360° (F4) y Mando / Gamepad
  GIRO_CON_RATON: true,
  SENSIBILIDAD_RATON: 1.0,
  INVERTIR_EJE_Y_RATON: false,
  RUEDA_CAMBIA_ARMA: true,

  MANDO_ACTIVO: true,
  SENSIBILIDAD_MANDO: 1.0,
  ZONA_MUERTA_MANDO: 0.16,
  INVERTIR_EJE_Y_MANDO: false
};

// Configuración exacta de B_Armas.pde:
// [nombre, capacidad, reserva, dano, perdigones, cadenciaSeg, recargaNormal, dispersion, alcance, penetracion, explosiva, luzHex, ancho, largo]
const ARMAS_CFG = [
  ["Pistola",         12, 72,  29,  1, 0.27,  0.95, 0.010,  960, 1, false, "#A5B8BA",  56, 132],
  ["Escopeta",         6, 30,  16,  7, 0.65,  1.25, 0.095,  455, 1, false, "#D69662",  94, 179],
  ["Rifle de pulsos", 24, 108, 23,  1, 0.13,  1.30, 0.016, 1050, 3, false, "#6AE4D3",  87, 160],
  ["Clavador",         5, 28,  102, 1, 0.56,  1.34, 0.000, 1320, 2, false, "#FFB86C",  71, 195],
  ["Arco de plasma",  12, 64,  23,  3, 0.27,  1.13, 0.042,  780, 2, false, "#F98EAA", 119, 160],
  ["Aguijón",         36, 180, 12,  1, 0.078, 0.86, 0.048,  720, 1, false, "#B3E286",  76, 146],
  ["Rompealmas",       4, 24,  92,  1, 0.62,  1.32, 0.000,  850, 1, true,  "#FF8C66", 130, 185]
];

// Compatibilidad con referencias cortas [Nombre, Capacidad, Daño, Tasa, Perdigones]
const ARMAS = ARMAS_CFG.map(a => [a[0], a[1], a[3], 1 / a[5], a[4]]);

const MARTILLO_CFG = {
  danoNormal: 32,
  danoTercero: 62,
  danoContra: 98,
  alcance: 79
};

// Configuración exacta de E_Enemigos.pde (0=Golpe, 1=Embestida, 2=Orbe)
const ATAQUE_GOLPE = 0, ATAQUE_EMBESTIDA = 1, ATAQUE_ORBE = 2;
const ENEMIGOS_CFG = [
  {
    nombre: "Acechador", figura: 0, tipoAtaque: ATAQUE_GOLPE,
    vida: 62, velocidad: 133, dano: 14, radio: 18, alto: 67, escala: 1.0,
    alcanceAtaque: 42, esperaAtaque: 0.52, duracionPreparacion: 0.40, grosorRelieve: 1.0,
    colorNucleo: "#F27B66", colorCentroNucleo: "#FFE5C2",
    colorBarraFondo: "#2C171C", colorBarraAviso: "#F6A568", colorBarraLista: "#A5F3FF",
    animacionActiva: true, ritmoMarcha: 0.078, amplitudBrazos: 0.40, amplitudPiernas: 0.34,
    amplitudRespirar: 0.035, inclinacionPaso: 0.065, balanceoPaso: 0.062,
    duracionCaida: 0.48, tiempoCadaver: 2.50
  },
  {
    nombre: "Corredor", figura: 1, tipoAtaque: ATAQUE_EMBESTIDA,
    vida: 50, velocidad: 207, dano: 16, radio: 18, alto: 67, escala: 1.0,
    alcanceAtaque: 105, esperaAtaque: 1.03, duracionPreparacion: 0.37, grosorRelieve: 1.0,
    colorNucleo: "#FFA467", colorCentroNucleo: "#FFE5C2",
    colorBarraFondo: "#2C171C", colorBarraAviso: "#F6A568", colorBarraLista: "#A5F3FF",
    animacionActiva: true, ritmoMarcha: 0.105, amplitudBrazos: 0.40, amplitudPiernas: 0.60,
    amplitudRespirar: 0.035, inclinacionPaso: 0.065, balanceoPaso: 0.062,
    duracionCaida: 0.48, tiempoCadaver: 2.50
  },
  {
    nombre: "Vigía", figura: 2, tipoAtaque: ATAQUE_ORBE,
    vida: 114, velocidad: 104, dano: 20, radio: 23, alto: 80, escala: 1.0,
    alcanceAtaque: 410, esperaAtaque: 1.65, duracionPreparacion: 0.69, grosorRelieve: 1.0,
    colorNucleo: "#FA74B2", colorCentroNucleo: "#FFE5C2",
    colorBarraFondo: "#2C171C", colorBarraAviso: "#F6A568", colorBarraLista: "#A5F3FF",
    animacionActiva: true, ritmoMarcha: 0.078, amplitudBrazos: 0.40, amplitudPiernas: 0.34,
    amplitudRespirar: 0.035, inclinacionPaso: 0.065, balanceoPaso: 0.062,
    duracionCaida: 0.48, tiempoCadaver: 2.50
  },
  {
    nombre: "El Capataz", figura: 3, tipoAtaque: ATAQUE_EMBESTIDA,
    vida: 360, velocidad: 62, dano: 28, radio: 31, alto: 105, escala: 1.0,
    alcanceAtaque: 42, esperaAtaque: 0.52, duracionPreparacion: 0.40, grosorRelieve: 1.0,
    colorNucleo: "#FF9F6A", colorCentroNucleo: "#FFE5C2",
    colorBarraFondo: "#2C171C", colorBarraAviso: "#B95347", colorBarraLista: "#A5F3FF",
    animacionActiva: true, ritmoMarcha: 0.059, amplitudBrazos: 0.40, amplitudPiernas: 0.34,
    amplitudRespirar: 0.035, inclinacionPaso: 0.065, balanceoPaso: 0.062,
    duracionCaida: 0.48, tiempoCadaver: 2.50
  },
  {
    nombre: "La Bobina", figura: 4, tipoAtaque: ATAQUE_ORBE,
    vida: 455, velocidad: 48, dano: 23, radio: 29, alto: 96, escala: 1.0,
    alcanceAtaque: 42, esperaAtaque: 0.52, duracionPreparacion: 0.40, grosorRelieve: 1.0,
    colorNucleo: "#82F5DB", colorCentroNucleo: "#FFE5C2",
    colorBarraFondo: "#2C171C", colorBarraAviso: "#89F5DF", colorBarraLista: "#A5F3FF",
    animacionActiva: true, ritmoMarcha: 0.059, amplitudBrazos: 0.40, amplitudPiernas: 0.34,
    amplitudRespirar: 0.035, inclinacionPaso: 0.065, balanceoPaso: 0.062,
    duracionCaida: 0.48, tiempoCadaver: 2.50
  },
  {
    nombre: "El Celador", figura: 5, tipoAtaque: ATAQUE_ORBE,
    vida: 570, velocidad: 62, dano: 27, radio: 31, alto: 105, escala: 1.0,
    alcanceAtaque: 42, esperaAtaque: 0.52, duracionPreparacion: 0.40, grosorRelieve: 1.0,
    colorNucleo: "#FF6058", colorCentroNucleo: "#FFE5C2",
    colorBarraFondo: "#2C171C", colorBarraAviso: "#F18462", colorBarraLista: "#A5F3FF",
    animacionActiva: true, ritmoMarcha: 0.059, amplitudBrazos: 0.40, amplitudPiernas: 0.34,
    amplitudRespirar: 0.035, inclinacionPaso: 0.065, balanceoPaso: 0.062,
    duracionCaida: 0.48, tiempoCadaver: 2.50
  }
];

// Configuración exacta de D_Efectos3D.pde y C_Efectos2D.pde
const EFECTOS_3D = {
  velocidadOrbe: 360,
  velocidadOrbeDevuelto: 790,
  radioOrbe: 12,
  radioOrbeDevuelto: 10,
  vidaOrbe: 2.6,
  velocidadGiroOrbe: 14,
  velocidadGiroDevuelto: 23,
  colorOrbeEnemigo: "#FF75B0",
  colorOrbeEnergia: "#F755A2",
  colorOrbeDevuelto: "#92FFDD",
  colorOrbeDevueltoEnerg: "#70F8D4",
  colorOrbeNucleo: "#FFEACF",
  segmentosEstelaOrbe: 4,
  danoOrbe: 20,
  danoOrbeDevuelto: 84,
  radioExplosionDevuelto: 79,
  danoExplosionDevuelto: 37,

  colorTrazoNormal: "#FFC879",
  colorTrazoPulso: "#84F8F0",
  grosorTrazoNormal: 1.4,
  grosorTrazoPulso: 3.0,
  duracionTrazoNormal: 0.045,
  duracionTrazoPulso: 0.11,

  colorExplosion: "#FFA47B",
  radioExplosion: 112,
  danoExplosion: 58,

  colorOndaParry: "#6AC7FF",
  radioOndaParry: 83,
  duracionOnda: 0.30,

  tamanoParticula: 4.0,
  gravedadParticulas: 410,
  colorChispasOrbe: "#F789BA",
  colorChispasEsquive: "#7DE8EE",
  colorChispasParry: "#A8FFF0",
  colorCascotes: "#796872",
  cantidadCascotes: 9,

  sangreActiva: true,
  gotasPorImpacto: 9,
  gotasPorMuerte: 28,
  fragmentosPorMuerte: 3,
  colorSangreOscura: "#781B31",
  colorSangreClara: "#D63F50",
  colorFragmentoCarne: "#5F2736",
  colorFragmentoHueso: "#C99A82",
  escalaManchaMuerte: 2.15,
  maxManchasSuelo: 130,
  maxSangreEnMuros: 42,

  colorRejilla: "#717480",
  colorDestelloRejilla: "#CF896A",
  segundosCaidaRejilla: 0.85,

  cantidadLluvia: 148,
  colorLluvia: "#94C7EB",
  opacidadLluvia: 130,
  velocidadLluvia: 320,
  largoLluvia: 12,

  colorAlarmaAsalto: "#ED262D",
  colorPuestoInactivo: "#3E4551",
  colorPuestoListo: "#E6B981",
  colorPuestoActivo: "#FF4559",
  colorPuertaAbierta: "#77FFD0",
  colorPuertaAlarma: "#FF566F"
};

const EFECTOS_2D = {
  minimapaAnchoMax: 132,
  minimapaAltoMax: 119,
  minimapaMargenDerecho: 30,
  minimapaMargenSuperior: 28,
  minimapaBordeFondo: 9,
  minimapaRadioEsquinas: 4,
  minimapaSeparacionCeldas: 0.55,
  minimapaColorFondo: "#0E1725",
  minimapaOpacidadFondo: 227 / 255,
  minimapaColorMuro: "#202D43",
  minimapaColorSuelo: "#43556A",
  minimapaColorMueble: "#555247",
  minimapaColorPuertaCerrada: "#FF6475",
  minimapaColorPuertaAbierta: "#75E3B2",
  minimapaColorObjetivo: "#E6B282",
  minimapaColorPuesto: "#F48183",
  minimapaColorJugador: "#9AF2E0",
  minimapaTamanoJugador: 4.0,
  minimapaColorPulsoSonda: "#E6B282",
  minimapaTamanoBasePulso: 9,
  minimapaAmplitudPulso: 4,
  minimapaVelocidadPulso: 8,
  minimapaMostrarEnemigos: false,
  minimapaColorEnemigo: "#FF5C6C",
  minimapaColorJefe: "#FFD368",
  minimapaTamanoEnemigo: 3.5,

  colorVigneta: "#0B040B",
  colorHexagonosEscudo: "#3898FF",
  cantidadHexagonosPorLado: 7,
  radioHexagonoX: 21,
  radioHexagonoY: 31,

  colorPantallaParry: "#4097FF",
  opacidadPantallaParry: 22 / 255,
  colorPantallaDano: "#FF4554",

  colorLineasImpulso: "#87F2F8",
  cantidadLineasImpulso: 34,
  grosorLineasImpulso: 2.0,

  colorMira: "#EEE4D9",
  colorMiraPuesto: "#FFD2C2",
  colorSombraMira: "#0C131D",
  largoMira: 6,
  separacionMira: 4,
  colorAnilloGuardia: "#5BAAFF",
  colorAnilloParry: "#FFF0A6",
  colorArcoParry: "#8BEAFF",
  diametroArcoParry: 57,
  colorImpactoNormal: "#EEE4D9",
  colorImpactoBaja: "#E6B282",
  colorTextoParry: "#B6FFDD",
  colorTextoDefensa: "#F4CB91",

  colorPanelHUD: "#0E1725",
  opacidadPanelHUD: 230 / 255,
  colorBarraFondo: "#354155",
  colorVidaAlta: "#75E3B2",
  colorVidaBaja: "#FF6475",
  umbralVidaBaja: 30,
  colorBarraEscudo: "#83ECF2",
  colorBarraImpulso: "#83ECF2",
  colorTextoHUD: "#EEE4D9",
  colorTextoSecundario: "#BBB3AD",
  colorAcentoHUD: "#E6B282",
  colorVidaJefe: "#FF697B",
  colorVidaJefeExpuesto: "#FFD368",

  colorMartilloMango: "#202631",
  colorMartilloFilo: "#6D7782",
  colorMartilloCabeza: "#323343",
  colorMartilloLuz: "#60BAFA"
};
