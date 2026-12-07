// ============================================================================
// MOTOR DE INTERFAZ WEB, HUD 2D COMPLETO, 7 ARMAS, INVENTARIO (I) Y EDITOR (F2)
// ============================================================================
// Replica 1:1 la interfaz visual de Processing (Motor_Interfaz.pde):
//   - Paneles tácticos oscuros con barra de acento, minimapa rotatorio con pulso
//     de sonda (H), marcador PTS + COMBO, retícula + arco de Parry, hexágonos del
//     escudo, líneas de impulso, selector visual de las 7 armas detalladas y
//     animación del Martillo de arco (Q).
//   - Pantalla de Inventario (I) y Editor de Balance en vivo (F2 / F8 restaurar).

const $ = id => document.getElementById(id);
const panel = $("panel"), contenido = $("contenido"), visor = $("visor"), ctx = visor.getContext("2d");
let juego, escena, activo = false, vistaOverlay = "", ultimo = 0, toque = null;
let filaBalance = 0;

const COLORES_ARMA = ["#A5B8BA", "#D69662", "#6AE4D3", "#FFB86C", "#F98EAA", "#B3E286", "#FF8C66"];
const ANCHOS_ARMA  = [56, 94, 87, 71, 119, 76, 130];
const LARGOS_ARMA  = [132, 179, 160, 195, 160, 146, 185];

const PARAM_BALANCE = [
  { clave: "VELOCIDAD_CAMINAR",  etiqueta: "Velocidad al caminar", unidad: " u/s", def: 275, min: 120, max: 600, paso: 15 },
  { clave: "VENTANA_PARRY_MS",   etiqueta: "Ventana de parry",     unidad: " ms",  def: 280, min: 180, max: 520, paso: 20 },
  { clave: "DANO_PCT",           etiqueta: "Daño de armas",        unidad: " %",   def: 100, min: 75,  max: 175, paso: 5 },
  { clave: "INTENSIDAD_LUCES",   etiqueta: "Intensidad de luces",  unidad: " %",   def: 75,  min: 0,   max: 100, paso: 10 },
  { clave: "INTENSIDAD_SOMBRAS", etiqueta: "Intensidad de sombras",unidad: " %",   def: 72,  min: 0,   max: 100, paso: 10 }
];
for (const p of PARAM_BALANCE) if (AJUSTES[p.clave] === undefined) AJUSTES[p.clave] = p.def;

$("sector").value = limitar(AJUSTES.NIVEL_INICIAL, 1, 3) - 1;

function sonidoListo() {
  try {
    const AudioWeb = window.AudioContext || window.webkitAudioContext;
    if (AudioWeb) { audioJuego ??= new AudioWeb(); audioJuego.resume().catch(() => {}); }
  } catch {}
}

function iniciar(indice) {
  sonidoListo();
  try {
    escena ??= new Escena($("mundo"));
    juego = new Partida(indice);
    escena.cargar(juego);
    panel.close();
    vistaOverlay = "";
    teclas.clear();
    $("portada").hidden = true;
    $("juego").hidden = false;
    activo = true;
    ultimo = performance.now();
  } catch (error) {
    abrir("Compatibilidad", "<p></p>");
    contenido.querySelector("p").textContent = error.message;
  }
}

function abrir(titulo, html) {
  activo = false;
  vistaOverlay = "";
  controlesWeb.liberarRaton();
  teclas.clear();
  toque = null;
  contenido.innerHTML = "<h2></h2>" + html;
  contenido.firstChild.textContent = titulo;
  if (!panel.open) panel.showModal();
}

function volver() {
  panel.close();
  vistaOverlay = "";
  teclas.clear();
  toque = null;
  if (!$("juego").hidden && juego && !juego.fin) {
    activo = true;
    ultimo = performance.now();
  }
}

function portada() {
  activo = false;
  vistaOverlay = "";
  controlesWeb.liberarRaton();
  panel.close();
  $("portada").hidden = false;
  $("juego").hidden = true;
  juego = null;
  teclas.clear();
}

function pausa() {
  if (!juego || juego.fin) return;
  abrir("En pausa", '<button id="seguir" class="principal">Continuar</button><button id="invBtn">Inventario (I)</button><button id="f2Btn">Ajuste en vivo (F2)</button><button id="teclas">Controles</button><button id="modAjustes">Ajustes</button><button id="salir">Portada</button>');
  $("seguir").onclick = volver;
  $("invBtn").onclick = () => { panel.close(); alternarOverlay("inventario"); };
  $("f2Btn").onclick = () => { panel.close(); alternarOverlay("balance"); };
  $("teclas").onclick = ayuda;
  $("modAjustes").onclick = ajustes;
  $("salir").onclick = portada;
}

function alternarOverlay(tipo) {
  if (!juego || juego.fin) return;
  if (vistaOverlay === tipo) {
    vistaOverlay = "";
    activo = true;
    ultimo = performance.now();
  } else {
    vistaOverlay = tipo;
    activo = false;
    controlesWeb.liberarRaton();
    teclas.clear();
  }
}

function ayuda() {
  abrir("Controles (Teclado, Ratón 360°, Mando y Táctil)", `
    <p><b>Exploración y Cámara</b><br>WASD camina · Ratón 360° o Flechas giran la vista (<b>F4</b> captura/libera ratón · <b>F3</b> cambia cámara 1ª / 3ª / Orbital). <b>V</b> salta barreras ámbar, <b>C</b> desliza bajo rejas azules, <b>Shift</b> impulsa.</p>
    <p><b>Combate y Herramientas</b><br>Clic izq. o Espacio dispara · Clic der. o <b>F</b> hace Parry · Clic central o <b>Q</b> Martillo (combo ×3) · Rueda o <b>1–7</b> cambia arma · <b>R</b> recarga · <b>H</b> Sonda · <b>I</b> Inventario · <b>F2</b> Editor en vivo.</p>
    <p><b>Mando / Gamepad (Xbox, PlayStation, USB)</b><br>Sticks: mover/mirar · <b>RT/RB</b> fuego · <b>LT/LB</b> Parry · <b>A</b> saltar · <b>B</b> deslizar · <b>X</b> usar/recarga · <b>Y</b> arma · <b>L3</b> impulso · <b>R3</b> martillo · <b>D-Pad ↑</b> sonda.</p>
    <p><b>Pantalla táctil</b><br>Cruceta izquierda para caminar, arrastrar en pantalla para mirar y botones táctiles a la derecha.</p>`);
}

