// ============================================================================
// MOTOR DE ZONAS: CreadorZona, EstiloCelda, DisenoSector y Colocaciones
// ============================================================================
// Provee las funciones fáciles (pared, suelo, cobertura, mesa, mesaYLibro,
// lampara, acechador, oleada...) que usan Zona1, Zona2 y Zona3.

enum Punto { INICIO, PUESTO, JEFE, PIEZA, MECANISMO_1, MECANISMO_2, SALIDA }

final int CARA_ARRIBA = 0, CARA_DERECHA = 1, CARA_ABAJO = 2, CARA_IZQUIERDA = 3;

class FichaInstalacion {
  final int columna, fila, giro;
  final boolean conTubo, conVisceras;
  final int colorTubo, colorValvula, colorVisceras;
  final float escala;

  FichaInstalacion(int columna, int fila, int giro, boolean conTubo, boolean conVisceras,
                   int colorTubo, int colorValvula, int colorVisceras, float escala) {
    this.columna = columna;
    this.fila = fila;
    this.giro = giro;
    this.conTubo = conTubo;
    this.conVisceras = conVisceras;
    this.colorTubo = colorTubo;
    this.colorValvula = colorValvula;
    this.colorVisceras = colorVisceras;
    this.escala = escala;
  }
}

final int SALUD = 0, MUNICION = 1, ESCUDO = 2, ACELERADOR = 3;
final int FUSIBLE = 4, GENERADOR = 5, CONSOLA = 6, SALIDA = 7, PIEZA = 8;
final char CASILLA_CON_MUEBLE = 'M';

class EstiloCelda {
  String texturaPared = null;
  int colorPared = blanco;
  float alturaPared = -1;

  String texturaPiso = null;
  int colorPiso = blanco;

  int colorCobertura = DEFAULT;
  boolean ocultarModeloCobertura = false;
}

class Colocacion {
  final int tipo, columna, fila;
  final int colorCuerpo;
  final float escala;
  final int vidaCustom;
  final float velocidadCustom;

  Colocacion(int tipo, int columna, int fila) {
    this(tipo, columna, fila, blanco, 1.0, -1, -1);
  }

  Colocacion(int tipo, int columna, int fila, int colorCuerpo, float escala, int vidaCustom, float velocidadCustom) {
    this.tipo = tipo;
    this.columna = columna;
    this.fila = fila;
    this.colorCuerpo = colorCuerpo;
    this.escala = escala;
    this.vidaCustom = vidaCustom;
    this.velocidadCustom = velocidadCustom;
  }
}

// Helpers globales cortos para componer oleadas fácilmente
Colocacion acechador(float x, float y) { return new Colocacion(ACECHADOR, round(x), round(y)); }
Colocacion acechador(float x, float y, int tono) { return new Colocacion(ACECHADOR, round(x), round(y), tono, 1.0, -1, -1); }
Colocacion acechador(float x, float y, int tono, float escala) { return new Colocacion(ACECHADOR, round(x), round(y), tono, escala, -1, -1); }

Colocacion corredor(float x, float y) { return new Colocacion(CORREDOR, round(x), round(y)); }
Colocacion corredor(float x, float y, int tono) { return new Colocacion(CORREDOR, round(x), round(y), tono, 1.0, -1, -1); }
Colocacion corredor(float x, float y, int tono, float escala) { return new Colocacion(CORREDOR, round(x), round(y), tono, escala, -1, -1); }

Colocacion vigia(float x, float y) { return new Colocacion(VIGIA, round(x), round(y)); }
Colocacion vigia(float x, float y, int tono) { return new Colocacion(VIGIA, round(x), round(y), tono, 1.0, -1, -1); }
Colocacion vigia(float x, float y, int tono, float escala) { return new Colocacion(VIGIA, round(x), round(y), tono, escala, -1, -1); }

class LamparaSector {
  final int fila, tono;
  final float x, z, intensidad;

  LamparaSector(int columna, int fila, float lado, float frente, int tono, float intensidad) {
    this.fila = fila;
    this.tono = tono;
    this.intensidad = intensidad;
    x = columna * CELDA + lado;
    z = -fila * CELDA + frente;
  }
}

class FichaMueble {
  final String modelo;
  final int columna, fila;
  final float lado, frente, altura, grados;
  final int colorPersonalizado;
  final float escala;

  FichaMueble(String modelo, int columna, int fila, float lado, float frente,
              float altura, float grados, int colorPersonalizado, float escala) {
    this.modelo = modelo;
    this.columna = columna;
    this.fila = fila;
    this.lado = lado;
    this.frente = frente;
    this.altura = altura;
    this.grados = grados;
    this.colorPersonalizado = colorPersonalizado;
    this.escala = escala;
  }
}

class PuntosSector {
  final java.util.EnumMap<Punto, Colocacion> sitios = new java.util.EnumMap<Punto, Colocacion>(Punto.class);

  PuntosSector(int sector, int tipoMecanismo) {
    sitios.put(Punto.INICIO, new Colocacion(-1, 7, 2));
    sitios.put(Punto.PUESTO, new Colocacion(-1, 7, 8));
    sitios.put(Punto.JEFE, new Colocacion(-1, 7, 16));
    sitios.put(Punto.PIEZA, new Colocacion(PIEZA, 22, 5));
    sitios.put(Punto.SALIDA, new Colocacion(SALIDA, 7, 20));
    sitios.put(Punto.MECANISMO_1, new Colocacion(tipoMecanismo, 3, 5));
  }

  Colocacion en(Punto nombre) {
    return sitios.get(nombre);
  }
}

// Clase base que heredan Zona1, Zona2 y Zona3.
class CreadorZona {
  DisenoSector diseno;
  int anchoMapa = 25, altoMapa = 22;
  char[][] rejilla;
  EstiloCelda[][] estilos;
  int mecanismosAsignados = 0;

