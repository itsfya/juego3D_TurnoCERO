// ============================================================================
// MOTOR DE CONTROLES EXTERNOS: GIRO 360° CON RATÓN Y SOPORTE DE MANDOS / GAMEPAD
// ============================================================================
// Clase independiente que gestiona:
//   1. Giro libre en primera/tercera persona con el ratón (usando JOGL GLWindow
//      para recentrar el puntero sin salir de la ventana), rueda de armas y
//      botones secundario/central (clic derecho = Parry, clic central = Martillo).
//   2. Lectura asíncrona sin librerías externas para mandos Xbox (XInput) y
//      PlayStation / USB genéricos (WinMM joyGetPosEx) en un hilo demonio ligero.
//   3. Atajos en vivo: F3 cambia el modo de cámara (1ª / 3ª / Orbital) y F4
//      alterna la captura del ratón en cualquier momento.
// ============================================================================

import java.io.BufferedReader;
import java.io.InputStreamReader;

class GestorControles {
  boolean capturaRatonActiva = true;
  int IgnorarEventosWarp = 0;

  // Estado normalizado actual del mando (-1..1 en sticks, 0..1 en gatillos)
  float stickIzqX, stickIzqY;
  float stickDerX, stickDerY;
  float gatilloIzq, gatilloDer;
  int botonesActuales, botonesAnteriores;
  boolean disparoMandoActivo;
  boolean mandoAnunciado;
  float esperaMenuMando;

  final PuenteMandoWindows puenteMando = new PuenteMandoWindows();

  // Máscaras de bits recibidas desde el puente nativo de mando
  static final int BTN_A      = 1 << 0; // Saltar / Confirmar
  static final int BTN_B      = 1 << 1; // Deslizarse / Volver
  static final int BTN_X      = 1 << 2; // Interactuar (E) o Recargar (R)
  static final int BTN_Y      = 1 << 3; // Cambiar arma siguiente
  static final int BTN_LB     = 1 << 4; // Parry / Arma anterior
  static final int BTN_RB     = 1 << 5; // Disparar / Arma siguiente
  static final int BTN_BACK   = 1 << 6; // Inventario (I)
  static final int BTN_START  = 1 << 7; // Pausa / Iniciar (Enter/Esc)
  static final int BTN_L3     = 1 << 8; // Impulso / Esquive (Shift)
  static final int BTN_R3     = 1 << 9; // Martillo cuerpo a cuerpo (Q)
  static final int BTN_UP     = 1 << 10;// Sonda (H) / Arriba en menú
  static final int BTN_DOWN   = 1 << 11;// Recargar (R) / Abajo en menú
  static final int BTN_LEFT   = 1 << 12;// Arma anterior / Izquierda en menú
  static final int BTN_RIGHT  = 1 << 13;// Arma siguiente / Derecha en menú

  void iniciar() {
    capturaRatonActiva = GIRO_CON_RATON;
    if (MANDO_ACTIVO) puenteMando.iniciar();
  }

  void cerrar() {
    puenteMando.detener();
  }

  // Activa o libera el giro con ratón en tiempo real con la tecla F4
  void alternarCapturaRaton() {
    capturaRatonActiva = !capturaRatonActiva;
    GIRO_CON_RATON = capturaRatonActiva;
    sincronizarPuntero();
    if (marcador != null) {
      marcador.titulo(capturaRatonActiva ? "RATÓN 360° ACTIVO" : "RATÓN LIBRE",
        capturaRatonActiva ? "Mueve el ratón para girar · F4 liberar" : "Giro solo con flechas · F4 capturar", 1.5);
    }
  }

  // Alterna entre Primera Persona (0), Tercera Persona (1) y Cámara Orbital (2) con F3
  void ciclarModoCamara() {
    MODO_CAMARA = (MODO_CAMARA + 1) % 3;
    String[] nombres = {"CÁMARA: 1ª PERSONA", "CÁMARA: 3ª PERSONA", "CÁMARA: ORBITAL"};
    String[] sub = {"Vista táctica subjetiva", "Avatar visible con colisión de cámara", "Vista elevada panorámica"};
    if (marcador != null) marcador.titulo(nombres[MODO_CAMARA], sub[MODO_CAMARA], 1.6);
  }

