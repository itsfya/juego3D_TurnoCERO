// ============================================================================
// MOTOR DE ACTORES, COMBATE DEL JUGADOR, RELIEVE 3D Y EFECTOS TEMPORALES
// ============================================================================

class Jugador {
  final Movilidad movimiento = new Movilidad();
  float destello, escudo, aceleracion;
  float energiaEscudo = ENERGIA_ESCUDO, bloqueo, ventanaParry, recargaParry;
  float martillo, cadenaHasta, contraHasta;
  int comboMartillo, seleccion;
  int vida = VIDA_INICIAL;
  final Arma[] armas = crearArmas();

  Jugador() {
    armas[0].disponible = true;
    if (TODAS_LAS_ARMAS) {
      for (Arma a : armas) a.disponible = true;
    }
  }

  void colocar(float px, float pz) {
    movimiento.colocar(px, pz);
    martillo = cadenaHasta = contraHasta = ventanaParry = 0;
  }

  void actualizar(float dt) {
    destello = max(0, destello - dt);
    escudo = max(0, escudo - dt);
    aceleracion = max(0, aceleracion - dt);
    bloqueo = max(0, bloqueo - dt);
    ventanaParry = max(0, ventanaParry - dt);
    recargaParry = max(0, recargaParry - dt);
    martillo = max(0, martillo - dt);
    if (bloqueo == 0 && REGENERACION_ESCUDO > 0) energiaEscudo = min(ENERGIA_ESCUDO, energiaEscudo + dt * REGENERACION_ESCUDO);
    for (Arma arma : armas) arma.actualizar(dt);

    movimiento.actualizar(dt);
    boolean gatilloContinuo = teclas.contains(KeyEvent.VK_SPACE) || disparoRaton || controles.disparoMandoActivo;
    if (ARMAS_DE_FUEGO && DISPARO_AUTOMATICO && gatilloContinuo) {
      arma().disparar(seleccion);
    }
  }