  // Propiedades editables en configurar()
  String nombreZona       = "Sector";
  String misionZona       = "Completa el objetivo.";
  String nombrePieza      = "Componente";
  String nombreMecanismo  = "Activar mecanismo";
  int tipoMecanismo       = FUSIBLE;
  int mecanismosNecesarios = 1;

  int colorCielo          = #141317;
  int colorAcento         = #E0A978;
  int colorNeblina        = #975761;
  int colorLuzFria        = #39495C;
  int colorInstalacion    = #FA5F49;

  String texPiso          = "piso-taller.png";
  int tonoPiso            = blanco;
  String texPared         = "muro-arsenal.png";
  int tonoPared           = blanco;
  String texTecho         = "techo.png";
  int tonoTecho           = blanco;

  int alturaPared         = 164;
  int alturaTechoNormal   = 112;
  int alturaTechoArena    = 164;

  boolean esZonaExterior     = false;
  boolean tieneLluvia        = false;
  boolean tieneCiudadLejana  = false;
  boolean tieneAscensor      = false;
  boolean tieneGrua          = false;
  boolean tieneTaller        = false;
  boolean tieneAltar         = false;
  boolean tieneExtractor     = false;
  boolean tieneArcosCapilla  = false;
  boolean tieneAntenasAzotea = false;
  boolean tieneConductos     = true;
  boolean tieneInstalaciones = true;
  boolean tieneInfeccion     = true;
  boolean tieneRaicesYCharcos = true;
  boolean tieneFugaInstalacion = true;
  boolean tieneEstandartes   = true;
  String texturaEstandarte   = "estandarte-0.png";
  int[][] ubicacionesInstalaciones = {};
  final ArrayList<FichaInstalacion> instalacionesLista = new ArrayList<FichaInstalacion>();

  // Aspecto de los tubos de pared, manómetro y vísceras orgánicas de esta zona
  float escalaInstalacion      = 1.0;
  int   colorTuboInstalacion   = DEFAULT;
  int   colorBridaInstalacion  = DEFAULT;
  int   colorValvulaInstalacion = DEFAULT;
  int   colorManometro         = DEFAULT;
  int   colorFugaInstalacion   = #C4C1A8;

  float escalaVisceras         = 1.0;
  int   colorViscerasClaro     = #CCAD97;
  int   colorViscerasOscuro    = #61413C;
  int   colorTendones          = DEFAULT;

  int armaDesbloqueadaMision  = -1;
  int armaDesbloqueadaJefe    = -1;
  int armaDesbloqueadaOleada2 = -1;

  // Ajustes opcionales del jefe en esta zona (null / -1 = usa Enemigos.pde)
  String jefeNombre     = null;
  int    jefeVida       = -1;
  float  jefeVelocidad  = -1;
  float  jefeRadio      = -1;
  float  jefeAlto       = -1;
  int    jefeFigura     = -1;
  int    jefeColorCuerpo = DEFAULT;
  int    jefeColorNucleo = DEFAULT;
  int    jefeColorAviso  = DEFAULT;
  int    jefeColorCarga  = #FFE5AF;

  void configurar() {}
  void entorno() {}
  void iluminacion() {}
  void objetos() {}
  void enemigos() {}

  void construir(DisenoSector d) {
    this.diseno = d;
    configurar();
    definirTamano(anchoMapa, altoMapa);
    entorno();
    diseno.plano = generarPlano();
    diseno.estilos = estilos;
    diseno.puntos = new PuntosSector(diseno.numero, tipoMecanismo);
    diseno.reservada = new boolean[altoMapa][anchoMapa];
    iluminacion();
    objetos();
    enemigos();
  }

  void definirTamano(int ancho, int alto) {
    anchoMapa = max(10, ancho);
    altoMapa = max(10, alto);
    rejilla = new char[altoMapa][anchoMapa];
    estilos = new EstiloCelda[altoMapa][anchoMapa];
    for (int f = 0; f < altoMapa; f++) {
      for (int c = 0; c < anchoMapa; c++) rejilla[f][c] = '.';
    }
  }

  String[] generarPlano() {
    String[] out = new String[altoMapa];
    for (int f = 0; f < altoMapa; f++) out[f] = new String(rejilla[f]);
    return out;
  }

  EstiloCelda estilo(int c, int f) {
    if (f < 0 || f >= altoMapa || c < 0 || c >= anchoMapa) return null;
    if (estilos[f][c] == null) estilos[f][c] = new EstiloCelda();
    return estilos[f][c];
  }

  void texturaPiso(String tex, int tono)  { texPiso = tex; tonoPiso = tono; }
  void texturaPiso(int colorSolido)       { texPiso = SIN_TEXTURA; tonoPiso = colorSolido; }
  void texturaPared(String tex, int tono) { texPared = tex; tonoPared = tono; }
  void texturaPared(int colorSolido)      { texPared = SIN_TEXTURA; tonoPared = colorSolido; }
  void texturaTecho(String tex, int tono) { texTecho = tex; tonoTecho = tono; }
  void texturaTecho(int colorSolido)      { texTecho = SIN_TEXTURA; tonoTecho = colorSolido; }

  boolean dentroMapa(int c, int f) {
    return f >= 0 && f < altoMapa && c >= 0 && c < anchoMapa;
  }

  void ponerTile(int c, int f, char tipo) {
    if (!dentroMapa(c, f)) {
      println(nombreZona + " (" + c + ", " + f + "): coordenada fuera del mapa.");
      return;
    }
    rejilla[f][c] = tipo;
  }

  // ---- Paredes ----
  void pared(float x, float y) {
    ponerTile(round(x), round(y), '#');
  }

  void pared(float x, float y, int colorSolido) {
    int c = round(x), f = round(y);
    ponerTile(c, f, '#');
    EstiloCelda e = estilo(c, f);
    if (e != null) { e.texturaPared = SIN_TEXTURA; e.colorPared = colorSolido; }
  }

