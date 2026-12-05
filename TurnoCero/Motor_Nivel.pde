// ============================================================================
// MOTOR DE NIVEL, MAPA, COMBATE, BALÍSTICA, PUESTO Y OBJETOS
// ============================================================================

final int EXPLORACION = 0, ASALTO = 1, DUELO = 2, SECTOR_LIBRE = 3;
final int CUERPO = 0, CABEZA = 1, EXTREMIDAD = 2, NUCLEO = 3;

class Nivel {
  final int numero, cielo, acento;
  final DisenoSector diseno;
  final CreadorZona zona;
  final MapaNivel mapa;
  final CombateNivel combate;
  final EscenaNivel escena;
  final ArrayList<Enemigo> enemigos = new ArrayList<Enemigo>();
  final ArrayList<Objeto> objetos = new ArrayList<Objeto>();
  final ArrayList<Peligro> peligros = new ArrayList<Peligro>();
  final ArrayList<Proyectil> proyectiles = new ArrayList<Proyectil>();
  final ArrayList<RastroMuro> sangreEnMuros = new ArrayList<RastroMuro>();
  final ArrayList<Mancha> manchas = new ArrayList<Mancha>();
  final ArrayList<Fragmento> restos = new ArrayList<Fragmento>();
  final ArrayList<Enemigo> caidos = new ArrayList<Enemigo>();
  boolean piezaRecogida;
  float ecoHasta;
  final Puesto puesto;
  final Arsenal arsenal;
  int tareas, necesarias, oleada;
  int fase = EXPLORACION;
  boolean puertaAbierta, terminado;
  float esperaOleada, tiempoRuta, retrasoRefuerzo;
  Colocacion[] grupoActual = {};
  int siguienteRefuerzo;
  float inicioAscensor;
  float alturaCompuerta;
  boolean avisoAscensor;
  Jefe jefe;

  Nivel(int numero, boolean conGraficos) {
    this.numero = numero;
    diseno = new DisenoSector(numero);
    zona = diseno.zona;
    mapa = new MapaNivel(this, conGraficos);
    combate = new CombateNivel(this);
    Colocacion sitioPuesto = diseno.puntos.en(Punto.PUESTO);
    puesto = new Puesto(mapa.centroX(sitioPuesto.columna), mapa.centroZ(sitioPuesto.fila));
    arsenal = numero == 0 ? new Arsenal(this) : null;
    cielo = zona.colorCielo;
    acento = zona.colorAcento;
    necesarias = zona.mecanismosNecesarios;
    if (PUERTA_SIEMPRE_ABIERTA) {
      puertaAbierta = true;
      alturaCompuerta = ALTO_MURO;
    }
    for (Colocacion sitio : diseno.objetos) {
      objetos.add(new Objeto(sitio.tipo, mapa.centroX(sitio.columna), mapa.centroZ(sitio.fila)));
    }
    if (ENEMIGOS_ACTIVOS) {
      int copias = constrain(CANTIDAD_COPIAS_ENEMIGOS, 1, 8);
      for (Colocacion sitio : diseno.patrulla) {
        for (int c = 0; c < copias; c++) ponerEnemigoDesplazado(sitio, c);
      }
    }
    escena = conGraficos ? new EscenaNivel(this) : null;
  }

  void mancharSuelo(Mancha mancha) {
    if (manchas.size() >= efectos3D.maxManchasSuelo) manchas.remove(0);
    manchas.add(mancha);
  }

  void rastrear() {
    ecoHasta = reloj + 3;
    audio.tocar("bobina");
    marcador.titulo("SONDA DE INDUCCIÓN", objetivo(), 1.7);
  }

  Enemigo ponerEnemigo(int tipo, int columna, int fila) {
    return ponerEnemigo(new Colocacion(tipo, columna, fila));
  }

  Enemigo ponerEnemigo(Colocacion ficha) {
    return ponerEnemigoDesplazado(ficha, 0);
  }

  // Permite multiplicar enemigos (CANTIDAD_COPIAS_ENEMIGOS) ubicando copias extra en suelo libre cercano
  Enemigo ponerEnemigoDesplazado(Colocacion ficha, int indiceCopia) {
    float cx = mapa.centroX(ficha.columna), cz = mapa.centroZ(ficha.fila);
    if (indiceCopia > 0) {
      float angulo = indiceCopia * 2.39996; // Ángulo áureo para distribuir copias alrededor
      for (float dist = 26; dist <= 96; dist += 18) {
        float px = cx + cos(angulo) * dist;
        float pz = cz + sin(angulo) * dist;
        if (mapa.libre(px, pz, 18) && dist(px, pz, jugador != null ? jugador.movimiento.x : -9999, jugador != null ? jugador.movimiento.z : -9999) > 65) {
          cx = px;
          cz = pz;
          break;
        }
      }
    }
    Enemigo enemigo = new Enemigo(ficha.tipo, cx, cz,
      ficha.colorCuerpo, ficha.escala, ficha.vidaCustom, ficha.velocidadCustom);
    enemigos.add(enemigo);
    return enemigo;
  }

  boolean espacioActor(Enemigo actor, float x, float z) {
    float ox = actor == null ? jugador.movimiento.x : actor.x;
    float oz = actor == null ? jugador.movimiento.z : actor.z;
    float radio = actor == null ? 17 : actor.radio;
    if (actor != null && dist(x, z, jugador.movimiento.x, jugador.movimiento.z) <
        min(radio + 15, dist(ox, oz, jugador.movimiento.x, jugador.movimiento.z) - 0.001)) return false;
    for (Enemigo otro : enemigos) {
      if (otro == actor || otro.vida <= 0) continue;
      float margen = (otro.radio + radio) * (actor == null ? 0.94 : 0.70);
      if (dist(x, z, otro.x, otro.z) < min(margen, dist(ox, oz, otro.x, otro.z) - 0.001)) return false;
    }
    return true;
  }

