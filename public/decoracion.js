// ============================================================================
// GENERADOR DE DECORACIÓN, ARQUITECTURA Y UTILERÍA 3D 1:1 CON PROCESSING
// ============================================================================
// Replica en WebGL las clases Materiales, Instalaciones, Infeccion, Conductos,
// DetallesSector, Estandartes, Santuario, Suministros, TallerArtistico,
// UtileriaNivel, Escenografia, Ascensor y CiudadLejana de Processing.
// Escala exacta: 1 unidad WebGL = 1 casilla (CELDA = 82 u. Processing).
// Conversión de coordenadas: wx = px / 82, wy = -py / 82, wz = -pz / 82.

const CELDA_P = 82;
const ALTO_MURO_P = 112;

// Configuración visual exacta de los 3 sectores (idéntica a G_Zona1..I_Zona3.pde)
const CONFIG_SECTORES = [
  {
    nombre: "Arsenal de la Revuelta",
    mision: "Instala la bobina en el taller.",
    pieza: "Bobina",
    mecanismo: "Instalar bobina del taller",
    cielo: "#141317", acento: "#E0A978", neblina: "#975761",
    luzFria: "#39495C", instalacion: "#FA5F49",
    texPiso: "piso-taller", texPared: "muro-arsenal", texTecho: "techo",
    texEstandarte: "estandarte-0",
    alturaPared: 164, techoNormal: 112, techoArena: 164, exterior: false,
    tieneGrua: true, tieneAltar: false, tieneExtractor: false,
    tieneArcosCapilla: false, tieneAscensor: false, tieneCiudad: false, tieneAntenas: false,
    instalaciones: [[7, 4, 0], [24, 4, 3], [0, 13, 1], [13, 21, 0]],
    armaMision: 1, armaJefe: 5, armaOleada2: -1
  },
  {
    nombre: "Capilla de la Máquina",
    mision: "Activa los dos generadores.",
    pieza: "Llave de servicio",
    mecanismo: "Abrir con llave de servicio",
    cielo: "#21131B", acento: "#E57382", neblina: "#83627D",
    luzFria: "#4B405C", instalacion: "#C584CD",
    texPiso: "piso-nave", texPared: "muro-capilla", texTecho: "techo",
    texEstandarte: "estandarte-1",
    alturaPared: 164, techoNormal: 112, techoArena: 164, exterior: false,
    tieneGrua: false, tieneAltar: true, tieneExtractor: false,
    tieneArcosCapilla: true, tieneAscensor: false, tieneCiudad: false, tieneAntenas: false,
    instalaciones: [[4, 2, 1], [10, 3, 3], [24, 5, 3], [3, 15, 1], [10, 21, 0]],
    armaMision: 2, armaJefe: 3, armaOleada2: -1
  },
  {
    nombre: "Azotea del Rito",
    mision: "Monta el rotor en la consola.",
    pieza: "Rotor",
    mecanismo: "Montar rotor del ascensor",
    cielo: "#29242C", acento: "#79CFC8", neblina: "#62799B",
    luzFria: "#426784", instalacion: "#79CBDF",
    texPiso: "piso-azotea", texPared: "muro-azotea", texTecho: "techo",
    texEstandarte: "estandarte-2",
    alturaPared: 68, techoNormal: 0, techoArena: 0, exterior: true,
    tieneGrua: false, tieneAltar: false, tieneExtractor: true,
    tieneArcosCapilla: false, tieneAscensor: true, tieneCiudad: true, tieneAntenas: true,
    instalaciones: [[6, 7, 0], [24, 4, 3], [0, 14, 1], [9, 21, 0]],
    armaMision: 4, armaJefe: -1, armaOleada2: 6
  }
];

function hexRgb(hex) {
  const h = hex.startsWith("#") ? hex.slice(1) : hex;
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255
  ];
}