  // Dibuja el modelo 3D articulado del jugador cuando se usa Cámara en 3ª Persona u Orbital (F3)
  void dibujarAvatar3D() {
    pushStyle();
    pushMatrix();
    float bob = abs(sin(movimiento.paso * 0.5)) * 2.2;
    float agachado = sin(PI * constrain(movimiento.desliz / TIEMPO_DESLIZ, 0, 1)) * 18;
    translate(movimiento.x, -movimiento.elevacion + agachado, movimiento.z);
    rotateY(-movimiento.giro + PI);

    float marcha = sin(movimiento.paso * 0.5) * (abs(movimiento.vx) + abs(movimiento.vz) > 4 ? 0.52 : 0);
    int colorAbrigo = ventanaParry > 0 ? #3A6B88 : #2B2D35;
    int colorArmadura = #4B5059;
    int colorVisor = contraHasta > reloj ? #75E3B2 : #E04848;

    // Piernas articuladas
    for (int lado = -1; lado <= 1; lado += 2) {
      pushMatrix();
      translate(lado * 5.5, -24, 0);
      rotateX(lado * marcha);
      luzCaja(0, 11, 0, 6.5, 22, 7.5, #1D2026);
      popMatrix();
    }
    // Torso, gabardina táctica y hombreras
    luzCaja(0, -37 + bob * 0.4, 0, 18, 24, 11, colorAbrigo);
    luzCaja(0, -40 + bob * 0.4, 0, 22, 9, 13, colorArmadura);
    // Cabeza con casco industrial y visor emisivo
    pushMatrix();
    translate(0, -54 + bob * 0.5, 0);
    rotateX(-movimiento.inclinacion * 0.65);
    luzCaja(0, 0, 0, 12, 11, 12, #363A42);
    luzCaja(0, -4.5, 0, 14.5, 4, 14.5, #252830);
    luzCaja(0, 0, 6.2, 8.5, 2.6, 1.5, colorVisor);
    popMatrix();

    // Brazo derecho y arma equipada en 3D
    pushMatrix();
    translate(10.5, -41 + bob * 0.4, 3);
    rotateX(-movimiento.inclinacion * 0.75 + (martillo > 0 ? -0.9 : 0));
    luzCaja(0, 0, 6, 5, 5.5, 14, colorArmadura);
    int acentoArma = TINTE_ARMA_MANO != DEFAULT ? TINTE_ARMA_MANO : configArmas.luces[seleccion];
    luzCaja(0, -1, 16, 4.2, 5.2, 18, #20232B);
    luzCaja(0, -2.8, 17, 2.4, 1.6, 14, acentoArma);
    popMatrix();

    // Halo de escudo cuando el parry está activo
    if (ventanaParry > 0) {
      noFill();
      stroke(#6AE8FF, 190);
      strokeWeight(2);
      pushMatrix();
      translate(0, -36, 0);
      rotateX(HALF_PI);
      ellipse(0, 0, 42, 42);
      popMatrix();
    }
    popMatrix();
    popStyle();
  }

  boolean guardiaActiva() { return energiaEscudo >= 2; }

  void iniciarParry() {
    if (!PERMITIR_PARRY || recargaParry > 0) return;
    ventanaParry = balance.parry.valor / 1000.0;
    recargaParry = RECARGA_PARRY;
    audio.tocar("parryListo");
  }

  boolean deFrente(float ox, float oz) {
    float dx = ox - movimiento.x, dz = oz - movimiento.z;
    float frente = movimiento.apuntado().x;
    return dx * sin(frente) - dz * cos(frente) >= sqrt(dx * dx + dz * dz) * 0.16;
  }

  boolean pararAtaque(float ox, float oy, float oz) {
    if (ventanaParry <= 0 || !deFrente(ox, oz)) return false;
    ventanaParry = 0;
    contraHasta = reloj + 1.15;
    recargaParry = 0.24;
    vida = min(VIDA_INICIAL, vida + VIDA_AL_PARRY);
    energiaEscudo = min(ENERGIA_ESCUDO, energiaEscudo + 34);
    arma().reserva = min(arma().capacidad * 7, arma().reserva + 2);
    efectos.add(new OndaImpacto(movimiento.x, movimiento.ojo() + 12, movimiento.z,
      efectos3D.radioOndaParry, efectos3D.colorOndaParry));
    marcador.defensa("PARRY", 125);
    marcador.sacudida = 0.12;
    agregarImpacto(ox, oy, oz, efectos3D.colorChispasParry, 18);
    audio.tocar("parry");
    return true;
  }

  void golpeDirigido(int cantidad, float ox, float oz) {
    if (MODO_INVENCIBLE || destello > 0 || movimiento.impulso > 0) return;
    if (guardiaActiva()) {
      int absorbido = min(cantidad, floor(energiaEscudo / 2));
      energiaEscudo = max(0, energiaEscudo - cantidad * 2);
      bloqueo = 1.05;
      marcador.defensa(energiaEscudo == 0 ? "ESCUDO ROTO" : "BLOQUEO", 0);
      audio.tocar("escudo");
      cantidad -= absorbido;
    }
    if (cantidad > 0) danar(cantidad);
  }

  void martillar() {
    if (!PERMITIR_MARTILLO || martillo > 0) return;
    comboMartillo = reloj < cadenaHasta ? comboMartillo % 3 + 1 : 1;
    boolean contra = contraHasta > reloj;
    contraHasta = 0;
    martillo = comboMartillo == 3 ? 0.44 : 0.29;
    cadenaHasta = reloj + 0.87;
    audio.tocar("raspar");
    float frente = movimiento.apuntado().x;
    for (Enemigo e : nivel.enemigos) {
      float dx = e.x - movimiento.x, dz = e.z - movimiento.z, distancia = max(1, sqrt(dx * dx + dz * dz));
      if (e.vida <= 0 || distancia > configArmas.alcanceMartillo + e.radio || movimiento.elevacion > e.altoVisible()
          || (dx * sin(frente) - dz * cos(frente)) / distancia < 0.46
          || !nivel.mapa.visible(movimiento.x, movimiento.z, e.x, e.z, 0)) continue;
      if (contra || comboMartillo == 3) e.aturdir();
      int danoMartillo = contra ? configArmas.danoMartilloContra
        : comboMartillo == 3 ? configArmas.danoMartilloTercero : configArmas.danoMartilloNormal;
      e.recibir(max(1, round(danoMartillo * MULTIPLICADOR_DANO_JUGADOR)));
      salpicar(e.x, -e.altoVisible() * 0.62, e.z, false);
      marcador.sacudida = 0.10;
    }
  }

  Arma arma() { return armas[seleccion]; }

  void elegirArma(int indice) {
    if (indice >= 0 && indice < armas.length && armas[indice].disponible) seleccion = indice;
  }

  void desbloquear(int indice) {
    if (indice < 0 || indice >= armas.length) return;
    armas[indice].disponible = true;
    seleccion = indice;
    audio.tocar("objeto");
  }

  void danar(int cantidad) {
    if (MODO_INVENCIBLE || destello > 0 || movimiento.impulso > 0) return;
    destello = 0.27;
    if (escudo > 0) {
      escudo = 0;
      audio.tocar("objeto");
      return;
    }
    vida = max(0, vida - cantidad);
    marcador.sacudida = 0.20;
    audio.tocar("dolor");
  }
}

class Movilidad {
  float x, z, giro, inclinacion, paso;
  float vx, vz, impulso, recargaImpulso, impulsoX, impulsoZ;
  float desliz, direccionDeslizX, direccionDeslizZ;
  float elevacion, vertical, tiempoPaso;
  int saltos;

  void colocar(float px, float pz) {
    elevacion = vertical = 0;
    x = px; z = pz;
    giro = inclinacion = paso = 0;
    vx = vz = impulso = recargaImpulso = desliz = 0;
  }

  float ojo() {
    float agachado = sin(PI * constrain(desliz / TIEMPO_DESLIZ, 0, 1)) * 22;
    boolean moverCam = !camaraEstable && BALANCEO_CAMARA;
    float alturaBase = ALTURA_OJOS;
    return nivel.puesto.activo ? -alturaBase : -alturaBase - elevacion + agachado + (moverCam ? (sin(paso) * 1.6 + sin(reloj * 86) * marcador.sacudida * 9) * SENSIBILIDAD_BALANCEO : 0);
  }

  float campoVisual() {
    return radians(constrain(VISION_CAMARA, 45, 100)) + impulso * 0.68 + desliz * 0.20;
  }

  PVector apuntado() {
    return nivel.puesto.activo ? nivel.puesto.angulos() : new PVector(giro, inclinacion);
  }

  // Configura la matriz de vista 3D según MODO_CAMARA:
  //   0 = Primera Persona (FPS), 1 = Tercera Persona con colisión de muro, 2 = Orbital/Cenital
  void camara() {
    float horizontal = cos(inclinacion);
    float altura = ojo();
    int modo = nivel.puesto.activo ? 0 : constrain(MODO_CAMARA, 0, 2);

    if (modo == 0) {
      camera(x, altura, z, x + sin(giro) * horizontal,
        altura + sin(inclinacion), z - cos(giro) * horizontal, 0, 1, 0);
    } else if (modo == 1) {
      float distMax = max(35, DISTANCIA_TERCERA_PERSONA);
      float dirX = -sin(giro) * horizontal, dirZ = cos(giro) * horizontal;
      float distReal = distMax;
      for (float d = 18; d <= distMax; d += 10) {
        if (!nivel.mapa.libre(x + dirX * d, z + dirZ * d, 9)) {
          distReal = max(16, d - 10);
          break;
        }
      }
      float camX = x + dirX * distReal;
      float camY = altura - 22 - sin(inclinacion) * distReal * 0.55;
      float camZ = z + dirZ * distReal;
      camera(camX, camY, camZ,
        x + sin(giro) * 28, altura + 6 + sin(inclinacion) * 24, z - cos(giro) * 28, 0, 1, 0);
    } else {
      float anguloOrbita = giro + sin(reloj * 0.35) * 0.22;
      float radioOrb = 135;
      float camX = x - sin(anguloOrbita) * radioOrb;
      float camY = altura - 155;
      float camZ = z + cos(anguloOrbita) * radioOrb;
      camera(camX, camY, camZ, x, altura + 14, z, 0, 1, 0);
    }
  }

  void actualizar(float dt) {
    if (nivel.puesto.activo) {
      nivel.puesto.moverMira(dt);
      return;
    }
    giro += ejeFlechas(LEFT, RIGHT) * VELOCIDAD_CAMARA * dt;
    inclinacion = constrain(inclinacion + ejeFlechas(UP, DOWN) * VELOCIDAD_CAMARA * 0.72 * dt, -0.85, 0.85);
    mover(dt);
  }

  // Combina entrada digital (WASD) con el stick izquierdo analógico del mando
  float avance() {
    float teclado = (teclas.contains(KeyEvent.VK_W) ? 1 : 0) - (teclas.contains(KeyEvent.VK_S) ? 1 : 0);
    return constrain(teclado + controles.avanceMando(), -1, 1);
  }

  float lateral() {
    float teclado = (teclas.contains(KeyEvent.VK_D) ? 1 : 0) - (teclas.contains(KeyEvent.VK_A) ? 1 : 0);
    return constrain(teclado + controles.lateralMando(), -1, 1);
  }

  void saltar() {
    if (!PERMITIR_SALTAR || nivel.puesto.activo || nivel.mapa.bajoReja(x, z)) return;
    if (!SALTO_INFINITO && (elevacion > 0 || vertical != 0)) return;
    vertical = IMPULSO_SALTO;
    desliz = 0;
    saltos++;
    audio.tocar("impulso");
  }

  void deslizar() {
    if (!PERMITIR_DESLIZAR || nivel.puesto.activo || elevacion > 0 || impulso > 0 || desliz > 0) return;
    float a = avance(), l = lateral();
    if (a == 0 && l == 0) a = 1;
    float longitud = sqrt(a * a + l * l);
    direccionDeslizX = (sin(giro) * a + cos(giro) * l) / longitud;
    direccionDeslizZ = (-cos(giro) * a + sin(giro) * l) / longitud;
    desliz = TIEMPO_DESLIZ;
    audio.tocar("raspar");
  }

  void esquivar() {
    if (!PERMITIR_ESQUIVAR || recargaImpulso > 0 || nivel.puesto.activo) return;
    float a = avance(), l = lateral();
    if (a == 0 && l == 0) a = 1;
    float escala = VELOCIDAD_IMPULSO / sqrt(a * a + l * l);
    impulsoX = (sin(giro) * a + cos(giro) * l) * escala;
    impulsoZ = (-cos(giro) * a + sin(giro) * l) * escala;
    impulso = DURACION_IMPULSO;
    desliz = 0;
    recargaImpulso = RECARGA_IMPULSO;
    audio.tocar("impulso");
    agregarImpacto(x, -5, z, efectos3D.colorChispasEsquive, 9);
  }

  void mover(float dt) {
    aplicarGravedad(dt);
    calcularVelocidad(dt);
    avanzarConColision(dt);
    actualizarPasos(dt);
  }

  void aplicarGravedad(float dt) {
    boolean estabaEnAire = vertical != 0;
    vertical -= GRAVEDAD * dt;
    if (!nivel.zona.esZonaExterior && elevacion >= 44 && vertical > 0) vertical = 0;
    elevacion = max(nivel.mapa.apoyo(x, z), elevacion + vertical * dt);
    if (elevacion <= nivel.mapa.apoyo(x, z)) {
      vertical = 0;
      if (estabaEnAire && elevacion == 0) {
        agregarImpacto(x, -2, z, #928072, 5);
        audio.tocar("paso");
      }
    }
  }

  void calcularVelocidad(float dt) {
    float a = avance(), l = lateral();
    float escala = balance.caminar.valor / max(1, sqrt(a * a + l * l));
    recargaImpulso = max(0, recargaImpulso - dt);
    vx = impulso > 0 ? impulsoX : (sin(giro) * a + cos(giro) * l) * escala;
    vz = impulso > 0 ? impulsoZ : (-cos(giro) * a + sin(giro) * l) * escala;
    if (desliz > 0) {
      float rapidez = lerp(balance.caminar.valor, VELOCIDAD_DESLIZ, desliz / TIEMPO_DESLIZ);
      vx = direccionDeslizX * rapidez;
      vz = direccionDeslizZ * rapidez;
      desliz = max(0, desliz - dt);
    }
    impulso = max(0, impulso - dt);
  }

  void avanzarConColision(float dt) {
    if (!nivel.mapa.pasoJugador(x + vx * dt, z) || !nivel.espacioActor(null, x + vx * dt, z)) vx = 0;
    x += vx * dt;
    if (!nivel.mapa.pasoJugador(x, z + vz * dt) || !nivel.espacioActor(null, x, z + vz * dt)) vz = 0;
    z += vz * dt;
    if (vx == 0 && vz == 0) desliz = 0;
    if (nivel.mapa.bajoReja(x, z)) desliz = max(desliz, 0.12);
  }

  void actualizarPasos(float dt) {
    if (vx != 0 || vz != 0) {
      paso += dt * 17;
      tiempoPaso -= dt;
      if (tiempoPaso <= 0 && impulso <= 0 && desliz <= 0) {
        audio.tocar("paso");
        tiempoPaso = 0.28;
      }
    }
  }
}

class Arma {
  final String nombre;
  final int capacidad, dano, perdigones, penetracion;
  final float cadencia, recargaNormal, dispersion, alcance;
  final boolean explosiva;
  int balas, reserva;
  float espera, recarga, duracionRecarga;
  boolean disponible;

  Arma(String nombre, int capacidad, int reserva, int dano, int perdigones,
       float cadencia, float recargaNormal, float dispersion, float alcance,
       int penetracion, boolean explosiva) {
    this.nombre = nombre;
    this.capacidad = capacidad;
    this.balas = capacidad;
    this.reserva = reserva;
    this.dano = dano;
    this.perdigones = perdigones;
    this.cadencia = cadencia;
    this.recargaNormal = recargaNormal;
    this.dispersion = dispersion;
    this.alcance = alcance;
    this.penetracion = penetracion;
    this.explosiva = explosiva;
  }

  void recargar(boolean rapida) {
    if (recarga > 0 || balas == capacidad || (!MUNICION_INFINITA && reserva <= 0)) return;
    if (RECARGA_INSTANTANEA) {
      int carga = MUNICION_INFINITA ? capacidad - balas : min(capacidad - balas, reserva);
      balas += carga;
      if (!MUNICION_INFINITA) reserva -= carga;
      audio.tocar("recarga");
      return;
    }
    duracionRecarga = recargaNormal * (rapida ? 0.46 : 1);
    recarga = duracionRecarga;
    audio.tocar("recarga");
  }

  void actualizar(float dt) {
    espera = max(0, espera - dt);
    if (recarga <= 0) return;
    recarga -= dt;
    if (recarga <= 0) {
      int carga = MUNICION_INFINITA ? capacidad - balas : min(capacidad - balas, reserva);
      balas += carga;
      if (!MUNICION_INFINITA) reserva -= carga;
    }
  }

  void disparar(int tipo) {
    if (!ARMAS_DE_FUEGO || espera > 0 || recarga > 0) return;
    if (!MUNICION_INFINITA && balas == 0) {
      recargar(jugador.aceleracion > 0);
      return;
    }
    if (!MUNICION_INFINITA) balas--;
    espera = cadencia / max(0.1, MULTIPLICADOR_CADENCIA_ARMAS);
    marcador.sacudida = max(marcador.sacudida, tipo == 1 ? 0.09 : 0.044);
    audio.tocar("arma" + tipo);

    PVector punto = jugador.movimiento.apuntado();
    int fuerza = max(1, round(dano * MULTIPLICADOR_DANO_JUGADOR * balance.dano.valor / 100.0));
    for (int i = 0; i < perdigones; i++) {
      boolean abrir = i > 0 || tipo == 5;
      float giro = punto.x + (abrir ? random(-dispersion, dispersion) : 0);
      float inclinacion = punto.y + (abrir ? random(-dispersion, dispersion) : 0);
      nivel.combate.dispararRayo(giro, inclinacion, alcance, fuerza, penetracion, i == 0 || tipo == 4, explosiva);
    }
  }
}

class Enemigo {
  final int tipo;
  final ConfigEnemigo cfg;
  boolean deOleada;
  float x, z, radio, alto, velocidad, paso, golpe, caida, ataque, espera;
  float embestida, rumboX, rumboZ, alzada;
  float duracionAtaque, recuperacion, duracionRecuperacion;
  float orientacion, amplitudPaso;
  final CuerpoEnemigo cuerpo = new CuerpoEnemigo();
  final int lado;
  int vida, vidaMaxima;
  int colorCuerpo, colorNucleo, figuraId;

  Enemigo(int tipo, float x, float z) {
    this(tipo, x, z, blanco, 1.0, -1, -1);
  }

  Enemigo(int tipo, float x, float z, int colorCustom, float escalaCustom, int vidaCustom, float velCustom) {
    this.tipo = tipo;
    this.x = x;
    this.z = z;
    cfg = configEnemigos.obtener(tipo);
    float esc = max(0.2, cfg.escala * escalaCustom * ESCALA_GLOBAL_ENEMIGOS);
    velocidad = (velCustom > 0 ? velCustom : cfg.velocidad) * max(0.1, MULTIPLICADOR_VELOCIDAD_ENEMIGO);
    vidaMaxima = max(1, round((vidaCustom > 0 ? vidaCustom : cfg.vida) * max(0.1, MULTIPLICADOR_VIDA_ENEMIGOS)));
    vida = vidaMaxima;
    radio = cfg.radio * esc;
    alto = cfg.alto * esc;
    int figBase = (tipo < 3 && REEMPLAZAR_FIGURA_ENEMIGOS >= 0) ? REEMPLAZAR_FIGURA_ENEMIGOS : cfg.figura;
    figuraId = constrain(figBase, 0, 5);
    int tinteBase = (colorCustom != blanco && colorCustom != DEFAULT) ? colorCustom : cfg.colorCuerpo;
    colorCuerpo = TINTE_GLOBAL_ENEMIGOS != DEFAULT ? TINTE_GLOBAL_ENEMIGOS : tinteBase;
    colorNucleo = COLOR_NUCLEO_GLOBAL_ENEMIGOS != DEFAULT ? COLOR_NUCLEO_GLOBAL_ENEMIGOS : cfg.colorNucleo;
    lado = (int(x * 0.035 + z * 0.017) & 1) == 0 ? 1 : -1;
  }

  int modoAtaque() {
    if (tipo < 3 && FORZAR_ATAQUE_ENEMIGOS >= 0 && FORZAR_ATAQUE_ENEMIGOS <= 2) return FORZAR_ATAQUE_ENEMIGOS;
    return cfg.tipoAtaque;
  }

  float alcanceEfectivo() {
    int m = modoAtaque();
    if (tipo < 3 && FORZAR_ATAQUE_ENEMIGOS >= 0) {
      if (m == ATAQUE_ORBE) return max(cfg.alcanceAtaque, 310);
      if (m == ATAQUE_EMBESTIDA) return max(cfg.alcanceAtaque, 145);
    }
    return cfg.alcanceAtaque;
  }

  boolean actualizar(float dt) {
    golpe = max(0, golpe - dt);
    amplitudPaso = max(0, amplitudPaso - dt * 6);
    if (vida <= 0) {
      caida += dt;
      return caida < cfg.tiempoCadaver;
    }
    pensar(dt);
    return true;
  }

  void pensar(float dt) {
    int modo = modoAtaque();
    float distancia = dist(x, z, jugador.movimiento.x, jugador.movimiento.z);
    espera = max(0, espera - dt);

    if (embestida > 0) {
      embestida = max(0, embestida - dt);
      alzada = sin(PI * embestida / 0.30) * 19;
      if (!ENEMIGOS_SE_MUEVEN || !mover(rumboX, rumboZ, 370 * dt)) embestida = 0;
      if (ATAQUES_ENEMIGOS && dist(x, z, jugador.movimiento.x, jugador.movimiento.z) < 37 && nivel.mapa.veJugador(this)) {
        if (atacarJugador(cfg.dano)) return;
        embestida = 0;
      }
      if (embestida == 0) {
        alzada = 0;
        recuperar(0.34);
        agregarImpacto(x, -3, z, #9F755B, 5);
      }
      return;
    }

    if (recuperacion > 0) {
      recuperacion = max(0, recuperacion - dt);
      if (ENEMIGOS_SE_MUEVEN && modo == ATAQUE_EMBESTIDA && recuperacion > 0.18) mover(rumboX, rumboZ, 57 * dt);
      return;
    }

    if (ataque > 0) {
      ataque -= dt;
      if (ataque <= 0) {
        if (ATAQUES_ENEMIGOS) ejecutarAtaque(distancia);
      }
      return;
    }

    float alcance = alcanceEfectivo();
    float radioAlerta = nivel.puesto.activo ? 940 : 580;
    boolean aLaVista = distancia < radioAlerta && nivel.mapa.veJugador(this);
    if (nivel.puesto.activo && modo != ATAQUE_GOLPE && tipo < 3) {
      float profundidad = jugador.movimiento.z - z;
      if (abs(x - jugador.movimiento.x) > max(31, profundidad * 0.69)) {
        if (ENEMIGOS_SE_MUEVEN) perseguir(dt);
        return;
      }
    }
    if (ATAQUES_ENEMIGOS && distancia < alcance && espera <= 0 && aLaVista) {
      duracionAtaque = cfg.duracionPreparacion;
      ataque = duracionAtaque;
      float anticipacion = modo == ATAQUE_ORBE ? 0.27 : 0.12;
      rumboX = jugador.movimiento.x - x + jugador.movimiento.vx * anticipacion;
      rumboZ = jugador.movimiento.z - z + jugador.movimiento.vz * anticipacion;
      orientacion = atan2(rumboX, rumboZ);
      audio.tocar(modo == ATAQUE_ORBE ? "bobina" : modo == ATAQUE_EMBESTIDA ? "raspar" : "zombi");
      return;
    }

    if (!ENEMIGOS_SE_MUEVEN) return;
    if (distancia >= radioAlerta || (modo == ATAQUE_GOLPE && distancia < radio + 22 && aLaVista)) return;
    if (modo != ATAQUE_GOLPE && aLaVista && distancia > 0.1 && (!nivel.puesto.activo || modo == ATAQUE_ORBE)) {
      float dx = (jugador.movimiento.x - x) / distancia, dz = (jugador.movimiento.z - z) / distancia;
      float acercarse = modo == ATAQUE_EMBESTIDA ? (distancia > 75 ? 0.8 : 0.25) : constrain((distancia - 247) / 110, -0.85, 0.9);
      float espacio = nivel.puesto.activo ? 0.30 : 1;
      if (mover(dx * acercarse - dz * lado * espacio, dz * acercarse + dx * lado * espacio, velocidad * dt)) return;
    }
    perseguir(dt);
  }

  void ejecutarAtaque(float distancia) {
    int modo = modoAtaque();
    espera = cfg.esperaAtaque;
    if (modo == ATAQUE_ORBE) {
      float frenteX = sin(orientacion), frenteZ = cos(orientacion);
      nivel.proyectiles.add(new Proyectil(x + frenteX * (radio + 8), -altoVisible() * 0.65 - alzada,
        z + frenteZ * (radio + 8), rumboX, rumboZ, this));
      audio.tocar("descarga");
      recuperar(0.31);
    } else if (modo == ATAQUE_EMBESTIDA) {
      embestida = 0.30;
      audio.tocar("saltoEnemigo");
    } else {
      if (distancia < radio + 34 && nivel.mapa.veJugador(this) && atacarJugador(cfg.dano)) return;
      recuperar(0.18);
    }
  }

  boolean atacarJugador(int cantidad) {
    int danoFinal = max(1, round(cantidad * MULTIPLICADOR_DANO_ENEMIGO));
    if (jugador.pararAtaque(x, -altoVisible() * 0.58, z)) {
      aturdir();
      recibir(42);
      return true;
    }
    jugador.golpeDirigido(danoFinal, x, z);
    return false;
  }

  void aturdir() {
    ataque = embestida = alzada = 0;
    recuperar(0.82);
    espera = max(espera, 0.87);
  }

  void recuperar(float segundos) { recuperacion = duracionRecuperacion = segundos; }

  float cargaVisual() {
    return ataque > 0 ? constrain(1 - ataque / max(0.01, duracionAtaque), 0, 1) : 0;
  }

  float aperturaVisual() {
    if (modoAtaque() != ATAQUE_ORBE || vida <= 0) return 0;
    if (ataque > 0) return 0.18 + cargaVisual() * 0.82;
    return recuperacion > 0 ? recuperacion / max(0.01, duracionRecuperacion) : 0;
  }

  float compresionVisual() {
    if (vida <= 0) return 0;
    int modo = modoAtaque();
    if (modo == ATAQUE_EMBESTIDA && ataque > 0) return 0.07 + cargaVisual() * 0.27;
    if (modo == ATAQUE_EMBESTIDA && recuperacion > 0) return (recuperacion / max(0.01, duracionRecuperacion)) * 0.29;
    if (modo == ATAQUE_GOLPE && ataque > 0) return cargaVisual() * 0.08;
    return 0;
  }

  float inclinacionVisual() {
    int modo = modoAtaque();
    float ladoMira = sin(atan2(rumboX, rumboZ) - atan2(jugador.movimiento.x - x, jugador.movimiento.z - z));
    if (modo == ATAQUE_EMBESTIDA && embestida > 0) return (0.40 + abs(ladoMira) * 0.24) * (ladoMira < 0 ? -1 : 1);
    if (modo == ATAQUE_EMBESTIDA && recuperacion > 0) return lado * 0.18 * recuperacion / max(0.01, duracionRecuperacion);
    if (modo == ATAQUE_GOLPE && ataque > 0) return lado * 0.13 * cargaVisual();
    return 0;
  }

  float altoVisible() { return alto * (1 - compresionVisual()); }

  void perseguir(float dt) {
    if (!ENEMIGOS_SE_MUEVEN) return;
    PVector objetivo = nivel.mapa.destino(this);
    if (objetivo == null) return;
    float dx = objetivo.x - x, dz = objetivo.y - z;
    if (tipo < 3) {
      for (Enemigo otro : nivel.enemigos) {
        if (otro == this || otro.vida <= 0) continue;
        float distancia = dist(x, z, otro.x, otro.z);
        if (distancia > 0.1 && distancia < 37) {
          float fuerza = (37 - distancia) * 0.57 / distancia;
          dx += (x - otro.x) * fuerza;
          dz += (z - otro.z) * fuerza;
        }
      }
    }
    if (!mover(dx, dz, velocidad * dt)) mover(objetivo.x - x, objetivo.y - z, velocidad * dt);
  }

  boolean mover(float dx, float dz, float cantidad) {
    float largo = sqrt(dx * dx + dz * dz);
    if (largo < 0.1) return false;
    float m = min(largo, cantidad) / largo;
    float ox = x, oz = z;
    if (nivel.mapa.libre(x + dx * m, z, radio) && nivel.espacioActor(this, x + dx * m, z)) x += dx * m;
    if (nivel.mapa.libre(x, z + dz * m, radio) && nivel.espacioActor(this, x, z + dz * m)) z += dz * m;
    float movimiento = dist(x, z, ox, oz);
    if (movimiento <= 0.05) return false;
    paso += movimiento;
    amplitudPaso = min(1, amplitudPaso + movimiento * 0.18);
    if (ataque <= 0) {
      float rumbo = atan2(dx, dz) - orientacion;
      orientacion += atan2(sin(rumbo), cos(rumbo)) * 0.34;
    }
    return true;
  }

  void recibir(int dano) {
    if (vida <= 0) return;
    vida -= dano;
    golpe = 0.11;
    marcador.golpe(vida <= 0, tipo >= 3);
    if (vida <= 0) {
      bajas++;
      ataque = embestida = alzada = 0;
      salpicar(x, -alto * 0.64, z, true);
      if (MANCHAS_SANGRE_ACTIVAS && efectos3D.sangreActiva) nivel.mancharSuelo(new Mancha(x, z, radio * efectos3D.escalaManchaMuerte));
      if (dist(x, z, jugador.movimiento.x, jugador.movimiento.z) < 88) jugador.vida = min(VIDA_INICIAL, jugador.vida + VIDA_POR_BAJA_CERCANA);
      audio.tocar("caida");
    } else {
      audio.tocar("impacto");
    }
  }

  void recibirZona(int dano, int zona) {
    float factor = zona == CABEZA ? 1.85 : zona == NUCLEO ? 2.45 : zona == EXTREMIDAD ? 0.62 : 1;
    recibir(max(1, round(dano * factor)));
    if (vida > 0 && zona != CUERPO) {
      String etiqueta = zona == CABEZA ? "CABEZA" : zona == NUCLEO ? "NÚCLEO" : "EXTREMIDAD";
      marcador.defensa(etiqueta, zona == EXTREMIDAD ? 0 : 18);
    }
  }

  void dibujar() {
    cuerpo.posar(this);
    cuerpo.dibujar(this);
  }

  void dibujarAviso(float altura) {
    if (!MOSTRAR_BARRAS_ATAQUE || ataque <= 0 || vida <= 0 || modoAtaque() == ATAQUE_ORBE) return;
    noStroke();
    float pulso = cargaVisual();
    fill(cfg.colorBarraFondo, 205);
    rect(-11, -altura - 8, 22, 4);
    fill(pulso > 0.8 ? cfg.colorBarraLista : cfg.colorBarraAviso);
    rect(-10, -altura - 7, max(1, 20 * pulso), 2);
  }

  void dibujarCarga() {
    if (modoAtaque() != ATAQUE_ORBE || ataque <= 0) return;
    pushMatrix();
    translate(0, -altoVisible() * 0.65, radio + 4);
    dibujarOrbe(4 + cargaVisual() * 8, false, reloj * 14);
    popMatrix();
  }
}

class Jefe extends Enemigo {
  final int etapa;
  final String nombre;
  float accion = 1.5, carga, direccionX, direccionZ, vulnerable, avisoDuracion;
  boolean preparando, furioso;
  int colorAvisoCustom;

  Jefe(int etapa, float x, float z, CreadorZona zCfg) {
    super(etapa + 3, x, z);
    this.etapa = etapa;
    nombre = zCfg.jefeNombre != null ? zCfg.jefeNombre : cfg.nombre;
    vidaMaxima = max(1, round((zCfg.jefeVida > 0 ? zCfg.jefeVida : cfg.vida) * max(0.1, MULTIPLICADOR_VIDA_ENEMIGOS)));
    vida = vidaMaxima;
    radio = (zCfg.jefeRadio > 0 ? zCfg.jefeRadio : cfg.radio) * cfg.escala * ESCALA_GLOBAL_ENEMIGOS;
    alto = (zCfg.jefeAlto > 0 ? zCfg.jefeAlto : cfg.alto) * cfg.escala * ESCALA_GLOBAL_ENEMIGOS;
    velocidad = (zCfg.jefeVelocidad > 0 ? zCfg.jefeVelocidad : cfg.velocidad) * max(0.1, MULTIPLICADOR_VELOCIDAD_ENEMIGO);
    if (zCfg.jefeFigura >= 0) figuraId = constrain(zCfg.jefeFigura, 0, 5);
    if (zCfg.jefeColorCuerpo != DEFAULT) colorCuerpo = zCfg.jefeColorCuerpo;
    if (zCfg.jefeColorNucleo != DEFAULT) colorNucleo = zCfg.jefeColorNucleo;
    colorAvisoCustom = zCfg.jefeColorAviso != DEFAULT ? zCfg.jefeColorAviso : cfg.colorBarraAviso;
  }

  void pensar(float dt) {
    vulnerable = max(0, vulnerable - dt);
    if (etapa == 2 && !furioso && vida <= vidaMaxima / 2) {
      furioso = true;
      velocidad = max(velocidad, 110);
      accion = min(accion, 0.3);
      audio.tocar("alarma");
    }

    if (carga > 0) {
      float distAntes = dist(x, z, jugador.movimiento.x, jugador.movimiento.z);
      carga -= dt;
      boolean rompio = nivel.arsenal != null && ENEMIGOS_SE_MUEVEN &&
        nivel.arsenal.embestirCobertura(x, z, direccionX, direccionZ, radio, 390 * dt);
      boolean avanzo = !rompio && ENEMIGOS_SE_MUEVEN && mover(direccionX, direccionZ, 390 * dt);
      if (ATAQUES_ENEMIGOS && !rompio && (distAntes < radio + 23 || dist(x, z, jugador.movimiento.x, jugador.movimiento.z) < radio + 23)) {
        if (atacarJugador(cfg.dano)) return;
        carga = 0;
      }
      if (!avanzo || carga <= 0) {
        carga = 0;
        vulnerable = 2.5;
        accion = 2.7;
        if (rompio) marcador.titulo("RESPIRADOR EXPUESTO", "Cobertura destruida", 1.25);
        if (dist(x, z, jugador.movimiento.x, jugador.movimiento.z) < 220) marcador.sacudida = 0.12;
        agregarImpacto(x, -18, z, #F2B475, 11);
      }
      return;
    }

    accion -= dt;
    if (accion <= 0 && preparando) {
      preparando = false;
      if (etapa == 0 && ATAQUES_ENEMIGOS) {
        carga = 0.78;
        audio.tocar("jefe");
      } else {
        vulnerable = furioso ? 1.3 : 2.0;
        accion = furioso ? 1.6 : 2.5;
      }
    } else if (accion <= 0 && ATAQUES_ENEMIGOS) {
      preparando = true;
      direccionX = jugador.movimiento.x - x;
      direccionZ = jugador.movimiento.z - z;
      orientacion = atan2(direccionX, direccionZ);
      accion = furioso ? 0.61 : 0.9;
      avisoDuracion = accion;
      if (etapa == 0) agregarImpacto(x, -4, z, #FFC374, 12);
      if (etapa == 1) {
        nivel.peligros.add(new Peligro(jugador.movimiento.x, jugador.movimiento.z, 57, accion, true, cfg.dano));
        if (vida < vidaMaxima / 2) {
          nivel.peligros.add(new Peligro(jugador.movimiento.x + CELDA * 1.6, jugador.movimiento.z, 39, accion, true, 19));
        }
      }
      if (etapa == 2) {
        nivel.peligros.add(new Peligro(jugador.movimiento.x, jugador.movimiento.z, furioso ? 92 : 72, accion, false, cfg.dano));
      }
      audio.tocar(etapa == 0 ? "raspar" : etapa == 1 ? "bobina" : "alarma");
    } else if (!preparando && vulnerable <= 0.05 && dist(x, z, jugador.movimiento.x, jugador.movimiento.z) > radio + 32) {
      if (ENEMIGOS_SE_MUEVEN) perseguir(dt);
    }
  }

  void recibir(int dano) {
    if (vida <= 0) return;
    if (JEFES_INMORTALES) {
      golpe = 0.11;
      audio.tocar("impacto");
      return;
    }
    if (vulnerable <= 0 && !furioso) dano = max(1, round(dano * 0.36));
    super.recibir(dano);
  }

  void aturdir() {
    super.aturdir();
    carga = 0;
    preparando = false;
    vulnerable = 2.65;
    accion = 2.85;
  }

  float aperturaVisual() { return vulnerable > 0 || furioso ? 1 : preparando ? preparandoFraccion() * 0.8 : 0; }
  float preparandoFraccion() { return preparando ? constrain(1 - accion / max(0.01, avisoDuracion), 0, 1) : 0; }

  float compresionVisual() {
    if (vida <= 0) return 0;
    if (etapa == 0) {
      if (preparando) return 0.06 + preparandoFraccion() * 0.14;
      if (carga > 0) return 0.09;
    }
    return preparando ? preparandoFraccion() * 0.055 : 0;
  }

  float inclinacionVisual() {
    if (etapa == 0 && carga > 0) return 0.25 * lado;
    if (etapa == 0 && preparando) return -0.13 * lado * preparandoFraccion();
    return 0;
  }

  void dibujarAviso(float altura) {
    if (!MOSTRAR_BARRAS_ATAQUE || vida <= 0) return;
    noStroke();
    if (etapa == 0 && vulnerable > 0) {
      fill(242, 105, 61, 150);
      rect(-4, -altura * 0.84, 8, 3);
      fill(#FFE5AF);
      rect(-2, -altura * 0.84, 4, 2);
    } else if (preparando) {
      float p = preparandoFraccion();
      fill(colorAvisoCustom, 90 + p * 160);
      rect(-3 - p * 4, -altura * 0.72, 6 + p * 8, 2 + p * 4);
    }
  }

  void dibujar() {
    if (etapa == 0 && preparando && vida > 0) {
      float largo = max(1, sqrt(direccionX * direccionX + direccionZ * direccionZ));
      float nx = direccionX / largo, nz = direccionZ / largo;
      for (int i = 1; i <= 7; i++) {
        float px = x + nx * i * 21, pz = z + nz * i * 21;
        if (!nivel.mapa.libre(px, pz, 0)) break;
        luzCaja(px, -1, pz, 8, 1.6, 8, colorAvisoCustom);
      }
    }
    super.dibujar();
  }
}

final int TORSO = 0, BRAZO_I = 1, BRAZO_D = 2, PIERNA_I = 3, PIERNA_D = 4;
final int PARTES_ENEMIGO = 5;

class PoseEnemigo {
  final float[] avance = new float[PARTES_ENEMIGO];
  final float[] lateral = new float[PARTES_ENEMIGO];

  void actualizar(Enemigo e) {
    ConfigEnemigo cfg = e.cfg;
    if (!ANIMACIONES_ENEMIGOS || !cfg.animacionActiva) {
      java.util.Arrays.fill(avance, 0);
      java.util.Arrays.fill(lateral, 0);
      return;
    }
    float factorVel = max(0.05, VELOCIDAD_ANIMACION_ENEMIGOS) * (ESTILO_ANIMACION_ENEMIGOS == 1 ? 2.25 : 1.0);
    float factorAmp = ESTILO_ANIMACION_ENEMIGOS == 1 ? 1.45 : 1.0;
    float ritmo = cfg.ritmoMarcha * factorVel;
    float marcha = sin(e.paso * ritmo + e.lado) * e.amplitudPaso * factorAmp;
    float respirar = sin(reloj * (1.65 + e.tipo * .13) * factorVel + e.lado);
    float preparar = e.cargaVisual();
    float retorno = e.recuperacion / max(.001, e.duracionRecuperacion);

    for (int lado = -1; lado <= 1; lado += 2) {
      int brazo = lado < 0 ? BRAZO_I : BRAZO_D;
      int pierna = lado < 0 ? PIERNA_I : PIERNA_D;
      avance[brazo] = .08 + respirar * cfg.amplitudRespirar - lado * marcha * cfg.amplitudBrazos;
      avance[pierna] = lado * marcha * cfg.amplitudPiernas;
      lateral[brazo] = -lado * .035;
      lateral[pierna] = 0;

      if (e.tipo == 0) {
        boolean golpea = lado == e.lado;
        float estirar = constrain((preparar - .70) / .30, 0, 1);
        estirar = estirar * estirar * (3 - 2 * estirar);
        avance[brazo] += golpea ? -.40 * preparar + 1.37 * estirar + .97 * retorno : .27 * preparar;
        lateral[brazo] -= lado * (golpea ? .26 * preparar : .09 * preparar);
      } else if (e.tipo == 1) {
        avance[brazo] -= preparar * .67;
        if (e.embestida > 0) {
          avance[brazo] = .74 - lado * .21;
          avance[pierna] = lado * .54;
        }
      } else if (e.tipo == 2) {
        avance[brazo] += .83 * preparar + .38 * retorno;
        lateral[brazo] += lado * .16 * preparar;
      } else if (e instanceof Jefe) {
        Jefe jefe = (Jefe) e;
        float aviso = jefe.preparandoFraccion();
        if (!jefe.preparando && jefe.etapa > 0 && jefe.vulnerable > 0) {
          float descanso = jefe.furioso ? 1.3 : 2.0;
          aviso = constrain((jefe.vulnerable - descanso + .30) / .30, 0, 1);
        }
        if (e.tipo == 3) avance[brazo] += .51 * aviso + (jefe.carga > 0 ? .73 : 0);
        if (e.tipo == 4) { lateral[brazo] -= lado * .74 * aviso; avance[brazo] += .48 * aviso; }
        if (e.tipo == 5) {
          lateral[brazo] -= lado * .47 * aviso;
          avance[brazo] += (lado == e.lado ? 1.05 : .39) * aviso;
          avance[pierna] *= .25;
        }
      }

      avance[brazo] -= .21 * e.golpe / .11;
      if (e.vida <= 0) {
        float caer = constrain(e.caida / max(0.05, cfg.duracionCaida), 0, 1);
        avance[brazo] = -.18 + .56 * sin(PI * caer);
        lateral[brazo] = -lado * (.13 + .26 * caer);
        avance[pierna] = lado * .15 * (1 - caer);
      }
    }
  }

  void aplicar(int parte, PVector pivote) {
    if (parte == TORSO) return;
    translate(pivote.x, pivote.y, 0);
    rotateZ(lateral[parte]);
    rotateX(avance[parte]);
    translate(-pivote.x, -pivote.y, 0);
  }

  Rayo deshacer(Rayo r, int parte, PVector p) {
    if (parte == TORSO) return r;
    float c = cos(lateral[parte]), s = sin(lateral[parte]);
    float x = r.x - p.x, y = r.y - p.y;
    float alto = -s * x + c * y, dy = -s * r.dx + c * r.dy;
    float a = cos(avance[parte]), b = sin(avance[parte]);
    return new Rayo(p.x + c * x + s * y, p.y + a * alto + b * r.z, -b * alto + a * r.z,
      c * r.dx + s * r.dy, a * dy + b * r.dz, -b * dy + a * r.dz);
  }
}

class CuerpoEnemigo {
  final PoseEnemigo pose = new PoseEnemigo();
  float inclinacion, balanceo, escala;

  void posar(Enemigo e) {
    pose.actualizar(e);
    escala = e.altoVisible() / 106.0;
    float paso = sin(e.paso * 0.085) * e.amplitudPaso;
    boolean anim = ANIMACIONES_ENEMIGOS && e.cfg.animacionActiva;
    inclinacion = !anim ? 0 : e.embestida > 0 ? -0.54 : e.ataque > 0 ? -0.13 * e.cargaVisual() : paso * e.cfg.inclinacionPaso;
    if (anim && e.vida > 0) {
      float quieto = 1 - e.amplitudPaso;
      inclinacion += quieto * sin(reloj * (1.6 + e.tipo * 0.19) + e.x) * 0.021;
      inclinacion += e.golpe / 0.11 * 0.10;
    }
    balanceo = anim ? (e.inclinacionVisual() * 0.44 + paso * e.cfg.balanceoPaso) : 0;
  }

  RelieveEnemigo figuraDe(Enemigo e) {
    return modelosEnemigos.obtener(e.figuraId, e.cfg.imagenPropia, e.colorCuerpo, e.cfg.grosorRelieve);
  }

  Impacto impacto(Enemigo e, Rayo rayo, float limite) {
    float c = cos(e.orientacion), s = sin(e.orientacion);
    float rx = rayo.x - e.x, rz = rayo.z - e.z;
    Rayo local = new Rayo(c * rx - s * rz, rayo.y + e.alzada, s * rx + c * rz,
      c * rayo.dx - s * rayo.dz, rayo.dy, s * rayo.dx + c * rayo.dz);
    float cp = cos(inclinacion), sp = sin(inclinacion);
    float y = cp * local.y + sp * local.z, z = -sp * local.y + cp * local.z;
    float dy = cp * local.dy + sp * local.dz, dz = -sp * local.dy + cp * local.dz;
    float cb = cos(balanceo), sb = sin(balanceo);
    Rayo figura = new Rayo((cb * local.x + sb * y) / escala, (-sb * local.x + cb * y) / escala, z / escala,
      (cb * local.dx + sb * dy) / escala, (-sb * local.dx + cb * dy) / escala, dz / escala);
    return figuraDe(e).impacto(e, figura, limite);
  }

  void dibujar(Enemigo e) {
    RelieveEnemigo figura = figuraDe(e);
    boolean anim = ANIMACIONES_ENEMIGOS && e.cfg.animacionActiva && e.vida > 0;
    float extraY = 0, giroExtra = 0;
    if (anim) {
      if (ESTILO_ANIMACION_ENEMIGOS == 2) extraY = 11 + 7 * sin(reloj * 3.4 * max(0.2, VELOCIDAD_ANIMACION_ENEMIGOS) + e.x * 0.05);
      else if (ESTILO_ANIMACION_ENEMIGOS == 3) giroExtra = reloj * 6.2 * max(0.2, VELOCIDAD_ANIMACION_ENEMIGOS);
      else if (ESTILO_ANIMACION_ENEMIGOS == 4) extraY = abs(sin(reloj * 5.8 * max(0.2, VELOCIDAD_ANIMACION_ENEMIGOS) + e.x * 0.03)) * 20;
    }

    pushMatrix();
    translate(e.x, -e.alzada - extraY, e.z);
    rotateY(e.orientacion + giroExtra);
    pushMatrix();
    if (e.vida <= 0) {
      translate(0, -e.radio * 0.4, 0);
      float t = constrain(e.caida / max(0.05, e.cfg.duracionCaida), 0, 1);
      float peso = t * t * (3 - 2 * t);
      rotateX(-HALF_PI * peso - .09 * sin(PI * t));
      rotateZ(e.lado * .11 * peso);
    } else {
      rotateX(inclinacion);
      rotateZ(balanceo);
    }

    int formaGeom = (e.tipo < 3 || APLICAR_FORMA_A_JEFES) ? constrain(FORMA_GEOMETRICA_ENEMIGOS, 0, 3) : 0;
    if (formaGeom > 0) {
      dibujarFormaAlternativa(e, formaGeom);
    } else {
      scale(escala);
      for (int parte = 0; parte < PARTES_ENEMIGO; parte++) {
        pushMatrix();
        pose.aplicar(parte, figura.pivotes[parte]);
        shape(figura.piezas[parte]);
        popMatrix();
      }
      if (e.vida > 0 && e.aperturaVisual() > 0.45) {
        figura.dibujarNucleo(e.aperturaVisual(), e.colorNucleo, e.cfg.colorCentroNucleo);
      }
    }
    popMatrix();
    if (e.vida > 0) {
      pushMatrix();
      translate(0, 0, e.radio * 0.58);
      e.dibujarAviso(e.altoVisible());
      popMatrix();
      e.dibujarCarga();
    }
    popMatrix();
  }

  // Formas geométricas 3D reemplazables desde A_AjustesRapidos.pde (1=Robot Cubos, 2=Dron Esfera, 3=Cristal)
  void dibujarFormaAlternativa(Enemigo e, int modoForma) {
    pushStyle();
    noStroke();
    float h = e.altoVisible();
    float r = e.radio;
    int colBase = e.golpe > 0 ? #FFB8B0 : (e.colorCuerpo != blanco && e.colorCuerpo != DEFAULT ? e.colorCuerpo : (e.tipo == 1 ? #D97742 : e.tipo == 2 ? #5899D6 : #8C4A52));
    int colOsc = lerpColor(colBase, #12131A, 0.42);
    int colNuc = e.colorNucleo;

    if (modoForma == 1) {
      // Modo 1: Robot / Gólem articulado de bloques cúbicos
      for (int lado = -1; lado <= 1; lado += 2) {
        int idxPierna = lado < 0 ? PIERNA_I : PIERNA_D;
        int idxBrazo  = lado < 0 ? BRAZO_I : BRAZO_D;
        pushMatrix();
        translate(lado * r * 0.42, -h * 0.36, 0);
        rotateX(pose.avance[idxPierna]);
        luzCaja(0, h * 0.18, 0, r * 0.46, h * 0.36, r * 0.48, colOsc);
        popMatrix();

        pushMatrix();
        translate(lado * r * 0.92, -h * 0.72, 0);
        rotateZ(pose.lateral[idxBrazo]);
        rotateX(pose.avance[idxBrazo]);
        luzCaja(0, h * 0.16, 0, r * 0.38, h * 0.36, r * 0.40, colOsc);
        popMatrix();
      }
      luzCaja(0, -h * 0.58, 0, r * 1.25, h * 0.42, r * 0.78, colBase);
      luzCaja(0, -h * 0.58, r * 0.41, r * 0.48, h * 0.16, 2.5, colNuc);
      luzCaja(0, -h * 0.88, 0, r * 0.78, h * 0.22, r * 0.74, colBase);
      luzCaja(0, -h * 0.89, r * 0.39, r * 0.58, h * 0.07, 2.0, colNuc);
    } else if (modoForma == 2) {
      // Modo 2: Orbe / Dron esférico levitante con anillos orbitales
      sphereDetail(12);
      pushMatrix();
      translate(0, -h * 0.56, 0);
      fill(colBase);
      sphere(r * 0.82);
      pushMatrix();
      translate(0, 0, r * 0.65);
      fill(colNuc);
      emissive(red(colNuc) * 0.55, green(colNuc) * 0.55, blue(colNuc) * 0.55);
      sphere(r * 0.30);
      emissive(0, 0, 0);
      popMatrix();
      noFill();
      stroke(colNuc, 210);
      strokeWeight(2.2);
      rotateY(reloj * 2.8 + e.tipo);
      rotateX(0.65);
      ellipse(0, 0, r * 2.25, r * 2.25);
      rotateX(HALF_PI);
      ellipse(0, 0, r * 1.95, r * 1.95);
      popMatrix();
    } else {
      // Modo 3: Monolito / Cristal octaédrico giratorio
      pushMatrix();
      translate(0, -h * 0.55, 0);
      rotateY(reloj * 2.2 + e.x * 0.02);
      float rx = r * 0.88, hy = h * 0.48;
      beginShape(TRIANGLES);
      for (int k = 0; k < 4; k++) {
        float a1 = k * HALF_PI, a2 = (k + 1) * HALF_PI;
        float x1 = cos(a1) * rx, z1 = sin(a1) * rx;
        float x2 = cos(a2) * rx, z2 = sin(a2) * rx;
        fill(k % 2 == 0 ? colBase : colOsc);
        vertex(0, -hy, 0); vertex(x1, 0, z1); vertex(x2, 0, z2);
        fill(k % 2 == 0 ? colOsc : colBase);
        vertex(0, hy, 0);  vertex(x2, 0, z2); vertex(x1, 0, z1);
      }
      endShape();
      luzCaja(0, 0, 0, r * 0.52, r * 0.52, r * 0.52, colNuc);
      popMatrix();
    }
    popStyle();
  }
}

class ModelosEnemigos {
  final RelieveEnemigo[] figuras = new RelieveEnemigo[6];
  final HashMap<String, RelieveEnemigo> variantes = new HashMap<String, RelieveEnemigo>();

  ModelosEnemigos() { this(arte.figuras, true); }

  ModelosEnemigos(PImage[] dibujos, boolean conGraficos) {
    for (int tipo = 0; tipo < figuras.length; tipo++) {
      figuras[tipo] = new RelieveEnemigo(dibujos[tipo], tipo, blanco, 1.0, conGraficos);
    }
  }

  RelieveEnemigo obtener(int figId, String imagenPropia, int colorTinte, float grosorRelieve) {
    int id = constrain(figId, 0, 5);
    boolean tieneImagen = imagenPropia != null && imagenPropia.length() > 0;
    if (!tieneImagen && (colorTinte == blanco || colorTinte == DEFAULT) && abs(grosorRelieve - 1.0) < 0.01) {
      return figuras[id];
    }
    String key = id + "|" + (tieneImagen ? imagenPropia : "") + "|" + colorTinte + "|" + round(grosorRelieve * 100);
    RelieveEnemigo rel = variantes.get(key);
    if (rel != null) return rel;

    PImage base = figuras[id].dibujo;
    if (tieneImagen) {
      PImage img = cargarTextura(imagenPropia);
      base = arte.prepararFigura(img);
    }
    rel = new RelieveEnemigo(base, id, colorTinte == DEFAULT ? blanco : colorTinte, grosorRelieve, true);
    variantes.put(key, rel);
    return rel;
  }
}

class RelieveEnemigo {
  final int PASO = 2, FILAS_BANDA = 8;
  final float[] ALTURAS_CABEZA = {0.24, 0.23, 0.24, 0.22, 0.31, 0.27};
  final float[] ALTURAS_NUCLEO = {0.35, 0.35, 0.34, 0.37, 0.37, 0.39};
  final PImage dibujo;
  final int tipo, columnas, filas, colorTinte;
  final float grosorRelieve;
  final boolean[][] mascara;
  final float[][] frente, dorso;
  final ArrayList<ArrayList<FacetaRelieve>> bandas = new ArrayList<ArrayList<FacetaRelieve>>();
  final PShape[] piezas = new PShape[PARTES_ENEMIGO];
  final PVector[] pivotes = new PVector[PARTES_ENEMIGO];
  final int bandasPorParte;
  float hombro;
  final float centroX, suelo;

  RelieveEnemigo(PImage dibujo, int tipo, int colorTinte, float grosorRelieve, boolean conGraficos) {
    this.dibujo = dibujo;
    this.tipo = tipo;
    this.colorTinte = colorTinte;
    this.grosorRelieve = max(0.2, grosorRelieve);
    columnas = dibujo.width / PASO;
    filas = dibujo.height / PASO;
    centroX = dibujo.width * 0.5;
    suelo = dibujo.height - 2;
    mascara = new boolean[filas][columnas];
    frente = new float[filas + 1][columnas + 1];
    dorso = new float[filas + 1][columnas + 1];
    bandasPorParte = (filas + FILAS_BANDA - 1) / FILAS_BANDA;
    for (int i = 0; i < PARTES_ENEMIGO * bandasPorParte; i++) bandas.add(new ArrayList<FacetaRelieve>());
    tomarSilueta();
    darVolumen();
    int filaHombro = round(filas * .31);
    int extremo = columnas - 1;
    while (extremo > columnas / 2 && !dentro(extremo, filaHombro)) extremo--;
    hombro = max(6, (extremo * PASO - centroX) * .80);
    pivotes[TORSO] = new PVector();
    for (int lado : new int[]{-1, 1}) {
      pivotes[lado < 0 ? BRAZO_I : BRAZO_D] = new PVector(lado * hombro, dibujo.height * .28 - suelo);
      pivotes[lado < 0 ? PIERNA_I : PIERNA_D] = new PVector(lado * hombro * .48, dibujo.height * .64 - suelo);
    }
    if (conGraficos) {
      PImage atlas = crearTextura();
      for (int i = 0; i < piezas.length; i++) {
        PShape pieza = createShape();
        pieza.beginShape(TRIANGLES);
        pieza.noStroke();
        pieza.textureMode(NORMAL);
        pieza.texture(atlas);
        piezas[i] = pieza;
      }
    }
    construirSuperficie();
    if (conGraficos) for (PShape pieza : piezas) pieza.endShape();
  }

  int parteDe(int c, int f) {
    if (!dentro(c, f)) return -1;
    float x = (c + .5) * PASO - centroX, altura = (f + .5) * PASO / dibujo.height;
    if (altura >= .26 && altura < .66 && abs(x) > hombro * (.78 + .32 * (altura - .26))) return x < 0 ? BRAZO_I : BRAZO_D;
    if (altura >= .64) return x < 0 ? PIERNA_I : PIERNA_D;
    return TORSO;
  }

  boolean dentro(int c, int f) { return c >= 0 && f >= 0 && c < columnas && f < filas && mascara[f][c]; }

  void tomarSilueta() {
    dibujo.loadPixels();
    for (int f = 0; f < filas; f++) {
      for (int c = 0; c < columnas; c++) {
        int opacos = 0, alfa = 0;
        for (int y = 0; y < PASO; y++) {
          for (int x = 0; x < PASO; x++) {
            int a = dibujo.pixels[(f * PASO + y) * dibujo.width + c * PASO + x] >>> 24;
            alfa = max(alfa, a);
            if (a > 115) opacos++;
          }
        }
        mascara[f][c] = opacos >= 2 || alfa >= 221;
      }
    }
  }

  void darVolumen() {
    for (int f = 0; f <= filas; f++) {
      for (int c = 0; c <= columnas; c++) {
        int alrededor = (dentro(c, f) ? 1 : 0) + (dentro(c - 1, f) ? 1 : 0) +
          (dentro(c, f - 1) ? 1 : 0) + (dentro(c - 1, f - 1) ? 1 : 0);
        if (alrededor == 0) continue;
        float margen = alrededor * 0.38;
        for (int radio = 1; radio <= 7; radio++) {
          if (!dentro(c - radio, f) || !dentro(c + radio - 1, f) ||
              !dentro(c, f - radio) || !dentro(c, f + radio - 1)) break;
          margen += 1.52;
        }
        float perfil = (tipo == 1 ? 0.9 : tipo == 2 || tipo == 3 ? 1.18 : 1.06) * grosorRelieve;
        frente[f][c] = 1.65 + margen * perfil;
        dorso[f][c] = -1.4 - margen * 0.86 * perfil;
      }
    }
  }

  PImage crearTextura() {
    PImage textura = createImage(dibujo.width, dibujo.height * 3, ARGB);
    textura.loadPixels();
    int plano = dibujo.width * dibujo.height;
    float tr = red(colorTinte) / 255.0, tg = green(colorTinte) / 255.0, tb = blue(colorTinte) / 255.0;
    for (int i = 0; i < plano; i++) {
      int f = i / dibujo.width, c = i % dibujo.width;
      int colorOriginal = dibujo.pixels[i];
      if (!dentro(c / PASO, f / PASO)) continue;
      if ((colorOriginal >>> 24) < 115) colorOriginal = colorDeCelda(c / PASO, f / PASO);
      float costura = (c * 7 + f * 11) % 13 == 0 ? 7 : 0;
      float espalda = f < dibujo.height * 0.28 ? 0.43 : 0.72;
      float r = ((colorOriginal >>> 16) & 255) * tr;
      float g = ((colorOriginal >>> 8) & 255) * tg;
      float b = (colorOriginal & 255) * tb;
      textura.pixels[i] = color(r, g, b);
      textura.pixels[plano + i] = color(r * espalda + costura, g * espalda + costura, b * 0.72 + costura);
      textura.pixels[2 * plano + i] = color(r * 0.63 + costura, g * 0.67 + costura, b * 0.76 + costura);
    }
    textura.updatePixels();
    return textura;
  }

  int colorDeCelda(int c, int f) {
    int claro = 0;
    for (int y = 0; y < PASO; y++) {
      for (int x = 0; x < PASO; x++) {
        int muestra = dibujo.pixels[(f * PASO + y) * dibujo.width + c * PASO + x];
        if ((muestra >>> 24) > (claro >>> 24)) claro = muestra;
      }
    }
    return claro;
  }

  void construirSuperficie() {
    for (int f = 0; f < filas; f++) {
      for (int c = 0; c < columnas; c++) {
        if (!dentro(c, f)) continue;
        PuntoRelieve a = punto(c, f, frente[f][c]), b = punto(c + 1, f, frente[f][c + 1]);
        PuntoRelieve d = punto(c, f + 1, frente[f + 1][c]), e = punto(c + 1, f + 1, frente[f + 1][c + 1]);
        PuntoRelieve ta = punto(c, f, dorso[f][c]), tb = punto(c + 1, f, dorso[f][c + 1]);
        PuntoRelieve td = punto(c, f + 1, dorso[f + 1][c]), te = punto(c + 1, f + 1, dorso[f + 1][c + 1]);
        int zona = zonaBase(c * PASO + 1, (f * PASO + 1) / float(dibujo.height));
        cara(a, b, e, d, 0, c, f, zona);
        cara(tb, ta, td, te, 1, c, f, zona);
        if (parteDe(c - 1, f) != parteDe(c, f)) cara(ta, a, d, td, 2, c, f, zona);
        if (parteDe(c + 1, f) != parteDe(c, f)) cara(b, tb, te, e, 2, c, f, zona);
        if (parteDe(c, f - 1) != parteDe(c, f)) cara(ta, tb, b, a, 2, c, f, zona);
        if (parteDe(c, f + 1) != parteDe(c, f)) cara(d, e, te, td, 2, c, f, zona);
      }
    }
  }

  int zonaBase(float x, float y) {
    float centro = abs(x - centroX);
    if (y < ALTURAS_CABEZA[tipo] && (centro < 13 || y < 0.14)) return CABEZA;
    if (y > 0.68 || (y > 0.27 && centro > (tipo >= 2 ? 13 : 11))) return EXTREMIDAD;
    return CUERPO;
  }

  PuntoRelieve punto(int c, int f, float z) { return new PuntoRelieve(c * PASO - centroX, f * PASO - suelo, z); }

  void cara(PuntoRelieve a, PuntoRelieve b, PuntoRelieve c, PuntoRelieve d, int superficie, int columna, int fila, int zona) {
    int parte = parteDe(columna, fila);
    PShape malla = piezas[parte];
    ArrayList<FacetaRelieve> banda = bandas.get(parte * bandasPorParte + fila / FILAS_BANDA);
    banda.add(new FacetaRelieve(a, b, c, zona, superficie));
    banda.add(new FacetaRelieve(a, c, d, zona, superficie));
    if (malla == null) return;
    vertice(malla, a, superficie, columna, fila); vertice(malla, b, superficie, columna, fila); vertice(malla, c, superficie, columna, fila);
    vertice(malla, a, superficie, columna, fila); vertice(malla, c, superficie, columna, fila); vertice(malla, d, superficie, columna, fila);
  }

  void vertice(PShape malla, PuntoRelieve p, int superficie, int c, int f) {
    float px = superficie == 2 ? c * PASO + 0.5 : constrain(p.x + centroX, c * PASO + 0.06, (c + 1) * PASO - 0.06);
    float py = superficie == 2 ? f * PASO + 0.5 : constrain(p.y + suelo, f * PASO + 0.06, (f + 1) * PASO - 0.06);
    malla.vertex(p.x, p.y, p.z, px / dibujo.width, (py / dibujo.height + superficie) / 3);
  }

  Impacto impacto(Enemigo e, Rayo figura, float limite) {
    Impacto mejor = null;
    for (int parte = 0; parte < PARTES_ENEMIGO; parte++) {
      Rayo local = e.cuerpo.pose.deshacer(figura, parte, pivotes[parte]);
      Impacto contacto = impactoParte(e, local, parte, mejor == null ? limite : mejor.distancia);
      if (contacto != null) mejor = contacto;
    }
    return mejor;
  }

  Impacto impactoParte(Enemigo e, Rayo rayo, int parte, float limite) {
    float distancia = limite;
    int zona = -1;
    for (int i = 0; i < bandasPorParte; i++) {
      float top = i * FILAS_BANDA * PASO - suelo;
      float bottom = min(filas, (i + 1) * FILAS_BANDA) * PASO - suelo;
      if (rayo.distanciaCaja(0, (top + bottom) * 0.5, 0, centroX, (bottom - top) * 0.5 + 0.01, 20) >= distancia) continue;
      for (FacetaRelieve cara : bandas.get(parte * bandasPorParte + i)) {
        float t = cara.intersectar(rayo);
        if (t >= distancia) continue;
        distancia = t;
        zona = cara.zona;
        float y = rayo.y + rayo.dy * t;
        float x = rayo.x + rayo.dx * t;
        if (parte == TORSO && e.aperturaVisual() > 0.45 && cara.superficie == 0 && rayo.dz < -0.001 &&
            abs(x) < 7.5 && abs(y - centroNucleo()) < 8) zona = NUCLEO;
      }
    }
    return zona < 0 ? null : new Impacto(distancia, zona, e, null);
  }

  float centroNucleo() { return ALTURAS_NUCLEO[tipo] * dibujo.height - suelo; }

  void dibujarNucleo(float exposicion, int brillo, int centro) {
    if (tipo < 2) return;
    int fila = constrain(round((centroNucleo() + suelo) / PASO), 0, filas);
    float z = frente[fila][columnas / 2] + 1.8;
    luzCaja(0, centroNucleo(), z, 6.6 + exposicion * 2, 4.4, 1.2, brillo);
    luzCaja(0, centroNucleo(), z + 0.8, 3.1, 3.0, 0.5, centro);
  }
}

class PuntoRelieve {
  final float x, y, z;
  PuntoRelieve(float x, float y, float z) { this.x = x; this.y = y; this.z = z; }
}

class FacetaRelieve {
  final PuntoRelieve a;
  final float ux, uy, uz, vx, vy, vz;
  final int zona, superficie;

  FacetaRelieve(PuntoRelieve a, PuntoRelieve b, PuntoRelieve c, int zona, int superficie) {
    this.a = a;
    ux = b.x - a.x; uy = b.y - a.y; uz = b.z - a.z;
    vx = c.x - a.x; vy = c.y - a.y; vz = c.z - a.z;
    this.zona = zona; this.superficie = superficie;
  }

  float intersectar(Rayo r) {
    float px = r.dy * vz - r.dz * vy, py = r.dz * vx - r.dx * vz, pz = r.dx * vy - r.dy * vx;
    float det = ux * px + uy * py + uz * pz;
    if (abs(det) < 0.00001) return Float.POSITIVE_INFINITY;
    float tx = r.x - a.x, ty = r.y - a.y, tz = r.z - a.z;
    float u = (tx * px + ty * py + tz * pz) / det;
    if (u < -0.00001 || u > 1.00001) return Float.POSITIVE_INFINITY;
    float qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux;
    float v = (r.dx * qx + r.dy * qy + r.dz * qz) / det;
    if (v < -0.00001 || u + v > 1.00001) return Float.POSITIVE_INFINITY;
    float t = (vx * qx + vy * qy + vz * qz) / det;
    return t >= 0 ? t : Float.POSITIVE_INFINITY;
  }
}

// Proyectil (orbe enemigo y devuelto)
class Proyectil {
  float x, y, z, vida = efectos3D.vidaOrbe;
  float vx, vy, vz, fase;
  boolean devuelto;
  final Enemigo fuente;

  Proyectil(float x, float y, float z, float rumboX, float rumboZ, Enemigo fuente) {
    this.x = x; this.y = y; this.z = z;
    this.fuente = fuente;
    fase = random(TWO_PI);
    dirigir(rumboX, 0, rumboZ, efectos3D.velocidadOrbe);
  }

  float radio() { return devuelto ? efectos3D.radioOrbeDevuelto : efectos3D.radioOrbe; }

  void dirigir(float dx, float dy, float dz, float rapidez) {
    float largo = sqrt(dx * dx + dy * dy + dz * dz);
    if (largo < 0.01) { dx = 0; dy = 0; dz = -1; largo = 1; }
    vx = dx * rapidez / largo;
    vy = dy * rapidez / largo;
    vz = dz * rapidez / largo;
  }

  void devolver() {
    devuelto = true;
    vida = 2.3;
    float vel = efectos3D.velocidadOrbeDevuelto;
    if (fuente != null && fuente.vida > 0 && nivel.mapa.visible(x, z, fuente.x, fuente.z, 0)) {
      dirigir(fuente.x - x, -fuente.altoVisible() * 0.63 - fuente.alzada - y, fuente.z - z, vel);
    } else {
      PVector mira = jugador.movimiento.apuntado();
      dirigir(sin(mira.x) * cos(mira.y), sin(mira.y), -cos(mira.x) * cos(mira.y), vel);
    }
  }

  boolean actualizar(float dt) {
    if (vida <= 0) return false;
    vida -= dt;
    fase += dt * (devuelto ? efectos3D.velocidadGiroDevuelto : efectos3D.velocidadGiroOrbe);
    float rapidez = sqrt(vx * vx + vy * vy + vz * vz);
    Rayo ruta = new Rayo(x, y, z, vx / rapidez, vy / rapidez, vz / rapidez);
    float camino = rapidez * dt;
    float muro = nivel.mapa.distanciaEscena(ruta, camino);
    if (devuelto) {
      Impacto primero = null;
      for (Enemigo e : nivel.enemigos) {
        Impacto impacto = nivel.combate.impactoActor(e, ruta, primero == null ? muro : primero.distancia);
        if (impacto != null) primero = impacto;
      }
      if (primero != null) {
        Enemigo e = primero.enemigo;
        e.aturdir();
        e.recibir(max(1, round(efectos3D.danoOrbeDevuelto * MULTIPLICADOR_DANO_JUGADOR)));
        avanzar(ruta, primero.distancia);
        nivel.combate.explosion(x, y, z, efectos3D.radioExplosionDevuelto,
          max(1, round(efectos3D.danoExplosionDevuelto * MULTIPLICADOR_DANO_JUGADOR)),
          e, efectos3D.colorOrbeDevuelto);
        return false;
      }
    } else {
      float choque = ruta.distanciaCaja(jugador.movimiento.x,
        (jugador.movimiento.ojo() - jugador.movimiento.elevacion) * 0.51, jugador.movimiento.z, 22, 30, 22);
      if (choque < muro) {
        avanzar(ruta, choque);
        if (jugador.pararAtaque(x, y, z)) {
          devolver();
          return true;
        }
        jugador.golpeDirigido(max(1, round(efectos3D.danoOrbe * MULTIPLICADOR_DANO_ENEMIGO)), x, z);
        agregarImpacto(x, y, z, efectos3D.colorOrbeEnemigo, 9);
        return false;
      }
    }
    avanzar(ruta, muro);
    if (muro < camino) {
      agregarImpacto(x, y, z, devuelto ? efectos3D.colorOrbeDevuelto : efectos3D.colorOrbeEnemigo, 10);
      return false;
    }
    return vida > 0;
  }

  void avanzar(Rayo ruta, float d) { x += ruta.dx * d; y += ruta.dy * d; z += ruta.dz * d; }

  void dibujar() {
    int tono = devuelto ? efectos3D.colorOrbeDevuelto : efectos3D.colorOrbeEnemigo;
    pushStyle();
    for (int i = 0; i < efectos3D.segmentosEstelaOrbe; i++) {
      stroke(tono, 145 - i * 32);
      strokeWeight(4 - i * 0.7);
      float a = i * 0.012, b = (i + 1) * 0.012;
      line(x - vx * a, y - vy * a, z - vz * a, x - vx * b, y - vy * b, z - vz * b);
    }
    pushMatrix();
    translate(x, y, z);
    dibujarOrbe(radio(), devuelto, fase);
    popMatrix();
    popStyle();
  }
}

void dibujarOrbe(float radio, boolean devuelto, float fase) {
  int energia = devuelto ? efectos3D.colorOrbeDevueltoEnerg : efectos3D.colorOrbeEnergia;
  pushStyle();
  pushMatrix();
  rotateY(fase * 0.69);
  rotateZ(fase * 0.41);
  noStroke();
  for (int i = 0; i < 4; i++) {
    float a = i * HALF_PI, b = a + HALF_PI;
    float ax = radio * cos(a), az = radio * sin(a), bx = radio * cos(b), bz = radio * sin(b);
    fill(i % 2 == 0 ? efectos3D.colorOrbeNucleo : energia);
    beginShape(TRIANGLES);
    vertex(0, -radio, 0); vertex(ax, 0, az); vertex(bx, 0, bz);
    vertex(0, radio, 0);  vertex(bx, 0, bz); vertex(ax, 0, az);
    endShape();
  }
  noFill();
  stroke(energia, 198);
  strokeWeight(1.3);
  for (int anillo = 0; anillo < 2; anillo++) {
    rotateX(1.14);
    float r = radio * (1.42 + anillo * 0.28 + sin(fase) * 0.11);
    beginShape();
    for (int i = 0; i < 12; i++) {
      float a = i * TWO_PI / 12;
      vertex(cos(a) * r, 0, sin(a) * r);
    }
    endShape(CLOSE);
  }
  popMatrix();
  popStyle();
}

// Efectos 3D temporales, sangre y manchas en muros
class Efecto {
  float restante;
  boolean actualizar(float dt) {
    restante -= dt;
    return restante > 0;
  }
  void dibujar() {}
}

class Particula extends Efecto {
  float x, y, z, dx, dy, dz;
  final int tono;

  Particula(float x, float y, float z, int tono) {
    this.x = x; this.y = y; this.z = z; this.tono = tono;
    dx = random(-100, 100);
    dy = random(-130, 15);
    dz = random(-100, 100);
    restante = random(0.13, 0.27);
  }

  boolean actualizar(float dt) {
    x += dx * dt;
    y += dy * dt;
    z += dz * dt;
    dy += dt * efectos3D.gravedadParticulas;
    return super.actualizar(dt);
  }

  void dibujar() {
    float s = efectos3D.tamanoParticula;
    luzCaja(x, y, z, s, s, s, tono);
  }
}

void agregarImpacto(float x, float y, float z, int tono, int cuantos) {
  for (int i = 0; i < cuantos; i++) efectos.add(new Particula(x, y, z, tono));
}

void salpicar(float x, float y, float z, boolean caida) {
  rociar(x, y, z, 0, 0, caida);
}

void rociar(float x, float y, float z, float dirX, float dirZ, boolean caida) {
  if (!efectos3D.sangreActiva) return;
  int n = caida ? efectos3D.gotasPorMuerte : efectos3D.gotasPorImpacto;
  for (int i = 0; i < n; i++) {
    Gota gota = new Gota(x, y, z);
    float empuje = random(28, 122);
    gota.dx += dirX * empuje;
    gota.dz += dirZ * empuje;
    efectos.add(gota);
  }
  if (caida) {
    for (int i = 0; i < efectos3D.fragmentosPorMuerte; i++) efectos.add(new Fragmento(x, y, z));
  }
}

class Fragmento extends Particula {
  Fragmento(float x, float y, float z) {
    super(x, y, z, #9F5261);
    restante = 1.7;
    dy -= 70;
  }

  boolean actualizar(float dt) {
    boolean sigue = super.actualizar(dt);
    if (!nivel.mapa.libre(x, z, 0)) return false;
    if (y >= -2) {
      y = -2;
      nivel.restos.add(this);
      return false;
    }
    return sigue;
  }

  void dibujar() {
    pushMatrix();
    translate(x, y, z);
    rotateY(dx * 0.045);
    luzCaja(0, 0, 0, 10, 4, 6, efectos3D.colorFragmentoCarne);
    luzCaja(-3, -1.2, 0, 7, 2.5, 3, efectos3D.colorFragmentoHueso);
    popMatrix();
  }
}

class Gota extends Particula {
  final float grosor = random(.8, 1.8);

  Gota(float x, float y, float z) {
    super(x, y, z, lerpColor(efectos3D.colorSangreOscura, efectos3D.colorSangreClara, random(1)));
    restante = 1.1;
  }

  boolean actualizar(float dt) {
    boolean sigue = super.actualizar(dt);
    if (!nivel.mapa.libre(x, z, 0)) return false;
    if (y >= -0.4) {
      if (MANCHAS_SANGRE_ACTIVAS && grosor > 1.28) nivel.mancharSuelo(new Mancha(x, z, random(6, 17)));
      return false;
    }
    return sigue;
  }

  void dibujar() {
    pushStyle();
    stroke(tono);
    strokeWeight(grosor);
    line(x - dx * .022, y - dy * .022, z - dz * .022, x, y, z);
    popStyle();
  }
}

class Mancha {
  final float x, z, tamano;
  Mancha(float x, float z, float tamano) { this.x = x; this.z = z; this.tamano = tamano; }
  void dibujar() {
    if (dist(x, z, jugador.movimiento.x, jugador.movimiento.z) > 700) return;
    pushMatrix();
    translate(x, -0.39, z);
    rotateY(x * .31 + z);
    scale(tamano, 1, tamano);
    shape(nivel.escena.santuario.derrames[0]);
    popMatrix();
  }
}

class Trazo extends Efecto {
  final float inicioX, inicioY, inicioZ, x, y, z;
  final boolean pulso;

  Trazo(float x, float y, float z, boolean pulso) {
    inicioX = jugador.movimiento.x + cos(jugador.movimiento.giro) * 10 + sin(jugador.movimiento.giro) * 19;
    inicioY = jugador.movimiento.ojo() + 13;
    inicioZ = jugador.movimiento.z + sin(jugador.movimiento.giro) * 10 - cos(jugador.movimiento.giro) * 19;
    this.x = x; this.y = y; this.z = z;
    this.pulso = pulso;
    restante = pulso ? efectos3D.duracionTrazoPulso : efectos3D.duracionTrazoNormal;
  }

  void dibujar() {
    pushStyle();
    stroke(pulso ? efectos3D.colorTrazoPulso : efectos3D.colorTrazoNormal, restante * (pulso ? 1800 : 3100));
    strokeWeight(pulso ? efectos3D.grosorTrazoPulso : efectos3D.grosorTrazoNormal);
    line(inicioX, inicioY, inicioZ, x, y, z);
    popStyle();
  }
}

class OndaImpacto extends Efecto {
  final float x, y, z, limite, duracion;
  final int tono;

  OndaImpacto(float x, float y, float z, float limite, int tono) {
    this.x = x; this.y = y; this.z = z; this.limite = limite; this.tono = tono;
    duracion = max(0.05, efectos3D.duracionOnda);
    restante = duracion;
  }

  void dibujar() {
    pushStyle();
    noFill();
    stroke(tono, restante * 700);
    strokeWeight(2.8);
    float r = limite * (1 - restante / duracion);
    beginShape();
    for (int i = 0; i < 24; i++) {
      float a = i * TWO_PI / 24;
      vertex(x + cos(a) * r, y, z + sin(a) * r);
    }
    endShape(CLOSE);
    popStyle();
  }
}

class Peligro {
  final float x, z, ancho;
  final boolean franja;
  final int dano;
  float tiempo;
  boolean activo;

  Peligro(float x, float z, float ancho, float aviso, boolean franja, int dano) {
    this.x = x; this.z = z; this.ancho = ancho; this.franja = franja; this.dano = dano;
    tiempo = aviso;
  }

  boolean actualizar(float dt) {
    tiempo -= dt;
    if (tiempo <= 0 && !activo) {
      activo = true;
      tiempo = 0.25;
      if (franja ? abs(jugador.movimiento.x - x) < ancho : dist(x, z, jugador.movimiento.x, jugador.movimiento.z) < ancho) {
        if (jugador.movimiento.elevacion < 19) jugador.golpeDirigido(max(1, round(dano * MULTIPLICADOR_DANO_ENEMIGO)), x, z);
      }
      audio.tocar("jefe");
    }
    return tiempo > 0;
  }

  void dibujar() {
    int tono = activo ? #FF785C : #FFD368;
    if (franja) {
      for (int f = 8; f < nivel.mapa.plano.length - 1; f++) {
        float pz = nivel.mapa.centroZ(f);
        luzCaja(x - ancho, -1, pz, 4, 2, CELDA - 6, tono);
        luzCaja(x + ancho, -1, pz, 4, 2, CELDA - 6, tono);
        if (activo || int(reloj * 10) % 2 == 0) luzCaja(x, -1, pz, ancho * 1.8, 2, 7, tono);
      }
    } else {
      for (int i = 0; i < 16; i++) {
        float a = i * TWO_PI / 16;
        luzCaja(x + cos(a) * ancho, -1, z + sin(a) * ancho, 10, 2, 10, tono);
        if (activo) luzCaja(x + cos(a) * ancho * 0.65, -9, z + sin(a) * ancho * 0.65, 9, 17, 9, tono);
      }
    }
  }
}

class RastroMuro {
  final float x, y, z, giro, ancho, alto;

  RastroMuro(MapaNivel mapa, int col, int fila, int nx, int nz, float px, float py, float pz, float radio) {
    float cx = mapa.centroX(col), cz = mapa.centroZ(fila);
    float borde = CELDA * .5;
    float tangente = nx == 0 ? px - cx : pz - cz;
    ancho = min(radio, max(0, borde - abs(tangente) - .25));
    alto = min(radio * 1.38, max(0, min(-py, mapa.alturaMuroEn(col, fila) + py) - .25));
    x = nx == 0 ? px : cx + nx * (borde + .28);
    z = nz == 0 ? pz : cz + nz * (borde + .28);
    y = py;
    giro = atan2(nx, nz);
  }

  void dibujar(PShape dibujo) {
    if (ancho < 1 || alto < 1 || sq(jugador.movimiento.x - x) + sq(jugador.movimiento.z - z) > sq(720)) return;
    pushMatrix();
    translate(x, y, z);
    rotateY(giro);
    scale(ancho, alto, 1);
    shape(dibujo);
    popMatrix();
  }
}

void sangreTrasImpacto(float x, float y, float z, Rayo disparo) {
  if (!MANCHAS_SANGRE_ACTIVAS || !efectos3D.sangreActiva) return;
  Rayo salida = new Rayo(x, y, z, disparo.dx, disparo.dy, disparo.dz);
  MapaNivel mapa = nivel.mapa;
  float limite = 110;
  float d = mapa.distanciaEscena(salida, limite);
  if (d >= limite) return;
  float px = x + d * salida.dx, py = y + d * salida.dy, pz = z + d * salida.dz;
  int col = mapa.col(px + salida.dx * .2), fila = mapa.fila(pz + salida.dz * .2);
  if (mapa.baldosa(col, fila) != '#') return;
  float dx = px - mapa.centroX(col), dz = pz - mapa.centroZ(fila);
  boolean caraX = abs(dx) > abs(dz);
  if (abs(abs(caraX ? dx : dz) - CELDA * .5) > .3) return;
  int nx = caraX ? (dx < 0 ? -1 : 1) : 0;
  int nz = caraX ? 0 : (dz < 0 ? -1 : 1);
  RastroMuro muro = new RastroMuro(mapa, col, fila, nx, nz, px, py, pz, random(9, 20));
  if (muro.ancho < 1 || muro.alto < 1) return;
  if (nivel.sangreEnMuros.size() >= efectos3D.maxSangreEnMuros) nivel.sangreEnMuros.remove(0);
  nivel.sangreEnMuros.add(muro);
}

class Cascote extends Particula {
  final float medida;
  Cascote(float x, float y, float z) {
    super(x, y, z, efectos3D.colorCascotes);
    medida = random(4, 10);
    restante = 0.72;
    dx *= 1.7;
    dz *= 1.6;
  }

  boolean actualizar(float dt) {
    boolean visible = super.actualizar(dt);
    return visible && y < 1;
  }

  void dibujar() { luzCaja(x, y, z, medida, medida * 0.6, medida, tono); }
}