function ajustes() {
  abrir("Ajustes y Edición Rápida en Vivo", `
    <div class="opciones"></div>
    <p style="margin-top:10px"><label>Campo visual <input id="vision" type="range" min="45" max="100"> <output id="grados"></output></label></p>
    <p><label>Cámara (F3)
      <select id="selCamara">
        <option value="0">1ª Persona (FPS)</option>
        <option value="1">3ª Persona (Avatar 3D)</option>
        <option value="2">Orbital / Panorámica</option>
      </select></label></p>
    <p><label>Multiplicar enemigos
      <select id="selCopias">
        <option value="1">×1 Normal</option>
        <option value="2">×2 Doble horda</option>
        <option value="3">×3 Triple horda</option>
      </select></label></p>
    <p><label>Forma de enemigos
      <select id="selForma">
        <option value="0">Original articulado</option>
        <option value="1">Robots de cubos 3D</option>
        <option value="2">Drones orbitales</option>
        <option value="3">Monolitos giratorios</option>
      </select></label></p>`);

  const nombres = {
    GIRO_CON_RATON: "Giro ratón 360°", MANDO_ACTIVO: "Soporte Mando",
    LUCES: "Luces 3D", BRILLOS: "Halos", SOMBRAS: "Sombras", LLUVIA: "Lluvia",
    MINIMAPA: "Minimapa 2D", BORDES: "Bordes", MOSTRAR_ARMA: "Ver arma",
    BALANCEO_CAMARA: "Balanceo", ENEMIGOS: "Enemigos", MOVIMIENTO_ENEMIGO: "IA se mueve",
    ATAQUES_ENEMIGOS: "IA ataca", ANIMAR_ENEMIGOS: "Animaciones",
    JEFES: "Jefes", ARMAS_DE_FUEGO: "Armas fuego", SONIDO: "Sonido"
  };

  for (const [k, nombre] of Object.entries(nombres)) {
    const label = document.createElement("label"), input = document.createElement("input");
    input.type = "checkbox"; input.checked = Boolean(AJUSTES[k]);
    input.onchange = () => { AJUSTES[k] = input.checked; };
    label.append(input, nombre);
    contenido.querySelector(".opciones").append(label);
  }
  $("vision").value = AJUSTES.VISION_GRADOS; $("grados").value = AJUSTES.VISION_GRADOS + "°";
  $("vision").oninput = e => { $("grados").value = e.target.value + "°"; AJUSTES.VISION_GRADOS = Number(e.target.value); };
  $("selCamara").value = String(AJUSTES.MODO_CAMARA || 0);
  $("selCamara").onchange = e => { AJUSTES.MODO_CAMARA = Number(e.target.value); };
  $("selCopias").value = String(limitar(AJUSTES.CANTIDAD_COPIAS_ENEMIGOS || 1, 1, 3));
  $("selCopias").onchange = e => { AJUSTES.CANTIDAD_COPIAS_ENEMIGOS = Number(e.target.value); };
  $("selForma").value = String(AJUSTES.FORMA_GEOMETRICA_ENEMIGOS || 0);
  $("selForma").onchange = e => { AJUSTES.FORMA_GEOMETRICA_ENEMIGOS = Number(e.target.value); };
}

function compartir() {
  abrir("Compartir el juego", '<p id="nota"></p><canvas id="codigo" hidden></canvas><p><a id="guardar" hidden download="Turno-Cero-QR.png">Descargar QR en PNG</a></p>');
  if (location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname)) {
    $("nota").textContent = "Abre la dirección publicada en Vercel para generar el QR compartible de esa URL.";
    return;
  }
  const url = new URL("./", location.href).href;
  const qr = new CrearQR(-1, 0); qr.addData(url); qr.make();
  const n = qr.getModuleCount(), c = $("codigo"), g = c.getContext("2d");
  c.width = c.height = (n + 8) * 8; c.hidden = false;
  g.fillStyle = "white"; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#101515";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) g.fillRect((x + 4) * 8, (y + 4) * 8, 8, 8);
  $("nota").textContent = url; $("guardar").hidden = false; $("guardar").href = c.toDataURL();
}

$("compartir").onclick = compartir;
$("ajustes").onclick = ajustes;
$("ayuda").onclick = ayuda;
$("entregables").onclick = () => abrir("Entregables del proyecto", `
  <p>Esta versión web replica en WebGL los 3 sectores completos de Processing. También puedes descargar el código fuente + ejecutable Windows o abrir los manuales:</p>
  <p><a href="descargas/TurnoCero-CodigoFuente-y-Ejecutable.zip" download style="color:var(--oro)">⬇ Descargar Código Fuente Processing + Ejecutable Windows (.zip)</a></p>
  <p><a href="descargas/Manual-de-Usuario.pdf" target="_blank" style="color:var(--verde)">📘 Abrir Manual de Usuario (.pdf)</a></p>
  <p><a href="descargas/Manual-Tecnico.pdf" target="_blank" style="color:var(--verde)">🛠 Abrir Manual Técnico (.pdf)</a></p>`);

$("iniciar").onclick = () => iniciar(Number($("sector").value));
$("cerrar").onclick = () => juego?.fin ? portada() : volver();
$("pausar").onclick = pausa;
panel.oncancel = e => { e.preventDefault(); juego?.fin ? portada() : volver(); };