function mezclarRgb(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

// Generador determinista simple para repetir la misma distribución de charcos y edificios
function crearRng(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Constructor de mallas en espacio de Processing (convertidas automáticamente a WebGL 1/82)
class MallaWeb {
  constructor() {
    this.v = []; // stride 11: px,py,pz, nx,ny,nz, r,g,b, u,v
  }

  // Agrega un triángulo en coordenadas de Processing (se convierte a WebGL)
  triP(ax, ay, az, bx, by, bz, cx, cy, cz, col, u0 = 0, v0 = 0, u1 = 1, v1 = 0, u2 = 1, v2 = 1, nFija = null) {
    const p0x = ax / 82, p0y = -ay / 82, p0z = -az / 82;
    const p1x = bx / 82, p1y = -by / 82, p1z = -bz / 82;
    const p2x = cx / 82, p2y = -cy / 82, p2z = -cz / 82;
    let nx, ny, nz;
    if (nFija) {
      nx = nFija[0]; ny = -nFija[1]; nz = -nFija[2];
    } else {
      const ux = p1x - p0x, uy = p1y - p0y, uz = p1z - p0z;
      const vx = p2x - p0x, vy = p2y - p0y, vz = p2z - p0z;
      nx = uy * vz - uz * vy;
      ny = uz * vx - ux * vz;
      nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
    }
    const r = col[0], g = col[1], b = col[2];
    this.v.push(
      p0x, p0y, p0z, nx, ny, nz, r, g, b, u0, v0,
      p1x, p1y, p1z, nx, ny, nz, r, g, b, u1, v1,
      p2x, p2y, p2z, nx, ny, nz, r, g, b, u2, v2
    );
  }

  quadP(a, b, c, d, col, uv = [[0, 0], [1, 0], [1, 1], [0, 1]], nFija = null) {
    this.triP(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], col, uv[0][0], uv[0][1], uv[1][0], uv[1][1], uv[2][0], uv[2][1], nFija);
    this.triP(a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2], col, uv[0][0], uv[0][1], uv[2][0], uv[2][1], uv[3][0], uv[3][1], nFija);
  }

  // Caja centrada en (x, y, z) en unidades de Processing (Y negativo = arriba)
  carcasa(x, y, z, w, h, d, _bisel, col) {
    const c = typeof col === "string" ? hexRgb(col) : col;
    const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
    const caras = [
      [[ 1,  0,  0], [x + hw, y - hh, z - hd], [x + hw, y - hh, z + hd], [x + hw, y + hh, z + hd], [x + hw, y + hh, z - hd]],
      [[-1,  0,  0], [x - hw, y - hh, z + hd], [x - hw, y - hh, z - hd], [x - hw, y + hh, z - hd], [x - hw, y + hh, z + hd]],
      [[ 0, -1,  0], [x - hw, y - hh, z - hd], [x + hw, y - hh, z - hd], [x + hw, y - hh, z + hd], [x - hw, y - hh, z + hd]],
      [[ 0,  1,  0], [x - hw, y + hh, z + hd], [x + hw, y + hh, z + hd], [x + hw, y + hh, z - hd], [x - hw, y + hh, z - hd]],
      [[ 0,  0,  1], [x - hw, y - hh, z + hd], [x + hw, y - hh, z + hd], [x + hw, y + hh, z + hd], [x - hw, y + hh, z + hd]],
      [[ 0,  0, -1], [x + hw, y - hh, z - hd], [x - hw, y - hh, z - hd], [x - hw, y + hh, z - hd], [x + hw, y + hh, z - hd]]
    ];
    for (const [n, a, b, cc, dd] of caras) {
      this.quadP(a, b, cc, dd, c, [[0, 0], [1, 0], [1, 1], [0, 1]], n);
    }
  }

  // Cilindro / tubo entre dos puntos 3D de Processing
  tubo(a, b, radio, col, lados = 8) {
    this.barrer([a, b], [radio, radio], col, lados);
  }

  // Cilindro alineado al eje Z desde (x, y, z) hasta (x, y, z + largo)
  perfil(x, y, z, radio, largo, col, lados = 12) {
    this.barrer([[x, y, z], [x, y, z + largo]], [radio, radio], col, lados, true);
  }

  // Extrusión tubular a lo largo de una polilínea 3D con radios variables (idéntico a MallaUtileria.barrer)
  barrer(pts, radios, col, lados = 8, tapas = false) {
    const c = typeof col === "string" ? hexRgb(col) : col;
    if (pts.length < 2) return;
    const anillos = [];
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(pts.length - 1, i + 1)];
      let tx = next[0] - prev[0], ty = next[1] - prev[1], tz = next[2] - prev[2];
      const tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;
      const rx = Math.abs(ty) < 0.85 ? 0 : 1, ry = Math.abs(ty) < 0.85 ? 1 : 0, rz = 0;
      let ax = ty * rz - tz * ry, ay = tz * rx - tx * rz, az = tx * ry - ty * rx;
      const al = Math.hypot(ax, ay, az) || 1;
      ax /= al; ay /= al; az /= al;
      const bx = ty * az - tz * ay, by = tz * ax - tx * az, bz = tx * ay - ty * ax;
      const r = radios[i];
      const aro = [];
      for (let j = 0; j < lados; j++) {
        const ang = (Math.PI * 2 * j) / lados;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const nx = ax * ca + bx * sa, ny = ay * ca + by * sa, nz = az * ca + bz * sa;
        aro.push({ p: [pts[i][0] + nx * r, pts[i][1] + ny * r, pts[i][2] + nz * r], n: [nx, ny, nz] });
      }
      anillos.push({ aro, centro: pts[i], t: [tx, ty, tz] });
    }
    for (let i = 0; i < anillos.length - 1; i++) {
      const A = anillos[i].aro, B = anillos[i + 1].aro;
      for (let j = 0; j < lados; j++) {
        const j2 = (j + 1) % lados;
        this.quadP(A[j].p, B[j].p, B[j2].p, A[j2].p, c);
      }
    }
    if (tapas) {
      const ini = anillos[0], fin = anillos[anillos.length - 1];
      for (let j = 0; j < lados; j++) {
        const j2 = (j + 1) % lados;
        this.triP(ini.centro[0], ini.centro[1], ini.centro[2], ini.aro[j2].p[0], ini.aro[j2].p[1], ini.aro[j2].p[2], ini.aro[j].p[0], ini.aro[j].p[1], ini.aro[j].p[2], c);
        this.triP(fin.centro[0], fin.centro[1], fin.centro[2], fin.aro[j].p[0], fin.aro[j].p[1], fin.aro[j].p[2], fin.aro[j2].p[0], fin.aro[j2].p[1], fin.aro[j2].p[2], c);
      }
    }
  }

  aroMuro(x, y, z, rx, ry, grosor, col) {
    const curva = [], radios = [];
    for (let i = 0; i <= 24; i++) {
      const a = (Math.PI * 2 * i) / 24;
      curva.push([x + rx * Math.cos(a), y + ry * Math.sin(a), z]);
      radios.push(grosor);
    }
    this.barrer(curva, radios, col, 6);
  }
}

