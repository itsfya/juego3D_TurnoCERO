// ============================================================================
// MOTOR DE INTERFAZ, HUD, MINIMAPA, CONTROLES, BALANCE Y PREFERENCIAS
// ============================================================================

class Marcador {
  int puntos, combo, mejorCombo;
  float ventana, impacto, sacudida, anuncio, tiempoEvento;
  boolean eliminacion;
  String principal = "", secundario = "", evento = "";

  void actualizar(float dt) {
    ventana = max(0, ventana - dt);
    if (ventana == 0) combo = 0;
    impacto = max(0, impacto - dt);
    sacudida = max(0, sacudida - dt * 2.5);
    anuncio = max(0, anuncio - dt);
    tiempoEvento = max(0, tiempoEvento - dt);
  }

  void defensa(String texto, int premio) {
    evento = texto;
    puntos += premio;
    tiempoEvento = 0.85;
  }

  void golpe(boolean baja, boolean jefe) {
    eliminacion = baja || (impacto > 0 && eliminacion);
    impacto = eliminacion ? 0.23 : 0.11;
    if (!baja) return;
    combo++;
    mejorCombo = max(mejorCombo, combo);
    puntos += (jefe ? 750 : 100) * min(combo, 6);
    ventana = TIEMPO_COMBO;
  }

  void titulo(String titulo, String detalle, float duracion) {
    principal = titulo;
    secundario = detalle;
    anuncio = duracion;
  }
}

class Parametro {
  final String clave, etiqueta, unidad;
  final int minimo, maximo, paso;
  int inicial, valor;

  Parametro(String clave, String etiqueta, String unidad, int inicial, int minimo, int maximo, int paso) {
    this.clave = clave; this.etiqueta = etiqueta; this.unidad = unidad;
    this.inicial = inicial; this.minimo = minimo; this.maximo = maximo; this.paso = paso;
    valor = inicial;
  }

  void fijar(int nuevo) { valor = constrain(nuevo, minimo, maximo); }
  String texto() { return valor + unidad; }
}

class Balance {
  final Parametro caminar  = new Parametro("velocidad", "Velocidad al caminar", " u/s", 275, 120, 600, 15);
  final Parametro parry    = new Parametro("parry_ms", "Ventana de parry", " ms", 280, 180, 520, 20);
  final Parametro dano     = new Parametro("dano_pct", "Daño de armas", " %", 100, 75, 175, 5);
  final Parametro luz      = new Parametro("halos_pct", "Intensidad de luces", " %", 75, 0, 100, 10);
  final Parametro sombra   = new Parametro("sombras_pct", "Intensidad de sombras", " %", 72, 0, 100, 10);
  final Parametro municion = new Parametro("cargadores_por_oleada", "Reabastecimiento entre oleadas", " carg.", 1, 0, 3, 1);

  final Parametro[] parametros = {caminar, parry, dano, luz, sombra, municion};
  String aviso = "";

  void cargar() {
    restaurar();
    try {
      String[] lineas = loadStrings(sketchPath("balance.json"));
      if (lineas == null) { aviso = "Valores iniciales activos"; return; }
      JSONObject datos = new JSONObject(new java.io.StringReader(join(lineas, "\n")));
      for (Parametro p : parametros) {
        if (p == caminar && round(VELOCIDAD_CAMINAR) != 275) continue;
        Object valor = datos.hasKey(p.clave) ? datos.get(p.clave) : null;
        if (!(valor instanceof Number)) continue;
        double numero = ((Number) valor).doubleValue();
        if (!Double.isFinite(numero)) continue;
        p.fijar((int) Math.round(Math.max(p.minimo, Math.min(p.maximo, numero))));
      }
      aviso = "Valores de balance.json aplicados";
    } catch (RuntimeException ex) {
      restaurar();
      aviso = "No se pudo leer el archivo. Se activaron los valores iniciales.";
    }
  }

  void restaurar() {
    caminar.inicial = constrain(round(VELOCIDAD_CAMINAR), caminar.minimo, caminar.maximo);
    for (Parametro p : parametros) p.valor = p.inicial;
    aviso = "Valores iniciales activos";
  }
}

void guardarPreferencias() {
  try {
    JSONObject cfg = new JSONObject();
    cfg.setInt("brillo", brilloEscena);
    cfg.setBoolean("estable", camaraEstable);
    cfg.setBoolean("silencio", audio.silencio);
    saveJSONObject(cfg, sketchPath("ajustes.json"));
  } catch (RuntimeException ex) {
    println("Ajustes activos para esta sesión.");
  }
}

void cargarPreferencias() {
  if (!new java.io.File(sketchPath("ajustes.json")).isFile()) return;
  try {
    JSONObject cfg = loadJSONObject(sketchPath("ajustes.json"));
    brilloEscena = 12 * constrain(cfg.getInt("brillo", 12) / 12, 0, 3);
    camaraEstable = cfg.getBoolean("estable", false);
    audio.silencio = cfg.getBoolean("silencio", false);
  } catch (RuntimeException ex) {
    println("Se usarán los ajustes originales.");
  }
}

int filaBalance;
final int X_BALANCE = 40, Y_BALANCE = 153, ALTO_FILA_BALANCE = 47;

