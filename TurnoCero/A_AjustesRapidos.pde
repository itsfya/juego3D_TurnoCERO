// ============================================================================
// AJUSTES RÁPIDOS DEL JUEGO (Edita aquí y pulsa Ejecutar)
// ============================================================================
// true = encendido, false = apagado.
// Para colores puedes usar nombres (verde, rojo, azul...) o formato #RRGGBB.
// Todas las pestañas A_ hasta I_ son para personalizar. Las pestañas Motor_*
// contienen el código fuente interno de funcionamiento.

// ----------------------------------------------------------------------------
// 1. PALETA DE COLORES FÁCILES (úsalos en paredes, objetos, luces o efectos)
// ----------------------------------------------------------------------------
final int DEFAULT = 0;                 // Conserva el color o material original
final String TEXTURA_DEFAULT = "DEFAULT";
final String SIN_TEXTURA     = "NINGUNA";

final int rojo         = #D94142;
final int rojoOscuro   = #8A242B;
final int verde        = #4F9D69;
final int verdeOscuro  = #2E5E42;
final int verdeNeon    = #75E3B2;
final int azul         = #4B88D8;
final int azulOscuro   = #202D43;
final int cian         = #79CFC8;
final int amarillo     = #F5D48A;
final int naranja      = #E6B282;
final int morado       = #AD64CE;
final int rosa         = #F775B0;
final int blanco       = #FFFFFF;
final int negro        = #121217;
final int gris         = #7A828C;
final int grisOscuro   = #3B4048;
final int cafe         = #6E4B3A;
final int madera       = #835E45;
final int maderaClara  = #A67B5B;
final int hierro       = #777D76;
final int acero        = #586063;
final int laton        = #AD895D;
final int esmalte      = #71877F;
final int dorado       = #D7AC72;
final int hueso        = #EEE4D9;

// ----------------------------------------------------------------------------
// 2. INTERRUPTORES VISUALES, ESCENARIO Y PANTALLA
// ----------------------------------------------------------------------------
boolean LUCES_ACTIVAS           = true;   // Iluminación dinámica 3D
boolean HALOS_ACTIVOS           = true;   // Halos, brillos y motas de luz
boolean SOMBRAS_ACTIVAS         = true;   // Sombras proyectadas en el suelo
boolean NIEBLA_ACTIVA           = true;   // Velos de neblina en el aire
boolean LLUVIA_ACTIVA           = true;   // Lluvia en zonas exteriores
boolean TEXTURAS_ACTIVAS        = true;   // false = arquitectura con colores limpios sin textura
boolean CONDUCTOS_ACTIVOS       = true;   // Tuberías largas en lo alto de los muros
boolean DECORACION_PARED_ACTIVA = true;   // Tubos con manómetro, relicarios y ventiladores
boolean VISCERAS_ACTIVAS        = true;   // Vísceras, tendones y raíces orgánicas en muros
boolean ESTANDARTES_ACTIVOS     = true;   // Banderas colgantes en la arena
boolean CIUDAD_AZOTEA_ACTIVA    = true;   // Edificios lejanos, chimeneas y eclipse en Zona 3
boolean MANCHAS_SANGRE_ACTIVAS  = true;   // Sangre en pisos y paredes durante el combate

boolean HUD_ACTIVO              = true;   // false = oculta todo el HUD (modo foto/cine)
boolean MINIMAPA_ACTIVO         = true;   // Minimapa 2D en la esquina superior derecha
boolean SONDA_SIEMPRE_ACTIVA    = false;  // true = el objetivo siempre pulsa en el minimapa
boolean BORDES_ACTIVOS          = true;   // Viñeta oscura y hexágonos del escudo
boolean MIRA_ACTIVA             = true;   // Retícula central de apuntado
boolean INDICADOR_COMBO_ACTIVO  = true;   // Panel superior derecho de puntos y combo
boolean PANEL_ARMAS_ACTIVO      = true;   // Barra inferior derecha de armas 1..7
boolean ARMA_VISIBLE            = true;   // Dibujo del arma en primera persona
boolean BALANCEO_CAMARA         = true;   // Movimiento suave al caminar

// ----------------------------------------------------------------------------
// 3. INTERRUPTORES DE JUGABILIDAD, ENEMIGOS Y MODO PRUEBA
// ----------------------------------------------------------------------------
boolean ENEMIGOS_ACTIVOS        = true;   // false permite recorrer el mapa sin enemigos
boolean ENEMIGOS_SE_MUEVEN      = true;   // false deja a los enemigos quietos en su lugar
boolean ATAQUES_ENEMIGOS        = true;   // false evita que los enemigos ataquen
boolean ANIMACIONES_ENEMIGOS    = true;   // Animación de brazos, piernas y cuerpo
boolean MOSTRAR_BARRAS_ATAQUE   = true;   // Barra de aviso encima de los enemigos
boolean JEFES_ACTIVOS           = true;   // false abre la salida al acabar las oleadas
boolean JEFES_INMORTALES        = false;  // true = el jefe nunca muere (ideal para practicar parry)
boolean ARMAS_DE_FUEGO          = true;   // false deja solo el martillo cuerpo a cuerpo (Q)
boolean REJILLAS_CAEN           = true;   // En Zona 1, las rejillas caen en la oleada 2
boolean AUDIO_ACTIVO            = true;   // false inicia el juego silenciado

