// ============================================================================
// MOTOR DE INTERFAZ Y HUD 2D 1:1 CON Motor_Interfaz.pde (Processing 4)
// ============================================================================
// Dibuja en el mismo lienzo 2D todas las pantallas originales de Processing:
//   - MENU       (portada-rito, partículas, Impact "TURNO CERO", EMPEZAR / AJUSTES)
//   - AJUSTES    (Luz ambiental, Movimiento de cámara, Sonido)
//   - INVENTARIO (Herramientas, Componente de sector, Saltos y 7 armas con iconos)
//   - EDICION    (Ajuste en vivo F2 con 6 parámetros, F5 Leer y F8 Restaurar)
//   - PAUSA / VICTORIA / DERROTA (superpuestos sobre la escena 3D igual que cierre())
//   - HUD 2D     (misión, minimapa completo, PTS+COMBO, barra de Jefe + Expuesto,
//                 anuncios, mira con sombra, anillos de guardia/parry, [E] usar,
//                 panel de vida/campo azul/parry/impulso y 7 armas detalladas)

const $ = id => document.getElementById(id);
const panel = $("panel"), contenido = $("contenido"), barraWeb = $("barraWeb");
const mundoCanvas = $("mundo"), visor = $("visor"), ctx = visor.getContext("2d");

let escena = null;
let juego = null;
let estado = MENU;
let volverDesdeAjustes = MENU;
let volverDesdeEdicion = MENU;
let opcionAjustes = 0;
let filaBalance = 0;
let iniciarPendiente = false;
let ultimo = performance.now();
let toque = null;

// Coordenadas del cursor en el espacio virtual (1040x660 base)
let ratonVX = 0, ratonVY = 0, escalaUI = 1, anchoUI = 1040, altoUI = 660;

// Recursos gráficos 2D de Processing: portada y chapa de acero (de muestras.png)
const imgPortada = new Image();
imgPortada.src = "portada.png";

const canvasAcero = document.createElement("canvas");
canvasAcero.width = canvasAcero.height = 160;
let aceroListo = false;
{
  const imMuestras = new Image();
  imMuestras.onload = () => {
    if (imMuestras.width >= 480 && imMuestras.height >= 320) {
      const c = canvasAcero.getContext("2d");
      c.drawImage(imMuestras, 320, 160, 160, 160, 0, 0, 160, 160);
      aceroListo = true;
    }
  };
  imMuestras.src = "materiales/muestras.png";
}

// Viñeta idéntica a HUD.crearSombra() (160x100 con grano sutil)
const canvasVigneta = (() => {
  const c = document.createElement("canvas");
  c.width = 160; c.height = 100;
  const g = c.getContext("2d"), img = g.createImageData(160, 100);
  for (let y = 0; y < 100; y++) {
    for (let x = 0; x < 160; x++) {
      const dx = (x - 80) / 80, dy = (y - 50) / 50;
      const borde = limitar((dx * dx + dy * dy - 0.38) * 75, 0, 115);
      const idx = (y * 160 + x) * 4;
      img.data[idx] = 11; img.data[idx + 1] = 4; img.data[idx + 2] = 11;
      img.data[idx + 3] = Math.min(255, Math.round(borde + ((x * 13) ^ (y * 17)) % 5));
    }
  }
  g.putImageData(img, 0, 0);
  return c;
})();

// Iconos pixel-art exactos de las 7 armas (Motor_Interfaz.pde líneas 184-192)
const ICONOS_ARMA = [
  ["11111111000000", "11111111100000", "01110000000000", "01111100000000", "01110000000000", "11100000000000"],
  ["00011111111110", "11111111111111", "11111111111100", "11110011100000", "01100000000000", "11000000000000"],
  ["00000111100000", "00111111111110", "11111111111111", "11011101110000", "00011001000000", "00110000000000"],
  ["00000011100000", "00111111111111", "11111111111000", "11001100110000", "00011000000000", "00100000000000"],
  ["00111000111000", "00011111101110", "11111111100011", "11011111101110", "00011000111000", "00110000000000"],
  ["00011100111100", "01111111111111", "11111111111000", "11011111100000", "00011000100000", "00110000000000"],
  ["00000111111100", "00111111111111", "11111100001111", "11111100001111", "00111111111100", "01100010000000"]
];

const TONO_PAPEL = "#EEE4D9", TONO_GRIS = "#BBB3AD", TONO_NARANJA = "#E6B282", TONO_FONDO = "#19161C";

// Preferencias persistentes (equivalente a ajustes.json en Processing)
function cargarPreferencias() {
  try {
    const raw = localStorage.getItem("turnoCero_ajustes");
    if (!raw) return;
    const cfg = JSON.parse(raw);
    if (typeof cfg.brillo === "number") AJUSTES.BRILLO_ESCENA = 12 * limitar(Math.round(cfg.brillo / 12), 0, 3);
    if (typeof cfg.estable === "boolean") AJUSTES.CAMARA_ESTABLE = cfg.estable;
    if (typeof cfg.silencio === "boolean") {
      audio.silencio = cfg.silencio;
      AJUSTES.SONIDO = !cfg.silencio;
    }
  } catch {}
}

function guardarPreferencias() {
  try {
    localStorage.setItem("turnoCero_ajustes", JSON.stringify({
      brillo: AJUSTES.BRILLO_ESCENA,
      estable: AJUSTES.CAMARA_ESTABLE,
      silencio: audio.silencio
    }));
  } catch {}
}

cargarPreferencias();
$("sector").value = String(limitar(AJUSTES.NIVEL_INICIAL, 1, 3) - 1);
$("sector").onchange = e => {
  AJUSTES.NIVEL_INICIAL = Number(e.target.value) + 1;
  if (estado === MENU) nuevaPartida();
};

// Inicialización de escena y partida en estado MENU igual a Partida.iniciar()
function asegurarEscena() {
  if (!escena) escena = new Escena(mundoCanvas);
}

function nuevaPartida() {
  asegurarEscena();
  const idx = limitar((Number($("sector").value) || 0), 0, 2);
  juego = new Partida(idx);
  juego.onNivelCargado = p => escena.cargar(p);
  escena.cargar(juego);
}

try {
  nuevaPartida();
} catch (err) {
  abrirModal("Compatibilidad WebGL", `<p>${err.message}</p>`);
}

function cambiarEstado(nuevo) {
  estado = nuevo;
  teclas.clear();
  if (juego) juego.disparoRaton = false;
  if (estado !== JUEGO) controlesWeb.liberarRaton();
  barraWeb.style.display = estado === MENU ? "flex" : "none";
  const esTactil = matchMedia("(pointer: coarse)").matches;
  $("tactil").hidden = !(esTactil && estado === JUEGO);
}

cambiarEstado(MENU);

function procesarInicio() {
  if (!iniciarPendiente) return;
  iniciarPendiente = false;
  audio.asegurarContexto();
  if (estado === DERROTA || estado === VICTORIA || !juego) nuevaPartida();
  if (estado !== JUEGO) cambiarEstado(JUEGO);
}

function abrirAjustes() {
  iniciarPendiente = false;
  volverDesdeAjustes = estado;
  cambiarEstado(AJUSTES_PANTALLA);
}

function alternarPanelBalance() {
  iniciarPendiente = false;
  if (estado === EDICION) cambiarEstado(volverDesdeEdicion);
  else if (estado === JUEGO || estado === MENU || estado === PAUSA) {
    volverDesdeEdicion = estado;
    cambiarEstado(EDICION);
  }
}

function manejarEscape() {
  if (panel.open) { panel.close(); return; }
  if (estado === EDICION) alternarPanelBalance();
  else if (estado === AJUSTES_PANTALLA) cambiarEstado(volverDesdeAjustes);
  else if (estado === JUEGO) cambiarEstado(PAUSA);
  else if (estado === PAUSA || estado === INVENTARIO) cambiarEstado(JUEGO);
}

// Modales secundarios exclusivos web (QR y descarga de entregables)
function abrirModal(titulo, html) {
  controlesWeb.liberarRaton();
  contenido.innerHTML = "<h2></h2>" + html;
  contenido.firstChild.textContent = titulo;
  if (!panel.open) panel.showModal();
}