  void actualizar(float dt) {
    actualizarEntorno(dt);
    actualizarActores(dt);
    actualizarMision(dt);
  }

  void actualizarEntorno(float dt) {
    float avancePuerta = dt * (puertaAbierta ? 170 : -220);
    alturaCompuerta = constrain(alturaCompuerta + avancePuerta, 0, ALTO_MURO);
    if (arsenal != null) arsenal.actualizar(dt);
    actualizarRefuerzos(dt);
    tiempoRuta -= dt;
    if (tiempoRuta <= 0) {
      mapa.calcularRutas();
      tiempoRuta = 0.20;
    }
  }

  void actualizarActores(float dt) {
    for (Objeto objeto : objetos) objeto.actualizar();
    for (int i = enemigos.size() - 1; i >= 0; i--) {
      Enemigo enemigo = enemigos.get(i);
      if (!enemigo.actualizar(dt)) caidos.add(enemigos.remove(i));
    }
    for (int i = peligros.size() - 1; i >= 0; i--) {
      if (!peligros.get(i).actualizar(dt)) peligros.remove(i);
    }
    for (int i = proyectiles.size() - 1; i >= 0; i--) {
      if (!proyectiles.get(i).actualizar(dt)) proyectiles.remove(i);
    }
  }

  void actualizarMision(float dt) {
    if (fase == ASALTO) {
      esperaOleada -= dt;
      if (esperaOleada <= 0 && !arenaOcupada()) {
        int balas = reabastecerArma();
        if (balas > 0) marcador.defensa("+ " + balas + " MUNICIÓN", 0);
        if (ENEMIGOS_ACTIVOS && oleada < diseno.oleadas.size()) {
          lanzarOleada();
        } else {
          if (!ENEMIGOS_ACTIVOS || !JEFES_ACTIVOS) {
            completarSector();
            return;
          }
          fase = DUELO;
          puesto.liberar();
          proyectiles.clear();
          Colocacion sitioJefe = diseno.puntos.en(Punto.JEFE);
          jefe = new Jefe(numero, mapa.centroX(sitioJefe.columna), mapa.centroZ(sitioJefe.fila), zona);
          enemigos.add(jefe);
          marcador.titulo(jefe.nombre, "Movimiento restaurado · WASD y flechas", 2.8);
          audio.tocar("alarma");
        }
      }
    } else if (fase == DUELO && (jefe == null || jefe.vida <= 0)) {
      completarSector();
    }

    if (zona.tieneAscensor && salidaLista() && !avisoAscensor) {
      avisoAscensor = true;
      audio.tocar("exito");
    }
  }

  void completarSector() {
    fase = SECTOR_LIBRE;
    terminado = true;
    puertaAbierta = true;
    puesto.liberar();
    peligros.clear();
    proyectiles.clear();
    if (zona.tieneAscensor) {
      inicioAscensor = reloj;
      marcador.titulo("ASCENSOR EN MARCHA", "Sigue las luces al final de la cubierta", 2.8);
      audio.tocar("ascensor");
    } else {
      marcador.titulo("SECTOR LIBRE", "Salida al final de la sala", 2.1);
    }
    if (zona.armaDesbloqueadaJefe >= 0) {
      jugador.desbloquear(zona.armaDesbloqueadaJefe);
      if (zona.armaDesbloqueadaJefe == 5) marcador.titulo("AGUIJÓN", "Nueva arma · 6", 1.9);
    }
    if (!zona.tieneAscensor) audio.tocar("exito");
  }

  boolean puestoListo() { return fase == EXPLORACION && puertaAbierta; }

  void ocuparPuesto() {
    if (!puestoListo() || !puesto.cerca()) return;
    puesto.activar();
    fase = ASALTO;
    puertaAbierta = false;
    tiempoRuta = 0;
    if (!ENEMIGOS_SE_MUEVEN || !ARMAS_DE_FUEGO) puesto.liberar();
    if (ENEMIGOS_ACTIVOS && !diseno.oleadas.isEmpty()) lanzarOleada();
  }

  void lanzarOleada() {
    Colocacion[] base = diseno.oleadas.get(oleada);
    int copias = constrain(CANTIDAD_COPIAS_ENEMIGOS, 1, 8);
    if (copias <= 1) {
      grupoActual = base;
    } else {
      grupoActual = new Colocacion[base.length * copias];
      for (int i = 0; i < base.length; i++) {
        for (int c = 0; c < copias; c++) grupoActual[i * copias + c] = base[i];
      }
    }
    siguienteRefuerzo = 0;
    retrasoRefuerzo = 0;
    oleada++;
    esperaOleada = 1.55;

    if (arsenal != null && oleada == 2) {
      arsenal.reventarRejilla(-1);
      arsenal.reventarRejilla(1);
    }
    if (oleada == 2 && zona.armaDesbloqueadaOleada2 >= 0) {
      jugador.desbloquear(zona.armaDesbloqueadaOleada2);
    }

    String aviso = oleada == 1 ? "Puesto fijo · Apunta con el cursor"
      : (oleada == 2 && zona.armaDesbloqueadaOleada2 == 6) ? "Rompealmas equipado · [7]" : "Entran refuerzos";
    marcador.titulo("OLEADA " + oleada + " / " + diseno.oleadas.size(), aviso, 1.55);
    audio.tocar("alarma");
    actualizarRefuerzos(0);
  }

  void actualizarRefuerzos(float dt) {
    if (siguienteRefuerzo >= grupoActual.length) return;
    retrasoRefuerzo -= dt;
    if (retrasoRefuerzo > 0) return;

    int copias = constrain(CANTIDAD_COPIAS_ENEMIGOS, 1, 8);
    Enemigo refuerzo = ponerEnemigoDesplazado(grupoActual[siguienteRefuerzo], siguienteRefuerzo % copias);
    refuerzo.deOleada = true;
    siguienteRefuerzo++;
    retrasoRefuerzo = 0.62 / sqrt(copias);
  }

