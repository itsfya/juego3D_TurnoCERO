// ============================================================================
// MOTOR COMPLETO DE PARTIDA, FÍSICAS, BALÍSTICA, IA, 3 JEFES Y AUDIO PCM (1:1)
// ============================================================================
// Réplica exacta línea por línea de:
//   - Motor_Partida.pde  (Estados, Delta-Time acotado a 0.04s, Audio PCM 22050 Hz)
//   - Motor_Actores.pde  (Jugador, Movilidad, Arma, Enemigo, Jefe, PoseEnemigo,
//                         CuerpoEnemigo, RelieveEnemigo, Proyectil, Peligro, Efectos)
//   - Motor_Nivel.pde    (Nivel, MapaNivel BFS, Arsenal, CombateNivel Raycast, Puesto, Objeto)
//
// Todas las coordenadas internas usan exactamente las unidades de Processing:
//   CELDA = 82, X positiva al este, Y negativa hacia arriba, Z negativa al norte.

const limitar = (n, min, max) => Math.max(min, Math.min(max, n));
const interpolar = (a, b, t) => a + (b - a) * t;
const dist2D = (x1, z1, x2, z2) => Math.hypot(x2 - x1, z2 - z1);
const distancia = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const teclas = new Set();

const EXPLORACION = 0, ASALTO = 1, DUELO = 2, SECTOR_LIBRE = 3;
const CUERPO = 0, CABEZA = 1, EXTREMIDAD = 2, NUCLEO = 3;
const TORSO = 0, BRAZO_I = 1, BRAZO_D = 2, PIERNA_I = 3, PIERNA_D = 4, PARTES_ENEMIGO = 5;
const SALUD = 0, MUNICION = 1, ESCUDO = 2, ACELERADOR = 3, FUSIBLE = 4, GENERADOR = 5, CONSOLA = 6, SALIDA = 7, PIEZA = 8;

const MENU = 0, JUEGO = 1, PAUSA = 2, DERROTA = 3, VICTORIA = 4, INVENTARIO = 5, AJUSTES_PANTALLA = 6, EDICION = 7;

// ============================================================================
// 1. SÍNTESIS DE AUDIO PCM EN MEMORIA RAM IDÉNTICA A Motor_Partida.pde (Audio)
// ============================================================================
function hashJavaString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  return h;
}

function crearRngSimple(semilla) {
  let s = (semilla ^ 0x5DEECE66D) >>> 0;
  if (s === 0) s = 123456789;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

class SistemaAudioPCM {
  constructor() {
    this.ctx = null;
    this.buffers = {};
    this.generado = false;
    this.silencio = !AJUSTES.SONIDO;
    this.modoAmbiente = -1;
    this.nodoFondo = null;
  }

  asegurarContexto() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    if (!this.generado && this.ctx) {
      this.generado = true;
      this.generarTodos();
    }
    return Boolean(this.ctx);
  }

  generarTodos() {
    const defs = [
      ["arma0", 0.14, 230, 60, 0.40, 0.76],
      ["arma1", 0.25, 139, 42, 0.49, 0.82],
      ["arma2", 0.17, 790, 150, 0.28, 0.13],
      ["arma3", 0.33, 260, 41, 0.48, 0.57],
      ["arma4", 0.27, 1130, 218, 0.28, 0.27],
      ["arma5", 0.096, 280, 85, 0.34, 0.64],
      ["arma6", 0.45, 320, 45, 0.44, 0.50],
      ["recarga", 0.27, 450, 218, 0.20, 0.78],
      ["paso", 0.08, 125, 53, 0.09, 0.81],
      ["objeto", 0.23, 420, 1080, 0.24, 0.02],
      ["dolor", 0.21, 146, 52, 0.32, 0.58],
      ["impacto", 0.07, 260, 104, 0.14, 0.70],
      ["caida", 0.20, 126, 63, 0.30, 0.45],
      ["zombi", 0.35, 106, 82, 0.20, 0.31],
      ["alarma", 0.46, 341, 530, 0.19, 0.08],
      ["jefe", 0.32, 113, 39, 0.38, 0.64],
      ["exito", 0.64, 320, 820, 0.22, 0.02],
      ["impulso", 0.21, 190, 415, 0.19, 0.61],
      ["descarga", 0.24, 620, 130, 0.25, 0.21],
      ["rejilla", 0.31, 520, 212, 0.27, 0.66],
      ["cortocircuito", 0.54, 485, 29, 0.32, 0.79],
      ["rotura", 0.43, 168, 39, 0.47, 0.72],
      ["bobina", 0.38, 230, 760, 0.28, 0.19],
      ["raspar", 0.34, 137, 62, 0.31, 0.84],
      ["saltoEnemigo", 0.16, 123, 198, 0.20, 0.51],
      ["parryListo", 0.14, 260, 670, 0.19, 0.20],
      ["parry", 0.34, 620, 1650, 0.30, 0.12],
      ["escudo", 0.23, 420, 114, 0.27, 0.35],
      ["ambiente", 8.0, 0, 0, 0.11, 0],
      ["ascensor", 3.25, 45, 98, 0.26, 0.46],
      ["asedio", 8.0, 0, 0, 0.15, 0]
    ];
    for (const d of defs) this.crearClip(...d);
  }

  crearClip(nombre, duracion, f0, f1, volumen, ruido) {
    const frecuencia = 22050;
    const cantidad = Math.max(1, Math.floor(duracion * frecuencia));
    const buf = this.ctx.createBuffer(1, cantidad, frecuencia);
    const canal = buf.getChannelData(0);
    const rng = crearRngSimple(hashJavaString(nombre));
    let fase = 0, filtrado = 0;
    const TWO_PI = Math.PI * 2;

    for (let i = 0; i < cantidad; i++) {
      const t = i / cantidad;
      fase += TWO_PI * interpolar(f0, f1, t) / frecuencia;
      let env = Math.min(1, i / 70) * Math.pow(1 - t, 1.55);
      if (nombre === "recarga" || nombre === "alarma") env *= Math.floor(i / 1200) % 2 === 0 ? 1 : 0.18;
      const tono = Math.sin(fase) * 0.78 + Math.sin(fase * 2) * 0.22;
      let mezcla = tono * (1 - ruido) + (rng() * 2 - 1) * ruido;

      if (nombre === "ambiente" || nombre === "asedio") {
        const tiempo = i / frecuencia;
        const motor = Math.sin(TWO_PI * 46 * tiempo) * 0.46 + Math.sin(TWO_PI * 47.5 * tiempo) * 0.34;
        const metal = Math.sin(TWO_PI * 103.25 * tiempo) * Math.sin(TWO_PI * 0.625 * tiempo) * 0.15;
        const pulso = Math.pow(0.5 + 0.5 * Math.cos(TWO_PI * (nombre === "asedio" ? 2 : 0.75) * tiempo), 6);
        mezcla = metal + motor * pulso * 0.65 + motor * 0.35;
        env = 1;
      } else if (nombre === "zombi" || nombre.startsWith("arma") || nombre === "jefe") {
        filtrado += (mezcla - filtrado) * 0.13;
        const eco = i > 1500 ? canal[i - 1500] / Math.max(0.01, volumen) : 0;
        mezcla = mezcla * 0.55 + filtrado * 0.80 + eco * 0.76;
      }
      canal[i] = limitar(mezcla * env * volumen, -1, 1);
    }
    this.buffers[nombre] = buf;
  }

  tocar(nombre) {
    if (this.silencio || !AJUSTES.SONIDO) return;
    if (!this.asegurarContexto()) return;
    const buf = this.buffers[nombre];
    if (!buf) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.ctx.destination);
      src.start(0);
    } catch {}
  }

  alternarSilencio() {
    this.silencio = !this.silencio;
    AJUSTES.SONIDO = !this.silencio;
    if (this.silencio) this.detenerAmbiente();
  }

  detenerAmbiente() {
    if (this.nodoFondo) {
      try { this.nodoFondo.stop(); } catch {}
      this.nodoFondo = null;
    }
    this.modoAmbiente = -1;
  }

  ambiente(habilitado, combate) {
    const siguiente = (!habilitado || this.silencio || !AJUSTES.SONIDO || !this.ctx || this.ctx.state !== "running")
      ? -1 : (combate ? 1 : 0);
    if (siguiente === this.modoAmbiente) return;
    if (this.nodoFondo) {
      try { this.nodoFondo.stop(); } catch {}
      this.nodoFondo = null;
    }
    this.modoAmbiente = siguiente;
    if (siguiente < 0 || !this.generado) return;
    const buf = this.buffers[siguiente === 1 ? "asedio" : "ambiente"];
    if (!buf) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(this.ctx.destination);
      src.start(0);
      this.nodoFondo = src;
    } catch {}
  }
}

const audio = new SistemaAudioPCM();

// ============================================================================
// 2. BALANCE Y MARCADOR (Idénticos a Motor_Interfaz.pde)
// ============================================================================
class BalanceJuego {
  constructor() {
    this.caminar  = { clave: "velocidad", etiqueta: "Velocidad al caminar", unidad: " u/s", inicial: 275, valor: 275, min: 120, max: 600, paso: 15 };
    this.parry    = { clave: "parry_ms", etiqueta: "Ventana de parry", unidad: " ms", inicial: 280, valor: 280, min: 180, max: 520, paso: 20 };
    this.dano     = { clave: "dano_pct", etiqueta: "Daño de armas", unidad: " %", inicial: 100, valor: 100, min: 75, max: 175, paso: 5 };
    this.luz      = { clave: "halos_pct", etiqueta: "Intensidad de luces", unidad: " %", inicial: 75, valor: 75, min: 0, max: 100, paso: 10 };
    this.sombra   = { clave: "sombras_pct", etiqueta: "Intensidad de sombras", unidad: " %", inicial: 72, valor: 72, min: 0, max: 100, paso: 10 };
    this.municion = { clave: "cargadores_por_oleada", etiqueta: "Reabastecimiento entre oleadas", unidad: " carg.", inicial: 1, valor: 1, min: 0, max: 3, paso: 1 };
    this.parametros = [this.caminar, this.parry, this.dano, this.luz, this.sombra, this.municion];
    this.aviso = "Valores iniciales activos";
    this.cargar();
  }

  fijar(p, nuevo) {
    p.valor = limitar(Math.round(nuevo), p.min, p.max);
  }

  cargar() {
    this.restaurar();
    try {
      const raw = localStorage.getItem("turnoCero_balance");
      if (!raw) { this.aviso = "Valores iniciales activos"; return; }
      const datos = JSON.parse(raw);
      for (const p of this.parametros) {
        if (typeof datos[p.clave] === "number" && Number.isFinite(datos[p.clave])) {
          this.fijar(p, datos[p.clave]);
        }
      }
      this.aviso = "Valores guardados aplicados";
    } catch {
      this.restaurar();
    }
  }

  guardarSesion() {
    try {
      const obj = {};
      for (const p of this.parametros) obj[p.clave] = p.valor;
      localStorage.setItem("turnoCero_balance", JSON.stringify(obj));
    } catch {}
  }

  restaurar() {
    this.caminar.inicial = limitar(Math.round(AJUSTES.VELOCIDAD_CAMINAR), this.caminar.min, this.caminar.max);
    for (const p of this.parametros) p.valor = p.inicial;
    try { localStorage.removeItem("turnoCero_balance"); } catch {}
    this.aviso = "Valores iniciales activos";
  }
}

const balance = new BalanceJuego();

class Marcador {
  constructor() {
    this.puntos = 0;
    this.combo = 0;
    this.mejorCombo = 0;
    this.ventana = 0;
    this.impacto = 0;
    this.sacudida = 0;
    this.anuncio = 0;
    this.tiempoEvento = 0;
    this.eliminacion = false;
    this.principal = "";
    this.secundario = "";
    this.evento = "";
  }

  actualizar(dt) {
    this.ventana = Math.max(0, this.ventana - dt);
    if (this.ventana === 0) this.combo = 0;
    this.impacto = Math.max(0, this.impacto - dt);
    this.sacudida = Math.max(0, this.sacudida - dt * 2.5);
    this.anuncio = Math.max(0, this.anuncio - dt);
    this.tiempoEvento = Math.max(0, this.tiempoEvento - dt);
  }

  defensa(texto, premio) {
    this.evento = texto;
    this.puntos += premio;
    this.tiempoEvento = 0.85;
  }

  golpe(baja, jefe) {
    this.eliminacion = baja || (this.impacto > 0 && this.eliminacion);
    this.impacto = this.eliminacion ? 0.23 : 0.11;
    if (!baja) return;
    this.combo++;
    this.mejorCombo = Math.max(this.mejorCombo, this.combo);
    this.puntos += (jefe ? 750 : 100) * Math.min(this.combo, 6);
    this.ventana = AJUSTES.TIEMPO_COMBO;
  }

  titulo(titulo, detalle, duracion) {
    this.principal = titulo;
    this.secundario = detalle;
    this.anuncio = duracion;
  }
}

// ============================================================================
// 3. GEOMETRÍA DE RAYOS Y RELIEVE 3D DE ENEMIGOS (RelieveEnemigo 1:1)
// ============================================================================
class Rayo {
  constructor(x, y, z, dx, dy, dz) {
    this.x = x; this.y = y; this.z = z;
    this.dx = dx; this.dy = dy; this.dz = dz;
  }

  distanciaCaja(cx, cy, cz, hx, hy, hz) {
    const tx = this.x - cx, ty = this.y - cy, tz = this.z - cz;
    if ((Math.abs(this.dx) < 0.00001 && Math.abs(tx) > hx) ||
        (Math.abs(this.dy) < 0.00001 && Math.abs(ty) > hy) ||
        (Math.abs(this.dz) < 0.00001 && Math.abs(tz) > hz)) return Infinity;
    const a = Math.abs(this.dx) < 0.00001 ? -Infinity : (-hx - tx) / this.dx;
    const b = Math.abs(this.dx) < 0.00001 ?  Infinity : ( hx - tx) / this.dx;
    const c = Math.abs(this.dy) < 0.00001 ? -Infinity : (-hy - ty) / this.dy;
    const d = Math.abs(this.dy) < 0.00001 ?  Infinity : ( hy - ty) / this.dy;
    const e = Math.abs(this.dz) < 0.00001 ? -Infinity : (-hz - tz) / this.dz;
    const f = Math.abs(this.dz) < 0.00001 ?  Infinity : ( hz - tz) / this.dz;
    const entrada = Math.max(0, Math.max(Math.min(a, b), Math.max(Math.min(c, d), Math.min(e, f))));
    const salida = Math.min(Math.max(a, b), Math.min(Math.max(c, d), Math.max(e, f)));
    return entrada <= salida ? entrada : Infinity;
  }

  distanciaEsfera(cx, cy, cz, radio) {
    const px = this.x - cx, py = this.y - cy, pz = this.z - cz;
    const b = px * this.dx + py * this.dy + pz * this.dz;
    const c = px * px + py * py + pz * pz - radio * radio;
    if (c <= 0) return 0;
    const disc = b * b - c;
    return b < 0 && disc >= 0 ? -b - Math.sqrt(disc) : Infinity;
  }
}

class FacetaRelieve {
  constructor(a, b, c, zona, superficie) {
    this.ax = a.x; this.ay = a.y; this.az = a.z;
    this.ux = b.x - a.x; this.uy = b.y - a.y; this.uz = b.z - a.z;
    this.vx = c.x - a.x; this.vy = c.y - a.y; this.vz = c.z - a.z;
    this.zona = zona;
    this.superficie = superficie;
  }

  intersectar(r) {
    const px = r.dy * this.vz - r.dz * this.vy;
    const py = r.dz * this.vx - r.dx * this.vz;
    const pz = r.dx * this.vy - r.dy * this.vx;
    const det = this.ux * px + this.uy * py + this.uz * pz;
    if (Math.abs(det) < 0.00001) return Infinity;
    const tx = r.x - this.ax, ty = r.y - this.ay, tz = r.z - this.az;
    const u = (tx * px + ty * py + tz * pz) / det;
    if (u < -0.00001 || u > 1.00001) return Infinity;
    const qx = ty * this.uz - tz * this.uy;
    const qy = tz * this.ux - tx * this.uz;
    const qz = tx * this.uy - ty * this.ux;
    const v = (r.dx * qx + r.dy * qy + r.dz * qz) / det;
    if (v < -0.00001 || u + v > 1.00001) return Infinity;
    const t = (this.vx * qx + this.vy * qy + this.vz * qz) / det;
    return t >= 0 ? t : Infinity;
  }
}

