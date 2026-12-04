// ============================================================================
// ZONA 2: CAPILLA DE LA MÁQUINA
// ============================================================================

class Zona2 extends CreadorZona {

  // --------------------------------------------------------------------------
  // 1. CONFIGURACIÓN GENERAL, TEXTURAS Y DECORACIÓN DE LA ZONA 2
  // --------------------------------------------------------------------------
  void configurar() {
    nombreZona           = "Capilla de la Máquina";
    misionZona           = "Activa los dos generadores.";
    nombrePieza          = "Llave de servicio";
    nombreMecanismo      = "Abrir con llave de servicio";
    tipoMecanismo        = GENERADOR;
    mecanismosNecesarios = 2;

    colorCielo           = #21131B;
    colorAcento          = #E57382;
    colorNeblina         = #83627D;
    colorLuzFria         = #4B405C;
    colorInstalacion     = #C584CD;

    texturaPiso("piso-nave.png", blanco);
    texturaPared("muro-capilla.png", blanco);
    texturaTecho("techo.png", blanco);

    alturaPared          = 164;
    alturaTechoNormal    = 112;
    alturaTechoArena     = 164;

    tieneAltar           = true;
    tieneArcosCapilla    = true;
    tieneConductos       = true;
    tieneInstalaciones   = true;
    tieneInfeccion       = true;
    tieneRaicesYCharcos  = true;
    tieneEstandartes     = true;
    texturaEstandarte    = "estandarte-1.png";

    armaDesbloqueadaMision = 2; // Rifle de pulsos
    armaDesbloqueadaJefe   = 3; // Clavador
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

    // Nave norte y pasillo al anexo (filas 1 a 6)
    pared(14, 1);
    pared(4, 2);       rejaDeslizar(14, 2);
    pared(4, 3);       pared(10, 3);      pared(14, 3);
    pared(14, 4);
    cobertura(5, 5);   cobertura(9, 5);   pared(14, 5);      cobertura(16, 5);
    pared(14, 6);      pared(20, 6);      cobertura(21, 6);

    // Muro divisor y compuerta (fila 7)
    paredesHorizontal(7, 1, 6);
    compuerta(7, 7);
    paredesHorizontal(7, 8, 14);
    pared(17, 7);      cobertura(18, 7);

    // Conexiones y pilares (filas 8 a 12)
    pared(14, 8);      pared(17, 8);      cobertura(22, 8);
    pared(4, 9);       pared(10, 9);      paredesHorizontal(9, 14, 23);
    cobertura(4, 10);  cobertura(10, 10);
    cobertura(15, 11);
    cobertura(6, 12);  cobertura(8, 12);

    // Nave sur y altar (filas 13 a 20)
    pared(3, 14);      pared(11, 14);     cobertura(17, 14);
    pared(3, 15);      pared(11, 15);
    cobertura(13, 16);
    cobertura(5, 17);  paredesHorizontal(17, 18, 19);
    coberturaOculta(4, 18); // Base invisible para el modelo 3D del altar
    cobertura(12, 18);
    bloqueParedes(20, 10, 23, 20);

    // Estaciones de muro (relicario con vísceras)
    instalacion(4,   2, CARA_DERECHA);
    instalacion(10,  3, CARA_IZQUIERDA);
    instalacion(24,  5, CARA_IZQUIERDA);
    instalacion(3,  15, CARA_DERECHA);
    instalacion(10, 21, CARA_ARRIBA);
  }