function terminar() {
  const sigue = juego.fin === "siguiente", victoria = juego.fin === "victoria";
  abrir(sigue ? "Sector liberado" : victoria ? "Incursión completada" : "Has caído",
    '<p></p><button class="principal" id="otra"></button><button id="salir">Portada</button>');
  contenido.querySelector("p").textContent = juego.cfg.nombre + " · " + juego.puntosJuego + " PTS · " + juego.bajas + " bajas";
  $("otra").textContent = sigue ? "Entrar al siguiente sector" : victoria ? "Nueva campaña" : "Reintentar sector";
  $("otra").onclick = () => iniciar(sigue ? juego.indice + 1 : victoria ? 0 : juego.indice);
  $("salir").onclick = portada;
}

// ============================================================================
// EVENTOS DE TECLADO, RATÓN 360° Y PANTALLA TÁCTIL
// ============================================================================
addEventListener("keydown", e => {
  if (vistaOverlay === "inventario") {
    e.preventDefault();
    if (e.code === "KeyI" || e.code === "Escape") alternarOverlay("inventario");
    if (/^Digit[1-7]$/.test(e.code)) juego.cambiar(Number(e.code.slice(-1)) - 1);
    return;
  }
  if (vistaOverlay === "balance") {
    e.preventDefault();
    if (e.code === "F2" || e.code === "Escape") { alternarOverlay("balance"); return; }
    if (e.code === "ArrowUp") filaBalance = (filaBalance + PARAM_BALANCE.length - 1) % PARAM_BALANCE.length;
    if (e.code === "ArrowDown") filaBalance = (filaBalance + 1) % PARAM_BALANCE.length;
    const p = PARAM_BALANCE[filaBalance];
    if (e.code === "ArrowLeft") AJUSTES[p.clave] = limitar(AJUSTES[p.clave] - p.paso, p.min, p.max);
    if (e.code === "ArrowRight") AJUSTES[p.clave] = limitar(AJUSTES[p.clave] + p.paso, p.min, p.max);
    if (e.code === "F8") for (const item of PARAM_BALANCE) AJUSTES[item.clave] = item.def;
    return;
  }
  if (!activo) {
    if (e.code === "Enter" && !panel.open && e.target === document.body) $("iniciar").click();
    if (e.code === "KeyO" && !panel.open && !$("portada").hidden) ajustes();
    return;
  }
  if (e.code === "F2") { e.preventDefault(); alternarOverlay("balance"); return; }
  if (e.code === "KeyI") { e.preventDefault(); alternarOverlay("inventario"); return; }
  if (e.code === "F3") { e.preventDefault(); controlesWeb.ciclarCamara(juego); return; }
  if (e.code === "F4") { e.preventDefault(); controlesWeb.alternarGiroRaton(visor, juego); return; }
  if (e.code === "KeyM") { e.preventDefault(); AJUSTES.SONIDO = !AJUSTES.SONIDO; juego.avisar(AJUSTES.SONIDO ? "Sonido activo" : "Silenciado"); return; }
  e.preventDefault();
  if (e.code === "Escape") { pausa(); return; }
  teclas.add(e.code);
  if (!e.repeat) juego.accion(e.code);
});

addEventListener("keyup", e => teclas.delete(e.code));
addEventListener("blur", () => { if (activo) pausa(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && activo) pausa(); });

visor.addEventListener("contextmenu", e => { if (activo) e.preventDefault(); });
visor.addEventListener("wheel", e => {
  if (!activo || !juego || !AJUSTES.RUEDA_CAMBIA_ARMA) return;
  e.preventDefault();
  juego.cambiar(juego.arma + (e.deltaY > 0 ? 1 : -1));
}, { passive: false });

function apuntar(e) {
  juego.miraX = 2 * e.clientX / innerWidth - 1;
  juego.miraY = 1 - 2 * e.clientY / innerHeight;
}

visor.onpointerdown = e => {
  if (vistaOverlay === "balance") {
    const my = e.clientY, mx = e.clientX;
    const y0 = 153;
    const idx = Math.floor((my - y0) / 47);
    if (idx >= 0 && idx < PARAM_BALANCE.length && mx >= 30 && mx <= 490) {
      filaBalance = idx;
      const p = PARAM_BALANCE[idx];
      AJUSTES[p.clave] = limitar(AJUSTES[p.clave] + (mx < 365 ? -p.paso : p.paso), p.min, p.max);
    }
    return;
  }
  if (!activo) return;
  if (e.pointerType === "mouse") {
    if (e.button === 2) { juego.defensa(); return; }
    if (e.button === 1) { juego.disparar(true); return; }
    controlesWeb.solicitarCapturaRaton(visor, juego);
  }
  visor.setPointerCapture(e.pointerId);
  toque = { id: e.pointerId, x: e.clientX, y: e.clientY };
  if (juego.fija) apuntar(e);
  if (juego.fija || e.pointerType === "mouse") { juego.disparar(); teclas.add("Space"); }
};

visor.onpointermove = e => {
  if (!activo) return;
  if (juego.fija) { if (e.pointerType === "mouse" || toque) apuntar(e); return; }
  if (e.pointerType === "mouse" && controlesWeb.moverRatonBloqueado(e, juego, visor)) return;
  if (toque?.id !== e.pointerId) return;
  juego.yaw += (e.clientX - toque.x) * 0.006;
  juego.pitch = limitar(juego.pitch - (e.clientY - toque.y) * 0.006, -0.9, 0.9);
  toque.x = e.clientX; toque.y = e.clientY;
};

visor.onpointerup = visor.onpointercancel = () => { toque = null; teclas.delete("Space"); };