  int reabastecerArma() {
    Arma arma = jugador.arma();
    int entrega = arma.capacidad * balance.municion.valor;
    int margen = max(0, arma.capacidad * 7 - arma.reserva);
    int recibidas = min(entrega, margen);
    arma.reserva += recibidas;
    return recibidas;
  }

  int enemigosEnArena() {
    int cantidad = grupoActual.length - siguienteRefuerzo;
    for (Enemigo enemigo : enemigos) {
      if (enemigo.deOleada && enemigo.vida > 0) cantidad++;
    }
    return cantidad;
  }

  boolean arenaOcupada() { return enemigosEnArena() > 0; }

  Objeto interaccion() {
    for (Objeto objeto : objetos) {
      if (objeto.tipo >= FUSIBLE && !objeto.usado && objeto.cerca() &&
          (objeto.tipo != SALIDA || salidaLista())) return objeto;
    }
    return null;
  }

  void interactuar() {
    if (puestoListo() && puesto.cerca()) {
      ocuparPuesto();
      return;
    }
    Objeto objeto = interaccion();
    if (objeto == null) return;
    if (objeto.tipo == PIEZA) {
      piezaRecogida = objeto.usado = true;
      audio.tocar("objeto");
      marcador.titulo(zona.nombrePieza, "Guardado en el inventario", 1.4);
      return;
    }
    if (!piezaRecogida && objeto.tipo != SALIDA) {
      marcador.titulo("FALTA UN COMPONENTE", zona.nombrePieza + " · H para rastrear", 1.6);
      return;
    }
    objeto.usado = true;
    if (objeto.tipo == SALIDA) {
      if (numero >= 2) {
        audio.tocar("exito");
        partida.cambiarEstado(VICTORIA);
      } else {
        jugador.vida = min(VIDA_INICIAL, jugador.vida + VIDA_AL_CAMBIAR_ZONA);
        partida.cargarNivel(numero + 1);
      }
      return;
    }
    tareas++;
    audio.tocar("objeto");
    if (tareas == necesarias) {
      puertaAbierta = true;
      if (zona.armaDesbloqueadaMision >= 0) jugador.desbloquear(zona.armaDesbloqueadaMision);
      if (arsenal != null) arsenal.activarEmergencia();
    }
  }

  float avanceAscensor() {
    return terminado ? constrain((reloj - inicioAscensor) / 3.2, 0, 1) : 0;
  }

  boolean salidaLista() {
    return terminado && (!zona.tieneAscensor || avanceAscensor() >= 1);
  }

  String objetivo() {
    if (terminado) {
      if (!zona.tieneAscensor) return "Avanza a la salida marcada.";
      return salidaLista() ? "Sube al ascensor." : "El ascensor está subiendo.";
    }
    if (fase == DUELO) return "Derrota a " + jefe.nombre + ".";
    if (fase == ASALTO) return "Oleada " + oleada + "/" + diseno.oleadas.size() + "  ·  Restan " + enemigosEnArena();
    if (puertaAbierta) return "Cruza la compuerta y activa el puesto.";
    if (!piezaRecogida) return "Busca " + zona.nombrePieza.toLowerCase() + ". H para rastrear.";
    return zona.misionZona + (necesarias > 1 ? "  " + tareas + "/" + necesarias : "");
  }
}

class MapaNivel {
  final Nivel nivel;
  final String[] plano;
  final EstiloCelda[][] estilos;
  final int[][] rutas;
  final int[] colaRutas;
  final int[] pasoColumna = {1, 0, -1, 0};
  final int[] pasoFila = {0, 1, 0, -1};
  final Mobiliario mobiliario;

  MapaNivel(Nivel nivel, boolean conGraficos) {
    this.nivel = nivel;
    plano = nivel.diseno.plano;
    estilos = nivel.diseno.estilos;
    rutas = new int[plano.length][plano[0].length()];
    colaRutas = new int[plano.length * plano[0].length()];
    mobiliario = new Mobiliario(this, conGraficos);
  }

  EstiloCelda estilo(int c, int f) {
    if (estilos == null || f < 0 || f >= estilos.length || c < 0 || c >= estilos[f].length) return null;
    return estilos[f][c];
  }

  boolean bajoReja(float x, float z) { return obstaculo(x, z, 'T'); }
  float apoyo(float x, float z) { return obstaculo(x, z, 'J') ? 25 : 0; }

  boolean obstaculo(float x, float z, char tipo) {
    int c = col(x), f = fila(z);
    return abs(z - centroZ(f)) < CELDA * 0.5 + 16 && baldosa(c, f) == tipo && abs(x - centroX(c)) < 21;
  }

  boolean pasoJugador(float x, float z) {
    return libre(x, z, 17) && (apoyo(x, z) == 0 || jugador.movimiento.elevacion >= 25)
      && (!bajoReja(x, z) || jugador.movimiento.desliz > 0);
  }

  float centroX(int columna) { return columna * CELDA; }
  float centroZ(int fila) { return -fila * CELDA; }
  int col(float x) { return floor(x / CELDA + 0.5); }
  int fila(float z) { return floor(-z / CELDA + 0.5); }

  char baldosa(int c, int f) {
    if (f < 0 || f >= plano.length || c < 0 || c >= plano[0].length()) return '#';
    char tile = plano[f].charAt(c);
    return nivel.arsenal == null ? tile : nivel.arsenal.resolver(tile, c, f);
  }

  int alturaTecho(int fila) {
    if (nivel.zona.esZonaExterior || nivel.zona.alturaTechoNormal <= 0) return 0;
    if (fila >= 9 && fila <= 18) return nivel.zona.alturaTechoArena;
    return nivel.zona.alturaTechoNormal;
  }