function crearSiluetaRespaldoImageData(tipo) {
  const w = 92, h = 112;
  const data = new Uint8ClampedArray(w * h * 4);
  const ropa = [
    [103, 82, 82], [124, 74, 61], [83, 75, 92],
    [130, 86, 65], [104, 84, 117], [104, 56, 69]
  ][tipo % 6];
  for (let y = 4; y < 110; y++) {
    for (let x = 15; x < 77; x++) {
      const u = Math.abs(x - 46);
      let col = null;
      if (y < 28 && u < 10) col = [148, 130, 119];
      else if (y >= 28 && y < 71 && u < 22) col = ropa;
      else if (y >= 71 && u > 3 && u < 17) col = [51, 46, 56];
      if (col) {
        const idx = (y * w + x) * 4;
        data[idx] = col[0]; data[idx + 1] = col[1]; data[idx + 2] = col[2]; data[idx + 3] = 255;
      }
    }
  }
  return { width: w, height: h, data };
}

class RelieveEnemigo {
  constructor(imgData, tipo) {
    this.PASO = 2;
    this.FILAS_BANDA = 8;
    this.ALTURAS_CABEZA = [0.24, 0.23, 0.24, 0.22, 0.31, 0.27];
    this.ALTURAS_NUCLEO = [0.35, 0.35, 0.34, 0.37, 0.37, 0.39];
    this.dibujo = imgData;
    this.tipo = tipo;
    this.columnas = Math.floor(imgData.width / this.PASO);
    this.filas = Math.floor(imgData.height / this.PASO);
    this.centroX = imgData.width * 0.5;
    this.suelo = imgData.height - 2;
    this.mascara = Array.from({ length: this.filas }, () => new Uint8Array(this.columnas));
    this.frente = Array.from({ length: this.filas + 1 }, () => new Float32Array(this.columnas + 1));
    this.dorso = Array.from({ length: this.filas + 1 }, () => new Float32Array(this.columnas + 1));
    this.bandasPorParte = Math.floor((this.filas + this.FILAS_BANDA - 1) / this.FILAS_BANDA);
    this.bandas = Array.from({ length: PARTES_ENEMIGO * this.bandasPorParte }, () => []);
    this.verticesPieza = Array.from({ length: PARTES_ENEMIGO }, () => []);
    this.pivotes = new Array(PARTES_ENEMIGO);

    this.tomarSilueta();
    this.darVolumen();

    const filaHombro = Math.round(this.filas * 0.31);
    let extremo = this.columnas - 1;
    while (extremo > Math.floor(this.columnas / 2) && !this.dentro(extremo, filaHombro)) extremo--;
    this.hombro = Math.max(6, (extremo * this.PASO - this.centroX) * 0.80);

    this.pivotes[TORSO] = { x: 0, y: 0 };
    for (const lado of [-1, 1]) {
      this.pivotes[lado < 0 ? BRAZO_I : BRAZO_D] = { x: lado * this.hombro, y: imgData.height * 0.28 - this.suelo };
      this.pivotes[lado < 0 ? PIERNA_I : PIERNA_D] = { x: lado * this.hombro * 0.48, y: imgData.height * 0.64 - this.suelo };
    }

    this.atlasCanvas = this.crearTexturaCanvas();
    this.construirSuperficie();
  }

  dentro(c, f) {
    return c >= 0 && f >= 0 && c < this.columnas && f < this.filas && this.mascara[f][c] === 1;
  }

  parteDe(c, f) {
    if (!this.dentro(c, f)) return -1;
    const x = (c + 0.5) * this.PASO - this.centroX;
    const altura = ((f + 0.5) * this.PASO) / this.dibujo.height;
    if (altura >= 0.26 && altura < 0.66 && Math.abs(x) > this.hombro * (0.78 + 0.32 * (altura - 0.26))) {
      return x < 0 ? BRAZO_I : BRAZO_D;
    }
    if (altura >= 0.64) return x < 0 ? PIERNA_I : PIERNA_D;
    return TORSO;
  }

  tomarSilueta() {
    const w = this.dibujo.width, d = this.dibujo.data, P = this.PASO;
    for (let f = 0; f < this.filas; f++) {
      for (let c = 0; c < this.columnas; c++) {
        let opacos = 0, alfa = 0;
        for (let y = 0; y < P; y++) {
          for (let x = 0; x < P; x++) {
            const a = d[((f * P + y) * w + (c * P + x)) * 4 + 3];
            if (a > alfa) alfa = a;
            if (a > 115) opacos++;
          }
        }
        this.mascara[f][c] = (opacos >= 2 || alfa >= 221) ? 1 : 0;
      }
    }
  }

  darVolumen() {
    const perfil = this.tipo === 1 ? 0.9 : (this.tipo === 2 || this.tipo === 3 ? 1.18 : 1.06);
    for (let f = 0; f <= this.filas; f++) {
      for (let c = 0; c <= this.columnas; c++) {
        const alrededor = (this.dentro(c, f) ? 1 : 0) + (this.dentro(c - 1, f) ? 1 : 0) +
          (this.dentro(c, f - 1) ? 1 : 0) + (this.dentro(c - 1, f - 1) ? 1 : 0);
        if (alrededor === 0) continue;
        let margen = alrededor * 0.38;
        for (let radio = 1; radio <= 7; radio++) {
          if (!this.dentro(c - radio, f) || !this.dentro(c + radio - 1, f) ||
              !this.dentro(c, f - radio) || !this.dentro(c, f + radio - 1)) break;
          margen += 1.52;
        }
        this.frente[f][c] = 1.65 + margen * perfil;
        this.dorso[f][c] = -1.4 - margen * 0.86 * perfil;
      }
    }
  }

  colorDeCelda(c, f) {
    const w = this.dibujo.width, d = this.dibujo.data, P = this.PASO;
    let bestA = -1, r = 120, g = 100, b = 100;
    for (let y = 0; y < P; y++) {
      for (let x = 0; x < P; x++) {
        const idx = ((f * P + y) * w + (c * P + x)) * 4;
        if (d[idx + 3] > bestA) {
          bestA = d[idx + 3];
          r = d[idx]; g = d[idx + 1]; b = d[idx + 2];
        }
      }
    }
    return [r, g, b];
  }

  crearTexturaCanvas() {
    const w = this.dibujo.width, h = this.dibujo.height, plano = w * h;
    const can = document.createElement("canvas");
    can.width = w; can.height = h * 3;
    const ctxT = can.getContext("2d");
    const out = ctxT.createImageData(w, h * 3);
    const src = this.dibujo.data, dst = out.data;

    for (let i = 0; i < plano; i++) {
      const f = Math.floor(i / w), c = i % w;
      const cf = Math.floor(f / this.PASO), cc = Math.floor(c / this.PASO);
      if (!this.dentro(cc, cf)) continue;
      let r = src[i * 4], g = src[i * 4 + 1], b = src[i * 4 + 2], a = src[i * 4 + 3];
      if (a < 115) [r, g, b] = this.colorDeCelda(cc, cf);
      const costura = (c * 7 + f * 11) % 13 === 0 ? 7 : 0;
      const espalda = f < h * 0.28 ? 0.43 : 0.72;

      const i0 = i * 4, i1 = (plano + i) * 4, i2 = (2 * plano + i) * 4;
      dst[i0] = r; dst[i0 + 1] = g; dst[i0 + 2] = b; dst[i0 + 3] = 255;
      dst[i1] = Math.min(255, r * espalda + costura);
      dst[i1 + 1] = Math.min(255, g * espalda + costura);
      dst[i1 + 2] = Math.min(255, b * 0.72 + costura);
      dst[i1 + 3] = 255;
      dst[i2] = Math.min(255, r * 0.63 + costura);
      dst[i2 + 1] = Math.min(255, g * 0.67 + costura);
      dst[i2 + 2] = Math.min(255, b * 0.76 + costura);
      dst[i2 + 3] = 255;
    }
    ctxT.putImageData(out, 0, 0);
    return can;
  }

  punto(c, f, z) {
    return { x: c * this.PASO - this.centroX, y: f * this.PASO - this.suelo, z };
  }

  zonaBase(x, y) {
    const centro = Math.abs(x - this.centroX);
    if (y < this.ALTURAS_CABEZA[this.tipo] && (centro < 13 || y < 0.14)) return CABEZA;
    if (y > 0.68 || (y > 0.27 && centro > (this.tipo >= 2 ? 13 : 11))) return EXTREMIDAD;
    return CUERPO;
  }

  construirSuperficie() {
    for (let f = 0; f < this.filas; f++) {
      for (let c = 0; c < this.columnas; c++) {
        if (!this.dentro(c, f)) continue;
        const a = this.punto(c, f, this.frente[f][c]), b = this.punto(c + 1, f, this.frente[f][c + 1]);
        const d = this.punto(c, f + 1, this.frente[f + 1][c]), e = this.punto(c + 1, f + 1, this.frente[f + 1][c + 1]);
        const ta = this.punto(c, f, this.dorso[f][c]), tb = this.punto(c + 1, f, this.dorso[f][c + 1]);
        const td = this.punto(c, f + 1, this.dorso[f + 1][c]), te = this.punto(c + 1, f + 1, this.dorso[f + 1][c + 1]);
        const zona = this.zonaBase(c * this.PASO + 1, (f * this.PASO + 1) / this.dibujo.height);
        this.cara(a, b, e, d, 0, c, f, zona);
        this.cara(tb, ta, td, te, 1, c, f, zona);
        const pActual = this.parteDe(c, f);
        if (this.parteDe(c - 1, f) !== pActual) this.cara(ta, a, d, td, 2, c, f, zona);
        if (this.parteDe(c + 1, f) !== pActual) this.cara(b, tb, te, e, 2, c, f, zona);
        if (this.parteDe(c, f - 1) !== pActual) this.cara(ta, tb, b, a, 2, c, f, zona);
        if (this.parteDe(c, f + 1) !== pActual) this.cara(d, e, te, td, 2, c, f, zona);
      }
    }
  }

  cara(a, b, c, d, superficie, col, fila, zona) {
    const parte = this.parteDe(col, fila);
    const banda = this.bandas[parte * this.bandasPorParte + Math.floor(fila / this.FILAS_BANDA)];
    banda.push(new FacetaRelieve(a, b, c, zona, superficie));
    banda.push(new FacetaRelieve(a, c, d, zona, superficie));

    // Normal en espacio WebGL (wx = px/82, wy = -py/82, wz = -pz/82)
    const ux = b.x - a.x, uy = -(b.y - a.y), uz = -(b.z - a.z);
    const vx = c.x - a.x, vy = -(c.y - a.y), vz = -(c.z - a.z);
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;

    const lista = this.verticesPieza[parte];
    for (const p of [a, b, c, a, c, d]) {
      const px = superficie === 2 ? col * this.PASO + 0.5 : limitar(p.x + this.centroX, col * this.PASO + 0.06, (col + 1) * this.PASO - 0.06);
      const py = superficie === 2 ? fila * this.PASO + 0.5 : limitar(p.y + this.suelo, fila * this.PASO + 0.06, (fila + 1) * this.PASO - 0.06);
      const u = px / this.dibujo.width;
      const v = (py / this.dibujo.height + superficie) / 3;
      // Guardamos en unidades locales WebGL (1 unidad = 1 casilla = 82 u Processing)
      lista.push(p.x / 82, -p.y / 82, -p.z / 82, nx, ny, nz, 1, 1, 1, u, v);
    }
  }

  centroNucleo() {
    return this.ALTURAS_NUCLEO[this.tipo] * this.dibujo.height - this.suelo;
  }

  zFrenteNucleo() {
    const fila = limitar(Math.round((this.centroNucleo() + this.suelo) / this.PASO), 0, this.filas);
    return this.frente[fila][Math.floor(this.columnas / 2)] + 1.8;
  }

  impacto(e, figuraRayo, limite) {
    let mejor = null;
    for (let parte = 0; parte < PARTES_ENEMIGO; parte++) {
      const local = e.cuerpo.pose.deshacer(figuraRayo, parte, this.pivotes[parte]);
      const contacto = this.impactoParte(e, local, parte, mejor === null ? limite : mejor.distancia);
      if (contacto !== null) mejor = contacto;
    }
    return mejor;
  }

  impactoParte(e, rayo, parte, limite) {
    let distanciaMin = limite;
    let zona = -1;
    for (let i = 0; i < this.bandasPorParte; i++) {
      const top = i * this.FILAS_BANDA * this.PASO - this.suelo;
      const bottom = Math.min(this.filas, (i + 1) * this.FILAS_BANDA) * this.PASO - this.suelo;
      if (rayo.distanciaCaja(0, (top + bottom) * 0.5, 0, this.centroX, (bottom - top) * 0.5 + 0.01, 20) >= distanciaMin) continue;
      for (const cara of this.bandas[parte * this.bandasPorParte + i]) {
        const t = cara.intersectar(rayo);
        if (t >= distanciaMin) continue;
        distanciaMin = t;
        zona = cara.zona;
        const y = rayo.y + rayo.dy * t;
        const x = rayo.x + rayo.dx * t;
        if (parte === TORSO && e.aperturaVisual() > 0.45 && cara.superficie === 0 && rayo.dz < -0.001 &&
            Math.abs(x) < 7.5 && Math.abs(y - this.centroNucleo()) < 8) {
          zona = NUCLEO;
        }
      }
    }
    return zona < 0 ? null : { distancia: distanciaMin, zona, enemigo: e, proyectil: null };
  }
}

class GestorModelosRelieve {
  constructor() {
    this.figuras = Array.from({ length: 6 }, (_, i) => new RelieveEnemigo(crearSiluetaRespaldoImageData(i), i));
    this.version = 1;
    this.cargarAtlasReal();
  }

  cargarAtlasReal() {
    const img = new Image();
    img.onload = () => {
      if (img.width < 92 * 6 || img.height < 112) return;
      const c = document.createElement("canvas");
      c.width = 92 * 6; c.height = 112;
      const x = c.getContext("2d");
      x.drawImage(img, 0, 0);
      for (let t = 0; t < 6; t++) {
        this.figuras[t] = new RelieveEnemigo(x.getImageData(t * 92, 0, 92, 112), t);
      }
      this.version++;
    };
    img.src = "materiales/figuras.png";
  }

  obtener(id) {
    return this.figuras[limitar(id, 0, 5)];
  }
}

const modelosRelieve = new GestorModelosRelieve();

// ============================================================================
// 4. POSE ARTICULADA Y CUERPO DE ENEMIGOS (PoseEnemigo + CuerpoEnemigo 1:1)
// ============================================================================
class PoseEnemigo {
  constructor() {
    this.avance = new Float32Array(PARTES_ENEMIGO);
    this.lateral = new Float32Array(PARTES_ENEMIGO);
  }

  actualizar(e, reloj) {
    const cfg = e.cfg;
    if (!AJUSTES.ANIMAR_ENEMIGOS || !cfg.animacionActiva) {
      this.avance.fill(0);
      this.lateral.fill(0);
      return;
    }
    const estilo = AJUSTES.ESTILO_ANIMACION_ENEMIGOS || 0;
    const factorVel = Math.max(0.05, AJUSTES.VELOCIDAD_ANIMACION_ENEMIGOS || 1) * (estilo === 1 ? 2.25 : 1.0);
    const factorAmp = estilo === 1 ? 1.45 : 1.0;
    const ritmo = cfg.ritmoMarcha * factorVel;
    const marcha = Math.sin(e.paso * ritmo + e.lado) * e.amplitudPaso * factorAmp;
    const respirar = Math.sin(reloj * (1.65 + e.tipo * 0.13) * factorVel + e.lado);
    const preparar = e.cargaVisual();
    const retorno = e.recuperacion / Math.max(0.001, e.duracionRecuperacion);

    for (let lado = -1; lado <= 1; lado += 2) {
      const brazo = lado < 0 ? BRAZO_I : BRAZO_D;
      const pierna = lado < 0 ? PIERNA_I : PIERNA_D;
      this.avance[brazo] = 0.08 + respirar * cfg.amplitudRespirar - lado * marcha * cfg.amplitudBrazos;
      this.avance[pierna] = lado * marcha * cfg.amplitudPiernas;
      this.lateral[brazo] = -lado * 0.035;
      this.lateral[pierna] = 0;

      if (e.tipo === 0) {
        const golpea = lado === e.lado;
        let estirar = limitar((preparar - 0.70) / 0.30, 0, 1);
        estirar = estirar * estirar * (3 - 2 * estirar);
        this.avance[brazo] += golpea ? -0.40 * preparar + 1.37 * estirar + 0.97 * retorno : 0.27 * preparar;
        this.lateral[brazo] -= lado * (golpea ? 0.26 * preparar : 0.09 * preparar);
      } else if (e.tipo === 1) {
        this.avance[brazo] -= preparar * 0.67;
        if (e.embestida > 0) {
          this.avance[brazo] = 0.74 - lado * 0.21;
          this.avance[pierna] = lado * 0.54;
        }
      } else if (e.tipo === 2) {
        this.avance[brazo] += 0.83 * preparar + 0.38 * retorno;
        this.lateral[brazo] += lado * 0.16 * preparar;
      } else if (e.esJefe) {
        let aviso = e.preparandoFraccion();
        if (!e.preparando && e.etapa > 0 && e.vulnerable > 0) {
          const descanso = e.furioso ? 1.3 : 2.0;
          aviso = limitar((e.vulnerable - descanso + 0.30) / 0.30, 0, 1);
        }
        if (e.tipo === 3) this.avance[brazo] += 0.51 * aviso + (e.carga > 0 ? 0.73 : 0);
        if (e.tipo === 4) { this.lateral[brazo] -= lado * 0.74 * aviso; this.avance[brazo] += 0.48 * aviso; }
        if (e.tipo === 5) {
          this.lateral[brazo] -= lado * 0.47 * aviso;
          this.avance[brazo] += (lado === e.lado ? 1.05 : 0.39) * aviso;
          this.avance[pierna] *= 0.25;
        }
      }

      this.avance[brazo] -= 0.21 * (e.golpe / 0.11);
      if (e.vida <= 0) {
        const caer = limitar(e.caida / Math.max(0.05, cfg.duracionCaida), 0, 1);
        this.avance[brazo] = -0.18 + 0.56 * Math.sin(Math.PI * caer);
        this.lateral[brazo] = -lado * (0.13 + 0.26 * caer);
        this.avance[pierna] = lado * 0.15 * (1 - caer);
      }
    }
  }

