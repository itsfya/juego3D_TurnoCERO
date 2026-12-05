// ============================================================================
// MOTOR GRÁFICO WEBGL 1.0 + SHADERS GLSL ES 1.0 (Equivalente a Motor_Escena3D.pde)
// ============================================================================
// Renderiza toda la escena tridimensional en GPU sin bibliotecas externas:
//   - VERTICE (Vertex Shader): aplica escalado, espejo, sesgado continuo (sesgo),
//     doble rotación matricial (mat2), traslación al mundo y proyección perspectiva.
//   - FRAGMENTO (Fragment Shader): evalúa iluminación Blinn-Phong (ambiental +
//     difusa direccional + 4 focos puntuales cercanos con brillo especular),
//     texturas UV, emisión propia y niebla atmosférica según profundidad Z.

const VERTICE = `
attribute vec3 posicion, normal, pigmento;
attribute vec2 uv;
uniform vec3 origen, escala;
uniform mediump vec3 ojo;
uniform vec2 rotacion, vista, lente;
uniform float sesgo;
varying vec3 mundo, n, color;
varying vec2 textura;
varying float profundidad;

void main() {
  // 1. Escalado y reflexión de espejo (cuando escala.x < 0)
  vec3 p = posicion * escala;
  // 2. Sesgado continuo horizontal (equivalente a shearX en Processing)
  p.x += p.y * sesgo;
  // 3. Rotaciones locales (cabeceo/balanceo en YZ y rumbo en XZ)
  float c = cos(rotacion.x), s = sin(rotacion.x);
  float b = cos(rotacion.y), a = sin(rotacion.y);
  p.yz = mat2(b, a, -a, b) * p.yz;
  p.xz = mat2(c, -s, s, c) * p.xz;
  // 4. Traslación al espacio del mundo y transformación de cámara
  mundo = p + origen;
  vec3 d = mundo - ojo;
  float lado = d.x * cos(vista.x) - d.z * sin(vista.x);
  float frente = d.x * sin(vista.x) + d.z * cos(vista.x);
  profundidad = frente * cos(vista.y) + d.y * sin(vista.y);
  float arriba = d.y * cos(vista.y) - frente * sin(vista.y);
  // 5. Proyección en perspectiva con Z-Buffer
  gl_Position = vec4(lado * lente.x, arriba * lente.y, profundidad * 1.002 - 0.061, profundidad);
  n = normal;
  n.xz = mat2(c, -s, s, c) * n.xz;
  color = pigmento;
  textura = uv;
}`;

const FRAGMENTO = `
precision mediump float;
uniform sampler2D muestra;
uniform vec3 foco[4], tono[4], tinte, ojo;
uniform float luces, emision;
varying vec3 mundo, n, color;
varying vec2 textura;
varying float profundidad;

void main() {
  vec3 N = normalize(n);
  vec3 V = normalize(ojo - mundo);
  // Luz ambiental base + luz difusa direccional superior
  vec3 luz = vec3(0.37, 0.36, 0.40) + 0.31 * max(0.0, dot(N, normalize(vec3(-0.25, 0.85, -0.4))));
  // Suma de los 4 focos puntuales más cercanos con atenuación cuadrática y especular Blinn-Phong
  for (int i = 0; i < 4; i++) {
    vec3 d = foco[i] - mundo;
    float r = length(d);
    vec3 L = d / max(0.001, r);
    float difusa = 0.9 * max(0.0, dot(N, L));
    float especular = 0.46 * pow(max(0.0, dot(N, normalize(L + V))), 18.0);
    luz += tono[i] * (0.22 + difusa + especular) / (1.0 + r * r * 0.65);
  }
  vec3 base = texture2D(muestra, textura).rgb * color * tinte;
  vec3 finalColor = base * mix(vec3(0.94), luz, luces) + base * emision;
  // Mezcla progresiva con el color de niebla según la distancia Z
  gl_FragColor = vec4(mix(finalColor, vec3(0.075, 0.052, 0.068), clamp(profundidad / 30.0, 0.0, 0.80)), 1.0);
}`;

// Construye un prisma rectangular de 12 triángulos con normales y coordenadas UV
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
      const u = repetir ? (n[0] ? p[2] : p[0]) : 0;
      const vt = repetir ? (n[1] ? p[2] : -p[1]) : 0;
      lista.push(...p, ...n, ...color, u, vt);
    }
  }
}

function rgb(hex) {
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
}

class Escena {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext("webgl", { alpha: false, antialias: false });
    if (!gl) throw Error("Activa la aceleración gráfica o abre el juego en un navegador con WebGL.");

    // Compilación y enlazado de shaders GLSL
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