for (const b of document.querySelectorAll("[data-key]")) {
  const k = b.dataset.key;
  b.onpointerdown = e => {
    if (!activo) return;
    e.preventDefault(); b.setPointerCapture(e.pointerId);
    if (k === "Arma") juego.cambiar(juego.arma + 1);
    else { teclas.add(k); juego.accion(k); if (k === "Space") juego.disparar(); }
  };
  b.onpointerup = b.onpointercancel = () => teclas.delete(k);
}

// ============================================================================
// UTILIDADES DE DIBUJO 2D (7 ARMAS DETALLADAS, MARTILLO, ICONOS Y HUD PROCESSING)
// ============================================================================
function quad2D(x1, y1, x2, y2, x3, y3, x4, y4) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath(); ctx.fill();
}

function rectRedondeado(x, y, w, h, r = 4) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
}

function dibujarCanon2D(x, y, w, h, detalle) {
  ctx.fillStyle = "#25262D"; ctx.fillRect(x - w / 2, y, w, h);
  ctx.fillStyle = "#72747D"; ctx.fillRect(x - w / 2, y, w, 5); ctx.fillRect(x - w / 2 + 2, y + 8, 2, h - 12);
  ctx.fillStyle = "#101116"; ctx.fillRect(x - w * 0.27, y + 5, w * 0.54, 6);
  ctx.fillStyle = detalle;   ctx.fillRect(x - 2, y + 15, 4, 9);
}

// Dibuja con exactitud las 7 armas detalladas de Motor_Interfaz.pde (dibujarArsenal)
function dibujarArmaDetallada(j, w, h) {
  const esc = Math.min(w / 1040, h / 660) * 1.02;
  if (j.martillo > 0) {
    const fase = 1 - j.martillo / (j.comboMartillo === 3 ? 0.44 : 0.29);
    ctx.save();
    ctx.translate(w * 0.61 + Math.cos(fase * Math.PI) * 90 * esc, h + 22 * esc - Math.sin(fase * Math.PI) * 60 * esc);
    ctx.rotate(-0.22 - Math.sin(fase * Math.PI) * 0.98);
    ctx.scale(esc, esc);
    ctx.fillStyle = "#695547"; ctx.fillRect(-12, -189, 24, 207);
    ctx.fillStyle = "#A99E93"; ctx.fillRect(-8, -195, 8, 207);
    ctx.fillStyle = "#2D2E35"; ctx.fillRect(-38, -226, 85, 46);
    ctx.fillStyle = "#888B97"; ctx.fillRect(-33, -224, 74, 8);
    ctx.fillStyle = "#91E6FF"; ctx.fillRect(-38, -217, 9, 32);
    ctx.fillStyle = "#5B4545"; for (let i = 0; i < 5; i++) ctx.fillRect(-12, -68 + i * 12, 24, 6);
    ctx.restore();
    return;
  }

  const tipo = j.arma, a = ANCHOS_ARMA[tipo], y = -LARGOS_ARMA[tipo], acento = COLORES_ARMA[tipo];
  const disparo = j.flash / 0.10;
  const recarga = j.recarga > 0 ? Math.sin(Math.PI * j.recarga / 0.95) : 0;
  const seg = j.fija ? j.miraX * 0.5 : 0;
  const carga = j.cargadores[tipo] / ARMAS[tipo][1];

  ctx.save();
  ctx.translate(w * 0.5 + (Math.sin(j.pasos * 0.5) * 7 + recarga * 45 + seg * 97) * esc,
    h + (3 + Math.abs(Math.sin(j.pasos)) * 6 + disparo * 25 + recarga * 126) * esc);
  ctx.rotate(recarga * 0.34 + seg * 0.20);
  ctx.scale(esc, esc);

  // Guanteletes tácticos a ambos lados
  for (const lado of [-1, 1]) {
    ctx.save(); ctx.scale(lado, 1);
    ctx.fillStyle = "#17171E"; quad2D(127, 0, a * 0.64, -92, 17, -75, 19, 0);
    ctx.fillStyle = "#3C3C42"; quad2D(112, 0, a * 0.69, -54, 33, -43, 42, 0);
    ctx.fillStyle = "#635251"; quad2D(a * 0.75, -54, a * 0.63, -93, 14, -94, 14, -49);
    ctx.fillStyle = "#8F7770"; ctx.fillRect(a * 0.52, -82, 8, 15);
    ctx.fillStyle = "#28282F"; for (let i = 0; i < 3; i++) ctx.fillRect(a * 0.50, -83 + i * 8, 14, 2);
    ctx.restore();
  }
  ctx.fillStyle = "#121217"; quad2D(-a * 0.67, 0, -a * 0.42, y + 21, a * 0.42, y + 21, a * 0.67, 0);
  ctx.fillStyle = "#35373F"; quad2D(-a * 0.49, -12, -a * 0.29, y + 19, a * 0.29, y + 19, a * 0.49, -12);
  ctx.fillStyle = "#66666C"; quad2D(-a * 0.43, -14, -a * 0.28, y + 21, -a * 0.23, y + 21, -a * 0.37, -14);

  if (tipo === 1) {
    dibujarCanon2D(-13, y, 19, 52, acento); dibujarCanon2D(13, y, 19, 52, acento);
    ctx.fillStyle = "#6A3D2A"; ctx.fillRect(-27, y + 45, 54, 47);
    ctx.fillStyle = "#A16442"; for (let i = 0; i < 6; i++) ctx.fillRect(-24, y + 50 + i * 6, 48, 2);
  } else if (tipo === 4) {
    dibujarCanon2D(0, y + 14, 22, 51, acento);
    for (const lado of [-1, 1]) {
      ctx.fillStyle = "#494358"; quad2D(lado * 13, y + 77, lado * 41, y - 5, lado * 53, y, lado * 39, y + 89);
      ctx.fillStyle = acento; for (let i = 0; i < 4; i++) ctx.fillRect(lado * (34 - i * 2) - 5, y + 8 + i * 14, 10, 3);
    }
  } else if (tipo === 5) {
    dibujarCanon2D(0, y, 32, 45, acento);
    ctx.fillStyle = "#535C4A"; ctx.fillRect(-29, y + 39, 58, 61);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 === 0 ? "#939679" : "#34383A"; ctx.fillRect(-26, y + 43 + i * 8, 52, 3); }
  } else if (tipo === 6) {
    dibujarCanon2D(0, y, 57, 68, acento);
    ctx.fillStyle = "#4C3338"; quad2D(-43, y + 66, -23, y + 22, 23, y + 22, 43, y + 66);
    ctx.fillStyle = "#F8855F"; ctx.fillRect(-16, y + 51, 32, 2); ctx.fillRect(-9, y + 57, 18, 4);
    for (let i = -2; i <= 2; i++) { ctx.fillStyle = i === 0 ? "#FFE4A9" : "#992E46"; ctx.fillRect(i * 11 - 3, y + 72, 6, 38); }
  } else {
    dibujarCanon2D(0, y, tipo === 3 ? 19 : 30, tipo === 3 ? 76 : 52, acento);
    if (tipo === 3) { ctx.fillStyle = "#17151B"; ctx.fillRect(-23, y + 70, 46, 33); ctx.fillStyle = acento; ctx.fillRect(-16, y + 73, 32, 3); }
  }

  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = "#23242B"; ctx.fillRect(-a * 0.23, -45 - i * 8, a * 0.46, 4);
    ctx.fillStyle = "#6D6264"; ctx.fillRect(-a * 0.29, -45 - i * 8, 2, 4);
  }
  ctx.fillStyle = "#15161C"; ctx.fillRect(-a * 0.27, -31, a * 0.54, 12);
  ctx.fillStyle = acento;    ctx.fillRect(-a * 0.22, -27, a * 0.44 * carga, 3);

  if (disparo > 0.45) {
    ctx.fillStyle = tipo >= 2 ? acento : "#FFC47C";
    const p = tipo === 4 ? 18 : 0;
    quad2D(-29, y, -8, y - 13, -p, y - 53, 16, y - 11);
    quad2D(30, y - 12, 12, y - 2, 0, y + 9, -12, y - 9);
    ctx.fillStyle = "#FFF0D6"; ctx.fillRect(-6, y - 19, 12, 21);
  }
  ctx.restore();
}