  deshacer(r, parte, p) {
    if (parte === TORSO) return r;
    const c = Math.cos(this.lateral[parte]), s = Math.sin(this.lateral[parte]);
    const x = r.x - p.x, y = r.y - p.y;
    const alto = -s * x + c * y, dy = -s * r.dx + c * r.dy;
    const a = Math.cos(this.avance[parte]), b = Math.sin(this.avance[parte]);
    return new Rayo(
      p.x + c * x + s * y, p.y + a * alto + b * r.z, -b * alto + a * r.z,
      c * r.dx + s * r.dy, a * dy + b * r.dz, -b * dy + a * r.dz
    );
  }
}

class CuerpoEnemigo {
  constructor() {
    this.pose = new PoseEnemigo();
    this.inclinacion = 0;
    this.balanceo = 0;
    this.escala = 1;
  }

  posar(e, reloj) {
    this.pose.actualizar(e, reloj);
    this.escala = e.altoVisible() / 106.0;
    const paso = Math.sin(e.paso * 0.085) * e.amplitudPaso;
    const anim = AJUSTES.ANIMAR_ENEMIGOS && e.cfg.animacionActiva;
    this.inclinacion = !anim ? 0 : e.embestida > 0 ? -0.54 : e.ataque > 0 ? -0.13 * e.cargaVisual() : paso * e.cfg.inclinacionPaso;
    if (anim && e.vida > 0) {
      const quieto = 1 - e.amplitudPaso;
      this.inclinacion += quieto * Math.sin(reloj * (1.6 + e.tipo * 0.19) + e.x) * 0.021;
      this.inclinacion += (e.golpe / 0.11) * 0.10;
    }
    this.balanceo = anim ? (e.inclinacionVisual() * 0.44 + paso * e.cfg.balanceoPaso) : 0;
  }

  figuraDe(e) {
    return modelosRelieve.obtener(e.figuraId);
  }

  impacto(e, rayo, limite) {
    const c = Math.cos(e.orientacion), s = Math.sin(e.orientacion);
    const rx = rayo.x - e.x, rz = rayo.z - e.z;
    const lx = c * rx - s * rz, ly = rayo.y + e.alzada, lz = s * rx + c * rz;
    const ldx = c * rayo.dx - s * rayo.dz, ldy = rayo.dy, ldz = s * rayo.dx + c * rayo.dz;
    const cp = Math.cos(this.inclinacion), sp = Math.sin(this.inclinacion);
    const y = cp * ly + sp * lz, z = -sp * ly + cp * lz;
    const dy = cp * ldy + sp * ldz, dz = -sp * ldy + cp * ldz;
    const cb = Math.cos(this.balanceo), sb = Math.sin(this.balanceo);
    const esc = Math.max(0.05, this.escala);
    const figura = new Rayo(
      (cb * lx + sb * y) / esc, (-sb * lx + cb * y) / esc, z / esc,
      (cb * ldx + sb * dy) / esc, (-sb * ldx + cb * dy) / esc, dz / esc
    );
    return this.figuraDe(e).impacto(e, figura, limite);
  }
}

// ============================================================================
// 5. JUGADOR, MOVILIDAD Y ARMAS (Idénticos a Motor_Actores.pde)
// ============================================================================
class ArmaInstancia {
  constructor(fila, partida) {
    this.partida = partida;
    [this.nombre, this.capacidad, this.reservaInicial, this.dano, this.perdigones,
      this.cadencia, this.recargaNormal, this.dispersion, this.alcance,
      this.penetracion, this.explosiva, this.luz, this.ancho, this.largo] = fila;
    this.balas = this.capacidad;
    this.reserva = this.reservaInicial;
    this.espera = 0;
    this.recarga = 0;
    this.duracionRecarga = this.recargaNormal;
    this.disponible = false;
  }

  recargar(rapida) {
    if (this.recarga > 0 || this.balas === this.capacidad || (!AJUSTES.MUNICION_INFINITA && this.reserva <= 0)) return;
    if (AJUSTES.RECARGA_INSTANTANEA) {
      const carga = AJUSTES.MUNICION_INFINITA ? this.capacidad - this.balas : Math.min(this.capacidad - this.balas, this.reserva);
      this.balas += carga;
      if (!AJUSTES.MUNICION_INFINITA) this.reserva -= carga;
      audio.tocar("recarga");
      return;
    }
    this.duracionRecarga = this.recargaNormal * (rapida ? 0.46 : 1);
    this.recarga = this.duracionRecarga;
    audio.tocar("recarga");
  }

  actualizar(dt) {
    this.espera = Math.max(0, this.espera - dt);
    if (this.recarga <= 0) return;
    this.recarga -= dt;
    if (this.recarga <= 0) {
      this.recarga = 0;
      const carga = AJUSTES.MUNICION_INFINITA ? this.capacidad - this.balas : Math.min(this.capacidad - this.balas, this.reserva);
      this.balas += carga;
      if (!AJUSTES.MUNICION_INFINITA) this.reserva -= carga;
    }
  }

  disparar(tipo) {
    if (!AJUSTES.ARMAS_DE_FUEGO || this.espera > 0 || this.recarga > 0) return;
    const j = this.partida;
    if (!AJUSTES.MUNICION_INFINITA && this.balas === 0) {
      this.recargar(j.jugador.aceleracion > 0);
      return;
    }
    if (!AJUSTES.MUNICION_INFINITA) this.balas--;
    this.espera = this.cadencia / Math.max(0.1, AJUSTES.MULTIPLICADOR_CADENCIA_ARMAS || 1);
    j.marcador.sacudida = Math.max(j.marcador.sacudida, tipo === 1 ? 0.09 : 0.044);
    audio.tocar("arma" + tipo);

    const punto = j.jugador.movimiento.apuntado();
    const fuerza = Math.max(1, Math.round(this.dano * (AJUSTES.MULTIPLICADOR_DANO_JUGADOR || 1) * balance.dano.valor / 100.0));
    for (let i = 0; i < this.perdigones; i++) {
      const abrir = i > 0 || tipo === 5;
      const giro = punto.x + (abrir ? (Math.random() * 2 - 1) * this.dispersion : 0);
      const inclinacion = punto.y + (abrir ? (Math.random() * 2 - 1) * this.dispersion : 0);
      j.nivel.combate.dispararRayo(giro, inclinacion, this.alcance, fuerza, this.penetracion, i === 0 || tipo === 4, this.explosiva);
    }
  }
}

class MovilidadJugador {
  constructor(partida) {
    this.partida = partida;
    this.x = 0; this.z = 0;
    this.giro = 0; this.inclinacion = 0; this.paso = 0;
    this.vx = 0; this.vz = 0;
    this.impulso = 0; this.recargaImpulso = 0; this.impulsoX = 0; this.impulsoZ = 0;
    this.desliz = 0; this.direccionDeslizX = 0; this.direccionDeslizZ = 0;
    this.elevacion = 0; this.vertical = 0; this.tiempoPaso = 0;
    this.saltos = 0;
  }

  colocar(px, pz) {
    this.elevacion = 0; this.vertical = 0;
    this.x = px; this.z = pz;
    this.giro = 0; this.inclinacion = 0; this.paso = 0;
    this.vx = 0; this.vz = 0; this.impulso = 0; this.recargaImpulso = 0; this.desliz = 0;
  }

  ojo() {
    const j = this.partida;
    const agachado = Math.sin(Math.PI * limitar(this.desliz / AJUSTES.TIEMPO_DESLIZ, 0, 1)) * 22;
    const moverCam = !AJUSTES.CAMARA_ESTABLE && AJUSTES.BALANCEO_CAMARA;
    const alturaBase = AJUSTES.ALTURA_OJOS;
    if (j.nivel.puesto.activo) return -alturaBase;
    const bob = moverCam ? (Math.sin(this.paso) * 1.6 + Math.sin(j.reloj * 86) * j.marcador.sacudida * 9) * (AJUSTES.SENSIBILIDAD_BALANCEO || 1) : 0;
    return -alturaBase - this.elevacion + agachado + bob;
  }

  campoVisual() {
    return (limitar(AJUSTES.VISION_GRADOS, 45, 100) * Math.PI) / 180 + this.impulso * 0.68 + this.desliz * 0.20;
  }

  apuntado() {
    const p = this.partida.nivel.puesto;
    return p.activo ? p.angulos() : { x: this.giro, y: this.inclinacion };
  }

  avance() {
    const teclado = (teclas.has("KeyW") ? 1 : 0) - (teclas.has("KeyS") ? 1 : 0);
    const mando = typeof controlesWeb !== "undefined" ? controlesWeb.stickIzqY : 0;
    return limitar(teclado + mando, -1, 1);
  }

  lateral() {
    const teclado = (teclas.has("KeyD") ? 1 : 0) - (teclas.has("KeyA") ? 1 : 0);
    const mando = typeof controlesWeb !== "undefined" ? controlesWeb.stickIzqX : 0;
    return limitar(teclado + mando, -1, 1);
  }

  saltar() {
    const niv = this.partida.nivel;
    if (!AJUSTES.PERMITIR_SALTAR || niv.puesto.activo || niv.mapa.bajoReja(this.x, this.z)) return;
    if (!AJUSTES.SALTO_INFINITO && (this.elevacion > 0 || this.vertical !== 0)) return;
    this.vertical = AJUSTES.IMPULSO_SALTO;
    this.desliz = 0;
    this.saltos++;
    audio.tocar("impulso");
  }

  deslizar() {
    const niv = this.partida.nivel;
    if (!AJUSTES.PERMITIR_DESLIZAR || niv.puesto.activo || this.elevacion > 0 || this.impulso > 0 || this.desliz > 0) return;
    let a = this.avance(), l = this.lateral();
    if (a === 0 && l === 0) a = 1;
    const longitud = Math.hypot(a, l);
    this.direccionDeslizX = (Math.sin(this.giro) * a + Math.cos(this.giro) * l) / longitud;
    this.direccionDeslizZ = (-Math.cos(this.giro) * a + Math.sin(this.giro) * l) / longitud;
    this.desliz = AJUSTES.TIEMPO_DESLIZ;
    audio.tocar("raspar");
  }

  esquivar() {
    const niv = this.partida.nivel;
    if (!AJUSTES.PERMITIR_ESQUIVAR || this.recargaImpulso > 0 || niv.puesto.activo) return;
    let a = this.avance(), l = this.lateral();
    if (a === 0 && l === 0) a = 1;
    const escala = AJUSTES.VELOCIDAD_IMPULSO / Math.hypot(a, l);
    this.impulsoX = (Math.sin(this.giro) * a + Math.cos(this.giro) * l) * escala;
    this.impulsoZ = (-Math.cos(this.giro) * a + Math.sin(this.giro) * l) * escala;
    this.impulso = AJUSTES.DURACION_IMPULSO;
    this.desliz = 0;
    this.recargaImpulso = AJUSTES.RECARGA_IMPULSO;
    audio.tocar("impulso");
    this.partida.agregarImpacto(this.x, -5, this.z, EFECTOS_3D.colorChispasEsquive, 9);
  }

  actualizar(dt) {
    const niv = this.partida.nivel;
    if (niv.puesto.activo) {
      niv.puesto.moverMira(dt);
      return;
    }
    const ejeH = (teclas.has("ArrowRight") ? 1 : 0) - (teclas.has("ArrowLeft") ? 1 : 0);
    const ejeV = (teclas.has("ArrowDown") ? 1 : 0) - (teclas.has("ArrowUp") ? 1 : 0);
    this.giro += ejeH * AJUSTES.GIRO_TECLADO * dt;
    this.inclinacion = limitar(this.inclinacion + ejeV * AJUSTES.GIRO_TECLADO * 0.72 * dt, -0.85, 0.85);
    this.aplicarGravedad(dt);
    this.calcularVelocidad(dt);
    this.avanzarConColision(dt);
    this.actualizarPasos(dt);
  }

  aplicarGravedad(dt) {
    const niv = this.partida.nivel;
    const estabaEnAire = this.vertical !== 0;
    this.vertical -= AJUSTES.GRAVEDAD * dt;
    // Tope exacto de techo de Motor_Actores.pde línea 327 (evita atravesar el techo de 112 u)
    if (!niv.cfg.exterior && this.elevacion >= 44 && this.vertical > 0) {
      this.vertical = 0;
    }
    const apoyo = niv.mapa.apoyo(this.x, this.z);
    this.elevacion = Math.max(apoyo, this.elevacion + this.vertical * dt);
    if (this.elevacion <= apoyo) {
      this.vertical = 0;
      if (estabaEnAire && this.elevacion === 0) {
        this.partida.agregarImpacto(this.x, -2, this.z, "#928072", 5);
        audio.tocar("paso");
      }
    }
  }

  calcularVelocidad(dt) {
    const a = this.avance(), l = this.lateral();
    const escala = balance.caminar.valor / Math.max(1, Math.hypot(a, l));
    this.recargaImpulso = Math.max(0, this.recargaImpulso - dt);
    this.vx = this.impulso > 0 ? this.impulsoX : (Math.sin(this.giro) * a + Math.cos(this.giro) * l) * escala;
    this.vz = this.impulso > 0 ? this.impulsoZ : (-Math.cos(this.giro) * a + Math.sin(this.giro) * l) * escala;
    if (this.desliz > 0) {
      const rapidez = interpolar(balance.caminar.valor, AJUSTES.VELOCIDAD_DESLIZ, this.desliz / AJUSTES.TIEMPO_DESLIZ);
      this.vx = this.direccionDeslizX * rapidez;
      this.vz = this.direccionDeslizZ * rapidez;
      this.desliz = Math.max(0, this.desliz - dt);
    }
    this.impulso = Math.max(0, this.impulso - dt);
  }

  avanzarConColision(dt) {
    const niv = this.partida.nivel;
    if (!niv.mapa.pasoJugador(this.x + this.vx * dt, this.z) || !niv.espacioActor(null, this.x + this.vx * dt, this.z)) this.vx = 0;
    this.x += this.vx * dt;
    if (!niv.mapa.pasoJugador(this.x, this.z + this.vz * dt) || !niv.espacioActor(null, this.x, this.z + this.vz * dt)) this.vz = 0;
    this.z += this.vz * dt;
    if (this.vx === 0 && this.vz === 0) this.desliz = 0;
    if (niv.mapa.bajoReja(this.x, this.z)) this.desliz = Math.max(this.desliz, 0.12);
  }

  actualizarPasos(dt) {
    if (this.vx !== 0 || this.vz !== 0) {
      this.paso += dt * 17;
      this.tiempoPaso -= dt;
      if (this.tiempoPaso <= 0 && this.impulso <= 0 && this.desliz <= 0) {
        audio.tocar("paso");
        this.tiempoPaso = 0.28;
      }
    }
  }
}

class Jugador {
  constructor(partida) {
    this.partida = partida;
    this.movimiento = new MovilidadJugador(partida);
    this.destello = 0;
    this.escudo = 0;
    this.aceleracion = 0;
    this.energiaEscudo = AJUSTES.ENERGIA_ESCUDO;
    this.bloqueo = 0;
    this.ventanaParry = 0;
    this.recargaParry = 0;
    this.martillo = 0;
    this.cadenaHasta = 0;
    this.contraHasta = 0;
    this.comboMartillo = 0;
    this.seleccion = 0;
    this.vida = AJUSTES.VIDA_INICIAL;
    this.armas = ARMAS_CFG.map(fila => new ArmaInstancia(fila, partida));
    this.armas[0].disponible = true;
    if (AJUSTES.TODAS_LAS_ARMAS) {
      for (const a of this.armas) a.disponible = true;
    }
  }

  colocar(px, pz) {
    this.movimiento.colocar(px, pz);
    this.martillo = this.cadenaHasta = this.contraHasta = this.ventanaParry = 0;
  }