  // Muestra u oculta el cursor según si estamos en combate o en menús
  void sincronizarPuntero() {
    boolean ocultar = (estado == JUEGO) && (nivel == null || !nivel.puesto.activo || !GIRO_CON_RATON ? (estado == JUEGO && (capturaRatonActiva || (nivel != null && nivel.puesto.activo))) : true);
    if (estado == JUEGO && !capturaRatonActiva && (nivel == null || !nivel.puesto.activo)) ocultar = false;
    Object nativo = surface.getNative();
    if (nativo instanceof GLWindow) {
      GLWindow gl = (GLWindow) nativo;
      final boolean visible = !ocultar;
      gl.runOnEDTIfAvail(false, () -> {
        gl.setPointerVisible(visible);
        if (!visible && capturaRatonActiva && (nivel == null || !nivel.puesto.activo)) {
          IgnorarEventosWarp = 2;
          gl.warpPointer(width / 2, height / 2);
        }
      });
    } else if (ocultar) {
      noCursor();
    } else {
      cursor();
    }
  }

  // Procesa el movimiento del ratón para girar la cámara suavemente en 360°
  void moverRaton(int mx, int my) {
    if (estado != JUEGO || jugador == null || nivel == null) return;
    if (nivel.puesto.activo) {
      nivel.puesto.apuntar(mx, my);
      return;
    }
    if (!GIRO_CON_RATON || !capturaRatonActiva) return;

    Object nativo = surface.getNative();
    if (!(nativo instanceof GLWindow)) return;
    GLWindow gl = (GLWindow) nativo;
    if (!gl.hasFocus()) return;

    int cx = width / 2, cy = height / 2;
    int dx = mx - cx, dy = my - cy;
    if (IgnorarEventosWarp > 0) {
      IgnorarEventosWarp--;
      if (abs(dx) <= 3 && abs(dy) <= 3) return;
    }
    if (dx == 0 && dy == 0) return;

    // Ignorar saltos bruscos al entrar por primera vez a la ventana
    if (abs(dx) < width * 0.42 && abs(dy) < height * 0.42) {
      float sens = max(0.1, SENSIBILIDAD_RATON);
      float signoY = INVERTIR_EJE_Y_RATON ? 1.0 : -1.0;
      jugador.movimiento.giro += dx * 0.0027 * sens;
      jugador.movimiento.inclinacion = constrain(
        jugador.movimiento.inclinacion + dy * signoY * 0.0023 * sens, -0.85, 0.85);
    }

    IgnorarEventosWarp = 1;
    gl.runOnEDTIfAvail(false, () -> gl.warpPointer(cx, cy));
  }

  // Gestiona clics adicionales del ratón durante el combate (derecho = Parry, central = Martillo)
  boolean botonRatonPresionado(int boton) {
    if (estado != JUEGO || jugador == null) return false;
    if (boton == RIGHT) {
      jugador.iniciarParry();
      return true;
    }
    if (boton == CENTER) {
      jugador.martillar();
      return true;
    }
    return false;
  }

  // Rueda del ratón para cambiar rápidamente entre las armas desbloqueadas
  void ruedaRaton(float cuenta) {
    if (!RUEDA_CAMBIA_ARMA || cuenta == 0 || jugador == null) return;
    if (estado != JUEGO && estado != INVENTARIO) return;
    cambiarArmaDisponible(cuenta > 0 ? 1 : -1);
  }

  void cambiarArmaDisponible(int paso) {
    if (jugador == null) return;
    int total = jugador.armas.length;
    int idx = jugador.seleccion;
    for (int k = 0; k < total; k++) {
      idx = Math.floorMod(idx + paso, total);
      if (jugador.armas[idx].disponible) {
        jugador.elegirArma(idx);
        return;
      }
    }
  }

