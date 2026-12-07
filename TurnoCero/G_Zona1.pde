// ============================================================================
// ZONA 1: ARSENAL DE LA REVUELTA
// ============================================================================
// Coordenadas del mapa: x (horizontal) de 0 a 24, y (vertical) de 0 a 21.
// Puedes usar decimales en objetos y lámparas (ej: mesa(7.4, 3.2, verde)).

class Zona1 extends CreadorZona {

  // --------------------------------------------------------------------------
  // 1. CONFIGURACIÓN GENERAL, TEXTURAS Y DECORACIÓN DE LA ZONA 1
  // --------------------------------------------------------------------------
  void configurar() {
    nombreZona           = "Arsenal de la Revuelta";
    misionZona           = "Instala la bobina en el taller.";
    nombrePieza          = "Bobina";
    nombreMecanismo      = "Instalar bobina del taller";
    tipoMecanismo        = FUSIBLE;
    mecanismosNecesarios = 1;

    colorCielo           = #141317;
    colorAcento          = #E0A978;
    colorNeblina         = #975761;
    colorLuzFria         = #39495C;
    colorInstalacion     = #FA5F49;

    // Texturas por defecto (cambia el archivo o el tinte/tono, o pon un color sólido)
    texturaPiso("piso-taller.png", blanco);
    texturaPared("muro-arsenal.png", blanco);
    texturaTecho("techo.png", blanco);

    alturaPared          = 164;
    alturaTechoNormal    = 112;
    alturaTechoArena     = 164;

    tieneGrua            = true;
    tieneTaller          = true;
    tieneConductos       = true;
    tieneInstalaciones   = true;     // Tubo con manómetro y válvula
    tieneInfeccion       = true;     // Vísceras y tendones orgánicos
    tieneRaicesYCharcos  = true;     // Raíces en muros y charcos en suelo
    tieneEstandartes     = true;
    texturaEstandarte    = "estandarte-0.png";

    // Colores y escala opcionales de los tubos con vísceras (DEFAULT = original)
    escalaInstalacion       = 1.0;
    colorTuboInstalacion    = DEFAULT;
    colorBridaInstalacion   = DEFAULT;
    colorValvulaInstalacion = DEFAULT;
    colorManometro          = DEFAULT;
    escalaVisceras          = 1.0;
    colorViscerasClaro      = #CCAD97;
    colorViscerasOscuro     = #61413C;
    colorTendones           = DEFAULT;

    armaDesbloqueadaMision = 1; // Escopeta
    armaDesbloqueadaJefe   = 5; // Aguijón
  }