// Icono vectorial pequeño de cada una de las 7 armas para la barra inferior derecha
function dibujarIconoArma(i, x, y, activoArma) {
  ctx.fillStyle = activoArma ? COLORES_ARMA[i] : "#686B74";
  ctx.fillRect(x - 10, y - 3, 18 + (i > 1 ? 4 : 0), 4);
  ctx.fillRect(x - 8, y + 1, 5, 6);
  if (i === 1) ctx.fillRect(x - 4, y - 5, 14, 2);
  if (i === 4) { ctx.fillRect(x + 2, y - 7, 3, 12); }
  if (i === 6) { ctx.fillRect(x - 7, y - 5, 14, 8); }
}

// Minimapa táctico 2D con pulso naranja de Sonda (H) y triángulo jugador rotatorio
function dibujarMinimapa2D(j, w) {
  const cols = j.nivel.plano[0].length, filas = j.nivel.plano.length;
  const s = Math.min(132 / cols, 119 / filas);
  const ox = w - 28 - cols * s, oy = 24, pad = 9;

  ctx.fillStyle = "rgba(14, 23, 37, 0.89)";
  rectRedondeado(ox - pad, oy - pad, cols * s + pad * 2, filas * s + pad * 2, 4);

  for (let f = 0; f < filas; f++) {
    for (let c = 0; c < cols; c++) {
      const tile = j.nivel.plano[f][c];
      ctx.fillStyle = tile === "|" ? (j.puerta ? "#75E3B2" : "#FF6475")
        : "#xmdsg".includes(tile) ? "#202D43" : "#43556A";
      ctx.fillRect(ox + c * s, oy + f * s, s - 0.55, s - 0.55);
    }
  }
  // Muebles en el minimapa
  ctx.fillStyle = "#555247";
  for (const m of j.nivel.muebles) ctx.fillRect(ox + m.x * s, oy + m.z * s, s * 0.8, s * 0.8);

  // Objetivos + Pulso de Sonda H
  for (const k of j.destinos()) {
    const p = j.puntos[k];
    if (j.ecoHasta > j.reloj) {
      const pulso = 9 + Math.sin(j.reloj * 8) * 4;
      ctx.fillStyle = "rgba(230, 178, 130, 0.55)";
      ctx.beginPath(); ctx.arc(ox + (p.x + 0.5) * s, oy + (p.z + 0.5) * s, pulso * 0.65, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#E6B282";
    ctx.fillRect(ox + p.x * s, oy + p.z * s, s, s);
  }
  // Puesto fijo
  if (j.puerta) {
    ctx.fillStyle = "#F48183";
    ctx.fillRect(ox + j.puntos.PUESTO.x * s, oy + j.puntos.PUESTO.z * s, s, s);
  }
  // Triángulo jugador rotatorio
  ctx.save();
  ctx.translate(ox + (j.x + 0.5) * s, oy + (j.z + 0.5) * s);
  ctx.rotate(-j.yaw);
  ctx.fillStyle = "#9AF2E0";
  ctx.beginPath(); ctx.moveTo(0, 4.2); ctx.lineTo(-4, -4); ctx.lineTo(4, -4); ctx.closePath(); ctx.fill();
  ctx.restore();

  // Panel de Puntuación y Combo debajo del minimapa (igual a Motor_Interfaz.pde)
  const py = oy + filas * s + pad + 8;
  ctx.fillStyle = "rgba(11, 17, 28, 0.84)";
  rectRedondeado(w - 204, py, 184, j.combo > 1 ? 62 : 40, 4);
  ctx.fillStyle = "#EEE4D9"; ctx.font = "700 14px Consolas, monospace"; ctx.textAlign = "left";
  ctx.fillText(String(j.puntosJuego).padStart(6, "0") + "  PTS", w - 188, py + 25);
  if (j.combo > 1) {
    ctx.fillStyle = "#E6B282";
    ctx.fillText("COMBO  ×" + j.combo, w - 188, py + 45);
    ctx.fillRect(w - 188, py + 52, 150 * (j.ventanaCombo / 3.6), 3);
  }
}

// Pantalla completa de Inventario (I) igual a Processing
function dibujarInventarioOverlay(j, w, h) {
  ctx.fillStyle = "#10131A"; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#64B5ED"; ctx.fillRect(55, 62, 5, Math.min(510, h - 120));
  ctx.fillStyle = "#A0B0C0"; ctx.font = "700 14px Segoe UI, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("CENTRAL   /   EQUIPO DE CAMPO", 82, 88);
  ctx.fillStyle = "#EEE4D9"; ctx.font = "900 52px Impact, Segoe UI, sans-serif";
  ctx.fillText("INVENTARIO", 80, 152);
  ctx.font = "600 17px Segoe UI, sans-serif";
  ctx.fillText("HERRAMIENTAS", 82, 208);
  ctx.fillStyle = "#C8D0D8";
  ctx.fillText("Q   Martillo de arco", 82, 244);
  ctx.fillText("H   Sonda de inducción", 82, 274);
  ctx.fillText("F   Emisor de parry", 82, 304);
  ctx.fillStyle = j.cfg.acento;
  ctx.fillText("COMPONENTE   /   SECTOR 0" + (j.indice + 1), 82, 376);
  ctx.fillStyle = "#EEE4D9";
  ctx.fillText(j.cfg.pieza + "   ·   " + (j.fase === "buscar" ? "Por localizar" : "En inventario"), 82, 408);
  ctx.fillStyle = "#9BA5B0"; ctx.font = "14px Segoe UI, sans-serif";
  ctx.fillText(j.objetivo(), 82, 436);
  ctx.fillText("Saltos: " + j.saltos + "   ·   Bajas: " + j.bajas + "   ·   Puntos: " + j.puntosJuego, 82, 464);

  // Lista de las 7 armas a la derecha
  const rx = Math.max(430, w * 0.48);
  for (let i = 0; i < ARMAS.length; i++) {
    const y = 115 + i * 64;
    const act = i === j.arma;
    ctx.fillStyle = act ? "rgba(42, 56, 74, 0.9)" : "rgba(22, 28, 38, 0.85)";
    rectRedondeado(rx, y, Math.min(440, w - rx - 45), 52, 5);
    if (act) { ctx.fillStyle = COLORES_ARMA[i]; ctx.fillRect(rx, y, 4, 52); }
    dibujarIconoArma(i, rx + 32, y + 26, j.disponibles[i]);
    ctx.fillStyle = j.disponibles[i] ? "#EEE4D9" : "#666C75";
    ctx.font = "700 16px Segoe UI, sans-serif";
    ctx.fillText((i + 1) + "   " + ARMAS[i][0], rx + 64, y + 32);
    ctx.textAlign = "right";
    ctx.font = "600 15px Consolas, monospace";
    ctx.fillText(j.cargadores[i] + " / " + j.reserva[i], rx + Math.min(440, w - rx - 45) - 20, y + 32);
    ctx.textAlign = "left";
  }
  ctx.fillStyle = "#8C98A6"; ctx.font = "13px Segoe UI, sans-serif";
  ctx.fillText("1–7 Equipar arma   ·   I / Esc Volver", 82, h - 32);
}

// Panel de Ajuste en Vivo (F2) igual a Processing
function dibujarBalanceOverlay(w, h) {
  ctx.fillStyle = "rgba(8, 11, 16, 0.72)"; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(13, 16, 20, 0.96)"; rectRedondeado(25, 53, 462, 440, 5);
  ctx.fillStyle = "#F1B47F"; ctx.fillRect(25, 53, 462, 3);
  ctx.fillStyle = "#EEE4D9"; ctx.font = "800 26px Segoe UI, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("AJUSTE EN VIVO", 44, 98);
  ctx.fillStyle = "#9AA4B0"; ctx.font = "13px Segoe UI, sans-serif";
  ctx.fillText("↑↓ Elegir   ←→ / Clic Cambiar   F2 / Esc Volver", 44, 124);

  PARAM_BALANCE.forEach((p, i) => {
    const y = 153 + i * 47;
    ctx.fillStyle = i === filaBalance ? "rgba(56, 70, 86, 0.9)" : "rgba(24, 30, 38, 0.85)";
    rectRedondeado(40, y, 432, 39, 4);
    ctx.fillStyle = "#EEE4D9"; ctx.font = "600 14px Segoe UI, sans-serif";
    ctx.fillText(p.etiqueta, 54, y + 25);
    ctx.textAlign = "right"; ctx.font = "700 14px Consolas, monospace";
    ctx.fillStyle = "#F1B47F";
    ctx.fillText("−   " + AJUSTES[p.clave] + p.unidad + "   +", 456, y + 25);
    ctx.textAlign = "left";
  });

  ctx.fillStyle = "#E6B282"; rectRedondeado(40, 412, 432, 36, 4);
  ctx.fillStyle = "#14161A"; ctx.font = "700 14px Segoe UI, sans-serif";
  ctx.fillText("F8   Restaurar valores iniciales", 54, 435);
}

// ============================================================================
// HUD 2D PRINCIPAL EN PARTIDA (Replica 1:1 a HUD.hud() de Motor_Interfaz.pde)
// ============================================================================
function hud(j) {
  const w = innerWidth, h = innerHeight;
  if (visor.width !== w || visor.height !== h) { visor.width = w; visor.height = h; }
  ctx.clearRect(0, 0, w, h);

  if (vistaOverlay === "inventario") { dibujarInventarioOverlay(j, w, h); return; }
  if (vistaOverlay === "balance") { dibujarBalanceOverlay(w, h); return; }

  // 1. Viñeta oscura, hexágonos del Campo Azul en bordes y líneas de impulso
  if (AJUSTES.BORDES) {
    const grad = ctx.createRadialGradient(w / 2, h / 2, h * 0.22, w / 2, h / 2, Math.max(w, h) * 0.66);
    grad.addColorStop(0, "transparent"); grad.addColorStop(1, "rgba(7, 5, 11, 0.62)");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);

    if (j.escudo >= 2 || j.bloqueo > 0) {
      const aHex = j.bloqueo > 0 ? Math.min(0.55, j.bloqueo * 0.45) : 0.12;
      ctx.strokeStyle = `rgba(56, 152, 255, ${aHex})`; ctx.lineWidth = 2;
      for (const lado of [0, 1]) {
        for (let i = 0; i < 7; i++) {
          const hx = lado === 0 ? 3 : w - 3, hy = 110 + i * 56;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const px = hx + Math.cos(k * Math.PI / 3) * 21, py = hy + Math.sin(k * Math.PI / 3) * 31;
            if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath(); ctx.stroke();
        }
      }
    }
  }
  if (j.impulso > 0) {
    ctx.strokeStyle = `rgba(170, 232, 255, ${(j.impulso / 0.19) * 0.65})`; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16, borde = 0.78 + (i * 13 % 9) * 0.012;
      ctx.moveTo(w / 2 + Math.cos(a) * w * 0.5 * borde, h / 2 + Math.sin(a) * h * 0.5 * borde);
      ctx.lineTo(w / 2 + Math.cos(a) * w * 0.52, h / 2 + Math.sin(a) * h * 0.52);
    }
    ctx.stroke();
  }

  // 2. Lluvia en Azotea (Sector 3)
  if (AJUSTES.LLUVIA && j.indice === 2) {
    ctx.strokeStyle = "rgba(172, 189, 204, 0.38)"; ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 85; i++) {
      const rx = (i * 73 + j.reloj * 38) % w, ry = (i * 97 + j.reloj * 340) % h;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry - 14);
    }
    ctx.stroke();
  }

  // 3. Arma 2D detallada (o Martillo) en primera persona
  if (AJUSTES.MOSTRAR_ARMA && AJUSTES.ARMAS_DE_FUEGO && ((AJUSTES.MODO_CAMARA || 0) === 0 || j.fija)) {
    dibujarArmaDetallada(j, w, h);
  }

  // 4. Destellos de parry / daño en pantalla
  if (j.herida > 0 || j.parry > 0) {
    ctx.fillStyle = j.parry > 0 ? "rgba(64, 151, 255, 0.14)" : `rgba(255, 69, 84, ${j.herida * 0.9})`;
    ctx.fillRect(0, 0, w, h);
  }

  // 5. Panel superior izquierdo: Sector + Misión
  ctx.fillStyle = "rgba(11, 17, 28, 0.84)"; rectRedondeado(20, 19, 369, 72, 5);
  ctx.fillStyle = j.cfg.acento; ctx.fillRect(20, 19, 4, 72);
  ctx.font = "700 13px Segoe UI, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("0" + (j.indice + 1) + "  /  " + j.cfg.nombre, 38, 43);
  ctx.fillStyle = "#EEE4D9"; ctx.font = "600 15.5px Segoe UI, sans-serif";
  ctx.fillText(j.objetivo(), 38, 69);

  // 6. Minimapa 2D + Puntuación y Combo
  if (AJUSTES.MINIMAPA) dibujarMinimapa2D(j, w);

  // 7. Banner central de título (ej. SECTOR 1 — Arsenal de la Revuelta)
  if (j.tiempoTitulo > 0) {
    const aTit = Math.min(1, j.tiempoTitulo * 1.4);
    ctx.save(); ctx.globalAlpha = aTit;
    ctx.fillStyle = "rgba(11, 17, 28, 0.78)"; rectRedondeado(w / 2 - 220, h * 0.24, 440, 62, 5);
    ctx.fillStyle = j.cfg.acento; ctx.fillRect(w / 2 - 220, h * 0.24, 440, 2);
    ctx.fillStyle = "#EEE4D9"; ctx.font = "800 20px Segoe UI, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(j.titulo, w / 2, h * 0.24 + 29);
    ctx.fillStyle = "#C9C0B5"; ctx.font = "13.5px Segoe UI, sans-serif";
    ctx.fillText(j.subtitulo, w / 2, h * 0.24 + 50);
    ctx.restore();
  }

  // 8. Retícula central, arco de parry y marcas de impacto
  const cx = (1 + (j.fija ? j.miraX : 0)) * w / 2, cy = (1 - (j.fija ? j.miraY : 0)) * h / 2;
  ctx.strokeStyle = j.parry > 0 ? "#65EFFF" : "#F4E8CC"; ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    ctx.moveTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5);
    ctx.lineTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12);
  }
  ctx.stroke();
  ctx.strokeStyle = j.parry > 0 ? "rgba(101, 239, 255, 0.9)" : "rgba(116, 174, 214, 0.45)";
  ctx.beginPath(); ctx.arc(cx, cy, 19, -Math.PI * 0.72, -Math.PI * 0.28); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 19, Math.PI * 0.28, Math.PI * 0.72); ctx.stroke();

  if (j.impacto > 0) {
    ctx.strokeStyle = j.eliminacion ? "#FF5C6C" : "#FFF1D0"; ctx.lineWidth = 2;
    ctx.beginPath();
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { ctx.moveTo(cx + sx * 7, cy + sy * 7); ctx.lineTo(cx + sx * 14, cy + sy * 14); }
    ctx.stroke();
  }
  if (j.tiempoEvento > 0) {
    ctx.fillStyle = j.evento === "PARRY" ? "#7BF4FF" : "#FFE0A3";
    ctx.font = "800 15px Segoe UI, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(j.evento, cx, cy - 28);
  }
  if (j.contraHasta > j.reloj) {
    ctx.fillStyle = "#A5DFFF"; ctx.font = "700 14px Segoe UI, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("Q   CONTRAGOLPE", cx, cy + 44);
  }
  const cerca = j.destinos().some(k => distancia(j, j.puntos[k]) < 1.15);
  const msg = j.avisoHasta > j.reloj ? j.aviso : cerca ? "E · Usar / Activar" : j.fija ? "Puesto fijo · Apunta y dispara · E para moverte" : "";
  if (msg) {
    ctx.fillStyle = "rgba(10, 15, 22, 0.78)"; rectRedondeado(w / 2 - 190, h - 165, 380, 30, 4);
    ctx.fillStyle = "#EEE4D9"; ctx.font = "600 13.5px Segoe UI, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(msg, w / 2, h - 145);
  }

  // 9. Panel inferior izquierdo: VIDA, CAMPO AZUL, F PARRY LISTO, SHIFT IMPULSO
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(11, 17, 28, 0.86)"; rectRedondeado(20, h - 125, 260, 105, 5);
  ctx.fillStyle = "#EEE4D9"; ctx.font = "700 15px Segoe UI, sans-serif";
  ctx.fillText("VIDA  " + Math.ceil(Math.max(0, j.salud)), 35, h - 102);
  ctx.fillStyle = "#1E2634"; rectRedondeado(35, h - 94, 230, 7, 2);
  ctx.fillStyle = j.salud < 30 ? "#FF5C6C" : "#75E3B2"; rectRedondeado(35, h - 94, 230 * limitar(j.salud / 100, 0, 1), 7, 2);

  ctx.font = "600 11.5px Segoe UI, sans-serif";
  ctx.fillStyle = j.escudo >= 2 ? "#A7FFE5" : "#8C98A8"; ctx.fillText("CAMPO AZUL", 35, h - 71);
  ctx.fillStyle = "#1E2634"; rectRedondeado(130, h - 77, 135, 5, 2);
  ctx.fillStyle = "#5AD8F5"; rectRedondeado(130, h - 77, 135 * limitar(j.escudo / 100, 0, 1), 5, 2);

  const cargaParry = 1 - limitar(j.parryEspera / 0.62, 0, 1);
  ctx.fillStyle = cargaParry >= 1 ? "#F5D48A" : "#8C98A8";
  ctx.fillText(cargaParry >= 1 ? "F PARRY LISTO" : "F PARRY", 35, h - 52);
  ctx.fillStyle = "#1E2634"; rectRedondeado(130, h - 58, 135, 5, 2);
  ctx.fillStyle = "#E6B282"; rectRedondeado(130, h - 58, 135 * cargaParry, 5, 2);

  const cargaImp = j.fija ? 0 : 1 - limitar(j.impulsoEspera / 0.66, 0, 1);
  ctx.fillStyle = cargaImp >= 1 ? "#9DEAF7" : "#8C98A8"; ctx.fillText("SHIFT IMPULSO", 35, h - 33);
  ctx.fillStyle = "#1E2634"; rectRedondeado(130, h - 39, 135, 5, 2);
  ctx.fillStyle = "#76CBE6"; rectRedondeado(130, h - 39, 135 * cargaImp, 5, 2);

  // 10. Panel inferior derecho: Arma activa, Munición y Selector visual 1..7
  const pw = 310, px = w - pw - 20, py = h - 102;
  ctx.fillStyle = "rgba(11, 17, 28, 0.86)"; rectRedondeado(px, py, pw, 82, 5);
  ctx.fillStyle = "#EEE4D9"; ctx.font = "700 15px Segoe UI, sans-serif";
  ctx.fillText(ARMAS[j.arma][0], px + 14, py + 23);
  ctx.textAlign = "right"; ctx.font = "700 15px Consolas, monospace";
  ctx.fillText(j.recarga > 0 ? "RECARGANDO" : String(j.cargadores[j.arma]).padStart(2, "0") + " / " + j.reserva[j.arma], px + pw - 14, py + 23);
  ctx.textAlign = "center";
  for (let i = 0; i < 7; i++) {
    const sx = px + 12 + i * 41, sy = py + 34;
    ctx.fillStyle = i === j.arma ? "rgba(68, 56, 62, 0.92)" : "rgba(22, 30, 42, 0.85)";
    rectRedondeado(sx, sy, 37, 38, 3);
    if (i === j.arma) { ctx.fillStyle = COLORES_ARMA[i]; ctx.fillRect(sx, sy + 35, 37, 3); }
    dibujarIconoArma(i, sx + 18, sy + 15, j.disponibles[i]);
    ctx.fillStyle = i === j.arma ? "#FFF" : "#7E8999"; ctx.font = "600 10.5px Consolas, monospace";
    ctx.fillText(String(i + 1), sx + 18, sy + 32);
  }
}

function cuadro(t) {
  const dt = Math.min(0.05, Math.max(0, (t - ultimo) / 1000));
  controlesWeb.actualizar(dt, juego, activo, {
    onPausa: pausa,
    onConfirmar: () => {
      if (!panel.open && !$("portada").hidden) $("iniciar").click();
      else if ($("seguir")) $("seguir").click();
      else if ($("otra")) $("otra").click();
    },
    onVolver: () => { if (panel.open) $("cerrar").click(); else if (vistaOverlay) alternarOverlay(vistaOverlay); }
  });

  if (juego && !$("juego").hidden) {
    if (activo) {
      juego.actualizar(dt);
      escena.cuadro(juego);
      if (juego.fin) terminar();
    } else if (vistaOverlay) {
      escena.cuadro(juego);
    }
    hud(juego);
  }
  ultimo = t;
  requestAnimationFrame(cuadro);
}

requestAnimationFrame(cuadro);
