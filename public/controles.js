// ============================================================================
// MOTOR DE CONTROLES WEB: RATÓN 360° (POINTER LOCK) Y GAMEPAD (HTML5 API)
// ============================================================================
// Clase independiente equivalente a Motor_Controles.pde en Processing:
//   1. Gestiona captura de puntero (Pointer Lock API) para giro suave en 360°,
//      clic derecho = Parry, clic central = Martillo y rueda = cambiar arma.
//   2. Gestiona mandos Xbox, PlayStation, Switch Pro y USB/Bluetooth mediante
//      navigator.getGamepads() con zona muerta configurable.
//   3. Atajos en vivo: F3 cambia cámara (1ª / 3ª / Orbital) y F4 captura/libera ratón.

class GestorControlesWeb {
  constructor() {
    this.stickIzqX = 0;
    this.stickIzqY = 0;
    this.stickDerX = 0;
    this.stickDerY = 0;
    this.disparoMando = false;
    this.botonesPrevios = [];
    this.mandoAnunciado = false;
    this.esperaMenu = 0;
  }

  // Solicita bloqueo del cursor en el lienzo cuando GIRO_CON_RATON está activo
  solicitarCapturaRaton(lienzo, partida) {
    if (!AJUSTES.GIRO_CON_RATON || partida?.fija) return;
    if (document.pointerLockElement !== lienzo && lienzo.requestPointerLock) {
      try { lienzo.requestPointerLock(); } catch {}
    }
  }

  liberarRaton() {
    if (document.pointerLockElement && document.exitPointerLock) {
      try { document.exitPointerLock(); } catch {}
    }
  }

  alternarGiroRaton(lienzo, partida) {
    AJUSTES.GIRO_CON_RATON = !AJUSTES.GIRO_CON_RATON;
    if (!AJUSTES.GIRO_CON_RATON) this.liberarRaton();
    else if (partida) this.solicitarCapturaRaton(lienzo, partida);
    if (partida) {
      partida.avisar(AJUSTES.GIRO_CON_RATON
        ? "Ratón 360° activo · Clic en pantalla para capturar (F4 liberar)"
        : "Ratón libre · Giro con flechas (F4 activar)");
    }
  }

  ciclarCamara(partida) {
    AJUSTES.MODO_CAMARA = (AJUSTES.MODO_CAMARA + 1) % 3;
    const nombres = ["Cámara: 1ª Persona", "Cámara: 3ª Persona", "Cámara: Orbital"];
    if (partida) partida.avisar(nombres[AJUSTES.MODO_CAMARA] + " (F3)");
  }

  // Aplica rotación horizontal/vertical cuando el ratón está capturado con Pointer Lock
  moverRatonBloqueado(e, partida, lienzo) {
    if (!partida || partida.fija || !AJUSTES.GIRO_CON_RATON) return false;
    if (document.pointerLockElement !== lienzo) return false;
    const sens = Math.max(0.15, AJUSTES.SENSIBILIDAD_RATON) * 0.0026;
    const signoY = AJUSTES.INVERTIR_EJE_Y_RATON ? 1 : -1;
    partida.yaw += (e.movementX || 0) * sens;
    partida.pitch = limitar(partida.pitch + (e.movementY || 0) * signoY * sens, -0.9, 0.9);
    return true;
  }

  aplicarZonaMuerta(valor) {
    const dz = limitar(AJUSTES.ZONA_MUERTA_MANDO, 0.02, 0.45);
    if (Math.abs(valor) <= dz) return 0;
    return ((Math.abs(valor) - dz) / (1 - dz)) * Math.sign(valor);
  }

  // Lee el primer mando conectado mediante la API estándar del navegador
  obtenerMando() {
    if (!AJUSTES.MANDO_ACTIVO || !navigator.getGamepads) return null;
    const lista = navigator.getGamepads();
    for (const pad of lista) {
      if (pad && pad.connected) return pad;
    }
    return null;
  }