  void pared(float x, float y, String textura) {
    pared(x, y, textura, blanco);
  }

  void pared(float x, float y, String textura, int tono) {
    pared(x, y, textura, tono, -1);
  }

  void pared(float x, float y, String textura, int tono, float alto) {
    int c = round(x), f = round(y);
    ponerTile(c, f, '#');
    EstiloCelda e = estilo(c, f);
    if (e != null) {
      e.texturaPared = textura;
      e.colorPared = tono;
      e.alturaPared = alto;
    }
  }

  void paredesHorizontal(float y, float xDesde, float xHasta) {
    int f = round(y), a = min(round(xDesde), round(xHasta)), b = max(round(xDesde), round(xHasta));
    for (int c = a; c <= b; c++) pared(c, f);
  }
  void paredesHorizontal(float y, float xDesde, float xHasta, int colorSolido) {
    int f = round(y), a = min(round(xDesde), round(xHasta)), b = max(round(xDesde), round(xHasta));
    for (int c = a; c <= b; c++) pared(c, f, colorSolido);
  }
  void paredesHorizontal(float y, float xDesde, float xHasta, String textura, int tono) {
    int f = round(y), a = min(round(xDesde), round(xHasta)), b = max(round(xDesde), round(xHasta));
    for (int c = a; c <= b; c++) pared(c, f, textura, tono);
  }

  void paredesVertical(float x, float yDesde, float yHasta) {
    int c = round(x), a = min(round(yDesde), round(yHasta)), b = max(round(yDesde), round(yHasta));
    for (int f = a; f <= b; f++) pared(c, f);
  }
  void paredesVertical(float x, float yDesde, float yHasta, int colorSolido) {
    int c = round(x), a = min(round(yDesde), round(yHasta)), b = max(round(yDesde), round(yHasta));
    for (int f = a; f <= b; f++) pared(c, f, colorSolido);
  }
  void paredesVertical(float x, float yDesde, float yHasta, String textura, int tono) {
    int c = round(x), a = min(round(yDesde), round(yHasta)), b = max(round(yDesde), round(yHasta));
    for (int f = a; f <= b; f++) pared(c, f, textura, tono);
  }

  void bloqueParedes(float x1, float y1, float x2, float y2) {
    int c1 = min(round(x1), round(x2)), c2 = max(round(x1), round(x2));
    int f1 = min(round(y1), round(y2)), f2 = max(round(y1), round(y2));
    for (int f = f1; f <= f2; f++) for (int c = c1; c <= c2; c++) pared(c, f);
  }
  void bloqueParedes(float x1, float y1, float x2, float y2, int colorSolido) {
    int c1 = min(round(x1), round(x2)), c2 = max(round(x1), round(x2));
    int f1 = min(round(y1), round(y2)), f2 = max(round(y1), round(y2));
    for (int f = f1; f <= f2; f++) for (int c = c1; c <= c2; c++) pared(c, f, colorSolido);
  }

  // ---- Suelo y obstáculos ----
  void quitarPared(float x, float y) { suelo(x, y); }
  void suelo(float x, float y) { ponerTile(round(x), round(y), '.'); }
  void suelo(float x, float y, int colorSolido) {
    int c = round(x), f = round(y);
    ponerTile(c, f, '.');
    EstiloCelda e = estilo(c, f);
    if (e != null) { e.texturaPiso = SIN_TEXTURA; e.colorPiso = colorSolido; }
  }
  void suelo(float x, float y, String textura) { suelo(x, y, textura, blanco); }
  void suelo(float x, float y, String textura, int tono) {
    int c = round(x), f = round(y);
    ponerTile(c, f, '.');
    EstiloCelda e = estilo(c, f);
    if (e != null) { e.texturaPiso = textura; e.colorPiso = tono; }
  }

  void cobertura(float x, float y) { ponerTile(round(x), round(y), 'x'); }
  void cobertura(float x, float y, int tono) {
    int c = round(x), f = round(y);
    ponerTile(c, f, 'x');
    EstiloCelda e = estilo(c, f);
    if (e != null) e.colorCobertura = tono;
  }
  void coberturaOculta(float x, float y) {
    int c = round(x), f = round(y);
    ponerTile(c, f, 'x');
    EstiloCelda e = estilo(c, f);
    if (e != null) e.ocultarModeloCobertura = true;
  }
  void coberturaRompible(float x, float y) { ponerTile(round(x), round(y), 'd'); }
  void compuerta(float x, float y)         { ponerTile(round(x), round(y), '|'); }
  void barreraSalto(float x, float y)      { ponerTile(round(x), round(y), 'J'); }
  void rejaDeslizar(float x, float y)      { ponerTile(round(x), round(y), 'T'); }
  void camilla(float x, float y)           { ponerTile(round(x), round(y), 'm'); }
  void atajoTaller(float x, float y)       { ponerTile(round(x), round(y), 's'); }
  void rejillaAsedio(float x, float y)     { ponerTile(round(x), round(y), 'g'); }

  // ---- Estaciones de muro (tubos con válvula, manómetro y vísceras) ----
  void instalacion(float x, float y, int orientacion) {
    instalacion(x, y, orientacion, true, true, DEFAULT, DEFAULT, DEFAULT, 1.0);
  }
  void instalacion(float x, float y, int orientacion, boolean conTubo, boolean conVisceras) {
    instalacion(x, y, orientacion, conTubo, conVisceras, DEFAULT, DEFAULT, DEFAULT, 1.0);
  }
  void instalacion(float x, float y, int orientacion, boolean conTubo, boolean conVisceras,
                   int colorTubo, int colorValvula, int colorVisceras, float escala) {
    instalacionesLista.add(new FichaInstalacion(round(x), round(y), orientacion,
      conTubo, conVisceras, colorTubo, colorValvula, colorVisceras, max(0.1, escala)));
  }