  int alturaMuroEn(int c, int f) {
    EstiloCelda e = estilo(c, f);
    if (e != null && e.alturaPared > 0) return round(e.alturaPared);
    return nivel.zona.alturaPared;
  }

  int alturaBloque(char baldosa) {
    if (baldosa == '#') return nivel.zona.alturaPared;
    if (baldosa == '|' && !nivel.puertaAbierta) return ALTO_MURO;
    if (baldosa == 'x') return 48;
    if (baldosa == 'd') return 49;
    if (baldosa == 'm') return 26;
    if (baldosa == 's' || baldosa == 'g') return ALTO_MURO;
    return 0;
  }

  boolean libre(float x, float z, float radio) {
    for (int c = col(x - radio); c <= col(x + radio); c++) {
      for (int f = fila(z + radio); f <= fila(z - radio); f++) {
        char t = baldosa(c, f);
        CasillaMuebles muebles = mobiliario.en(c, f);
        if (muebles != null && muebles.toca(x, z, radio)) return false;
        if (t == 'm') {
          float dx = max(0, abs(x - centroX(c)) - 32), dz = max(0, abs(z - centroZ(f)) - 34);
          if (dx * dx + dz * dz <= radio * radio) return false;
        } else if (alturaBloque(t) > 0) return false;
      }
    }
    return true;
  }

  void calcularRutas() {
    for (int[] fila : rutas) java.util.Arrays.fill(fila, 999);
    int ancho = plano[0].length();
    int inicio = 0, fin = 0;
    int c = constrain(col(jugador.movimiento.x), 0, ancho - 1);
    int f = constrain(fila(jugador.movimiento.z), 0, plano.length - 1);
    rutas[f][c] = 0;
    colaRutas[fin++] = f * ancho + c;
    while (inicio < fin) {
      int celda = colaRutas[inicio++];
      c = celda % ancho;
      f = celda / ancho;
      for (int i = 0; i < 4; i++) {
        int a = c + pasoColumna[i], b = f + pasoFila[i];
        if (b < 0 || b >= plano.length || a < 0 || a >= ancho) continue;
        char casilla = baldosa(a, b);
        if (alturaBloque(casilla) == 0 && casilla != CASILLA_CON_MUEBLE && rutas[b][a] == 999) {
          rutas[b][a] = rutas[f][c] + 1;
          colaRutas[fin++] = b * ancho + a;
        }
      }
    }
  }

  PVector destino(Enemigo enemigo) {
    int c = constrain(col(enemigo.x), 0, plano[0].length() - 1);
    int f = constrain(fila(enemigo.z), 0, plano.length - 1);
    if (rutas[f][c] == 999 && baldosa(c, f) != CASILLA_CON_MUEBLE) return null;
    if (rutas[f][c] == 0 || visible(enemigo.x, enemigo.z, jugador.movimiento.x, jugador.movimiento.z, enemigo.radio + 1)) {
      return new PVector(jugador.movimiento.x, jugador.movimiento.z);
    }
    for (int i = 0; i < 4; i++) {
      int a = c + pasoColumna[i], b = f + pasoFila[i];
      if (b < 0 || b >= plano.length || a < 0 || a >= plano[0].length()) continue;
      if (rutas[b][a] < rutas[f][c] && (rutas[f][c] != 999 ||
          visible(enemigo.x, enemigo.z, centroX(a), centroZ(b), enemigo.radio))) {
        return new PVector(centroX(a), centroZ(b));
      }
    }
    return null;
  }

  boolean veJugador(Enemigo e) {
    float y = -e.altoVisible() * 0.8 - e.alzada;
    PVector dir = new PVector(jugador.movimiento.x - e.x, jugador.movimiento.ojo() - y, jugador.movimiento.z - e.z);
    float d = dir.mag();
    if (d < 0.01) return true;
    dir.div(d);
    return distanciaEscena(new Rayo(e.x, y, e.z, dir.x, dir.y, dir.z), d) >= d - 0.01;
  }

  boolean visible(float x1, float z1, float x2, float z2, float radio) {
    int pasos = max(1, ceil(dist(x1, z1, x2, z2) / 12));
    for (int i = 1; i <= pasos; i++) {
      float t = i / float(pasos);
      if (!libre(lerp(x1, x2, t), lerp(z1, z2, t), radio)) return false;
    }
    return true;
  }

  float distanciaEscena(Rayo rayo, float alcance) {
    float tope = alcance;
    if (rayo.dy > 0.00001) tope = min(tope, max(0, -rayo.y / rayo.dy));
    int c = col(rayo.x), f = fila(rayo.z);
    int dc = rayo.dx > 0 ? 1 : -1, df = rayo.dz < 0 ? 1 : -1;
    float pasoX = abs(rayo.dx) < 0.00001 ? Float.POSITIVE_INFINITY : CELDA / abs(rayo.dx);
    float pasoZ = abs(rayo.dz) < 0.00001 ? Float.POSITIVE_INFINITY : CELDA / abs(rayo.dz);
    float proxX = Float.isInfinite(pasoX) ? pasoX : (centroX(c) + dc * CELDA * 0.5 - rayo.x) / rayo.dx;
    float proxZ = Float.isInfinite(pasoZ) ? pasoZ : (centroZ(f) - df * CELDA * 0.5 - rayo.z) / rayo.dz;
    float desde = 0;
    while (desde < tope) {
      float hasta = min(tope, min(proxX, proxZ));
      int techo = alturaTecho(f);
      if (techo > 0 && rayo.dy < 0) {
        float contacto = max(desde, (-techo - rayo.y) / rayo.dy);
        if (contacto < hasta) return contacto;
      }

      char baldosaActual = baldosa(c, f);
      int alto = baldosaActual == '#' ? alturaMuroEn(c, f) : alturaBloque(baldosaActual);
      CasillaMuebles muebles = mobiliario.en(c, f);
      float golpe = muebles == null ? hasta : muebles.impacto(rayo, hasta);
      if (baldosaActual == 'J' || baldosaActual == 'T') {
        float barrera = rayo.distanciaCaja(centroX(c), baldosaActual == 'J' ? -12.5 : -79,
          centroZ(f), 5, baldosaActual == 'J' ? 12.5 : 33, CELDA * 0.5);
        golpe = min(golpe, barrera);
      } else if (baldosaActual == 'm') {
        float camilla = rayo.distanciaCaja(centroX(c), -13, centroZ(f), 32, 13, 34);
        golpe = min(golpe, camilla);
      } else if (alto > 0) {
        float entrada = desde;
        if (rayo.y + rayo.dy * entrada < -alto) {
          entrada = rayo.dy > 0 ? (-alto - rayo.y) / rayo.dy : Float.POSITIVE_INFINITY;
        }
        golpe = min(golpe, entrada);
      }
      if (golpe < hasta) return golpe;
      if (hasta >= tope) break;
      boolean cruzaX = proxX <= proxZ, cruzaZ = proxZ <= proxX;
      if (cruzaX) { c += dc; proxX += pasoX; }
      if (cruzaZ) { f += df; proxZ += pasoZ; }
      desde = hasta;
    }
    return tope;
  }
}

