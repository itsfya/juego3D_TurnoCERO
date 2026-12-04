// Una línea por objeto. Cambia columna y fila, guarda y recarga el navegador.
definirNivel("Arsenal de la Revuelta", [
  "#########################",
  "#..........m..#.........#",
  "#..m..........J.........#",
  "#.............#.........#",
  "###......s#####.........#",
  "#...x..x..x...#..x......#",
  "#.............#.....#x..#",
  "#######|#######..#x.....#",
  "#.............#..#....x.#",
  "#.............###########",
  "#..................######",
  "#####g#.#g#######..######",
  "#..x.......x.....x.######",
  "#.....d.d...........#####",
  "#...................#####",
  "#...................#####",
  "#.............x.....#####",
  "#..x................#####",
  "#..........x........#####",
  "#...................#####",
  "#...................#####",
  "#########################"
], sala => {
  const {mesa, silla, taquilla, taquillaClara, estanteria, carro, bobinaCable, compresor, barandal, tabique, expediente, taza, lamparaMesa, caja, cajaMadera, cajaLaton, cajaAlta, archivador1, archivador2, archivador3, archivador4, archivador5, archivador6, libro, jeringa, bandeja} = sala;
    // colocar(modelo, columna, fila, lado, frente, altura, giroEnGrados).
    // Lado positivo = este. Frente positivo = hacia la fila anterior. Altura positiva = arriba.

    // Puntos de la campaña. Cambia solo la línea del punto que quieras mover.
    sala.ubicar("INICIO", 7, 1);
    sala.ubicar("PUESTO", 7, 8);
    sala.ubicar("JEFE", 7, 16);
    sala.ubicar("PIEZA", 22, 5);
    sala.ubicar("MECANISMO_1", 3, 5);
    sala.ubicar("SALIDA", 7, 20);

    // Una línea por lámpara: columna, fila, lado, frente y color RGB.
    sala.lampara(7, 2, -34, -28, "#D94142");
    sala.lampara(7, 2, 34, -28, "#FFAB64");
    sala.lampara(7, 6, -34, -28, "#FFAB64");
    sala.lampara(7, 6, 34, -28, "#D94142");
    sala.lampara(7, 10, -34, -28, "#D94142");
    sala.lampara(7, 10, 34, -28, "#FFAB64");
    sala.lampara(7, 14, -34, -28, "#FFAB64");
    sala.lampara(7, 14, 34, -28, "#D94142");
    sala.lampara(7, 18, -34, -28, "#D94142");
    sala.lampara(7, 18, 34, -28, "#FFAB64");
    sala.lampara(14, 2, -31, 32, "#FFB568");
    sala.lampara(22, 5, 0, 17, "#FFE2A2");

    // Mesa central de la sala de inicio. Cada accesorio se puede mover solo.
    mesa(7, 3);
    expediente(7, 3, 2, 0, 35, 10);
    lamparaMesa(7, 3, -22, -4, 35, 0);
    taza(7, 3, 22, 5, 35, 0);
    sala.lampara(7, 3, 0, -12, "#FFD480");

    // Suministros que puedes recoger al caminar.
    sala.suministro("MUNICION", 20, 8);
    sala.suministro("SALUD", 10, 6);
    sala.suministro("MUNICION", 7, 6);
    sala.suministro("MUNICION", 9, 3);
    sala.suministro("ESCUDO", 3, 9);
    sala.suministro("ACELERADOR", 11, 9);
    sala.suministro("SALUD", 2, 13);
    sala.suministro("MUNICION", 12, 13);
    sala.suministro("SALUD", 8, 18);
    sala.suministro("MUNICION", 12, 19);

    // Enemigos que ya están presentes al entrar.
    sala.enemigo(0, 5, 6);
    sala.enemigo(0, 11, 5);
    sala.enemigo(1, 18, 3);
    sala.enemigo(0, 22, 4);
    sala.enemigo(1, 21, 7);

    // El puesto llama a una oleada cada vez.
    sala.oleada(
      acechador(7, 12),
      corredor(7, 13),
      acechador(7, 14),
      acechador(8, 15));

    sala.oleada(
      corredor(5, 12),
      vigia(9, 12),
      acechador(7, 14),
      corredor(8, 15),
      acechador(4, 16));

    sala.oleada(
      vigia(7, 14),
      corredor(5, 13),
      corredor(9, 13),
      acechador(8, 15),
      acechador(10, 16),
      corredor(6, 15));

    // Entrada y taller.
    taquilla(1, 1, -22, -7, 0, 0);
    taquillaClara(1, 1, 0, -7, 0, 0);
    taquilla(1, 1, 22, -7, 0, 0);

    mesa(2, 1, 0, -11, 0, 0);
    silla(2, 1, 8, 21, 0, 0);
    taza(2, 1, 22, -16, 35, 0);
    expediente(2, 1, 8, -10, 35, 0);
    lamparaMesa(2, 1, -21, -18, 35, 0);

    estanteria(4, 1);
    caja(4, 1, -22, 0, 8.5, 0);
    cajaMadera(4, 1, -1, 0, 8.5, 0);
    caja(4, 1, 20, 0, 8.5, 0);
    archivador1(4, 1, -26, 0, 34.25, 0);
    archivador2(4, 1, -21, 0, 34.25, 0);
    archivador3(4, 1, -16, 0, 34.25, 0);
    archivador4(4, 1, -11, 0, 34.25, 0);
    archivador5(4, 1, -6, 0, 34.25, 0);
    archivador6(4, 1, -1, 0, 34.25, 0);
    cajaLaton(4, 1, 19, 2, 34.5, 0);
    cajaAlta(4, 1, -18, 1, 59.5, 0);

    mesa(9, 1, 0, -11, 0, 0);
    silla(9, 1, 8, 21, 0, 0);
    taza(9, 1, 22, -16, 35, 0);
    expediente(9, 1, 8, -10, 35, 0);
    lamparaMesa(9, 1, -21, -18, 35, 0);

    estanteria(10, 1);
    caja(10, 1, -22, 0, 8.5, 0);
    cajaMadera(10, 1, -1, 0, 8.5, 0);
    caja(10, 1, 20, 0, 8.5, 0);
    archivador1(10, 1, -26, 0, 34.25, 0);
    archivador2(10, 1, -21, 0, 34.25, 0);
    archivador3(10, 1, -16, 0, 34.25, 0);
    archivador4(10, 1, -11, 0, 34.25, 0);
    archivador5(10, 1, -6, 0, 34.25, 0);
    archivador6(10, 1, -1, 0, 34.25, 0);
    cajaLaton(10, 1, 19, 2, 34.5, 0);
    cajaAlta(10, 1, -18, 1, 59.5, 0);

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

    taquilla(23, 1, -22, -7, 0, 0);
    taquillaClara(23, 1, 0, -7, 0, 0);
    taquilla(23, 1, 22, -7, 0, 0);

    carro(2, 3);
    bobinaCable(2, 3, 0, 0, 6, 0);

    // Ejemplo de la guía: cada línea se puede cambiar por separado.
    mesa(8, 3, 0, -11, 0, 0);
    silla(8, 3, 8, 21, 0, 0);
    taza(8, 3, 22, -16, 35, 0);
    expediente(8, 3, 8, -10, 35, 0);
    lamparaMesa(8, 3, -21, -18, 35, 0);

    taquilla(12, 3, -22, -7, 0, 0);
    taquillaClara(12, 3, 0, -7, 0, 0);
    taquilla(12, 3, 22, -7, 0, 0);

    carro(19, 3);
    bobinaCable(19, 3, 0, 0, 6, 0);

    mesa(16, 4, 0, -11, 0, 0);
    silla(16, 4, 8, 21, 0, 0);
    taza(16, 4, 22, -16, 35, 0);
    expediente(16, 4, 8, -10, 35, 0);
    lamparaMesa(16, 4, -21, -18, 35, 0);

    barandal(18, 4, 0, 0, 0, 90);

    barandal(18, 5, 0, 0, 0, 90);

    estanteria(19, 5);
    caja(19, 5, -22, 0, 8.5, 0);
    cajaMadera(19, 5, -1, 0, 8.5, 0);
    caja(19, 5, 20, 0, 8.5, 0);
    archivador1(19, 5, -26, 0, 34.25, 0);
    archivador2(19, 5, -21, 0, 34.25, 0);
    archivador3(19, 5, -16, 0, 34.25, 0);
    archivador4(19, 5, -11, 0, 34.25, 0);
    archivador5(19, 5, -6, 0, 34.25, 0);
    archivador6(19, 5, -1, 0, 34.25, 0);
    cajaLaton(19, 5, 19, 2, 34.5, 0);
    cajaAlta(19, 5, -18, 1, 59.5, 0);

    carro(13, 6);
    bobinaCable(13, 6, 0, 0, 6, 0);

    tabique(16, 6);

    tabique(17, 6);


    // Compuerta y accesos.
    carro(16, 7);
    bobinaCable(16, 7, 0, 0, 6, 0);

    mesa(23, 7, 0, -11, 0, 0);
    silla(23, 7, 8, 21, 0, 0);
    taza(23, 7, 22, -16, 35, 0);
    expediente(23, 7, 8, -10, 35, 0);
    lamparaMesa(23, 7, -21, -18, 35, 0);

    taquilla(15, 8, -22, -7, 0, 0);
    taquillaClara(15, 8, 0, -7, 0, 0);
    taquilla(15, 8, 22, -7, 0, 0);

    mesa(4, 9, 0, -11, 0, 0);
    silla(4, 9, 8, 21, 0, 0);
    taza(4, 9, 22, -16, 35, 0);
    expediente(4, 9, 8, -10, 35, 0);
    lamparaMesa(4, 9, -21, -18, 35, 0);

    taquilla(1, 10, -22, -7, 0, 0);
    taquillaClara(1, 10, 0, -7, 0, 0);
    taquilla(1, 10, 22, -7, 0, 0);

    carro(13, 10);
    bobinaCable(13, 10, 0, 0, 6, 0);


    // Sala del jefe y salida.
    mesa(14, 13, 0, -11, 0, 0);
    silla(14, 13, 8, 21, 0, 0);
    taza(14, 13, 22, -16, 35, 0);
    expediente(14, 13, 8, -10, 35, 0);
    lamparaMesa(14, 13, -21, -18, 35, 0);

    taquilla(18, 13, -22, -7, 0, 0);
    taquillaClara(18, 13, 0, -7, 0, 0);
    taquilla(18, 13, 22, -7, 0, 0);

    taquilla(19, 13, -22, -7, 0, 0);
    taquillaClara(19, 13, 0, -7, 0, 0);
    taquilla(19, 13, 22, -7, 0, 0);

    estanteria(1, 14);
    caja(1, 14, -22, 0, 8.5, 0);
    cajaMadera(1, 14, -1, 0, 8.5, 0);
    caja(1, 14, 20, 0, 8.5, 0);
    archivador1(1, 14, -26, 0, 34.25, 0);
    archivador2(1, 14, -21, 0, 34.25, 0);
    archivador3(1, 14, -16, 0, 34.25, 0);
    archivador4(1, 14, -11, 0, 34.25, 0);
    archivador5(1, 14, -6, 0, 34.25, 0);
    archivador6(1, 14, -1, 0, 34.25, 0);
    cajaLaton(1, 14, 19, 2, 34.5, 0);
    cajaAlta(1, 14, -18, 1, 59.5, 0);

    estanteria(2, 14);
    caja(2, 14, -22, 0, 8.5, 0);
    cajaMadera(2, 14, -1, 0, 8.5, 0);
    caja(2, 14, 20, 0, 8.5, 0);
    archivador1(2, 14, -26, 0, 34.25, 0);
    archivador2(2, 14, -21, 0, 34.25, 0);
    archivador3(2, 14, -16, 0, 34.25, 0);
    archivador4(2, 14, -11, 0, 34.25, 0);
    archivador5(2, 14, -6, 0, 34.25, 0);
    archivador6(2, 14, -1, 0, 34.25, 0);
    cajaLaton(2, 14, 19, 2, 34.5, 0);
    cajaAlta(2, 14, -18, 1, 59.5, 0);

    carro(16, 14);
    bobinaCable(16, 14, 0, 0, 6, 0);

    carro(3, 15);
    bobinaCable(3, 15, 0, 0, 6, 0);

    tabique(13, 15);

    tabique(14, 15);

    tabique(15, 15, 0, 0, 0, 90);

    barandal(1, 16);

    barandal(2, 16);

    tabique(15, 16, 0, 0, 0, 90);

    compresor(18, 16);

    mesa(13, 17, 0, -11, 0, 0);
    silla(13, 17, 8, 21, 0, 0);
    taza(13, 17, 22, -16, 35, 0);
    expediente(13, 17, 8, -10, 35, 0);
    lamparaMesa(13, 17, -21, -18, 35, 0);

    barandal(14, 18);

    barandal(15, 18);

    mesa(18, 18, 0, -11, 0, 0);
    silla(18, 18, 8, 21, 0, 0);
    taza(18, 18, 22, -16, 35, 0);
    expediente(18, 18, 8, -10, 35, 0);
    lamparaMesa(18, 18, -21, -18, 35, 0);

    compresor(1, 19);

    compresor(3, 19);

    carro(18, 19);
    bobinaCable(18, 19, 0, 0, 6, 0);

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

    // Objetos sueltos sobre coberturas y superficies de misión.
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
  
});