  // Actualización cuadro a cuadro del mando (sticks analógicos, gatillos y botones)
  void actualizar(float dt) {
    esperaMenuMando = max(0, esperaMenuMando - dt);
    if (!MANDO_ACTIVO) {
      limpiarEstadoMando();
      return;
    }
    if (!puenteMando.iniciado) puenteMando.iniciar();
    if (!puenteMando.conectado) {
      limpiarEstadoMando();
      mandoAnunciado = false;
      return;
    }

    if (!mandoAnunciado && marcador != null) {
      mandoAnunciado = true;
      marcador.titulo("MANDO CONECTADO", "Sticks: mover/mirar · RT: fuego · LT: parry · A: saltar", 2.0);
    }

    stickIzqX = aplicarZonaMuerta(puenteMando.lx);
    stickIzqY = aplicarZonaMuerta(puenteMando.ly);
    stickDerX = aplicarZonaMuerta(puenteMando.rx);
    stickDerY = aplicarZonaMuerta(puenteMando.ry);
    gatilloIzq = puenteMando.lt;
    gatilloDer = puenteMando.rt;
    botonesAnteriores = botonesActuales;
    botonesActuales = puenteMando.botones;

    if (estado == JUEGO && jugador != null && nivel != null) {
      actualizarMandoEnJuego(dt);
    } else {
      disparoMandoActivo = false;
      actualizarMandoEnMenus();
    }
  }

  void actualizarMandoEnJuego(float dt) {
    float sens = max(0.15, SENSIBILIDAD_MANDO);
    float signoY = INVERTIR_EJE_Y_MANDO ? -1.0 : 1.0;

    // Giro con stick derecho (o movimiento de mira si está en el Puesto Fijo)
    if (nivel.puesto.activo) {
      if (abs(stickDerX) > 0 || abs(stickDerY) > 0) {
        float vel = VELOCIDAD_MIRA * dt * sens;
        nivel.puesto.apuntar(nivel.puesto.miraX + stickDerX * vel, nivel.puesto.miraY - stickDerY * signoY * vel);
      }
    } else {
      jugador.movimiento.giro += stickDerX * 2.85 * sens * dt;
      jugador.movimiento.inclinacion = constrain(
        jugador.movimiento.inclinacion + stickDerY * signoY * 2.05 * sens * dt, -0.85, 0.85);
    }

    // Gatillo derecho o RB para disparar
    boolean quiereDisparar = gatilloDer > 0.35 || presionado(BTN_RB);
    if (DISPARO_AUTOMATICO) {
      disparoMandoActivo = quiereDisparar;
    } else {
      disparoMandoActivo = false;
      if ((gatilloDer > 0.35 && puenteMando.rtPrevio <= 0.35) || recienPulsado(BTN_RB)) {
        jugador.arma().disparar(jugador.seleccion);
      }
    }
    puenteMando.rtPrevio = gatilloDer;

    // Gatillo izquierdo o LB para Parry
    if ((gatilloIzq > 0.38 && puenteMando.ltPrevio <= 0.38) || recienPulsado(BTN_LB)) {
      jugador.iniciarParry();
    }
    puenteMando.ltPrevio = gatilloIzq;

    // Acciones instantáneas por botón
    if (recienPulsado(BTN_A))     jugador.movimiento.saltar();
    if (recienPulsado(BTN_B))     jugador.movimiento.deslizar();
    if (recienPulsado(BTN_L3))    jugador.movimiento.esquivar();
    if (recienPulsado(BTN_R3))    jugador.martillar();
    if (recienPulsado(BTN_Y) || recienPulsado(BTN_RIGHT)) cambiarArmaDisponible(1);
    if (recienPulsado(BTN_LEFT))  cambiarArmaDisponible(-1);
    if (recienPulsado(BTN_UP))    nivel.rastrear();
    if (recienPulsado(BTN_DOWN))  jugador.arma().recargar(jugador.aceleracion > 0);

    // Botón X contextual: interactúa si hay objetivo/puesto cerca; si no, recarga
    if (recienPulsado(BTN_X)) {
      boolean puedeInteractuar = (nivel.puestoListo() && nivel.puesto.cerca()) || nivel.interaccion() != null;
      if (puedeInteractuar) nivel.interactuar();
      else jugador.arma().recargar(jugador.aceleracion > 0);
    }

    if (recienPulsado(BTN_START)) manejarEscape();
    if (recienPulsado(BTN_BACK))  partida.cambiarEstado(INVENTARIO);
  }