  arma() { return this.armas[this.seleccion]; }
  guardiaActiva() { return this.energiaEscudo >= 2; }

  elegirArma(indice) {
    if (indice >= 0 && indice < this.armas.length && this.armas[indice].disponible) {
      this.seleccion = indice;
    }
  }

  desbloquear(indice) {
    if (indice < 0 || indice >= this.armas.length) return;
    this.armas[indice].disponible = true;
    this.seleccion = indice;
    audio.tocar("objeto");
  }

  actualizar(dt) {
    this.destello = Math.max(0, this.destello - dt);
    this.escudo = Math.max(0, this.escudo - dt);
    this.aceleracion = Math.max(0, this.aceleracion - dt);
    this.bloqueo = Math.max(0, this.bloqueo - dt);
    this.ventanaParry = Math.max(0, this.ventanaParry - dt);
    this.recargaParry = Math.max(0, this.recargaParry - dt);
    this.martillo = Math.max(0, this.martillo - dt);
    if (this.bloqueo === 0 && AJUSTES.REGENERACION_ESCUDO > 0) {
      this.energiaEscudo = Math.min(AJUSTES.ENERGIA_ESCUDO, this.energiaEscudo + dt * AJUSTES.REGENERACION_ESCUDO);
    }
    for (const a of this.armas) a.actualizar(dt);
    this.movimiento.actualizar(dt);

    const gatilloContinuo = teclas.has("Space") || this.partida.disparoRaton ||
      (typeof controlesWeb !== "undefined" && controlesWeb.disparoMando);
    if (AJUSTES.ARMAS_DE_FUEGO && AJUSTES.DISPARO_AUTOMATICO && gatilloContinuo) {
      this.arma().disparar(this.seleccion);
    }
  }

  iniciarParry() {
    if (!AJUSTES.PERMITIR_PARRY || this.recargaParry > 0) return;
    this.ventanaParry = balance.parry.valor / 1000.0;
    this.recargaParry = AJUSTES.RECARGA_PARRY;
    audio.tocar("parryListo");
  }

  deFrente(ox, oz) {
    const dx = ox - this.movimiento.x, dz = oz - this.movimiento.z;
    const frente = this.movimiento.apuntado().x;
    return dx * Math.sin(frente) - dz * Math.cos(frente) >= Math.hypot(dx, dz) * 0.16;
  }

  pararAtaque(ox, oy, oz) {
    if (this.ventanaParry <= 0 || !this.deFrente(ox, oz)) return false;
    const j = this.partida;
    this.ventanaParry = 0;
    this.contraHasta = j.reloj + 1.15;
    this.recargaParry = 0.24;
    this.vida = Math.min(AJUSTES.VIDA_INICIAL, this.vida + AJUSTES.VIDA_AL_PARRY);
    this.energiaEscudo = Math.min(AJUSTES.ENERGIA_ESCUDO, this.energiaEscudo + 34);
    this.arma().reserva = Math.min(this.arma().capacidad * 7, this.arma().reserva + 2);
    j.agregarOnda(this.movimiento.x, this.movimiento.ojo() + 12, this.movimiento.z, EFECTOS_3D.radioOndaParry, EFECTOS_3D.colorOndaParry);
    j.marcador.defensa("PARRY", 125);
    j.marcador.sacudida = 0.12;
    j.agregarImpacto(ox, oy, oz, EFECTOS_3D.colorChispasParry, 18);
    audio.tocar("parry");
    return true;
  }

  golpeDirigido(cantidad, ox, oz) {
    if (AJUSTES.MODO_INVENCIBLE || this.destello > 0 || this.movimiento.impulso > 0) return;
    if (this.guardiaActiva()) {
      const absorbido = Math.min(cantidad, Math.floor(this.energiaEscudo / 2));
      this.energiaEscudo = Math.max(0, this.energiaEscudo - cantidad * 2);
      this.bloqueo = 1.05;
      this.partida.marcador.defensa(this.energiaEscudo === 0 ? "ESCUDO ROTO" : "BLOQUEO", 0);
      audio.tocar("escudo");
      cantidad -= absorbido;
    }
    if (cantidad > 0) this.danar(cantidad);
  }

  danar(cantidad) {
    if (AJUSTES.MODO_INVENCIBLE || this.destello > 0 || this.movimiento.impulso > 0) return;
    this.destello = 0.27;
    if (this.escudo > 0) {
      this.escudo = 0;
      audio.tocar("objeto");
      return;
    }
    this.vida = Math.max(0, this.vida - cantidad);
    this.partida.marcador.sacudida = 0.20;
    audio.tocar("dolor");
  }

  martillar() {
    if (!AJUSTES.PERMITIR_MARTILLO || this.martillo > 0) return;
    const j = this.partida;
    this.comboMartillo = j.reloj < this.cadenaHasta ? (this.comboMartillo % 3) + 1 : 1;
    const contra = this.contraHasta > j.reloj;
    this.contraHasta = 0;
    this.martillo = this.comboMartillo === 3 ? 0.44 : 0.29;
    this.cadenaHasta = j.reloj + 0.87;
    audio.tocar("raspar");
    const frente = this.movimiento.apuntado().x;
    for (const e of j.nivel.enemigos) {
      const dx = e.x - this.movimiento.x, dz = e.z - this.movimiento.z;
      const dist = Math.max(1, Math.hypot(dx, dz));
      if (e.vida <= 0 || dist > MARTILLO_CFG.alcance + e.radio || this.movimiento.elevacion > e.altoVisible() ||
          (dx * Math.sin(frente) - dz * Math.cos(frente)) / dist < 0.46 ||
          !j.nivel.mapa.visible(this.movimiento.x, this.movimiento.z, e.x, e.z, 0)) continue;
      if (contra || this.comboMartillo === 3) e.aturdir();
      const danoBase = contra ? MARTILLO_CFG.danoContra
        : this.comboMartillo === 3 ? MARTILLO_CFG.danoTercero : MARTILLO_CFG.danoNormal;
      e.recibir(Math.max(1, Math.round(danoBase * (AJUSTES.MULTIPLICADOR_DANO_JUGADOR || 1))));
      j.rociarSangre(e.x, -e.altoVisible() * 0.62, e.z, 0, 0, false);
      j.marcador.sacudida = 0.10;
    }
  }
}

// ============================================================================
// 6. ENEMIGOS Y LOS 3 JEFES CON SUS PATRONES EXACTOS (Enemigo + Jefe + Peligro)
// ============================================================================
class Enemigo {
  constructor(partida, tipo, x, z) {
    this.partida = partida;
    this.tipo = tipo;
    this.x = x;
    this.z = z;
    this.esJefe = false;
    this.deOleada = false;
    this.cfg = ENEMIGOS_CFG[limitar(tipo, 0, ENEMIGOS_CFG.length - 1)];

    const esc = Math.max(0.2, this.cfg.escala * (AJUSTES.ESCALA_GLOBAL_ENEMIGOS || 1));
    this.velocidad = this.cfg.velocidad * Math.max(0.1, AJUSTES.MULTIPLICADOR_VELOCIDAD_ENEMIGO || 1);
    this.vidaMaxima = Math.max(1, Math.round(this.cfg.vida * Math.max(0.1, AJUSTES.MULTIPLICADOR_VIDA_ENEMIGOS || 1)));
    this.vida = this.vidaMaxima;
    this.radio = this.cfg.radio * esc;
    this.alto = this.cfg.alto * esc;

    const figReemplazo = AJUSTES.REEMPLAZAR_FIGURA_ENEMIGOS;
    const figBase = (tipo < 3 && figReemplazo >= 0) ? figReemplazo : (AJUSTES.FIGURAS[tipo] ?? this.cfg.figura);
    this.figuraId = limitar(figBase, 0, 5);
    this.colorCuerpo = AJUSTES.TINTE_GLOBAL_ENEMIGOS || null;
    this.colorNucleo = AJUSTES.COLOR_NUCLEO_GLOBAL_ENEMIGOS || this.cfg.colorNucleo;
    this.lado = ((Math.trunc(x * 0.035 + z * 0.017) & 1) === 0) ? 1 : -1;

    this.paso = 0; this.golpe = 0; this.caida = 0; this.ataque = 0; this.espera = 0;
    this.embestida = 0; this.rumboX = 0; this.rumboZ = 0; this.alzada = 0;
    this.duracionAtaque = 0; this.recuperacion = 0; this.duracionRecuperacion = 0;
    this.orientacion = 0; this.amplitudPaso = 0;
    this.cuerpo = new CuerpoEnemigo();
  }

  modoAtaque() {
    if (this.tipo < 3 && AJUSTES.FORZAR_ATAQUE_ENEMIGOS >= 0 && AJUSTES.FORZAR_ATAQUE_ENEMIGOS <= 2) {
      return AJUSTES.FORZAR_ATAQUE_ENEMIGOS;
    }
    return this.cfg.tipoAtaque;
  }

  alcanceEfectivo() {
    const m = this.modoAtaque();
    if (this.tipo < 3 && AJUSTES.FORZAR_ATAQUE_ENEMIGOS >= 0) {
      if (m === ATAQUE_ORBE) return Math.max(this.cfg.alcanceAtaque, 310);
      if (m === ATAQUE_EMBESTIDA) return Math.max(this.cfg.alcanceAtaque, 145);
    }
    return this.cfg.alcanceAtaque;
  }

  actualizar(dt) {
    this.golpe = Math.max(0, this.golpe - dt);
    this.amplitudPaso = Math.max(0, this.amplitudPaso - dt * 6);
    if (this.vida <= 0) {
      this.caida += dt;
      return this.caida < this.cfg.tiempoCadaver;
    }
    this.pensar(dt);
    return true;
  }

  pensar(dt) {
    const j = this.partida, jug = j.jugador.movimiento, niv = j.nivel;
    const modo = this.modoAtaque();
    const dist = dist2D(this.x, this.z, jug.x, jug.z);
    this.espera = Math.max(0, this.espera - dt);

    if (this.embestida > 0) {
      this.embestida = Math.max(0, this.embestida - dt);
      this.alzada = Math.sin(Math.PI * this.embestida / 0.30) * 19;
      if (!AJUSTES.MOVIMIENTO_ENEMIGO || !this.mover(this.rumboX, this.rumboZ, 370 * dt)) this.embestida = 0;
      if (AJUSTES.ATAQUES_ENEMIGOS && dist2D(this.x, this.z, jug.x, jug.z) < 37 && niv.mapa.veJugador(this)) {
        if (this.atacarJugador(this.cfg.dano)) return;
        this.embestida = 0;
      }
      if (this.embestida === 0) {
        this.alzada = 0;
        this.recuperar(0.34);
        j.agregarImpacto(this.x, -3, this.z, "#9F755B", 5);
      }
      return;
    }

    if (this.recuperacion > 0) {
      this.recuperacion = Math.max(0, this.recuperacion - dt);
      if (AJUSTES.MOVIMIENTO_ENEMIGO && modo === ATAQUE_EMBESTIDA && this.recuperacion > 0.18) {
        this.mover(this.rumboX, this.rumboZ, 57 * dt);
      }
      return;
    }

    if (this.ataque > 0) {
      this.ataque -= dt;
      if (this.ataque <= 0 && AJUSTES.ATAQUES_ENEMIGOS) this.ejecutarAtaque(dist);
      return;
    }

    const alcance = this.alcanceEfectivo();
    const radioAlerta = niv.puesto.activo ? 940 : 580;
    const aLaVista = dist < radioAlerta && niv.mapa.veJugador(this);

    if (niv.puesto.activo && modo !== ATAQUE_GOLPE && this.tipo < 3) {
      const profundidad = jug.z - this.z;
      if (Math.abs(this.x - jug.x) > Math.max(31, profundidad * 0.69)) {
        if (AJUSTES.MOVIMIENTO_ENEMIGO) this.perseguir(dt);
        return;
      }
    }

    if (AJUSTES.ATAQUES_ENEMIGOS && dist < alcance && this.espera <= 0 && aLaVista) {
      this.duracionAtaque = this.cfg.duracionPreparacion;
      this.ataque = this.duracionAtaque;
      const anticipacion = modo === ATAQUE_ORBE ? 0.27 : 0.12;
      this.rumboX = jug.x - this.x + jug.vx * anticipacion;
      this.rumboZ = jug.z - this.z + jug.vz * anticipacion;
      this.orientacion = Math.atan2(this.rumboX, this.rumboZ);
      audio.tocar(modo === ATAQUE_ORBE ? "bobina" : modo === ATAQUE_EMBESTIDA ? "raspar" : "zombi");
      return;
    }

    if (!AJUSTES.MOVIMIENTO_ENEMIGO) return;
    if (dist >= radioAlerta || (modo === ATAQUE_GOLPE && dist < this.radio + 22 && aLaVista)) return;
    if (modo !== ATAQUE_GOLPE && aLaVista && dist > 0.1 && (!niv.puesto.activo || modo === ATAQUE_ORBE)) {
      const dx = (jug.x - this.x) / dist, dz = (jug.z - this.z) / dist;
      const acercarse = modo === ATAQUE_EMBESTIDA ? (dist > 75 ? 0.8 : 0.25) : limitar((dist - 247) / 110, -0.85, 0.9);
      const espacio = niv.puesto.activo ? 0.30 : 1;
      if (this.mover(dx * acercarse - dz * this.lado * espacio, dz * acercarse + dx * this.lado * espacio, this.velocidad * dt)) return;
    }
    this.perseguir(dt);
  }

  ejecutarAtaque(dist) {
    const modo = this.modoAtaque();
    this.espera = this.cfg.esperaAtaque;
    if (modo === ATAQUE_ORBE) {
      const frenteX = Math.sin(this.orientacion), frenteZ = Math.cos(this.orientacion);
      this.partida.nivel.proyectiles.push(new Proyectil(
        this.partida,
        this.x + frenteX * (this.radio + 8),
        -this.altoVisible() * 0.65 - this.alzada,
        this.z + frenteZ * (this.radio + 8),
        this.rumboX, this.rumboZ, this
      ));
      audio.tocar("descarga");
      this.recuperar(0.31);
    } else if (modo === ATAQUE_EMBESTIDA) {
      this.embestida = 0.30;
      audio.tocar("saltoEnemigo");
    } else {
      if (dist < this.radio + 34 && this.partida.nivel.mapa.veJugador(this) && this.atacarJugador(this.cfg.dano)) return;
      this.recuperar(0.18);
    }
  }

  atacarJugador(cantidad) {
    const danoFinal = Math.max(1, Math.round(cantidad * (AJUSTES.MULTIPLICADOR_DANO_ENEMIGO || 1)));
    if (this.partida.jugador.pararAtaque(this.x, -this.altoVisible() * 0.58, this.z)) {
      this.aturdir();
      this.recibir(42);
      return true;
    }
    this.partida.jugador.golpeDirigido(danoFinal, this.x, this.z);
    return false;
  }

  aturdir() {
    this.ataque = this.embestida = this.alzada = 0;
    this.recuperar(0.82);
    this.espera = Math.max(this.espera, 0.87);
  }

  recuperar(segundos) {
    this.recuperacion = this.duracionRecuperacion = segundos;
  }

  cargaVisual() {
    return this.ataque > 0 ? limitar(1 - this.ataque / Math.max(0.01, this.duracionAtaque), 0, 1) : 0;
  }

  aperturaVisual() {
    if (this.modoAtaque() !== ATAQUE_ORBE || this.vida <= 0) return 0;
    if (this.ataque > 0) return 0.18 + this.cargaVisual() * 0.82;
    return this.recuperacion > 0 ? this.recuperacion / Math.max(0.01, this.duracionRecuperacion) : 0;
  }

  compresionVisual() {
    if (this.vida <= 0) return 0;
    const modo = this.modoAtaque();
    if (modo === ATAQUE_EMBESTIDA && this.ataque > 0) return 0.07 + this.cargaVisual() * 0.27;
    if (modo === ATAQUE_EMBESTIDA && this.recuperacion > 0) return (this.recuperacion / Math.max(0.01, this.duracionRecuperacion)) * 0.29;
    if (modo === ATAQUE_GOLPE && this.ataque > 0) return this.cargaVisual() * 0.08;
    return 0;
  }

  inclinacionVisual() {
    const modo = this.modoAtaque();
    const jug = this.partida.jugador.movimiento;
    const ladoMira = Math.sin(Math.atan2(this.rumboX, this.rumboZ) - Math.atan2(jug.x - this.x, jug.z - this.z));
    if (modo === ATAQUE_EMBESTIDA && this.embestida > 0) return (0.40 + Math.abs(ladoMira) * 0.24) * (ladoMira < 0 ? -1 : 1);
    if (modo === ATAQUE_EMBESTIDA && this.recuperacion > 0) return this.lado * 0.18 * (this.recuperacion / Math.max(0.01, this.duracionRecuperacion));
    if (modo === ATAQUE_GOLPE && this.ataque > 0) return this.lado * 0.13 * this.cargaVisual();
    return 0;
  }

