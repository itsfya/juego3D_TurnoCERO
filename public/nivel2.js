// Una línea por objeto. Cambia columna y fila, guarda y recarga el navegador.
definirNivel("Capilla de la Máquina", [
  "#########################",
  "#.............#.........#",
  "#...#.........T.........#",
  "#...#.....#...#.........#",
  "#.............#.........#",
  "#....x...x....#.x.......#",
  "#.............#.....#x..#",
  "#######|#######..#x.....#",
  "#.............#..#....x.#",
  "#...#.....#...###########",
  "#...x.....x.........#####",
  "#..............x....#####",
  "#.....x.x...........#####",
  "#...................#####",
  "#..#.......#.....x..#####",
  "#..#.......#........#####",
  "#............x......#####",
  "#....x............#######",
  "#...x.......x.......#####",
  "#...................#####",
  "#...................#####",
  "#########################"
], sala => {
  const {mesa, silla, estanteria, banco, atril, barandal, tabique, expediente, taza, lamparaMesa, caja, cajaMadera, cajaLaton, cajaAlta, archivador1, archivador2, archivador3, archivador4, archivador5, archivador6, libro, jeringa} = sala;
    // colocar(modelo, columna, fila, lado, frente, altura, giroEnGrados).
    // Lado positivo = este. Frente positivo = hacia la fila anterior. Altura positiva = arriba.

    // Puntos de la campaña. Cambia solo la línea del punto que quieras mover.
    sala.ubicar("INICIO", 7, 2);
    sala.ubicar("PUESTO", 7, 8);
    sala.ubicar("JEFE", 7, 16);
    sala.ubicar("PIEZA", 22, 5);
    sala.ubicar("MECANISMO_1", 2, 4);
    sala.ubicar("MECANISMO_2", 12, 4);
    sala.ubicar("SALIDA", 7, 20);

    // Una línea por lámpara: columna, fila, lado, frente y color RGB.
    sala.lampara(7, 2, -34, -28, "#AD64CE");
    sala.lampara(7, 2, 34, -28, "#E6AB73");
    sala.lampara(7, 6, -34, -28, "#E6AB73");
    sala.lampara(7, 6, 34, -28, "#AD64CE");
    sala.lampara(7, 10, -34, -28, "#AD64CE");
    sala.lampara(7, 10, 34, -28, "#E6AB73");
    sala.lampara(7, 14, -34, -28, "#E6AB73");
    sala.lampara(7, 14, 34, -28, "#AD64CE");
    sala.lampara(7, 18, -34, -28, "#AD64CE");
    sala.lampara(7, 18, 34, -28, "#E6AB73");
    sala.lampara(14, 2, -31, 32, "#FFB568");
    sala.lampara(22, 5, 0, 17, "#FFE2A2");

    // Suministros que puedes recoger al caminar.
    sala.suministro("MUNICION", 20, 8);
    sala.suministro("SALUD", 10, 5);
    sala.suministro("MUNICION", 7, 6);
    sala.suministro("ESCUDO", 3, 9);
    sala.suministro("ACELERADOR", 11, 9);
    sala.suministro("SALUD", 2, 13);
    sala.suministro("MUNICION", 12, 13);
    sala.suministro("SALUD", 8, 18);
    sala.suministro("MUNICION", 12, 19);

    // Enemigos que ya están presentes al entrar.
    sala.enemigo(0, 6, 5);
    sala.enemigo(1, 10, 4);
    sala.enemigo(0, 12, 6);
    sala.enemigo(0, 18, 3);
    sala.enemigo(1, 23, 4);
    sala.enemigo(2, 21, 7);

    // El puesto llama a una oleada cada vez.
    sala.oleada(
      acechador(4, 11),
      corredor(10, 11),
      acechador(7, 13),
      vigia(8, 14),
      corredor(6, 15));

    sala.oleada(
      corredor(4, 12),
      vigia(9, 12),
      acechador(7, 14),
      corredor(10, 14),
      acechador(5, 16),
      vigia(7, 16));

    sala.oleada(
      corredor(6, 13),
      acechador(9, 11),
      vigia(8, 13),
      corredor(5, 14),
      corredor(9, 15),
      vigia(7, 16));

    // Entrada y taller.
    mesa(2, 1, 0, -11, 0, 0);
    silla(2, 1, 8, 21, 0, 0);
    taza(2, 1, 22, -16, 35, 0);
    expediente(2, 1, 8, -10, 35, 0);
    lamparaMesa(2, 1, -21, -18, 35, 0);

    atril(11, 1);
    expediente(11, 1, 0, 0, 49, 0);

    estanteria(13, 1);
    caja(13, 1, -22, 0, 8.5, 0);
    cajaMadera(13, 1, -1, 0, 8.5, 0);
    caja(13, 1, 20, 0, 8.5, 0);
    archivador1(13, 1, -26, 0, 34.25, 0);
    archivador2(13, 1, -21, 0, 34.25, 0);
    archivador3(13, 1, -16, 0, 34.25, 0);
    archivador4(13, 1, -11, 0, 34.25, 0);
    archivador5(13, 1, -6, 0, 34.25, 0);
    archivador6(13, 1, -1, 0, 34.25, 0);
    cajaLaton(13, 1, 19, 2, 34.5, 0);
    cajaAlta(13, 1, -18, 1, 59.5, 0);

    estanteria(16, 1);
    caja(16, 1, -22, 0, 8.5, 0);
    cajaMadera(16, 1, -1, 0, 8.5, 0);
    caja(16, 1, 20, 0, 8.5, 0);
    archivador1(16, 1, -26, 0, 34.25, 0);
    archivador2(16, 1, -21, 0, 34.25, 0);
    archivador3(16, 1, -16, 0, 34.25, 0);
    archivador4(16, 1, -11, 0, 34.25, 0);
    archivador5(16, 1, -6, 0, 34.25, 0);
    archivador6(16, 1, -1, 0, 34.25, 0);
    cajaLaton(16, 1, 19, 2, 34.5, 0);
    cajaAlta(16, 1, -18, 1, 59.5, 0);

    estanteria(17, 1);
    caja(17, 1, -22, 0, 8.5, 0);
    cajaMadera(17, 1, -1, 0, 8.5, 0);
    caja(17, 1, 20, 0, 8.5, 0);
    archivador1(17, 1, -26, 0, 34.25, 0);
    archivador2(17, 1, -21, 0, 34.25, 0);
    archivador3(17, 1, -16, 0, 34.25, 0);
    archivador4(17, 1, -11, 0, 34.25, 0);
    archivador5(17, 1, -6, 0, 34.25, 0);
    archivador6(17, 1, -1, 0, 34.25, 0);
    cajaLaton(17, 1, 19, 2, 34.5, 0);
    cajaAlta(17, 1, -18, 1, 59.5, 0);

    banco(5, 2);

    banco(9, 2);

    estanteria(2, 3);
    caja(2, 3, -22, 0, 8.5, 0);
    cajaMadera(2, 3, -1, 0, 8.5, 0);
    caja(2, 3, 20, 0, 8.5, 0);
    archivador1(2, 3, -26, 0, 34.25, 0);
    archivador2(2, 3, -21, 0, 34.25, 0);
    archivador3(2, 3, -16, 0, 34.25, 0);
    archivador4(2, 3, -11, 0, 34.25, 0);
    archivador5(2, 3, -6, 0, 34.25, 0);
    archivador6(2, 3, -1, 0, 34.25, 0);
    cajaLaton(2, 3, 19, 2, 34.5, 0);
    cajaAlta(2, 3, -18, 1, 59.5, 0);

    atril(6, 3);
    expediente(6, 3, 0, 0, 49, 0);

    mesa(13, 3, 0, -11, 0, 0);
    silla(13, 3, 8, 21, 0, 0);
    taza(13, 3, 22, -16, 35, 0);
    expediente(13, 3, 8, -10, 35, 0);
    lamparaMesa(13, 3, -21, -18, 35, 0);

    banco(5, 4);

    banco(9, 4);

    tabique(19, 4, 0, 0, 0, 90);

    atril(18, 5);
    expediente(18, 5, 0, 0, 49, 0);

    tabique(19, 5, 0, 0, 0, 90);

    banco(3, 6);

    banco(10, 6);


    // Compuerta y accesos.
    mesa(23, 7, 0, -11, 0, 0);
    silla(23, 7, 8, 21, 0, 0);
    taza(23, 7, 22, -16, 35, 0);
    expediente(23, 7, 8, -10, 35, 0);
    lamparaMesa(23, 7, -21, -18, 35, 0);

    estanteria(23, 8);
    caja(23, 8, -22, 0, 8.5, 0);
    cajaMadera(23, 8, -1, 0, 8.5, 0);
    caja(23, 8, 20, 0, 8.5, 0);
    archivador1(23, 8, -26, 0, 34.25, 0);
    archivador2(23, 8, -21, 0, 34.25, 0);
    archivador3(23, 8, -16, 0, 34.25, 0);
    archivador4(23, 8, -11, 0, 34.25, 0);
    archivador5(23, 8, -6, 0, 34.25, 0);
    archivador6(23, 8, -1, 0, 34.25, 0);
    cajaLaton(23, 8, 19, 2, 34.5, 0);
    cajaAlta(23, 8, -18, 1, 59.5, 0);

    atril(2, 10);
    expediente(2, 10, 0, 0, 49, 0);

    tabique(14, 11, 0, 0, 0, 90);


    // Sala del jefe y salida.
    tabique(14, 12, 0, 0, 0, 90);

    banco(4, 13);

    banco(10, 13);

    banco(15, 13);

    banco(17, 13);

    atril(14, 14);
    expediente(14, 14, 0, 0, 49, 0);

    banco(4, 15);

    banco(10, 15);

    barandal(16, 15);

    barandal(17, 15);

    banco(15, 16);

    banco(17, 16);

    banco(3, 17);

    banco(10, 17);

    barandal(1, 18);

    barandal(2, 18);

    atril(18, 18);
    expediente(18, 18, 0, 0, 49, 0);

    banco(3, 19);

    atril(5, 19);
    expediente(5, 19, 0, 0, 49, 0);

    banco(10, 19);

    mesa(13, 19, 0, -11, 0, 0);
    silla(13, 19, 8, 21, 0, 0);
    taza(13, 19, 22, -16, 35, 0);
    expediente(13, 19, 8, -10, 35, 0);
    lamparaMesa(13, 19, -21, -18, 35, 0);

    tabique(15, 19);

    tabique(16, 19);

    estanteria(13, 20);
    caja(13, 20, -22, 0, 8.5, 0);
    cajaMadera(13, 20, -1, 0, 8.5, 0);
    caja(13, 20, 20, 0, 8.5, 0);
    archivador1(13, 20, -26, 0, 34.25, 0);
    archivador2(13, 20, -21, 0, 34.25, 0);
    archivador3(13, 20, -16, 0, 34.25, 0);
    archivador4(13, 20, -11, 0, 34.25, 0);
    archivador5(13, 20, -6, 0, 34.25, 0);
    archivador6(13, 20, -1, 0, 34.25, 0);
    cajaLaton(13, 20, 19, 2, 34.5, 0);
    cajaAlta(13, 20, -18, 1, 59.5, 0);

    estanteria(14, 20);
    caja(14, 20, -22, 0, 8.5, 0);
    cajaMadera(14, 20, -1, 0, 8.5, 0);
    caja(14, 20, 20, 0, 8.5, 0);
    archivador1(14, 20, -26, 0, 34.25, 0);
    archivador2(14, 20, -21, 0, 34.25, 0);
    archivador3(14, 20, -16, 0, 34.25, 0);
    archivador4(14, 20, -11, 0, 34.25, 0);
    archivador5(14, 20, -6, 0, 34.25, 0);
    archivador6(14, 20, -1, 0, 34.25, 0);
    cajaLaton(14, 20, 19, 2, 34.5, 0);
    cajaAlta(14, 20, -18, 1, 59.5, 0);

    estanteria(18, 20);
    caja(18, 20, -22, 0, 8.5, 0);
    cajaMadera(18, 20, -1, 0, 8.5, 0);
    caja(18, 20, 20, 0, 8.5, 0);
    archivador1(18, 20, -26, 0, 34.25, 0);
    archivador2(18, 20, -21, 0, 34.25, 0);
    archivador3(18, 20, -16, 0, 34.25, 0);
    archivador4(18, 20, -11, 0, 34.25, 0);
    archivador5(18, 20, -6, 0, 34.25, 0);
    archivador6(18, 20, -1, 0, 34.25, 0);
    cajaLaton(18, 20, 19, 2, 34.5, 0);
    cajaAlta(18, 20, -18, 1, 59.5, 0);

    // Objetos sueltos sobre coberturas y superficies de misión.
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
  
});
