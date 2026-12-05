// ============================================================================
// MOTOR DE TEXTURAS, MALLAS 3D Y MOBILIARIO
// ============================================================================

final HashMap<String, PImage> cacheTexturas = new HashMap<String, PImage>();
PImage texturaRespaldo;

PImage cargarTextura(String nombre) {
  if (nombre == null || nombre.equals(TEXTURA_DEFAULT) || nombre.equals(SIN_TEXTURA)) {
    return obtenerTexturaBlanca();
  }
  PImage cached = cacheTexturas.get(nombre);
  if (cached != null) return cached;

  String[] candidatos = {
    nombre,
    nombre.endsWith(".png") ? nombre : nombre + ".png",
    "materiales/" + nombre,
    nombre.endsWith(".png") ? "materiales/" + nombre : "materiales/" + nombre + ".png"
  };

  for (String ruta : candidatos) {
    java.io.File f = new java.io.File(dataPath(ruta));
    if (f.isFile()) {
      PImage img = loadImage(ruta);
      if (img != null) {
        cacheTexturas.put(nombre, img);
        return img;
      }
    }
  }
  println("Aviso: no se encontró la textura \"" + nombre + "\" en data/. Se usará color blanco.");
  PImage fallback = obtenerTexturaBlanca();
  cacheTexturas.put(nombre, fallback);
  return fallback;
}