class Arsenal {
  final Nivel nivel;
  final boolean[] rejillas = new boolean[2];
  final float[] caidaRejilla = new float[2];
  final boolean[] coberturas = new boolean[2];
  boolean emergencia, golpeConducto;
  float destello, aparicion, arranque;

  Arsenal(Nivel nivel) { this.nivel = nivel; }

  char resolver(char tile, int columna, int fila) {
    if (tile == 's' && emergencia) return '.';
    if (tile == 'g' && rejillas[columna < 7 ? 0 : 1]) return '.';
    if (tile == 'd' && coberturas[columna < 7 ? 0 : 1]) return '.';
    return tile;
  }

  void actualizar(float dt) {
    if (emergencia) arranque = min(3, arranque + dt);
    destello = max(0, destello - dt);
    for (int i = 0; i < 2; i++) {
      if (caidaRejilla[i] > 0) {
        caidaRejilla[i] = max(0, caidaRejilla[i] - dt);
        if (caidaRejilla[i] == 0) {
          rejillas[i] = true;
          nivel.tiempoRuta = 0;
        }
      }
    }
    if (!golpeConducto &&
        dist(jugador.movimiento.x, jugador.movimiento.z, nivel.mapa.centroX(5), nivel.mapa.centroZ(3)) < 118) {
      golpeConducto = true;
      aparicion = 0.48;
      audio.tocar("rejilla");
      agregarImpacto(nivel.mapa.centroX(4) + 42, -45, nivel.mapa.centroZ(3), #BA9A74, 5);
    } else if (aparicion > 0) {
      aparicion -= dt;
      if (aparicion <= 0 && nivel.fase == EXPLORACION && ENEMIGOS_ACTIVOS) {
        nivel.ponerEnemigo(0, 5, 5);
        nivel.ponerEnemigo(0, 6, 6);
      }
    }
  }

  void activarEmergencia() {
    emergencia = true;
    destello = 0.65;
    nivel.tiempoRuta = 0;
    marcador.titulo("LUZ DE EMERGENCIA", "Atajo abierto en el lado este", 2.8);
    audio.tocar("cortocircuito");
    agregarImpacto(nivel.mapa.centroX(4), -75, nivel.mapa.centroZ(5), #EDD085, 17);
  }

  void reventarRejilla(int lado) {
    int indice = lado < 0 ? 0 : 1;
    if (rejillas[indice] || caidaRejilla[indice] > 0) return;
    if (REJILLAS_CAEN) {
      caidaRejilla[indice] = max(0.05, efectos3D.segundosCaidaRejilla);
      destello = 0.24;
      marcador.sacudida = 0.08;
      audio.tocar("cortocircuito");
      return;
    }
    rejillas[indice] = true;
    nivel.tiempoRuta = 0;
  }

  float posicionCaida(int indice) {
    float seg = max(0.05, efectos3D.segundosCaidaRejilla);
    float avance = caidaRejilla[indice] <= 0 ? 1 : 1 - caidaRejilla[indice] / seg;
    return avance * avance * (3 - 2 * avance);
  }

  boolean embestirCobertura(float x, float z, float dx, float dz, float radio, float avance) {
    float largo = sqrt(dx * dx + dz * dz);
    if (largo < 0.01) return false;
    float nx = dx / largo, nz = dz / largo;
    float metaX = x + nx * avance, metaZ = z + nz * avance;
    for (int i = 0; i < 2; i++) {
      if (coberturas[i]) continue;
      float cx = nivel.mapa.centroX(i == 0 ? 6 : 8), cz = nivel.mapa.centroZ(13);
      float frente = (cx - x) * nx + (cz - z) * nz;
      if (frente <= 0 || abs(metaX - cx) >= CELDA * 0.5 + radio ||
          abs(metaZ - cz) >= CELDA * 0.5 + radio) continue;
      coberturas[i] = true;
      nivel.tiempoRuta = 0;
      destello = 0.21;
      romper(cx, -23, cz, #EDB380);
      return true;
    }
    return false;
  }

  void romper(float x, float y, float z, int tono) {
    for (int i = 0; i < efectos3D.cantidadCascotes; i++) efectos.add(new Cascote(x, y, z));
    agregarImpacto(x, y, z, tono, 24);
    audio.tocar("rotura");
  }

  void dibujar() {
    if (nivel.zona.tieneConductos) dibujarConductos();
    if (nivel.zona.tieneTaller)    dibujarTaller();
    dibujarPasarelas();
    for (int i = 0; i < 2; i++) dibujarCobertura(i);
  }

  void dibujarConductos() {
    float x = nivel.mapa.centroX(5), z = nivel.mapa.centroZ(3);
    luzCaja(x - 42, -52, z, 5, 58, 62, #49464D);
    for (int i = -3; i <= 3; i++) {
      luzCaja(x - 38, -54 + i * 7, z, 4, 2, 49, #857375);
    }
    for (int i = 1; i < 6; i++) {
      float pz = nivel.mapa.centroZ(i);
      luzCaja(x - 27, -94, pz, 13, 13, CELDA, #58474B);
      luzCaja(x - 27, -94, pz, 17, 17, 9, #8A5D51);
    }
  }

  void dibujarTaller() {
    float x = nivel.mapa.centroX(4), z = nivel.mapa.centroZ(5);
    luzCaja(x, -53, z, 45, 12, 52, #55525A);
    for (int lado = -1; lado <= 1; lado += 2) {
      pushMatrix();
      translate(x + lado * 16, -93, z);
      rotateZ(lado * (0.66 + sin(reloj * 2.4 + lado) * 0.39));
      luzCaja(0, 6, 0, 13, 22, 14, #655462);
      translate(0, 18, 0);
      rotateZ(-lado * 0.68);
      luzCaja(0, 8, 0, 9, 23, 10, #AA725B);
      luzCaja(0, 19, 0, 14, 6, 6, #B5414A);
      popMatrix();
    }
    float t = (reloj * 2.7) % 1;
    if (t < 0.52 || destello > 0) {
      for (int i = 0; i < 7; i++) {
        float a = i * TWO_PI / 7;
        luzCaja(x + cos(a) * t * 42, -66 + t * 30, z + sin(a) * t * 34, 2, 2, 2, #FFC77E);
      }
    }
    float s = nivel.mapa.centroX(9), paso = nivel.mapa.centroZ(4);
    if (!emergencia) luzCaja(s, -55, paso, 80, 109, 80, #4B4C55);
    luzCaja(s, -100, paso - 43, 60, 8, 8, emergencia ? #79CA9F : #9B3038);
    if (emergencia) {
      for (int i = 0; i < 4; i++) {
        luzCaja(s - 75 + i * 18, -0.7, nivel.mapa.centroZ(6), 8, 1, 16, #AC6551);
      }
    }
  }

  void dibujarPasarelas() {
    float z = nivel.mapa.centroZ(11);
    for (int i = -1; i <= 1; i++) {
      float x = nivel.mapa.centroX(7 + i * 2);
      int reja = i < 0 ? 0 : 1;
      float descenso = i == 0 ? 0 : posicionCaida(reja);
      boolean abierta = i == 0 || rejillas[reja];
      int tono = abierta ? #BF5B54 : #5D6270;
      luzCaja(x, -103, z + 45, 66, 9, 11, tono);
      luzCaja(x, -1.2, z + 44, 69, 1, 10, tono);
      for (int lado = -1; lado <= 1; lado += 2) {
        luzCaja(x + lado * 38, -51, z + 44, 6, 98, 8, tono);
      }
      if (!abierta) {
        if (caidaRejilla[reja] > 0) {
          float yReja = -54 + descenso * 112;
          luzCaja(x, yReja, z + 12, 79, 105, 8, efectos3D.colorRejilla);
          if (destello > 0) luzCaja(x, yReja, z + 8, 81, 107, 3, efectos3D.colorDestelloRejilla);
        } else {
          for (int v = -3; v <= 3; v++) luzCaja(x + v * 10, -54, z + 12, 5, 105, 8, efectos3D.colorRejilla);
          for (int v = 1; v <= 3; v++) luzCaja(x, -v * 27, z + 9, 79, 5, 9, #554C58);
        }
      } else if (i != 0) {
        for (int v = 0; v < 4; v++) luzCaja(x - 24 + v * 14, -3, z + 18, 8, 6, 13, #666370);
      }
    }
  }

  void dibujarCobertura(int i) {
    float x = nivel.mapa.centroX(i == 0 ? 6 : 8), z = nivel.mapa.centroZ(13);
    if (!coberturas[i]) {
      luzCaja(x, -24.5, z, 81, 49, 81, #635052);
      for (int k = -2; k <= 2; k++) luzCaja(x + k * 14, -44, z + 41, 5, 8, 2, #D88C67);
      return;
    }
    for (int k = 0; k < 6; k++) {
      luzCaja(x + k * 11 - 27, -2, z + k * 17 % 31 - 15, 12, 4, 13, #695259);
    }
    if (dist(jugador.movimiento.x, jugador.movimiento.z, x, z) < 555) {
      for (int k = 0; k < 5; k++) {
        float altura = (reloj * 14 + k * 11) % 50;
        luzCaja(x + sin(reloj + k) * 11, -altura, z + k * 2, 5, 4, 5, #655760);
      }
    }
  }
}

class CombateNivel {
  final Nivel nivel;
  final MapaNivel mapa;

  CombateNivel(Nivel nivel) {
    this.nivel = nivel;
    mapa = nivel.mapa;
  }

  void dispararRayo(float giro, float angulo, float alcance, int dano, int impactos, boolean mostrar, boolean explosivo) {
    Rayo rayo = new Rayo(jugador.movimiento.x, jugador.movimiento.ojo(), jugador.movimiento.z,
      sin(giro) * cos(angulo), sin(angulo), -cos(giro) * cos(angulo));
    float muro = mapa.distanciaEscena(rayo, alcance);
    float tope = muro;
    ArrayList<Impacto> lista = new ArrayList<Impacto>();
    for (Enemigo e : nivel.enemigos) {
      Impacto impacto = impactoActor(e, rayo, muro);
      if (impacto != null) lista.add(impacto);
    }
    for (Proyectil p : nivel.proyectiles) {
      if (p.vida <= 0 || p.devuelto) continue;
      float t = rayo.distanciaEsfera(p.x, p.y, p.z, p.radio());
      if (t < muro) lista.add(new Impacto(t, CUERPO, null, p));
    }
    lista.sort((a, b) -> Float.compare(a.distancia, b.distancia));
    Enemigo directo = null;
    int restantes = impactos;
    for (Impacto impacto : lista) {
      float t = impacto.distancia;
      float x = rayo.x + rayo.dx * t, y = rayo.y + rayo.dy * t, z = rayo.z + rayo.dz * t;
      if (impacto.proyectil != null) {
        impacto.proyectil.vida = 0;
        agregarImpacto(x, y, z, efectos3D.colorChispasOrbe, 11);
        tope = t;
        break;
      }
      Enemigo e = impacto.enemigo;
      e.recibirZona(dano, impacto.zona);
      directo = e;
      if (e.tipo == 2 || e.tipo == 4) agregarImpacto(x, y, z, #F996B0, 5);
      if (e.vida > 0) rociar(x, y, z, rayo.dx, rayo.dz, false);
      sangreTrasImpacto(x, y, z, rayo);
      if (--restantes == 0) {
        tope = t;
        break;
      }
    }

    float x = rayo.x + rayo.dx * tope, y = rayo.y + rayo.dy * tope, z = rayo.z + rayo.dz * tope;
    if (explosivo) {
      explosion(x - rayo.dx * 2, y - rayo.dy * 2, z - rayo.dz * 2,
        efectos3D.radioExplosion, efectos3D.danoExplosion, directo, efectos3D.colorExplosion);
    } else if (mostrar && tope == muro && muro < alcance) {
      int chispa = efectos3D.colorChispasPared != DEFAULT ? efectos3D.colorChispasPared : nivel.acento;
      agregarImpacto(x, y, z, chispa, 5);
    }
    if (mostrar) efectos.add(new Trazo(x, y, z, impactos > 1 || explosivo));
  }

  Impacto impactoActor(Enemigo e, Rayo rayo, float limite) {
    float ancho = e.alto * 0.79;
    if (e.vida <= 0 || rayo.distanciaCaja(e.x, -e.alzada - e.alto * 0.47,
        e.z, ancho, e.alto * 0.69, ancho) >= limite) return null;
    e.cuerpo.posar(e);
    return e.cuerpo.impacto(e, rayo, limite);
  }

  void explosion(float x, float y, float z, float radio, int dano, Enemigo directo, int tono) {
    efectos.add(new OndaImpacto(x, y, z, radio, tono));
    agregarImpacto(x, y, z, tono, 22);
    marcador.sacudida = max(marcador.sacudida, 0.13);
    for (Enemigo e : nivel.enemigos) {
      if (e == directo || e.vida <= 0) continue;
      float dx = e.x - x, dy = -e.altoVisible() * 0.58 - e.alzada - y, dz = e.z - z;
      float distancia = sqrt(dx * dx + dy * dy + dz * dz);
      if (distancia >= radio) continue;
      if (distancia > 0.01) {
        Rayo trayectoria = new Rayo(x, y, z, dx / distancia, dy / distancia, dz / distancia);
        if (mapa.distanciaEscena(trayectoria, distancia) < distancia - 0.01) continue;
      }
      e.recibir(max(1, round(dano * (1 - distancia / radio))));
    }
  }
}

class Rayo {
  final float x, y, z, dx, dy, dz;

  Rayo(float x, float y, float z, float dx, float dy, float dz) {
    this.x = x; this.y = y; this.z = z;
    this.dx = dx; this.dy = dy; this.dz = dz;
  }

  float distanciaCaja(float cx, float cy, float cz, float hx, float hy, float hz) {
    float tx = x - cx, ty = y - cy, tz = z - cz;
    if ((abs(dx) < 0.00001 && abs(tx) > hx) ||
        (abs(dy) < 0.00001 && abs(ty) > hy) ||
        (abs(dz) < 0.00001 && abs(tz) > hz)) return Float.POSITIVE_INFINITY;
    float a = abs(dx) < 0.00001 ? Float.NEGATIVE_INFINITY : (-hx - tx) / dx;
    float b = abs(dx) < 0.00001 ? Float.POSITIVE_INFINITY : (hx - tx) / dx;
    float c = abs(dy) < 0.00001 ? Float.NEGATIVE_INFINITY : (-hy - ty) / dy;
    float d = abs(dy) < 0.00001 ? Float.POSITIVE_INFINITY : (hy - ty) / dy;
    float e = abs(dz) < 0.00001 ? Float.NEGATIVE_INFINITY : (-hz - tz) / dz;
    float f = abs(dz) < 0.00001 ? Float.POSITIVE_INFINITY : (hz - tz) / dz;
    float entrada = max(0, max(min(a, b), max(min(c, d), min(e, f))));
    float salida = min(max(a, b), min(max(c, d), max(e, f)));
    return entrada <= salida ? entrada : Float.POSITIVE_INFINITY;
  }

  float distanciaEsfera(float cx, float cy, float cz, float radio) {
    float px = x - cx, py = y - cy, pz = z - cz;
    float b = px * dx + py * dy + pz * dz;
    float c = px * px + py * py + pz * pz - radio * radio;
    if (c <= 0) return 0;
    float discriminante = b * b - c;
    return b < 0 && discriminante >= 0 ? -b - sqrt(discriminante) : Float.POSITIVE_INFINITY;
  }
}

class Impacto {
  final float distancia;
  final int zona;
  final Enemigo enemigo;
  final Proyectil proyectil;

  Impacto(float distancia, int zona, Enemigo enemigo, Proyectil proyectil) {
    this.distancia = distancia;
    this.zona = zona;
    this.enemigo = enemigo;
    this.proyectil = proyectil;
  }
}

class Puesto {
  final float x, z;
  float miraX, miraY;
  boolean activo;

  Puesto(float x, float z) { this.x = x; this.z = z; }

  void activar() {
    activo = true;
    disparoRaton = false;
    apuntar(width * 0.5, height * 0.5);
    jugador.colocar(x, z);
    jugador.vida = min(VIDA_INICIAL, jugador.vida + 25);
    jugador.destello = 0;
    jugador.arma().reserva = max(jugador.arma().reserva, jugador.arma().capacidad * 3);
  }

  void liberar() {
    activo = false;
    disparoRaton = false;
  }

  void apuntar(float mx, float my) {
    miraX = constrain(mx, 12, max(12, width - 12));
    miraY = constrain(my, 12, max(12, height - 12));
  }

  void moverMira(float dt) {
    float escala = VELOCIDAD_MIRA * dt;
    apuntar(miraX + ejeFlechas(LEFT, RIGHT) * escala, miraY + ejeFlechas(UP, DOWN) * escala);
  }

  boolean cerca() { return dist(x, z, jugador.movimiento.x, jugador.movimiento.z) < 34; }

  PVector angulos() {
    float escala = 2 * tan(jugador.movimiento.campoVisual() * 0.5) / max(1, height);
    float horizontal = (miraX - width * 0.5) * escala;
    float vertical = (miraY - height * 0.5) * escala;
    float s = sin(jugador.movimiento.giro), c = cos(jugador.movimiento.giro);
    float p = sin(jugador.movimiento.inclinacion), q = cos(jugador.movimiento.inclinacion);
    float dx = s * q + c * horizontal - s * p * vertical;
    float dz = -c * q + s * horizontal + c * p * vertical;
    float dy = p + q * vertical;
    return new PVector(atan2(dx, -dz), atan2(dy, sqrt(dx * dx + dz * dz)));
  }

  void dibujar(boolean listo) {
    int tono = activo ? efectos3D.colorPuestoActivo : listo ? efectos3D.colorPuestoListo : efectos3D.colorPuestoInactivo;
    for (int i = -1; i <= 1; i += 2) {
      luzCaja(x + i * 29, -2, z, 3, 3, 54, tono);
      luzCaja(x, -2, z + i * 29, 54, 3, 3, tono);
      luzCaja(x + i * 29, -24, z - 35, 6, 48, 6, #3D4652);
      luzCaja(x + i * 29, -47, z - 35, 8, 5, 8, tono);
    }
  }
}

int ejeFlechas(int negativa, int positiva) {
  return (teclas.contains(positiva) ? 1 : 0) - (teclas.contains(negativa) ? 1 : 0);
}

class Objeto {
  final int tipo;
  final float x, z;
  boolean usado;

  Objeto(int tipo, float x, float z) {
    this.tipo = tipo;
    this.x = x;
    this.z = z;
  }

  boolean cerca() { return dist(x, z, jugador.movimiento.x, jugador.movimiento.z) < 54; }

  void actualizar() {
    if (usado || tipo >= FUSIBLE || !cerca()) return;
    if (tipo == SALUD && jugador.vida == VIDA_INICIAL) return;
    if (tipo == SALUD) jugador.vida = min(VIDA_INICIAL, jugador.vida + 30);
    if (tipo == MUNICION) {
      for (Arma arma : jugador.armas) {
        if (arma.disponible) arma.reserva = min(arma.capacidad * 7, arma.reserva + arma.capacidad * 2);
      }
    }
    if (tipo == ESCUDO) {
      jugador.escudo = 18;
      jugador.energiaEscudo = ENERGIA_ESCUDO;
    }
    if (tipo == ACELERADOR) jugador.aceleracion = 15;
    usado = true;
    audio.tocar("objeto");
  }

  String nombre() {
    switch (tipo) {
      case PIEZA: return "Recoger " + nivel.zona.nombrePieza.toLowerCase();
      case FUSIBLE: case GENERADOR: case CONSOLA: return nivel.zona.nombreMecanismo;
      case SALIDA: return nivel.zona.tieneAscensor ? "Subir al ascensor" : "Ir al siguiente sector";
    }
    return "";
  }

  void dibujar() {
    if (usado && (tipo < FUSIBLE || tipo == PIEZA)) return;
    if (tipo == SALIDA && (!nivel.salidaLista() || nivel.zona.tieneAscensor)) return;
    if (tipo == FUSIBLE || tipo == GENERADOR || tipo == CONSOLA) {
      tablero();
      return;
    }
    if (tipo == PIEZA) {
      nivel.escena.utileria.dibujarPieza(x, z);
      return;
    }
    if (tipo < FUSIBLE) {
      nivel.escena.suministros.dibujar(tipo, x, z);
      return;
    }
    luzCaja(x, -22, z, 34, 43, 20, #394944);
    luzCaja(x, -22, z, 22, 9, 23, #75E3B2);
  }

  void tablero() {
    pushMatrix();
    translate(x, 0, z);
    luzCaja(0, -3, 0, 40, 6, 29, #494649);
    luzCaja(0, -17, -2, 27, 29, 17, #555451);
    pushMatrix();
    translate(0, -34, 0);
    rotateX(-0.50);
    luzCaja(0, 0, 0, 43, 7, 29, #6D665C);
    luzCaja(-8, -4, -1, 17, 1, 16, #282B2D);
    for (int i = 0; i < 7; i++) {
      float a = PI + i * PI / 6;
      luzCaja(-8 + cos(a) * 6, -5, -1 + sin(a) * 6, 1, 1, 1, #BEAF8E);
    }
    pushMatrix();
    translate(-8, -5.6, -1);
    rotateY(usado ? 0.6 + 0.12 * sin(reloj * 4) : -0.85);
    luzCaja(0, 0, -2.5, 1, 1, 6, #DF9E74);
    popMatrix();
    for (int i = 0; i < 2; i++) {
      luzCaja(6 + i * 7, -5, 3, 4, 4, 9, #B2A38D);
      luzCaja(6 + i * 7, -7, 3, 2, 1, 6, usado ? #83CDB4 : #D07E64);
    }
    popMatrix();
    popMatrix();
  }
}