void dibujarBalance() {
  int x = X_BALANCE, y = Y_BALANCE;
  fill(13, 16, 20, 241);
  rect(x - 15, 53, 462, 548, 5);
  fill(#F1B47F);
  rect(x - 15, 53, 462, 3);
  textSize(29);
  text("AJUSTE EN VIVO", x, 100);
  fill(#D6CBC0);
  textSize(14);
  text("↑ ↓ Elegir     ← → Cambiar     F2 / Esc Volver", x, 127);

  for (int i = 0; i < balance.parametros.length; i++) {
    Parametro parametro = balance.parametros[i];
    int fy = y + i * ALTO_FILA_BALANCE;
    fill(i == filaBalance ? #483C34 : #242932);
    rect(x, fy, 432, ALTO_FILA_BALANCE - 4, 2);
    fill(#F2E8DD);
    textSize(15);
    text(parametro.etiqueta, x + 11, fy + 27);
    textAlign(RIGHT, BASELINE);
    text("−     " + parametro.texto() + "     +", x + 419, fy + 27);
    textAlign(LEFT, BASELINE);
  }

  fill(#E8BC8E); rect(x, 458, 432, 32, 2);
  fill(#232229); text("F5   Leer balance.json", x + 11, 479);
  fill(#393742); rect(x, 499, 432, 32, 2);
  fill(#F2E8DD); text("F8   Restaurar valores iniciales", x + 11, 520);
  fill(#C4B5A6); textSize(13); text(balance.aviso, x, 568);
}

void teclaBalance(int tecla) {
  switch (tecla) {
  case UP:    filaBalance = Math.floorMod(filaBalance - 1, balance.parametros.length); break;
  case DOWN:  filaBalance = (filaBalance + 1) % balance.parametros.length; break;
  case LEFT:  cambiarParametro(-1); break;
  case RIGHT: cambiarParametro(1); break;
  case KeyEvent.VK_F5: balance.cargar(); break;
  case KeyEvent.VK_F8: balance.restaurar(); break;
  }
}

void clicBalance() {
  if (mouseX < X_BALANCE || mouseX > X_BALANCE + 432) return;
  int fila = (mouseY - Y_BALANCE) / ALTO_FILA_BALANCE;
  if (mouseY >= Y_BALANCE && fila < balance.parametros.length) {
    filaBalance = fila;
    if (mouseX >= 337) cambiarParametro(mouseX < 395 ? -1 : 1);
  } else if (mouseY >= 458 && mouseY <= 490) balance.cargar();
  else if (mouseY >= 499 && mouseY <= 531) balance.restaurar();
}

void cambiarParametro(int sentido) {
  Parametro p = balance.parametros[filaBalance];
  p.fijar(p.valor + p.paso * sentido);
  balance.aviso = "Cambio aplicado a esta sesión";
}

// Iconos y dibujo 2D de las siete armas en primera persona
final String[][] ICONOS_ARMA = {
  {"11111111000000", "11111111100000", "01110000000000", "01111100000000", "01110000000000", "11100000000000"},
  {"00011111111110", "11111111111111", "11111111111100", "11110011100000", "01100000000000", "11000000000000"},
  {"00000111100000", "00111111111110", "11111111111111", "11011101110000", "00011001000000", "00110000000000"},
  {"00000011100000", "00111111111111", "11111111111000", "11001100110000", "00011000000000", "00100000000000"},
  {"00111000111000", "00011111101110", "11111111100011", "11011111101110", "00011000111000", "00110000000000"},
  {"00011100111100", "01111111111111", "11111111111000", "11011111100000", "00011000100000", "00110000000000"},
  {"00000111111100", "00111111111111", "11111100001111", "11111100001111", "00111111111100", "01100010000000"}
};

void iconoArma(int tipo, float x, float y, float escala, int tono) {
  noStroke();
  fill(tono);
  String[] pixeles = ICONOS_ARMA[tipo];
  for (int f = 0; f < pixeles.length; f++) {
    for (int c = 0; c < pixeles[f].length(); c++) {
      if (pixeles[f].charAt(c) == '1') rect(x + c * escala, y + f * escala, escala, escala);
    }
  }
}

void chapaArma(float ancho, float largo) {
  pushStyle();
  noStroke(); textureMode(NORMAL); fill(255); tint(210, 218, 221);
  beginShape(QUADS); texture(arte.acero);
  vertex(-ancho * 0.49, -12, 0, 1); vertex(-ancho * 0.29, largo + 19, 0, 0);
  vertex(ancho * 0.29, largo + 19, 1, 0); vertex(ancho * 0.49, -12, 1, 1);
  endShape();
  popStyle();
}

void dibujarArsenal(int tipo, float disparo, float carga) {
  float a = configArmas.anchos[tipo], y = -configArmas.largos[tipo];
  int acento = TINTE_ARMA_MANO != DEFAULT ? TINTE_ARMA_MANO : configArmas.luces[tipo];
  noStroke();
  for (int lado = -1; lado <= 1; lado += 2) {
    pushMatrix();
    scale(lado, 1);
    fill(#17171E); quad(127, 0, a * 0.64, -92, 17, -75, 19, 0);
    fill(#3C3C42); quad(112, 0, a * 0.69, -54, 33, -43, 42, 0);
    fill(#635251); quad(a * 0.75, -54, a * 0.63, -93, 14, -94, 14, -49);
    fill(#8F7770); rect(a * 0.52, -82, 8, 15);
    fill(#28282F); for (int i = 0; i < 3; i++) rect(a * 0.50, -83 + i * 8, 14, 2);
    popMatrix();
  }
  fill(#121217); quad(-a * 0.67, 0, -a * 0.42, y + 21, a * 0.42, y + 21, a * 0.67, 0);
  fill(#35373F); quad(-a * 0.49, -12, -a * 0.29, y + 19, a * 0.29, y + 19, a * 0.49, -12);
  chapaArma(a, y);
  fill(#66666C); quad(-a * 0.43, -14, -a * 0.28, y + 21, -a * 0.23, y + 21, -a * 0.37, -14);

  if (tipo == 1) {
    dibujarCanon(-13, y, 19, 52, acento);
    dibujarCanon(13, y, 19, 52, acento);
    fill(#6A3D2A); rect(-27, y + 45, 54, 47, 3);
    fill(#A16442); for (int i = 0; i < 6; i++) rect(-24, y + 50 + i * 6, 48, 2);
  } else if (tipo == 4) {
    dibujarCanon(0, y + 14, 22, 51, acento);
    for (int lado = -1; lado <= 1; lado += 2) {
      fill(#494358); quad(lado * 13, y + 77, lado * 41, y - 5, lado * 53, y, lado * 39, y + 89);
      fill(acento); for (int i = 0; i < 4; i++) rect(lado * (34 - i * 2) - 5, y + 8 + i * 14, 10, 3);
    }
  } else if (tipo == 5) {
    dibujarCanon(0, y, 32, 45, acento);
    fill(#535C4A); rect(-29, y + 39, 58, 61, 3);
    for (int i = 0; i < 5; i++) { fill(i % 2 == 0 ? #939679 : #34383A); rect(-26, y + 43 + i * 8, 52, 3); }
  } else if (tipo == 6) {
    dibujarCanon(0, y, 57, 68, acento);
    fill(#4C3338); quad(-43, y + 66, -23, y + 22, 23, y + 22, 43, y + 66);
    fill(#F8855F); rect(-16, y + 51, 32, 2); rect(-9, y + 57, 18, 4);
    for (int i = -2; i <= 2; i++) { fill(i == 0 ? #FFE4A9 : #992E46); rect(i * 11 - 3, y + 72, 6, 38); }
  } else {
    dibujarCanon(0, y, tipo == 3 ? 19 : 30, tipo == 3 ? 76 : 52, acento);
    if (tipo == 3) {
      fill(#17151B); rect(-23, y + 70, 46, 33, 3);
      fill(acento); rect(-16, y + 73, 32, 3);
    }
  }

  for (int i = 0; i < 4; i++) {
    fill(#23242B); rect(-a * 0.23, -45 - i * 8, a * 0.46, 4);
    fill(#6D6264); rect(-a * 0.29, -45 - i * 8, 2, 4);
  }
  fill(#15161C); rect(-a * 0.27, -31, a * 0.54, 12);
  fill(acento); rect(-a * 0.22, -27, a * 0.44 * carga, 3);
  if (disparo > 0.56) {
    int tono = tipo >= 2 ? acento : #FFC47C;
    fill(tono);
    float p = tipo == 4 ? 18 : 0;
    quad(-29, y, -8, y - 13, -p, y - 53, 16, y - 11);
    quad(30, y - 12, 12, y - 2, 0, y + 9, -12, y - 9);
    fill(#FFF0D6); rect(-6, y - 19, 12, 21);
  }
}

void dibujarCanon(float x, float y, float w, float h, int detalle) {
  fill(#25262D); rect(x - w / 2, y, w, h, 2);
  fill(#72747D); rect(x - w / 2, y, w, 5); rect(x - w / 2 + 2, y + 8, 2, h - 12);
  fill(#101116); rect(x - w * 0.27, y + 5, w * 0.54, 6);
  fill(detalle); rect(x - 2, y + 15, 4, 9);
}

// HUD y efectos 2D leídos directamente desde Efectos2D.pde
class HUD {
  final PImage sombra = crearSombra();

  void hud() {
    boolean mostrarBordes = BORDES_ACTIVOS && efectos2D.bordesActivos;
    if (mostrarBordes) image(sombra, 0, 0, width, height);
    if (efectos2D.lineasImpulsoActivas) lineasImpulso();

    if (mostrarBordes && efectos2D.hexagonosEscudoActivos && (jugador.guardiaActiva() || jugador.bloqueo > 0)) {
      pushStyle();
      noFill();
      float intensidad = jugador.bloqueo > 0 ? 90 * jugador.bloqueo : 15;
      int hex = efectos2D.colorHexagonosEscudo;
      stroke(red(hex), green(hex), blue(hex), intensidad + 12);
      strokeWeight(2);
      for (int lado = 0; lado < 2; lado++) {
        for (int i = 0; i < efectos2D.cantidadHexagonosPorLado; i++) {
          float x = lado == 0 ? 3 : width - 3, y = 121 + i * 56;
          beginShape();
          for (int j = 0; j < 6; j++) {
            vertex(x + cos(j * PI / 3) * efectos2D.radioHexagonoX, y + sin(j * PI / 3) * efectos2D.radioHexagonoY);
          }
          endShape(CLOSE);
        }
      }
      popStyle();
    }

    if (jugador.ventanaParry > 0 || jugador.bloqueo > 0) {
      int p = efectos2D.colorPantallaParry;
      fill(red(p), green(p), blue(p), jugador.ventanaParry > 0 ? efectos2D.opacidadPantallaParry : jugador.bloqueo * 38);
      rect(0, 0, width, height);
    }
    if (jugador.destello > 0) {
      int d = efectos2D.colorPantallaDano;
      fill(red(d), green(d), blue(d), jugador.destello * efectos2D.opacidadPantallaDano);
      rect(0, 0, width, height);
    }

    // Panel superior izquierdo (zona y misión)
    fill(efectos2D.colorPanelHUD, efectos2D.opacidadPanelHUD);
    rect(20, 19, 369, 72, 5);
    fill(nivel.acento);
    rect(20, 19, 4, 72);
    textSize(14);
    text(nf(indiceNivel + 1, 2) + "  /  " + nivel.zona.nombreZona, 38, 44);
    fill(efectos2D.colorTextoHUD);
    textSize(16);
    text(nivel.objetivo(), 38, 70);

    if (MINIMAPA_ACTIVO && efectos2D.minimapaActivo) minimapa();

    if (jugador.contraHasta > reloj) {
      fill(#A5DFFF);
      text("Q   CONTRAGOLPE", width / 2 - 60, height / 2 + 44);
    }

    // Panel inferior izquierdo (vida, campo azul, parry e impulso)
    fill(efectos2D.colorPanelHUD, efectos2D.opacidadPanelHUD);
    rect(20, height - 125, 260, 105, 5);
    textSize(15);
    fill(efectos2D.colorTextoHUD);
    text("VIDA  " + jugador.vida, 35, height - 102);
    fill(efectos2D.colorBarraFondo);
    rect(35, height - 94, 230, 7, 2);
    fill(jugador.vida < efectos2D.umbralVidaBaja ? efectos2D.colorVidaBaja : efectos2D.colorVidaAlta);
    rect(35, height - 94, 230 * jugador.vida / float(VIDA_INICIAL), 7, 2);

    boolean fijo = nivel.puesto.activo;
    float carga = fijo ? 0 : 1 - jugador.movimiento.recargaImpulso / RECARGA_IMPULSO;
    textSize(12);
    fill(jugador.guardiaActiva() ? #A7FFE5 : efectos2D.colorTextoSecundario);
    text("CAMPO AZUL", 35, height - 71);
    fill(efectos2D.colorBarraFondo);
    rect(117, height - 77, 148, 5, 2);
    fill(efectos2D.colorBarraEscudo);
    rect(117, height - 77, 148 * jugador.energiaEscudo / ENERGIA_ESCUDO, 5, 2);
    fill(jugador.recargaParry > 0 ? efectos2D.colorTextoSecundario : amarillo);
    text(jugador.recargaParry > 0 ? "F  PARRY EN RECARGA" : "F  PARRY LISTO", 35, height - 52);
    if (!fijo) {
      fill(carga >= 1 ? efectos2D.colorBarraImpulso : efectos2D.colorTextoSecundario);
      text("SHIFT  IMPULSO", 35, height - 33);
      fill(efectos2D.colorBarraFondo);
      rect(165, height - 39, 100, 5, 2);
      fill(efectos2D.colorBarraImpulso);
      rect(165, height - 39, 100 * carga, 5, 2);
    } else {
      fill(efectos2D.colorTextoSecundario);
      text("PUESTO FIJO  ·  CURSOR / FLECHAS", 35, height - 33);
    }
    if (jugador.escudo > 0 || jugador.aceleracion > 0) {
      fill(#86E4EF);
      textSize(13);
      text((jugador.escudo > 0 ? "ESCUDO  " + ceil(jugador.escudo) + "s   " : "") +
        (jugador.aceleracion > 0 ? "RECARGA RÁPIDA  " + ceil(jugador.aceleracion) + "s" : ""), 30, height - 139);
    }

    if (PANEL_ARMAS_ACTIVO) panelArmas();

    float cx = width / 2.0, cy = height / 2.0;
    float mx = fijo ? nivel.puesto.miraX : cx, my = fijo ? nivel.puesto.miraY : cy;
    if (MIRA_ACTIVA) {
      float l = efectos2D.largoMira, s = efectos2D.separacionMira;
      fill(efectos2D.colorSombraMira, 215);
      rect(mx - (l + s), my - 1, (l + s) * 2, 3);
      rect(mx - 1, my - (l + s), 3, (l + s) * 2);
      fill(fijo ? efectos2D.colorMiraPuesto : efectos2D.colorMira);
      rect(mx - (l + s - 1), my, l, 1);
      rect(mx + s, my, l, 1);
      rect(mx, my - (l + s - 1), 1, l);
      rect(mx, my + s, 1, l);
    }

    dibujarImpacto(mx, my);
    dibujarDefensa(mx, my);
    if (jugador.ventanaParry > 0) {
      float disponible = constrain(jugador.ventanaParry / (balance.parry.valor / 1000.0), 0, 1);
      pushStyle();
      noFill();
      stroke(efectos2D.colorArcoParry);
      strokeWeight(2);
      arc(mx, my, efectos2D.diametroArcoParry, efectos2D.diametroArcoParry, -HALF_PI, -HALF_PI + TWO_PI * disponible);
      popStyle();
    }
    if (INDICADOR_COMBO_ACTIVO) dibujarCombo();

    Objeto objetivo = nivel.interaccion();
    boolean listo = nivel.puestoListo() && nivel.puesto.cerca();
    if (objetivo != null || listo) {
      fill(efectos2D.colorPanelHUD, 237);
      rect(cx - 153, cy + 38, 306, 39, 3);
      fill(efectos2D.colorAcentoHUD);
      textAlign(CENTER, CENTER);
      textSize(17);
      text("[E]  " + (listo ? "Ocupar puesto de defensa" : objetivo.nombre()), cx, cy + 56);
      textAlign(LEFT, BASELINE);
    }

    if (nivel.jefe != null && nivel.jefe.vida > 0) {
      Jefe jefe = nivel.jefe;
      fill(efectos2D.colorPanelHUD, efectos2D.opacidadPanelHUD);
      rect(cx - 127, 101, 254, 49, 4);
      textAlign(CENTER, BASELINE);
      fill(efectos2D.colorTextoHUD);
      textSize(15);
      text(jefe.nombre + ((jefe.vulnerable > 0 || jefe.furioso) ? "  ·  Expuesto" : ""), cx, 121);
      textAlign(LEFT, BASELINE);
      fill(efectos2D.colorBarraFondo);
      rect(cx - 113, 132, 226, 6, 2);
      fill(jefe.vulnerable > 0 || jefe.furioso ? efectos2D.colorVidaJefeExpuesto : efectos2D.colorVidaJefe);
      rect(cx - 113, 132, 226 * jefe.vida / float(jefe.vidaMaxima), 6, 2);
    }

    if (marcador.anuncio > 0) {
      textAlign(CENTER, BASELINE);
      fill(efectos2D.colorPanelHUD, 218);
      rect(cx - 155, 164, 310, 63, 4);
      fill(nivel.acento);
      rect(cx - 155, 164, 310, 2);
      textSize(19);
      text(marcador.principal, cx, 192);
      fill(efectos2D.colorTextoHUD);
      textSize(13);
      text(marcador.secundario, cx, 213);
      textAlign(LEFT, BASELINE);
    }
  }

  void panelArmas() {
    float x = width - 354, y = height - 113;
    Arma arma = jugador.arma();
    noStroke();
    fill(efectos2D.colorPanelHUD, efectos2D.opacidadPanelHUD);
    rect(x, y, 334, 93, 5);
    fill(efectos2D.colorTextoHUD);
    textSize(15);
    text(arma.nombre, x + 13, y + 22);
    fill(arma.balas == 0 ? efectos2D.colorVidaBaja : efectos2D.colorAcentoHUD);
    textAlign(RIGHT, BASELINE);
    text(arma.recarga > 0 ? "Recargando…" : nf(arma.balas, 2) + " / " + arma.reserva, x + 321, y + 22);
    textAlign(LEFT, BASELINE);
    for (int i = 0; i < jugador.armas.length; i++) {
      float celda = x + 12 + i * 45;
      boolean activa = jugador.seleccion == i;
      int tono = jugador.armas[i].disponible ? configArmas.luces[i] : #566074;
      fill(activa ? #523942 : #232632);
      rect(celda, y + 34, 39, 44, 3);
      if (activa) { fill(tono); rect(celda, y + 34, 39, 2); }
      iconoArma(i, celda + 5, y + 45, 2, tono);
      fill(tono); textSize(10); text(str(i + 1), celda + 16, y + 72);
    }
  }

  void dibujarDefensa(float x, float y) {
    if (jugador.guardiaActiva() || jugador.ventanaParry > 0) {
      pushStyle();
      noFill();
      stroke(jugador.ventanaParry > 0 ? efectos2D.colorAnilloParry : efectos2D.colorAnilloGuardia, 165);
      strokeWeight(2);
      float r = jugador.ventanaParry > 0 ? 21 : 25;
      arc(x, y, r * 2, r * 2, PI * 0.05, PI * 0.71);
      arc(x, y, r * 2, r * 2, PI * 1.05, PI * 1.71);
      popStyle();
    }
    if (marcador.tiempoEvento > 0) {
      float xt = constrain(x, 110, width - 110), yt = constrain(y - 27, 26, height - 22);
      textAlign(CENTER, BASELINE);
      textSize(14);
      fill(#13121A, 225);
      text(marcador.evento, xt + 1, yt + 1);
      fill(marcador.evento.equals("PARRY") ? efectos2D.colorTextoParry : efectos2D.colorTextoDefensa);
      text(marcador.evento, xt, yt);
      textAlign(LEFT, BASELINE);
    }
  }

  PImage crearSombra() {
    PImage img = createImage(160, 100, ARGB);
    img.loadPixels();
    int r = round(red(efectos2D.colorVigneta));
    int g = round(green(efectos2D.colorVigneta));
    int b = round(blue(efectos2D.colorVigneta));
    for (int y = 0; y < img.height; y++) {
      for (int x = 0; x < img.width; x++) {
        float dx = (x - img.width / 2.0) / (img.width / 2.0);
        float dy = (y - img.height / 2.0) / (img.height / 2.0);
        float borde = constrain((dx * dx + dy * dy - 0.38) * 75, 0, 115);
        img.pixels[y * img.width + x] = color(r, g, b, borde + (x * 13 ^ y * 17) % 5);
      }
    }
    img.updatePixels();
    return img;
  }

  void lineasImpulso() {
    if (jugador.movimiento.impulso <= 0) return;
    pushStyle();
    int c = efectos2D.colorLineasImpulso;
    stroke(red(c), green(c), blue(c), jugador.movimiento.impulso / DURACION_IMPULSO * 165);
    strokeWeight(efectos2D.grosorLineasImpulso);
    int n = max(1, efectos2D.cantidadLineasImpulso);
    for (int i = 0; i < n; i++) {
      float a = TWO_PI * i / n;
      float cx = width / 2.0, cy = height / 2.0;
      float borde = 0.79 + (i * 13 % 9) * 0.013;
      line(cx + cos(a) * cx * borde, cy + sin(a) * cy * borde, cx + cos(a) * cx * 1.03, cy + sin(a) * cy * 1.03);
    }
    popStyle();
  }

  void dibujarImpacto(float cx, float cy) {
    if (marcador.impacto <= 0) return;
    pushStyle();
    stroke(marcador.eliminacion ? efectos2D.colorImpactoBaja : efectos2D.colorImpactoNormal,
      min(255, marcador.impacto * 2400));
    strokeWeight(2);
    for (int x = -1; x <= 1; x += 2) {
      for (int y = -1; y <= 1; y += 2) line(cx + x * 7, cy + y * 7, cx + x * 14, cy + y * 14);
    }
    popStyle();
  }

  void dibujarCombo() {
    fill(efectos2D.colorPanelHUD, efectos2D.opacidadPanelHUD);
    rect(width - 206, 136, 186, marcador.combo > 1 ? 66 : 43, 4);
    fill(efectos2D.colorTextoHUD);
    textSize(14);
    text(nf(marcador.puntos, 6) + "  PTS", width - 191, 163);
    if (marcador.combo > 1) {
      fill(efectos2D.colorAcentoHUD);
      text("COMBO  ×" + marcador.combo, width - 191, 185);
      rect(width - 191, 193, 155 * marcador.ventana / TIEMPO_COMBO, 3, 1);
    }
  }

  void minimapa() {
    int columnas = nivel.mapa.plano[0].length();
    int filas = nivel.mapa.plano.length;
    float s = min(efectos2D.minimapaAnchoMax / columnas, efectos2D.minimapaAltoMax / filas);
    float x = width - efectos2D.minimapaMargenDerecho - columnas * s;
    float y = efectos2D.minimapaMargenSuperior;
    float pad = efectos2D.minimapaBordeFondo;

    fill(efectos2D.minimapaColorFondo, efectos2D.minimapaOpacidadFondo);
    rect(x - pad, y - pad, columnas * s + pad * 2, filas * s + pad * 2, efectos2D.minimapaRadioEsquinas);

    for (int f = 0; f < filas; f++) {
      for (int c = 0; c < columnas; c++) {
        char tile = nivel.mapa.baldosa(c, f);
        int colorCelda;
        if (tile == '|') {
          colorCelda = nivel.puertaAbierta ? efectos2D.minimapaColorPuertaAbierta : efectos2D.minimapaColorPuertaCerrada;
        } else if (tile == CASILLA_CON_MUEBLE) {
          colorCelda = efectos2D.minimapaColorMueble;
        } else if (nivel.mapa.alturaBloque(tile) > 0) {
          EstiloCelda e = nivel.mapa.estilo(c, f);
          if (efectos2D.minimapaUsarColorPared && tile == '#' && e != null && e.texturaPared != null && e.colorPared != blanco) {
            colorCelda = e.colorPared;
          } else {
            colorCelda = efectos2D.minimapaColorMuro;
          }
        } else {
          colorCelda = efectos2D.minimapaColorSuelo;
        }
        fill(colorCelda);
        rect(x + c * s, y + f * s, s - efectos2D.minimapaSeparacionCeldas, s - efectos2D.minimapaSeparacionCeldas);
      }
    }

    for (Objeto objeto : nivel.objetos) {
      if (objeto.tipo >= FUSIBLE && !objeto.usado && (objeto.tipo != SALIDA || nivel.salidaLista())) {
        if ((SONDA_SIEMPRE_ACTIVA || (efectos2D.minimapaPulsoSondaActivo && nivel.ecoHasta > reloj)) && (nivel.piezaRecogida || objeto.tipo == PIEZA)) {
          fill(efectos2D.minimapaColorPulsoSonda);
          float pulso = efectos2D.minimapaTamanoBasePulso + sin(reloj * efectos2D.minimapaVelocidadPulso) * efectos2D.minimapaAmplitudPulso;
          ellipse(x + (nivel.mapa.col(objeto.x) + 0.5) * s, y + (nivel.mapa.fila(objeto.z) + 0.5) * s, pulso, pulso);
        }
        fill(efectos2D.minimapaColorObjetivo);
        rect(x + nivel.mapa.col(objeto.x) * s, y + nivel.mapa.fila(objeto.z) * s, s, s);
      }
    }

    if (nivel.puestoListo() || nivel.puesto.activo) {
      fill(efectos2D.minimapaColorPuesto);
      rect(x + nivel.mapa.col(nivel.puesto.x) * s, y + nivel.mapa.fila(nivel.puesto.z) * s, s, s);
    }

    if (efectos2D.minimapaMostrarEnemigos) {
      for (Enemigo e : nivel.enemigos) {
        if (e.vida <= 0) continue;
        fill(e instanceof Jefe ? efectos2D.minimapaColorJefe : efectos2D.minimapaColorEnemigo);
        ellipse(x + (e.x / CELDA + 0.5) * s, y + (-e.z / CELDA + 0.5) * s,
          efectos2D.minimapaTamanoEnemigo, efectos2D.minimapaTamanoEnemigo);
      }
    }

    float t = efectos2D.minimapaTamanoJugador;
    pushMatrix();
    translate(x + (jugador.movimiento.x / CELDA + 0.5) * s, y + (-jugador.movimiento.z / CELDA + 0.5) * s);
    rotate(-jugador.movimiento.giro);
    fill(efectos2D.minimapaColorJugador);
    triangle(0, t, -t, -t, t, -t);
    popMatrix();
  }

  void armaEnPantalla() {
    if (!ARMA_VISIBLE || !efectos2D.armaVisible) return;
    if (MODO_CAMARA != 0 && !nivel.puesto.activo) return;
    if (!ARMAS_DE_FUEGO && jugador.martillo <= 0) return;
    float escArma = efectos2D.escalaArmaPantalla * max(0.2, ESCALA_ARMA_MANO);

    if (jugador.martillo > 0) {
      float fase = 1 - jugador.martillo / (jugador.comboMartillo == 3 ? 0.44 : 0.29);
      pushMatrix();
      translate(width * 0.61 + cos(fase * PI) * 90, height + 22 - sin(fase * PI) * 60);
      rotate(-0.22 - sin(fase * PI) * 0.98);
      scale(escArma);
      fill(efectos2D.colorMartilloMango);  rect(-12, -189, 24, 207);
      fill(efectos2D.colorMartilloFilo);   rect(-8, -195, 8, 207);
      fill(efectos2D.colorMartilloCabeza); rect(-38, -226, 85, 46);
      fill(#888B97); rect(-33, -224, 74, 8);
      fill(efectos2D.colorMartilloLuz);    rect(-38, -217, 9, 32);
      for (int i = 0; i < 5; i++) { fill(#5B4545); rect(-12, -68 + i * 12, 24, 6); }
      popMatrix();
      return;
    }

    Arma arma = jugador.arma();
    int tipo = jugador.seleccion;
    float disparo = max(0, arma.espera - arma.cadencia + 0.13) / 0.13;
    float recarga = arma.recarga > 0 ? sin(PI * arma.recarga / arma.duracionRecarga) : 0;
    float seguimiento = nivel.puesto.activo ? (nivel.puesto.miraX - width / 2.0) / width : 0;
    float b = efectos2D.amplitudBalanceoArma;
    pushMatrix();
    translate(width / 2 + sin(jugador.movimiento.paso * 0.5) * 7 * b + recarga * 45 + seguimiento * 97,
      height + 3 + abs(sin(jugador.movimiento.paso)) * 6 * b + disparo * 25 + recarga * 126);
    rotate(recarga * 0.34 + seguimiento * 0.20);
    scale(escArma);
    dibujarArsenal(tipo, disparo, arma.balas / float(arma.capacidad));
    popMatrix();
  }
}

class Interfaz {
  final PFont titulo = createFont("Impact", 88, true);
  final PFont texto = createFont("SansSerif", 18, true);
  final int tonoPapel = #EEE4D9, tonoGris = #BBB3AD, tonoNaranja = #E6B282, tonoFondo = #19161C;
  final HUD indicadores = new HUD();

  // Restablece proyección 2D ortogonal desactivando Z-Buffer y luces 3D para dibujar el HUD encima
  void dibujar() {
    hint(DISABLE_DEPTH_TEST);
    noLights();
    camera();
    perspective();
    noStroke();
    textFont(texto);
    textAlign(LEFT, BASELINE);
    if (estado == JUEGO) {
      indicadores.armaEnPantalla();
      if (HUD_ACTIVO) indicadores.hud();
    } else if (estado == EDICION) dibujarBalance();
    else if (estado == INVENTARIO) inventario();
    else if (estado == AJUSTES) ajustes();
    else if (estado == MENU) menu();
    else cierre();
  }

  void bandaMaterial(float x, float y, float w, float h) {
    pushStyle(); tint(146, 132, 116, 165);
    image(arte.acero, x, y, w, h);
    popStyle();
  }

  void inventario() {
    background(#10131A);
    bandaMaterial(0, 0, width, 12);
    fill(#64B5ED); rect(55, 62, 5, 510);
    textSize(15); text("CENTRAL   /   EQUIPO DE CAMPO", 82, 88);
    fill(tonoPapel); textFont(titulo, 58); text("INVENTARIO", 80, 158);
    textFont(texto, 18);
    text("HERRAMIENTAS", 82, 217);
    text("Q   Martillo de arco", 82, 256);
    text("H   Sonda de inducción", 82, 286);
    text("F   Emisor de parry", 82, 316);
    fill(nivel.acento);
    text("COMPONENTE   /   SECTOR 0" + (indiceNivel + 1), 82, 391);
    fill(tonoPapel);
    text(nivel.zona.nombrePieza + "   ·   " + (!nivel.piezaRecogida ? "Por localizar" :
      nivel.puertaAbierta || nivel.fase > 0 ? "En servicio" : "En la mochila"), 82, 430);
    textSize(15);
    text(nivel.objetivo(), 82, 468);
    text("Saltos   " + jugador.movimiento.saltos, 82, 504);
    for (int i = 0; i < jugador.armas.length; i++) {
      Arma a = jugador.armas[i];
      fill(i == jugador.seleccion ? #364355 : #21252E);
      rect(545, 110 + i * 62, 405, 53, 3);
      iconoArma(i, 558, 123 + i * 62, 2, a.disponible ? configArmas.luces[i] : tonoGris);
      fill(a.disponible ? tonoPapel : tonoGris);
      text((i + 1) + "   " + a.nombre, 617, 142 + i * 62);
      text(a.disponible ? a.balas + " / " + a.reserva : "Sellada", 838, 142 + i * 62);
    }
    fill(tonoGris);
    text("1–7 Equipar arma     ·     I / Esc Volver", 82, 590);
  }

  boolean sobre(float x, float y, float w, float h) {
    return mouseX >= x && mouseX <= x + w && mouseY >= y && mouseY <= y + h;
  }
  float opcionesX() { return estado == MENU ? 309 : width / 2.0 - 137; }
  float opcionesY() { return estado == MENU ? 428 : botonY() + 55; }
  boolean sobreAjustes() { return sobre(opcionesX(), opcionesY(), 182, 47); }

  void ajustar(int fila, int sentido) {
    if (fila == 0) brilloEscena = 12 * Math.floorMod(brilloEscena / 12 + sentido, 4);
    if (fila == 1) camaraEstable = !camaraEstable;
    if (fila == 2) audio.alternarSilencio();
    guardarPreferencias();
  }

  void ajustes() {
    background(#14171A);
    if (arte.portada != null) { tint(83, 75, 76); image(arte.portada, 0, 0, width, height); noTint(); }
    fill(15, 18, 20, 245); rect(145, 77, 750, 500);
    fill(#C69C79); rect(145, 77, 750, 3);
    bandaMaterial(145, 80, 750, 6);
    textFont(titulo, 51); fill(tonoPapel); text("AJUSTES", 185, 167);
    textFont(texto, 18);
    String[] nombres = {"Luz ambiental", "Movimiento de cámara", "Sonido"};
    String[] valores = {new String[]{"Oscura", "Original", "Clara", "Alta"}[brilloEscena / 12],
      camaraEstable ? "Estable" : "Con balanceo", audio.silencio ? "Silenciado" : "Activo"};
    for (int i = 0; i < 3; i++) {
      int y = 215 + i * 70;
      fill(i == opcionAjustes ? #3E3532 : #25282B); rect(185, y, 670, 63);
      fill(i == opcionAjustes ? tonoNaranja : tonoGris); text(nombres[i], 209, y + 39);
      textAlign(RIGHT, BASELINE); text("‹    " + valores[i] + "    ›", 828, y + 39); textAlign(LEFT, BASELINE);
    }
    fill(tonoGris); textSize(14); text("↑ ↓  Elegir      ← →  Cambiar", 185, 466);
    boton("VOLVER   ·   ESC", 185, 492, 235);
  }

  void menu() {
    fill(#100E13); rect(0, 0, width, height);
    if (arte.portada != null) {
      float ancho = height * arte.portada.width / float(arte.portada.height);
      image(arte.portada, width - ancho, 0, ancho, height);
    }
    for (int x = 0; x < width * 0.68; x += 4) {
      fill(15, 14, 18, 245 * constrain(1.18 - x / (width * 0.65), 0, 1));
      rect(x, 0, 4, height);
    }
    fill(226, 187, 146, 80); rect(58, 75, 414, 1);
    for (int i = 0; i < 22; i++) {
      float t = millis() * 0.00012;
      fill(224, 166, 138, 45 + 30 * sin(i + t));
      rect(500 + (i * 137) % 524, (i * 79 + height - height * (t % 1)) % height, 2, 2);
    }
    fill(#CA4855); rect(0, 0, 5, height);
    textSize(15);
    bandaMaterial(58, 78, 414, 4);
    text("LA CENTRAL DESPUÉS DE LA REVUELTA", 58, 108);
    textFont(titulo); textSize(103); fill(tonoPapel); text("TURNO", 51, 204);
    fill(tonoNaranja); text("CERO", 51, 297);
    textFont(texto); textSize(20); fill(#E7807C);
    text("F I L O   D E L   A B I S M O", 58, 339);
    fill(tonoPapel); text("Rompe el rito. Alcanza el ascensor.", 58, 380);
    boton("EMPEZAR  ·  ENTER", botonX(), botonY(), botonAncho());
    boton("AJUSTES   ·   O", opcionesX(), opcionesY(), 182);
    textSize(14); fill(tonoGris);
    text("WASD Mover  ·  Flechas Apuntar  ·  Shift Impulso  ·  C Deslizar", 58, 522);
    text("Q Martillo  ·  F Parry  ·  Espacio / clic Disparar", 58, 544);
    text("E Usar  ·  V Saltar  ·  H Sonda  ·  I Inventario", 58, 566);
    text("Barreras ámbar: salta. Rejas azules: deslízate.", 58, 588);
    text("F2 Ajuste en vivo   ·   En el puesto fijo también puedes apuntar con el cursor.", 58, 610);
  }

  void boton(String frase, float x, float y, float ancho) {
    noStroke();
    fill(sobre(x, y, ancho, 47) ? #F7D4AC : tonoNaranja);
    rect(x, y, ancho, 47, 3);
    fill(tonoFondo);
    textAlign(CENTER, CENTER); textSize(17);
    text(frase, x + ancho / 2, y + 22);
    textAlign(LEFT, BASELINE);
  }

  void cierre() {
    fill(8, 13, 22, 214); rect(0, 0, width, height);
    float x = width / 2.0, y = height / 2.0;
    fill(tonoFondo); rect(x - 281, y - 147, 562, 294, 6);
    fill(estado == VICTORIA ? #75E3B2 : tonoNaranja); rect(x - 281, y - 147, 562, 4);
    textAlign(CENTER, BASELINE); textFont(titulo); textSize(60); fill(tonoPapel);
    text(estado == PAUSA ? "EN PAUSA" : estado == VICTORIA ? "TURNO COMPLETADO" : "CAÍSTE EN SERVICIO", x, y - 40);
    textFont(texto); textSize(18); fill(tonoGris);
    if (estado == VICTORIA) text("El ascensor baja. Dejaste la central atrás.", x, y + 2);
    else if (estado == DERROTA) text("La central sigue a oscuras.", x, y + 2);
    else text(nivel.zona.nombreZona + "   /   " + nivel.objetivo(), x, y + 2);
    if (estado != PAUSA) text(marcador.puntos + " pts   ·   " + bajas + " bajas   ·   Mejor combo ×" + marcador.mejorCombo, x, y + 38);
    if (estado == PAUSA) { textSize(14); text("I   Abrir inventario", x, y + 39); boton("AJUSTES   ·   O", opcionesX(), opcionesY(), 182); }
    boton(estado == PAUSA ? "CONTINUAR  ·  ENTER" : "NUEVA PARTIDA  ·  ENTER", botonX(), botonY(), botonAncho());
  }
}

float botonX() { return estado == MENU ? 58 : width / 2.0 - 137; }
float botonY() { return estado == MENU ? 428 : height / 2.0 + 65; }
float botonAncho() { return estado == MENU ? 240 : 274; }

// Controles de teclado, ratón 360° y rueda (conectados con Motor_Controles.pde)
void keyPressed() {
  boolean repetida = keyEvent != null && keyEvent.isAutoRepeat();
  if (key == ESC) {
    key = 0;
    if (!repetida) manejarEscape();
    return;
  }
  if (repetida) return;
  if (keyCode == KeyEvent.VK_F2) { alternarPanelBalance(); return; }
  if (keyCode == KeyEvent.VK_F3 && estado == JUEGO) { controles.ciclarModoCamara(); return; }
  if (keyCode == KeyEvent.VK_F4) { controles.alternarCapturaRaton(); return; }
  if (estado == EDICION) { teclaBalance(keyCode); return; }
  if (estado == AJUSTES) { teclaAjustes(); return; }
  if ((estado == MENU || estado == PAUSA) && keyCode == KeyEvent.VK_O) { abrirAjustes(); return; }
  if (!teclas.add(keyCode)) return;
  if (keyCode == KeyEvent.VK_I && (estado == JUEGO || estado == PAUSA || estado == INVENTARIO)) {
    partida.cambiarEstado(estado == INVENTARIO ? JUEGO : INVENTARIO);
    return;
  }
  if ((estado == INVENTARIO || estado == JUEGO) && key >= '1' && key <= '7') {
    jugador.elegirArma(key - '1');
    return;
  }
  if (estado == JUEGO) {
    if (!DISPARO_AUTOMATICO && keyCode == KeyEvent.VK_SPACE && ARMAS_DE_FUEGO) {
      jugador.arma().disparar(jugador.seleccion);
    }
    teclaPartida(keyCode);
  }
  else if (estado != INVENTARIO && (key == ENTER || key == RETURN || keyCode == KeyEvent.VK_ENTER)) iniciarPendiente = true;
}

void teclaPartida(int tecla) {
  switch (tecla) {
  case KeyEvent.VK_Q:     jugador.martillar(); break;
  case KeyEvent.VK_V:     jugador.movimiento.saltar(); break;
  case KeyEvent.VK_H:     nivel.rastrear(); break;
  case KeyEvent.VK_SHIFT: jugador.movimiento.esquivar(); break;
  case KeyEvent.VK_R:     jugador.arma().recargar(jugador.aceleracion > 0); break;
  case KeyEvent.VK_E:     nivel.interactuar(); break;
  case KeyEvent.VK_M:     audio.alternarSilencio(); guardarPreferencias(); break;
  case KeyEvent.VK_C:     jugador.movimiento.deslizar(); break;
  case KeyEvent.VK_F:     jugador.iniciarParry(); break;
  }
}

void manejarEscape() {
  if (estado == EDICION) alternarPanelBalance();
  else if (estado == AJUSTES) partida.cambiarEstado(volverDesdeAjustes);
  else if (estado == JUEGO) partida.cambiarEstado(PAUSA);
  else if (estado == PAUSA || estado == INVENTARIO) partida.cambiarEstado(JUEGO);
}

void teclaAjustes() {
  if (keyCode == KeyEvent.VK_O) partida.cambiarEstado(volverDesdeAjustes);
  else if (keyCode == UP || keyCode == DOWN) {
    int direccion = keyCode == UP ? -1 : 1;
    opcionAjustes = Math.floorMod(opcionAjustes + direccion, 3);
  } else if (keyCode == LEFT || keyCode == RIGHT || keyCode == KeyEvent.VK_ENTER) {
    interfaz.ajustar(opcionAjustes, keyCode == LEFT ? -1 : 1);
  }
}

void keyReleased() { teclas.remove(keyCode); }

void mousePressed() {
  if (controles.botonRatonPresionado(mouseButton)) return;
  if (mouseButton != LEFT) return;
  switch (estado) {
  case EDICION:    clicBalance(); break;
  case JUEGO:
    if (nivel.puesto.activo) nivel.puesto.apuntar(mouseX, mouseY);
    if (DISPARO_AUTOMATICO) disparoRaton = true;
    else if (ARMAS_DE_FUEGO) jugador.arma().disparar(jugador.seleccion);
    break;
  case AJUSTES:    clicAjustes(); break;
  case INVENTARIO: break;
  default:
    if ((estado == MENU || estado == PAUSA) && interfaz.sobreAjustes()) abrirAjustes();
    else if (interfaz.sobre(botonX(), botonY(), botonAncho(), 47)) iniciarPendiente = true;
    break;
  }
}

void mouseReleased() { if (mouseButton == LEFT) disparoRaton = false; }
void mouseMoved() { controles.moverRaton(mouseX, mouseY); }
void mouseDragged() { controles.moverRaton(mouseX, mouseY); }
void mouseWheel(processing.event.MouseEvent evento) { controles.ruedaRaton(evento.getCount()); }

void clicAjustes() {
  if (interfaz.sobre(185, 215, 670, 209)) {
    opcionAjustes = (mouseY - 215) / 70;
    interfaz.ajustar(opcionAjustes, mouseX < 510 ? -1 : 1);
  } else if (interfaz.sobre(185, 492, 235, 47)) partida.cambiarEstado(volverDesdeAjustes);
}

void abrirAjustes() {
  iniciarPendiente = false;
  volverDesdeAjustes = estado;
  partida.cambiarEstado(AJUSTES);
}

void alternarPanelBalance() {
  iniciarPendiente = false;
  if (estado == EDICION) partida.cambiarEstado(volverDesdeEdicion);
  else if (estado == JUEGO || estado == MENU || estado == PAUSA) {
    volverDesdeEdicion = estado;
    partida.cambiarEstado(EDICION);
  }
}

void focusLost() {
  iniciarPendiente = false;
  if (estado == JUEGO) partida.cambiarEstado(PAUSA);
  else teclas.clear();
}