// Opciones rápidas de prueba / sandbox
boolean MODO_INVENCIBLE         = false;  // true = no recibes daño
boolean MUNICION_INFINITA       = false;  // true = las armas nunca gastan balas
boolean TODAS_LAS_ARMAS         = false;  // true = desbloquea las 7 armas desde el principio
boolean PUERTA_SIEMPRE_ABIERTA  = false;  // true = la compuerta central empieza abierta
boolean SALTO_INFINITO          = false;  // true = puedes saltar libremente en el aire

// Habilitar o deshabilitar acciones del jugador
boolean PERMITIR_SALTAR         = true;   // Tecla V
boolean PERMITIR_ESQUIVAR       = true;   // Tecla Shift
boolean PERMITIR_DESLIZAR       = true;   // Tecla C
boolean PERMITIR_PARRY          = true;   // Tecla F
boolean PERMITIR_MARTILLO       = true;   // Tecla Q

// ----------------------------------------------------------------------------
// 4. INICIO DE PARTIDA, CÁMARA, AMBIENTE Y MESA DE EJEMPLO
// ----------------------------------------------------------------------------
int   NIVEL_INICIAL             = 1;      // 1 = Zona 1 (Arsenal), 2 = Zona 2 (Capilla), 3 = Zona 3 (Azotea)
int   VIDA_INICIAL              = 100;    // Vida máxima e inicial del jugador
float ENERGIA_ESCUDO            = 100;    // Capacidad máxima del campo azul
float REGENERACION_ESCUDO       = 27;     // Energía recuperada por segundo cuando no bloqueas
float VELOCIDAD_CAMARA          = 2.33;   // Rapidez al girar con las flechas
float VELOCIDAD_MIRA            = 720;    // Rapidez de la mira en el puesto fijo
float VISION_CAMARA             = 62;     // Campo de visión en grados (45 a 100)
float ALTURA_OJOS               = 62;     // Altura de la cámara sobre el suelo
float DISTANCIA_VISION_3D       = 2650;   // Qué tan lejos dibuja la cámara 3D
float SENSIBILIDAD_BALANCEO     = 1.0;    // Intensidad del movimiento de cámara al caminar
int   TINTE_GLOBAL_MUNDO        = blanco; // Tinte general de muros/pisos (blanco = sin cambio)

// Personalización rápida de la mesa central en la entrada de Zona 1
int   COLOR_MESA_INICIO         = #55525A;
float ESCALA_MESA_INICIO        = 1.0;

// ----------------------------------------------------------------------------
// 5. FÍSICA, VELOCIDADES Y MULTIPLICADORES DE COMBATE
// ----------------------------------------------------------------------------
float VELOCIDAD_JUEGO           = 1.0;    // 1.0 normal, 0.5 cámara lenta, 1.5 rápido
float VELOCIDAD_CAMINAR         = 275;    // Velocidad base al caminar (WASD)
float IMPULSO_SALTO             = 250;    // Fuerza del salto (tecla V)
float GRAVEDAD                  = 690;    // Gravedad del salto
float VELOCIDAD_IMPULSO         = 665;    // Rapidez del esquive (tecla Shift)
float DURACION_IMPULSO          = 0.18;   // Segundos que dura el esquive
float RECARGA_IMPULSO           = 0.66;   // Segundos de espera entre esquives
float VELOCIDAD_DESLIZ          = 410;    // Rapidez al deslizarse (tecla C)
float TIEMPO_DESLIZ             = 0.44;   // Duración del deslizamiento
float RECARGA_PARRY             = 0.62;   // Espera entre parrys (tecla F)
float TIEMPO_COMBO              = 3.6;    // Segundos para mantener el combo activo

// Multiplicadores globales de balance (1.0 = normal, 2.0 = el doble, 0.5 = la mitad)
float MULTIPLICADOR_DANO_JUGADOR      = 1.0;
float MULTIPLICADOR_DANO_ENEMIGO      = 1.0;
float MULTIPLICADOR_VIDA_ENEMIGOS     = 1.0;
float MULTIPLICADOR_VELOCIDAD_ENEMIGO = 1.0;
float ESCALA_GLOBAL_ENEMIGOS          = 1.0;

// Curaciones rápidas
int   VIDA_AL_CAMBIAR_ZONA      = 35;
int   VIDA_AL_PARRY             = 8;
int   VIDA_POR_BAJA_CERCANA     = 5;

