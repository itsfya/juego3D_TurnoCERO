// ============================================================================
// ZONA 3: AZOTEA DEL RITO
// ============================================================================

class Zona3 extends CreadorZona {

  // --------------------------------------------------------------------------
  // 1. CONFIGURACIÓN GENERAL, TEXTURAS Y DECORACIÓN DE LA ZONA 3
  // --------------------------------------------------------------------------
  void configurar() {
    nombreZona           = "Azotea del Rito";
    misionZona           = "Monta el rotor en la consola.";
    nombrePieza          = "Rotor";
    nombreMecanismo      = "Montar rotor del ascensor";
    tipoMecanismo        = CONSOLA;
    mecanismosNecesarios = 1;

    colorCielo           = #29242C;
    colorAcento          = #79CFC8;
    colorNeblina         = #62799B;
    colorLuzFria         = #426784;
    colorInstalacion     = #79CBDF;

    texturaPiso("piso-azotea.png", blanco);
    texturaPared("muro-azotea.png", blanco);
    texturaTecho("techo.png", blanco);

    alturaPared          = 68;
    alturaTechoNormal    = 0;        // Cielo abierto
    alturaTechoArena     = 0;

    esZonaExterior       = true;
    tieneLluvia          = true;
    tieneCiudadLejana    = true;
    tieneAscensor        = true;
    tieneExtractor       = true;
    tieneAntenasAzotea   = true;
    tieneConductos       = true;
    tieneInstalaciones   = true;
    tieneInfeccion       = true;
    tieneRaicesYCharcos  = true;
    tieneEstandartes     = true;
    texturaEstandarte    = "estandarte-2.png";

    armaDesbloqueadaMision  = 4; // Arco de plasma
    armaDesbloqueadaOleada2 = 6; // Rompealmas
  }

  // --------------------------------------------------------------------------
  // 2. ENTORNO: PAREDES, COBERTURAS Y BARRERAS
  // --------------------------------------------------------------------------
  void entorno() {
    definirTamano(25, 22);

    // Contorno exterior
    paredesHorizontal(0,  0, 24);
    paredesHorizontal(21, 0, 24);
    paredesVertical(0,  1, 20);
    paredesVertical(24, 1, 20);

    // Pasarelas de acceso y obstáculos de salto / deslizamiento
    paredesHorizontal(1, 14, 16);
    barreraSalto(14, 2);
    rejaDeslizar(16, 2);
    cobertura(3, 3);   cobertura(11, 3);  paredesHorizontal(3, 14, 16);
    cobertura(5, 4);   cobertura(9, 4);   pared(14, 4);
    pared(14, 5);      cobertura(18, 5);
    pared(14, 6);      pared(20, 6);      cobertura(21, 6);

    // Muro divisor y compuerta
    paredesHorizontal(7, 1, 6);
    compuerta(7, 7);
    paredesHorizontal(7, 8, 14);
    pared(17, 7);      cobertura(18, 7);

    // Pasillo y anexo este
    pared(14, 8);      pared(17, 8);      cobertura(22, 8);
    cobertura(4, 9);   cobertura(10, 9);  paredesHorizontal(9, 14, 23);

    // Arena abierta y coberturas
    cobertura(15, 11);
    cobertura(5, 12);  cobertura(9, 12);  pared(19, 12);
    pared(19, 13);
    cobertura(4, 14);  cobertura(16, 14);
    cobertura(4, 16);
    cobertura(13, 17); cobertura(16, 17);
    cobertura(16, 18);
    cobertura(10, 19);
    bloqueParedes(20, 10, 23, 20);

    // Estaciones de muro (ventilador con vísceras)
    instalacion(6,   7, CARA_ARRIBA);
    instalacion(24,  4, CARA_IZQUIERDA);
    instalacion(0,  14, CARA_DERECHA);
    instalacion(9,  21, CARA_ARRIBA);
  }