  // --------------------------------------------------------------------------
  // 3. ILUMINACIÓN
  // --------------------------------------------------------------------------
  void iluminacion() {
    lampara(7,  2, -34, -28, #AD64CE);
    lampara(7,  2,  34, -28, #E6AB73);
    lampara(7,  6, -34, -28, #E6AB73);
    lampara(7,  6,  34, -28, #AD64CE);
    lampara(7, 10, -34, -28, #AD64CE);
    lampara(7, 10,  34, -28, #E6AB73);
    lampara(7, 14, -34, -28, #E6AB73);
    lampara(7, 14,  34, -28, #AD64CE);
    lampara(7, 18, -34, -28, #AD64CE);
    lampara(7, 18,  34, -28, #E6AB73);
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
    mecanismo(2, 4);
    mecanismo(12, 4);
    salida(7, 20);

    municion(20, 8);   salud(10, 5);      municion(7, 6);
    escudo(3, 9);      acelerador(11, 9); salud(2, 13);
    municion(12, 13);  salud(8, 18);      municion(12, 19);

    // Entrada y capilla norte
    escritorioCompleto(2, 1);
    atrilConExpediente(11, 1);
    estanteriaLlena(13, 1);
    estanteriaLlena(16, 1);
    estanteriaLlena(17, 1);
    banco(5, 2);
    banco(9, 2);
    estanteriaLlena(2, 3);
    atrilConExpediente(6, 3);
    escritorioCompleto(13, 3);
    banco(5, 4);
    banco(9, 4);
    tabique(19, 4, DEFAULT, 1.0, 90);
    atrilConExpediente(18, 5);
    tabique(19, 5, DEFAULT, 1.0, 90);
    banco(3, 6);
    banco(10, 6);

    // Compuerta y accesos
    escritorioCompleto(23, 7);
    estanteriaLlena(23, 8);
    atrilConExpediente(2, 10);
    tabique(14, 11, DEFAULT, 1.0, 90);

    // Sala del jefe y salida
    tabique(14, 12, DEFAULT, 1.0, 90);
    banco(4, 13);      banco(10, 13);     banco(15, 13);     banco(17, 13);
    atrilConExpediente(14, 14);
    banco(4, 15);      banco(10, 15);
    barandal(16, 15);  barandal(17, 15);
    banco(15, 16);     banco(17, 16);
    banco(3, 17);      banco(10, 17);
    barandal(1, 18);   barandal(2, 18);
    atrilConExpediente(18, 18);
    banco(3, 19);      atrilConExpediente(5, 19); banco(10, 19);
    escritorioCompleto(13, 19);
    tabique(15, 19);   tabique(16, 19);
    estanteriaLlena(13, 20);
    estanteriaLlena(14, 20);
    estanteriaLlena(18, 20);

    // Objetos sueltos
    expediente(22, 5, 18, -4, 35, 0);
    expediente(4, 18, 0, 14, 53, 0);
    libro(4, 18, 20, 10, 52.5, 0);
    libro(5, 5, 10, -7, 48, 0);
    libro(9, 5, 10, -7, 48, 0);
    jeringa(16, 5, 12, 5, 49, 0);
    jeringa(21, 6, 12, 5, 49, 0);
    jeringa(18, 7, 12, 5, 49, 0);
    libro(22, 8, 10, -7, 48, 0);
    libro(4, 10, 10, -7, 48, 0);
    libro(10, 10, 10, -7, 48, 0);
    libro(15, 11, 10, -7, 48, 0);
    libro(6, 12, 10, -7, 48, 0);
    libro(8, 12, 10, -7, 48, 0);
    jeringa(17, 14, 12, 5, 49, 0);
    jeringa(13, 16, 12, 5, 49, 0);
    libro(5, 17, 10, -7, 48, 0);
    libro(12, 18, 10, -7, 48, 0);
  }

  // --------------------------------------------------------------------------
  // 5. ENEMIGOS Y OLEADAS DE LA ZONA 2
  // --------------------------------------------------------------------------
  void enemigos() {
    ponerAcechador(6, 5);
    ponerCorredor(10, 4);
    ponerAcechador(12, 6);
    ponerAcechador(18, 3);
    ponerCorredor(23, 4);
    ponerVigia(21, 7);

    oleada(acechador(4, 11), corredor(10, 11), acechador(7, 13), vigia(8, 14), corredor(6, 15));
    oleada(corredor(4, 12), vigia(9, 12), acechador(7, 14), corredor(10, 14), acechador(5, 16), vigia(7, 16));
    oleada(corredor(6, 13), acechador(9, 11), vigia(8, 13), corredor(5, 14), corredor(9, 15), vigia(7, 16));
  }
}