// ============================================================================
// GENERADOR DE VÍSCERAS ORGÁNICAS 3D (Infeccion: lóbulos abombados + tendones)
// ============================================================================
function construirInfeccionWeb(escena, indiceSector) {
  const mTejido = new MallaWeb();
  const colClaro = hexRgb("#CCAD97"), colOscuro = hexRgb("#61413C");
  const lobulo = (cx, cy, ancho, alto, fondo, fase) => {
    const anillos = 10, lados = 24;
    const pts = [];
    for (let i = 0; i <= anillos; i++) {
      const r = i / anillos;
      const fila = [];
      for (let j = 0; j <= lados; j++) {
        const a = (Math.PI * 2 * j) / lados;
        const perfil = 1 + 0.13 * Math.sin(3 * a + fase) + 0.075 * Math.cos(7 * a - fase) + 0.035 * Math.sin(11 * a + fase);
        const u = 0.5 + 0.48 * Math.cos(a) * r;
        const v = 0.5 + 0.48 * Math.sin(a) * r;
        const fibra = 0.5 + 0.5 * Math.sin(u * 18 + v * 14 + fase);
        const volumen = Math.pow(Math.max(0, 1 - r * r), 0.66);
        const px = cx + ancho * perfil * r * Math.cos(a) + 4 * Math.sin(a) * r;
        const py = Math.min(-0.4, cy + alto * r * Math.sin(a));
        const pz = -0.5 + volumen * (fondo + fibra * 2.5);
        // Mapea sobre el cuadrante superior izquierdo de muestras.png (u: 0..0.33, v: 0..0.5)
        fila.push({ p: [px, py, pz], u: u * 0.33, v: v * 0.5, col: mezclarRgb(colClaro, colOscuro, Math.pow(r, 2.4)) });
      }
      pts.push(fila);
    }
    for (let i = 0; i < anillos; i++) {
      for (let j = 0; j < lados; j++) {
        const a = pts[i][j], b = pts[i + 1][j], c = pts[i + 1][j + 1], d = pts[i][j + 1];
        if (i > 0) mTejido.triP(a.p[0], a.p[1], a.p[2], c.p[0], c.p[1], c.p[2], d.p[0], d.p[1], d.p[2], a.col, a.u, a.v, c.u, c.v, d.u, d.v);
        mTejido.triP(a.p[0], a.p[1], a.p[2], b.p[0], b.p[1], b.p[2], c.p[0], c.p[1], c.p[2], a.col, a.u, a.v, b.u, b.v, c.u, c.v);
      }
    }
  };
  lobulo(indiceSector === 2 ? -28 : -47, indiceSector === 2 ? -35 : -55, 17, indiceSector === 2 ? 27 : 52, 10, 0.8);
  lobulo(indiceSector === 2 ? -32 : -39, -16, 11, 16, 7, 2.3);
  if (indiceSector !== 2) lobulo(32, -83, 18, 26, 9, 4.2);

  // Tendones radiales y puentes musculares (construirTendonesMuro)
  const mTend = new MallaWeb();
  const base = hexRgb("#795347"), oscuro = hexRgb("#56352E");
  const cx = indiceSector === 2 ? -28 : -47, cy = indiceSector === 2 ? -35 : -55;
  const altoT = indiceSector === 2 ? 26 : 48;
  for (let j = 0; j < 13; j++) {
    const a = (Math.PI * 2 * j) / 13;
    const linea = [], grosor = [];
    for (let k = 0; k < 8; k++) {
      const t = k / 7, r = 0.55 + t * 0.85;
      const x = cx + 18 * r * Math.cos(a) + 9 * t * Math.sin(7 * t + a) + t * t * 15 * Math.cos(a);
      const y = Math.min(-0.45, cy + altoT * r * Math.sin(a) + t * 4 * Math.cos(a * 3 + 5 * t));
      const z = 0.35 + (1 - t) * 7 + 2 * Math.sin(Math.PI * t);
      linea.push([x, y, z]);
      grosor.push((1.8 + 0.65 * Math.sin(a)) * (1 - t) + 0.28 * t);
    }
    mTend.barrer(linea, grosor, j % 3 === 0 ? base : oscuro, 5);
  }
  for (let i = 0; i < 2; i++) {
    const y = cy + 9 + i * 11;
    mTend.barrer(
      [[cx - 7, y - 10, 5], [cx - 1, y - 6, 10], [cx + 7, y - 3, 15], [cx + 15, y + 3, 13], [cx + 21, y + 11, 2]],
      [1.2, 2.4, 2.7, 2.0, 0.65], base, 6
    );
  }
  return { tejido: escena.buffer(mTejido.v), tendones: escena.buffer(mTend.v) };
}

// ============================================================================
// CONSTRUCCIÓN DE ESTACIÓN DE MURO (Tubos+Manómetro / Relicario / Ventilador)
// ============================================================================
function construirEstacionWeb(escena, indiceSector) {
  const m = new MallaWeb();
  if (indiceSector === 0) {
    // Zona 1: tubería en U con bridas, rueda de válvula roja y caja del manómetro
    for (const lado of [-1, 1]) {
      const x = lado * 34;
      m.barrer([[x, -110, 4], [x, -51, 4], [x - lado * 3, -39, 7], [x - lado * 13, -31, 8], [0, -31, 8]], [5.4, 5.4, 5.4, 5.4, 5.4], "#716852", 10);
      for (const y of [-82, -74, -51]) m.tubo([x, y - 1.2, 4], [x, y + 1.2, 4], 7, "#8D8065", 10);
    }
    m.perfil(0, -31, 2, 9, 6, "#67665A", 12);
    m.aroMuro(0, -31, 13, 11, 11, 1.8, "#A65637");
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      m.tubo([0, -31, 13], [10 * Math.cos(a), -31 + 10 * Math.sin(a), 13], 1.15, "#8A452C", 6);
    }
    m.perfil(0, -67, 1, 15, 4.5, "#958266", 16);
  } else if (indiceSector === 1) {
    // Zona 2: relicario con costillas metálicas y nervios centrales
    m.perfil(0, -57, 0, 27, 3, "#282628", 16);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const y = -85 + i * 10;
        m.barrer([[s * 6, y + 3, 3], [s * 20, y - 5, 6], [s * 28, y - 3, 9], [s * 20, y + 6, 11], [s * 9, y + 12, 7]],
          [2.4, 3.2, 3.6, 2.6, 0.55], i % 2 === 0 ? "#938471" : "#76695A", 6);
      }
    }
    for (let j = -2; j <= 2; j++) {
      m.barrer([[j * 7, -104, 1], [j * 5, -81, 4], [j * 3, -54, 9], [j * 6, -22, 6], [j * 9, -1, 3]],
        [1.3, 2.7, 3.4, 2.1, 0.8], j % 2 === 0 ? "#733B30" : "#562B23", 6);
    }
  } else {
    // Zona 3: ventilador / extractor de pared
    m.perfil(0, -35, 0, 29, 4, "#383D3D", 18);
    m.aroMuro(0, -35, 5, 27, 27, 2.4, "#878B80");
    for (let i = 0; i < 7; i++) {
      const y = -35 + (i - 3) * 6.5;
      const ancho = Math.sqrt(Math.max(1, 25 * 25 - Math.pow(y + 35, 2)));
      m.tubo([-ancho, y, 10], [ancho, y, 10], 0.8, "#999787", 5);
    }
  }

  // Esfera de manómetro (disco UV sobre manometro.png) para Zona 1
  const mDisco = new MallaWeb();
  const colMano = hexRgb("#C9BC9C");
  for (let i = 0; i < 28; i++) {
    const a1 = (Math.PI * 2 * i) / 28, a2 = (Math.PI * 2 * (i + 1)) / 28;
    mDisco.triP(
      0, -67, 6.2,
      13.2 * Math.cos(a1), -67 + 13.2 * Math.sin(a1), 6.2,
      13.2 * Math.cos(a2), -67 + 13.2 * Math.sin(a2), 6.2,
      colMano, 0.5, 0.5, 0.5 + 0.5 * Math.cos(a1), 0.5 + 0.5 * Math.sin(a1), 0.5 + 0.5 * Math.cos(a2), 0.5 + 0.5 * Math.sin(a2),
      [0, 0, 1]
    );
  }

  // Aspas del ventilador (6 palas giratorias para Zona 3)
  const mAspas = new MallaWeb();
  const colAspa = hexRgb("#7A8279");
  for (let k = 0; k < 6; k++) {
    const ang = (Math.PI * 2 * k) / 6;
    const rot = (x, y) => [x * Math.cos(ang) - y * Math.sin(ang), x * Math.sin(ang) + y * Math.cos(ang), 0];
    mAspas.quadP(rot(2, -2), rot(9, -7), rot(23, -2), rot(20, 4), colAspa, [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 0, 1]);
  }

  return {
    estacion: escena.buffer(m.v),
    esferaPresion: escena.buffer(mDisco.v),
    aspasVentilador: escena.buffer(mAspas.v)
  };
}