  // ---- Iluminación ----
  void lampara(float x, float y, int tono) {
    lampara(x, y, 0, 0, tono, 1.0);
  }
  void lampara(float x, float y, float lado, float frente, int tono) {
    lampara(x, y, lado, frente, tono, 1.0);
  }
  void lampara(float x, float y, float lado, float frente, int tono, float intensidad) {
    int c = round(x), f = round(y);
    float lx = (x - c) * CELDA + lado;
    float fz = -(y - f) * CELDA + frente;
    diseno.lampara(c, f, lx, fz, tono, intensidad);
  }

  // ---- Puntos de misión ----
  void inicio(float x, float y)        { diseno.fijarPunto(Punto.INICIO, round(x), round(y)); }
  void puestoDefensa(float x, float y) { diseno.fijarPunto(Punto.PUESTO, round(x), round(y)); }
  void posicionJefe(float x, float y)  { diseno.fijarPunto(Punto.JEFE, round(x), round(y)); }
  void piezaMision(float x, float y)   { diseno.fijarPunto(Punto.PIEZA, round(x), round(y)); }
  void salida(float x, float y)        { diseno.fijarPunto(Punto.SALIDA, round(x), round(y)); }
  void mecanismo(float x, float y) {
    mecanismosAsignados++;
    Punto p = mecanismosAsignados <= 1 ? Punto.MECANISMO_1 : Punto.MECANISMO_2;
    diseno.fijarPunto(p, round(x), round(y), tipoMecanismo);
  }

  // ---- Suministros ----
  void salud(float x, float y)      { diseno.suministro(SALUD, round(x), round(y)); }
  void municion(float x, float y)   { diseno.suministro(MUNICION, round(x), round(y)); }
  void escudo(float x, float y)     { diseno.suministro(ESCUDO, round(x), round(y)); }
  void acelerador(float x, float y) { diseno.suministro(ACELERADOR, round(x), round(y)); }

  // ---- Enemigos de patrulla y oleadas ----
  void ponerAcechador(float x, float y) { diseno.enemigo(ACECHADOR, round(x), round(y)); }
  void ponerAcechador(float x, float y, int tono) { diseno.enemigo(acechador(x, y, tono)); }
  void ponerAcechador(float x, float y, int tono, float escala) { diseno.enemigo(acechador(x, y, tono, escala)); }

  void ponerCorredor(float x, float y) { diseno.enemigo(CORREDOR, round(x), round(y)); }
  void ponerCorredor(float x, float y, int tono) { diseno.enemigo(corredor(x, y, tono)); }
  void ponerCorredor(float x, float y, int tono, float escala) { diseno.enemigo(corredor(x, y, tono, escala)); }

  void ponerVigia(float x, float y) { diseno.enemigo(VIGIA, round(x), round(y)); }
  void ponerVigia(float x, float y, int tono) { diseno.enemigo(vigia(x, y, tono)); }
  void ponerVigia(float x, float y, int tono, float escala) { diseno.enemigo(vigia(x, y, tono, escala)); }

  void ponerEnemigo(int tipo, float x, float y, int vida, float velocidad, float escala, int tono) {
    diseno.enemigo(new Colocacion(tipo, round(x), round(y), tono, escala, vida, velocidad));
  }

  void oleada(Colocacion... grupo) { diseno.oleada(grupo); }

  // ---- Colocación de modelos 3D individuales ----
  void colocar(String modelo, float x, float y) {
    colocar(modelo, x, y, 0, 0, 0, 0, DEFAULT, 1.0);
  }
  void colocar(String modelo, float x, float y, int tono) {
    colocar(modelo, x, y, 0, 0, 0, 0, tono, 1.0);
  }
  void colocar(String modelo, float x, float y, int tono, float escala) {
    colocar(modelo, x, y, 0, 0, 0, 0, tono, escala);
  }
  void colocar(String modelo, float x, float y, int tono, float escala, float grados) {
    colocar(modelo, x, y, 0, 0, 0, grados, tono, escala);
  }
  void colocar(String modelo, float x, float y, float lado, float frente, float altura, float grados) {
    colocar(modelo, x, y, lado, frente, altura, grados, DEFAULT, 1.0);
  }
  void colocar(String modelo, float x, float y, float lado, float frente, float altura, float grados, int tono, float escala) {
    int col = round(x), fila = round(y);
    float lx = (x - col) * CELDA + lado;
    float fz = -(y - fila) * CELDA + frente;
    diseno.colocar(modelo, col, fila, lx, fz, altura, grados, tono, escala);
  }

  // Atajos directos para cada modelo del catálogo
  void mesa(float x, float y) { colocar(MESA, x, y); }
  void mesa(float x, float y, int tono) { colocar(MESA, x, y, tono); }
  void mesa(float x, float y, int tono, float escala) { colocar(MESA, x, y, tono, escala); }
  void mesa(float x, float y, int tono, float escala, float grados) { colocar(MESA, x, y, tono, escala, grados); }
  void mesa(float x, float y, float lado, float frente, float altura, float grados) { colocar(MESA, x, y, lado, frente, altura, grados); }

  void silla(float x, float y) { colocar(SILLA, x, y); }
  void silla(float x, float y, int tono) { colocar(SILLA, x, y, tono); }
  void silla(float x, float y, int tono, float escala) { colocar(SILLA, x, y, tono, escala); }
  void silla(float x, float y, int tono, float escala, float grados) { colocar(SILLA, x, y, tono, escala, grados); }
  void silla(float x, float y, float lado, float frente, float altura, float grados) { colocar(SILLA, x, y, lado, frente, altura, grados); }

  void taquilla(float x, float y) { colocar(TAQUILLA, x, y); }
  void taquilla(float x, float y, int tono) { colocar(TAQUILLA, x, y, tono); }
  void taquilla(float x, float y, int tono, float escala) { colocar(TAQUILLA, x, y, tono, escala); }
  void taquilla(float x, float y, int tono, float escala, float grados) { colocar(TAQUILLA, x, y, tono, escala, grados); }
  void taquilla(float x, float y, float lado, float frente, float altura, float grados) { colocar(TAQUILLA, x, y, lado, frente, altura, grados); }

