// ============================================================================
// PERSONALIZAR ENEMIGOS, JEFES Y ANIMACIONES
// ============================================================================
// Aquí puedes cambiar la vida, velocidad, tamaño, daño, apariencia (0-5),
// color del cuerpo, color del núcleo y animación de cada enemigo y jefe.

final int ACECHADOR = 0, CORREDOR = 1, VIGIA = 2;
final int JEFE_ARSENAL = 3, JEFE_CAPILLA = 4, JEFE_AZOTEA = 5;

// Tipos de ataque para enemigos normales
final int ATAQUE_GOLPE     = 0; // Zarpazo cuerpo a cuerpo
final int ATAQUE_EMBESTIDA = 1; // Salto / embestida rápida
final int ATAQUE_ORBE      = 2; // Dispara orbes de energía

final ConfigEnemigos configEnemigos = new ConfigEnemigos();

class ConfigEnemigo {
  String nombre;
  int figura;                 // 0 a 5 (siluetas de data/revenants.png)
  String imagenPropia = "";   // Opcional: ruta de imagen propia en data/ (ej: "mi_monstruo.png")
  int tipoAtaque;             // ATAQUE_GOLPE, ATAQUE_EMBESTIDA o ATAQUE_ORBE

  // Estadísticas y tamaño
  int vida = 62;
  float velocidad = 133;
  int dano = 14;
  float radio = 18;
  float alto = 67;
  float escala = 1.0;         // Multiplica el tamaño total (1.0 = normal, 1.5 = gigante)
  float alcanceAtaque = 42;
  float esperaAtaque = 0.52;
  float duracionPreparacion = 0.40;
  float grosorRelieve = 1.0;  // Profundidad 3D del modelo en relieve

  // Colores (blanco = conserva colores originales del sprite)
  int colorCuerpo       = blanco;
  int colorNucleo       = #F27B66;
  int colorCentroNucleo = #FFE5C2;
  int colorBarraFondo   = #2C171C;
  int colorBarraAviso   = #F6A568;
  int colorBarraLista   = #A5F3FF;

  // Parámetros de animación
  boolean animacionActiva  = true;
  float ritmoMarcha        = 0.078;
  float amplitudBrazos     = 0.40;
  float amplitudPiernas    = 0.34;
  float amplitudRespirar   = 0.035;
  float inclinacionPaso    = 0.065;
  float balanceoPaso       = 0.062;
  float duracionCaida      = 0.48;   // Segundos que tarda en caer al morir
  float tiempoCadaver      = 2.50;   // Segundos que permanece en el suelo

  ConfigEnemigo(String nombre, int figura, int tipoAtaque) {
    this.nombre = nombre;
    this.figura = figura;
    this.tipoAtaque = tipoAtaque;
  }
}

class ConfigEnemigos {
  final ArrayList<ConfigEnemigo> tipos = new ArrayList<ConfigEnemigo>();
  final ConfigEnemigo acechador, corredor, vigia;
  final ConfigEnemigo jefeArsenal, jefeCapilla, jefeAzotea;

  ConfigEnemigos() {
    // ------------------------------------------------------------------------
    // 1. ACECHADOR (Enemigo cuerpo a cuerpo estándar)
    // ------------------------------------------------------------------------
    acechador = new ConfigEnemigo("Acechador", 0, ATAQUE_GOLPE);
    acechador.vida = 62;
    acechador.velocidad = 133;
    acechador.dano = 14;
    acechador.radio = 18;
    acechador.alto = 67;
    acechador.alcanceAtaque = 42;
    acechador.esperaAtaque = 0.52;
    acechador.duracionPreparacion = 0.40;
    acechador.colorNucleo = #F27B66;
    acechador.ritmoMarcha = 0.078;
    acechador.amplitudPiernas = 0.34;

    // ------------------------------------------------------------------------
    // 2. CORREDOR (Ágil, salta y embiste)
    // ------------------------------------------------------------------------
    corredor = new ConfigEnemigo("Corredor", 1, ATAQUE_EMBESTIDA);
    corredor.vida = 50;
    corredor.velocidad = 207;
    corredor.dano = 16;
    corredor.radio = 18;
    corredor.alto = 67;
    corredor.alcanceAtaque = 105;
    corredor.esperaAtaque = 1.03;
    corredor.duracionPreparacion = 0.37;
    corredor.colorNucleo = #FFA467;
    corredor.ritmoMarcha = 0.105;
    corredor.amplitudPiernas = 0.60;

    // ------------------------------------------------------------------------
    // 3. VIGÍA (Dispara orbes de energía y expone su núcleo)
    // ------------------------------------------------------------------------
    vigia = new ConfigEnemigo("Vigía", 2, ATAQUE_ORBE);
    vigia.vida = 114;
    vigia.velocidad = 104;
    vigia.dano = 20;
    vigia.radio = 23;
    vigia.alto = 80;
    vigia.alcanceAtaque = 410;
    vigia.esperaAtaque = 1.65;
    vigia.duracionPreparacion = 0.69;
    vigia.colorNucleo = #FA74B2;
    vigia.ritmoMarcha = 0.078;
    vigia.amplitudPiernas = 0.34;

    // ------------------------------------------------------------------------
    // 4. JEFE DE ZONA 1: EL CAPATAZ
    // ------------------------------------------------------------------------
    jefeArsenal = new ConfigEnemigo("El Capataz", 3, ATAQUE_EMBESTIDA);
    jefeArsenal.vida = 360;
    jefeArsenal.velocidad = 62;
    jefeArsenal.dano = 28;
    jefeArsenal.radio = 31;
    jefeArsenal.alto = 105;
    jefeArsenal.colorNucleo = #FF9F6A;
    jefeArsenal.colorBarraAviso = #B95347;
    jefeArsenal.ritmoMarcha = 0.059;

    // ------------------------------------------------------------------------
    // 5. JEFE DE ZONA 2: LA BOBINA
    // ------------------------------------------------------------------------
    jefeCapilla = new ConfigEnemigo("La Bobina", 4, ATAQUE_ORBE);
    jefeCapilla.vida = 455;
    jefeCapilla.velocidad = 48;
    jefeCapilla.dano = 23;
    jefeCapilla.radio = 29;
    jefeCapilla.alto = 96;
    jefeCapilla.colorNucleo = #82F5DB;
    jefeCapilla.colorBarraAviso = #89F5DF;
    jefeCapilla.ritmoMarcha = 0.059;

    // ------------------------------------------------------------------------
    // 6. JEFE DE ZONA 3: EL CELADOR
    // ------------------------------------------------------------------------
    jefeAzotea = new ConfigEnemigo("El Celador", 5, ATAQUE_ORBE);
    jefeAzotea.vida = 570;
    jefeAzotea.velocidad = 62;
    jefeAzotea.dano = 27;
    jefeAzotea.radio = 31;
    jefeAzotea.alto = 105;
    jefeAzotea.colorNucleo = #FF6058;
    jefeAzotea.colorBarraAviso = #F18462;
    jefeAzotea.ritmoMarcha = 0.059;

    tipos.add(acechador);
    tipos.add(corredor);
    tipos.add(vigia);
    tipos.add(jefeArsenal);
    tipos.add(jefeCapilla);
    tipos.add(jefeAzotea);
  }

  ConfigEnemigo obtener(int tipo) {
    return tipos.get(constrain(tipo, 0, tipos.size() - 1));
  }

  // Permite crear tipos de enemigos adicionales desde código.
  int registrarTipo(ConfigEnemigo nuevo) {
    tipos.add(nuevo);
    return tipos.size() - 1;
  }
}
