// ============================================================================
// ARMAS Y MARTILLO (Estadísticas y colores de las 7 armas)
// ============================================================================
// Cambia daño, cargador, reserva, perdigones, cadencia, recarga, dispersión,
// alcance, color de luz y tamaño visual en pantalla.

final ConfigArmas configArmas = new ConfigArmas();

class ConfigArmas {
  // Martillo cuerpo a cuerpo (tecla Q)
  int   danoMartilloNormal  = 32;
  int   danoMartilloTercero = 62;
  int   danoMartilloContra  = 98;    // Daño justo después de hacer un parry
  float alcanceMartillo     = 79;

  // Perfiles visuales de las 7 armas (en orden 1..7)
  int[] anchos = {56, 94, 87, 71, 119, 76, 130};
  int[] largos = {132, 179, 160, 195, 160, 146, 185};
  int[] luces  = {#A5B8BA, #D69662, #6AE4D3, #FFB86C, #F98EAA, #B3E286, #FF8C66};
}

// Crea las 7 armas del inventario. La fila 0 es la inicial.
// Orden: nombre, cargador, reserva, daño, proyectiles, segundos entre tiros,
// segundos de recarga, dispersión (radianes), alcance, penetración, ¿explosiva?
Arma[] crearArmas() {
  return new Arma[] {
    new Arma("Pistola",         12, 72,  29,  1, 0.27,  0.95, 0.010,  960, 1, false),
    new Arma("Escopeta",         6, 30,  16,  7, 0.65,  1.25, 0.095,  455, 1, false),
    new Arma("Rifle de pulsos", 24, 108, 23,  1, 0.13,  1.30, 0.016, 1050, 3, false),
    new Arma("Clavador",         5, 28,  102, 1, 0.56,  1.34, 0.000, 1320, 2, false),
    new Arma("Arco de plasma",  12, 64,  23,  3, 0.27,  1.13, 0.042,  780, 2, false),
    new Arma("Aguijón",         36, 180, 12,  1, 0.078, 0.86, 0.048,  720, 1, false),
    new Arma("Rompealmas",       4, 24,  92,  1, 0.62,  1.32, 0.000,  850, 1, true)
  };
}