  void taquillaClara(float x, float y) { colocar(TAQUILLA_CLARA, x, y); }
  void taquillaClara(float x, float y, int tono) { colocar(TAQUILLA_CLARA, x, y, tono); }
  void taquillaClara(float x, float y, float lado, float frente, float altura, float grados) { colocar(TAQUILLA_CLARA, x, y, lado, frente, altura, grados); }

  void estanteria(float x, float y) { colocar(ESTANTERIA, x, y); }
  void estanteria(float x, float y, int tono) { colocar(ESTANTERIA, x, y, tono); }
  void estanteria(float x, float y, int tono, float escala) { colocar(ESTANTERIA, x, y, tono, escala); }
  void estanteria(float x, float y, int tono, float escala, float grados) { colocar(ESTANTERIA, x, y, tono, escala, grados); }
  void estanteria(float x, float y, float lado, float frente, float altura, float grados) { colocar(ESTANTERIA, x, y, lado, frente, altura, grados); }

  void banco(float x, float y) { colocar(BANCO, x, y); }
  void banco(float x, float y, int tono) { colocar(BANCO, x, y, tono); }
  void banco(float x, float y, int tono, float escala) { colocar(BANCO, x, y, tono, escala); }
  void banco(float x, float y, int tono, float escala, float grados) { colocar(BANCO, x, y, tono, escala, grados); }

  void atril(float x, float y) { colocar(ATRIL, x, y); }
  void atril(float x, float y, int tono) { colocar(ATRIL, x, y, tono); }
  void atril(float x, float y, int tono, float escala) { colocar(ATRIL, x, y, tono, escala); }
  void atril(float x, float y, int tono, float escala, float grados) { colocar(ATRIL, x, y, tono, escala, grados); }

  void carro(float x, float y) { colocar(CARRO, x, y); }
  void carro(float x, float y, int tono) { colocar(CARRO, x, y, tono); }
  void carro(float x, float y, int tono, float escala) { colocar(CARRO, x, y, tono, escala); }
  void carro(float x, float y, int tono, float escala, float grados) { colocar(CARRO, x, y, tono, escala, grados); }

  void bobinaCable(float x, float y) { colocar(BOBINA_CABLE, x, y); }
  void bobinaCable(float x, float y, int tono) { colocar(BOBINA_CABLE, x, y, tono); }
  void bobinaCable(float x, float y, float lado, float frente, float altura, float grados) { colocar(BOBINA_CABLE, x, y, lado, frente, altura, grados); }

  void compresor(float x, float y) { colocar(COMPRESOR, x, y); }
  void compresor(float x, float y, int tono) { colocar(COMPRESOR, x, y, tono); }
  void compresor(float x, float y, int tono, float escala) { colocar(COMPRESOR, x, y, tono, escala); }
  void compresor(float x, float y, int tono, float escala, float grados) { colocar(COMPRESOR, x, y, tono, escala, grados); }

  void barandal(float x, float y) { colocar(BARANDAL, x, y); }
  void barandal(float x, float y, int tono) { colocar(BARANDAL, x, y, tono); }
  void barandal(float x, float y, int tono, float escala) { colocar(BARANDAL, x, y, tono, escala); }
  void barandal(float x, float y, int tono, float escala, float grados) { colocar(BARANDAL, x, y, tono, escala, grados); }
  void barandal(float x, float y, float lado, float frente, float altura, float grados) { colocar(BARANDAL, x, y, lado, frente, altura, grados); }

  void tabique(float x, float y) { colocar(TABIQUE, x, y); }
  void tabique(float x, float y, int tono) { colocar(TABIQUE, x, y, tono); }
  void tabique(float x, float y, int tono, float escala) { colocar(TABIQUE, x, y, tono, escala); }
  void tabique(float x, float y, int tono, float escala, float grados) { colocar(TABIQUE, x, y, tono, escala, grados); }
  void tabique(float x, float y, float lado, float frente, float altura, float grados) { colocar(TABIQUE, x, y, lado, frente, altura, grados); }

  void expediente(float x, float y) { colocar(EXPEDIENTE, x, y); }
  void expediente(float x, float y, int tono) { colocar(EXPEDIENTE, x, y, tono); }
  void expediente(float x, float y, float lado, float frente, float altura, float grados) { colocar(EXPEDIENTE, x, y, lado, frente, altura, grados); }

  void taza(float x, float y) { colocar(TAZA, x, y); }
  void taza(float x, float y, int tono) { colocar(TAZA, x, y, tono); }
  void taza(float x, float y, float lado, float frente, float altura, float grados) { colocar(TAZA, x, y, lado, frente, altura, grados); }

  void lamparaMesa(float x, float y) { colocar(LAMPARA_MESA, x, y); }
  void lamparaMesa(float x, float y, int tono) { colocar(LAMPARA_MESA, x, y, tono); }
  void lamparaMesa(float x, float y, float lado, float frente, float altura, float grados) { colocar(LAMPARA_MESA, x, y, lado, frente, altura, grados); }

  void caja(float x, float y) { colocar(CAJA, x, y); }
  void caja(float x, float y, int tono) { colocar(CAJA, x, y, tono); }
  void caja(float x, float y, float lado, float frente, float altura, float grados) { colocar(CAJA, x, y, lado, frente, altura, grados); }

  void cajaMadera(float x, float y) { colocar(CAJA_MADERA, x, y); }
  void cajaMadera(float x, float y, int tono) { colocar(CAJA_MADERA, x, y, tono); }
  void cajaMadera(float x, float y, float lado, float frente, float altura, float grados) { colocar(CAJA_MADERA, x, y, lado, frente, altura, grados); }

