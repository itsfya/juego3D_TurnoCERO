// ============================================================================
// MOTOR DE PARTIDA, FÍSICAS, COLISIONES, IA Y AUDIO WEB (Idéntico a Processing)
// ============================================================================
// Posiciones (x, z) en casillas (1 casilla = 82 u. Processing), tiempo dt en s.

const limitar = (n, min, max) => Math.max(min, Math.min(max, n));
const distancia = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const teclas = new Set();
let audioJuego;

// Síntesis procedural de efectos de sonido con Web Audio API
function sonido(frecuencia, duracion = 0.12, tipo = "triangle") {
  if (!AJUSTES.SONIDO || !audioJuego) return;
  const t = audioJuego.currentTime;
  const osc = audioJuego.createOscillator();
  const vol = audioJuego.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(frecuencia, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, frecuencia * 0.3), t + duracion);
  vol.gain.setValueAtTime(0.075, t);
  vol.gain.exponentialRampToValueAtTime(0.001, t + duracion);
  osc.connect(vol);
  vol.connect(audioJuego.destination);
  osc.start(t);
  osc.stop(t + duracion);
}

class Partida {
  constructor(indice) {
    this.indice = limitar(indice, 0, NIVELES.length - 1);
    this.nivel = NIVELES[this.indice];
    this.cfg = CONFIG_SECTORES[this.indice];
    this.puntos = this.nivel.puntos;
    Object.assign(this, this.puntos.INICIO);

    // Misma orientación heroica inicial de Processing en Zona 1 (37° mirando al tubo con vísceras)
    this.yaw = this.indice === 0 ? 37 * Math.PI / 180 : 0;
    this.pitch = 0;
    this.altura = 0;
    this.vy = 0;
    this.salud = 100;
    this.escudo = 100;
    this.bajas = 0;
    this.saltos = 0;
    this.reloj = 0;

    // Marcador y banners (idénticos a Marcador en Motor_Interfaz.pde)
    this.puntosJuego = 0;
    this.combo = 0;
    this.ventanaCombo = 0;
    this.impacto = 0;
    this.eliminacion = false;
    this.sacudida = 0;
    this.evento = "";
    this.tiempoEvento = 0;
    this.titulo = "SECTOR " + (this.indice + 1);
    this.subtitulo = this.cfg.nombre;
    this.tiempoTitulo = 2.4;

    // Arsenal y combate cuerpo a cuerpo
    this.arma = 0;
    this.cargadores = ARMAS.map(a => a[1]);
    this.reserva = ARMAS.map(a => a[1] * 6);
    this.disponibles = ARMAS.map((_, i) => i === 0 || AJUSTES.TODAS_LAS_ARMAS !== false);

    this.fase = "buscar";
    this.patrulla = false;
    this.ola = 0;
    this.mecanismos = new Set();
    this.objetos = this.nivel.suministros.map(o => ({ ...o }));
    this.enemigos = [];
    this.caidos = [];
    this.orbes = [];
    this.manchas = [];
    this.chispas = [];
    this.ondas = [];

    this.espera = 0;
    this.recarga = 0;
    this.parry = 0;
    this.parryEspera = 0;
    this.bloqueo = 0;
    this.martillo = 0;
    this.comboMartillo = 0;
    this.cadenaHasta = 0;
    this.contraHasta = 0;
    this.desliz = 0;
    this.impulso = 0;
    this.impulsoEspera = 0;
    this.rapidez = 0;
    this.flash = 0;
    this.herida = 0;
    this.ultimoDano = -10;
    this.pasos = 0;
    this.ecoHasta = 0;
    this.alturaCompuerta = 0;
    this.aviso = "";
    this.avisoHasta = 0;
    this.miraX = 0;
    this.miraY = 0;
    this.fin = "";
    this.ascensor = 0;

    // Colocar patrulla inicial igual que Processing
    if (AJUSTES.ENEMIGOS) {
      this.patrulla = true;
      for (const e of this.nivel.patrulla) this.aparecer(e);
    }
  }

