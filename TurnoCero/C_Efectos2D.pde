// ============================================================================
// PERSONALIZAR EFECTOS 2D, MINIMAPA Y HUD
// ============================================================================
// Controla todos los colores, tamaños, posiciones y animaciones 2D en pantalla:
// minimapa, pulso de la sonda, bordes de escudo, líneas de impulso, mira y paneles.

final ConfigEfectos2D efectos2D = new ConfigEfectos2D();

class ConfigEfectos2D {
  // --------------------------------------------------------------------------
  // 1. MINIMAPA 2D (tamaño, colores y efectos del radar)
  // --------------------------------------------------------------------------
  boolean minimapaActivo             = true;     // Mostrar u ocultar minimapa
  float   minimapaAnchoMax           = 132;      // Ancho máximo en píxeles
  float   minimapaAltoMax            = 119;      // Alto máximo en píxeles
  float   minimapaMargenDerecho      = 30;       // Distancia al borde derecho
  float   minimapaMargenSuperior     = 28;       // Distancia al borde superior
  float   minimapaBordeFondo         = 9;        // Margen interior del cuadro
  float   minimapaRadioEsquinas      = 4;        // Redondeado del marco
  float   minimapaSeparacionCeldas   = 0.55;     // Espacio entre baldosas
  int     minimapaColorFondo         = #0E1725;
  int     minimapaOpacidadFondo      = 227;      // 0 a 255
  int     minimapaColorMuro          = #202D43;
  int     minimapaColorSuelo         = #43556A;
  int     minimapaColorMueble        = #555247;
  int     minimapaColorPuertaCerrada = #FF6475;
  int     minimapaColorPuertaAbierta = #75E3B2;
  int     minimapaColorObjetivo      = #E6B282;
  int     minimapaColorPuesto        = #F48183;
  int     minimapaColorJugador       = #9AF2E0;
  float   minimapaTamanoJugador      = 4.0;      // Tamaño del triángulo del jugador
  boolean minimapaUsarColorPared     = true;     // Si pintas una pared de verde, se ve verde en el minimapa

  // Efectos 2D sobre el minimapa (pulso de sonda H y puntos opcionales)
  boolean minimapaPulsoSondaActivo   = true;
  int     minimapaColorPulsoSonda    = #E6B282;
  float   minimapaTamanoBasePulso    = 9;
  float   minimapaAmplitudPulso      = 4;
  float   minimapaVelocidadPulso     = 8;

  boolean minimapaMostrarEnemigos    = false;    // Pon true para ver puntos de enemigos en el minimapa
  int     minimapaColorEnemigo       = #FF5C6C;
  int     minimapaColorJefe          = #FFD368;
  float   minimapaTamanoEnemigo      = 3.5;

  // --------------------------------------------------------------------------
  // 2. EFECTOS 2D EN PANTALLA (viñeta, escudo, impulso, parry y daño)
  // --------------------------------------------------------------------------
  boolean bordesActivos              = true;
  int     colorVigneta               = #0B040B;  // Sombra en las esquinas
  boolean hexagonosEscudoActivos     = true;
  int     colorHexagonosEscudo       = #3898FF;
  int     cantidadHexagonosPorLado   = 7;
  float   radioHexagonoX             = 21;
  float   radioHexagonoY             = 31;

  int     colorPantallaParry         = #4097FF;
  int     opacidadPantallaParry      = 22;
  int     colorPantallaDano          = #FF4554;
  int     opacidadPantallaDano       = 255;

  boolean lineasImpulsoActivas       = true;     // Rayas de velocidad al usar Shift
  int     colorLineasImpulso         = #87F2F8;
  int     cantidadLineasImpulso      = 34;
  float   grosorLineasImpulso        = 2.0;

  // --------------------------------------------------------------------------
  // 3. MIRA, ANILLO DE PARRY Y MARCADORES DE IMPACTO
  // --------------------------------------------------------------------------
  int     colorMira                  = #EEE4D9;
  int     colorMiraPuesto            = #FFD2C2;
  int     colorSombraMira            = #0C131D;
  float   largoMira                  = 6;
  float   separacionMira             = 4;
  int     colorAnilloGuardia         = #5BAAFF;
  int     colorAnilloParry           = #FFF0A6;
  int     colorArcoParry             = #8BEAFF;
  float   diametroArcoParry          = 57;
  int     colorImpactoNormal         = #EEE4D9;
  int     colorImpactoBaja           = #E6B282;
  int     colorTextoParry            = #B6FFDD;
  int     colorTextoDefensa          = #F4CB91;

  // --------------------------------------------------------------------------
  // 4. PANELES DEL HUD Y DIBUJO 2D DEL ARMA
  // --------------------------------------------------------------------------
  int     colorPanelHUD              = #0E1725;
  int     opacidadPanelHUD           = 230;
  int     colorBarraFondo            = #354155;
  int     colorVidaAlta              = #75E3B2;
  int     colorVidaBaja              = #FF6475;
  int     umbralVidaBaja             = 30;
  int     colorBarraEscudo           = #83ECF2;
  int     colorBarraImpulso          = #83ECF2;
  int     colorTextoHUD              = #EEE4D9;
  int     colorTextoSecundario       = #BBB3AD;
  int     colorAcentoHUD             = #E6B282;
  int     colorVidaJefe              = #FF697B;
  int     colorVidaJefeExpuesto      = #FFD368;

  boolean armaVisible                = true;
  float   escalaArmaPantalla         = 1.0;
  float   amplitudBalanceoArma       = 1.0;
  int     colorMartilloMango         = #202631;
  int     colorMartilloFilo          = #6D7782;
  int     colorMartilloCabeza        = #323343;
  int     colorMartilloLuz           = #60BAFA;
}
