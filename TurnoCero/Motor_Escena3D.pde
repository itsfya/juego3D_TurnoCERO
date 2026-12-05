// ============================================================================
// MOTOR DE ESCENA 3D, MATERIALES PERSONALIZABLES, ILUMINACIÓN, ASCENSOR Y CIUDAD
// ============================================================================

final HashMap<Integer, PShape> chapas = new HashMap<Integer, PShape>();

PShape cajaRevestida(int colorBase) {
  PShape p = chapas.get(colorBase);
  if (p != null) return p;
  p = createShape();
  p.beginShape(QUADS);
  p.noStroke();
  p.textureMode(NORMAL);
  p.texture(arte.patina);
  int[] base = {round(red(colorBase)), round(green(colorBase)), round(blue(colorBase))};
  p.tint(color(min(255, 32 + base[0]), min(255, 32 + base[1]), min(255, 32 + base[2])));
  for (int eje = 0; eje < 3; eje++) {
    for (int signo = -1; signo <= 1; signo += 2) {
      float[] n = {0, 0, 0};
      n[eje] = signo;
      p.normal(n[0], n[1], n[2]);
      for (int k = 0; k < 4; k++) {
        int u = k == 1 || k == 2 ? 1 : 0, v = k >= 2 ? 1 : 0;
        float[] pos = {0, 0, 0};
        pos[eje] = 0.5 * signo;
        pos[(eje + 1) % 3] = (u - 0.5) * signo;
        pos[(eje + 2) % 3] = v - 0.5;
        p.vertex(pos[0], pos[1], pos[2], 0.04 + 0.91 * u, 0.06 + 0.88 * v);
      }
    }
  }
  p.endShape();
  chapas.put(colorBase, p);
  return p;
}

void luzCaja(float x, float y, float z, float w, float h, float d, int tono) {
  pushStyle();
  pushMatrix();
  translate(x, y, z);
  noStroke();
  fill(tono);
  boolean metal = red(tono) < 156 && green(tono) < 147 && blue(tono) < 150;
  boolean piezaGrande = max(w, max(h, d)) >= 27 && min(w, min(h, d)) > 1.8;
  if (metal && piezaGrande) {
    scale(w, h, d);
    shape(cajaRevestida(tono));
  } else {
    float brillo = brightness(tono) > 181 ? 0.38 : 0.12;
    emissive(red(tono) * brillo, green(tono) * brillo, blue(tono) * brillo);
    box(w, h, d);
  }
  popMatrix();
  popStyle();
}

class EscenaNivel {
  final Nivel nivel;
  final MapaNivel mapa;
  final TallerArtistico taller;
  final Escenografia decoracion;
  final Santuario santuario;
  final Iluminacion luces;
  final UtileriaNivel utileria;
  final CiudadLejana ciudad;
  final Ascensor ascensor;
  final Materiales arquitectura;
  final Instalaciones instalaciones;
  final Conductos conductos;
  final Suministros suministros;
  final Estandartes estandartes;

  EscenaNivel(Nivel nivel) {
    this.nivel = nivel;
    mapa = nivel.mapa;
    luces = new Iluminacion(nivel);
    arquitectura = new Materiales(mapa, nivel.numero);
    instalaciones = new Instalaciones(nivel);
    conductos = new Conductos(nivel);
    luces.colocarFocos(instalaciones);
    suministros = new Suministros();
    estandartes = new Estandartes(nivel);
    utileria = new UtileriaNivel(nivel);
    ciudad = nivel.zona.tieneCiudadLejana ? new CiudadLejana(mapa, nivel.diseno.puntos.en(Punto.SALIDA)) : null;
    ascensor = nivel.zona.tieneAscensor ? new Ascensor(nivel) : null;
    taller = new TallerArtistico(nivel);
    decoracion = new Escenografia(nivel);
    santuario = new Santuario(nivel, instalaciones);
  }

