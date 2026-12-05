// ============================================================================
// CATÁLOGO DE MODELOS 3D (Muebles, Objetos Pequeños y Personalización)
// ============================================================================
// Puedes cambiar los colores por defecto, las medidas o crear modelos nuevos.
// En Zona1, Zona2 y Zona3 también puedes cambiar el color y tamaño de cada copia:
//   mesa(7, 3, verde)            mesa(7, 3, verde, 1.3)
//   mesaYLibro(7, 3)             mesaYLibro(7, 3, cafe, rojo)

// Nombres de los modelos disponibles
final String MESA           = "MESA";
final String SILLA          = "SILLA";
final String TAQUILLA       = "TAQUILLA";
final String TAQUILLA_CLARA = "TAQUILLA_CLARA";
final String ESTANTERIA     = "ESTANTERIA";
final String BANCO          = "BANCO";
final String ATRIL          = "ATRIL";
final String CARRO          = "CARRO";
final String BOBINA_CABLE   = "BOBINA_CABLE";
final String COMPRESOR      = "COMPRESOR";
final String BARANDAL       = "BARANDAL";
final String TABIQUE        = "TABIQUE";
final String EXPEDIENTE     = "EXPEDIENTE";
final String TAZA           = "TAZA";
final String LAMPARA_MESA   = "LAMPARA_MESA";
final String CAJA           = "CAJA";
final String CAJA_MADERA    = "CAJA_MADERA";
final String CAJA_LATON     = "CAJA_LATON";
final String CAJA_ALTA      = "CAJA_ALTA";
final String BANDEJA        = "BANDEJA";
final String LIBRO          = "LIBRO";
final String JERINGA        = "JERINGA";
final String ARCHIVADOR_1   = "ARCHIVADOR_1";
final String ARCHIVADOR_2   = "ARCHIVADOR_2";
final String ARCHIVADOR_3   = "ARCHIVADOR_3";
final String ARCHIVADOR_4   = "ARCHIVADOR_4";
final String ARCHIVADOR_5   = "ARCHIVADOR_5";
final String ARCHIVADOR_6   = "ARCHIVADOR_6";

final CatalogoModelos catalogoModelos = new CatalogoModelos();

class CatalogoModelos {
  // Colores base globales (DEFAULT = color original del sector)
  int colorMesaDefault       = DEFAULT;
  int colorPatasDefault      = #414644;
  int colorCajonMesa         = #71877F;
  int colorSillaDefault      = #835E45;
  int colorTaquillaBase      = #71877F;
  int colorTaquillaPuerta    = #677C75;
  int colorTaquillaClara     = #78877B;
  int colorEstanteria        = #777D76;
  int colorBanco             = #98714E;
  int colorAtril             = #835E45;
  int colorCarro             = #777D76;
  int colorBobina            = #4B433D;
  int colorCompresor         = #71877F;
  int colorBarandal          = #777D76;
  int colorPasamanos         = #AD895D;
  int colorTabiqueDefault    = DEFAULT;
  int colorLibro             = #573B31;
  int colorPaginasLibro      = #B5A78B;
  int colorTaza              = #A9A89A;
  int colorExpediente        = #B0A181;
  int colorCaja              = #77705D;
  int colorCajaMadera        = #835E45;
  int colorCajaLaton         = #AD895D;
  int colorCajaAlta          = #8A785F;
  int colorBandeja           = #8C8580;

  float escalaGlobalMuebles  = 1.0;