  void cajaLaton(float x, float y) { colocar(CAJA_LATON, x, y); }
  void cajaLaton(float x, float y, int tono) { colocar(CAJA_LATON, x, y, tono); }
  void cajaLaton(float x, float y, float lado, float frente, float altura, float grados) { colocar(CAJA_LATON, x, y, lado, frente, altura, grados); }

  void cajaAlta(float x, float y) { colocar(CAJA_ALTA, x, y); }
  void cajaAlta(float x, float y, int tono) { colocar(CAJA_ALTA, x, y, tono); }
  void cajaAlta(float x, float y, float lado, float frente, float altura, float grados) { colocar(CAJA_ALTA, x, y, lado, frente, altura, grados); }

  void libro(float x, float y) { colocar(LIBRO, x, y); }
  void libro(float x, float y, int tono) { colocar(LIBRO, x, y, tono); }
  void libro(float x, float y, int tono, float escala) { colocar(LIBRO, x, y, tono, escala); }
  void libro(float x, float y, int tono, float escala, float grados) { colocar(LIBRO, x, y, tono, escala, grados); }
  void libro(float x, float y, float lado, float frente, float altura, float grados) { colocar(LIBRO, x, y, lado, frente, altura, grados); }

  void jeringa(float x, float y) { colocar(JERINGA, x, y); }
  void jeringa(float x, float y, int tono) { colocar(JERINGA, x, y, tono); }
  void jeringa(float x, float y, float lado, float frente, float altura, float grados) { colocar(JERINGA, x, y, lado, frente, altura, grados); }

  void bandeja(float x, float y) { colocar(BANDEJA, x, y); }
  void bandeja(float x, float y, int tono) { colocar(BANDEJA, x, y, tono); }
  void bandeja(float x, float y, float lado, float frente, float altura, float grados) { colocar(BANDEJA, x, y, lado, frente, altura, grados); }

  void archivador(int variante, float x, float y, float lado, float frente, float altura, float grados) {
    colocar("ARCHIVADOR_" + constrain(variante, 1, 6), x, y, lado, frente, altura, grados);
  }

  // ---- Modelos compuestos ya armados ("mesaYLibro", "escritorioCompleto", etc.) ----
  void subPieza(String modelo, float x, float y, float lx, float lf, float lh, float grados, int tono, float escala) {
    float rad = radians(grados);
    float rx = (lx * cos(rad) + lf * sin(rad)) * escala;
    float rf = (-lx * sin(rad) + lf * cos(rad)) * escala;
    colocar(modelo, x, y, rx, rf, lh * escala, grados, tono, escala);
  }

  void mesaYLibro(float x, float y) {
    mesaYLibro(x, y, DEFAULT, DEFAULT, 1.0, 0);
  }
  void mesaYLibro(float x, float y, int colorMesa, int colorLibro) {
    mesaYLibro(x, y, colorMesa, colorLibro, 1.0, 0);
  }
  void mesaYLibro(float x, float y, int colorMesa, int colorLibro, float escala, float grados) {
    subPieza(MESA,  x, y, 0,  0, 0,  grados, colorMesa,  escala);
    subPieza(LIBRO, x, y, 8, -2, 35, grados, colorLibro, escala);
  }

  void mesaConTaza(float x, float y) { mesaConTaza(x, y, DEFAULT, DEFAULT); }
  void mesaConTaza(float x, float y, int colorMesa, int colorTaza) {
    subPieza(MESA, x, y,  0,  0, 0,  0, colorMesa, 1.0);
    subPieza(TAZA, x, y, 18, -4, 35, 0, colorTaza, 1.0);
  }

  void mesaConLampara(float x, float y) { mesaConLampara(x, y, DEFAULT, DEFAULT); }
  void mesaConLampara(float x, float y, int colorMesa, int colorLampara) {
    subPieza(MESA,         x, y,   0,  0, 0,  0, colorMesa,    1.0);
    subPieza(LAMPARA_MESA, x, y, -20, -4, 35, 0, colorLampara, 1.0);
  }

  void mesaConJeringa(float x, float y) { mesaConJeringa(x, y, DEFAULT, DEFAULT); }
  void mesaConJeringa(float x, float y, int colorMesa, int colorJeringa) {
    subPieza(MESA,    x, y,  0, 0, 0,    0, colorMesa,    1.0);
    subPieza(BANDEJA, x, y, 12, 4, 35,   0, DEFAULT,      1.0);
    subPieza(JERINGA, x, y, 10, 3, 38.5, 0, colorJeringa, 1.0);
  }

  void escritorioSimple(float x, float y) {
    escritorioSimple(x, y, DEFAULT, 1.0, 0);
  }
  void escritorioSimple(float x, float y, int colorMesa, float escala) {
    escritorioSimple(x, y, colorMesa, escala, 0);
  }
  void escritorioSimple(float x, float y, int colorMesa, float escala, float grados) {
    subPieza(MESA,         x, y,   0,  0, 0,  grados, colorMesa, escala);
    subPieza(EXPEDIENTE,   x, y,   2,  0, 35, grados, DEFAULT,   escala);
    subPieza(LAMPARA_MESA, x, y, -22, -4, 35, grados, DEFAULT,   escala);
    subPieza(TAZA,         x, y,  22,  5, 35, grados, DEFAULT,   escala);
  }

  void escritorioCompleto(float x, float y) {
    escritorioCompleto(x, y, DEFAULT, DEFAULT, 1.0, 0);
  }
  void escritorioCompleto(float x, float y, int colorMesa, int colorSilla) {
    escritorioCompleto(x, y, colorMesa, colorSilla, 1.0, 0);
  }
  void escritorioCompleto(float x, float y, int colorMesa, int colorSilla, float escala, float grados) {
    subPieza(MESA,         x, y,   0, -11,  0, grados, colorMesa,  escala);
    subPieza(SILLA,        x, y,   8,  21,  0, grados, colorSilla, escala);
    subPieza(TAZA,         x, y,  22, -16, 35, grados, DEFAULT,    escala);
    subPieza(EXPEDIENTE,   x, y,   8, -10, 35, grados, DEFAULT,    escala);
    subPieza(LAMPARA_MESA, x, y, -21, -18, 35, grados, DEFAULT,    escala);
  }

