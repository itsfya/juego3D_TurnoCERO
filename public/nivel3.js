// Una línea por objeto. Cambia columna y fila, guarda y recarga el navegador.
definirNivel("Azotea del Rito", [
  "#########################",
  "#.............###.......#",
  "#.............J.T.......#",
  "#..x.......x..###.......#",
  "#....x...x....#.........#",
  "#.............#...x.....#",
  "#.............#.....#x..#",
  "#######|#######..#x.....#",
  "#.............#..#....x.#",
  "#...x.....x...###########",
  "#...................#####",
  "#..............x....#####",
  "#....x...x.........######",
  "#..................######",
  "#...x...........x...#####",
  "#...................#####",
  "#...x...............#####",
  "#............x..x...#####",
  "#...............x...#####",
  "#.........x.........#####",
  "#...................#####",
  "#########################"
], sala => {
  const {mesa, silla, taquilla, taquillaClara, estanteria, carro, bobinaCable, compresor, barandal, tabique, expediente, taza, lamparaMesa, caja, cajaMadera, cajaLaton, cajaAlta, archivador1, archivador2, archivador3, archivador4, archivador5, archivador6, libro, jeringa} = sala;
    // colocar(modelo, columna, fila, lado, frente, altura, giroEnGrados).
    // Lado positivo = este. Frente positivo = hacia la fila anterior. Altura positiva = arriba.

    // Puntos de la campaña. Cambia solo la línea del punto que quieras mover.
    sala.ubicar("INICIO", 7, 2);
    sala.ubicar("PUESTO", 7, 8);
    sala.ubicar("JEFE", 7, 16);
    sala.ubicar("PIEZA", 22, 5);
    sala.ubicar("MECANISMO_1", 7, 5);
    sala.ubicar("SALIDA", 7, 20);

    // Una línea por lámpara: columna, fila, lado, frente y color RGB.
    sala.lampara(7, 2, -34, -28, "#E34C5F");
    sala.lampara(7, 2, 34, -28, "#78CDE7");
    sala.lampara(7, 6, -34, -28, "#78CDE7");
    sala.lampara(7, 6, 34, -28, "#E34C5F");
    sala.lampara(7, 10, -34, -28, "#E34C5F");
    sala.lampara(7, 10, 34, -28, "#78CDE7");
    sala.lampara(7, 14, -34, -28, "#78CDE7");
    sala.lampara(7, 14, 34, -28, "#E34C5F");
    sala.lampara(7, 18, -34, -28, "#E34C5F");
    sala.lampara(7, 18, 34, -28, "#78CDE7");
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
    sala.enemigo(1, 18, 3);
    sala.enemigo(0, 22, 4);
    sala.enemigo(1, 23, 6);
    sala.enemigo(2, 21, 7);

    // El puesto llama a una oleada cada vez.
    sala.oleada(
      acechador(7, 10),
      corredor(9, 11),
      vigia(6, 12),
      acechador(8, 13),
      corredor(5, 14),
      acechador(11, 15));

    sala.oleada(
      vigia(10, 12),
      corredor(4, 11),
      corredor(11, 12),
      acechador(6, 13),
      vigia(8, 15),
      corredor(5, 16));

    sala.oleada(
      corredor(6, 11),
      vigia(8, 12),
      corredor(9, 13),
      acechador(5, 14),
      acechador(11, 15),
      vigia(7, 16),
      corredor(9, 16));

    // Entrada y taller.
    estanteria(1, 1);
    caja(1, 1, -22, 0, 8.5, 0);
    cajaMadera(1, 1, -1, 0, 8.5, 0);
    caja(1, 1, 20, 0, 8.5, 0);
    archivador1(1, 1, -26, 0, 34.25, 0);
    archivador2(1, 1, -21, 0, 34.25, 0);
    archivador3(1, 1, -16, 0, 34.25, 0);
    archivador4(1, 1, -11, 0, 34.25, 0);
    archivador5(1, 1, -6, 0, 34.25, 0);
    archivador6(1, 1, -1, 0, 34.25, 0);
    cajaLaton(1, 1, 19, 2, 34.5, 0);
    cajaAlta(1, 1, -18, 1, 59.5, 0);

    taquilla(3, 1, -22, -7, 0, 0);
    taquillaClara(3, 1, 0, -7, 0, 0);
    taquilla(3, 1, 22, -7, 0, 0);

    taquilla(4, 1, -22, -7, 0, 0);
    taquillaClara(4, 1, 0, -7, 0, 0);
    taquilla(4, 1, 22, -7, 0, 0);

    mesa(11, 1, 0, -11, 0, 0);
    silla(11, 1, 8, 21, 0, 0);
    taza(11, 1, 22, -16, 35, 0);
    expediente(11, 1, 8, -10, 35, 0);
    lamparaMesa(11, 1, -21, -18, 35, 0);

    taquilla(17, 1, -22, -7, 0, 0);
    taquillaClara(17, 1, 0, -7, 0, 0);
    taquilla(17, 1, 22, -7, 0, 0);

    taquilla(18, 1, -22, -7, 0, 0);
    taquillaClara(18, 1, 0, -7, 0, 0);
    taquilla(18, 1, 22, -7, 0, 0);

    mesa(21, 1, 0, -11, 0, 0);
    silla(21, 1, 8, 21, 0, 0);
    taza(21, 1, 22, -16, 35, 0);
    expediente(21, 1, 8, -10, 35, 0);
    lamparaMesa(21, 1, -21, -18, 35, 0);

    estanteria(23, 1);
    caja(23, 1, -22, 0, 8.5, 0);
    cajaMadera(23, 1, -1, 0, 8.5, 0);
    caja(23, 1, 20, 0, 8.5, 0);
    archivador1(23, 1, -26, 0, 34.25, 0);
    archivador2(23, 1, -21, 0, 34.25, 0);
    archivador3(23, 1, -16, 0, 34.25, 0);
    archivador4(23, 1, -11, 0, 34.25, 0);
    archivador5(23, 1, -6, 0, 34.25, 0);
    archivador6(23, 1, -1, 0, 34.25, 0);
    cajaLaton(23, 1, 19, 2, 34.5, 0);
    cajaAlta(23, 1, -18, 1, 59.5, 0);

    mesa(2, 2, 0, -11, 0, 0);
    silla(2, 2, 8, 21, 0, 0);
    taza(2, 2, 22, -16, 35, 0);
    expediente(2, 2, 8, -10, 35, 0);
    lamparaMesa(2, 2, -21, -18, 35, 0);

    compresor(12, 2);

    carro(1, 3);
    bobinaCable(1, 3, 0, 0, 6, 0);

    mesa(8, 3, 0, -11, 0, 0);
    silla(8, 3, 8, 21, 0, 0);
    taza(8, 3, 22, -16, 35, 0);
    expediente(8, 3, 8, -10, 35, 0);
    lamparaMesa(8, 3, -21, -18, 35, 0);

    carro(19, 3);
    bobinaCable(19, 3, 0, 0, 6, 0);

    compresor(17, 4);

    barandal(19, 4, 0, 0, 0, 90);

    compresor(20, 4);

    compresor(2, 5);

    compresor(4, 5);

    carro(12, 5);
    bobinaCable(12, 5, 0, 0, 6, 0);

    barandal(19, 5, 0, 0, 0, 90);

    carro(23, 5);
    bobinaCable(23, 5, 0, 0, 6, 0);

    tabique(15, 6);

    tabique(16, 6);

    tabique(17, 6);


    // Compuerta y accesos.
    mesa(15, 7, 0, -11, 0, 0);
    silla(15, 7, 8, 21, 0, 0);
    taza(15, 7, 22, -16, 35, 0);
    expediente(15, 7, 8, -10, 35, 0);
    lamparaMesa(15, 7, -21, -18, 35, 0);

    carro(12, 10);
    bobinaCable(12, 10, 0, 0, 6, 0);

    mesa(14, 10, 0, -11, 0, 0);
    silla(14, 10, 8, 21, 0, 0);
    taza(14, 10, 22, -16, 35, 0);
    expediente(14, 10, 8, -10, 35, 0);
    lamparaMesa(14, 10, -21, -18, 35, 0);

    barandal(17, 10, 0, 0, 0, 90);

    barandal(17, 11, 0, 0, 0, 90);


    // Sala del jefe y salida.
    compresor(2, 12);

    compresor(3, 12);

    carro(13, 12);
    bobinaCable(13, 12, 0, 0, 6, 0);

    compresor(14, 12);

    compresor(16, 12);

    barandal(2, 14);

    barandal(3, 14);

    mesa(13, 14, 0, -11, 0, 0);
    silla(13, 14, 8, 21, 0, 0);
    taza(13, 14, 22, -16, 35, 0);
    expediente(13, 14, 8, -10, 35, 0);
    lamparaMesa(13, 14, -21, -18, 35, 0);

    barandal(15, 14);

    tabique(14, 15, 0, 0, 0, 90);

    compresor(15, 15);

    compresor(18, 15);

    tabique(14, 16, 0, 0, 0, 90);

    carro(18, 16);
    bobinaCable(18, 16, 0, 0, 6, 0);

    tabique(1, 17);

    tabique(2, 17);

    carro(3, 18);
    bobinaCable(3, 18, 0, 0, 6, 0);

    barandal(17, 18);

    barandal(18, 18);

    compresor(2, 19);

    compresor(4, 19);

    mesa(18, 19, 0, -11, 0, 0);
    silla(18, 19, 8, 21, 0, 0);
    taza(18, 19, 22, -16, 35, 0);
    expediente(18, 19, 8, -10, 35, 0);
    lamparaMesa(18, 19, -21, -18, 35, 0);

    estanteria(15, 20);
    caja(15, 20, -22, 0, 8.5, 0);
    cajaMadera(15, 20, -1, 0, 8.5, 0);
    caja(15, 20, 20, 0, 8.5, 0);
    archivador1(15, 20, -26, 0, 34.25, 0);
    archivador2(15, 20, -21, 0, 34.25, 0);
    archivador3(15, 20, -16, 0, 34.25, 0);
    archivador4(15, 20, -11, 0, 34.25, 0);
    archivador5(15, 20, -6, 0, 34.25, 0);
    archivador6(15, 20, -1, 0, 34.25, 0);
    cajaLaton(15, 20, 19, 2, 34.5, 0);
    cajaAlta(15, 20, -18, 1, 59.5, 0);

    taquilla(18, 20, -22, -7, 0, 0);
    taquillaClara(18, 20, 0, -7, 0, 0);
    taquilla(18, 20, 22, -7, 0, 0);

    // Objetos sueltos sobre coberturas y superficies de misión.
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
  
});