  // El origen (0, 0, 0) es el centro de la baldosa sobre el suelo.
  // Y negativa va hacia arriba. m.pieza(x, y, z, ancho, alto, fondo, color).
  Mueble crear(String nombre, int sector, int colorCustom, boolean conGraficos) {
    Mueble m = new Mueble(conGraficos);

    if (nombre.equals(MESA))           mesa(m, sector, colorCustom);
    else if (nombre.equals(SILLA))     silla(m, colorCustom);
    else if (nombre.equals(TAQUILLA))  taquilla(m, false, colorCustom);
    else if (nombre.equals(TAQUILLA_CLARA)) taquilla(m, true, colorCustom);
    else if (nombre.equals(ESTANTERIA)) estanteria(m, colorCustom);
    else if (nombre.equals(BANCO))     banco(m, colorCustom);
    else if (nombre.equals(ATRIL))     atril(m, colorCustom);
    else if (nombre.equals(CARRO))     carro(m, colorCustom);
    else if (nombre.equals(BOBINA_CABLE)) bobina(m, colorCustom);
    else if (nombre.equals(COMPRESOR)) compresor(m, colorCustom);
    else if (nombre.equals(BARANDAL))  barandal(m, colorCustom);
    else if (nombre.equals(TABIQUE))   tabique(m, sector, colorCustom);
    else                               construirObjetoPequeno(nombre, m, colorCustom);

    m.terminar();
    return m;
  }

  int elegir(int custom, int base) {
    if (custom != DEFAULT) return custom;
    if (TINTE_GLOBAL_MUEBLES != DEFAULT) return TINTE_GLOBAL_MUEBLES;
    return base;
  }

  void mesa(Mueble m, int sector, int custom) {
    int base = colorMesaDefault != DEFAULT ? colorMesaDefault : (sector == 1 ? madera : hierro);
    int tapa = elegir(custom, base);
    int cajon = custom != DEFAULT ? lerpColor(custom, negro, 0.35) : colorCajonMesa;
    m.pieza(0, -33, 0, 66, 4, 32, tapa);
    for (int lado : new int[]{-1, 1}) {
      for (int pie : new int[]{-1, 1}) m.pieza(lado * 28, -15.5, pie * 12, 3, 31, 3, colorPatasDefault);
    }
    m.pieza(-21, -24, 0, 18, 14, 26, cajon);
    m.pieza(-21, -24, 14, 8, 1.6, 2, laton);
  }

  void silla(Mueble m, int custom) {
    int asiento = elegir(custom, colorSillaDefault);
    m.pieza(0, -18, 0, 22, 3, 20, asiento);
    m.pieza(0, -31, 9, 22, 15, 2.8, asiento);
    for (int lado : new int[]{-1, 1}) {
      m.pieza(lado * 9, -19, 9, 2.5, 38, 2.5, hierro);
      m.pieza(lado * 9, -8, -8, 2.5, 16, 2.5, hierro);
    }
  }

