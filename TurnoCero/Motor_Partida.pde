// ============================================================================
// MOTOR DE PARTIDA Y AUDIO SINTETIZADO (Ciclo de juego, Delta-Time y Render)
// ============================================================================
// Coordina la inicialización OpenGL (P3D), la máquina de estados del juego,
// el cálculo de paso temporal acotado (dt), el bucle híbrido 3D -> 2D y la
// síntesis matemática de sonido PCM en memoria RAM (javax.sound.sampled).

class Partida {
  // Inicializa contexto gráfico, texturas UV normalizadas, audio y controles
  void iniciar() {
    surface.setTitle("Turno Cero: Filo del Abismo");
    frameRate(60);
    textureMode(NORMAL);
    ((processing.opengl.PGraphicsOpenGL) g).textureSampling(2);
    arte = new Animacion();
    modelosEnemigos = new ModelosEnemigos();
    audio = new Audio();
    cargarPreferencias();
    if (!AUDIO_ACTIVO) audio.silencio = true;
    balance.cargar();
    interfaz = new Interfaz();
    controles.iniciar();
    nuevaPartida();
    estado = MENU;
    ultimoCuadro = millis();
  }

  void nuevaPartida() {
    reloj = 0;
    bajas = 0;
    marcador = new Marcador();
    jugador = new Jugador();
    cargarNivel(constrain(NIVEL_INICIAL - 1, 0, 2));
  }

  void cargarNivel(int indice) {
    indiceNivel = indice;
    nivel = new Nivel(indice, true);
    Colocacion inicio = nivel.diseno.puntos.en(Punto.INICIO);
    jugador.colocar(nivel.mapa.centroX(inicio.columna), nivel.mapa.centroZ(inicio.fila));
    if (indice == 0) jugador.movimiento.giro = radians(37);
    efectos.clear();
    marcador.titulo("SECTOR " + (indice + 1), nivel.diseno.zona.nombreZona, 2.4);
  }

  // Calcula el tiempo real transcurrido entre cuadros (acotado a máx. 40 ms)
  float segundosDesdeUltimoCuadro() {
    int ahora = millis();
    float dt = constrain((ahora - ultimoCuadro) * 0.001, 0, 0.04);
    ultimoCuadro = ahora;
    return dt;
  }

  // Actualiza controles externos (mando/ratón), físicas, IA y partículas
  void actualizar(float dt) {
    controles.actualizar(dt);
    procesarInicio();

    if (estado == JUEGO) {
      float simDt = dt * max(0.05, VELOCIDAD_JUEGO);
      reloj += simDt;
      marcador.actualizar(simDt);
      jugador.actualizar(simDt);
      nivel.actualizar(simDt);
      for (int i = efectos.size() - 1; i >= 0; i--) {
        if (!efectos.get(i).actualizar(simDt)) efectos.remove(i);
      }
      if (jugador.vida <= 0) cambiarEstado(DERROTA);
    }
    audio.ambiente(estado == MENU || estado == JUEGO, estado == JUEGO && nivel.puesto.activo);
  }

  // Ciclo híbrido: Fase 1 (Mundo 3D con Z-Buffer y Perspectiva) -> Fase 2 (HUD 2D)
  void dibujar() {
    if (estado == MENU || estado == AJUSTES || estado == INVENTARIO ||
        (estado == EDICION && volverDesdeEdicion == MENU)) {
      background(#11161D);
      interfaz.dibujar();
      return;
    }
    background(nivel.cielo);
    hint(ENABLE_DEPTH_TEST);
    perspective(jugador.movimiento.campoVisual(), width / float(height), 3, DISTANCIA_VISION_3D);
    pushMatrix();
    if (ESPEJO_HORIZONTAL_MUNDO) scale(-1, 1, 1); // Opción de espejo global de la escena 3D
    jugador.movimiento.camara();
    nivel.escena.dibujar();
    if (MODO_CAMARA != 0 && !nivel.puesto.activo) jugador.dibujarAvatar3D();
    for (Efecto efecto : efectos) efecto.dibujar();
    popMatrix();
    interfaz.dibujar();
  }

  void procesarInicio() {
    if (!iniciarPendiente) return;
    iniciarPendiente = false;
    if (estado == DERROTA || estado == VICTORIA) nuevaPartida();
    if (estado != JUEGO) cambiarEstado(JUEGO);
  }

  void cambiarEstado(int nuevo) {
    estado = nuevo;
    teclas.clear();
    disparoRaton = false;
    controles.sincronizarPuntero();
  }
}

class Audio {
  final java.util.HashMap<String, Clip> clips = new java.util.HashMap<String, Clip>();
  Clip fondo;
  boolean silencio;
  int modo = -1;

  Audio() { this(true); }