  void estanteriaLlena(float x, float y) {
    estanteriaLlena(x, y, DEFAULT, 1.0, 0);
  }
  void estanteriaLlena(float x, float y, int colorEstante) {
    estanteriaLlena(x, y, colorEstante, 1.0, 0);
  }
  void estanteriaLlena(float x, float y, int colorEstante, float escala, float grados) {
    subPieza(ESTANTERIA,   x, y,   0, 0, 0,     grados, colorEstante, escala);
    subPieza(CAJA,         x, y, -22, 0, 8.5,   grados, DEFAULT,      escala);
    subPieza(CAJA_MADERA,  x, y,  -1, 0, 8.5,   grados, DEFAULT,      escala);
    subPieza(CAJA,         x, y,  20, 0, 8.5,   grados, DEFAULT,      escala);
    subPieza(ARCHIVADOR_1, x, y, -26, 0, 34.25, grados, DEFAULT,      escala);
    subPieza(ARCHIVADOR_2, x, y, -21, 0, 34.25, grados, DEFAULT,      escala);
    subPieza(ARCHIVADOR_3, x, y, -16, 0, 34.25, grados, DEFAULT,      escala);
    subPieza(ARCHIVADOR_4, x, y, -11, 0, 34.25, grados, DEFAULT,      escala);
    subPieza(ARCHIVADOR_5, x, y,  -6, 0, 34.25, grados, DEFAULT,      escala);
    subPieza(ARCHIVADOR_6, x, y,  -1, 0, 34.25, grados, DEFAULT,      escala);
    subPieza(CAJA_LATON,   x, y,  19, 2, 34.5,  grados, DEFAULT,      escala);
    subPieza(CAJA_ALTA,    x, y, -18, 1, 59.5,  grados, DEFAULT,      escala);
  }

  void taquillasTriples(float x, float y) {
    taquillasTriples(x, y, DEFAULT, 1.0, 0);
  }
  void taquillasTriples(float x, float y, int tono) {
    taquillasTriples(x, y, tono, 1.0, 0);
  }
  void taquillasTriples(float x, float y, int tono, float escala, float grados) {
    subPieza(TAQUILLA,       x, y, -22, -7, 0, grados, tono, escala);
    subPieza(TAQUILLA_CLARA, x, y,   0, -7, 0, grados, tono, escala);
    subPieza(TAQUILLA,       x, y,  22, -7, 0, grados, tono, escala);
  }

  void carroConBobina(float x, float y) {
    carroConBobina(x, y, DEFAULT, DEFAULT);
  }
  void carroConBobina(float x, float y, int colorCarro, int colorBobina) {
    subPieza(CARRO,        x, y, 0, 0, 0, 0, colorCarro,  1.0);
    subPieza(BOBINA_CABLE, x, y, 0, 0, 6, 0, colorBobina, 1.0);
  }

  void atrilConExpediente(float x, float y) {
    atrilConExpediente(x, y, DEFAULT, DEFAULT);
  }
  void atrilConExpediente(float x, float y, int colorAtril, int colorExp) {
    subPieza(ATRIL,      x, y, 0, 0, 0,  0, colorAtril, 1.0);
    subPieza(EXPEDIENTE, x, y, 0, 0, 49, 0, colorExp,   1.0);
  }
}

class DisenoSector {
  final int numero;
  final CreadorZona zona;
  String[] plano;
  EstiloCelda[][] estilos;
  PuntosSector puntos;
  final ArrayList<Colocacion> objetos = new ArrayList<Colocacion>();
  final ArrayList<Colocacion> patrulla = new ArrayList<Colocacion>();
  final ArrayList<Colocacion[]> oleadas = new ArrayList<Colocacion[]>();
  final ArrayList<FichaMueble> muebles = new ArrayList<FichaMueble>();
  final ArrayList<LamparaSector> lamparas = new ArrayList<LamparaSector>();
  boolean[][] reservada;
  boolean[][] entrada, arena;

  DisenoSector(int numero) {
    this.numero = numero;
    if (numero == 0)      zona = new Zona1();
    else if (numero == 1) zona = new Zona2();
    else                  zona = new Zona3();

    zona.construir(this);

    Colocacion ini = puntos.en(Punto.INICIO);
    Colocacion pue = puntos.en(Punto.PUESTO);
    entrada = alcanzables(ini.columna, ini.fila);
    arena = alcanzables(pue.columna, pue.fila);

    if (numero == 0) {
      reservar(5, 5);
      reservar(6, 6);
    }

    for (Colocacion punto : puntos.sitios.values()) {
      reservar(punto.columna, punto.fila);
      if (punto.tipo >= FUSIBLE) objetos.add(punto);
    }
  }

  void fijarPunto(Punto nombre, int columna, int fila) {
    Colocacion base = puntos.sitios.get(nombre);
    int tipo = base == null ? -1 : base.tipo;
    fijarPunto(nombre, columna, fila, tipo);
  }

  void fijarPunto(Punto nombre, int columna, int fila, int tipo) {
    if (!dentro(columna, fila)) {
      aviso("el punto " + nombre + ": coordenada fuera del mapa", columna, fila);
      return;
    }
    puntos.sitios.put(nombre, new Colocacion(tipo, columna, fila));
    reservar(columna, fila);
  }

  void reservar(int columna, int fila) {
    if (dentro(columna, fila)) reservada[fila][columna] = true;
  }

  boolean dentro(int c, int f) {
    return f >= 0 && f < plano.length && c >= 0 && c < plano[f].length();
  }

  boolean suelo(int columna, int fila) {
    return fila > 0 && fila < plano.length - 1 && columna > 0 && columna < plano[fila].length() - 1
      && plano[fila].charAt(columna) == '.';
  }