  void letreroAnexo() {
    if (nivel.piezaRecogida) return;
    pushStyle();
    pushMatrix();
    translate(mapa.centroX(14) - 54, -78, mapa.centroZ(2) + 19);
    rotateY(-HALF_PI);
    textFont(decoracion.placas);
    textSize(4);
    textAlign(CENTER, CENTER);
    fill(#F1DBAD);
    text("ANEXO ESTE", 0, 0);
    popMatrix();
    popStyle();
  }

  void dibujar() {
    dibujarEntorno();
    dibujarActoresYEfectos();
  }

  void dibujarEntorno() {
    boolean alarma = nivel.fase == ASALTO || nivel.fase == DUELO;
    if (CIUDAD_AZOTEA_ACTIVA && ciudad != null) ciudad.dibujar();

    luces.buscarFocos();
    if (LUCES_ACTIVAS) luces.encender();
    else noLights();

    arquitectura.dibujar();
    mapa.mobiliario.dibujar();
    if (CONDUCTOS_ACTIVOS && nivel.zona.tieneConductos) shape(conductos.forma);
    if ((DECORACION_PARED_ACTIVA || VISCERAS_ACTIVAS) && (nivel.zona.tieneInstalaciones || nivel.zona.tieneInfeccion)) instalaciones.dibujar();
    taller.dibujar(nivel);
    utileria.dibujarLamparas();
    shape(utileria.estructuras);
    if (ascensor != null) ascensor.dibujar();
    if (VISCERAS_ACTIVAS && nivel.zona.tieneInfeccion && nivel.zona.tieneRaicesYCharcos) santuario.dibujar();
    letreroAnexo();
    decoracion.dibujar(alarma);
    if (nivel.arsenal != null) nivel.arsenal.dibujar();
    dibujarCompuerta();
    nivel.puesto.dibujar(nivel.puestoListo());

    if (nivel.arsenal != null && nivel.arsenal.emergencia) {
      for (int f : new int[]{3, 5, 9, 11, 13}) {
        if (nivel.arsenal.arranque > f * 0.12) {
          luzCaja(mapa.centroX(7), -107, mapa.centroZ(f), 37, 2.2, 3.5, #A39977);
        }
      }
    }
  }

  void dibujarActoresYEfectos() {
    for (Peligro p : nivel.peligros) p.dibujar();
    for (Objeto objeto : nivel.objetos) objeto.dibujar();
    hint(DISABLE_DEPTH_MASK);
    santuario.suelo();
    if (MANCHAS_SANGRE_ACTIVAS) for (Mancha mancha : nivel.manchas) mancha.dibujar();
    hint(ENABLE_DEPTH_MASK);
    noLights();
    if (SOMBRAS_ACTIVAS) luces.sombras();
    for (Proyectil proyectil : nivel.proyectiles) proyectil.dibujar();
    for (Fragmento resto : nivel.restos) resto.dibujar();
    if (LUCES_ACTIVAS) luces.encender();
    else noLights();
    for (Enemigo e : nivel.caidos) e.dibujar();
    for (Enemigo e : nivel.enemigos) e.dibujar();
    hint(DISABLE_DEPTH_MASK);
    if (ESTANDARTES_ACTIVOS && nivel.zona.tieneEstandartes) estandartes.dibujar();
    hint(ENABLE_DEPTH_MASK);
    noLights();
    if (nivel.zona.tieneLluvia && LLUVIA_ACTIVA) lluvia();
    if (HALOS_ACTIVOS) luces.ambiente();
  }

  void dibujarCompuerta() {
    int gc = 7, gf = 7;
    for (int f = 1; f < mapa.plano.length - 1; f++) {
      for (int c = 1; c < mapa.plano[f].length() - 1; c++) {
        if (mapa.plano[f].charAt(c) == '|') { gc = c; gf = f; break; }
      }
    }
    float x = mapa.centroX(gc), z = mapa.centroZ(gf);
    for (int i = 0; i < 7; i++) {
      float panel = -8 - i * 16 - nivel.alturaCompuerta;
      if (panel > -ALTO_MURO - 1) {
        luzCaja(x, panel, z, CELDA, 15, CELDA - 1, i % 2 == 0 ? #576075 : #444D62);
      }
    }
    int luz = nivel.puertaAbierta ? efectos3D.colorPuertaAbierta : efectos3D.colorPuertaAlarma;
    luzCaja(x, -94, z + 42, 48, 6, 5, luz);
    luzCaja(x, -94, z - 42, 48, 6, 5, luz);
  }

  void lluvia() {
    pushStyle();
    stroke(red(efectos3D.colorLluvia), green(efectos3D.colorLluvia), blue(efectos3D.colorLluvia), efectos3D.opacidadLluvia);
    for (int i = 0; i < efectos3D.cantidadLluvia; i++) {
      float x = 53 + (i * 197 % 1820);
      float z = -80 - (i * 127 % 1630);
      float y = -((i * 79 + reloj * efectos3D.velocidadLluvia) % 160);
      line(x, y, z, x + 4, y + efectos3D.largoLluvia, z);
    }
    popStyle();
  }
}

// Construye las mallas del escenario respetando texturas, colores y tintes por celda.
class Materiales {
  final float periodo = 4 * CELDA;
  final MapaNivel mapa;
  final CreadorZona zona;
  final java.util.LinkedHashMap<String, PShape> grupos = new java.util.LinkedHashMap<String, PShape>();

  Materiales(MapaNivel mapa, int sector) {
    this.mapa = mapa;
    this.zona = mapa.nivel.zona;
    construir();
  }

  PShape obtenerMalla(String nombreTex, int specularColor) {
    boolean usarTex = TEXTURAS_ACTIVAS && nombreTex != null && !nombreTex.equals(SIN_TEXTURA);
    String key = !usarTex ? "SOLID" : "TEX:" + nombreTex;
    PShape m = grupos.get(key);
    if (m != null) return m;

    m = createShape();
    m.beginShape(QUADS);
    m.noStroke();
    if (!key.equals("SOLID")) {
      m.textureMode(NORMAL);
      m.texture(cargarTextura(nombreTex));
    }
    m.specular(specularColor);
    m.shininess(19);
    grupos.put(key, m);
    return m;
  }

  void cerrar() {
    for (PShape parte : grupos.values()) parte.endShape();
  }

  void dibujar() {
    for (PShape parte : grupos.values()) shape(parte);
  }

  String resolverTexPared(int c, int f) {
    EstiloCelda e = mapa.estilo(c, f);
    if (e == null || e.texturaPared == null || e.texturaPared.equals(TEXTURA_DEFAULT)) return zona.texPared;
    return e.texturaPared;
  }

  int resolverColorPared(int c, int f) {
    EstiloCelda e = mapa.estilo(c, f);
    if (e == null || e.texturaPared == null) return zona.tonoPared;
    return e.colorPared;
  }

  String resolverTexPiso(int c, int f) {
    EstiloCelda e = mapa.estilo(c, f);
    if (e == null || e.texturaPiso == null || e.texturaPiso.equals(TEXTURA_DEFAULT)) return zona.texPiso;
    return e.texturaPiso;
  }

  int resolverColorPiso(int c, int f) {
    EstiloCelda e = mapa.estilo(c, f);
    if (e == null || e.texturaPiso == null) return zona.tonoPiso;
    return e.colorPiso;
  }

  void cara(String textura, int tono, int spec, PVector a, PVector b, PVector c, PVector d, boolean esSuelo) {
    PVector normal = PVector.sub(b, a).cross(PVector.sub(c, a)).normalize();
    boolean vertical = abs(normal.y) < 0.5;
    PVector centro = PVector.add(a, c).mult(0.5);
    float origenU = floor(ejeU(centro, normal) / periodo) * periodo;
    float origenV = floor(ejeV(centro, vertical) / periodo) * periodo;

    boolean solido = !TEXTURAS_ACTIVAS || textura == null || textura.equals(SIN_TEXTURA);
    PShape malla = obtenerMalla(textura, spec);
    malla.normal(normal.x, normal.y, normal.z);

    boolean sueloReal = esSuelo && a.y == 0;
    float sa = sueloReal ? contactoSuelo(a) : 1, sb = sueloReal ? contactoSuelo(b) : 1;
    float sc = sueloReal ? contactoSuelo(c) : 1, sd = sueloReal ? contactoSuelo(d) : 1;
    float tr = red(tono), tg = green(tono), tb = blue(tono);
    if (TINTE_GLOBAL_MUNDO != blanco && TINTE_GLOBAL_MUNDO != DEFAULT) {
      tr *= red(TINTE_GLOBAL_MUNDO) / 255.0;
      tg *= green(TINTE_GLOBAL_MUNDO) / 255.0;
      tb *= blue(TINTE_GLOBAL_MUNDO) / 255.0;
    }
    int pasos = vertical ? 4 : 2;
    for (int fila = 0; fila < pasos; fila++) {
      for (int col = 0; col < pasos; col++) {
        for (int k = 0; k < 4; k++) {
          float u = (col + (k == 1 || k == 2 ? 1 : 0)) / (float) pasos;
          float v = (fila + (k >= 2 ? 1 : 0)) / (float) pasos;
          PVector p = PVector.lerp(PVector.lerp(a, b, u), PVector.lerp(d, c, u), v);
          float sombra = lerp(lerp(sa, sb, u), lerp(sd, sc, u), v);
          if (vertical) sombra = lerp(.68, 1, constrain(-p.y / 30, 0, 1));
          if (solido) {
            malla.fill(tr * sombra, tg * sombra, tb * sombra);
            malla.vertex(p.x, p.y, p.z);
          } else {
            malla.tint(tr * sombra, tg * sombra, tb * sombra);
            malla.vertex(p.x, p.y, p.z, (ejeU(p, normal) - origenU) / periodo,
              (ejeV(p, vertical) - origenV) / periodo);
          }
        }
      }
    }
  }

  float ejeU(PVector p, PVector n) { return (abs(n.x) > 0.5 ? -p.z : p.x) + CELDA * 0.5; }
  float ejeV(PVector p, boolean vertical) { return vertical ? p.y : -p.z + CELDA * 0.5; }

  float contactoSuelo(PVector esquina) {
    int muros = 0;
    for (int dx : new int[]{-1, 1}) {
      for (int dz : new int[]{-1, 1}) {
        char baldosa = mapa.baldosa(mapa.col(esquina.x + dx), mapa.fila(esquina.z + dz));
        if (baldosa == '#' || baldosa == 'x') muros++;
      }
    }
    return 1 - 0.12 * muros;
  }

  void construir() {
    int spec = mapa.nivel.numero == 1 ? #181716 : #413C32;
    for (int f = 0; f < mapa.plano.length; f++) {
      for (int c = 0; c < mapa.plano[f].length(); c++) {
        float x = mapa.centroX(c), z = mapa.centroZ(f), m = CELDA / 2.0;
        char tile = mapa.baldosa(c, f);
        if (tile != '#') {
          quadTextura(x - m, 0, z - m, x + m, 0, z - m, x + m, 0, z + m, x - m, 0, z + m,
            resolverTexPiso(c, f), resolverColorPiso(c, f), spec, true);
        }
        int techo = mapa.alturaTecho(f);
        if (techo > 0 && tile != '#') {
          dibujarTecho(x, z, m, f, techo);
        }
        if (tile == '#') {
          float alto = mapa.alturaMuroEn(c, f);
          String texW = resolverTexPared(c, f);
          int colW = resolverColorPared(c, f);
          if (mapa.baldosa(c, f + 1) != '#')
            quadTextura(x + m, 0, z - m, x - m, 0, z - m, x - m, -alto, z - m, x + m, -alto, z - m, texW, colW, spec, false);
          if (mapa.baldosa(c, f - 1) != '#')
            quadTextura(x - m, 0, z + m, x + m, 0, z + m, x + m, -alto, z + m, x - m, -alto, z + m, texW, colW, spec, false);
          if (mapa.baldosa(c - 1, f) != '#')
            quadTextura(x - m, 0, z - m, x - m, 0, z + m, x - m, -alto, z + m, x - m, -alto, z - m, texW, colW, spec, false);
          if (mapa.baldosa(c + 1, f) != '#')
            quadTextura(x + m, 0, z + m, x + m, 0, z - m, x + m, -alto, z - m, x + m, -alto, z + m, texW, colW, spec, false);
          quadTextura(x - m, -alto, z - m, x + m, -alto, z - m, x + m, -alto, z + m, x - m, -alto, z + m,
            texW, colW, spec, false);
        }
      }
    }
    cerrar();
  }

  void dibujarTecho(float x, float z, float m, int fila, int techo) {
    quadTextura(x - m, -techo, z + m, x + m, -techo, z + m,
      x + m, -techo, z - m, x - m, -techo, z - m, zona.texTecho, zona.tonoTecho, #181716, false);
    int siguiente = mapa.alturaTecho(fila + 1);
    if (siguiente != techo) {
      quadTextura(x - m, -techo, z - m, x + m, -techo, z - m,
        x + m, -siguiente, z - m, x - m, -siguiente, z - m, zona.texTecho, zona.tonoTecho, #181716, false);
    }
  }

  void quadTextura(float x1, float y1, float z1, float x2, float y2, float z2,
                   float x3, float y3, float z3, float x4, float y4, float z4,
                   String textura, int tono, int spec, boolean esSuelo) {
    cara(textura, tono, spec, new PVector(x1, y1, z1), new PVector(x2, y2, z2),
      new PVector(x3, y3, z3), new PVector(x4, y4, z4), esSuelo);
  }
}

class Iluminacion {
  final Nivel nivel;
  final MapaNivel mapa;
  final PImage degradado;
  final int[] filasBruma = {2, 6, 10, 14, 18};
  final ArrayList<PVector> focos = new ArrayList<PVector>();
  final ArrayList<Integer> colores = new ArrayList<Integer>();
  final ArrayList<Float> intensidades = new ArrayList<Float>();
  final int[] cercanos = new int[5];
  final float[] distancias = new float[5];

  Iluminacion(Nivel nivel) {
    this.nivel = nivel;
    mapa = nivel.mapa;
    degradado = crearDegradado();
  }

  PImage crearDegradado() {
    PImage img = createImage(64, 64, ARGB);
    img.loadPixels();
    for (int y = 0; y < img.height; y++) {
      for (int x = 0; x < img.width; x++) {
        float r = dist(x + 0.5, y + 0.5, 32, 32) / 32;
        int alfa = round(255 * pow(max(0, 1 - r * r), 3));
        img.pixels[y * img.width + x] = alfa << 24 | 0xFFFFFF;
      }
    }
    img.updatePixels();
    return img;
  }

  float alturaLampara() { return nivel.zona.esZonaExterior ? -63 : -98; }

  void agregar(float x, float y, float z, int tono, float intensidad) {
    focos.add(new PVector(x, y, z));
    colores.add(tono);
    intensidades.add(intensidad);
  }

  float respiracion(PVector punto) {
    float ciclo = .5 + .5 * sin(reloj * 1.47 + punto.z * .013 + punto.x * .019);
    return 1 - .21 * ciclo * ciclo * ciclo;
  }

  void colocarFocos(Instalaciones instalaciones) {
    for (LamparaSector luz : nivel.diseno.lamparas) {
      agregar(luz.x, alturaLampara() + 6, luz.z + 3, luz.tono, luz.intensidad);
    }
    if (nivel.zona.tieneInstalaciones) {
      for (int i = 0; i < instalaciones.caras.size(); i++) {
        if (!instalaciones.fichas.get(i).conTubo) continue;
        PVector p = instalaciones.caras.get(i);
        float a = instalaciones.orientaciones[i] * HALF_PI;
        agregar(p.x + 15 * sin(a), instalaciones.alturaPiloto() + 6, p.z + 15 * cos(a), instalaciones.tono, 1.0);
      }
    }
  }

  void buscarFocos() {
    java.util.Arrays.fill(distancias, Float.POSITIVE_INFINITY);
    java.util.Arrays.fill(cercanos, -1);
    for (int i = 0; i < focos.size(); i++) {
      PVector p = focos.get(i);
      float d = sq(p.x - jugador.movimiento.x) + sq(p.z - jugador.movimiento.z);
      int k = distancias.length - 1;
      if (d >= distancias[k]) continue;
      while (k > 0 && d < distancias[k - 1]) {
        distancias[k] = distancias[k - 1];
        cercanos[k] = cercanos[k - 1];
        k--;
      }
      distancias[k] = d;
      cercanos[k] = i;
    }
  }

  // Modelo completo de iluminación OpenGL (Ambiental + Difusa Direccional + 4 Focos Puntuales + Especular)
  void encender() {
    int fria = nivel.zona.colorLuzFria;
    lightFalloff(1, 0, 0);
    lightSpecular(0, 0, 0);
    ambientLight(29 + brilloEscena, 27 + brilloEscena, 37 + brilloEscena);
    directionalLight(red(fria), green(fria), blue(fria), .68, .52, -.49);
    // Atenuación cuadrática y componente especular metálica para luces puntuales
    lightFalloff(1, .0024, .000037);
    lightSpecular(110, 82, 83);
    for (int k = 0; k < 4 && cercanos[k] >= 0; k++) {
      int i = cercanos[k], tono = colores.get(i);
      PVector p = focos.get(i);
      float margen = sqrt(distancias[4]) - sqrt(distancias[k]);
      float intensidad = (0.47 + balance.luz.valor * .008) * constrain(margen / 36, 0, 1) * intensidades.get(i);
      intensidad *= respiracion(p);
      pointLight(red(tono) * intensidad, green(tono) * intensidad, blue(tono) * intensidad, p.x, p.y, p.z);
    }
    float x = mapa.centroX(7);
    if (nivel.fase == ASALTO || nivel.fase == DUELO) {
      float pulso = 0.78 + sin(reloj * 6) * 0.22;
      int alm = efectos3D.colorAlarmaAsalto;
      pointLight(red(alm) * pulso, green(alm) * pulso, blue(alm) * pulso, x, -81, mapa.centroZ(11));
    }
    Arma arma = jugador.arma();
    float antiguedad = arma.cadencia - arma.espera;
    if (arma.espera > 0 && antiguedad < 0.075) {
      float potencia = 1 - antiguedad / 0.075;
      int fuego = jugador.seleccion < 2 ? #FFC777 : configArmas.luces[jugador.seleccion];
      pointLight(red(fuego) * potencia, green(fuego) * potencia, blue(fuego) * potencia,
        jugador.movimiento.x + sin(jugador.movimiento.giro) * 19, jugador.movimiento.ojo() + 5,
        jugador.movimiento.z - cos(jugador.movimiento.giro) * 19);
    }
  }

  // Desactiva la máscara de escritura Z para superponer sombras suaves sin artefactos de recorte
  void sombras() {
    if (balance.sombra.valor == 0) return;
    pushStyle();
    hint(DISABLE_DEPTH_MASK);
    mapa.mobiliario.sombras(this);
    for (Enemigo e : nivel.caidos) sombraEnemigo(e);
    for (Enemigo e : nivel.enemigos) sombraEnemigo(e);
    if (nivel.numero == 0) {
      planoSuelo(mapa.centroX(3), mapa.centroZ(2), 54, 49, 0, balance.sombra.valor, #000000);
      planoSuelo(mapa.centroX(11), mapa.centroZ(1), 54, 49, 0, balance.sombra.valor, #000000);
    }
    hint(ENABLE_DEPTH_MASK);
    popStyle();
  }

  void sombraEnemigo(Enemigo e) {
    if (dist(e.x, e.z, jugador.movimiento.x, jugador.movimiento.z) > 790) return;
    if (focos.isEmpty()) return;
    PVector fuente = focos.get(0);
    float minimo = Float.POSITIVE_INFINITY;
    for (PVector foco : focos) {
      float d = sq(e.x - foco.x) + sq(e.z - foco.z);
      if (d < minimo) { minimo = d; fuente = foco; }
    }
    float angulo = atan2(e.x - fuente.x, e.z - fuente.z);
    float radio = e.radio;
    float alfa = balance.sombra.valor * (1.55 - min(0.78, e.alzada / 42));
    if (e.vida <= 0) {
      angulo = e.orientacion;
      planoSuelo(e.x - sin(angulo) * e.alto * 0.38, e.z - cos(angulo) * e.alto * 0.38,
        radio * 1.06, e.alto * 0.64, angulo, alfa, #000000);
      return;
    }
    planoSuelo(e.x + sin(angulo) * 8, e.z + cos(angulo) * 8, radio * 1.56, radio * 2.14, angulo, alfa, #000000);
  }

  void ambiente() {
    if (balance.luz.valor == 0) return;
    pushStyle();
    noStroke();
    hint(DISABLE_DEPTH_MASK);
    bruma();
    if (nivel.zona.tieneInstalaciones) nivel.escena.instalaciones.ambiente(this);
    blendMode(ADD);

    for (LamparaSector luz : nivel.diseno.lamparas) {
      if (abs(luz.z - jugador.movimiento.z) > 580) continue;
      halo(luz.x, alturaLampara(), luz.z + 4, 14, 22, luz.tono, balance.luz.valor * .64 * luz.intensidad);
      planoSuelo(luz.x, luz.z, 39, 68, 0, balance.luz.valor * .38 * luz.intensidad, luz.tono);
      for (int i = 0; i < 6; i++) {
        float x = luz.x + i * 31 % 49 - 24 + 5 * sin(reloj + i);
        float y = -14 - (i * 13 + reloj * 7) % 75;
        float z = luz.z + i * 23 % 93 - 46;
        float alfa = balance.luz.valor * (.21 + .15 * sin(i + reloj * 1.7));
        halo(x, y, z, 1.9, 1.9, luz.tono, alfa);
      }
    }

    if (nivel.zona.tieneAscensor && nivel.salidaLista()) {
      Colocacion salida = nivel.diseno.puntos.en(Punto.SALIDA);
      float x = mapa.centroX(salida.columna), z = mapa.centroZ(salida.fila) - 5;
      halo(x, -82, z, 22, 18, #F1D0A0, balance.luz.valor * 0.52);
      planoSuelo(x, z + 19, 30, 60, 0, balance.luz.valor * 0.31, #D4B482);
    }

    blendMode(BLEND);
    hint(ENABLE_DEPTH_MASK);
    popStyle();
  }

  void bruma() {
    if (!NIEBLA_ACTIVA) return;
    int colorBruma = nivel.zona.colorNeblina;
    for (int fila : filasBruma) {
      float z = mapa.centroZ(fila) - 80;
      float distancia = abs(jugador.movimiento.z - z);
      if (distancia < 110 || distancia > 640) continue;
      for (int i = -1; i <= 1; i++) {
        float x = mapa.centroX(7) + i * 108 + sin(reloj * 0.33 + i + fila) * 18;
        float alfa = balance.luz.valor * (nivel.zona.esZonaExterior ? 0.31 : 0.25);
        halo(x, -19, z, 112, 27, colorBruma, alfa);
      }
    }
    Colocacion pPieza = nivel.diseno.puntos.en(Punto.PIEZA);
    if (jugador.movimiento.x > mapa.centroX(14) - 120) {
      halo(mapa.centroX(pPieza.columna), -12, mapa.centroZ(pPieza.fila) - 65, 66, 24, colorBruma, balance.luz.valor * 0.16);
    }
  }

  void halo(float x, float y, float z, float ancho, float alto, int tono, float alfa) {
    pushMatrix();
    translate(x, y, z);
    rotateY(-jugador.movimiento.giro);
    quadDifuso(ancho, alto, tono, alfa);
    popMatrix();
  }

  void planoSuelo(float x, float z, float ancho, float fondo, float giro, float alfa, int tono) {
    pushMatrix();
    translate(x, -0.29, z);
    rotateY(giro);
    rotateX(HALF_PI);
    quadDifuso(ancho, fondo, tono, alfa);
    popMatrix();
  }

  void quadDifuso(float ancho, float alto, int tono, float alfa) {
    noStroke();
    textureMode(NORMAL);
    tint(tono, alfa);
    beginShape(QUADS);
    texture(degradado);
    vertex(-ancho, -alto, 0, 0);
    vertex(ancho, -alto, 1, 0);
    vertex(ancho, alto, 1, 1);
    vertex(-ancho, alto, 0, 1);
    endShape();
    noTint();
  }
}

class Ascensor {
  final Nivel nivel;
  final float x, z;
  final PShape guias, cabina;

  Ascensor(Nivel nivel) {
    this.nivel = nivel;
    Colocacion salida = nivel.diseno.puntos.en(Punto.SALIDA);
    x = nivel.mapa.centroX(salida.columna);
    z = nivel.mapa.centroZ(salida.fila) - 9;

    MallaUtileria marco = new MallaUtileria();
    for (int lado = -1; lado <= 1; lado += 2) {
      float borde = lado * 36;
      marco.tubo(new PVector(borde, 0, 19), new PVector(borde, -135, 19), 3.4, #6B6C67);
      marco.tubo(new PVector(borde, 0, -28), new PVector(borde, -135, -28), 3.4, #575957);
      marco.tubo(new PVector(borde, -132, 19), new PVector(borde, -132, -28), 4, #757166);
      marco.perfil(lado * 26, -127, -13, 9, 6, #928572);
    }
    marco.carcasa(0, -134, -6, 81, 7, 23, 2.6, #696760);
    guias = marco.cerrar();

    MallaUtileria cesta = new MallaUtileria();
    cesta.carcasa(0, -2.1, -3, 57, 4.0, 43, 1.5, #77766D);
    for (int i = -2; i <= 2; i++) cesta.perfil(i * 10, -4.5, -20, 0.9, 34, #BAB191);
    for (int lado = -1; lado <= 1; lado += 2) {
      float borde = lado * 28;
      for (int fondo = -1; fondo <= 1; fondo += 2) {
        float pz = -3 + fondo * 20;
        cesta.tubo(new PVector(borde, -4, pz), new PVector(borde, -85, pz), 2.7, #646B68);
      }
      for (int y = -22; y >= -76; y -= 18) cesta.perfil(borde, y, -23, 1.7, 40, #686D6D);
    }
    for (int i = -3; i <= 3; i++) cesta.tubo(new PVector(i * 8, -8, -24), new PVector(i * 8, -83, -24), 1.25, #7A827F);
    cesta.carcasa(0, -87, -3, 62, 6, 46, 2, #77736B);
    cabina = cesta.cerrar();
  }

  void dibujar() {
    float avance = nivel.avanceAscensor();
    float suave = avance * avance * (3 - 2 * avance);
    float altura = lerp(91, 0, suave);
    pushMatrix();
    translate(x, 0, z);
    shape(guias);
    pushMatrix();
    translate(0, altura, 0);
    shape(cabina);
    luzCaja(0, -82, -5, 19, 2, 7, nivel.salidaLista() ? #D5CCA8 : #8E6545);
    popMatrix();
    for (int lado = -1; lado <= 1; lado += 2) {
      luzCaja(lado * 26, -110 + suave * 49, -18, 9, 18, 6, #514E49);
      luzCaja(lado * 26, -122 + suave * 25, -18, 1.25, 8 + suave * 49, 1.25, #827C70);
    }
    popMatrix();
  }
}

class CiudadLejana {
  final MapaNivel mapa;
  final Colocacion salida;
  final PShape siluetas, cieloAzotea;
  final PImage eclipse;
  final ArrayList<PVector> chimeneas = new ArrayList<PVector>();
  final int cieloAlto = #14141B, horizonte = #4C4145;

  CiudadLejana(MapaNivel mapa, Colocacion salida) {
    this.mapa = mapa;
    this.salida = salida;
    cieloAzotea = construirCielo();
    siluetas = construirCiudad();
    eclipse = crearEclipse();
  }

  PShape construirCielo() {
    PShape fondo = createShape();
    fondo.beginShape(QUADS);
    fondo.noStroke();
    float centroX = mapa.centroX(10), centroZ = mapa.centroZ(7);
    float[] alturas = {-1510, -680, -200, 140, 750};
    int[] colores = {#0C0D14, cieloAlto, #332B35, horizonte, #292530};
    for (int i = 0; i < 64; i++) {
      float a = TWO_PI * i / 64, b = TWO_PI * (i + 1) / 64;
      float x = centroX + cos(a) * 2130, z = centroZ + sin(a) * 2130;
      float fx = centroX + cos(b) * 2130, fz = centroZ + sin(b) * 2130;
      for (int j = 0; j < alturas.length - 1; j++) {
        fondo.fill(colores[j]);
        fondo.vertex(x, alturas[j], z); fondo.vertex(fx, alturas[j], fz);
        fondo.fill(colores[j + 1]);
        fondo.vertex(fx, alturas[j + 1], fz); fondo.vertex(x, alturas[j + 1], z);
      }
    }
    fondo.endShape();
    return fondo;
  }

  PShape construirCiudad() {
    MallaUtileria m = new MallaUtileria();
    Random rng = new Random(1689);
    float bordeEste = mapa.centroX(mapa.plano[0].length() - 1) + CELDA / 2.0;
    float bordeNorte = mapa.centroZ(mapa.plano.length - 1) - CELDA / 2.0;
    for (int capa = 0; capa < 2; capa++) {
      for (int i = 0; i < 24; i++) {
        int zona = i / 8, orden = i % 8;
        float distancia = 290 + capa * 290 + rng.nextInt(160);
        float x = zona == 0 ? -distancia : zona == 1 ? bordeEste + distancia : -185 + orden * 278;
        float z = zona == 2 ? bordeNorte - distancia : 160 - orden * 210;
        float alto = 140 + rng.nextInt(220);
        float ancho = 80 + rng.nextInt(54), fondo = 65 + rng.nextInt(48);
        int tono = lerpColor(#292830, horizonte, capa == 0 ? 0.22 : 0.59);
        m.carcasa(x, 93 - alto / 2, z, ancho, alto, fondo, 6, tono);
        if (i % 3 == 0) {
          m.carcasa(x - 6, 75 - alto, z - 4, ancho * 0.64, 36, fondo * 0.58, 5, tono);
          m.tubo(new PVector(x, 58 - alto, z), new PVector(x, 11 - alto, z), 1.6, #4C494C);
        }
        for (int fila = 0; fila < 7; fila++) for (int c = -1; c <= 1; c++) {
          if (rng.nextInt(6) > 2) continue;
          float y = 112 - alto + fila * 19;
          int ventana = lerpColor(tono, #958275, rng.nextFloat() * (capa == 0 ? 0.8 : 0.5));
          ventanaPlana(m, x + c * ancho * 0.26, y, z + fondo * 0.5 + 1, false, ventana);
          float dentro = zona == 0 ? 1 : -1;
          ventanaPlana(m, x + dentro * (ancho / 2 + 1), y, z + c * fondo * 0.26, true, ventana);
        }
      }
    }
    for (int i = 0; i < 5; i++) {
      float x = mapa.centroX(2 + i * 4), z = mapa.centroZ(salida.fila + 1) - 210 - i % 2 * 108;
      float y = -210 - (i % 3) * 46;
      PVector boca = new PVector(x, y, z);
      m.barrer(new PVector[]{new PVector(x, 80, z), new PVector(x, -90, z), boca}, new float[]{19, 14, 9}, #403C3C);
      for (int k = 0; k < 4; k++) {
        float h = y + 6 + k * 24;
        m.tubo(new PVector(x, h, z), new PVector(x, h + 3, z), 10 + k * .7, #71625A);
      }
      chimeneas.add(boca);
    }
    return m.cerrar();
  }

  void ventanaPlana(MallaUtileria m, float x, float y, float z, boolean lateral, int tono) {
    float dx = lateral ? 0 : 4, dz = lateral ? 4 : 0;
    m.cara(new PVector(x - dx, y - 2, z - dz), new PVector(x + dx, y - 2, z + dz),
      new PVector(x + dx, y + 2, z + dz), new PVector(x - dx, y + 2, z - dz), tono);
  }

  PImage crearEclipse() {
    PImage img = createImage(192, 192, ARGB);
    img.loadPixels();
    for (int y = 0; y < img.height; y++) for (int x = 0; x < img.width; x++) {
      float r = dist(x + 0.5, y + 0.5, 96, 96);
      float oculto = dist(x + 0.5, y + 0.5, 105, 91);
      float corona = 0.58 * exp(-abs(r - 54) / 9);
      float creciente = constrain(54 - r, 0, 1) * constrain(oculto - 53, 0, 1);
      int alfa = round(255 * max(corona, creciente * 0.88));
      if (r > 88) alfa = 0;
      img.pixels[y * img.width + x] = alfa << 24 | 0xAC6252;
    }
    img.updatePixels();
    return img;
  }

  void dibujar() {
    noLights();
    shape(cieloAzotea);
    pushStyle();
    hint(DISABLE_DEPTH_MASK);
    noStroke();
    textureMode(NORMAL);
    float x = mapa.centroX(8), z = mapa.centroZ(salida.fila + 1) - 680, y = -515;
    float radio = 158;
    beginShape(QUADS);
    texture(eclipse);
    vertex(x - radio, y - radio, z, 0, 0);
    vertex(x + radio, y - radio, z, 1, 0);
    vertex(x + radio, y + radio, z, 1, 1);
    vertex(x - radio, y + radio, z, 0, 1);
    endShape();

    hint(ENABLE_DEPTH_MASK);
    shape(siluetas);
    hint(DISABLE_DEPTH_MASK);
    for (PVector boca : chimeneas) {
      for (int i = 0; i < 9; i++) {
        float t = (reloj * .065 + i / 9.0 + boca.x * .003) % 1;
        float humoX = boca.x + 105 * t * t + 9 * sin(9 * t + boca.x) * t;
        nivel.escena.luces.halo(humoX, boca.y - 6 - 96 * t, boca.z, 10 + 49 * t, 12 + 27 * t, #83736D, 32 * sin(PI * t));
      }
      nivel.escena.luces.halo(boca.x, boca.y + 5, boca.z + 10, 5, 5, #CF6450, 87);
    }
    hint(ENABLE_DEPTH_MASK);
    popStyle();
  }
}