// ----------------------------------------------------------------------------
// 6. MULTIPLICAR ENEMIGOS, CAMBIAR SUS FORMAS, COLORES, ATAQUES Y ANIMACIONES
// ----------------------------------------------------------------------------
int   CANTIDAD_COPIAS_ENEMIGOS      = 1;       // 1 = normal, 2 = doble de enemigos, 3 = triple (horda)
int   REEMPLAZAR_FIGURA_ENEMIGOS    = -1;      // -1 = normal, 0..5 = todos usan esa silueta (ej: 2 = todos Vigías)
int   FORMA_GEOMETRICA_ENEMIGOS     = 0;       // 0 = relieve 3D original, 1 = robots de cubos, 2 = orbes/drones esféricos, 3 = cristales piramidales
boolean APLICAR_FORMA_A_JEFES       = false;   // true = los jefes también usan FORMA_GEOMETRICA_ENEMIGOS
int   TINTE_GLOBAL_ENEMIGOS         = DEFAULT; // Ej: verdeNeon, rojo, morado, dorado (DEFAULT = original)
int   COLOR_NUCLEO_GLOBAL_ENEMIGOS  = DEFAULT; // Ej: cian, amarillo (DEFAULT = núcleo original)
int   FORZAR_ATAQUE_ENEMIGOS        = -1;      // -1 = normal, 0 = todos golpean, 1 = todos embisten, 2 = todos lanzan orbes
int   ESTILO_ANIMACION_ENEMIGOS     = 0;       // 0 = marcha normal, 1 = frenética, 2 = flotando/espectral, 3 = giro 360°, 4 = saltarín
float VELOCIDAD_ANIMACION_ENEMIGOS  = 1.0;     // 1.0 = ritmo normal de brazos/piernas, 2.0 = el doble de rápido

// ----------------------------------------------------------------------------
// 7. CÁMARAS EXTRA (F3), TRANSFORMACIONES EN VIVO, MOBILIARIO Y ARMAS
// ----------------------------------------------------------------------------
int   MODO_CAMARA                   = 0;       // 0 = Primera persona, 1 = Tercera persona, 2 = Orbital/Cenital (F3 alterna en vivo)
float DISTANCIA_TERCERA_PERSONA     = 88;      // Distancia detrás del jugador en modo Tercera Persona
float VELOCIDAD_GIRO_OBJETOS        = 1.0;     // Velocidad de ventiladores y agujas (0 = quietos, 3.0 = rápido, -1.0 = inverso)
float INTENSIDAD_SESGADO_VIENTO     = 1.0;     // Intensidad del sesgado (shearX) en estandartes (3.0 = viento fuerte)
boolean ESPEJO_HORIZONTAL_MUNDO     = false;   // true = refleja horizontalmente toda la vista 3D (modo espejo)
float ESCALA_GLOBAL_MUEBLES         = 1.0;     // Multiplica el tamaño de todas las mesas, sillas, cajas, etc.
int   TINTE_GLOBAL_MUEBLES          = DEFAULT; // Pinta todos los muebles de un color (ej: dorado, azul, maderaClara)

// Ajustes rápidos extra de armas
float MULTIPLICADOR_CADENCIA_ARMAS  = 1.0;     // 2.0 = disparan el doble de rápido
boolean RECARGA_INSTANTANEA         = false;   // true = las armas recargan sin tiempo de espera
boolean DISPARO_AUTOMATICO          = true;    // true = mantener pulsado sigue disparando
float ESCALA_ARMA_MANO              = 1.0;     // Tamaño del arma dibujada en pantalla
int   TINTE_ARMA_MANO               = DEFAULT; // Color opcional para teñir el arma en pantalla

// ----------------------------------------------------------------------------
// 8. RATÓN 360° (F4) Y COMPATIBILIDAD CON MANDO / GAMEPAD (Motor_Controles.pde)
// ----------------------------------------------------------------------------
boolean GIRO_CON_RATON              = true;    // true = mover el ratón gira la cámara 360° (F4 lo activa/libera en vivo)
float   SENSIBILIDAD_RATON          = 1.0;     // Velocidad de giro con el ratón (0.4 suave .. 2.5 rápida)
boolean INVERTIR_EJE_Y_RATON        = false;   // true = invierte mirar arriba/abajo con el ratón
boolean RUEDA_CAMBIA_ARMA           = true;    // true = rueda cambia de arma, clic der. = Parry, clic central = Martillo

boolean MANDO_ACTIVO                = true;    // true = detecta mandos Xbox, PlayStation o USB/Bluetooth automáticamente
float   SENSIBILIDAD_MANDO          = 1.0;     // Velocidad de giro con el stick derecho del mando
float   ZONA_MUERTA_MANDO           = 0.16;    // Zona muerta de los sticks (evita movimiento fantasma)
boolean INVERTIR_EJE_Y_MANDO        = false;   // true = invierte mirar arriba/abajo con el stick derecho

// Medidas base de cada baldosa del mapa (en unidades 3D)
final int CELDA     = 82;
final int ALTO_MURO = 112;