// ============================================================================
// CONSTRUCCIÓN DE MODELOS REUTILIZABLES (Lámpara, Suministros, Pieza, Tablero, Ascensor)
// ============================================================================
function construirUtileriaComunWeb(escena, idx, cfg) {
  // 1. Lámpara colgante / poste exterior
  const mLamp = new MallaWeb();
  const yL = cfg.exterior ? -63 : -98;
  const cristal = idx === 0 ? "#CAA075" : idx === 1 ? "#BFB598" : "#ABBCC2";
  if (cfg.exterior) {
    mLamp.carcasa(0, -2, 0, 13, 4, 13, 2, "#575D5D");
    mLamp.tubo([0, 0, -4], [0, yL - 8, -4], 1.85, "#586063", 6);
    mLamp.tubo([0, yL - 8, -4], [0, yL - 8, 2], 1.85, "#586063", 6);
  } else {
    mLamp.tubo([0, -112, 0], [0, yL - 8, 0], 2, "#586063", 6);
  }
  mLamp.tubo([0, yL - 6, 0], [0, yL + 6, 0], 3.45, cristal, 8);
  for (const s of [-1, 1]) {
    mLamp.tubo([0, yL + s * 7 - 1, 0], [0, yL + s * 7 + 1, 0], 4.6, "#55534E", 8);
    mLamp.tubo([s * 3.6, yL - 7, 1.2], [s * 3.6, yL + 7, 1.2], 0.7, "#5F5A52", 5);
  }

  // 2. Pieza de misión (Bobina, Llave dorada o Rotor)
  const mPieza = new MallaWeb();
  if (idx === 1) {
    mPieza.aroMuro(-9, 0, 0, 5.2, 5.2, 1.45, "#CEAA72");
    mPieza.carcasa(2.7, 0, 0, 14, 2.7, 2.8, 0.7, "#C09A60");
    mPieza.carcasa(5, 2.3, 0, 2.8, 4.6, 2.8, 0.6, "#C09A60");
    mPieza.carcasa(9, 1.7, 0, 2.9, 3.1, 2.8, 0.6, "#CEAA72");
  } else {
    const tonoP = idx === 0 ? "#AE7850" : "#889A99";
    mPieza.perfil(0, 0, -10, 3, 20, "#A2A59B", 10);
    for (let i = -4; i <= 4; i++) mPieza.perfil(0, 0, i * 1.8, i % 2 === 0 ? 7.5 : 6.8, 1.3, tonoP, 10);
  }

  // 3. Suministros 3D (SALUD, MUNICION, ESCUDO, ACELERADOR)
  const pilotos = { SALUD: "#DA776F", MUNICION: "#D7AC72", ESCUDO: "#79C5CF", ACELERADOR: "#BF9DBB" };
  const sumModelos = {};
  for (const tipo of ["SALUD", "MUNICION", "ESCUDO", "ACELERADOR"]) {
    const ms = new MallaWeb();
    if (tipo === "SALUD" || tipo === "MUNICION") {
      const pint = tipo === "SALUD" ? "#AC9E81" : "#727966";
      ms.carcasa(0, -5, 0, 26, 10, 17, 1.7, pint);
      ms.carcasa(0, -10.2, 0, 26.5, 2.2, 17.5, 0.8, pint);
      for (const s of [-1, 1]) ms.carcasa(s * 8, -8, 8.8, 3.2, 5, 1.4, 0.5, "#B6A184");
      if (tipo === "SALUD") {
        ms.carcasa(0, -11.5, 0, 13, 0.8, 4, 0.2, "#A24439");
        ms.carcasa(0, -11.6, 0, 4, 0.8, 12, 0.2, "#A24439");
      } else {
        for (let i = -2; i <= 2; i++) ms.perfil(i * 3.5, -12.4, -4, 1.2, 8, "#B89764", 6);
      }
    } else {
      ms.carcasa(0, -2, 0, 18, 4, 14, 1.5, "#595D5C");
      for (const s of [-1, 1]) {
        ms.tubo([s * 4, -3, 0], [s * 4, -18, 0], 3.2, pilotos[tipo], 8);
        for (const y of [-4, -11, -18]) ms.tubo([s * 4, y, 0], [s * 4, y - 1.7, 0], 3.8, "#978B78", 8);
      }
    }
    sumModelos[tipo] = escena.buffer(ms.v);
  }

  // 4. Tablero de mecanismo (consola/generador/fusible)
  const mTab = new MallaWeb();
  mTab.carcasa(0, -3, 0, 40, 6, 29, 1, "#494649");
  mTab.carcasa(0, -17, -2, 27, 29, 17, 1, "#555451");
  mTab.carcasa(0, -34, 0, 43, 7, 29, 1, "#6D665C");
  mTab.carcasa(-8, -38, -1, 17, 1.5, 16, 0.4, "#282B2D");
  for (let i = 0; i < 2; i++) mTab.carcasa(6 + i * 7, -38.5, 3, 4, 4, 9, 0.5, "#B2A38D");

  // 5. Ascensor de Zona 3 (guías + cabina animada)
  let guiasAsc = null, cabinaAsc = null;
  if (cfg.tieneAscensor) {
    const mg = new MallaWeb();
    for (const lado of [-1, 1]) {
      const b = lado * 36;
      mg.tubo([b, 0, 19], [b, -135, 19], 3.4, "#6B6C67", 6);
      mg.tubo([b, 0, -28], [b, -135, -28], 3.4, "#575957", 6);
      mg.tubo([b, -132, 19], [b, -132, -28], 4, "#757166", 6);
    }
    mg.carcasa(0, -134, -6, 81, 7, 23, 2.5, "#696760");
    guiasAsc = escena.buffer(mg.v);

    const mc = new MallaWeb();
    mc.carcasa(0, -2.1, -3, 57, 4, 43, 1.5, "#77766D");
    for (const lado of [-1, 1]) {
      const b = lado * 28;
      for (const fondo of [-1, 1]) mc.tubo([b, -4, -3 + fondo * 20], [b, -85, -3 + fondo * 20], 2.7, "#646B68", 6);
      for (let y = -22; y >= -76; y -= 18) mc.perfil(b, y, -23, 1.7, 40, "#686D6D", 6);
    }
    for (let i = -3; i <= 3; i++) mc.tubo([i * 8, -8, -24], [i * 8, -83, -24], 1.25, "#7A827F", 5);
    mc.carcasa(0, -87, -3, 62, 6, 46, 2, "#77736B");
    cabinaAsc = escena.buffer(mc.v);
  }

  return {
    lampara: escena.buffer(mLamp.v),
    pieza: escena.buffer(mPieza.v),
    suministros: sumModelos,
    tablero: escena.buffer(mTab.v),
    guiasAsc,
    cabinaAsc
  };
}

