// ============================================================================
// MOTOR DE DECORACIÓN Y UTILERÍA 3D DE LOS SECTORES
// ============================================================================

class Escenografia {
  final Nivel sector;
  final PShape estructuras;
  final PFont placas;

  Escenografia(Nivel sector) {
    this.sector = sector;
    estructuras = createShape(GROUP);
    placas = createFont("SansSerif.bold", 38, true);
    for (int fila = 1; fila < 15; fila++) {
      if (fila == 7) continue;
      float z = sector.mapa.centroZ(fila);
      for (int lado = -1; lado <= 1; lado += 2) {
        pieza(sector.mapa.centroX(7) + lado * 46, -0.4, z, 2, 0.7, 52, #627281);
      }
      if (!sector.zona.esZonaExterior && fila % 2 == 0) {
        int techo = sector.mapa.alturaTecho(fila);
        if (techo > 0) pieza(sector.mapa.centroX(7), -techo + 2, z, CELDA * 14, 5, 8, #544F48);
      }
    }
    if (sector.zona.tieneArcosCapilla) construirCapilla();
    if (sector.zona.esZonaExterior) construirAzotea();
  }

  void construirCapilla() {
    for (int f = 8; f < 15; f++) {
      pieza(sector.mapa.centroX(7) - 55, -0.6, sector.mapa.centroZ(f), 14, 0.75, 64, #573445);
      pieza(sector.mapa.centroX(7) + 55, -0.6, sector.mapa.centroZ(f), 14, 0.75, 64, #573445);
    }
  }

  void construirAzotea() {
    Colocacion salida = sector.diseno.puntos.en(Punto.SALIDA);
    float z = sector.mapa.centroZ(salida.fila + 1) + 13;
    for (int lado = -1; lado <= 1; lado += 2) {
      float x = sector.mapa.centroX(7 + lado * 4);
      pieza(x, -84, z, 9, 103, 12, #343B49);
      pieza(x, -132, z + 5, 37, 22, 22, #465463);
      pieza(x, -131, z + 17, 28, 14, 2, #ADC7CA);
    }
  }

  void pieza(float x, float y, float z, float w, float h, float d, int tono) {
    PShape pieza = createShape(BOX, w, h, d);
    pieza.setStroke(false);
    pieza.setFill(tono);
    pieza.translate(x, y, z);
    estructuras.addChild(pieza);
  }

  void dibujar(boolean alarma) {
    shape(estructuras);
    int gc = 7, gf = 7;
    for (int f = 1; f < sector.mapa.plano.length - 1; f++) {
      for (int c = 1; c < sector.mapa.plano[f].length() - 1; c++) {
        if (sector.mapa.plano[f].charAt(c) == '|') { gc = c; gf = f; break; }
      }
    }
    float x = sector.mapa.centroX(gc), z = sector.mapa.centroZ(gf);
    int tono = sector.puertaAbierta ? efectos3D.colorPuertaAbierta : alarma ? efectos3D.colorPuertaAlarma : sector.acento;
    for (int lado = -1; lado <= 1; lado += 2) {
      luzCaja(x + lado * 45, -55, z + 43, 6, 105, 11, #3E4B62);
      luzCaja(x + lado * 48, -81, z + 50, 3, 37, 3, tono);
      luzCaja(x + lado * 48, -81, z - 50, 3, 37, 3, tono);
    }
    if (sector.zona.tieneArcosCapilla) arcosCapilla(alarma);
    if (sector.zona.esZonaExterior) focosAzotea();
    sello(sector.mapa.centroX(7), sector.mapa.centroZ(11), alarma);
    if (sector.numero > 0) sello(sector.mapa.centroX(7), sector.mapa.centroZ(14), alarma);

    pushStyle();
    pushMatrix();
    translate(x, -99, z + 51);
    textFont(placas);
    textAlign(CENTER, BASELINE);
    textSize(8);
    fill(tono);
    text(sector.puertaAbierta ? "ACCESO ABIERTO" : alarma ? "CONTENCIÓN" : "ACCESO SELLADO", 0, 0);
    popMatrix();
    popStyle();
  }

  void arcosCapilla(boolean alarma) {
    if (!alarma && int(reloj * 4) % 6 > 1) return;
    pushStyle();
    strokeWeight(1.4);
    stroke(162, 107, 221, 170);
    for (int lado = -1; lado <= 1; lado += 2) {
      float x = sector.mapa.centroX(7 + lado * 5), z = sector.mapa.centroZ(11);
      beginShape();
      noFill();
      for (int k = 0; k <= 6; k++) vertex(x + k * lado * 6, -99 + sin(reloj * 17 + k * 7) * 7, z + k * 10);
      endShape();
    }
    popStyle();
  }

  void focosAzotea() {
    Colocacion salida = sector.diseno.puntos.en(Punto.SALIDA);
    pushStyle();
    noStroke();
    for (int lado = -1; lado <= 1; lado += 2) {
      float x = sector.mapa.centroX(7 + lado * 4), z = sector.mapa.centroZ(salida.fila + 1) + 17;
      float barrido = sin(reloj * 1.4 + lado * 1.3) * 106;
      fill(141, 196, 205, 23);
      beginShape(TRIANGLES);
      vertex(x, -131, z);
      vertex(x - lado * 160 + barrido - 35, -1, sector.mapa.centroZ(9));
      vertex(x - lado * 160 + barrido + 35, -1, sector.mapa.centroZ(9));
      endShape();
      luzCaja(x - lado * 160 + barrido, -0.95, sector.mapa.centroZ(9), 16, 0.3, 28, #6E8C94);
    }
    popStyle();
  }

  void sello(float x, float z, boolean activo) {
    int tono = activo ? lerpColor(#841D32, #ED6570, 0.5 + sin(reloj * 4) * 0.4) : #5F2936;
    pushStyle();
    noFill();
    stroke(tono);
    strokeWeight(2);
    for (int aro = 0; aro < 2; aro++) {
      float radio = 29 - aro * 5;
      beginShape();
      for (int i = 0; i < 28; i++) {
        float a = TWO_PI * i / 28;
        vertex(x + cos(a) * radio, -0.85, z + sin(a) * radio);
      }
      endShape(CLOSE);
    }
    beginShape();
    for (int i = 0; i < 5; i++) {
      float a = HALF_PI + TWO_PI * i * 2 / 5;
      vertex(x + cos(a) * 21, -0.9, z + sin(a) * 21);
    }
    endShape(CLOSE);
    popStyle();
  }
}

class Conductos {
  final MapaNivel mapa;
  final PShape forma;

  Conductos(Nivel nivel) {
    mapa = nivel.mapa;
    MallaUtileria m = new MallaUtileria(true);
    for (int lado : new int[]{-1, 1}) {
      recorrer(m, true, lado);
      recorrer(m, false, lado);
    }
    forma = m.cerrar();
  }

  boolean expuesto(int linea, int paso, boolean horizontal, int lado) {
    int c = horizontal ? paso : linea, f = horizontal ? linea : paso;
    if (mapa.baldosa(c, f) != '#') return false;
    int vecinoC = horizontal ? c : c + lado;
    int vecinoF = horizontal ? f + lado : f;
    return mapa.baldosa(vecinoC, vecinoF) != '#';
  }

  void recorrer(MallaUtileria m, boolean horizontal, int lado) {
    int filas = mapa.plano.length, columnas = mapa.plano[0].length();
    int largo = horizontal ? columnas : filas;
    for (int linea = 0; linea < (horizontal ? filas : columnas); linea++) {
      int inicio = 0;
      while (inicio < largo) {
        if (!expuesto(linea, inicio, horizontal, lado)) { inicio++; continue; }
        int fin = inicio + 1;
        while (fin < largo && expuesto(linea, fin, horizontal, lado)) fin++;
        if (fin - inicio >= 2) tramo(m, linea, inicio, fin, horizontal, lado);
        inicio = fin;
      }
    }
  }

  PVector punto(boolean horizontal, float eje, float pared, float y) {
    return horizontal ? new PVector(eje, y, -pared) : new PVector(pared, y, -eje);
  }

  void tramo(MallaUtileria m, int linea, int inicio, int fin, boolean horizontal, int lado) {
    float pared = (linea + lado * 0.5) * CELDA;
    float a = (inicio - 0.5) * CELDA + 4, b = (fin - 0.5) * CELDA - 4;
    float y = mapa.nivel.zona.esZonaExterior ? -55 : -90;
    for (int i = 0; i < 2; i++) {
      float altura = y + i * 6, radio = 2.3 - i * .95;
      PVector[] eje = {punto(horizontal, a, pared, altura), punto(horizontal, a + 5, pared + lado * 5, altura),
        punto(horizontal, b - 5, pared + lado * 5, altura), punto(horizontal, b, pared, altura)};
      m.barrer(eje, new float[]{radio, radio, radio, radio}, i == 0 ? #797B70 : #866A54);
    }
    for (int i = inicio; i < fin; i++) {
      float eje = i * CELDA + 19;
      m.tubo(punto(horizontal, eje, pared, y + 9), punto(horizontal, eje, pared + lado * 5, y + 9), 1.7, #595951);
      m.tubo(punto(horizontal, eje, pared + lado * 5, y - 3), punto(horizontal, eje, pared + lado * 5, y + 9), 1.6, #8D897A);
    }
  }
}

class DetallesSector {
  final MapaNivel mapa;
  final MallaUtileria malla;
  final int metalHierro = #666762, metalBase = #484645;

  DetallesSector(MapaNivel mapa, MallaUtileria malla) {
    this.mapa = mapa;
    this.malla = malla;
  }

  void grua() {
    float x = mapa.centroX(7), z = mapa.centroZ(12);
    malla.carcasa(x, -146, z, 384, 8, 12, 2.8, metalHierro);
    malla.carcasa(x - 29, -139, z, 33, 10, 23, 2.7, #8B7151);
    malla.perfil(x - 29, -137, z - 12, 6, 24, #89867D);
    malla.tubo(new PVector(x - 29, -137, z), new PVector(x - 29, -91, z), 1, #71726F);
    PVector[] gancho = new PVector[9];
    float[] radios = new float[gancho.length];
    for (int i = 0; i < gancho.length; i++) {
      float a = -HALF_PI + PI * 1.45 * i / (gancho.length - 1);
      gancho[i] = new PVector(x - 25 + 4 * cos(a), -86 + 6 * sin(a), z);
      radios[i] = lerp(1.8, 0.7, i / float(gancho.length - 1));
    }
    malla.barrer(gancho, radios, #92806D);

    float pasarela = mapa.centroX(12);
    malla.carcasa(pasarela, -116, z - 63, 34, 4, 150, 1.5, metalBase);
    for (int s = -1; s <= 1; s += 2) {
      float borde = pasarela + s * 15;
      malla.perfil(borde, -133, z - 135, 1.4, 146, metalHierro);
      for (int k = 0; k < 5; k++) {
        float apoyo = z - 135 + k * 36;
        malla.tubo(new PVector(borde, -115, apoyo), new PVector(borde, -133, apoyo), 1.45, metalHierro);
      }
    }
  }

  void altar() {
    float x = mapa.centroX(4), z = mapa.centroZ(18);
    malla.carcasa(x, -25, z, 67, 50, 72, 5, #756B5D);
    malla.carcasa(x, -50, z, 73, 5, 77, 2.5, #ABA087);
    PVector[] aro = new PVector[21];
    float[] radios = new float[aro.length];
    for (int i = 0; i < aro.length; i++) {
      float a = TWO_PI * i / (aro.length - 1);
      aro[i] = new PVector(x + 23 * cos(a), -93 + 28 * sin(a), z - 12);
      radios[i] = 2;
    }
    malla.barrer(aro, radios, #A4916F);
    malla.tubo(new PVector(x, -52, z - 12), new PVector(x, -120, z - 12), 1.1, metalHierro);
  }

  void banco(float x, float z) {
    malla.carcasa(x, -32, z, 62, 5, 32, 1.9, #817C6B);
    for (int s = -1; s <= 1; s += 2) {
      malla.tubo(new PVector(x + s * 25, -32, z + 10), new PVector(x + s * 27, 0, z + 10), 2.8, metalHierro);
      malla.tubo(new PVector(x + s * 25, -31, z - 11), new PVector(x + s * 27, 0, z - 11), 2.8, metalHierro);
    }
    malla.carcasa(x - 13, -26, z + 10, 28, 2, 24, 0.8, metalBase);
    malla.carcasa(x - 13, -24, z + 22, 28, 8, 2.3, 1.0, metalHierro);
    for (int s = -1; s <= 1; s += 2) malla.carcasa(x - 13 + s * 13, -24, z + 11, 2, 7, 23, 0.7, metalBase);
    malla.tubo(new PVector(x - 21, -25, z + 24), new PVector(x - 5, -25, z + 24), 1.2, #98907D);
  }

  void extractor() {
    float x = mapa.centroX(16), z = mapa.centroZ(18);
    malla.perfil(x, -31, z + 41, 14, 5, #848880);
    malla.perfil(x, -31, z + 46, 11.8, 0.7, #252B2B);
    for (int i = 0; i < 8; i++) {
      float a = TWO_PI * i / 8;
      malla.tubo(new PVector(x, -31, z + 47), new PVector(x + cos(a) * 11, -31 + sin(a) * 11, z + 47), 1.5, metalHierro);
    }
    PVector[] linea = {
      new PVector(x + 17, -10, z + 41), new PVector(x + 22, -7, z + 55),
      new PVector(x + 15, -2.5, z + 71), new PVector(x - 12, -1.4, z + 88)
    };
    malla.barrer(linea, new float[]{2.9, 2.6, 2.2, 1}, #4A3830);
  }
}

class Estandartes {
  final Nivel nivel;
  final PImage tela;
  final PShape soportes;

  Estandartes(Nivel nivel) {
    this.nivel = nivel;
    tela = cargarTextura(nivel.zona.texturaEstandarte);
    MallaUtileria m = new MallaUtileria(true);
    for (int f : new int[]{13, 17}) {
      for (int c : new int[]{3, 13}) {
        float x = nivel.mapa.centroX(c), z = nivel.mapa.centroZ(f);
        float y = nivel.zona.esZonaExterior ? -112 : -146;
        m.tubo(new PVector(x - 29, y + 3, z), new PVector(x + 29, y + 3, z), 1.5, #A49983);
        for (int s : new int[]{-1, 1}) m.tubo(new PVector(x + s * 24, y - 5, z - 7), new PVector(x + s * 24, y + 3, z), 1.4, #857963);
      }
    }
    soportes = m.cerrar();
  }

  void dibujar() {
    shape(soportes);
    pushStyle();
    noTint();
    fill(255);
    noStroke();
    textureMode(NORMAL);
    for (int f : new int[]{13, 17}) {
      for (int c : new int[]{3, 13}) {
        float x = nivel.mapa.centroX(c), z = nivel.mapa.centroZ(f);
        if (dist(x, z, jugador.movimiento.x, jugador.movimiento.z) > 980) continue;
        float y = nivel.zona.esZonaExterior ? -109 : -143;
        float sesgo = sin(reloj * 1.9 + c + f) * (nivel.zona.esZonaExterior ? 0.11 : 0.045) * INTENSIDAD_SESGADO_VIENTO;
        pushMatrix();
        translate(x, y, z);
        if (c == 13) scale(-1, 1, 1); // Transformación de espejo horizontal en pares simétricos
        shearX(sesgo);                // Transformación de sesgado continuo (skew) por corriente de aire
        beginShape(QUADS);
        texture(tela);
        for (int j = 0; j < 5; j++) for (int i = 0; i < 12; i++) {
          for (int k = 0; k < 4; k++) {
            float u = (i + (k == 1 || k == 2 ? 1 : 0)) / 12.0;
            float v = (j + (k >= 2 ? 1 : 0)) / 5.0;
            float fase = u * PI * 4 + v * 2 + reloj * (nivel.zona.esZonaExterior ? 2.0 : .6) + f;
            float onda = sin(fase) * v * (nivel.zona.esZonaExterior ? 6 : 2.4);
            normal(-.28 * v * cos(fase), 0, 1);
            vertex((u - .5) * 50, v * 72, onda + .6, u, v);
          }
        }
        endShape();
        popMatrix();
      }
    }
    popStyle();
  }
}

class Infeccion {
  final PShape tejido, filamentos;
  final PImage piel;
  final PVector[][] puntos = new PVector[15][41];
  final int colorClaro, colorOscuro;

  Infeccion(int sector, CreadorZona zona, int colorCustom) {
    colorClaro = colorCustom != DEFAULT ? colorCustom : zona.colorViscerasClaro;
    colorOscuro = colorCustom != DEFAULT ? lerpColor(colorCustom, #1A0808, 0.48) : zona.colorViscerasOscuro;

    piel = arte.muestras.get(0, 0, 160, 160);
    piel.loadPixels();
    tejido = createShape();
    tejido.beginShape(TRIANGLES);
    tejido.noStroke();
    tejido.textureMode(NORMAL);
    tejido.texture(piel);
    tejido.specular(#74534D);
    tejido.shininess(31);
    catalogoModelos.construirViscerasMuro(this, sector);
    tejido.endShape();

    MallaUtileria m = new MallaUtileria(true);
    catalogoModelos.construirTendonesMuro(m, sector, zona, colorCustom);
    filamentos = m.cerrar();
  }

  void lobulo(float x, float y, float ancho, float alto, float fondo, float fase) {
    int anillos = puntos.length - 1, lados = puntos[0].length - 1;
    for (int i = 0; i <= anillos; i++) {
      float r = i / (float) anillos;
      for (int j = 0; j <= lados; j++) {
        float a = TWO_PI * j / lados;
        float perfil = 1 + .13 * sin(3 * a + fase) + .075 * cos(7 * a - fase) + .035 * sin(11 * a + fase);
        float u = .5 + .48 * cos(a) * r, v = .5 + .48 * sin(a) * r;
        int pixel = piel.pixels[round(v * 159) * 160 + round(u * 159)];
        float fibra = (red(pixel) + green(pixel)) * .006;
        float volumen = pow(max(0, 1 - r * r), 0.66);
        puntos[i][j] = new PVector(x + ancho * perfil * r * cos(a) + 4 * sin(a) * r,
          min(-.4, y + alto * r * sin(a)), -0.5 + volumen * (fondo + fibra * 3));
      }
    }
    for (int i = 0; i < anillos; i++) for (int j = 0; j < lados; j++) {
      if (i > 0) triangulo(i, j, i + 1, j + 1, i, j + 1, anillos, lados);
      triangulo(i, j, i + 1, j, i + 1, j + 1, anillos, lados);
    }
  }

  void triangulo(int a, int b, int c, int d, int e, int f, int anillos, int lados) {
    PVector p = puntos[a][b], q = puntos[c][d], r = puntos[e][f];
    PVector n = PVector.sub(q, p).cross(PVector.sub(r, p)).normalize();
    tejido.normal(n.x, n.y, n.z);
    vertice(a, b, anillos, lados);
    vertice(c, d, anillos, lados);
    vertice(e, f, anillos, lados);
  }

  void vertice(int i, int j, int anillos, int lados) {
    PVector p = puntos[i][j];
    float r = i / (float) anillos, a = TWO_PI * j / lados;
    tejido.tint(lerpColor(colorClaro, colorOscuro, pow(r, 3)));
    tejido.vertex(p.x, p.y, p.z, .5 + .48 * r * cos(a), .5 + .48 * r * sin(a));
  }
}

class Instalaciones {
  final Nivel nivel;
  final PShape vigas;
  final PShape esferaPresion;
  final Infeccion infeccion;
  final ArrayList<PVector> caras = new ArrayList<PVector>();
  final ArrayList<FichaInstalacion> fichas = new ArrayList<FichaInstalacion>();
  final HashMap<String, PShape> cacheEstaciones = new HashMap<String, PShape>();
  final HashMap<Integer, Infeccion> cacheInfecciones = new HashMap<Integer, Infeccion>();
  final int tono;
  final int[] orientaciones;

  Instalaciones(Nivel nivel) {
    this.nivel = nivel;
    CreadorZona zona = nivel.zona;
    tono = zona.colorInstalacion;

    if (!zona.instalacionesLista.isEmpty()) {
      fichas.addAll(zona.instalacionesLista);
    } else {
      for (int[] sitio : zona.ubicacionesInstalaciones) {
        fichas.add(new FichaInstalacion(sitio[0], sitio[1], sitio[2], true, true, DEFAULT, DEFAULT, DEFAULT, 1.0));
      }
    }

    orientaciones = new int[fichas.size()];
    for (int i = 0; i < fichas.size(); i++) {
      FichaInstalacion f = fichas.get(i);
      float angulo = f.giro * HALF_PI;
      float x = nivel.mapa.centroX(f.columna) + sin(angulo) * (CELDA / 2 + 0.25);
      float z = nivel.mapa.centroZ(f.fila) + cos(angulo) * (CELDA / 2 + 0.25);
      caras.add(new PVector(x, 0, z));
      orientaciones[i] = f.giro;
    }

    infeccion = obtenerInfeccion(DEFAULT);
    esferaPresion = nivel.numero == 0 ? crearEsfera() : null;
    vigas = construirVigas();
  }

  PShape obtenerEstacion(int tuboCustom, int valvulaCustom) {
    String key = tuboCustom + "|" + valvulaCustom;
    PShape shapeEst = cacheEstaciones.get(key);
    if (shapeEst != null) return shapeEst;
    MallaUtileria m = new MallaUtileria(true);
    catalogoModelos.construirInstalacionMuro(m, nivel.numero, nivel.zona, tuboCustom, valvulaCustom);
    shapeEst = m.cerrar();
    cacheEstaciones.put(key, shapeEst);
    return shapeEst;
  }

  Infeccion obtenerInfeccion(int colorCustom) {
    Infeccion inf = cacheInfecciones.get(colorCustom);
    if (inf != null) return inf;
    inf = new Infeccion(nivel.numero, nivel.zona, colorCustom);
    cacheInfecciones.put(colorCustom, inf);
    return inf;
  }

  PShape crearEsfera() {
    PShape disco = createShape();
    disco.beginShape(TRIANGLE_FAN);
    disco.noStroke();
    disco.textureMode(NORMAL);
    disco.texture(arte.relojPresion);
    disco.tint(nivel.zona.colorManometro != DEFAULT ? nivel.zona.colorManometro : #C9BC9C);
    disco.normal(0, 0, 1);
    disco.vertex(0, -67, 6.1, .5, .5);
    for (int i = 0; i <= 40; i++) {
      float a = TWO_PI * i / 40;
      disco.vertex(13.2 * cos(a), -67 + 13.2 * sin(a), 6.1, .5 + .5 * cos(a), .5 + .5 * sin(a));
    }
    disco.endShape();
    return disco;
  }

  PShape construirVigas() {
    MallaUtileria m = new MallaUtileria(true);
    MapaNivel mapa = nivel.mapa;
    float izq = mapa.centroX(0) + CELDA / 2, der = mapa.centroX(20) - CELDA / 2;
    float y = nivel.zona.esZonaExterior ? -112 : -146;
    for (int fila : new int[]{13, 17}) {
      float z = mapa.centroZ(fila);
      for (int s : new int[]{-1, 1}) {
        float borde = z + s * 8;
        m.tubo(new PVector(izq, y, borde), new PVector(der, y, borde), 2.6, #625F54);
        m.tubo(new PVector(izq, y - 15, borde), new PVector(der, y - 15, borde), 2.1, #706E60);
        for (int j = 0; j < 32; j++) {
          float a = lerp(izq, der, j / 32.0), b = lerp(izq, der, (j + 1) / 32.0);
          m.tubo(new PVector(a, y - (j % 2) * 15, borde), new PVector(b, y - ((j + 1) % 2) * 15, borde), 1.4, #7E7665);
        }
      }
      for (float x : new float[]{izq - 2, der + 2}) m.tubo(new PVector(x, -9, z), new PVector(x, y - 15, z), 5.4, #5D5B52);
      for (int i = 0; i <= 8; i++) {
        float x = lerp(izq, der, i / 8.0);
        m.perfil(x, y - 14, z - 8, 1.5, 16, #747369);
      }
    }
    return m.cerrar();
  }

  float alturaPiloto() { return nivel.zona.esZonaExterior ? -65 : -99; }

  void ambiente(Iluminacion luz) {
    if (!DECORACION_PARED_ACTIVA || !nivel.zona.tieneInstalaciones) return;
    for (int i = 0; i < caras.size(); i++) {
      FichaInstalacion f = fichas.get(i);
      if (!f.conTubo) continue;
      PVector p = caras.get(i);
      if (dist(jugador.movimiento.x, jugador.movimiento.z, p.x, p.z) > 470) continue;
      float a = orientaciones[i] * HALF_PI;
      float nx = sin(a), nz = cos(a);
      float x = p.x + nx * 9, z = p.z + nz * 9;
      float pulso = .88 + .12 * sin(reloj * 2 + i);
      luz.halo(x, alturaPiloto(), z, 14, 8, tono, balance.luz.valor * .8 * pulso);
      luz.planoSuelo(x + nx * 8, z + nz * 8, 23, 26, a, balance.luz.valor * .39, tono);
      if (!nivel.zona.tieneFugaInstalacion || nivel.zona.esZonaExterior) continue;
      if (nivel.numero == 0) {
        for (int k = 0; k < 7; k++) {
          float t = (reloj * .24 + k / 7.0 + i * .13) % 1;
          float deriva = sin(t * 3 + i) * 6;
          luz.halo(x + 34 * cos(a) + nx * t * 11 + deriva, -51 - 42 * t,
            z - 34 * sin(a) + nz * t * 11, 3 + 11 * t, 4 + 12 * t,
            nivel.zona.colorFugaInstalacion, balance.luz.valor * .28 * sin(PI * t));
        }
      } else {
        float t = (reloj * .53 + i * .37) % 1;
        luz.halo(x, -26 + 25 * t * t, z, 1, 2.5, #B77353, balance.luz.valor * .76);
      }
    }
  }

  void dibujar() {
    if (!DECORACION_PARED_ACTIVA && !VISCERAS_ACTIVAS) return;
    if (DECORACION_PARED_ACTIVA && nivel.zona.tieneInstalaciones) shape(vigas);
    for (int i = 0; i < caras.size(); i++) {
      PVector p = caras.get(i);
      if (dist(jugador.movimiento.x, jugador.movimiento.z, p.x, p.z) > 840) continue;
      FichaInstalacion f = fichas.get(i);
      float escTotal = f.escala * nivel.zona.escalaInstalacion;
      pushMatrix();
      translate(p.x, 0, p.z);
      rotateY(orientaciones[i] * HALF_PI);
      if (VISCERAS_ACTIVAS && nivel.zona.tieneInfeccion && f.conVisceras) {
        Infeccion inf = obtenerInfeccion(f.colorVisceras);
        pushMatrix();
        float ev = f.escala * nivel.zona.escalaVisceras;
        if (ev != 1.0) scale(ev);
        if (i % 2 == 1) scale(-1, 1, 1); // Espejo en X para variar las vísceras alternas
        if (nivel.numero == 1 && i < 2) scale(.54, 1, 1);
        shape(inf.tejido);
        shape(inf.filamentos);
        popMatrix();
      }
      if (DECORACION_PARED_ACTIVA && nivel.zona.tieneInstalaciones && f.conTubo) {
        pushMatrix();
        if (escTotal != 1.0) scale(escTotal);
        shape(obtenerEstacion(f.colorTubo, f.colorValvula));
        float y = alturaPiloto();
        luzCaja(0, y, 3, 17, 5, 5, #514E47);
        luzCaja(0, y, 6, 13, 2, 1.2, tono);
        if (nivel.numero == 0) {
          // Aguja del manómetro con rotación oscilante basada en tiempo
          pushMatrix();
          shape(esferaPresion);
          translate(0, -67, 6.9);
          rotateZ(-0.45 + 0.18 * sin(reloj * 2.4 * VELOCIDAD_GIRO_OBJETOS + i));
          luzCaja(0, -3.7, 0, 0.65, 9, 0.65, #532F22);
          popMatrix();
        } else if (nivel.numero == 2) {
          // Ventilador industrial de 6 aspas con rotación continua (Zona 3)
          pushMatrix();
          translate(0, -35, 6.5);
          rotateZ(reloj * 1.8 * VELOCIDAD_GIRO_OBJETOS + i);
          noStroke();
          fill(#7A8279);
          for (int k = 0; k < 6; k++) {
            rotateZ(TWO_PI / 6);
            quad(2, -2, 9, -7, 23, -2, 20, 4);
          }
          popMatrix();
        }
        popMatrix();
      }
      popMatrix();
    }
  }
}

class Santuario {
  final Nivel sector;
  final MapaNivel mapa;
  final PShape restos;
  final Random azar;
  final PShape[] derrames = new PShape[2];
  final ArrayList<PVector> charcos = new ArrayList<PVector>();
  final ArrayList<PVector> brotes = new ArrayList<PVector>();
  final ArrayList<RastroMuro> marcasFijas = new ArrayList<RastroMuro>();
  final PShape escurrido;

  Santuario(Nivel sector, Instalaciones instalaciones) {
    this.sector = sector;
    mapa = sector.mapa;
    azar = new Random(510 + sector.numero);
    MallaUtileria tejido = new MallaUtileria();

    for (int f = 1; f < mapa.plano.length - 1; f++) {
      for (int c = 1; c < mapa.plano[f].length() - 1; c++) {
        if (mapa.baldosa(c, f) != '.') continue;
        float x = mapa.centroX(c), z = mapa.centroZ(f);
        if (azar.nextInt(8) == 0) charco(x + azar.nextInt(30), z + azar.nextInt(24));
        if ((f + c * 3) % (sector.numero == 2 ? 19 : 12) == 0 && mapa.baldosa(c - 1, f) == '#') {
          raices(tejido, x - 39, z, 1);
        } else if ((f + c * 2) % 15 == 0 && mapa.baldosa(c + 1, f) == '#' && c < 19) {
          raices(tejido, x + 39, z, -1);
        }
      }
    }

    restos = tejido.cerrar();
    escurrido = crearEscurrido();
    for (int i = 0; i < instalaciones.caras.size(); i++) {
      PVector cara = instalaciones.caras.get(i);
      float giro = instalaciones.orientaciones[i] * HALF_PI;
      int nx = round(sin(giro)), nz = round(cos(giro));
      int col = mapa.col(cara.x - nx * 2), fila = mapa.fila(cara.z - nz * 2);
      marcasFijas.add(new RastroMuro(mapa, col, fila, nx, nz, cara.x + nz * 10, -31, cara.z - nx * 10, 28));
      for (int k = 0; k < 4; k++) {
        float tramo = 13 + k * 19;
        float px = cara.x + nx * tramo + 3 * k * nz, pz = cara.z + nz * tramo - 3 * k * nx;
        if (mapa.baldosa(mapa.col(px), mapa.fila(pz)) != '#') charcos.add(new PVector(px, 34 - k * 5, pz));
      }
    }
    for (int i = 0; i < derrames.length; i++) {
      PShape p = createShape();
      p.beginShape(QUADS);
      p.noStroke();
      p.textureMode(NORMAL);
      p.texture(arte.sangre[i]);
      p.normal(0, -1, 0);
      p.vertex(-1, 0, -1, 0, 0); p.vertex(1, 0, -1, 1, 0);
      p.vertex(1, 0, 1, 1, 1);  p.vertex(-1, 0, 1, 0, 1);
      p.endShape();
      derrames[i] = p;
    }
  }

  PShape crearEscurrido() {
    PShape p = createShape();
    p.beginShape(QUADS);
    p.noStroke();
    p.textureMode(NORMAL);
    p.texture(cargarTextura("materiales/escurrido.png"));
    p.normal(0, 0, 1);
    p.vertex(-1, -1, 0, 0, 0); p.vertex(1, -1, 0, 1, 0);
    p.vertex(1, 1, 0, 1, 1);  p.vertex(-1, 1, 0, 0, 1);
    p.endShape();
    return p;
  }

  void charco(float x, float z) { charcos.add(new PVector(x, 21 + azar.nextInt(24), z)); }

  void suelo() {
    if (VISCERAS_ACTIVAS && sector.zona.tieneRaicesYCharcos) {
      for (RastroMuro marca : marcasFijas) marca.dibujar(escurrido);
    }
    if (MANCHAS_SANGRE_ACTIVAS) {
      for (RastroMuro marca : sector.sangreEnMuros) marca.dibujar(escurrido);
    }
    if (!VISCERAS_ACTIVAS || !sector.zona.tieneRaicesYCharcos) return;
    for (int i = 0; i < charcos.size(); i++) {
      PVector p = charcos.get(i);
      if (dist(p.x, p.z, jugador.movimiento.x, jugador.movimiento.z) > 700) continue;
      pushMatrix();
      translate(p.x, -.21, p.z);
      rotateY(i * 1.83);
      scale(p.y * 1.4, 1, p.y);
      shape(derrames[i % 2]);
      popMatrix();
    }
  }

  void raices(MallaUtileria malla, float x, float z, int lado) {
    brotes.add(new PVector(x, lado, z));
    float alto = mapa.alturaBloque('#') - 5;
    for (int rama = 0; rama < 5; rama++) {
      PVector[] puntos = new PVector[13];
      float[] radios = new float[puntos.length];
      for (int i = 0; i < puntos.length; i++) {
        float t = i / float(puntos.length - 1);
        float y = max(-alto + t * (alto - 2), -alto);
        float abertura = (rama - 2) * 6.8 * (0.5 + t);
        float pz = z + abertura + 4.5 * sin(t * 10 + rama);
        float px = x + lado * (1 + sin(t * PI * 2 + rama) * 2.1 + max(0, t - 0.84) * 47);
        puntos[i] = new PVector(px, y, pz);
        radios[i] = max(0.52, (1 - 0.9 * t) * (rama % 2 == 0 ? 3.8 : 2.35));
      }
      malla.barrer(puntos, radios, rama % 2 == 0 ? #52382E : #442A29);
    }
    charco(x + lado * 7, z);
  }

  void dibujar() {
    shape(restos);
    for (PVector p : brotes) {
      if (dist(p.x, p.z, jugador.movimiento.x, jugador.movimiento.z) > 690) continue;
      pushMatrix();
      translate(p.x, -.3, p.z);
      rotateY(p.y * HALF_PI);
      scale(.52, .88, .67);
      shape(sector.escena.instalaciones.infeccion.tejido);
      shape(sector.escena.instalaciones.infeccion.filamentos);
      popMatrix();
    }
  }
}

class Suministros {
  final PShape[] modelos = new PShape[4];
  final int[] pilotos = {#DA776F, #D7AC72, #79C5CF, #BF9DBB};

  Suministros() {
    for (int tipo = 0; tipo < modelos.length; tipo++) {
      MallaUtileria m = new MallaUtileria(true);
      if (tipo == SALUD || tipo == MUNICION) maletin(m, tipo);
      else cartucho(m, tipo);
      modelos[tipo] = m.cerrar();
    }
  }

  void maletin(MallaUtileria m, int tipo) {
    int pintura = tipo == SALUD ? #AC9E81 : #727966;
    m.carcasa(0, -5, 0, 26, 10, 17, 1.7, pintura);
    m.carcasa(0, -10.2, 0, 26.5, 2.2, 17.5, .8, pintura);
    for (int s : new int[]{-1, 1}) m.carcasa(s * 8, -8, 8.8, 3.2, 5, 1.4, .5, #B6A184);
    m.perfil(0, -4, 8.8, 1.2, 2, #8C8477);
    if (tipo == SALUD) {
      m.carcasa(0, -11.5, 0, 13, .6, 4, .22, #A24439);
      m.carcasa(0, -11.6, 0, 4, .6, 12, .22, #A24439);
    } else {
      for (int i = -2; i <= 2; i++) {
        m.perfil(i * 3.5, -12.4, -4, 1.2, 8, #B89764);
        m.perfil(i * 3.5, -12.4, 3.6, .8, 1.8, #88624C);
      }
    }
  }

  void cartucho(MallaUtileria m, int tipo) {
    m.carcasa(0, -2, 0, 18, 4, 14, 1.5, #595D5C);
    for (int s : new int[]{-1, 1}) {
      float x = s * 4;
      m.tubo(new PVector(x, -3, 0), new PVector(x, -18, 0), 3.2, pilotos[tipo]);
      for (int y : new int[]{-4, -11, -18}) m.tubo(new PVector(x, y, 0), new PVector(x, y - 1.7, 0), 3.8, #978B78);
    }
  }

  void dibujar(int tipo, float x, float z) {
    pushMatrix();
    translate(x, 0, z);
    rotateY(.39 * sin(x + z));
    shape(modelos[tipo]);
    int piloto = lerpColor(pilotos[tipo], #FFECD1, .24 + .23 * sin(reloj * 2.4));
    luzCaja(0, -5.4, 9.2, 5, 1.7, .9, piloto);
    popMatrix();
  }
}

class TallerArtistico {
  PShape piezas;
  final int sector;
  final Nivel nivel;

  TallerArtistico(Nivel n) {
    this.nivel = n;
    sector = n.numero;
    piezas = createShape();
    piezas.beginShape(QUADS);
    piezas.noStroke();
    if (sector == 0) {
      for (int f = 1; f < n.mapa.plano.length - 1; f++) {
        for (int c = 1; c < n.mapa.plano[f].length() - 1; c++) {
          if (n.mapa.baldosa(c, f) == 'm') camilla(n.mapa.centroX(c), n.mapa.centroZ(f), c < 7 ? -1 : 1);
        }
      }
    }
    for (int f = 2; f <= 13; f += 3) {
      float z = n.mapa.centroZ(f), x = n.mapa.centroX(7);
      if (sector == 1) {
        for (int lado : new int[]{-1, 1}) {
          float px = x + lado * 142;
          tubo(px, -n.mapa.alturaTecho(f), z, px, -72, z, 2.3, #71695B);
          tubo(px, -76, z, px, -72, z, 4.9, #8A7A64);
        }
        for (int s = -1; s <= 1; s += 2) for (int k = 0; k < 7; k++) {
          float a = k / 7.0, b = (k + 1) / 7.0;
          tubo(x + s * 142 * (1 - a), -72 - 34 * sin(a * HALF_PI), z,
            x + s * 142 * (1 - b), -72 - 34 * sin(b * HALF_PI), z, 4.2, #978276);
        }
      } else if (sector == 0) {
        for (int k = 0; k < 10; k++) {
          float a = k / 10.0, b = (k + 1) / 10.0;
          tubo(x - 102 + 204 * a, -108 + 19 * sin(PI * a), z, x - 102 + 204 * b, -108 + 19 * sin(PI * b), z, 1.1, #514448);
        }
      } else if (n.zona.tieneAntenasAzotea) {
        float base = n.mapa.centroX(14);
        tubo(base, -65, z, base, -157, z, 2.4, #899BA0);
        for (int s = -1; s <= 1; s += 2) tubo(base, -139, z, base - 3, -68, z + s * 31, 0.8, #66656A);
      }
    }
    for (int f = 1; f < n.mapa.plano.length - 1; f++) for (int c = 1; c < n.mapa.plano[f].length() - 1; c++) {
      if (n.mapa.baldosa(c, f) != '#' || (c * 13 + f * 7 + sector) % 4 != 0) continue;
      for (int s = -1; s <= 1; s += 2) {
        if (n.mapa.baldosa(c + s, f) != '.') continue;
        float x = n.mapa.centroX(c) + s * (CELDA / 2 + 2), z = n.mapa.centroZ(f);
        float alto = n.mapa.alturaMuroEn(c, f);
        for (int j = 0; j < 2; j++) {
          float radio = j == 0 ? 2.7 : 1.6, p = z + 13 * j;
          tubo(x, -alto + 5, p, x, -22, p, radio, #866D58);
          tubo(x, -22, p, x, -15, p + 6, radio, #786254);
          tubo(x, -15, p + 6, x, -15, p + 28, radio, #876C59);
          for (int k = 1; k <= 3; k++) {
            float y = -alto * k / 4.0;
            tubo(x, y - 1, p, x, y + 1, p, radio + 0.8, #ADB0A1);
          }
        }
      }
    }
    piezas.endShape();
  }

  void tubo(float x, float y, float z, float X, float Y, float Z, float r, int c) {
    PVector eje = new PVector(X - x, Y - y, Z - z).normalize();
    PVector a = eje.cross(abs(eje.y) < 0.8 ? new PVector(0, 1, 0) : new PVector(1, 0, 0)).normalize();
    PVector b = eje.cross(a);
    for (int j = 0; j < 9; j++) for (int k = 0; k < 4; k++) {
      float ang = TWO_PI * (j + (k >= 2 ? 1 : 0)) / 9;
      float nx = a.x * cos(ang) + b.x * sin(ang), ny = a.y * cos(ang) + b.y * sin(ang), nz = a.z * cos(ang) + b.z * sin(ang);
      boolean fin = k == 1 || k == 2;
      piezas.fill(c);
      piezas.normal(nx, ny, nz);
      piezas.vertex((fin ? X : x) + r * nx, (fin ? Y : y) + r * ny, (fin ? Z : z) + r * nz);
    }
  }

  void camilla(float x, float z, int s) {
    for (int i = -1; i <= 1; i += 2) {
      tubo(x + i * 28, -23, z - 31, x + i * 28, -23, z + 31, 1.9, #98A09A);
      tubo(x - 28, -23, z + i * 31, x + 28, -23, z + i * 31, 1.9, #939891);
      for (int j = -1; j <= 1; j += 2) {
        float px = x + i * 23, pz = z + j * 25;
        tubo(px, -21, pz, px, -6, pz + 2, 1.9, #676C68);
        for (int k = 0; k < 10; k++) {
          float a = k * TWO_PI / 10, b = (k + 1) * TWO_PI / 10;
          tubo(px, -5 + 3.5 * sin(a), pz + 3.5 * cos(a), px, -5 + 3.5 * sin(b), pz + 3.5 * cos(b), 1.6, #34383C);
        }
        tubo(px - 2, -5, pz, px + 2, -5, pz, 1.5, #ADB1A5);
      }
      tubo(x - 22, -7, z + i * 25, x + 22, -21, z + i * 25, 1.6, #808074);
    }
    for (int j = 0; j < 16; j++) for (int i = 0; i < 16; i++) for (int k = 0; k < 4; k++) {
      float u = (i + (k == 1 || k == 2 ? 1 : 0)) / 16.0, v = (j + (k >= 2 ? 1 : 0)) / 16.0;
      float borde = max(0, (u - 0.78) / 0.22), pliegue = sin(9 * PI * v + 2 * u);
      float telaY = -25 + 1.9 * pliegue + 15 * borde + 2 * sin(PI * u) * sin(PI * v);
      float mancha = constrain(1.5 - 4 * dist(u, v, 0.54, 0.35) + 0.45 * noise(u * 15, v * 12), 0, 1);
      int tinte = lerpColor(#A09B87, #572E37, mancha);
      piezas.fill(lerpColor(tinte, #D4CEAB, 0.12 + 0.10 * pliegue));
      piezas.normal(borde * s, -1 + borde * 0.7, 0.18 * cos(9 * PI * v + 2 * u));
      piezas.vertex(x + s * (-29 + min(u, 0.78) * 74 + borde * 3), telaY, z - 34 + 68 * v);
    }
  }

  void dibujar(Nivel n) {
    shape(piezas);
    if (!n.zona.tieneAntenasAzotea) return;
    pushStyle();
    for (int f = 2; f <= 13; f += 3) {
      pushMatrix();
      translate(n.mapa.centroX(14), -157, n.mapa.centroZ(f));
      rotateY(reloj * 2.4 + f);
      for (int i = 0; i < 3; i++) {
        rotateY(TWO_PI / 3);
        luzCaja(7, 0, 0, 15, 1.5, 1.5, #979D92);
        luzCaja(14, 0, 2, 5, 4, 5, #8D615A);
      }
      popMatrix();
    }
    popStyle();
  }
}

class UtileriaNivel {
  final Nivel nivel;
  final MapaNivel mapa;
  final MallaUtileria malla = new MallaUtileria(true);
  final PShape estructuras, pieza, lampara;
  final int colorMetal = #586063, colorLaton = #AE8454;

  UtileriaNivel(Nivel nivel) {
    this.nivel = nivel;
    mapa = nivel.mapa;
    construir();
    estructuras = malla.cerrar();
    pieza = construirPieza();
    lampara = construirLampara();
  }

  void construir() {
    DetallesSector detalles = new DetallesSector(mapa, malla);

    for (int f = 1; f < mapa.plano.length - 1; f++) {
      for (int c = 1; c < mapa.plano[f].length() - 1; c++) {
        char casilla = mapa.baldosa(c, f);
        EstiloCelda e = mapa.estilo(c, f);
        if (casilla == 'x' && (e == null || !e.ocultarModeloCobertura)) {
          cobertura(mapa.centroX(c), mapa.centroZ(f), e != null ? e.colorCobertura : DEFAULT);
        }
        if (casilla == 'J' || casilla == 'T') barreraEnCelda(c, f, casilla);
        if (casilla != '.') continue;
        if (nivel.zona.esZonaExterior) colocarBarandillas(c, f);
      }
    }

    arco(mapa.centroX(14) - 48, mapa.centroZ(2), 34, true);

    Colocacion pPieza = nivel.diseno.puntos.en(Punto.PIEZA);
    detalles.banco(mapa.centroX(pPieza.columna), mapa.centroZ(pPieza.fila));

    if (nivel.zona.tieneGrua)      detalles.grua();
    if (nivel.zona.tieneAltar)     detalles.altar();
    if (nivel.zona.tieneExtractor) detalles.extractor();

    marcarRuta();
  }

  void barreraEnCelda(int c, int f, char tipo) {
    float x = mapa.centroX(c), z = mapa.centroZ(f);
    if (tipo == 'J') {
      malla.carcasa(x, -12.5, z, 10, 25, 82, 3.2, #565353);
      malla.perfil(x, -23.2, z - 39, 1.6, 78, #9D7141);
      for (int i = -3; i <= 3; i++) malla.perfil(x - 4, -16, z + i * 10, 1.5, 5, #9A783D);
    } else {
      for (int i = -4; i <= 4; i++) {
        float ejeZ = z + i * 9.1;
        malla.tubo(new PVector(x, -46, ejeZ), new PVector(x, -112, ejeZ), 2, colorMetal);
      }
      malla.carcasa(x, -79, z, 4, 49, 82, 1.7, #41474A);
      malla.perfil(x, -49, z - 41, 4.2, 82, #617472);
    }
  }

  void colocarBarandillas(int c, int f) {
    for (int s = -1; s <= 1; s += 2) {
      float x = mapa.centroX(c), z = mapa.centroZ(f);
      if (limite(c + s, f)) barandilla(x + s * 52, z - 41, x + s * 52, z + 41);
      if (limite(c, f + s)) barandilla(x - 41, z - s * 52, x + 41, z - s * 52);
    }
  }

  boolean limite(int c, int f) {
    return mapa.baldosa(c, f) == '#' && (c == 0 || c >= 14 || f == 0 || f == mapa.plano.length - 1);
  }

  void barandilla(float x, float z, float finX, float finZ) {
    for (int h = 0; h < 2; h++) {
      float y = -80 - h * 14;
      malla.tubo(new PVector(x, y, z), new PVector(finX, y, finZ), 1.65, colorMetal);
    }
    for (int i = 0; i < 2; i++) {
      float t = 0.22 + i * 0.56;
      float px = lerp(x, finX, t), pz = lerp(z, finZ, t);
      malla.tubo(new PVector(px, -66, pz), new PVector(px, -95, pz), 1.9, #737671);
      malla.tubo(new PVector(px, -68, pz), new PVector(px, -71, pz), 3.4, #45494B);
    }
  }

  void arco(float x, float z, float ancho, boolean giro) {
    PVector[] curva = new PVector[15];
    float[] radios = new float[curva.length];
    float base = nivel.zona.esZonaExterior ? -49 : -70;
    float subida = nivel.zona.esZonaExterior ? 45 : 32;
    for (int i = 0; i < curva.length; i++) {
      float a = PI * i / (curva.length - 1);
      float horizontal = cos(a) * ancho;
      curva[i] = new PVector(x + (giro ? 0 : horizontal), base - subida * sin(a), z + (giro ? horizontal : 0));
      radios[i] = i == 0 || i == curva.length - 1 ? 4.4 : 3.3;
    }
    malla.barrer(curva, radios, #736C61);
    for (PVector extremo : new PVector[]{curva[0], curva[curva.length - 1]}) {
      malla.tubo(extremo, new PVector(extremo.x, base + 9, extremo.z), 3.7, #535657);
    }
  }

  void cobertura(float x, float z, int tonoCustom) {
    int cuerpo = tonoCustom != DEFAULT ? tonoCustom : #43494A;
    malla.carcasa(x, -24, z, 82, 48, 82, 5, cuerpo);
    for (int s = -1; s <= 1; s += 2) {
      float lado = z + s * 41.4;
      malla.carcasa(x, -24, lado, 58, 26, 2.6, 0.9, #292D2E);
      for (int i = 0; i < 5; i++) {
        float y = -34 + i * 4.6;
        malla.tubo(new PVector(x - 24, y, lado + s), new PVector(x + 24, y, lado + s), 1.2, #666964);
      }
      for (int j = -1; j <= 1; j += 2) malla.perfil(x + j * 29, -14, lado - 1, 1.35, 2, #92846D);
    }
    malla.carcasa(x - 8, -47.1, z, 28, 2.2, 16, 0.8, #74736A);
  }

  void marcarRuta() {
    float z = mapa.centroZ(2);
    for (int c = 8; c < mapa.plano[0].length() - 1; c++) {
      if (mapa.baldosa(c, 2) != '.') continue;
      float x = mapa.centroX(c);
      for (int i = 0; i < 2; i++) malla.carcasa(x - 15 + i * 22, -0.34, z + 16, 14, 0.66, 2.3, 0.22, #A3895B);
    }
    float x = mapa.centroX(14) - 52;
    malla.carcasa(x, -79, z + 19, 3, 15, 25, 1.4, #6B573E);
  }

  PShape construirLampara() {
    MallaUtileria modelo = new MallaUtileria(true);
    float y = nivel.zona.esZonaExterior ? -63 : -98;
    int cristal = nivel.numero == 0 ? #CAA075 : nivel.numero == 1 ? #BFB598 : #ABBCC2;
    if (nivel.zona.esZonaExterior) {
      modelo.carcasa(0, -2, 0, 13, 4, 13, 2, #575D5D);
      modelo.tubo(new PVector(0, 0, -4), new PVector(0, y - 8, -4), 1.85, colorMetal);
      modelo.tubo(new PVector(0, y - 8, -4), new PVector(0, y - 8, 2), 1.85, colorMetal);
    } else {
      modelo.tubo(new PVector(0, -112, 0), new PVector(0, y - 8, 0), 2, colorMetal);
    }
    modelo.tubo(new PVector(0, y - 6, 0), new PVector(0, y + 6, 0), 3.45, cristal);
    for (int s = -1; s <= 1; s += 2) {
      modelo.tubo(new PVector(0, y + s * 7 - 1, 0), new PVector(0, y + s * 7 + 1, 0), 4.6, #55534E);
      modelo.tubo(new PVector(s * 3.6, y - 7, 1.2), new PVector(s * 3.6, y + 7, 1.2), 0.7, #5F5A52);
    }
    return modelo.cerrar();
  }

  void dibujarLamparas() {
    for (LamparaSector luz : nivel.diseno.lamparas) ponerLampara(luz.x, luz.fila, luz.z, luz.tono);
  }

  void ponerLampara(float x, int fila, float z, int tono) {
    int techo = mapa.alturaTecho(fila);
    if (techo > ALTO_MURO) {
      float largo = techo - ALTO_MURO;
      luzCaja(x, -ALTO_MURO - largo / 2, z, 2, largo, 2, colorMetal);
    }
    pushMatrix();
    translate(x, 0, z);
    shape(lampara);
    pushStyle();
    float y = nivel.zona.esZonaExterior ? -63 : -98;
    noStroke();
    fill(tono);
    emissive(tono);
    translate(0, y, 0);
    box(3.4, 9.5, 6.9);
    popStyle();
    popMatrix();
  }

  PShape construirPieza() {
    MallaUtileria modelo = new MallaUtileria(true);
    if (nivel.numero == 1) {
      PVector[] aro = new PVector[17];
      float[] radio = new float[aro.length];
      for (int i = 0; i < aro.length; i++) {
        float a = TWO_PI * i / (aro.length - 1);
        aro[i] = new PVector(-9 + cos(a) * 5.2, sin(a) * 5.2, 0);
        radio[i] = 1.45;
      }
      modelo.barrer(aro, radio, #CEAA72);
      modelo.carcasa(2.7, 0, 0, 14, 2.7, 2.8, 0.75, #C09A60);
      modelo.carcasa(5, 2.3, 0, 2.8, 4.6, 2.8, 0.65, #C09A60);
      modelo.carcasa(9, 1.7, 0, 2.9, 3.1, 2.8, 0.6, #CEAA72);
    } else {
      int tono = nivel.numero == 0 ? #AE7850 : #889A99;
      modelo.perfil(0, 0, -10, 3, 20, #A2A59B);
      for (int i = -4; i <= 4; i++) modelo.perfil(0, 0, i * 1.8, i % 2 == 0 ? 7.5 : 6.8, 1.3, tono);
    }
    return modelo.cerrar();
  }

  void dibujarPieza(float x, float z) {
    pushMatrix();
    translate(x, -43 + sin(reloj * 2.5) * 1.2, z);
    rotateY(reloj * 1.15);
    shape(pieza);
    popMatrix();
  }
}
