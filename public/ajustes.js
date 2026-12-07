// ============================================================================
// AJUSTES RÁPIDOS DE LA EDICIÓN WEB (Equivalente a A_AjustesRapidos.pde + B_Armas.pde)
// ============================================================================
// Cambia cualquier valor aquí o ajústalo en vivo desde el botón "Ajustes" del menú.

const AJUSTES = {
  // 1. Interruptores gráficos 3D y de interfaz 2D
  LUCES: true,
  BRILLOS: true,
  SOMBRAS: true,
  NIEBLA: true,
  BRILLO_ESCENA: 12,
  LLUVIA: true,
  MINIMAPA: true,
  BORDES: true,
  MOSTRAR_ARMA: true,
  BALANCEO_CAMARA: true,

  // 2. Cámara, perspectiva y sector inicial
  MODO_CAMARA: 0,               // 0 = Primera persona, 1 = Tercera persona, 2 = Orbital (F3 alterna)
  VISION_GRADOS: 62,            // Campo de visión vertical (45° a 100°)
  NIVEL_INICIAL: 1,             // Sector inicial por defecto (1, 2 o 3)
  GIRO_TECLADO: 2.33,           // Velocidad de giro con flechas (rad/s)

  // 3. Reglas de combate y audio
  ENEMIGOS: true,
  MOVIMIENTO_ENEMIGO: true,
  ATAQUES_ENEMIGOS: true,
  ANIMAR_ENEMIGOS: true,
  JEFES: true,
  ARMAS_DE_FUEGO: true,
  TODAS_LAS_ARMAS: true,
  SONIDO: true,
  MULTIPLICADOR_CADENCIA_ARMAS: 1.0,

  // 4. Multiplicador y personalización rápida de enemigos
  CANTIDAD_COPIAS_ENEMIGOS: 1,  // 1 = normal, 2 = doble horda, 3 = triple horda
  FORMA_GEOMETRICA_ENEMIGOS: 0, // 0 = modelo articulado original, 1 = robots cubos, 2 = drones/orbes, 3 = monolitos
  TINTE_GLOBAL_ENEMIGOS: null,  // Ej: "#75e3b2", "#d94142", "#ad64ce" (null = color original)
  ESTILO_ANIMACION_ENEMIGOS: 0, // 0 = marcha normal, 1 = frenética, 2 = flotando, 3 = giro 360°, 4 = saltarín
  VELOCIDAD_ANIMACION_ENEMIGOS: 1.0,
  FIGURAS: [0, 1, 2, 3, 4, 5],  // Siluetas de acechador, corredor, vigía y los 3 jefes
  ATAQUE_POR_TIPO: [0, 1, 2],   // 0 = golpe, 1 = embestida, 2 = orbe
  FORZAR_ATAQUE_ENEMIGOS: -1,   // -1 = normal, 0..2 = obliga a todos a usar ese ataque

  // 5. Transformaciones globales del escenario y mobiliario
  VELOCIDAD_GIRO_OBJETOS: 1.0,
  INTENSIDAD_SESGADO_VIENTO: 1.0,
  ESPEJO_HORIZONTAL_MUNDO: false,
  ESCALA_GLOBAL_MUEBLES: 1.0,
  TINTE_GLOBAL_MUEBLES: null,   // Ej: "#d7ac72" para teñir muebles de dorado

  // 6. Giro con Ratón 360° (Pointer Lock) y Soporte de Mandos / Gamepad (controles.js)
  GIRO_CON_RATON: true,         // F4 activa/desactiva la captura del ratón
  SENSIBILIDAD_RATON: 1.0,
  INVERTIR_EJE_Y_RATON: false,
  RUEDA_CAMBIA_ARMA: true,

  MANDO_ACTIVO: true,           // Usa la API estándar navigator.getGamepads()
  SENSIBILIDAD_MANDO: 1.0,
  ZONA_MUERTA_MANDO: 0.16,
  INVERTIR_EJE_Y_MANDO: false
};

// Catálogo de las 7 armas: [Nombre, Cargador, Daño por impacto, Disparos/seg, Perdigones]
const ARMAS = [
  ["Pistola",          12, 29,  3.70, 1],
  ["Escopeta",          6, 16,  1.55, 7],
  ["Rifle de pulsos",  24, 23,  7.60, 1],
  ["Clavador",          5, 102, 1.80, 1],
  ["Arco de plasma",   12, 23,  3.50, 3],
  ["Aguijón",          36, 12, 12.80, 1],
  ["Rompealmas",        4, 92,  1.60, 1]
];
