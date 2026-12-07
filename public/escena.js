// ============================================================================
// MOTOR GRÁFICO WEBGL 1.0 CON PILA DE MATRICES P3D 1:1 CON Motor_Escena3D.pde
// ============================================================================
// Implementa una pila jerárquica idéntica a pushMatrix/popMatrix de Processing
// (pTrasladar, pRotarX, pRotarY, pRotarZ, pEscalar, pSesgarX) para reproducir
// al milímetro todas las animaciones articuladas, relieves 3D con figuras.png,
// Arsenal de Zona 1, peligros de los 3 jefes, orbes, trazos, lluvia y sombras.

const VERTICE = `
attribute vec3 posicion, normal, pigmento;
attribute vec2 uv;
uniform mat4 uModelo;
uniform mat3 uNormal;
uniform mediump vec3 ojo;
uniform vec2 vista, lente;
uniform float espejoMundo;
varying vec3 mundo, n, color;
varying vec2 textura;
varying float profundidad;

void main() {
  vec4 mPos = uModelo * vec4(posicion, 1.0);
  mundo = mPos.xyz;
  vec3 d = mundo - ojo;
  float lado = (d.x * cos(vista.x) - d.z * sin(vista.x)) * espejoMundo;
  float frente = d.x * sin(vista.x) + d.z * cos(vista.x);
  profundidad = frente * cos(vista.y) + d.y * sin(vista.y);
  float arriba = d.y * cos(vista.y) - frente * sin(vista.y);
  // zNear = 3/82 (~0.0366), zFar = 2650/82 (~32.3)
  gl_Position = vec4(lado * lente.x, arriba * lente.y, profundidad * 1.0023 - 0.073, profundidad);
  n = uNormal * normal;
  color = pigmento;
  textura = uv;
}`;

const FRAGMENTO = `
precision mediump float;
uniform sampler2D muestra;
uniform vec3 foco[4], tono[4], tinte, ojo, ambColor, dirColor, nieblaColor;
uniform float luces, emision, alfa, fuerzaNiebla;
varying vec3 mundo, n, color;
varying vec2 textura;
varying float profundidad;

void main() {
  vec4 texel = texture2D(muestra, textura);
  float aFinal = texel.a * alfa;
  if (aFinal < 0.03) discard;

  vec3 N = normalize(n);
  vec3 V = normalize(ojo - mundo);
  vec3 luz = ambColor + dirColor * max(0.0, dot(N, normalize(vec3(0.68, 0.52, 0.49))));
  for (int i = 0; i < 4; i++) {
    vec3 d = foco[i] - mundo;
    float r = length(d);
    vec3 L = d / max(0.001, r);
    float difusa = 0.95 * max(0.0, dot(N, L));
    float especular = 0.44 * pow(max(0.0, dot(N, normalize(L + V))), 19.0);
    luz += tono[i] * (0.18 + difusa + especular) / (1.0 + 0.197 * r + 0.249 * r * r);
  }
  vec3 base = texel.rgb * color * tinte;
  vec3 iluminado = base * mix(vec3(1.0), luz, luces) + base * emision;
  float fNiebla = clamp(profundidad / 28.0, 0.0, 0.78) * fuerzaNiebla;
  gl_FragColor = vec4(mix(iluminado, nieblaColor, fNiebla), aFinal);
}`;

function rgb(hex) {
  if (Array.isArray(hex)) return hex;
  const h = (hex || "#ffffff").startsWith("#") ? hex.slice(1) : hex;
  return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
}

// ============================================================================
// PILA DE MATRICES 4x4 (Equivalente exacto a pushMatrix / popMatrix de Processing)
// ============================================================================
function mat4Identidad(m = new Float32Array(16)) {
  m.fill(0); m[0] = m[5] = m[10] = m[15] = 1;
  return m;
}

function mat4Copiar(src, dst = new Float32Array(16)) {
  dst.set(src);
  return dst;
}

// post-multiplica m = m * b (column-major OpenGL)
const _tmpM = new Float32Array(16);
function mat4Mul(m, b) {
  const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
  const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
  const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
  const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
  for (let c = 0; c < 4; c++) {
    const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
    m[c * 4]     = a00 * b0 + a10 * b1 + a20 * b2 + a30 * b3;
    m[c * 4 + 1] = a01 * b0 + a11 * b1 + a21 * b2 + a31 * b3;
    m[c * 4 + 2] = a02 * b0 + a12 * b1 + a22 * b2 + a32 * b3;
    m[c * 4 + 3] = a03 * b0 + a13 * b1 + a23 * b2 + a33 * b3;
  }
}

function mat4Trasladar(m, tx, ty, tz) {
  m[12] += m[0] * tx + m[4] * ty + m[8] * tz;
  m[13] += m[1] * tx + m[5] * ty + m[9] * tz;
  m[14] += m[2] * tx + m[6] * ty + m[10] * tz;
  m[15] += m[3] * tx + m[7] * ty + m[11] * tz;
}

function mat4Escalar(m, sx, sy, sz) {
  m[0] *= sx; m[1] *= sx; m[2] *= sx; m[3] *= sx;
  m[4] *= sy; m[5] *= sy; m[6] *= sy; m[7] *= sy;
  m[8] *= sz; m[9] *= sz; m[10] *= sz; m[11] *= sz;
}

function mat4RotarX(m, rad) {
  const c = Math.cos(rad), s = Math.sin(rad);
  mat4Identidad(_tmpM);
  _tmpM[5] = c; _tmpM[6] = s; _tmpM[9] = -s; _tmpM[10] = c;
  mat4Mul(m, _tmpM);
}

function mat4RotarY(m, rad) {
  const c = Math.cos(rad), s = Math.sin(rad);
  mat4Identidad(_tmpM);
  _tmpM[0] = c; _tmpM[2] = -s; _tmpM[8] = s; _tmpM[10] = c;
  mat4Mul(m, _tmpM);
}

function mat4RotarZ(m, rad) {
  const c = Math.cos(rad), s = Math.sin(rad);
  mat4Identidad(_tmpM);
  _tmpM[0] = c; _tmpM[1] = s; _tmpM[4] = -s; _tmpM[5] = c;
  mat4Mul(m, _tmpM);
}

function mat4SesgarXY(m, k) {
  mat4Identidad(_tmpM);
  _tmpM[4] = k;
  mat4Mul(m, _tmpM);
}

function extraerMat3Normal(m4, m3) {
  m3[0] = m4[0]; m3[1] = m4[1]; m3[2] = m4[2];
  m3[3] = m4[4]; m3[4] = m4[5]; m3[5] = m4[6];
  m3[6] = m4[8]; m3[7] = m4[9]; m3[8] = m4[10];
}

// Cubo genérico centrado en (x, y, z)
function cubo(lista, x, y, z, w, h, d, color = [1, 1, 1], repetir = true) {
  const caras = [
    [[ 1,  0,  0], [ 1, -1, -1], [ 1, -1,  1], [ 1,  1,  1], [ 1,  1, -1]],
    [[-1,  0,  0], [-1, -1,  1], [-1, -1, -1], [-1,  1, -1], [-1,  1,  1]],
    [[ 0,  1,  0], [-1,  1, -1], [ 1,  1, -1], [ 1,  1,  1], [-1,  1,  1]],
    [[ 0, -1,  0], [-1, -1,  1], [ 1, -1,  1], [ 1, -1, -1], [-1, -1, -1]],
    [[ 0,  0,  1], [ 1, -1,  1], [-1, -1,  1], [-1,  1,  1], [ 1,  1,  1]],
    [[ 0,  0, -1], [-1, -1, -1], [ 1, -1, -1], [ 1,  1, -1], [-1,  1, -1]]
  ];
  for (const [n, ...v] of caras) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const p = [x + v[i][0] * w / 2, y + v[i][1] * h / 2, z + v[i][2] * d / 2];
      const u = repetir ? (n[0] ? p[2] : p[0]) : (i === 1 || i === 2 ? 0.95 : 0.04);
      const vt = repetir ? (n[1] ? p[2] : -p[1]) : (i >= 2 ? 0.94 : 0.06);
      lista.push(...p, ...n, ...color, u, vt);
    }
  }
}

// Cuadrilátero subdividido con oclusión ambiental y período UV de 4x4 (idéntico a Materiales.cara)
function agregarCaraArquitectura(lista, a, b, c, d, normal, vertical, sa, sb, sc, sd) {
  const periodo = 4.0;
  const pasos = vertical ? 4 : 2;
  const ejeU = p => (Math.abs(normal[0]) > 0.5 ? p[2] : p[0]) + 0.5;
  const ejeV = p => vertical ? -p[1] : p[2] + 0.5;
  const centro = [(a[0] + c[0]) * 0.5, (a[1] + c[1]) * 0.5, (a[2] + c[2]) * 0.5];
  const origU = Math.floor(ejeU(centro) / periodo) * periodo;
  const origV = Math.floor(ejeV(centro) / periodo) * periodo;

  const interp = (p0, p1, t) => [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, p0[2] + (p1[2] - p0[2]) * t];
  const ptUV = (u, v) => {
    const p = interp(interp(a, b, u), interp(d, c, u), v);
    let sombra = (sa + (sb - sa) * u) * (1 - v) + (sd + (sc - sd) * u) * v;
    if (vertical) sombra = 0.68 + 0.32 * limitar(p[1] / (30 / 82), 0, 1);
    return { p, s: sombra, u: (ejeU(p) - origU) / periodo, v: (ejeV(p) - origV) / periodo };
  };

  for (let fy = 0; fy < pasos; fy++) {
    for (let fx = 0; fx < pasos; fx++) {
      const u0 = fx / pasos, u1 = (fx + 1) / pasos, v0 = fy / pasos, v1 = (fy + 1) / pasos;
      const q0 = ptUV(u0, v0), q1 = ptUV(u1, v0), q2 = ptUV(u1, v1), q3 = ptUV(u0, v1);
      for (const q of [q0, q1, q2, q0, q2, q3]) {
        lista.push(q.p[0], q.p[1], q.p[2], normal[0], normal[1], normal[2], q.s, q.s, q.s, q.u, q.v);
      }
    }
  }
}

class Escena {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext("webgl", { alpha: false, antialias: false });
    if (!gl) throw Error("Activa la aceleración gráfica o abre el juego en un navegador con WebGL.");