  void actualizarMandoEnMenus() {
    if (recienPulsado(BTN_START) || recienPulsado(BTN_A)) {
      if (estado == MENU || estado == PAUSA || estado == DERROTA || estado == VICTORIA) iniciarPendiente = true;
      else if (estado == AJUSTES) interfaz.ajustar(opcionAjustes, 1);
    }
    if (recienPulsado(BTN_B)) manejarEscape();
    if (recienPulsado(BTN_BACK) && estado == INVENTARIO) partida.cambiarEstado(JUEGO);

    // Navegación con cruceta o stick en menús
    boolean arriba = recienPulsado(BTN_UP) || (esperaMenuMando <= 0 && stickIzqY > 0.65);
    boolean abajo  = recienPulsado(BTN_DOWN) || (esperaMenuMando <= 0 && stickIzqY < -0.65);
    boolean izq    = recienPulsado(BTN_LEFT) || (esperaMenuMando <= 0 && stickIzqX < -0.65);
    boolean der    = recienPulsado(BTN_RIGHT) || (esperaMenuMando <= 0 && stickIzqX > 0.65);

    if (arriba || abajo || izq || der) esperaMenuMando = 0.20;
    if (estado == AJUSTES) {
      if (arriba) opcionAjustes = Math.floorMod(opcionAjustes - 1, 3);
      if (abajo)  opcionAjustes = Math.floorMod(opcionAjustes + 1, 3);
      if (izq)    interfaz.ajustar(opcionAjustes, -1);
      if (der)    interfaz.ajustar(opcionAjustes, 1);
    } else if (estado == EDICION) {
      if (arriba) teclaBalance(UP);
      if (abajo)  teclaBalance(DOWN);
      if (izq)    teclaBalance(LEFT);
      if (der)    teclaBalance(RIGHT);
    } else if (estado == INVENTARIO) {
      if (izq || arriba) cambiarArmaDisponible(-1);
      if (der || abajo)  cambiarArmaDisponible(1);
    }
  }

  float aplicarZonaMuerta(float v) {
    float dz = constrain(ZONA_MUERTA_MANDO, 0.02, 0.45);
    if (abs(v) <= dz) return 0;
    return (abs(v) - dz) / (1.0 - dz) * (v < 0 ? -1 : 1);
  }

  boolean presionado(int mascara) { return (botonesActuales & mascara) != 0; }
  boolean recienPulsado(int mascara) { return (botonesActuales & mascara) != 0 && (botonesAnteriores & mascara) == 0; }

  float avanceMando()  { return MANDO_ACTIVO && puenteMando.conectado ? stickIzqY : 0; }
  float lateralMando() { return MANDO_ACTIVO && puenteMando.conectado ? stickIzqX : 0; }

  void limpiarEstadoMando() {
    stickIzqX = stickIzqY = stickDerX = stickDerY = gatilloIzq = gatilloDer = 0;
    botonesActuales = botonesAnteriores = 0;
    disparoMandoActivo = false;
  }
}

