// ============================================================================
// MOTOR GRÁFICO WEBGL 1.0 + SHADERS GLSL ES 1.0 (Idéntico a Motor_Escena3D.pde)
// ============================================================================
// Renderiza el mundo tridimensional completo igual que Processing P3D:
//   - Arquitectura subdividida con período UV 4x4, alturas de techo exactas y
//     oclusión ambiental por vértice.
//   - 16 texturas PNG reales con muestreo nítido (NEAREST) + texturas dinámicas
//     2D->WebGL para halos suaves, eclipse solar rojo y placas de la compuerta.
//   - Iluminación completa: ambiental regulable, difusa direccional por sector,
//     4 focos puntuales cercanos con atenuación cuadrática, alarma, fogonazo y
//     especular Blinn-Phong + niebla atmosférica.

const VERTICE = `
attribute vec3 posicion, normal, pigmento;
attribute vec2 uv;
uniform vec3 origen, escala, rotacion;
uniform mediump vec3 ojo;
uniform vec2 vista, lente;
uniform float sesgo, espejoMundo;
varying vec3 mundo, n, color;
varying vec2 textura;
varying float profundidad;

void main() {
  // 1. Escalado y reflexión de espejo local (cuando escala.x < 0)
  vec3 p = posicion * escala;
  // 2. Sesgado continuo horizontal (equivalente a shearX en Processing)
  p.x += p.y * sesgo;
  // 3. Rotaciones locales: Z (aguja/ventilador), X (balanceo) y Y (rumbo)
  float cz = cos(rotacion.z), sz = sin(rotacion.z);
  p.xy = mat2(cz, sz, -sz, cz) * p.xy;
  float b = cos(rotacion.y), a = sin(rotacion.y);
  p.yz = mat2(b, a, -a, b) * p.yz;
  float c = cos(rotacion.x), s = sin(rotacion.x);
  p.xz = mat2(c, -s, s, c) * p.xz;
  // 4. Traslación al espacio del mundo y transformación de cámara
  mundo = p + origen;
  vec3 d = mundo - ojo;
  float lado = (d.x * cos(vista.x) - d.z * sin(vista.x)) * espejoMundo;
  float frente = d.x * sin(vista.x) + d.z * cos(vista.x);
  profundidad = frente * cos(vista.y) + d.y * sin(vista.y);
  float arriba = d.y * cos(vista.y) - frente * sin(vista.y);
  // 5. Proyección en perspectiva con Z-Buffer (zNear=0.04, zFar=34)
  gl_Position = vec4(lado * lente.x, arriba * lente.y, profundidad * 1.0024 - 0.08, profundidad);
  n = normal;
  n.xy = mat2(cz, sz, -sz, cz) * n.xy;
  n.xz = mat2(c, -s, s, c) * n.xz;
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
  // Luz ambiental + luz difusa direccional fría del sector
  vec3 luz = ambColor + dirColor * max(0.0, dot(N, normalize(vec3(0.68, 0.52, 0.49))));
  // 4 luces puntuales más cercanas con atenuación cuadrática y reflejo especular
  for (int i = 0; i < 4; i++) {
    vec3 d = foco[i] - mundo;
    float r = length(d);
    vec3 L = d / max(0.001, r);
    float difusa = 0.95 * max(0.0, dot(N, L));
    float especular = 0.44 * pow(max(0.0, dot(N, normalize(L + V))), 19.0);
    luz += tono[i] * (0.18 + difusa + especular) / (1.0 + r * r * 0.42);
  }
  vec3 base = texel.rgb * color * tinte;
  vec3 iluminado = base * mix(vec3(1.0), luz, luces) + base * emision;
  float fNiebla = clamp(profundidad / 26.0, 0.0, 0.78) * fuerzaNiebla;
  gl_FragColor = vec4(mix(iluminado, nieblaColor, fNiebla), aFinal);
}`;

function rgb(hex) {
  const h = hex.startsWith("#") ? hex.slice(1) : hex;
  return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
}

// Cubo genérico centrado en (x, y, z) con UV normalizado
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
      lista.push(...p, ...n, ...color, repetir ? (n[0] ? p[2] : p[0]) : 0, repetir ? (n[1] ? p[2] : -p[1]) : 0);
    }
  }
}