$("cerrar").onclick = () => panel.close();
$("compartir").onclick = () => {
  abrirModal("Compartir el juego por QR", '<p id="nota"></p><canvas id="codigo" hidden></canvas><p><a id="guardar" hidden download="Turno-Cero-QR.png">Descargar QR en PNG</a></p>');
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
};

$("entregables").onclick = () => abrirModal("Entregables y Manuales", `
  <p>Esta edición WebGL es idéntica 1:1 a la versión de Processing 4. Aquí puedes abrir los manuales o descargar el paquete completo:</p>
  <p><a href="descargas/TurnoCero-CodigoFuente-y-Ejecutable.zip" download style="color:var(--oro)">⬇ Descargar Código Fuente Processing + Ejecutable Windows (.zip)</a></p>
  <p><a href="descargas/Manual-de-Usuario.pdf" target="_blank" style="color:var(--verde)">📘 Abrir Manual de Usuario (.pdf)</a></p>
  <p><a href="descargas/Manual-Tecnico.pdf" target="_blank" style="color:var(--verde)">🛠 Abrir Manual Técnico (.pdf)</a></p>`);

// ============================================================================
// UTILIDADES DE DIBUJO 2D ESTILO PROCESSING
// ============================================================================
function fuenteTexto(px, bold = false) {
  ctx.font = `${bold ? "700 " : ""}${px}px "Segoe UI", Arial, sans-serif`;
}

function fuenteTitulo(px) {
  ctx.font = `900 ${px}px Impact, "Arial Black", sans-serif`;
}