  actualizar(dt, partida, enJuego, callbacks) {
    this.esperaMenu = Math.max(0, this.esperaMenu - dt);
    const pad = this.obtenerMando();
    if (!pad) {
      this.stickIzqX = this.stickIzqY = this.stickDerX = this.stickDerY = 0;
      this.disparoMando = false;
      this.botonesPrevios = [];
      this.mandoAnunciado = false;
      return;
    }

    if (!this.mandoAnunciado && partida) {
      this.mandoAnunciado = true;
      partida.avisar("Mando detectado · Sticks: mover/mirar · RT: fuego · LT: parry");
    }

    // Ejes estándar W3C: [0]=LX, [1]=LY (arriba negativo), [2]=RX, [3]=RY
    this.stickIzqX = this.aplicarZonaMuerta(pad.axes[0] || 0);
    this.stickIzqY = -this.aplicarZonaMuerta(pad.axes[1] || 0);
    this.stickDerX = this.aplicarZonaMuerta(pad.axes[2] || 0);
    this.stickDerY = -this.aplicarZonaMuerta(pad.axes[3] || 0);

    const pulsado = idx => Boolean(pad.buttons[idx]?.pressed);
    const valorBtn = idx => pad.buttons[idx]?.value || 0;
    const recien = idx => pulsado(idx) && !this.botonesPrevios[idx];

    if (enJuego && partida) {
      const sens = Math.max(0.15, AJUSTES.SENSIBILIDAD_MANDO);
      const signoY = AJUSTES.INVERTIR_EJE_Y_MANDO ? -1 : 1;

      if (partida.fija) {
        partida.miraX = limitar(partida.miraX + this.stickDerX * dt * 2.1 * sens, -1, 1);
        partida.miraY = limitar(partida.miraY + this.stickDerY * signoY * dt * 2.1 * sens, -1, 1);
      } else {
        partida.yaw += this.stickDerX * dt * 2.8 * sens;
        partida.pitch = limitar(partida.pitch + this.stickDerY * signoY * dt * 2.0 * sens, -0.9, 0.9);
      }

      // RT (7) o RB (5) para disparar; LT (6) o LB (4) para Parry
      this.disparoMando = valorBtn(7) > 0.35 || pulsado(5);
      if ((valorBtn(6) > 0.38 && (this.ltPrevio || 0) <= 0.38) || recien(4)) partida.defensa();
      this.ltPrevio = valorBtn(6);

      if (recien(0)) partida.accion("KeyV");       // A / Cruz -> Saltar
      if (recien(1)) partida.accion("KeyC");       // B / Círculo -> Deslizar
      if (recien(10)) partida.accion("ShiftLeft"); // L3 -> Impulso
      if (recien(11)) partida.accion("KeyQ");      // R3 -> Martillo
      if (recien(3) || recien(15)) partida.cambiar(partida.arma + 1); // Y / D-Der
      if (recien(14)) partida.cambiar(partida.arma - 1);              // D-Izq
      if (recien(12)) partida.accion("KeyH");      // D-Arriba -> Sonda
      if (recien(13)) partida.accion("KeyR");      // D-Abajo -> Recargar

      // X / Cuadrado (2): interactúa si hay objetivo cercano o recarga
      if (recien(2)) {
        const cerca = partida.fija || partida.destinos().some(k => distancia(partida, partida.puntos[k]) < 1.08);
        if (cerca) partida.interactuar();
        else partida.recargar();
      }
      if (recien(9) && callbacks?.onPausa) callbacks.onPausa();
    } else {
      this.disparoMando = false;
      if ((recien(0) || recien(9)) && callbacks?.onConfirmar) callbacks.onConfirmar();
      if (recien(1) && callbacks?.onVolver) callbacks.onVolver();
    }

    this.botonesPrevios = pad.buttons.map(b => Boolean(b?.pressed));
  }
}

const controlesWeb = new GestorControlesWeb();