  void aviso(String elemento, int columna, int fila) {
    println(zona.nombreZona + " (" + columna + ", " + fila + "). Se omitió " + elemento + ".");
  }

  void suministro(int tipo, int columna, int fila) {
    if (!suelo(columna, fila) || reservada[fila][columna] || tipo < SALUD || tipo > ACELERADOR) {
      aviso("el suministro: revisa el tipo, el suelo y la ocupación", columna, fila);
      return;
    }
    objetos.add(new Colocacion(tipo, columna, fila));
    reservar(columna, fila);
  }

  void enemigo(int tipo, int columna, int fila) {
    enemigo(new Colocacion(tipo, columna, fila));
  }

  void enemigo(Colocacion ficha) {
    if (!suelo(ficha.columna, ficha.fila) || reservada[ficha.fila][ficha.columna]
        || ficha.tipo < 0 || ficha.tipo >= configEnemigos.tipos.size()) {
      aviso("el enemigo: revisa el tipo, el suelo y la ocupación", ficha.columna, ficha.fila);
      return;
    }
    patrulla.add(ficha);
    reservar(ficha.columna, ficha.fila);
  }

  void oleada(Colocacion... grupo) {
    ArrayList<Colocacion> validos = new ArrayList<Colocacion>();
    Colocacion pue = puntos.en(Punto.PUESTO);
    boolean[][] zonaPuesto = alcanzables(pue.columna, pue.fila);
    for (Colocacion e : grupo) {
      if (!suelo(e.columna, e.fila) || !zonaPuesto[e.fila][e.columna]
          || e.tipo < 0 || e.tipo >= configEnemigos.tipos.size()) {
        aviso("el refuerzo: necesita una casilla libre en la arena", e.columna, e.fila);
        continue;
      }
      validos.add(e);
      reservar(e.columna, e.fila);
    }
    if (!validos.isEmpty()) oleadas.add(validos.toArray(new Colocacion[0]));
  }

  void lampara(int columna, int fila, float lado, float frente, int tono, float intensidad) {
    if (fila <= 0 || fila >= plano.length - 1 || columna <= 0 || columna >= plano[fila].length() - 1
        || plano[fila].charAt(columna) == '#' || !Float.isFinite(lado) || !Float.isFinite(frente)) {
      aviso("la lámpara: revisa su posición", columna, fila);
      return;
    }
    lamparas.add(new LamparaSector(columna, fila, lado, frente, tono, intensidad));
  }

  void colocar(String modelo, int columna, int fila, float lado, float frente,
               float altura, float grados, int colorCustom, float escala) {
    if (modelo == null || !dentro(columna, fila) || !Float.isFinite(lado) || !Float.isFinite(frente)
        || !Float.isFinite(altura) || !Float.isFinite(grados) || altura < 0 || escala <= 0) {
      aviso("el objeto 3D: revisa el modelo, la casilla y las medidas", columna, fila);
      return;
    }
    muebles.add(new FichaMueble(modelo, columna, fila, lado, frente, altura, grados, colorCustom, escala));
  }

  boolean admitir(FichaMueble ficha, boolean ocupaPaso) {
    int c = ficha.columna, f = ficha.fila;
    char baldosa = plano[f].charAt(c);
    if (!ocupaPaso && (baldosa == 'x' || baldosa == 'm' || baldosa == '.' || baldosa == CASILLA_CON_MUEBLE)) return true;
    if (reservada[f][c]) return false;
    if (baldosa == CASILLA_CON_MUEBLE) return true;
    if (baldosa != '.') return false;

    String anterior = plano[f];
    char[] fila = anterior.toCharArray();
    fila[c] = CASILLA_CON_MUEBLE;
    plano[f] = new String(fila);
    if (rutasAbiertas()) return true;
    plano[f] = anterior;
    return false;
  }

  boolean rutasAbiertas() {
    Colocacion inicio = puntos.en(Punto.INICIO);
    Colocacion puesto = puntos.en(Punto.PUESTO);
    boolean[][] desdeEntrada = alcanzables(inicio.columna, inicio.fila);
    boolean[][] desdePuesto = alcanzables(puesto.columna, puesto.fila);

    // Verifica que ambos lados de la compuerta '|' queden conectados.
    for (int f = 1; f < plano.length - 1; f++) {
      for (int c = 1; c < plano[f].length() - 1; c++) {
        if (plano[f].charAt(c) == '|') {
          if (!desdeEntrada[f - 1][c] || !desdePuesto[f + 1][c]) return false;
        }
      }
    }

    for (int f = 0; f < plano.length; f++) {
      for (int c = 0; c < plano[f].length(); c++) {
        if (!reservada[f][c]) continue;
        if (entrada[f][c] && !desdeEntrada[f][c]) return false;
        if (arena[f][c] && !desdePuesto[f][c]) return false;
      }
    }
    return true;
  }

  boolean[][] alcanzables(int columna, int fila) {
    int ancho = plano[0].length();
    boolean[][] visto = new boolean[plano.length][ancho];
    if (!dentro(columna, fila)) return visto;
    java.util.ArrayDeque<Integer> cola = new java.util.ArrayDeque<Integer>();
    cola.add(fila * ancho + columna);
    visto[fila][columna] = true;
    int[] dx = {1, -1, 0, 0}, df = {0, 0, 1, -1};
    while (!cola.isEmpty()) {
      int sitio = cola.remove();
      for (int lado = 0; lado < 4; lado++) {
        int c = sitio % ancho + dx[lado], f = sitio / ancho + df[lado];
        if (f < 0 || f >= plano.length || c < 0 || c >= plano[f].length() || visto[f][c]) continue;
        if (".JT".indexOf(plano[f].charAt(c)) < 0) continue;
        visto[f][c] = true;
        cola.add(f * ancho + c);
      }
    }
    return visto;
  }
}