PImage obtenerTexturaBlanca() {
  if (texturaRespaldo != null) return texturaRespaldo;
  texturaRespaldo = createImage(16, 16, RGB);
  texturaRespaldo.loadPixels();
  java.util.Arrays.fill(texturaRespaldo.pixels, #FFFFFF);
  texturaRespaldo.updatePixels();
  return texturaRespaldo;
}

class Animacion {
  final PImage[] figuras = new PImage[6];
  final PImage muestras = cargarTextura("muestras.png");
  final PImage acero = muestras.width >= 480 && muestras.height >= 320 ? muestras.get(320, 160, 160, 160) : obtenerTexturaBlanca();
  final PImage patina = cargarTextura("materiales/patina.png");
  final PImage relojPresion = cargarTextura("materiales/manometro.png");
  final PImage[] sangre = { cargarTextura("materiales/derrame.png"), cargarTextura("materiales/arrastre.png") };
  final PImage portada = new java.io.File(dataPath("portada-rito.png")).isFile() ? loadImage("portada-rito.png") : null;

  Animacion() {
    this(new java.io.File(dataPath("revenants.png")).isFile() ? loadImage("revenants.png") : null);
  }

  Animacion(PImage atlas) {
    if (atlas != null) atlas.loadPixels();
    for (int tipo = 0; tipo < figuras.length; tipo++) {
      PImage original = atlas == null ? null : extraerFigura(atlas, tipo);
      figuras[tipo] = original == null ? siluetaRespaldo(tipo) : prepararFigura(original);
    }
  }

  PImage extraerFigura(PImage atlas, int tipo) {
    int anchoCelda = atlas.width / 3;
    int corte = round(atlas.height * 0.472);
    int izq = (tipo % 3) * anchoCelda, der = izq + anchoCelda;
    int arriba = tipo < 3 ? 0 : corte, abajo = tipo < 3 ? corte : atlas.height;
    int x0 = der, y0 = abajo, x1 = izq, y1 = arriba;
    for (int y = arriba; y < abajo; y++) {
      for (int x = izq; x < der; x++) {
        if ((atlas.pixels[y * atlas.width + x] >>> 24) < 122) continue;
        x0 = min(x0, x); y0 = min(y0, y);
        x1 = max(x1, x); y1 = max(y1, y);
      }
    }
    if (x1 <= x0 || y1 <= y0) return null;
    return atlas.get(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
  }

  PImage prepararFigura(PImage original) {
    PImage img = createImage(92, 112, ARGB);
    int alto = 106;
    int ancho = constrain(round(alto * original.width / float(original.height)), 1, img.width - 4);
    int comienzo = (img.width - ancho) / 2;
    original.loadPixels();
    img.loadPixels();
    for (int y = 0; y < alto; y++) {
      int sy = min(original.height - 1, int((y + 0.5) * original.height / alto));
      for (int x = 0; x < ancho; x++) {
        int sx = min(original.width - 1, int((x + 0.5) * original.width / ancho));
        img.pixels[(y + 4) * img.width + comienzo + x] = original.pixels[sy * original.width + sx];
      }
    }
    img.updatePixels();
    return img;
  }

  PImage siluetaRespaldo(int tipo) {
    PImage img = createImage(92, 112, ARGB);
    int[] ropa = {#675252, #7C4A3D, #534B5C, #825641, #685475, #683845};
    img.loadPixels();
    for (int y = 4; y < 110; y++) {
      for (int x = 15; x < 77; x++) {
        float u = abs(x - 46);
        if (y < 28 && u < 10) img.pixels[y * img.width + x] = #948277;
        else if (y >= 28 && y < 71 && u < 22) img.pixels[y * img.width + x] = ropa[tipo % ropa.length];
        else if (y >= 71 && u > 3 && u < 17) img.pixels[y * img.width + x] = #332E38;
      }
    }
    img.updatePixels();
    return img;
  }
}

class MallaUtileria {
  final PShape forma;
  final boolean conPatina;

  MallaUtileria() { this(false); }

  MallaUtileria(boolean conPatina) {
    this.conPatina = conPatina;
    forma = createShape();
    forma.beginShape(TRIANGLES);
    forma.noStroke();
    if (conPatina) {
      forma.textureMode(NORMAL);
      forma.texture(arte.patina);
    }
    forma.specular(#59564E);
    forma.shininess(22);
  }

  PShape cerrar() {
    forma.endShape();
    return forma;
  }

  void cara(PVector a, PVector b, PVector c, PVector d, int tono) {
    PVector n = PVector.sub(b, a).cross(PVector.sub(c, a)).normalize();
    if (n.magSq() == 0) return;
    pigmento(tono);
    vertice(a, n); vertice(b, n); vertice(c, n);
    vertice(a, n); vertice(c, n); vertice(d, n);
  }

  void pigmento(int tono) {
    if (conPatina) forma.tint(tono);
    else forma.fill(tono);
  }

  void vertice(PVector p, PVector n) {
    forma.normal(n.x, n.y, n.z);
    if (conPatina) {
      float u = abs(n.x) > .72 ? p.z : p.x;
      float v = abs(n.y) > .72 ? p.z : p.y;
      forma.vertex(p.x, p.y, p.z, espejo(u * .016 + v * .002), espejo(v * .019 + u * .003));
    } else {
      forma.vertex(p.x, p.y, p.z);
    }
  }

  float espejo(float valor) { return abs(valor - 2 * floor(valor / 2) - 1); }

  void perfil(float x, float y, float z, float radio, float fondo, int tono) {
    tubo(new PVector(x, y, z), new PVector(x, y, z + fondo), radio, tono);
  }

  void tubo(PVector a, PVector b, float radio, int tono) {
    barrer(new PVector[]{a, b}, new float[]{radio, radio}, tono);
  }

  void barrer(PVector[] puntos, float[] radios, int tono) {
    final int lados = 12;
    PVector[][] contorno = new PVector[puntos.length][lados];
    PVector[][] normales = new PVector[puntos.length][lados];
    for (int i = 0; i < puntos.length; i++) {
      PVector tangente = PVector.sub(puntos[min(i + 1, puntos.length - 1)], puntos[max(0, i - 1)]).normalize();
      PVector base = i == 0
        ? tangente.cross(abs(tangente.y) > 0.85 ? new PVector(1, 0, 0) : new PVector(0, 1, 0)).normalize()
        : PVector.sub(normales[i - 1][0], PVector.mult(tangente, tangente.dot(normales[i - 1][0]))).normalize();
      if (base.magSq() < 0.01) base = tangente.cross(new PVector(0, 0, 1)).normalize();
      PVector otra = tangente.cross(base).normalize();
      for (int j = 0; j < lados; j++) {
        float angulo = TWO_PI * j / lados;
        PVector n = PVector.add(PVector.mult(base, cos(angulo)), PVector.mult(otra, sin(angulo)));
        normales[i][j] = n;
        contorno[i][j] = PVector.add(puntos[i], PVector.mult(n, radios[i]));
      }
    }
    for (int i = 0; i < puntos.length - 1; i++) {
      for (int j = 0; j < lados; j++) {
        int sig = (j + 1) % lados;
        pigmento(lerpColor(tono, #171519, 0.04 * ((i + j) % 3)));
        vertice(contorno[i][j], normales[i][j]);
        vertice(contorno[i][sig], normales[i][sig]);
        vertice(contorno[i + 1][sig], normales[i + 1][sig]);
        vertice(contorno[i][j], normales[i][j]);
        vertice(contorno[i + 1][sig], normales[i + 1][sig]);
        vertice(contorno[i + 1][j], normales[i + 1][j]);
      }
    }
    tapar(puntos[0], contorno[0], PVector.sub(puntos[0], puntos[1]).normalize(), tono);
    int fin = puntos.length - 1;
    tapar(puntos[fin], contorno[fin], PVector.sub(puntos[fin], puntos[fin - 1]).normalize(), tono);
  }

  void tapar(PVector centro, PVector[] base, PVector normal, int tono) {
    pigmento(tono);
    for (int i = 0; i < base.length; i++) {
      vertice(centro, normal);
      vertice(base[i], normal);
      vertice(base[(i + 1) % base.length], normal);
    }
  }

  void carcasa(float x, float y, float z, float ancho, float alto, float fondo, float bisel, int tono) {
    float a = ancho / 2, p = fondo / 2, h = alto / 2;
    float[] xx = {-a + bisel, a - bisel, a, a, a - bisel, -a + bisel, -a, -a};
    float[] zz = {p, p, p - bisel, -p + bisel, -p, -p, -p + bisel, p - bisel};
    PVector[] bajo = new PVector[8], hombro = new PVector[8], tapa = new PVector[8];
    for (int i = 0; i < 8; i++) {
      bajo[i] = new PVector(x + xx[i], y + h, z + zz[i]);
      hombro[i] = new PVector(x + xx[i], y - h + bisel, z + zz[i]);
      tapa[i] = new PVector(x + xx[i] * (1 - bisel / ancho), y - h, z + zz[i] * (1 - bisel / fondo));
    }
    for (int i = 0; i < 8; i++) {
      int siguiente = (i + 1) % 8;
      cara(bajo[siguiente], bajo[i], hombro[i], hombro[siguiente], tono);
      cara(hombro[siguiente], hombro[i], tapa[i], tapa[siguiente], lerpColor(tono, #BCA389, 0.23));
    }
    tapar(new PVector(x, y - h, z), tapa, new PVector(0, -1, 0), tono);
    tapar(new PVector(x, y + h, z), bajo, new PVector(0, 1, 0), tono);
  }

  void expediente(float x, float y, float z, int tono) {
    for (int s = -1; s <= 1; s += 2) {
      PVector a = new PVector(x, y - 2, z - 8);
      PVector b = new PVector(x, y - 2, z + 8);
      PVector c = new PVector(x + s * 11, y, z + 8);
      PVector d = new PVector(x + s * 11, y, z - 8);
      cara(s > 0 ? a : b, s > 0 ? b : a, s > 0 ? c : d, s > 0 ? d : c, tono);
      for (int i = 0; i < 4; i++) {
        tubo(new PVector(x + s * 2, y - 1.75, z - 5 + i * 3),
          new PVector(x + s * 8, y - 0.66, z - 5 + i * 3), 0.16, #695946);
      }
    }
  }
}

class Mueble {
  final ArrayList<PiezaSolida> solidos = new ArrayList<PiezaSolida>();
  final MallaUtileria malla;
  PShape forma;
  float anchoSombra, fondoSombra;

  Mueble(boolean dibujar) {
    malla = dibujar ? new MallaUtileria(true) : null;
  }

  void terminar() {
    forma = malla == null ? null : malla.cerrar();
    for (PiezaSolida p : solidos) {
      anchoSombra = max(anchoSombra, abs(p.x) + p.mitadX);
      fondoSombra = max(fondoSombra, abs(p.z) + p.mitadZ);
    }
  }

  void pieza(float x, float y, float z, float ancho, float alto, float fondo, int tono) {
    volumen(x, y, z, ancho, alto, fondo);
    if (malla != null) {
      float bisel = min(1.6, min(ancho, min(alto, fondo)) * 0.23);
      malla.carcasa(x, y, z, ancho, alto, fondo, bisel, tono);
    }
  }

  void volumen(float x, float y, float z, float ancho, float alto, float fondo) {
    solidos.add(new PiezaSolida(x, y, z, ancho, alto, fondo));
  }

  float impacto(Rayo r, float limite) {
    float contacto = limite;
    for (PiezaSolida p : solidos) {
      contacto = min(contacto, r.distanciaCaja(p.x, p.y, p.z, p.mitadX, p.mitadY, p.mitadZ));
    }
    return contacto;
  }

  void cilindroHorizontal(float x, float y, float z, float radio, float largo, int tono) {
    for (int i = -1; i <= 1; i++) {
      float alto = radio * 2 / 3;
      solidos.add(new PiezaSolida(x, y + i * alto, z, largo, alto, i == 0 ? radio * 2 : radio * 1.52));
    }
    if (malla != null) malla.tubo(new PVector(x - largo / 2, y, z), new PVector(x + largo / 2, y, z), radio, tono);
  }
}

class MuebleColocado {
  final FichaMueble ficha;
  final Mueble mueble;
  final float x, y, z, giro, seno, coseno, escala;
  final boolean ocupaPaso;

  MuebleColocado(FichaMueble ficha, Mueble mueble, MapaNivel mapa) {
    this.ficha = ficha;
    this.mueble = mueble;
    escala = max(0.1, catalogoModelos.escalaGlobalMuebles * ESCALA_GLOBAL_MUEBLES * ficha.escala);
    x = mapa.centroX(ficha.columna) + ficha.lado;
    y = -ficha.altura;
    z = mapa.centroZ(ficha.fila) + ficha.frente;
    giro = radians(ficha.grados % 360);
    seno = sin(giro);
    coseno = cos(giro);
    ocupaPaso = !esObjetoPequeno(ficha.modelo) && ficha.altura < 65;
  }

  boolean esObjetoPequeno(String m) {
    return m.equals(EXPEDIENTE) || m.equals(TAZA) || m.equals(LAMPARA_MESA)
      || m.equals(LIBRO) || m.equals(JERINGA) || m.equals(BANDEJA) || m.startsWith("ARCHIVADOR_");
  }

  boolean cabe(int techo) {
    float borde = CELDA * .5 * max(1.0, escala) + .001;
    for (PiezaSolida p : mueble.solidos) {
      float centroX = ficha.lado + (coseno * p.x + seno * p.z) * escala;
      float centroZ = ficha.frente + (-seno * p.x + coseno * p.z) * escala;
      float ancho = (abs(coseno) * p.mitadX + abs(seno) * p.mitadZ) * escala;
      float fondo = (abs(seno) * p.mitadX + abs(coseno) * p.mitadZ) * escala;
      if (escala <= 1.01 && (abs(centroX) + ancho > borde || abs(centroZ) + fondo > borde)) return false;
      if (techo > 0 && ficha.altura + (-p.y + p.mitadY) * escala > techo + .001) return false;
    }
    return true;
  }

  boolean toca(float px, float pz, float radio) {
    if (!ocupaPaso) return false;
    float dx = px - x, dz = pz - z;
    float localX = (coseno * dx - seno * dz) / escala;
    float localZ = (seno * dx + coseno * dz) / escala;
    float rLocal = radio / escala;
    for (PiezaSolida p : mueble.solidos) {
      if (y + (p.y + p.mitadY) * escala >= -65 && p.toca(localX, localZ, rLocal)) return true;
    }
    return false;
  }

  float impacto(Rayo r, float limite) {
    float dx = r.x - x, dz = r.z - z;
    Rayo local = new Rayo((coseno * dx - seno * dz) / escala, (r.y - y) / escala, (seno * dx + coseno * dz) / escala,
      coseno * r.dx - seno * r.dz, r.dy, seno * r.dx + coseno * r.dz);
    return mueble.impacto(local, limite / escala) * escala;
  }
}

class PiezaSolida {
  final float x, y, z, mitadX, mitadY, mitadZ;

  PiezaSolida(float x, float y, float z, float ancho, float alto, float fondo) {
    this.x = x; this.y = y; this.z = z;
    mitadX = ancho / 2;
    mitadY = alto / 2;
    mitadZ = fondo / 2;
  }

  boolean toca(float px, float pz, float radio) {
    float dx = max(0, abs(px - x) - mitadX);
    float dz = max(0, abs(pz - z) - mitadZ);
    return dx * dx + dz * dz <= radio * radio;
  }
}

class Mobiliario {
  final ArrayList<MuebleColocado> posiciones = new ArrayList<MuebleColocado>();
  final CasillaMuebles[][] casillas;

  Mobiliario(MapaNivel mapa, boolean dibujar) {
    casillas = new CasillaMuebles[mapa.plano.length][mapa.plano[0].length()];
    HashMap<String, Mueble> modelos = new HashMap<String, Mueble>();

    for (FichaMueble ficha : mapa.nivel.diseno.muebles) {
      String key = ficha.modelo + "#" + ficha.colorPersonalizado;
      Mueble m = modelos.get(key);
      if (m == null) {
        m = catalogoModelos.crear(ficha.modelo, mapa.nivel.numero, ficha.colorPersonalizado, dibujar);
        modelos.put(key, m);
      }
      int c = ficha.columna, f = ficha.fila;
      MuebleColocado objeto = new MuebleColocado(ficha, m, mapa);
      if (!objeto.cabe(mapa.alturaTecho(f)) || !mapa.nivel.diseno.admitir(ficha, objeto.ocupaPaso)) {
        mapa.nivel.diseno.aviso("el modelo " + ficha.modelo + ": revisa su tamaño, altura, suelo o paso reservado", c, f);
        continue;
      }
      if (casillas[f][c] == null) casillas[f][c] = new CasillaMuebles();
      casillas[f][c].objetos.add(objeto);
      posiciones.add(objeto);
    }
  }

  CasillaMuebles en(int c, int f) {
    if (f < 0 || c < 0 || f >= casillas.length || c >= casillas[f].length) return null;
    return casillas[f][c];
  }

  void sombras(Iluminacion luces) {
    for (MuebleColocado sitio : posiciones) {
      if (!sitio.ocupaPaso || sq(sitio.x - jugador.movimiento.x) + sq(sitio.z - jugador.movimiento.z) > sq(480)) continue;
      Mueble m = sitio.mueble;
      luces.planoSuelo(sitio.x, sitio.z, m.anchoSombra * sitio.escala + 5, m.fondoSombra * sitio.escala + 5,
        sitio.giro, balance.sombra.valor * 1.2, #090908);
    }
  }

  void dibujar() {
    float frenteX = sin(jugador.movimiento.giro), frenteZ = -cos(jugador.movimiento.giro);
    for (MuebleColocado sitio : posiciones) {
      float dx = sitio.x - jugador.movimiento.x, dz = sitio.z - jugador.movimiento.z;
      if (dx * frenteX + dz * frenteZ < -140) continue;
      pushMatrix();
      translate(sitio.x, sitio.y, sitio.z);
      rotateY(sitio.giro);
      if (sitio.escala != 1.0) scale(sitio.escala);
      shape(sitio.mueble.forma);
      popMatrix();
    }
  }
}

class CasillaMuebles {
  final ArrayList<MuebleColocado> objetos = new ArrayList<MuebleColocado>();

  boolean toca(float x, float z, float radio) {
    for (MuebleColocado objeto : objetos) if (objeto.toca(x, z, radio)) return true;
    return false;
  }

  float impacto(Rayo rayo, float limite) {
    for (MuebleColocado objeto : objetos) limite = objeto.impacto(rayo, limite);
    return limite;
  }
}