// ============================================================================
// PUENTE LIGERO DE MANDO PARA WINDOWS (XInput + WinMM sin JARs externos)
// ============================================================================
// Ejecuta un lector silencioso en segundo plano que consulta XInput (mandos Xbox)
// y WinMM joyGetPosEx (mandos PlayStation / USB DirectInput). Si no hay ningún
// mando conectado, duerme 1 segundo entre comprobaciones (0% uso de CPU).
class PuenteMandoWindows {
  volatile boolean iniciado, activo, conectado;
  volatile float lx, ly, rx, ry, lt, rt;
  float ltPrevio, rtPrevio;
  volatile int botones;
  Process proceso;

  void iniciar() {
    if (iniciado) return;
    iniciado = true;
    String os = System.getProperty("os.name", "").toLowerCase();
    if (!os.contains("win")) return;

    activo = true;
    Runtime.getRuntime().addShutdownHook(new Thread(() -> detener()));

    Thread hilo = new Thread(() -> ejecutarLector(), "TurnoCero-GamepadBridge");
    hilo.setDaemon(true);
    hilo.start();
  }

  void detener() {
    activo = false;
    conectado = false;
    if (proceso != null) {
      try { proceso.destroyForcibly(); } catch (Exception ignored) {}
      proceso = null;
    }
  }