function rectRelleno(x, y, w, h, r = 0) {
  if (r <= 0) { ctx.fillRect(x, y, w, h); return; }
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function quad2D(x1, y1, x2, y2, x3, y3, x4, y4) {
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

function hexConAlfa(hex, alfa01) {
  const [r, g, b] = rgb(hex);
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${limitar(alfa01, 0, 1)})`;
}

function bandaMaterial(x, y, w, h) {
  if (aceroListo) {
    ctx.save();
    ctx.globalAlpha = 0.65;
    ctx.drawImage(canvasAcero, x, y, w, h);
    ctx.fillStyle = "rgba(146, 132, 116, 0.35)";
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  } else {
    ctx.fillStyle = "rgba(146, 132, 116, 0.55)";
    ctx.fillRect(x, y, w, h);
  }
}

function iconoArma(tipo, x, y, escala, tono) {
  ctx.fillStyle = tono;
  const pixeles = ICONOS_ARMA[tipo];
  for (let f = 0; f < pixeles.length; f++) {
    for (let c = 0; c < pixeles[f].length; c++) {
      if (pixeles[f][c] === "1") ctx.fillRect(x + c * escala, y + f * escala, escala, escala);
    }
  }
}

function sobreRect(x, y, w, h) {
  return ratonVX >= x && ratonVX <= x + w && ratonVY >= y && ratonVY <= y + h;
}

function offsetMenuX() { return Math.max(0, (anchoUI - 1040) * 0.5); }
function offsetMenuY() { return Math.max(0, (altoUI - 660) * 0.5); }

function botonX() { return estado === MENU ? 58 : anchoUI * 0.5 - 137; }
function botonY() { return estado === MENU ? offsetMenuY() + 428 : altoUI * 0.5 + 65; }
function botonAncho() { return estado === MENU ? 240 : 274; }
function opcionesX() { return estado === MENU ? 309 : anchoUI * 0.5 - 137; }
function opcionesY() { return estado === MENU ? offsetMenuY() + 428 : botonY() + 55; }

function dibujarBoton(frase, x, y, ancho) {
  ctx.fillStyle = sobreRect(x, y, ancho, 47) ? "#F7D4AC" : TONO_NARANJA;
  rectRelleno(x, y, ancho, 47, 3);
  ctx.fillStyle = TONO_FONDO;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  fuenteTexto(17, true);
  ctx.fillText(frase, x + ancho * 0.5, y + 23.5);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

// ============================================================================
// 1. ARMAS 2D EN PRIMERA PERSONA (dibujarArsenal + armaEnPantalla 1:1)
// ============================================================================
function dibujarCanon(x, y, w, h, detalle) {
  ctx.fillStyle = "#25262D"; rectRelleno(x - w * 0.5, y, w, h, 2);
  ctx.fillStyle = "#72747D"; ctx.fillRect(x - w * 0.5, y, w, 5); ctx.fillRect(x - w * 0.5 + 2, y + 8, 2, h - 12);
  ctx.fillStyle = "#101116"; ctx.fillRect(x - w * 0.27, y + 5, w * 0.54, 6);
  ctx.fillStyle = detalle;   ctx.fillRect(x - 2, y + 15, 4, 9);
}

function dibujarArsenal2D(tipo, disparo, carga) {
  const fila = ARMAS_CFG[tipo];
  const a = fila[12], y = -fila[13];
  const acento = AJUSTES.TINTE_ARMA_MANO || fila[11];

  for (const lado of [-1, 1]) {
    ctx.save();
    ctx.scale(lado, 1);
    ctx.fillStyle = "#17171E"; quad2D(127, 0, a * 0.64, -92, 17, -75, 19, 0);
    ctx.fillStyle = "#3C3C42"; quad2D(112, 0, a * 0.69, -54, 33, -43, 42, 0);
    ctx.fillStyle = "#635251"; quad2D(a * 0.75, -54, a * 0.63, -93, 14, -94, 14, -49);
    ctx.fillStyle = "#8F7770"; ctx.fillRect(a * 0.52, -82, 8, 15);
    ctx.fillStyle = "#28282F"; for (let i = 0; i < 3; i++) ctx.fillRect(a * 0.50, -83 + i * 8, 14, 2);
    ctx.restore();
  }

  ctx.fillStyle = "#121217"; quad2D(-a * 0.67, 0, -a * 0.42, y + 21, a * 0.42, y + 21, a * 0.67, 0);
  ctx.fillStyle = "#35373F"; quad2D(-a * 0.49, -12, -a * 0.29, y + 19, a * 0.29, y + 19, a * 0.49, -12);

  // Chapa metálica texturizada con arte.acero
  if (aceroListo) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-a * 0.49, -12); ctx.lineTo(-a * 0.29, y + 19);
    ctx.lineTo(a * 0.29, y + 19); ctx.lineTo(a * 0.49, -12);
    ctx.closePath();
    ctx.clip();
    ctx.globalAlpha = 0.55;
    ctx.drawImage(canvasAcero, -a * 0.5, y + 19, a, -y - 31);
    ctx.restore();
  }
  ctx.fillStyle = "#66666C"; quad2D(-a * 0.43, -14, -a * 0.28, y + 21, -a * 0.23, y + 21, -a * 0.37, -14);

  if (tipo === 1) {
    dibujarCanon(-13, y, 19, 52, acento);
    dibujarCanon(13, y, 19, 52, acento);
    ctx.fillStyle = "#6A3D2A"; rectRelleno(-27, y + 45, 54, 47, 3);
    ctx.fillStyle = "#A16442"; for (let i = 0; i < 6; i++) ctx.fillRect(-24, y + 50 + i * 6, 48, 2);
  } else if (tipo === 4) {
    dibujarCanon(0, y + 14, 22, 51, acento);
    for (const lado of [-1, 1]) {
      ctx.fillStyle = "#494358"; quad2D(lado * 13, y + 77, lado * 41, y - 5, lado * 53, y, lado * 39, y + 89);
      ctx.fillStyle = acento; for (let i = 0; i < 4; i++) ctx.fillRect(lado * (34 - i * 2) - 5, y + 8 + i * 14, 10, 3);
    }
  } else if (tipo === 5) {
    dibujarCanon(0, y, 32, 45, acento);
    ctx.fillStyle = "#535C4A"; rectRelleno(-29, y + 39, 58, 61, 3);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#939679" : "#34383A";
      ctx.fillRect(-26, y + 43 + i * 8, 52, 3);
    }
  } else if (tipo === 6) {
    dibujarCanon(0, y, 57, 68, acento);
    ctx.fillStyle = "#4C3338"; quad2D(-43, y + 66, -23, y + 22, 23, y + 22, 43, y + 66);
    ctx.fillStyle = "#F8855F"; ctx.fillRect(-16, y + 51, 32, 2); ctx.fillRect(-9, y + 57, 18, 4);
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = i === 0 ? "#FFE4A9" : "#992E46";
      ctx.fillRect(i * 11 - 3, y + 72, 6, 38);
    }
  } else {
    dibujarCanon(0, y, tipo === 3 ? 19 : 30, tipo === 3 ? 76 : 52, acento);
    if (tipo === 3) {
      ctx.fillStyle = "#17151B"; rectRelleno(-23, y + 70, 46, 33, 3);
      ctx.fillStyle = acento; ctx.fillRect(-16, y + 73, 32, 3);
    }
  }

  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = "#23242B"; ctx.fillRect(-a * 0.23, -45 - i * 8, a * 0.46, 4);
    ctx.fillStyle = "#6D6264"; ctx.fillRect(-a * 0.29, -45 - i * 8, 2, 4);
  }
  ctx.fillStyle = "#15161C"; ctx.fillRect(-a * 0.27, -31, a * 0.54, 12);
  ctx.fillStyle = acento;    ctx.fillRect(-a * 0.22, -27, a * 0.44 * carga, 3);

  if (disparo > 0.56) {
    ctx.fillStyle = tipo >= 2 ? acento : "#FFC47C";
    const p = tipo === 4 ? 18 : 0;
    quad2D(-29, y, -8, y - 13, -p, y - 53, 16, y - 11);
    quad2D(30, y - 12, 12, y - 2, 0, y + 9, -12, y - 9);
    ctx.fillStyle = "#FFF0D6"; ctx.fillRect(-6, y - 19, 12, 21);
  }
}

function dibujarArmaEnPantalla(j) {
  if (!AJUSTES.MOSTRAR_ARMA) return;
  if ((AJUSTES.MODO_CAMARA || 0) !== 0 && !j.nivel.puesto.activo) return;
  const jug = j.jugador;
  if (!AJUSTES.ARMAS_DE_FUEGO && jug.martillo <= 0) return;
  const escArma = Math.max(0.2, AJUSTES.ESCALA_ARMA_MANO || 1);

  if (jug.martillo > 0) {
    const fase = 1 - jug.martillo / (jug.comboMartillo === 3 ? 0.44 : 0.29);
    ctx.save();
    ctx.translate(anchoUI * 0.61 + Math.cos(fase * Math.PI) * 90, altoUI + 22 - Math.sin(fase * Math.PI) * 60);
    ctx.rotate(-0.22 - Math.sin(fase * Math.PI) * 0.98);
    ctx.scale(escArma, escArma);
    ctx.fillStyle = EFECTOS_2D.colorMartilloMango;  ctx.fillRect(-12, -189, 24, 207);
    ctx.fillStyle = EFECTOS_2D.colorMartilloFilo;   ctx.fillRect(-8, -195, 8, 207);
    ctx.fillStyle = EFECTOS_2D.colorMartilloCabeza; ctx.fillRect(-38, -226, 85, 46);
    ctx.fillStyle = "#888B97";                      ctx.fillRect(-33, -224, 74, 8);
    ctx.fillStyle = EFECTOS_2D.colorMartilloLuz;    ctx.fillRect(-38, -217, 9, 32);
    ctx.fillStyle = "#5B4545"; for (let i = 0; i < 5; i++) ctx.fillRect(-12, -68 + i * 12, 24, 6);
    ctx.restore();
    return;
  }

  const arma = jug.arma();
  const tipo = jug.seleccion;
  const disparo = Math.max(0, arma.espera - arma.cadencia + 0.13) / 0.13;
  const recarga = arma.recarga > 0 ? Math.sin((Math.PI * arma.recarga) / Math.max(0.01, arma.duracionRecarga)) : 0;
  const seguimiento = j.nivel.puesto.activo ? (j.nivel.puesto.miraX / escalaUI - anchoUI * 0.5) / anchoUI : 0;
  const mov = jug.movimiento;

  ctx.save();
  ctx.translate(
    anchoUI * 0.5 + Math.sin(mov.paso * 0.5) * 7 + recarga * 45 + seguimiento * 97,
    altoUI + 3 + Math.abs(Math.sin(mov.paso)) * 6 + disparo * 25 + recarga * 126
  );
  ctx.rotate(recarga * 0.34 + seguimiento * 0.20);
  ctx.scale(escArma, escArma);
  dibujarArsenal2D(tipo, disparo, arma.balas / arma.capacidad);
  ctx.restore();
}

// ============================================================================
// 2. HUD 2D COMPLETO Y MINIMAPA (HUD.hud + minimapa + panelArmas 1:1)
// ============================================================================
function dibujarMinimapa(j) {
  const mapa = j.nivel.mapa;
  const columnas = mapa.columnas, filas = mapa.filas;
  const s = Math.min(EFECTOS_2D.minimapaAnchoMax / columnas, EFECTOS_2D.minimapaAltoMax / filas);
  const x = anchoUI - EFECTOS_2D.minimapaMargenDerecho - columnas * s;
  const y = EFECTOS_2D.minimapaMargenSuperior;
  const pad = EFECTOS_2D.minimapaBordeFondo;

  ctx.fillStyle = hexConAlfa(EFECTOS_2D.minimapaColorFondo, EFECTOS_2D.minimapaOpacidadFondo);
  rectRelleno(x - pad, y - pad, columnas * s + pad * 2, filas * s + pad * 2, EFECTOS_2D.minimapaRadioEsquinas);

  for (let f = 0; f < filas; f++) {
    for (let c = 0; c < columnas; c++) {
      const tile = mapa.baldosa(c, f);
      if (tile === "|") {
        ctx.fillStyle = j.nivel.puertaAbierta ? EFECTOS_2D.minimapaColorPuertaAbierta : EFECTOS_2D.minimapaColorPuertaCerrada;
      } else if (mapa.casillaTieneMuebleSolido(c, f)) {
        ctx.fillStyle = EFECTOS_2D.minimapaColorMueble;
      } else if (mapa.alturaBloque(tile) > 0) {
        ctx.fillStyle = EFECTOS_2D.minimapaColorMuro;
      } else {
        ctx.fillStyle = EFECTOS_2D.minimapaColorSuelo;
      }
      ctx.fillRect(x + c * s, y + f * s, s - EFECTOS_2D.minimapaSeparacionCeldas, s - EFECTOS_2D.minimapaSeparacionCeldas);
    }
  }

  for (const obj of j.nivel.objetos) {
    if ((obj.tipo >= FUSIBLE || obj.tipo === PIEZA) && !obj.usado && (obj.tipo !== SALIDA || j.nivel.salidaLista())) {
      const oc = mapa.col(obj.x), of = mapa.fila(obj.z);
      if ((AJUSTES.SONDA_SIEMPRE_ACTIVA || j.nivel.ecoHasta > j.reloj) && (j.nivel.piezaRecogida || obj.tipo === PIEZA)) {
        const pulso = (EFECTOS_2D.minimapaTamanoBasePulso + Math.sin(j.reloj * EFECTOS_2D.minimapaVelocidadPulso) * EFECTOS_2D.minimapaAmplitudPulso) * 0.5;
        ctx.fillStyle = hexConAlfa(EFECTOS_2D.minimapaColorPulsoSonda, 0.72);
        ctx.beginPath();
        ctx.arc(x + (oc + 0.5) * s, y + (of + 0.5) * s, Math.max(2, pulso), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = EFECTOS_2D.minimapaColorObjetivo;
      ctx.fillRect(x + oc * s, y + of * s, s, s);
    }
  }

  if (j.nivel.puestoListo() || j.nivel.puesto.activo) {
    ctx.fillStyle = EFECTOS_2D.minimapaColorPuesto;
    ctx.fillRect(x + mapa.col(j.nivel.puesto.x) * s, y + mapa.fila(j.nivel.puesto.z) * s, s, s);
  }

  if (EFECTOS_2D.minimapaMostrarEnemigos) {
    for (const e of j.nivel.enemigos) {
      if (e.vida <= 0) continue;
      ctx.fillStyle = e.esJefe ? EFECTOS_2D.minimapaColorJefe : EFECTOS_2D.minimapaColorEnemigo;
      ctx.beginPath();
      ctx.arc(x + (e.x / CELDA + 0.5) * s, y + (-e.z / CELDA + 0.5) * s, EFECTOS_2D.minimapaTamanoEnemigo * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const mov = j.jugador.movimiento;
  const t = EFECTOS_2D.minimapaTamanoJugador;
  ctx.save();
  ctx.translate(x + (mov.x / CELDA + 0.5) * s, y + (-mov.z / CELDA + 0.5) * s);
  ctx.rotate(-mov.giro);
  ctx.fillStyle = EFECTOS_2D.minimapaColorJugador;
  ctx.beginPath();
  ctx.moveTo(0, t); ctx.lineTo(-t, -t); ctx.lineTo(t, -t);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function dibujarPanelArmas(j) {
  const x = anchoUI - 354, y = altoUI - 113;
  const jug = j.jugador, arma = jug.arma();
  ctx.fillStyle = hexConAlfa(EFECTOS_2D.colorPanelHUD, EFECTOS_2D.opacidadPanelHUD);
  rectRelleno(x, y, 334, 93, 5);
  ctx.fillStyle = EFECTOS_2D.colorTextoHUD;
  fuenteTexto(15);
  ctx.fillText(arma.nombre, x + 13, y + 22);

  ctx.fillStyle = arma.balas === 0 ? EFECTOS_2D.colorVidaBaja : EFECTOS_2D.colorAcentoHUD;
  ctx.textAlign = "right";
  ctx.fillText(arma.recarga > 0 ? "Recargando…" : String(arma.balas).padStart(2, "0") + " / " + arma.reserva, x + 321, y + 22);
  ctx.textAlign = "left";

  for (let i = 0; i < jug.armas.length; i++) {
    const celda = x + 12 + i * 45;
    const activa = jug.seleccion === i;
    const tono = jug.armas[i].disponible ? jug.armas[i].luz : "#566074";
    ctx.fillStyle = activa ? "#523942" : "#232632";
    rectRelleno(celda, y + 34, 39, 44, 3);
    if (activa) { ctx.fillStyle = tono; ctx.fillRect(celda, y + 34, 39, 2); }
    iconoArma(i, celda + 5, y + 45, 2, tono);
    ctx.fillStyle = tono;
    fuenteTexto(10);
    ctx.fillText(String(i + 1), celda + 16, y + 72);
  }
}

function dibujarHUD(j) {
  const jug = j.jugador, mov = jug.movimiento, marc = j.marcador;
  const w = anchoUI, h = altoUI;

  // 1. Viñeta, líneas de impulso y hexágonos del Campo Azul
  if (AJUSTES.BORDES) {
    ctx.drawImage(canvasVigneta, 0, 0, w, h);
    if (jug.guardiaActiva() || jug.bloqueo > 0) {
      const intensidad = jug.bloqueo > 0 ? 90 * jug.bloqueo : 15;
      ctx.strokeStyle = hexConAlfa(EFECTOS_2D.colorHexagonosEscudo, (intensidad + 12) / 255);
      ctx.lineWidth = 2;
      for (let lado = 0; lado < 2; lado++) {
        for (let i = 0; i < EFECTOS_2D.cantidadHexagonosPorLado; i++) {
          const hx = lado === 0 ? 3 : w - 3, hy = 121 + i * 56;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const px = hx + Math.cos((k * Math.PI) / 3) * EFECTOS_2D.radioHexagonoX;
            const py = hy + Math.sin((k * Math.PI) / 3) * EFECTOS_2D.radioHexagonoY;
            if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
      }
    }
  }

  if (mov.impulso > 0) {
    ctx.strokeStyle = hexConAlfa(EFECTOS_2D.colorLineasImpulso, (mov.impulso / AJUSTES.DURACION_IMPULSO) * (165 / 255));
    ctx.lineWidth = EFECTOS_2D.grosorLineasImpulso;
    const n = EFECTOS_2D.cantidadLineasImpulso;
    const cx = w * 0.5, cy = h * 0.5;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n;
      const borde = 0.79 + ((i * 13) % 9) * 0.013;
      ctx.moveTo(cx + Math.cos(a) * cx * borde, cy + Math.sin(a) * cy * borde);
      ctx.lineTo(cx + Math.cos(a) * cx * 1.03, cy + Math.sin(a) * cy * 1.03);
    }
    ctx.stroke();
  }

  if (jug.ventanaParry > 0 || jug.bloqueo > 0) {
    ctx.fillStyle = hexConAlfa(EFECTOS_2D.colorPantallaParry, jug.ventanaParry > 0 ? EFECTOS_2D.opacidadPantallaParry : (jug.bloqueo * 38) / 255);
    ctx.fillRect(0, 0, w, h);
  }
  if (jug.destello > 0) {
    ctx.fillStyle = hexConAlfa(EFECTOS_2D.colorPantallaDano, jug.destello);
    ctx.fillRect(0, 0, w, h);
  }

  // 2. Panel superior izquierdo: Zona y Misión
  ctx.fillStyle = hexConAlfa(EFECTOS_2D.colorPanelHUD, EFECTOS_2D.opacidadPanelHUD);
  rectRelleno(20, 19, 369, 72, 5);
  ctx.fillStyle = j.cfg.acento;
  ctx.fillRect(20, 19, 4, 72);
  fuenteTexto(14);
  ctx.fillText(String(j.indice + 1).padStart(2, "0") + "  /  " + j.cfg.nombre, 38, 44);
  ctx.fillStyle = EFECTOS_2D.colorTextoHUD;
  fuenteTexto(16);
  ctx.fillText(j.nivel.objetivo(), 38, 70);

  if (AJUSTES.MINIMAPA) dibujarMinimapa(j);

  if (jug.contraHasta > j.reloj) {
    ctx.fillStyle = "#A5DFFF";
    fuenteTexto(15, true);
    ctx.fillText("Q   CONTRAGOLPE", w * 0.5 - 60, h * 0.5 + 44);
  }

  // 3. Panel inferior izquierdo: VIDA, CAMPO AZUL, F PARRY, SHIFT IMPULSO / PUESTO FIJO
  ctx.fillStyle = hexConAlfa(EFECTOS_2D.colorPanelHUD, EFECTOS_2D.opacidadPanelHUD);
  rectRelleno(20, h - 125, 260, 105, 5);
  fuenteTexto(15);
  ctx.fillStyle = EFECTOS_2D.colorTextoHUD;
  ctx.fillText("VIDA  " + jug.vida, 35, h - 102);
  ctx.fillStyle = EFECTOS_2D.colorBarraFondo;
  rectRelleno(35, h - 94, 230, 7, 2);
  ctx.fillStyle = jug.vida < EFECTOS_2D.umbralVidaBaja ? EFECTOS_2D.colorVidaBaja : EFECTOS_2D.colorVidaAlta;
  rectRelleno(35, h - 94, 230 * limitar(jug.vida / AJUSTES.VIDA_INICIAL, 0, 1), 7, 2);

  const fijo = j.nivel.puesto.activo;
  const cargaImp = fijo ? 0 : 1 - limitar(mov.recargaImpulso / AJUSTES.RECARGA_IMPULSO, 0, 1);
  fuenteTexto(12);
  ctx.fillStyle = jug.guardiaActiva() ? "#A7FFE5" : EFECTOS_2D.colorTextoSecundario;
  ctx.fillText("CAMPO AZUL", 35, h - 71);
  ctx.fillStyle = EFECTOS_2D.colorBarraFondo;
  rectRelleno(117, h - 77, 148, 5, 2);
  ctx.fillStyle = EFECTOS_2D.colorBarraEscudo;
  rectRelleno(117, h - 77, 148 * limitar(jug.energiaEscudo / AJUSTES.ENERGIA_ESCUDO, 0, 1), 5, 2);

  ctx.fillStyle = jug.recargaParry > 0 ? EFECTOS_2D.colorTextoSecundario : "#F5D48A";
  ctx.fillText(jug.recargaParry > 0 ? "F  PARRY EN RECARGA" : "F  PARRY LISTO", 35, h - 52);

  if (!fijo) {
    ctx.fillStyle = cargaImp >= 1 ? EFECTOS_2D.colorBarraImpulso : EFECTOS_2D.colorTextoSecundario;
    ctx.fillText("SHIFT  IMPULSO", 35, h - 33);
    ctx.fillStyle = EFECTOS_2D.colorBarraFondo;
    rectRelleno(165, h - 39, 100, 5, 2);
    ctx.fillStyle = EFECTOS_2D.colorBarraImpulso;
    rectRelleno(165, h - 39, 100 * cargaImp, 5, 2);
  } else {
    ctx.fillStyle = EFECTOS_2D.colorTextoSecundario;
    ctx.fillText("PUESTO FIJO  ·  CURSOR / FLECHAS", 35, h - 33);
  }

  if (jug.escudo > 0 || jug.aceleracion > 0) {
    ctx.fillStyle = "#86E4EF";
    fuenteTexto(13);
    ctx.fillText(
      (jug.escudo > 0 ? "ESCUDO  " + Math.ceil(jug.escudo) + "s   " : "") +
      (jug.aceleracion > 0 ? "RECARGA RÁPIDA  " + Math.ceil(jug.aceleracion) + "s" : ""),
      30, h - 139
    );
  }

  if (AJUSTES.PANEL_ARMAS_ACTIVO) dibujarPanelArmas(j);

  // 4. Retícula central, impacto, anillos de defensa y arco de parry
  const cx = w * 0.5, cy = h * 0.5;
  const mx = fijo ? j.nivel.puesto.miraX / escalaUI : cx;
  const my = fijo ? j.nivel.puesto.miraY / escalaUI : cy;

  if (AJUSTES.MIRA_ACTIVA) {
    const l = EFECTOS_2D.largoMira, s = EFECTOS_2D.separacionMira;
    ctx.fillStyle = hexConAlfa(EFECTOS_2D.colorSombraMira, 215 / 255);
    ctx.fillRect(mx - (l + s), my - 1, (l + s) * 2, 3);
    ctx.fillRect(mx - 1, my - (l + s), 3, (l + s) * 2);
    ctx.fillStyle = fijo ? EFECTOS_2D.colorMiraPuesto : EFECTOS_2D.colorMira;
    ctx.fillRect(mx - (l + s - 1), my, l, 1);
    ctx.fillRect(mx + s, my, l, 1);
    ctx.fillRect(mx, my - (l + s - 1), 1, l);
    ctx.fillRect(mx, my + s, 1, l);
  }

  if (marc.impacto > 0) {
    ctx.strokeStyle = hexConAlfa(marc.eliminacion ? EFECTOS_2D.colorImpactoBaja : EFECTOS_2D.colorImpactoNormal, Math.min(1, (marc.impacto * 2400) / 255));
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        ctx.moveTo(mx + sx * 7, my + sy * 7);
        ctx.lineTo(mx + sx * 14, my + sy * 14);
      }
    }
    ctx.stroke();
  }

  if (jug.guardiaActiva() || jug.ventanaParry > 0) {
    ctx.strokeStyle = hexConAlfa(jug.ventanaParry > 0 ? EFECTOS_2D.colorAnilloParry : EFECTOS_2D.colorAnilloGuardia, 165 / 255);
    ctx.lineWidth = 2;
    const r = jug.ventanaParry > 0 ? 21 : 25;
    ctx.beginPath(); ctx.arc(mx, my, r, Math.PI * 0.05, Math.PI * 0.71); ctx.stroke();
    ctx.beginPath(); ctx.arc(mx, my, r, Math.PI * 1.05, Math.PI * 1.71); ctx.stroke();
  }

  if (marc.tiempoEvento > 0) {
    const xt = limitar(mx, 110, w - 110), yt = limitar(my - 27, 26, h - 22);
    ctx.textAlign = "center";
    fuenteTexto(14, true);
    ctx.fillStyle = "rgba(19, 18, 26, 0.88)";
    ctx.fillText(marc.evento, xt + 1, yt + 1);
    ctx.fillStyle = marc.evento === "PARRY" ? EFECTOS_2D.colorTextoParry : EFECTOS_2D.colorTextoDefensa;
    ctx.fillText(marc.evento, xt, yt);
    ctx.textAlign = "left";
  }

  if (jug.ventanaParry > 0) {
    const disponible = limitar(jug.ventanaParry / (balance.parry.valor / 1000.0), 0, 1);
    ctx.strokeStyle = EFECTOS_2D.colorArcoParry;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mx, my, EFECTOS_2D.diametroArcoParry * 0.5, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * disponible);
    ctx.stroke();
  }

  // 5. Panel de Puntos y Combo
  if (AJUSTES.INDICADOR_COMBO_ACTIVO) {
    ctx.fillStyle = hexConAlfa(EFECTOS_2D.colorPanelHUD, EFECTOS_2D.opacidadPanelHUD);
    rectRelleno(w - 206, 136, 186, marc.combo > 1 ? 66 : 43, 4);
    ctx.fillStyle = EFECTOS_2D.colorTextoHUD;
    fuenteTexto(14);
    ctx.fillText(String(marc.puntos).padStart(6, "0") + "  PTS", w - 191, 163);
    if (marc.combo > 1) {
      ctx.fillStyle = EFECTOS_2D.colorAcentoHUD;
      ctx.fillText("COMBO  ×" + marc.combo, w - 191, 185);
      rectRelleno(w - 191, 193, 155 * limitar(marc.ventana / AJUSTES.TIEMPO_COMBO, 0, 1), 3, 1);
    }
  }

  // 6. Mensaje contextual [E] Usar / Ocupar puesto
  const objetivo = j.nivel.interaccion();
  const listo = j.nivel.puestoListo() && j.nivel.puesto.cerca();
  if (objetivo !== null || listo) {
    ctx.fillStyle = hexConAlfa(EFECTOS_2D.colorPanelHUD, 237 / 255);
    rectRelleno(cx - 153, cy + 38, 306, 39, 3);
    ctx.fillStyle = EFECTOS_2D.colorAcentoHUD;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    fuenteTexto(17);
    ctx.fillText("[E]  " + (listo ? "Ocupar puesto de defensa" : objetivo.nombre()), cx, cy + 57.5);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }

  // 7. Barra superior central del Jefe (con estado "·  Expuesto")
  if (j.nivel.jefe !== null && j.nivel.jefe.vida > 0) {
    const jefe = j.nivel.jefe;
    const expuesto = jefe.vulnerable > 0 || jefe.furioso;
    ctx.fillStyle = hexConAlfa(EFECTOS_2D.colorPanelHUD, EFECTOS_2D.opacidadPanelHUD);
    rectRelleno(cx - 127, 101, 254, 49, 4);
    ctx.textAlign = "center";
    ctx.fillStyle = EFECTOS_2D.colorTextoHUD;
    fuenteTexto(15);
    ctx.fillText(jefe.nombre + (expuesto ? "  ·  Expuesto" : ""), cx, 121);
    ctx.textAlign = "left";
    ctx.fillStyle = EFECTOS_2D.colorBarraFondo;
    rectRelleno(cx - 113, 132, 226, 6, 2);
    ctx.fillStyle = expuesto ? EFECTOS_2D.colorVidaJefeExpuesto : EFECTOS_2D.colorVidaJefe;
    rectRelleno(cx - 113, 132, 226 * limitar(jefe.vida / jefe.vidaMaxima, 0, 1), 6, 2);
  }

  // 8. Banner central de anuncios (SECTOR, OLEADA, JEFE, LUZ DE EMERGENCIA...)
  if (marc.anuncio > 0) {
    ctx.textAlign = "center";
    ctx.fillStyle = hexConAlfa(EFECTOS_2D.colorPanelHUD, 218 / 255);
    rectRelleno(cx - 155, 164, 310, 63, 4);
    ctx.fillStyle = j.cfg.acento;
    ctx.fillRect(cx - 155, 164, 310, 2);
    fuenteTexto(19, true);
    ctx.fillText(marc.principal, cx, 192);
    ctx.fillStyle = EFECTOS_2D.colorTextoHUD;
    fuenteTexto(13);
    ctx.fillText(marc.secundario, cx, 213);
    ctx.textAlign = "left";
  }

  // Avisos breves de F3 / F4 / Mando
  if (j.avisoHasta > j.reloj && j.aviso) {
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(14, 23, 37, 0.85)";
    rectRelleno(cx - 210, h - 165, 420, 28, 4);
    ctx.fillStyle = TONO_PAPEL;
    fuenteTexto(13);
    ctx.fillText(j.aviso, cx, h - 146);
    ctx.textAlign = "left";
  }
}

// ============================================================================
// 3. PANTALLAS COMPLETAS DE PROCESSING: MENU, AJUSTES, INVENTARIO, BALANCE, CIERRE
// ============================================================================
function dibujarMenu() {
  const w = anchoUI, h = altoUI, oy = offsetMenuY();
  ctx.fillStyle = "#100E13";
  ctx.fillRect(0, 0, w, h);

  if (imgPortada.complete && imgPortada.naturalWidth > 0) {
    const anchoImg = (h * imgPortada.naturalWidth) / imgPortada.naturalHeight;
    ctx.drawImage(imgPortada, w - anchoImg, 0, anchoImg, h);
  }
  const grad = ctx.createLinearGradient(0, 0, w * 0.68, 0);
  grad.addColorStop(0, "rgba(15, 14, 18, 0.98)");
  grad.addColorStop(0.55, "rgba(15, 14, 18, 0.78)");
  grad.addColorStop(1, "rgba(15, 14, 18, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w * 0.70, h);

  ctx.fillStyle = "rgba(226, 187, 146, 0.31)";
  ctx.fillRect(58, oy + 75, 414, 1);

  const t = performance.now() * 0.00012;
  for (let i = 0; i < 22; i++) {
    ctx.fillStyle = `rgba(224, 166, 138, ${(45 + 30 * Math.sin(i + t)) / 255})`;
    ctx.fillRect(500 + ((i * 137) % Math.max(200, w - 510)), (i * 79 + h - h * (t % 1)) % h, 2, 2);
  }

  ctx.fillStyle = "#CA4855";
  ctx.fillRect(0, 0, 5, h);
  bandaMaterial(58, oy + 78, 414, 4);

  fuenteTexto(15);
  ctx.fillStyle = "#CA4855";
  ctx.fillText("LA CENTRAL DESPUÉS DE LA REVUELTA", 58, oy + 108);

  fuenteTitulo(103);
  ctx.fillStyle = TONO_PAPEL;
  ctx.fillText("TURNO", 51, oy + 204);
  ctx.fillStyle = TONO_NARANJA;
  ctx.fillText("CERO", 51, oy + 297);

  fuenteTexto(20);
  ctx.fillStyle = "#E7807C";
  ctx.fillText("F I L O   D E L   A B I S M O", 58, oy + 339);
  ctx.fillStyle = TONO_PAPEL;
  ctx.fillText("Rompe el rito. Alcanza el ascensor.", 58, oy + 380);

  dibujarBoton("EMPEZAR  ·  ENTER", botonX(), botonY(), botonAncho());
  dibujarBoton("AJUSTES   ·   O", opcionesX(), opcionesY(), 182);

  fuenteTexto(14);
  ctx.fillStyle = TONO_GRIS;
  ctx.fillText("WASD Mover  ·  Flechas Apuntar  ·  Shift Impulso  ·  C Deslizar", 58, oy + 522);
  ctx.fillText("Q Martillo  ·  F Parry  ·  Espacio / clic Disparar", 58, oy + 544);
  ctx.fillText("E Usar  ·  V Saltar  ·  H Sonda  ·  I Inventario", 58, oy + 566);
  ctx.fillText("Barreras ámbar: salta. Rejas azules: deslízate.", 58, oy + 588);
  ctx.fillText("F2 Ajuste en vivo   ·   En el puesto fijo también puedes apuntar con el cursor.", 58, oy + 610);
}

function ajustarPreferencia(fila, sentido) {
  if (fila === 0) AJUSTES.BRILLO_ESCENA = 12 * (((Math.round(AJUSTES.BRILLO_ESCENA / 12) + sentido) % 4 + 4) % 4);
  if (fila === 1) AJUSTES.CAMARA_ESTABLE = !AJUSTES.CAMARA_ESTABLE;
  if (fila === 2) audio.alternarSilencio();
  guardarPreferencias();
}

function dibujarPantallaAjustes() {
  const w = anchoUI, h = altoUI, ox = offsetMenuX(), oy = offsetMenuY();
  ctx.fillStyle = "#14171A";
  ctx.fillRect(0, 0, w, h);
  if (imgPortada.complete && imgPortada.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = 0.30;
    ctx.drawImage(imgPortada, 0, 0, w, h);
    ctx.restore();
  }

  ctx.fillStyle = "rgba(15, 18, 20, 0.96)";
  ctx.fillRect(ox + 145, oy + 77, 750, 500);
  ctx.fillStyle = "#C69C79";
  ctx.fillRect(ox + 145, oy + 77, 750, 3);
  bandaMaterial(ox + 145, oy + 80, 750, 6);

  fuenteTitulo(51);
  ctx.fillStyle = TONO_PAPEL;
  ctx.fillText("AJUSTES", ox + 185, oy + 167);

  fuenteTexto(18);
  const nombres = ["Luz ambiental", "Movimiento de cámara", "Sonido"];
  const idxBrillo = limitar(Math.round((AJUSTES.BRILLO_ESCENA ?? 12) / 12), 0, 3);
  const valores = [
    ["Oscura", "Original", "Clara", "Alta"][idxBrillo],
    AJUSTES.CAMARA_ESTABLE ? "Estable" : "Con balanceo",
    audio.silencio ? "Silenciado" : "Activo"
  ];
  for (let i = 0; i < 3; i++) {
    const y = oy + 215 + i * 70;
    ctx.fillStyle = i === opcionAjustes ? "#3E3532" : "#25282B";
    ctx.fillRect(ox + 185, y, 670, 63);
    ctx.fillStyle = i === opcionAjustes ? TONO_NARANJA : TONO_GRIS;
    ctx.fillText(nombres[i], ox + 209, y + 39);
    ctx.textAlign = "right";
    ctx.fillText("‹    " + valores[i] + "    ›", ox + 828, y + 39);
    ctx.textAlign = "left";
  }

  ctx.fillStyle = TONO_GRIS;
  fuenteTexto(14);
  ctx.fillText("↑ ↓  Elegir      ← →  Cambiar      ·      F3 Cámara      F4 Ratón 360°", ox + 185, oy + 466);
  dibujarBoton("VOLVER   ·   ESC", ox + 185, oy + 492, 235);
}

function dibujarInventario(j) {
  const w = anchoUI, h = altoUI, ox = offsetMenuX(), oy = offsetMenuY();
  ctx.fillStyle = "#10131A";
  ctx.fillRect(0, 0, w, h);
  bandaMaterial(0, 0, w, 12);

  ctx.fillStyle = "#64B5ED";
  ctx.fillRect(ox + 55, oy + 62, 5, 510);
  fuenteTexto(15);
  ctx.fillText("CENTRAL   /   EQUIPO DE CAMPO", ox + 82, oy + 88);

  ctx.fillStyle = TONO_PAPEL;
  fuenteTitulo(58);
  ctx.fillText("INVENTARIO", ox + 80, oy + 158);

  fuenteTexto(18);
  ctx.fillText("HERRAMIENTAS", ox + 82, oy + 217);
  ctx.fillText("Q   Martillo de arco", ox + 82, oy + 256);
  ctx.fillText("H   Sonda de inducción", ox + 82, oy + 286);
  ctx.fillText("F   Emisor de parry", ox + 82, oy + 316);

  ctx.fillStyle = j.cfg.acento;
  ctx.fillText("COMPONENTE   /   SECTOR 0" + (j.indice + 1), ox + 82, oy + 391);
  ctx.fillStyle = TONO_PAPEL;
  const estadoPieza = !j.nivel.piezaRecogida ? "Por localizar"
    : (j.nivel.puertaAbierta || j.nivel.fase > 0) ? "En servicio" : "En la mochila";
  ctx.fillText(j.cfg.pieza + "   ·   " + estadoPieza, ox + 82, oy + 430);
  fuenteTexto(15);
  ctx.fillText(j.nivel.objetivo(), ox + 82, oy + 468);
  ctx.fillText("Saltos   " + j.jugador.movimiento.saltos, ox + 82, oy + 504);

  const jug = j.jugador;
  fuenteTexto(18);
  for (let i = 0; i < jug.armas.length; i++) {
    const a = jug.armas[i];
    ctx.fillStyle = i === jug.seleccion ? "#364355" : "#21252E";
    rectRelleno(ox + 545, oy + 110 + i * 62, 405, 53, 3);
    iconoArma(i, ox + 558, oy + 123 + i * 62, 2, a.disponible ? a.luz : TONO_GRIS);
    ctx.fillStyle = a.disponible ? TONO_PAPEL : TONO_GRIS;
    ctx.fillText((i + 1) + "   " + a.nombre, ox + 617, oy + 142 + i * 62);
    ctx.fillText(a.disponible ? a.balas + " / " + a.reserva : "Sellada", ox + 838, oy + 142 + i * 62);
  }
  ctx.fillStyle = TONO_GRIS;
  fuenteTexto(15);
  ctx.fillText("1–7 Equipar arma     ·     I / Esc Volver", ox + 82, oy + 590);
}

function dibujarBalance() {
  const oy = volverDesdeEdicion === MENU ? offsetMenuY() : 0;
  if (volverDesdeEdicion === MENU) {
    ctx.fillStyle = "#11161D";
    ctx.fillRect(0, 0, anchoUI, altoUI);
  }
  const x = 40, y = oy + 153, altoFila = 47;
  ctx.fillStyle = "rgba(13, 16, 20, 0.945)";
  rectRelleno(x - 15, oy + 53, 462, 548, 5);
  ctx.fillStyle = "#F1B47F";
  ctx.fillRect(x - 15, oy + 53, 462, 3);
  fuenteTexto(29, true);
  ctx.fillText("AJUSTE EN VIVO", x, oy + 100);
  ctx.fillStyle = "#D6CBC0";
  fuenteTexto(14);
  ctx.fillText("↑ ↓ Elegir     ← → Cambiar     F2 / Esc Volver", x, oy + 127);

  for (let i = 0; i < balance.parametros.length; i++) {
    const p = balance.parametros[i];
    const fy = y + i * altoFila;
    ctx.fillStyle = i === filaBalance ? "#483C34" : "#242932";
    rectRelleno(x, fy, 432, altoFila - 4, 2);
    ctx.fillStyle = "#F2E8DD";
    fuenteTexto(15);
    ctx.fillText(p.etiqueta, x + 11, fy + 27);
    ctx.textAlign = "right";
    ctx.fillText("−     " + p.valor + p.unidad + "     +", x + 419, fy + 27);
    ctx.textAlign = "left";
  }

  ctx.fillStyle = "#E8BC8E"; rectRelleno(x, oy + 458, 432, 32, 2);
  ctx.fillStyle = "#232229"; fuenteTexto(15); ctx.fillText("F5   Leer balance.json", x + 11, oy + 479);
  ctx.fillStyle = "#393742"; rectRelleno(x, oy + 499, 432, 32, 2);
  ctx.fillStyle = "#F2E8DD"; ctx.fillText("F8   Restaurar valores iniciales", x + 11, oy + 520);
  ctx.fillStyle = "#C4B5A6"; fuenteTexto(13); ctx.fillText(balance.aviso, x, oy + 568);
}

function dibujarCierre(j) {
  const w = anchoUI, h = altoUI, x = w * 0.5, y = h * 0.5;
  const altoCaja = estado === PAUSA ? 336 : 294;
  ctx.fillStyle = "rgba(8, 13, 22, 0.84)";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = TONO_FONDO;
  rectRelleno(x - 281, y - 147, 562, altoCaja, 6);
  ctx.fillStyle = estado === VICTORIA ? "#75E3B2" : TONO_NARANJA;
  ctx.fillRect(x - 281, y - 147, 562, 4);

  ctx.textAlign = "center";
  fuenteTitulo(60);
  ctx.fillStyle = TONO_PAPEL;
  ctx.fillText(estado === PAUSA ? "EN PAUSA" : estado === VICTORIA ? "TURNO COMPLETADO" : "CAÍSTE EN SERVICIO", x, y - 40);

  fuenteTexto(18);
  ctx.fillStyle = TONO_GRIS;
  if (estado === VICTORIA) ctx.fillText("El ascensor baja. Dejaste la central atrás.", x, y + 2);
  else if (estado === DERROTA) ctx.fillText("La central sigue a oscuras.", x, y + 2);
  else ctx.fillText(j.cfg.nombre + "   /   " + j.nivel.objetivo(), x, y + 2);

  if (estado !== PAUSA) {
    ctx.fillText(j.marcador.puntos + " pts   ·   " + j.bajas + " bajas   ·   Mejor combo ×" + j.marcador.mejorCombo, x, y + 38);
  }
  ctx.textAlign = "left";

  if (estado === PAUSA) {
    ctx.textAlign = "center";
    fuenteTexto(14);
    ctx.fillStyle = TONO_GRIS;
    ctx.fillText("I   Abrir inventario     ·     F2   Ajuste en vivo", x, y + 39);
    ctx.textAlign = "left";
    dibujarBoton("AJUSTES   ·   O", opcionesX(), opcionesY(), 182);
  }
  dibujarBoton(estado === PAUSA ? "CONTINUAR  ·  ENTER" : "NUEVA PARTIDA  ·  ENTER", botonX(), botonY(), botonAncho());
}

// ============================================================================
// 4. ENTRADA DE TECLADO, RATÓN Y PANTALLA TÁCTIL (1:1 con Motor_Interfaz.pde)
// ============================================================================
function cambiarParametroBalance(sentido) {
  const p = balance.parametros[filaBalance];
  balance.fijar(p, p.valor + p.paso * sentido);
  balance.guardarSesion();
  balance.aviso = "Cambio aplicado a esta sesión";
}

addEventListener("keydown", e => {
  if (panel.open) {
    if (e.code === "Escape") panel.close();
    return;
  }
  const tag = document.activeElement?.tagName;
  if (tag === "SELECT" && estado === MENU && e.code !== "Enter") return;

  if (e.code === "Escape") {
    e.preventDefault();
    if (!e.repeat) manejarEscape();
    return;
  }
  if (e.repeat) return;

  if (e.code === "F2") { e.preventDefault(); alternarPanelBalance(); return; }
  if (e.code === "F3" && estado === JUEGO && juego) { e.preventDefault(); controlesWeb.ciclarCamara(juego); return; }
  if (e.code === "F4") { e.preventDefault(); controlesWeb.alternarGiroRaton(visor, juego); return; }

  if (estado === EDICION) {
    e.preventDefault();
    if (e.code === "ArrowUp") filaBalance = (filaBalance + balance.parametros.length - 1) % balance.parametros.length;
    else if (e.code === "ArrowDown") filaBalance = (filaBalance + 1) % balance.parametros.length;
    else if (e.code === "ArrowLeft") cambiarParametroBalance(-1);
    else if (e.code === "ArrowRight") cambiarParametroBalance(1);
    else if (e.code === "F5") balance.cargar();
    else if (e.code === "F8") balance.restaurar();
    return;
  }

  if (estado === AJUSTES_PANTALLA) {
    e.preventDefault();
    if (e.code === "KeyO") cambiarEstado(volverDesdeAjustes);
    else if (e.code === "ArrowUp" || e.code === "ArrowDown") {
      opcionAjustes = (opcionAjustes + (e.code === "ArrowUp" ? 2 : 1)) % 3;
    } else if (e.code === "ArrowLeft" || e.code === "ArrowRight" || e.code === "Enter") {
      ajustarPreferencia(opcionAjustes, e.code === "ArrowLeft" ? -1 : 1);
    }
    return;
  }

  if ((estado === MENU || estado === PAUSA) && e.code === "KeyO") {
    e.preventDefault();
    abrirAjustes();
    return;
  }

  teclas.add(e.code);

  if (e.code === "KeyI" && (estado === JUEGO || estado === PAUSA || estado === INVENTARIO)) {
    e.preventDefault();
    cambiarEstado(estado === INVENTARIO ? JUEGO : INVENTARIO);
    return;
  }
  if ((estado === INVENTARIO || estado === JUEGO) && /^Digit[1-7]$/.test(e.code) && juego) {
    e.preventDefault();
    juego.jugador.elegirArma(Number(e.code.slice(-1)) - 1);
    return;
  }

  if (estado === JUEGO && juego) {
    e.preventDefault();
    if (e.code === "KeyM") {
      audio.alternarSilencio();
      guardarPreferencias();
      return;
    }
    juego.accion(e.code);
  } else if (estado !== INVENTARIO && (e.code === "Enter" || e.code === "NumpadEnter")) {
    e.preventDefault();
    iniciarPendiente = true;
  }
});

addEventListener("keyup", e => teclas.delete(e.code));
addEventListener("blur", () => { if (estado === JUEGO) cambiarEstado(PAUSA); else teclas.clear(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && estado === JUEGO) cambiarEstado(PAUSA); });

visor.addEventListener("contextmenu", e => e.preventDefault());
visor.addEventListener("wheel", e => {
  if (estado !== JUEGO || !juego || !AJUSTES.RUEDA_CAMBIA_ARMA) return;
  e.preventDefault();
  juego.cambiar(juego.arma + (e.deltaY > 0 ? 1 : -1));
}, { passive: false });

function actualizarRatonVirtual(e) {
  ratonVX = e.clientX / escalaUI;
  ratonVY = e.clientY / escalaUI;
}

visor.onpointerdown = e => {
  audio.asegurarContexto();
  actualizarRatonVirtual(e);

  if (estado === EDICION) {
    const oy = volverDesdeEdicion === MENU ? offsetMenuY() : 0;
    const x = 40, y = oy + 153, altoFila = 47;
    if (ratonVX >= x && ratonVX <= x + 432) {
      const fila = Math.floor((ratonVY - y) / altoFila);
      if (ratonVY >= y && fila >= 0 && fila < balance.parametros.length) {
        filaBalance = fila;
        if (ratonVX >= 337) cambiarParametroBalance(ratonVX < 395 ? -1 : 1);
      } else if (ratonVY >= oy + 458 && ratonVY <= oy + 490) balance.cargar();
      else if (ratonVY >= oy + 499 && ratonVY <= oy + 531) balance.restaurar();
    }
    return;
  }

  if (estado === AJUSTES_PANTALLA) {
    const ox = offsetMenuX(), oy = offsetMenuY();
    if (sobreRect(ox + 185, oy + 215, 670, 209)) {
      opcionAjustes = limitar(Math.floor((ratonVY - (oy + 215)) / 70), 0, 2);
      ajustarPreferencia(opcionAjustes, ratonVX < ox + 510 ? -1 : 1);
    } else if (sobreRect(ox + 185, oy + 492, 235, 47)) {
      cambiarEstado(volverDesdeAjustes);
    }
    return;
  }

  if (estado === INVENTARIO && juego) {
    const ox = offsetMenuX(), oy = offsetMenuY();
    for (let i = 0; i < 7; i++) {
      if (sobreRect(ox + 545, oy + 110 + i * 62, 405, 53)) {
        juego.jugador.elegirArma(i);
        return;
      }
    }
    return;
  }

  if (estado !== JUEGO) {
    if ((estado === MENU || estado === PAUSA) && sobreRect(opcionesX(), opcionesY(), 182, 47)) {
      abrirAjustes();
    } else if (sobreRect(botonX(), botonY(), botonAncho(), 47)) {
      iniciarPendiente = true;
      if (e.pointerType === "mouse") controlesWeb.solicitarCapturaRaton(visor, juego);
    }
    return;
  }

  if (!juego) return;
  if (e.pointerType === "mouse") {
    if (e.button === 2) { juego.defensa(); return; }
    if (e.button === 1) { juego.disparar(true); return; }
    if (!juego.fija) controlesWeb.solicitarCapturaRaton(visor, juego);
  }

  visor.setPointerCapture(e.pointerId);
  toque = { id: e.pointerId, x: e.clientX, y: e.clientY };
  if (juego.fija) juego.nivel.puesto.apuntar(e.clientX, e.clientY);
  if (AJUSTES.DISPARO_AUTOMATICO) {
    juego.disparoRaton = true;
    juego.disparar(false);
  } else if (AJUSTES.ARMAS_DE_FUEGO) {
    juego.disparar(false);
  }
};

visor.onpointermove = e => {
  actualizarRatonVirtual(e);
  if (estado !== JUEGO || !juego) return;
  if (juego.fija) {
    if (e.pointerType === "mouse" || toque) juego.nivel.puesto.apuntar(e.clientX, e.clientY);
    return;
  }
  if (e.pointerType === "mouse" && controlesWeb.moverRatonBloqueado(e, juego, visor)) return;
  if (toque?.id !== e.pointerId) return;
  juego.yaw += (e.clientX - toque.x) * 0.006;
  juego.pitch = limitar(juego.pitch - (e.clientY - toque.y) * 0.006, -0.85, 0.85);
  toque.x = e.clientX; toque.y = e.clientY;
};

visor.onpointerup = visor.onpointercancel = () => {
  toque = null;
  if (juego) juego.disparoRaton = false;
};

for (const b of document.querySelectorAll("[data-key]")) {
  const k = b.dataset.key;
  b.onpointerdown = e => {
    if (estado !== JUEGO || !juego) return;
    audio.asegurarContexto();
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    if (k === "Arma") juego.cambiar(juego.arma + 1);
    else { teclas.add(k); juego.accion(k); if (k === "Space") juego.disparar(false); }
  };
  b.onpointerup = b.onpointercancel = () => teclas.delete(k);
}

// ============================================================================
// 5. CICLO HÍBRIDO 3D -> 2D PRINCIPAL (Idéntico a Partida.actualizar + dibujar)
// ============================================================================
function cuadro(ahora) {
  const dt = limitar((ahora - ultimo) * 0.001, 0, 0.04);
  ultimo = ahora;

  controlesWeb.actualizar(dt, juego, estado === JUEGO, {
    onPausa: () => manejarEscape(),
    onConfirmar: () => { if (!panel.open) iniciarPendiente = true; },
    onVolver: () => manejarEscape()
  });

  procesarInicio();

  if (estado === JUEGO && juego) {
    juego.actualizar(dt);
    if (juego.fin === "victoria") {
      juego.fin = "";
      cambiarEstado(VICTORIA);
    } else if (juego.fin === "derrota") {
      juego.fin = "";
      cambiarEstado(DERROTA);
    }
  }

  audio.ambiente(estado === MENU || estado === JUEGO, estado === JUEGO && Boolean(juego?.fija));

  // Escalado nítido del lienzo 2D sobre la base 1040x660 de Processing
  const dpr = window.devicePixelRatio || 1;
  const wPx = Math.max(1, Math.round(innerWidth * dpr));
  const hPx = Math.max(1, Math.round(innerHeight * dpr));
  if (visor.width !== wPx || visor.height !== hPx) {
    visor.width = wPx;
    visor.height = hPx;
  }
  escalaUI = limitar(Math.min(innerWidth / 1040, innerHeight / 660), 0.65, 1.5);
  anchoUI = innerWidth / escalaUI;
  altoUI = innerHeight / escalaUI;

  ctx.setTransform(dpr * escalaUI, 0, 0, dpr * escalaUI, 0, 0);
  ctx.clearRect(0, 0, anchoUI, altoUI);

  const solo2D = estado === MENU || estado === AJUSTES_PANTALLA || estado === INVENTARIO ||
    (estado === EDICION && volverDesdeEdicion === MENU);

  if (!solo2D && escena && juego) {
    escena.cuadro(juego);
  }

  if (estado === JUEGO && juego) {
    dibujarArmaEnPantalla(juego);
    if (AJUSTES.HUD_ACTIVO) dibujarHUD(juego);
  } else if (estado === EDICION) {
    dibujarBalance();
  } else if (estado === INVENTARIO && juego) {
    dibujarInventario(juego);
  } else if (estado === AJUSTES_PANTALLA) {
    dibujarPantallaAjustes();
  } else if (estado === MENU) {
    dibujarMenu();
  } else if (juego) {
    dibujarCierre(juego);
  }

  requestAnimationFrame(cuadro);
}

requestAnimationFrame(cuadro);