  altoVisible() { return this.alto * (1 - this.compresionVisual()); }

  perseguir(dt) {
    if (!AJUSTES.MOVIMIENTO_ENEMIGO) return;
    const niv = this.partida.nivel;
    const objetivo = niv.mapa.destino(this);
    if (!objetivo) return;
    let dx = objetivo.x - this.x, dz = objetivo.z - this.z;
    if (this.tipo < 3) {
      for (const otro of niv.enemigos) {
        if (otro === this || otro.vida <= 0) continue;
        const dist = dist2D(this.x, this.z, otro.x, otro.z);
        if (dist > 0.1 && dist < 37) {
          const fuerza = ((37 - dist) * 0.57) / dist;
          dx += (this.x - otro.x) * fuerza;
          dz += (this.z - otro.z) * fuerza;
        }
      }
    }
    if (!this.mover(dx, dz, this.velocidad * dt)) {
      this.mover(objetivo.x - this.x, objetivo.z - this.z, this.velocidad * dt);
    }
  }

  mover(dx, dz, cantidad) {
    const largo = Math.hypot(dx, dz);
    if (largo < 0.1) return false;
    const m = Math.min(largo, cantidad) / largo;
    const ox = this.x, oz = this.z;
    const niv = this.partida.nivel;
    if (niv.mapa.libre(this.x + dx * m, this.z, this.radio) && niv.espacioActor(this, this.x + dx * m, this.z)) {
      this.x += dx * m;
    }
    if (niv.mapa.libre(this.x, this.z + dz * m, this.radio) && niv.espacioActor(this, this.x, this.z + dz * m)) {
      this.z += dz * m;
    }
    const mov = dist2D(this.x, this.z, ox, oz);
    if (mov <= 0.05) return false;
    this.paso += mov;
    this.amplitudPaso = Math.min(1, this.amplitudPaso + mov * 0.18);
    if (this.ataque <= 0) {
      const rumbo = Math.atan2(dx, dz) - this.orientacion;
      this.orientacion += Math.atan2(Math.sin(rumbo), Math.cos(rumbo)) * 0.34;
    }
    return true;
  }

  recibir(dano) {
    if (this.vida <= 0) return;
    const j = this.partida;
    this.vida -= dano;
    this.golpe = 0.11;
    j.marcador.golpe(this.vida <= 0, this.tipo >= 3);
    if (this.vida <= 0) {
      j.bajas++;
      this.ataque = this.embestida = this.alzada = 0;
      j.rociarSangre(this.x, -this.alto * 0.64, this.z, 0, 0, true);
      if (AJUSTES.MANCHAS_SANGRE_ACTIVAS && EFECTOS_3D.sangreActiva) {
        j.nivel.mancharSuelo({ x: this.x, z: this.z, tamano: this.radio * EFECTOS_3D.escalaManchaMuerte });
      }
      if (dist2D(this.x, this.z, j.jugador.movimiento.x, j.jugador.movimiento.z) < 88) {
        j.jugador.vida = Math.min(AJUSTES.VIDA_INICIAL, j.jugador.vida + AJUSTES.VIDA_POR_BAJA_CERCANA);
      }
      audio.tocar("caida");
    } else {
      audio.tocar("impacto");
    }
  }

  recibirZona(dano, zona) {
    const factor = zona === CABEZA ? 1.85 : zona === NUCLEO ? 2.45 : zona === EXTREMIDAD ? 0.62 : 1.0;
    this.recibir(Math.max(1, Math.round(dano * factor)));
    if (this.vida > 0 && zona !== CUERPO) {
      const etiqueta = zona === CABEZA ? "CABEZA" : zona === NUCLEO ? "NÚCLEO" : "EXTREMIDAD";
      this.partida.marcador.defensa(etiqueta, zona === EXTREMIDAD ? 0 : 18);
    }
  }
}

class Jefe extends Enemigo {
  constructor(partida, etapa, x, z) {
    super(partida, etapa + 3, x, z);
    this.esJefe = true;
    this.etapa = etapa;
    this.nombre = this.cfg.nombre;
    this.accion = 1.5;
    this.carga = 0;
    this.direccionX = 0;
    this.direccionZ = 0;
    this.vulnerable = 0;
    this.avisoDuracion = 0.9;
    this.preparando = false;
    this.furioso = false;
    this.colorAvisoCustom = this.cfg.colorBarraAviso;
  }

  pensar(dt) {
    const j = this.partida, jug = j.jugador.movimiento, niv = j.nivel;
    this.vulnerable = Math.max(0, this.vulnerable - dt);

    // Fase furiosa de El Celador (Zona 3) al llegar al 50% de vida
    if (this.etapa === 2 && !this.furioso && this.vida <= this.vidaMaxima / 2) {
      this.furioso = true;
      this.velocidad = Math.max(this.velocidad, 110);
      this.accion = Math.min(this.accion, 0.3);
      audio.tocar("alarma");
    }

    // Embestida de El Capataz (Zona 1) con destrucción de coberturas 'd'
    if (this.carga > 0) {
      const distAntes = dist2D(this.x, this.z, jug.x, jug.z);
      this.carga -= dt;
      const rompio = niv.arsenal !== null && AJUSTES.MOVIMIENTO_ENEMIGO &&
        niv.arsenal.embestirCobertura(this.x, this.z, this.direccionX, this.direccionZ, this.radio, 390 * dt);
      const avanzo = !rompio && AJUSTES.MOVIMIENTO_ENEMIGO && this.mover(this.direccionX, this.direccionZ, 390 * dt);
      if (AJUSTES.ATAQUES_ENEMIGOS && !rompio && (distAntes < this.radio + 23 || dist2D(this.x, this.z, jug.x, jug.z) < this.radio + 23)) {
        if (this.atacarJugador(this.cfg.dano)) return;
        this.carga = 0;
      }
      if (!avanzo || this.carga <= 0) {
        this.carga = 0;
        this.vulnerable = 2.5;
        this.accion = 2.7;
        if (rompio) j.marcador.titulo("RESPIRADOR EXPUESTO", "Cobertura destruida", 1.25);
        if (dist2D(this.x, this.z, jug.x, jug.z) < 220) j.marcador.sacudida = 0.12;
        j.agregarImpacto(this.x, -18, this.z, "#F2B475", 11);
      }
      return;
    }

    this.accion -= dt;
    if (this.accion <= 0 && this.preparando) {
      this.preparando = false;
      if (this.etapa === 0 && AJUSTES.ATAQUES_ENEMIGOS) {
        this.carga = 0.78;
        audio.tocar("jefe");
      } else {
        this.vulnerable = this.furioso ? 1.3 : 2.0;
        this.accion = this.furioso ? 1.6 : 2.5;
      }
    } else if (this.accion <= 0 && AJUSTES.ATAQUES_ENEMIGOS) {
      this.preparando = true;
      this.direccionX = jug.x - this.x;
      this.direccionZ = jug.z - this.z;
      this.orientacion = Math.atan2(this.direccionX, this.direccionZ);
      this.accion = this.furioso ? 0.61 : 0.9;
      this.avisoDuracion = this.accion;
      if (this.etapa === 0) j.agregarImpacto(this.x, -4, this.z, "#FFC374", 12);
      if (this.etapa === 1) {
        niv.peligros.push(new Peligro(j, jug.x, jug.z, 57, this.accion, true, this.cfg.dano));
        if (this.vida < this.vidaMaxima / 2) {
          niv.peligros.push(new Peligro(j, jug.x + CELDA * 1.6, jug.z, 39, this.accion, true, 19));
        }
      }
      if (this.etapa === 2) {
        niv.peligros.push(new Peligro(j, jug.x, jug.z, this.furioso ? 92 : 72, this.accion, false, this.cfg.dano));
      }
      audio.tocar(this.etapa === 0 ? "raspar" : this.etapa === 1 ? "bobina" : "alarma");
    } else if (!this.preparando && this.vulnerable <= 0.05 && dist2D(this.x, this.z, jug.x, jug.z) > this.radio + 32) {
      if (AJUSTES.MOVIMIENTO_ENEMIGO) this.perseguir(dt);
    }
  }

  recibir(dano) {
    if (this.vida <= 0) return;
    if (AJUSTES.JEFES_INMORTALES) {
      this.golpe = 0.11;
      audio.tocar("impacto");
      return;
    }
    if (this.vulnerable <= 0 && !this.furioso) {
      dano = Math.max(1, Math.round(dano * 0.36));
    }
    super.recibir(dano);
  }

  aturdir() {
    super.aturdir();
    this.carga = 0;
    this.preparando = false;
    this.vulnerable = 2.65;
    this.accion = 2.85;
  }

  preparandoFraccion() {
    return this.preparando ? limitar(1 - this.accion / Math.max(0.01, this.avisoDuracion), 0, 1) : 0;
  }

  aperturaVisual() {
    return this.vulnerable > 0 || this.furioso ? 1 : this.preparando ? this.preparandoFraccion() * 0.8 : 0;
  }

  compresionVisual() {
    if (this.vida <= 0) return 0;
    if (this.etapa === 0) {
      if (this.preparando) return 0.06 + this.preparandoFraccion() * 0.14;
      if (this.carga > 0) return 0.09;
    }
    return this.preparando ? this.preparandoFraccion() * 0.055 : 0;
  }

  inclinacionVisual() {
    if (this.etapa === 0 && this.carga > 0) return 0.25 * this.lado;
    if (this.etapa === 0 && this.preparando) return -0.13 * this.lado * this.preparandoFraccion();
    return 0;
  }
}

class Peligro {
  constructor(partida, x, z, ancho, aviso, franja, dano) {
    this.partida = partida;
    this.x = x; this.z = z;
    this.ancho = ancho;
    this.franja = franja;
    this.dano = dano;
    this.tiempo = aviso;
    this.activo = false;
  }

  actualizar(dt) {
    this.tiempo -= dt;
    if (this.tiempo <= 0 && !this.activo) {
      this.activo = true;
      this.tiempo = 0.25;
      const jug = this.partida.jugador.movimiento;
      const dentro = this.franja ? Math.abs(jug.x - this.x) < this.ancho : dist2D(this.x, this.z, jug.x, jug.z) < this.ancho;
      if (dentro && jug.elevacion < 19) {
        this.partida.jugador.golpeDirigido(Math.max(1, Math.round(this.dano * (AJUSTES.MULTIPLICADOR_DANO_ENEMIGO || 1))), this.x, this.z);
      }
      audio.tocar("jefe");
    }
    return this.tiempo > 0;
  }
}

class Proyectil {
  constructor(partida, x, y, z, rumboX, rumboZ, fuente) {
    this.partida = partida;
    this.x = x; this.y = y; this.z = z;
    this.fuente = fuente;
    this.vida = EFECTOS_3D.vidaOrbe;
    this.devuelto = false;
    this.fase = Math.random() * Math.PI * 2;
    this.vx = 0; this.vy = 0; this.vz = 0;
    this.dirigir(rumboX, 0, rumboZ, EFECTOS_3D.velocidadOrbe);
  }

  radio() { return this.devuelto ? EFECTOS_3D.radioOrbeDevuelto : EFECTOS_3D.radioOrbe; }

  dirigir(dx, dy, dz, rapidez) {
    let largo = Math.hypot(dx, dy, dz);
    if (largo < 0.01) { dx = 0; dy = 0; dz = -1; largo = 1; }
    this.vx = (dx * rapidez) / largo;
    this.vy = (dy * rapidez) / largo;
    this.vz = (dz * rapidez) / largo;
  }

  devolver() {
    this.devuelto = true;
    this.vida = 2.3;
    const vel = EFECTOS_3D.velocidadOrbeDevuelto;
    const niv = this.partida.nivel;
    if (this.fuente && this.fuente.vida > 0 && niv.mapa.visible(this.x, this.z, this.fuente.x, this.fuente.z, 0)) {
      this.dirigir(this.fuente.x - this.x, -this.fuente.altoVisible() * 0.63 - this.fuente.alzada - this.y, this.fuente.z - this.z, vel);
    } else {
      const mira = this.partida.jugador.movimiento.apuntado();
      this.dirigir(Math.sin(mira.x) * Math.cos(mira.y), Math.sin(mira.y), -Math.cos(mira.x) * Math.cos(mira.y), vel);
    }
  }

  actualizar(dt) {
    if (this.vida <= 0) return false;
    this.vida -= dt;
    this.fase += dt * (this.devuelto ? EFECTOS_3D.velocidadGiroDevuelto : EFECTOS_3D.velocidadGiroOrbe);
    const rapidez = Math.hypot(this.vx, this.vy, this.vz);
    const ruta = new Rayo(this.x, this.y, this.z, this.vx / rapidez, this.vy / rapidez, this.vz / rapidez);
    const camino = rapidez * dt;
    const j = this.partida, niv = j.nivel, jug = j.jugador.movimiento;
    const muro = niv.mapa.distanciaEscena(ruta, camino);

    if (this.devuelto) {
      let primero = null;
      for (const e of niv.enemigos) {
        const imp = niv.combate.impactoActor(e, ruta, primero === null ? muro : primero.distancia);
        if (imp !== null) primero = imp;
      }
      if (primero !== null) {
        const e = primero.enemigo;
        e.aturdir();
        e.recibir(Math.max(1, Math.round(EFECTOS_3D.danoOrbeDevuelto * (AJUSTES.MULTIPLICADOR_DANO_JUGADOR || 1))));
        this.avanzar(ruta, primero.distancia);
        niv.combate.explosion(
          this.x, this.y, this.z, EFECTOS_3D.radioExplosionDevuelto,
          Math.max(1, Math.round(EFECTOS_3D.danoExplosionDevuelto * (AJUSTES.MULTIPLICADOR_DANO_JUGADOR || 1))),
          e, EFECTOS_3D.colorOrbeDevuelto
        );
        return false;
      }
    } else {
      const choque = ruta.distanciaCaja(jug.x, (jug.ojo() - jug.elevacion) * 0.51, jug.z, 22, 30, 22);
      if (choque < muro) {
        this.avanzar(ruta, choque);
        if (j.jugador.pararAtaque(this.x, this.y, this.z)) {
          this.devolver();
          return true;
        }
        j.jugador.golpeDirigido(Math.max(1, Math.round(EFECTOS_3D.danoOrbe * (AJUSTES.MULTIPLICADOR_DANO_ENEMIGO || 1))), this.x, this.z);
        j.agregarImpacto(this.x, this.y, this.z, EFECTOS_3D.colorOrbeEnemigo, 9);
        return false;
      }
    }
    this.avanzar(ruta, muro);
    if (muro < camino) {
      j.agregarImpacto(this.x, this.y, this.z, this.devuelto ? EFECTOS_3D.colorOrbeDevuelto : EFECTOS_3D.colorOrbeEnemigo, 10);
      return false;
    }
    return this.vida > 0;
  }

  avanzar(ruta, d) {
    this.x += ruta.dx * d;
    this.y += ruta.dy * d;
    this.z += ruta.dz * d;
  }
}

// ============================================================================
// 7. MAPA, BFS, ARSENAL, RAYCASTING, PUESTO Y OBJETOS (Motor_Nivel.pde 1:1)
// ============================================================================
class MapaNivel {
  constructor(nivel) {
    this.nivel = nivel;
    this.plano = nivel.datos.plano;
    this.filas = this.plano.length;
    this.columnas = this.plano[0].length;
    this.rutas = Array.from({ length: this.filas }, () => new Int16Array(this.columnas));
    this.colaRutas = new Int32Array(this.filas * this.columnas);
    this.pasoColumna = [1, 0, -1, 0];
    this.pasoFila = [0, 1, 0, -1];
  }

  centroX(col) { return col * CELDA; }
  centroZ(fila) { return -fila * CELDA; }
  col(x) { return Math.floor(x / CELDA + 0.5); }
  fila(z) { return Math.floor(-z / CELDA + 0.5); }

  baldosa(c, f) {
    if (f < 0 || f >= this.filas || c < 0 || c >= this.columnas) return "#";
    const tile = this.plano[f][c];
    return this.nivel.arsenal === null ? tile : this.nivel.arsenal.resolver(tile, c, f);
  }

  alturaTecho(f) {
    const cfg = this.nivel.cfg;
    if (cfg.exterior || cfg.techoNormal <= 0) return 0;
    return (f >= 9 && f <= 18) ? cfg.techoArena : cfg.techoNormal;
  }

  alturaMuroEn(c, f) { return this.nivel.cfg.alturaPared; }

  alturaBloque(baldosa) {
    if (baldosa === "#") return this.nivel.cfg.alturaPared;
    if (baldosa === "|" && !this.nivel.puertaAbierta) return ALTO_MURO;
    if (baldosa === "x") return 48;
    if (baldosa === "d") return 49;
    if (baldosa === "m") return 26;
    if (baldosa === "s" || baldosa === "g") return ALTO_MURO;
    return 0;
  }