  void ejecutarLector() {
    String script =
      "$code = @'\n" +
      "using System; using System.Runtime.InteropServices; using System.Globalization;\n" +
      "public class PadReader {\n" +
      "  [StructLayout(LayoutKind.Sequential)] public struct XGP { public ushort wButtons; public byte bLT; public byte bRT; public short sLX; public short sLY; public short sRX; public short sRY; }\n" +
      "  [StructLayout(LayoutKind.Sequential)] public struct XST { public uint pkt; public XGP gp; }\n" +
      "  [StructLayout(LayoutKind.Sequential)] public struct JEX { public uint dwSize; public uint dwFlags; public uint dwX; public uint dwY; public uint dwZ; public uint dwR; public uint dwU; public uint dwV; public uint dwButtons; public uint dwBtnNum; public uint dwPOV; public uint dwRes1; public uint dwRes2; }\n" +
      "  [DllImport(\"xinput1_4.dll\", EntryPoint=\"XInputGetState\")] static extern uint XI4(uint i, ref XST s);\n" +
      "  [DllImport(\"xinput9_1_0.dll\", EntryPoint=\"XInputGetState\")] static extern uint XI9(uint i, ref XST s);\n" +
      "  [DllImport(\"winmm.dll\")] static extern uint joyGetPosEx(uint id, ref JEX info);\n" +
      "  static uint GetXI(uint i, ref XST s) { try { return XI4(i, ref s); } catch { try { return XI9(i, ref s); } catch { return 1; } } }\n" +
      "  public static string Poll() {\n" +
      "    CultureInfo inv = CultureInfo.InvariantCulture;\n" +
      "    XST st = new XST();\n" +
      "    for (uint i = 0; i < 4; i++) {\n" +
      "      if (GetXI(i, ref st) == 0) {\n" +
      "        ushort w = st.gp.wButtons; int b = 0;\n" +
      "        if ((w & 0x1000) != 0) b |= 1;   if ((w & 0x2000) != 0) b |= 2;\n" +
      "        if ((w & 0x4000) != 0) b |= 4;   if ((w & 0x8000) != 0) b |= 8;\n" +
      "        if ((w & 0x0100) != 0) b |= 16;  if ((w & 0x0200) != 0) b |= 32;\n" +
      "        if ((w & 0x0020) != 0) b |= 64;  if ((w & 0x0010) != 0) b |= 128;\n" +
      "        if ((w & 0x0040) != 0) b |= 256; if ((w & 0x0080) != 0) b |= 512;\n" +
      "        if ((w & 0x0001) != 0) b |= 1024;if ((w & 0x0002) != 0) b |= 2048;\n" +
      "        if ((w & 0x0004) != 0) b |= 4096;if ((w & 0x0008) != 0) b |= 8192;\n" +
      "        return string.Format(inv, \"1 {0:F3} {1:F3} {2:F3} {3:F3} {4:F3} {5:F3} {6}\",\n" +
      "          st.gp.sLX/32768.0, st.gp.sLY/32768.0, st.gp.sRX/32768.0, st.gp.sRY/32768.0, st.gp.bLT/255.0, st.gp.bRT/255.0, b);\n" +
      "      }\n" +
      "    }\n" +
      "    JEX j = new JEX(); j.dwSize = 52; j.dwFlags = 255;\n" +
      "    for (uint i = 0; i < 4; i++) {\n" +
      "      if (joyGetPosEx(i, ref j) == 0) {\n" +
      "        uint w = j.dwButtons; int b = 0;\n" +
      "        if ((w & 1) != 0) b |= 4; if ((w & 2) != 0) b |= 1; if ((w & 4) != 0) b |= 2; if ((w & 8) != 0) b |= 8;\n" +
      "        if ((w & 16) != 0) b |= 16; if ((w & 32) != 0) b |= 32; if ((w & 256) != 0) b |= 64; if ((w & 512) != 0) b |= 128;\n" +
      "        if ((w & 1024) != 0) b |= 256; if ((w & 2048) != 0) b |= 512;\n" +
      "        uint pov = j.dwPOV;\n" +
      "        if (pov < 36000) {\n" +
      "          if (pov >= 31500 || pov <= 4500) b |= 1024;\n" +
      "          if (pov >= 4500 && pov <= 13500) b |= 8192;\n" +
      "          if (pov >= 13500 && pov <= 22500) b |= 2048;\n" +
      "          if (pov >= 22500 && pov <= 31500) b |= 4096;\n" +
      "        }\n" +
      "        double lx = (j.dwX - 32767.5)/32767.5, ly = -(j.dwY - 32767.5)/32767.5;\n" +
      "        double rx = (j.dwZ - 32767.5)/32767.5, ry = -(j.dwR - 32767.5)/32767.5;\n" +
      "        double lt = (w & 64) != 0 ? 1.0 : 0.0, rt = (w & 128) != 0 ? 1.0 : 0.0;\n" +
      "        return string.Format(inv, \"1 {0:F3} {1:F3} {2:F3} {3:F3} {4:F3} {5:F3} {6}\", lx, ly, rx, ry, lt, rt, b);\n" +
      "      }\n" +
      "    }\n" +
      "    return \"0\";\n" +
      "  }\n" +
      "}\n" +
      "'@\n" +
      "Add-Type -TypeDefinition $code -Language CSharp\n" +
      "while ($true) {\n" +
      "  $res = [PadReader]::Poll()\n" +
      "  [Console]::Out.WriteLine($res)\n" +
      "  [Console]::Out.Flush()\n" +
      "  if ($res -eq '0') { Start-Sleep -Milliseconds 950 } else { Start-Sleep -Milliseconds 16 }\n" +
      "}\n";

    try {
      ProcessBuilder pb = new ProcessBuilder("powershell.exe", "-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", script);
      pb.redirectErrorStream(true);
      proceso = pb.start();
      BufferedReader lector = new BufferedReader(new InputStreamReader(proceso.getInputStream()));
      String linea;
      while (activo && (linea = lector.readLine()) != null) {
        linea = linea.trim();
        if (linea.equals("0")) {
          conectado = false;
          continue;
        }
        if (!linea.startsWith("1 ")) continue;
        String[] p = split(linea, ' ');
        if (p.length < 8) continue;
        lx = constrain(float(p[1]), -1, 1);
        ly = constrain(float(p[2]), -1, 1);
        rx = constrain(float(p[3]), -1, 1);
        ry = constrain(float(p[4]), -1, 1);
        lt = constrain(float(p[5]), 0, 1);
        rt = constrain(float(p[6]), 0, 1);
        botones = int(p[7]);
        conectado = true;
      }
    } catch (Exception ex) {
      conectado = false;
    }
  }
}