// Construye un cuadrilátero subdividido con oclusión ambiental y período UV de 4 casillas (idéntico a Materiales.cara)
function agregarCaraArquitectura(lista, a, b, c, d, normal, vertical, sa, sb, sc, sd) {
  const periodo = 4.0;
  const pasos = vertical ? 3 : 2;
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

    // Compilación de shaders GLSL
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
      "origen", "escala", "ojo", "rotacion", "vista", "lente",
      "foco", "tono", "tinte", "luces", "emision", "sesgo",
      "alfa", "ambColor", "dirColor", "nieblaColor", "fuerzaNiebla", "espejoMundo"
    ]) {
      this.u[nombre] = gl.getUniformLocation(programa, ["foco", "tono"].includes(nombre) ? nombre + "[0]" : nombre);
    }
    this.attrs = ["posicion", "normal", "pigmento", "uv"].map(k => gl.getAttribLocation(programa, k));
    for (const loc of this.attrs) gl.enableVertexAttribArray(loc);

    // Carga de las 16 texturas PNG reales de Processing (con respaldo Base64 en TEXTURAS)
    this.texturas = {};
    this.modelos = {};
    this.grupos = {};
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

    // Texturas procedurales 2D -> WebGL: halo radial suave, eclipse solar rojo y placas de texto
    this.crearTexturaHalo();
    this.crearTexturaEclipse();
    this.crearTexturaPlaca("placa-sellado", "ACCESO SELLADO", "#E0A978");
    this.crearTexturaPlaca("placa-abierto", "ACCESO ABIERTO", "#75E3B2");
    this.crearTexturaPlaca("placa-alarma",  "CONTENCIÓN",     "#FF626A");
    this.crearTexturaPlaca("placa-anexo",   "ANEXO ESTE",     "#F1DBAD");

    // Desempaquetado de mallas de muebles y enemigos articulados desde mallas.js
    for (const [clave, cadena] of Object.entries(MALLAS)) {
      const bytes = Uint8Array.from(atob(cadena), c => c.charCodeAt(0));
      const view = new DataView(bytes.buffer);
      const v = [];
      for (let i = 0; i < bytes.length; i += 12) {
        for (let j = 0; j < 3; j++) v.push(view.getInt16(i + j * 2, true) / 32 / 82);
        for (let j = 6; j < 9; j++) v.push(view.getInt8(i + j) / 126);
        for (let j = 9; j < 12; j++) v.push(bytes[i + j] / 255);
        v.push(0, 0);
      }
      this.modelos[clave] = this.buffer(v);
    }

    // Primitivas reutilizables: cubo, plano horizontal (suelo/charcos) y plano vertical (halos/placas/escurridos)
    const caja = []; cubo(caja, 0, 0, 0, 1, 1, 1); this.caja = this.buffer(caja);
    const planoV = [
      -0.5,  0.5, 0,  0, 0, -1,  1, 1, 1,  0, 0,
       0.5,  0.5, 0,  0, 0, -1,  1, 1, 1,  1, 0,
       0.5, -0.5, 0,  0, 0, -1,  1, 1, 1,  1, 1,
      -0.5,  0.5, 0,  0, 0, -1,  1, 1, 1,  0, 0,
       0.5, -0.5, 0,  0, 0, -1,  1, 1, 1,  1, 1,
      -0.5, -0.5, 0,  0, 0, -1,  1, 1, 1,  0, 1
    ];
    this.planoVertical = this.buffer(planoV);
    const planoH = [
      -0.5, 0, -0.5,  0, 1, 0,  1, 1, 1,  0, 0,
       0.5, 0, -0.5,  0, 1, 0,  1, 1, 1,  1, 0,
       0.5, 0,  0.5,  0, 1, 0,  1, 1, 1,  1, 1,
      -0.5, 0, -0.5,  0, 1, 0,  1, 1, 1,  0, 0,
       0.5, 0,  0.5,  0, 1, 0,  1, 1, 1,  1, 1,
      -0.5, 0,  0.5,  0, 1, 0,  1, 1, 1,  0, 1
    ];
    this.planoHorizontal = this.buffer(planoH);

    // Malla dinámica reutilizable para los estandartes ondulados de 12x5 cuadriláteros
    this.estandarteBuf = gl.createBuffer();
    this.estandarteData = new Float32Array(12 * 5 * 6 * 11);
  }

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
        // Muestreo nítido estilo Processing textureSampling(2)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST);
      };
      if (respaldoUrl && src !== respaldoUrl) im.onerror = () => cargarImagen(respaldoUrl);
      im.src = src;
    };
    if (url) cargarImagen(url);
  }

  subirCanvasTextura(nombre, canvas, lineal = true) {
    const g = this.gl, t = this.texturas[nombre] = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, t);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, canvas);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, lineal ? g.LINEAR : g.NEAREST);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, lineal ? g.LINEAR : g.NEAREST);
  }

  crearTexturaHalo() {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.42, "rgba(255,255,255,0.42)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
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
    x.font = "900 48px Segoe UI, Impact, sans-serif";
    x.textAlign = "center"; x.textBaseline = "middle";
    x.fillStyle = "#000000aa"; x.fillText(texto, 258, 52);
    x.fillStyle = colorHex; x.fillText(texto, 256, 48);
    this.subirCanvasTextura(nombre, c, true);
  }

  buffer(v) {
    const g = this.gl, b = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, b);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.STATIC_DRAW);
    return { b, n: v.length / 11 };
  }

  // Construye toda la arquitectura y decoración 3D del sector igual a Processing
  cargar(j) {
    for (const m of Object.values(this.grupos)) this.gl.deleteBuffer(m.b);
    this.grupos = {};
    const cfg = CONFIG_SECTORES[j.indice];
    const plano = j.nivel.plano;
    const filas = plano.length, cols = plano[0].length;
    const listas = {};
    const lista = tex => (listas[tex] ??= []);

    const esSolido = (c, f) => "#".includes(j.baldosa(c, f));
    const contacto = (wx, wz) => {
      const c = Math.round(wx), f = Math.round(wz);
      let s = 1.0;
      if (esSolido(c - 1, f) && wx - c < -0.25) s -= 0.16;
      if (esSolido(c + 1, f) && wx - c > 0.25) s -= 0.16;
      if (esSolido(c, f - 1) && wz - f < -0.25) s -= 0.16;
      if (esSolido(c, f + 1) && wz - f > 0.25) s -= 0.16;
      return Math.max(0.62, s);
    };

    const hMuro = cfg.alturaPared / 82;
    const hTecho = f => cfg.exterior ? 0 : (f >= 12 ? cfg.techoArena : cfg.techoNormal) / 82;

    for (let f = 0; f < filas; f++) {
      for (let c = 0; c < cols; c++) {
        const tile = j.baldosa(c, f);
        if (tile === "#") {
          // Solo construye caras visibles hacia espacios transitables
          const h = hMuro;
          const x0 = c - 0.5, x1 = c + 0.5, z0 = f - 0.5, z1 = f + 0.5;
          if (!esSolido(c, f - 1)) agregarCaraArquitectura(lista(cfg.texPared), [x0, h, z0], [x1, h, z0], [x1, 0, z0], [x0, 0, z0], [0, 0, -1], true, 1, 1, 1, 1);
          if (!esSolido(c, f + 1)) agregarCaraArquitectura(lista(cfg.texPared), [x1, h, z1], [x0, h, z1], [x0, 0, z1], [x1, 0, z1], [0, 0,  1], true, 1, 1, 1, 1);
          if (!esSolido(c - 1, f)) agregarCaraArquitectura(lista(cfg.texPared), [x0, h, z1], [x0, h, z0], [x0, 0, z0], [x0, 0, z1], [-1, 0, 0], true, 1, 1, 1, 1);
          if (!esSolido(c + 1, f)) agregarCaraArquitectura(lista(cfg.texPared), [x1, h, z0], [x1, h, z1], [x1, 0, z1], [x1, 0, z0], [ 1, 0, 0], true, 1, 1, 1, 1);
          if (cfg.exterior) agregarCaraArquitectura(lista(cfg.texPared), [x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], [0, 1, 0], false, 0.9, 0.9, 0.9, 0.9);
          continue;
        }
        const x0 = c - 0.5, x1 = c + 0.5, z0 = f - 0.5, z1 = f + 0.5;
        agregarCaraArquitectura(lista(cfg.texPiso), [x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [0, 1, 0], false,
          contacto(x0, z0), contacto(x1, z0), contacto(x1, z1), contacto(x0, z1));

        const ht = hTecho(f);
        if (ht > 0) {
          agregarCaraArquitectura(lista(cfg.texTecho), [x0, ht, z1], [x1, ht, z1], [x1, ht, z0], [x0, ht, z0], [0, -1, 0], false, 0.85, 0.85, 0.85, 0.85);
          // Escalón de techo entre taller (112) y arena (164) en fila 12
          if (f === 12 && hTecho(11) < ht) {
            const hb = hTecho(11);
            agregarCaraArquitectura(lista(cfg.texPared), [x0, ht, z0], [x1, ht, z0], [x1, hb, z0], [x0, hb, z0], [0, 0, 1], true, 0.85, 0.85, 0.85, 0.85);
          }
        }
        // Coberturas rompibles ('d') y rejillas de asedio ('g') / atajo taller ('s')
        if (tile === "d") cubo(lista("patina"), c, 0.28, f, 0.82, 0.56, 0.82, [0.56, 0.44, 0.36]);
        if (tile === "g" || tile === "s") cubo(lista(cfg.texPared), c, 0.68, f, 1.0, 1.36, 0.35, [0.52, 0.56, 0.60]);
      }
    }

    for (const [k, v] of Object.entries(listas)) this.grupos[k] = this.buffer(v);
    this.decoracion = construirDecoracionSectorWeb(this, j);
  }

  dibujar(m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, giro = 0, tinte = [1, 1, 1], emision = 0, tex = "blanco", balanceo = 0, sesgo = 0, giroZ = 0, alfa = 1) {
    if (!m || !m.n) return;
    const g = this.gl, u = this.u;
    g.bindBuffer(g.ARRAY_BUFFER, m.b);
    this.attrs.forEach((loc, i) => g.vertexAttribPointer(loc, i === 3 ? 2 : 3, g.FLOAT, false, 44, i * 12));
    g.bindTexture(g.TEXTURE_2D, this.texturas[tex] || this.texturas.blanco);
    g.uniform3f(u.origen, x, y, z);
    g.uniform3f(u.escala, sx, sy, sz);
    g.uniform3f(u.rotacion, giro, balanceo, giroZ);
    g.uniform1f(u.sesgo, sesgo);
    g.uniform3fv(u.tinte, tinte);
    g.uniform1f(u.emision, emision);
    g.uniform1f(u.alfa, alfa);
    g.drawArrays(g.TRIANGLES, 0, m.n);
  }

  // Dibuja un estandarte ondulado de 12x5 cuadriláteros con textura real, sesgado y espejo
  dibujarEstandarteOndulado(x, y, z, espejo, sesgo, reloj, fila, exterior, tex) {
    const g = this.gl, u = this.u, data = this.estandarteData;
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
    this.attrs.forEach((loc, i) => g.vertexAttribPointer(loc, i === 3 ? 2 : 3, g.FLOAT, false, 44, i * 12));
    g.bindTexture(g.TEXTURE_2D, this.texturas[tex] || this.texturas.patina);
    g.uniform3f(u.origen, x, y, z);
    g.uniform3f(u.escala, espejo ? -1 : 1, 1, 1);
    g.uniform3f(u.rotacion, 0, 0, 0);
    g.uniform1f(u.sesgo, sesgo);
    g.uniform3fv(u.tinte, [1, 1, 1]);
    g.uniform1f(u.emision, 0.08);
    g.uniform1f(u.alfa, 1.0);
    g.drawArrays(g.TRIANGLES, 0, 12 * 5 * 6);
  }

  calcularCamara(j) {
    const modo = j.fija ? 0 : limitar(AJUSTES.MODO_CAMARA || 0, 0, 2);
    if (modo === 0) return { x: j.x, y: j.ojo, z: j.z, yaw: j.yaw, pitch: j.pitch };
    if (modo === 1) {
      let dist = 1.05;
      for (let d = 0.25; d <= 1.05; d += 0.16) {
        if (j.muro(j.x - Math.sin(j.yaw) * d, j.z - Math.cos(j.yaw) * d, true)) {
          dist = Math.max(0.2, d - 0.16);
          break;
        }
      }
      return {
        x: j.x - Math.sin(j.yaw) * dist,
        y: j.ojo + 0.25 - Math.sin(j.pitch) * 0.35,
        z: j.z - Math.cos(j.yaw) * dist,
        yaw: j.yaw,
        pitch: limitar(j.pitch - 0.12, -0.9, 0.9)
      };
    }
    const orb = j.yaw + Math.sin(j.reloj * 0.35) * 0.22;
    return { x: j.x - Math.sin(orb) * 1.55, y: j.ojo + 1.65, z: j.z - Math.cos(orb) * 1.55, yaw: orb, pitch: -0.78 };
  }

  cuadro(j) {
    const g = this.gl, u = this.u, canvas = g.canvas, dec = this.decoracion, cfg = dec.cfg;
    const w = Math.round(Math.min(innerWidth * devicePixelRatio, 1280));
    const h = Math.max(1, Math.round(w * innerHeight / innerWidth));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    aspecto = w / h;
    g.viewport(0, 0, w, h);

    const cielo = rgb(cfg.cielo);
    g.clearColor(cielo[0], cielo[1], cielo[2], 1);
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);

    const fovExtra = (j.impulso > 0 ? 7 : 0) + (j.desliz > 0 ? 3 : 0);
    const fy = 1 / Math.tan(limitar(AJUSTES.VISION_GRADOS + fovExtra, 45, 105) * Math.PI / 360);
    const cam = this.calcularCamara(j);
    const brilloExtra = (AJUSTES.BRILLO_ESCENA ?? 12) / 255;
    const luzMult = (AJUSTES.INTENSIDAD_LUCES ?? 75) / 75;

    g.uniform3f(u.ojo, cam.x, cam.y, cam.z);
    g.uniform2f(u.vista, cam.yaw, cam.pitch);
    g.uniform2f(u.lente, fy / aspecto, fy);
    g.uniform1f(u.espejoMundo, AJUSTES.ESPEJO_HORIZONTAL_MUNDO ? -1.0 : 1.0);
    g.uniform3f(u.ambColor, 0.24 + brilloExtra, 0.23 + brilloExtra, 0.29 + brilloExtra);
    const colDir = rgb(cfg.luzFria);
    g.uniform3f(u.dirColor, colDir[0] * 0.95, colDir[1] * 0.95, colDir[2] * 0.95);
    const colNiebla = rgb(cfg.neblina);
    g.uniform3f(u.nieblaColor, colNiebla[0] * 0.28, colNiebla[1] * 0.25, colNiebla[2] * 0.30);
    g.uniform1f(u.fuerzaNiebla, AJUSTES.NIEBLA === false ? 0 : 1);

    // 1. Ciudad lejana, cielo nocturno degradado y Eclipse rojo en Zona 3 (sin niebla ni luces)
    if (dec.cieloAzotea) {
      g.uniform1f(u.luces, 0);
      g.uniform1f(u.fuerzaNiebla, 0);
      this.dibujar(dec.cieloAzotea, 0, 0, 0, 1, 1, 1, 0, [1, 1, 1], 0, "blanco");
      g.depthMask(false);
      this.dibujar(this.planoVertical, 8, 515 / 82, j.puntos.SALIDA.z + 1 + 680 / 82, 316 / 82, 316 / 82, 1, 0, [1, 1, 1], 0.4, "eclipse");
      g.depthMask(true);
      this.dibujar(dec.ciudadSiluetas, 0, 0, 0, 1, 1, 1, 0, [1, 1, 1], 0, "blanco");
      g.uniform1f(u.fuerzaNiebla, AJUSTES.NIEBLA === false ? 0 : 1);
    }

    // 2. Luces dinámicas (4 lámparas más cercanas + alarma en asedio + fogonazo)
    g.uniform1f(u.luces, AJUSTES.LUCES ? 1 : 0);
    const luces = [...j.nivel.luces].sort((a, b) => distancia(a, j) - distancia(b, j)).slice(0, 4);
    const focos = new Float32Array(12), tonos = new Float32Array(12);
    const yFoco = cfg.exterior ? 63 / 82 : 98 / 82;
    luces.forEach((l, i) => {
      const resp = (0.94 + 0.06 * Math.sin(j.reloj * 1.6 + l.x + l.z)) * luzMult;
      focos.set([l.x, yFoco, l.z], 3 * i);
      tonos.set(rgb(l.color).map(v => v * resp * 1.15), 3 * i);
    });
    const alarma = j.fase === "oleadas" || j.fase === "jefe";
    if (alarma) {
      const p = 0.78 + Math.sin(j.reloj * 6) * 0.22;
      focos.set([7, 81 / 82, 11], 9);
      tonos.set([1.15 * p, 0.25 * p, 0.30 * p], 9);
    }
    if (j.flash > 0) {
      focos.set([j.x + Math.sin(j.yaw) * 0.25, j.ojo - 0.05, j.z + Math.cos(j.yaw) * 0.25], 0);
      tonos.set([1.45, 0.92, 0.42], 0);
    }
    g.uniform3fv(u.foco, focos);
    g.uniform3fv(u.tono, tonos);

    // 3. Arquitectura principal, decoración metálica, conductos, camillas, grúa/altar/extractor
    for (const [k, m] of Object.entries(this.grupos)) this.dibujar(m, 0, 0, 0, 1, 1, 1, 0, [1, 1, 1], 0, k);
    this.dibujar(dec.metal, 0, 0, 0, 1, 1, 1, 0, [1, 1, 1], 0, "patina");
    this.dibujar(dec.solido, 0, 0, 0, 1, 1, 1, 0, [1, 1, 1], 0, "blanco");

    // 4. Estaciones de muro: tubos con manómetro oscilante / relicario / ventilador + VÍSCERAS 3D
    const velGiro = AJUSTES.VELOCIDAD_GIRO_OBJETOS ?? 1;
    const colPiloto = rgb(cfg.instalacion);
    const yPiloto = cfg.exterior ? 65 / 82 : 99 / 82;
    dec.instalacionesPos.forEach((inst, i) => {
      const rot = -inst.giro * Math.PI * 0.5;
      // Vísceras 3D con espejo alterno (i % 2 === 1)
      const espX = (i % 2 === 1 ? -1 : 1) * (j.indice === 1 && i < 2 ? 0.54 : 1);
      this.dibujar(dec.infeccion.tejido, inst.wx, 0, inst.wz, espX, 1, 1, rot, [1, 1, 1], 0.04, "muestras");
      this.dibujar(dec.infeccion.tendones, inst.wx, 0, inst.wz, espX, 1, 1, rot, [1, 1, 1], 0.02, "patina");
      // Tubería / estación
      this.dibujar(dec.estacion.estacion, inst.wx, 0, inst.wz, 1, 1, 1, rot, [1, 1, 1], 0.02, "patina");
      // Luz piloto superior de la estación
      this.dibujar(this.caja, inst.wx + inst.nx * (6 / 82), yPiloto, inst.wz + inst.nz * (6 / 82), 13 / 82, 2.2 / 82, 1.5 / 82, rot, colPiloto, 0.9);

      if (j.indice === 0) {
        // Esfera del manómetro con manometro.png y aguja roja oscilante
        this.dibujar(dec.estacion.esferaPresion, inst.wx, 0, inst.wz, 1, 1, 1, rot, [1, 1, 1], 0.14, "manometro");
        const angAguja = -0.45 + 0.18 * Math.sin(j.reloj * 2.4 * velGiro + i);
        const ax = inst.wx + inst.nx * (6.9 / 82), az = inst.wz + inst.nz * (6.9 / 82);
        this.dibujar(this.caja, ax, 67 / 82, az, 0.8 / 82, 10 / 82, 0.8 / 82, rot, [0.45, 0.14, 0.11], 0.15, "blanco", 0, 0, angAguja);
      } else if (j.indice === 2) {
        // Ventilador de 6 aspas girando continuamente
        const ax = inst.wx + inst.nx * (6.5 / 82), az = inst.wz + inst.nz * (6.5 / 82);
        this.dibujar(dec.estacion.aspasVentilador, ax, 35 / 82, az, 1, 1, 1, rot, [1, 1, 1], 0.05, "blanco", 0, 0, j.reloj * 1.8 * velGiro + i);
      }
    });

    // Brotes orgánicos sobre las raíces en muros
    for (const b of dec.brotes) {
      if (distancia(j, b) > 9.5) continue;
      const rotB = -b.lado * Math.PI * 0.5;
      this.dibujar(dec.infeccion.tejido, b.x, 0.004, b.z, 0.52, 0.88, 0.67, rotB, [1, 1, 1], 0.03, "muestras");
      this.dibujar(dec.infeccion.tendones, b.x, 0.004, b.z, 0.52, 0.88, 0.67, rotB, [1, 1, 1], 0.02, "patina");
    }

    // 5. Lámparas industriales colgantes con bombillas emisivas
    for (const l of j.nivel.luces) {
      const ht = cfg.exterior ? 0 : (l.z >= 12 ? 164 : 112);
      if (ht > 112) this.dibujar(this.caja, l.x, (112 + (ht - 112) * 0.5) / 82, l.z, 2 / 82, (ht - 112) / 82, 2 / 82, 0, [0.35, 0.38, 0.40]);
      this.dibujar(dec.utileria.lampara, l.x, 0, l.z, 1, 1, 1, 0, [1, 1, 1], 0.05, "patina");
      this.dibujar(this.caja, l.x, yFoco, l.z, 4 / 82, 10 / 82, 7.2 / 82, 0, rgb(l.color), 1.45);
    }

    // Antenas giratorias de la Azotea (Zona 3)
    if (cfg.tieneAntenas) {
      for (let f = 2; f <= 13; f += 3) {
        for (let i = 0; i < 3; i++) {
          const ang = j.reloj * 2.4 * velGiro + f + (Math.PI * 2 * i) / 3;
          this.dibujar(this.caja, 14 + Math.cos(ang) * 0.1, 157 / 82, f + Math.sin(ang) * 0.1, 15 / 82, 1.8 / 82, 1.8 / 82, -ang, [0.6, 0.62, 0.58]);
        }
      }
    }

    // 6. Compuerta central de 7 paneles animada + marcos + placa ACCESO SELLADO/ABIERTO
    const colPuerta = j.puerta ? [0.46, 0.89, 0.70] : alarma ? [1.0, 0.36, 0.42] : rgb(cfg.acento);
    const altComp = j.alturaCompuerta || (j.puerta ? 1.36 : 0);
    for (let i = 0; i < 7; i++) {
      const py = (8 + i * 16) / 82 + altComp;
      if (py < 112 / 82) {
        this.dibujar(this.caja, 7, py, 7, 1.0, 15 / 82, 0.96, 0, i % 2 === 0 ? [0.34, 0.38, 0.46] : [0.27, 0.30, 0.38], 0, "patina");
      }
    }
    for (const lado of [-1, 1]) {
      this.dibujar(this.caja, 7 + lado * (45 / 82), 55 / 82, 7 - 43 / 82, 6 / 82, 105 / 82, 11 / 82, 0, [0.24, 0.29, 0.38], 0, "patina");
      this.dibujar(this.caja, 7 + lado * (48 / 82), 81 / 82, 7 - 50 / 82, 3 / 82, 37 / 82, 3 / 82, 0, colPuerta, 0.95);
      this.dibujar(this.caja, 7 + lado * (48 / 82), 81 / 82, 7 + 50 / 82, 3 / 82, 37 / 82, 3 / 82, 0, colPuerta, 0.95);
    }
    this.dibujar(this.caja, 7, 94 / 82, 7 - 42 / 82, 48 / 82, 6 / 82, 5 / 82, 0, colPuerta, 1.1);
    this.dibujar(this.caja, 7, 94 / 82, 7 + 42 / 82, 48 / 82, 6 / 82, 5 / 82, 0, colPuerta, 1.1);
    const texPlaca = j.puerta ? "placa-abierto" : alarma ? "placa-alarma" : "placa-sellado";
    this.dibujar(this.planoVertical, 7, 101 / 82, 7 - 52 / 82, 0.92, 0.18, 1, 0, [1, 1, 1], 0.9, texPlaca);
    if (j.fase === "buscar") {
      this.dibujar(this.planoVertical, 14 - 54 / 82, 78 / 82, 2 - 19 / 82, 0.56, 0.11, 1, Math.PI * 0.5, [1, 1, 1], 0.8, "placa-anexo");
    }

    // 7. Puesto de defensa con marco luminoso y pilares
    const pPuesto = j.puntos.PUESTO;
    const colPuesto = j.fija ? [0.46, 0.89, 0.70] : j.puerta ? rgb(cfg.acento) : [0.32, 0.37, 0.44];
    for (const s of [-1, 1]) {
      this.dibujar(this.caja, pPuesto.x + s * (29 / 82), 2 / 82, pPuesto.z, 3 / 82, 3 / 82, 54 / 82, 0, colPuesto, 0.85);
      this.dibujar(this.caja, pPuesto.x, 2 / 82, pPuesto.z + s * (29 / 82), 54 / 82, 3 / 82, 3 / 82, 0, colPuesto, 0.85);
      this.dibujar(this.caja, pPuesto.x + s * (29 / 82), 24 / 82, pPuesto.z + 35 / 82, 6 / 82, 48 / 82, 6 / 82, 0, [0.24, 0.27, 0.32]);
      this.dibujar(this.caja, pPuesto.x + s * (29 / 82), 47 / 82, pPuesto.z + 35 / 82, 8 / 82, 5 / 82, 8 / 82, 0, colPuesto, 1.0);
    }

    // 8. Ascensor mecánico animado (Zona 3)
    if (dec.utileria.guiasAsc) {
      const ps = j.puntos.SALIDA;
      const ax = ps.x, az = ps.z + 9 / 82;
      const av = j.fase === "salida" ? limitar(1 - j.ascensor / 2, 0, 1) : 0;
      const suave = av * av * (3 - 2 * av);
      const yCab = (-91 / 82) * (1 - suave);
      this.dibujar(dec.utileria.guiasAsc, ax, 0, az, 1, 1, 1, 0, [1, 1, 1], 0, "patina");
      this.dibujar(dec.utileria.cabinaAsc, ax, yCab, az, 1, 1, 1, 0, [1, 1, 1], 0, "patina");
      this.dibujar(this.caja, ax, yCab + 82 / 82, az + 5 / 82, 19 / 82, 2.5 / 82, 7 / 82, 0, j.fase === "salida" && j.ascensor <= 0 ? [0.84, 0.80, 0.66] : [0.56, 0.40, 0.27], 0.9);
    }

    // 9. Mobiliario compuesto de la sala
    const escMueble = Math.max(0.2, AJUSTES.ESCALA_GLOBAL_MUEBLES || 1);
    const tinteMueble = AJUSTES.TINTE_GLOBAL_MUEBLES ? rgb(AJUSTES.TINTE_GLOBAL_MUEBLES) : [1, 1, 1];
    for (const m of j.nivel.muebles) {
      if (distancia(j, m) > 17) continue;
      this.dibujar(this.modelos[m.modelo], m.x, m.y, m.z, escMueble, escMueble, escMueble, -m.giro, tinteMueble, 0.03, "patina");
    }

    // 10. Objetos de misión (Pieza 3D giratoria, Tableros de control y Suministros 3D)
    if (j.fase === "buscar" && j.puntos.PIEZA) {
      const pp = j.puntos.PIEZA;
      this.dibujar(dec.utileria.pieza, pp.x, (43 + Math.sin(j.reloj * 2.5) * 2) / 82, pp.z, 1, 1, 1, j.reloj * 1.15 * velGiro, [1, 1, 1], 0.35, "patina");
    }
    for (const k of Object.keys(j.puntos)) {
      if (!k.startsWith("MECANISMO")) continue;
      const pm = j.puntos[k], usado = j.mecanismos.has(k);
      this.dibujar(dec.utileria.tablero, pm.x, 0, pm.z, 1, 1, 1, 0, [1, 1, 1], 0.04, "patina");
      this.dibujar(this.caja, pm.x + 10 / 82, 41 / 82, pm.z - 3 / 82, 12 / 82, 2 / 82, 6 / 82, 0, usado ? [0.51, 0.80, 0.71] : [0.82, 0.49, 0.39], 1.1);
    }
    if (j.fase === "salida" && !cfg.tieneAscensor && j.puntos.SALIDA) {
      const ps = j.puntos.SALIDA;
      this.dibujar(this.caja, ps.x, 22 / 82, ps.z, 34 / 82, 43 / 82, 20 / 82, 0, [0.22, 0.29, 0.27]);
      this.dibujar(this.caja, ps.x, 22 / 82, ps.z, 22 / 82, 9 / 82, 23 / 82, 0, [0.46, 0.89, 0.70], 1.1);
    }
    const colSumPiloto = { SALUD: [0.85, 0.47, 0.44], MUNICION: [0.84, 0.67, 0.45], ESCUDO: [0.47, 0.77, 0.81], ACELERADOR: [0.75, 0.61, 0.73] };
    for (const o of j.objetos) {
      if (o.usado) continue;
      const rotO = 0.39 * Math.sin(o.x + o.z);
      this.dibujar(dec.utileria.suministros[o.tipo], o.x, 0, o.z, 1, 1, 1, rotO, [1, 1, 1], 0.08, "patina");
      this.dibujar(this.caja, o.x, 6 / 82, o.z, 6 / 82, 2 / 82, 10 / 82, rotO, colSumPiloto[o.tipo], 0.95);
    }

    // 11. Avatar 3D del jugador (en 3ª Persona / Orbital)
    if (!j.fija && (AJUSTES.MODO_CAMARA || 0) > 0) {
      const colAbrigo = j.parry > 0 ? [0.23, 0.44, 0.56] : [0.17, 0.18, 0.22];
      this.dibujar(this.caja, j.x, j.altura + 0.32, j.z, 0.22, 0.32, 0.14, -j.yaw, colAbrigo);
      this.dibujar(this.caja, j.x, j.altura + 0.58, j.z, 0.15, 0.15, 0.15, -j.yaw, [0.22, 0.24, 0.28]);
      this.dibujar(this.caja, j.x + Math.sin(j.yaw) * 0.08, j.altura + 0.59, j.z + Math.cos(j.yaw) * 0.08, 0.10, 0.035, 0.03, -j.yaw, [0.92, 0.28, 0.28], 1.1);
    }

    // 12. Charcos de sangre reales (derrame.png / arrastre.png), escurridos y sombras
    g.depthMask(false);
    for (let i = 0; i < dec.charcos.length; i++) {
      const ch = dec.charcos[i];
      if (distancia(j, ch) > 9.5) continue;
      this.dibujar(this.planoHorizontal, ch.x, 0.003, ch.z, ch.r * 2.4, 1, ch.r * 1.75, i * 1.83, [1, 1, 1], 0.02, ch.tex);
    }
    for (const m of j.manchas) {
      this.dibujar(this.planoHorizontal, m.x, 0.004, m.z, 0.72, 1, 0.56, m.x + m.z, [1, 1, 1], 0.04, "derrame");
    }
    for (const mf of dec.marcasFijas) {
      if (distancia(j, mf) > 9.5) continue;
      this.dibujar(this.planoVertical, mf.x, mf.y, mf.z, mf.tam * 1.6, mf.tam * 1.6, 1, -mf.giro, [1, 1, 1], 0.02, "escurrido");
    }
    if (AJUSTES.SOMBRAS) {
      const alfaSom = 0.45 * ((AJUSTES.INTENSIDAD_SOMBRAS ?? 72) / 72);
      for (const e of [...j.caidos, ...j.enemigos]) {
        if (distancia(j, e) > 15) continue;
        const r = e.jefe ? 1.1 : 0.68;
        this.dibujar(this.planoHorizontal, e.x, 0.005, e.z, r, 1, r, 0, [0.02, 0.02, 0.03], 0, "halo", 0, 0, 0, alfaSom);
      }
    }
    g.depthMask(true);

    // 13. Enemigos articulados y jefes (con reemplazo de forma, tinte y animaciones rápidas)
    const tinteEnemigoBase = AJUSTES.TINTE_GLOBAL_ENEMIGOS ? rgb(AJUSTES.TINTE_GLOBAL_ENEMIGOS) : [1, 1, 1];
    const estiloAnim = AJUSTES.ESTILO_ANIMACION_ENEMIGOS || 0;
    const velAnim = Math.max(0.2, AJUSTES.VELOCIDAD_ANIMACION_ENEMIGOS || 1) * (estiloAnim === 1 ? 2.2 : 1);
    const formaGeom = limitar(AJUSTES.FORMA_GEOMETRICA_ENEMIGOS || 0, 0, 3);

    for (const e of [...j.caidos, ...j.enemigos]) {
      if (distancia(j, e) > 17) continue;
      const vivo = e.vida > 0;
      const fig = limitar(AJUSTES.FIGURAS[e.tipo] ?? e.tipo, 0, 5);
      const tam = e.jefe ? 1.14 : 0.74;
      let giro = Math.atan2(j.x - e.x, j.z - e.z) + Math.PI;
      let extraY = 0;

      if (vivo && AJUSTES.ANIMAR_ENEMIGOS) {
        if (estiloAnim === 2) extraY = 0.14 + 0.09 * Math.sin(j.reloj * 3.4 * velAnim + e.fase);
        else if (estiloAnim === 3) giro += j.reloj * 6.0 * velAnim;
        else if (estiloAnim === 4) extraY = Math.abs(Math.sin(j.reloj * 5.8 * velAnim + e.fase)) * 0.24;
      }

      const tinteFinal = e.impacto > 0 ? [1.7, 0.7, 0.65] : tinteEnemigoBase;
      if (formaGeom > 0 && !e.jefe) {
        const baseY = vivo ? extraY : 0.08;
        if (formaGeom === 1) {
          this.dibujar(this.caja, e.x, baseY + 0.42 * tam, e.z, 0.36 * tam, 0.48 * tam, 0.24 * tam, giro, tinteFinal, 0.14);
          this.dibujar(this.caja, e.x, baseY + 0.78 * tam, e.z, 0.24 * tam, 0.22 * tam, 0.24 * tam, giro, tinteFinal, 0.20);
        } else if (formaGeom === 2) {
          this.dibujar(this.caja, e.x, baseY + 0.56 * tam, e.z, 0.36 * tam, 0.36 * tam, 0.36 * tam, j.reloj * 3, tinteFinal, 0.35);
          this.dibujar(this.caja, e.x, baseY + 0.56 * tam, e.z, 0.62 * tam, 0.04 * tam, 0.62 * tam, -j.reloj * 4, [0.3, 0.9, 1], 0.8);
        } else {
          this.dibujar(this.caja, e.x, baseY + 0.52 * tam, e.z, 0.28 * tam, 0.88 * tam, 0.28 * tam, j.reloj * 2.4 + e.fase, tinteFinal, 0.28);
        }
      } else {
        for (let i = 0; i < 5; i++) {
          const balance = vivo && AJUSTES.ANIMAR_ENEMIGOS && i
            ? (i % 2 ? 1 : -1) * 0.09 * (estiloAnim === 1 ? 1.6 : 1) * Math.sin(j.reloj * 7 * velAnim + e.fase)
            : 0;
          this.dibujar(this.modelos["e" + fig + "p" + i], e.x, vivo ? extraY : 0.11, e.z, tam, tam, tam, giro, tinteFinal, 0.10, "blanco", vivo ? balance : -1.53);
        }
      }
      if (vivo && e.carga > 0) {
        this.dibujar(this.caja, e.x, (e.jefe ? 0.98 : 0.62) + extraY, e.z - 0.13, 0.16, 0.16, 0.16, j.reloj * 8, [1, 0.19, 0.23], 1.25);
      }
    }

    // 14. Estandartes reales ondulados con sesgado continuo y espejo (estandarte-0..2.png)
    const intSesgo = AJUSTES.INTENSIDAD_SESGADO_VIENTO ?? 1;
    const yEst = (cfg.exterior ? 109 : 143) / 82;
    for (const bz of [13, 17]) {
      for (const bx of [3, 13]) {
        if (distancia(j, { x: bx, z: bz }) > 13.5) continue;
        const sesgo = Math.sin(j.reloj * 1.9 + bx + bz) * (cfg.exterior ? 0.11 : 0.045) * intSesgo;
        this.dibujarEstandarteOndulado(bx, yEst, bz, bx === 13, sesgo, j.reloj, bz, cfg.exterior, cfg.texEstandarte);
      }
    }

    // 15. Proyectiles, chispas 3D, ondas de parry y halos aditivos de lámparas/bruma/humo
    for (const o of j.orbes) {
      this.dibujar(this.caja, o.x, 0.61, o.z, 0.14, 0.14, 0.14, j.reloj * 5, o.devuelto ? [0.15, 0.92, 1] : [1, 0.18, 0.28], 1.6);
    }
    for (const ch of j.chispas) {
      this.dibujar(this.caja, ch.x, ch.y, ch.z, 0.045, 0.045, 0.045, j.reloj * 8, ch.col, 1.3);
    }

    // Pasada aditiva para halos volumétricos, reflejos en suelo, humo de chimeneas y bruma
    g.depthMask(false);
    g.uniform1f(u.luces, 0);
    if (AJUSTES.BRILLOS) {
      g.blendFunc(g.SRC_ALPHA, g.ONE);
      for (const l of j.nivel.luces) {
        if (distancia(j, l) > 8.5) continue;
        const cl = rgb(l.color);
        this.dibujar(this.planoVertical, l.x, yFoco, l.z, 0.42, 0.56, 1, -cam.yaw, cl, 0.55, "halo", 0, 0, 0, 0.42 * luzMult);
        this.dibujar(this.planoHorizontal, l.x, 0.008, l.z, 1.05, 1, 1.55, 0, cl, 0.35, "halo", 0, 0, 0, 0.22 * luzMult);
      }
      for (const on of j.ondas) {
        const s = 0.35 + (1 - on.t / on.max) * on.radio;
        this.dibujar(this.planoHorizontal, on.x, on.y, on.z, s, 1, s, 0, on.col, 0.8, "halo", 0, 0, 0, (on.t / on.max) * 0.75);
      }
      g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
    }

    // Humo animado de las 5 chimeneas en Zona 3
    if (dec.chimeneas.length) {
      for (const b of dec.chimeneas) {
        for (let i = 0; i < 6; i++) {
          const t = (j.reloj * 0.065 + i / 6 + b.x * 0.03) % 1;
          const hx = b.x + 1.25 * t * t + 0.1 * Math.sin(9 * t + b.x) * t;
          const hy = b.y + 0.08 + 1.15 * t;
          const tam = 0.2 + 0.85 * t;
          this.dibujar(this.planoVertical, hx, hy, b.z, tam, tam * 0.7, 1, -cam.yaw, [0.51, 0.45, 0.42], 0, "halo", 0, 0, 0, 0.24 * Math.sin(Math.PI * t));
        }
      }
    }
    g.depthMask(true);
  }
}