  // --------------------------------------------------------------------------
  // 3. ILUMINACIÓN
  // --------------------------------------------------------------------------
  void iluminacion() {
    lampara(7,  2, -34, -28, #E34C5F);
    lampara(7,  2,  34, -28, #78CDE7);
    lampara(7,  6, -34, -28, #78CDE7);
    lampara(7,  6,  34, -28, #E34C5F);
    lampara(7, 10, -34, -28, #E34C5F);
    lampara(7, 10,  34, -28, #78CDE7);
    lampara(7, 14, -34, -28, #78CDE7);
    lampara(7, 14,  34, -28, #E34C5F);
    lampara(7, 18, -34, -28, #E34C5F);
    lampara(7, 18,  34, -28, #78CDE7);
    lampara(14, 2, -31,  32, #FFB568);
    lampara(22, 5,   0,  17, #FFE2A2);
  }

  // --------------------------------------------------------------------------
  // 4. OBJETOS, PUNTOS DE MISIÓN Y SUMINISTROS
  // --------------------------------------------------------------------------
  void objetos() {
    inicio(7, 2);
    puestoDefensa(7, 8);
    posicionJefe(7, 16);
    piezaMision(22, 5);
    mecanismo(7, 5);
    salida(7, 20);

    municion(20, 8);   salud(10, 5);      municion(7, 6);
    escudo(3, 9);      acelerador(11, 9); salud(2, 13);
    municion(12, 13);  salud(8, 18);      municion(12, 19);

    // Cubierta norte
    estanteriaLlena(1, 1);
    taquillasTriples(3, 1);
    taquillasTriples(4, 1);
    escritorioCompleto(11, 1);
    taquillasTriples(17, 1);
    taquillasTriples(18, 1);
    escritorioCompleto(21, 1);
    estanteriaLlena(23, 1);
    escritorioCompleto(2, 2);
    compresor(12, 2);
    carroConBobina(1, 3);
    escritorioCompleto(8, 3);
    carroConBobina(19, 3);
    compresor(17, 4);
    barandal(19, 4, DEFAULT, 1.0, 90);
    compresor(20, 4);
    compresor(2, 5);
    compresor(4, 5);
    carroConBobina(12, 5);
    barandal(19, 5, DEFAULT, 1.0, 90);
    carroConBobina(23, 5);
    tabique(15, 6);    tabique(16, 6);    tabique(17, 6);

    // Compuerta y accesos
    escritorioCompleto(15, 7);
    carroConBobina(12, 10);
    escritorioCompleto(14, 10);
    barandal(17, 10, DEFAULT, 1.0, 90);
    barandal(17, 11, DEFAULT, 1.0, 90);

    // Arena del jefe y ascensor
    compresor(2, 12);  compresor(3, 12);
    carroConBobina(13, 12);
    compresor(14, 12); compresor(16, 12);
    barandal(2, 14);   barandal(3, 14);
    escritorioCompleto(13, 14);
    barandal(15, 14);
    tabique(14, 15, DEFAULT, 1.0, 90);
    compresor(15, 15); compresor(18, 15);
    tabique(14, 16, DEFAULT, 1.0, 90);
    carroConBobina(18, 16);
    tabique(1, 17);    tabique(2, 17);
    carroConBobina(3, 18);
    barandal(17, 18);  barandal(18, 18);
    compresor(2, 19);  compresor(4, 19);
    escritorioCompleto(18, 19);
    estanteriaLlena(15, 20);
    taquillasTriples(18, 20);

    // Objetos sueltos
    expediente(22, 5, 18, -4, 35, 0);
    libro(3, 3, 10, -7, 48, 0);
    libro(11, 3, 10, -7, 48, 0);
    jeringa(5, 4, 12, 5, 49, 0);
    jeringa(9, 4, 12, 5, 49, 0);
    jeringa(18, 5, 12, 5, 49, 0);
    jeringa(21, 6, 12, 5, 49, 0);
    jeringa(18, 7, 12, 5, 49, 0);
    libro(22, 8, 10, -7, 48, 0);
    jeringa(4, 9, 12, 5, 49, 0);
    jeringa(10, 9, 12, 5, 49, 0);
    libro(15, 11, 10, -7, 48, 0);
    jeringa(5, 12, 12, 5, 49, 0);
    jeringa(9, 12, 12, 5, 49, 0);
    libro(4, 14, 10, -7, 48, 0);
    libro(16, 14, 10, -7, 48, 0);
    libro(4, 16, 10, -7, 48, 0);
    libro(13, 17, 10, -7, 48, 0);
    jeringa(16, 17, 12, 5, 49, 0);
    libro(16, 18, 10, -7, 48, 0);
    jeringa(10, 19, 12, 5, 49, 0);
  }

  // --------------------------------------------------------------------------
  // 5. ENEMIGOS Y OLEADAS DE LA ZONA 3
  // --------------------------------------------------------------------------
  void enemigos() {
    ponerAcechador(6, 5);
    ponerCorredor(10, 4);
    ponerAcechador(12, 6);
    ponerCorredor(18, 3);
    ponerAcechador(22, 4);
    ponerCorredor(23, 6);
    ponerVigia(21, 7);

    oleada(acechador(7, 10), corredor(9, 11), vigia(6, 12), acechador(8, 13), corredor(5, 14), acechador(11, 15));
    oleada(vigia(10, 12), corredor(4, 11), corredor(11, 12), acechador(6, 13), vigia(8, 15), corredor(5, 16));
    oleada(corredor(6, 11), vigia(8, 12), corredor(9, 13), acechador(5, 14), acechador(11, 15), vigia(7, 16), corredor(9, 16));
  }
}