  void taquilla(Mueble m, boolean clara, int custom) {
    int cuerpo = custom != DEFAULT ? lerpColor(custom, negro, 0.20) : colorTaquillaBase;
    int puerta = elegir(custom, clara ? colorTaquillaClara : colorTaquillaPuerta);
    m.pieza(0, -39, 0, 21.5, 78, 28, cuerpo);
    m.pieza(0, -40, 14.8, 19, 71, 1.8, puerta);
    if (m.malla == null) return;
    for (int j = 0; j < 4; j++) m.malla.carcasa(0, -64 + j * 2.8, 15.9, 12, .95, .65, .2, colorPatasDefault);
    m.malla.carcasa(0, -49, 16, 7, 4, .8, .25, #C2B596);
    m.malla.perfil(5, -35, 15.8, 1.2, 2, laton);
  }

  void estanteria(Mueble m, int custom) {
    int metal = elegir(custom, colorEstanteria);
    for (int s : new int[]{-1, 1}) {
      for (int t : new int[]{-1, 1}) m.pieza(s * 31, -38, t * 11, 3, 76, 3, metal);
    }
    for (int y : new int[]{-7, -33, -58, -75}) m.pieza(0, y, 0, 66, 2.5, 26, metal);
  }

  void banco(Mueble m, int custom) {
    int tabla = elegir(custom, colorBanco);
    int soporte = custom != DEFAULT ? lerpColor(custom, negro, 0.25) : madera;
    for (int s : new int[]{-1, 1}) {
      m.pieza(s * 27, -11, 0, 5, 22, 22, soporte);
      m.pieza(s * 27, -28, -10, 4, 30, 3.5, colorPatasDefault);
      m.pieza(s * 29, -28, 0, 3.5, 3, 23, laton);
    }
    m.pieza(0, -21, 0, 69, 4, 23, tabla);
    m.pieza(0, -36, -10, 68, 11, 3.5, soporte);
    m.pieza(0, -9, 0, 56, 3.5, 3.5, colorPatasDefault);
  }

  void atril(Mueble m, int custom) {
    int tablero = elegir(custom, colorAtril);
    m.pieza(0, -2, 0, 24, 4, 21, colorPatasDefault);
    m.pieza(0, -24, 0, 6, 45, 6, laton);
    m.pieza(0, -47, 0, 32, 3, 20, tablero);
  }

  void carro(Mueble m, int custom) {
    int base = elegir(custom, colorCarro);
    m.pieza(0, -9, 0, 44, 4, 26, base);
    for (int s : new int[]{-1, 1}) {
      m.pieza(s * 20, -19, 0, 3, 20, 6, colorPatasDefault);
      if (m.malla != null) {
        for (int t : new int[]{-1, 1}) m.malla.perfil(s * 16, -4, t * 10 - 2, 4, 4, colorPatasDefault);
      }
    }
  }

  void bobina(Mueble m, int custom) {
    int cable = elegir(custom, colorBobina);
    m.cilindroHorizontal(0, -20, 0, 16, 34, cable);
    for (int s : new int[]{-1, 1}) m.cilindroHorizontal(s * 18, -20, 0, 20, 2.5, madera);
    if (m.malla != null) {
      int hilo = custom != DEFAULT ? lerpColor(custom, blanco, 0.2) : #786658;
      for (int i = -6; i <= 6; i++) {
        float x = i * 2.4;
        m.malla.tubo(new PVector(x, -20, 0), new PVector(x + .8, -20, 0), 16.4, hilo);
      }
    }
  }

  void compresor(Mueble m, int custom) {
    int tanque = elegir(custom, colorCompresor);
    m.pieza(0, -3, 0, 69, 6, 36, colorPatasDefault);
    for (int s : new int[]{-1, 1}) m.pieza(s * 21, -11, 0, 6, 16, 21, hierro);
    m.cilindroHorizontal(0, -25, 0, 15, 59, tanque);
    for (int s : new int[]{-1, 1}) m.cilindroHorizontal(s * 20, -25, 0, 15.7, 2.6, laton);
    m.pieza(-9, -45, 0, 22, 12, 16, colorPatasDefault);
    for (int i = -2; i <= 2; i++) m.pieza(-9 + i * 4, -50, 0, 2, 7, 18, hierro);
    if (m.malla != null) {
      m.malla.perfil(20, -44, 0, 5, 3, laton);
      m.malla.perfil(20, -44, 3, 4.1, .5, #C2B596);
      m.malla.barrer(new PVector[]{new PVector(1, -43, 0), new PVector(8, -49, 0),
        new PVector(15, -49, 0), new PVector(20, -39, 0)}, new float[]{1.8, 1.8, 1.8, 1.8}, laton);
    }
  }

  void barandal(Mueble m, int custom) {
    int pasamanos = elegir(custom, colorPasamanos);
    int poste = custom != DEFAULT ? lerpColor(custom, negro, 0.3) : colorBarandal;
    for (int s : new int[]{-1, 1}) {
      m.pieza(s * 30, -1.5, 0, 10, 3, 9, colorPatasDefault);
      m.pieza(s * 30, -22, 0, 3.5, 44, 3.5, poste);
    }
    m.pieza(0, -24, 0, 82, 2.5, 2.5, poste);
    m.pieza(0, -44, 0, 82, 3.5, 3.5, pasamanos);
  }

  void tabique(Mueble m, int sector, int custom) {
    int base = colorTabiqueDefault != DEFAULT ? colorTabiqueDefault : (sector == 1 ? madera : esmalte);
    int panel = elegir(custom, base);
    m.pieza(0, -18, 0, 80, 36, 6, panel);
    for (int s : new int[]{-1, 1}) m.pieza(s * 39, -43, 0, 4, 86, 7, hierro);
    m.pieza(0, -84, 0, 80, 4, 7, hierro);
    m.pieza(0, -39, 0, 80, 3, 7, laton);
    m.pieza(0, -61, 0, 2.5, 42, 3.5, colorPatasDefault);
  }

  void construirObjetoPequeno(String tipo, Mueble m, int custom) {
    MallaUtileria dibujo = m.malla;
    if (tipo.equals(EXPEDIENTE)) {
      m.volumen(0, -1, 0, 22, 2, 16);
      if (dibujo != null) dibujo.expediente(0, 0, 0, elegir(custom, colorExpediente));
    } else if (tipo.equals(TAZA)) {
      m.volumen(0, -3, 0, 5.2, 6, 5.2);
      if (dibujo != null) dibujo.tubo(new PVector(0, -1, 0), new PVector(0, -6, 0), 2.6, elegir(custom, colorTaza));
    } else if (tipo.equals(LAMPARA_MESA)) {
      m.pieza(0, -.8, 0, 11, 1.6, 8, colorPatasDefault);
      m.volumen(0, -8, 0, 2, 16, 2);
      m.volumen(8, -18, 0, 10, 5, 10);
      if (dibujo != null) {
        dibujo.barrer(new PVector[]{new PVector(0, -1, 0), new PVector(-1, -15, -1),
          new PVector(7, -20, 0)}, new float[]{1, 1, 1}, laton);
        dibujo.barrer(new PVector[]{new PVector(7, -20, 0), new PVector(9, -16, 1)},
          new float[]{2, 5}, elegir(custom, #A8906D));
      }
    } else if (tipo.equals(CAJA) || tipo.equals(CAJA_MADERA)) {
      int c = elegir(custom, tipo.equals(CAJA) ? colorCaja : colorCajaMadera);
      m.pieza(0, -8.5, 0, 18, 17, 20, c);
      if (dibujo != null) dibujo.carcasa(0, -8.5, 10.3, 8, 4, .5, .2, #C2B596);
    } else if (tipo.equals(CAJA_LATON)) {
      m.pieza(0, -5, 0, 17, 10, 17, elegir(custom, colorCajaLaton));
    } else if (tipo.equals(CAJA_ALTA)) {
      m.pieza(0, -5.5, 0, 20, 11, 18, elegir(custom, colorCajaAlta));
    } else if (tipo.equals(BANDEJA)) {
      m.pieza(0, -1, 0, 16, 2, 21, elegir(custom, colorBandeja));
    } else if (tipo.equals(LIBRO)) {
      m.volumen(0, -2.35, 0, 17, 4.7, 23);
      if (dibujo != null) libro(dibujo, 0, 0, 0, custom);
    } else if (tipo.equals(JERINGA)) {
      m.volumen(0, 0, 0, 4.4, 3.4, 20);
      if (dibujo != null) jeringa(dibujo, 0, 0, 0, custom);
    } else if (tipo.startsWith("ARCHIVADOR_")) {
      int variante = max(0, int(tipo.substring(11)) - 1);
      float alto = 13 + (variante * 7) % 9;
      int c = elegir(custom, variante % 2 == 0 ? #774F43 : #5F6354);
      m.pieza(0, -alto / 2, 0, 4.1, alto, 16, c);
    } else {
      // Espacio listo si agregas un modelo propio con otro nombre:
      m.pieza(0, -10, 0, 20, 20, 20, elegir(custom, verde));
    }
  }

  void libro(MallaUtileria malla, float x, float y, float z, int custom) {
    int tapa = elegir(custom, colorLibro);
    int lomo = custom != DEFAULT ? lerpColor(custom, blanco, 0.16) : #6F4B38;
    malla.carcasa(x, y - 2.2, z, 16, 4.4, 23, 0.8, tapa);
    malla.carcasa(x + 0.8, y - 2.2, z, 15, 2.8, 21.2, 0.5, colorPaginasLibro);
    malla.carcasa(x - 5.5, y - 2.1, z, 2.8, 4.7, 23, 0.8, lomo);
    for (int j = 0; j < 3; j++) {
      malla.carcasa(x + 0.8, y - 4.65, z - 5 + j * 3.2, 6.4 - j, 0.35, 0.75, 0.12, laton);
    }
  }

  void jeringa(MallaUtileria malla, float x, float y, float z, int custom) {
    int tubo = elegir(custom, #93A5A3);
    malla.perfil(x, y, z - 5, 1.55, 10, tubo);
    malla.perfil(x, y, z + 3, 1.7, 3, #826751);
    malla.perfil(x, y, z + 5, 0.43, 5, #B0B7B2);
    malla.perfil(x, y, z - 9, 0.6, 6, #787B74);
    malla.carcasa(x, y, z - 8.2, 4.4, 1.1, 1.1, 0.25, #A9AAA0);
  }

  // ==========================================================================
  // ESTACIONES DE MURO: TUBOS CON MANÓMETRO, VÁLVULA Y VÍSCERAS ORGÁNICAS
  // ==========================================================================
  void aroMuro(MallaUtileria m, float x, float y, float z, float rx, float ry, float grosor, int colorMetal) {
    PVector[] curva = new PVector[33];
    float[] radios = new float[curva.length];
    for (int i = 0; i < curva.length; i++) {
      float a = TWO_PI * i / 32;
      curva[i] = new PVector(x + rx * cos(a), y + ry * sin(a), z);
      radios[i] = grosor;
    }
    m.barrer(curva, radios, colorMetal);
  }

  // Modela la tubería/estación adherida a los muros en cada zona.
  void construirInstalacionMuro(MallaUtileria m, int sector, CreadorZona zona, int tuboCustom, int valvulaCustom) {
    if (sector == 0) {
      // Zona 1: tubería en U con bridas, volante de válvula y caja de manómetro
      int colTubo    = elegir(tuboCustom,    elegir(zona.colorTuboInstalacion, #716852));
      int colBrida   = elegir(zona.colorBridaInstalacion, #8D8065);
      int colValvula = elegir(valvulaCustom, elegir(zona.colorValvulaInstalacion, #A65637));
      int colMano    = elegir(zona.colorManometro, #958266);

      for (int lado : new int[]{-1, 1}) {
        float x = lado * 34;
        PVector[] tubo = {
          new PVector(x, -110, 4), new PVector(x, -51, 4),
          new PVector(x - lado * 3, -39, 7), new PVector(x - lado * 13, -31, 8), new PVector(0, -31, 8)
        };
        m.barrer(tubo, new float[]{5.4, 5.4, 5.4, 5.4, 5.4}, colTubo);
        for (int y : new int[]{-82, -74, -51}) {
          m.tubo(new PVector(x, y - 1, 4), new PVector(x, y + 1, 4), 7, colBrida);
        }
      }
      m.perfil(0, -31, 2, 9, 6, #67665A);
      aroMuro(m, 0, -31, 13, 11, 11, 1.8, colValvula);
      for (int i = 0; i < 5; i++) {
        float a = i * TWO_PI / 5;
        m.tubo(new PVector(0, -31, 13), new PVector(10 * cos(a), -31 + 10 * sin(a), 13), 1.15,
          lerpColor(colValvula, #000000, 0.16));
      }
      m.perfil(0, -67, 1, 15, 4, colMano);
    } else if (sector == 1) {
      // Zona 2: relicario con costillas metálicas y nervios centrales
      int colCostilla = elegir(tuboCustom, elegir(zona.colorTuboInstalacion, #938471));
      int colNervio   = elegir(valvulaCustom, elegir(zona.colorValvulaInstalacion, #733B30));
      m.perfil(0, -57, 0, 27, 3, #282628);
      for (int s : new int[]{-1, 1}) {
        for (int i = 0; i < 6; i++) {
          float y = -85 + i * 10;
          PVector[] costilla = {
            new PVector(s * 6, y + 3, 3), new PVector(s * 20, y - 5, 6),
            new PVector(s * 28, y - 3, 9), new PVector(s * 20, y + 6, 11), new PVector(s * 9, y + 12, 7)
          };
          m.barrer(costilla, new float[]{2.4, 3.2, 3.6, 2.6, 0.55},
            i % 2 == 0 ? colCostilla : lerpColor(colCostilla, #000000, 0.2));
        }
      }
      for (int j = -2; j <= 2; j++) {
        PVector[] nervio = {
          new PVector(j * 7, -104, 1), new PVector(j * 5, -81, 4),
          new PVector(j * 3, -54, 9), new PVector(j * 6, -22, 6), new PVector(j * 9, -1, 3)
        };
        m.barrer(nervio, new float[]{1.3, 2.7, 3.4, 2.1, .8},
          j % 2 == 0 ? colNervio : lerpColor(colNervio, #000000, 0.25));
      }
    } else {
      // Zona 3: extractor / ventilador de pared
      int colRejilla = elegir(tuboCustom, elegir(zona.colorTuboInstalacion, #383D3D));
      int colAro     = elegir(valvulaCustom, elegir(zona.colorValvulaInstalacion, #878B80));
      m.perfil(0, -35, 0, 29, 4, colRejilla);
      aroMuro(m, 0, -35, 5, 27, 27, 2.4, colAro);
      for (int i = 0; i < 7; i++) {
        float y = -35 + (i - 3) * 6.5;
        float ancho = sqrt(25 * 25 - sq(y + 35));
        m.tubo(new PVector(-ancho, y, 10), new PVector(ancho, y, 10), .8, #999787);
      }
    }
  }

  // Modela los lóbulos carnosos y tendones (vísceras) alrededor de las estaciones.
  void construirViscerasMuro(Infeccion inf, int sector) {
    inf.lobulo(sector == 2 ? -28 : -47, sector == 2 ? -35 : -55, 17, sector == 2 ? 27 : 52, 10, 0.8);
    inf.lobulo(sector == 2 ? -32 : -39, -16, 11, 16, 7, 2.3);
    if (sector != 2) inf.lobulo(32, -83, 18, 26, 9, 4.2);
  }

  void construirTendonesMuro(MallaUtileria m, int sector, CreadorZona zona, int colorCustom) {
    int base = colorCustom != DEFAULT ? lerpColor(colorCustom, #241212, 0.35)
      : elegir(zona.colorTendones, #795347);
    int oscuro = lerpColor(base, #2B1412, 0.25);
    float cx = sector == 2 ? -28 : -47, cy = sector == 2 ? -35 : -55;
    float alto = sector == 2 ? 26 : 48;
    for (int j = 0; j < 13; j++) {
      float a = TWO_PI * j / 13;
      PVector[] linea = new PVector[8];
      float[] grosor = new float[linea.length];
      for (int k = 0; k < linea.length; k++) {
        float t = k / 7.0, r = .55 + t * .85;
        float x = cx + 18 * r * cos(a) + 9 * t * sin(7 * t + a) + t * t * 15 * cos(a);
        float y = min(-.45, cy + alto * r * sin(a) + t * 4 * cos(a * 3 + 5 * t));
        float z = .35 + (1 - t) * 7 + 2 * sin(PI * t);
        linea[k] = new PVector(x, y, z);
        grosor[k] = lerp(1.8 + .65 * sin(a), .28, t);
      }
      m.barrer(linea, grosor, j % 3 == 0 ? base : oscuro);
    }
    for (int i = 0; i < 2; i++) {
      float y = cy + 9 + i * 11;
      PVector[] puente = {
        new PVector(cx - 7, y - 10, 5), new PVector(cx - 1, y - 6, 10),
        new PVector(cx + 7, y - 3, 15), new PVector(cx + 15, y + 3, 13), new PVector(cx + 21, y + 11, 2)
      };
      m.barrer(puente, new float[]{1.2, 2.4, 2.7, 2, 0.65}, base);
    }
  }
}