  obstaculo(x, z, tipo) {
    const c = this.col(x), f = this.fila(z);
    return Math.abs(z - this.centroZ(f)) < CELDA * 0.5 + 16 &&
           this.baldosa(c, f) === tipo &&
           Math.abs(x - this.centroX(c)) < 21;
  }

  bajoReja(x, z) { return this.obstaculo(x, z, "T"); }
  apoyo(x, z) { return this.obstaculo(x, z, "J") ? 25 : 0; }

  pasoJugador(x, z) {
    const mov = this.nivel.partida.jugador.movimiento;
    return this.libre(x, z, 17) &&
      (this.apoyo(x, z) === 0 || mov.elevacion >= 25) &&
      (!this.bajoReja(x, z) || mov.desliz > 0);
  }

  tocaMueblesCelda(c, f, x, z, radio) {
    const cas = this.nivel.datos.casillasMuebles[f]?.[c];
    if (!cas || !cas.length) return false;
    const escGlobal = Math.max(0.1, AJUSTES.ESCALA_GLOBAL_MUEBLES || 1);
    for (const m of cas) {
      if (!m.ocupaPaso) continue;
      const dx = x - m.px, dz = z - m.pz;
      const lx = (m.coseno * dx - m.seno * dz) / escGlobal;
      const lz = (m.seno * dx + m.coseno * dz) / escGlobal;
      const rLocal = radio / escGlobal;
      for (const s of m.solidos) {
        if (m.py + (s[1] + s[4]) * escGlobal >= -65) {
          const ex = Math.max(0, Math.abs(lx - s[0]) - s[3]);
          const ez = Math.max(0, Math.abs(lz - s[2]) - s[5]);
          if (ex * ex + ez * ez <= rLocal * rLocal) return true;
        }
      }
    }
    return false;
  }

  impactoMueblesCelda(c, f, rayo, limite) {
    const cas = this.nivel.datos.casillasMuebles[f]?.[c];
    if (!cas || !cas.length) return limite;
    const escGlobal = Math.max(0.1, AJUSTES.ESCALA_GLOBAL_MUEBLES || 1);
    let mejor = limite;
    for (const m of cas) {
      if (!m.solidos.length) continue;
      const dx = rayo.x - m.px, dz = rayo.z - m.pz;
      const local = new Rayo(
        (m.coseno * dx - m.seno * dz) / escGlobal,
        (rayo.y - m.py) / escGlobal,
        (m.seno * dx + m.coseno * dz) / escGlobal,
        m.coseno * rayo.dx - m.seno * rayo.dz,
        rayo.dy,
        m.seno * rayo.dx + m.coseno * rayo.dz
      );
      let limLocal = mejor / escGlobal;
      for (const s of m.solidos) {
        limLocal = Math.min(limLocal, local.distanciaCaja(s[0], s[1], s[2], s[3], s[4], s[5]));
      }
      mejor = Math.min(mejor, limLocal * escGlobal);
    }
    return mejor;
  }

  casillaTieneMuebleSolido(c, f) {
    const cas = this.nivel.datos.casillasMuebles[f]?.[c];
    return Boolean(cas && cas.some(m => m.ocupaPaso));
  }

  libre(x, z, radio) {
    const c0 = this.col(x - radio), c1 = this.col(x + radio);
    const f0 = this.fila(z + radio), f1 = this.fila(z - radio);
    for (let c = c0; c <= c1; c++) {
      for (let f = f0; f <= f1; f++) {
        const t = this.baldosa(c, f);
        if (this.tocaMueblesCelda(c, f, x, z, radio)) return false;
        if (t === "m") {
          const dx = Math.max(0, Math.abs(x - this.centroX(c)) - 32);
          const dz = Math.max(0, Math.abs(z - this.centroZ(f)) - 34);
          if (dx * dx + dz * dz <= radio * radio) return false;
        } else if (this.alturaBloque(t) > 0) {
          return false;
        }
      }
    }
    return true;
  }

  calcularRutas() {
    for (let f = 0; f < this.filas; f++) this.rutas[f].fill(999);
    const jug = this.nivel.partida.jugador.movimiento;
    let c = limitar(this.col(jug.x), 0, this.columnas - 1);
    let f = limitar(this.fila(jug.z), 0, this.filas - 1);
    let inicio = 0, fin = 0;
    this.rutas[f][c] = 0;
    this.colaRutas[fin++] = f * this.columnas + c;
    while (inicio < fin) {
      const celda = this.colaRutas[inicio++];
      c = celda % this.columnas;
      f = Math.floor(celda / this.columnas);
      for (let i = 0; i < 4; i++) {
        const a = c + this.pasoColumna[i], b = f + this.pasoFila[i];
        if (b < 0 || b >= this.filas || a < 0 || a >= this.columnas) continue;
        const casilla = this.baldosa(a, b);
        if (this.alturaBloque(casilla) === 0 && !this.casillaTieneMuebleSolido(a, b) && this.rutas[b][a] === 999) {
          this.rutas[b][a] = this.rutas[f][c] + 1;
          this.colaRutas[fin++] = b * this.columnas + a;
        }
      }
    }
  }

  destino(enemigo) {
    const jug = this.nivel.partida.jugador.movimiento;
    const c = limitar(this.col(enemigo.x), 0, this.columnas - 1);
    const f = limitar(this.fila(enemigo.z), 0, this.filas - 1);
    const conMueble = this.casillaTieneMuebleSolido(c, f);
    if (this.rutas[f][c] === 999 && !conMueble) return null;
    if (this.rutas[f][c] === 0 || this.visible(enemigo.x, enemigo.z, jug.x, jug.z, enemigo.radio + 1)) {
      return { x: jug.x, z: jug.z };
    }
    for (let i = 0; i < 4; i++) {
      const a = c + this.pasoColumna[i], b = f + this.pasoFila[i];
      if (b < 0 || b >= this.filas || a < 0 || a >= this.columnas) continue;
      if (this.rutas[b][a] < this.rutas[f][c] &&
          (this.rutas[f][c] !== 999 || this.visible(enemigo.x, enemigo.z, this.centroX(a), this.centroZ(b), enemigo.radio))) {
        return { x: this.centroX(a), z: this.centroZ(b) };
      }
    }
    return null;
  }

  veJugador(e) {
    const jug = this.nivel.partida.jugador.movimiento;
    const y = -e.altoVisible() * 0.8 - e.alzada;
    const dx = jug.x - e.x, dy = jug.ojo() - y, dz = jug.z - e.z;
    const d = Math.hypot(dx, dy, dz);
    if (d < 0.01) return true;
    return this.distanciaEscena(new Rayo(e.x, y, e.z, dx / d, dy / d, dz / d), d) >= d - 0.01;
  }

  visible(x1, z1, x2, z2, radio) {
    const pasos = Math.max(1, Math.ceil(dist2D(x1, z1, x2, z2) / 12));
    for (let i = 1; i <= pasos; i++) {
      const t = i / pasos;
      if (!this.libre(interpolar(x1, x2, t), interpolar(z1, z2, t), radio)) return false;
    }
    return true;
  }

  distanciaEscena(rayo, alcance) {
    let tope = alcance;
    if (rayo.dy > 0.00001) tope = Math.min(tope, Math.max(0, -rayo.y / rayo.dy));
    let c = this.col(rayo.x), f = this.fila(rayo.z);
    const dc = rayo.dx > 0 ? 1 : -1, df = rayo.dz < 0 ? 1 : -1;
    const pasoX = Math.abs(rayo.dx) < 0.00001 ? Infinity : CELDA / Math.abs(rayo.dx);
    const pasoZ = Math.abs(rayo.dz) < 0.00001 ? Infinity : CELDA / Math.abs(rayo.dz);
    let proxX = !Number.isFinite(pasoX) ? Infinity : (this.centroX(c) + dc * CELDA * 0.5 - rayo.x) / rayo.dx;
    let proxZ = !Number.isFinite(pasoZ) ? Infinity : (this.centroZ(f) - df * CELDA * 0.5 - rayo.z) / rayo.dz;
    let desde = 0;

    while (desde < tope) {
      const hasta = Math.min(tope, Math.min(proxX, proxZ));
      const techo = this.alturaTecho(f);
      if (techo > 0 && rayo.dy < 0) {
        const contacto = Math.max(desde, (-techo - rayo.y) / rayo.dy);
        if (contacto < hasta) return contacto;
      }

      const baldosaActual = this.baldosa(c, f);
      const alto = baldosaActual === "#" ? this.alturaMuroEn(c, f) : this.alturaBloque(baldosaActual);
      let golpe = this.impactoMueblesCelda(c, f, rayo, hasta);

      if (baldosaActual === "J" || baldosaActual === "T") {
        const barrera = rayo.distanciaCaja(this.centroX(c), baldosaActual === "J" ? -12.5 : -79,
          this.centroZ(f), 5, baldosaActual === "J" ? 12.5 : 33, CELDA * 0.5);
        golpe = Math.min(golpe, barrera);
      } else if (baldosaActual === "m") {
        golpe = Math.min(golpe, rayo.distanciaCaja(this.centroX(c), -13, this.centroZ(f), 32, 13, 34));
      } else if (alto > 0) {
        let entrada = desde;
        if (rayo.y + rayo.dy * entrada < -alto) {
          entrada = rayo.dy > 0 ? (-alto - rayo.y) / rayo.dy : Infinity;
        }
        golpe = Math.min(golpe, entrada);
      }
      if (golpe < hasta) return golpe;
      if (hasta >= tope) break;
      const cruzaX = proxX <= proxZ, cruzaZ = proxZ <= proxX;
      if (cruzaX) { c += dc; proxX += pasoX; }
      if (cruzaZ) { f += df; proxZ += pasoZ; }
      desde = hasta;
    }
    return tope;
  }
}

class ArsenalNivel1 {
  constructor(nivel) {
    this.nivel = nivel;
    this.rejillas = [false, false];
    this.caidaRejilla = [0, 0];
    this.coberturas = [false, false];
    this.emergencia = false;
    this.golpeConducto = false;
    this.destello = 0;
    this.aparicion = 0;
    this.arranque = 0;
  }

  resolver(tile, columna) {
    if (tile === "s" && this.emergencia) return ".";
    if (tile === "g" && this.rejillas[columna < 7 ? 0 : 1]) return ".";
    if (tile === "d" && this.coberturas[columna < 7 ? 0 : 1]) return ".";
    return tile;
  }

  actualizar(dt) {
    const j = this.nivel.partida, jug = j.jugador.movimiento, mapa = this.nivel.mapa;
    if (this.emergencia) this.arranque = Math.min(3, this.arranque + dt);
    this.destello = Math.max(0, this.destello - dt);
    for (let i = 0; i < 2; i++) {
      if (this.caidaRejilla[i] > 0) {
        this.caidaRejilla[i] = Math.max(0, this.caidaRejilla[i] - dt);
        if (this.caidaRejilla[i] === 0) {
          this.rejillas[i] = true;
          this.nivel.tiempoRuta = 0;
        }
      }
    }
    if (!this.golpeConducto && dist2D(jug.x, jug.z, mapa.centroX(5), mapa.centroZ(3)) < 118) {
      this.golpeConducto = true;
      this.aparicion = 0.48;
      audio.tocar("rejilla");
      j.agregarImpacto(mapa.centroX(4) + 42, -45, mapa.centroZ(3), "#BA9A74", 5);
    } else if (this.aparicion > 0) {
      this.aparicion -= dt;
      if (this.aparicion <= 0 && this.nivel.fase === EXPLORACION && AJUSTES.ENEMIGOS) {
        this.nivel.ponerEnemigo(0, 5, 5);
        this.nivel.ponerEnemigo(0, 6, 6);
      }
    }
  }

  activarEmergencia() {
    const j = this.nivel.partida, mapa = this.nivel.mapa;
    this.emergencia = true;
    this.destello = 0.65;
    this.nivel.tiempoRuta = 0;
    j.marcador.titulo("LUZ DE EMERGENCIA", "Atajo abierto en el lado este", 2.8);
    audio.tocar("cortocircuito");
    j.agregarImpacto(mapa.centroX(4), -75, mapa.centroZ(5), "#EDD085", 17);
  }

  reventarRejilla(lado) {
    const indice = lado < 0 ? 0 : 1;
    if (this.rejillas[indice] || this.caidaRejilla[indice] > 0) return;
    if (AJUSTES.REJILLAS_CAEN) {
      this.caidaRejilla[indice] = Math.max(0.05, EFECTOS_3D.segundosCaidaRejilla);
      this.destello = 0.24;
      this.nivel.partida.marcador.sacudida = 0.08;
      audio.tocar("cortocircuito");
      return;
    }
    this.rejillas[indice] = true;
    this.nivel.tiempoRuta = 0;
  }

  posicionCaida(indice) {
    const seg = Math.max(0.05, EFECTOS_3D.segundosCaidaRejilla);
    const avance = this.caidaRejilla[indice] <= 0 ? 1 : 1 - this.caidaRejilla[indice] / seg;
    return avance * avance * (3 - 2 * avance);
  }

  embestirCobertura(x, z, dx, dz, radio, avance) {
    const largo = Math.hypot(dx, dz);
    if (largo < 0.01) return false;
    const nx = dx / largo, nz = dz / largo;
    const metaX = x + nx * avance, metaZ = z + nz * avance;
    const mapa = this.nivel.mapa, j = this.nivel.partida;
    for (let i = 0; i < 2; i++) {
      if (this.coberturas[i]) continue;
      const cx = mapa.centroX(i === 0 ? 6 : 8), cz = mapa.centroZ(13);
      const frente = (cx - x) * nx + (cz - z) * nz;
      if (frente <= 0 || Math.abs(metaX - cx) >= CELDA * 0.5 + radio || Math.abs(metaZ - cz) >= CELDA * 0.5 + radio) continue;
      this.coberturas[i] = true;
      this.nivel.tiempoRuta = 0;
      this.destello = 0.21;
      for (let k = 0; k < EFECTOS_3D.cantidadCascotes; k++) {
        j.agregarCascote(cx, -23, cz);
      }
      j.agregarImpacto(cx, -23, cz, "#EDB380", 24);
      audio.tocar("rotura");
      return true;
    }
    return false;
  }
}

class CombateNivel {
  constructor(nivel) {
    this.nivel = nivel;
    this.mapa = nivel.mapa;
  }

  dispararRayo(giro, angulo, alcance, dano, impactos, mostrar, explosivo) {
    const j = this.nivel.partida, jug = j.jugador.movimiento;
    const rayo = new Rayo(
      jug.x, jug.ojo(), jug.z,
      Math.sin(giro) * Math.cos(angulo), Math.sin(angulo), -Math.cos(giro) * Math.cos(angulo)
    );
    const muro = this.mapa.distanciaEscena(rayo, alcance);
    let tope = muro;
    const lista = [];

    for (const e of this.nivel.enemigos) {
      const imp = this.impactoActor(e, rayo, muro);
      if (imp !== null) lista.push(imp);
    }
    for (const p of this.nivel.proyectiles) {
      if (p.vida <= 0 || p.devuelto) continue;
      const t = rayo.distanciaEsfera(p.x, p.y, p.z, p.radio());
      if (t < muro) lista.push({ distancia: t, zona: CUERPO, enemigo: null, proyectil: p });
    }
    lista.sort((a, b) => a.distancia - b.distancia);

    let directo = null;
    let restantes = impactos;
    for (const imp of lista) {
      const t = imp.distancia;
      const x = rayo.x + rayo.dx * t, y = rayo.y + rayo.dy * t, z = rayo.z + rayo.dz * t;
      if (imp.proyectil !== null) {
        imp.proyectil.vida = 0;
        j.agregarImpacto(x, y, z, EFECTOS_3D.colorChispasOrbe, 11);
        tope = t;
        break;
      }
      const e = imp.enemigo;
      e.recibirZona(dano, imp.zona);
      directo = e;
      if (e.tipo === 2 || e.tipo === 4) j.agregarImpacto(x, y, z, "#F996B0", 5);
      if (e.vida > 0) j.rociarSangre(x, y, z, rayo.dx, rayo.dz, false);
      j.sangreTrasImpacto(x, y, z, rayo);
      if (--restantes === 0) {
        tope = t;
        break;
      }
    }

    const x = rayo.x + rayo.dx * tope, y = rayo.y + rayo.dy * tope, z = rayo.z + rayo.dz * tope;
    if (explosivo) {
      this.explosion(
        x - rayo.dx * 2, y - rayo.dy * 2, z - rayo.dz * 2,
        EFECTOS_3D.radioExplosion, EFECTOS_3D.danoExplosion, directo, EFECTOS_3D.colorExplosion
      );
    } else if (mostrar && tope === muro && muro < alcance) {
      j.agregarImpacto(x, y, z, this.nivel.cfg.acento, 5);
    }
    if (mostrar) {
      j.agregarTrazo(x, y, z, impactos > 1 || explosivo);
    }
  }

