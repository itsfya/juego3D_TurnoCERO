// ============================================================================
// TURNO CERO · FILO DEL ABISMO (Edición Simplificada y Personalizable)
// ============================================================================
// LAS PESTAÑAS ESTÁN ORDENADAS EN DOS GRUPOS:
//
// [1] AJUSTES Y PERSONALIZACIÓN (pestañas A_ hasta I_ a la izquierda):
//   A_AjustesRapidos -> Interruptores true/false, modos de prueba, física y colores.
//   B_Armas          -> Daño, cargador, cadencia, alcance y diseño de las 7 armas.
//   C_Efectos2D      -> Minimapa, colores, tamaños, pulso de sonda, bordes y HUD.
//   D_Efectos3D      -> Orbes, explosiones, trazos, sangre, lluvia y rejillas.
//   E_Enemigos       -> Vida, velocidad, tamaño, colores, ataques y animaciones.
//   F_Modelos        -> Modelos 3D (mesa, silla, libro, tubos con vísceras...).
//   G_Zona1          -> Nivel 1 (Arsenal): paredes, luces, objetos, enemigos.
//   H_Zona2          -> Nivel 2 (Capilla): paredes, luces, objetos, enemigos.
//   I_Zona3          -> Nivel 3 (Azotea):  paredes, luces, objetos, enemigos.
//
// [2] CÓDIGO FUENTE INTERNO (pestañas Motor_* a la derecha):
//   Motor_Partida      -> Ciclo de estados, delta-time dt y síntesis de audio PCM.
//   Motor_Controles    -> Clase independiente para Giro con Ratón 360° y Mando/Gamepad.
//   Motor_Escena3D     -> Iluminación OpenGL, mallas PShape, sombras, ascensor y ciudad.
//   Motor_Decoracion3D -> Estandartes (shearX/espejo), tuberías, vísceras, niebla y lluvia.
//   Motor_Mobiliario   -> Carga de texturas, muebles compuestos y colisión con utilería.
//   Motor_Actores      -> Jugador, cámaras (1ª/3ª/Orbital), armas, enemigos articulados y jefes.
//   Motor_Nivel        -> Flujo de sectores, patrullas, oleadas, raycasting, puesto y objetos.
//   Motor_CreadorZona  -> Funciones declarativas fáciles (pared, mesa, lampara, acechador...).
//   Motor_Interfaz     -> HUD 2D, minimapa rotatorio, menús, inventario y editor en vivo F2.
// ============================================================================

import java.util.HashSet;
import java.util.Random;
import javax.sound.sampled.*;
import com.jogamp.newt.opengl.GLWindow;
import java.awt.event.KeyEvent;

final Partida partida = new Partida();
final GestorControles controles = new GestorControles();

// Estados del juego
final int MENU = 0, JUEGO = 1, PAUSA = 2, DERROTA = 3, VICTORIA = 4, INVENTARIO = 5, AJUSTES = 6, EDICION = 7;

final Balance balance = new Balance();
int volverDesdeEdicion = MENU;
int volverDesdeAjustes = MENU, opcionAjustes = 0, brilloEscena = 12;
boolean camaraEstable = false;
int estado = MENU, indiceNivel, bajas;
int ultimoCuadro;
volatile boolean iniciarPendiente;
boolean disparoRaton;
float reloj;

final HashSet<Integer> teclas = new HashSet<Integer>();
final ArrayList<Efecto> efectos = new ArrayList<Efecto>();

Nivel nivel;
Jugador jugador;
Animacion arte;
Audio audio;
Interfaz interfaz;
Marcador marcador;
ModelosEnemigos modelosEnemigos;

void settings() {
  size(1040, 660, P3D);
  pixelDensity(1);
  noSmooth();
}

void setup() {
  partida.iniciar();
}

void draw() {
  float segundos = partida.segundosDesdeUltimoCuadro();
  partida.actualizar(segundos);
  partida.dibujar();
}

// Al cerrar la ventana se detiene limpiamente el lector de mando en segundo plano
void dispose() {
  controles.cerrar();
}