    // Localización de uniforms y atributos de vértice
    this.u = {};
    for (const nombre of ["origen", "escala", "ojo", "rotacion", "vista", "lente", "foco", "tono", "tinte", "luces", "emision", "sesgo"]) {
      this.u[nombre] = gl.getUniformLocation(programa, ["foco", "tono"].includes(nombre) ? nombre + "[0]" : nombre);
    }
    this.attrs = ["posicion", "normal", "pigmento", "uv"].map(k => gl.getAttribLocation(programa, k));
    for (const loc of this.attrs) gl.enableVertexAttribArray(loc);

    // Carga de texturas Base64 y desempaquetado binario de modelos (12 bytes/vértice)
    this.texturas = {};
    this.modelos = {};
    this.grupos = {};
    this.textura("blanco");
    for (const [clave, url] of Object.entries(TEXTURAS)) this.textura(clave, url);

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
    const caja = [];
    cubo(caja, 0, 0, 0, 1, 1, 1);
    this.caja = this.buffer(caja);
  }

  textura(nombre, url) {
    const g = this.gl, t = this.texturas[nombre] = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, t);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
    if (url) {
      const im = new Image();
      im.onload = () => {
        g.bindTexture(g.TEXTURE_2D, t);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im);
        g.generateMipmap(g.TEXTURE_2D);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
      };
      im.src = url;
    }
  }

  buffer(v) {
    const g = this.gl, b = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, b);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.STATIC_DRAW);
    return { b, n: v.length / 11 };
  }

  // Agrupa todos los muros, pisos, techos y barreras del sector por textura en VBOs estáticos
  cargar(j) {
    for (const m of Object.values(this.grupos)) this.gl.deleteBuffer(m.b);
    this.grupos = {};
    const listas = {};
    const bloque = (tex, ...args) => cubo(listas[tex] ??= [], ...args);
    const muro = ["muro-arsenal", "muro-capilla", "muro-azotea"][j.indice];
    const piso = ["piso-taller", "piso-nave", "piso-azotea"][j.indice];

    j.nivel.plano.forEach((fila, z) => [...fila].forEach((tile, x) => {
      if (tile === "#") {
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => j.baldosa(x + dx, z + dz) !== "#")) {
          bloque(muro, x, 1, z, 1, j.indice === 2 ? 1.55 : 2.3, 1);
        }
        return;
      }
      bloque(piso, x, -0.05, z, 1, 0.10, 1);
      if (j.indice !== 2) bloque("techo", x, 2.10, z, 1, 0.12, 1);
      if ("xdm".includes(tile)) bloque("patina", x, 0.24, z, 0.84, 0.48, 0.84);
      if ("sg".includes(tile)) bloque(muro, x, 0.85, z, 1, 1.7, 1);
      if (tile === "J") bloque("patina", x, 0.12, z, 0.13, 0.24, 1, [1, 0.69, 0.35]);
      if (tile === "T") bloque("patina", x, 1.3, z, 0.14, 1.42, 1, [0.5, 0.8, 0.96]);
    }));

    for (const l of j.nivel.luces) {
      bloque("patina", l.x, 1.63, l.z, 0.21, 0.33, 0.19);
      bloque("blanco", l.x, 1.60, l.z - 0.095, 0.13, 0.21, 0.014, rgb(l.color).map(n => n * 1.55));
    }
    for (const [k, v] of Object.entries(listas)) this.grupos[k] = this.buffer(v);
  }

  dibujar(m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, giro = 0, tinte = [1, 1, 1], emision = 0, tex = "blanco", balanceo = 0, sesgo = 0) {
    if (!m) return;
    const g = this.gl, u = this.u;
    g.bindBuffer(g.ARRAY_BUFFER, m.b);
    this.attrs.forEach((loc, i) => g.vertexAttribPointer(loc, i === 3 ? 2 : 3, g.FLOAT, false, 44, i * 12));
    g.bindTexture(g.TEXTURE_2D, this.texturas[tex]);
    g.uniform3f(u.origen, x, y, z);
    g.uniform3f(u.escala, sx, sy, sz);
    g.uniform2f(u.rotacion, giro, balanceo);
    g.uniform1f(u.sesgo, sesgo);
    g.uniform3fv(u.tinte, tinte);
    g.uniform1f(u.emision, emision);
    g.drawArrays(g.TRIANGLES, 0, m.n);
  }

  // Calcula la posición real de la cámara según MODO_CAMARA (0=1ª, 1=3ª, 2=Orbital)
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
    return {
      x: j.x - Math.sin(orb) * 1.55,
      y: j.ojo + 1.65,
      z: j.z - Math.cos(orb) * 1.55,
      yaw: orb,
      pitch: -0.78
    };
  }

  // Renderiza un fotograma completo de la escena 3D
  cuadro(j) {
    const g = this.gl, u = this.u, canvas = g.canvas;
    const w = Math.round(Math.min(innerWidth * devicePixelRatio, 1100));
    const h = Math.max(1, Math.round(w * innerHeight / innerWidth));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    aspecto = w / h;
    g.viewport(0, 0, w, h);
    g.clearColor(0.105, 0.065, 0.09, 1);
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);

    const fy = 1 / Math.tan(limitar(AJUSTES.VISION_GRADOS, 45, 100) * Math.PI / 360);
    const cam = this.calcularCamara(j);
    g.uniform3f(u.ojo, cam.x, cam.y, cam.z);
    g.uniform2f(u.vista, cam.yaw, cam.pitch);
    g.uniform2f(u.lente, fy / aspecto, fy);
    g.uniform1f(u.luces, AJUSTES.LUCES ? 1 : 0);

    // Selección dinámica de los 4 focos más cercanos al jugador + fogonazo de disparo
    const luces = [...j.nivel.luces].sort((a, b) => distancia(a, j) - distancia(b, j)).slice(0, 4);
    const focos = new Float32Array(12), tonos = new Float32Array(12);
    luces.forEach((l, i) => {
      focos.set([l.x, 1.55, l.z], 3 * i);
      tonos.set(rgb(l.color), 3 * i);
    });
    if (j.flash > 0) {
      focos.set([j.x, j.ojo, j.z], 0);
      tonos.set([1.5, 0.9, 0.3], 0);
    }
    g.uniform3fv(u.foco, focos);
    g.uniform3fv(u.tono, tonos);

    // Arquitectura del nivel y compuerta central
    for (const [k, m] of Object.entries(this.grupos)) this.dibujar(m, 0, 0, 0, 1, 1, 1, 0, [1, 1, 1], 0, k);
    if (!j.puerta) this.dibujar(this.caja, 7, 0.99, 7, 1, 1.98, 0.92, 0, [0.52, 0.4, 0.34], 0, "patina");

    // Avatar 3D del jugador visible cuando MODO_CAMARA es 3ª Persona u Orbital
    if (!j.fija && (AJUSTES.MODO_CAMARA || 0) > 0) {
      const colAbrigo = j.parry > 0 ? [0.25, 0.55, 0.72] : [0.20, 0.22, 0.27];
      this.dibujar(this.caja, j.x, j.altura + 0.22, j.z, 0.24, 0.44, 0.16, -j.yaw, colAbrigo);
      this.dibujar(this.caja, j.x, j.altura + 0.56, j.z, 0.18, 0.18, 0.18, -j.yaw, [0.32, 0.35, 0.40]);
      this.dibujar(this.caja, j.x + Math.sin(j.yaw) * 0.1, j.altura + 0.57, j.z + Math.cos(j.yaw) * 0.1, 0.12, 0.04, 0.04, -j.yaw, [0.95, 0.28, 0.30], 0.9);
    }

    // Mobiliario con escala y tinte global opcionales
    const escMueble = Math.max(0.2, AJUSTES.ESCALA_GLOBAL_MUEBLES || 1);
    const tinteMueble = AJUSTES.TINTE_GLOBAL_MUEBLES ? rgb(AJUSTES.TINTE_GLOBAL_MUEBLES) : [1, 1, 1];
    for (const m of j.nivel.muebles) {
      const p = proyectar(j, m.x, m.y, m.z);
      if (!p || p.z > 18 || Math.abs(p.x) > 1.35 + 1 / p.z) continue;
      this.dibujar(this.modelos[m.modelo], m.x, m.y, m.z, escMueble, escMueble, escMueble, -m.giro, tinteMueble);
    }

    // Estandartes con transformación continua de sesgado (skew) y espejo horizontal
    const intSesgo = AJUSTES.INTENSIDAD_SESGADO_VIENTO ?? 1;
    for (const bz of [13, 17]) {
      for (const bx of [3, 13]) {
        const p = proyectar(j, bx, 1.45, bz);
        if (!p || p.z > 18 || Math.abs(p.x) > 1.35 + 1 / p.z) continue;
        const sesgo = Math.sin(j.reloj * 1.9 + bx + bz) * 0.08 * intSesgo;
        this.dibujar(this.caja, bx, 1.45, bz, bx === 13 ? -0.58 : 0.58, 0.86, 0.04, 0, [0.55, 0.22, 0.20], 0.08, "patina", 0, sesgo);
      }
    }

    // Indicadores luminosos de misión y cajas de suministro
    const velGiro = AJUSTES.VELOCIDAD_GIRO_OBJETOS ?? 1;
    const tonalidades = { PIEZA: [0.98, 0.71, 0.24], PUESTO: [0.32, 0.9, 0.86], SALIDA: [0.55, 1, 0.68] };
    for (const k of j.destinos()) {
      const p = j.puntos[k], t = tonalidades[k] || [0.44, 0.82, 1];
      this.dibujar(this.caja, p.x, 0.33 + 0.045 * Math.sin(j.reloj * 3), p.z, 0.21, 0.14, 0.20, j.reloj * 1.15 * velGiro, t, 1);
      this.dibujar(this.caja, p.x, 0.014, p.z, 0.65, 0.018, 0.65, 0, t, 0.2);
    }
    for (const o of j.objetos) {
      if (!o.usado) {
        const colObj = { SALUD: [0.9, 0.24, 0.3], ESCUDO: [0.3, 0.82, 1], MUNICION: [0.86, 0.67, 0.35], ACELERADOR: [0.85, 0.4, 0.85] }[o.tipo];
        this.dibujar(this.caja, o.x, 0.12, o.z, 0.28, 0.17, 0.19, 0, colObj);
      }
    }

    // Enemigos y jefes (con soporte de tinte global, estilos de animación y formas geométricas reemplazables)
    const tinteEnemigoBase = AJUSTES.TINTE_GLOBAL_ENEMIGOS ? rgb(AJUSTES.TINTE_GLOBAL_ENEMIGOS) : [1, 1, 1];
    const estiloAnim = AJUSTES.ESTILO_ANIMACION_ENEMIGOS || 0;
    const velAnim = Math.max(0.2, AJUSTES.VELOCIDAD_ANIMACION_ENEMIGOS || 1) * (estiloAnim === 1 ? 2.2 : 1);
    const formaGeom = limitar(AJUSTES.FORMA_GEOMETRICA_ENEMIGOS || 0, 0, 3);

    for (const e of [...j.caidos, ...j.enemigos]) {
      if (distancia(j, e) > 17) continue;
      const vivo = e.vida > 0;
      const fig = limitar(AJUSTES.FIGURAS[e.tipo] ?? e.tipo, 0, 5);
      const tam = e.jefe ? 1.14 : 0.71;
      let giro = Math.atan2(j.x - e.x, j.z - e.z) + Math.PI;
      let extraY = 0;

      if (vivo && AJUSTES.ANIMAR_ENEMIGOS) {
        if (estiloAnim === 2) extraY = 0.14 + 0.09 * Math.sin(j.reloj * 3.4 * velAnim + e.fase);
        else if (estiloAnim === 3) giro += j.reloj * 6.0 * velAnim;
        else if (estiloAnim === 4) extraY = Math.abs(Math.sin(j.reloj * 5.8 * velAnim + e.fase)) * 0.24;
      }

      if (AJUSTES.SOMBRAS) this.dibujar(this.caja, e.x, 0.009, e.z, 0.42, 0.012, 0.35, 0, [0.085, 0.06, 0.07]);
      const tinteFinal = e.impacto > 0 ? [1.7, 0.7, 0.65] : tinteEnemigoBase;

      if (formaGeom > 0 && !e.jefe) {
        // Formas geométricas alternativas (1=Robot Cubos, 2=Dron Orbital, 3=Monolito)
        const baseY = (vivo ? extraY : 0.08);
        if (formaGeom === 1) {
          this.dibujar(this.caja, e.x, baseY + 0.42 * tam, e.z, 0.36 * tam, 0.48 * tam, 0.24 * tam, giro, tinteFinal, 0.14);
          this.dibujar(this.caja, e.x, baseY + 0.78 * tam, e.z, 0.24 * tam, 0.22 * tam, 0.24 * tam, giro, tinteFinal, 0.2);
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
          this.dibujar(this.modelos["e" + fig + "p" + i], e.x, (vivo ? extraY : 0.11), e.z, tam, tam, tam, giro, tinteFinal, 0.12, "blanco", vivo ? balance : -1.53);
        }
      }
      if (vivo && e.carga > 0) {
        this.dibujar(this.caja, e.x, (e.jefe ? 0.98 : 0.6) + extraY, e.z - 0.13, 0.16, 0.16, 0.16, j.reloj * 8, [1, 0.19, 0.23], 1.1);
      }
    }

    for (const m of j.manchas) this.dibujar(this.caja, m.x, 0.014, m.z, 0.45, 0.009, 0.32, 0.45, [0.31, 0.025, 0.045]);
    for (const o of j.orbes) this.dibujar(this.caja, o.x, 0.61, o.z, 0.13, 0.13, 0.13, j.reloj * 5, o.devuelto ? [0.1, 0.9, 1] : [1, 0.15, 0.27], 1.6);
  }
}