  // --------------------------------------------------------------------------
  // 2. ENTORNO: PAREDES, COBERTURAS Y BARRERAS
  //    Ejemplos:
  //      pared(5, 3);                          -> textura default
  //      pared(5, 3, verde);                   -> pared verde sólida
  //      pared(5, 3, TEXTURA_DEFAULT, rojo);   -> textura default teñida de rojo
  //      pared(5, 3, "muro-capilla.png", azul);-> otra textura con tono azul
  //      suelo(5, 3, dorado);                  -> cambia el suelo de una casilla
  // --------------------------------------------------------------------------
  void entorno() {
    definirTamano(25, 22);

    // Contorno exterior
    paredesHorizontal(0,  0, 24);
    paredesHorizontal(21, 0, 24);
    paredesVertical(0,  1, 20);
    paredesVertical(24, 1, 20);

    // Sala de entrada y taller (filas 1 a 6)
    pared(14, 1);
    camilla(11, 1);
    camilla(3, 2);
    barreraSalto(14, 2);
    pared(4, 3);
    pared(14, 3);
    paredesHorizontal(4, 1, 2);
    paredesHorizontal(4, 6, 8);
    atajoTaller(9, 4);
    paredesHorizontal(4, 10, 14);

    cobertura(4, 5);   cobertura(7, 5);   cobertura(10, 5);  cobertura(17, 5);
    pared(14, 5);
    pared(14, 6);      pared(20, 6);      cobertura(21, 6);

    // Muro divisor y compuerta central (fila 7)
    paredesHorizontal(7, 1, 6);
    compuerta(7, 7);
    paredesHorizontal(7, 8, 14);
    pared(17, 7);      cobertura(18, 7);

    // Pasillo y anexo este (filas 8 a 10)
    pared(14, 8);      pared(17, 8);      cobertura(22, 8);
    pared(14, 9);      paredesHorizontal(9, 15, 23);
    paredesHorizontal(10, 19, 23);

    // Barrera de rejillas de asedio (fila 11)
    paredesHorizontal(11, 1, 4);
    rejillaAsedio(5, 11);
    pared(6, 11);      pared(8, 11);
    rejillaAsedio(9, 11);
    paredesHorizontal(11, 10, 16);
    paredesHorizontal(11, 19, 23);

    // Arena del jefe y salida (filas 12 a 20)
    cobertura(3, 12);  cobertura(11, 12); cobertura(17, 12);
    paredesHorizontal(12, 19, 23);
    coberturaRompible(6, 13);
    coberturaRompible(8, 13);
    bloqueParedes(20, 13, 23, 20);
    cobertura(14, 16);
    cobertura(3, 17);
    cobertura(11, 18);

    // Estaciones de muro: tubos con manómetro, válvula y vísceras
    // Formato simple: instalacion(x, y, CARA_ARRIBA / CARA_DERECHA / CARA_ABAJO / CARA_IZQUIERDA)
    // Formato completo: instalacion(x, y, cara, conTubo, conVisceras, colorTubo, colorValvula, colorVisceras, escala)
    instalacion(7,  4, CARA_ARRIBA);
    instalacion(24, 4, CARA_IZQUIERDA);
    instalacion(0, 13, CARA_DERECHA);
    instalacion(13, 21, CARA_ARRIBA);
  }