    const programa = this.programa = gl.createProgram();
    for (const [tipo, texto] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, FRAGMENTO]]) {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, texto);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(programa, s);
    }
    gl.linkProgram(programa);
    if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(programa));
    gl.useProgram(programa);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    this.u = {};
    for (const nombre of [
      "uModelo", "uNormal", "ojo", "vista", "lente",
      "foco", "tono", "tinte", "luces", "emision",
      "alfa", "ambColor", "dirColor", "nieblaColor", "fuerzaNiebla", "espejoMundo"
    ]) {
      this.u[nombre] = gl.getUniformLocation(programa, ["foco", "tono"].includes(nombre) ? nombre + "[0]" : nombre);
    }
    this.attrs = ["posicion", "normal", "pigmento", "uv"].map(k => gl.getAttribLocation(programa, k));
    for (const loc of this.attrs) gl.enableVertexAttribArray(loc);

    this.pila = [];
    this.matActual = mat4Identidad();
    this.matTrabajo = mat4Identidad();
    this.matNormal = new Float32Array(9);

    this.texturas = {};
    this.modelos = {};
    this.grupos = {};
    this.relieveVersion = 0;
    this.relievePiezas = [];
    this.decoracion = null;
    this.textura("blanco");

    const pngsReales = [
      "muro-arsenal", "muro-capilla", "muro-azotea",
      "piso-taller", "piso-nave", "piso-azotea", "techo", "patina",
      "estandarte-0", "estandarte-1", "estandarte-2",
      "manometro", "derrame", "arrastre", "escurrido", "muestras"
    ];
    for (const clave of pngsReales) {
      const clamp = ["manometro", "derrame", "arrastre", "escurrido", "estandarte-0", "estandarte-1", "estandarte-2"].includes(clave);
      this.textura(clave, "materiales/" + clave + ".png", clamp, typeof TEXTURAS !== "undefined" ? TEXTURAS[clave] : null);
    }

    this.crearTexturaHalo();
    this.crearTexturaEclipse();
    this.crearTexturaPlaca("placa-sellado", "ACCESO SELLADO", "#E0A978");
    this.crearTexturaPlaca("placa-abierto", "ACCESO ABIERTO", "#77FFD0");
    this.crearTexturaPlaca("placa-alarma",  "CONTENCIÓN",     "#FF566F");
    this.crearTexturaPlaca("placa-anexo",   "ANEXO ESTE",     "#F1DBAD");

    // Desempaquetado de mobiliario desde mallas.js
    for (const [clave, cadena] of Object.entries(MALLAS)) {
      if (clave.startsWith("e")) continue;
      const bytes = Uint8Array.from(atob(cadena), c => c.charCodeAt(0));
      const view = new DataView(bytes.buffer);
      const v = [];
      for (let i = 0; i < bytes.length; i += 12) {
        const px = view.getInt16(i, true) / 32 / 82;
        const py = view.getInt16(i + 2, true) / 32 / 82;
        const pz = view.getInt16(i + 4, true) / 32 / 82;
        const nx = view.getInt8(i + 6) / 126;
        const ny = view.getInt8(i + 7) / 126;
        const nz = view.getInt8(i + 8) / 126;
        v.push(px, py, pz, nx, ny, nz, bytes[i + 9] / 255, bytes[i + 10] / 255, bytes[i + 11] / 255, px * 1.2, py * 1.2);
      }
      this.modelos[clave] = this.buffer(v);
    }

    // Primitivas reutilizables
    const caja = []; cubo(caja, 0, 0, 0, 1, 1, 1, [1, 1, 1], false); this.caja = this.buffer(caja);
    this.planoVertical = this.buffer([
      -0.5,  0.5, 0,  0, 0, -1,  1, 1, 1,  0, 0,
       0.5,  0.5, 0,  0, 0, -1,  1, 1, 1,  1, 0,
       0.5, -0.5, 0,  0, 0, -1,  1, 1, 1,  1, 1,
      -0.5,  0.5, 0,  0, 0, -1,  1, 1, 1,  0, 0,
       0.5, -0.5, 0,  0, 0, -1,  1, 1, 1,  1, 1,
      -0.5, -0.5, 0,  0, 0, -1,  1, 1, 1,  0, 1
    ]);
    this.planoHorizontal = this.buffer([
      -0.5, 0, -0.5,  0, 1, 0,  1, 1, 1,  0, 0,
       0.5, 0, -0.5,  0, 1, 0,  1, 1, 1,  1, 0,
       0.5, 0,  0.5,  0, 1, 0,  1, 1, 1,  1, 1,
      -0.5, 0, -0.5,  0, 1, 0,  1, 1, 1,  0, 0,
       0.5, 0,  0.5,  0, 1, 0,  1, 1, 1,  1, 1,
      -0.5, 0,  0.5,  0, 1, 0,  1, 1, 1,  0, 1
    ]);

    // Primitivas especiales: octaedro de orbes, aro de 24 lados (OndaImpacto / Sello)
    this.octaedro = this.construirOctaedro();
    this.anillo = this.construirAnillo(24, 0.045);
    this.selloMalla = this.construirSello();

    this.estandarteBuf = gl.createBuffer();
    this.estandarteData = new Float32Array(12 * 5 * 6 * 11);
  }

  construirOctaedro() {
    const m = new MallaWeb();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI * 0.5, b = a + Math.PI * 0.5;
      const ax = Math.cos(a) * 82, az = Math.sin(a) * 82;
      const bx = Math.cos(b) * 82, bz = Math.sin(b) * 82;
      const col = i % 2 === 0 ? [1, 0.94, 0.84] : [1, 1, 1];
      m.triP(0, -82, 0, ax, 0, az, bx, 0, bz, col);
      m.triP(0,  82, 0, bx, 0, bz, ax, 0, az, col);
    }
    return this.buffer(m.v);
  }

  construirAnillo(lados, grosor) {
    const m = new MallaWeb();
    const pts = [], rads = [];
    for (let i = 0; i <= lados; i++) {
      const a = (Math.PI * 2 * i) / lados;
      pts.push([Math.cos(a) * 82, 0, Math.sin(a) * 82]);
      rads.push(grosor * 82);
    }
    m.barrer(pts, rads, [1, 1, 1], 4);
    return this.buffer(m.v);
  }

  construirSello() {
    const m = new MallaWeb();
    for (let aro = 0; aro < 2; aro++) {
      const r = 29 - aro * 5;
      const pts = [], rads = [];
      for (let i = 0; i <= 28; i++) {
        const a = (Math.PI * 2 * i) / 28;
        pts.push([Math.cos(a) * r, -0.85, Math.sin(a) * r]);
        rads.push(0.95);
      }
      m.barrer(pts, rads, [1, 1, 1], 4);
    }
    const est = [], rEst = [];
    for (let i = 0; i <= 5; i++) {
      const a = Math.PI * 0.5 + (Math.PI * 2 * i * 2) / 5;
      est.push([Math.cos(a) * 21, -0.9, Math.sin(a) * 21]);
      rEst.push(0.85);
    }
    m.barrer(est, rEst, [1, 1, 1], 4);
    return this.buffer(m.v);
  }

  sincronizarRelieves() {
    if (this.relieveVersion === modelosRelieve.version) return;
    const g = this.gl;
    for (const fig of this.relievePiezas) {
      for (const p of fig) g.deleteBuffer(p.b);
    }
    this.relievePiezas = [];
    for (let t = 0; t < 6; t++) {
      const rel = modelosRelieve.obtener(t);
      this.subirCanvasTextura("relieve-" + t, rel.atlasCanvas, false);
      this.relievePiezas.push(rel.verticesPieza.map(v => this.buffer(v)));
    }
    this.relieveVersion = modelosRelieve.version;
  }

  // Operaciones de pila en unidades exactas de Processing
  pushMatrix() { this.pila.push(mat4Copiar(this.matActual)); }
  popMatrix() { if (this.pila.length) this.matActual = this.pila.pop(); else mat4Identidad(this.matActual); }
  resetMatrix() { this.pila.length = 0; mat4Identidad(this.matActual); }
  pTrasladar(tx, ty, tz) { mat4Trasladar(this.matActual, tx / 82, -ty / 82, -tz / 82); }
  pEscalar(sx, sy = sx, sz = sx) { mat4Escalar(this.matActual, sx, sy, sz); }
  pRotarX(a) { mat4RotarX(this.matActual, a); }
  pRotarY(a) { mat4RotarY(this.matActual, -a); }
  pRotarZ(a) { mat4RotarZ(this.matActual, -a); }
  pSesgarX(k) { mat4SesgarXY(this.matActual, -k); }

  textura(nombre, url, clamp = false, respaldoUrl = null) {
    const g = this.gl, t = this.texturas[nombre] = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, t);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST);
    const cargarImagen = src => {
      const im = new Image();
      im.onload = () => {
        g.bindTexture(g.TEXTURE_2D, t);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im);
        const esPot2 = n => (n & (n - 1)) === 0;
        const wrap = (!clamp && esPot2(im.width) && esPot2(im.height)) ? g.REPEAT : g.CLAMP_TO_EDGE;
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, wrap);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, wrap);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST);
      };
      if (respaldoUrl && src !== respaldoUrl) im.onerror = () => cargarImagen(respaldoUrl);
      im.src = src;
    };
    if (url) cargarImagen(url);
  }

  subirCanvasTextura(nombre, canvas, lineal = true) {
    const g = this.gl;
    const t = this.texturas[nombre] || (this.texturas[nombre] = g.createTexture());
    g.bindTexture(g.TEXTURE_2D, t);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, canvas);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, lineal ? g.LINEAR : g.NEAREST);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, lineal ? g.LINEAR : g.NEAREST);
  }

  crearTexturaHalo() {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const x = c.getContext("2d"), img = x.createImageData(64, 64);
    for (let y = 0; y < 64; y++) {
      for (let i = 0; i < 64; i++) {
        const r = Math.hypot(i + 0.5 - 32, y + 0.5 - 32) / 32;
        const a = Math.round(255 * Math.pow(Math.max(0, 1 - r * r), 3));
        const idx = (y * 64 + i) * 4;
        img.data[idx] = img.data[idx + 1] = img.data[idx + 2] = 255;
        img.data[idx + 3] = a;
      }
    }
    x.putImageData(img, 0, 0);
    this.subirCanvasTextura("halo", c, true);
  }

  crearTexturaEclipse() {
    const c = document.createElement("canvas"); c.width = c.height = 192;
    const x = c.getContext("2d"), img = x.createImageData(192, 192);
    for (let y = 0; y < 192; y++) {
      for (let i = 0; i < 192; i++) {
        const r = Math.hypot(i + 0.5 - 96, y + 0.5 - 96);
        const oculto = Math.hypot(i + 0.5 - 105, y + 0.5 - 91);
        const corona = 0.58 * Math.exp(-Math.abs(r - 54) / 9);
        const crec = limitar(54 - r, 0, 1) * limitar(oculto - 53, 0, 1);
        const a = r > 88 ? 0 : Math.round(255 * Math.max(corona, crec * 0.88));
        const idx = (y * 192 + i) * 4;
        img.data[idx] = 172; img.data[idx + 1] = 98; img.data[idx + 2] = 82; img.data[idx + 3] = a;
      }
    }
    x.putImageData(img, 0, 0);
    this.subirCanvasTextura("eclipse", c, true);
  }

  crearTexturaPlaca(nombre, texto, colorHex) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 96;
    const x = c.getContext("2d");
    x.clearRect(0, 0, 512, 96);
    x.font = "900 46px Sans-Serif";
    x.textAlign = "center"; x.textBaseline = "middle";
    x.fillStyle = "rgba(0,0,0,0.68)"; x.fillText(texto, 258, 52);
    x.fillStyle = colorHex; x.fillText(texto, 256, 48);
    this.subirCanvasTextura(nombre, c, true);
  }

  buffer(v) {
    const g = this.gl, b = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, b);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.STATIC_DRAW);
    return { b, n: v.length / 11 };
  }

  cargar(j) {
    for (const m of Object.values(this.grupos)) this.gl.deleteBuffer(m.b);
    this.grupos = {};
    const cfg = CONFIG_SECTORES[j.indice];
    const plano = j.nivel.mapa.plano;
    const filas = plano.length, cols = plano[0].length;
    const listas = {};
    const lista = tex => (listas[tex] ??= []);

    const baldosaBase = (c, f) => (f < 0 || f >= filas || c < 0 || c >= cols) ? "#" : plano[f][c];
    const esMuro = (c, f) => baldosaBase(c, f) === "#";
    const contactoSuelo = (wx, wz) => {
      let muros = 0;
      for (const dx of [-0.02, 0.02]) {
        for (const dz of [-0.02, 0.02]) {
          const t = baldosaBase(Math.round(wx + dx), Math.round(wz + dz));
          if (t === "#" || t === "x") muros++;
        }
      }
      return 1 - 0.12 * muros;
    };

    const hMuro = cfg.alturaPared / 82;
    const hTecho = f => cfg.exterior ? 0 : ((f >= 9 && f <= 18) ? cfg.techoArena : cfg.techoNormal) / 82;
    const usarTex = AJUSTES.TEXTURAS_ACTIVAS !== false;
    const texP = usarTex ? cfg.texPared : "blanco";
    const texS = usarTex ? cfg.texPiso : "blanco";
    const texT = usarTex ? cfg.texTecho : "blanco";

    for (let f = 0; f < filas; f++) {
      for (let c = 0; c < cols; c++) {
        const tile = baldosaBase(c, f);
        const x0 = c - 0.5, x1 = c + 0.5, z0 = f - 0.5, z1 = f + 0.5;
        if (tile === "#") {
          if (!esMuro(c, f - 1)) agregarCaraArquitectura(lista(texP), [x0, hMuro, z0], [x1, hMuro, z0], [x1, 0, z0], [x0, 0, z0], [0, 0, -1], true, 1, 1, 1, 1);
          if (!esMuro(c, f + 1)) agregarCaraArquitectura(lista(texP), [x1, hMuro, z1], [x0, hMuro, z1], [x0, 0, z1], [x1, 0, z1], [0, 0,  1], true, 1, 1, 1, 1);
          if (!esMuro(c - 1, f)) agregarCaraArquitectura(lista(texP), [x0, hMuro, z1], [x0, hMuro, z0], [x0, 0, z0], [x0, 0, z1], [-1, 0, 0], true, 1, 1, 1, 1);
          if (!esMuro(c + 1, f)) agregarCaraArquitectura(lista(texP), [x1, hMuro, z0], [x1, hMuro, z1], [x1, 0, z1], [x1, 0, z0], [ 1, 0, 0], true, 1, 1, 1, 1);
          agregarCaraArquitectura(lista(texP), [x0, hMuro, z0], [x1, hMuro, z0], [x1, hMuro, z1], [x0, hMuro, z1], [0, 1, 0], false, 0.9, 0.9, 0.9, 0.9);
          continue;
        }

        agregarCaraArquitectura(lista(texS), [x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [0, 1, 0], false,
          contactoSuelo(x0, z0), contactoSuelo(x1, z0), contactoSuelo(x1, z1), contactoSuelo(x0, z1));

        const ht = hTecho(f);
        if (ht > 0) {
          agregarCaraArquitectura(lista(texT), [x0, ht, z1], [x1, ht, z1], [x1, ht, z0], [x0, ht, z0], [0, -1, 0], false, 0.86, 0.86, 0.86, 0.86);
          const siguiente = hTecho(f + 1);
          if (siguiente !== ht) {
            agregarCaraArquitectura(lista(texT), [x0, ht, z1], [x1, ht, z1], [x1, siguiente, z1], [x0, siguiente, z1], [0, 0, ht > siguiente ? -1 : 1], true, 0.85, 0.85, 0.85, 0.85);
          }
        }
      }
    }

    for (const [k, v] of Object.entries(listas)) this.grupos[k] = this.buffer(v);
    this.decoracion = construirDecoracionSectorWeb(this, j);
  }

  dibujarMallaActual(m, tinte = [1, 1, 1], emision = 0, tex = "blanco", alfa = 1) {
    if (!m || !m.n) return;
    const g = this.gl, u = this.u;
    g.bindBuffer(g.ARRAY_BUFFER, m.b);
    this.attrs.forEach((loc, i) => g.vertexAttribPointer(loc, i === 3 ? 2 : 3, g.FLOAT, false, 44, i * 12));
    g.bindTexture(g.TEXTURE_2D, this.texturas[tex] || this.texturas.blanco);
    g.uniformMatrix4fv(u.uModelo, false, this.matActual);
    extraerMat3Normal(this.matActual, this.matNormal);
    g.uniformMatrix3fv(u.uNormal, false, this.matNormal);
    g.uniform3fv(u.tinte, tinte);
    g.uniform1f(u.emision, emision);
    g.uniform1f(u.alfa, alfa);
    g.drawArrays(g.TRIANGLES, 0, m.n);
  }

  // Equivalente exacto a luzCaja(x, y, z, w, h, d, tono) en coordenadas Processing
  luzCaja(px, py, pz, pw, ph, pd, hexOTono, emisionExtra = -1) {
    const col = rgb(hexOTono);
    const maxD = Math.max(pw, ph, pd), minD = Math.min(pw, ph, pd);
    const metal = col[0] < 0.61 && col[1] < 0.58 && col[2] < 0.59 && maxD >= 27 && minD > 1.8;
    const brillo = emisionExtra >= 0 ? emisionExtra : ((Math.max(col[0], col[1], col[2]) > 0.71) ? 0.42 : 0.10);
    const tinte = metal ? [Math.min(1, col[0] + 0.12), Math.min(1, col[1] + 0.12), Math.min(1, col[2] + 0.12)] : col;
    this.pushMatrix();
    this.pTrasladar(px, py, pz);
    this.pEscalar(pw / 82, ph / 82, pd / 82);
    this.dibujarMallaActual(this.caja, tinte, metal ? 0.02 : brillo, metal ? "patina" : "blanco", 1);
    this.popMatrix();
  }

  // Trazo cilíndrico fino entre dos puntos Processing (para disparos, lluvia, gotas y arcos eléctricos)
  linea3D(x1, y1, z1, x2, y2, z2, grosorP, hexOTono, emision = 1.1, alfa = 1) {
    const dx = (x2 - x1) / 82, dy = -(y2 - y1) / 82, dz = -(z2 - z1) / 82;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.0005) return;
    const mx = (x1 + x2) * 0.5 / 82, my = -(y1 + y2) * 0.5 / 82, mz = -(z1 + z2) * 0.5 / 82;
    const yaw = Math.atan2(dx, dz);
    const pitch = -Math.asin(limitar(dy / len, -1, 1));
    const g = grosorP / 82;
    this.pushMatrix();
    mat4Identidad(this.matActual);
    mat4Trasladar(this.matActual, mx, my, mz);
    mat4RotarY(this.matActual, yaw);
    mat4RotarX(this.matActual, pitch);
    mat4Escalar(this.matActual, g, g, len);
    this.dibujarMallaActual(this.caja, rgb(hexOTono), emision, "blanco", alfa);
    this.popMatrix();
  }

  dibujar(m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, giro = 0, tinte = [1, 1, 1], emision = 0, tex = "blanco", balanceo = 0, sesgo = 0, giroZ = 0, alfa = 1) {
    if (!m || !m.n) return;
    mat4Identidad(this.matTrabajo);
    mat4Trasladar(this.matTrabajo, x, y, z);
    if (giro) mat4RotarY(this.matTrabajo, -giro);
    if (balanceo) mat4RotarX(this.matTrabajo, -balanceo);
    if (giroZ) mat4RotarZ(this.matTrabajo, -giroZ);
    if (sesgo) mat4SesgarXY(this.matTrabajo, sesgo);
    mat4Escalar(this.matTrabajo, sx, sy, sz);

    const prev = this.matActual;
    this.matActual = this.matTrabajo;
    this.dibujarMallaActual(m, tinte, emision, tex, alfa);
    this.matActual = prev;
  }

  dibujarEstandarteOndulado(x, y, z, espejo, sesgo, reloj, fila, exterior, tex) {
    const g = this.gl, data = this.estandarteData;
    let ptr = 0;
    const velOnda = exterior ? 2.0 : 0.6, ampOnda = (exterior ? 6.0 : 2.4) / 82;
    const ancho = 50 / 82, alto = 72 / 82;
    const vtx = (u0, v0) => {
      const fase = u0 * Math.PI * 4 + v0 * 2 + reloj * velOnda + fila;
      const onda = Math.sin(fase) * v0 * ampOnda;
      return [(u0 - 0.5) * ancho, -v0 * alto, -onda - 0.6 / 82, -0.28 * v0 * Math.cos(fase), 0, -1, 1, 1, 1, u0, v0];
    };
    for (let j = 0; j < 5; j++) {
      for (let i = 0; i < 12; i++) {
        const u0 = i / 12, u1 = (i + 1) / 12, v0 = j / 5, v1 = (j + 1) / 5;
        const p0 = vtx(u0, v0), p1 = vtx(u1, v0), p2 = vtx(u1, v1), p3 = vtx(u0, v1);
        for (const p of [p0, p1, p2, p0, p2, p3]) {
          for (let k = 0; k < 11; k++) data[ptr++] = p[k];
        }
      }
    }
    g.bindBuffer(g.ARRAY_BUFFER, this.estandarteBuf);
    g.bufferData(g.ARRAY_BUFFER, data, g.DYNAMIC_DRAW);
    this.dibujar({ b: this.estandarteBuf, n: 12 * 5 * 6 }, x, y, z, espejo ? -1 : 1, 1, 1, 0, [1, 1, 1], 0.08, tex, 0, sesgo);
  }

  // Cámara exacta de Movilidad.camara() en Motor_Actores.pde líneas 229-260
  calcularCamara(j) {
    const mov = j.jugador.movimiento;
    const modo = j.fija ? 0 : limitar(AJUSTES.MODO_CAMARA || 0, 0, 2);
    const horizontal = Math.cos(mov.inclinacion);
    const altura = mov.ojo();

    if (modo === 0) {
      return { x: mov.x / 82, y: -altura / 82, z: -mov.z / 82, yaw: mov.giro, pitch: -mov.inclinacion };
    }
    if (modo === 1) {
      const distMax = Math.max(35, AJUSTES.DISTANCIA_TERCERA_PERSONA || 88);
      const dirX = -Math.sin(mov.giro) * horizontal, dirZ = Math.cos(mov.giro) * horizontal;
      let distReal = distMax;
      for (let d = 18; d <= distMax; d += 10) {
        if (!j.nivel.mapa.libre(mov.x + dirX * d, mov.z + dirZ * d, 9)) {
          distReal = Math.max(16, d - 10);
          break;
        }
      }
      const camX = mov.x + dirX * distReal;
      const camY = altura - 22 - Math.sin(mov.inclinacion) * distReal * 0.55;
      const camZ = mov.z + dirZ * distReal;
      const tgtX = mov.x + Math.sin(mov.giro) * 28;
      const tgtY = altura + 6 + Math.sin(mov.inclinacion) * 24;
      const tgtZ = mov.z - Math.cos(mov.giro) * 28;
      const dx = tgtX - camX, dy = -(tgtY - camY), dz = -(tgtZ - camZ);
      return {
        x: camX / 82, y: -camY / 82, z: -camZ / 82,
        yaw: Math.atan2(dx, dz),
        pitch: Math.atan2(dy, Math.hypot(dx, dz))
      };
    }
    const angOrb = mov.giro + Math.sin(j.reloj * 0.35) * 0.22;
    const radioOrb = 135;
    const camX = mov.x - Math.sin(angOrb) * radioOrb;
    const camY = altura - 155;
    const camZ = mov.z + Math.cos(angOrb) * radioOrb;
    const dx = mov.x - camX, dy = -((altura + 14) - camY), dz = -(mov.z - camZ);
    return {
      x: camX / 82, y: -camY / 82, z: -camZ / 82,
      yaw: Math.atan2(dx, dz),
      pitch: Math.atan2(dy, Math.hypot(dx, dz))
    };
  }

  // Dibuja Arsenal completo de Zona 1 (conductos, brazos robóticos del taller, atajo 's', rejillas 'g' y coberturas 'd')
  dibujarArsenalZona1(j) {
    const ars = j.nivel.arsenal;
    if (!ars) return;
    const mapa = j.nivel.mapa;

    // Conductos de ventilación (5, 3)
    const cx = mapa.centroX(5), cz = mapa.centroZ(3);
    this.luzCaja(cx - 42, -52, cz, 5, 58, 62, "#49464D");
    for (let i = -3; i <= 3; i++) this.luzCaja(cx - 38, -54 + i * 7, cz, 4, 2, 49, "#857375");
    for (let i = 1; i < 6; i++) {
      const pz = mapa.centroZ(i);
      this.luzCaja(cx - 27, -94, pz, 13, 13, CELDA, "#58474B");
      this.luzCaja(cx - 27, -94, pz, 17, 17, 9, "#8A5D51");
    }

    // Taller robótico articulado (4, 5) + chispas + atajo de emergencia 's' (9, 4)
    const tx = mapa.centroX(4), tz = mapa.centroZ(5);
    this.luzCaja(tx, -53, tz, 45, 12, 52, "#55525A");
    for (const lado of [-1, 1]) {
      this.pushMatrix();
      this.pTrasladar(tx + lado * 16, -93, tz);
      this.pRotarZ(lado * (0.66 + Math.sin(j.reloj * 2.4 + lado) * 0.39));
      this.luzCaja(0, 6, 0, 13, 22, 14, "#655462");
      this.pTrasladar(0, 18, 0);
      this.pRotarZ(-lado * 0.68);
      this.luzCaja(0, 8, 0, 9, 23, 10, "#AA725B");
      this.luzCaja(0, 19, 0, 14, 6, 6, "#B5414A", 0.55);
      this.popMatrix();
    }
    const t = (j.reloj * 2.7) % 1;
    if (t < 0.52 || ars.destello > 0) {
      for (let i = 0; i < 7; i++) {
        const a = (i * Math.PI * 2) / 7;
        this.luzCaja(tx + Math.cos(a) * t * 42, -66 + t * 30, tz + Math.sin(a) * t * 34, 2.2, 2.2, 2.2, "#FFC77E", 1.2);
      }
    }
    const sx = mapa.centroX(9), pasoZ = mapa.centroZ(4);
    if (!ars.emergencia) this.luzCaja(sx, -55, pasoZ, 80, 109, 80, "#4B4C55");
    this.luzCaja(sx, -100, pasoZ - 43, 60, 8, 8, ars.emergencia ? "#79CA9F" : "#9B3038", 0.85);
    if (ars.emergencia) {
      for (let i = 0; i < 4; i++) this.luzCaja(sx - 75 + i * 18, -0.7, mapa.centroZ(6), 8, 1, 16, "#AC6551", 0.45);
      for (const f of [3, 5, 9, 11, 13]) {
        if (ars.arranque > f * 0.12) {
          this.luzCaja(mapa.centroX(7), -107, mapa.centroZ(f), 37, 2.2, 3.5, "#A39977", 0.9);
        }
      }
    }

    // Pasarelas y rejillas de asedio 'g' (caen en Oleada 2)
    const pz = mapa.centroZ(11);
    for (let i = -1; i <= 1; i++) {
      const px = mapa.centroX(7 + i * 2);
      const reja = i < 0 ? 0 : 1;
      const descenso = i === 0 ? 0 : ars.posicionCaida(reja);
      const abierta = i === 0 || ars.rejillas[reja];
      const tono = abierta ? "#BF5B54" : "#5D6270";
      this.luzCaja(px, -103, pz + 45, 66, 9, 11, tono);
      this.luzCaja(px, -1.2, pz + 44, 69, 1, 10, tono);
      for (const lado of [-1, 1]) this.luzCaja(px + lado * 38, -51, pz + 44, 6, 98, 8, tono);
      if (!abierta) {
        if (ars.caidaRejilla[reja] > 0) {
          const yReja = -54 + descenso * 112;
          this.luzCaja(px, yReja, pz + 12, 79, 105, 8, EFECTOS_3D.colorRejilla);
          if (ars.destello > 0) this.luzCaja(px, yReja, pz + 8, 81, 107, 3, EFECTOS_3D.colorDestelloRejilla, 1.1);
        } else {
          for (let v = -3; v <= 3; v++) this.luzCaja(px + v * 10, -54, pz + 12, 5, 105, 8, EFECTOS_3D.colorRejilla);
          for (let v = 1; v <= 3; v++) this.luzCaja(px, -v * 27, pz + 9, 79, 5, 9, "#554C58");
        }
      } else if (i !== 0) {
        for (let v = 0; v < 4; v++) this.luzCaja(px - 24 + v * 14, -3, pz + 18, 8, 6, 13, "#666370");
      }
    }

    // Coberturas rompibles 'd' (destruidas por la embestida de El Capataz)
    for (let i = 0; i < 2; i++) {
      const bx = mapa.centroX(i === 0 ? 6 : 8), bz = mapa.centroZ(13);
      if (!ars.coberturas[i]) {
        this.luzCaja(bx, -24.5, bz, 81, 49, 81, "#635052");
        for (let k = -2; k <= 2; k++) this.luzCaja(bx + k * 14, -44, bz + 41, 5, 8, 2, "#D88C67", 0.9);
      } else {
        for (let k = 0; k < 6; k++) this.luzCaja(bx + k * 11 - 27, -2, bz + ((k * 17) % 31) - 15, 12, 4, 13, "#695259");
        if (dist2D(j.jugador.movimiento.x, j.jugador.movimiento.z, bx, bz) < 555) {
          for (let k = 0; k < 5; k++) {
            const alt = (j.reloj * 14 + k * 11) % 50;
            this.luzCaja(bx + Math.sin(j.reloj + k) * 11, -alt, bz + k * 2, 5, 4, 5, "#655760");
          }
        }
      }
    }
  }

  // Avatar 3D articulado idéntico a Jugador.dibujarAvatar3D() (Motor_Actores.pde líneas 45-101)
  dibujarAvatarJugador(j) {
    const jug = j.jugador, mov = jug.movimiento;
    const bob = Math.abs(Math.sin(mov.paso * 0.5)) * 2.2;
    const agachado = Math.sin(Math.PI * limitar(mov.desliz / AJUSTES.TIEMPO_DESLIZ, 0, 1)) * 18;
    const marcha = Math.sin(mov.paso * 0.5) * (Math.abs(mov.vx) + Math.abs(mov.vz) > 4 ? 0.52 : 0);
    const colAbrigo = jug.ventanaParry > 0 ? "#3A6B88" : "#2B2D35";
    const colArmadura = "#4B5059";
    const colVisor = jug.contraHasta > j.reloj ? "#75E3B2" : "#E04848";

    this.pushMatrix();
    this.pTrasladar(mov.x, -mov.elevacion + agachado, mov.z);
    this.pRotarY(-mov.giro + Math.PI);

    for (const lado of [-1, 1]) {
      this.pushMatrix();
      this.pTrasladar(lado * 5.5, -24, 0);
      this.pRotarX(lado * marcha);
      this.luzCaja(0, 11, 0, 6.5, 22, 7.5, "#1D2026");
      this.popMatrix();
    }
    this.luzCaja(0, -37 + bob * 0.4, 0, 18, 24, 11, colAbrigo);
    this.luzCaja(0, -40 + bob * 0.4, 0, 22, 9, 13, colArmadura);

    this.pushMatrix();
    this.pTrasladar(0, -54 + bob * 0.5, 0);
    this.pRotarX(-mov.inclinacion * 0.65);
    this.luzCaja(0, 0, 0, 12, 11, 12, "#363A42");
    this.luzCaja(0, -4.5, 0, 14.5, 4, 14.5, "#252830");
    this.luzCaja(0, 0, 6.2, 8.5, 2.6, 1.5, colVisor, 1.1);
    this.popMatrix();

    this.pushMatrix();
    this.pTrasladar(10.5, -41 + bob * 0.4, 3);
    this.pRotarX(-mov.inclinacion * 0.75 + (jug.martillo > 0 ? -0.9 : 0));
    this.luzCaja(0, 0, 6, 5, 5.5, 14, colArmadura);
    const acentoArma = AJUSTES.TINTE_ARMA_MANO || ARMAS_CFG[jug.seleccion][11];
    this.luzCaja(0, -1, 16, 4.2, 5.2, 18, "#20232B");
    this.luzCaja(0, -2.8, 17, 2.4, 1.6, 14, acentoArma, 1.0);
    this.popMatrix();

    if (jug.ventanaParry > 0) {
      this.pushMatrix();
      this.pTrasladar(0, -36, 0);
      this.pEscalar(21 / 82, 1, 21 / 82);
      this.dibujarMallaActual(this.anillo, rgb("#6AE8FF"), 1.2, "blanco", 0.8);
      this.popMatrix();
    }
    this.popMatrix();
  }

  // Orbe octaédrico con 2 anillos inclinados idéntico a dibujarOrbe()
  dibujarOrbe3D(radioP, devuelto, fase) {
    const colEnerg = rgb(devuelto ? EFECTOS_3D.colorOrbeDevueltoEnerg : EFECTOS_3D.colorOrbeEnergia);
    this.pushMatrix();
    this.pRotarY(fase * 0.69);
    this.pRotarZ(fase * 0.41);
    this.pushMatrix();
    this.pEscalar(radioP / 82);
    this.dibujarMallaActual(this.octaedro, colEnerg, 1.35, "blanco", 1);
    this.popMatrix();
    for (let anillo = 0; anillo < 2; anillo++) {
      this.pRotarX(1.14);
      const r = (radioP * (1.42 + anillo * 0.28 + Math.sin(fase) * 0.11)) / 82;
      this.pushMatrix();
      this.pEscalar(r, 1, r);
      this.dibujarMallaActual(this.anillo, colEnerg, 1.2, "blanco", 0.85);
      this.popMatrix();
    }
    this.popMatrix();
  }

  // Renderizado completo de cada enemigo y jefe con RelieveEnemigo + PoseEnemigo + Avisos + Núcleo
  dibujarEnemigo3D(e, j) {
    e.cuerpo.posar(e, j.reloj);
    const cuerpo = e.cuerpo, pose = cuerpo.pose;
    const anim = AJUSTES.ANIMAR_ENEMIGOS && e.cfg.animacionActiva && e.vida > 0;
    const estilo = AJUSTES.ESTILO_ANIMACION_ENEMIGOS || 0;
    const velAnim = Math.max(0.2, AJUSTES.VELOCIDAD_ANIMACION_ENEMIGOS || 1);
    let extraY = 0, giroExtra = 0;

    if (anim) {
      if (estilo === 2) extraY = 11 + 7 * Math.sin(j.reloj * 3.4 * velAnim + e.x * 0.05);
      else if (estilo === 3) giroExtra = j.reloj * 6.2 * velAnim;
      else if (estilo === 4) extraY = Math.abs(Math.sin(j.reloj * 5.8 * velAnim + e.x * 0.03)) * 20;
    }

    // Línea de 7 marcas en el suelo cuando El Capataz prepara embestida (Jefe.dibujar líneas 867-875)
    if (e.esJefe && e.etapa === 0 && e.preparando && e.vida > 0) {
      const largo = Math.max(1, Math.hypot(e.direccionX, e.direccionZ));
      const nx = e.direccionX / largo, nz = e.direccionZ / largo;
      for (let i = 1; i <= 7; i++) {
        const px = e.x + nx * i * 21, pz = e.z + nz * i * 21;
        if (!j.nivel.mapa.libre(px, pz, 0)) break;
        this.luzCaja(px, -1, pz, 8, 1.6, 8, e.colorAvisoCustom, 1.15);
      }
    }

    this.pushMatrix();
    this.pTrasladar(e.x, -e.alzada - extraY, e.z);
    this.pRotarY(e.orientacion + giroExtra);

    this.pushMatrix();
    if (e.vida <= 0) {
      this.pTrasladar(0, -e.radio * 0.4, 0);
      const t = limitar(e.caida / Math.max(0.05, e.cfg.duracionCaida), 0, 1);
      const peso = t * t * (3 - 2 * t);
      this.pRotarX(-Math.PI * 0.5 * peso - 0.09 * Math.sin(Math.PI * t));
      this.pRotarZ(e.lado * 0.11 * peso);
    } else {
      this.pRotarX(cuerpo.inclinacion);
      this.pRotarZ(cuerpo.balanceo);
    }

    const formaGeom = (e.tipo < 3 || AJUSTES.APLICAR_FORMA_A_JEFES) ? limitar(AJUSTES.FORMA_GEOMETRICA_ENEMIGOS || 0, 0, 3) : 0;
    const tinteBase = e.golpe > 0 ? [1.65, 0.72, 0.68] : (e.colorCuerpo ? rgb(e.colorCuerpo) : [1, 1, 1]);

    if (formaGeom > 0) {
      const h = e.altoVisible(), r = e.radio;
      const hexBase = e.golpe > 0 ? "#FFB8B0" : (e.colorCuerpo || (e.tipo === 1 ? "#D97742" : e.tipo === 2 ? "#5899D6" : "#8C4A52"));
      const colOsc = rgb(hexBase).map(v => v * 0.58);
      if (formaGeom === 1) {
        for (const lado of [-1, 1]) {
          const idxP = lado < 0 ? PIERNA_I : PIERNA_D, idxB = lado < 0 ? BRAZO_I : BRAZO_D;
          this.pushMatrix(); this.pTrasladar(lado * r * 0.42, -h * 0.36, 0); this.pRotarX(pose.avance[idxP]);
          this.luzCaja(0, h * 0.18, 0, r * 0.46, h * 0.36, r * 0.48, colOsc); this.popMatrix();
          this.pushMatrix(); this.pTrasladar(lado * r * 0.92, -h * 0.72, 0); this.pRotarZ(pose.lateral[idxB]); this.pRotarX(pose.avance[idxB]);
          this.luzCaja(0, h * 0.16, 0, r * 0.38, h * 0.36, r * 0.40, colOsc); this.popMatrix();
        }
        this.luzCaja(0, -h * 0.58, 0, r * 1.25, h * 0.42, r * 0.78, hexBase);
        this.luzCaja(0, -h * 0.58, r * 0.41, r * 0.48, h * 0.16, 2.5, e.colorNucleo, 1.1);
        this.luzCaja(0, -h * 0.88, 0, r * 0.78, h * 0.22, r * 0.74, hexBase);
        this.luzCaja(0, -h * 0.89, r * 0.39, r * 0.58, h * 0.07, 2.0, e.colorNucleo, 1.1);
      } else if (formaGeom === 2) {
        this.pushMatrix();
        this.pTrasladar(0, -h * 0.56, 0);
        this.dibujarOrbe3D(r * 0.95, false, j.reloj * 3 + e.tipo);
        this.popMatrix();
      } else {
        this.pushMatrix();
        this.pTrasladar(0, -h * 0.55, 0);
        this.pRotarY(j.reloj * 2.2 + e.x * 0.02);
        this.pEscalar((r * 0.88) / 82, (h * 0.48) / 82, (r * 0.88) / 82);
        this.dibujarMallaActual(this.octaedro, rgb(hexBase), 0.25, "blanco", 1);
        this.popMatrix();
      }
    } else {
      const figId = limitar(e.figuraId, 0, 5);
      const rel = modelosRelieve.obtener(figId);
      const piezasBuf = this.relievePiezas[figId];
      this.pEscalar(cuerpo.escala, cuerpo.escala, cuerpo.escala);
      if (piezasBuf) {
        for (let parte = 0; parte < PARTES_ENEMIGO; parte++) {
          this.pushMatrix();
          if (parte !== TORSO) {
            const piv = rel.pivotes[parte];
            this.pTrasladar(piv.x, piv.y, 0);
            this.pRotarZ(pose.lateral[parte]);
            this.pRotarX(pose.avance[parte]);
            this.pTrasladar(-piv.x, -piv.y, 0);
          }
          this.dibujarMallaActual(piezasBuf[parte], tinteBase, e.golpe > 0 ? 0.35 : 0.06, "relieve-" + figId, 1);
          this.popMatrix();
        }
      }
      // Núcleo expuesto en Vigía y Jefes (dibujarNucleo)
      if (e.vida > 0 && e.aperturaVisual() > 0.45 && figId >= 2) {
        const yN = rel.centroNucleo(), zN = rel.zFrenteNucleo(), exp = e.aperturaVisual();
        this.luzCaja(0, yN, zN, 6.6 + exp * 2, 4.4, 1.2, e.colorNucleo, 1.25);
        this.luzCaja(0, yN, zN + 0.8, 3.1, 3.0, 0.5, e.cfg.colorCentroNucleo, 1.45);
      }
    }
    this.popMatrix();

    // Avisos de ataque sobre la cabeza y carga de orbe del Vigía
    if (e.vida > 0) {
      const altVis = e.altoVisible();
      if (AJUSTES.MOSTRAR_BARRAS_ATAQUE) {
        this.pushMatrix();
        this.pTrasladar(0, 0, e.radio * 0.58);
        if (e.esJefe) {
          if (e.etapa === 0 && e.vulnerable > 0) {
            this.luzCaja(0, -altVis * 0.84, 0, 8, 3, 1.2, "#F2693D", 1.1);
            this.luzCaja(0, -altVis * 0.84, 0.4, 4, 2, 1.2, "#FFE5AF", 1.3);
          } else if (e.preparando) {
            const p = e.preparandoFraccion();
            this.luzCaja(0, -altVis * 0.72, 0, 6 + p * 8, 2 + p * 4, 1.2, e.colorAvisoCustom, 1.2);
          }
        } else if (e.ataque > 0 && e.modoAtaque() !== ATAQUE_ORBE) {
          const pulso = e.cargaVisual();
          this.luzCaja(0, -altVis - 6, 0, 22, 4, 1, e.cfg.colorBarraFondo, 0.4);
          const wB = Math.max(1, 20 * pulso);
          this.luzCaja(-10 + wB * 0.5, -altVis - 6, 0.4, wB, 2, 1, pulso > 0.8 ? e.cfg.colorBarraLista : e.cfg.colorBarraAviso, 1.25);
        }
        this.popMatrix();
      }
      if (!e.esJefe && e.modoAtaque() === ATAQUE_ORBE && e.ataque > 0) {
        this.pushMatrix();
        this.pTrasladar(0, -altVis * 0.65, e.radio + 4);
        this.dibujarOrbe3D(4 + e.cargaVisual() * 8, false, j.reloj * 14);
        this.popMatrix();
      }
    }
    this.popMatrix();
  }

  cuadro(j) {
    this.sincronizarRelieves();
    this.resetMatrix();

    const g = this.gl, u = this.u, canvas = g.canvas, dec = this.decoracion, cfg = dec.cfg;
    const w = Math.round(Math.min(innerWidth * devicePixelRatio, 1280));
    const h = Math.max(1, Math.round((w * innerHeight) / Math.max(1, innerWidth)));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    j.anchoVista = innerWidth;
    j.altoVista = innerHeight;
    const aspecto = w / h;
    g.viewport(0, 0, w, h);

    const cielo = rgb(cfg.cielo);
    g.clearColor(cielo[0], cielo[1], cielo[2], 1);
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);

    const fy = 1 / Math.tan(j.jugador.movimiento.campoVisual() * 0.5);
    const cam = this.calcularCamara(j);
    const brilloExtra = (AJUSTES.BRILLO_ESCENA ?? 12) / 255;
    const luzMult = (0.47 + balance.luz.valor * 0.008);

    g.uniform3f(u.ojo, cam.x, cam.y, cam.z);
    g.uniform2f(u.vista, cam.yaw, cam.pitch);
    g.uniform2f(u.lente, fy / aspecto, fy);
    g.uniform1f(u.espejoMundo, AJUSTES.ESPEJO_HORIZONTAL_MUNDO ? -1.0 : 1.0);
    g.uniform3f(u.ambColor, 29 / 255 + brilloExtra, 27 / 255 + brilloExtra, 37 / 255 + brilloExtra);
    const colDir = rgb(cfg.luzFria);
    g.uniform3f(u.dirColor, colDir[0], colDir[1], colDir[2]);
    const colNiebla = rgb(cfg.neblina);
    g.uniform3f(u.nieblaColor, colNiebla[0] * 0.28, colNiebla[1] * 0.25, colNiebla[2] * 0.30);
    g.uniform1f(u.fuerzaNiebla, AJUSTES.NIEBLA === false ? 0 : 1);

    // 1. Ciudad lejana y Eclipse en Zona 3
    if (AJUSTES.CIUDAD_AZOTEA_ACTIVA && dec.cieloAzotea) {
      g.uniform1f(u.luces, 0);
      g.uniform1f(u.fuerzaNiebla, 0);
      this.dibujarMallaActual(dec.cieloAzotea, [1, 1, 1], 0, "blanco");
      g.depthMask(false);
      this.dibujar(this.planoVertical, 8, 515 / 82, j.puntos.SALIDA.z + 1 + 680 / 82, 316 / 82, 316 / 82, 1, 0, [1, 1, 1], 0.4, "eclipse");
      g.depthMask(true);
      this.dibujarMallaActual(dec.ciudadSiluetas, [1, 1, 1], 0, "blanco");
      g.uniform1f(u.fuerzaNiebla, AJUSTES.NIEBLA === false ? 0 : 1);
    }

    // 2. Iluminación dinámica (4 focos más cercanos + alarma + fogonazo de arma)
    g.uniform1f(u.luces, AJUSTES.LUCES ? 1 : 0);
    const todasLuces = [...j.nivel.datos.luces];
    for (const inst of dec.instalacionesPos) {
      todasLuces.push({
        x: inst.wx + inst.nx * (15 / 82),
        z: inst.wz + inst.nz * (15 / 82),
        color: cfg.instalacion
      });
    }
    const lucesCercanas = todasLuces.sort((a, b) => Math.hypot(a.x - j.x, a.z - j.z) - Math.hypot(b.x - j.x, b.z - j.z)).slice(0, 4);
    const focos = new Float32Array(12), tonos = new Float32Array(12);
    const yFoco = cfg.exterior ? 63 / 82 : 98 / 82;
    lucesCercanas.forEach((l, i) => {
      const ciclo = 0.5 + 0.5 * Math.sin(j.reloj * 1.47 - l.z * 1.06 + l.x * 1.55);
      const resp = (1 - 0.21 * ciclo * ciclo * ciclo) * luzMult;
      focos.set([l.x, yFoco - 6 / 82, l.z], 3 * i);
      tonos.set(rgb(l.color).map(v => v * resp * 1.15), 3 * i);
    });

    const alarma = j.nivel.fase === ASALTO || j.nivel.fase === DUELO;
    if (alarma) {
      const p = 0.78 + Math.sin(j.reloj * 6) * 0.22;
      const alm = rgb(EFECTOS_3D.colorAlarmaAsalto);
      focos.set([7, 81 / 82, 11], 9);
      tonos.set([alm[0] * p * 1.15, alm[1] * p * 1.15, alm[2] * p * 1.15], 9);
    }
    const armaAct = j.jugador.arma();
    const antiguedad = armaAct.cadencia - armaAct.espera;
    if (armaAct.espera > 0 && antiguedad < 0.075) {
      const pot = 1 - antiguedad / 0.075;
      const colFuego = rgb(j.jugador.seleccion < 2 ? "#FFC777" : armaAct.luz);
      focos.set([j.x + Math.sin(j.yaw) * 0.23, j.ojo - 0.06, j.z + Math.cos(j.yaw) * 0.23], 0);
      tonos.set([colFuego[0] * pot * 1.5, colFuego[1] * pot * 1.5, colFuego[2] * pot * 1.5], 0);
    }
    g.uniform3fv(u.foco, focos);
    g.uniform3fv(u.tono, tonos);

    // 3. Arquitectura y escenografía fija
    for (const [k, m] of Object.entries(this.grupos)) this.dibujarMallaActual(m, [1, 1, 1], 0, k);
    this.dibujarMallaActual(dec.metal, [1, 1, 1], 0, "patina");
    this.dibujarMallaActual(dec.solido, [1, 1, 1], 0, "blanco");

    // 4. Mobiliario compuesto
    const escMueble = Math.max(0.1, AJUSTES.ESCALA_GLOBAL_MUEBLES || 1);
    const tinteMueble = AJUSTES.TINTE_GLOBAL_MUEBLES ? rgb(AJUSTES.TINTE_GLOBAL_MUEBLES) : [1, 1, 1];
    for (const m of j.nivel.datos.muebles) {
      if (Math.hypot(m.x - j.x, m.z - j.z) > 18) continue;
      this.dibujar(this.modelos[m.modelo], m.x, m.y, m.z, escMueble, escMueble, escMueble, -m.giro, tinteMueble, 0.03, "patina");
    }

    // 5. Estaciones de muro: tubos, manómetro oscilante, ventilador y vísceras 3D
    const velGiro = AJUSTES.VELOCIDAD_GIRO_OBJETOS ?? 1;
    const colPiloto = rgb(cfg.instalacion);
    const yPiloto = cfg.exterior ? 65 / 82 : 99 / 82;
    dec.instalacionesPos.forEach((inst, i) => {
      const rot = -inst.giro * Math.PI * 0.5;
      if (AJUSTES.VISCERAS_ACTIVAS) {
        const espX = (i % 2 === 1 ? -1 : 1) * (j.indice === 1 && i < 2 ? 0.54 : 1);
        this.dibujar(dec.infeccion.tejido, inst.wx, 0, inst.wz, espX, 1, 1, rot, [1, 1, 1], 0.04, "muestras");
        this.dibujar(dec.infeccion.tendones, inst.wx, 0, inst.wz, espX, 1, 1, rot, [1, 1, 1], 0.02, "patina");
      }
      if (AJUSTES.DECORACION_PARED_ACTIVA) {
        this.dibujar(dec.estacion.estacion, inst.wx, 0, inst.wz, 1, 1, 1, rot, [1, 1, 1], 0.02, "patina");
        this.dibujar(this.caja, inst.wx + inst.nx * (6 / 82), yPiloto, inst.wz + inst.nz * (6 / 82), 13 / 82, 2.2 / 82, 1.5 / 82, rot, colPiloto, 0.9);
        if (j.indice === 0) {
          this.dibujar(dec.estacion.esferaPresion, inst.wx, 0, inst.wz, 1, 1, 1, rot, [1, 1, 1], 0.14, "manometro");
          const angAguja = -0.45 + 0.18 * Math.sin(j.reloj * 2.4 * velGiro + i);
          const ax = inst.wx + inst.nx * (6.9 / 82), az = inst.wz + inst.nz * (6.9 / 82);
          this.dibujar(this.caja, ax, 67 / 82, az, 0.8 / 82, 9 / 82, 0.8 / 82, rot, [0.38, 0.18, 0.13], 0.15, "blanco", 0, 0, angAguja);
        } else if (j.indice === 2) {
          const ax = inst.wx + inst.nx * (6.5 / 82), az = inst.wz + inst.nz * (6.5 / 82);
          this.dibujar(dec.estacion.aspasVentilador, ax, 35 / 82, az, 1, 1, 1, rot, [1, 1, 1], 0.05, "blanco", 0, 0, j.reloj * 1.8 * velGiro + i);
        }
      }
    });

    if (AJUSTES.VISCERAS_ACTIVAS) {
      for (const b of dec.brotes) {
        if (Math.hypot(b.x - j.x, b.z - j.z) > 9.5) continue;
        const rotB = -b.lado * Math.PI * 0.5;
        this.dibujar(dec.infeccion.tejido, b.x, 0.004, b.z, 0.52, 0.88, 0.67, rotB, [1, 1, 1], 0.03, "muestras");
        this.dibujar(dec.infeccion.tendones, b.x, 0.004, b.z, 0.52, 0.88, 0.67, rotB, [1, 1, 1], 0.02, "patina");
      }
    }

    // 6. Lámparas, Antenas Azotea, Sellos Rituales, Arcos Capilla y Focos Azotea
    for (const l of j.nivel.datos.luces) {
      const ht = j.nivel.mapa.alturaTecho(l.fila);
      if (ht > 112) this.luzCaja(l.px, -112 - (ht - 112) * 0.5, l.pz, 2, ht - 112, 2, "#586063");
      this.dibujar(dec.utileria.lampara, l.x, 0, l.z, 1, 1, 1, 0, [1, 1, 1], 0.05, "patina");
      this.dibujar(this.caja, l.x, yFoco, l.z, 3.4 / 82, 9.5 / 82, 6.9 / 82, 0, rgb(l.color), 1.45);
    }

    if (cfg.tieneAntenas) {
      for (let f = 2; f <= 13; f += 3) {
        this.pushMatrix();
        this.pTrasladar(14 * CELDA, -157, -f * CELDA);
        this.pRotarY(j.reloj * 2.4 * velGiro + f);
        for (let i = 0; i < 3; i++) {
          this.pRotarY((Math.PI * 2) / 3);
          this.luzCaja(7, 0, 0, 15, 1.5, 1.5, "#979D92");
          this.luzCaja(14, 0, 2, 5, 4, 5, "#8D615A");
        }
        this.popMatrix();
      }
    }

    // Sellos pentagrama en el suelo de la arena
    const colSello = alarma
      ? rgb("#841D32").map((v, k) => interpolar(v, rgb("#ED6570")[k], 0.5 + Math.sin(j.reloj * 4) * 0.4))
      : rgb("#5F2936");
    this.dibujar(this.selloMalla, 7, 0, 11, 1, 1, 1, 0, colSello, alarma ? 0.9 : 0.25);
    if (j.indice > 0) this.dibujar(this.selloMalla, 7, 0, 14, 1, 1, 1, 0, colSello, alarma ? 0.9 : 0.25);

    // Rayos violetas en Zona 2 durante alarma (arcosCapilla)
    if (cfg.tieneArcosCapilla && (alarma || Math.floor(j.reloj * 4) % 6 <= 1)) {
      for (const lado of [-1, 1]) {
        const bx = (7 + lado * 5) * CELDA, bz = -11 * CELDA;
        for (let k = 0; k < 6; k++) {
          this.linea3D(
            bx + k * lado * 6, -99 + Math.sin(j.reloj * 17 + k * 7) * 7, bz + k * 10,
            bx + (k + 1) * lado * 6, -99 + Math.sin(j.reloj * 17 + (k + 1) * 7) * 7, bz + (k + 1) * 10,
            1.6, "#A26BDD", 1.35, 0.75
          );
        }
      }
    }

    // Barrido de reflectores de la Azotea (focosAzotea)
    if (cfg.exterior && j.puntos.SALIDA) {
      const zS = -(j.puntos.SALIDA.fila + 1) * CELDA + 17;
      for (const lado of [-1, 1]) {
        const barrido = Math.sin(j.reloj * 1.4 + lado * 1.3) * 106;
        const fx = (7 + lado * 4) * CELDA - lado * 160 + barrido;
        this.luzCaja(fx, -0.95, -9 * CELDA, 16, 0.35, 28, "#6E8C94", 0.65);
      }
    }

    // 7. Arsenal de Zona 1, Compuerta central, Placas y Puesto de defensa
    this.dibujarArsenalZona1(j);

    const xComp = 7 * CELDA, zComp = -7 * CELDA;
    for (let i = 0; i < 7; i++) {
      const panelY = -8 - i * 16 - j.nivel.alturaCompuerta;
      if (panelY > -ALTO_MURO - 1) {
        this.luzCaja(xComp, panelY, zComp, CELDA, 15, CELDA - 1, i % 2 === 0 ? "#576075" : "#444D62");
      }
    }
    const colLuzPuerta = j.nivel.puertaAbierta ? EFECTOS_3D.colorPuertaAbierta : EFECTOS_3D.colorPuertaAlarma;
    const colMarcoPuerta = j.nivel.puertaAbierta ? EFECTOS_3D.colorPuertaAbierta : alarma ? EFECTOS_3D.colorPuertaAlarma : cfg.acento;
    for (const lado of [-1, 1]) {
      this.luzCaja(xComp + lado * 45, -55, zComp + 43, 6, 105, 11, "#3E4B62");
      this.luzCaja(xComp + lado * 48, -81, zComp + 50, 3, 37, 3, colMarcoPuerta, 0.95);
      this.luzCaja(xComp + lado * 48, -81, zComp - 50, 3, 37, 3, colMarcoPuerta, 0.95);
    }
    this.luzCaja(xComp, -94, zComp + 42, 48, 6, 5, colLuzPuerta, 1.1);
    this.luzCaja(xComp, -94, zComp - 42, 48, 6, 5, colLuzPuerta, 1.1);

    const texPlaca = j.nivel.puertaAbierta ? "placa-abierto" : alarma ? "placa-alarma" : "placa-sellado";
    this.dibujar(this.planoVertical, 7, 101 / 82, 7 - 51 / 82, 0.92, 0.18, 1, 0, [1, 1, 1], 0.95, texPlaca);
    if (!j.nivel.piezaRecogida) {
      this.dibujar(this.planoVertical, 14 - 54 / 82, 78 / 82, 2 - 19 / 82, 0.56, 0.11, 1, -Math.PI * 0.5, [1, 1, 1], 0.85, "placa-anexo");
    }

    // Puesto de defensa (Puesto.dibujar)
    const pPuesto = j.nivel.puesto;
    const colPuesto = pPuesto.activo ? EFECTOS_3D.colorPuestoActivo
      : j.nivel.puestoListo() ? EFECTOS_3D.colorPuestoListo : EFECTOS_3D.colorPuestoInactivo;
    for (const s of [-1, 1]) {
      this.luzCaja(pPuesto.x + s * 29, -2, pPuesto.z, 3, 3, 54, colPuesto, 0.9);
      this.luzCaja(pPuesto.x, -2, pPuesto.z + s * 29, 54, 3, 3, colPuesto, 0.9);
      this.luzCaja(pPuesto.x + s * 29, -24, pPuesto.z - 35, 6, 48, 6, "#3D4652");
      this.luzCaja(pPuesto.x + s * 29, -47, pPuesto.z - 35, 8, 5, 8, colPuesto, 1.05);
    }

    // Ascensor mecánico en Zona 3 (Ascensor.dibujar)
    if (dec.utileria.guiasAsc && j.puntos.SALIDA) {
      const ps = j.puntos.SALIDA;
      const ax = ps.col, az = ps.fila + 9 / 82;
      const av = j.nivel.avanceAscensor();
      const suave = av * av * (3 - 2 * av);
      const yCab = (-91 / 82) * (1 - suave);
      this.dibujar(dec.utileria.guiasAsc, ax, 0, az, 1, 1, 1, 0, [1, 1, 1], 0, "patina");
      this.dibujar(dec.utileria.cabinaAsc, ax, yCab, az, 1, 1, 1, 0, [1, 1, 1], 0, "patina");
      this.luzCaja(ps.px, 91 * (1 - suave) - 82, ps.pz - 14, 19, 2, 7, j.nivel.salidaLista() ? "#D5CCA8" : "#8E6545", 0.95);
      for (const lado of [-1, 1]) {
        this.luzCaja(ps.px + lado * 26, -110 + suave * 49, ps.pz - 27, 9, 18, 6, "#514E49");
        this.luzCaja(ps.px + lado * 26, -122 + suave * 25, ps.pz - 27, 1.25, 8 + suave * 49, 1.25, "#827C70");
      }
    }

    // 8. Peligros en el suelo de los Jefes (Peligro.dibujar líneas 1759-1775)
    for (const pel of j.nivel.peligros) {
      const tono = pel.activo ? "#FF785C" : "#FFD368";
      if (pel.franja) {
        for (let f = 8; f < j.nivel.mapa.filas - 1; f++) {
          const pz = j.nivel.mapa.centroZ(f);
          this.luzCaja(pel.x - pel.ancho, -1, pz, 4, 2, CELDA - 6, tono, 1.2);
          this.luzCaja(pel.x + pel.ancho, -1, pz, 4, 2, CELDA - 6, tono, 1.2);
          if (pel.activo || Math.floor(j.reloj * 10) % 2 === 0) {
            this.luzCaja(pel.x, -1, pz, pel.ancho * 1.8, 2, 7, tono, 1.25);
          }
        }
      } else {
        for (let i = 0; i < 16; i++) {
          const a = (i * Math.PI * 2) / 16;
          this.luzCaja(pel.x + Math.cos(a) * pel.ancho, -1, pel.z + Math.sin(a) * pel.ancho, 10, 2, 10, tono, 1.2);
          if (pel.activo) {
            this.luzCaja(pel.x + Math.cos(a) * pel.ancho * 0.65, -9, pel.z + Math.sin(a) * pel.ancho * 0.65, 9, 17, 9, tono, 1.35);
          }
        }
      }
    }

    // 9. Objetos de misión, Tableros inclinados con aguja y Suministros 3D (Objeto.dibujar)
    const mapaNomSum = ["SALUD", "MUNICION", "ESCUDO", "ACELERADOR"];
    const pilotosSum = ["#DA776F", "#D7AC72", "#79C5CF", "#BF9DBB"];
    for (const obj of j.nivel.objetos) {
      if (obj.usado && (obj.tipo < FUSIBLE || obj.tipo === PIEZA)) continue;
      if (obj.tipo === SALIDA && (!j.nivel.salidaLista() || cfg.tieneAscensor)) continue;

      if (obj.tipo === FUSIBLE || obj.tipo === GENERADOR || obj.tipo === CONSOLA) {
        // Tablero inclinado exacto de Objeto.tablero()
        this.pushMatrix();
        this.pTrasladar(obj.x, 0, obj.z);
        this.luzCaja(0, -3, 0, 40, 6, 29, "#494649");
        this.luzCaja(0, -17, -2, 27, 29, 17, "#555451");
        this.pushMatrix();
        this.pTrasladar(0, -34, 0);
        this.pRotarX(-0.50);
        this.luzCaja(0, 0, 0, 43, 7, 29, "#6D665C");
        this.luzCaja(-8, -4, -1, 17, 1, 16, "#282B2D");
        this.pushMatrix();
        this.pTrasladar(-8, -5.6, -1);
        this.pRotarY(obj.usado ? 0.6 + 0.12 * Math.sin(j.reloj * 4) : -0.85);
        this.luzCaja(0, 0, -2.5, 1, 1, 6, "#DF9E74", 0.9);
        this.popMatrix();
        for (let i = 0; i < 2; i++) {
          this.luzCaja(6 + i * 7, -5, 3, 4, 4, 9, "#B2A38D");
          this.luzCaja(6 + i * 7, -7, 3, 2, 1, 6, obj.usado ? "#83CDB4" : "#D07E64", 1.15);
        }
        this.popMatrix();
        this.popMatrix();
      } else if (obj.tipo === PIEZA) {
        this.dibujar(dec.utileria.pieza, obj.x / 82, (43 - Math.sin(j.reloj * 2.5) * 1.2) / 82, -obj.z / 82, 1, 1, 1, j.reloj * 1.15 * velGiro, [1, 1, 1], 0.32, "patina");
      } else if (obj.tipo < FUSIBLE) {
        const rotO = 0.39 * Math.sin(obj.x + obj.z);
        this.dibujar(dec.utileria.suministros[mapaNomSum[obj.tipo]], obj.x / 82, 0, -obj.z / 82, 1, 1, 1, -rotO, [1, 1, 1], 0.08, "patina");
        this.pushMatrix();
        this.pTrasladar(obj.x, 0, obj.z);
        this.pRotarY(rotO);
        this.luzCaja(0, -5.4, 9.2, 5, 1.7, 0.9, pilotosSum[obj.tipo], 1.1);
        this.popMatrix();
      } else if (obj.tipo === SALIDA) {
        this.luzCaja(obj.x, -22, obj.z, 34, 43, 20, "#394944");
        this.luzCaja(obj.x, -22, obj.z, 22, 9, 23, "#75E3B2", 1.2);
      }
    }

    // 10. Charcos, sangre de combate en suelo/muros y sombras direccionales suaves
    g.depthMask(false);
    if (AJUSTES.VISCERAS_ACTIVAS) {
      for (let i = 0; i < dec.charcos.length; i++) {
        const ch = dec.charcos[i];
        if (Math.hypot(ch.x - j.x, ch.z - j.z) > 9.0) continue;
        this.dibujar(this.planoHorizontal, ch.x, 0.003, ch.z, ch.r * 2.8, 1, ch.r * 2.0, i * 1.83, [1, 1, 1], 0.02, ch.tex);
      }
      for (const mf of dec.marcasFijas) {
        if (Math.hypot(mf.x - j.x, mf.z - j.z) > 9.0) continue;
        this.dibujar(this.planoVertical, mf.x, mf.y, mf.z, mf.tam * 1.6, mf.tam * 1.6, 1, -mf.giro, [1, 1, 1], 0.02, "escurrido");
      }
    }
    if (AJUSTES.MANCHAS_SANGRE_ACTIVAS) {
      for (const m of j.nivel.manchas) {
        const wx = m.x / 82, wz = -m.z / 82;
        if (Math.hypot(wx - j.x, wz - j.z) > 9.0) continue;
        const tam = (m.tamano * 2) / 82;
        this.dibujar(this.planoHorizontal, wx, 0.0045, wz, tam, 1, tam, m.x * 0.31 + m.z, [1, 1, 1], 0.03, "derrame");
      }
      for (const sm of j.nivel.sangreEnMuros) {
        const wx = sm.x / 82, wy = -sm.y / 82, wz = -sm.z / 82;
        if (Math.hypot(wx - j.x, wz - j.z) > 9.0) continue;
        this.dibujar(this.planoVertical, wx, wy, wz, (sm.ancho * 2) / 82, (sm.alto * 2) / 82, 1, sm.giro, [1, 1, 1], 0.02, "escurrido");
      }
    }
    if (AJUSTES.SOMBRAS && balance.sombra.valor > 0) {
      g.uniform1f(u.luces, 0);
      const baseSom = (balance.sombra.valor / 255) * 1.45;
      for (const e of [...j.nivel.caidos, ...j.nivel.enemigos]) {
        const wx = e.x / 82, wz = -e.z / 82;
        if (Math.hypot(wx - j.x, wz - j.z) > 10.0) continue;
        const alfaS = limitar(baseSom * (1.2 - Math.min(0.65, e.alzada / 42)), 0, 0.72);
        if (e.vida <= 0) {
          const sx = (e.x - Math.sin(e.orientacion) * e.alto * 0.38) / 82;
          const sz = -(e.z - Math.cos(e.orientacion) * e.alto * 0.38) / 82;
          this.dibujar(this.planoHorizontal, sx, 0.005, sz, (e.radio * 2.1) / 82, 1, (e.alto * 1.28) / 82, -e.orientacion, [0, 0, 0], 0, "halo", 0, 0, 0, alfaS);
        } else {
          this.dibujar(this.planoHorizontal, wx, 0.005, wz, (e.radio * 3.1) / 82, 1, (e.radio * 4.1) / 82, 0, [0, 0, 0], 0, "halo", 0, 0, 0, alfaS);
        }
      }
      g.uniform1f(u.luces, AJUSTES.LUCES ? 1 : 0);
    }
    g.depthMask(true);

    // 11. Restos en suelo, Proyectiles (orbes con estela), Enemigos/Jefes y Avatar 3D
    for (const r of j.nivel.restos) {
      this.pushMatrix();
      this.pTrasladar(r.x, r.y, r.z);
      this.pRotarY(r.dx * 0.045);
      this.luzCaja(0, 0, 0, 10, 4, 6, EFECTOS_3D.colorFragmentoCarne);
      this.luzCaja(-3, -1.2, 0, 7, 2.5, 3, EFECTOS_3D.colorFragmentoHueso);
      this.popMatrix();
    }

    g.uniform1f(u.luces, 0);
    for (const p of j.nivel.proyectiles) {
      const tonoEstela = p.devuelto ? EFECTOS_3D.colorOrbeDevuelto : EFECTOS_3D.colorOrbeEnemigo;
      for (let i = 0; i < EFECTOS_3D.segmentosEstelaOrbe; i++) {
        const a = i * 0.012, b = (i + 1) * 0.012;
        this.linea3D(
          p.x - p.vx * a, p.y - p.vy * a, p.z - p.vz * a,
          p.x - p.vx * b, p.y - p.vy * b, p.z - p.vz * b,
          4 - i * 0.7, tonoEstela, 1.25, (145 - i * 32) / 255
        );
      }
      this.pushMatrix();
      this.pTrasladar(p.x, p.y, p.z);
      this.dibujarOrbe3D(p.radio(), p.devuelto, p.fase);
      this.popMatrix();
    }
    g.uniform1f(u.luces, AJUSTES.LUCES ? 1 : 0);

    for (const e of j.nivel.caidos) {
      if (dist2D(e.x, e.z, j.jugador.movimiento.x, j.jugador.movimiento.z) <= 1350) this.dibujarEnemigo3D(e, j);
    }
    for (const e of j.nivel.enemigos) {
      if (dist2D(e.x, e.z, j.jugador.movimiento.x, j.jugador.movimiento.z) <= 1350) this.dibujarEnemigo3D(e, j);
    }

    if ((AJUSTES.MODO_CAMARA || 0) !== 0 && !j.fija) {
      this.dibujarAvatarJugador(j);
    }

    // 12. Partículas 3D, Cascotes, Gotas de sangre, Trazos de disparo y Ondas de impacto
    for (const p of j.efectosParticulas) {
      if (p.esFragmento) {
        this.pushMatrix();
        this.pTrasladar(p.x, p.y, p.z);
        this.pRotarY(p.dx * 0.045);
        this.luzCaja(0, 0, 0, 10, 4, 6, EFECTOS_3D.colorFragmentoCarne);
        this.luzCaja(-3, -1.2, 0, 7, 2.5, 3, EFECTOS_3D.colorFragmentoHueso);
        this.popMatrix();
      } else if (p.esCascote) {
        this.luzCaja(p.x, p.y, p.z, p.medida, p.medida * 0.6, p.medida, p.tono);
      } else {
        this.luzCaja(p.x, p.y, p.z, p.medida, p.medida, p.medida, p.tono, 1.2);
      }
    }

    g.uniform1f(u.luces, 0);
    for (const gt of j.efectosGotas) {
      this.linea3D(gt.x - gt.dx * 0.022, gt.y - gt.dy * 0.022, gt.z - gt.dz * 0.022, gt.x, gt.y, gt.z, gt.grosor * 1.4, gt.tono, 0.85, 0.95);
    }
    for (const tr of j.efectosTrazos) {
      const colT = tr.pulso ? EFECTOS_3D.colorTrazoPulso : EFECTOS_3D.colorTrazoNormal;
      const gr = tr.pulso ? EFECTOS_3D.grosorTrazoPulso : EFECTOS_3D.grosorTrazoNormal;
      const al = limitar((tr.restante / tr.duracion), 0, 1);
      this.linea3D(tr.ix, tr.iy, tr.iz, tr.x, tr.y, tr.z, gr, colT, 1.4, al);
    }
    for (const on of j.efectosOndas) {
      const r = (on.limite * (1 - on.restante / on.duracion)) / 82;
      this.pushMatrix();
      this.pTrasladar(on.x, on.y, on.z);
      this.pEscalar(Math.max(0.02, r), 1, Math.max(0.02, r));
      this.dibujarMallaActual(this.anillo, rgb(on.tono), 1.35, "blanco", limitar((on.restante * 700) / 255, 0, 1));
      this.popMatrix();
    }

    // Lluvia 3D en Azotea (EscenaNivel.lluvia líneas 185-195)
    if (cfg.exterior && AJUSTES.LLUVIA) {
      for (let i = 0; i < EFECTOS_3D.cantidadLluvia; i++) {
        const lx = 53 + ((i * 197) % 1820);
        const lz = -80 - ((i * 127) % 1630);
        if (dist2D(lx, lz, j.jugador.movimiento.x, j.jugador.movimiento.z) > 760) continue;
        const ly = -((i * 79 + j.reloj * EFECTOS_3D.velocidadLluvia) % 160);
        this.linea3D(lx, ly, lz, lx + 4, ly + EFECTOS_3D.largoLluvia, lz, 0.9, EFECTOS_3D.colorLluvia, 0.9, EFECTOS_3D.opacidadLluvia / 255);
      }
    }

    // 13. Estandartes ondulados con sesgado y espejo + Halos aditivos / Bruma / Humo
    g.uniform1f(u.luces, AJUSTES.LUCES ? 1 : 0);
    g.depthMask(false);
    if (AJUSTES.ESTANDARTES_ACTIVOS) {
      const intSesgo = AJUSTES.INTENSIDAD_SESGADO_VIENTO ?? 1;
      const yEst = (cfg.exterior ? 109 : 143) / 82;
      for (const bz of [13, 17]) {
        for (const bx of [3, 13]) {
          if (Math.hypot(bx - j.x, bz - j.z) > 13.0) continue;
          const sesgo = Math.sin(j.reloj * 1.9 + bx + bz) * (cfg.exterior ? 0.11 : 0.045) * intSesgo;
          this.dibujarEstandarteOndulado(bx, yEst, bz, bx === 13, sesgo, j.reloj, bz, cfg.exterior, cfg.texEstandarte);
        }
      }
    }

    g.uniform1f(u.luces, 0);
    if (AJUSTES.BRILLOS && balance.luz.valor > 0) {
      const fLuz = balance.luz.valor / 255;
      // Velos de bruma atmosférica (Iluminacion.bruma)
      if (AJUSTES.NIEBLA) {
        const cBruma = rgb(cfg.neblina);
        for (const fila of [2, 6, 10, 14, 18]) {
          const wz = fila + 80 / 82;
          const distZ = Math.abs(j.z - wz) * 82;
          if (distZ < 110 || distZ > 640) continue;
          for (let i = -1; i <= 1; i++) {
            const wx = 7 + (i * 108 + Math.sin(j.reloj * 0.33 + i + fila) * 18) / 82;
            this.dibujar(this.planoVertical, wx, 19 / 82, wz, 224 / 82, 54 / 82, 1, -cam.yaw, cBruma, 0.1, "halo", 0, 0, 0, fLuz * (cfg.exterior ? 0.31 : 0.25));
          }
        }
      }

      // Halos aditivos y motas flotantes bajo cada lámpara
      g.blendFunc(g.SRC_ALPHA, g.ONE);
      for (const l of j.nivel.datos.luces) {
        if (Math.abs(l.z - j.z) * 82 > 580) continue;
        const cl = rgb(l.color);
        this.dibujar(this.planoVertical, l.x, yFoco, l.z - 4 / 82, 28 / 82, 44 / 82, 1, -cam.yaw, cl, 0.55, "halo", 0, 0, 0, fLuz * 0.64);
        this.dibujar(this.planoHorizontal, l.x, 0.008, l.z, 78 / 82, 1, 136 / 82, 0, cl, 0.35, "halo", 0, 0, 0, fLuz * 0.38);
        for (let i = 0; i < 6; i++) {
          const mx = l.x + (((i * 31) % 49) - 24 + 5 * Math.sin(j.reloj + i)) / 82;
          const my = (14 + ((i * 13 + j.reloj * 7) % 75)) / 82;
          const mz = l.z - (((i * 23) % 93) - 46) / 82;
          this.dibujar(this.planoVertical, mx, my, mz, 3.8 / 82, 3.8 / 82, 1, -cam.yaw, cl, 0.8, "halo", 0, 0, 0, fLuz * (0.21 + 0.15 * Math.sin(i + j.reloj * 1.7)));
        }
      }
      if (cfg.tieneAscensor && j.nivel.salidaLista() && j.puntos.SALIDA) {
        const ps = j.puntos.SALIDA;
        this.dibujar(this.planoVertical, ps.col, 82 / 82, ps.fila + 5 / 82, 44 / 82, 36 / 82, 1, -cam.yaw, rgb("#F1D0A0"), 0.6, "halo", 0, 0, 0, fLuz * 0.52);
      }
      g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
    }

    // Humo animado de las 5 chimeneas en Zona 3
    if (AJUSTES.CIUDAD_AZOTEA_ACTIVA && dec.chimeneas.length) {
      for (const b of dec.chimeneas) {
        for (let i = 0; i < 9; i++) {
          const t = (j.reloj * 0.065 + i / 9 + b.x * 0.03) % 1;
          const hx = b.x + (105 * t * t + 9 * Math.sin(9 * t + b.x * 82) * t) / 82;
          const hy = b.y + (6 + 96 * t) / 82;
          const tamW = (20 + 98 * t) / 82, tamH = (24 + 54 * t) / 82;
          this.dibujar(this.planoVertical, hx, hy, b.z, tamW, tamH, 1, -cam.yaw, rgb("#83736D"), 0, "halo", 0, 0, 0, 0.18 * Math.sin(Math.PI * t));
        }
      }
    }
    g.depthMask(true);
  }
}