  anunciar(t, sub, dur = 1.8) {
    this.titulo = t;
    this.subtitulo = sub;
    this.tiempoTitulo = dur;
  }

  avisar(texto) {
    this.aviso = texto;
    this.avisoHasta = this.reloj + 2.1;
  }

  marcarEvento(txt, premio = 0) {
    this.evento = txt;
    this.puntosJuego += premio;
    this.tiempoEvento = 0.85;
  }

  agregarChispas(x, y, z, col, n = 8) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 0.8 + Math.random() * 2.2;
      this.chispas.push({ x, y, z, vx: Math.cos(a) * sp, vy: 0.7 + Math.random() * 1.8, vz: Math.sin(a) * sp, t: 0.24 + Math.random() * 0.22, col });
    }
  }

  agregarOnda(x, y, z, radio, col) {
    this.ondas.push({ x, y, z, radio, col, t: 0.34, max: 0.34 });
  }

  get fija() {
    return this.fase === "oleadas" && !this.puestoLibre && AJUSTES.MOVIMIENTO_ENEMIGO && AJUSTES.ARMAS_DE_FUEGO;
  }

  get puerta() {
    return ["puesto", "jefe", "salida"].includes(this.fase);
  }

  get ojo() {
    const agachado = this.desliz > 0 ? Math.sin(Math.PI * limitar(this.desliz / 0.75, 0, 1)) * 0.28 : 0;
    const bob = AJUSTES.BALANCEO_CAMARA ? 0.019 * Math.sin(this.pasos) + Math.sin(this.reloj * 86) * this.sacudida * 0.10 : 0;
    return 62 / 82 + this.altura - agachado + (this.fija ? 0 : bob);
  }

  baldosa(x, z) {
    return this.nivel.plano[Math.round(z)]?.[Math.round(x)] || "#";
  }

  muro(x, z, actor = false) {
    const t = this.baldosa(x, z);
    if ("#xmdsg".includes(t)) return true;
    if (t === "|") return !this.puerta;
    if (!actor && (t === "J" || t === "T") && Math.abs(x - Math.round(x)) < 0.17) {
      return t === "J" ? this.altura < 0.23 : this.desliz <= 0;
    }
    return false;
  }

  libre(x, z, r = 0.16, actor = false) {
    for (const dx of [-r, r]) {
      for (const dz of [-r, r]) {
        if (this.muro(x + dx, z + dz, actor)) return false;
      }
    }
    for (const m of this.nivel.muebles) {
      if (!"MCLlEBKUAuRP".includes(m.modelo) || Math.abs(m.x - x) > 0.9 || Math.abs(m.z - z) > 0.9) continue;
      const dx = x - m.x, dz = z - m.z, c = Math.cos(m.giro), s = Math.sin(m.giro);
      const medidas = { M: [0.39, 0.19], C: [0.13, 0.13], L: [0.13, 0.18], l: [0.13, 0.18], R: [0.49, 0.035], P: [0.49, 0.045], K: [0.17, 0.12], E: [0.39, 0.16] };
      const [a, b] = medidas[m.modelo] || [0.30, 0.18];
      if (Math.abs(dx * c + dz * s) < a + r && Math.abs(-dx * s + dz * c) < b + r) return false;
    }
    return true;
  }

  mover(obj, dx, dz, actor = false) {
    if (this.libre(obj.x + dx, obj.z, 0.15, actor)) obj.x += dx;
    if (this.libre(obj.x, obj.z + dz, 0.15, actor)) obj.z += dz;
  }

  visible(a, b) {
    const pasos = Math.ceil(distancia(a, b) * 5);
    for (let i = 1; i < pasos; i++) {
      if (this.muro(a.x + (b.x - a.x) * i / pasos, a.z + (b.z - a.z) * i / pasos, true)) return false;
    }
    return true;
  }

  objetivo() {
    if (this.fase === "buscar") return "Busca " + this.cfg.pieza.toLowerCase() + ". H para rastrear.";
    if (this.fase === "reparar") {
      const nec = Object.keys(this.puntos).filter(k => k.startsWith("MECANISMO")).length;
      return this.cfg.mision + (nec > 1 ? "  " + this.mecanismos.size + "/" + nec : "");
    }
    if (this.fase === "puesto") return "Cruza la compuerta y activa el puesto.";
    if (this.fase === "oleadas") return "Oleada " + this.ola + "/" + this.nivel.oleadas.length + " · Restan " + this.enemigos.filter(e => e.oleada).length;
    if (this.fase === "jefe") return "Derrota a " + ["El Capataz", "La Bobina", "El Celador"][this.indice] + ".";
    return this.ascensor > 0 ? "El ascensor está subiendo." : (this.cfg.tieneAscensor ? "Sube al ascensor." : "Avanza a la salida marcada.");
  }

  destinos() {
    if (this.fase === "buscar") return ["PIEZA"];
    if (this.fase === "reparar") return Object.keys(this.puntos).filter(k => k.startsWith("MECANISMO") && !this.mecanismos.has(k));
    return { puesto: ["PUESTO"], salida: ["SALIDA"] }[this.fase] || [];
  }

  interactuar() {
    if (this.fija) {
      this.puestoLibre = true;
      this.miraX = this.miraY = 0;
      this.avisar("Movimiento libre · Completa la oleada");
      return;
    }
    const id = this.destinos().find(k => distancia(this, this.puntos[k]) < 1.15);
    if (!id) {
      this.avisar(this.objetivo());
      return;
    }
    sonido(540);
    if (id === "PIEZA") {
      this.fase = "reparar";
      this.anunciar(this.cfg.pieza.toUpperCase(), "Guardado en el inventario", 1.5);
    } else if (id.startsWith("MECANISMO")) {
      this.mecanismos.add(id);
      if (!this.destinos().length) {
        this.fase = "puesto";
        if (this.cfg.armaMision >= 0) this.disponibles[this.cfg.armaMision] = true;
        this.anunciar("COMPUERTA ABIERTA", "Avanza al puesto de defensa", 1.7);
      }
    } else if (id === "PUESTO") {
      this.fase = "oleadas";
      this.yaw = 0;
      this.pitch = 0;
      this.miraX = this.miraY = 0;
      Object.assign(this, this.puntos.PUESTO);
      this.siguienteOleada();
    } else if (id === "SALIDA" && this.ascensor <= 0) {
      this.fin = this.indice === 2 ? "victoria" : "siguiente";
    }
  }

  aparecer(datos, jefe = false) {
    const copias = jefe ? 1 : limitar(Math.round(AJUSTES.CANTIDAD_COPIAS_ENEMIGOS || 1), 1, 6);
    for (let c = 0; c < copias; c++) {
      let ex = datos.x, ez = datos.z;
      if (c > 0) {
        const ang = c * 2.39996;
        for (let d = 0.45; d <= 1.6; d += 0.35) {
          const px = datos.x + Math.cos(ang) * d, pz = datos.z + Math.sin(ang) * d;
          if (this.libre(px, pz, 0.2, true) && Math.hypot(px - this.x, pz - this.z) > 0.9) {
            ex = px; ez = pz; break;
          }
        }
      }
      this.enemigos.push({
        ...datos, x: ex, z: ez, jefe,
        vida: jefe ? 280 + 70 * this.indice : [58, 48, 92][datos.tipo],
        fase: this.enemigos.length * 1.7,
        espera: 0.9 + Math.random(),
        carga: 0,
        oleada: this.fase === "oleadas"
      });
    }
  }

  siguienteOleada() {
    if (AJUSTES.ENEMIGOS && this.ola < this.nivel.oleadas.length) {
      for (const ficha of this.nivel.oleadas[this.ola++]) this.aparecer(ficha);
      this.cargadores[this.arma] = ARMAS[this.arma][1];
      this.reserva[this.arma] += 12 * limitar(AJUSTES.CANTIDAD_COPIAS_ENEMIGOS || 1, 1, 4);
      this.anunciar("OLEADA " + this.ola + " / " + this.nivel.oleadas.length, "Defiende el puesto", 1.55);
      sonido(340, 0.22, "sawtooth");
    } else if (AJUSTES.ENEMIGOS && AJUSTES.JEFES) {
      this.fase = "jefe";
      this.aparecer({ ...this.puntos.JEFE, tipo: this.indice + 3 }, true);
      this.anunciar(["EL CAPATAZ", "LA BOBINA", "EL CELADOR"][this.indice], "Movimiento restaurado", 2.4);
      sonido(180, 0.32, "sawtooth");
    } else {
      this.liberar();
    }
  }

  liberar() {
    this.fase = "salida";
    this.orbes = [];
    this.ascensor = this.cfg.tieneAscensor ? 2.4 : 0;
    this.anunciar(this.cfg.tieneAscensor ? "ASCENSOR EN MARCHA" : "SECTOR LIBRE",
      this.cfg.tieneAscensor ? "Sigue las luces al final de la cubierta" : "Salida al final de la sala", 2.4);
  }

  recargar() {
    if (this.recarga || !this.reserva[this.arma] || this.cargadores[this.arma] >= ARMAS[this.arma][1]) return;
    this.recarga = 0.95;
    sonido(155);
  }

  cambiar(i) {
    const idx = (i + ARMAS.length) % ARMAS.length;
    if (this.disponibles[idx]) {
      this.arma = idx;
      this.recarga = 0;
    }
  }

  defensa() {
    if (this.parryEspera <= 0) {
      this.parry = (AJUSTES.VENTANA_PARRY_MS ?? 280) / 1000;
      this.parryEspera = 0.62;
      sonido(740, 0.17);
    }
  }

  dano(n) {
    if (this.parry > 0) {
      this.parry = 0;
      this.contraHasta = this.reloj + 1.15;
      this.salud = Math.min(100, this.salud + 8);
      this.escudo = Math.min(100, this.escudo + 34);
      this.sacudida = 0.12;
      this.marcarEvento("PARRY", 125);
      this.agregarOnda(this.x, 0.45, this.z, 2.2, [0.40, 0.90, 1.0]);
      sonido(930, 0.18);
      return;
    }
    if (this.impulso > 0) return;
    const absorbido = Math.min(n, this.escudo);
    this.escudo -= absorbido;
    if (absorbido > 0) {
      this.bloqueo = 0.8;
      this.marcarEvento(this.escudo <= 0 ? "ESCUDO ROTO" : "BLOQUEO", 0);
    }
    this.salud -= n - absorbido;
    this.ultimoDano = this.reloj;
    this.herida = 0.24;
    this.sacudida = 0.18;
    if (this.salud <= 0) this.fin = "derrota";
  }

  herir(e, n, cabeza = false) {
    if (e.vida <= 0) return;
    e.vida -= n;
    e.impacto = 0.14;
    this.impacto = e.vida <= 0 ? 0.23 : 0.11;
    this.eliminacion = e.vida <= 0;
    this.agregarChispas(e.x, 0.55, e.z, [0.75, 0.12, 0.16], e.vida <= 0 ? 12 : 5);
    if (cabeza && e.vida > 0) this.marcarEvento("CABEZA", 18);
    if (e.vida <= 0) {
      this.bajas++;
      this.combo++;
      this.ventanaCombo = 3.6;
      this.puntosJuego += (e.jefe ? 750 : 100) * Math.min(this.combo, 6);
      this.caidos.push({ ...e });
      this.manchas.push({ x: e.x, z: e.z });
      if (e.jefe) this.liberar();
    }
  }

  disparar(martillo = false) {
    if (this.fin) return;
    if (martillo) {
      if (this.martillo > 0) return;
      this.comboMartillo = this.reloj < this.cadenaHasta ? (this.comboMartillo % 3) + 1 : 1;
      const contra = this.contraHasta > this.reloj;
      this.contraHasta = 0;
      this.martillo = this.comboMartillo === 3 ? 0.44 : 0.29;
      this.cadenaHasta = this.reloj + 0.87;
      sonido(83, 0.16, "sawtooth");
      const dmg = contra ? 98 : this.comboMartillo === 3 ? 62 : 36;
      for (const e of this.enemigos) {
        if (e.vida <= 0 || !this.visible(this, e)) continue;
        const p = proyectar(this, e.x, 0.5, e.z);
        if (p && p.z < 1.45 && Math.abs(p.x) < 0.92) {
          this.herir(e, dmg * ((AJUSTES.DANO_PCT ?? 100) / 100), false);
          this.sacudida = 0.10;
        }
      }
      return;
    }

    if (this.espera > 0 || !AJUSTES.ARMAS_DE_FUEGO || this.recarga) return;
    const a = ARMAS[this.arma];
    if (!this.cargadores[this.arma]) { this.recargar(); return; }

    const multCad = Math.max(0.2, AJUSTES.MULTIPLICADOR_CADENCIA_ARMAS || 1);
    this.espera = 1 / (a[3] * multCad);
    this.flash = 0.10;
    this.sacudida = Math.max(this.sacudida, this.arma === 1 ? 0.08 : 0.038);
    sonido(130 + this.arma * 18, 0.14, "sawtooth");
    this.cargadores[this.arma]--;

    let mejor = null, distanciaMin = Infinity, cabeza = false;
    for (const e of this.enemigos) {
      if (e.vida <= 0 || !this.visible(this, e)) continue;
      const alto = e.jefe ? 1.48 : 0.91, radio = e.jefe ? 0.43 : 0.28;
      const p = proyectar(this, e.x, alto * 0.53, e.z);
      if (!p || p.z >= distanciaMin) continue;
      const mx = this.fija ? this.miraX : 0, my = this.fija ? this.miraY : 0;
      if (Math.abs(p.x - mx) < radio * p.fx / p.z && Math.abs(p.y - my) < alto * 0.53 * p.fy / p.z) {
        mejor = e;
        distanciaMin = p.z;
        cabeza = my > p.y + alto * 0.23 * p.fy / p.z;
      }
    }
    const multDano = (AJUSTES.DANO_PCT ?? 100) / 100;
    if (mejor) {
      this.herir(mejor, a[2] * a[4] * multDano * (cabeza ? 1.7 : 1), cabeza);
      if (this.arma === 6) {
        this.agregarOnda(mejor.x, 0.45, mejor.z, 2.8, [1.0, 0.55, 0.35]);
        for (const otro of this.enemigos) {
          if (otro !== mejor && otro.vida > 0 && distancia(otro, mejor) < 2.2) this.herir(otro, 55 * multDano);
        }
      }
    }
  }

  accion(k) {
    if (k === "KeyE") this.interactuar();
    if (k === "KeyF") this.defensa();
    if (k === "KeyQ") this.disparar(true);
    if (k === "KeyR") this.recargar();
    if (k === "KeyV" && this.altura <= 0 && !this.fija) { this.vy = 3.6; this.saltos++; sonido(280, 0.1); }
    if (k === "KeyC" && !this.fija) { this.desliz = 0.72; sonido(160, 0.14); }
    if (k.startsWith("Shift") && !this.fija && this.impulsoEspera <= 0) {
      this.impulso = 0.19;
      this.impulsoEspera = 0.66;
      sonido(420, 0.12);
    }
    if (/^Digit[1-7]$/.test(k)) this.cambiar(Number(k.slice(-1)) - 1);
    if (k === "KeyH") {
      this.ecoHasta = this.reloj + 3.0;
      sonido(620, 0.18);
      this.anunciar("SONDA DE INDUCCIÓN", this.objetivo(), 1.7);
    }
  }

  actualizar(dt) {
    this.reloj += dt;
    for (const k of ["espera", "parry", "parryEspera", "bloqueo", "martillo", "flash", "herida", "impulso", "impulsoEspera", "desliz", "rapidez", "ascensor", "impacto", "sacudida", "tiempoEvento", "tiempoTitulo", "ventanaCombo"]) {
      this[k] = Math.max(0, this[k] - dt);
    }
    if (this.ventanaCombo === 0) this.combo = 0;

    // Apertura animada de la compuerta central
    const avanceP = dt * (this.puerta ? 2.1 : -2.6);
    this.alturaCompuerta = limitar(this.alturaCompuerta + avanceP, 0, 112 / 82);

    if (this.recarga > 0 && (this.recarga -= dt) <= 0) {
      const n = Math.min(ARMAS[this.arma][1] - this.cargadores[this.arma], this.reserva[this.arma]);
      this.cargadores[this.arma] += n;
      this.reserva[this.arma] -= n;
      this.recarga = 0;
    }
    if (this.reloj - this.ultimoDano > 2.2) this.escudo = Math.min(100, this.escudo + 20 * dt);

    const eje = (a, b) => Number(teclas.has(a)) - Number(teclas.has(b));
    const giro = eje("ArrowRight", "ArrowLeft");
    const vertical = eje("ArrowUp", "ArrowDown");

    if (this.fija) {
      this.miraX = limitar(this.miraX + giro * dt * 1.8, -1, 1);
      this.miraY = limitar(this.miraY + vertical * dt * 1.8, -1, 1);
    } else {
      this.yaw += giro * dt * AJUSTES.GIRO_TECLADO;
      this.pitch = limitar(this.pitch + vertical * dt * 1.5, -0.9, 0.9);
      const adelante = limitar(eje("KeyW", "KeyS") + (typeof controlesWeb !== "undefined" ? controlesWeb.stickIzqY : 0), -1, 1) || (this.desliz || this.impulso ? 1 : 0);
      const lado = limitar(eje("KeyD", "KeyA") + (typeof controlesWeb !== "undefined" ? controlesWeb.stickIzqX : 0), -1, 1);
      const mag = Math.max(1, Math.hypot(adelante, lado));
      const baseVel = (AJUSTES.VELOCIDAD_CAMINAR ?? 275) / 82;
      const v = (this.impulso ? 8 : this.desliz ? 5.3 : this.rapidez ? baseVel * 1.38 : baseVel) * dt / mag;
      this.mover(this, (adelante * Math.sin(this.yaw) + lado * Math.cos(this.yaw)) * v, (adelante * Math.cos(this.yaw) - lado * Math.sin(this.yaw)) * v);
      if (Math.abs(adelante) > 0.05 || Math.abs(lado) > 0.05) this.pasos += dt * 13;
    }

    this.vy -= 10 * dt;
    this.altura = Math.max(0, this.altura + this.vy * dt);
    if (!this.altura) this.vy = 0;

    if (teclas.has("Space") || (typeof controlesWeb !== "undefined" && controlesWeb.disparoMando)) this.disparar();

    for (const o of this.objetos) {
      if (!o.usado && distancia(this, o) < 0.65) {
        o.usado = true;
        sonido(630);
        if (o.tipo === "SALUD") this.salud = Math.min(100, this.salud + 30);
        if (o.tipo === "ESCUDO") this.escudo = 100;
        if (o.tipo === "ACELERADOR") this.rapidez = 6;
        if (o.tipo === "MUNICION") this.reserva = this.reserva.map((v, i) => v + ARMAS[i][1] * 2);
      }
    }

    for (const e of this.enemigos) if (e.vida > 0) this.actualizarEnemigo(e, dt);
    this.enemigos = this.enemigos.filter(e => e.vida > 0);
    if (this.fase === "oleadas" && !this.enemigos.some(e => e.oleada)) this.siguienteOleada();

    for (const o of this.orbes) {
      o.t -= dt; o.x += o.dx * dt; o.z += o.dz * dt;
      if (this.muro(o.x, o.z, true)) o.t = 0;
      if (!o.devuelto && distancia(o, this) < 0.46) {
        if (this.parry > 0) {
          o.dx *= -1.6; o.dz *= -1.6; o.devuelto = true;
          this.marcarEvento("PARRY", 125);
          this.agregarOnda(this.x, 0.55, this.z, 2.0, [0.4, 0.9, 1]);
          sonido(890);
        } else {
          this.dano(17);
          o.t = 0;
        }
      }
      if (o.devuelto) {
        for (const e of this.enemigos) {
          if (distancia(e, o) < 0.52) { this.herir(e, 80); o.t = 0; break; }
        }
      }
    }
    this.orbes = this.orbes.filter(o => o.t > 0);

    for (const ch of this.chispas) { ch.t -= dt; ch.x += ch.vx * dt; ch.y = Math.max(0.02, ch.y + ch.vy * dt); ch.vy -= 5 * dt; ch.z += ch.vz * dt; }
    this.chispas = this.chispas.filter(ch => ch.t > 0);
    for (const on of this.ondas) on.t -= dt;
    this.ondas = this.ondas.filter(on => on.t > 0);
  }

  actualizarEnemigo(e, dt) {
    const d = Math.max(0.01, distancia(this, e));
    const dx = (this.x - e.x) / d, dz = (this.z - e.z) / d;
    e.impacto = Math.max(0, (e.impacto || 0) - dt);
    if (d > 9 && !e.oleada && !e.jefe) return;
    const forzado = AJUSTES.FORZAR_ATAQUE_ENEMIGOS;
    const tipo = e.jefe ? (e.tipo === 3 ? 1 : 2) : (forzado >= 0 && forzado <= 2 ? forzado : (AJUSTES.ATAQUE_POR_TIPO[e.tipo] ?? 0));

    e.espera -= dt;
    if (e.carga > 0) {
      e.carga -= dt;
      if (e.carga <= 0) {
        if (tipo === 2) this.orbes.push({ x: e.x, z: e.z, dx: dx * 3, dz: dz * 3, t: 4 });
        else if (d < (tipo === 1 ? 1.65 : 0.95) && this.visible(e, this)) this.dano(e.jefe ? 24 : 12);
        e.espera = e.jefe ? 0.95 : 1.5;
      }
    } else if (AJUSTES.ATAQUES_ENEMIGOS && d < (tipo === 2 ? 6 : tipo === 1 ? 1.5 : 0.8) && e.espera <= 0 && this.visible(e, this)) {
      e.carga = 0.55;
    } else if (AJUSTES.MOVIMIENTO_ENEMIGO && d > (tipo === 2 ? 2.5 : 0.49)) {
      const v = dt * (tipo === 1 ? 1.28 : 0.82);
      this.mover(e, dx * v, dz * v, true);
    }
  }
}

let aspecto = 1.6;
function proyectar(j, x, y, z) {
  const dx = x - j.x, dz = z - j.z, dy = y - j.ojo;
  const delante = dx * Math.sin(j.yaw) + dz * Math.cos(j.yaw);
  const profundidad = delante * Math.cos(j.pitch) + dy * Math.sin(j.pitch);
  if (profundidad < 0.02) return null;
  const fy = 1 / Math.tan(limitar(AJUSTES.VISION_GRADOS, 45, 100) * Math.PI / 360);
  const fx = fy / aspecto;
  return {
    x: (dx * Math.cos(j.yaw) - dz * Math.sin(j.yaw)) * fx / profundidad,
    y: (dy * Math.cos(j.pitch) - delante * Math.sin(j.pitch)) * fy / profundidad,
    z: profundidad, fx, fy
  };
}