  // --------------------------------------------------------------------------
  // 3. ILUMINACIÓN (lámparas: x, y, [lado, frente], color)
  // --------------------------------------------------------------------------
  void iluminacion() {
    lampara(7,  2, -34, -28, #D94142);
    lampara(7,  2,  34, -28, #FFAB64);
    lampara(7,  3,   0, -12, #FFD480); // Luz sobre la mesa central de inicio
    lampara(7,  6, -34, -28, #FFAB64);
    lampara(7,  6,  34, -28, #D94142);
    lampara(7, 10, -34, -28, #D94142);
    lampara(7, 10,  34, -28, #FFAB64);
    lampara(7, 14, -34, -28, #FFAB64);
    lampara(7, 14,  34, -28, #D94142);
    lampara(7, 18, -34, -28, #D94142);
    lampara(7, 18,  34, -28, #FFAB64);
    lampara(14, 2, -31,  32, #FFB568);
    lampara(22, 5,   0,  17, #FFE2A2);
  }

  // --------------------------------------------------------------------------
  // 4. OBJETOS, PUNTOS DE MISIÓN Y SUMINISTROS
  //    Puedes usar modelos simples o combinados:
  //      mesa(x, y, verde)               mesaYLibro(x, y, cafe, rojo)
  //      escritorioCompleto(x, y)        estanteriaLlena(x, y)
  //      taquillasTriples(x, y)          carroConBobina(x, y)
  // --------------------------------------------------------------------------
  void objetos() {
    // Puntos de misión
    inicio(7, 1);
    puestoDefensa(7, 8);
    posicionJefe(7, 16);
    piezaMision(22, 5);
    mecanismo(3, 5);
    salida(7, 20);

    // Suministros
    municion(20, 8);   salud(10, 6);      municion(7, 6);    municion(9, 3);
    escudo(3, 9);      acelerador(11, 9); salud(2, 13);      municion(12, 13);
    salud(8, 18);      municion(12, 19);

    // Mesa central de la entrada (personalizable desde Configuracion.pde o aquí)
    escritorioSimple(7, 3, COLOR_MESA_INICIO, ESCALA_MESA_INICIO);

    // Mobiliario de entrada y taller
    taquillasTriples(1, 1);
    escritorioCompleto(2, 1);
    estanteriaLlena(4, 1);
    escritorioCompleto(9, 1);
    estanteriaLlena(10, 1);
    estanteriaLlena(16, 1);
    estanteriaLlena(17, 1);
    taquillasTriples(23, 1);
    carroConBobina(2, 3);
    escritorioCompleto(8, 3);
    taquillasTriples(12, 3);
    carroConBobina(19, 3);
    escritorioCompleto(16, 4);
    barandal(18, 4, DEFAULT, 1.0, 90);
    barandal(18, 5, DEFAULT, 1.0, 90);
    estanteriaLlena(19, 5);
    carroConBobina(13, 6);
    tabique(16, 6);
    tabique(17, 6);

    // Compuerta y accesos
    carroConBobina(16, 7);
    escritorioCompleto(23, 7);
    taquillasTriples(15, 8);
    escritorioCompleto(4, 9);
    taquillasTriples(1, 10);
    carroConBobina(13, 10);

    // Sala del jefe y salida
    escritorioCompleto(14, 13);
    taquillasTriples(18, 13);
    taquillasTriples(19, 13);
    estanteriaLlena(1, 14);
    estanteriaLlena(2, 14);
    carroConBobina(16, 14);
    carroConBobina(3, 15);
    tabique(13, 15);
    tabique(14, 15);
    tabique(15, 15, DEFAULT, 1.0, 90);
    barandal(1, 16);
    barandal(2, 16);
    tabique(15, 16, DEFAULT, 1.0, 90);
    compresor(18, 16);
    escritorioCompleto(13, 17);
    barandal(14, 18);
    barandal(15, 18);
    escritorioCompleto(18, 18);
    compresor(1, 19);
    compresor(3, 19);
    carroConBobina(18, 19);
    estanteriaLlena(14, 20);
    estanteriaLlena(15, 20);

    // Objetos pequeños sobre coberturas y mesas de trabajo
    expediente(22, 5, 18, -4, 35, 0);
    expediente(11, 1, -8, -8, 27, 0);
    bandeja(11, 1, 15, 11, 26, 0);
    jeringa(11, 1, 13, 10, 29.5, 0);
    jeringa(4, 5, 12, 5, 49, 0);
    libro(7, 5, 10, -7, 48, 0);
    jeringa(10, 5, 12, 5, 49, 0);
    libro(17, 5, 10, -7, 48, 0);
    jeringa(21, 6, 12, 5, 49, 0);
    jeringa(18, 7, 12, 5, 49, 0);
    libro(22, 8, 10, -7, 48, 0);
    jeringa(3, 12, 12, 5, 49, 0);
    jeringa(11, 12, 12, 5, 49, 0);
    jeringa(17, 12, 12, 5, 49, 0);
    libro(14, 16, 10, -7, 48, 0);
    libro(3, 17, 10, -7, 48, 0);
    jeringa(11, 18, 12, 5, 49, 0);
  }

  // --------------------------------------------------------------------------
  // 5. ENEMIGOS Y OLEADAS DE LA ZONA 1
  // --------------------------------------------------------------------------
  void enemigos() {
    // Patrulla inicial
    ponerAcechador(5, 6);
    ponerAcechador(11, 5);
    ponerCorredor(18, 3);
    ponerAcechador(22, 4);
    ponerCorredor(21, 7);

    // Oleadas al activar el puesto
    oleada(acechador(7, 12), corredor(7, 13), acechador(7, 14), acechador(8, 15));
    oleada(corredor(5, 12), vigia(9, 12), acechador(7, 14), corredor(8, 15), acechador(4, 16));
    oleada(vigia(7, 14), corredor(5, 13), corredor(9, 13), acechador(8, 15), acechador(10, 16), corredor(6, 15));
  }
}