  Audio(boolean habilitado) {
    if (!habilitado) return;
    crear("arma0", 0.14, 230, 60, 0.40, 0.76);
    crear("arma1", 0.25, 139, 42, 0.49, 0.82);
    crear("arma2", 0.17, 790, 150, 0.28, 0.13);
    crear("arma3", 0.33, 260, 41, 0.48, 0.57);
    crear("arma4", 0.27, 1130, 218, 0.28, 0.27);
    crear("recarga", 0.27, 450, 218, 0.20, 0.78);
    crear("paso", 0.08, 125, 53, 0.09, 0.81);
    crear("objeto", 0.23, 420, 1080, 0.24, 0.02);
    crear("dolor", 0.21, 146, 52, 0.32, 0.58);
    crear("impacto", 0.07, 260, 104, 0.14, 0.7);
    crear("caida", 0.2, 126, 63, 0.30, 0.45);
    crear("zombi", 0.35, 106, 82, 0.20, 0.31);
    crear("alarma", 0.46, 341, 530, 0.19, 0.08);
    crear("jefe", 0.32, 113, 39, 0.38, 0.64);
    crear("exito", 0.64, 320, 820, 0.22, 0.02);
    crear("impulso", 0.21, 190, 415, 0.19, 0.61);
    crear("descarga", 0.24, 620, 130, 0.25, 0.21);
    crear("rejilla", 0.31, 520, 212, 0.27, 0.66);
    crear("cortocircuito", 0.54, 485, 29, 0.32, 0.79);
    crear("rotura", 0.43, 168, 39, 0.47, 0.72);
    crear("bobina", 0.38, 230, 760, 0.28, 0.19);
    crear("raspar", 0.34, 137, 62, 0.31, 0.84);
    crear("saltoEnemigo", 0.16, 123, 198, 0.20, 0.51);
    crear("parryListo", 0.14, 260, 670, 0.19, 0.20);
    crear("parry", 0.34, 620, 1650, 0.30, 0.12);
    crear("escudo", 0.23, 420, 114, 0.27, 0.35);
    crear("arma5", 0.096, 280, 85, 0.34, 0.64);
    crear("arma6", 0.45, 320, 45, 0.44, 0.50);
    crear("ambiente", 8, 0, 0, 0.11, 0);
    crear("ascensor", 3.25, 45, 98, 0.26, 0.46);
    crear("asedio", 8, 0, 0, 0.15, 0);
  }

  void crear(String nombre, float duracion, float f0, float f1, float volumen, float ruido) {
    final int frecuencia = 22050;
    int cantidad = int(duracion * frecuencia);
    byte[] datos = new byte[cantidad * 2];
    Random rng = new Random(nombre.hashCode());
    double fase = 0;
    double filtrado = 0;
    for (int i = 0; i < cantidad; i++) {
      float t = i / float(cantidad);
      fase += TWO_PI * lerp(f0, f1, t) / frecuencia;
      double env = min(1, i / 70.0) * Math.pow(1 - t, 1.55);
      if (nombre.equals("recarga") || nombre.equals("alarma")) env *= (i / 1200) % 2 == 0 ? 1 : 0.18;
      double tono = Math.sin(fase) * 0.78 + Math.sin(fase * 2) * 0.22;
      double mezcla = tono * (1 - ruido) + (rng.nextDouble() * 2 - 1) * ruido;
      if (nombre.equals("ambiente") || nombre.equals("asedio")) {
        double tiempo = i / (double) frecuencia;
        double motor = Math.sin(TWO_PI * 46 * tiempo) * 0.46 + Math.sin(TWO_PI * 47.5 * tiempo) * 0.34;
        double metal = Math.sin(TWO_PI * 103.25 * tiempo) * Math.sin(TWO_PI * 0.625 * tiempo) * 0.15;
        double pulso = Math.pow(0.5 + 0.5 * Math.cos(TWO_PI * (nombre.equals("asedio") ? 2 : 0.75) * tiempo), 6);
        mezcla = metal + motor * pulso * 0.65 + motor * 0.35;
        env = 1;
      } else if (nombre.equals("zombi") || nombre.startsWith("arma") || nombre.equals("jefe")) {
        filtrado += (mezcla - filtrado) * 0.13;
        double eco = i > 1500 ? (short) ((datos[(i - 1500) * 2] & 255) | (datos[(i - 1500) * 2 + 1] << 8)) / 32768.0 : 0;
        mezcla = mezcla * 0.55 + filtrado * 0.80 + eco * 0.76;
      }
      int pcm = (int) (constrain((float) (mezcla * env * volumen), -1, 1) * 32767);
      datos[i * 2] = (byte) (pcm & 255);
      datos[i * 2 + 1] = (byte) ((pcm >> 8) & 255);
    }
    try {
      AudioFormat formato = new AudioFormat(frecuencia, 16, 1, true, false);
      Clip clip = AudioSystem.getClip();
      try {
        clip.open(formato, datos, 0, datos.length);
        clips.put(nombre, clip);
      } catch (LineUnavailableException | IllegalArgumentException | SecurityException e) {
        clip.close();
      }
    } catch (LineUnavailableException | IllegalArgumentException | SecurityException e) {
    }
  }

  void tocar(String nombre) {
    if (silencio) return;
    Clip clip = clips.get(nombre);
    if (clip == null) return;
    clip.stop();
    clip.setFramePosition(0);
    clip.start();
  }

  void alternarSilencio() {
    silencio = !silencio;
    if (silencio) for (Clip clip : clips.values()) clip.stop();
  }

  void ambiente(boolean habilitado, boolean combate) {
    int siguiente = !habilitado || silencio ? -1 : combate ? 1 : 0;
    if (siguiente == modo) return;
    if (fondo != null) fondo.stop();
    modo = siguiente;
    fondo = modo < 0 ? null : clips.get(modo == 1 ? "asedio" : "ambiente");
    if (fondo != null) {
      fondo.setFramePosition(0);
      fondo.loop(Clip.LOOP_CONTINUOUSLY);
    }
  }
}