  impactoActor(e, rayo, limite) {
    const ancho = e.alto * 0.79;
    if (e.vida <= 0 || rayo.distanciaCaja(e.x, -e.alzada - e.alto * 0.47, e.z, ancho, e.alto * 0.69, ancho) >= limite) {
      return null;
    }
    e.cuerpo.posar(e, this.nivel.partida.reloj);
    return e.cuerpo.impacto(e, rayo, limite);
  }

  explosion(x, y, z, radio, dano, directo, tono) {
    const j = this.nivel.partida;
    j.agregarOnda(x, y, z, radio, tono);
    j.agregarImpacto(x, y, z, tono, 22);
    j.marcador.sacudida = Math.max(j.marcador.sacudida, 0.13);
    for (const e of this.nivel.enemigos) {
      if (e === directo || e.vida <= 0) continue;
      const dx = e.x - x, dy = -e.altoVisible() * 0.58 - e.alzada - y, dz = e.z - z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist >= radio) continue;
      if (dist > 0.01) {
        const tray = new Rayo(x, y, z, dx / dist, dy / dist, dz / dist);
        if (this.mapa.distanciaEscena(tray, dist) < dist - 0.01) continue;
      }
      e.recibir(Math.max(1, Math.round(dano * (1 - dist / radio))));
    }
  }
}

class PuestoDefensa {
  constructor(nivel, x, z) {
    this.nivel = nivel;
    this.x = x;
    this.z = z;
    this.miraX = 520;
    this.miraY = 330;
    this.activo = false;
  }

  activar() {
    const j = this.nivel.partida;
    this.activo = true;
    j.disparoRaton = false;
    this.apuntar(j.anchoVista * 0.5, j.altoVista * 0.5);
    j.jugador.colocar(this.x, this.z);
    j.jugador.vida = Math.min(AJUSTES.VIDA_INICIAL, j.jugador.vida + 25);
    j.jugador.destello = 0;
    j.jugador.arma().reserva = Math.max(j.jugador.arma().reserva, j.jugador.arma().capacidad * 3);
  }

  liberar() {
    this.activo = false;
    this.nivel.partida.disparoRaton = false;
  }

  apuntar(mx, my) {
    const j = this.nivel.partida;
    this.miraX = limitar(mx, 12, Math.max(12, j.anchoVista - 12));
    this.miraY = limitar(my, 12, Math.max(12, j.altoVista - 12));
  }

  moverMira(dt) {
    const escala = AJUSTES.VELOCIDAD_MIRA * dt;
    const ejeX = (teclas.has("ArrowRight") ? 1 : 0) - (teclas.has("ArrowLeft") ? 1 : 0);
    const ejeY = (teclas.has("ArrowDown") ? 1 : 0) - (teclas.has("ArrowUp") ? 1 : 0);
    this.apuntar(this.miraX + ejeX * escala, this.miraY + ejeY * escala);
  }

  cerca() {
    const jug = this.nivel.partida.jugador.movimiento;
    return dist2D(this.x, this.z, jug.x, jug.z) < 34;
  }

  angulos() {
    const j = this.nivel.partida, mov = j.jugador.movimiento;
    const escala = (2 * Math.tan(mov.campoVisual() * 0.5)) / Math.max(1, j.altoVista);
    const horizontal = (this.miraX - j.anchoVista * 0.5) * escala;
    const vertical = (this.miraY - j.altoVista * 0.5) * escala;
    const s = Math.sin(mov.giro), c = Math.cos(mov.giro);
    const p = Math.sin(mov.inclinacion), q = Math.cos(mov.inclinacion);
    const dx = s * q + c * horizontal - s * p * vertical;
    const dz = -c * q + s * horizontal + c * p * vertical;
    const dy = p + q * vertical;
    return { x: Math.atan2(dx, -dz), y: Math.atan2(dy, Math.hypot(dx, dz)) };
  }
}

class ObjetoNivel {
  constructor(nivel, tipo, x, z, clave = "") {
    this.nivel = nivel;
    this.tipo = tipo;
    this.x = x;
    this.z = z;
    this.clave = clave;
    this.usado = false;
  }

  cerca() {
    const jug = this.nivel.partida.jugador.movimiento;
    return dist2D(this.x, this.z, jug.x, jug.z) < 54;
  }

  actualizar() {
    if (this.usado || this.tipo >= FUSIBLE || !this.cerca()) return;
    const jug = this.nivel.partida.jugador;
    if (this.tipo === SALUD && jug.vida === AJUSTES.VIDA_INICIAL) return;
    if (this.tipo === SALUD) jug.vida = Math.min(AJUSTES.VIDA_INICIAL, jug.vida + 30);
    if (this.tipo === MUNICION) {
      for (const a of jug.armas) {
        if (a.disponible) a.reserva = Math.min(a.capacidad * 7, a.reserva + a.capacidad * 2);
      }
    }
    if (this.tipo === ESCUDO) {
      jug.escudo = 18;
      jug.energiaEscudo = AJUSTES.ENERGIA_ESCUDO;
    }
    if (this.tipo === ACELERADOR) jug.aceleracion = 15;
    this.usado = true;
    audio.tocar("objeto");
  }

  nombre() {
    const cfg = this.nivel.cfg;
    if (this.tipo === PIEZA) return "Recoger " + cfg.pieza.toLowerCase();
    if (this.tipo === FUSIBLE || this.tipo === GENERADOR || this.tipo === CONSOLA) return cfg.nombreMecanismo;
    if (this.tipo === SALIDA) return cfg.tieneAscensor ? "Subir al ascensor" : "Ir al siguiente sector";
    return "";
  }
}

const NOMBRES_MECANISMO_ZONA = [
  "Instalar bobina del taller",
  "Abrir con llave de servicio",
  "Montar rotor del ascensor"
];
const TIPOS_MECANISMO_ZONA = [FUSIBLE, GENERADOR, CONSOLA];

class NivelJuego {
  constructor(partida, numero) {
    this.partida = partida;
    this.numero = numero;
    this.datos = NIVELES[numero];
    this.cfg = {
      ...CONFIG_SECTORES[numero],
      nombreMecanismo: NOMBRES_MECANISMO_ZONA[numero],
      tipoMecanismo: TIPOS_MECANISMO_ZONA[numero],
      armaOleada2: numero === 2 ? 6 : -1,
      armaJefe: numero === 0 ? 5 : numero === 1 ? 3 : -1
    };

    this.arsenal = numero === 0 ? new ArsenalNivel1(this) : null;
    this.mapa = new MapaNivel(this);
    this.combate = new CombateNivel(this);

    const pPuesto = this.datos.puntos.PUESTO;
    this.puesto = new PuestoDefensa(this, this.mapa.centroX(pPuesto.col), this.mapa.centroZ(pPuesto.fila));

    this.enemigos = [];
    this.caidos = [];
    this.objetos = [];
    this.peligros = [];
    this.proyectiles = [];
    this.sangreEnMuros = [];
    this.manchas = [];
    this.restos = [];

    this.piezaRecogida = false;
    this.ecoHasta = 0;
    this.tareas = 0;
    this.oleada = 0;
    this.fase = EXPLORACION;
    this.puertaAbierta = Boolean(AJUSTES.PUERTA_SIEMPRE_ABIERTA);
    this.alturaCompuerta = this.puertaAbierta ? ALTO_MURO : 0;
    this.terminado = false;
    this.esperaOleada = 0;
    this.tiempoRuta = 0;
    this.retrasoRefuerzo = 0;
    this.grupoActual = [];
    this.siguienteRefuerzo = 0;
    this.inicioAscensor = 0;
    this.avisoAscensor = false;
    this.jefe = null;

    // Construir suministros + objetos interactivos de misión (PIEZA, MECANISMOS, SALIDA)
    const mapaTiposSum = { SALUD, MUNICION, ESCUDO, ACELERADOR };
    for (const s of this.datos.suministros) {
      this.objetos.push(new ObjetoNivel(this, mapaTiposSum[s.tipo] ?? MUNICION, s.px, s.pz, s.tipo));
    }
    if (this.datos.puntos.PIEZA) {
      const pp = this.datos.puntos.PIEZA;
      this.objetos.push(new ObjetoNivel(this, PIEZA, pp.px, pp.pz, "PIEZA"));
    }
    const mecs = Object.keys(this.datos.puntos).filter(k => k.startsWith("MECANISMO")).sort();
    this.necesarias = mecs.length;
    for (const k of mecs) {
      const pm = this.datos.puntos[k];
      this.objetos.push(new ObjetoNivel(this, this.cfg.tipoMecanismo, pm.px, pm.pz, k));
    }
    if (this.datos.puntos.SALIDA) {
      const ps = this.datos.puntos.SALIDA;
      this.objetos.push(new ObjetoNivel(this, SALIDA, ps.px, ps.pz, "SALIDA"));
    }

    if (AJUSTES.ENEMIGOS) {
      const copias = limitar(Math.round(AJUSTES.CANTIDAD_COPIAS_ENEMIGOS || 1), 1, 8);
      for (const sitio of this.datos.patrulla) {
        for (let c = 0; c < copias; c++) this.ponerEnemigoDesplazado(sitio, c);
      }
    }
  }

  mancharSuelo(mancha) {
    if (this.manchas.length >= EFECTOS_3D.maxManchasSuelo) this.manchas.shift();
    this.manchas.push(mancha);
  }

  rastrear() {
    this.ecoHasta = this.partida.reloj + 3;
    audio.tocar("bobina");
    this.partida.marcador.titulo("SONDA DE INDUCCIÓN", this.objetivo(), 1.7);
  }

  ponerEnemigo(tipo, col, fila) {
    return this.ponerEnemigoDesplazado({ tipo, col, fila }, 0);
  }

  ponerEnemigoDesplazado(ficha, indiceCopia) {
    let cx = this.mapa.centroX(ficha.col ?? ficha.x);
    let cz = this.mapa.centroZ(ficha.fila ?? ficha.z);
    if (indiceCopia > 0) {
      const angulo = indiceCopia * 2.39996;
      const jug = this.partida.jugador?.movimiento;
      for (let dist = 26; dist <= 96; dist += 18) {
        const px = cx + Math.cos(angulo) * dist;
        const pz = cz + Math.sin(angulo) * dist;
        if (this.mapa.libre(px, pz, 18) && (!jug || dist2D(px, pz, jug.x, jug.z) > 65)) {
          cx = px; cz = pz; break;
        }
      }
    }
    const e = new Enemigo(this.partida, ficha.tipo, cx, cz);
    this.enemigos.push(e);
    return e;
  }

  espacioActor(actor, x, z) {
    const jug = this.partida.jugador.movimiento;
    const ox = actor === null ? jug.x : actor.x;
    const oz = actor === null ? jug.z : actor.z;
    const radio = actor === null ? 17 : actor.radio;
    if (actor !== null && dist2D(x, z, jug.x, jug.z) < Math.min(radio + 15, dist2D(ox, oz, jug.x, jug.z) - 0.001)) {
      return false;
    }
    for (const otro of this.enemigos) {
      if (otro === actor || otro.vida <= 0) continue;
      const margen = (otro.radio + radio) * (actor === null ? 0.94 : 0.70);
      if (dist2D(x, z, otro.x, otro.z) < Math.min(margen, dist2D(ox, oz, otro.x, otro.z) - 0.001)) return false;
    }
    return true;
  }

  actualizar(dt) {
    const avancePuerta = dt * (this.puertaAbierta ? 170 : -220);
    this.alturaCompuerta = limitar(this.alturaCompuerta + avancePuerta, 0, ALTO_MURO);
    if (this.arsenal !== null) this.arsenal.actualizar(dt);
    this.actualizarRefuerzos(dt);
    this.tiempoRuta -= dt;
    if (this.tiempoRuta <= 0) {
      this.mapa.calcularRutas();
      this.tiempoRuta = 0.20;
    }

    for (const obj of this.objetos) obj.actualizar();
    for (let i = this.enemigos.length - 1; i >= 0; i--) {
      if (!this.enemigos[i].actualizar(dt)) {
        this.caidos.push(...this.enemigos.splice(i, 1));
      }
    }
    for (let i = this.peligros.length - 1; i >= 0; i--) {
      if (!this.peligros[i].actualizar(dt)) this.peligros.splice(i, 1);
    }
    for (let i = this.proyectiles.length - 1; i >= 0; i--) {
      if (!this.proyectiles[i].actualizar(dt)) this.proyectiles.splice(i, 1);
    }

    this.actualizarMision(dt);
  }

  actualizarMision(dt) {
    const j = this.partida;
    if (this.fase === ASALTO) {
      this.esperaOleada -= dt;
      if (this.esperaOleada <= 0 && !this.arenaOcupada()) {
        const balas = this.reabastecerArma();
        if (balas > 0) j.marcador.defensa("+ " + balas + " MUNICIÓN", 0);
        if (AJUSTES.ENEMIGOS && this.oleada < this.datos.oleadas.length) {
          this.lanzarOleada();
        } else {
          if (!AJUSTES.ENEMIGOS || !AJUSTES.JEFES) {
            this.completarSector();
            return;
          }
          this.fase = DUELO;
          this.puesto.liberar();
          this.proyectiles.length = 0;
          const sj = this.datos.puntos.JEFE;
          this.jefe = new Jefe(j, this.numero, this.mapa.centroX(sj.col), this.mapa.centroZ(sj.fila));
          this.enemigos.push(this.jefe);
          j.marcador.titulo(this.jefe.nombre, "Movimiento restaurado · WASD y flechas", 2.8);
          audio.tocar("alarma");
        }
      }
    } else if (this.fase === DUELO && (this.jefe === null || this.jefe.vida <= 0)) {
      this.completarSector();
    }

    if (this.cfg.tieneAscensor && this.salidaLista() && !this.avisoAscensor) {
      this.avisoAscensor = true;
      audio.tocar("exito");
    }
  }

  completarSector() {
    const j = this.partida;
    this.fase = SECTOR_LIBRE;
    this.terminado = true;
    this.puertaAbierta = true;
    this.puesto.liberar();
    this.peligros.length = 0;
    this.proyectiles.length = 0;
    if (this.cfg.tieneAscensor) {
      this.inicioAscensor = j.reloj;
      j.marcador.titulo("ASCENSOR EN MARCHA", "Sigue las luces al final de la cubierta", 2.8);
      audio.tocar("ascensor");
    } else {
      j.marcador.titulo("SECTOR LIBRE", "Salida al final de la sala", 2.1);
    }
    if (this.cfg.armaJefe >= 0) {
      j.jugador.desbloquear(this.cfg.armaJefe);
      if (this.cfg.armaJefe === 5) j.marcador.titulo("AGUIJÓN", "Nueva arma · 6", 1.9);
    }
    if (!this.cfg.tieneAscensor) audio.tocar("exito");
  }

  puestoListo() { return this.fase === EXPLORACION && this.puertaAbierta; }

  ocuparPuesto() {
    if (!this.puestoListo() || !this.puesto.cerca()) return;
    this.puesto.activar();
    this.fase = ASALTO;
    this.puertaAbierta = false;
    this.tiempoRuta = 0;
    if (!AJUSTES.MOVIMIENTO_ENEMIGO || !AJUSTES.ARMAS_DE_FUEGO) this.puesto.liberar();
    if (AJUSTES.ENEMIGOS && this.datos.oleadas.length > 0) this.lanzarOleada();
  }

  lanzarOleada() {
    const base = this.datos.oleadas[this.oleada];
    const copias = limitar(Math.round(AJUSTES.CANTIDAD_COPIAS_ENEMIGOS || 1), 1, 8);
    this.grupoActual = [];
    for (const item of base) {
      for (let c = 0; c < copias; c++) this.grupoActual.push(item);
    }
    this.siguienteRefuerzo = 0;
    this.retrasoRefuerzo = 0;
    this.oleada++;
    this.esperaOleada = 1.55;

    if (this.arsenal !== null && this.oleada === 2) {
      this.arsenal.reventarRejilla(-1);
      this.arsenal.reventarRejilla(1);
    }
    if (this.oleada === 2 && this.cfg.armaOleada2 >= 0) {
      this.partida.jugador.desbloquear(this.cfg.armaOleada2);
    }

    const aviso = this.oleada === 1 ? "Puesto fijo · Apunta con el cursor"
      : (this.oleada === 2 && this.cfg.armaOleada2 === 6) ? "Rompealmas equipado · [7]" : "Entran refuerzos";
    this.partida.marcador.titulo("OLEADA " + this.oleada + " / " + this.datos.oleadas.length, aviso, 1.55);
    audio.tocar("alarma");
    this.actualizarRefuerzos(0);
  }