// ============================================================================
// CONSTRUCCIÓN COMPLETA DE DECORACIÓN ESTÁTICA DEL SECTOR (Conductos, Camillas,
// Grúa/Altar/Extractor, Coberturas, Barreras, Raíces, Vigas, Ciudad Lejana)
// ============================================================================
function construirDecoracionSectorWeb(escena, j) {
  const idx = j.indice;
  const cfg = CONFIG_SECTORES[idx];
  const plano = j.nivel.mapa ? j.nivel.mapa.plano : j.nivel.plano;
  const filas = plano.length, cols = plano[0].length;
  const baldosa = (c, f) => (f < 0 || f >= filas || c < 0 || c >= cols) ? "#" : plano[f][c];
  const alturaTecho = f => cfg.exterior ? 0 : ((f >= 9 && f <= 18) ? cfg.techoArena : cfg.techoNormal);

  const mMetal = new MallaWeb(); // Estructuras metálicas/patina
  const mSolido = new MallaWeb(); // Escenografía, camillas, raíles, vigas, raíces
  const charcos = [];
  const marcasFijas = [];
  const brotes = [];

  // 1. Escenografía: rieles centrales, vigas de techo, alfombras de capilla, torres de focos azotea
  for (let fila = 1; fila < 15; fila++) {
    if (fila === 7) continue;
    const z = -fila * CELDA_P;
    for (const lado of [-1, 1]) mSolido.carcasa(7 * CELDA_P + lado * 46, -0.4, z, 2, 0.7, 52, 0, "#627281");
    if (!cfg.exterior && fila % 2 === 0) {
      const techo = alturaTecho(fila);
      if (techo > 0) mSolido.carcasa(7 * CELDA_P, -techo + 2, z, CELDA_P * 14, 5, 8, 0, "#544F48");
    }
  }
  if (cfg.tieneArcosCapilla) {
    for (let f = 8; f < 15; f++) {
      mSolido.carcasa(7 * CELDA_P - 55, -0.6, -f * CELDA_P, 14, 0.8, 64, 0, "#573445");
      mSolido.carcasa(7 * CELDA_P + 55, -0.6, -f * CELDA_P, 14, 0.8, 64, 0, "#573445");
    }
  }
  if (cfg.exterior) {
    const sal = j.puntos.SALIDA;
    const zF = -(sal.z + 1) * CELDA_P + 13;
    for (const lado of [-1, 1]) {
      const xF = (7 + lado * 4) * CELDA_P;
      mSolido.carcasa(xF, -84, zF, 9, 103, 12, 0, "#343B49");
      mSolido.carcasa(xF, -132, zF + 5, 37, 22, 22, 0, "#465463");
      mSolido.carcasa(xF, -131, zF + 17, 28, 14, 2, 0, "#ADC7CA");
    }
  }

  // 2. Vigas metálicas superiores de la arena (filas 13 y 17) y soportes de estandartes
  const izqV = CELDA_P * 0.5, derV = 20 * CELDA_P - CELDA_P * 0.5;
  const yV = cfg.exterior ? -112 : -146;
  for (const fila of [13, 17]) {
    const z = -fila * CELDA_P;
    for (const s of [-1, 1]) {
      const borde = z + s * 8;
      mMetal.tubo([izqV, yV, borde], [derV, yV, borde], 2.6, "#625F54", 6);
      mMetal.tubo([izqV, yV - 15, borde], [derV, yV - 15, borde], 2.1, "#706E60", 6);
      for (let k = 0; k < 24; k++) {
        const a = izqV + (derV - izqV) * (k / 24), b = izqV + (derV - izqV) * ((k + 1) / 24);
        mMetal.tubo([a, yV - (k % 2) * 15, borde], [b, yV - ((k + 1) % 2) * 15, borde], 1.3, "#7E7665", 5);
      }
    }
    for (const x of [izqV - 2, derV + 2]) mMetal.tubo([x, -9, z], [x, yV - 15, z], 5.4, "#5D5B52", 6);
    for (const c of [3, 13]) {
      const xe = c * CELDA_P;
      mMetal.tubo([xe - 29, yV + 3, z], [xe + 29, yV + 3, z], 1.5, "#A49983", 6);
      for (const s of [-1, 1]) mMetal.tubo([xe + s * 24, yV - 5, z - 7], [xe + s * 24, yV + 3, z], 1.4, "#857963", 5);
    }
  }

  // 3. Conductos largos en lo alto de los muros expuestos (Conductos)
  const expuesto = (linea, paso, horiz, lado) => {
    const c = horiz ? paso : linea, f = horiz ? linea : paso;
    if (baldosa(c, f) !== "#") return false;
    return baldosa(horiz ? c : c + lado, horiz ? f + lado : f) !== "#";
  };
  const ptC = (horiz, eje, pared, y) => horiz ? [eje, y, -pared] : [pared, y, -eje];
  for (const lado of [-1, 1]) {
    for (const horiz of [true, false]) {
      const nLineas = horiz ? filas : cols, largo = horiz ? cols : filas;
      for (let linea = 0; linea < nLineas; linea++) {
        let ini = 0;
        while (ini < largo) {
          if (!expuesto(linea, ini, horiz, lado)) { ini++; continue; }
          let fin = ini + 1;
          while (fin < largo && expuesto(linea, fin, horiz, lado)) fin++;
          if (fin - ini >= 2) {
            const pared = (linea + lado * 0.5) * CELDA_P;
            const a = (ini - 0.5) * CELDA_P + 4, b = (fin - 0.5) * CELDA_P - 4;
            const y = cfg.exterior ? -55 : -90;
            for (let i = 0; i < 2; i++) {
              const alt = y + i * 6, rad = 2.3 - i * 0.95;
              mMetal.barrer([ptC(horiz, a, pared, alt), ptC(horiz, a + 5, pared + lado * 5, alt), ptC(horiz, b - 5, pared + lado * 5, alt), ptC(horiz, b, pared, alt)], [rad, rad, rad, rad], i === 0 ? "#797B70" : "#866A54", 6);
            }
            for (let i = ini; i < fin; i++) {
              const eje = i * CELDA_P + 19;
              mMetal.tubo(ptC(horiz, eje, pared, y + 9), ptC(horiz, eje, pared + lado * 5, y + 9), 1.6, "#595951", 5);
              mMetal.tubo(ptC(horiz, eje, pared + lado * 5, y - 3), ptC(horiz, eje, pared + lado * 5, y + 9), 1.5, "#8D897A", 5);
            }
          }
          ini = fin;
        }
      }
    }
  }

  // 4. Utilería del mapa: coberturas con rejillas (x), barreras ámbar (J), rejas azules (T), barandillas, camillas (m)
  const limiteAzotea = (c, f) => baldosa(c, f) === "#" && (c === 0 || c >= 14 || f === 0 || f === filas - 1);
  const rng = crearRng(510 + idx);

  for (let f = 1; f < filas - 1; f++) {
    for (let c = 1; c < cols - 1; c++) {
      const tile = baldosa(c, f);
      const x = c * CELDA_P, z = -f * CELDA_P;

      if (tile === "x" && !(idx === 1 && c === 4 && f === 18)) {
        // Cobertura detallada con ventilaciones metálicas
        mMetal.carcasa(x, -24, z, 82, 48, 82, 5, "#43494A");
        for (const s of [-1, 1]) {
          const ladoZ = z + s * 41.4;
          mMetal.carcasa(x, -24, ladoZ, 58, 26, 2.6, 0.9, "#292D2E");
          for (let i = 0; i < 5; i++) {
            const y = -34 + i * 4.6;
            mMetal.tubo([x - 24, y, ladoZ + s], [x + 24, y, ladoZ + s], 1.2, "#666964", 5);
          }
        }
        mMetal.carcasa(x - 8, -47.1, z, 28, 2.2, 16, 0.8, "#74736A");
      } else if (tile === "J") {
        // Barrera baja ámbar (saltar con V)
        mMetal.carcasa(x, -12.5, z, 10, 25, 82, 3, "#565353");
        mMetal.perfil(x, -23.2, z - 39, 1.6, 78, "#C78F4A", 6);
        for (let i = -3; i <= 3; i++) mMetal.carcasa(x - 4, -16, z + i * 10, 3, 5, 5, 0, "#D4A34C");
      } else if (tile === "T") {
        // Reja alta azul (deslizarse con C)
        for (let i = -4; i <= 4; i++) mMetal.tubo([x, -46, z + i * 9.1], [x, -112, z + i * 9.1], 2, "#586063", 6);
        mMetal.carcasa(x, -79, z, 4, 49, 82, 1.7, "#41474A");
        mMetal.perfil(x, -49, z - 41, 4.2, 82, "#6AA2B0", 8);
      } else if (tile === "m" && idx === 0) {
        // Camilla médica 3D con sábana ondulada manchada
        const s = c < 7 ? -1 : 1;
        for (const i of [-1, 1]) {
          mSolido.tubo([x + i * 28, -23, z - 31], [x + i * 28, -23, z + 31], 1.9, "#98A09A", 6);
          mSolido.tubo([x - 28, -23, z + i * 31], [x + 28, -23, z + i * 31], 1.9, "#939891", 6);
          for (const jj of [-1, 1]) mSolido.tubo([x + i * 23, -21, z + jj * 25], [x + i * 23, -4, z + jj * 25], 1.9, "#676C68", 6);
        }
        const pasos = 8;
        for (let jj = 0; jj < pasos; jj++) {
          for (let ii = 0; ii < pasos; ii++) {
            const ptT = (u, v) => {
              const borde = Math.max(0, (u - 0.78) / 0.22), pliegue = Math.sin(9 * Math.PI * v + 2 * u);
              const ty = -25 + 1.9 * pliegue + 15 * borde + 2 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
              return [x + s * (-29 + Math.min(u, 0.78) * 74 + borde * 3), ty, z - 34 + 68 * v];
            };
            const u0 = ii / pasos, u1 = (ii + 1) / pasos, v0 = jj / pasos, v1 = (jj + 1) / pasos;
            const mancha = limitar(1.3 - 3.6 * Math.hypot(u0 - 0.54, v0 - 0.35), 0, 1);
            const colT = mezclarRgb(hexRgb("#A09B87"), hexRgb("#572E37"), mancha);
            mSolido.quadP(ptT(u0, v0), ptT(u1, v0), ptT(u1, v1), ptT(u0, v1), colT);
          }
        }
      } else if (tile === ".") {
        if (cfg.exterior) {
          for (const s of [-1, 1]) {
            if (limiteAzotea(c + s, f)) {
              for (const h of [0, 1]) mMetal.tubo([x + s * 52, -80 - h * 14, z - 41], [x + s * 52, -80 - h * 14, z + 41], 1.65, "#586063", 5);
              for (const t of [0.22, 0.78]) mMetal.tubo([x + s * 52, -66, z - 41 + 82 * t], [x + s * 52, -95, z - 41 + 82 * t], 1.9, "#737671", 5);
            }
            if (limiteAzotea(c, f + s)) {
              for (const h of [0, 1]) mMetal.tubo([x - 41, -80 - h * 14, z - s * 52], [x + 41, -80 - h * 14, z - s * 52], 1.65, "#586063", 5);
              for (const t of [0.22, 0.78]) mMetal.tubo([x - 41 + 82 * t, -66, z - s * 52], [x - 41 + 82 * t, -95, z - s * 52], 1.9, "#737671", 5);
            }
          }
        }
        // Charcos orgánicos y raíces en muros (Santuario)
        if (Math.floor(rng() * 8) === 0) {
          charcos.push({ x: (x + rng() * 30) / 82, z: -(z + rng() * 24) / 82, r: (21 + rng() * 24) / 82, tex: charcos.length % 2 === 0 ? "derrame" : "arrastre" });
        }
        const construirRaices = (rx, rz, ladoR) => {
          brotes.push({ x: rx / 82, z: -rz / 82, lado: ladoR });
          const altoR = cfg.alturaPared - 5;
          for (let rama = 0; rama < 5; rama++) {
            const ptsR = [], radR = [];
            for (let i = 0; i < 10; i++) {
              const t = i / 9;
              const y = Math.max(-altoR + t * (altoR - 2), -altoR);
              const ab = (rama - 2) * 6.8 * (0.5 + t);
              ptsR.push([rx + ladoR * (1 + Math.sin(t * Math.PI * 2 + rama) * 2.1 + Math.max(0, t - 0.84) * 47), y, rz + ab + 4.5 * Math.sin(t * 10 + rama)]);
              radR.push(Math.max(0.52, (1 - 0.9 * t) * (rama % 2 === 0 ? 3.8 : 2.35)));
            }
            mSolido.barrer(ptsR, radR, rama % 2 === 0 ? "#52382E" : "#442A29", 5);
          }
          charcos.push({ x: (rx + ladoR * 7) / 82, z: -rz / 82, r: 0.36, tex: "derrame" });
        };
        if ((f + c * 3) % (idx === 2 ? 19 : 12) === 0 && baldosa(c - 1, f) === "#") construirRaices(x - 39, z, 1);
        else if ((f + c * 2) % 15 === 0 && baldosa(c + 1, f) === "#" && c < 19) construirRaices(x + 39, z, -1);
      }

      // Tuberías verticales en paredes (TallerArtistico)
      if (tile === "#" && (c * 13 + f * 7 + idx) % 4 === 0) {
        for (const s of [-1, 1]) {
          if (baldosa(c + s, f) !== ".") continue;
          const tx = x + s * (CELDA_P / 2 + 2);
          for (let jj = 0; jj < 2; jj++) {
            const rad = jj === 0 ? 2.7 : 1.6, p = z + 13 * jj;
            mSolido.tubo([tx, -cfg.alturaPared + 5, p], [tx, -22, p], rad, "#866D58", 6);
            mSolido.tubo([tx, -22, p], [tx, -15, p + 6], rad, "#786254", 6);
            mSolido.tubo([tx, -15, p + 6], [tx, -15, p + 28], rad, "#876C59", 6);
          }
        }
      }
    }
  }

  // 5. Cables colgantes (S1), Arcos de capilla (S2), Antenas de azotea (S3)
  for (let f = 2; f <= 13; f += 3) {
    const z = -f * CELDA_P, x = 7 * CELDA_P;
    if (idx === 0) {
      const pts = [], rads = [];
      for (let k = 0; k <= 10; k++) { const a = k / 10; pts.push([x - 102 + 204 * a, -108 + 19 * Math.sin(Math.PI * a), z]); rads.push(1.3); }
      mSolido.barrer(pts, rads, "#514448", 5);
    } else if (idx === 1) {
      for (const lado of [-1, 1]) {
        const px = x + lado * 142;
        mSolido.tubo([px, -alturaTecho(f), z], [px, -72, z], 2.3, "#71695B", 6);
        const pts = [], rads = [];
        for (let k = 0; k <= 7; k++) { const a = k / 7; pts.push([x + lado * 142 * (1 - a), -72 - 34 * Math.sin(a * Math.PI * 0.5), z]); rads.push(4.0); }
        mSolido.barrer(pts, rads, "#978276", 6);
      }
    } else if (cfg.tieneAntenas) {
      const base = 14 * CELDA_P;
      mSolido.tubo([base, -65, z], [base, -157, z], 2.4, "#899BA0", 6);
      for (const s of [-1, 1]) mSolido.tubo([base, -139, z], [base - 3, -68, z + s * 31], 0.8, "#66656A", 4);
    }
  }

  // 6. Arco del Anexo Este, Ruta al Anexo, Banco bajo la Pieza y Detalles icónicos por Sector
  {
    const zR = -2 * CELDA_P;
    for (let c = 8; c < cols - 1; c++) {
      if (baldosa(c, 2) !== ".") continue;
      const xR = c * CELDA_P;
      for (let i = 0; i < 2; i++) mMetal.carcasa(xR - 15 + i * 22, -0.34, zR + 16, 14, 0.66, 2.3, 0.22, "#A3895B");
    }
    mMetal.carcasa(14 * CELDA_P - 52, -79, zR + 19, 3, 15, 25, 1.4, "#6B573E");
  }
  {
    const ax = 14 * CELDA_P - 48, az = -2 * CELDA_P, baseA = cfg.exterior ? -49 : -70, subA = cfg.exterior ? 45 : 32;
    const curva = [], rads = [];
    for (let i = 0; i < 15; i++) {
      const a = (Math.PI * i) / 14;
      curva.push([ax, baseA - subA * Math.sin(a), az + Math.cos(a) * 34]);
      rads.push(i === 0 || i === 14 ? 4.4 : 3.3);
    }
    mMetal.barrer(curva, rads, "#736C61", 6);
    mMetal.tubo(curva[0], [curva[0][0], baseA + 9, curva[0][2]], 3.7, "#535657", 6);
    mMetal.tubo(curva[14], [curva[14][0], baseA + 9, curva[14][2]], 3.7, "#535657", 6);
  }
  const pPieza = j.puntos.PIEZA;
  if (pPieza) {
    const bx = pPieza.x * CELDA_P, bz = -pPieza.z * CELDA_P;
    mMetal.carcasa(bx, -32, bz, 62, 5, 32, 1.9, "#817C6B");
    for (const s of [-1, 1]) {
      mMetal.tubo([bx + s * 25, -32, bz + 10], [bx + s * 27, 0, bz + 10], 2.8, "#666762", 6);
      mMetal.tubo([bx + s * 25, -31, bz - 11], [bx + s * 27, 0, bz - 11], 2.8, "#666762", 6);
    }
    mMetal.carcasa(bx - 13, -24, bz + 11, 28, 8, 23, 0.8, "#484645");
  }
  if (cfg.tieneGrua) {
    const gx = 7 * CELDA_P, gz = -12 * CELDA_P;
    mMetal.carcasa(gx, -146, gz, 384, 8, 12, 2.8, "#666762");
    mMetal.carcasa(gx - 29, -139, gz, 33, 10, 23, 2.7, "#8B7151");
    mMetal.tubo([gx - 29, -137, gz], [gx - 29, -91, gz], 1.1, "#71726F", 5);
    const gancho = [], radG = [];
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * 0.5 + Math.PI * 1.45 * (i / 8);
      gancho.push([gx - 25 + 4 * Math.cos(a), -86 + 6 * Math.sin(a), gz]);
      radG.push(1.8 - 1.1 * (i / 8));
    }
    mMetal.barrer(gancho, radG, "#92806D", 5);
    const pas = 12 * CELDA_P;
    mMetal.carcasa(pas, -116, gz - 63, 34, 4, 150, 1.5, "#484645");
    for (const s of [-1, 1]) {
      mMetal.perfil(pas + s * 15, -133, gz - 135, 1.4, 146, "#666762", 5);
      for (let k = 0; k < 5; k++) mMetal.tubo([pas + s * 15, -115, gz - 135 + k * 36], [pas + s * 15, -133, gz - 135 + k * 36], 1.45, "#666762", 5);
    }
  }
  if (cfg.tieneAltar) {
    const ax = 4 * CELDA_P, az = -18 * CELDA_P;
    mMetal.carcasa(ax, -25, az, 67, 50, 72, 5, "#756B5D");
    mMetal.carcasa(ax, -50, az, 73, 5, 77, 2.5, "#ABA087");
    mMetal.aroMuro(ax, -93, az - 12, 23, 28, 2.0, "#A4916F");
    mMetal.tubo([ax, -52, az - 12], [ax, -120, az - 12], 1.2, "#666762", 6);
  }
  if (cfg.tieneExtractor) {
    const ex = 16 * CELDA_P, ez = -18 * CELDA_P;
    mMetal.perfil(ex, -31, ez + 41, 14, 5, "#848880", 12);
    mMetal.perfil(ex, -31, ez + 46, 11.8, 0.8, "#252B2B", 12);
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      mMetal.tubo([ex, -31, ez + 47], [ex + Math.cos(a) * 11, -31 + Math.sin(a) * 11, ez + 47], 1.5, "#666762", 5);
    }
  }

  // Marcas de escurrido de sangre y charcos al pie de cada instalación
  const instalacionesPos = cfg.instalaciones.map(([col, fila, giro]) => {
    const a = giro * Math.PI * 0.5, sa = Math.sin(a), ca = Math.cos(a);
    const wx = col + (41.25 * sa) / 82;
    const wz = fila - (41.25 * ca) / 82;
    const nx = sa, nz = -ca; // Normal apuntando hacia el interior de la habitación en WebGL
    marcasFijas.push({ x: wx + nx * 0.02 + nz * 0.12, y: 31 / 82, z: wz + nz * 0.02 - nx * 0.12, giro: giro * Math.PI * 0.5, tam: 28 / 82 });
    for (let k = 0; k < 4; k++) {
      const tramo = (13 + k * 19) / 82;
      const px = wx + nx * tramo + (3 * k / 82) * nz, pz = wz + nz * tramo - (3 * k / 82) * nx;
      if (baldosa(Math.round(px), Math.round(pz)) !== "#") {
        charcos.push({ x: px, z: pz, r: (34 - k * 5) / 82, tex: k % 2 === 0 ? "derrame" : "arrastre" });
      }
    }
    return { col, fila, giro, wx, wz, nx, nz };
  });

  // 7. Ciudad lejana, cielo degradado y 5 chimeneas para Zona 3 (Azotea)
  let cieloAzotea = null, ciudadSiluetas = null;
  const chimeneas = [];
  if (cfg.tieneCiudad) {
    const mCielo = new MallaWeb();
    const cx = 10 * CELDA_P, cz = -7 * CELDA_P;
    const alturas = [-1510, -680, -200, 140, 750];
    const colores = ["#0C0D14", "#14141B", "#332B35", "#4C4145", "#292530"].map(hexRgb);
    for (let i = 0; i < 48; i++) {
      const a = (Math.PI * 2 * i) / 48, b = (Math.PI * 2 * (i + 1)) / 48;
      const x1 = cx + Math.cos(a) * 1950, z1 = cz + Math.sin(a) * 1950;
      const x2 = cx + Math.cos(b) * 1950, z2 = cz + Math.sin(b) * 1950;
      for (let jj = 0; jj < alturas.length - 1; jj++) {
        const colM = mezclarRgb(colores[jj], colores[jj + 1], 0.5);
        mCielo.quadP([x1, alturas[jj], z1], [x2, alturas[jj], z2], [x2, alturas[jj + 1], z2], [x1, alturas[jj + 1], z1], colM);
      }
    }
    cieloAzotea = escena.buffer(mCielo.v);

    const mCiu = new MallaWeb();
    const rngC = crearRng(1689);
    const bordeEste = (cols - 1) * CELDA_P + 41, bordeNorte = -(filas - 1) * CELDA_P - 41;
    const colHoriz = hexRgb("#4C4145"), colBase = hexRgb("#292830"), colVent = hexRgb("#958275");
    for (let capa = 0; capa < 2; capa++) {
      for (let i = 0; i < 24; i++) {
        const zona = Math.floor(i / 8), orden = i % 8;
        const dist = 290 + capa * 290 + Math.floor(rngC() * 160);
        const bx = zona === 0 ? -dist : zona === 1 ? bordeEste + dist : -185 + orden * 278;
        const bz = zona === 2 ? bordeNorte - dist : 160 - orden * 210;
        const alto = 140 + Math.floor(rngC() * 220);
        const ancho = 80 + Math.floor(rngC() * 54), fondo = 65 + Math.floor(rngC() * 48);
        const tono = mezclarRgb(colBase, colHoriz, capa === 0 ? 0.22 : 0.59);
        mCiu.carcasa(bx, 93 - alto / 2, bz, ancho, alto, fondo, 6, tono);
        if (i % 3 === 0) {
          mCiu.carcasa(bx - 6, 75 - alto, bz - 4, ancho * 0.64, 36, fondo * 0.58, 5, tono);
          mCiu.tubo([bx, 58 - alto, bz], [bx, 11 - alto, bz], 1.6, "#4C494C", 4);
        }
        for (let fl = 0; fl < 6; fl++) {
          for (let cc = -1; cc <= 1; cc++) {
            if (rngC() > 0.42) continue;
            const wy = 112 - alto + fl * 20;
            const vc = mezclarRgb(tono, colVent, rngC() * (capa === 0 ? 0.85 : 0.55));
            mCiu.carcasa(bx + cc * ancho * 0.26, wy, bz + fondo * 0.5 + 1.5, 8, 4, 1, 0, vc);
          }
        }
      }
    }
    const salZ = -(j.puntos.SALIDA.z + 1) * CELDA_P;
    for (let i = 0; i < 5; i++) {
      const sx = (2 + i * 4) * CELDA_P, sz = salZ - 210 - (i % 2) * 108, sy = -210 - (i % 3) * 46;
      mCiu.barrer([[sx, 80, sz], [sx, -90, sz], [sx, sy, sz]], [19, 14, 9], "#403C3C", 8);
      for (let k = 0; k < 4; k++) mCiu.tubo([sx, sy + 6 + k * 24, sz], [sx, sy + 9 + k * 24, sz], 10 + k * 0.7, "#71625A", 8);
      chimeneas.push({ x: sx / 82, y: -sy / 82, z: -sz / 82 });
    }
    ciudadSiluetas = escena.buffer(mCiu.v);
  }

  return {
    cfg,
    metal: escena.buffer(mMetal.v),
    solido: escena.buffer(mSolido.v),
    estacion: construirEstacionWeb(escena, idx),
    infeccion: construirInfeccionWeb(escena, idx),
    utileria: construirUtileriaComunWeb(escena, idx, cfg),
    instalacionesPos,
    charcos,
    marcasFijas,
    brotes,
    cieloAzotea,
    ciudadSiluetas,
    chimeneas
  };
}