  actualizarRefuerzos(dt) {
    if (this.siguienteRefuerzo >= this.grupoActual.length) return;
    this.retrasoRefuerzo -= dt;
    if (this.retrasoRefuerzo > 0) return;

    const copias = limitar(Math.round(AJUSTES.CANTIDAD_COPIAS_ENEMIGOS || 1), 1, 8);
    const refuerzo = this.ponerEnemigoDesplazado(this.grupoActual[this.siguienteRefuerzo], this.siguienteRefuerzo % copias);
    refuerzo.deOleada = true;
    this.siguienteRefuerzo++;
    this.retrasoRefuerzo = 0.62 / Math.sqrt(copias);
  }

  reabastecerArma() {
    const arma = this.partida.jugador.arma();
    const entrega = arma.capacidad * balance.municion.valor;
    const margen = Math.max(0, arma.capacidad * 7 - arma.reserva);
    const recibidas = Math.min(entrega, margen);
    arma.reserva += recibidas;
    return recibidas;
  }

  enemigosEnArena() {
    let cantidad = this.grupoActual.length - this.siguienteRefuerzo;
    for (const e of this.enemigos) {
      if (e.deOleada && e.vida > 0) cantidad++;
    }
    return cantidad;
  }

  arenaOcupada() { return this.enemigosEnArena() > 0; }

  interaccion() {
    for (const obj of this.objetos) {
      if (obj.tipo >= FUSIBLE || obj.tipo === PIEZA) {
        if (!obj.usado && obj.cerca() && (obj.tipo !== SALIDA || this.salidaLista())) return obj;
      }
    }
    return null;
  }

  interactuar() {
    const j = this.partida;
    if (this.puestoListo() && this.puesto.cerca()) {
      this.ocuparPuesto();
      return;
    }
    const obj = this.interaccion();
    if (!obj) return;
    if (obj.tipo === PIEZA) {
      this.piezaRecogida = obj.usado = true;
      audio.tocar("objeto");
      j.marcador.titulo(this.cfg.pieza, "Guardado en el inventario", 1.4);
      return;
    }
    if (!this.piezaRecogida && obj.tipo !== SALIDA) {
      j.marcador.titulo("FALTA UN COMPONENTE", this.cfg.pieza + " · H para rastrear", 1.6);
      return;
    }
    obj.usado = true;
    if (obj.tipo === SALIDA) {
      if (this.numero >= 2) {
        audio.tocar("exito");
        j.fin = "victoria";
      } else {
        j.jugador.vida = Math.min(AJUSTES.VIDA_INICIAL, j.jugador.vida + AJUSTES.VIDA_AL_CAMBIAR_ZONA);
        j.cargarNivel(this.numero + 1);
      }
      return;
    }
    this.tareas++;
    audio.tocar("objeto");
    if (this.tareas === this.necesarias) {
      this.puertaAbierta = true;
      if (this.cfg.armaMision >= 0) j.jugador.desbloquear(this.cfg.armaMision);
      if (this.arsenal !== null) this.arsenal.activarEmergencia();
    }
  }

  avanceAscensor() {
    return this.terminado ? limitar((this.partida.reloj - this.inicioAscensor) / 3.2, 0, 1) : 0;
  }

  salidaLista() {
    return this.terminado && (!this.cfg.tieneAscensor || this.avanceAscensor() >= 1);
  }

  objetivo() {
    if (this.terminado) {
      if (!this.cfg.tieneAscensor) return "Avanza a la salida marcada.";
      return this.salidaLista() ? "Sube al ascensor." : "El ascensor está subiendo.";
    }
    if (this.fase === DUELO && this.jefe) return "Derrota a " + this.jefe.nombre + ".";
    if (this.fase === ASALTO) return "Oleada " + this.oleada + "/" + this.datos.oleadas.length + "  ·  Restan " + this.enemigosEnArena();
    if (this.puertaAbierta) return "Cruza la compuerta y activa el puesto.";
    if (!this.piezaRecogida) return "Busca " + this.cfg.pieza.toLowerCase() + ". H para rastrear.";
    return this.cfg.mision + (this.necesarias > 1 ? "  " + this.tareas + "/" + this.necesarias : "");
  }
}

// ============================================================================
// 8. PARTIDA GLOBAL CON COMPATIBILIDAD DE CAMPOS Y EFECTOS 3D COMPLETOS
// ============================================================================
class Partida {
  constructor(indiceInicial = 0) {
    this.reloj = 0;
    this.bajas = 0;
    this.anchoVista = typeof innerWidth !== "undefined" ? innerWidth : 1040;
    this.altoVista = typeof innerHeight !== "undefined" ? innerHeight : 660;
    this.disparoRaton = false;
    this.fin = "";
    this.aviso = "";
    this.avisoHasta = 0;

    this.marcador = new Marcador();
    this.jugador = new Jugador(this);
    this.efectosParticulas = [];
    this.efectosGotas = [];
    this.efectosTrazos = [];
    this.efectosOndas = [];

    this.onNivelCargado = null;
    this.cargarNivel(limitar(indiceInicial, 0, NIVELES.length - 1));
  }

  cargarNivel(indice) {
    this.indice = limitar(indice, 0, NIVELES.length - 1);
    this.nivel = new NivelJuego(this, this.indice);
    this.cfg = this.nivel.cfg;
    const ini = this.nivel.datos.puntos.INICIO;
    this.jugador.colocar(this.nivel.mapa.centroX(ini.col), this.nivel.mapa.centroZ(ini.fila));
    if (this.indice === 0) this.jugador.movimiento.giro = (37 * Math.PI) / 180;
    this.efectosParticulas.length = 0;
    this.efectosGotas.length = 0;
    this.efectosTrazos.length = 0;
    this.efectosOndas.length = 0;
    this.marcador.titulo("SECTOR " + (this.indice + 1), this.cfg.nombre, 2.4);
    if (typeof this.onNivelCargado === "function") this.onNivelCargado(this);
  }

  // Getters/Setters en espacio WebGL para controles.js y escena.js
  get x() { return this.jugador.movimiento.x / CELDA; }
  get z() { return -this.jugador.movimiento.z / CELDA; }
  get ojo() { return -this.jugador.movimiento.ojo() / CELDA; }
  get yaw() { return this.jugador.movimiento.giro; }
  set yaw(v) { this.jugador.movimiento.giro = v; }
  get pitch() { return -this.jugador.movimiento.inclinacion; }
  set pitch(v) { this.jugador.movimiento.inclinacion = limitar(-v, -0.85, 0.85); }
  get fija() { return this.nivel.puesto.activo; }
  get puerta() { return this.nivel.puertaAbierta; }
  get miraX() { return (2 * this.nivel.puesto.miraX) / Math.max(1, this.anchoVista) - 1; }
  set miraX(v) { this.nivel.puesto.apuntar(((v + 1) * 0.5) * this.anchoVista, this.nivel.puesto.miraY); }
  get miraY() { return 1 - (2 * this.nivel.puesto.miraY) / Math.max(1, this.altoVista); }
  set miraY(v) { this.nivel.puesto.apuntar(this.nivel.puesto.miraX, ((1 - v) * 0.5) * this.altoVista); }
  get arma() { return this.jugador.seleccion; }
  get puntos() { return this.nivel.datos.puntos; }

  avisar(texto) {
    this.aviso = texto;
    this.avisoHasta = this.reloj + 1.8;
  }

  destinos() {
    if (this.nivel.terminado) return this.nivel.salidaLista() ? ["SALIDA"] : [];
    if (this.nivel.puestoListo()) return ["PUESTO"];
    if (!this.nivel.piezaRecogida) return ["PIEZA"];
    return this.nivel.objetos
      .filter(o => (o.tipo === FUSIBLE || o.tipo === GENERADOR || o.tipo === CONSOLA) && !o.usado)
      .map(o => o.clave);
  }

  objetivo() { return this.nivel.objetivo(); }
  interactuar() { this.nivel.interactuar(); }
  defensa() { this.jugador.iniciarParry(); }
  recargar() { this.jugador.arma().recargar(this.jugador.aceleracion > 0); }
  cambiar(i) {
    const len = this.jugador.armas.length;
    this.jugador.elegirArma(((i % len) + len) % len);
  }

  disparar(martillo = false) {
    if (this.fin) return;
    if (martillo) this.jugador.martillar();
    else this.jugador.arma().disparar(this.jugador.seleccion);
  }

  accion(code) {
    switch (code) {
      case "KeyQ": this.jugador.martillar(); break;
      case "KeyV": this.jugador.movimiento.saltar(); break;
      case "KeyH": this.nivel.rastrear(); break;
      case "ShiftLeft":
      case "ShiftRight": this.jugador.movimiento.esquivar(); break;
      case "KeyR": this.recargar(); break;
      case "KeyE": this.nivel.interactuar(); break;
      case "KeyC": this.jugador.movimiento.deslizar(); break;
      case "KeyF": this.jugador.iniciarParry(); break;
      case "Space":
        if (!AJUSTES.DISPARO_AUTOMATICO && AJUSTES.ARMAS_DE_FUEGO) {
          this.jugador.arma().disparar(this.jugador.seleccion);
        }
        break;
      default:
        if (/^Digit[1-7]$/.test(code)) this.jugador.elegirArma(Number(code.slice(-1)) - 1);
        break;
    }
  }

  // Generadores de efectos 3D idénticos a Motor_Actores.pde
  agregarImpacto(x, y, z, tono, cuantos) {
    for (let i = 0; i < cuantos; i++) {
      this.efectosParticulas.push({
        x, y, z,
        dx: (Math.random() * 2 - 1) * 100,
        dy: -130 + Math.random() * 145,
        dz: (Math.random() * 2 - 1) * 100,
        medida: EFECTOS_3D.tamanoParticula,
        tono,
        restante: 0.13 + Math.random() * 0.14,
        esCascote: false,
        esFragmento: false
      });
    }
  }

  agregarCascote(x, y, z) {
    this.efectosParticulas.push({
      x, y, z,
      dx: (Math.random() * 2 - 1) * 170,
      dy: (-130 + Math.random() * 145),
      dz: (Math.random() * 2 - 1) * 160,
      medida: 4 + Math.random() * 6,
      tono: EFECTOS_3D.colorCascotes,
      restante: 0.72,
      esCascote: true,
      esFragmento: false
    });
  }

  rociarSangre(x, y, z, dirX, dirZ, caida) {
    if (!EFECTOS_3D.sangreActiva) return;
    const n = caida ? EFECTOS_3D.gotasPorMuerte : EFECTOS_3D.gotasPorImpacto;
    for (let i = 0; i < n; i++) {
      const empuje = 28 + Math.random() * 94;
      this.efectosGotas.push({
        x, y, z,
        dx: (Math.random() * 2 - 1) * 100 + dirX * empuje,
        dy: -130 + Math.random() * 145,
        dz: (Math.random() * 2 - 1) * 100 + dirZ * empuje,
        grosor: 0.8 + Math.random() * 1.0,
        tono: Math.random() < 0.5 ? EFECTOS_3D.colorSangreOscura : EFECTOS_3D.colorSangreClara,
        restante: 1.1
      });
    }
    if (caida) {
      for (let i = 0; i < EFECTOS_3D.fragmentosPorMuerte; i++) {
        this.efectosParticulas.push({
          x, y, z,
          dx: (Math.random() * 2 - 1) * 100,
          dy: -200 + Math.random() * 145,
          dz: (Math.random() * 2 - 1) * 100,
          medida: 10,
          tono: EFECTOS_3D.colorFragmentoCarne,
          restante: 1.7,
          esCascote: false,
          esFragmento: true
        });
      }
    }
  }

  sangreTrasImpacto(x, y, z, disparo) {
    if (!AJUSTES.MANCHAS_SANGRE_ACTIVAS || !EFECTOS_3D.sangreActiva) return;
    const salida = new Rayo(x, y, z, disparo.dx, disparo.dy, disparo.dz);
    const mapa = this.nivel.mapa;
    const limite = 110;
    const d = mapa.distanciaEscena(salida, limite);
    if (d >= limite) return;
    const px = x + d * salida.dx, py = y + d * salida.dy, pz = z + d * salida.dz;
    const col = mapa.col(px + salida.dx * 0.2), fila = mapa.fila(pz + salida.dz * 0.2);
    if (mapa.baldosa(col, fila) !== "#") return;
    const dx = px - mapa.centroX(col), dz = pz - mapa.centroZ(fila);
    const caraX = Math.abs(dx) > Math.abs(dz);
    if (Math.abs(Math.abs(caraX ? dx : dz) - CELDA * 0.5) > 0.35) return;
    const nx = caraX ? (dx < 0 ? -1 : 1) : 0;
    const nz = caraX ? 0 : (dz < 0 ? -1 : 1);

    const cx = mapa.centroX(col), cz = mapa.centroZ(fila), borde = CELDA * 0.5;
    const tangente = nx === 0 ? px - cx : pz - cz;
    const radio = 9 + Math.random() * 11;
    const ancho = Math.min(radio, Math.max(0, borde - Math.abs(tangente) - 0.25));
    const alto = Math.min(radio * 1.38, Math.max(0, Math.min(-py, mapa.alturaMuroEn(col, fila) + py) - 0.25));
    if (ancho < 1 || alto < 1) return;
    if (this.nivel.sangreEnMuros.length >= EFECTOS_3D.maxSangreEnMuros) this.nivel.sangreEnMuros.shift();
    this.nivel.sangreEnMuros.push({
      x: nx === 0 ? px : cx + nx * (borde + 0.28),
      y: py,
      z: nz === 0 ? pz : cz + nz * (borde + 0.28),
      giro: Math.atan2(nx, nz),
      ancho,
      alto
    });
  }

  agregarTrazo(x, y, z, pulso) {
    const mov = this.jugador.movimiento;
    const dur = pulso ? EFECTOS_3D.duracionTrazoPulso : EFECTOS_3D.duracionTrazoNormal;
    this.efectosTrazos.push({
      ix: mov.x + Math.cos(mov.giro) * 10 + Math.sin(mov.giro) * 19,
      iy: mov.ojo() + 13,
      iz: mov.z + Math.sin(mov.giro) * 10 - Math.cos(mov.giro) * 19,
      x, y, z, pulso,
      restante: dur,
      duracion: dur
    });
  }

  agregarOnda(x, y, z, limite, tono) {
    const dur = Math.max(0.05, EFECTOS_3D.duracionOnda);
    this.efectosOndas.push({ x, y, z, limite, tono, restante: dur, duracion: dur });
  }

  actualizar(dtCrudo) {
    const dt = limitar(dtCrudo, 0, 0.04) * Math.max(0.05, AJUSTES.VELOCIDAD_JUEGO || 1);
    this.reloj += dt;
    this.marcador.actualizar(dt);
    this.jugador.actualizar(dt);
    this.nivel.actualizar(dt);

    // Actualizar partículas, cascotes y fragmentos
    for (let i = this.efectosParticulas.length - 1; i >= 0; i--) {
      const p = this.efectosParticulas[i];
      p.x += p.dx * dt;
      p.y += p.dy * dt;
      p.z += p.dz * dt;
      p.dy += dt * EFECTOS_3D.gravedadParticulas;
      p.restante -= dt;
      if (p.esFragmento) {
        if (!this.nivel.mapa.libre(p.x, p.z, 0)) { this.efectosParticulas.splice(i, 1); continue; }
        if (p.y >= -2) {
          p.y = -2;
          if (this.nivel.restos.length < 48) this.nivel.restos.push(p);
          this.efectosParticulas.splice(i, 1);
          continue;
        }
      } else if (p.esCascote && p.y >= 1) {
        this.efectosParticulas.splice(i, 1);
        continue;
      }
      if (p.restante <= 0) this.efectosParticulas.splice(i, 1);
    }

    // Actualizar gotas de sangre y salpicaduras en suelo
    for (let i = this.efectosGotas.length - 1; i >= 0; i--) {
      const g = this.efectosGotas[i];
      g.x += g.dx * dt;
      g.y += g.dy * dt;
      g.z += g.dz * dt;
      g.dy += dt * EFECTOS_3D.gravedadParticulas;
      g.restante -= dt;
      if (!this.nivel.mapa.libre(g.x, g.z, 0)) { this.efectosGotas.splice(i, 1); continue; }
      if (g.y >= -0.4) {
        if (AJUSTES.MANCHAS_SANGRE_ACTIVAS && g.grosor > 1.28) {
          this.nivel.mancharSuelo({ x: g.x, z: g.z, tamano: 6 + Math.random() * 11 });
        }
        this.efectosGotas.splice(i, 1);
        continue;
      }
      if (g.restante <= 0) this.efectosGotas.splice(i, 1);
    }

    for (let i = this.efectosTrazos.length - 1; i >= 0; i--) {
      this.efectosTrazos[i].restante -= dt;
      if (this.efectosTrazos[i].restante <= 0) this.efectosTrazos.splice(i, 1);
    }
    for (let i = this.efectosOndas.length - 1; i >= 0; i--) {
      this.efectosOndas[i].restante -= dt;
      if (this.efectosOndas[i].restante <= 0) this.efectosOndas.splice(i, 1);
    }

    if (this.jugador.vida <= 0 && !this.fin) {
      this.fin = "derrota";
    }
  }
}
